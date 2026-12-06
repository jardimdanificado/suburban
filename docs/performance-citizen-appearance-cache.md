# Retenção histórica de aparências — 6 de dezembro de 2026

Referência: `06c1f06` (`otimização 9`). Esta rodada encontrou crescimento de memória
no cache de resolução de poses, mesmo quando a roupa visível permanecia igual.

## Causa e correção

`CityCitizenModels.appearanceFor()` cria outro objeto de aparência quando muda a
identidade do array `citizen.wardrobe`. A atualização diária de roupas usa
`wardrobe.filter(...)`, substituindo esse array mesmo quando nenhuma peça sai.

Cada cidadão mantinha um Map por pose, contendo outro Map de todas as aparências
já vistas. Os objetos anteriores de aparência nunca eram reutilizados, mas seus
arrays de guarda-roupa e registros de resolução continuavam alcançáveis. Trocas
reais de roupa ou cor também alimentavam esse histórico.

O cache de poses agora pertence somente à aparência atual. Quando ela muda,
`poseBatches.clear()` libera as referências anteriores. Aparência inalterada
conserva os mesmos mapas e objetos de resolução. Geometrias, materiais e batches
de desenho continuam nos seus caches próprios; não são descartados ou recriados
por essa limpeza.

O limite passa de **O(P × K × A)** para **O(P × K)**: P cidadãos, K poses visitadas
e A aparências históricas. A mudança não reduz detalhes gráficos, ações,
atualizações de roupas ou frequência da simulação.

## Retenção medida

`scripts/benchmark-citizen-appearance-cache.mjs` usa Three.js 0.160.0 e os assets
OBJ reais, através das chamadas normais `begin/add/end`. Ambiente: Node 24.21.0,
V8 13.6.233.17-node.53, Linux x64.

Fixture: 1.024 cidadãos, duas camisas disponíveis, mesma roupa vestida e uma pose
idle exercitada. O preload normal carrega 12 das 291 poses do catálogo. O ensaio
repete 128 vezes a substituição do array feita pelo filtro diário, mantendo os
mesmos objetos de roupa e dados visuais. **Não simula 128 dias completos da
cidade.** Três chamadas explícitas de GC precedem cada leitura do heap.

Quatro processos independentes, ordem antes/depois/depois/antes. Médias das duas
execuções por versão; MB abaixo significa 1.000.000 bytes:

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Heap JS inicial | 31,22 MB | 31,20 MB |
| Heap JS após 128 recriações | 135,35 MB | 31,48 MB |
| Crescimento do heap | 104,13 MB | 0,28 MB |
| Entradas finais no cache | 132.096 | 1.024 |

Foram **103.865.436 bytes de heap retido evitados**, cerca de **103,9 MB** e
**76,7% do heap final desse ensaio**. O cache anterior guardava 129 aparências por
cidadão/pose; o corrigido guarda uma. O crescimento residual do processo inclui
outros dados e não foi atribuído inteiramente a esse cache.

Os hashes dos dados visuais coincidiram nas quatro execuções e nos cinco pontos
amostrados. Incluem matrizes, cores, atributos de instância, atributos de
geometria e índices. O número de batches e meshes permaneceu igual. Isso verifica
dados de desenho; não é comparação de pixels nem medição de memória de GPU.

## CPU no caminho normal

Também foi executado `benchmark-citizen-render.mjs`, com Three.js real, 1.024
cidadãos gerados pela cidade, preload lazy e 720 quadros por processo, em ABBA.
O workload inclui deslocamentos, poses de trabalho, roupas, estampas e morphs.
Inicialização não entra na medição de montagem dos quadros.

| CPU da thread na montagem | Antes | Depois |
| --- | ---: | ---: |
| 720 quadros | 4.786,25 ms | 4.771,53 ms |
| Segunda metade, 360 quadros | 2.345,55 ms | 2.361,70 ms |

As médias variaram menos de 1%, em sentidos opostos nas duas janelas. Não há
ganho de CPU estabelecido nesse workload. Os hashes das instâncias e da
geometria usada coincidiram em todos os processos.

O resultado demonstrado é a remoção da retenção acumulativa. Não foi medido
ganho de FPS, redução de pausas de GC no navegador ou economia de RSS/VRAM.

## Verificação

- Teste de regressão executado antes: falhou porque aparências antigas
  continuavam alcançáveis pelos mapas de poses.
- O teste corrigido cobre 24 cópias do guarda-roupa, troca/retorno entre duas
  roupas, idle e seis poses reais de caminhada. Confere cores, geometrias e
  identidade dos cache hits entre desenhos sem mudança.
- **62/62 testes relacionados passaram**: modelos, índices, gait, shading,
  saias, batches, padrões de roupas e visibilidade em interiores. O gate também
  percorre o catálogo anatômico completo; levou aproximadamente 124 segundos.
- A suíte completa do repositório não foi executada.

Outra investigação confirmou meshes invisíveis no percurso de matrizes da cena,
mas o custo absoluto medido foi somente cerca de 0,029 ms por atualização em uma
fixture com 444 meshes. Essa alteração não foi aplicada como suposto grande
ganho de FPS.

## Reprodução

O módulo Three.js deve ser uma cópia real da versão 0.160.0:

```sh
SUBURBAN_BENCH_THREE=/caminho/three.mjs node --expose-gc scripts/benchmark-citizen-appearance-cache.mjs /checkout/anterior
SUBURBAN_BENCH_THREE=/caminho/three.mjs node --expose-gc scripts/benchmark-citizen-appearance-cache.mjs
SUBURBAN_BENCH_THREE=/caminho/three.mjs SUBURBAN_BENCH_LAZY=1 SUBURBAN_BENCH_CITY_CROWD=1 SUBURBAN_BENCH_FRAMES=720 node scripts/benchmark-citizen-render.mjs
node --test --test-isolation=none --test-reporter=tap tests/citizen_models.test.mjs tests/citizen_index.test.mjs tests/citizen_gait.test.mjs tests/citizen_shading.test.mjs tests/citizen_skirts.test.mjs tests/citizen_batches.test.mjs tests/clothing_patterns.test.mjs tests/indoor_citizen_visibility.test.mjs
```

O benchmark de retenção também aceita `SUBURBAN_BENCH_POPULATION`,
`SUBURBAN_BENCH_CHANGES` e `SUBURBAN_BENCH_SCENARIO=outfit` para alternar as duas
camisas. Dados completos: [performance-citizen-appearance-cache-results.json](performance-citizen-appearance-cache-results.json).
