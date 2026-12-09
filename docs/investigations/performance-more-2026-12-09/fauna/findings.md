# Fauna: otimizações de ninhos rejeitadas

Referência: `a69732451e8e16c2ac238f2469d4257d3becc678`, Node v24.21.0.

A cidade desenvolvida real começa com 523 ninhos. A verificação de suporte continua necessária por update: uma entidade pode ser destruída, a planta pode crescer ou mudar de escala/espécie, e um suporte pode sumir sem uma revisão exclusiva de fauna. Ninhos de proprietários ausentes conservam o tempo de vida existente; removê-los seria mudança de regra.

Foram testadas duas alternativas que preservaram o estado integral, sem mudança de RNG:

1. Um `WeakMap` por ninho guardava os valores efetivos usados na validação. Evitava trigonometria, mas as comparações dos inputs custavam quase o trabalho evitado. CPU da verificação: 408,8/577,0 ms antes e 384,5/428,0 ms depois. O custo total apresentou variação maior que a economia demonstrável.
2. A verificação calculava somente a altura da copa e resolvia x/y do galho quando era necessário reposicionar o ninho. Nenhum cache ou novo contrato de invalidação. CPU da verificação: 425,9/390,4 ms antes e 309,3/392,1 ms depois; média 408,1→350,7 ms, cerca de 57,5 ms economizados na carga de 1.800 updates/119 minutos. CPU total média 9.038,7→9.332,7 ms, uma regressão de 3,3% nessa execução.

Cada comparação usa a mesma captura restaurada, ABBA, RNG determinístico, 1/60 e apenas a implementação da verificação trocada. Hashes de animais/ninhos e do grafo inteiro coincidiram nas quatro execuções de ambas as alternativas (campos de diagnóstico Profile zerados). As mudanças eram semanticamente equivalentes, mas a evidência não demonstra um ganho global nem um novo gargalo grande. As duas alternativas foram removidas da produção.

Testes experimentais passaram para crescimento/escala, espécies de todos os modelos, fallback visual, fronteiras exatas de altura, pose, seed, destruição e troca de suportes, restauração e resolvedor de poleiro customizado. `fauna_movement` e `fauna_prey` passaram. O gate `fauna` mantém as falhas já conhecidas da referência, relativas a pecuária, pastagem e poleiro de cerca. Nenhuma correção de regras foi feita para contorná-las.

`nest-cache-experiment.json` e `nest-checks-comparison.json` mantêm os valores completos. `height-only-candidate.patch` preserva a alternativa final como experimento rejeitado. `compare-nest-checks.mjs` faz a comparação; para reproduzir a alternativa, aplicar o patch em uma cópia isolada da referência e salvar a versão anterior em `/tmp/suburban-more-fauna-baseline.js`. A medição inclui wrappers de relógio/CPU por verificação e não envolve renderer, rede, GPU ou FPS.
