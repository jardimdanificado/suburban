# Correções do online — 9 de dezembro de 2026

`server/world_server.mjs` agora marca `deliveryConfirmed` somente depois de
confirmar exportação e pagamento. Cargas confirmadas deixam de gerar RPCs nas
tentativas seguintes da viagem. A marca é salva no ledger; ledgers antigos,
que só possuem `delivered`, passam pela confirmação uma vez. Falhas em qualquer
finalização mantêm a viagem pendente e elegível para nova tentativa.

O worker responde às cinco operações de importação/pagamento já terminais sem
codificar outro estado. O guard cobre apenas recibos `delivered` e pagamentos
`settled`, cujos métodos retornam sem escrever. Recebimentos novos, pagamentos
reservados e uma entrega local que muda estado antes de retornar `false`
continuam produzindo snapshots.

`js/world_net.js` adota o diretório e as transferências do welcome antes de
construir rotas e navios. A ordenação dos navios reproduz a primeira inclusão
de cada par no handler anterior, preservando também o objeto Map existente.
IDs com `>` seguem o caminho anterior para manter colisões de IDs de rota.

Comparação com `cdd1e33d81edb60630a8b7451a186f24a9792c59`, Node v24.21.0:

| Cenário | Antes | Depois |
| --- | ---: | ---: |
| Welcome, 128 cidades, rotas alocadas | 715.264 | 16.256 |
| Welcome, 128 cidades, CPU de thread, duas amostras | 1.313–1.659 ms | 62–103 ms |
| Welcome, 256 cidades, rotas alocadas | 5.657.600 | 65.280 |
| Welcome, 256 cidades, CPU de thread, duas amostras | 10.141–10.705 ms | 359–372 ms |
| 7 cargas antigas concluídas + 1 pendente, 8 tentativas | 352 RPCs | 58 RPCs |
| RPCs sobre as concluídas após a primeira confirmação | 294 | 0 |
| Worker pausado, 1.024 moradores, 48 comandos terminais | 40 encodes / 3.993 ms CPU | 0 encodes / 0,99 ms CPU |

Os welcomes usam ordem ABBA. O hash de todo o estado final, incluindo a ordem
dos Maps, coincide antes/depois. Outros 256 cenários determinísticos com
cidades online/offline, duplicatas, reconexão, self e transferências também
coincidem. O hash completo do worker permanece idêntico antes/depois dos
comandos nas duas versões. Os resultados isolam CPU; não medem rede, GPU,
simulação em andamento ou FPS. Tempos variam com JIT, GC e carga concorrente.

Passaram os gates `world_net`, `world_server`, `world_server_route_scope` e
`worker_command_snapshots`. As regressões cobrem persistência de confirmações,
falha/retry das duas finalizações, ordem e conteúdo de navios, colisões de rota,
argumentos divergentes em retries terminais e snapshots de mutações parciais.

Reprodução:

```sh
node docs/investigations/performance-fixes-2026-12-09/server/online-comparison.mjs /tmp/online-comparison.json
SUBURBAN_WORKER_REVISION=baseline node docs/investigations/performance-fixes-2026-12-09/server/settled-command-snapshots.mjs /tmp/settled-before.json
node docs/investigations/performance-fixes-2026-12-09/server/settled-command-snapshots.mjs /tmp/settled-after.json
node --test tests/world_net.test.mjs tests/world_server.test.mjs tests/world_server_route_scope.test.mjs tests/worker_command_snapshots.test.mjs
```

Dados em `online-comparison-results.json`, `settled-command-before.json` e
`settled-command-after.json`. Os scripts carregam a versão de referência pelo
Git sem alterar o checkout ou os arquivos em produção.
