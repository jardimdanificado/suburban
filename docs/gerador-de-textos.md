# Gerador de textos

O gerador produz frases, títulos, slogans e diálogos do jogo. A prioridade é
sentido, gramática e naturalidade. A variedade vem de combinações compatíveis,
com a mesma semente produzindo o mesmo texto.

## Arquivos

- `js/gerador_textos.js`: realiza as cenas com concordância, tempo, voz,
  conectores, elipse, advérbios e adjuntos.
- `js/cenas_semanticas.js`: quadros de participantes, ações, objetos e
  complementos compatíveis, separados por tema e contexto.
- `js/cenas_do_vocabulario.js`: acrescenta os substantivos frequentes e o
  léxico de sinônimos às cenas, com contextos próprios e variação lexical.
- `js/cenas_qualidades.js`: aplica todas as formas elegíveis de
  `ADJETIVOS_FREQUENTES` a núcleos compatíveis, com gênero e número explícitos.
- `js/vocabulario_restaurado.js`: integra ao catálogo as palavras dos recursos
  revisados, sem transformar conjugações inferidas em entradas de dicionário.
- `js/lexico_titulos.js`: índice temático de substantivos do catálogo completo,
  compartilhado entre títulos de arte e slogans.
- `js/assuntos_do_vocabulario.js`: compartilha os assuntos das cenas com
  jornais e falas de campanha, sem converter cenas em fatos ocorridos.
- `js/vocabulario.js`: catálogo, complemento explícito de palavras cotidianas,
  conjugação e reexportação da API pública.
- `js/gerador_frases.js`: mantém os imports usados pelos sistemas do jogo.
- `js/gerador_slogans_politicos.js`: compõe lemas de campanha com objetivos,
  qualidades, ações, meios e destinatários compatíveis.
- `js/gerador_titulos_arte.js`: combina imagens poéticas para o editor e para
  as obras espontâneas, com concordância explícita.
- `js/gerador_nomes_lugares.js`: compõe marcas e topônimos com núcleos,
  qualidades e complementos relacionados ao ramo do estabelecimento.
- `js/gerador_falas_campanha.js`: compõe perguntas e enquadramentos de resposta,
  preservando a proposta real da candidatura.
- `js/gerador_textos_jornal.js`: compõe notas informativas por gênero e
  manchetes que identificam o relato fornecido.
- `js/gerador_textos_boatos.js`: compõe versões condicionais e relatos de
  circulação, preservando a descrição que foi compartilhada.
- `js/gerador_assuntos_sociais.js`: escolhe assuntos e aspectos relacionados
  aos interesses dos dois interlocutores e ao contexto compartilhado.
- `js/gerador_nomes_modelos.js`: nomeia modelos de veículos a partir da
  assinatura do projeto, preservando tipo e código.
- `js/city_party_names.js`: compõe nomes e siglas partidárias com concordância,
  qualificadores políticos e causas compatíveis com a orientação do partido.
- `js/city_art_narratives.js`: compõe descrições visuais quando a narrativa
  chega sem descrição; preserva fonte, participantes e conteúdo explícito.
- `js/gerador_comercial.js`: anúncios com preço, chamadas de venda e slogans
  ligados à categoria e ao uso do produto.
- `js/city_commercial_text.js`: seleciona ofertas reais dos estabelecimentos
  para os anúncios automáticos e o rascunho do editor de publicações.
- `scripts/contar_vocabulario.mjs`: conta o banco efetivamente disponível e
  informa o catálogo de sinônimos separadamente.
- `tests/vocabulario_qualidade.test.mjs`: verifica catálogo, concordância,
  regência, diversidade e cobertura dos temas.
- `tests/gerador_coerencia.test.mjs`: verifica continuidade de assunto,
  alinhamento dos tempos, ausência de predicados repetidos e nomes dos alvos.

Os quadros semânticos e o catálogo aberto alimentam a geração de frases.
`cenas_padroes.js` e o construtor estrutural antigo permanecem disponíveis
para comparação; pares aleatórios de sujeito, verbo e objeto não voltaram ao
caminho de produção.

