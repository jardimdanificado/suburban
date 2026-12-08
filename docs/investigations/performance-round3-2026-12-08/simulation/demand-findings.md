# Preferências alimentares e revisão da demanda

O perfil da cidade real desenvolvida no minuto 5652 (512 moradores) encontrou 52.224 campos em preferências alimentares, todos em 512 objetos congelados. `updateDemand` enumerava e somava esses mesmos valores em toda revisão, inclusive nas duas revisões da mesma rodada de investimento. O perfil V8 de diagnóstico concentrou 1.325 dos 1.855 ticks próprios de `updateDemand` no loop das preferências. Esses ticks localizam a causa; os tempos abaixo foram medidos sem profiler.

## Correção

`city_economy.js` mantém o agregado em `WeakMap` local ao módulo. Para reutilizá-lo verifica a sequência dos cidadãos ativos e a identidade de cada perfil. Inclusão, remoção, troca de ordem, `entity.destroyed` e substituição do perfil invalidam o agregado. A recomputação mantém a ordem cidadão → chave e a mesma aritmética do caminho anterior.

Somente perfis congelados, com propriedades de dados e valores primitivos, permitem reutilização. Perfis de saves/importações que sejam mutáveis, getters congelados e valores compostos continuam sendo lidos em toda revisão. A classificação dos perfis congelados também usa identidade em um `WeakMap`, evitando repetir milhares de consultas de descritores quando a população mistura perfis congelados e mutáveis. Getters são lidos uma única vez por revisão, como antes. Nenhum cache entra em saves ou mensagens; a correção não muda cadência, RNG, entrada de recursos, regras de investimento ou orçamento de tempo.

## Comparação final

O runner restaura duas cópias independentes do mesmo snapshot, avança 132 updates reais e faz 12 revisões de aquecimento em cada cópia. Depois alterna blocos ABBA ABBA de 16 revisões, totalizando 64 revisões medidas por fonte. A baseline é o HEAD `2f7182e`, isolado em `/tmp/suburban-round3-baseline-AFbrM5`. Os timers não incluem preparação, simulação, transporte nem renderização.

| Revisão de demanda | Antes | Corrigido |
| --- | ---: | ---: |
| CPU média por chamada | 14,2903 ms | 8,8655 ms |
| Tempo médio por chamada | 14,3129 ms | 8,9008 ms |

O custo de CPU caiu **37,96%**, cerca de **5,42 ms por revisão** neste cenário. Os quatro blocos corrigidos ficaram entre 7,99 e 9,99 ms de CPU; os anteriores entre 12,62 e 15,38 ms. Todos os fingerprints completos das demandas coincidiram: `19891886d8d025425ae5056a96973b114c50d6c6a8fbce64164db442c3e3913a`.

[Dados finais](demand-comparison.json) · [Runner intercalado](compare-demand-interleaved.mjs) · [Perfil de diagnóstico](profile-demand.mjs).

## Pico natural e controle de equivalência

O update natural no minuto 5653, com os limites de tempo originais e profiler desligado, variou entre repetições. As decisões do investimento privado dependem de limites existentes de 25/30 ms: até duas execuções da mesma baseline produziram números diferentes de empréstimos (757 e 765) e checkpoints diferentes. Portanto, esses quatro tempos isolados não sustentam uma afirmação precisa de redução do pico ou de equivalência da trajetória.

O runner também oferece um controle com relógio interno fixado em zero, conservando o relógio nativo para a medição externa. Assim o orçamento de tempo deixa de introduzir divergências entre as fontes, e é possível comparar o checkpoint completo depois do update, incluindo demandas, ordens, projetos, recursos, finanças e referências compartilhadas. Só os três registros de diagnóstico com tempos decorridos são retirados do fingerprint. Esse modo serve à equivalência; seu custo total não representa um update natural nem FPS.

Na comparação final AB, as duas fontes produziram o mesmo checkpoint: `e927e9c96bbd7a87dd718c096725e332baec7cf9a14b9ec3ff58986bc6adfabb`, com 21 empresas, 38 projetos e 1.388 empréstimos após o controle sem expiração dos orçamentos.

[Observação natural](investment-update-comparison.json) · [Controle de equivalência](investment-update-equivalence.json) · [Runner](compare-investment-update.mjs).

## Validação

As quatro regressões novas verificam substituição de perfil, inclusão/remoção e ordem de moradores, mudança de `entity.destroyed`, alteração em perfil mutável, getter congelado, coerção de objeto mutável e restauração/checkpoint/delta com cache previamente aquecido. Todas passaram na execução direta. O gate de protocolo executado pelo agente principal passou em sete arquivos, incluindo exportação do worker e deltas de estado.

`office_retail` e `city_advertising_demand` também passaram. Os outros três arquivos do gate econômico contêm sete assertivas que já falham no HEAD isolado: `economy` passou em 10/12 testes nas duas fontes, `essential_production` em 8/10 e `production_flow` em 10/13. Os nomes das sete falhas coincidiram; seis mensagens também foram idênticas. Na contagem de panfletos, a baseline produziu 18 contra 36 esperados e a versão atual 24 contra 48, conservando a divergência de fator dois num teste autônomo sujeito aos limites de tempo acima. As outras falhas abrangem a expectativa antiga de culturas, instalação do fixture industrial e regras de agricultura/contratação; não foram alteradas nesta otimização. [Comparação dos gates](economic-gate-comparison.json) · [Quatro regressões novas](demand-preference-gate.tap) · [Gate econômico](demand-economic-gate.tap). A suíte integral não foi executada.
