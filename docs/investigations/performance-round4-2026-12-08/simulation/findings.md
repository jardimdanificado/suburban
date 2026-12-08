# Interiores e tarefas na cidade desenvolvida

Fontes de partida: `8eb640a`, Node v24.21.0, snapshot natural de 512 moradores no minuto 5520. Foram repetidos 180 updates reais de 0,25 s em 1×, sem renderer, transporte ou encoder. O leitor recupera os comprimentos de `Uint8Array` do fixture antigo antes de `apply`. Preferências da demanda já estão corrigidas nesse HEAD e ficam fora desta investigação.

O runner usa `node:module.registerHooks` para adicionar contadores a funções importadas, sem editar produção. Os relógios e closures acrescentam custo; os tempos são diagnóstico e tetos parciais, não benchmark de melhoria. Medidas de subárvores são aninhadas e não podem ser somadas. Deadlines reais da simulação podem produzir pequenas diferenças posteriores entre as execuções com instrumentações distintas.

## Maior concentração: banheiro durante a tarefa e no passe compartilhado

Na primeira execução (`interior-work-512.json`), `syncCitizenInterior` foi chamado 13.511 vezes durante `performTask` de banheiro (795,54 ms nos wrappers) e 16.434 vezes pelo passe de minuto (524,94 ms). As próximas maiores combinações foram energia durante a tarefa (24.939 chamadas, 279,07 ms) e energia no passe compartilhado (26.700 chamadas, 118,71 ms). Os 180 updates consumiram 8,54 s de CPU com essa instrumentação.

O segundo probe detalhou as subárvores (`interior-parts-512.json`): os banheiros repetiram 28.768 consultas `allowed` e 80.900 consultas `residentAccessStatus` nos dois passes. O primeiro executa validação de acesso às casas que compartilham uma instalação; sem o argumento `search`, o segundo faz consultas individuais de relacionamento para seus moradores. `choose` já enumera os contatos uma vez por busca mediante `visitorAccess`; sincronização e uso usam a forma sem esse contexto. Um contexto restrito à própria chamada de `allowed` pode evitar consultas repetidas, mas seu ganho líquido ainda não foi medido. Um cache entre chamadas exigiria provar invalidação de moradores, posse, contatos e sentimentos.

O duplo passe não é automaticamente redundante. Entre a tarefa de uma pessoa e o passe compartilhado, outra pessoa pode liberar uma instalação ou sair da fila. Suprimir a segunda sincronização alteraria a admissão e a posição na fila. Nenhum passe foi removido.

## Multiplicador das filas, com teto moderado

Em `queue-scans-512.json`, houve 26.243 consultas de `pruneQueue`. Dessas, 2.058 fizeram varredura por tickets marcados como inválidos e 31 foram auditorias periódicas. Ao todo foram visitados 95.985 tickets para 2.490 tickets marcados. `trackTicket` reexecuta operações de índices também para os tickets já conhecidos.

Esse multiplicador é real e cresce com a fila, mas o perfil V8 anterior atribui aproximadamente 1–2% das amostras a `pruneQueue` e `trackTicket`. Não foi promovido a grande correção com base somente na contagem. Uma implementação incremental também precisa conservar a adoção de tickets legados, substituição da coleção, mutações externas e ordem de chegada.

## Busca interna com destino alternativo: causa real, ganho pequeno

`interiorRoute` consulta o cache por `start>wantedGoal`. Quando `findWalkNodes` retorna um destino alcançável alternativo, armazena somente `start>goal`. A mesma consulta volta a executar BFS. A seleção alternativa depende da coordenada exata e do andar do destino, portanto reutilizar indiscriminadamente a chave `wantedGoal` seria incorreto.

O probe encontrou 488 chamadas para 85 pedidos exatos com fallback. As repetições somaram apenas 11,79 ms nos 180 updates, cerca de 0,066 ms/update. Falhas retornando `null` acrescentaram 1,27 ms repetidos. O teto ficou pequeno; nenhum cache foi implementado. Considerando todos os BFS, inclusive invalidações e expulsões normais do cache limitado, o total foi 265,80 ms e as repetições exatas somaram 144,40 ms. Esse número maior também é apenas um teto e exigiria avaliar o custo de memória e manutenção de outro cache.

Nenhum arquivo de produção foi alterado nesta investigação. O fluxo de banheiros foi localizado como o grupo recorrente mais forte, mas não se demonstrou uma correção isolada grande e segura nesta rodada.