## Quadros e cenas

Cada quadro define participantes e ações que fazem sentido juntos. Por
exemplo, prefeitura e equipe de manutenção podem reformar uma calçada ou
consertar os bancos de uma praça. A combinação é procedural: sujeitos, ações,
objetos e adjuntos são escolhidos separadamente dentro desse limite.

```js
{
  s: 'A prefeitura',
  v: 'reformar',
  o: {d: 'a', n: 'calçada', g: 'f'},
  c: 'no bairro',
  contexto: 'cidade:manutencao',
  falante: true,
}
```

O objeto guarda artigo e gênero para concordar com o particípio. Cenas sem
objeto direto preservam sua regência no complemento, como `cuidar do jardim`.
O metadado `falante` autoriza atribuição de fala a pessoas e instituições.

O banco restaurado ultrapassa 32 mil cenas, quatro mil sujeitos e seis mil
palavras distintas em 16 temas. Os totais atualizados estão disponíveis em
`scripts/contar_vocabulario.mjs`. O catálogo recebeu anteriormente 496
entradas explícitas de uso cotidiano que faltavam na lista original,
incluindo flexões. Os testes conferem essas palavras contra o catálogo.
Outras 96 entradas cobrem as imagens, qualidades e flexões dos novos bancos
de slogans e títulos de arte; elas não aumentam o número de cenas temáticas.
Mais 84 entradas cobrem nomes de lugares, falas de campanha e anúncios de
serviços, incluindo as flexões usadas nesses textos.

A ampliação seguinte acrescentou 4.320 cenas em 48 contextos, três por tema.
Os quadros incluem montagem de bicicletas, construção naval, cunhagem,
comércio portuário, custódia, restituição de bens, barbearia, hospedagem,
encadernação, cuidados familiares e serviços de água e higiene. Todos se
relacionam a atividades e sistemas existentes no jogo. O catálogo recebeu
mais 1.061 palavras e flexões usadas nessas cenas e nos geradores especializados.
As novas formas incluem conjugação e particípios concordantes; conferir,
repetir, polir e escrever têm suas irregularidades registradas explicitamente.

Os contextos agrupam atividades relacionadas aos sistemas do jogo, como
gestão municipal, construção, comércio, atendimento de saúde, navegação,
marcenaria, farmácia, compostagem e lavanderia. Detalhes cotidianos podem
ampliar esses assuntos sem representar um serviço ou item simulado próprio.

Vocabulário de especialidades sem sistema próprio foi incorporado a contextos
próximos: cenas e roteiros em arte, dentes e higiene bucal em atendimento,
clima em preservação, peças e frenagem na oficina de bicicletas. Essa mesma
regra reúne lembranças em encontros familiares, estampas na costura e
estratégias e tempos no treino. A iluminação usa postes, lamparinas e óleo;
as cenas não usam equipamentos elétricos. A natação ocorre no rio, e a
pesquisa trata de entrevistas e opiniões dos moradores.

Os quadros são recursos de linguagem. A escolha por tema não consulta a
presença de um estabelecimento ou a ocorrência de um evento na cidade;
portanto, uma frase gerada não comprova um fato da simulação.

## Continuidade e naturalidade

As orações seguintes pertencem ao contexto da primeira, inclusive quando a
chamada aceita vários temas. O motor prefere ações complementares do mesmo
ator e evita repetir o mesmo predicado. Quando possível, também escolhe
outro verbo e outro objeto.

- Mesmo ator em voz ativa: elipse do sujeito, como
  `Os irmãos compartilham as novidades e organizam o almoço`.
- Outro ator: adição ou simultaneidade, preservando o tempo verbal.
- Complemento já usado: um adjunto transitivo repetido é omitido; complementos
  necessários à regência permanecem.
- Nomes informados em `alvo`: mantêm grafia e maiúsculas nas introduções e
  continuações.

