# Esenho: recursos confirmados e encaixe possível no Suburban

Estudo de código em 11/12/2026. Escopo: ferramentas visuais úteis para santinhos, cartazes e outras peças de uma campanha fictícia dentro da simulação. Esta análise não altera o Esenho nem o funcionamento do Suburban. A auditoria combina leitura estática com uma verificação curta em Node das interfaces SVG/SDK; não mede desempenho nem certifica todas as rotas de exportação.

## Resultado

O Esenho contém recursos reais para construir e tratar as imagens dessas peças: cena SVG com objetos, formas e texto; desenho raster em camadas; seleção e máscaras; composição; exportação de imagens; filtros de impressão e papel. Ele é sobretudo uma ferramenta de criação visual. Não fornece um sistema de identidade eleitoral, composição automática de santinhos ou conhecimento das exigências de uma eleição brasileira.

O Suburban já tem retratos dos próprios cidadãos, bandeiras dos partidos, papel físico, contratação de instaladores, autorização do imóvel, instalação no mundo e cache das texturas. O encaixe inicial mais estreito para aproveitar o estudo é a composição da imagem consumida pelo renderizador existente. Não há motivo demonstrado para transportar o editor inteiro, sua interface, áudio, animação e histórico para a simulação.

## Mapa de recursos

| Necessidade | Existe no código consultado | Entrada e limite relevante |
| --- | --- | --- |
| Formas, curvas, massas de cor e organização em objetos | `SvgPath`, `SvgCompoundPath`, retângulos, elipses, círculos, grupos e `SvgDocument` | [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:515). A cena SVG permite edição independente de formas; é distinta da pilha raster. |
| Tipografia com família, peso, estilo, tamanho e espaçamento | `SvgText` conserva esses atributos e produz `<text>`/`<textPath>` | [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:2008). A aparência depende da fonte disponível no renderizador consumidor do SVG. |
| Foto como objeto | `SvgImage` produz elemento `<image>` com posição, dimensões e opacidade | [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:3927). A saída usa `preserveAspectRatio="none"`; proporção e recorte precisam ser decididos na composição. |
| Recorte vetorial | `SvgDocument.createClipMask()` atribui a forma superior como `clipPathId` dos demais objetos selecionados | [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:5003). `createMask()` é um alias desse recorte geométrico; não demonstra, por si só, uma máscara de luminância arbitrária. |
| Camadas raster | Criar, duplicar, ordenar, ocultar, ajustar opacidade, mesclar, bloquear alfa e recortar pela camada inferior | [quadro.h](/home/jardel/repos/esenho/src/include/quadro.h:133) e [API.md](/home/jardel/repos/esenho/docs/API.md:130). A representação é RGBA, com composição de pixels. |
| Seleções | Retangular, laço e varinha; API inclui inversão e suavização de borda | [raster_domain.js](/home/jardel/repos/esenho/src/script/domains/raster_domain.js:129). A existência desses métodos de domínio não garante registro de todos os comandos no SDK isolado; ver a ressalva abaixo. |
| Mesclagem | Normal, multiply, screen, overlay, dodge e add | [API.md](/home/jardel/repos/esenho/docs/API.md:119). Útil para papel/textura e sobreposições, respeitando contraste do texto. |
| Rasterização de caminhos | ABI com movimentos, linhas, Bézier, preenchimento e traçado | [API.md](/home/jardel/repos/esenho/docs/API.md:185). Permite construir ornamentos e formas sem importar o editor. |
| PNG, BMP e PPM em Node | Encoder/decoder e `saveImage`/`loadImage` | [image_io.js](/home/jardel/repos/esenho/src/image_io.js:384). Usa módulos nativos de Node `fs`, `path`, `zlib`; não depende de um pacote gráfico nativo. O decoder PNG próprio não é um leitor universal de todos os tipos de PNG. |
| Imagem no navegador | Exportação do composto por Canvas em PNG, JPEG e WebP | [host-browser.js](/home/jardel/repos/esenho/src/host-browser.js:1075). JPEG não preserva transparência. |
| Projeto editável | Exportação `.esen` com dados serializados | [esenho.js](/home/jardel/repos/esenho/src/esenho.js:5239) e [project_store.js](/home/jardel/repos/esenho/src/project_store.js:311). É formato do editor, não formato gráfico de impressão. |
| SVG editável/exportável | A classe `SvgDocument` implementa `toSVGString()`/`toSvgXml()` e `fromSVGString()` | [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:5319) e [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:5490). O wrapper `vector.toSVG()` pede outro nome de método; ver limite do SDK abaixo. Recursos específicos do Esenho podem carregar metadados próprios; não presumir equivalência visual completa em qualquer leitor SVG. |

