# Correções da auditoria de performance — 7 de dezembro de 2026

Implementação sobre `9f39340`, a partir de [performance-audit-last-14-2026-12-07.md](performance-audit-last-14-2026-12-07.md). A auditoria original continua sendo o registro do diagnóstico. Os números abaixo são probes de subsistemas, sem medição de FPS ou GPU.

Cinco mecanismos foram corrigidos (itens 1, 2, 3, 5 e 6). O item 4 ficou parcialmente mitigado; o rastreamento amplo testado foi rejeitado por perder alterações. O item 7 permanece sem mudança, conforme a evidência da auditoria.

## Retratos: carregamento e cache

Os itens 1 e 6 usam uma fonte específica de fotografia, sem carregar clips e roupas alheios. A preparação é serial, dividida em etapas, com fila de oito poses, retenção LRU de 16 e cooldown após falha. Animações já carregadas continuam sendo compartilhadas. A fotografia permanece enquanto houver decorações vivas referenciando sua chave, inclusive fora da câmera; cada sincronização fotografa no máximo uma imagem nova ou suja. Chave e revisão controlam o redesenho do cartaz, incluindo o emblema assíncrono.

As nove decorações da auditoria passaram de 70 para nove OBJ adicionais, de 124.230.960 para 263.736 bytes adicionais de atributos únicos e de três para um readback ao sair/voltar duas vezes com a câmera. As 52 poses têm posições, normais, morphs, UVs e referenciais da cabeça equivalentes ao carregamento completo. [Medições, testes e limites](investigations/performance-fixes-2026-12-07/campaign-portraits.md).

## Educação

O item 2 tem índice transitório por escola/minuto, reservas por sala/andar e ranks de presença por ID. Cada consulta reconcilia a turma da escola para enxergar alterações no mesmo minuto. A escolha de sala ocorre em uma passagem com o mesmo desempate. Restauração, alteração de população e mudanças de matrícula invalidam o índice. Os requisitos de chegada real, pagamento e presença docente continuam sendo verificados.

| População | CPU da distribuição antes/depois | CPU da presença antes/depois |
| --- | ---: | ---: |
| 256 | 6,83 / 0,50 ms | 0,34 / 0,55 ms |
| 1.024 | 81,16 / 1,33 ms | 2,76 / 1,81 ms |
| 4.096 | 1.384,90 / 6,78 ms | 53,20 / 5,17 ms |

A medição inclui reconstrução a cada novo minuto. O custo fixo do índice deixa a presença de turmas pequenas ligeiramente mais cara; as consultas globais passam a uma visita por cidadão/minuto. [Método, provas e reprodução](investigations/performance-fixes-2026-12-07/education.md).

## Aposentadoria de entidades

O item 3 separa o registro das representações ativas dos objetos que pertencem a históricos e outros domínios. `destroyed` passa a notificar o registro; a compactação mantém a identidade do array e dos sobreviventes. O worker limpa o registro em cada lote, inclusive em cidades sem observador. A criação local também acompanha o ciclo. A serialização normaliza saves antigos. Nova cidade e substituição do array pelo receptor reiniciam o cursor. Accessors preexistentes das filas são preservados; somente essas entidades são reconciliadas por fallback até a liberação do descriptor, sem substituir callbacks de atendimento.

Não se apagam objetos dos domínios: casos, família, propriedades, logística e outros vínculos que ainda referenciem uma entidade continuam transportando o mesmo objeto. Só objetos sem outra referência deixam de ser raízes obrigatórias e podem ser coletados pelo grafo. Históricos existentes já mantêm IDs e registros próprios. O mecanismo suporta observadores de registro independentes por referências fracas, sem prender arrays abandonados. A retomada de uma representação já acompanhada preserva o objeto; a restauração de representações fora do registro continua dependendo do ciclo de criação do domínio, como ocorre atualmente nos veículos.

No probe de 10.000 ciclos reais de plantas com logging suprimido, o mundo vivo tem 420 plantas. O registro original chega a 10.762 entradas; o novo permanece em 761 durante todo o ciclo. Os nós retidos caem de 46.918 para 6.914 e a representação JSON inicial de 6.928.711 para 1.344.045 bytes. Isso não é uma medição de RAM ou de bytes de `postMessage`. O hash do estado vivo restaurado coincide: `468837beb9cfa673bc7bad052e81c4b0e56cc27f4256d056f2641c7323acd649`.

As regressões cobrem descarte sem dono, referências históricas compartilhadas, checkpoint, reativação, array reutilizado, retorno de autoridade após apply e registros independentes. A migração infantil e a exportação completa do worker também foram exercitadas. [Probe](investigations/performance-fixes-2026-12-07/entity-retirement.mjs), [controle](investigations/performance-fixes-2026-12-07/entity-retirement-before.json) e [corrigido](investigations/performance-fixes-2026-12-07/entity-retirement-after.json).

