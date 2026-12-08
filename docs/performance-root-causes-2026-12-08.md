# Causas de performance e lacunas de medição — 8 de dezembro de 2026

Os achados com maior potencial são dois acoplamentos novos no domínio de recursos: **a proveniência de lotes consumidos permanece no grafo sincronizado** e **ordens encerradas são consultadas por trabalhadores de empresas sem atividade extrativa**. O custo passa a depender de toda a produção passada, mesmo quando estoque e trabalho pendente são zero. Há também um orçamento gráfico elevado quando o caminho de rastros está ativo e uma falha nos contadores do profiler que pode esconder o volume real de desenho.

Foram comprovados os mecanismos e sua escala em reproduções isoladas. **Não foi comprovado que eles dominam a lentidão de uma partida específica.** Uma cidade autônoma de 256 moradores durante dois dias não chegou a produzir lotes ou ordens de recursos. Esse controle delimita a conclusão: os dois primeiros achados ameaçam cidades desenvolvidas e sessões longas; os atlas podem ser alocados ao abrir a cena, se a atualização de rastros estiver ativa. O preset mobile padrão pode pular essa atualização.

O resultado é diagnóstico e material de reprodução. Não houve alteração no código do produto.

## Escopo e qualidade da evidência

- Código examinado: `36d5cc30f7f46cb5d777458eabb70bfdfa49399e`.
- Ambiente das medições de CPU: Node.js `v24.21.0`, Linux. Os tempos são locais; parte dos ensaios ocorreu com outras investigações concorrentes. Contagens de operações e controles causais sustentam as conclusões além dos tempos de parede.
- Foram examinados simulação, economia, navegação, Justiça, transporte de estado, reconstrução do espelho, renderização, interface, áudio, persistência e coordenação de cidades. As reproduções se concentram nos mecanismos com evidência mais forte.
- A cobertura anterior foi confrontada com `docs/performance-*.md`, `optimization-rounds.md`, `performance-lod-32.md` e o plano de múltiplas cidades. Não foram promovidos novamente os achados conhecidos de retratos, educação, aposentadoria de entidades, descoberta completa do grafo, shaders e interpolação.
- Não houve ensaio de FPS, tempo de GPU ou leitura de VRAM. Os números gráficos abaixo são contagens e tamanhos derivados de formatos reais. Os cenários de histórico extenso são sintéticos e estão identificados.
- Os controles experimentais não constituem correções prontas. Remover um histórico, dispensar reconstrução ou substituir uma consulta por resultado conhecido exige validação de comportamento antes de adoção.

Os dados e scripts estão em [investigations/performance-2026-12-08](investigations/performance-2026-12-08/).

| Achado | Evidência nova | Onde pode pesar | Prioridade sugerida |
| --- | --- | --- | --- |
| 1. Lotes consumidos continuam no grafo ativo | 20 mil lotes sem estoque: 70.035 nós visitados e 42,29 ms por encode | Sessões com produção e consumo de recursos | Alta, condicionada ao acúmulo |
| 2. Trabalho comum consulta todo histórico de extração | 8.192 ordens terminais × 512 chamadas: 19,19–19,43 ms | Cidade desenvolvida durante trabalho elegível | Alta, condicionada ao acúmulo |
| 3. Profiler gráfico conta somente o último passe | 740 chamadas sintéticas da cidade aparecem como uma chamada | Diagnóstico com apresentação em DPR > 1 ou pós-processamento | Alta para corrigir a medição |
| 4. Atlas de rastros reserva grande superfície mesmo vazio | 80 MiB de payload de cor no WebGL2; 144 MiB após primeira tinta | Pressão de memória gráfica com atualização de rastros ativa | Medir no dispositivo; potencial alto |
| 5. Crescimento de planta provoca reconstrução global do espelho | 1.024 moradores: receive 6,30 ms; controle sem rebind 4,27 ms | Sincronizações com alterações de vegetação | Secundária |
| 6. Crimes sem vínculo consultam catálogo de corrupção | 8.192 casos × 128 registros: 1.048.576 comparações inúteis | Histórico judicial grande | Secundária |
| 7. Online revisita transferências encerradas | 30 mil encerramentos: todas as entradas visitadas por evento | Sessão online prolongada | Condicional, menor |

As linhas da tabela medem cenários distintos. Não se somam seus tempos para prever um frame ou update real.

## 1. Proveniência histórica de recursos participa de cada descoberta de mudanças

