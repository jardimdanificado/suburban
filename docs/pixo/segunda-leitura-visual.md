# Segunda leitura visual: o que ainda torna o lettering genérico

Registro da crítica à primeira aplicação. As imagens apontam para a cópia histórica. As mudanças realizadas em resposta estão em [aplicação gestual](aplicacao-gestual.md), e a avaliação do resultado atual em [revisão visual](revisao-visual.md).

Crítica em 11/12/2026, após o usuário considerar insuficiente o resultado inicial. Esta é uma revisão de desenho, sem alteração do código. As pranchas examinadas foram [amostras](imagens/primeira-aplicacao/amostras.jpg), [palavras](imagens/primeira-aplicacao/palavras.jpg) e [repertório](imagens/primeira-aplicacao/repertorio.jpg), respectivamente 152.029, 142.177 e 204.612 bytes.

A aprovação anterior estabeleceu que havia alfabetos diferentes, contraformas, determinismo e encaixe sem corte. **Esse patamar técnico e a distinção básica de categorias não bastam para o resultado visual exigido.** A presente revisão considera identidade da assinatura, silhueta da palavra, ritmo, gesto e uso do suporte. É possível passar todos os testes atuais e ainda produzir uma peça visualmente previsível.

## Diagnóstico concreto das pranchas atuais

Em `amostras.jpg`, pixo e tag ocupam uma única faixa de altura muito constante; todo nome parece composto sobre linhas-guia invisíveis. A primeira e segunda ocorrência de U/B em “SUBURBAN” repetem os mesmos desenhos e relações de altura. Na família curva de pixo, o B se aproxima de um B latino escolar estendido, e o R conserva sua forma convencional com prolongamento; trocar a ferramenta não muda essa impressão. Na família angular de `palavras.jpg`, “SERENO” tem um E próprio em sigma e O romboide, mas o conjunto continua parecendo uma sequência de signos independentes. O pequeno traço separado ao fim do N funciona visualmente como fragmento/diacrítico sem função clara; um retorno ligado ao ductus seria mais convincente.

A tag de “SUBURBAN” é imediatamente legível como capitais caligráficas inclinadas. Os laços de B/R e as curvas de S/U são cuidadosos individualmente, mas a palavra não desenvolve compressão central, abertura de ataque ou saída que configurem uma assinatura. Em “ALVORADA”, o O/Q visualmente expansivo e o V/N altos ficam alinhados à mesma faixa; as relações parecem uma fonte cursiva de repertório único. A crítica é a falta de direção e caráter do conjunto; a leitura literal pode continuar acessível.

Bomb e bubble têm massas e vazios reais, porém “SUBURBAN” ainda se aproxima de um título comercial arredondado: altura uniforme, quase todas as letras com a mesma presença, sombra de deslocamento sempre igual e contorno fino muito regular. “SERENO” revela um E pinçado interessante, mas a palavra permanece uma fila de células, com a mesma pauta superior/inferior. Os dois estilos diferem em detalhes e proporção; a distinção da **silhueta de palavra** continua pequena. Lóbulos altos e baixos, contraformas em fenda e encavalamentos podem organizar a peça inteira com mais variação de silhueta.

A terceira coluna coloca “AÇÃO &” em cima e “UNIÃO” embaixo nas versões tag/bomb/bubble. O ampersand fica grande e isolado na direita da primeira linha; o resultado é uma diagramação de duas linhas centradas, sem uma decisão gráfica sobre o papel de “&”. Na versão pixo tudo cabe horizontalmente, mas muito pequeno em relação à área. O fitting privilegia caber/maximizar altura e não necessariamente a leitura ou a silhueta mais convincente.

Por fim, a diferença entre rolo e spray é fraca no tamanho de exibição, especialmente nas massas preenchidas. O rolo repete uma frente lisa com a mesma borda e sombra. É insuficiente contar comandos de desenho diferentes: a diferença precisa sobreviver à redução. Essa é uma limitação distinta de inventar escorridos e respingos gratuitos.

## 1. Fazer a identidade autoral mudar construção e gesto

**Problema:** a escolha de autor ainda muda pouco em tag/bomb/bubble. O código da primeira aplicação usa o mesmo repertório de caminhos, com largura, inclinação e pequena deformação comuns; só o pixo possui alternativas estruturais explícitas. Um controle chamado “outro autor” precisa entregar diferenças reconhecíveis na forma.

**Mudança implementável:** definir algumas famílias com decisões compartilhadas em vez de só parâmetros de transformação. No pixo, uma família pode organizar A/O/D/P/R em ponta e ombro alto, outra em arcos côncavos e hastes duplicadas seletivas, outra em rombos abertos e transversais baixas. M/N/W devem resolver suas bifurcações conforme a mesma família. Não basta pôr um A exótico em meio a B/C/D escolares. Na tag, oferecer famílias de ductus distintas: uma mais condensada com laços comprimidos e terminais ascendentes; outra mais aberta, de retornos baixos e ombros largos. Em bomb/bubble, a família pode mudar o desenho do lobo superior, posição do vazio e forma de pé de B/P/R/D/O, além da espessura do contorno.

