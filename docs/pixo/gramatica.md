# Gramática de letras para pixação e graffiti no Suburban

Este documento descreve critérios de construção e avaliação visual para o lettering procedural do jogo.

A aplicação é um **renderer procedural de letras originais para uma simulação**. Ele pode representar princípios formais documentados e manter identidades fictícias coerentes. Não substitui autoria, prática corporal, relações de cena ou experiência de campo; não oferece um “alfabeto verdadeiro” que represente todos os autores e cidades. Uma letra desenhada com qualidade é parte de um resultado, não prova de pertencimento cultural.

## 1. O que está sendo representado

A unidade principal é uma **inscrição de um autor em uma superfície**, composta por palavras e caminhos, com uma lógica de desenho reconhecível. É insuficiente escolher uma fonte de sistema, comprimi-la, inclinar caracteres independentemente e aplicar respingos. O material afeta uma estrutura; não cria sozinho essa estrutura.

Há pelo menos seis dimensões que devem permanecer discerníveis:

| Dimensão | Pergunta | Implicação |
|---|---|---|
| Conteúdo | É nome, assinatura coletiva, mensagem política, poesia, homenagem, anúncio? | Conteúdo pode pedir leitura literal ou identificação interna; não determina sozinho o estilo. |
| Família de desenho | Qual lógica produz hastes, bojos, contraformas, terminais e conexões? | Pixo reto, tag gestual e bomb precisam de formas próprias. |
| Autoria | Que características se repetem quando a mesma marca reaparece? | Repetição significa reconhecimento e memória. |
| Gesto e instrumento | Que percursos e depósitos poderiam produzir essa forma? | Rolo, spray e marcador têm efeitos diferentes. |
| Suporte e composição | Que módulo, direção, área e distância de leitura existem? | A arquitetura participa do desenho. |
| Situação e camadas | O que já existe, quem interveio e como a inscrição se conserva? | Sobreposição e apagamento têm história; não são filtros ornamentais. |

Legalidade, remuneração, raça, gênero, riqueza, intenção artística e pertencimento a grupos **não podem ser deduzidos da forma da letra**. Não modificar essas regras da simulação em uma tarefa de desenho.

## 2. Decisões de desenho

Coordenadas, proporções, curvas de pressão, métricas, sementes e orçamentos são decisões do projeto. O repertório usa desenhos próprios e grupos de letras com lógica comum. A revisão deve conferir o parentesco das formas e a silhueta da palavra, evitando um mosaico de marcas desconexas.

## 3. Pixo reto: estrutura alta, econômica e reconhecível

**Núcleo formal:** prevalência de hastes compridas, diagonais, encontros agudos, módulos triangulares/romboidais e economia de traços. O nome “reto” indica tendência, não proibição matemática de curvas. O repertório também admite arcos superiores, junções curvas e barras segmentadas.

**Esqueleto:** a espessura é pequena diante da altura das letras e tende à monolinearidade construtiva. A/O e bojos de B/D/P/R podem compartilhar regras de ponta/losango; M/N/W podem compartilhar ritmo diagonal; hastes, remates e transversais pertencem ao mesmo vocabulário. Esses são caminhos de elaboração de uma família original, sem copiar os glifos de uma assinatura real.

**Ductus:** cada componente precisa corresponder a gesto plausível. A assinatura pode ter pausas e traços independentes. Ordem de produção não coincide obrigatoriamente com ordem de leitura: o corpo e a posição podem exigir outra sequência. Não impor ligação entre toda letra; não trocar estrutura por uma linha contínua ilegível apenas para sugerir velocidade.

**Ritmo e espaço negativo:** a altura global, repetição de hastes, contraformas e intervalos formam uma textura de conjunto. O espaço vazio entre duas letras conta tanto quanto a largura delas. Condensar até fechar toda contraforma torna um pixo uma grade de riscos; espaçar demais torna uma assinatura uma coleção de ícones.

**Variações:** a mesma família pode ter versões mais estreitas, abertas, com terminais ou conexões diferentes. O perfil deve persistir por autor/marca. Não selecionar um estilo incompatível para cada caractere; letras repetidas podem revelar gesto sem perder topologia ou parentesco.

### Rolo e spray dentro do pixo reto

