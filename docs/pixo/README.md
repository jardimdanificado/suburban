# Pixo e graffiti no Suburban

Documentação do desenho procedural, da integração no jogo e da validação visual e técnica.

[Gramática e critérios de desenho](gramatica.md) · [Análise do esenho](esenho.md) · [Galeria interativa](../../tests/graffiti_lettering_preview.html) · [Revisão visual](revisao-visual.md) · [Validação e reprodução](validacao.md)

## Critérios de desenho

A unidade gráfica central é a assinatura ou composição reconhecível. O repertório de pixo reto combina economia de gestos, hastes altas, quinas, espaço negativo e proporção ligada ao suporte; também admite curvas e variantes. Tag gestual trabalha outro repertório. Bomb/bubble trabalha massa, contraforma e contorno. Wildstyle exige relações e encaixes entre letras; anexar setas a uma cursiva não implementa esse sistema.

A implementação usa desenhos vetoriais originais, sem recortar assinaturas reais ou distribuir fontes comerciais de terceiros. O perfil do autor controla a família gráfica, enquanto a execução controla pequenas marcas do instrumento. Dimensões e limites do suporte controlam a composição. Português, números e pontuação fazem parte do desenho; o conteúdo verbal e a história das camadas continuam pertencendo à simulação.

O gerador é uma interpretação procedural para o jogo. Não é uma declaração de que existe uma única forma correta de pixo, nem substitui prática e diálogo com as cenas e seus autores.

## Aplicação no jogo

O módulo [city_graffiti_lettering.js](../../js/city_graffiti_lettering.js) fornece `layoutGraffitiLettering(text, options)` e `drawGraffitiLettering(ctx, text, options)`. A primeira função mede e compõe; a segunda pinta o mesmo plano e o retorna. `style` escolhe `pixo`, `tag`, `bomb` ou `bubble`; `writerSeed` mantém a identidade do autor; `seed` controla o depósito de tinta; `tool` aceita `spray` ou `roller`. `width`, `height`, `x`, `y`, `padding`, `inkColor` e `outlineColor` controlam suporte e cores.

O renderer de rua usa esses caminhos nas texturas existentes, e o inspetor reproduz a composição e a proporção da textura. A prévia usa o pigmento cadastrado sobre um fundo de contraste; a parede continua ajustando sua tinta conforme a superfície real. A resolução acompanha a proporção física, com teto de 2048 pixels por eixo. O gerador mantém cada grafema recebido, incluindo acentos compostos/decompostos; a condensação anterior das mensagens da simulação continua ocorrendo antes da chamada. Caracteres externos ao repertório devolvem `null` antes de pintar, permitindo o fallback integral do renderer.

A [galeria](../../tests/graffiti_lettering_preview.html) permite alterar texto, autor, execução, ferramenta e muro, comparar os instrumentos sob condições constantes e inspecionar alfabetos e diferentes proporções. Sirva a raiz do repositório por HTTP e abra `/tests/graffiti_lettering_preview.html`; módulos ES não devem ser abertos diretamente com `file://`.

![Amostras originais de pixo, tag, bomb e bubble](imagens/amostras.jpg)