Um assunto compartilhado não comprova causa, oposição ou condição. Por isso o
motor usa adição e simultaneidade, sem inventar essas relações entre cenas.
A troca lexical voltou a usar os léxicos de sinônimos. Ela preserva o
sintagma completo, gênero e número; verbos polissêmicos mantêm seu uso do
quadro original. O motor verifica o predicado depois da substituição para
não repetir uma ação que chegou ao mesmo sinônimo.

Os substantivos comuns da lista de frequência e as variantes nominais ficam
acessíveis como sujeitos e assuntos de discussão. Cada núcleo tem seu próprio
contexto, sem atribuir uma profissão ou ação humana a qualquer objeto. Verbos
sem quadro de argumentos conhecido entram como infinitivos nominais, como
`a possibilidade de caminhar`; não recebem objetos ou preposições aleatórios.
Termos explícitos de eletricidade e aparelhos elétricos são excluídos. Palavras
ambíguas, como `volta` e `amparo`, continuam disponíveis.

As qualidades também voltaram ao caminho de produção: as 112 formas não
elétricas de `ADJETIVOS_FREQUENTES` aparecem com núcleos apropriados, como
`alimentos frescos`, `produção têxtil` e `atendimento integral`. Ordinais
mantêm a posição anterior ao substantivo; `avós`, classificado incorretamente
como adjetivo no recurso original, participa como substantivo.

Os grupos de cenas são indexados por contexto durante o aquecimento. As
continuações consultam o grupo da primeira ação, sem varrer o banco inteiro
a cada oração. O aquecimento também prepara o índice compartilhado de títulos
e slogans, evitando sua montagem na primeira obra ou composição política.

## Complexidade e estilo

`gerarFrase` e `gerarFraseTematica` aceitam `complexidade`:

- `simples`: uma oração curta;
- `variada`: uma ou duas orações;
- `complexa`: duas ou três orações, se houver predicados distintos disponíveis.

A primeira oração pode usar clivagem, passiva analítica ou sintética,
atribuição de fala, adjunto fronteado ou inversão locativa. O tempo escolhido
é compartilhado com a continuação. A clivagem também alinha a cópula ao tempo
da ação; a passiva sintética evita mesóclise no futuro e no condicional.

A opção `estilo` controla as probabilidades dessas construções:

- `auto`: favorece ordem direta, com variação moderada;
- `popular`: quase sempre ordem direta;
- `jornal`: mais vozes marcadas e atribuição de fala;
- `oficial`: mais passivas.

O estilo altera as probabilidades, mantendo as restrições gramaticais e
semânticas. A mesma semente, opções e versão do gerador produzem o mesmo texto.

## Slogans políticos e títulos de arte

`gerarSloganPartidario({random, tema})` compõe slogans em vez de sortear frases
prontas. O tema é opcional; sem ele, o gerador escolhe um dos 16 temas. Os dados
reúnem 48 objetivos com gênero, qualidades, ações com regência, meios e
destinatários do mesmo assunto. Onze estruturas montam o lema e aplicam as
contrações necessárias, como `cuidar da` e `trabalhar pelo`. Um meio não repete
palavras centrais do objetivo. Os textos expressam propostas, sem apresentar
uma realização de campanha como fato comprovado. As quatro estruturas abertas
buscam substantivos temáticos no catálogo completo para compor pautas de
diálogo; não aplicam uma ação ou qualidade arbitrária ao novo núcleo.

As chamadas das candidaturas continuam usando a mesma API e sua fonte de
aleatoriedade. O novo repertório não consulta ideologia nem altera os slogans
já guardados nos materiais de campanha. `tests/slogans_politicos.test.mjs`
confere composição, variedade, coerência, concordância e as exportações públicas.

