# Novas causas de custo e travamento — 9 de dezembro de 2026

Baseline: `cdd1e33d81edb60630a8b7451a186f24a9792c59`. Investigação de simulação, renderização, ciclo de vida, transporte de estado e online, cruzada com os relatórios de performance existentes. Não encontrei estes mecanismos específicos medidos nos relatórios anteriores. Isso não permite afirmar que nunca tenham sido discutidos fora do repositório. No momento desta investigação, somente documentação e probes haviam sido adicionados; as correções posteriores estão em [`performance-fixes-2026-12-09.md`](./performance-fixes-2026-12-09.md). Os itens desta página descrevem causas históricas, não uma lista atual de bugs pendentes.

**O alvo recorrente mais forte é a passagem global de sujeira física: respondeu por 25–32% da CPU da simulação nos dois cenários instrumentados de 512 moradores.** Há também reconstrução de grafites fora da tela, retenção/reprocessamento de uma fila de efeitos e dois multiplicadores de trabalho no online. Os mecanismos estão reproduzidos; a frequência e o impacto na partida do usuário dependem do cenário.

Somente documentação, scripts de diagnóstico e resultados foram adicionados. Nenhuma correção de produção foi aplicada. Percentuais inclusivos, tempos de subsistemas, memória derivada e ensaios sintéticos não representam ganhos de FPS e não devem ser somados.

| Prioridade | Mecanismo | Onde pode pesar | Evidência |
| --- | --- | --- | --- |
| Alta | Sujeira revisita todos os sujeitos em cada update | Simulação local e worker, mesmo fora da câmera | 6,77/20,95 s e 2,82/11,20 s de CPU em cidades de 512 moradores |
| Alta | Desgaste de grafites recria recursos antes de testar visibilidade | Travamento ao mudar o estágio visual, inclusive na chuva | 128 grafites fora da tela: 378–414 ms no acionamento real pela chuva |
| Alta em sessões longas | Fila de apagamentos é drenada só no espelho | Memória, encode e repetição de efeitos | 512 limpezas → 131.328 entradas consumidas em replay controlado |
| Alta no online | Uma carga pendente repete liquidações concluídas | Simulação observada com entregas parciais | 336 RPCs redundantes em oito tentativas; 40 encodes sem mudança |
| Alta em redes grandes | Diretório reconstrói o grafo por cidade | Entrada/reconexão online | 128 cidades: 715.264 rotas temporárias e 1,08–1,19 s de CPU |

## 1. Sujeira física introduziu outra passagem global em cadência de movimento

Em `js/city_simulation.js:2027`, toda chamada de `update` executa `updateEnvironmentalDirt`. Em `js/city_environment_dirt.js:153`, o sistema percorre todos os moradores, todos os animais e todos os veículos. A seleção de quem precisa de contato ocorre depois de ler posição/tile e testar exterior, estado, altura, deslocamento e rotação. Ele não aproveita o conjunto de cidadãos em movimento já usado pelo restante da simulação.

O sistema também usa `TerrainTrackMotion`, originalmente orientado à geração de marcas, para reconstruir contatos físicos. `js/terrain_tracks.js:98` cria um estado novo a cada chamada; `contactsFor` cria opções e perfis, e a aplicação das marcas cria cargas por contato. A resolução de roda é de 0,06 unidade. Há uma saída antecipada para sujeitos estacionários, mas somente dentro da passagem global. Cidadãos nadando e barcos na água precisam de tratamento mesmo sem deslocamento; essa regra impede simplesmente restringir tudo aos movers existentes.

**Medições com o produto atual, após transporte e bind reais do estado:**

| Cenário | Updates / minutos efetivamente avançados | CPU da simulação | CPU dentro de sujeira | Fração inclusiva |
| --- | ---: | ---: | ---: | ---: |
| Cidade inicial, seed 1337, preset 1, mapa 128, 512 moradores | 3.600 / 239 | 20,95 s | 6,77 s | 32,3% |
| Cidade desenvolvida restaurada, 512 moradores, 25 prédios | 1.800 / 119 | 11,20 s | 2,82 s | 25,2% |

