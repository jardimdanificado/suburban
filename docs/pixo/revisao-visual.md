# Revisão visual da segunda aplicação

Revisão de 11/12/2026, após a [crítica da primeira versão](segunda-leitura-visual.md). As imagens atuais foram geradas com o código consolidado, incluindo a última revisão de bubble almofada, a composição em colunas com letras em pé e a correção da camada temporária sob transformações do canvas. A comparação usa o módulo da primeira aplicação preservado no commit `3a707f4`.

## O que mudou no desenho

| Repertório | Observação nas pranchas atuais | Limite |
| --- | --- | --- |
| Pixo | Travessa/arco/forquilha/dobra mudam ombros, bifurcações e retornos. Em “SERENO”, o E e as relações R/N/O têm construção coerente por família. O N não deixa o fragmento solto visto na primeira aplicação. | Continua sendo um repertório modular limitado, sem representar todas as mãos ou regiões. |
| Tag | “SERENO” tem ataque de S ampliado; R/N e saídas finais mudam conforme a posição. Laço, retorno e corte conservam vocabulários próprios em outros nomes. A família corte mantém curvas em vez de se resumir a um pixo inclinado. | Ainda há assinaturas com centro bastante legível e regular; o gerador não desenha um ductus manual exclusivo para cada nome. |
| Bomb | Lobo usa corpos inchados, pinças e volumes desiguais; cunha usa coroas planas e facetas. A diferença persiste em tinta única. O E pinçado e a relação dos lobos de R/S substituem parte do aspecto de fonte de título da primeira aplicação. | Certas letras ainda compartilham estruturas convencionais; a peça resulta de glifos e encaixes, com ordem de pintura definida. |
| Bubble | A revisão inicial de ar/almofada ainda era próxima demais. A revisão final acentua coroas fendidas e ventres pendentes na almofada. Em “SERENO”, E é mais curto, enquanto R/N/O descem em volumes diferentes. O parentesco se mantém em “SUBURBAN”, “ALVORADA” e “MEMÓRIA”. | “Bomb” e “bubble” são recortes operacionais do módulo, sem fronteira histórica universal. |

![Atlas das onze famílias originais](imagens/autorias.jpg)

As provas em tinta única mostram cinco inscrições em todas as famílias: [pixo](imagens/autores-pixo.jpg), [tag](imagens/autores-tag.jpg), [bomb](imagens/autores-bomb.jpg) e [bubble](imagens/autores-bubble.jpg). O contraste entre famílias é mais forte em alguns grupos que em outros; autores que pertencem ao mesmo arquétipo mantêm diferenças menores de proporção, inclinação e espaçamento. Onze famílias não significam onze assinaturas manuais ilimitadamente adaptáveis.

## Nome, frase e suporte

A [comparação](imagens/evolucao.jpg) mantém “SUBURBAN”, autor 42, execução 7, spray e área iguais. O ajuste óptico aproxima pares por suas silhuetas; o curso correlacionado da palavra e os ataques/saídas evitam tratar cada letra como um ícone com ruído independente. As provas de [palavras](imagens/palavras.jpg) e [repertório](imagens/repertorio.jpg) permitem conferir português e parentesco entre caracteres.

Na [prancha de superfícies](imagens/superficies.jpg), a faixa mantém o pixo horizontal e o pilar recebe letras em pé. A revisão intermediária girava a assinatura inteira em 90 graus: preservava o texto, mas pedia ao observador que virasse a leitura. Essa decisão foi substituída por uma ou duas colunas balanceadas, lendo de cima para baixo na primeira e depois na segunda. A coluna tem eixo comum e pequenos respiros reais entre traços/acentos. Ela continua sendo uma composição modular, com vazios laterais aceitos; não é apresentada como uma reprodução de pixo de escalada ou uma composição manual de fachada.

“AÇÃO & UNIÃO” preserva til e cedilha. Em bomb/bubble, o ampersand passou de linha caligráfica isolada para massa fechada, menor que as capitais, com duas contraformas. Em área baixa a frase cabe em faixa; em área menos larga continua podendo usar duas linhas. A quebra permanece uma solução calculada, sem rearranjo semântico ou edição silenciosa do texto pelo lettering.

## Matéria e escala

A [prancha de instrumentos](imagens/amostras.jpg) mantém nome, autor, execução e suporte constantes nas duas primeiras colunas. O rolo ganha contato mais largo, terminais quadrados e falhas dirigidas; o spray conserva bordo e halo local. A diferença mais evidente em pixo/tag é o contato, e nas massas a cobertura. Os grãos finos perdem presença na redução; a identidade não deve depender deles.

![Raster de contraformas pequenas, ampliado sem suavização](imagens/contraformas.jpg)

A revisão raster encontrou olhos fechados em alguns caracteres de 48 pixels. O contorno interno foi limitado pela dimensão de cada vazio e o deslocamento de sombra foi reduzido nos olhos menores. A prova final verifica transparência em 120 olhos, depois de toda a pintura. A prancha acima amplia os pixels 2× para inspeção; a [prancha de escala](imagens/escala.jpg) mantém 128 × 64, 256 × 128 e 384 × 192 em tamanho nativo. Ela permite observar que a leitura e os vazios se tornam mais frágeis na menor textura.

A [cena WebGL](imagens/cena3d.jpg) e o [inspetor](imagens/inspetor.jpg) confirmam a aplicação do mesmo plano nas superfícies de produção. São fixtures controladas; não documentam uma partida completa. A cobertura seca foi isolada em tinta nova para preservar inscrições anteriores, e a revisão técnica corrigiu a pintura em contextos com translação/escala/rotação. Esses comportamentos são comprovados pelos testes, não inferidos da imagem.

## Avaliação e alcance

A segunda aplicação entrega diferenças verificáveis de construção autoral, contexto de tag, massas, contraformas e composição no suporte. A crítica anterior e suas imagens foram preservadas para que a evolução possa ser examinada sem substituir silenciosamente a evidência antiga. A [validação](validacao.md) registra testes, matrizes, desempenho e reprodução.

O resultado continua procedural e finito. Tags mais complexas, aglutinação desenhada para nomes específicos, wildstyle, personagens, stencil, mural e graffiti 3D exigem trabalho próprio. A avaliação aqui corresponde às peças e ao comportamento efetivamente implementados no Suburban.
