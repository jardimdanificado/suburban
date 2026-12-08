# Busca de empresas sem instalações possíveis

Baseline: `8eb640a`; correção incorporada em `ae39510`.

Na cidade real de 512 moradores, próxima do minuto 5653, o empresarial não tinha andares vagos, sete sedes estavam reservadas e não havia prédio privado inativo para reaproveitar. As duas buscas de empresas ainda classificavam moradores para cada demanda: 23 filtragens populacionais, 11.776 verificações de `canOwnBusiness` e 552 chamadas de `useOwnedPremises`, sem abrir empresa ou solicitar crédito.

`CityEconomy.investInOfficeBusiness` agora retorna antes de classificar fundadores quando não há andar disponível nem prédio privado inativo físico. O predicado é conservador: aceita mais candidatos que `useOwnedPremises`, preservando a busca completa sempre que o reaproveitamento ainda possa ser possível. Imóveis próprios continuam podendo ser reativados com os andares reservados; saldos, ranking, crédito e a segunda atualização de demanda mantêm o caminho existente.

## Medição final

O [runner](compare-office-search.mjs) restaura o mesmo checkpoint, avança 132 updates regulares e mede somente buscas impossíveis em ordem ABBA ABBA, com 64 buscas por versão. O [resultado final](office-search-comparison.json) registra:

| Por busca | Antes | Depois |
| --- | ---: | ---: |
| Parede média | 10,184 ms | 0,0126 ms |
| CPU da thread média | 10,167 ms | 0,0157 ms |

A CPU corrigida fica próxima da resolução do contador. Não é uma medição do update completo nem de FPS. O ganho ocorre quando não há instalações possíveis.

Os checkpoints completos depois das buscas coincidiram por SHA-256: `b0bcc2d41605f062fb050c700d5edfecaa20d2fa6b5bf2f35a775c2d72aaea17`. Somente os três registros de tempo diagnóstico do aquecimento são zerados antes da comparação (`lastUpdateProfile`, `lastStepProfile` e `lastInvestmentSearchProfile`). Os arquivos em `/tmp/suburban-office-{before,after}-checkpoint.json` tiveram o mesmo hash na verificação final.

## Validação encerrada

- `office_search.test.mjs`: 5/5, incluindo busca impossível e reativação de imóvel próprio com andares reservados.
- `office_retail.test.mjs`: 6/6.
- `service_queue_office_demand.test.mjs`: 1/4 tanto na baseline `8eb640a` quanto no checkout corrigido. As mesmas três falhas ocorrem na preparação dos cenários, por prédio/unidade ausente (`id` nas linhas 9 e 28, `door` na linha 16). Não são regressões introduzidas pela busca imobiliária; a suíte não está integralmente verde.

Execução: Node v24.21.0. A comparação de filas também foi executada diretamente e isoladamente em cada checkout para descartar interferência entre arquivos de teste.