Nos dois ensaios, `dt=1/60`, velocidade lógica 1×. A primeira cidade terminou com oito prédios, 18 veículos e 275 animais. Foram 1.194.466 chamadas ao gerador de contatos e 259.180 marcas produzidas; apenas 3.152 marcas eram de veículos. Portanto, o peso observado não exige uma frota enorme. Na desenvolvida, foram 314.133 chamadas e 92.979 marcas, 940 delas de veículos.

A amostragem V8 da cidade desenvolvida encontrou 2.452 de 10.351 amostras dentro de `updateEnvironmentalDirt` (23,7%), corroborando a atribuição dos timers. O custo se espalha pela varredura, filtros, contatos e altura. `sourceIndex`, isoladamente, teve somente 48 amostras próprias; não é correto atribuir todo o problema a esse cache.

**Por que ficou escondido:** `lastUpdateProfile` inclui essa chamada e a fauna dentro de `vehicleMs`, em `js/city_simulation.js:2028`. Não há fase própria para sujeira. O clima, de modo semelhante, cai dentro de `reconcileMs` no minuto. Nesta carga a chuva em si foi pequena; a passagem de sujeira foi grande.

Direção de correção: primeiro separar essas fases; depois evitar a redescoberta global de sujeitos elegíveis, compartilhar alturas já calculadas e reduzir objetos temporários na produção de contatos. Preservar contatos por distância, animais, splash com obstruções, lavagem na água e mudanças de interior. Os 25–32% medem o sistema inteiro, **não uma promessa de ganho recuperável**; ainda falta comparar uma implementação equivalente.

[Script](investigations/performance-2026-12-09/lifecycle/profile-environment.mjs) · [Cidade inicial](investigations/performance-2026-12-09/lifecycle/environment-fresh-results.json) · [Cidade desenvolvida e amostragem](investigations/performance-2026-12-09/lifecycle/environment-developed-results.json).

Os timers são inseridos em uma cópia do módulo em memória, sem editar o produto. Seu custo está incluído. O ensaio desenvolvido parte de um checkpoint anterior às novas regras de sujeira e o avança com o código atual. Ambos excluem renderer, GPU, rede e encodes periódicos. Não é uma comparação antes/depois, nem uma medição de throughput do navegador.

## 2. Desgaste de grafites refaz Canvas2D, textura e geometria antes do culling

`wearExposedGraffiti`, em `js/city_weather.js:127`, acrescenta desgaste a todas as obras expostas elegíveis a cada cinco minutos de chuva e incrementa `artRevision`. Em `js/city_renderer_3d.js:892`, qualquer desgaste positivo muda `cleaningStep` de zero para um. Esse estágio faz parte da chave visual.

Quando a chave muda, `syncUrbanArt` descarta e recria grupo, geometria, material e textura (`js/city_renderer_3d.js:898`). Só depois, na linha 926, testa se a obra está na área visível. Assim, o início da chuva pode concentrar a rasterização de obras espalhadas pela cidade no mesmo frame, inclusive as totalmente fora da câmera. O mesmo mecanismo ocorre ao cruzar outros estágios de limpeza/desgaste.

O probe usa Canvas2D real no Chromium e Three r160, com 32, 128 e 512 grafites sintéticos fora da área visível. A carga mede reconstrução CPU, sem desenhar WebGL. As contagens e tempos finais, o acionamento por `updateCityWeather` e os controles sem mudança de estágio estão nos [resultados](investigations/performance-2026-12-09/frontend/rain-art-browser-results.json) e no [diagnóstico gráfico](investigations/performance-2026-12-09/frontend/findings.md).

Com `updateCityWeather` real, seed 1337 e minuto 595, todos os grafites do fixture receberam desgaste, a revisão avançou uma vez e todas as representações foram recriadas. As asserções confirmaram **zero obras visíveis**. Duas passagens por tamanho mediram **109–113 ms para 32 obras**, **378–414 ms para 128**, e **1,98–3,00 s para 512**. Atualizações seguintes dentro do mesmo estágio visual ficaram em 0–1,4 ms. Os números de reconstrução são tempo de parede no navegador e incluem o que ocorreu durante a chamada, inclusive eventual GC.

