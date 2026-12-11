# O que aproveitar do Esenho para lettering no Suburban

Análise focada do código fornecido em `/home/jardel/repos/esenho`. O estudo cobre a dinâmica dos pincéis, a interface JS procedural, o spray de partículas, a estrutura SVG e a ABI de amostragem/exportação. Não é uma auditoria integral do aplicativo Esenho.

## Separar a letra da tinta

O desenho deve existir como caminhos vetoriais antes da rasterização. O Esenho já faz essa separação: [estrutura SVG](/home/jardel/repos/esenho/src/include/quadro_svg.h:147) distingue fill/stroke/opacity/cap/join e [geometria de path](/home/jardel/repos/esenho/src/include/quadro_svg.h:186); [parser de caminhos](/home/jardel/repos/esenho/src/svg/quadro_svg.c:720) traduz geometria para operações de traçado. Isso permite manter o mesmo esqueleto quando muda o material.

No Suburban, um conjunto original de comandos M/L/Q/C para cada glifo, com métricas e variantes, pode ser desenhado diretamente no Canvas2D. Não é preciso interpretar XML nem importar todo o renderer SVG. O esqueleto, os contornos e a composição da palavra precisam vir do estudo tipográfico: o pincel por si só não transforma uma fonte comum em pixo.

## Dinâmica e invariantes que interessam

| Propriedade | Evidência no Esenho | Consequência no gerador |
|---|---|---|
| Distância de deposição | [w_dyn_brush_stroke_to](/home/jardel/repos/esenho/src/quadro_brush_dynamics.c:365) acumula dabs pela distância dividida pelo raio, pela taxa por segundo e pelo tempo; interpola pressão/posição antes da emissão (386–400). | Textura deve acompanhar a distância do traço. Não sortear um número arbitrário de respingos por quadro nem usar a contagem de eventos de mouse como comprimento. |
| Semente | [estado explícito](/home/jardel/repos/esenho/src/quadro_brush_dynamics.c:209) inclui `random_seed`; [realism_hash/noise](/home/jardel/repos/esenho/src/include/quadro_brush_realism.h:38) liga ruído a coordenadas e seed. | Separar `writerSeed` (forma/identidade) de `seed` (execução/tinta), e usar PRNG local. Nunca depender de `Math.random()` global ou ordem de renderização da cidade. |
| Pressão | [realism_pressure](/home/jardel/repos/esenho/src/include/quadro_brush_realism.h:52): `p/(p+(1-p)*curve*.01)`, curva 100 linear; entrada é limitada a 0..1. | Permitir variação controlada de largura/depósito; não distorcer a topologia da letra. Em geração sintética, pressão é parâmetro do gesto, não sensor real medido. |
| Memória do contato | [realism_update](/home/jardel/repos/esenho/src/include/quadro_brush_realism.h:92) usa distância, tangente, atraso e flexão; fluxo/tamanho/pigmento variam ao longo do arco. | Irregularidade deve ter continuidade espacial. Independência aleatória a cada vértice produz tremor sem gesto. |
| Ruído ao longo do traço | [t=distance/scale](/home/jardel/repos/esenho/src/include/quadro_brush_realism.h:124) governa tamanho/fluxo/pigmento. | Em ampliação, o ruído deve mudar de escala junto com o traço; preservar desenho e ritmo nas diferentes resoluções de textura. |
| Velocidade | [cinemática](/home/jardel/repos/esenho/src/quadro_brush_dynamics.c:299) mede distância/tempo e filtra duas escalas de speed por EMA; [spray](/home/jardel/repos/esenho/src/plugins/brushes/particle_spray.c:72) limita `1+speed*.04` a 2. | Velocidade virtual pode alterar levemente dispersão e depósito, respeitando limites; não saltar de um material para outro. |
| Opacidade e composição | [JsBrushSurface.blendPixel](/home/jardel/repos/esenho/src/js_procedural_brush.js:28) faz source-over e respeita alfa da cor; [rasterizador dinâmico](/home/jardel/repos/esenho/src/quadro_brush_dynamics.c:614) combina intensidade/opacidade/cobertura. | Cor, opacidade e desgaste são dimensões distintas. Chamadas devem respeitar alfa já existente no contexto. Empilhar muitas camadas sem compensar cria tinta excessivamente escura. |
| Escala mínima | [Gaussian nibs](/home/jardel/repos/esenho/src/quadro_brush_dynamics.c:599) integra subpixels para preservar pressão/aspecto em pontas finas; [spray pequeno](/home/jardel/repos/esenho/src/plugins/brushes/particle_spray.c:75) ajusta densidade e raio. | Em texturas pequenas, priorizar silhueta e contraformas; não deixar pontos discretos engolirem o desenho. |
| Superfície e cerdas | [realism_coverage](/home/jardel/repos/esenho/src/include/quadro_brush_realism.h:137) orienta cerdas pela tangente e amostra relevo em coordenadas do canvas, cedendo à pressão/umidade. | Textura de parede não deve andar junto com cada glifo como um carimbo. Material de rolo não precisa da mesma névoa de spray. |

