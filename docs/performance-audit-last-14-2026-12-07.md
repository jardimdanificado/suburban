# Auditoria de performance dos últimos 14 commits — 7 de dezembro de 2026

As correções e suas medições estão em [performance-fixes-2026-12-07.md](performance-fixes-2026-12-07.md). O texto abaixo preserva o diagnóstico original.

Há quatro mecanismos recentes com desperdício demonstrado: fotografias eleitorais carregam animações e roupas que não usam; a ocupação escolar é recalculada por aluno; anúncios enumeram superfícies descartadas; e mover a câmera refaz fotografias inalteradas. Dois problemas anteriores ampliam o custo com a duração e o tamanho da cidade: entidades destruídas permanecem no registro transportado e o encoder percorre o grafo mesmo quando não envia nenhum nó alterado.

O carregamento dos retratos e a ocupação escolar merecem a primeira rodada de correção. Para sessões longas, a aposentadoria das entidades e o contrato de sincronização precisam ser tratados juntos. Há também trabalho redundante na interpolação interior, mas o experimento que removeu parte dele não demonstrou ganho de CPU; esse item não deve desviar esforço dos demais.

Esta entrega é um diagnóstico com reproduções e propostas de correção estrutural. Não contém alterações no código do produto. Alterações paralelas encontradas no workspace foram preservadas. Os achados se referem ao commit abaixo; alguns probes foram reconfirmados em cópia isolada desse commit.

## Escopo e método

- HEAD: `9eaa8b0fa4217d1f67805fa9c53f42776e97af78`.
- Base anterior aos 14 commits: `992ca639f98334956752bb53c2dbdfc28aa6e404`.
- Diferença: 221 arquivos, 19.173 inserções e 1.370 remoções.
- Ambiente: Node.js `v24.21.0`; Three.js `0.160.0` real nos probes de modelos. Não houve medição de FPS nem tempo de GPU.
- Três investigações paralelas cobriram renderização, simulação e ponte/estado. Uma revisão adicional questionou os métodos e corrigiu as interpretações de snapshots, interpolação e tamanhos de dados.
- Foram usados caminhos reais do produto com fixtures isoladas, contagens de operações, uma comparação intercalada de cidades e um perfil V8 de uma cidade durante o segundo dia. Os probes delimitam seu cenário; seus tempos não são porcentagens de ganho no jogo completo.

Os dados completos estão em [results.json](investigations/performance-2026-12-07/results.json). Os scripts correspondentes estão na [pasta da investigação](investigations/performance-2026-12-07/).

| Commit | Área examinada | Resultado relevante |
| --- | --- | --- |
| `9eaa8b0` | Uniforme durante o expediente | Nenhum gargalo prioritário demonstrado nessa mudança. |
| `3282d12` | Roupas, cabelos, efeitos, nomes e textos | Mais cortes de roupas amplificam a preparação de cada pose usada nos retratos. |
| `89c9dd4` | Barbearia, cabelos e efeitos | Verificados carregamento e caminhos de execução; nenhum achado independente com impacto demonstrado. |
| `1bf976b` | Educação, fonte e serviços | Contratação docente não elimina as varreduras por aluno introduzidas antes. |
| `30bcd47` | Educação, retratos, torres e planejamento | Introduz ocupação escolar sem índice; amplia retratos para poses de vários clips. |
| `3a3321f` | Retratos eleitorais | Introduz o acoplamento da foto ao carregamento de animação e o descarte do cache por visibilidade. |
| `834ceb5` | Desenvolvimento, economia, anúncios e efeitos | Examinação dos consumidores e da cadência dos mecanismos novos. |
| `312f8d0` | Letreiros | Nenhum gargalo prioritário isolado e comprovado. |
| `e9e2970` | Pessoas em fazendas verticais | Verificado no contexto da renderização interior. |
| `dce7ace` | Bandeiras, acesso e filas | Verificados consumidores e caches; nenhum achado independente prioritário. |
| `bf0e862` | Anúncios e uniformes | Introduz busca de anúncios que enumera superfícies gerais antes de filtrar. |
| `74d7c10` | Circulação econômica | Perfil global não permite atribuir uma regressão a esse commit. |
| `9a75b8f` | Geração de textos e comércio | Expansão examinada; não apareceu como causa dominante do perfil de execução. |
| `c3cc5ac` | Portas e interpolação interior | Unifica a timeline e acrescenta trabalho de amostragem; parte das consultas externas é redundante. |