O checkpoint desenvolvido usado na outra frente tinha 111 obras totais, 21 grafites vivos elegíveis e apenas quatro expostos à chuva nas posições daquele instante. Portanto, as cargas acima não devem ser apresentadas como uma medição desse checkpoint. O teto de 24 obras espontâneas em `CityGigs` não é um teto global de grafites; o ensaio confirma o mecanismo e sua escala, não a prevalência dos maiores tamanhos.

**Por que ficou escondido:** o profiler agrega isso em preparação de cidade, sem contar reconstruções por motivo ou se a obra estava visível. Os benchmarks aquecidos e sem transição de desgaste não exercitam a invalidação em massa.

Direção de correção: invalidar o estado lógico de imediato, adiar a reconstrução de obras fora da área visível e limitar o trabalho visual pesado por frame. Considerar desgaste em shader ou máscara reaproveitável, sujeito a comparação de pixels. Não remover o desgaste da simulação. A população sintética de grafites demonstra escala; não prova que uma partida típica atinja 512 obras expostas simultaneamente.

## 3. A fila de apagar manchas não tem confirmação de consumo na autoridade

Os produtores de `pendingTerrainErases` são limpeza normal (`js/city_sanitation.js:690`), limpeza pública (`js/city_gigs.js:211`) e chuva (`js/city_weather.js:121`). O único consumidor é `TerrainTracks.update`, que faz `splice(0,64)` no renderer (`js/terrain_tracks.js:550`).

Com worker, são objetos diferentes: a simulação autoritativa conserva a fila; o renderer drena a cópia. Não há confirmação de consumo que retire as entradas no worker. Quando uma nova limpeza acrescenta uma entrada, o encoder publica o array inteiro e `CityStateGraph.apply` restaura seu conteúdo completo no espelho. Os apagamentos anteriores reaparecem. O limite de 350 manchas vivas não limita essa fila histórica.

Prova com os métodos reais `addStain → cleanPublic → encode → apply`:

- 512 limpezas, uma publicação após cada limpeza e drenagem completa do espelho entre elas: **131.328 entradas consumidas, 130.816 repetidas**. A autoridade termina com 512 entradas; o espelho termina vazio.
- Uma publicação sem mudança não repõe a fila. O gatilho é a inclusão seguinte, não todo snapshot indiscriminadamente.
- Com 10.000 apagamentos acumulados e nenhuma mancha viva, um encode revisionado sem nós alterados ainda visitou 10.011 objetos e consumiu em média **12,25 ms de CPU**.
- Com 50.000, visitou 50.011 objetos e consumiu **57,99 ms de CPU por encode**. Acrescentar um apagamento publicou 50.001 referências; o delta medido como JSON tinha aproximadamente 439 kB.

O último ensaio é de escala sintética e não estima quando uma partida alcançará esse histórico. Nos replays reais de simulação, as filas terminaram com 11 e 104 entradas, respectivamente. O mecanismo já existe nessas cargas, mas os grandes tempos exigem acumulação. A contagem de lotes de 64 no JSON não é FPS, draw calls nem frames observados.

**Por que ficou escondido:** a fila da UI fica vazia, sugerindo que o trabalho terminou. O estado autoritativo mantém objetos alcançáveis; os indicadores de manchas vivas e nós modificados podem permanecer pequenos enquanto o custo de descoberta cresce.

Direção de correção: dar identidade/sequência aos efeitos e definir consumo, retenção e recuperação explicitamente; permitir recriar a apresentação ao trocar de cidade/renderer. Não apenas truncar a fila no worker antes de entrega garantida, nem mudar o comportamento de arrays genéricos do protocolo. A opção `fieldTailPatches` atual não altera arrays comuns e não elimina esse replay.

[Script e asserções](investigations/performance-2026-12-09/lifecycle/terrain-erase-queue.mjs) · [Resultados completos](investigations/performance-2026-12-09/lifecycle/terrain-erase-queue-results.json).

## 4. Entrega parcial online repete operações concluídas e força encodes vazios

`_deliverDueTransfers`, em `server/world_server.mjs:418`, percorre todas as cargas de uma viagem pendente. Grava `manifest.delivered=true` ao concluir uma carga, mas não consulta essa marca na tentativa seguinte. Se outra carga ainda depende da entrega local, as anteriores repetem seis RPCs.