| Aspecto | Rolo/látex | Spray |
|---|---|---|
| Largura | Comprimento útil do cilindro e orientação condicionam largura. Lateral pode afinar; passadas sucessivas podem reforçar um segmento. | Cap, distância, inclinação, movimento e pressão condicionam largura e dispersão. |
| Terminais e junções | Remates mais firmes/secos, cobertura com falhas locais e marcas que acompanham o percurso. Curvas grandes podem revelar segmentos. | Núcleo relativamente contínuo com borda difusa; curvas mais livres e encontros gestuais. |
| Variação pertinente | Carga desigual e atrito do suporte, sem perder o esqueleto. Não aplicar névoa de aerossol. | Halo e granulação local ao caminho; modulação discreta e coerente. Não espalhar fumaça uniforme em toda a palavra. |
| Limite da simulação | Uma representação com contorno/terminais e falhas discretas é aproximação; não reproduz a mecânica completa do cilindro. | Um núcleo e halo limitados são aproximação gráfica; não são simulação física exata de aerossol. |

Monolinearidade descreve intenção/esqueleto, não igualdade absoluta de espessura de todos os pixels. Escorrimento pode ocorrer, mas não é adereço obrigatório.

## 4. Tag gestual: ritmo, laços e continuidade

Tag é assinatura; não é nome exclusivo de um único desenho de curvas. Neste renderer, **tag gestual** designa um repertório original de escrita rápida com curvas, retornos, laços, hastes e conexões selecionadas. O rótulo não afirma reproduzir um xarpi autêntico ou qualquer autor real.

Há gestos que ligam letras e outros que as separam; uma saída pode preparar a entrada seguinte. Um sublinhado pode concluir a palavra, mas não deve repetir-se de forma idêntica em cada célula.

**Construção:** usar curvas com direção, hastes que reconhecem a linha do conjunto, contraformas proporcionais e poucas conexões coerentes. O movimento pode alternar compressão e abertura, mantendo o nome reconhecível para quem conhece seu desenho. Curvas não significam círculos perfeitos idênticos; velocidade não exige trepidação independente de cada ponto.

**Material:** spray pode ter linha fluida e névoa discreta; marcador/squeezer pode mostrar ataque, saída, chanfro e depósito. Escorridos e ponta larga são opcionais. Se o projeto oferece só rolo/spray, não chamar a renderização de simulação de squeezer.

**Limite de tradução:** o código pode preservar sequências de caminhos e consistência por autor. A informação cultural de assinatura depende também da trajetória, dos encontros e do reconhecimento, que não se fabricam acrescentando um laço.

## 5. Bomb e bubble: massa, contorno e contraforma

Neste repertório, letras infladas combinam lobos, contornos, vazios internos, economia de cores e larguras diferentes no encaixe da palavra. A construção exige massas próprias; engrossar um caminho monolinear não resolve a forma.

**Forma externa:** a frente da letra precisa adquirir corpo. Os lobos podem ser arredondados, parcialmente achatados ou assimétricos, desde que contribuam para a identidade da letra e a silhueta da palavra. Repetir exatamente um raio de canto em todas as junções pode gerar uma fonte de interface arredondada, sem a distribuição de massa pretendida.

**Contraformas:** o corpo inflado reduz os interiores. Devem ser desenhados e preservados na redução; não desaparecer casualmente sob grossas passadas. O interior pequeno pode ser parte da linguagem, mas precisa continuar distinguível quando necessário ao desenho. Alterar o corpo sem cuidar do olho/contraforma costuma fazer B/P/R/D/O convergirem para manchas.

**Encaixe:** letras podem tocar, encavalar e compartilhar contorno visual. A silhueta da palavra organiza a massa, sem exigir que toda letra fique dentro da própria caixa. Isso precisa ser resolvido antes de efeitos de tinta. Só sobrepor traços grossos pode produzir buracos entre “salsichas” ou laços finos; examinar a silhueta da palavra.

**Cor e camadas:** preenchimento simples, contorno contrastante e, se cabível, uma linha externa ou sombra compacta. A economia de cores admite contraste forte entre preenchimento e contorno. Não exigir gradiente, brilho ou sombra em toda inscrição. Respeitar a transparência do suporte fora das letras.

