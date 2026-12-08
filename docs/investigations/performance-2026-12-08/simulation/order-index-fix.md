# Correção: consultas de ordens de extração por prestador

O histórico é preservado. `pendingFor` passou a usar um índice transitório de ordens ativas por `providerId`, mantido fora do grafo em um WeakMap. Cada prestador conserva a ordem dos registros originais e cada consulta devolve um array próprio. O índice é reconstruído no primeiro acesso de um minuto novo, ou após troca/crescimento do array e invalidação explícita. A dependência por minuto passa de histórico×chamadas de trabalho para histórico+chamadas+resultados retornados.

As mudanças de prestador, conclusão, cancelamento, nova ordem e reabertura invalidam o índice. O retorno de carga também invalida quando muda uma ordem já terminal para `awaiting-freight`. O escritor externo `CityEconomy.requestProductionResources` invalida ao concluir/cancelar. `CityStateGraph.apply` chama `invalidateOrderIndex` após aplicar um pacote, inclusive se o minuto não mudou e o array foi reescrito com o mesmo comprimento. Essa integração evita depender de `bindCityState` a cada delta.

Alterações diretas em fixtures são auditadas no minuto seguinte; para alteração direta no mesmo minuto, o chamador usa `invalidateOrderIndex()`. Não foram adicionados accessors aos registros, Proxy, campos serializados nem uma regra por tipo de empresa.

## Prova

A regressão de consultas repetidas foi executada na baseline `36d5cc3`: 2.048 registros terminais causaram 131.072 leituras em 64 consultas adicionais. Depois da correção, essas consultas fazem zero leituras históricas; avançar o minuto causa uma auditoria de 2.048 registros e as consultas seguintes reutilizam o resultado. O log RED está em `order-index-baseline-red.tap`.

Os 27 testes de `resource_order_index`, `city_resources` e `resource_industry_chains` passaram. Cobrem ordem/desempate, cópias retornadas, troca/append, troca real de prestador, término/cancelamento, reabertura por `requestId`, cancelamento por abastecimento independente, retorno de carga, frete, consumo e proveniência; o delta no mesmo minuto muda status e prestador e reescreve o array sem `bindCityState`. O índice não aparece no grafo. Sintaxe dos arquivos alterados e `git diff --check` passaram.

## Medição

`scripts/benchmark-resource-order-index.mjs` executa `extraction.work` real para trabalhadores de mercado, com três ordens ativas de outros prestadores e histórico terminal sintético. Cada lote avança `city.minute`, portanto inclui a auditoria do candidato. Executou 60 minutos por ensaio na ordem antes/depois/depois/antes. A baseline é o módulo `city_resource_extraction.js` de `36d5cc3` materializado em `/tmp`, com imports apontando para as mesmas dependências correntes do candidato.

| Registros terminais | Chamadas de trabalho por minuto | CPU média antes/minuto | CPU média depois/minuto |
| ---: | ---: | ---: | ---: |
|512|512|6,845ms|0,075ms|
|2.048|512|26,943ms|0,100ms|
|8.192|512|110,204ms|0,283ms|

Os hashes dos resultados coincidiram nos oito cenários. São tempos do subsistema isolado, não ganho global da simulação nem FPS. A cidade natural de dois dias da investigação não gerou ordens: estes números demonstram a correção da escala, sem afirmar que esse histórico já ocorre na cidade inicial.

Dados brutos: `order-index-comparison.json`; gate: `order-index-tests.tap`.