Cinco desses seis comandos passam pela publicação forçada do worker, mesmo quando o resultado é idempotente. A exceção em `js/city_sim_worker.js:253` cobre somente parte dos comandos de exportação. O contador de revisão avança antes do comando, então o encoder não pode usar o atalho de revisão inalterada.

Provas independentes:

- Sete cargas liquidadas e uma aguardando: oito execuções do loop real, com respostas sintéticas na fronteira de rede, produziram **352 RPCs; 336 redundantes**.
- No handler real de uma cidade pausada de 1.024 moradores, oito repetições dos seis comandos produziram **40 encodes e 40 estados, zero nós alterados e hash final idêntico**.
- Duas execuções independentes consumiram **4,23 e 4,37 segundos de CPU** para esse lote.

**Por que ficou escondido:** o payload é quase vazio e as operações não duplicam dinheiro, mas pagam pela descoberta de todo o grafo. Backpressure evita uma fila ilimitada de snapshots; não elimina o trabalho provocado por solicitações sequenciais quando os ACKs chegam.

O benchmark usa ACK imediato e não estima a frequência online. A aplicação pode agrupar publicações na presença de ACK pendente. Afeta partidas conectadas com entrega parcial; não explica um problema exclusivamente offline.

Direção de correção: definir conclusão terminal verificável por carga e publicação apenas para mutações confirmadas. Antes de usar `delivered` como guarda, verificar os resultados de `completeWorldExport` e `finalizeWorldPayment`: atualmente não se verifica `ok` nas duas chamadas finais. Um simples `continue` baseado na marca atual pode esconder uma finalização malsucedida.

[Diagnóstico, três probes e reprodução](investigations/performance-2026-12-09/server/findings.md).

## 5. Receber o diretório online monta todos os grafos intermediários

`adoptWelcome`, em `js/world_net.js:228`, chama `cityOnline` para cada cidade. Cada chamada executa `recompute`, que cria todas as rotas entre pares e sincroniza todos os navios. Depois do loop há outra reconstrução completa. A soma dos grafos parciais cresce como **O(N³)**, embora o resultado final tenha O(N²) rotas.

| Cidades | Registros de rota criados | CPU do handler atual | Controle com reconstrução agrupada |
| --- | ---: | ---: | ---: |
| 64 | 91.392 | 115–120 ms | 9 ms |
| 128 | 715.264 | 1.076–1.188 ms | 24–36 ms |
| 256 | 5.657.600 | 6.115–8.409 ms | 87–121 ms |

Cada reconstrução também produz representações de navio. Em 128 cidades, o controle cria somente as 16.256 rotas finais. Os tempos são de CPU no Node executando o handler real, com diretórios sintéticos; não são medições no navegador. O mesmo método é síncrono no handler WebSocket da interface, portanto bloqueia sua thread quando executado ali.

**Por que ficou escondido:** a correção anterior de topologia trata atualizações de resumo e a correção de rotas por origem trata o servidor. A montagem cumulativa na recepção do diretório é outro caminho, pouco exercitado por benchmarks do estado já conectado.

O controle preservou conteúdo por chave, mas mudou a ordem histórica de inserção do Map de navios. É prova do custo intermediário, não um patch com equivalência global demonstrada. A correção deve agrupar a adoção de cidades e preservar os contratos de ordenação e transferência necessários.

[Probe ABBA](investigations/performance-2026-12-09/server/welcome-rebuild.mjs) · [Contagens, tempos e hashes](investigations/performance-2026-12-09/server/welcome-rebuild-results.json).

## Achados confirmados de prioridade menor

**Atendimentos imediatos instalam e removem observadores de propriedades na mesma chamada.** `queueService → reserveService → trackTicket` instala accessors em três campos do cidadão e em `entity.destroyed`; `removeTicket` restaura os descritores logo em seguida. Em 102.400 atendimentos sintéticos, o caminho real consumiu 1.011–1.060 ms de CPU, contra 389–391 ms no controle que dispensou somente `watchProperty`. O replay real também confirmou milhares de instalações/restaurações e alteração do layout dos objetos. O perfil do cenário desenvolvido atribuiu aproximadamente 3,5% das amostras a `queueService` inteiro, incluindo roteamento e reservas; o ganho potencial só de watchers é menor. Filas efetivamente em espera continuam precisando de invalidação.

