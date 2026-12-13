# Repertórios de lettering no Suburban

Este catálogo reúne propostas de desenho e critérios para a expansão do renderer em 11/12/2026. A última seção registra o que já aparece no jogo.

## Catálogo formal

| Possibilidade | Anatomia e execução | Critérios de avaliação |
| --- | --- | --- |
| Letras retas / bloco frontal | Hastes com espessura construída, bojos e olhos próprios, junções decididas. Comparar uma família compacta/ortogonal com outra baixa/larga; a palavra deve continuar funcionando em uma cor. Spray ou rolo podem preencher as faces. | Conferir A/B/D/O/P/R e M/N/S em diferentes palavras, sem depender de sombra. |
| Profundidade construída por extrusão | Face frontal, plano de fundo e ligações laterais formam volume. A direção é comum à peça, mas cada bordo muda de valor conforme sua orientação. Os olhos precisam de paredes internas coerentes. Pintar fundo/laterais/frente em ordem e reservar toda a profundidade no fitting. | Uma sombra deslocada não produz as paredes laterais. O 3D pintado em parede não precisa criar geometria tridimensional no mundo, mas a ilusão precisa ser construída. |
| Estêncil de letras | A forma negativa é organizada pela matriz. Uma família pode ter pontes retas deliberadas em olhos e bojos; outra pode usar recortes mais manuais e junções diferentes. Bordo e depósito indicam contato com máscara. O recorte precisa permanecer aberto na escala de textura. | Não basta riscar uma faixa horizontal em toda letra. Há matrizes com grampos e filó que dispensam pontes convencionais. Uma implementação específica pode escolher matriz com pontes e declarar esse recorte. Limpeza de cortes nunca pode apagar a parede anterior. |
| Caligrafia com ponta larga / calligraffiti | A largura responde à direção do trajeto em relação a uma ponta com ângulo consistente. Hastes, diagonais e curvas alternam largo/estreito com uma regra compartilhada. Pausas e terminais devem pertencer ao ductus. | Peso por pressão ou engrossar somente descidas não equivale a ponta larga. Conferir mudanças de direção e curvas em preto, sem gradiente. |
| Gótico / blackletter original | Implementado em `city_graffiti_blackletter.js` como duas anatomias originais, textura e rotunda, com proporções e terminais coerentes. A execução usa cor e contorno e pode aparecer autonomamente em fachadas elegíveis. | A implementação não pretende reproduzir uma tradição regional e não torna wildstyle disponível: esse repertório ainda exige encaixes interdependentes de barras. |
| Throw-up vazado / contorno | A construção exterior e os olhos permanecem decisivos quando a tinta é só contorno. Interseções podem encostar sem transformar cada letra numa figurinha isolada; o vazio da parede participa da peça. | É um modo de execução sobre letras resolvidas, não necessariamente uma nova família de alfabeto. A prova precisa revelar que uma peça vazada continua legível e não vira dois contornos paralelos de glifos separados. |
| Wildstyle com encaixe de barras | Barras de letras avançam e recuam, cruzam outras letras e organizam a direção do conjunto. Há centros de massa, extremos, encaixes negativos e ordem de sobreposição. Setas, extensões, cor e brilho reforçam essa estrutura; não a substituem. | Exige regras de composição entre letras e desenho dos pontos de encontro. Critério mínimo: retirar setas e efeitos e ainda encontrar uma estrutura interdependente; comparar pelo menos três nomes distintos. |
| Grapixo / pixo preenchido ou ampliado | Pode explorar relação entre esqueleto alto e largura pintada, contorno/preenchimento e faixa de fachada sem abandonar a identidade do autor. Grandes áreas pedem desenho com leitura à distância e ferramenta plausível. | Um novo modo deve descrever o que desenha, sem afirmar fronteira universal. |

## Prioridades de aplicação

Três ampliações têm impacto visual claro e uma tradução procedural delimitável:

