# Pixo e graffiti no Suburban

Documentação do desenho procedural, da integração no jogo e da validação visual e técnica.

[Gramática e critérios de desenho](gramatica.md) · [Análise do esenho](esenho.md) · [Galeria interativa](../../tests/graffiti_lettering_preview.html) · [Repertórios e aplicação atual](repertorios-por-explorar.md) · [Cor e acabamento](cor-e-acabamento.md) · [Galeria de pintura](../../tests/graffiti_paint_preview.html) · [Validação da pintura](validacao-pintura.md) · [Composição horizontal](composicao-horizontal.md)

A aplicação atual reúne **26 famílias originais** em **32 combinações de estilo/família**. Além das quatro novas anatomias de bomb/bubble, das duas mãos de ponta larga e da execução vazada, o renderer agora oferece duas construções próprias de blackletter: textura e rotunda. As doze paletas e seis acabamentos continuam procedurais. Veja [cor e acabamento](cor-e-acabamento.md), [novas massas](expansao-massas-vivas.md), [ponta larga](expansao-ponta-larga.md) e o [catálogo de repertórios](repertorios-por-explorar.md). A expansão anterior acrescentou sete famílias às onze iniciais e volume pintado. As decisões de desenho estão registradas em [novos traços de pixo e tag](expansao-tracos.md), [estêncil com pontes locais](expansao-stencil.md) e [bloco e volume](expansao-bloco-volume.md). Os desenhos participam da escolha autônoma dos cidadãos, das texturas do mundo e do salvamento.

![Pintura procedural com campos de cor, contornos e reservas de luz](imagens/pintura/cor-viva.jpg)

O histórico preserva a [crítica da primeira versão](segunda-leitura-visual.md), as [decisões da segunda aplicação](aplicacao-gestual.md), sua [revisão visual](revisao-visual.md), [validação](validacao.md) e [comparação com a primeira](imagens/evolucao.jpg).

## Critérios de desenho

A unidade gráfica central é a assinatura ou composição reconhecível. O repertório de pixo reto combina economia de gestos, hastes altas, quinas, espaço negativo e proporção ligada ao suporte; também admite curvas e variantes. Tag gestual trabalha outro repertório. Bomb/bubble trabalha massa, contraforma e contorno. Wildstyle exige relações e encaixes entre letras; anexar setas a uma cursiva não implementa esse sistema.

A implementação usa desenhos vetoriais originais, sem recortar assinaturas reais ou distribuir fontes comerciais de terceiros. O perfil do autor controla a família gráfica, enquanto a execução controla pequenas marcas do instrumento. Dimensões e limites do suporte controlam a composição. Português, números e pontuação fazem parte do desenho; o conteúdo verbal e a história das camadas continuam pertencendo à simulação.

O gerador é uma interpretação procedural para o jogo. Não é uma declaração de que existe uma única forma correta de pixo, nem substitui prática e diálogo com as cenas e seus autores.

## Aplicação no jogo

O módulo [city_graffiti_lettering.js](../../js/city_graffiti_lettering.js) fornece `layoutGraffitiLettering(text, options)` e `drawGraffitiLettering(ctx, text, options)`. A primeira função mede e compõe; a segunda pinta o mesmo plano e o retorna. `style` escolhe `pixo`, `tag`, `bomb`, `bubble`, `stencil`, `block`, `3d`, `calligraffiti`, `throwup` ou `blackletter`; `writerSeed` mantém a identidade do autor; `seed` controla o depósito de tinta; `tool` aceita `spray` ou `roller`. `width`, `height`, `x`, `y`, `padding`, `inkColor` e `outlineColor` controlam suporte e cores.

São **26 famílias de letras**, exibidas em 32 combinações de estilo/família no atlas. `3d` compartilha as duas frentes de `block`; `throwup` reutiliza as quatro anatomias de `bomb`, pintando contornos com o corpo vazado. Essas execuções não são contadas como alfabetos adicionais.

| Repertório | Famílias originais |
| --- | --- |
| Pixo | travessa, arco, forquilha, dobra, grade, meandro |
| Tag | retorno, laço, corte, espiral |
| Bomb e throw-up vazado | lobo, cunha, gancho, quilha |
| Bubble | ar, almofada, gomos, anel |
| Estêncil | placa, curva |
| Bloco, também usado em 3D | painel, chanfro |
| Ponta larga / calligraffiti | fita, angular |
| Blackletter | textura, rotunda |

Os nomes descrevem os desenhos do módulo, sem afirmar categorias históricas ou regionais. O autor conserva construção, proporção, inclinação, espaçamento e curso da palavra entre execuções. O [atlas atual](imagens/expansao-repertorios/autorias.jpg) e as provas de parentesco em tinta única permitem avaliar diferenças na geometria.