## Tipografia: três rotas que não são equivalentes

1. **Texto SVG no navegador.** `SvgText` registra `fontFamily`, `fontWeight`, `fontStyle`, `fontSize`, `textAlign`, `letterSpacing` e ligação a caminho. Sua saída contém texto legível e editável. É a rota pertinente para fontes de campanha. A fonte precisa ser carregada e ter glifos para os nomes e acentos usados. `getBounds()` usa estimativa de largura por caractere (`0.55 × fontSize`), portanto não deve ser usado como prova de encaixe exato de um nome longo.
2. **Texto bitmap no núcleo C/WASM.** `w_font_draw_text_transform()` usa a tabela interna `FONT_5X7`. Caracteres fora de ASCII 32–126 viram `?`, e a medição percorre bytes. Uma chamada com nomes como “João”, “Márcia” ou “Conceição” não constitui uma solução de tipografia brasileira. A ABI admite tracking, entrelinha, alinhamento e transformação, mas não seleção de uma família TTF/OTF: [quadro.c](/home/jardel/repos/esenho/src/quadro.c:6614) e [quadro.c](/home/jardel/repos/esenho/src/quadro.c:6689).
3. **Glifos vetoriais simplificados do renderizador nativo.** `src/svg/quadro_font.c` define um alfabeto de contornos próprio. A busca converte minúsculas ASCII em maiúsculas, reconhece letras, dígitos e alguns sinais e não fornece uma biblioteca geral de fontes: [quadro_font.c](/home/jardel/repos/esenho/src/svg/quadro_font.c:305).

Há ainda uma conversão de `SvgText` para caminhos. Com Canvas disponível, o código rasteriza caracteres na fonte pedida e extrai contornos. Sem essa rota, o fallback constrói losangos para cada caractere. Logo, a presença de um método “converter em curvas” não prova fidelidade tipográfica em Node sem DOM: [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:2098) e [svg_engine.js](/home/jardel/repos/esenho/src/svg/svg_engine.js:2194).

Para peças de identidade, preservar uma fonte expressiva e legível é mais importante que reutilizar indiscriminadamente o método nativo de texto. No Suburban, [pixel_text.js](/home/jardel/repos/suburban/js/pixel_text.js:3) já usa Canvas e transforma as bordas dos glifos em pixels opacos; essa decisão visual existente precisa ser considerada ao escolher a aparência final.

## Impressão, textura e material

Os filtros não são apenas nomes em documentação. Existem plugins C que chamam o conjunto de filtros criativos, com parâmetros limitados. Exemplos verificáveis:

| Recurso | O que efetivamente sugere | Fonte |
| --- | --- | --- |
| `cmyk_print` | Retículas espaciais de ciano, magenta, amarelo e preto, com desregistro | [cmyk_print.c](/home/jardel/repos/esenho/src/plugins/cmyk_print.c:1) |
| `risograph` | Duas tintas azul e coral, retículas e falhas de tinta | [risograph.c](/home/jardel/repos/esenho/src/plugins/risograph.c:1) |
| `photocopy` | Limiar tonal e irregularidade de toner | [photocopy.c](/home/jardel/repos/esenho/src/plugins/photocopy.c:1) |
| `ink_bleed` | Difusão de tons escuros para sugerir absorção do papel | [ink_bleed.c](/home/jardel/repos/esenho/src/plugins/ink_bleed.c:1) |
| `watercolor_paper` | Fibras, relevo fino e irregularidade do pigmento | [watercolor_paper.c](/home/jardel/repos/esenho/src/plugins/watercolor_paper.c:1) |
| `halftone_dot`, `dither`, `duotone`, `posterize` | Retícula, redução cromática ou tonal e tratamento gráfico | [filtros.md](/home/jardel/repos/esenho/docs/filtros.md:1), [halftone_dot.c](/home/jardel/repos/esenho/src/plugins/halftone_dot.c:1) |

