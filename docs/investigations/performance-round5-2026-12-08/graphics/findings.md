# Pico de criação das árvores ao aproximar a câmera

Baseline de produção: `ae39510`. Cena natural restaurada de `/tmp/suburban-developed-512/developed-state.json`: 512 moradores, minuto 5520, 25 prédios, 449 plantas, 260 animais e 523 ninhos. Chromium 159.0.8154.6 e Three 0.160.0. A cidade fica pausada, com modelos e terreno inicial aquecidos. Os desenhos WebGL ficam desativados: estes resultados medem preparação JavaScript, não FPS ou GPU.

## Causa e alcance

A primeira aproximação da câmera cruza o limite `terrainPixelsPerTile < 16` usado por `compactTrees`. Nesse momento, `BotanicalTreeInstances.add` precisa criar as geometrias completas das espécies visíveis. O cache já conserva cada combinação espécie/compacto: a segunda aproximação não refaz essas geometrias. O problema observado é um pico de inicialização síncrona, e não reconstrução em todos os frames.

No probe causal, a transição de zoom 1,2 para 6 encontrou 19 geometrias completas ainda ausentes. Todas foram criadas no mesmo frame 15 (zoom 2,8). O primeiro diagnóstico atribuiu aproximadamente 107 ms dos 123 ms desse frame à criação dessas geometrias. O terreno consumiu cerca de 7 ms. Na aproximação repetida, nenhuma geometria botânica foi criada e o pico da sequência caiu para 22,8 ms. A cidade parada não elimina essa primeira transição.

As operações vetoriais privadas `add`, `mul` e `mix` percorriam cada vetor de três componentes com `Array.map`, criando callbacks em loops de folhas, ramos, frutos e flores. A correção calcula as mesmas três componentes diretamente. `unit` também passa as três componentes diretamente a `Math.hypot`. A sequência de cálculos por componente, o gerador pseudoaleatório, os números gerados e a ordem dos vértices permanecem iguais.

Os helpers são privados. Seus consumidores internos usam vetores densos de três componentes, como o `cross` existente já pressupõe. O consumidor adicional do builder exportado é `farm_plant_geometry.js`; seus pontos, cores e tamanhos também são vetores de três componentes. Nenhum contrato público de arrays esparsos, getters ou implementação própria de `map` foi encontrado.

## Comparação antes/depois

Quatro páginas novas foram executadas em ordem antes/depois/depois/antes. Somente a fonte de `botanical_trees.js` muda entre as versões; o restante da aplicação usa o checkout atual. Cada página restaura a mesma cidade e aquece o mesmo enquadramento antes do zoom. Os timers de geometria servem à atribuição e estão incluídos no tempo total do frame.

| Execução | Fonte | Frame da primeira transição | Criação das 19 geometrias |
| --- | --- | ---: | ---: |
| A1 | anterior | 126,5 ms | 107,0 ms |
| B1 | corrigida | 120,1 ms | 95,5 ms |
| B2 | corrigida | 101,1 ms | 80,5 ms |
| A2 | anterior | 168,2 ms | 140,2 ms |
| Média das duas execuções | anterior | 147,35 ms | 123,60 ms |
| Média das duas execuções | corrigida | 110,60 ms | 88,00 ms |

O frame dessa primeira transição ficou **24,9% menor**, aproximadamente **36,75 ms** a menos. A parcela de criação das geometrias ficou 28,8% menor. Existe variação considerável do host; não extrapolar os números absolutos para outros computadores. A correção reduz o pico, mas ainda deixa mais de 100 ms nesse cenário. Não reduz a qualidade, não omite árvores e não adia sua exibição.

Um controle independente em Node compara todas as 41 espécies em versões compactas e completas, em ordem ABBA ABBA, quatro varreduras por bloco. O primeiro ensaio mediu CPU média de 284,13 para 204,99 ms por varredura (27,9% menor). A repetição final, que também valida as culturas agrícolas, mediu 342,42 para 257,54 ms (24,8% menor). São tempos de geração de superfícies, não de um frame completo. Os dados e a oscilação do host ficam registrados.

[Browser ABBA](browser-abba/results.json) · [Controle de superfícies inicial](botanical-vectors.json) · [Controle final](botanical-vectors-final.json).

## Preservação e testes

O SHA-256 dos bytes Float64 de cada atributo gerado (`positions`, `colors`, `uvs`, `flex`, `parts` e `woodMask`) coincide entre as fontes para as 82 combinações de espécies e modos:

`65511e601da668f9c955141d42da3ef1d1347edc215d683f49f999be548f21b7`

O mesmo controle das 90 culturas de `farmPlantSurface` também coincide:

`c2ba025b9ae68483afba639e88188340178ee70d031ca4e531438868e5a226aa`

Isso conserva inclusive cada valor anterior à conversão para Float32 da geometria, além das quantidades e ordem dos vértices. As normais são derivadas dos mesmos valores pelo mesmo caminho de Three. Não foram alterados regras, saves, RNG da simulação ou contratos de transporte.

Passaram **15 testes** de `botanical_trees`, `vegetation_color` e `farm_ground_coverage`, incluindo geração determinística de todas as espécies, reuso da geometria ao mudar zoom, crescimento, disposição e invalidação de uploads. `node --check js/botanical_trees.js` e `git diff --check` passaram. [Log do gate](botanical-gate.tap).

## Candidatos rejeitados nesta rodada

O perfil anterior atribuía custo recorrente à atualização de matrizes da cena. O probe encontrou 2.400 nós e 2.404 chamadas de `updateMatrixWorld` por frame. Um teto artificial que desativa a atualização de **todas** as matrizes não demonstrou ganho: média 14,37 ms contra 14,02 ms na baseline dos extremos. Desativar apenas a atualização da raiz também não melhorou o resultado. O teto desconsidera invalidação e não é candidato funcional; nenhum patch de matrizes estáticas foi aplicado. [Dados](static-transforms/static-transforms.json).

A alternância de unidade selecionada não demonstrou reconstrução botânica. Os picos observados durante esse trecho ainda tinham trabalhos de terreno iniciados pelo zoom anterior; não foram atribuídos ao cutaway sem prova. Reescritas de matrizes de animais e alguns passes de culling permanecem com teto pequeno no perfil existente, portanto não foram promovidos como grande otimização.

## Reprodução

Na raiz do repositório, com o fixture, Chromium, Playwright e Three nos caminhos documentados no runner:

```sh
git show ae39510:js/botanical_trees.js > /tmp/suburban-botanical-baseline.mjs
node docs/investigations/performance-round5-2026-12-08/graphics/compare-botanical-vectors.mjs /tmp/suburban-botanical-vectors.json
node docs/investigations/performance-round5-2026-12-08/graphics/compare-botanical-browser.mjs /tmp/suburban-botanical-browser
node --test --test-isolation=none tests/botanical_trees.test.mjs tests/vegetation_color.test.mjs tests/farm_ground_coverage.test.mjs
```

O benchmark de navegador usa exclusivamente um servidor em `127.0.0.1`; este sandbox exigiu executar esse benchmark fora da restrição de bind local. A revisão automática autorizou a execução. Nenhum recurso externo foi necessário.