## Sincronização

O item 4 recebe um contrato opt-in de revisão autoritativa. O worker avança a revisão antes de cada update, comando ou alteração de controle, incluindo comandos que falham após escrever. Repetir o encode da mesma revisão evita descobrir mudanças no grafo inteiro; necessidades compactadas continuam atualizadas. Mudança das opções de transporte, revisão do registro e pendência de histórico invalidam o atalho. A reconciliação completa ocorre periodicamente, pode ser solicitada explicitamente e é sempre usada por um encoder novo ao exportar o save. Sem revisão explícita, o encoder mantém a descoberta completa.

O [probe alternado](investigations/performance-fixes-2026-12-07/snapshot-revisions.mjs) usa a mesma cidade restaurada de 512 moradores e compara quatro checkpoints de observadores após updates reais. Mede somente encode no trecho estático: CPU média de 122,11 para 1,08 ms, com zero nós visitados nas repetições revisionadas. A reconciliação completa posterior não encontra diferenças. [Resultados](investigations/performance-fixes-2026-12-07/snapshot-revisions.json).

O contrato atual é conservador: cada transação invalida o grafo todo. Após um update, a descoberta completa ainda ocorre. O ganho estático não equivale a ganho durante a simulação contínua; revisões por domínio ou objetos modificados precisam cobrir também as escritas de movimento, interiores, veículos, estoques, vínculos e agendas.

Um candidato isolado com Proxies e conjunto de nós alterados foi implementado e rejeitado. A segunda interação partidária altera um objeto por alias guardado fora do grafo observado: a fonte chega a score 61 e duas interações, enquanto o observador permanece em 58 e uma interação. A reconciliação completa repara a divergência, mas o delta intermediário está incorreto. Reduzir visitas não atende ao contrato. A execução de 100 minutos também não demonstrou ganho combinado de simulação e encode e falhou em provar equivalência global. [Implementação experimental, reprodução e resultados](investigations/performance-fixes-2026-12-07/snapshot-proxy-experiment.md).

## Anúncios

O item 5 leva o tipo solicitado ao gerador, evitando gerar chão e arrimos ao procurar parede. Um índice espacial transitório de ocupações e missões atende cada busca. O seletor automático retém apenas o vencedor na ordem original; a criação reutiliza o suporte e revalida estrutura, acesso, raio, ocupação, autorização e preço antes de reservar recursos.

Com parede real e 1.024 cidadãos, os 117 candidatos e seu hash integral permaneceram idênticos. Leituras de tiles caíram de 242.840 para 4.517; consultas de missões, de 1.211.392 para 1.024; CPU média, de 24,93 para 0,83 ms por busca. Sem paredes, a consulta de parede faz zero leituras de tiles, contra 239.839. A comparação diferencial também verificou listas, posições e ordem em terrenos, arrimos, bancos, placas, fachadas, pintura e reservas. [Probe](investigations/performance-fixes-2026-12-07/advertising-occupied.mjs) e [resultados](investigations/performance-fixes-2026-12-07/advertising-occupied-after.json).

## Interiores e validação

O experimento de interiores do item 7 não foi aplicado: a auditoria não demonstrou ganho de CPU. A continuidade da timeline permanece coberta pelos testes existentes.

Os logs e resultados reproduzíveis estão em [performance-fixes-2026-12-07](investigations/performance-fixes-2026-12-07/). Os tempos são locais, alguns obtidos enquanto outros testes rodavam; CPU da thread, contagens e equivalência de estado sustentam as conclusões dentro de cada fixture. A distribuição escolar não é um tick completo, e a fronteira de GPU do probe de cache é simulada.

`npm test` executou os 363 arquivos: 268 passaram e 95 falharam. Os mesmos 95 arquivos também falharam em checkout isolado do HEAD original `9f39340`; não foi detectado novo arquivo com falha. A execução direta de `justice_state.test.mjs` confirmou a mesma asserção preexistente nos dois checkouts. Isso não torna a suíte verde nem prova igualdade de todas as falhas internas agrupadas por processo. [Resumo e lista](investigations/performance-fixes-2026-12-07/test-results.json), [execução completa](investigations/performance-fixes-2026-12-07/full-tests.log) e [reprodução na baseline](investigations/performance-fixes-2026-12-07/baseline-failed-files.log).

Após os ajustes finais de compatibilidade do registro, os gates focados de protocolo, exportação, comandos, migração, cidade sem observador, arrays, patches e filas foram reexecutados. As oito regressões do registro passam, incluindo fila antes do primeiro bind e liberação do accessor ao encerrar atendimento. Os testes específicos de educação, anúncios, retratos e fontes também passaram. `git diff --check` e a verificação de sintaxe passaram.

[Log dos gates finais de compatibilidade](investigations/performance-fixes-2026-12-07/final-focused-tests.log).