Esses efeitos são aproximações artísticas. `cmyk_print` não demonstra separação profissional de cores, perfil ICC, prova de cor ou exportação PDF/X. A documentação é explícita sobre seu caráter aproximado e determinístico: [filtros.md](/home/jardel/repos/esenho/docs/filtros.md:72).

O tratamento deve servir ao tipo de peça. Impressão popular não exige envelhecimento ou desregistro forte. Um santinho novo pode ter foto colorida nítida, áreas chapadas e número limpo; uma folha exposta no muro pode adquirir sujeira, rasgos ou desbotamento conforme o mundo. Não há evidência neste levantamento de um sistema pronto que converta tempo de exposição no Suburban em tais efeitos do Esenho.

É preciso avaliar os efeitos na escala da cena. A retícula é um padrão em pixels: após reduzir a textura ou afastar a câmera, pode sumir, prejudicar letras pequenas ou criar interferência. Uma composição reconhecível à distância continua dependendo de silhueta, rosto, nome, número, cor e contraste.

## Dependências e limites de reutilização

- O núcleo usa módulos WASM e memória linear. O wrapper principal pode criar uma instância a partir de bytes/arquivo; no navegador, há carregamento assíncrono: [esenho.js](/home/jardel/repos/esenho/src/esenho.js:374).
- O executor de filtros procura bytes em registros/documentos ou em `plugins/<nome>.wasm`, instancia o módulo e copia buffers. No caminho consultado, reserva espaço para o buffer mais memória temporária, proporcional à área da imagem. O cache de instâncias não equivale a cache dos resultados: [quadro_svg_renderer.js](/home/jardel/repos/esenho/src/svg/quadro_svg_renderer.js:798).
- Camadas e histórico carregam pixels, não apenas uma receita pequena de desenho. A capacidade de camadas cresce dinamicamente no C; não há fundamento aqui para prometer memória ilimitada: [quadro.c](/home/jardel/repos/esenho/src/quadro.c:196).
- `docs/API.md` descreve o catálogo antigo de filtros. `docs/filtros.md` e os arquivos atuais dos plugins registram expansões posteriores. A contagem resumida de plugins em uma documentação não deve ser tratada como inventário atualizado completo.
- O SDK universal apresenta várias fachadas com `dispatch(...)`, mas o `EsenhoSDK._registerDefaultCommands()` consultado registra seis comandos padrão. Por exemplo, `vector.createText`, `vector.importSVG` e vários comandos de seleção/filtro/camada não têm ali um handler padrão correspondente. Recursos podem existir no host/classes/ABI sem que cada método do SDK isolado funcione diretamente: [esenho_sdk.js](/home/jardel/repos/esenho/src/script/esenho_sdk.js:70), [vector_domain.js](/home/jardel/repos/esenho/src/script/domains/vector_domain.js:47) e [raster_domain.js](/home/jardel/repos/esenho/src/script/domains/raster_domain.js:177).
- A verificação curta em Node instanciou a classe real `SvgDocument`, adicionou `SvgText` com “João & Conceição” e confirmou a serialização correta de português e escape XML em `toSVGString()`. Com esse mesmo documento ligado ao SDK, `vector.toSVG()` retornou `<svg></svg>` porque procura `doc.toSVG()`, ausente nessa classe. `vector.createText()` e `raster.applyFilter()` lançaram erro de comando não registrado. Isso confirma limites da configuração padrão consultada; não afirma que nenhum aplicativo consumidor possa registrar adaptadores adicionais.
- `package.json` identifica a versão `0.19.45`, mas não declara uma licença. Não foi localizado `LICENSE`/`COPYING` do projeto na raiz. Foram encontrados avisos de terceiros, como `stb_image_write` e QuickJS. Isso não resolve a licença do conjunto; autoria/termos precisam ser conhecidos antes de uma redistribuição externa. A disponibilização pelo usuário autoriza este estudo no workspace e não é, por si, identificação de uma licença pública: [package.json](/home/jardel/repos/esenho/package.json:1), [stb_image_write.h](/home/jardel/repos/esenho/src/include/stb_image_write.h:1), [QuickJS LICENSE](/home/jardel/repos/esenho/android/app/src/main/cpp/vendor/quickjs/LICENSE:1).

