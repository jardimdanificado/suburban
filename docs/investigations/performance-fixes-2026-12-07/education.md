# Ocupação e presença escolar

A distribuição deixa de consultar a população inteira para cada sala e comparação. Um índice transitório, fora do grafo salvo/transportado, agrupa matrículas por escola a cada minuto. Cada consulta reconcilia apenas os alunos daquela escola, preservando interrupções, chegada, saída, destruição e mudança de sala no mesmo minuto. Reservas por sala e por andar são atualizadas ao atribuir uma rota; ranks por ID só são refeitos quando muda o conjunto de presentes. Professores continuam sendo verificados no momento da consulta, incluindo pagamento e presença física.

`hourly` invalida o índice antes de mudar matrículas; `bindCityState` invalida após restaurar o estado. Trocar a população ou seu comprimento também força reconstrução. A seleção de sala usa uma passagem, com os mesmos critérios de ocupação, andar e ID. O limite de quatro alunos por sala e de 12 por professor inclui alunos em trânsito.

O probe [education.mjs](education.mjs) avança o minuto em cada rodada, incluindo a reconstrução do índice. A baseline usa `CityEducation` do commit `9f39340`; as demais dependências são as mesmas. CPU medida com `process.threadCpuUsage`. Os resultados estão em [education-results.json](education-results.json).

| População / alunos | Fase | CPU da thread antes | CPU da thread depois | Visitas globais antes | Visitas globais depois |
| --- | --- | ---: | ---: | ---: | ---: |
| 256 / 51 | Distribuição | 6,83 ms | 0,50 ms | 496.640 | 256 |
| 256 / 51 | Presença | 0,34 ms | 0,55 ms | 13.056 | 256 |
| 1.024 / 204 | Distribuição | 81,16 ms | 1,33 ms | 7.682.048 | 1.024 |
| 1.024 / 204 | Presença | 2,76 ms | 1,81 ms | 208.896 | 1.024 |
| 4.096 / 819 | Distribuição | 1.384,90 ms | 6,78 ms | 121.430.016 | 4.096 |
| 4.096 / 819 | Presença | 53,20 ms | 5,17 ms | 3.354.624 | 4.096 |

O índice tem custo fixo: neste processo, a presença com 256 habitantes ficou 0,21 ms mais cara por minuto de aula. A redução de CPU aparece com turmas maiores; a distribuição melhora nos três tamanhos. A contagem global cobre tanto `filter` quanto iteração com `for`, coletada em rodada separada. Todos os alunos foram agendados, e a frequência total coincide antes/depois. Estes são custos de subsistemas em fixture, não FPS nem um tick completo.

Validação: quatro testes em `education_index.test.mjs` cobrem operação global única, balanceamento, trânsito, capacidade docente, interrupção, destruição, troca de escola, população substituída, invalidação, ordem de IDs, atualização de rank, chegada, professor ausente/não pago e limite diário. Os oito testes funcionais de educação que já passavam continuam passando; as três falhas da fixture `popular_housing` permanecem com o mesmo erro preexistente (`Este espaço já pertence a um terreno cadastrado`). As dez verificações de `municipal_office_retail.test.mjs` e os três testes de migração infantil passam.

```sh
node tests/education_index.test.mjs
node tests/education.test.mjs
node tests/municipal_office_retail.test.mjs
node tests/child_migration.test.mjs
node docs/investigations/performance-fixes-2026-12-07/education.mjs /caminho/checkout
```
