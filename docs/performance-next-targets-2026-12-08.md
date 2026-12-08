# Novos alvos de maior impacto — 8 de dezembro de 2026

Esta rodada amplia a investigação para uma cidade evoluída e para a preparação gráfica completa. Duas causas novas justificaram correção: estoques pessoais densos para materiais biológicos e o custo do detalhamento do próprio profiler gráfico. As [correções anteriores](performance-fixes-2026-12-08.md) permanecem no checkout.

## 1. Cada material descoberto acrescentava um zero a todos os moradores

`CityResourceCatalog.registerGood` inicializava cada material em todos os inventários pessoais, mesmo sem posse. O produto população × diversidade de materiais aumentava o número de propriedades examinadas em cada transação, o tamanho do checkpoint e o custo de sua cópia/restauração. A contagem de nós do grafo não revelava esse crescimento: as propriedades se acumulavam dentro dos mesmos objetos de inventário.

A cidade real gerada com mapa 128, preset 1, seed 1337 e 1.024 moradores tinha 455 descrições de materiais disponíveis em suas plantas e animais. Cadastrar explicitamente esses materiais criava **465.920 campos pessoais com valor zero**. Não foram inventadas espécies ou centenas de mercadorias artificiais. Esse ensaio exercita um catálogo alcançável, mas não demonstra que a demanda autônoma descubra todos esses materiais numa partida comum.

A correção evita o preenchimento populacional somente para definições `resource === true`. Ao receber uma unidade, extração e importação já criam a propriedade necessária. O worker compacta uma única vez os zeros biológicos de saves antigos ao assumir autoridade. Quantidades positivas, bens comuns, produtos derivados, propriedades desconhecidas, os inventários e seus aliases são preservados. A inicialização de prédios, fretes e depósitos conserva seu contrato; compras e entregas continuam usando os mesmos caminhos.

O benchmark final alterna antes/depois/depois/antes, mantendo o mesmo encoder atual e restaurando somente `registerGood` da baseline no ramo anterior. Cada bloco faz oito encodes após aquecimento, com revisão avançando. Todos os deltas medidos têm zero nós modificados. As médias das duas execuções de cada versão foram:

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Campos pessoais zero desses materiais | 465.920 | 0 |
| CPU média de encode | 142,33 ms | 89,73 ms |
| Tempo médio de encode | 142,52 ms | 90,06 ms |
| Checkpoint como referência JSON | 35,34 MB | 21,51 MB |
| Cadastro dos 455 materiais | 154,39 ms | 2,57 ms |
| Cópia por `structuredClone` | 351,16 ms | 270,87 ms |
| Aplicação inicial + bind | 473,81 ms | 400,68 ms |

Isso corresponde a **37% menos CPU nesse encode** e **39% menos bytes na representação JSON do checkpoint**. Não são medidas de FPS, tamanho binário de `postMessage` ou pico de RAM. A compactação única do estado legado denso custou 156–160 ms; a comparação separa esse custo do caminho recorrente. Os quatro hashes semânticos coincidiram, incluindo quantidades físicas, inventários não biológicos, definições, estoques totais e saldos. Produção e passagem do tempo ficam fora deste benchmark; suas regras são exercitadas pelos testes funcionais.

[Resultados finais](investigations/performance-next-2026-12-08/lifecycle/sparse-citizen-1024-results.json) · [Script reproduzível](investigations/performance-next-2026-12-08/lifecycle/sparse-citizen-comparison.mjs).

As regressões cobrem cadastro, adoção idempotente de saves, nascimento, migração, importação de estoque/proveniência e exportação real do worker. O gate combinado de recursos e protocolo passou nos **32 testes**. [Log](investigations/performance-fixes-2026-12-08/resource-lot-archive-final.tap).

## 2. O profiler detalhado acrescentava milissegundos ao frame medido

A preparação de uma cena real aquecida de 1.024 moradores foi medida com o relógio nativo e desenhos WebGL desativados. O primeiro perfil detalhado exagerava o custo normal: quatro leituras adicionais de relógio por cidadão elevavam as chamadas de aproximadamente 99 para 4.201 por frame. Na comparação alternada, a preparação passou de **9,28–9,48 ms sem profiler para 16,13–16,37 ms com detalhamento**, aproximadamente 6,87 ms extras. As instâncias e os batches preparados coincidiram.