O autor mantém essas decisões entre mensagens e execuções. Letras repetidas podem ter alternância de entrada/saída que dependa da posição na palavra, desde que preservem parentesco; não precisam ser clones perfeitos nem mudar por sorteio independente. Não adicionar marcas reais, símbolos de grife ou ornamentos identitários de terceiros.

**Prova visual exigida:** mesma palavra em três autores, só tinta preta, sem textura, sem cor auxiliar. O observador deve distinguir os autores pela estrutura, sem ler o número da seed. Depois, o mesmo autor deve permanecer reconhecível em “SERENO”, “SUBURBAN”, “ALVORADA” e “MEMÓRIA”. Se a diferença desaparecer ao normalizar largura/inclinação, a identidade ainda é superficial.

## 2. Compor o espaço negativo e o ritmo da palavra

**Problema:** um avanço nominal mais tracking constante aproxima caixas, mas não controla o vazio percebido. A palavra atual é nivelada e distribuída como tipografia. Nos pixos, pares com diagonais (RA, VA, AL) e pares de hastes/bojos (BU, UR, RB) têm necessidades diferentes; no bomb, o contato entre silhuetas não equivale a diminuir o mesmo espaço em todo par.

**Mudança implementável:** calcular a posição de cada par depois de conhecer suas silhuetas. Amostrar bordas em faixas de altura diferentes e ajustar o avanço para um alvo de vazio óptico por família, preservando aberturas e evitando colisões acidentais. Em pixo/tag, escolher pequenas variações correlacionadas de altura e apoio ao longo da palavra — um arco, inclinação de conjunto, progressão de compressão ou um centro mais baixo — sem rotação aleatória por caractere. A pressão de espaço deve ajustar primeiro intervalos e alternativas compatíveis; só depois reduzir o conjunto.

Em bomb, permitir encavalamento decidido: ombro de uma letra recebe parte do lobo seguinte, e a ordem de frente/contorno resolve a interseção. Alguns pares podem manter uma cunha de parede; outros podem fechar contato. Isso pede regras por classe geométrica, não uma lista interminável de kerning para todo texto. Os ajustes devem respeitar acentos/cedilha e entrar nos bounds antes de pintar.

**Prova visual exigida:** olhar a palavra como mancha em preto, a 100%, 50% e altura de uso no jogo. “SERENO” precisa ter ritmo de palavra, e não seis ícones igualmente espaçados. “ALVORADA” não deve abrir buracos em VA/RA nem colapsar o D/A. A repetição de B/U em “SUBURBAN” deve conservar a família sem obrigar intervalos visualmente idênticos. A solução não pode depender de ruído de vértice para parecer manual.

## 3. Resolver a tag por ductus e posição contextual

**Problema:** a tag continua no limite de uma cursiva escolar inclinada. Os conectores atuais corrigiram ligações sem ancoragem, mas são um segmento auxiliar genérico entre saídas baixas. Os próprios glifos ainda não preparam o próximo gesto; a assinatura não tem um ataque/desenvolvimento/saída próprios.

**Mudança implementável:** anotar âncoras e direção tangente de entrada/saída de **cada gesto**, não só primeiro e último comando de um glifo. Criar variantes inicial, medial e final em letras-chave (S/A/B/R/O/U/N), escolhidas por compatibilidade com vizinhos. A curva de ligação deve aproveitar direção e continuidade do caminho; quando o nome pede levantamento de mão, o intervalo deve parecer intencional. Não é necessário ligar todas as letras.

O primeiro e último gesto podem ter mais alcance; parte do centro pode se comprimir para funcionar como um núcleo. Um remate estendido deve nascer de R/O/N/S ou outra letra realmente desenhada para isso, e ser incluído nos limites; não acrescentar o mesmo sublinhado em todo nome. A modulação de peso deve acompanhar o avanço do gesto e a direção da ferramenta, sem engrossar só segmentos descendentes de maneira previsível e escolar.

**Prova visual exigida:** comparar “SERENO”, “SUBURBAN” e “ALVORADA” em grande e pequeno. Isolar trajetos e conferir que nenhuma ligação começa no vazio, que ataques/saídas pertencem às letras e que o desenho ainda tem uma mancha reconhecível quando a leitura literal não é imediata. As três palavras devem compartilhar a mão do autor sem ter o mesmo laço terminal colado. Uma variante de tag mais expressiva não autoriza chamar o resultado de xarpi regional autêntico.

## 4. Fazer bomb/bubble operar na silhueta da peça

**Problema:** a última revisão criou bojos e contraformas, mas a altura uniforme e os pés alinhados ainda fazem a palavra lembrar fonte de título. Há pouco contraste entre lobo grande/pequeno, região de repouso/contato, volume superior/inferior. Contorno fino e sombra uniforme reforçam o aspecto de adesivo digital.