**Validar anúncio ativo reconstrói o índice global de ocupação.** A busca de superfícies já havia sido otimizada; a validação por minuto segue chamando `advertisementSurfaceAvailable` sem índice, que percorre arte, moradores e trabalhos. No fixture real com um anúncio, houve 240 reconstruções desse tipo em 240 minutos, mas o custo isolado foi apenas aproximadamente 0,2 ms por validação. O risco cresce com anúncios ativos e histórico; não é a primeira intervenção para a carga medida.

[Provas e limites desses dois casos](investigations/performance-2026-12-09/simulation/findings.md).

Não promovi outros candidatos ao topo: o processamento CPU estável das 720 gotas custou cerca de 0,020 ms por chamada no ensaio de 25 prédios; a clonagem de atributos de todas as 832 poses animais mostrou um teto adicional de 37,63 MB de payload, mas não ocupação real de GPU nem uso simultâneo observado. O custo do shader de umidade ainda precisa de medição em GPU. Esses resultados evitam concentrar a correção no efeito visual mais aparente sem evidência de peso.

## Prioridade de intervenção e medição

Para lentidão contínua offline, começar pela passagem de sujeira e pela atribuição correta dos tempos. Para travamentos na chuva, começar pela reconstrução de arte fora da tela. Para degradação ao longo de sessões, corrigir o ciclo de vida dos apagamentos. No online, tratar entrega parcial antes de otimizações menores; o diretório se torna prioritário quando há dezenas/centenas de cidades.

Os indicadores ausentes são específicos: tempo e sujeitos visitados por sujeira; contatos produzidos; reconstruções de arte por motivo/visibilidade; comprimento e idade da fila autoritativa; efeitos inéditos versus repetidos; RPCs por carga/status; encodes causados por comandos sem mudança; número de recomputações por recepção de diretório. Aumentar apenas a quantidade de timers por entidade arrisca reproduzir a interferência já encontrada nas auditorias anteriores.

## Reprodução e validação

Execute na raiz. Os scripts salvam os resultados próximos a si ou no caminho de saída informado.

```sh
node docs/investigations/performance-2026-12-09/lifecycle/profile-environment.mjs
node docs/investigations/performance-2026-12-09/lifecycle/terrain-erase-queue.mjs
node docs/investigations/performance-2026-12-09/server/partial-delivery-rpc.mjs /tmp/partial-delivery-rpc.json
node docs/investigations/performance-2026-12-09/server/settled-command-snapshots.mjs /tmp/settled-command-snapshots.json
node docs/investigations/performance-2026-12-09/server/welcome-rebuild.mjs /tmp/welcome-rebuild.json
node --allow-natives-syntax docs/investigations/performance-2026-12-09/simulation/queue-watchers.mjs
```

O replay desenvolvido usa `/tmp/suburban-developed-512/developed-state.json`, fixture local de 48 MB de uma investigação anterior, que não foi duplicado no repositório. Os JSONs desta rodada preservam cenário, resultados e limitações. É possível produzir outro checkpoint com o gerador em `docs/investigations/performance-next-2026-12-08/simulation/profile-developed.mjs`, mas usando o código atual ele não será o mesmo checkpoint histórico.

```sh
PERF_SAMPLE=1 node docs/investigations/performance-2026-12-09/lifecycle/profile-environment.mjs /tmp/suburban-developed-512/developed-state.json 120 /tmp/environment-developed.json
node docs/investigations/performance-2026-12-09/simulation/advertisement-validation.mjs /tmp/suburban-developed-512/developed-state.json
node docs/investigations/performance-2026-12-09/frontend/rain-art-browser.mjs
```

O probe de navegador requer Chromium, Playwright e a fonte Three r160 nos caminhos descritos no diagnóstico gráfico; não acrescenta dependências ao produto. Probes executados, asserções aplicáveis e checagem de sintaxe concluídos; houve revisão independente das provas de CPU, replay e online. A suíte integral não foi executada, pois não há alteração de produção. Não foi medido FPS fim a fim nem GPU do usuário.