**Rótulos do projeto:** `bomb` e `bubble` podem ser duas interpretações originais próximas, com lobos/contraformas/inclinação diferentes. Não inventar uma separação histórica universal entre elas.

## 6. Wildstyle, 3D, stencil e mural: fronteiras de escopo

| Repertório | Estrutura exigida para usar o nome com clareza | O que é insuficiente |
|---|---|---|
| Wildstyle | Encaixe relacional de barras, extensões, cruzamentos e direção da peça; contornos, negativos e sobreposições planejadas. | Colar a mesma seta em cada letra isolada. |
| 3D/bloco | Frente, profundidade e planos/sombras com direção coerente no conjunto. | Deslocar aleatoriamente cada letra ou uma sombra genérica e anunciar perspectiva complexa. |
| Stencil | Matriz/reprodução e estrutura material dos vazios: pontes, suporte por filó ou outra solução. | Apagar uma cruz sobre uma fonte comum; supor que todo stencil precise dos mesmos cortes industriais. |
| Mural/character | Figura, paleta, composição e relação com lugar; pode ter letra em segundo plano ou nenhuma letra grande. | Chamar um conjunto de letras coloridas de cobertura completa de todo graffiti brasileiro. |

Esses repertórios delimitam possíveis expansões. Uma entrega com pixo/tag/bomb/bubble não precisa implementá-los para ser útil; deve nomear precisamente o que efetivamente desenha.

## 7. Composição em superfície e hierarquia

**Primeiro a área, depois o tamanho.** Parede estreita, faixa de fachada, empena alta, coluna entre janelas e placa pequena têm possibilidades diferentes. Uma inscrição vertical empilha/organiza letras; não precisa ser uma palavra horizontal simplesmente girada.

**Proporção e tinta:** ajustar largura de letras e espaçamento é parte da composição; esticar a textura depois de pronta também estica largura e halo físicos da tinta. No jogo, verificar o produto da razão de aspecto do canvas pela razão física do suporte. Um traço circular pode virar elipse se a projeção for ignorada. Preservar coerência visual na superfície e não só num preview quadrado.

**Palavra e linha:** uma marca curta normalmente funciona como unidade. Uma frase longa pode precisar de linhas; o algoritmo deve preservar palavras e todos os caracteres, sem criar reticências para esconder falta de espaço. Quebra dentro de palavra é solução de restrição explícita, não equivalente a linguagem vernacular. O orçamento do suporte e o sistema existente de conteúdo devem continuar responsáveis pela extensão das mensagens.

**Hierarquia opcional:** nome principal, grife, autores, data, zona e salves aparecem em escalas diferentes. Não inserir grife real, data fictícia apresentada como fato ou região arbitrária para decorar a textura. Se a simulação não fornece esses dados, uma inscrição principal coerente basta.

**Públicos e leitura:** nome codificado pode ter reconhecimento por pares; frase política e aviso podem buscar leitura ampla. Legibilidade literal e aceitação são critérios distintos. O desenho das letras não determina uma regra universal de gosto dos cidadãos.

## 8. Estado, sementes e matéria no código

Estas são decisões de engenharia do renderer. A análise de recursos de desenho do [Esenho](esenho.md) está documentada separadamente.

1. **Desenho original:** paths vetoriais próprios com métricas, contraformas e alternativas de família. Nenhum recorte de foto ou arquivo de fonte de terceiros é necessário.
2. **Identidade separada de execução:** `writerSeed`/identificador autoral fixa repertório de formas, terminais e inclinação. `seed` de execução altera tinta/pequena variação gestual. Alterar a câmera, ordem de desenho ou frame não troca assinatura.
3. **PRNG local:** não usar aleatoriedade global nem dependência do tempo de renderização. Uma inscrição persistida precisa reaparecer igual sob as mesmas entradas.
4. **Geometria antes do acabamento:** layout pode ser inspecionado e medido sem Canvas. Material acrescenta cobertura/halo dentro de bounds explícitos; não reescreve o texto nem a topologia dos glifos.
5. **Continuidade do ruído:** pequenas variações acompanham a distância do gesto; evitar ruído de vértices e respingos de fundo. O Esenho usa estado e distância para dinâmica; importar sua engine inteira não é requisito desta aplicação.
6. **Escala final:** desenhar uma vez por rasterização da obra, respeitando o pipeline de cache/culling já existente. Não gerar pinceladas pesadas por frame.
7. **Português:** tratar Unicode de forma intencional. Acentos/cedilha precisam aparecer e caber. Um fallback deve ser explícito e estável; glifo sem suporte não pode desaparecer silenciosamente nem virar letra errada. Não confundir cobertura técnica de caracteres com qualidade visual de cada desenho.
8. **Contrato Canvas2D:** preservar transformações, alfa e estado do chamador. A limpeza/clima existente deve continuar atuando sobre a tinta da obra. Bounds precisam conter curvas, largura, junções, terminais, sombra, halo e diacríticos.

