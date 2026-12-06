# Identidade de programas WebGL — 6 de dezembro de 2026

Esta rodada investigou a thread principal inteira, incluindo mensagens e
chamadas nativas, em vez de começar pelos tempos já publicados pelo profiler
do jogo. Baseline: `cae7ee1` (`otimização 7`).

## Evidência e causa

Uma captura do jogo com 512 moradores, mapa 128 e seed 1337 encontrou chamadas
sincronizantes de `getProgramInfoLog` durante a primeira montagem 3D. A janela
registrou 63 tarefas longas, com máximo de 2.299 ms. O perfil V8 amostrou cerca
de 1,62 s diretamente nessa chamada. Grande parte do restante apareceu como
`(program)`, sem atribuição suficiente para chamá-la de tempo de GPU. O backend
era SwiftShader; esses tempos não representam hardware gráfico do jogador.

A cena tinha 90 objetos de programa WebGL. Doze chaves repetiam o identificador
da iluminação local. A inspeção encontrou duas fontes de trabalho redundante:

- Os lados A/B da transição de terreno usavam GLSL igual e uniforms distintos,
  mas incluíam o lado na chave do programa. Cada lado criava outro programa.
- Clones conservavam o hook de iluminação da origem. A injeção de GLSL já era
  idempotente, mas a chave de cache recebia outro sufixo de iluminação. Quando
  a travessia da cena descobria um clone já desenhado, o mesmo shader recebia
  outra identidade e podia ser recompilado.

## Correção

O lado da máscara continua em `terrainBlendSide`, privado de cada material,
mas deixa de diferenciar a chave do programa. `NightLighting.decorate` conserva
a identidade herdada quando a chave já declara a iluminação, mantendo o wrapper
que conecta os uniforms ao controlador atual. As chaves de outras modificações
e a distinção de iluminação inclinada continuam presentes.

Nenhum GLSL, textura, geometria, luz, resolução, frequência de simulação ou
uniform de efeito foi removido. A mudança está na reutilização de programas.
Os nomes dos materiais A/B continuam distintos para diagnóstico.

## Medição controlada

Fixture WebGL com os módulos reais: materiais Lambert, Phong e Standard,
transições complementares, fades de qualidade e uma luz local. Resolução
320×240. Cada render termina com `readPixels`, portanto a medida inclui a
conclusão do trabalho desenhado, não apenas sua submissão.

Quatro execuções em ordem antes/depois/depois/antes, com renderers novos.
A janela soma a primeira utilização nas fases inicial, intermediária e final
da transição. Médias de duas execuções por versão:

| Métrica do fixture | Antes | Depois | Redução |
| --- | ---: | ---: | ---: |
| Programas WebGL criados | 18 | 12 | 33,3% |
| Tempo acumulado das três fases | 1.401,65 ms | 895,20 ms | 36,1% |

Uma verificação adicional atrasou a decoração dos clones até a segunda
renderização. O baseline criou 27 programas; a correção criou 12. Na etapa da
descoberta tardia, o baseline criou nove programas adicionais; a correção não
criou nenhum. Essa comparação adicional tem um par de amostras e comprova o
mecanismo, não uma média de desempenho.

Todos os hashes de pixels coincidiram em cada fase, em todas as quatro
execuções principais e no par de decoração tardia. Não houve erros de shader.
Chamadas de desenho e triângulos por fase também coincidiram.

Os tempos foram medidos em Chromium/SwiftShader e o cache de shaders do driver
não foi controlado. Não são uma promessa de ganho de FPS, tempo de GPU em
hardware ou redução percentual do stutter do jogo inteiro. O ganho estrutural
comprovado é criar menos programas para os mesmos shaders e pixels.

[Dados brutos, ambiente e verificações](performance-terrain-shader-identity-results.json).

## Testes e reprodução

Três verificações de identidade falharam antes da correção e passaram depois.
Os 20 testes diretamente relacionados a iluminação, grade noturna, transições
e pool de fades passaram. A ampliação para rastros totalizou 34/35 testes.
A falha de largura do eixo de carrinho em `terrain_tracks.test.mjs` também foi
reproduzida no baseline, que passou seus outros 14 testes. Não foi corrigida
nesta rodada. A suíte completa não foi executada.

```sh
node --test --test-isolation=none --test-reporter=tap \
  tests/night_lighting.test.mjs tests/night_light_grid.test.mjs \
  tests/terrain_transition_geometry.test.mjs tests/terrain_quality_fade.test.mjs \
  tests/terrain_tracks.test.mjs
```

Sirva os checkouts antes/depois sob a mesma origem, junto de Three.js 0.160.0.
Abra `tests/terrain_shader_variants_benchmark.html?root=/before/&three=/three.mjs`,
depois troque `root` por `/after/`. Repita em ordem ABBA. Acrescente `&late=1`
para a descoberta tardia dos clones. O fixture publica JSON na página e em
`window.result`; recarregue entre versões para criar outro contexto WebGL.