1. **Bloco frontal original e profundidade por planos.** Resolver duas anatomias antes da extrusão permite diferenciar volume da geometria de base. Validar lateral externa/interna, direção comum, contraste, olhos em 48/128 pixels e limites de tinta. A versão frontal precisa funcionar em tinta única.
2. **Estêncil próprio.** Substituir o uso de fonte genérica por letras construídas como matrizes oferece uma diferença de processo visível. Validar as pontes antes/depois do material, portugueses/dígitos, pequena escala, cobertura e estado da parede anterior.
3. **Ponta larga e novas construções de traço.** A variação angular da ponta pode oferecer diferença mais profunda que novas seeds de inclinação. Separar trajetória, orientação da ferramenta e pressão; conferir parentesco do autor em cinco inscrições e visibilidade a 128 pixels.

Wildstyle merece uma etapa própria de composição, com controle de barras e interseções.

Painel, multi-tile e produção coletiva são formatos ou situações de aplicação. Personagens e mural realista pedem um sistema de imagem, distinto da expansão do alfabeto.

A avaliação depende das peças geradas. Compare as formas, os encaixes e a legibilidade em diferentes escalas.

## Aplicação encontrada na continuação

O catálogo acima registra as oportunidades identificadas antes da implementação. A continuação já acrescentou construções originais, que precisam ser distinguidas das lacunas ainda abertas:

| Repertório | Tradução presente no código | Limite que permanece |
| --- | --- | --- |
| Construções de traço | Pixo grade/meandro e tag espiral, com A-Z próprio e seleção estável por autor. A [revisão dos traços](expansao-tracos.md) compara as famílias em cinco palavras. | As combinações de encontros e variantes são limitadas. Isso não implementa uma tradição regional completa. |
| Bloco frontal | Painel e chanfro em `city_graffiti_block_letters.js`: duas proporções e construções de face. Painel contém A-Z, dígitos e `&`; chanfro redesenha letras centrais e aplica uma regra compartilhada de bisel e largura às demais. | Não são 52 letras independentes desenhadas do zero. Os alfabetos são originais, mas parte dos contornos e a lógica de barras são compartilhadas entre as duas famílias. |
| Profundidade construída | A execução `3d` reutiliza painel/chanfro com fundo deslocado, planos laterais externos e paredes internas dos olhos. | É volume pintado numa textura de parede, sem anamorfose e sem objeto tridimensional. A aceitação depende de os olhos permanecerem visíveis após redução/material. |
| Estêncil | Matrizes placa/curva em `city_graffiti_stencil_letters.js`, com letras e pontes próprias. A [revisão das matrizes](expansao-stencil.md) registra a construção e as provas. | O recorte adotado é matriz com pontes. Filó, registros de múltiplas matrizes e figuração não foram incorporados por essa construção de letras. |
| Ponta larga | A continuação incorpora fita/angular e a varredura de contato retangular orientado, descritas na [aplicação da ponta larga](expansao-ponta-larga.md). | A orientação é estável por autor, sem rotação contínua da ferramenta ou ligaduras ilimitadas. As mãos anteriores de pixo/tag mantêm seus instrumentos próprios. |
| Throw-up vazado | Execução `throwup` reutiliza as quatro anatomias bomb, deixando o interior para a parede. | Não é um novo conjunto de quatro alfabetos. A prova deve conservar olhos, mancha e parede anterior. |
| Blackletter e wildstyle | Blackletter textura/rotunda é executado por geometria vetorial própria e entra na seleção autônoma. Wildstyle continua entre as propostas de expansão. | Blocos e coroas angulares não implementam automaticamente esses repertórios; wildstyle continua exigindo composição interdependente de barras. |

São **26 famílias de alfabetos** no repertório atual: seis de pixo, quatro de tag, quatro de bomb, quatro de bubble, duas de estêncil, duas de bloco, duas de calligraffiti e duas de blackletter. O atlas apresenta **32 combinações de estilo e família**; profundidade e execução vazada reaproveitam alfabetos existentes.

A revisão das pranchas em tinta única confirmou que painel e chanfro se diferenciam por proporção e encontros, principalmente em A/B/E/M/N/O/R/S/U. Nas demais letras, o parentesco comum continua forte. A face frontal conserva a regularidade de um letreiro construído.
