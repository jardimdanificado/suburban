# Sujeira offline: reteste e redução de trabalho

A suspeita de competição com a compilação do APK tornou a rejeição inicial do cache insuficiente isoladamente. O reteste em oito processos sequenciais, nas ordens ABBA e BAAB, manteve os hashes mas confirmou que aquela implementação de `WeakMap` aumenta o custo: **+5,5% de CPU da thread principal**, combinando as duas ordens. Não foi incorporada.

Duas alterações menores tiveram resultado melhor: calcular a altura dos alvos de respingo apenas quando entram no raio de 1,6 unidade, memoizando durante aquela passagem; e evitar conversão decimal para valores de sujeira já iguais a zero. A posição e a altitude são capturadas ao construir o índice; o memo termina no fim do update. A lavagem preserva arredondamento dos valores não zerados, normalização de `-0`, remoção de tinta, higiene, roupa, poluição e comportamento com frações não finitas.

No cenário real de 512 habitantes, uma contagem separada encontrou 171.017 lavagens em 120 minutos. Das 1.717.730 células de fontes e zonas processadas, **1.536.058 (89,4%) já eram zero**. Não há alteração de cadência, quantidade ou geometria de contatos.

## Comparação final

Referência: `6c3b4e1` com a correção de retenção do conjunto de banho da retomada anterior. Ela remove cidadãos ao sair da água, tornar-se inelegíveis ou desaparecer da cidade. Essa correção está em ambas as variantes, portanto os números abaixo medem somente altura sob demanda e arredondamento de zeros. Node v24.21.0, 1×, `dt=1/60`, 512 habitantes, aquecimento de 120 minutos, mais 120 minutos medidos por execução.

| Carga | CPU antes → depois, média de duas execuções | Redução |
| --- | ---: | ---: |
| Cidade inicial, simulação inteira sem timers de sujeira, ABBA | 8.862,85 → 8.402,40 ms | **5,2%** |
| Cidade inicial, somente sujeira, BAAB com timers | 2.745,22 → 2.298,45 ms | **16,3%** |
| Cidade desenvolvida, somente sujeira, BAAB com timers | 1.241,11 → 1.155,87 ms | **6,9%** |
| Cidade desenvolvida, simulação inteira, mesma BAAB com timers | 6.903,80 → 6.838,30 ms | 0,9% |

A cidade inicial usa seed 1337, preset 1, mapa 128. A cidade desenvolvida parte do checkpoint local `/tmp/suburban-developed-512/developed-state.json`, com aquecimento adicional. O ganho total da desenvolvida é pequeno diante da variação entre amostras; o resultado mais consistente é a redução dentro da sujeira. A CPU total da inicial com timers caiu 4,3%, corroborando a comparação sem instrumentação. Os hashes SHA-256 de estado completo, estado observado e fauna coincidiram em todas as variantes de cada carga.

O RNG ambiente é fixo e os orçamentos de decisão baseados em `performance.now()` são desativados igualmente, para comparar trabalho equivalente. Os tempos usam o relógio real de `node:perf_hooks` e `process.threadCpuUsage()`. Essa configuração demonstra equivalência e custo sob trabalho controlado, sem medir os limites de planejamento usados com o relógio ao vivo. Durante as comparações, os agentes não executaram outros benchmarks simultaneamente. Isso não garante exclusividade sobre toda a máquina; tempo de parede e CPU da thread ficaram próximos. Os resultados excluem renderização, GPU e transporte de worker, e não são percentuais de FPS.

## Reproduzir

Criar duas cópias isoladas. A referência é `git archive 6c3b4e1`, com `baseline-wash-set.patch` aplicado; o candidato usa os arquivos atuais. `source-hashes.json` identifica exatamente os módulos usados. Para avaliar o cache rejeitado, aplicar `rejected-stationary-cache.patch` somente em outra cópia da referência.

```sh
node docs/investigations/performance-offline-dirt-2026-12-10/compare.mjs BEFORE_ROOT AFTER_ROOT /tmp/dirt-total.json
DIRT_PROFILE=1 DIRT_ORDER=candidate,baseline,baseline,candidate node docs/investigations/performance-offline-dirt-2026-12-10/compare.mjs BEFORE_ROOT AFTER_ROOT /tmp/dirt-phases.json
DIRT_PROFILE=1 DIRT_FIXTURE=/tmp/suburban-developed-512/developed-state.json DIRT_ORDER=candidate,baseline,baseline,candidate node docs/investigations/performance-offline-dirt-2026-12-10/compare.mjs BEFORE_ROOT AFTER_ROOT /tmp/dirt-developed.json
```

O harness executa cada amostra em um processo separado, verifica o hash do grafo completo e aceita `DIRT_MINUTES`, `DIRT_WARMUP` e `DIRT_SEED`. O checkpoint desenvolvido não é incluído; outro checkpoint pode ser usado, mas terá outro estado e outros tempos. Os JSONs desta rodada foram preservados a partir dos harnesses temporários usados na investigação; o harness reutilizável acima recebeu um smoke check com paridade.

[Resultados iniciais](investigations/performance-offline-dirt-2026-12-10/fresh-results.json), [cidade desenvolvida](investigations/performance-offline-dirt-2026-12-10/developed-results.json), [cache ABBA/BAAB](investigations/performance-offline-dirt-2026-12-10/cache-summary.json), [contagem da lavagem](investigations/performance-offline-dirt-2026-12-10/wash-zero-counts.json).

## Validação e limite restante

Passaram `environment_dirt`, `localized_dirt_zones`, `city_weather` e `city_weather_exposure`, além de sintaxe e `git diff --check`. As regressões novas cobrem mudança de altura entre updates, saída da água e preservação dos efeitos da lavagem. Uma comparação adicional de lavagem preservou o resultado em 99 combinações de valores e frações, incluindo não finitos. Revisão independente do diff não encontrou regressões acionáveis. A suíte completa não foi repetida.

A sujeira ainda percorre animais e veículos e constrói o índice de alvos quando há respingo. Esses custos continuam candidatos a uma próxima investigação. As alterações desta rodada reduzem o gargalo, sem afirmar que ele foi eliminado. Nenhum commit foi criado nesta rodada.