O encaixe horizontal considera as silhuetas de cada par. A [composição atual](composicao-horizontal.md) compara linhas com palavras inteiras antes de escolher a escala, favorecendo leitura horizontal e evitando fragmentar nomes para aumentar as letras. Tags têm variantes de ataque/saída e ligações tangentes medidas antes do fitting. Nomes curtos de pixo recebem colunas automáticas somente quando a altura do suporte é pelo menos três vezes sua largura; uma parede comum de uma tile conserva a leitura horizontal. `orientation: 'vertical'` solicita colunas deliberadas e `orientation: 'horizontal'` conserva a assinatura em faixa. O plano retorna `composition`, `orientation` e `columnCount`, além de caminhos, âncoras, detalhes e limites da tinta.

Os alfabetos de traço vivem em [city_graffiti_stroke_letters.js](../../js/city_graffiti_stroke_letters.js), as massas fechadas e olhos em [city_graffiti_mass_letters.js](../../js/city_graffiti_mass_letters.js), as matrizes em [city_graffiti_stencil_letters.js](../../js/city_graffiti_stencil_letters.js), bloco/volume em [city_graffiti_block_letters.js](../../js/city_graffiti_block_letters.js) e a pintura em [city_graffiti_material.js](../../js/city_graffiti_material.js). O [catálogo compartilhado](../../js/city_graffiti_styles.js) coordena simulação, renderer e galeria. Spray e rolo seguem os mesmos caminhos com pressão, contato e depósito distintos. Falhas de cobertura afetam somente a tinta nova; paredes e inscrições anteriores são preservadas.

O renderer de rua usa esses caminhos nas texturas existentes, e o inspetor reproduz o mesmo plano, enquadrando os limites da tinta com margem e escala uniforme. A prévia usa o pigmento cadastrado sobre um fundo de contraste; a parede continua ajustando sua tinta conforme a superfície real. A resolução acompanha a proporção física, com teto de 2048 pixels por eixo. O gerador mantém cada grafema recebido, incluindo acentos compostos/decompostos; a condensação anterior das mensagens da simulação continua ocorrendo antes da chamada. Caracteres externos ao repertório devolvem `null` antes de pintar, permitindo o fallback integral do renderer.

A [galeria](../../tests/graffiti_lettering_preview.html) permite alterar texto, autor, execução, ferramenta e muro, comparar instrumentos sob condições constantes e inspecionar alfabetos e diferentes proporções. O atlas oferece 32 combinações com botões “Usar autor”; “Tinta única” evidencia a mancha; amostras de 128 × 64 e 256 × 128 pixels mantêm tamanho CSS nativo. A faixa multi-tile mostra uma fachada 4:1 com inscrição longa e acabamento colorido. Sirva a raiz do repositório por HTTP e abra `/tests/graffiti_lettering_preview.html`; módulos ES não devem ser abertos diretamente com `file://`.

![Amostras históricas dos sete repertórios da expansão anterior](imagens/expansao-repertorios/amostras.jpg)

## Pintura além das fontes

[city_graffiti_paint.js](../../js/city_graffiti_paint.js) escolhe uma paleta estável por autor e um acabamento por execução. Degradê, divisão, cromado, faixas, manchas e raios usam coordenadas comuns à palavra. [city_graffiti_material.js](../../js/city_graffiti_material.js) aplica linha externa colorida, contorno escuro, luz quebrada nas bordas, reflexos nos planos e pequenas marcas de spray/escorrido dentro do espaço já medido. Os padrões são mascarados pela frente real, com os olhos preservados.

`paintMode` aceita `auto`, `color` ou `mono`; `paintTreatment` aceita `fade`, `split`, `chrome`, `bands`, `spots` ou `rays`; `paintPalette` pode selecionar um dos nomes exportados por `GRAFFITI_PALETTES`. Em `auto`, massas, bloco/3D, ponta larga e throw-up recebem cor. Pixo, tag e estêncil conservam a operação econômica em um pigmento. Materiais não pictóricos usam `mono` no renderer do jogo. Essas opções pertencem à execução; não trocam a anatomia do autor.

A ponta larga é varrida como contato retangular orientado sobre trajetórias originais, em [city_graffiti_nib.js](../../js/city_graffiti_nib.js). A espessura surge da orientação do movimento em relação à ferramenta, além da pressão. Não depende de simular esse efeito com uma fonte TTF. Toda a pintura é gerada localmente e usa as texturas e o cache já existentes no mundo; nenhum asset remoto ou nova dependência é necessário.
