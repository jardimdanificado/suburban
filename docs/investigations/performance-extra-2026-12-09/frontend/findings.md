# Índice das embarcações locais durante a preparação gráfica

Baseline: `4d4c2fe` (`otimização 8`). O patch desta rodada está somente em `js/city_watercraft_renderer.js`. A correção anterior de modelos sem vaga de fundeio já está na referência.

## Causa

Para cada barco local, `syncCityWatercraft` expandia `coordinator.vessels.values()` para um array e procurava sua representação mundial com `find`. O coordenador contém uma embarcação municipal por rota dirigida; com N cidades ele pode ter N × (N − 1) embarcações. Os 14 barcos locais do cenário repetiam a cópia de toda essa coleção em cada quadro, mesmo quando o barco procurado aparecia cedo no array. Havia também uma expansão para selecionar os barcos atracados e uma passagem para os retornos.

O patch reúne a seleção dos atracados e um Map das representações da cidade observada em uma passagem. Cada barco consulta esse Map. O Map dura uma chamada; mudanças de status, dono, identificador, inserção ou remoção aparecem na chamada seguinte, sem protocolo novo de invalidação. A ordem dos atracados e a primeira correspondência de `find` são preservadas. IDs NaN continuam sem correspondência, conforme a igualdade estrita original.

## Resultado final

Quatro processos independentes em ordem antes/depois/depois/antes; média das duas medianas por versão, após 80 quadros de aquecimento em cada tamanho. Cada mediana reúne cinco amostras de 30 quadros.

| Cidades | Embarcações globais | CPU antes (ms/quadro) | CPU depois (ms/quadro) | Redução |
| --- | ---: | ---: | ---: | ---: |
| 32 | 992 | 0,400 | 0,217 | 45.8% |
| 64 | 4,032 | 0,715 | 0,317 | 55.7% |
| 128 | 16,256 | 2,699 | 1,131 | 58.1% |
| 256 | 65,280 | 30,059 | 5,316 | 82.3% |

No maior cenário, as visitas globais caíram de **1.044.480 para 130.560 por quadro**. Foram removidas 15 expansões de array, equivalentes a **979.200 referências copiadas por quadro**. Isso mede trabalho e alocação de referências; não estima bytes de heap ou pausas de GC. A correção mantém as 31 representações gráficas, suas classes, posições, ângulos e vagas de fundeio. Todos os hashes e o controle de vaga liberada coincidiram nos quatro processos de timing e nos dois processos de contagem.

Dados completos em `vessel-index-comparison.json`, com as quatro execuções e as duas contagens isoladas. Em 32 cidades, a economia absoluta desta rodada é somente cerca de 0,18 ms; o grande ganho aparece quando a coleção global cresce.

## Reprodução

`benchmark-vessel-index.mjs` usa `World`, `CitySimulation`, `WorldNetCoordinator` e Three reais. Seed 1337, preset 1, mapa 128, 24 moradores e 14 barcos locais. Os diretórios online de 32/64/128/256 cidades são sintéticos; as embarcações e a seleção gráfica são geradas pelos caminhos reais. Cada tamanho aquece 80 chamadas, depois executa cinco amostras. Contagens de iterações são feitas em dois processos separados, sem contaminar os call sites usados nas medições de CPU. A quantidade global de barcos é aquela produzida pelo próprio coordenador.

As versões comparadas diferem somente no renderer. A cópia da referência altera apenas os imports relativos para apontarem ao checkout; o corpo do renderer corresponde a `4d4c2fe`. Para medir um módulo alternativo, a variável `SUBURBAN_WATERCRAFT_MODULE` aceita seu caminho absoluto; imports relativos da cópia devem continuar apontando para os módulos da mesma revisão no checkout. O módulo Three usado neste host é `/tmp/suburban-three-0.160.0.mjs`.

```sh
SUBURBAN_WATERCRAFT_MODULE=/caminho/renderer-anterior.mjs node docs/investigations/performance-extra-2026-12-09/frontend/benchmark-vessel-index.mjs . /caminho/three.module.mjs 30
node docs/investigations/performance-extra-2026-12-09/frontend/benchmark-vessel-index.mjs . /caminho/three.module.mjs 30
```

A primeira rodada ABBA, guardada em `warm8-counted-rejected/`, foi substituída: o contador modificava temporariamente o método `Map.values` entre aquecimento e medição, causando recompilação JIT nas amostras iniciais. Seus tempos não fundamentam a conclusão final. A rodada final aquece mais e mantém a contagem em processos independentes.

Os hashes comparam IDs, classes, posições e ângulos dos modelos, além das vagas de fundeio, em cada cenário. O controle final libera uma vaga e confere a criação imediata do barco que aguardava. As medições são de CPU de preparação em Node, sem desenho WebGL, GPU ou FPS do navegador. O maior efeito se aplica a diretórios online grandes; em 32 cidades o custo após a correção anterior já era pequeno.

Para as contagens, rode o mesmo comando com `SUBURBAN_WATERCRAFT_COUNT_ONLY=1` em processos separados. `compare-vessel-results.mjs` recebe os quatro JSONs ABBA, o caminho de saída e os dois JSONs de contagem; ele valida a paridade antes de gravar o resumo.

## Validação

O teste de regressão exige duas passagens globais, independentemente da frota local; a referência faz oito passagens para seis barcos e falha nesse teste. Os outros testes conferem duplicados, mutações entre quadros, cityId ausente, barcos estrangeiros e igualdade estrita de NaN. O patch passou nos cinco testes novos e em 44 testes vizinhos únicos de porto, barcos e rede mundial. Os dois comandos no log repetem os cinco novos testes, totalizando 54 execuções / 49 testes únicos. Sintaxe e `git diff --check` passaram.

Uma tentativa separada de trocar `Object.entries` por `for..in + Object.hasOwn` em `dirtVisual` foi rejeitada: o primeiro bloco sofreu forte aquecimento JIT e a referência já aquecida foi mais rápida. Nenhuma mudança de produção foi aplicada nessa tentativa. Dados em `dirt-visual-rejected.json`. A busca de margem de água sem berth também foi inspecionada, mas o cenário regular gerado possui berth; ela não foi promovida como gargalo comum sem evidência de ocorrência.