`gerarTituloTematico('arte', {random})` e as obras espontâneas compartilham
`gerarTituloArte({random})`. O banco reúne 347 imagens em 18 famílias, como
rio, bairro, vegetação, ofícios, encontros, memória, luz natural, música e mesa.
Em 68% das escolhas, o núcleo vem do catálogo completo por tema, com mais de
três mil imagens elegíveis. O restante preserva as famílias autorais e seus
formatos. Uma chamada genérica de arte pode retratar qualquer tema; temas
explícitos, como moradia ou saúde, delimitam a seleção lexical.
Cada família combina imagens, qualidades e complementos relacionados. As
sete estruturas produzem nomes simples, nomes qualificados, complementos,
qualidades com complemento e relações entre imagens distintas, preservando
o gênero do núcleo. As narrativas informadas
pelo jogador ou vindas de eventos mantêm seu caminho existente.

## Nomes de estabelecimentos e cidades

`js/city_names.js` usa `gerarNomeLugar({rotulo, random})` para nomes novos de
empresas, prédios, cidades e fornecedores externos. A seleção percorre todo
`vocabulario.palavras`, com mais de 250 mil núcleos distintos elegíveis, sem
listas fechadas por ramo. O rótulo identifica a atividade; a marca é um nome
próprio e pode usar palavras raras de qualquer parte do catálogo.

Como no gerador original, 20% das tentativas combinam uma palavra com um dos
82 prefixos ou 44 sufixos, usando `vocabulario.combinar` em modo `eufonia`.
Os filtros mantêm palavras de 3 a 16 letras e marcas de até 24 letras,
excluem termos explícitos de eletricidade e evitam repetir o próprio rótulo.
Nomes próprios não recebem flexão de gênero baseada no ramo ou tipo de cidade.
O sorteio tem tentativas limitadas; a varredura do catálogo fica reservada
à recuperação de fontes aleatórias degeneradas. Não há filtro nem ordenação
do dicionário inteiro a cada nome.

Na simulação, `city_names.js` mantém por tentativa a quantidade de sorteios usada
pelo caminho anterior e deriva deles uma fonte privada para selecionar as palavras. Rejeitar
uma palavra longa ou incompatível não desloca os sorteios de política e economia.

Os registros de nomes usados mantêm unicidade, inclusive com fonte aleatória
constante. Nomes já registrados permanecem intactos. Os testes exigem mais de
9.500 nomes distintos em 10 mil sorteios por rótulo, acesso a palavras distantes
no catálogo, composição com afixos e mil registros sem cópias numeradas.

## Entrevistas e debates de campanha

`gerarFalaCampanha({tema, proposta, random})` combina palavras e recortes em
quatro frentes: prioridade, execução, avaliação e financiamento. A pergunta e
o enquadramento da resposta pertencem à mesma frente. O texto normativo fala
do que deve ser considerado, sem inventar valores, prazos ou realizações.
Os recortes também acessam os assuntos do léxico restaurado. Uma fonte privada
derivada de um sorteio já existente mantém o orçamento de nove sorteios por
fala, sem deslocar as decisões da campanha.

`CityCampaigns.mediaDialog` fornece a promessa do assunto, a posição política
existente ou a promessa escolhida pelo jogador. A resposta preserva a proposta
inteira, seus números e unidades; não corta a fala após 19 palavras. As opções
de prestação de contas, cobrança de adversários e os metadados do turno
continuam disponíveis. `tests/campaign_dialogue.test.mjs` verifica esses
contratos, variedade, determinismo e compatibilidade entre pergunta e resposta.

## Jornais, boatos e conversas

O jornal preserva o texto de cada evento selecionado e acrescenta uma manchete
separada. Fonte, veracidade, autor, patrocínio e capacidade das páginas seguem
os registros existentes. Na ausência de eventos, `gerarInformativoJornal`
acessa o léxico temático em 70% das escolhas e preserva as 48 pautas nos oito
gêneros nas demais. As notas combinam perguntas, orientações e assuntos
relacionados. A nota fala de critérios de leitura e de escolhas cotidianas;
não relata um acontecimento fictício. Fofocas inclui confiança, amizades,
vida amorosa, reconciliação e circulação de versões.

