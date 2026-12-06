# Comandos sem mutação e ciclos sobrepostos — 6 de dezembro de 2026

Referência: `d3282e1` (`otimização 8`), Node 24.21.0. A inspeção do fluxo
servidor → RPC → worker encontrou duas fontes de trabalho redundante fora do
caminho de renderização. Esta rodada corrige esse fluxo; não altera os modelos,
resolução, regras dos moradores ou intervalos da simulação.

## 1. Uma consulta não precisa serializar novamente a cidade

O worker respondia a `worldExportReservationInfo` e depois marcava a cidade como
alterada, forçando um snapshot. Até uma consulta inexistente percorria o grafo
inteiro. A resposta do transporte já contém o resultado necessário.

O mesmo ocorria quando o servidor consultava uma exportação ainda em carregamento
com `departWorldExport`, ou repetia a conclusão de uma exportação já entregue.
Um delta vazio evita transmitir os nós, mas não evita o custo de descobrir que
nenhum nó mudou.

A correção dispensa o snapshot para a consulta de reserva. Para
`departWorldExport` e `completeWorldExport`, compara o status da reserva antes e
depois: esses dois métodos só modificam o estado persistente ao mudar esse
status. A regra fica restrita a esses métodos auditados. Outros comandos
mantêm a política existente, inclusive os que retornam falha.

Um caso impede usar simplesmente `result === false`: uma carga local pode
chegar, mudar a reserva de `loading` para `reserved` e ainda não haver estoque
suficiente para partir. O comando retorna `false`, mas essa mudança continua
gerando snapshot. O resultado também continua chegando antes do estado.
Consultas preservam flags de mutações pendentes, acknowledgments e checkpoints.

### Reprodução com cidade real pausada

`scripts/benchmark-command-snapshots.mjs` usa os handlers reais do worker,
transferência com `structuredClone` e aplicação incremental pelo `CityStateGraph`.
Cidade inicial com 1.024 moradores, mapa 128×128, seed 1337; reservas de exportação
explicitamente preparadas para consulta, espera e repetição idempotente.

Cada processo aquece os quatro caminhos e mede oito rodadas de quatro comandos:
consulta existente, consulta inexistente, partida aguardando carregamento e
conclusão já realizada. O relógio virtual avança dois segundos por comando.
Inicialização e exportação final ficam fora da janela medida. Timers periódicos
e aquecimento de catálogos ficam desativados para isolar os comandos.

Quatro processos independentes, em ordem antes/depois/depois/antes:

| Execução | Tempo dos 32 comandos | Encodes / snapshots | Nós alterados |
| --- | ---: | ---: | ---: |
| Antes 1 | 3.160,85 ms | 32 / 32 | 0 |
| Depois 1 | 0,51 ms | 0 / 0 | 0 |
| Depois 2 | 0,47 ms | 0 / 0 | 0 |
| Antes 2 | 6.454,95 ms | 32 / 32 | 0 |

Os encodes redundantes consumiram 3.041,11 e 6.221,80 ms nas duas execuções
anteriores. A aplicação dos pacotes vazios pelo grafo somou 55,95 e 110,35 ms.
As quatro execuções produziram o mesmo hash da exportação completa e o mesmo
hash das respostas, incluindo valores, sucesso/falha e mensagens.

O controle variou aproximadamente duas vezes entre processos. A conclusão forte
é a eliminação das 32 travessias e dos 32 pacotes redundantes, preservando os
dados. Os tempos posteriores de CPU da thread ficaram abaixo da resolução do
contador; não significam custo literalmente zero.

Este cenário não inclui renderização, aplicação de poses pela ponte completa,
agendamento real entre threads ou uma taxa de comandos medida em uma sessão
online. Não comprova um percentual de FPS ou velocidade geral da simulação.

## 2. O timer do mundo podia acumular ciclos assíncronos

`startWorldServer` chama `world.tick()` a cada dois segundos. Um ciclo aguarda
respostas das cidades, cujo timeout é de 15 segundos. Enquanto uma resposta
estava pendente, outro tick entrava nas mesmas fases e repetia comandos sobre a
mesma viagem ainda marcada como `scheduled`.

Agora chamadas sobrepostas compartilham a Promise do ciclo em andamento. As seis
fases conservam a ordem. Ao terminar ou rejeitar, o ciclo libera a próxima
execução; o timer saudável continua com o mesmo intervalo. Não se cria uma fila
de ciclos vencidos.

`scripts/benchmark-world-tick-backpressure.mjs` reproduz oito tentativas de tick
enquanto uma reserva de piloto está bloqueada. Executa as fases reais do mundo;
somente a fronteira de pedidos às cidades é simulada. A barreira representa uma
resposta lenta, sem esperar 14 segundos reais nem estimar latência típica.

| Trabalho no cenário bloqueado | Antes | Depois |
| --- | ---: | ---: |
| Reservas simultâneas do mesmo piloto | 8 | 1 |
| Comandos de piloto/carga para a partida | 24 | 3 |
| Pedidos totais, incluindo duas consultas de migração | 26 | 5 |

Os três comandos necessários continuam presentes: reservar piloto, embarcar
piloto e partir carga. O hash do ledger completo coincidiu, com uma única viagem
em trânsito. A redução demonstrada vale para sobreposição sob atraso; não é uma
medição do tráfego normal nem um benchmark de FPS.

## Verificação

Os testes novos reproduziram os snapshots desnecessários e os ciclos concorrentes
antes das mudanças. O gate final passou **25/25 testes**, incluindo:

- Consultas existentes/inexistentes, esperas e repetições idempotentes.
- Mutação que retorna falha, ordem resultado/estado e comando bancário recusado.
- Snapshot em voo, mutação pendente e checkpoint explícito.
- Ciclo sobreposto, propagação de erro, recuperação e partida real do servidor.
- Comércio, escrow, liquidação, contratos, migração e persistência do servidor.
- Worker de personagem, cidade de fundo, exportação e transição de fast-forward.

Sintaxe dos dois módulos e dois benchmarks, além de `git diff --check`, passaram.
A suíte completa do repositório não foi executada.

```sh
node scripts/benchmark-command-snapshots.mjs /caminho/checkout-anterior
node scripts/benchmark-command-snapshots.mjs
node scripts/benchmark-world-tick-backpressure.mjs /caminho/checkout-anterior
node --test --test-isolation=none --test-reporter=tap tests/world_tick_serialization.test.mjs tests/world_server.test.mjs tests/worker_command_snapshots.test.mjs tests/character_game_worker.test.mjs tests/background_city_worker.test.mjs tests/worker_state_export.test.mjs tests/ff_worker.test.mjs
```

Dados brutos: [performance-command-backpressure-results.json](performance-command-backpressure-results.json).
