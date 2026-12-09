# Correções de simulação e validação dos secundários

## Sujeira ambiental

A passagem continua observando todos os sujeitos a cada update. Isso preserva entradas/saídas de interiores, teleporte, alterações de altura, natação e barcos parados. O trabalho eliminado foi redundante: tile só é lido após elegibilidade (com exceção necessária dos barcos que lavam na água), altura relativa zero da fauna não exige terreno, alturas absolutas precisam de uma única amostra em vez de duas, e o índice de fontes é obtido uma vez durante os contatos da passagem. As fontes permanecem estáveis durante os contatos; depósitos são aplicados em lote no final como antes. Cadência e geometria dos contatos não mudaram.

`lastUpdateProfile` agora separa `vehicleMs`, `faunaMs` e `environmentDirtMs`. `lastStepProfile.weatherMs` separa clima da reconciliação.

`compare-environment.mjs` compara baseline cdd1e33 com candidato em cópias isoladas dos módulos, usando a mesma cidade restaurada, RNG e funções update/stepMinute. Cada resultado tem hash SHA-256 da sujeira e do grafo inteiro (somente campos de diagnóstico Profile são zerados). Os quatro hashes de cada carga coincidiram. São 1800 updates a 1/60 e 119 minutos efetivos por execução, em ordem ABBA.

| Carga | CPU sujeira antes, média de 2 | Depois, média de 2 | Redução |
|---|---:|---:|---:|
| Desenvolvida, primeira execução |2725,20ms|2053,53ms|24,6%|
| Desenvolvida, repetição final |2958,12ms|2360,07ms|20,2%|
| Inicial, seed1337/128/512 |3135,55ms|2428,09ms|22,6%|

Não são ganhos de FPS nem garantia da mesma redução no jogo inteiro. CPU total tem maior variação por aquecimento/JIT; os tempos incluem instrumentação.

## Filas de atendimento

Revisada a mudança que adia watchers até o ticket realmente permanecer esperando ou aproximando-se de uma sala. `service_queue_watchers.test.mjs` cobre ausência de instalação transitória, sequência de chegada, reserva única, prioridade, cancelamento de tarefa/destino, entidade destruída e troca de recurso de banheiro.

Comparação ABBA de 102400 admissões imediatas por execução, após 25600 aquecimentos: CPU média **654,54ms →94,39ms (85,6%)**, **409600→0 instalações** de accessor. O hash final da fila/prédio/pessoas coincide nas quatro execuções. É cenário isolado de admissão imediata, com contador de instalação igualmente ativo antes/depois; não representa redução percentual do jogo inteiro.

## Validação de ocupação de propaganda

Revisada a consulta com alvo que mantém candidatos por chave, banco, interseção de células e âncora da arte, sem construir buckets de superfícies distantes. A varredura observa estado atual em cada chamada.

`city_surface_occupancy.test.mjs` compara candidatos e disponibilidade com índice completo em 80 superfícies de tipos/tamanhos distintos, chaves remotas, banco, coordenadas negativas e âncoras. Outra regressão altera arte, missões de grafite/campanha e trabalhos entre consultas e verifica a disponibilidade atual.

10000 validações da propaganda ativa real na fixture desenvolvida: CPU ABBA média **937,80ms →438,42ms (53,3%)**, com 10000 respostas válidas em todas as execuções. Fixture:512 cidadãos,111 obras,1 propaganda ativa. O custo natural original deste caminho era pequeno; não é um ganho percentual do jogo inteiro.

## Verificação

Passam: `environment_dirt`, `city_weather`, `city_weather_exposure`, `profiler_detail`, `service_queue_watchers`, `city_surface_occupancy`, `outdoor_single_file_queue` e os cinco gates `city_advertising`, `_surfaces`, `_state`, `_imports`, `_demand`. `git diff --check` passa.

Falhas vizinhas existentes foram reproduzidas num git archive limpo de cdd1e33 em `/tmp/suburban-baseline-secondary`: `service_queue_capacity` (5, mesmos nomes/erros), `service_queue_office_demand` (3) e `housing_gigs_queues_regression` (3). A maioria procura fixtures public_toilet/popular_refectory ausentes; a última inclui uma asserção pré-existente de tenant. `terrain_tracks` falha no carrinho (espera x3,67/4,33, contato atual x3,76/4,24); o sampler não foi alterado nesta correção.

Reprodução: salvar os módulos baseline com git show nos caminhos /tmp descritos nos scripts; executar `node compare-environment.mjs fresh 120 output.json`, com fixture desenvolvida como segundo cenário, e `node compare-secondary.mjs`. Os scripts e JSON ao lado preservam os valores completos.