O pixo volta a acessar todas as 162 ofensas do catálogo geral. O registro
prefere certas palavras por peso, sem usar essa preferência como veto. Os 15
modelos e os intensificadores nominais compatíveis permanecem alcançáveis.
Motivos políticos delimitados por memória preservam o sentido factual:
corrupção usa 28 ofensas compatíveis e hostilidade política usa 101, sem
inventar crimes ou posições políticas para justificar o ataque.

`gerarDescricaoBoato` combina ações e complementos para os dois tipos de
boato já usados pelos relacionamentos: ofensa e quebra de compromisso amoroso.
As alegações permanecem condicionais. `gerarRelatoCompartilhado` cita a
descrição original e informa a reação do ouvinte. Identidades, crenças,
evidências e probabilidades continuam nos sistemas responsáveis. As escolhas
de redação derivam da edição ou dos eventos, sem consumir sorteios usados
para decisões de campanha e credibilidade.

`gerarAssuntoSocial` mantém os oito índices de interesse dos cidadãos e
compõe assuntos com 96 núcleos e aspectos compatíveis. Os interesses de ambos
os participantes e um contexto compartilhado, como trabalho ou família,
podem orientar a seleção. O mesmo assunto aparece na conversa, nas ações e
no evento. A conversa não inventa uma experiência pessoal dos interlocutores.

## Modelos de veículos e nomes partidários

`gerarNomeModeloVeiculo` atende dez tipos de veículos e equipamentos manuais,
com vocabulário terrestre ou aquático. O nome deriva da assinatura do modelo,
sem consumir a aleatoriedade da simulação. Tipo, código, revisão, fabricante
e procedência dos componentes permanecem identificáveis; modelos armazenados
mantêm seus nomes. As imagens nominais não atribuem desempenho ao produto.

Os nomes partidários usam organizações com gênero explícito, qualificadores
políticos e causas relacionadas à orientação do partido. A concordância também
abrange expressões com várias palavras e nomes derivados de uma organização
anterior. O complemento distintivo volta a acessar todo `vocabulario.palavras`
quando usa a seleção genérica; a seleção por vertente aceita as palavras
catalogadas daquela vertente, incluindo substantivos como `trotskismo`, sem
interseção com uma lista fechada de adjetivos. Qualificadores políticos conhecidos
concordam com a organização; palavras arbitrárias usadas como nome próprio
mantêm sua forma. As chances de seleção permanecem as anteriores.
As siglas acompanham as palavras do nome. Colisões tentam também o catálogo
completo antes da busca lexical e da identificação numérica final, inclusive
com uma fonte aleatória constante. A geração não altera a numeração eleitoral.

## Descrições de arte

`gerarDescricaoNarrativaArte(narrativa, {random})` combina motivos visuais,
qualidades concordantes e enquadramentos para as 12 cenas reconhecidas pelo
renderizador: protesto, eleição, justiça, despedida, desastre, trabalho,
reencontro, conflito, cuidado, espaços cívicos, celebração e encontro geral.
A descrição fala da composição, sem acrescentar fatos, datas ou participantes
ao relato de origem.

`artworkNarrative` gera esse texto apenas quando a propriedade `description`
é omitida. Texto explícito, inclusive uma descrição vazia, mantém seu caminho.
A seleção automática deriva da fonte e do título, preservando os sorteios
da simulação. Os títulos também ganharam famílias de construção, tecido,
escrita, acolhimento, mobilidade, luto, vida cívica e lazer.

## Como ampliar

1. Acrescente ou ajuste um quadro em `js/cenas_semanticas.js`, sem guardar
   frases completas. Confira todas as combinações de ator, verbo e objeto.
2. Separe ações com participantes incompatíveis em quadros distintos.
3. Preserve regência, artigo, gênero e número. Mantenha pelo menos dois atores
   e duas ações em cada contexto para permitir continuações.
4. Quando uma palavra cotidiana faltar no catálogo, acrescente a entrada
   explicitamente em `js/vocabulario.js`, com a flexão usada na cena.
5. Rode os testes de frases, qualidade e coerência, o contador e confira
   amostras com sementes fixas em todos os temas.

