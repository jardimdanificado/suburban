# Históricos de opinião: hipótese medida e não promovida

O perfil estrutural encontrou 192 dicionários políticos com 464 campos cada e 6.541 folhas de opinião artística com nove campos. São 6.733 folhas e 147.957 campos primitivos. Esses dados já concluídos passam pelo caminho mutável do encoder a cada revisão autoritativa, embora a partida não os esteja alterando.

O experimento sela somente `publicRecords[*].reactions` e `individualOpinions` legislativos, as reações de vetos e as folhas `justice.art[*].opinions[citizenId]`. A auditoria de escritores confirma que os dois primeiros dicionários são preenchidos antes de publicar o registro; `observeArtwork` substitui a folha artística ao ler outra camada. Os pais continuam mutáveis. Fusões partidárias compartilham registros por alias, e a migração de reputação ainda altera `politicalPositions[*].position`; congelar registros inteiros não seria seguro.

O controle usa o snapshot real com 512 moradores no minuto 5.520, o código baseline `2f7182e`, Node v24.21.0 e processos separados na ordem antes/depois/depois/antes. Cada bloco restaura o mesmo estado, aquece cinco encodes e mede 16 encodes com revisão avançando. O profiler, a simulação, o transporte e o desenho ficam fora do tempo. Para exercitar o caminho `FrozenObject` existente em um grafo legado, o protótipo congela cada folha e invalida seu `previous` uma vez; isso é experimental, não uma API adicionada ao produto.

| Bloco | CPU por encode |
| --- | ---: |
| Antes A1 | 188,874 ms |
| Depois B1 | 185,728 ms |
| Depois B2 | 186,700 ms |
| Antes A2 | 188,418 ms |
| Média antes | 188,646 ms |
| Média depois | 186,214 ms |

A redução foi **2,432 ms por encode, ou 1,29% de CPU**. A selagem evita a inspeção recorrente desses 147.957 campos, mas conserva as 148.281 visitas de objetos e o restante da descoberta do grafo. Todos os blocos produziram zero nós modificados e zero remoções nos deltas medidos. O fingerprint do checkpoint normalizado, ignorando somente o rótulo `FrozenObject` versus `Object`, coincidiu nos quatro blocos: `97ee14d8fdf54c25938c6913630e0876cf5e50efae383b371151a374857df44d`. O script também restaura o checkpoint e compara os dados completos dessas opiniões.

Esse resultado delimita o teto prático deste alvo no cenário medido. Não sustenta uma melhora grande e não justifica acrescentar adoção de saves e novos contratos de congelamento nesta rodada. Nenhuma alteração de produção foi promovida; os testes preparados para a API candidata foram removidos junto da proposta. Não é uma medida de FPS nem uma prova completa de equivalência após evolução da simulação.

[Script reproduzível](compare-opinion-snapshots.mjs) · [Quatro blocos originais](opinion-snapshot-results.json).