**Causa:** `CityResourceCatalog.addLot` acrescenta cada lote ao objeto central `lots` ([city_resource_catalog.js:75](../js/city_resource_catalog.js#L75)). `recordProduction` consome as referências de entrada e cria lotes derivados com os IDs dos pais ([linha 83](../js/city_resource_catalog.js#L83)). `takeLots` limpa somente as participações do detentor, enquanto o registro central permanece ([linha 93](../js/city_resource_catalog.js#L93)). O domínio continua alcançável pela cidade e não recebe tratamento de arquivo imutável no encoder.

Isso é diferente do problema já corrigido de entidades destruídas no registro visual. Aqui são registros de proveniência preservados deliberadamente, mas o transporte os trata como parte mutável do estado corrente. O atalho de revisão do encoder não ajuda após um update: o worker avança `stateRevision`, exigindo nova descoberta. Mesmo quando esses lotes não mudam, cada um volta a ser examinado.

**Prova:** o probe executa os métodos reais `addLot → recordProduction → consume`. Cada ciclo produz uma entrada identificada, transforma-a em sabão e consome todo o produto. O probe ajusta manualmente os estoques de entrada/saída e substitui `recordGoods` por uma função vazia para isolar a proveniência; não executa a contabilidade completa da economia. Ao final, estoque físico e referências de posse estão em zero. A revisão avança a cada encode, mas todos os pacotes medidos enviam zero nós alterados.

| Ciclos de produção/consumo | Lotes centrais retidos | Nós visitados por encode | Encode médio | CPU média por encode |
| ---: | ---: | ---: | ---: | ---: |
| 1.000 | 2.000 | 7.035 | 4,45 ms | 4,41 ms |
| 10.000 | 20.000 | 70.035 | 42,29 ms | 42,32 ms |
| 30.000 | 60.000 | 210.035 | 153,62 ms | 153,59 ms |

No controle que desconecta somente o objeto `lots`, os dois maiores cenários caem para 35 nós e cerca de 0,012–0,014 ms por encode. A representação JSON do checkpoint de 30 mil ciclos ocupa 23.433.683 bytes. Esse número não é medição de RAM nem do tamanho binário de `postMessage`.

**Limite:** o probe usa um domínio real em uma cidade mínima, sem navegação, renderização ou demanda autônoma. Não demonstra quantos dias uma cidade leva para acumular essa carga. A desconexão é apenas controle causal: lotes antigos podem ser ancestrais de produtos vivos, integrar manifestos ou sustentar consultas históricas.

**Direção de correção:** separar arquivo de proveniência do estado quente; manter identidade, vínculos e consultas por ID. Uma alternativa a investigar é transmitir registros selados por inclusão e arquivá-los com política explícita, evitando redescobrir seus campos em cada atualização. Compactação precisa considerar descendentes vivos, referências históricas e importação/exportação; apagar lotes consumidos indiscriminadamente quebra a rastreabilidade.

**Aceitação:** com estoque e produção pendente estabilizados, visitas e bytes da sincronização corrente deixam de crescer com todos os lotes passados; produção, ancestralidade, consumo, save/restauração e migração preservam os mesmos resultados.

[Probe](investigations/performance-2026-12-08/lifecycle/resource-retirement.mjs) · [Dados](investigations/performance-2026-12-08/lifecycle/resource-retirement-results.json).

## 2. Trabalhadores de empresas comuns pagam pelo histórico global de extração

**Causa:** `productionWork` chama `extraction.work` para cada trabalhador elegível antes de despachar a atividade específica da empresa ([city_economy.js:1283](../js/city_economy.js#L1283)). `extraction.work` consulta `pendingFor` antes de descobrir que não há nada extrativo a executar ([city_resource_extraction.js:85](../js/city_resource_extraction.js#L85)). `pendingFor` filtra a lista inteira de ordens, inclusive concluídas e canceladas ([linha 28](../js/city_resource_extraction.js#L28)). A lista recebe novas ordens e não possui aposentadoria.

O custo é aproximadamente **chamadas de trabalho × ordens históricas**, mesmo para um trabalhador de mercado sem ordens ou carga de recursos. Outros consumidores, como `request`, `minute` e `industryInputs`, também consultam o histórico; o probe isola o caminho multiplicado pelos trabalhadores.

**Prova:** métodos reais `work/pendingFor`, empresa de tipo `market`, histórico terminal sintético, nenhuma ordem ativa. Os tempos representam um lote de 512 chamadas elegíveis, usado para modelar uma fase de trabalho; não representam necessariamente 512 moradores de uma partida.

| Ordens encerradas | Leituras de status em 512 chamadas | Tempo por lote de chamadas |
| ---: | ---: | ---: |
| 2.048 | 1.048.576 | 4,12–4,19 ms |
| 8.192 | 4.194.304, pela estrutura do loop | 19,19–19,43 ms |

A contagem instrumentada foi coletada separadamente no cenário de 2.048 ordens. Um controle experimental que retorna o conjunto ativo vazio preserva o retorno `undefined` de todas as chamadas e custa aproximadamente 0,02–0,03 ms no cenário maior. O controle não inclui manutenção de um índice quando há ordens ativas.

**Limite:** não foi observada naturalmente uma cidade com milhares de ordens durante esta análise. O FF2 também pode dispensar certos trabalhadores bloqueados. O multiplicador correto é o número de chamadas produtivas efetivamente feitas, não a população total.

**Direção de correção:** índice de ordens ativas por prestador, separado do arquivo e dos índices por ID/requestId. Atualizar ao trocar prestador, concluir, cancelar ou reabrir ordem. Um filtro genérico por tipo de empresa pode eliminar extrações legítimas e não resolve a retenção do histórico.

**Aceitação:** acrescentar apenas ordens terminais não aumenta as visitas de um trabalhador sem ordens; preservar reabertura por requestId, subordens de processamento, entrega, devolução de carga e restauração.

[Probe](investigations/performance-2026-12-08/simulation/extraction-orders.mjs) · [Dados](investigations/performance-2026-12-08/simulation/extraction-orders-results.json).

## 3. Os contadores gráficos podem mostrar somente o quad final

**Causa:** `app.js` lê `renderer.info.render.calls/triangles` depois de `renderer.render` completo ([app.js:906](../app.js#L906)). O Three.js 0.160.0 usado pelo produto tem `info.autoReset=true` e reinicia esses contadores em cada chamada de renderização. O renderer faz vários passes sem desativar esse reset.

Com DPR > 1, `updateRendererResolution` habilita apresentação adicional ([renderer_3d.js:5312](../js/renderer_3d.js#L5312)); depois da cena, `presentPixels` desenha um quad ([linha 5338](../js/renderer_3d.js#L5338)). Na perspectiva com pós-processamento, o último passe já pode ser outro quad, mesmo sem apresentação adicional ([linha 9782](../js/renderer_3d.js#L9782)). Assim, uma cidade complexa pode terminar com `drawCalls=1` e `triangles=2` no profiler.

**Prova:** o probe executa o método real `presentPixels`, a implementação real de `WebGLInfo` extraída da fonte oficial do Three 0.160.0 e confirma a expressão de reset no `WebGLRenderer`. O renderer de teste substitui a GPU e recebe uma cena de contagens sintéticas: 740 chamadas e 1.455.776 triângulos. Depois da apresentação, os números lidos são **1 e 2**. Com reset automático desativado, são **741 e 1.455.778**. URL, SHA-256 e função extraída estão nos resultados.

**Implicação:** este achado não causa lentidão diretamente; prejudica a escolha de otimizações ao esconder o trabalho gráfico. Os testes de overview já controlam `autoReset` manualmente, enquanto o app não faz o mesmo. Tempos de submissão WebGL também não substituem tempo de GPU.

**Direção de correção e aceitação:** definir o frame lógico, reiniciar contadores uma vez no seu início e registrar os passes da cidade, rastros, retratos, pós-processamento e apresentação. Validar DPR 1/2 e perspectiva/isometria; mostrar contagens totais e, quando útil, por passe. Não interpretar automaticamente `1 draw call` como custo gráfico baixo.

[Probe](investigations/performance-2026-12-08/render/profiler-render-counters.mjs) · [Dados e fonte verificada](investigations/performance-2026-12-08/render/profiler-render-counters-results.json).

## 4. Atlas de rastros tem orçamento grande mesmo sem marcas

**Causa:** `TerrainTracks.ensureWorld` cria dois render targets com dimensões `min(4096, dimensãoDoMundo × 32, maxTextureSize)` ([terrain_tracks.js:350](../js/terrain_tracks.js#L350)). Um mapa padrão de 128×128 já alcança 4096². O método roda antes do retorno por `dt<=0`, portanto uma cena pausada e sem entidades também os cria e limpa ([linha 438](../js/terrain_tracks.js#L438)). A primeira marca de tinta cria um terceiro alvo, clonando o alvo RGBA.

A resolução da tela e `scaleFactor` não participam dessa escolha. Reduzir a resolução de desenho não reduz esse orçamento. O atlas permanente é uma decisão visual documentada no README; a novidade aqui é quantificar o custo e demonstrar sua alocação mesmo no estado vazio.

**Condição de ativação:** o renderer pula `terrainTracks.update` quando `mobilePerformanceMode && graphicOptions.dust === false` ([renderer_3d.js:9748](../js/renderer_3d.js#L9748)). O preset mobile define esses valores ([options.js:27](../js/options.js#L27)). Portanto o custo não deve ser atribuído automaticamente a uma partida mobile padrão. O probe comprova a alocação quando o método é executado; não verifica liberação dos alvos ao desligar o caminho depois de sua criação.

**Prova:** `update/ensureWorld/paintPaint` reais com renderer e recursos WebGL substituídos por objetos instrumentados. Asserções verificam dimensões, formatos, dois clears iniciais, reuso na mesma cidade e descarte ao limpar.

| Formato suportado, limite ≥ 4096 | Payload de cor antes de tinta | Após primeira tinta |
| --- | ---: | ---: |
| WebGL2: RGBA8 + R8, depois outro RGBA8 | 80 MiB | 144 MiB |
| WebGL1: dois RGBA8, depois outro RGBA8 | 128 MiB | 192 MiB |

São tamanhos derivados dos formatos de cor, sem mipmaps/depth/stencil nesses alvos. **Não são leituras de VRAM**, e alocação física/overhead dependem do driver. Se `maxTextureSize=2048`, o cenário WebGL2 cai para 20/36 MiB; a distinção é capacidade do dispositivo, não a preferência de resolução do jogo. O teste também confirma a mesma dimensão de atlas em mapas 128 e 256.

**Direção de correção:** medir memória e tempo de GPU no dispositivo afetado; avaliar alocação sob demanda de camadas vazias e particionamento por regiões, mantendo densidade e persistência visual. Reduzir resolução sem avaliação de imagem altera a qualidade e não foi validado como solução.

**Aceitação:** orçamento explícito por dispositivo e medição antes/depois; preservar pegadas, rodas, cascos, tinta, marcas permanentes de estradas e limpeza ao pavimentar/remover. O alvo de tinta já é preguiçoso; o desperdício inicial demonstrado está nos dois outros alvos.

[Probe](investigations/performance-2026-12-08/render/terrain-track-atlas.mjs) · [Dados](investigations/performance-2026-12-08/render/terrain-track-atlas-results.json).

## 5. Uma mudança visual de planta dispara reconstrução global no espelho

**Causa:** maturidade, criação e remoção de plantas incrementam `structureRevision` ([city_nature.js:26](../js/city_nature.js#L26)). A ponte interpreta qualquer alteração dessa revisão ou da quantidade de entidades como motivo para `bindCityState(...rebuildIndexes:true)` ([city_sim_bridge.js:283](../js/city_sim_bridge.js#L283)). Essa rotina reconstrói índices de cidadãos e prédios, verifica habilidades/idades, invalida educação e habitação e executa rotinas de normalização de outros domínios ([city_state.js:386](../js/city_state.js#L386)).

**Prova:** cidade real inicial, grafo e ponte reais, pausada e sem WebGL. Um único objeto de planta muda escala visual e incrementa a revisão, reproduzindo a notificação usada pelo crescimento. População, quantidade de entidades e prédios permanecem constantes. Duas cópias recebem o mesmo delta; no controle, a revisão é reconhecida antes do receive para suprimir apenas o rebind.

| População | Receive médio atual | Controle sem rebind | CPU atual / controle |
| ---: | ---: | ---: | ---: |
| 256 | 2,09 ms | 1,02 ms | 2,09 / 1,00 ms |
| 1.024 | 6,30 ms | 4,27 ms | 6,40 / 4,20 ms |

Cada ramo teve oito aquecimentos e 20 amostras, com ordem alternada. O atual fez 28 ciclos de reconstrução; o controle, zero. A contagem de pessoas e a atualização visual da planta coincidem. Isso não prova equivalência de todo o estado nem valida suprimir o rebind genericamente.

**Implicação:** o custo comprovado é secundário, aproximadamente 1–2 ms adicionais nesse cenário inicial, pago na thread da interface. A normalização também consulta históricos, mas não foi medida sua amplificação com cidades antigas.

**Direção de correção e aceitação:** revisões distintas para representações visuais, população, prédios/layout e esquema restaurado. Uma mudança apenas de estágio vegetal deve atualizar a representação sem reconstruir índices de emprego/família. Construção, nascimento, morte, migração, demolição e restauração continuam precisando invalidar os índices correspondentes.

[Probe](investigations/performance-2026-12-08/bind-invalidation.mjs) · [Dados](investigations/performance-2026-12-08/bind-invalidation-results.json).

## 6. Crimes sem vínculo de corrupção fazem busca de corrupção todo minuto

**Causa nova e específica:** `updateCourtCases` chama `syncCorruptionOutcome` para todos os casos, inclusive encerrados ([city_justice.js:1750](../js/city_justice.js#L1750)). A rotina percorre `politics.corruption.find` mesmo quando `details.corruptionCaseId` não existe ([linha 1484](../js/city_justice.js#L1484)). O catálogo político chega a 128 entradas; portanto todos os crimes comuns podem pagar 128 comparações inúteis por minuto.

O crescimento do backlog judicial e o antigo custo de `caseRecord` já estavam identificados em `performance-lod-32.md`. Este relatório não os apresenta como novidade. O mecanismo novo medido é o cruzamento sem vínculo com a corrupção.

**Prova isolada:** 8.192 casos não relacionados a corrupção × 128 registros produzem exatamente 1.048.576 comparações por lote. O método real consome 1,15–1,24 ms de CPU por lote; um guard experimental de ID ausente, 0,08–0,10 ms. O probe completo de `justice.updateMinute` confirma as chamadas, mas apresentou grande variação nos tempos e não fundamenta porcentagem de ganho global.

**Direção de correção e aceitação:** retornar antes do lookup quando o vínculo não existe; quando existe, sincronizar por mudança do resultado judicial ou usar índice por ID. Preservar condenação, absolvição, anulação e reabertura. Não remover casos históricos para resolver a consulta.

[Probe isolado](investigations/performance-2026-12-08/simulation/corruption-miss.mjs) · [Dados](investigations/performance-2026-12-08/simulation/corruption-miss-results.json) · [Probe do scheduler](investigations/performance-2026-12-08/simulation/closed-cases.mjs).

## 7. Online mantém encerramentos no conjunto percorrido a cada evento

**Causa:** `transferUpdate` remove transferências terminais de `transfers`, mas as mantém em `rawTransfers` ([world_net.js:300](../js/world_net.js#L300)). `syncVessels` percorre todo esse mapa em cada atualização para descobrir as poucas transferências ainda ativas ([linha 280](../js/world_net.js#L280)). O arquivo histórico cresce e o trabalho corrente continua dependendo dele.

**Prova:** métodos reais, duas cidades, histórico sintético pré-carregado para excluir o custo de montagem. Com 30.000 transferências já concluídas, 100 novos encerramentos levam 74,62 ms agregados. Ao final há zero transferências ativas, mas 30.100 payloads retidos; uma sincronização visita todos os 30.100. A representação JSON dos payloads simples soma 8.465.981 bytes. Esse valor não mede RAM, rede nem FPS.

O custo por evento cresce linearmente com o histórico; se cada nova transferência encerra e permanece, o total de varreduras ao longo da sessão cresce quadraticamente no número de encerramentos. Não foi medida a taxa real de eventos numa sessão online longa. No servidor também há `history.push` sem poda residente; esse caminho foi observado, sem benchmark próprio.

**Direção de correção e aceitação:** sincronizar navios a partir do conjunto ativo; manter encerramentos em arquivo com retenção e reconciliação explícitas. Com zero transferências ativas, acrescentar histórico encerrado não deve aumentar o custo de sincronização. Reconexão, idempotência, save/ledger e reconciliação precisam continuar funcionando.

[Probe](investigations/performance-2026-12-08/lifecycle/network-retirement.mjs) · [Dados](investigations/performance-2026-12-08/lifecycle/network-retirement-results.json).

## Controle natural: quais cargas realmente apareceram

O controle gerou uma cidade, transferiu/restaurou o estado pelo grafo real e executou 2.880 minutos autônomos, com 256 moradores, mapa 128, preset 1, seed 1337, passo 0,25 s e sem fast-forward. A aleatoriedade ambiente foi semeada; limites de planejamento por tempo real continuam sujeitos ao host. Não houve V8 profiler nem renderização; wrappers temporários mediram chamadas de domínio.

| Métrica | Inicial | Final após dois dias simulados |
| --- | ---: | ---: |
| Moradores | 256 | 256 |
| Prédios | 8 | 19 |
| Casos judiciais | 0 | 144, todos `unreported` |
| Registros de corrupção | 0 | 1 |
| Definições/lotes/ordens de recursos | 0 / 0 / 0 | 0 / 0 / 0 |

Foram 33,30 s de parede e 33,26 s de CPU. Justiça somou 596,86 ms, aproximadamente 1,8% do tempo; extração, 74,39 ms. `pendingFor` foi chamado 15.833 vezes mesmo com a lista de ordens vazia. O maior update medido foi 111,17 ms no minuto 481. Os novos mecanismos de histórico não explicam esse pico inicial porque seus históricos ainda estavam vazios.

Esse controle impede concluir que o stress de 20 mil lotes ou 8 mil ordens já está presente em qualquer partida. Não se extrapolou uma taxa linear de crescimento nem se atribuiu ganho de FPS aos controles isolados.

[Probe natural](investigations/performance-2026-12-08/simulation/natural-growth.mjs) · [Dados](investigations/performance-2026-12-08/simulation/natural-growth-256-results.json).

## Ordem prática de ação

1. **Corrigir o significado dos contadores gráficos.** Medir contagens por frame lógico e por passe, mantendo CPU, GPU e memória como medidas distintas. Acrescentar cardinalidades de lotes/ordens ativas e históricas às capturas do estado analisado permite saber se os riscos de escala já se materializaram.
2. **Tratar o ciclo de vida dos recursos em conjunto.** Índices de ordens ativas removem o multiplicador pelos trabalhadores; contrato de arquivo/transporte da proveniência remove a dependência do encoder em toda produção passada. São responsabilidades diferentes e precisam de provas próprias de preservação.
3. **Medir os atlas no dispositivo com problema.** Com o caminho de rastros ativo, eles são o maior orçamento gráfico novo quantificado nesta análise. Confirmar primeiro essa ativação, pois o preset mobile pode pulá-la. Uma mudança de alocação sob demanda ou por regiões deve ser comparada com imagens e medições de GPU/memória reais.
4. **Aplicar os ajustes menores conforme o cenário.** Separar invalidações do espelho, evitar lookup judicial sem vínculo e usar transferências ativas no online. O ganho da consulta judicial foi medido isoladamente, e a Justiça teve baixo peso no controle natural. O achado online exige uma sessão conectada com histórico extenso; não houve medição de uma implementação alternativa.

## Reprodução e verificação

Execute na raiz do checkout. Os scripts sob `lifecycle` gravam os JSONs ao lado deles; os demais permitem redirecionamento ou arquivo de saída explícito.

```sh
node docs/investigations/performance-2026-12-08/lifecycle/resource-retirement.mjs
node docs/investigations/performance-2026-12-08/simulation/extraction-orders.mjs /tmp/suburban-extraction-orders.json
node docs/investigations/performance-2026-12-08/render/terrain-track-atlas.mjs
node docs/investigations/performance-2026-12-08/render/profiler-render-counters.mjs /tmp/suburban-three-0.160.0.mjs
node docs/investigations/performance-2026-12-08/bind-invalidation.mjs . /tmp/suburban-bind-invalidation.json
node docs/investigations/performance-2026-12-08/simulation/corruption-miss.mjs /tmp/suburban-corruption-miss.json
node docs/investigations/performance-2026-12-08/lifecycle/network-retirement.mjs
node docs/investigations/performance-2026-12-08/simulation/natural-growth.mjs 256 2880 /tmp/suburban-natural-growth.json
```

O arquivo Three opcional é a fonte minificada de `https://esm.sh/three@0.160.0/es2022/three.mjs`; o SHA e a implementação de contagem usados estão preservados no JSON. Sem esse argumento, o probe dos contadores executa um modelo explícito do contrato de reset, sem reconfirmar a biblioteca. Não há dependência nova incorporada ao produto.

Os probes foram executados, incluindo asserções de contagem/retenção/controle presentes neles. Verificação de sintaxe dos scripts e `git diff --check` passaram. A suíte integral do produto não foi executada: a entrega acrescenta somente diagnóstico, scripts de investigação e resultados. Os ensaios não demonstram uma correção aplicada nem equivalência global de uma futura implementação.