## Comércio, anúncios e slogans de produto

As três funções comerciais são exportadas por `js/gerador_frases.js`,
`js/vocabulario.js` e pelo próprio `js/gerador_comercial.js`:

```js
const produto = {id: 'marmita', nome: 'Marmita da Dona Ana'};
gerarAnuncioComercial({produto, preco: 1290, estabelecimento: 'Cozinha da Praça', random});
gerarChamadaComercial({produto, random});
gerarSloganComercial({produto, random});
```

`preco` é um inteiro não negativo em **centavos**, como no restante da economia:
`1290` vira `R$ 12,90`. O anúncio sempre preserva nome, preço e estabelecimento
informados. Chamadas e slogans dispensam o preço. O nome também pode entrar
como string; produtos novos aceitam categoria explícita:

```js
gerarSloganComercial({produto: 'Coleção Aurora', categoria: 'moda', random});
```

Há contextos para `alimentacao` (ingredientes), `refeicoes` (comida pronta),
`bebidas`, `moda`, `limpeza`, `casa`, `construcao`, `ferramentas`, `mobilidade`,
`cultura`, `agricultura`, `industria`, `saude` e `generico`. IDs conhecidos do
jogo recebem categoria automaticamente. Nomes desconhecidos usam o contexto
genérico. Categoria explícita inválida e preço ausente ou inválido geram erro.

Dentro dessas categorias, 24 subperfis distinguem usos específicos, como
frutas, pescado, calçados, bicicletas de carga, embarcações, componentes navais,
peças de mobilidade, insumos agrícolas, combustível de forno, publicações e
compostagem. Os 93 IDs e aliases abrangem 81 produtos do catálogo econômico;
os demais são aliases de linguagem. Perguntas, usos, focos e ideias se combinam
dentro do perfil. Há 16 estruturas de chamada, 14 de slogan e composição
independente da oferta, argumento e convite no anúncio. Nome, preço e
estabelecimento informados permanecem no texto. A seleção não inventa
promoções, estoque, características ou resultados do produto.

`tests/expanded_vocabulary.test.mjs` cruza o vocabulário efetivamente produzido
pelas frentes especializadas com o catálogo, incluindo formas femininas dos
nomes partidários. Os testes próprios de cada gerador verificam contexto,
variedade, determinismo e preservação dos registros da simulação.

Os textos combinam a oferta com perguntas, usos e convites compatíveis. Não
inventam desconto, prazo, entrega, estoque limitado ou qualidade. As estruturas
evitam concordar adjetivos com nomes arbitrários, preservando nomes próprios
e produtos no singular ou plural.

Os panfletos automáticos usam produtos vendáveis em estoque e preços atuais.
Refeições usam nome, porção e valor de `mealOffer`, em vez de anunciar insumos
como pratos. Produtos brutos de fazendas e indústrias alimentícias identificam
o preço por unidade. Bebidas com lote usam a marca e a cotação existente de
qualidade e teor, respeitando a permissão comercial vigente. Ramos sem uma
oferta disponível ou com preço individual seguem
com anúncio institucional, sem cotação inventada. O editor oferece
**GERAR ANÚNCIO** no tipo **Anúncio de negócio**; o botão preenche o rascunho e
a escrita continua pelo botão existente.

Os anúncios institucionais combinam assunto, finalidade e convite à consulta.
Há 22 perfis para 27 tipos existentes de estabelecimento, incluindo lavanderia,
confecção, brechó, oficinas, aluguel de bicicletas, limpeza, fretes, banco,
advocacia, hospedagem, cultura e publicações. Cada perfil permite 54 convites
distintos. Tipos desconhecidos usam assuntos neutros sobre atendimento e
funcionamento. Estabelecimentos fechados preservam o aviso de indisponibilidade.
As chamadas não garantem estoque, preço, horário, resultado ou serviço pronto.

`tests/gerador_comercial.test.mjs` verifica semântica, nomes, preços, validação,
variedade, determinismo e API pública. `tests/city_commercial_text.test.mjs`
verifica estoque, ofertas, panfletos e preenchimento do rascunho.

