# Novos gargalos do online — 9 de dezembro de 2026

Escopo: servidor do mundo, transporte e recepção do cliente. Estes mecanismos
afetam partidas online e não explicam FPS de uma partida inteiramente offline.
As medições abaixo registram os mecanismos encontrados antes das correções; o
estado de cada item após a investigação está em "Correções subsequentes".

## 1. Uma carga pendente reexecuta a liquidação das cargas já concluídas

`server/world_server.mjs:418` percorre todas as cargas da viagem a cada tentativa
de entrega. A linha 430 grava `manifest.delivered = true`, mas nenhuma condição
usa essa marca para pular a carga no próximo ciclo. Quando outra carga aguarda
entrega local ou falha, a viagem continua `in-transit` e repete a sequência de
seis RPCs sobre cada carga já liquidada. A espera é um fluxo normal:
`js/city_simulation.js:527–533` retorna `false` durante o transporte local.

Esses comandos repetidos são idempotentes quanto ao estado, mas cinco dos seis
continuam forçando `snapshot(true)` no worker observado. A exceção para estado
inalterado em `js/city_sim_worker.js:223–253` cobre apenas exportação e sua
consulta, não os recebimentos, entrega e pagamentos. Assim, uma carga concluída
provoca até cinco travessias completas do grafo por nova tentativa da viagem.
ACKs pendentes podem agrupar alguns snapshots no uso real; a taxa efetiva depende
do agendamento do navegador.

Prova reproduzível:

- [`partial-delivery-rpc.mjs`](./partial-delivery-rpc.mjs) executa o loop real do
  servidor com sete cargas concluídas e uma ainda aguardando entrega local.
  Em oito tentativas foram **352 RPCs, dos quais 336 repetiam cargas terminais**.
  Apenas 16 consultas correspondiam à carga pendente. Não usa tempos fictícios.
- [`settled-command-snapshots.mjs`](./settled-command-snapshots.mjs) executa os
  handlers reais do worker, encoder, clone transferível e aplicação em espelho
  de uma cidade pausada de 1.024 moradores. Oito repetições dos seis comandos
  já concluídos geraram **40 encodes e 40 estados, zero nós alterados**.
  Consumiram **4.229,61 ms de CPU de thread**, com 4.078,17 ms de parede dentro
  do encoder. O hash completo antes/depois permaneceu idêntico.
  Uma repetição em processo independente confirmou as mesmas 40 travessias,
  zero nós alterados e hashes, consumindo **4.373,86 ms de CPU de thread**.

O fixture das reservas é sintético e ACKs são imediatos. O resultado mede custo
por repetição; não mede sua frequência numa sessão online nem FPS. Os dados
brutos estão em [`partial-delivery-rpc-results.json`](./partial-delivery-rpc-results.json)
e [`settled-command-snapshots-results.json`](./settled-command-snapshots-results.json).
A repetição está em [`settled-command-snapshots-repeat-results.json`](./settled-command-snapshots-repeat-results.json).

Direção de correção: tratar cargas efetivamente concluídas como estado terminal
no loop e impedir snapshots de comandos que comprovadamente não alteraram
estado. A marca atual só deve ser considerada confiável após verificar os
resultados das finalizações (as linhas 428–429 hoje não verificam `ok`). Preservar
recuperação de falhas, liquidação e idempotência; não simplesmente eliminar RPCs
sem revisar o contrato de conclusão.

## 2. Login/reconexão recompõe a topologia completa uma vez por cidade

`js/world_net.js:228–235` adota o diretório chamando `cityOnline` individualmente;
`cityOnline` chama `recompute` na linha 244. A reconstrução cria todas as rotas
entre pares na linha 275 e também recompõe todos os navios na linha 283. Após o
loop, o handler ainda chama `recompute` mais uma vez.

Para N cidades, o conteúdo final possui N(N−1) rotas, mas a montagem inicial
aloca a soma dos grafos parciais: ordem N³. A execução ocorre de forma síncrona
no handler de mensagem WebSocket do navegador (`js/world_net.js:42–46,89`).
Reconexões com o diretório já retido também reexecutam o grafo inteiro por item.

[`welcome-rebuild.mjs`](./welcome-rebuild.mjs) usa o handler real e dados
sintéticos de cidades, duas execuções por variante em ordem ABBA. O controle
diagnóstico adia as reconstruções intermediárias, mantendo a última.