Ausência de achado nessa tabela significa ausência de evidência suficiente nesta auditoria, não garantia de custo zero.

## 1. P1 — Uma fotografia estática carrega clips inteiros e todo o catálogo de roupas

**Origem:** `3a3321f`; amplificado por `30bcd47` e pela ampliação das roupas em `3282d12`.

`createCampaignPortraitModel` precisa de uma pose com camisa estampada, mas chama `ensureClipLoaded(pose.clip)` quando ela falta ([city_campaign_portraits.js](../js/city_campaign_portraits.js#L39)). O carregador busca todos os frames do clip e chama `_processLoadedFrame` para cada um ([city_citizen_models.js](../js/city_citizen_models.js#L685)). Essa preparação cria corpo, saias, vestidos e as 26 roupas da pose, além de combinações. O `yieldFrame` ocorre depois de uma pose inteira, e as fontes ficam retidas nos mapas de modelos.

O seletor fotográfico usa a identidade da decoração, não somente a do candidato. Materiais diferentes podem requisitar clips diferentes, incluindo cinco danças, mesmo sem ninguém dançando no mundo.

**Prova:** nove decorações normais, com IDs `1, 2, 4, 6, 7, 8, 9, 18, 55`, requisitaram nove clips ainda não carregados. O probe usa os OBJ reais, Three.js real e `createCampaignPortraitModel`; não executa fotografia nem GPU.

| Fontes retidas | Antes das solicitações | Depois |
| --- | ---: | ---: |
| Poses | 12 | 82 |
| Conjuntos de roupas | 312 | 2.132 |
| Geometrias fonte | 573 | 3.793 |
| Bytes em ArrayBuffers únicos dos atributos | 21.777.120 | 146.008.080 |

São **124.230.960 bytes adicionais**, aproximadamente 118,48 MiB, apenas nos atributos fonte examinados. A soma foi conferida por identidade de TypedArray, identidade de ArrayBuffer e união dos intervalos referenciados; não há dupla contagem por aliasing neste caso. Isso não representa RAM total do processo nem memória de GPU.

Duas execuções registraram 2,76–3,13 s de CPU da thread para a carga. A maior preparação síncrona de uma pose foi 85,61–106,87 ms. A espera entre poses não impede essas tarefas longas.

**Correção estrutural:** separar a fonte de fotografia do carregamento de animação. Preparar somente a pose e as peças que a foto usa; compartilhar fontes imutáveis; limitar a fila de preparação e a retenção. Se uma operação indivisível exceder o orçamento da UI, separá-la em etapas ou executá-la fora da thread principal. O experimento anterior de roupas preguiçosas em [performance-lazy-citizen-outfits-experiment.md](performance-lazy-citizen-outfits-experiment.md) foi rejeitado; não repetir uma reescrita global sem medir.

**Critério de aceitação:** requisitar uma fotografia não carrega frames alheios nem roupas não utilizadas. Preservar pose, corpo, camisa, boné, identidade partidária, atualização do emblema e aparência do retrato. Medir preparação síncrona e bytes únicos antes/depois.

Probes: [campaign-load.mjs](investigations/performance-2026-12-07/campaign-load.mjs), campos `campaignLoad` e `campaignLoadUnique` dos resultados.

## 2. P1 — A escola recalcula a ocupação global para cada aluno e comparação de salas

**Origem:** `30bcd47`; a ampliação posterior do atendimento docente mantém o mecanismo.

`roomOccupancy` filtra `city.citizens` para consultar uma sala ([city_education.js](../js/city_education.js#L106)). `route` repete a consulta para todas as salas e nas duas pontas de cada comparação do `sort`; depois filtra a cidade inteira para contar alunos no andar. Durante a aula, `perform` refaz e ordena a lista de presentes no andar para cada aluno ([linha 135](../js/city_education.js#L135)). Cada escola atende poucos alunos, mas suas consultas continuam dependendo da população inteira.

**Prova:** fixture de `CityEducation` com 20% de alunos de 12 anos, três professores presentes e pagos, nove salas e até 36 alunos por escola. Todos foram agendados e produziram frequência. Rotas estão disponíveis; o tempo exclui A*, geração do mundo e renderização. Contagens foram coletadas separadamente dos tempos.

| População / alunos | Visitas globais para distribuir a turma completa | Tempo da distribuição | Visitas por minuto de aula | Tempo por minuto |
| --- | ---: | ---: | ---: | ---: |
| 256 / 51 | 496.640 | 4,60 ms | 13.056 | 0,39 ms |
| 512 / 102 | 1.944.576 | 22,66 ms | 52.224 | 1,11 ms |
| 1.024 / 204 | 7.682.048 | 82,97 ms | 208.896 | 2,89 ms |
| 2.048 / 409 | 30.326.784 | 335,43 ms | 837.632 | 10,68 ms |
| 4.096 / 819 | 121.430.016 | 1.452,67 ms | 3.354.624 | 36,47 ms |

O custo cresce aproximadamente com o quadrado da população quando a proporção de alunos é mantida. A distribuição completa pode ser espalhada pelas decisões de vários minutos; **82,97 ms não é uma medição de um tick real completo**. A presença, entretanto, repete a varredura a cada minuto de aula. As duas últimas linhas mostram escala, não uma população necessária para reproduzir o problema.

**Correção estrutural:** índices transitórios por escola, sala e andar, distinguindo matrícula, reserva em trânsito e presença. Contar cada conjunto uma vez e atualizar a reserva durante cada atribuição. Selecionar a sala em uma passagem com o mesmo desempate; calcular o rank dos presentes por andar uma vez por fase, respeitando mudanças ocorridas durante a fase.

**Critério de aceitação:** preservar quatro alunos por sala, 12 por professor, reserva em trânsito, salário e presença física do docente, chegada real à cadeira, ordem de IDs, limite diário e uma frequência por minuto. Interrupção, troca de escola, aniversário, destruição e restauração precisam invalidar ou atualizar o índice. Trocar `filter` por `for` não resolve a escala.

Probes: [education-routing.mjs](investigations/performance-2026-12-07/education-routing.mjs) e [education-attendance.mjs](investigations/performance-2026-12-07/education-attendance.mjs).

## 3. P1 — Entidades aposentadas continuam como raízes vivas do transporte

**Origem:** anterior aos 14 commits. O registro de criação no worker já aparece em `4c576fb`, de 23 de outubro de 2026.

A criação acrescenta entidades a `state.entities` ([city_sim_worker.js](../js/city_sim_worker.js#L157)). A remoção de vegetação marca `destroyed` e retira a planta dos índices, mas não desse array ([city_nature.js](../js/city_nature.js#L99)). O encoder só libera objetos que deixam de ser alcançáveis; a limpeza periódica não pode coletar um objeto ainda alcançado pela raiz ([city_state.js](../js/city_state.js#L265)).

**Prova causal:** 10.000 ciclos reais de `nature.spawn/remove`, com log suprimido para isolar o registro. O estado vivo continua com 432 plantas e 773 entidades ativas. Dois grafos diferem somente pela inclusão das entidades aposentadas na raiz experimental.

| Raiz experimental | Entidades | Nós retidos | Tamanho JSON inicial de referência | Encode médio sem mudanças |
| --- | ---: | ---: | ---: | ---: |
| Registro atual | 10.774 | 46.926 | 6.926.083 bytes | 42,74 ms |
| Somente entidades ativas | 773 | 6.922 | 1.341.351 bytes | 6,97 ms |

O hash do estado vivo restaurado coincide: `b1534168dd75d2c2510852bb716f2208139e291f8042bc926c241db7a464d266`. Isso comprova o custo do registro neste ciclo vegetal. Não determina quantos dias reais levam a 10.000 remoções nem demonstra que qualquer entidade destruída pode ser descartada.

O perfil natural de dois dias também observou o registro crescer de 1.032 para 1.870 entidades, das quais 566 destruídas ao final, com a população em 256. É confirmação de ocorrência durante a simulação; não é projeção linear de vazamento de RAM.

**Correção estrutural:** definir aposentadoria de entidade, separar registro ativo de arquivo histórico e transportar referências históricas por identidade ou registros compactos. A política precisa tratar referências legítimas em crimes, família, propriedade, logística, migração e salvamento. Não aplicar um `filter(!destroyed)` genérico como solução.

**Critério de aceitação:** com população e mundo vivos estabilizados, o registro ativo e o grafo não crescem proporcionalmente a todas as remoções passadas. Salvar/restaurar, consultar históricos e concluir migrações preservam identidade e vínculos.

Probe: [retired-entities.mjs](investigations/performance-2026-12-07/retired-entities.mjs).

## 4. P2 — O delta vazio economiza envio, mas ainda descobre mudanças percorrendo a cidade inteira

**Origem:** anterior aos 14 commits. Não foi demonstrada regressão desse mecanismo no intervalo.

`CityStateGraph.encode` visita o grafo a partir da raiz e consulta referências de arrays e campos para descobrir diferenças ([city_state.js](../js/city_state.js#L107), [arrays](../js/city_state.js#L190)). Nós imutáveis têm atalhos, mas o restante mutável precisa ser examinado. A ausência de nós enviados é descoberta **depois** desse trabalho.

**Prova:** cidade de 512 moradores, mapa 128, seed 1337. O probe restaura `graph.apply` e `bindCityState`, configura a criação de entidades como o worker e só então aquece 96 minutos. Os 20 snapshots medidos mantêm `nodes:0` e `removed:0`.

| Medida | Base anterior aos 14 commits | HEAD em cópia isolada |
| --- | ---: | ---: |
| Nós retidos no grafo | 64.560 | 66.402 |
| Encode médio | 102,89 ms | 101,33 ms |
| CPU da thread no encode | 101,50 ms | 101,38 ms |
| Clone médio | 0,102 ms | 0,101 ms |
| Apply médio | 1,18 ms | 1,38 ms |

O custo demonstrado está na descoberta das mudanças no worker. Não está no clone desse pacote vazio nem no seu apply. `packedNeeds` ainda tem 49.152 bytes; delta de nós vazio não significa mensagem sem dados. Tamanhos derivados de `JSON.stringify` nos resultados são representações de referência, não bytes reais de `postMessage`.

As trajetórias das duas versões diferem; a tabela confirma a presença do custo nas duas, sem atribuir um ganho percentual à versão nova. Um probe inicial aquecia o objeto original; seus números de aproximadamente 71 ms foram substituídos pelos resultados acima, que usam o estado restaurado. A reconfirmação isolada de HEAD está em `snapshotRestoredPinnedConfirmation`; a primeira execução restaurada, de 99,13 ms, também foi preservada.

**Correção estrutural:** revisões e conjuntos de objetos modificados por domínio, com um contrato explícito entre simulação autoritativa e estado do observador. Atualizar estoques, vínculos, imóveis e agendas por mudança; manter checkpoint completo para salvamento, migração e recuperação. A mudança exige cobrir todos os escritores e uma reconciliação de segurança verificável. Apenas espaçar snapshots mantém o custo de cada travessia.

Probe: [snapshot-restored.mjs](investigations/performance-2026-12-07/snapshot-restored.mjs).

## 5. P2 — Um anúncio de parede valida chão e outras superfícies antes de descartá-los

**Origem:** `bf0e862`.

`advertisementSurfaces` chama `nearbyGraffitiSurfaces` com raio padrão 18 e filtra o tipo depois ([city_advertising_surfaces.js](../js/city_advertising_surfaces.js#L95)). O gerador geral constrói chão, retângulos, arrimos e paredes; cada candidato ainda consulta arte, cidadãos e trabalhos ([city_graffiti_surfaces.js](../js/city_graffiti_surfaces.js#L119)). O fluxo automático pede a lista inteira para usar `[0]` e a criação volta a enumerar para localizar a chave escolhida ([city_advertising.js](../js/city_advertising.js#L91)).

**Prova:** praça plana pavimentada, raio 18, sem paredes e sem missões. Pedir somente `wall` retorna zero resultados, mas faz 239.839 leituras de tile. Com 1.024 cidadãos, faz 1.039.360 verificações de missões e leva aproximadamente 14,50 ms por busca; com 256, faz 259.840 verificações e leva 11,03 ms. Tempos sem contador; contagens em rodada separada.

A fase automática pode examinar quatro empresas e seis tipos de superfície, a cada três horas simuladas. Os ramos têm custos diferentes e podem terminar cedo; não multiplicar 24 pelo custo do probe como previsão do pico real. Quando encontra candidato, a segunda enumeração é um desperdício adicional.

**Correção estrutural:** levar o seletor de superfície ao gerador e pular os ramos não solicitados. Indexar ocupações e reservas por região/superfície, em vez de varrer todos os cidadãos por candidato. Permitir seleção sem materializar toda a lista, preservando a ordem e os desempates. Reutilizar o candidato escolhido e revalidar existência, ocupação, autorização e preço antes de reservar dinheiro/material.

**Critério de aceitação:** pedir uma parede não gera candidatos de chão. Preservar papel sobre pintura, exclusão de portas/janelas/varandas, raio, acesso, ocupações, missões eleitorais e revalidação após reforma ou destruição.

Probe: [advertising-surfaces.mjs](investigations/performance-2026-12-07/advertising-surfaces.mjs). A investigação é da versão HEAD indicada; alterações paralelas posteriores nesse subsistema não foram sobrescritas.

## 6. P2 — Sair e voltar com a câmera refaz a mesma fotografia e textura

**Origem:** `3a3321f`.

`syncCampaignDecorations` mantém o mesh e a textura quando a decoração sai da vista, mas pula o registro de sua foto como ativa. Ao final do frame, remove essa entrada de `campaignPortraits` ([city_campaign_renderer.js](../js/city_campaign_renderer.js#L20), [limpeza](../js/city_campaign_renderer.js#L31)). Ao voltar, a foto inalterada parece ausente. O produto renderiza outra cena, chama `readRenderTargetPixels` síncrono e redesenha a textura do cartaz ([city_campaign_portraits.js](../js/city_campaign_portraits.js#L75)).

**Prova:** controle real de `syncCampaignDecorations`, geometria Three.js real e fronteira de GPU simulada. Uma decoração: primeira vista faz um readback; permanecer na vista mantém um; sair zera o cache sem remover o mesh; voltar faz o segundo readback; repetir faz o terceiro. Aparência, pose, bandeira e decoração não mudaram. O probe comprova chamadas redundantes, não sua latência na GPU.

**Correção estrutural:** cache da foto com identidade estável e vida vinculada às decorações/referências, ou política limitada de retenção independente da visibilidade. Usar a chave no mesh para evitar redesenho por mera troca da identidade do canvas. Orçar geração de fotos novas ou sujas, preservando a atualização assíncrona dos emblemas.

Probe: [campaign-cache.mjs](investigations/performance-2026-12-07/campaign-cache.mjs).

## 7. Prioridade menor — Consultas externas redundantes na timeline interior

**Origem:** `c3cc5ac`. A unificação da timeline corrige continuidade em portas e acrescenta suavização nos interiores. Esse comportamento deve ser preservado.

O caminho atual ativa a amostra antes dos metadados internos e a ativa novamente ao recebê-los. `sampleCitizenMotion` também consulta a grade de obstáculos antes de descobrir que o segmento é interno; `segmentClear` aceita esse segmento diretamente e `cornerClear` recusa o arredondamento interno ([city_sim_bridge.js](../js/city_sim_bridge.js#L43)).

No benchmark existente, com 1.024 pessoas em interiores, 300 pacotes e seis interpolações por pacote, o total passou de 287,96 ms na base para 1.636,96 ms em HEAD. **Essa razão inclui a funcionalidade nova e não isola uma regressão equivalente.** O hash interior muda intencionalmente; os exteriores coincidem. O contador `collision` mede chamadas a `_ensureBlockedGrid`, não colisões efetivamente testadas.

Foi feito um experimento conservador somente numa cópia temporária de HEAD: pular a consulta da grade quando todos os pontos são internos. As chamadas caíram de 2.764.800 para 307.200; os hashes das quatro trajetórias permaneceram iguais. Quatro processos em ordem controle/experimento/experimento/controle **não demonstraram ganho de CPU**: o total interior foi 1.635,73 / 1.981,83 / 1.561,64 / 1.424,84 ms. A nova verificação também tem custo. Não aplicar esse patch como otimização comprovada.

Qualquer revisão futura deve separar a amostragem da timeline da validação geométrica externa, consumir metadados internos antes da ativação e testar entrada, saída, escadas, pausa e teleporte. Os dados não justificam colocar esse trabalho acima dos seis mecanismos anteriores.

Experimento não aplicado: [indoor-obstacle-experiment.patch](investigations/performance-2026-12-07/indoor-obstacle-experiment.patch). Resultados em `motionWithinHeadExperiment`.

## Perfil amplo, hipóteses descartadas e validação

O perfil V8 usou 256 pessoas, mapa 128, seed 1337, 1.440 minutos de aquecimento e mais 1.440 medidos. A janela instrumentada consumiu 25,44 s; a execução dos cidadãos somou 12,75 s e todas as chamadas de `findPath`, 0,89 s. Esses valores são hierárquicos e não devem ser somados. Eles não sustentam tratar A* como explicação geral de toda lentidão. Escolha de tarefas, higiene, interiores, fauna e planejamento também consomem trabalho.

Esse perfil inclui instrumentação detalhada, profiler e duas coletas explícitas de lixo. O objeto inicial e a cidade refletida continuam retidos pelo script: seus números de heap **não são RAM de uma cidade**. Ele serve para localizar trabalho e observar registros; não para afirmar FPS ou throughput sem instrumentação.

A comparação intercalada de 256 pessoas por 720 minutos deu 12,55 s na base e 13,00 s em HEAD. Mudanças em nomes, aleatoriedade e regras produzem trajetórias distintas; **isso não prova uma regressão global de 3,6%**. Uniformes foram investigados: a consulta de empresas é indexada, e o histórico de fretes concluídos tem limite. Há scans horários, mas nenhum impacto prioritário foi demonstrado. Efeitos, letreiros, bandeiras e geração textual não produziram outro achado independente suficientemente comprovado nesta rodada.

As quatro suítes focadas de retratos, superfícies de anúncios, ponte interior e movimento parado passaram. `education.test.mjs` teve oito testes passando e três falhando ao criar a fixture `popular_housing`, com erro `Este espaço já pertence a um terreno cadastrado.` As mesmas três falhas foram reproduzidas na cópia isolada de HEAD, sem alterações do produto; ver [education-pinned-head.tap](investigations/performance-2026-12-07/education-pinned-head.tap). Não foi executada a suíte completa.

## Reprodução

Execute a partir da raiz do repositório. Cada probe aceita o checkout como primeiro argumento. Para repetir exatamente o código analisado, extraia `9eaa8b0` numa pasta separada e passe essa pasta. Os probes de retrato precisam de um módulo local real do Three.js `0.160.0` em `SUBURBAN_BENCH_THREE`; essa dependência não é incorporada ao relatório.

```sh
node docs/investigations/performance-2026-12-07/education-routing.mjs /caminho/checkout
node docs/investigations/performance-2026-12-07/education-attendance.mjs /caminho/checkout
node docs/investigations/performance-2026-12-07/advertising-surfaces.mjs /caminho/checkout
node docs/investigations/performance-2026-12-07/snapshot-restored.mjs /caminho/checkout 512 96
node docs/investigations/performance-2026-12-07/retired-entities.mjs /caminho/checkout
SUBURBAN_BENCH_THREE=/caminho/three.mjs node docs/investigations/performance-2026-12-07/campaign-load.mjs /caminho/checkout
SUBURBAN_BENCH_THREE=/caminho/three.mjs node docs/investigations/performance-2026-12-07/campaign-cache.mjs /caminho/checkout
SUBURBAN_BENCH_PACKETS=300 node scripts/benchmark-motion-receive.mjs /caminho/checkout
node --expose-gc docs/investigations/performance-2026-12-07/profile-day2.mjs /caminho/checkout /tmp/suburban-audit-profile
```

Os tempos são locais e variam com JIT, GC e agendamento. Repetir comparações em processos separados e alternar a ordem. Para decisões de implementação, exigir redução de operações e medição de CPU no mesmo estado, além da preservação de comportamento; uma contagem menor sozinha não basta, como mostrou o experimento de interiores.
