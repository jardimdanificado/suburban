# Amostras do shader de rastros — 9 de dezembro de 2026

`addGroundTracksToMaterial` carregava `terrainTrackMap` e `terrainPermanentTrackMap` para calcular os depósitos. Em seguida, `terrainTrackStrength(vTrackWorld, ...)` amostrava as mesmas duas texturas nas mesmas coordenadas para calcular a marca central. O shader também precisa das duas amostras na posição vizinha para formar o relevo da borda e de uma amostra de tinta.

A marca central agora recebe o `deposit` e o `permanentDeposit` que já foram lidos. A chamada na posição vizinha mantém sua própria leitura e o mesmo teste de UV. A fórmula de idade, intensidade, areia, sujeira, relevo e tinta não mudou. A contagem explícita de `texture2D` nesse caminho cai de **sete para cinco por fragmento**, removendo duas leituras duplicadas.

## Verificação

- `terrain_tracks.test.mjs` verifica a passagem das amostras centrais, a chamada deslocada e as cinco operações geradas pelo trecho do shader.
- `dirt_road_visuals.test.mjs` e `terrain_track_layers.test.mjs` passaram.
- O caso direcionado de prazos de rastros em `terrain_tracks.test.mjs` passou. O arquivo completo ainda contém uma expectativa divergente de posição das rodas em `carts produce two narrow wheel paths...`; essa rotina não foi alterada.
- Sintaxe de JavaScript e `git diff --check` passaram.

Não foi medida a duração de GPU nem comparados pixels no navegador. A contagem comprova menos chamadas no shader-fonte; o driver pode otimizar amostras redundantes por conta própria, então não há aqui uma afirmação de ganho de frame ou de memória gráfica.