| Cidades totais | Registros de rota criados | CPU atual | CPU do controle |
| --- | ---: | ---: | ---: |
| 32 | 11.904 | 16,91–19,87 ms | 1,00–2,92 ms |
| 64 | 91.392 | 115,03–120,31 ms | 8,99–9,01 ms |
| 128 | 715.264 | 1.075,86–1.188,12 ms | 24,00–35,98 ms |
| 256 | 5.657.600 | 6.115,42–8.408,92 ms | 86,90–120,68 ms |

O controle produz 16.256 registros em 128 cidades e 65.280 em 256. Cada
reconstrução também cria a mesma quantidade de representações de navio; essas
alocações estão incluídas no tempo mas não na coluna de registros de rota.
Hashes do conteúdo final por chave coincidiram. A ordem histórica de inserção
do Map de navios difere, registrada separadamente nos dados: **o controle não
é uma correção pronta nem prova de equivalência comportamental completa**.
O cenário não inclui rede, GPU ou renderização; mede bloqueio de CPU do handler.

[`welcome-rebuild-results.json`](./welcome-rebuild-results.json) preserva CPU,
parede, contagens e hashes por execução. A correção de rotas por origem documentada
em `performance-round7-2026-12-08.md` trata outro caminho no servidor; não elimina
esta reconstrução cumulativa no cliente.

## Cobertura e reprodução

A revisão dos relatórios de performance existentes encontrou a repetição de
snapshots em consultas de exportação e a construção cúbica de rotas da migração
no servidor, ambas já corrigidas. Não encontrou medição destes dois caminhos.
Isso não prova ausência em conversas ou ferramentas externas ao repositório.

```sh
node docs/investigations/performance-2026-12-09/server/partial-delivery-rpc.mjs /tmp/partial-delivery-rpc.json
node docs/investigations/performance-2026-12-09/server/settled-command-snapshots.mjs /tmp/settled-command-snapshots.json
node docs/investigations/performance-2026-12-09/server/welcome-rebuild.mjs /tmp/welcome-rebuild.json
```

As asserções dos probes validam contagens, ausência de mutação no cenário de
comandos e conteúdo final por chave no cenário de recepção. Não foi executada
a suíte integral, pois o trabalho acrescenta somente diagnóstico. Os três
scripts passaram pela verificação de sintaxe do Node.

## Correções subsequentes

As cargas confirmadas e os comandos terminais foram corrigidos na rodada
anterior, conforme `performance-fixes-2026-12-09.md`. Um custo restante estava
no retry da carga ainda pendente: o servidor publicava novamente o progresso
parcial mesmo sem mudança. Cada recepção chamava `transferUpdate`, que reconstrói
todos os navios para todas as rotas. `server/world_server.mjs` agora publica
somente quando `deliveredShipments` muda; as RPCs e as tentativas de finalização
continuam intactas.

O teste atualizado verifica que progresso novo é publicado uma vez, tentativas
sem avanço não são publicadas, e o retry ainda conclui depois que a carga
pendente fica disponível. O probe [`partial-delivery-rpc.mjs`](./partial-delivery-rpc.mjs)
agora mostra 58 RPCs e um broadcast nas oito tentativas, sem repetições de
cargas confirmadas. O ABBA em
[`compare-partial-delivery-broadcast.mjs`](./compare-partial-delivery-broadcast.mjs)
mede o loop real do servidor e `WorldNetCoordinator.syncVessels` com 256 cidades,
65.280 rotas e uma carga permanentemente pendente. A CPU média do cliente caiu
de **516,7 ms para 84,6 ms (83,6%)**; cada tentativa sem progresso deixou de
criar 65.280 objetos de navio. Os hashes de estado final coincidem nos quatro
blocos e a quantidade de RPCs é igual. É um cenário online sintético, sem rede,
simulação, renderização ou GPU; o percentual não se aplica ao jogo inteiro.

O primeiro item desta investigação, a recomposição de rotas por cidade durante
o welcome, também foi corrigido na rodada anterior. Ambos permanecem aqui como
causas históricas, não como trabalho pendente.

Reprodução da comparação ABBA a partir da baseline registrada:

```sh
mkdir -p /tmp/suburban-partial-baseline
git archive 11c5666431b82a2d5efb8862dd22b065dd05933b | tar -x -C /tmp/suburban-partial-baseline
node docs/investigations/performance-2026-12-09/server/compare-partial-delivery-broadcast.mjs /tmp/suburban-partial-baseline/server/world_server.mjs docs/investigations/performance-2026-12-09/server/partial-delivery-broadcast-results.json
```