## Estado observado no Suburban

### Imagem da peça

[city_campaign_renderer.js](/home/jardel/repos/suburban/js/city_campaign_renderer.js:34) monta um Canvas de 512×256 com duas linhas de borda, bandeira, número partidário, nome do candidato e retrato. Há uma variação para bandeiras e outra para as demais peças. O número recebe grande destaque; o nome é quebrado em linhas. Cargo, vice, composição de chapa, frente/verso de santinho, áreas de expediente e linguagem editorial específica não são campos apresentados pelo desenho atual.

O registro da instalação já guarda `slogan`, `electionId`, `candidateAppearance` e `candidatePose`, mas o `poster()` consultado não desenha o slogan: [city_campaign_materials.js](/home/jardel/repos/suburban/js/city_campaign_materials.js:268). Isso é uma observação do estado existente, não uma alteração feita neste estudo.

### Retrato

[city_campaign_portraits.js](/home/jardel/repos/suburban/js/city_campaign_portraits.js:36) fotografa o modelo do próprio cidadão com o corpo, camisa e boné ajustados à pose. Há snapshot de aparência, enquadramento com câmera ortográfica, iluminação, render target de 132×174, leitura de pixels e restauração do estado de GPU. A foto atual tem fundo da cor do partido; não é um retrato com recorte alfa pronto para sobrepor formas atrás do rosto.

`campaignPortraitKey()` identifica aparência, partido, número, bandeira e pose. O resultado é cacheado; uma bandeira que termina de carregar invalida a fotografia. `syncCampaignDecorations()` atribui orçamento de uma nova fotografia por sincronização e atualiza as texturas quando sua versão muda: [city_campaign_portraits.js](/home/jardel/repos/suburban/js/city_campaign_portraits.js:91) e [city_campaign_renderer.js](/home/jardel/repos/suburban/js/city_campaign_renderer.js:39).

### Objeto físico e circulação

[city_campaign_materials.js](/home/jardel/repos/suburban/js/city_campaign_materials.js:15) distingue `poster`, `pamphlet`, `flag`, `banner` e `paint`, com insumos reais de panfletos, bandeiras, faixas e tinta. O fluxo contrata trabalhador, compra/transporta material, exige autorização, executa trabalho e só então instala. A autorização pode perder validade; o consumo é registrado. Não se deve substituir esse fluxo por criar imagens soltas na cidade.

[city_wall_posters.js](/home/jardel/repos/suburban/js/city_wall_posters.js:4) calcula o papel inclinado dentro da faixa de parede, mantendo os cantos no suporte. O mesh recebe iluminação da cena. A textura usa filtragem nearest e não gera mipmaps no renderizador atual. A mesma imagem ser legível em uma galeria frontal não comprova legibilidade nesse objeto em perspectiva e em distância de jogo.

O efeito político vem de exposição e memórias reais, com limites de alcance e repetição, e não da aparência dos pixels da peça: [city_campaign_materials.js](/home/jardel/repos/suburban/js/city_campaign_materials.js:294). Este estudo de design não autoriza associar um filtro estético a um bônus de voto.

## Uso possível, ainda não implementado

A conclusão técnica é aproveitar primeiro o repertório de composição e, quando necessário, recursos gráficos específicos. Pode-se produzir uma imagem frontal com identidade consistente, usando a fotografia existente e as informações reais da candidatura, e fornecê-la ao mesmo caminho de textura/mesh. Uma ferramenta externa como o Esenho também pode servir para estudos e ativos estáticos. A escolha entre Canvas existente, SVG ou um filtro WASM depende de uma necessidade visual concreta e de uma medição posterior.

Para uma futura tarefa de implementação, os pontos a confirmar são: os campos da peça, como nome/cargo/número/chapa devem se comportar; quais formatos realmente existirão; recorte e fundo do retrato; fontes com português; escala de leitura na cena; chave de cache da composição; preservação do orçamento de retratos; e a distinção entre impressão nova e desgaste físico. Esta lista delimita decisões ainda abertas, sem transformá-las em um plano de expansão do runtime.
