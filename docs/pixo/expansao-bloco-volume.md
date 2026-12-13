# Bloco frontal e volume pintado

A ampliação de 11/12/2026 acrescenta dois alfabetos de bloco originais, **painel** e **chanfro**, e uma execução com profundidade sobre essas mesmas faces. O desenho frontal funciona em tinta única; na execução `3d`, fundo e planos laterais constroem volume, inclusive dentro dos olhos.

## Duas construções frontais

O módulo [city_graffiti_block_letters.js](../../js/city_graffiti_block_letters.js) contém contornos fechados originais para A-Z, dígitos e `&`. Os olhos são caminhos internos explícitos, preenchidos pela regra par/ímpar; não dependem de pintar a cor presumida da parede sobre a letra. A composição compartilhada conserva os acentos portugueses e a pontuação.

| Família | Anatomia e parentesco | Partes compartilhadas |
| --- | --- | --- |
| Painel | Barras compactas, ombros retangulares, cantos cortados e olhos abertos. A/B/D/O/P/R repetem a relação entre corpo pesado e vazios simples; M/N têm diagonais construídas dentro da massa. | É a construção de base do módulo, com repertório completo. |
| Chanfro | Proporção mais larga, encontros inclinados e mudanças próprias de bojo, coroas e cintura. **A/B/E/M/N/O/R/S/U** têm contornos redesenhados. | Nas demais letras, dígitos e `&`, usa os contornos de painel com maior largura e uma regra comum de bisel nos vértices. Não são 52 letras independentes desenhadas do zero. |

A família, as pequenas variações de largura e o espaçamento vêm do autor. Trocar a execução ou o instrumento conserva esse parentesco. As duas mãos permanecem bastante regulares: aproximam-se de letras construídas para uma peça frontal, com poucas assimetrias e encontros contextuais.

![Painel e chanfro em cinco inscrições, com tinta única](imagens/expansao-repertorios/autores-block.jpg)

## Construção do volume

A execução `3d` mantém as faces de painel/chanfro. Para cada letra, o gerador prepara uma cópia deslocada dos contornos e liga as arestas visíveis da frente ao fundo por quadriláteros. A orientação do contorno e sua condição de olho ou exterior determinam o lado visível. Assim, B/O/P/R e os demais corpos vazados recebem paredes internas, além de laterais externas.

Toda a inscrição compartilha o mesmo vetor de projeção. O perfil do autor escolhe uma direção para baixo e para um dos lados; o desenho da palavra pode reduzir sua extensão, conservando a direção. Isso evita que um `&` estreito receba uma profundidade com orientação diferente das letras vizinhas.

O ajuste ocorre em `blockLetterDepth`, antes da medição e do encaixe. Para cada olho, o helper estima um ponto interno com boa distância às bordas. Ele avalia uma grade de 9 × 9 pontos em três passes progressivamente menores, combinando teste de interior e distância aos segmentos. O menor espaço encontrado limita o comprimento da projeção da inscrição a 80% dessa distância estimada. A própria geometria de olhos triangulares ou côncavos participa da decisão; a caixa delimitadora de A/Q/`&` superestimaria o espaço disponível.

Essa busca é uma aproximação conservadora para os polígonos presentes, não um cálculo exato do maior círculo inscrito nem uma garantia para qualquer contorno futuro. Letras sem olhos não impõem esse limite; a presença de um olho pequeno pode deixar o volume de toda a palavra mais raso. O custo é menor dramaticidade em algumas mensagens, em troca de conservar as aberturas com uma projeção consistente.

Face, fundo e laterais entram nos limites usados pela composição. A redução para o suporte reserva a profundidade completa, o contorno e o envelope de tinta, incluindo regiões abaixo e ao lado da frente.

## Luz e pintura

Cada plano lateral recebe um valor de tinta calculado pela sua normal em relação a uma direção de luz comum. Uma parcela ambiente conserva planos visíveis mesmo quando se afastam da luz; laterais inferiores e laterais verticais recebem valores diferentes. O fundo usa um valor mais escuro. Essa luz é uma regra gráfica da textura, sem depender das luzes dinâmicas da cena.

O material pinta fundos e laterais, depois as faces frontais, com contorno e depósito do instrumento. Spray e rolo continuam compartilhando geometria e diferindo no contato e no acabamento. O volume faz parte da textura aplicada ao suporte; não cria uma malha extrudada no mundo.

A prancha abaixo usa tinta única para confrontar silhueta e olhos. Por isso a profundidade é deliberadamente discreta nessa prova; a [prancha de palavras](imagens/expansao-repertorios/palavras.jpg) permite observar a separação de valores na execução colorida.

![Mesmas mãos de bloco com profundidade, em prova de tinta única](imagens/expansao-repertorios/autores-3d.jpg)

## Evidências e limites

A [validação da expansão](validacao-expansao.md) reúne os resultados e a reprodução. A execução final passou **47 testes focados**, **1.008 desenhos raster** e **28 casos de integração**. A prova de contraformas verificou **624 olhos após o acabamento de tinta**, somando bomb, bubble, bloco e volume, em 48 e 128 pixels, com spray e rolo. Para `3d`, incluiu quatro perfis de autor, cobrindo os dois lados de projeção em cada uma das duas famílias. Não foram encontrados olhos totalmente fechados nesses casos.

![Contraformas após material: desenhos de 48 × 48 ampliados duas vezes, sem interpolação](imagens/expansao-repertorios/contraformas.jpg)

A contagem verifica a presença de pixels transparentes nos olhos; não mede qualidade estética, legibilidade de toda palavra ou estabilidade em qualquer escala de câmera. A inspeção visual complementa o teste, sobretudo nos olhos pequenos de A/B/P/R/4 e `&`. As imagens deste conjunto ficam abaixo de 1.000.000 bytes por arquivo.

A pintura usa ordenação de caminhos em Canvas 2D, sem profundidade por pixel. Contornos adjacentes ou côncavos muito mais complexos podem exigir outro tratamento de interseções e oclusão. A direção comum, o limite de profundidade e os alfabetos atuais restringem o problema, mas não implementam perspectiva arbitrária, corpos que se entrelaçam, anamorfose ou composição wildstyle. A amostragem interna e a rasterização também impõem limites: uma abertura existente no plano pode perder definição quando a textura é reduzida na tela.

Na primeira rodada de bloco, o repertório continha 18 famílias e o atlas mostrava 20 combinações de estilo e família. A continuação acrescentou novas massas e [ponta larga](expansao-ponta-larga.md), chegando naquele momento a **24 famílias e 30 combinações**. A revisão posterior adicionou blackletter; o estado atual está contabilizado no [catálogo de repertórios](repertorios-por-explorar.md). Painel/chanfro continuam compartilhados entre bloco frontal e volume; a execução `3d` não acrescenta dois alfabetos independentes.