## 9. Critérios concretos de avaliação visual

A avaliação combina **comparação formal**, **inspeção no tamanho de uso** e **verificação técnica**. Números de margem, tamanho e tolerâncias em pixels são decisões de engenharia para os casos exercitados.

| ID | Critério e procedimento | Passa quando |
|---|---|---|
| V01 | Mostrar a mesma palavra em pixo/tag/bomb/bubble com cor única e sem textura. | Famílias diferem por estrutura/silhueta e vazios, não apenas por peso, cor ou inclinação. |
| V02 | Examinar A–Z, dígitos, sinais e “AÇÃO / ÓRGÃO / CÊ / NÃO / 2026”. | Repertório tem parentesco interno; caracteres distintos não foram acidentalmente fundidos; acentos/cedilha têm posição intencional. |
| V03 | Repetir “SUBURBAN” e palavras com letras repetidas sob mesmo autor e execuções diferentes. | Assinatura mantém formas/ritmo reconhecíveis, com variação de execução limitada e coerente. |
| V04 | Comparar dois ou mais autores no mesmo estilo e texto. | Diferença é de perfil consistente; não é mosaico sem lógica ou nova letra aleatória em cada ocorrência. |
| V05 | Desligar halo/grão e ampliar pixo. | Hastes, quinas, diagonais, curvas ocasionais e negativos sustentam o desenho; ausência de ruído não elimina o estilo. |
| V06 | Comparar rolo e spray com o mesmo esqueleto. | Ferramenta muda bordo/terminal/depósito de modo visível e localizado; não muda arbitrariamente o alfabeto nem cobre o fundo todo. |
| V07 | Examinar bomb com e sem contorno externo em tamanho próximo e reduzido. | Massas/lobos e contraformas continuam organizados; não se reduz a linha grossa de tag ou conjunto de tubos separados. |
| V08 | Usar muro amplo, faixa, pilar e quadrado, incluindo texto curto e longo. | Palavra/linhas ocupam área com ritmo, bordas e vazios; nenhum traço, acento ou efeito é cortado. |
| V09 | Ver recorte e a mesma inscrição na fachada, em escala final e zoom. | Cor, peso e densidade funcionam na superfície; projeção não transforma material em uma elipse/escala incoerente. |
| V10 | Colocar sobre fundo claro, escuro e superfície marcada, sem papel/placa extras. | Suporte permanece visível entre/fora dos traços; contraste é do desenho e da tinta, salvo preenchimento previsto para a peça. |
| V11 | Mostrar execução sem escorridos/setas/sublinhos e outra com elementos selecionados. | Ornamento acompanha gesto/composição; nenhum adereço é repetido mecanicamente em toda letra. Risco de atropelo não é usado como decoração. |
| V12 | Conferir toda mensagem antes/depois do layout e comparar exports em ordens distintas. | Texto é preservado, geometria finita, layout determinístico e estado Canvas restaurado; mudanças de câmera/frame não alteram inscrição. |

Uma galeria pode passar estabilidade, limites e cobertura Unicode e ainda exigir revisão de desenho. Inversamente, uma prancha bonita em alta resolução não prova ausência de clipping, perda de conteúdo ou funcionamento no jogo. Registrar os dois tipos de evidência separadamente.

## 10. Continuidade

O próximo passo de qualidade é confrontar desenhos originais com esses critérios e manter os limites documentados. Uma fonte TTF poderia ser um artefato adicional de uma família já resolvida, mas não elimina necessidades de composição, variação autoral, gesto e superfície. Para o Suburban, caminhos procedurais oferecem controle direto dessas relações com custo proporcional à rasterização existente.
