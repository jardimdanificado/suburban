# Finanças domésticas: varredura repetida de depósitos

A passagem horária de `CityBank.householdFinance` percorria o `Map` completo de depósitos para cada adulto, mesmo quando quase todos os registros pertenciam a outras pessoas. Na captura desenvolvida real, são 464 adultos e 472 depósitos: **219.008 visitas globais por chamada**. A versão corrigida agrupa os registros uma vez por cliente, reduzindo essa varredura global a **472 visitas**, e percorre somente os depósitos daquele adulto durante os resgates. A ordenação dos bancos e as regras de crédito, reserva de caixa e poupança continuam as mesmas.

O agrupamento existe somente durante uma chamada. Ele conserva referências aos registros reais e a ordem de inserção do `Map`, de modo que os resgates seguintes leem os saldos atuais. O caminho normal só cria depósitos para o cidadão que está sendo atendido, após seus resgates. Qualquer substituição dos métodos de saque, depósito ou crédito usa a varredura original ao vivo; isso preserva extensões que alteram os depósitos de cidadãos futuros durante o laço. A próxima chamada reconstrói o agrupamento e observa substituições do `Map` e mudanças de titularidade. Não há índice persistente para restaurar ou invalidar.

## Medição

Baseline do método: `a69732451e8e16c2ac238f2469d4257d3becc678`. Node v24.21.0. As duas classes usam as dependências atuais e todos os demais métodos idênticos; somente `householdFinance` é trocado. Captura: 512 moradores, minuto 5520, 472 depósitos e SHA-256 `1184f8104b54d1613374ecdafde44c31faf123c48e464987422f61eaf4729a47`.

Cada execução restaura a mesma captura e realiza 48 chamadas horárias consecutivas, com contas, crédito, transferências e histórico reais. Setup, restauração, exportação e hashing ficam fora do trecho medido. O relógio e as finanças domésticas ficam dentro. Ordem ABBA, sem aquecimento prévio:

| Implementação | CPU por 48 horas | Média |
|---|---:|---:|
| Antes | 358,992 / 328,734 ms | 343,863 ms |
| Depois | 180,827 / 173,771 ms | 177,299 ms |

A economia demonstrada é **166,564 ms por 48 chamadas, cerca de 3,47 ms por hora simulada** (48,4% deste trecho). É uma melhoria secundária de trabalho horário; estes números não demonstram uma grande redução da simulação inteira, do tempo de frame ou do uso de GPU. A primeira triagem havia encontrado cerca de 3,7 ms por hora, na mesma ordem de grandeza.

Os quatro hashes do grafo completo coincidiram: `c2c6e5ec63170bf9958fedfc58ab84dee168eb514988bf0ed0ca924da8c5519f`. O grafo inclui saldos, empréstimos, eventos, ledger e as referências compartilhadas entre `accounts` e `deposits`. Somente campos de diagnóstico terminados em `Profile` são zerados antes de codificar. O teste termina com 476 depósitos, portanto também cobre a criação normal de novas contas durante as chamadas.

Uma segunda comparação ABBA executou 360 updates reais de `.25`, com `fastForward=true`, RNG ambiente reiniciado e `performance.now=0` nas duas variantes para retirar os prazos de planejamento baseados em tempo de CPU. As quatro execuções terminaram no minuto 5880 com hash integral `c7a203d6ba29babc6f3c4a0dbea129e8cdc81c0af3a85e0ef78d845baa840c3e`. Houve apenas seis chamadas horárias em cada execução. Os tempos totais dessa comparação são diagnósticos, sujeitos a aquecimento e JIT; não são atribuídos à correção bancária.

## Verificação

Passam os 15 testes individuais em `bank_household_finance`, `bank_business_queries` e `service_investment_banks`, além de `git diff --check`. A prova cobre múltiplos bancos e ordem de resgate, reserva de caixa, depósitos de banco inativo, menores, entidades destruídas e cidadãos geridos pelo jogador, saldos alterados durante o laço, recriação do agrupamento, titularidade, criação de contas e métodos de saque/depósito/crédito customizados. O hash integral valida o caminho real de crédito e transferência em conjunto.

Os gates amplos `currency` e `economy` continuam falhando. Os seis erros de `currency` foram reproduzidos na cópia limpa da referência em `/tmp/suburban-more-bank-baseline`: expectativa de dois bancos iniciais versus um, quatro acessos a um mint ausente e a expectativa antiga de preço de compra municipal. As duas falhas de `economy` também foram reproduzidas nessa cópia: lista de 32 lavouras versus 12 esperadas e `panfletos` 15 versus 30. Os nomes e erros coincidem nas duas versões. Os hashes do banco e dos arquivos de teste da cópia coincidem com HEAD; `bank-validation.json` registra a conferência. Nenhuma regra econômica foi alterada para fazer essas expectativas passarem.

## Reprodução

Os resultados completos estão em `bank-household-comparison.json`, `bank-visits-comparison.json` e `bank-simulation-comparison.json`. `probe-bank.mjs` aceita qualquer captura JSON de `CityStateGraph`, verifica equivalência integral e registra SHA-256 do input e do código candidato. A captura de 49 MB fica em `/tmp` e não faz parte do repositório. Ela foi gerada pelo `profile-developed.mjs` de `docs/investigations/performance-next-2026-12-08/simulation`, com os argumentos `512 4320 720 /tmp/suburban-developed-512`; regenerar com outra revisão pode produzir uma cidade diferente, cujo hash fica registrado pelo probe.

```sh
node docs/investigations/performance-more-2026-12-09/simulation/probe-bank.mjs /tmp/suburban-developed-512/developed-state.json household
node docs/investigations/performance-more-2026-12-09/simulation/probe-bank.mjs /tmp/suburban-developed-512/developed-state.json visits
node docs/investigations/performance-more-2026-12-09/simulation/probe-bank.mjs /tmp/suburban-developed-512/developed-state.json simulation
node --test --test-isolation=none tests/bank_household_finance.test.mjs tests/bank_business_queries.test.mjs tests/service_investment_banks.test.mjs
```

`BANK_BASELINE` seleciona outra revisão do método; `BANK_PASSES` e `BANK_WARMUP` alteram a carga isolada. O modo `visits` instrumenta o iterador e serve somente para contar as visitas globais, sem alegação de timing. O probe não usa renderer, rede ou transporte de snapshots durante a medição.
