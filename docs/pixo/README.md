# Pixo e graffiti no Suburban

Documentação do desenho procedural, da integração no jogo e da validação visual e técnica.

[Gramática e critérios de desenho](gramatica.md) · [Análise do esenho](esenho.md) · [Galeria interativa](../../tests/graffiti_lettering_preview.html) · [Repertórios e aplicação atual](repertorios-por-explorar.md) · [Validação atual](validacao-expansao.md)

A expansão atual acrescenta sete famílias de letras às onze anteriores e uma construção de volume pintado. As decisões de desenho estão registradas em [novos traços de pixo e tag](expansao-tracos.md), [estêncil com pontes locais](expansao-stencil.md) e [bloco e volume](expansao-bloco-volume.md). Os desenhos participam da escolha autônoma dos cidadãos, das texturas do mundo e do salvamento.

![Novas construções de pixo, tag, estêncil e bloco, incluindo volume pintado](imagens/expansao-repertorios/expansao.jpg)

O histórico preserva a [crítica da primeira versão](segunda-leitura-visual.md), as [decisões da segunda aplicação](aplicacao-gestual.md), sua [revisão visual](revisao-visual.md), [validação](validacao.md) e [comparação com a primeira](imagens/evolucao.jpg).

## Critérios de desenho

A unidade gráfica central é a assinatura ou composição reconhecível. O repertório de pixo reto combina economia de gestos, hastes altas, quinas, espaço negativo e proporção ligada ao suporte; também admite curvas e variantes. Tag gestual trabalha outro repertório. Bomb/bubble trabalha massa, contraforma e contorno. Wildstyle exige relações e encaixes entre letras; anexar setas a uma cursiva não implementa esse sistema.

A implementação usa desenhos vetoriais originais, sem recortar assinaturas reais ou distribuir fontes comerciais de terceiros. O perfil do autor controla a família gráfica, enquanto a execução controla pequenas marcas do instrumento. Dimensões e limites do suporte controlam a composição. Português, números e pontuação fazem parte do desenho; o conteúdo verbal e a história das camadas continuam pertencendo à simulação.

O gerador é uma interpretação procedural para o jogo. Não é uma declaração de que existe uma única forma correta de pixo, nem substitui prática e diálogo com as cenas e seus autores.

## Aplicação no jogo

O módulo [city_graffiti_lettering.js](../../js/city_graffiti_lettering.js) fornece `layoutGraffitiLettering(text, options)` e `drawGraffitiLettering(ctx, text, options)`. A primeira função mede e compõe; a segunda pinta o mesmo plano e o retorna. `style` escolhe `pixo`, `tag`, `bomb`, `bubble`, `stencil`, `block` ou `3d`; `writerSeed` mantém a identidade do autor; `seed` controla o depósito de tinta; `tool` aceita `spray` ou `roller`. `width`, `height`, `x`, `y`, `padding`, `inkColor` e `outlineColor` controlam suporte e cores.

São **18 famílias de letras**, exibidas em 20 combinações de estilo/família no atlas. `3d` compartilha as duas frentes de `block` e acrescenta seus planos de profundidade.

| Repertório | Famílias originais |
| --- | --- |
| Pixo | travessa, arco, forquilha, dobra, grade, meandro |
| Tag | retorno, laço, corte, espiral |
| Bomb | lobo, cunha |
| Bubble | ar, almofada |
| Estêncil | placa, curva |
| Bloco, também usado em 3D | painel, chanfro |

Os nomes descrevem os desenhos do módulo, sem afirmar categorias históricas ou regionais. O autor conserva construção, proporção, inclinação, espaçamento e curso da palavra entre execuções. O [atlas atual](imagens/expansao-repertorios/autorias.jpg) e as provas de parentesco em tinta única permitem avaliar diferenças na geometria.

O encaixe horizontal considera as silhuetas de cada par. Tags têm variantes de ataque/saída e ligações tangentes medidas antes do fitting. Em suportes altos e estreitos, nomes curtos de pixo recebem uma ou duas colunas de letras em pé, escolhidas antes da escala; não há giro da palavra ou quebra em sílabas. `orientation: 'horizontal'` conserva a assinatura em faixa. O plano retorna `composition`, `orientation` e `columnCount`, além de caminhos, âncoras, detalhes e limites da tinta.

Os alfabetos de traço vivem em [city_graffiti_stroke_letters.js](../../js/city_graffiti_stroke_letters.js), as massas fechadas e olhos em [city_graffiti_mass_letters.js](../../js/city_graffiti_mass_letters.js), as matrizes em [city_graffiti_stencil_letters.js](../../js/city_graffiti_stencil_letters.js), bloco/volume em [city_graffiti_block_letters.js](../../js/city_graffiti_block_letters.js) e a pintura em [city_graffiti_material.js](../../js/city_graffiti_material.js). O [catálogo compartilhado](../../js/city_graffiti_styles.js) coordena simulação, renderer e galeria. Spray e rolo seguem os mesmos caminhos com pressão, contato e depósito distintos. Falhas de cobertura afetam somente a tinta nova; paredes e inscrições anteriores são preservadas.

O renderer de rua usa esses caminhos nas texturas existentes, e o inspetor reproduz a composição e a proporção da textura. A prévia usa o pigmento cadastrado sobre um fundo de contraste; a parede continua ajustando sua tinta conforme a superfície real. A resolução acompanha a proporção física, com teto de 2048 pixels por eixo. O gerador mantém cada grafema recebido, incluindo acentos compostos/decompostos; a condensação anterior das mensagens da simulação continua ocorrendo antes da chamada. Caracteres externos ao repertório devolvem `null` antes de pintar, permitindo o fallback integral do renderer.

A [galeria](../../tests/graffiti_lettering_preview.html) permite alterar texto, autor, execução, ferramenta e muro, comparar instrumentos sob condições constantes e inspecionar alfabetos e diferentes proporções. O atlas oferece 20 combinações com botões “Usar autor”; “Tinta única” evidencia a mancha; amostras de 128 × 64 e 256 × 128 pixels mantêm tamanho CSS nativo. Sirva a raiz do repositório por HTTP e abra `/tests/graffiti_lettering_preview.html`; módulos ES não devem ser abertos diretamente com `file://`.

![Amostras dos sete repertórios usados no renderer do mundo](imagens/expansao-repertorios/amostras.jpg)