Essas são direções e mecanismos do código consultado, não uma prova de equivalência visual ou invariância matemática da engine sob qualquer subdivisão de eventos. O esquema de dabs tem discretização; portar fórmulas isoladas exigiria verificar cobertura e densidade na resolução real do Suburban.

## Spray: o que o código faz de fato

[Particle spray](/home/jardel/repos/esenho/src/plugins/brushes/particle_spray.c:16) tem densidade, jitter, tamanho de gota e acúmulo. [stroke_begin](/home/jardel/repos/esenho/src/plugins/brushes/particle_spray.c:50) inicia PRNG com coordenadas do início; [render_dab](/home/jardel/repos/esenho/src/plugins/brushes/particle_spray.c:68) rejeita raio/pressão/alfa inválidos, modula número de gotas por pressão, limita dispersão por velocidade, calcula bounds antes de tocar pixels e usa source-over. A distribuição usa a média de dois números uniformes por eixo; o comentário fala em gaussiana, mas **o código não calcula uma gaussiana exata**. Não convém copiar o comentário como garantia física.

O [preset Aerosol Spray](/home/jardel/repos/esenho/src/presets_data.js:1007) combina `shape:splatter`, flow 28, spacing 20, scatter 60, size/opacity jitter, grain 15 e buildup. É um preset de pintura livre, pensado para tamanhos maiores e edição interativa. Esses números não devem ser transpostos literalmente a letras de poucos pixels: causariam textura dominante e alto custo.

Para Suburban, basta um núcleo de tinta com halo discreto e granulação limitada, calculados uma vez por rasterização de obra. Rolo pode usar borda mais seca/compacta e contraste de depósito ao longo do percurso. Respingos/escoamento devem ter orçamento e bounds; não são elementos obrigatórios em toda assinatura.

## APIs existentes e custo de importação

- [EsenhoJsBrush](/home/jardel/repos/esenho/src/js_procedural_brush.js:64) usa ciclo `init → setParam → strokeBegin → renderDab → strokeEnd`, com spacing padrão 0.08 e entradas size/pressure/angle/speed/color/spacing/params. `renderDab` constrói superfície sobre **memória WASM** (`Uint32Array`, ABGR) (150–164). Importá-lo não basta para obter uma superfície Canvas2D: exigiria adaptador/buffer e conversões.
- [ABI de pincel](/home/jardel/repos/esenho/src/include/esenho_brush_abi.h:147) expõe `esb_sample_svg_path`, `esb_stroke_points_rgba`, `esb_render_svg_rgba` e `esb_stroke_to_svg_paths`. O [sampler](/home/jardel/repos/esenho/src/esenho_brush_abi.c:269) já aceita passo, taper, pressão, velocidade virtual, curvatura e seed. Pode ser útil para futura exportação ou editor, sem necessidade para o jogo atual.
- [Exportação vetorial](/home/jardel/repos/esenho/src/esenho_brush_abi.c:664) expande uma fita de largura variável por normais e pressão; é uma ponte interessante para SVG, mas não é tipografia nem fonte TTF.
- [quadro_text_to_path](/home/jardel/repos/esenho/src/svg/quadro_font.c:368) usa sua própria tabela vetorial e percorre bytes `char` do texto. **Não é um alfabeto de pixo** e o caminho mostrado não fornece decodificação Unicode/graphemes para português. Copiá-lo reproduziria o problema de ter geometria genérica e poderia quebrar acentos.

## Escolha para esta aplicação

Implementar um módulo estreito, original e independente no Canvas2D é a escolha proporcional: paths originais, métricas, formação de palavra/linhas, ajuste de bounds e materiais discretos. Isso preserva o pipeline atual de texturas 2D/3D, pode ser testado em Node sem browser e evita introduzir uma engine de pintura, XML, WASM ou buffers por pixel em cada obra.

O Esenho fornece **princípios de separação, estado e material**, especialmente distância/pressão/seed/cobertura. Importar a engine inteira só faria sentido se o produto passasse a exigir editor interativo com pincéis reais, intercâmbio de presets ou processamento raster avançado. Criar TTF não resolveria por si só ductus, ligaduras contextuais, identidade de autor e adequação à superfície; um gerador de caminhos conserva essas possibilidades sem depender de fontes instaladas.
