# Aplicação de estados: gargalo confirmado, candidatos rejeitados

Baseline `ae39510`, Node v24.21.0. O [replay](profile-state-replay.mjs) capturou mensagens do worker real de uma cidade desenvolvida de 512 moradores a 1×. A captura contém 33 estados, 704 mensagens de movimento e 16 resumos. Depois dos cinco primeiros estados de aquecimento, 28 deltas foram aplicados sem simulação, clone, bind ou encode na região medida.

No [resultado sem profiler](state-replay-512.json), `CityStateGraph.apply` consumiu 813,36 ms de CPU, média **29,05 ms por pacote**, com pico de parede **78,62 ms**. O perfil amostrado separado serve para localizar código; não fundamenta o custo normal. O histórico somou 80,84 ms de parede em sete chamadas, cerca de um décimo do lote.

Os 28 deltas tinham 64.414 nós `FrozenObject`; 62.336 eram coordenadas `{x,y,z}` de `indoorLocation.trail/path`. São trajetórias legítimas. Removê-las ou colapsar suas identidades não foi adotado como atalho. [Contagens e caminhos](frozen-churn-shapes.json).

Dois protótipos mantiveram os IDs, o formato dos pacotes e o checkpoint final, mas não mostraram benefício grande consistente:

1. Dispensar a limpeza de campos antigos somente para `FrozenObject` efetivamente alocado no mesmo `apply`, com um Set local de IDs novos. O [controle](fresh-frozen-apply-results.json) piorou o custo conjunto de clone e aplicação; não foi promovido.
2. Alocar coordenadas numéricas de seis slots diretamente como `{x,y,z}` e dispensar uma segunda decodificação somente desses objetos novos. O [ABBA em processos separados](point-literal-apply-results.json) mediu CPU de aplicação de 3.364,77 → 3.429,05 ms por lote de 28 pacotes, sem melhora. A primeira baseline consumiu 3.943,59 ms e a última 2.785,96 ms; a deriva supera amplamente a diferença média. Clone e aplicação intercalados exercitam alocação/GC de forma diferente do replay pré-clonado, portanto esses tempos não substituem a medida de 29,05 ms acima.

Os quatro checkpoints do segundo controle tiveram o mesmo SHA-256: `eec820fc8e2f2bb491846982091bac26f3509374123e5654081df258359e8e8e`. Isso prova paridade da carga gravada, sem justificar um patch com desempenho incerto. O [runner](compare-fresh-frozen-apply.mjs) guarda os candidatos apenas em `/tmp`; `js/city_state.js` permanece sem alteração nesta rodada.

O custo recorrente está identificado. Uma próxima solução precisa reduzir trabalho ou representação com prova de alias, deltas e transições de autoridade; as duas especializações locais medidas aqui não resolveram esse custo.
