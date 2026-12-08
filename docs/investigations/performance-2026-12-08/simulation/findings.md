# Simulação: mecanismos novos e limites

HEAD examinado: `36d5cc3`. Nenhum código de produto modificado. Node v24.21.0.

## Ordens históricas de extração entram no caminho de todo trabalhador

`city_economy.js:1286` chama `extraction.work` antes de saber se a empresa possui trabalho extrativo. `city_resource_extraction.js:88` chama `pendingFor`, que filtra a lista inteira de ordens (`:28`) inclusive concluídas/canceladas. A lista recebe `push` em `:26` e não tem retirada. Isso acopla o custo de um trabalhador em mercado ao histórico global de extrações.

O probe `extraction-orders.mjs` usa `work` e `pendingFor` reais, com histórico terminal sintético. Não mede simulação completa. Para 512 chamadas elegíveis de trabalho, 2.048 ordens terminais causam 1.048.576 leituras de status e 4,12–4,19 ms; 8.192 causam 19,19–19,43 ms. Um índice experimental vazio de ordens ativas conserva o retorno `undefined` em todas chamadas e consome aproximadamente 0,02–0,03 ms no último cenário. É demonstração da dependência desnecessária; nenhum índice foi implementado no produto. O FF2 pula certos trabalhadores bloqueados, portanto o multiplicador é trabalho efetivamente chamado, não a população.

Correção sugerida: índice transitório de ordens ativas por prestador, atualizado quando prestador/status mudam; separar arquivo de ordens e busca por requestId/ID. Preservar reabertura por requestId, devolução de carga, ordens processadas filhas e restauração. Evitar um filtro genérico por tipo de empresa: existe extração legítima de matéria-prima em fornecedores de vários tipos.

## Sincronização de corrupção roda para crimes sem vínculo de corrupção

O crescimento geral de casos e o antigo lookup por ID já foram identificados em `performance-lod-32.md:194–230`; esse diagnóstico genérico não é novidade. O mecanismo estreito novo é `CityJustice.updateCourtCases` (`city_justice.js:1752`) chamar `syncCorruptionOutcome` (`:1484`) para todo caso, inclusive encerrado. `syncCorruptionOutcome` executa `politics.corruption.find` mesmo quando `details.corruptionCaseId` inexiste. O catálogo político é limitado a128 (`city_government.js:379`), mas o produto casos×128 se repete todo minuto.

O probe isolado `corruption-miss.mjs` mede 8.192 crimes fechados sintéticos, sem vínculo: 1.048.576 comparações por lote, 1,149–1,240 ms CPU. O guard experimental de ID ausente reduz para 0,080–0,100 ms por lote. Não é ganho global de FPS. O probe full scheduler `closed-cases.mjs` comprova preservação dos hashes de registros e o custo dos scans históricos, mas seus tempos grandes têm variância; preferir a contagem e o probe isolado para atribuição causal.

Correção sugerida: descartar o lookup quando o ID não existe, e publicar mudanças de resultado judicial por revisão/evento quando o ID existe. Casos podem legitimamente reabrir; não excluir histórico judicial para obter o ganho.

## Ocorrência natural medida

`natural-growth.mjs` gerou estado restaurado pelo grafo real, mapa128, seed1337,256 moradores,2880 minutos com passos0,25s, sem FF nem profilerV8. Wrappers temporários mediram os módulos; não medem FPS. Foram33,30s de parede/33,26s CPU; o maior update foi111,17ms.

Casos cresceram0→59→108→128→144, todos `unreported` ao final, e corrupção0→1. Ordens, definições e lotes permaneceram0 durante esse cenário. Justiça somou596,86ms (cerca de1,8% do tempo), pico10,88ms; extração somou74,39ms, pico0,33ms; `pendingFor` foi chamado15.833 vezes mesmo sem ordens.

Logo: as causas de escala são demonstráveis, mas as cargas de2mil ordens/8mil casos NÃO foram atingidas nessa cidade durante dois dias. Não usar esses stress tests para afirmar que explicam a lentidão da cidade inicial. Uma cidade desenvolvida/save prolongado precisa confirmar cardinalidades e tempo exclusivo antes de priorizar frente ao gargalo dominante.

Dados: `extraction-orders-results.json`, `corruption-miss-results.json`, `closed-cases-results.json`, `natural-growth-256-results.json`. Todos probes são reversíveis e não alteram produto.