Agora o profiler padrão mantém as medidas agregadas por fase. Os tempos internos por cidadão exigem `?profile&profileCitizenDetails=1`. Quando desativados, o painel identifica o detalhe como desligado e mostra `n/d`, em vez de apresentar zero como se tivesse sido medido. O modo normal, com profiler desligado, já não pagava por esses timers; este ganho se aplica à análise com profiler ativo.

Na comparação final das fontes anterior/corrigida, com profiler ativo nas duas versões, a preparação média passou de **16,50 para 10,28 ms/frame** (37,7% menor), e as chamadas de relógio caíram de 4.201 para 105 por frame. Reativar explicitamente o detalhe na versão atual restaurou as 4.201 chamadas e 16,8–17,3 ms/frame, confirmando o mecanismo. Os fingerprints de matrizes, cores e atributos dos 80 batches de corpos, cabelo e acessórios coincidiram, com 1.024 instâncias e zero erros de página/shader. O gate de configuração, apresentação de métricas e regressões gráficas passou nos **15 testes**.

[Diagnóstico e limites](investigations/performance-next-2026-12-08/graphics/unprofiled-1024/findings.md) · [Comparação final](investigations/performance-next-2026-12-08/graphics/profiler-detail-fix/results.json) · [Testes](investigations/performance-next-2026-12-08/graphics/profiler-detail-tests.tap). A medição de renderização por software do primeiro ensaio é separada e não fundamenta uma afirmação sobre a GPU do usuário.

## Candidatos investigados sem alteração de regras

Uma cidade autônoma de 512 moradores avançou 4.320 minutos de aquecimento e mais 720 de observação em fast-forward. Terminou com 25 prédios, 260 animais e 523 ninhos; 435 ninhos tinham um dono que já não existia. A rotina atual conserva ninhos abandonados e verifica seus suportes a cada update. Removê-los alteraria o mundo, portanto não foi adotado como atalho de performance.

Uma repetição em 1× restaurou corretamente o mapa e executou 1.800 updates em mais 120 minutos: 9,10 s de CPU total. A verificação dos ninhos somou cerca de 494 ms nos wrappers, ou 0,27 ms/update, com 816.847 consultas de poleiro. É um mecanismo de crescimento confirmado, mas ainda secundário neste cenário. A simulação por minuto somou 4,50 s; seu maior pico foi 183 ms. Os tempos dos wrappers são aninhados e não devem ser somados. [Dados 1×](investigations/performance-next-2026-12-08/simulation/developed-motion-512.json).

O perfil da janela fast-forward teve forte interferência do host: 176,49 s de parede contra 47,46 s de CPU. As contagens de amostras ajudaram a localizar candidatos; os pesos por tempo de parede não servem como atribuição precisa de CPU nessa execução. O primeiro ensaio de movimento perdeu os comprimentos dos arrays tipados ao guardar o fixture em JSON e foi descartado. O script de gravação agora preserva esses arrays, e o leitor recupera o fixture antigo antes de aplicar o grafo.

Na preparação gráfica sem detalhamento, aparência e cabelo continuam relevantes, mas o custo próprio da matriz do cabelo foi cerca de 0,29 ms/frame. Um cache só dessa matriz teria teto pequeno e exigiria invalidar animação, transformação, lote e aparência; não foi acrescentado. O áudio também contém uma limpeza condicional com busca repetida acima de 4.096 IDs retidos, mas não foi demonstrada frequência ou contribuição relevante no fluxo atual.

A descoberta do restante mutável do grafo após cada transação continua sendo um alvo geral grande: o benchmark de catálogo ainda gasta cerca de 90 ms mesmo após a correção dos zeros. Os experimentos anteriores que dispensavam descobertas por rastreamento incompleto perderam escritas por aliases; não foram reintroduzidos. A suíte integral do repositório não foi executada nesta rodada.
