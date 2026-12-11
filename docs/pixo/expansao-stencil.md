# Estêncil: matriz e pontes como geometria

O renderer desenha **letras de matriz com pontes**. Cada ponte liga o interior de um olho à parte externa da matriz.

## Dois desenhos originais

`js/city_graffiti_stencil_letters.js` fornece `stencilLetterProfile(writerSeed)` e `stencilLetterGlyph(base, writerSeed)`. As famílias cobrem A-Z, dígitos e ampersand; português recebe diacríticos na camada existente de composição.

- **Placa:** capitais estreitas, coroas planas, bojos chanfrados, olhos poligonais, cintura firme. Pontes curtas saem dos bojos para a direita ou esquerda; A/O/Q/0 têm um corte superior que termina dentro do olho.
- **Curva:** capitais mais largas, ombros e bojos desenhados com curvas, C/G/O/D aparentados e cintura baixa. Cortes oblíquos curtos nos bojos contrastam com pontes superiores em A/O/Q/0. B e 8 preservam duas pontes, uma por olho.

Esses nomes são descrições internas, não categorias regionais ou históricas. O estêncil repete a mesma matriz por autor; a execução e a tinta pertencem ao material do renderer.

## Como as pontes são construídas

Os contornos exteriores e olhos são desenhos próprios. Curvas são amostradas em 12 passos por segmento antes de um recorte vetorial por semiplanos. Cada canal tem posição, direção, largura e alcance explícitos e é retirado de todos os contornos **antes** da rasterização. O alcance termina dentro do olho: um canal à direita de B/P/R/8 preserva a haste esquerda. A/O/Q/0 ligam o olho ao exterior superior sem abrir a base. A parte fora do alcance é mantida; a parte ativa é recortada nas duas margens do canal. Os segmentos coincidentes nas bordas de exterior/olho são divididos e cancelados, e as bordas restantes reconstituem os contornos positivos. Essa fusão evita uma costura de antialias que a regra par-ímpar poderia deixar mesmo quando dois segmentos se cancelam matematicamente. Os resultados são preenchidos juntos com a regra par-ímpar: o negativo interno tem uma passagem real para a matriz externa.

Não há `fillRect` na cor da parede, `destination-out` sobre o suporte ou fonte de sistema ocultando partes da letra. O desenho conserva a parede e as artes preexistentes por não depositar pigmento nos canais. Sem sombra ou contorno externo, os canais não são reocupados por uma segunda passada de tinta. Diacríticos e pontuação externa continuam sendo responsabilidade do compositor.

As larguras de ponte são decisões para a escala do jogo. Letras já abertas conservam o contorno sem costuras arbitrárias. A primeira versão usava faixas que atravessavam todas as letras e formavam uma linha contínua nas palavras; a revisão visual rejeitou esse recurso. Agora as pontes sustentam olhos específicos, e não funcionam como decoração aplicada ao alfabeto inteiro.

## Provas

Seis testes focados verificam o repertório completo, coordenadas finitas, contornos fechados, repetição estável, canais vazios, ausência de bordas colineares duplicadas e diferença estrutural dos dois desenhos. O sexto garante que letras abertas não recebem canais, que o alcance não pode mudar após cache e que as pontes dos bojos preservam a haste oposta. Uma prova independente rasteriza os polígonos em grade de 160 pixels e percorre o negativo a partir da borda por inundação: A/B/D/O/P/Q/R/0/4/6/8/9/& não deixam ilhas negativas isoladas em nenhuma família. Esse critério detecta um olho que pareceria correto mas não poderia permanecer preso numa matriz de pontes.

A integração anterior revelou uma costura residual em B/8 na família curva. A fusão de contornos eliminou esse defeito. Depois da revisão das pontes locais, uma nova prova em Canvas real no Chromium 159.0.8154.6 percorreu **888 casos após o acabamento de tinta**: os 37 caracteres, as duas famílias, texturas de 48 × 48 e 128 × 128 pixels, spray e rolo, e três sementes de execução (0/19/190). Todos tinham tinta, nenhum deixou um pixel negativo isolado do exterior pelo limiar de alfa 24 e não houve erro de navegador. O limiar evita tratar pigmento muito fraco como uma ponte sólida; não representa ensaio físico da matriz.

A prancha atual de 52 glifos e seis inscrições compostas foi inspecionada visualmente; mede 171.300 bytes. Ela mostra letras de 48 pixels ampliadas sem interpolação, a comparação com 128 pixels e a conservação de acentos/cedilha pelo compositor. A prova foi executada com `drawGraffitiLettering`, incluindo o material real; a aplicação no mundo e o cache pertencem à validação integrada geral. A [prancha específica](imagens/expansao-repertorios/stencil.jpg), o [relatório integrado](validacao/expansao/navegador.json) e o [validador reproduzível](../../scripts/validate-pixo.mjs) preservam a evidência desta continuação.

## Limites

Outras técnicas de sustentação usam filó e grampos. A ausência de um canal não torna automaticamente inválido um estêncil de outra técnica. Os desenhos aqui se restringem a matrizes com pontes visíveis e não simulam fisicamente corte do cartão, flexão, pressão manual ou múltiplas máscaras. A família curva mantém formas bastante legíveis e regulares; sua identidade vem dos bojos e da matriz, não da complexidade de uma tag.