## Xingamentos e pichações

`js/xingamentos.js` monta xingamento com alvo, gênero, categoria, intensidade e
modelo. O texto continua determinístico: a mesma semente e as mesmas opções
produzem a mesma frase.

```js
gerarXingamento({
  alvo: 'Fulana',
  genero: 'f',
  tipo: 'politica',
  intensidade: 0.8,
  pixacao: true,
  random,
});
```

- `gerarXingamento` devolve só o texto; `gerarXingamentoDetalhado` devolve
  texto, modelo, insulto e intensificador usados.
- `tipo` filtra o repertório: `conduta`, `politica`, `eleitoral`, `violencia`,
  `carater`, `covardia`, `profano`, `estupidez` e `desprezo`.
- `intensidade` é a chance de acrescentar um intensificador curado, como
  `de merda`, `do caralho` ou `da porra`, compatível com o insulto final.
- `modelo` escolhe o formato: frase com verbo, possessivo, seco, fora, abaixo,
  ninguém aguenta, não presta, manchete, duplo, triplo, interrogação, sigla ou
  predicado, além de vocativo e reação coloquial.
- `genero` escolhe a forma masculina ou feminina. Substantivos de gênero fixo,
  como `lixo`, `bosta` e `anta`, guardam o artigo original.
- `pixacao` converte para maiúsculas e o texto respeita o limite de 180
  caracteres usado pelas pichações.

O banco atual tem 162 entradas, catálogo de 16 intensificadores e 15 modelos.
Cada entrada traz forma masculina, forma feminina e categorias. A geração
comum filtra fragmentos que não funcionam como sufixo, como `no cu` e
`que pariu`, e repetições como `bosta de bosta`.

Dezenove contextos alinham insultos e continuações à mesma conduta. Uma ofensa
por covardia pode seguir com `se esconde quando a coisa aperta`, sem inventar
uma acusação sobre verbas públicas. Modelos duplos e triplos só coordenam
entradas do mesmo contexto; se faltarem opções compatíveis, usam menos
insultos. Posições políticas incompatíveis não entram juntas.

Conversas favorecem formas declarativas, vocativos e reações. Pichações
favorecem inscrições curtas e diretas. Detalhes usam orações distintas do mesmo
contexto, com vírgulas e coordenação; quando falta espaço, o motor retira
orações inteiras antes de aplicar o limite final. A API pública, as opções
de intensidade e o determinismo permanecem; os textos das sementes mudam
com esta versão. O cadastro manual de preconceito preserva o repertório e os
modelos anteriores, incluindo o banco legado de 24 predicados.

`registro: 'pixo'` seleciona palavras e construções próprias de muro,
independentemente da caixa do texto. `pixacao: true` também usa esse registro
por padrão e converte para maiúsculas. A opção explícita `registro: 'conversa'`
preserva a seleção de conversa. O pixo usa 69 palavras em 20 famílias, sem
misturar rótulos ideológicos aleatórios com acusações de conduta. Os modelos
curtos têm mais peso; os modelos pedidos explicitamente continuam disponíveis.
Intensificadores depreciativos evitam leituras de elogio e não se acumulam
em metáforas como `lixo` ou em `filho da puta`.

O pixo político automático chama esse gerador diretamente. Memórias de
corrupção usam `contexto: 'corrupcao'`; hostilidade usa `contexto: 'hostilidade'`,
sem inventar roubo ou posição ideológica. Predicados de dinheiro público
exigem o contexto de corrupção. Boatos usam interrogação e não recebem
continuações afirmativas, mesmo em muros grandes. Alvo, gênero, partido,
número e identificação do caso permanecem ligados à mensagem. Inscrições
de apoio usam o gerador de slogans, sem acrescentar uma frase temática aleatória.

O projeto não traz slurs prontos. `js/xingamentos_preconceito.js` define uma
lista vazia para cada categoria de `PREJUDICE_TYPES`. O conteúdo entra por
revisão manual, uma entrada por termo:

