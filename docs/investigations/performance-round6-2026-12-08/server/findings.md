# Rotas da migração diária: eliminar reconstrução cúbica

`_processAutonomousMigrations()` reconstruía o mapa de todas as rotas para cada cidade de origem e só depois filtrava suas saídas. Com N cidades online, a rodada criava N² × (N − 1) objetos de rota, embora consultasse apenas N × (N − 1) destinos. `routeFor()` também construía o mapa completo para uma única consulta.

`routes(originCityId)` agora pode construir somente as saídas da origem. A chamada sem argumento continua produzindo o mapa completo. A migração usa o escopo por origem, e `routeFor()` o utiliza para argumentos string sem o separador `>`. IDs contendo esse separador conservam o caminho completo, preservando colisões e ordem de inserção do mapa anterior. Não há cache persistente: cada origem obtém novamente a topologia após os `await` da origem anterior.

## Medição da implementação final

[`route-scope-results.json`](./route-scope-results.json) registra a comparação da baseline `8e7f872` com a implementação incorporada em `8d18e67`, em Node v24.21.0. O runner [`compare-route-scope.mjs`](./compare-route-scope.mjs) executa a rotina real de migração autônoma, com todas as cidades online e vencidas para revisão diária. Usa dois aquecimentos por variante e ordem ABBA ABBA; os números abaixo são a média de quatro blocos por variante.

| Cidades | Consultas preservadas | Parede antes | Parede depois | Redução |
| --- | ---: | ---: | ---: | ---: |
| 8 | 56 | 0,265 ms | 0,080 ms | 69,9% |
| 32 | 992 | 7,326 ms | 0,456 ms | 93,8% |
| 64 | 4.032 | 54,822 ms | 1,955 ms | 96,4% |
| 128 | 16.256 | 580,235 ms | 6,354 ms | 98,9% |

Em 128 cidades, a CPU da thread caiu de 577,697 para 6,248 ms por rodada. Os blocos pequenos ficam próximos da resolução do contador de CPU e não sustentam uma comparação útil por esse contador. Todos os quatro blocos otimizados ficaram abaixo dos quatro blocos da baseline em cada tamanho. Os hashes de consultas, argumentos, ordem, dias revisados, transferências e histórico coincidem em todos os tamanhos; o cálculo do hash ocorre fora da medição.

As respostas RPC são imediatas e indicam que não há morador elegível. O benchmark isola a construção de rotas e o despacho das consultas; não inclui rede real, simulação das cidades, trabalho de efetivar uma migração, disco ou renderização. O ganho reduz o custo desta rodada do servidor e não mede FPS nem a latência total de um mundo conectado. As consultas aos destinos continuam quadráticas.

## Verificação

[`route-scope-red.tap`](./route-scope-red.tap) registra a regressão contra a implementação anterior. [`route-scope-gate.tap`](./route-scope-gate.tap) registra **21 testes aprovados, zero falhas**, incluindo os três novos casos de escopo, colisões/coerção no lookup e mudanças de topologia durante um `await`, além dos testes existentes de comércio, migração, persistência e serialização dos ticks.

```sh
node --test --test-isolation=none tests/world_server_route_scope.test.mjs tests/world_server.test.mjs tests/world_tick_serialization.test.mjs
node --check server/world_server.mjs
```

A checagem de sintaxe passou na revisão final. Nenhuma alteração adicional de produção foi necessária.