**Mudança implementável:** redesenhar relações de volume: B/R podem concentrar massa em baixo, S pode formar dois lobos desiguais, E pode perder o aspecto de três braços escolares para uma frente pinçada, N pode se resolver em ombros dominantes com negativo diagonal mais característico. A/O/D não precisam ter o mesmo vazio centrado. Posição e tamanho do olho são decisões de família, com limite de redução; não apagar contraforma para simular massa. Permitir letras protagonistas e secundárias na palavra (por exemplo, um S inicial mais alto, um O terminal mais baixo/largo), dentro de uma lei de conjunto.

É possível distinguir os dois repertórios por distribuição de massa, não só por “mais redondo”: um pode ser estreito e empilhado com junções apertadas; outro baixo/largo com lóbulos em continuidade. A regra é operacional e autoral, sem inventar fronteira histórica. O contorno pode seguir o conjunto e reforçar certas interseções; evitar dupla borda preta que separa toda letra como figurinha. Sombra é opcional e deve responder à peça, sem extrusão obrigatória.

**Prova visual exigida:** primeiro apenas a silhueta preenchida, depois contorno e contraformas, em preto/branco e em duas cores. A palavra inteira deve ser uma massa planejada. Na redução, olhos essenciais permanecem abertos; interseções não parecem sobreposição acidental de caixas. “SUBURBAN” em bomb e bubble deve diferir mesmo se ambas forem desenhadas na mesma cor e largura total. Nenhum escorrido, brilho ou gradiente deve ser necessário para reconhecer o repertório.

## 5. Escolher composição e escala de leitura antes do fitting

**Problema:** caber em um retângulo e maximizar o corpo não decide uma composição. Quebrar um nome em “SUB / URB / AN” satisfaz limites, mas parece quebra editorial, sem lógica de inscrição vertical. Frases em duas linhas, como “AÇÃO & / UNIÃO”, deixam um sinal de ligação muito grande e solto. A mesma centralização é aplicada a quase todos os casos.

**Mudança implementável:** escolher entre poucos modelos de composição segundo texto e suporte: assinatura horizontal em uma faixa, coluna de letras de um nome curto, duas linhas de palavras de uma frase e, quando pertinente, um bloco cujo eixo é a leitura vertical. O modelo vem antes do corpo. Um pilar estreito pode empilhar uma letra por linha com alinhamento de eixo e larguras autorais; uma parede larga não deve receber automaticamente uma tag pequena centralizada por conservar uma única linha. Para mensagens, calcular boas quebras semânticas e tratar palavras de ligação/pontuação na mesma decisão, preservando cada caractere e sem impor hierarquia falsa de conteúdo.

A escala final deve também condicionar contorno e matéria. O rolo precisa mostrar cobertura que acompanha a passada e terminais plausíveis; o spray precisa núcleo/borda local, sem respingos pelo retângulo. Diferenças subpixel que somem no tamanho real não justificam dizer que o instrumento foi resolvido. Ao aumentar textura para mostrar uma falha, não transformar a letra numa superfície arranhada ou apagar arte anterior. Esses efeitos devem preservar a silhueta já resolvida nas quatro prioridades anteriores.

**Prova visual exigida:** a mesma assinatura em faixa, parede comum e pilar, na proporção física e no tamanho do jogo; nome se conserva como unidade reconhecível, embora a organização mude. Uma coluna deve parecer escolhida, sem fragmentos arbitrários de palavra. “AÇÃO & UNIÃO” deve ter ligação/composição intencional, sem um ampersand sem par visual. Comparação rolo/spray controlada por mesmo autor, texto, escala e cor precisa revelar diferença visível de depósito/terminais sem depender de ampliar quatro vezes a imagem.

## Ordem de implementação e revisão

As prioridades 1–3 devem ser resolvidas na geometria de pixo/tag; a 4 no repertório e encaixe de massa; a 5 na composição em suporte e no tratamento do instrumento. Elas podem avançar em paralelo desde que uma única camada possua cada decisão e os bounds sejam recalculados a partir do resultado. Acrescentar mais rótulos de estilo, símbolos decorativos ou fontes de terceiros não atende esses problemas.

A próxima prancha precisa comparar **antes/depois com entradas idênticas**: “SERENO”, “SUBURBAN”, “ALVORADA”, “MEMÓRIA” e “AÇÃO & UNIÃO”; três autores; duas execuções; uma prova em tinta única; outra em cor de frente/contorno contrastantes; suporte largo e pilar. Não é preciso exibir toda a matriz ao usuário, mas a revisão deve poder inspecioná-la. O checklist técnico continua necessário; a aprovação visual só deve vir depois de apontar concretamente o que mudou em silhueta, família, ritmo e composição e de conferir a escala final.

Esta segunda leitura identifica trabalho ainda necessário. O número de testes não basta para aprovar a aparência de uma peça.