```js
OFENSAS_POR_PRECONCEITO.racismo.push({id: 'termo-1', m: '...', f: '...'});
```

Também há `registrarOfensaPreconceito(tipo, entrada)` e
`removerOfensaPreconceito(tipo, id)` para cadastro em tempo de execução. `m` é
obrigatório; sem `f`, a forma masculina vale para os dois gêneros. Uma categoria
vazia falha com `sem ofensas cadastradas` em vez de inventar texto.

Com a categoria preenchida, `gerarOfensaPreconceito` e
`gerarOfensaPreconceitoDetalhado` usam os mesmos modelos e intensificadores do
xingamento comum, sem o modelo `predicado`. `graffitiDeOdio` aceita `message`
pronta ou gera o texto pela categoria:

```js
graffitiContent(city, citizen, {prejudiceType: 'racismo', alvo, genero});
```

`graffitiDeOdio` valida `prejudiceType` contra `PREJUDICE_CRIME_TYPES` e devolve
o rótulo do crime. `CityJustice.recordHateGraffiti` registra o caso com
`discriminatoryAct: true`, liga o caso de pichação ao caso de discriminação e
guarda `hateCaseId` na obra. Quando existe uma vítima cidadã, a pichação passa
por `recordPrejudiceAct`, com testemunhas, cooldown ignorado, incidente e
reputação. Sem vítima individual, o caso de discriminação é registrado com
vítima nula. As duas ocorrências recebem evidência `hate-graffiti` com
`artId` e `graffitiCaseId`, e o caso de pichação guarda `details.hateCaseId` e
`details.prejudiceType`.

`defaceArtwork` e as missões de pichação aceitam `mission.prejudiceType`. O
crime de pichação continua separado do crime de discriminação, mas os dois
ficam ligados para investigação, julgamento e pena.

### Peças multi-tile e texto maior

`js/city_graffiti_size.js` mede a superfície e converte o tamanho em orçamento
de texto:

- `graffitiTileSpan(support)` devolve largura, altura e a quantidade de tiles
  em cada eixo.
- `graffitiTextCapacity(support)` devolve quantos caracteres o desenho consegue
  distribuir sem encolher a fonte até ficar ilegível.
- `graffitiTextLimit(support)` devolve o limite persistido da mensagem.
- `graffitiCanvasSize(support)` devolve a resolução da textura.

Uma peça de um tile mantém o comportamento antigo: capacidade 34 e limite 180.
`graffitiContent` cresce com a área: 4x4 usa complexidade `variada` e limite
245; 7x9 usa `complexa`, até três frases e limite 486. Cada frase recebe cenas
do mesmo assunto, nunca palavras soltas, e os temas já usados não se repetem.
`graffitiContent`, `graffitiDeOdio`, `xingamentoGraffiti` e `createArtwork`
aceitam `support`; sem ele, o texto e o limite continuam iguais aos anteriores.
`xingamentoGraffiti` também aceita `support` para acrescentar até três
predicados curados em muros grandes, sem mudar a concordância.

`nearbyGraffitiSurfaces` monta retângulos de piso a partir de cada canto de
quadra pavimentada. Ofertas padrão: 1x1, 2x2, 3x3, 4x4, 5x5, 6x6, 7x9, 9x7,
7x7, 8x8, 9x9 e o retângulo máximo do lote. `graffitiSurfaceExists` valida
todos os tiles cobertos, então um buraco na calçada invalida o mural inteiro.
Muros continuam crescendo em faixas horizontais de até 12 tiles; fachadas
superiores também empilham andares sólidos consecutivos. O canvas acompanha a
proporção da peça (128 px por tile, mínimo de 256 px por eixo), então o texto
não estica em faixas compridas nem em murais altos.

## Determinismo

Toda função recebe `random` como parâmetro. A mesma semente produz o mesmo
texto, inclusive depois das variantes, relações e construções. Os testes de
graffiti e de justiça dependem disso.
