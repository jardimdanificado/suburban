# Suburban — simulação autônoma de cidades

Uma cidade procedural sobre o relevo natural, com pessoas, patrimônio, governo, empresas, trabalho, produção de alimentos e famílias. A economia evolui sem comandos do jogador; o painel permite observar as decisões dos cidadãos.

```sh
python3 scripts/serve.py
```

**Modo prefeito:** escolha **Jogar como prefeito** no menu principal ou em **Ferramentas**. Assuma o partido governante, nomeie secretários, emita decretos, proponha leis, contraia obras, acessos, ampliações e serviços, abra empresas e andares municipais, planeje habitação e pavimentação, conserve vias e imóveis, opere programas sociais e faça campanha, e decida sanções e vetos. Cidadãos executam o trabalho real; se outro partido assumir a prefeitura, a campanha termina. Veja o [guia do modo prefeito](docs/modo-prefeito.md).

**Modo de sobrevivência:** escolha **Jogar como personagem** no menu principal ou em **Ferramentas** durante a simulação. Controle um adulto com WASD/setas ou clique no chão. Shift corre; E interage com o que está ao alcance; I abre a mochila. Portas, coleta e serviços exigem presença no mundo. O HUD deixa o cenário visível e mantém necessidades, descanso e família acessíveis. Apenas uma pessoa fica sob controle; voltar à simulação devolve sua autonomia. Veja o [guia de sobrevivência](docs/modo-sobrevivencia.md).

**Cabelos e barbearia:** em **G · Vida e gestão → Cabelos**, escolha entre 12 cortes cotidianos, dos anos 80 e com referências latinas e caribenhas. Confira a prévia, o preço e a cor antes de ir à barbearia. O atendimento exige cadeira e profissional presente, das 8h às 17h; corte e tintura ficam salvos ao concluir. Cidadãos autônomos também podem visitar o salão. A [galeria de cabelos](tests/hair_preview.html) permite comparar os cortes, cores, chapéus e todas as poses.

Abra `http://127.0.0.1:8000`. O servidor impede o cache de código da página e do worker. Arraste o mapa para mover a câmera e use a roda para aproximar. Segure o botão do meio e arraste para girar o mundo, tanto na simulação quanto no modo jogo. A barra superior abre janelas e controla pausa, velocidade e visualização. O minimapa e o botão de centralizar ajudam a navegar pelo terreno. Espaço pausa; +/− altera a velocidade; F3 alterna 2D/3D. Um segundo simulado representa quatro minutos da cidade.

Na **câmera livre**, segure **WASD** para voar na direção da visão, **E/Q** para subir e descer, **Shift** para acelerar e **Caps Lock** para alternar entre velocidade lenta e normal. **Espaço** pausa ou retoma o tempo. Arraste com o botão do meio para olhar ao redor; a roda ajusta o campo de visão. No mobile, os controles de movimento aparecem ao entrar na câmera livre; segure os botões da janela de controles para mover e solte para parar; toque em **Devagar** para alternar a velocidade e arraste na cena para girar a câmera. Pressione **Esc** para sair.

A **Busca geral**, na lupa da barra superior ou em **Ctrl+K** (⌘K no macOS), reúne pessoas, prédios, empresas, produtos, roupas, móveis, cômodos, veículos, terrenos, obras, plantas, partidos, publicações, eventos retidos e destinos da interface. Digite nomes, tipos ou IDs, com ou sem acentos, e combine palavras. Use o filtro para escolher o tipo de registro; ↑/↓ selecionam, Enter abre e Esc fecha. Selecionar uma pessoa ou imóvel abre sua ficha e centraliza o mapa; selecionar uma janela aberta a traz para frente. A busca é uma janela do gerenciador: arraste o título para mover, use o canto inferior direito para redimensionar e os controles do título para fixar, recolher ou maximizar. A posição e o tamanho são lembrados ao reabrir. O índice é atualizado ao abrir a busca.

## Madeira, artesanato e publicações

Moradores filiados usam a cor de fundo da bandeira do partido; independentes ficam em cinza claro, inclusive no minimapa. A cor acompanha filiações e desfiliações.

Na silvicultura, trabalhadores vão até árvores maduras, cortam, replantam com sementes transportadas e levam a madeira ao depósito. Madeira e fibras abastecem cestas e carrinhos; serrarias beneficiam tábuas e prensas transformam 3 madeiras em 12 folhas de papel. A papelaria consome uma folha por página: panfletos têm uma página e livros podem ser configurados entre 2 e 32 páginas (padrão: 5).

Cada página guarda dois registros. A janela **Livros e panfletos** permite consultar o acervo, escrever informações, relatos, propaganda, anúncios e mentiras. O inspetor de eventos oferece transcrição para um exemplar pertencente a um morador. Escritos ocupam espaço sem apagar registros anteriores e continuam consultáveis após o descarte do evento no histórico geral. Os exemplares passam aos herdeiros ou ao arquivo municipal.

A leitura considera a proximidade física do exemplar. Propaganda pode apresentar propostas eleitorais, mentiras podem enganar conforme o senso crítico e anúncios dão uma pequena preferência ao estabelecimento. Escrita e circulação automáticas têm limites por hora; o acervo usa índices por proprietário e evento.

Em **Arte urbana → Anúncios comerciais**, empresas contratam cartazes, faixas e pichações publicitárias para fachadas, paredes, chão pavimentado, bancos, placas e arrimos. O botão **Anunciar pela cidade** na ficha da empresa abre o formulário. A região da instalação pode ficar perto da empresa ou ao redor de outro prédio da cidade; campanhas automáticas também alternam regiões. A composição preserva logo, empresa, texto e vendedor, também nos panfletos. Cartazes e anúncios também podem ocupar paredes e fachadas de andares superiores, sem cobrir janelas ou sacadas. O formulário permite escolher o andar; cartazes eleitorais também aproveitam essas paredes. O instalador percorre uma rota real até a base, escala para instalar e desce depois, sujeito ao risco de queda já existente. A autorização considera os proprietários das unidades cobertas naquele andar; material, trabalho e autorização usam dinheiro reservado. O proprietário recebe uma vez na conclusão, com divisão entre coproprietários; superfícies públicas remuneram o tesouro. A autorização comercial não gera crime nem autoriza vandalismo posterior. Anúncios duram sete dias; empresas também contratam instalações automaticamente, com limites de gasto e quantidade.

As contratações automáticas são revistas a cada meia hora, das 8h às 17h30, com até oito empresas por revisão e prioridade para papel colado nas paredes. Cada empresa pode contratar novamente após seis horas, até seis anúncios vivos por empresa e 64 anúncios instalados ou em instalação na cidade. A demanda comercial pede até duas folhas por empresa e também orienta as papelarias. Contratos pendentes descontam suas folhas do estoque disponível. Sem panfletos livres, empresas com recursos podem importar até três folhas por pedido: pagam a compra e os dois fretes, aguardam a chegada ao depósito e a entrega ao imóvel, e só então contratam a instalação. O custo considera os dois trajetos; há no máximo um pedido de importação por empresa por dia.

Durante a campanha eleitoral, cartazes recebem prioridade sobre a panfletagem, sem teto diário de instalações. Das 7h às 21h45, a cada 15 minutos, a campanha preenche as vagas das equipes de colagem: o limite simultâneo por candidato é a população adulta dividida pelo número de candidatos e por quatro, arredondada para cima, com mínimo de duas equipes. Cada instalação exige trabalhador disponível, folha real, recursos e parede livre. A demanda das gráficas acompanha essa capacidade; sedes compram material para uma hora de contratações e descontam entregas pendentes. Novas compras preservam o dinheiro comprometido com contratos existentes. A autorização considera os donos dos cômodos cobertos pela parede, incluindo empresas privadas, e o pagamento ocorre ao concluir a colagem. Trocas de proprietário invalidam o contrato; instalações interrompidas podem ser tentadas novamente após 15 minutos.

Cada empresa recebe sete uniformes físicos ao iniciar, registrados no estoque inicial. A entrega usa essas peças; reposições continuam dependendo da produção e do transporte. Quem já recebeu o uniforme o veste automaticamente das 8h às 17h, independentemente da atividade, incluindo pausas, cuidados familiares e deslocamentos; fora dessa jornada, volta à roupa pessoal. Proprietários usam o uniforme da primeira empresa própria ativa durante a mesma jornada. Demissão, abandono e troca de emprego devolvem os uniformes à empresa com o desgaste existente. Óbito não devolve uniformes. O enxoval não se repete ao reabrir a empresa ou carregar a cidade.

Camisetas, camisas, camisas sociais, camisas estampadas, regatas, calças e calças sociais usam malhas próprias, com folga, aberturas e acabamentos. A modelagem acompanha as poses, o peso e a altura; peças superiores se encontram na cintura de calças e saias. A galeria `tests/clothing_fit_preview.html`, aberta pelo servidor habitual, compara as peças e combinações com o corpo sem roupa e permite mudar pose, quadro, peso, altura, cores e ângulo. O ajuste é geométrico, sem simulação física de tecido; contatos entre mãos, tronco e roupa em poses muito dobradas ainda podem atravessar a malha.

As novas estampas usam 240 layouts em sete famílias: localizadas, faixas, barras e molduras, geométricas, estampas corridas, combinações de frente e costas e fotografias. São 216 composições de símbolos e 24 composições fotográficas. O catálogo `js/city_clothing_layouts.js` separa posição, desenho e paleta; confecções e lojas sorteiam as composições de símbolos nas novas linhas. `makeClothingPattern(city,{layoutId:'peito-e-costas-maxi'})` permite escolher uma composição. Frente, costas e mangas recebem áreas próprias de textura, com posição mantida nas poses e variações de corpo; padrões antigos conservam a projeção anterior. A galeria `tests/clothing_layouts_preview.html` compara os layouts no corpo e em painéis planos, com páginas de 24 e controles de família, peça, símbolo, fotografia, paleta, peso, pose e ângulo.

Para criar camisetas fotográficas, enquadre o cenário na vista 3D e abra **Estoque** de uma confecção ou loja de roupas. Os botões **Fotografar vista · frente** e **Fotografar vista · costas** criam uma linha com a foto real do cenário preparado, em PNG de 256 × 192, com lugar e horário do jogo. A imagem fica conservada nas peças e nos saves; a tiragem segue a produção normal, com insumos e encomendas existentes. O álbum mantém as últimas 24 fotos, e peças anteriores conservam suas próprias imagens. As encomendas partidárias de camisas durante a campanha usam retratos dos candidatos efetivamente inscritos, com nome e número; aparência e candidatura ficam registradas na fabricação. A galeria oferece dois cenários e uma candidatura de demonstração para comparar as 24 disposições fotográficas.

## Avaliação do governo e abastecimento da iluminação

Em **Governo → Eleições → Avaliação**, **a nota começa em 50 pontos, a referência neutra**. Condições boas acrescentam pontos e condições ruins descontam. A evolução desde a posse tem maior peso que as condições atuais: felicidade, alimentação, moradia, ocupação, saúde, água, higiene e descanso são comparados ao início da gestão (efeito conjunto entre −25 e +40 pontos; quedas usam 45% do peso normal). A promessa rende até 12 pontos pelo avanço, 16 pelo cumprimento, até 14 pela rapidez e até 20 por superação. Bônus de conclusão exigem avanço real da gestão; metas herdadas já atendidas não dão esse crédito. Recuos e perda da meta retiram bônus. A cobrança de pendências cresce com o tempo e a ambição da proposta. Corrupção comprovada e vetos também descontam pontos. O relatório mostra pontos, condições usadas, horário do cálculo e os maiores descontos, incluindo o ajuste final ao intervalo de 0 a 100.

Partidos têm nomes de duas ou três palavras, combinando organizações e termos compatíveis com sua ideologia. Uma palavra do `vocabulario.js` aparece com chance de 8% nos nomes comuns; em dissidências, ela entra no meio ou no fim do nome-base do partido de origem, e também é usada para diferenciar colisões de sigla. Nomes e siglas evitam duplicatas; o sorteio usa a semente da cidade. Partidos sem filiados vivos são liquidados automaticamente, saem da disputa e liberam uma vaga no limite. Os registros e nomes permanecem no histórico. Quatro partidos existem na fundação, com limite inicial de oito registros ativos; vagas abertas não são preenchidas automaticamente por siglas vazias. Novos partidos exigem dois amigos adultos com ideias próximas e sem representação, seguidos de consulta popular após um dia. São necessários maioria dos votos válidos e quórum de 25% dos adultos. Fundadores, origem, votos e motivos ficam em Governo → Eleições → Partidos.

As candidaturas próprias a prefeito ficam com os partidos que têm mais vereadores, até o limite eleitoral vigente. Partidos fora dessas vagas podem negociar uma coligação com indicação de vice-prefeito ou declarar apoio a uma chapa; a convenção e o número de vereadores aparecem no resultado eleitoral.

O diretório de partidos registra a relação entre cada par. Coligações e apoios eleitorais melhoram a relação; competição e divergências em votações da Câmara a desgastam. Um partido que passe duas eleições legislativas seguidas sem cadeira entra em risco. Durante o prazo de negociação, pode fundir-se com um partido de relação favorável e popularidade próxima; a sigla resultante recebe nome com palavras dos dois partidos, orientação e reputação médias, além dos filiados e históricos de ambos. Sem acordo ou representação no prazo, o partido é liquidado.

A iluminação demanda uma unidade de óleo por poste a cada noite de doze horas. O planejamento inclui reserva, carga inicial e obras próximas da conclusão. Essa necessidade alimenta a demanda por girassol, moinhos e o preço do óleo. A prefeitura pode contratar a etapa ausente com prioridade de obra e transporte, respeitando a reserva de subsistência e sem duplicar projetos pendentes. **Produção → Iluminação** mostra as metas e o gargalo da cadeia.

## Terrenos e orientação dos prédios

Terrenos e novas construções exigem pelo menos **4 células de área no chão**, inclusive pequenos empreendimentos: 2×2, 4×1 e 1×4 são válidos; andares não substituem essa área mínima. Materiais e orçamento acompanham as dimensões reais.

A orientação é sorteada entre 0°, 90°, 180° e 270° na criação da obra e preservada até a conclusão. Entradas sem acesso são descartadas em favor de outra orientação viável. Portas, fachadas, telhados e escadas acompanham a orientação, mantendo os cômodos no terreno e os caminhos alinhados à entrada. O inspetor mostra a direção da fachada.

## Acompanhar a cidade

- **Cidade:** indicadores de população, emprego, moradia, vínculos e alertas de necessidades.
- **Governo:** prefeito, tesouro separado, imóveis públicos, emissão monetária, inflação, movimentações e geração de terreno.
- **Corrupção:** central com casos descobertos e visão de todos os crimes da simulação. Cada caso abre uma janela com participantes, método, contrato, pagamentos, destino líquido por conta, comprovantes e andamento da investigação. Consultar crimes secretos não informa a população. O valor inicial não é contado novamente nos repasses.
- A prefeitura exibe no telhado a bandeira do partido do prefeito em exercício, atualizada nas posses e substituições, nas vistas 2D e 3D.
- **Pessoas:** lista pesquisável e fichas com necessidades, habilidades, trabalho, parentesco, vínculos, patrimônio e movimentações financeiras.
- **Terrenos:** cadastro de lotes, proprietários, preços, obras, pedras entregues e progresso de construção.
- **Imóveis:** operação, finanças, estoque, equipe e ficha individual de cada célula 1x1x1, com dono, ocupante, preço, aluguel e atrasos.
- **Empresas:** diretório das empresas privadas e municipais e acesso às respectivas fichas.
- **Produção:** produção, consumo e estoque por alimento, cultivos, movimentações de mercadorias e oportunidades de investimento.
- **Transportes:** cargas, origem/destino, situação, transportador, mercadoria e frete.
- **Saneamento:** banheiros, acesso, limpeza, contratos de faxina, lixo e registros de morte.
- **Histórico:** busca, filtros por assunto e pessoa, congelamento, carregamento de mais registros e exportação JSON dos resultados filtrados.

A interface usa uma **área de trabalho com janelas independentes**, seguindo o funcionamento do OpenTTD. A barra de ícones no topo abre os diretórios e ferramentas; passe o cursor para ver o nome. Em telas estreitas, o último botão abre a lista completa de ferramentas. A barra inferior mostra data, população e tesouro.

Arraste a **barra de título** para mover uma janela e o **canto inferior direito** para redimensionar. As bordas encaixam nas outras janelas e nos limites da tela. A janela clicada vem para frente. Cada janela mantém busca, filtros, abas e rolagem próprios. Abrir um cidadão ou prédio cria uma ficha separada e mantém o diretório aberto; reabrir o mesmo registro traz sua janela existente para frente.

Os controles da barra permitem **fechar**, **fixar**, **recolher** e **maximizar/restaurar**. Um duplo clique no título recolhe ou restaura. **Delete** fecha as janelas não fixadas; **Shift+Delete**, todas; **Esc**, a janela não fixada mais recente; **Tab/Shift+Tab** alterna o foco. O menu de janelas também organiza em cascata. Posições e tamanhos são lembrados ao reabrir durante a sessão.

Opções e editor usam o mesmo sistema de janelas móveis. O **minimapa** exibe terreno, prédios e pessoas; clicar nele centraliza a câmera. **C** abre o panorama da cidade; **/** foca a busca da janela ativa. A roda, o arrasto do conteúdo e a barra de rolagem percorrem apenas a janela sob o cursor. **Page Up/Down**, **Home/End** percorrem a janela ativa. A planta de cada prédio permite selecionar andares e cômodos: **Q** quarto, **B** banheiro, **E** espaço empresarial e **::** circulação comum. O histórico mantém filtros, congelamento e exportação JSON.

## Governo e propriedade

O prefeito é um cidadão, escolhido inicialmente pela habilidade de administração pública entre os moradores que não são investidores. Ele tem rotina, conta pessoal, salário, necessidades e vínculos; seu dinheiro é separado do caixa municipal. A saída do prefeito provoca a escolha de outro morador. A prefeitura autoriza vendas de instalações e financia serviços públicos; suas decisões ficam no histórico.

O mapa começa com **prefeitura, construtora municipal, pedreira municipal e casa da moeda**. A prefeitura conserva seus imóveis comuns à venda e não cobra aluguel; as moradias populares municipais são destinadas à ocupação social gratuita. Construtora e pedreira operam com contas próprias, funcionários e capital público, sem proprietários privilegiados. Moradores começam sem casa e usam os serviços de emergência enquanto a construtora ergue moradias para venda ou aluguel em sua própria conta. O município também pode contratar instalações essenciais quando os moradores ainda não conseguem financiá-las; essas empresas continuam públicas e não pertencem ao prefeito.

A prefeitura cadastra terrenos acessíveis de tamanhos variados (como 3x3, 3x5, 4x4, 5x5 e 6x4), sempre em um único nível, sem rampas na área do lote e sem alterar as alturas naturais. Vende os terrenos a cidadãos ou construtoras, e o dinheiro passa ao tesouro. Proprietários podem usar ou revender seus terrenos. As construtoras compram lotes, erguem residenciais para vender seus espaços e recebem pelo trabalho contratado. Os investidores individuais priorizam instalações para seus próprios negócios e compram moradias para morar ou alugar.

Uma obra precisa de **duas pedras por célula 1x1x1**, entregues no canteiro, e três unidades de trabalho por célula. A pedreira extrai pedras de uma reserva mineral finita, com trabalho humano; não há compra externa de pedras. O contrato da construtora fica reservado até a conclusão. Construir não cria um edifício pronto nem cobra materiais inexistentes. A geração inicial e o editor do framework usam uma exceção explícita de cenário.

Construtoras também oferecem **serviços contratados**, com preço por célula e pagamento reservado até a entrega. Empreendedores podem definir a largura, profundidade e quantidade de andares do empreendimento dentro do lote e escolher uma construtora. O cliente paga os materiais e fretes; a construtora emprega seus funcionários e recebe pelo serviço concluído.

O prefeito contrata **estradas e ampliação da prefeitura** com o tesouro, separado de seu dinheiro pessoal. Estradas exigem uma pedra e duas unidades de trabalho por tile novo, preservam a altura original e respeitam terrenos cadastrados. Novos empreendimentos deixam de ganhar estradas prontas: a ligação por terra continua disponível, e o município contrata a pavimentação. A ampliação adiciona pavimentos e espaços ao mesmo edifício, preservando os contratos e estoques existentes. A carga administrativa (população e empresas) gera a demanda por ampliar a prefeitura. Caminhos da geração inicial continuam sendo infraestrutura de partida.

**Ar livre** ocupa somente o nível do solo, acompanhando cada trecho do terreno, sem paredes, telhado, laje ou pavimentos. Fazendas exigem apenas o terreno para sua instalação, sem pedras ou trabalho de edificação; sementes e salários continuam sendo despesas de operação.
Cada unidade negociável é uma célula de **1×1×1 na fachada**; o miolo dos pavimentos é circulação comum e não pode ser vendido nem alugado. Moradias agrupam unidades contíguas, normalmente **quarto e banheiro**, e empresas utilizam várias unidades, incluindo seu banheiro de funcionários.

O preço inicial residencial é **R$ 1.200 por cômodo**, com aluguel diário de **R$ 3,50 por cômodo**: uma casa de quarto e banheiro custa R$ 2.400 ou R$ 7 por dia. Compra, aluguel e despesas de sobrevivência disputam o dinheiro real dos cidadãos. Eles preferem moradias completas quando conseguem pagá-las. Casais e filhos compartilham a casa; o contrato cobra todos os cômodos, sem multiplicar a diária por morador. Morar em unidades próprias dispensa o aluguel dessas unidades.

Moradias populares municipais são ocupadas gratuitamente por famílias sem teto, com propriedade pública preservada. Os demais imóveis municipais podem ser vendidos; a prefeitura não cobra aluguel. Proprietários privados podem alugar ou revender; construtoras preferem vender, mas podem colocar casas não vendidas para alugar após um dia. A venda de uma unidade ocupada preserva o inquilino. A primeira diária é paga na contratação; três dias sem pagamento encerram o contrato e deixam a família sem moradia. Pessoas sem casa continuam procurando emprego, comida e abrigo, com descanso menos eficaz ao dormir na rua.

## População, moeda e inflação

Os **256 moradores começam com saldo zero**. O banco municipal já existe na fundação: pessoas com renda podem pedir crédito; famílias sem recursos recebem benefícios sujeitos ao orçamento público. Não há classe de ricos nem promoção automática a investidor. Qualquer adulto, exceto o prefeito em exercício, pode abrir uma empresa se tiver dinheiro para terreno, materiais, construção, operação e uma reserva pessoal. As diferenças de patrimônio surgem das transações e do trabalho.

A prefeitura começa com uma reserva de **96 refeições por morador** no estoque de pão, para sustentar a população enquanto lavouras são abertas, plantadas e colhidas. Toda refeição recupera a necessidade de alimentação; pratos melhores acrescentam recuperação e satisfação.

A emissão inicial de cenário é **R$ 320.000**, registrada pela casa da moeda e distribuída entre o tesouro e as contas das instalações municipais, sem doação inicial aos cidadãos. A construtora recebe R$ 20.000, a pedreira R$ 5.000 e o banco R$ 20.000 para iniciar a cadeia de obras. Essas contas não são patrimônio pessoal de nenhum morador. Comprar uma empresa municipal em operação exige pagar pelos espaços, terreno, caixa e estoque, além de reservar o capital de operação.

Depois da fundação, a **casa da moeda precisa de funcionário presente e trabalhando entre 08h e 17h**. Cada minuto de trabalho pode emitir R$ 2 para o tesouro, sujeito à política monetária e à cota inicial de R$ 800 por dia. O modo automático suspende emissões enquanto o tesouro tem pelo menos R$ 20.000 ou a inflação diária supera 0,1%. O funcionário recebe salário da conta da casa da moeda; a emissão não entra em sua conta pessoal. Sem trabalhador ou sem casa da moeda não há emissão. Impostos, salários, vendas e orçamentos municipais apenas transferem dinheiro existente.

A inflação usa um modelo monetário simplificado: a razão entre a emissão líquida (total emitido menos moeda retirada) e a emissão inicial define o índice de preços de referência; a cada dia os preços percorrem 35% da diferença até esse índice. Esse modelo representa a diluição monetária, sem tentar reproduzir toda a formação de preços de uma economia real. Alimentos, sementes, pedras, serviços, fretes, novos contratos, terrenos, imóveis e aluguéis acompanham o índice. Salários são reajustados com arredondamento em centavos. Saldos bancários, pagamentos em caução, contratos de frete/construção já reservados e atrasos de aluguel mantêm seu valor nominal. O painel **Governo**, inclusive a aba **Tesouro**, mostra emissão diária, total e inflação diária/acumulada.

Os preços iniciais dos espaços comerciais ficam entre **R$ 500 e R$ 600 por célula**, além do terreno a R$ 25 por tile. Uma moradia completa continua custando R$ 2.400, acima do saldo inicial de um cidadão. Pedra custa R$ 150 por unidade, o serviço de construção R$ 100 por célula e a pavimentação R$ 50 por tile, com materiais e frete pagos à parte. Abrir uma fazenda ao ar livre requer o terreno e o capital de operação; dispensa a construção do edifício.

Cada pessoa traz três refeições de provisão, separadas dos estoques das empresas. A prefeitura mantém uma reserva alimentar finita para a implantação da cadeia local. Desemprego, falta de alimentos, empresas sem recursos e inadimplência continuam possíveis. Emissão monetária não cria alimentos, pedras, moradias ou mão de obra.

## Empresas, contratação e aprendizado

Mercados, hortifrutis, padarias, fazendas e serviços surgem conforme a demanda e o capital disponível. Moradores escolhem investimentos automaticamente; não é necessário clicar para fundar uma empresa. O empresário compra instalações ou contrata uma obra, capitaliza a conta da empresa e contrata trabalhadores. Quando uma fazenda já tem o próprio dono trabalhando, sua mão de obra contratada pode atender serviços ainda sem funcionários. Caixa empresarial, dinheiro do dono e patrimônio são separados. Aportes e distribuição de lucros usam transferências reais.

Empresariais também recebem mercados, hortifrutis, restaurantes, padarias, lojas e oficinas de mobilidade, locadoras, escolas e outros serviços. Cada empresa ocupa um andar inteiro, com estoque, equipe, conta e capital de operação próprios. Os menus de aluguel privado e instalação municipal oferecem as atividades compatíveis. Agricultores de culturas sem árvores preferem andares agrícolas disponíveis, inclusive sob planos urbanos dispersos; podem financiar apenas o primeiro aluguel e o capital inicial antes de contratar uma nova construção. Andares próprios têm prioridade, e pomares continuam ao ar livre.

A contratação combina habilidade profissional (75% da pontuação), confiança (15%) e afeto (10%) na relação com o dono. Pessoas ganham habilidades praticando sua profissão ou outras atividades: agricultura, panificação, comércio, gestão, administração pública, saúde, manutenção, comunicação e cuidados. Conversas e cuidados com filhos também ensinam. A habilidade melhora a produtividade agrícola e da padaria e influencia a remuneração.

As rotinas de trabalho acontecem entre 08:00 e 17:00, com salários pelo trabalho efetivo e imposto de 10%. Proprietários que administram a própria empresa não recebem salário dela; podem receber lucros. Fazendas em crescimento e padarias sem matéria-prima não geram salários ou produção fictícios enquanto aguardam. Os serviços públicos recebem orçamento autorizado pelo prefeito.

O tesouro repõe o caixa operacional de empresas e serviços municipais a cada hora para manter até dois dias de salários das vagas aprovadas, priorizando atividades essenciais e sem ultrapassar a reserva social protegida. Isso inclui delegacias e demais estatais municipais.

## Alimentos com origem e demanda

As fazendas podem cultivar **maçã, goiaba, trigo, milho, mandioca, cebola, feijão e coentro**. Cada fazenda se especializa num cultivo e opera dois talhões. Plantar consome sementes compradas; colher exige tanto crescimento (80–200 minutos, conforme o cultivo) quanto 120 unidades de trabalho. Cada colheita produz 12 unidades, e a habilidade agrícola acelera o trabalho.

As padarias consomem **duas unidades de trigo para produzir três de pão**, após acumular trabalho de panificação. Mercados e hortifrutis compram produtos das fazendas; mercados também podem comprar pão das padarias. As lojas vendem refeições com três unidades de alimento. Compras, produção, transformação e consumo alteram estoques reais e têm registros de origem e destino. Não há reposição de comida de um fornecedor externo nem geração de alimentos pelo simples trabalho no mercado.

Durante o dia, comerciantes também podem abrir feiras temporárias em pontos movimentados. Cada banca separa uma parte do estoque real da loja; moradores podem comprar refeições ou produtos ali, pagando à empresa responsável. O que vende na feira sai do estoque da loja e entra no histórico de vendas. Banca e placa de anúncio têm visuais separados.

As demandas combinam ausência de um tipo de comércio, população, capacidade estimada, estoques e pedidos de insumos. Uma padaria sem trigo aumenta a pressão por fazendas de trigo; lojas sem frutas e legumes geram oportunidades para os cultivos correspondentes. Demanda maior aumenta a prioridade de investimento, com variação individual nas escolhas. Capital disponível, mão de obra e um lote acessível também limitam novas empresas. Sementes ainda são compradas da economia externa, mediante pagamento e respeitando a capacidade do inventário. Pedras vêm das pedreiras locais ou do processamento de lixo. Comida vem da reserva inicial ou da cadeia agrícola local.

## Inventários, fretes e reserva pública

Todos os prédios, inclusive residenciais, têm inventário com capacidade finita. Prefeitura: pelo menos 6.000 itens, ampliados para comportar a reserva alimentar inicial mais 256 itens (18.688 itens com 256 habitantes); demais instalações: capacidade proporcional às células, com mínimo de 160 e fator maior nas pedreiras. Cada canteiro tem seu próprio estoque. Sementes também ocupam espaço. Colheitas, extração e panificação param quando não há capacidade, preservando os materiais existentes.

As compras internas reservam espaço no destino e dinheiro em uma conta de frete. A carga sai do estoque de origem e fica identificada como mercadoria reservada, com posição física. Um cidadão percorre o caminho até a carga e depois até o destino. Só a chegada acrescenta itens ao inventário de destino e libera o pagamento ao fornecedor. Interrupções preservam a posição da carga; cancelamentos devolvem dinheiro e mercadoria, liberando a capacidade. Se não houver espaço para recuperar materiais de uma instalação demolida, a perda fica contabilizada explicitamente.

Transportadoras contratam funcionários conforme habilidades e vínculos, pagam salários durante os trajetos e recebem pelo frete entregue. A habilidade de logística aumenta com a prática. Antes de haver transportadora, ou quando conseguem pagar os produtos mas não o frete, os próprios empreendedores podem carregar compras. São viagens a pé de até 24 itens; cestas, carrinhos e bicicletas de carga ampliam a capacidade. Pedras também precisam viajar da pedreira ao canteiro.

A prefeitura começa com **18.432 unidades de pão** para os 256 habitantes: 6.144 refeições gratuitas, equivalentes a 24 refeições por pessoa. O estoque diminui a cada atendimento e não se repõe automaticamente. Ela também oferece água, higiene, descanso e atendimento básico provisórios até surgirem instalações especializadas. A comida das empresas não é gerada por reposição automática.

Preços, tempos e receitas são regras simplificadas de jogo, não uma representação dos custos agrícolas reais.

## Alimentação no trabalho

Empresas com funcionários compram comida de mercados, hortifrutis ou padarias e recebem os itens por frete. Enquanto não há comércio privado, também podem comprar parte da reserva pública inicial. Os alimentos ficam na sede ou no canteiro, dentro da capacidade do inventário; insumos como trigo, pedras e sementes não contam como refeição pronta.

O funcionário prefere o refeitório da empresa. Uma refeição consome três itens reais e recupera sua alimentação durante uma pausa de até 15 minutos, sem cobrar sua conta pessoal. Depois ele retoma o trabalho ou trajeto. Canteiros recebem refeições custeadas pela construtora, separadamente dos materiais que o cliente paga. Ao encerrar uma obra, os fretes de refeições ainda pendentes são cancelados e o empregador recebe o estorno.

Se não houver refeição acessível na empresa, o empregado vai a um estabelecimento e a empresa lhe paga um **vale-alimentação de no mínimo R$ 30,00 ou seis vezes o preço da refeição**, o que for maior. O valor sai do caixa do empregador e entra na conta do trabalhador; a mesma necessidade de comer não pode gerar vários vales. A diferença torna o refeitório abastecido muito mais barato que pagar vales. Sem caixa suficiente, o empregador não pode emitir dinheiro para o benefício.

A ficha **Equipe** mostra refeições fornecidas, compras para alimentação e vales pagos; a ficha do cidadão mostra o benefício recebido no dia. A arbitragem das necessidades atende à urgência de cada pessoa; refeições continuam possíveis mesmo com saúde ou outras necessidades críticas. Atividades sem progresso são canceladas para a pessoa reorganizar a rotina.

## Banheiros, limpeza e reciclagem

Toda empresa fornece banheiro para funcionários e proprietários. Banheiros residenciais atendem moradores e amigos muito próximos (afeto de pelo menos 65 e confiança de pelo menos 50). Banheiros públicos gratuitos são livres, mesmo imundos. Banheiros pagos cobram **R$ 1,50 por uso**, exigindo recursos do usuário.

Cada visita reduz a limpeza em seis pontos e gera uma unidade de lixo físico. Um banheiro praticamente perfeito dá bônus de humor; sujeira causa infelicidade e, quando extrema, prejudica higiene e saúde. Cada visita produz resíduos e cobra somente uma vez, mesmo durando vários minutos.

Pessoas, animais e veículos acumulam areia, terra, barro, tinta, sangue e fezes ao tocar esses materiais. A sujeira aparece em manchas no corpo ou na estrutura e fica salva, inclusive fora da câmera. As rodas espalham o material encontrado no chão em todas as direções, sujando pessoas, animais, outros veículos, bancos, objetos soltos e fachadas próximos; paredes, interiores e diferenças de altura bloqueiam a exposição. Piso pavimentado limpo não gera sujeira. A carga nas rodas dura um trecho curto após sair da fonte, e a água remove a sujeira e recebe os resíduos da lavagem. A faxina da frente do imóvel também remove as manchas da fachada.

Empresas de faxina atendem moradores, empresas e prefeitura. Cada serviço reserva R$ 1,80 até um trabalhador chegar e executar a limpeza. Banheiros pagos podem contratar a cada três horas; privados, a cada dia; gratuitos, **somente após uma semana** desde a última limpeza. Sem prestadora, uma equipe municipal pode executar a faxina semanal gratuita. Sem dinheiro ou mão de obra disponível, a limpeza aguarda.

Coletoras retiram lotes de lixo por transporte físico, cobrando pelo serviço. Moradias cobram a coleta do proprietário, empresas do próprio caixa e banheiros públicos do tesouro. Recicladoras compram o lixo coletado e transformam **duas unidades de lixo em uma pedra**, com trabalho e habilidade. Lixo além da capacidade fica espalhado no prédio e continua contabilizado até haver espaço e coleta. A demanda por esses serviços atrai novos empresários.

## Sobrevivência e morte

Falta prolongada de comida (12 horas a zero), água (seis horas a zero) ou saúde (duas horas a zero) provoca morte. Também há morte por velhice. O histórico registra nome, idade, momento e causa uma única vez. Mortes encerram atividades e empregos, preservam cargas em trânsito e transferem dinheiro e patrimônio a herdeiros adultos ou ao município; o prefeito é substituído quando necessário.

## Relevo e sementes

Sem parâmetro na URL, a partida começa em arquipélago com cidade inicial em crescimento; a semente continua sorteada a cada carregamento. **Governo → Geração de terreno** permite trocar paisagem e cidade inicial, repetir uma semente ou gerar outra cidade. Gerar terreno reinicia a partida.

```text
http://localhost:8000/?seed=47622&terrain=archipelago
http://localhost:8000/?seed=1337&terrain=highlands
```

`terrain` aceita `archipelago`, `continent` e `highlands`; sementes vão de 1 a 2147483647. Lotes e ruas respeitam água, relevo e vizinhos. Fundações com apoios e degraus acomodam inclinações suaves sem terraplanagem. Fazendas procuram terreno fértil. Lotes isolados ou íngremes são recusados. Novas instalações seguem as mesmas regras dos prédios iniciais. O editor manual continua disponível como ferramenta do framework.

## Relações e famílias

Pessoas próximas conversam por 4–8 minutos, com intervalo mínimo de 30 minutos. Cada uma sente afeto, confiança, respeito, atração, ressentimento e receio de forma independente. Os vínculos incluem conhecidos, amizades, grandes amizades, confidentes, rivalidades, inimizades e amizades rompidas; o interesse romântico é uma dimensão separada. Família, vizinhança, convivência e trabalho dão contexto aos encontros. Os balões indicam conversas no mapa.

Encontros podem produzir elogios, ofensas, humilhações, pedidos de desculpas, reconciliações, partilha de comida, ajuda financeira, mentoria e competição profissional. Pessoas procuram visitar amigos e companheiros; amigos de confiança podem acolher alguém sem moradia. Pagamento e falta de salário afetam a relação com o empregador. Opiniões pessoais também participam de contratações, escolhas de fornecedores, acesso a espaços privados, voto e crédito, junto aos critérios econômicos e à reputação pública.

Cada pessoa mantém até 24 recordações, 24 histórias ouvidas e oito perdas recentes. Memórias significativas têm prioridade de retenção. Fofocas circulam nos encontros, por até seis repasses, com crença influenciada pela fonte, pelo ceticismo e pela opinião anterior. Histórias podem ser inventadas ou distorcidas; testemunhas, pessoas acusadas e quem conhece os fatos podem contestá-las. Uma correção aceita desfaz as alterações da crença e afeta a confiança na fonte. Conhecimento e sentimentos permanecem individuais.

Romances exigem adultos com interesse compatível e sem parentesco próximo. Aproximações e propostas podem ser aceitas ou rejeitadas. Fidelidade e ciúme influenciam envolvimentos fora do compromisso; presenciar ou acreditar em uma traição pode gerar conflitos e separação. A morte de pessoas próximas causa luto temporário; apoio emocional ameniza seus efeitos. Vínculos importantes com falecidos permanecem consultáveis.

Na ficha de uma pessoa, **Família → Vínculos pessoais** mostra as duas perspectivas, com filtros para amizades, conflitos, romance, família, trabalho e ausentes. **Memórias** apresenta recordações, histórias ouvidas, correções e luto, com acesso aos eventos de origem. O sistema usa contatos indexados, encontros locais e limites de memória, sem percorrer todas as combinações de moradores. O desempenho e o equilíbrio dessas novas interações ainda precisam de avaliação em partidas prolongadas.

Casais estáveis que desejam filhos podem planejar uma família após dois dias, com saúde, reservas, moradia e espaço privado disponível. A chegada leva três dias simulados; o limite é de dois filhos por pessoa e o intervalo mínimo entre nascimentos é de cinco dias. A idade avança um ano a cada 12 dias. São tempos acelerados para a simulação.

Crianças recebem nomes naturais, sem IDs, e herdam o sobrenome familiar. Têm parentesco, necessidades e conta, mas compartilham a moradia dos responsáveis. O responsável com mais recursos paga suas despesas; crianças pequenas precisam de cuidados em casa, com alimentos de provisões ou das lojas locais. A partir de seis anos, visitam serviços, ainda sustentadas pelo responsável. Aos 18, deixam a dependência financeira e podem disputar vagas. Crianças não são contratadas nem formam relacionamentos amorosos.

## Código e verificação

- `js/city_simulation.js`: pessoas, necessidades, propriedades, contas e integração.
- `js/city_economy.js`: prefeito, investidores, mercado imobiliário, contratação, habilidades, demandas, produção, comércio e consumo.
- `js/city_housing.js`: moradias, unidades na fachada, contratos familiares e despejos.
- `js/city_life.js`: nomes, recuperação de rotinas, sobrevivência e mortes.
- `js/city_sanitation.js`: acesso a banheiros, faxina contratada, lixo e reciclagem.
- `js/city_inventory.js`: capacidades e reservas de espaço.
- `js/city_logistics.js`: cargas, trajetos, transportadores, pagamentos e cancelamentos.
- `js/city_development.js`: terrenos, projetos sob medida, contratos, estradas e ampliações.
- `js/city_work_meals.js`: compras de comida, refeitórios, refeições no canteiro e vales.
- `js/city_society.js`: vínculos, famílias, crescimento e responsáveis.
- `js/city_relationships.js`: sentimentos individuais, memórias, fofocas, amizades, conflitos, apoio, mentoria e romance.
- `js/city_terrain.js`: implantação, lotes, ruas e navegação A*.
- `js/world_settings.js`: sementes e paisagens.
- `js/city_ui.js`: conteúdo dos diretórios, filtros, panoramas, plantas e fichas.
- `js/city_desktop.js`: área de trabalho, barra de ferramentas, janelas, minimapa e integração.
- `js/window_manager.js`: foco, movimento, encaixe, redimensionamento e estados das janelas.
- `js/tycoon_icons.js`: ícones em pixels desenhados localmente para a barra de ferramentas.
- `js/city_ui_widgets.js`: tabelas, métricas, linhas de dados e barras de necessidades.
- `js/management_ui.js`: janelas em relevo, paleta clara, tipografia proporcional e controles da interface.
- `js/city_renderer_3d.js`: células volumétricas e fundações.

`npm test` verifica os controles originais, preservação do relevo, políticas públicas de venda, propriedade privada, contratação, habilidades, insumos, receitas, estoques, conversas e famílias. Simulações de vários dias verificam que os saldos somados correspondem exatamente à moeda emitida, além da conservação de cada mercadoria: estoque inicial e importações + produção = consumo e transformação + estoques em prédios, obras e fretes + perdas registradas. Os testes antigos de contratos e famílias usam uma cidade desenvolvida como fixture; os novos testes também verificam a evolução desde as quatro instalações iniciais, incluindo emissão por trabalho, limite diário, inflação, preços reajustados e contratos preservados.

A auditoria de necessidades usa o relevo correspondente à seed e acompanha vinte dias por padrão. Para reproduzir o cenário de 512 moradores em 256×256 com a seed `2120920325`, execute `node scripts/needs_audit.mjs 512 20 256 2120920325 highlands`. A saída inclui mortes, necessidades críticas e estado de travessia; qualquer morte por privação faz o comando falhar. `node --test tests/skybridge_survival.test.mjs` verifica interrupções e recuperação de passarelas: o morador conclui a saída pelo prédio antes de retomar sua rotina, e conversas ou embarques não interrompem a travessia. Abrigos de papelão que se tornam bloqueados ou inacessíveis são substituídos por um local alcançável; `node --test tests/homeless_sleep_relocation.test.mjs` verifica essa recuperação.

Nas filas de serviços, vagas livres são reservadas antes do deslocamento até a entrada. Quem já foi admitido deixa de bloquear a próxima senha; pessoas caminhando para um ponto de espera continuam elegíveis para atendimento. A reserva conta na capacidade do cômodo e é liberada quando a atividade é cancelada. `node --test tests/service_queue_capacity.test.mjs` verifica o limite físico das salas e a retirada simultânea de água por 512 moradores antes do prazo de desidratação. A auditoria também informa quantas pessoas aguardam, quantas já têm vaga e a idade da senha mais antiga.

A recuperação de posições inválidas também cobre células de água, além de obstáculos de prédios: um morador fora de um trajeto elevado é recolocado em terra próxima com acesso aos serviços, preservando suas necessidades. `node --test tests/invalid_ground_recovery.test.mjs` reproduz a posição de falha da seed acima e verifica que o morador volta a buscar água e atendimento.

Ainda não há salvamento da cidade, escola ou irrigação. A mobilidade individual usa bicicletas, bicicletas de carga, patinetes e skates, com produção física, proprietários, desgaste e oficinas. Recarregar reinicia a partida. O renderizador 3D carrega Three.js por `esm.sh`.

---

## Framework de base

Base independente para criar experiências sobre o mapa e os renderizadores de Brutopolis. Inclui os modos 3D isométrico e 2D e os componentes visuais NES da interface original: fonte bitmap 8×8, caixas, botões, barra superior, barra inferior e painéis. Não carrega telas ou regras específicas de criaturas, clãs, política ou construção.

## Executar

Sirva esta pasta por HTTP (o navegador não carrega módulos ES diretamente de `file://`):

```sh
cd experience-framework
python3 scripts/serve.py
```

Abra `http://localhost:8000`.

## Criar uma experiência

Edite `app.js`. O arquivo exporta `createEntity`, `destroyEntity`, `update(dt, api)` e `renderUI(ui, api)`. `update` define as regras da experiência; `renderUI` desenha UI própria com os componentes legados.

`update` recebe passos fixos de 1/60 de segundo simulado. A velocidade controla quantos passos acontecem por segundo real, mantendo as regras da experiência independentes do FPS. `api.time`, `api.options` e `api.editor` também estão disponíveis como exports de `app.js`.

```js
export function update(dt, { world, entities, createEntity }) {
  // Regras próprias da sua experiência.
}

createEntity({
  x: 256,
  y: 256,
  properties: {
    render: {
      skin: "Creature_Automaton_U.png",
      color: 0xffe8c547,
      backcolor: 0x00000000,
    },
    // Qualquer dado definido por você pode viver aqui.
    quest: { state: "ready" },
  },
});
```

O formato mínimo que o renderizador consome é `entity.x`, `entity.y` e `entity.properties.render`. O objeto `properties` é apenas um contêiner livre para dados da experiência; o framework não impõe tipos de entidade nem regras para esses dados. `world` fornece mapa procedural, leitura e alteração de tiles e relógio básico.

Controles do starter: os botões alternam entre 3D e 2D; arrastar move a câmera, roda do mouse aproxima/afasta, clique seleciona, espaço pausa e F3 alterna o renderizador. A seleção dispara `experience:select` com a entidade selecionada em `event.detail`.

## Opções e tempo

O botão **OPCOES** ou a tecla **O** abre o painel no estilo da UI antiga. Escape ou **X** fecha. As abas oferecem:

- **GRAFICOS:** resolução interna, distância de renderização, sombras, qualidade das sombras e wireframe.
- **EFEITOS:** profundidade de campo, neblina, mapas normais, reflexos, luz, anisotropia, oclusão, brilho e contraste. Esses ajustes usam os recursos de câmeras em perspectiva do renderizador 3D; o starter continua com câmera isométrica por padrão.
- **TEMPO:** velocidades de 0,5× a 32×, pausa e avanço manual.

Clique no valor de uma opção gráfica para alternar entre os valores disponíveis. As preferências gráficas ficam salvas neste navegador; **PADROES** restaura os valores iniciais. O painel pode ser rolado com o mouse em telas menores.

A barra inferior também oferece pausa, **−**, velocidade atual, **+** e **PASSO**. Espaço pausa/retoma, **−/+** muda a velocidade e **.** avança um passo quando pausado. O relógio, `update` e as animações do mundo acompanham a velocidade; a câmera e a UI continuam responsivas durante a pausa. Em telas estreitas, os controles de tempo ocupam uma segunda linha.

Pela API, use `api.time.setSpeed(4)`, `api.time.setPaused(true)` e `api.step()` para controlar a experiência. A velocidade e a pausa são estados da sessão; não são restauradas das preferências gráficas.

## Editor de mapa

O botão **EDITOR** ou a tecla **S** abre o editor nos modos 2D e 3D. Ele oferece os 14 terrenos/estradas do mapa, pincéis 1×1, 3×3, 5×5 e 9×9, pipeta, remoção de entidades e prévia do pincel. Arraste com o botão esquerdo para editar; use o direito para mover a câmera. Em telas menores, a roda do mouse rola o painel. Escape fecha o editor. As mudanças no terreno atualizam a geometria 3D automaticamente.

O catálogo de objetos pertence à experiência. Registre fábricas pelo export `editor` de `app.js` ou por `api.editor`:

```js
editor.registerPrefab("marcador", {
  label: "MARCADOR",
  create(x, y) {
    return createEntity({ x, y, properties: {
      render: { skin: "Creature_Automaton_U.png", color: 0xffe8c547 },
    } });
  },
});
```

Esses objetos aparecem na aba **OBJETOS** e podem ser colocados com um clique. O editor não importa os catálogos de criaturas e itens de Brutopolis.

## UI

`js/legacy_ui.js` reutiliza diretamente a fonte bitmap 8×8 e os desenhos de caixa, botão, barra e HUD do `app.js` antigo. O framework conserva esse estilo como opção; o simulador usa `ManagementCanvasUI`, com janelas claras e texto proporcional, para a barra superior, ações, opções, editor e inspetor; `renderUI(ui, api)` permite acrescentar botões e painéis próprios. As telas antigas de Brutopolis, como dossiês, clãs, guerras e eleições, não foram trazidas porque dependem dos sistemas próprios do jogo.

O renderizador 3D usa Three.js via `esm.sh`, portanto precisa de conexão com a internet para carregar essa dependência. O renderizador 2D continua disponível pelo botão 2D caso você queira uma experiência sem WebGL.

## Estrutura

- `app.js`: loop, controles, alternância de renderizador e API mínima de cena.
- `js/renderer.js`: renderizador 2D, sem conexão com `properties.js`.
- `js/renderer_3d.js`: renderizador isométrico 3D, sem conexão com `properties.js`.
- `js/legacy_ui.js`: fonte bitmap e componentes visuais NES reutilizados da UI antiga.
- `js/map_editor.js`: edição de terreno e colocação/remoção de objetos registrados pela experiência.
- `js/options.js`: painel de opções gráficas e tempo, com persistência de preferências gráficas.
- `js/simulation_time.js`: pausa, velocidade, passos fixos e avanço manual da simulação.
- `js/world.js` e `js/world_gen.js`: mapa e geração procedural reutilizáveis.
- `js/assets_data.js`: sprites embutidos usados pelo renderizador.
- `js/engine.js`: registro de entidades visíveis, sem regras de jogo.

O projeto original permanece intacto fora desta pasta.

## Inventário da extração

O starter ainda não contém toda a infraestrutura reutilizável do projeto original. Este é o estado atual:

| Recurso | Estado no framework |
| --- | --- |
| Renderizadores 2D e 3D | Incluídos, com alternância pela UI. |
| Fonte e componentes de UI antigos | Incluídos como componentes de canvas; telas específicas do jogo não foram portadas. |
| Editor de mapa | Incluído: terreno, pipeta, pincéis, remoção e fábricas de objetos próprias. |
| Geração procedural | Incluída no `World`; o painel de configuração de geração não foi portado. |
| Câmeras de primeira/terceira pessoa | Métodos estão no renderizador 3D; controles e UI ainda não estão integrados ao app. |
| Sombras, resolução e efeitos gráficos | Incluídos no painel de opções; efeitos de perspectiva seguem o modo da câmera do renderizador. |
| Controles de tempo | Incluídos na barra inferior, no painel e pela API: pausa, 0,5×–32× e avanço manual. |
| Áudio FMOD | Biblioteca, bancos e integração não foram trazidos para esta pasta. |
| Consultas espaciais | Há consulta de viewport e busca por ID; o índice espacial e as consultas de raio do motor original ainda não foram extraídos. |
| Eventos e histórico | O sistema antigo não foi extraído para uma API genérica. |
| Simulação em worker | O starter atualiza a experiência na thread principal. |
| Navegação e pathfinding | Ainda estão no projeto original, ligados à implementação de comportamentos. |

## Verificação

`npm test` executa os testes de controles, relógio, persistência gráfica e interação da UI de canvas. Não exige instalação de dependências. Os testes de UI usam um contexto de canvas simulado; não substituem uma conferência visual no navegador.


## Terrenos, tráfego e abastecimento da iluminação

Novos loteamentos incluem áreas rurais de 8×8, 10×10, 8×12, 12×12 e 16×12, distribuídas também longe da prefeitura. A ocupação ao ar livre aceita até 20×20. Fazendas novas ocupam o lote rural inteiro; o número de campos e vagas cresce com a área. Lotes rurais ficam reservados para fazendas. O loteamento procura manter três áreas agrícolas disponíveis, independentemente da quantidade de lotes urbanos. Fazendas acompanham os desníveis naturais de terra firme e podem ser abertas enquanto as obras de alvenaria estão na fila. Fazendas existentes não mudam de tamanho automaticamente.

A movimentação real dos cidadãos acumula passagens por célula. Essa contagem perde 20% ao dia, permitindo que o planejamento acompanhe mudanças no fluxo. Trechos de acesso com mais passagens recebem prioridade nas estradas, reparos e instalações de postes; orçamento, materiais e mão de obra continuam necessários.

Cada abastecimento de lamparina é um frete de uma unidade de óleo até a calçada do poste, seguido de quatro minutos de trabalho presencial do transportador. A unidade só vira combustível ao terminar esse serviço. O responsável pelo poste paga o óleo, o deslocamento e o abastecimento. Serviços municipais custam 1,5 vez o valor comum. A falta de transportadora gera demanda; o proprietário não abastece automaticamente à distância. Transportadoras dividem os pedidos considerando toda a fila, e novas empresas podem surgir se a capacidade não atender à demanda. Construção, limpeza, coleta, reciclagem e extração também consideram capacidade e acúmulo de trabalho.

## Banco e novas cadeias produtivas

Há 27 novos empreendimentos produtivos e um banco. As receitas consomem estoques físicos e trabalho; compras de insumos geram fretes. A abertura depende da demanda, do terreno e do financiamento da construção. A ficha de cada empresa mostra insumos, produtos e seu papel na cidade.

| Empreendimento | Insumos → produto | Efeito na sociedade |
| --- | --- | --- |
| Silvicultura | Trabalho, cultivo e replantio → madeira | Base renovável para várias indústrias |
| Serraria | Madeira → tábuas | Abastece móveis e ferramentas |
| Carvoaria | Madeira → carvão | Abastece fornos, competindo pela madeira |
| Mina de ferro | Reservas em rochas → minério | Reservas finitas exigem novos locais |
| Fundição | Minério + carvão → ferro | Liga mineração e manufatura |
| Ferramentaria | Ferro + tábuas → ferramentas | Aumenta temporariamente a produtividade de quem compra |
| Barreiro | Reserva local → argila | Abastece olaria e cerâmica |
| Olaria | Argila + carvão → tijolos | Melhora a necessidade de moradia dos compradores |
| Areeiro | Reserva local → areia | Abastece vidrarias |
| Vidraria | Areia + carvão → vidro | Embalagens e conforto doméstico |
| Marcenaria | Tábuas + tecido → móveis | Melhora o descanso |
| Cultivo de fibras | Trabalho, cultivo e replantio → fibras | Base da indústria têxtil |
| Tecelagem | Fibras → tecido | Abastece roupas, móveis e livros |
| Confecção | Tecido → roupas | Melhora a higiene dos compradores |
| Fazenda leiteira | Milho → leite | Demanda ração e diversifica refeições |
| Queijaria | Leite → queijo | Acrescenta variedade e valor à alimentação |
| Granja | Milho → ovos | Liga lavouras à alimentação e às massas |
| Moinho de farinha | Trigo → farinha | Prepara cereais para manufatura |
| Fábrica de massas | Farinha + ovos → macarrão | Nova refeição com vários fornecedores |
| Fábrica de conservas | Milho + cebola + vidro → conserva | Liga hortaliças e embalagens à alimentação |
| Saboaria | Óleo + ervas → sabão | Melhora higiene e compete com iluminação pelo óleo |
| Horto medicinal | Trabalho, cultivo e replantio → ervas | Insumo renovável para higiene e saúde |
| Farmácia | Ervas + vidro → remédio | Melhora a saúde dos compradores |
| Fábrica de papel | Madeira → papel | Liga florestas à educação |
| Editora e livraria | Papel + tecido → livros | Melhora lazer e habilidade de gestão |
| Ateliê de cerâmica | Argila + carvão → cerâmica | Melhora o conforto de moradia |
| Compostagem | Lixo → adubo | Devolve resíduos à agricultura; adubo reduz trabalho de cultivo |
| Banco | Capital existente → empréstimos; depósitos → guarda e saques | Crédito com limite e dívida, sem emissão de moeda |

Bens domésticos são comprados presencialmente quando há estoque, dinheiro e necessidade. Novos alimentos entram nas preferências individuais e nas receitas de pão com queijo e leite, macarronada e salada com ovos. Ferramentas duram um dia de simulação; fertilizante é consumido ao plantar. Silvicultura, fibras e ervas têm intervalo de replantio; minas e jazidas têm reservas finitas.

O banco usa somente seu próprio caixa para emprestar, preservando separadamente todo o dinheiro depositado. O limite considera renda e reserva de salários do banco. Cada pessoa pode ter um empréstimo ativo, com principal dividido em 30 parcelas e taxa diária fixada na contratação (inicialmente 0,2%) sobre o principal restante. Falta de dinheiro acumula dívida e atraso; não gera moeda nem novo empréstimo. Depósitos podem ser resgatados pela ficha financeira do morador e são sacados automaticamente quando a reserva pessoal fica baixa. Na mesma ficha estão os controles de depósito, saque e pedido de crédito.


## Capacidade agrícola, crédito e acompanhamento

Fazendas reservam duas células para instalações e dividem a área restante em talhões de até 12 células. Cada célula cultivável produz uma unidade por colheita completa e requer dez minutos-base de trabalho; a espécie também exige seu tempo de crescimento. Há uma vaga por 36 células cultiváveis, arredondando para cima. Exemplo: uma fazenda de 10×10 tem 98 células cultiváveis, nove talhões e três vagas; uma de 16×12 tem 190 células cultiváveis, dezesseis talhões e seis vagas. O proprietário pode trabalhar junto. A ficha mostra área, vagas, equipe, potencial por ciclo e estimativa diária; falta de sementes, trabalhadores, tempo de crescimento ou espaço impede colheitas automáticas.

A procura agrícola distribui a necessidade alimentar segundo as preferências individuais: cada gosto positivo aumenta a participação daquele alimento. Processadores também acrescentam procura por seus ingredientes. Oferta considera equipe prevista, estoques e lavouras em construção, evitando interpretar falta de funcionários como necessidade de abrir mais terrenos. Trigo responde a padarias e moinhos de farinha. Arroz, alface e tomate integram as lavouras disponíveis.

A demanda de transportadoras considera o trabalho estimado dos trajetos, espera das cargas, fretes sem operador, transporte próprio e lamparinas aguardando abastecimento. Conta trabalhadores reais e proprietários ativos, com 240 minutos úteis estimados por transportador/dia. Empresas adicionais podem surgir mesmo quando já existe uma transportadora. O painel de transporte expõe a carga de trabalho, capacidade, espera e índice de demanda.

Benefícios de subsistência são revisados a cada hora: piso inicial de R$ 25 por adulto, acrescido de 50% por dependente, descontando dinheiro e poupança disponíveis. Há orçamento inicial de R$ 1.000 por dia e reserva protegida de R$ 5.000 no tesouro. O mesmo beneficiário não recebe mais que seu piso no dia. Crédito automático de subsistência tenta completar R$ 60 em caixa para adultos com renda, sujeito à análise e ao caixa do banco; pode ser desativado por pessoa. A cobrança preserva R$ 15 em caixa e registra atraso quando a parcela não pode ser paga. Não há perdão automático.

Pessoas guardam inicialmente 20% do excedente acima de R$ 100, com percentual ajustável na ficha financeira. A poupança tem reserva integral e rendimento diário inicial de 0,05%, pago com recursos do banco depois de preservar salários. Se o banco não tem recursos, não promete nem cria esse rendimento. Resgates automáticos recompõem a reserva em caixa. Dívidas são liquidadas com recursos do espólio antes de transmitir o saldo; perdas são registradas no banco.

O painel Governo permite ajustar emissão (automática, cota fixa ou pausa), retirar moeda do tesouro, suspender novo crédito, alterar juros de novos empréstimos, rendimento da poupança, imposto salarial e orçamento dos benefícios. Retirada de moeda preserva a reserva monetária e pelo menos metade da base inicial; poupança, juros, empréstimos e benefícios são transferências, não emissão. Os controles mantêm o modelo monetário simplificado descrito acima: juros e poupança alteram crédito e distribuição, enquanto emissão e retirada alteram diretamente a referência de preços.

As fichas de pessoas e prédios têm aba Histórico, com categorias de emprego, proprietários, vendas, serviços, crédito e finanças. Contratações e desligamentos guardam empregador, data, motivo e salário da ocasião. Propriedades registram compras, construção e heranças por cômodo ou instalação. Vendas físicas incluem produto, quantidade e valor; refeições também guardam ingredientes e qualidade. Fretes, abastecimento, faxina e construção registram a conclusão do serviço e seu valor. A aba Tesouro inclui o histórico público e as decisões de política. Cada categoria conserva até 2.000 eventos por pessoa/empresa dentro da retenção global dos 16.000 eventos recentes (com descarte em lotes de até 513 excedentes), além de um contador de ocorrências desde a fundação; há filtros, busca e paginação. Esses registros pertencem à cidade em execução e são reiniciados ao gerar outra cidade.


## Resposta às filas de serviços essenciais

Faxina, transporte e construção têm um fluxo próprio de investimento, revisado a cada duas horas. A demanda usa trabalho pendente e capacidade da equipe, incluindo proprietários que trabalham; vagas vazias não contam como atendimento. A acumulação de serviço pode originar concorrentes, mesmo quando já existe uma empresa do mesmo tipo.

Adultos interessados podem financiar a sede sem ter que acumular previamente 40% do custo do empreendimento. O crédito empresarial é distinto do crédito de subsistência: contempla terreno, sede inicial de 3×3, pedras, serviço, frete e capital operacional. Usa dinheiro disponível do banco, com reserva de salários, prazo-base de 180 parcelas e taxa diária de no máximo 0,05%. A cobrança começa depois da conclusão da sede. Uma pessoa pode manter um contrato empresarial ativo além de seu crédito pessoal; o dinheiro para materiais e operação fica em uma conta reservada do projeto.

As sedes desses prestadores não ocupam o limite de duas obras públicas comuns. Seus materiais e sua construção recebem prioridade, mantendo entregas físicas e trabalho no local. O fundador de uma construtora pode construir a própria sede, saindo do emprego anterior durante essa etapa. Sem crédito privado suficiente, a prefeitura pode financiar uma empresa municipal, respeitando seu caixa e a reserva do programa de benefícios. Projetos antigos de prestadores também podem receber financiamento reservado de materiais. O sistema limita a uma sede financiada em andamento por tipo, sem considerar projetos sem financiamento como capacidade futura garantida.

Contratos de construção ainda sem trabalho realizado são distribuídos entre as construtoras disponíveis; serviços já iniciados mantêm a prestadora. Fretes sem motorista podem passar a novas transportadoras, preservando carga e valores em caução. Pedidos que estavam em transporte próprio só recebem transportadora se o pagador conseguir reservar o frete. A redistribuição examina até 64 fretes por hora, priorizando os materiais das sedes essenciais e as cargas mais antigas.

Faxinas novas e ainda não iniciadas são distribuídas conforme a fila de cada empresa e sua equipe. Banheiros abaixo de 35% de limpeza dispensam a espera pelo intervalo normal. Serviços pagos pela prefeitura respeitam o multiplicador municipal de 1,5. O painel de demandas informa a resposta de investimento, o projeto de sede ou o impedimento encontrado, como falta de terreno ou financiamento.


## Conta única da prefeitura

O prédio da Prefeitura usa a própria conta do tesouro municipal. O saldo mostrado na ficha do prédio, na barra e no painel Governo é o mesmo: impostos, emissão, salários da sede, benefícios, obras e contratos movimentam essa conta. A sede não recebe um segundo capital operacional nem repasses do tesouro para si mesma. Entradas e saídas acumuladas e o histórico do prédio também são os do município.

O dinheiro é contado uma única vez na oferta monetária. Reservas de contratos continuam nas respectivas cauções até o pagamento ou estorno; outras empresas públicas e privadas conservam suas contas próprias. A conta municipal permanece disponível se a sede for demolida, e uma sede reconstruída volta a mostrar o mesmo saldo.


## Coleta e processamento de lixo

Coletoras, recicladoras e unidades de compostagem participam do investimento em serviços essenciais: a acumulação de resíduos gera projetos com financiamento de materiais e operação, sem depender da fila comum de empreendimentos. Os funcionários e proprietários da coletora podem buscar o lixo e entregar a carga às processadoras; essas viagens não exigem que exista primeiro uma transportadora independente.

A coleta pode ser pedida a partir de duas unidades no imóvel, com pagamento pelo responsável. O serviço municipal custa 1,5 vez o valor comum. O pedido reserva lixo e dinheiro; o contador de coletado só aumenta quando a carga chega à coletora. Imóveis inativos também podem ter seus resíduos coletados, com cobrança ao proprietário. Não são criados pedidos repetidos para uma coleta que já está em andamento.

Lixo das coletoras segue por frete físico para reciclagem e compostagem, alternando os destinos. Dois resíduos geram uma pedra após trabalho na recicladora; quatro geram dois adubos após trabalho na compostagem. Ambos registram consumo real, produtos gerados e histórico de produção. Adubo é insumo das fazendas e não pode ser usado como comida dos funcionários.

O painel Saneamento → Resíduos separa lixo aguardando coleta, em transporte de coleta, armazenado nas coletoras, em transferência e nas processadoras. As fichas das empresas mostram equipe, estoque, cargas a receber, resíduos processados, produção e impedimentos como falta de trabalhadores, dinheiro ou insumos.


## Ocupação das moradias populares

Moradias populares cujos cômodos pertencem integralmente ao município são destinadas à ocupação gratuita, sem entrada, compra ou aluguel. Não ficam à venda nem podem ser adquiridas por investidores. O cadastro considera uma casa completa, com quarto e banheiro, e ocupa todos os seus cômodos para a mesma família.

A atribuição ocorre ao concluir o prédio e nas revisões de moradia, inclusive para prédios populares públicos que já estavam vazios. Adultos sem teto com dependentes têm prioridade, seguidos por menor saldo/poupança, maior tempo de espera e ordem de cadastro. A casa precisa ter acesso por caminho transitável. Companheiros e filhos compartilham o domicílio; o imóvel continua pertencendo à prefeitura. Saída ou mudança libera a casa para outra família. Não há aluguel, atrasos ou despejo por falta de renda na ocupação social.

A ficha do prédio mostra famílias abrigadas, moradores e pessoas sem teto; a ficha pessoal identifica o regime gratuito. A planta marca os cômodos como ocupados e distingue vagas sociais de imóveis anunciados. Entradas e compartilhamentos constam no histórico de moradia. Moradias populares que já são privadas mantêm suas regras de compra e aluguel.


## Imposto salarial negativo

Em Governo → Política fiscal, a alíquota pode variar entre -50% e +50%, em passos de um ponto percentual. Uma taxa positiva retém parte do salário para a prefeitura. Uma taxa negativa faz o empregador pagar o salário bruto normal e a prefeitura transferir um complemento ao trabalhador: a -20%, um salário bruto de R$ 100 resulta em R$ 100 pagos pela empresa e R$ 20 pelo município.

O cálculo é o mesmo para trabalho nas empresas, construção, transporte e faxina, com arredondamento de centavos acumulado separadamente para impostos e subsídios. O complemento usa o saldo municipal disponível após o pagamento do salário; se faltar caixa, paga apenas o possível e informa a parcela não paga. Essa parcela é informativa e não vira dívida automática. O salário da empresa permanece devido integralmente, sem emissão de moeda para financiar o complemento.

A ficha financeira distingue salário líquido, complemento municipal e benefícios de subsistência. O painel fiscal mostra os subsídios pagos no dia, o total e valores não pagos por falta de caixa; pagamentos aparecem nos históricos do trabalhador e da prefeitura.

## Execução e desempenho da simulação

A simulação roda em `js/city_sim_worker.js`, separada da interface e dos renderizadores. A interface recebe alterações de estado em intervalos de aproximadamente 100 ms, preservando as referências de pessoas, prédios, contas e contratos. Somente objetos alterados são enviados; o mapa é reenviado quando sua revisão muda. O movimento visível é interpolado entre atualizações. Há no máximo uma atualização aguardando confirmação da interface, evitando acúmulo de mensagens.

Operações bancárias, políticas fiscais/monetárias, preferências financeiras individuais e ações do editor são comandos executados pelo worker. Salários, estoques, escrows e ocupações continuam sendo calculados por uma única simulação. Pausa, velocidades e avanço de um passo são encaminhados ao mesmo relógio. Se o worker não puder executar, a cidade volta à execução local com aviso.

As consultas de habitantes usam contas indexadas; prédios e dependentes possuem índices próprios. Consultas visuais usam regiões de 16×16 tiles. O cálculo de caminhos reutiliza buffers numéricos e os caches de caminhos/conectividade possuem limite com remoção gradual, sem apagar todo o cache ao atingir a capacidade.

As rotinas horárias são distribuídas entre os primeiros 13 minutos de cada hora, em vez de executadas juntas. A revisão de estruturas acompanha mudanças e faz uma conferência periódica a cada cinco minutos. Tentativas de encontrar motoristas são distribuídas por cinco fases e têm um limite de 32 consultas de caminho por minuto; cargas em andamento continuam sendo processadas normalmente. O relógio limita a recuperação de atrasos e cede execução entre lotes de trabalho. Sob sobrecarga, o avanço da simulação pode ficar abaixo da velocidade selecionada, mantendo a interface responsiva.


## Logging estruturado e rastreabilidade

O Histórico e os históricos individuais compartilham IDs de evento. Os registros guardam horário, tipo, ação, contas, participantes, prédios, nomes da ocasião, valores e mercadorias. Existem índices por morador, prédio, categoria, tipo e operação. Os detalhes permitem abrir participantes e prédios, seguir eventos anteriores e consultar toda a operação vinculada: frete, obra, faxina, empréstimo, eleição ou planta.

Movimentações de mercadorias também entram no journal: plantio, produção, consumo de insumos, despacho e entrega. A produção aponta para movimentos anteriores dos insumos; recebimentos, reservas e pagamentos apontam para sua operação. Estoques continuam misturados: esses vínculos descrevem movimentos e causas registradas, sem identificar cada unidade como um lote individual. Eventos já descartados aparecem como fora da retenção. A exportação JSON versão 2 inclui os resultados filtrados, filtros, total registrado e total descartado. O congelamento mantém um retrato dos registros disponíveis; não pausa a cidade. Os registros pertencem à sessão atual, sem persistência automática em disco.

## Identidade, personalidade e convívio

Os moradores recebem nomes variados e dois sobrenomes. Filhos herdam um sobrenome de cada genitor; nomes completos não se repetem na mesma cidade. Sobrenomes e parentesco continuam disponíveis quando um familiar morre ou sai da cidade.

Sete traços individuais, visíveis na ficha, têm efeitos: dedicação altera aprendizado e contratação; empatia influencia ajuda e reconciliação; honestidade e ceticismo influenciam mentiras e sua descoberta; tolerância a risco participa da escolha de investidores; frugalidade define a poupança inicial e o peso do preço das refeições; ambição participa da seleção de candidaturas. Os efeitos adaptam as ideias do Brutopolis às rotinas econômicas do Suburban.

Conversas podem terminar em elogios, ofensas, reconciliação, mentira descoberta ou compartilhamento de uma provisão real. Essas ações mudam confiança, afeto, humor e, quando cabível, reputação pública. São encontros entre pessoas próximas, usando o sistema existente de conversas e seus intervalos. O histórico liga a interação à conversa que a originou.

## Reputação econômica

Pessoas e empresas começam com 50 pontos em confiabilidade profissional, reputação comercial, histórico de crédito e reputação pública. Trabalho remunerado melhora a confiabilidade uma vez por dia. Entregas, obras e faxinas concluídas melhoram a reputação do prestador e de seu proprietário; falta de caixa para salário pode reduzi-la. Parcelas completas e atrasos alteram o histórico de crédito. Cada observação guarda motivo, mudança e operação de origem.

Contratação combina habilidade, relações, dedicação e confiabilidade. Compras no atacado e refeições combinam distância e reputação, preservando preço, disponibilidade e preferências individuais. Transportadoras usam fila e reputação; construtoras usam reputação para desempatar filas iguais. Crédito pessoal combina renda, caixa do banco e reputação para determinar limite e taxa. Crédito empresarial mantém suas reservas e taxa reduzida, com limite ajustado para histórico ruim. Reputação não cria dinheiro nem garante aprovação.

## Arquitetura e vegetação

Residenciais variam entre barro, pedra, madeira, casarão com varanda e fachada contemporânea, conforme a categoria. Cores, telhados, vigas e varandas aparecem no 3D; o 2D usa a mesma paleta. As variações preservam células, cômodos, propriedade e capacidade. A ficha do edifício identifica seu estilo.

A vegetação inicial inclui carvalhos, pinheiros, salgueiros, bétulas, bordos, cerejeiras e amoreiras. O painel Cidade → Vegetação mostra espécies, estágio, posição, cultivador e datas, com localização no mapa. Sementes germinam depois de seis horas; amoreiras amadurecem em um dia e árvores em três ou quatro dias. Mudas crescem visualmente em três estágios. Árvores naturais maduras dispersam sementes; terreno adequado e espaço livre são necessários. Lotes cadastrados, construções, estradas e postes impedem ocupações incompatíveis. Há limites de 640 plantas e 160 sementes por cidade.

Silviculturas compram sementes para plantios suplementares e consomem árvores maduras a até 14 tiles da entrada: cada árvore rende o lote de quatro madeiras, mediante o trabalho produtivo existente. O corte semeia o replantio no local; a empresa mantém até oito plantios suplementares, além dos replantios de corte. Sem árvore madura, a produção espera o crescimento. Madeira continua seguindo estoque e frete físicos.

## Partidos, Câmara e eleições

A cidade começa com **quatro partidos, limite de oito registros ativos e vereadores equivalentes a 5% da população**, além do prefeito. A primeira gestão e Câmara são provisórias. Depois, mandatos duram 12 dias, com **três dias de campanha**. Os partidos têm viés econômico, posição sobre liberdade, pauta ambiental, filiados, lealdade, liderança e sucessores. Os quatro núcleos iniciais cobrem socialistas, verdes, liberais e conservadores; partidos posteriores recebem a ideologia média dos fundadores. As bandeiras adaptam o método dos clãs do Brutopolis: emblema sorteado dos sprites e cores contrastantes, exibidos na interface e nos bandeiraços em 2D e 3D.

O gerador reúne **209 fundos e 68 composições de símbolos**. As famílias incluem tricolores, faixas debruadas, desenhos heráldicos, constelações, paisagens, escudos, medalhões, cartelas, painéis, rios, vales, pontes e rosa dos ventos. Dezesseis composições integradas combinam a geometria do fundo com um símbolo principal, motivos simétricos e uma ordem de leitura para nome, lema ou número. Escudos, discos, losangos e hexágonos podem apoiar os símbolos com tinta contrastante, sem disputar espaço com as legendas. As duas interfaces de edição municipal permitem escolher essas famílias por nomes em português, encaminhando a mudança à Câmara. Fundos chapados aparecem com menor frequência nos novos sorteios partidários. A [galeria de bandeiras](tests/party_flags_preview.html) permite conferir formas e composições, alternar paletas e resoluções, editar nome e lema e gerar exemplos com uma semente reproduzível.

Os textos usam o nome ou a sigla, o número real do partido e o slogan completo quando ele existe. Bandeiras municipais não inventam números nem repetem o nome no lugar do slogan. A composição reserva áreas separadas para textos e símbolos, quebra frases em até três linhas equilibradas e mantém uma única cor de tinta por texto. As quebras evitam palavras de ligação soltas e linhas finais muito curtas quando há espaço. Alinhamentos à esquerda, ao centro ou à direita acompanham a composição. Cada bandeira nova sorteia uma fonte entre as sete famílias carregadas pelo jogo, Georgia, Tahoma, Impact e a monoespaçada original; a escolha é salva e compartilhada pelas legendas. A maioria pinta o texto diretamente sobre o tecido, com contorno fino quando nenhuma tinta alcança contraste de 4,5:1 nas cores amostradas sob as letras; o contorno contrasta com a tinta nesse mesmo mínimo. Outras legendas mantêm bases automáticas ou faixas próprias da composição. Nomes e slogans vinculados acompanham a identidade oficial; textos personalizados permanecem como foram escritos. Bandeiras salvas preservam cores, símbolos e fonte, com redistribuição do espaço quando nomes, slogans ou textos personalizados exigem uma área maior.

Cada partido indica uma chapa com prefeito e vice, além de candidaturas à Câmara até o número de cadeiras, respeitando idade adulta, ausência de empresa ou sede empresarial em construção, impedimentos e limites de reeleição. Partidos sem candidatura própria podem apoiar uma chapa próxima. Cada adulto vota em prefeito e vereador; as cadeiras são distribuídas por quocientes sucessivos de votos partidários, preenchidas pela preferência individual. Empates usam administração pública ou cadastro. Vacâncias procuram suplentes do mesmo partido antes de completar a Câmara provisoriamente.

O padrão permite **uma reeleição consecutiva**, para prefeitura e Câmara. A Câmara pode aumentar ou diminuir esse limite. O limite inicial de oito partidos também pode mudar por votação: vagas adicionais permitem novos registros; uma redução prevê fusões com partidos próximos, preservando mandatos atuais e retirando as candidaturas dos partidos em fusão na eleição seguinte.

### Projetos e execução

Vereadores propõem projetos automaticamente segundo o programa e as condições da cidade. Em **Governo → Eleições → Câmara**, também é possível encaminhar petições a um vereador. Imposto salarial e empresarial, piso salarial, orçamento social, controle da inflação, prioridade de ruas/iluminação, obras estatais, estatização negociada, privatização, número de partidos e reeleições têm propostas próprias. Projetos ordinários exigem maioria absoluta dos votos ponderados, com discussão por seis horas e mais seis horas para sanção ou veto. A presidência da Câmara é eleita pelos vereadores na metade do mandato; seu voto pesa 5% das cadeiras, arredondado para cima, com mínimo de dois. Votos e motivos ficam registrados; lealdade partidária, ideologia pessoal, afinidade com o autor e provas influenciam a decisão.

O piso inicial é de cinco centavos por minuto de trabalho (R$ 3 por hora), reajustado pelo índice de preços. Ele é aplicado na remuneração real de empregados. O imposto empresarial incide sobre a receita contabilizada desde a cobrança anterior, uma vez por dia; valores negativos subsidiam a empresa conforme o caixa municipal.

Aprovação não cria um prédio instantaneamente. Obras aguardam terreno, orçamento, construtora, materiais, frete e trabalho. Estatizações pagam o proprietário privado e preservam a operação da empresa. O prefeito oferta ações públicas automaticamente todos os dias até a cota aprovada pela Câmara; privatizações acima dela exigem projeto aprovado. A transferência das ações e o recebimento dependem de compradores. As propostas informam se foram rejeitadas, executadas ou estão aguardando condições. O programa do prefeito eleito é encaminhado à Câmara na posse.

### Campanha, pesquisas e memória

Candidaturas apresentam metas para alimentação, moradia, emprego, postes abastecidos, acesso por estrada, limpeza, moradias e refeitórios populares, estatais, salários, impostos, entregas, inflação e felicidade. Cada governo guarda indicadores na posse, medições diárias e avaliação final. A ficha **Política** dos moradores registra propostas conhecidas, filiação, voto e balanço de governos; o histórico de realizações influencia tanto a avaliação do candidato quanto a de seu partido.

Campanhas divulgam propostas, fazem bandeiraços com deslocamento real pelas ruas e promovem chapas conjuntas para prefeitura e Câmara. Militantes que levam bandeiras podem fincá-las no local do ato; as bandeiras mostram o partido, o número e um retrato pixelado do candidato, inspirado em sua aparência e roupa. Candidatos menos honestos podem difamar opositores; moradores podem acreditar, desconfiar, contestar e rever opiniões. Acusações eleitorais falsas não são provas de corrupção. Há compra de voto com transferência real de dinheiro pessoal do candidato ao eleitor; aceitar não garante que o eleitor cumpra o acordo na urna.

Há uma pesquisa em cada um dos três períodos de 24 horas da campanha. Cada pesquisa sorteia **uma quantidade de adultos equivalente a 10% da população viva total, arredondada para cima e limitada ao eleitorado, sem reposição dentro da amostra**. Intenção, indecisão, aprovação, rejeição e motivos vêm desses entrevistados; não são calculados a partir de toda a população. A interface informa tamanho da amostra e margem máxima aproximada de 95% com correção para população finita. A pesquisa não determina a eleição: a urna consulta todos os adultos e as condições podem mudar até a votação.

Ideologia, projeto, partido, afinidade, parentesco, capacidade pública, reputação, balanço do governo, campanha e venda de voto participam da decisão individual. Resultados preservam os votos e seus motivos, além da distribuição da Câmara. Até 24 eleições e 32 gestões são mantidas separadamente do histórico recente; cada morador conserva até 48 memórias políticas.

### Corrupção e cassação

Esquemas podem ligar políticos, intermediários parlamentares e empresários: aditivos contratuais indevidos, favorecimentos, desvios e retornos de propina transferem dinheiro existente e deixam etapas e participantes no histórico. Empresas favorecidas podem receber prioridade indevida em contratos. A descoberta é probabilística e tem uma janela finita: há crimes que nunca são descobertos. A prova depende de investigação; aliados podem obstruir e arquivar apurações. A notícia circula gradualmente por denúncias, conversas e campanhas.

Cassação por corrupção exige prova, gravidade mínima de 60/100 e conhecimento do caso por pelo menos 65% dos eleitores vivos. São necessários **dois terços dos votos ponderados**; o acusado não vota no próprio processo. Lealdade partidária, honestidade e participação no esquema podem produzir proteção política. Cada político implicado pode responder individualmente; cassados ficam impedidos nas duas eleições seguintes. Aprovação inferior a 20% por três dias permite proposta de impeachment por perda de confiança, sem a penalidade eleitoral de uma condenação por corrupção. O vice assume a prefeitura; se também estiver indisponível, assume o presidente da Câmara.

Estas regras são mecânicas da simulação. A expansão política teve conferência de sintaxe; equilíbrio econômico, comportamento eleitoral e desempenho em partidas prolongadas ainda precisam de avaliação.

## Vocabulário do Brutopolis

`js/vocabulario.js` conserva o catálogo original de palavras, nomes, prefixos, sufixos e funções de combinação, classificação e singularização. `js/city_names.js` usa esse catálogo para nomes próprios, sobrenomes dos fundadores e nomes dos imóveis/empreendimentos. Filhos preservam a herança dos sobrenomes. Colisões usam combinação por eufonia e, por último, uma identificação numérica para garantir progresso. Nomes próprios não passam pela singularização; essa regra fica reservada às palavras comuns.

A escolha usa a semente da cidade e um número limitado de tentativas, sem filtrar o catálogo inteiro a cada nome. O catálogo permanece nos módulos JavaScript, fora do estado sincronizado com o worker. É carregado uma vez em cada contexto JavaScript e só é consultado ao criar identidades e instalações. Os nomes existentes são preservados durante a sessão.

O módulo também oferece análise lexical sob demanda para as 320 mil entradas, sem duplicar os metadados no catálogo. `classificarPalavraCompleta(palavra)` informa classes gramaticais, gênero provável, temas, vertente política quando há evidência e um nível de confiança; `iterarPalavrasClassificadas()` percorre todas as entradas sem materializar outra cópia. Além das classes gramaticais comuns, reconhece compostos, particípios, nomes próprios prováveis, nomes de letras, prefixos, sufixos, siglas e formas gráficas. Quando as regras não conseguem determinar a classe, uma palavra lexical recebe o rótulo provisório de substantivo provável com baixa confiança; símbolos e entradas realmente não reconhecidas ficam indeterminados. Palavras sem conteúdo ideológico não recebem vertente.

`conjugarVerbo(lema, {tempo, pessoa, modo})` cobre conjugações regulares e os principais verbos irregulares. `gerarFraseTematica(tema, {random, complexidade, estilo})` combina participantes, ações e objetos compatíveis em 48 contextos dos 16 temas do jogo. As continuações mantêm o assunto e o tempo verbal, usam elipse do sujeito e evitam repetir predicados e adjuntos. Os níveis `simples`, `variada` e `complexa` produzem de uma a três orações; os estilos `auto`, `popular`, `jornal` e `oficial` variam a frequência de construções como passiva e atribuição de fala. A geração permanece determinística com o `random` recebido. Veja [Gerador de textos](docs/gerador-de-textos.md) para estrutura, vocabulário e validação.

`gerarAnuncioComercial`, `gerarChamadaComercial` e `gerarSloganComercial` produzem publicidade ligada ao produto. Anúncios preservam nome e preço em centavos; usos e chamadas variam por categoria. Panfletos automáticos usam ofertas disponíveis e valores atuais, e o editor de publicações permite gerar um rascunho de anúncio do negócio.


## Redução do custo de sincronização

Históricos atravessam o worker como eventos novos e contadores alterados; os índices são mantidos localmente. O feed transmite IDs. Sobrenomes, personalidade, traços e preferências alimentares são dados fixos da identidade e deixam de ser percorridos em cada envio. O mapa usa o buffer de bytes, evitando convertê-lo numa lista de um milhão de números.

Salários, impostos salariais e complementos municipais continuam movimentando dinheiro imediatamente a cada minuto. O journal consolida esses pagamentos por hora, com total em centavos, quantidade de pagamentos e início/fim do intervalo. A folha ainda em consolidação é sincronizada, indicada nas fichas e incluída na exportação JSON ao vivo quando corresponde aos filtros. Demais transações continuam individuais.

Encontros sociais indexam apenas pessoas aptas a conversar; a escolha do melhor vizinho dispensa ordenar todos os candidatos. O 3D adia a geometria de imóveis e postes fora da área renderizada e oculta seus grupos. A busca de cômodos para destaque só acontece no imóvel selecionado.

Para diagnóstico, acrescente `profile=1` à URL. Um painel temporário mostra FPS, tempos de CPU, renderização e interface, custo do worker e número de chamadas de desenho. A instrumentação de quadros permanece desativada nas URLs comuns.

Na rodada de 5 de novembro, o cenário fixo `seed=1337`, arquipélago, mapa 128 e 1.024 habitantes marcou 26 FPS e 35 ms de CPU por quadro após aquecer, em navegador de desktop a 1280×720; WebGL consumiu 13 ms, com cerca de 1,54 milhão de triângulos e 1.337 draws. O painel registra mais variação nos primeiros quadros. Pisos, apoios, escadas e lajes agora compartilham quatro lotes de instâncias: nos 25 prédios que usam esses elementos, passam de 100 draws para 4, redução líquida de 96. Os caixilhos externos agrupados eliminam até outros 25 draws nesse enquadramento. Esses valores são de desktop e não representam ainda validação em celulares antigos.

No mesmo perfil determinístico do worker, consolidar as leituras de mercado baixou o estágio de mercado de 25,9 ms para 15,1 ms (42%). O maior passo observado no navegador ficou em 123 ms no minuto 481, mas continua havendo variação entre execuções. O perfil gráfico aquecido ainda fica abaixo de 60 FPS; a otimização segue aberta para reduzir a construção de cena, lotes de acessórios e o custo recorrente de decisão dos moradores.


## Capacidade básica e prioridades de desenvolvimento

### Alteração do calendário eleitoral

Em **Governo → Eleições → Câmara**, vereadores podem propor aumentar ou reduzir o mandato e a campanha em dias. Também formulam essas propostas autonomamente, considerando ambição, alternância de poder, lealdade partidária, aprovação, sociabilidade e custo de campanha. A votação segue a maioria absoluta dos votos ponderados e fica registrada nominalmente.

O padrão continua em 12 dias de mandato e três de campanha. Mudanças aprovadas valem a partir da próxima gestão: não prorrogam o governo atual nem alteram uma campanha iniciada. A campanha precisa ter ao menos um dia e ser menor que o mandato. Cada eleição e gestão guarda as regras de seu calendário; pesquisas continuam sendo realizadas uma vez a cada dia de campanha, inclusive quando a duração exceder três dias. A interface diferencia o calendário vigente das regras aprovadas para as próximas gestões.

### Atendimento às necessidades básicas

Os vereadores exercem o mandato em tempo parcial e mantêm seus empregos profissionais. A remuneração é um orçamento diário global, dividido entre os membros; aumentar as cadeiras reduz a parcela individual. Pagamentos preservam a reserva de subsistência. A troca de legislatura e a cassação de um vereador não encerram seu emprego civil. A prefeitura mantém sua equipe administrativa própria.

Moradias populares são planejadas continuamente conforme adultos sem casa, vagas existentes e unidades em construção, com até duas frentes habitacionais paralelas. O modelo inicial usa blocos de 3×3 e quatro andares. Não há construção instantânea: continuam sendo necessários recursos, frete e trabalho. Alimentação, moradia e serviços essenciais têm precedência sobre ampliações administrativas e novas compras de materiais para obras secundárias durante carência social; contratos existentes não são apagados. A interface mostra os adiamentos e os indicadores de carência.

Construtoras, pedreiras e transportadoras ajustam suas vagas à carga de trabalho, dentro de limites de equipe. Na ausência de transportadora, desempregados podem fazer fretes municipais temporários, com deslocamento, carga e remuneração reais, sem depender exclusivamente do prefeito. Alimentos para refeições públicas e de trabalhadores precedem materiais e iluminação na fila de entrega.

A prefeitura e os refeitórios passam a comprar alimentos dos produtores locais, com pagamento e entrega, para recompor a oferta gratuita. O cálculo da demanda agrícola considera os alimentos básicos efetivamente produzíveis, sem diluir a necessidade em produtos industriais indisponíveis. Famintos reduzem a distância que aceitam percorrer por preferências de gosto. Provisões podem ser consumidas mesmo sem casa, e cuidados infantis aceitam as refeições gratuitas disponíveis. O orçamento de assistência é dividido entre os moradores ao longo do atendimento, em vez de se esgotar nos primeiros nomes da lista.

Essas correções receberam conferência de sintaxe. A evolução de várias partidas não foi verificada nesta alteração.


### Instituições e responsabilidade política

A Câmara pode votar o número de cadeiras entre 5% e 12,5% da população viva (limites inteiros), bem como aumentar ou reduzir seu orçamento salarial e o salário diário do prefeito. O prefeito recebe somente esse salário, sem acumular salário de funcionário por minuto. Votos da presidência, orçamentos e limites aparecem em Governo → Eleições → Câmara.

O prefeito pode vetar projetos durante o prazo de sanção. Vetos ficam registrados, geram memórias negativas e forte perda de aprovação, com recuperação gradual. A Câmara pode derrubar um veto por dois terços dos votos ponderados. O próprio processo de impeachment não admite veto do acusado. Uma proposta de afastamento temporário, com prova e prazo de um a cinco dias, pode ser encaminhada na aba Fiscalização: o vice exerce a prefeitura durante o prazo, e o retorno do prefeito preserva as metas, o histórico e a data eleitoral.

Cada candidato a prefeito apresenta **uma única promessa**, escolhida entre 46 indicadores, com preferência por temas diferentes dos demais candidatos da eleição: hortas diversificadas, cozinhas de bairro, polos de artesanato, equipamento de carga, cooperativas, poupança, livros, reserva alimentar, reciclagem e infraestrutura. Cada compromisso tem situação inicial, meta e medições. Campanhas podem divulgar provas verdadeiras de corrupção e cobrar promessas não cumpridas, além das mentiras existentes. Eleitores têm senso crítico individual, descontam propaganda, cobram carências e resultados da gestão e avaliam as provas que conheceram.

### Cozinhas, artesãos e articulação produtiva

Cozinhas compram e transformam ingredientes com trabalho no local. Arroz, feijão, alface e tomate rendem marmitas completas; existem também versões simples de arroz e feijão e uma receita rústica com mandioca, milho e tomate. Cada produto preserva a composição para preferências e qualidade, inclusive após transporte e consumo em empresas ou refeitórios. Uma marmita pronta é consumida como uma refeição.

Artesãos transformam madeira e fibras em cestas e carrinhos por receitas alternativas. Cada indivíduo compra seu próprio equipamento: capacidade inicial de 24 itens, 36 com cesta e 72 com carrinho. Fretes e compras de pedra respeitam a capacidade do transportador real; a perda do único equipamento disponível permite dividir a carga em remessas menores sem perder produtos ou reservas financeiras.

Acordos entre fornecedores e processadores definem preço por unidade por dois dias e orientam as compras com frete real. Etapas ainda inexistentes e insumos em excesso aumentam oportunidades de investimento, enquanto concorrência e oferta reduzem a prioridade. Desempregados podem usar poupança, crédito empresarial e quotas de outros moradores para iniciar pequenos negócios em terrenos de um tile. Obras mantêm os custos de material e trabalho; quotas reais dão direito proporcional aos dividendos.

Os preços das mercadorias passam a acompanhar procura, estoques e preferências, além da inflação monetária. O multiplicador de mercado muda gradualmente entre 0,55 e 2,5; preços de contratos já assinados ficam preservados. O painel de demandas mostra oferta, procura e preço corrente; fichas empresariais mostram acordos e sócios.

A revisão possui testes específicos de regras legislativas, sucessão, corrupção, veto, receitas, preferências, equipamentos, crédito coletivo e sincronização com o worker. Partidas prolongadas ainda exigem acompanhamento de equilíbrio.


### Interface compacta e custos de processamento

As listas de cidadãos, imóveis e históricos usam linhas compactas, com desenho apenas das linhas visíveis. Valores financeiros compartilham formatação e ficam alinhados; textos cortados têm dicas ao manter o ponteiro sobre a linha. A fonte base é de 11 px e os indicadores de necessidades ocupam duas ou três colunas quando há espaço. Personalidade, preferências, filtros de histórico e explicações podem ser expandidos na ficha.

Em **Governo → Eleições → Câmara**, projetos, vereadores e encaminhamento de pedidos têm áreas próprias. Pedidos são agrupados por assunto. Campanhas permitem selecionar uma chapa e consultar seu programa. **Produção → Demandas** separa oportunidades, preços e acordos.

As otimizações reaproveitam os dados de acompanhamento das atividades, calculam prioridades habitacionais uma vez por atendimento, eliminam buscas sociais desnecessárias e atualizam o índice espacial somente quando posição, tamanho ou identidade mudam. O acompanhamento interno das atividades fica no worker; não precisa trafegar para a interface. Caches de texto e moeda têm limites de memória.

Medições locais contra a versão anterior desta revisão, excluindo inicialização:

| Cenário | Antes | Depois |
| --- | ---: | ---: |
| 256 moradores, 360 atualizações de 1/6 s: mediana de três execuções | 1.481 ms | 1.202 ms |
| Percentil 95 dos passos nesse cenário: mediana das execuções | 13,58 ms | 9,84 ms |
| Índice de 10 mil entidades paradas, mil atualizações | 6.438 ms | 1.361 ms |
| Pacotes diferenciais do worker, média de 30 envios | 573 kB | 469 kB |

Os hashes dos resultados observados na simulação (necessidades, atividades, posições, saldos, eventos e relações) coincidiram; as consultas espaciais também produziram o mesmo hash após movimento, redimensionamento, substituição e remoção. Essas medições de CPU e tráfego não representam FPS garantido nem equilíbrio de uma partida prolongada. A conferência visual desta revisão usou renderizações do Canvas fora do navegador.

Para repetir as cargas, use `npm run benchmark`, `npm run benchmark -- initialize`, `npm run benchmark -- scene` e `npm run benchmark -- snapshots`. `initialize` mede a criação do mapa e da cidade, incluindo os 512 ou mais moradores. Um caminho de checkout pode ser passado após o nome da carga para comparação, por exemplo `node scripts/benchmark.mjs simulation /caminho/da/versao/anterior`. Os cenários usam semente 1337 e `SUBURBAN_BENCH_POPULATION` define a população; os números variam conforme a máquina e processos em execução.

### Segunda rodada de otimização — 24/10/2026

O transporte do worker agora envia somente os campos alterados quando a estrutura de um objeto permanece igual. Os campos são identificados pela posição no estado inicial, evitando repetir nomes de propriedades; adição ou remoção de campos continua enviando o objeto completo. As referências cíclicas e a identidade dos objetos são preservadas. A marcação de objetos visitados usa referências fracas reutilizáveis, sem reservar memória proporcional a todos os IDs já emitidos.

A interpolação reutiliza amostras por morador, acompanha apenas deslocamentos ativos e remove amostras de pessoas que saíram da cidade. Consultas espaciais permitem reutilizar o vetor de saída nos renderizadores 2D e 3D. A rotina de necessidades evita listas e ordenações temporárias; encontros sociais aproveitam a elegibilidade já verificada durante a montagem dos grupos de vizinhos, mantendo a ordem e os sorteios.

As alturas dos cantos do terreno têm cache por revisão do mapa, limitado às dimensões de cada mundo e descartável com ele. Fazendas e pedreiras detectam mudanças dos cômodos por uma revisão de layout, atualizada na criação de andares e na instalação de banheiros e refeitórios. A preparação do 3D não precisa mais varrer todos os espaços a cada quadro; posições de postes também reaproveitam a altura enquanto o terreno e o próprio poste não mudam.

Comparação com a versão imediatamente anterior a esta rodada, mediana de três execuções alternadas na mesma máquina:

| Carga | Antes | Depois |
| --- | ---: | ---: |
| Simulação de 256 moradores, 360 atualizações | 1.659 ms | 1.303 ms |
| Percentil 95 dos passos | 12,45 ms | 9,33 ms |
| Aplicação do pacote e interpolação no lado da interface, média de 30 envios | 13,41 ms | 7,78 ms |
| Tamanho médio do pacote diferencial | 469 kB | 247 kB |
| Preparação de 500 fazendas de 100 espaços, 300 quadros com malhas existentes | 412 ms | 59 ms |

A codificação do pacote no worker ficou em aproximadamente 31 ms nesta carga (antes, 27 ms); o ganho líquido vem principalmente da aplicação mais curta e do menor volume transferido. O cenário de fazendas mede a sincronização de malhas já existentes com objetos gráficos simulados, sem criação de geometria, shaders ou GPU; portanto, não mede FPS. Os hashes dos dados observados coincidiram entre versões, entre origem e espelho do worker e após a interpolação. O cenário curto não cobre o equilíbrio de partidas prolongadas.

Além das cargas anteriores, `npm run benchmark -- bridge` mede a aplicação através da ponte real da simulação, e `npm run benchmark -- city-render` mede a preparação dos imóveis. `snapshots` agora informa também o custo de aplicação e os hashes da origem e do espelho após clonagem estruturada dos pacotes. Esses comandos aceitam o caminho de outro checkout como último argumento.

`node scripts/benchmark-citizen-render.mjs [checkout]` mede a preparação CPU de modelos instanciados em 240 quadros, com 1.024 cidadãos, movimento, variação de peso e altura, roupas estampadas, saias, chapéus e calçados. O hash cobre matrizes, cores e atributos visuais enviados às instâncias; o cenário não mede GPU nem FPS.

`npm run benchmark -- freight` mede o custo de localizar fretes durante atualizações de movimento com muitos motoristas e registros de entregas.

Em cidades maiores, o worker ajusta o intervalo dos estados completos conforme o custo de montá-los, até dois segundos. Posições e necessidades continuam sendo enviadas a cada 100 ms; comandos solicitam uma atualização completa imediata assim que a anterior é confirmada.

### Limite de contratações

A contratação ignora capacidades nulas ou negativas antes de selecionar candidatos. Isso corrige o uso de `slice` com índice negativo quando a equipe ultrapassava a capacidade após uma redução de postos, situação que podia contratar quase todos os desempregados de uma vez.

A cada rodada de contratação, as equipes também são reconciliadas com os vínculos dos cidadãos e com a capacidade atual. Desligamentos por excesso ficam no histórico; entregas já carregadas preservam sua posição e aguardam outro transportador, e faxinas voltam à fila. O panorama distingue **empregados / postos totais** de **vagas abertas**, contando somente postos em estabelecimentos ativos.


### Densidade dos painéis

Textos comuns usam 11 px e destaques numéricos, 16 px. Listas de pessoas, imóveis e históricos passaram de 43 para 32 px por registro; tabelas usam linhas de 19 px, botões e campos têm 20 px de altura e pares de rótulo/valor ocupam 18 px quando cabem na mesma linha. Margens e intervalos também foram reduzidos. A virtualização usa as mesmas alturas do desenho, preservando a rolagem e as áreas de clique. Colunas e indicadores aproveitam janelas menores; dicas mantêm os textos completos acessíveis quando houver corte.


### Independentes, campanhas e filiação

A maioria dos adultos começa sem partido. Na inicialização de referência com 256 moradores, há 29 filiados nos núcleos e nas candidaturas locais e 227 independentes. Convites de organização selecionam pessoas com interesse político e proximidade ideológica; a filiação não acompanha automaticamente todo novo adulto. Novas adesões respeitam um teto de 40% dos adultos, preservando um eleitorado majoritariamente independente.

Cada pessoa distingue filiação, simpatia e convencimento de campanha. As campanhas direcionam cerca de 85% do público sorteado aos independentes. Propostas relevantes para suas necessidades, afinidade, confiança no candidato, senso crítico, resultados anteriores e corrupção conhecida alteram o apoio. Repetir contatos em menos de três horas não acumula convencimento. Apoio eleitoral não exige filiação; adesão voluntária requer contatos continuados, interesse, afinidade e uma decisão rara. Independentes simpáticos a uma chapa também podem apresentar suas propostas em conversas.

A lealdade é revista diariamente pelo desempenho do partido, denúncias conhecidas e memórias políticas. Filiados decepcionados podem sair, com três dias de intervalo antes de uma nova adesão; ocupantes de cargos mantêm o vínculo durante o exercício. Fusões permitem que membros discordantes permaneçam independentes. Versões antigas que filiavam todos recebem uma migração única, preservando os ocupantes e pequenos núcleos. A interface de partidos mostra independentes e filiados; a ficha política apresenta simpatia, interesse, autonomia e contatos de campanha.

### Câmara proporcional à população

O percentual inicial é 5% da população viva: 256 moradores correspondem a 13 cadeiras, com arredondamento para cima. A população altera a quantidade de cadeiras automaticamente. Projetos legislativos permitem aumentar ou reduzir o percentual em 0,5 ponto, dentro dos limites já existentes de 5% a 12,5%; a execução passa pela votação e sanção/veto. O orçamento salarial continua global, dividido pelos membros. A interface informa o percentual e o número resultante de cadeiras.

### Instalação e manutenção da iluminação

Postes públicos seguem ruas com tráfego, além dos acessos dos edifícios, com espaçamento de sete tiles e busca de um tile próprio ao lado da rua. Até quatro instalações podem estar contratadas: três públicas e uma particular. O número de outras obras da construtora deixa de impedir a contratação de postes; a espera aumenta gradualmente sua prioridade de execução. Instalações públicas recebem prioridade suficiente para comprar materiais durante crises, mantendo custos, materiais entregues e trabalho real.

O reabastecimento é solicitado com seis horas de combustível restantes. Pode comprar óleo de qualquer empresa com estoque disponível e dá prioridade aos postes secos durante a noite. A iluminação começa quando o transportador termina o serviço, inclusive entre atualizações horárias. A demanda por moinhos considera instalações planejadas, produção e estoque. Proprietários pagam sua iluminação; a prefeitura paga a via pública. **Produção → Iluminação** mostra obra, combustível e pendências de estoque, transportadora, caixa ou rota.

### Inspetor de eventos e redimensionamento

Selecionar um evento abre uma janela própria, sem misturar seus detalhes à listagem do histórico. O inspetor mostra dados da ocorrência, envolvidos, causas e links; obras, fretes, votações e pesquisas apresentam também informações vinculadas. A ocorrência aberta permanece disponível se sair da retenção global. Eventos relacionados podem ser abertos em outras janelas; consultar o histórico de uma operação é uma ação explícita.

O marcador de redimensionamento é desenhado dentro da borda, usa a mesma área para o cursor e o arraste e tem precedência sobre a barra de rolagem. Janelas maximizadas não exibem esse marcador. Foram conferidas sintaxe e prévias do Canvas; o equilíbrio em partidas prolongadas ainda não foi acompanhado nesta alteração.

### Organização e campanhas de filiação

Nos dois dias anteriores à eleição da presidência da Câmara e no dia posterior, militantes disponíveis se deslocam até ruas movimentadas. Adultos independentes próximos podem ser abordados, com intervalo mínimo de seis horas entre contatos. Afinidade ideológica, confiança e amizade, distância física, habilidade social, empatia e qualidade da interação influenciam uma pequena chance de filiação (teto de 6% por abordagem). Necessidades urgentes têm prioridade. Há no máximo duas novas rotas e oito abordagens por hora; os registros recentes e suas probabilidades aparecem em Partidos e no inspetor de eventos. A filiação continua limitada a 40% dos adultos.

Pedidos de fundação dependem de amizade recíproca, confiança, proximidade ideológica e falta de representação nos partidos existentes. Há um pedido em tramitação por vez, com intervalo de três dias entre propostas e sete dias entre tentativas dos mesmos fundadores. Todos os adultos podem participar do veredito, com voto e justificativa individuais, inclusive abstenções. Dissidências preservam o vínculo com o partido de origem no histórico.

## Janelas de análise e metas eleitorais

A navegação abre o destino diretamente em uma janela independente. Partidos, contratos, terrenos, livros, projetos de lei e respostas de pesquisa têm dossiês próprios. O mesmo destino reutiliza sua janela; destinos diferentes podem ser comparados lado a lado. Não há botão de destacar ou duplicar a aba atual. As janelas continuam mostrando a simulação em andamento; não são capturas congeladas. Governo dispensa as barras de navegação superiores nas seções destacadas. Avaliação tem resumo, mudanças desde a posse, promessa e condições/penalidades; Promessas separa meta/resultado, indicadores, medições e acontecimentos.

O inspetor de eventos separa **Resumo**, **Detalhes** e **Linha do tempo**. O resumo mostra o fato, participantes e vínculos explícitos; detalhes distinguem dados registrados da situação atual. A linha do tempo agrupa registros por operação em ordem cronológica, com paginação e um trecho limitado a 240 registros próximos ao evento. Um vínculo de contexto não é apresentado como prova de causalidade. Cada histórico de operação pode abrir em sua própria janela.

Cada candidato conserva uma promessa principal com meta numérica variável conforme ambição, honestidade e variação individual. Metas maiores têm maior potencial de atenção, ponderado por relevância e credibilidade nas decisões dos eleitores; a cobrança também é maior se a promessa falhar. A meta e o ponto de partida aparecem na campanha, na memória dos moradores e nos relatos. O balanço influencia tanto reeleição pessoal quanto sucessores do mesmo partido; adversários podem cobrar o governo anterior do partido do candidato.

Indicadores de mandato são medidos por hora, mantendo a última observação de cada dia. O primeiro cumprimento guarda seu horário; cumprir no início rende mais que cumprir no fim. Superação é medida como avanço adicional sobre o avanço prometido (por exemplo: prometer dez unidades e entregar vinte é superar o avanço em 100%). Cumprimento, recuperação, superação e perda da meta geram eventos consultáveis.

## Popularidade pessoal e reputação partidária

Cada filiado/candidato tem um índice individual de popularidade (0–100), independente da aprovação do governo. Ele considera reputação pública, comunicação e capacidade, relações e família, afinidade ideológica, memória das campanhas, governos pessoais e escândalos conhecidos. É atualizado a cada seis horas com um painel distribuído de até 64 adultos; não equivale a uma pesquisa de intenção de voto. A ficha política detalha os componentes.

A indicação à prefeitura escolhe o elegível mais popular do partido; capacidade administrativa e ID apenas desempatam. O prefeito em exercício tem preferência enquanto puder concorrer legalmente, mesmo que outro filiado seja mais popular. O vice assume em morte/cassação conforme a sucessão existente e a candidatura também passa ao vice elegível se o titular ficar indisponível durante a campanha. Indicação, motivo e popularidade aparecem na campanha e no painel partidário.

Os partidos começam com reputação neutra de 50. Cada crime guarda as filiações dos envolvidos na data em que ocorreu, preservando a marca do partido de origem mesmo após trocas e liquidações. O partido que acolhe um envolvido recebe apenas 8% da penalidade equivalente do caso. Os efeitos dependem de descoberta, prova, gravidade e alcance público; crimes secretos não afetam os índices. Casos comprovados deixam marcas persistentes, sem reaplicar a mesma multa a cada atualização. Eleições consideram o histórico partidário; voto e lealdade também passam a considerar sua reputação. Partidos e a central de corrupção mostram a origem e os acolhimentos separadamente.

Mercados e quitandas ao ar livre usam bancas com toldos listrados, balcões e caixotes em 3D, agrupados em uma malha instanciada por estabelecimento. Canteiros ficam restritos a fazendas e detalhes rochosos a pedreiras. A vista 2D também identifica o comércio pelas coberturas listradas.

## Eleições presenciais e acompanhamento automático

Na campanha, uma janela automática acompanha a pesquisa mais recente e permite consultar as anteriores. As entrevistas continuam amostrais e suas intenções não entram nas urnas. No dia eleitoral, a votação abre às **8h na prefeitura**, fecha a entrada da fila às **18h** e atende até terminar quem chegou no horário. Abertura de votação e resultado final têm janelas próprias, abertas uma vez por fase; fechá-las não as faz reaparecer a cada quadro. As mesmas telas podem ser reabertas em Governo → Eleições.

O eleitorado é registrado na abertura. Cada adulto recebe um horário planejado para se deslocar; o trajeto usa os caminhos reais e a entrada da prefeitura. Necessidades urgentes, alimentação, cuidados infantis, entregas e serviços essenciais têm prioridade. Há novas tentativas para trajetos interrompidos ou indisponíveis. Nenhum morador é teleportado e nenhum voto é gerado à distância. A fila é atendida por urnas com dois minutos por eleitor; há pelo menos uma urna, aumentando uma a cada 240 adultos. Novas rotas eleitorais são limitadas a duas por minuto para distribuir o trabalho de navegação.

Cada voto para prefeito e vereador é decidido e contado quando o atendimento presencial termina. A janela de apuração mostra os votos efetivos, quem está a caminho ou na fila e o comparecimento. Quem não comparece fica registrado como abstenção com seu último motivo; mortes e saídas antes do voto também ficam identificadas. Se a prefeitura ficar indisponível ou não houver voto válido para prefeito elegível, a eleição é adiada preservando os registros. Candidaturas só são substituídas durante a campanha; votos já depositados não são transferidos para substitutos.

O resultado guarda o prefeito e vice, os vereadores efetivamente eleitos, votos por candidato e partido, horários e votos individuais, justificativas e não comparecimentos. Essa é uma visão do observador da simulação. A composição da Câmara registrada no resultado permanece histórica mesmo após mortes, substituições ou mudanças posteriores. A votação fecha antes de distribuir as cadeiras proporcionalmente; votos recebidos em tempo real não são projeções de cadeiras garantidas.

## Organização das janelas e execução do governo

Governo é um painel com acessos por assunto. Contratos e partidos são cadastros: clicar em uma linha abre o dossiê daquele registro. Navegar para uma seção de gestão, Câmara, pesquisa, medição, evento, livro ou ficha pessoal abre a janela do destino, preservando a janela anterior. A identidade do destino evita abrir várias cópias acidentais do mesmo registro. Pesquisas usam respostas individuais em blocos com cabeçalho, borda e divisões entre decisão, motivo e rejeições; os fatores numéricos ficam recolhidos e cada resposta também tem um dossiê. Votos individuais usam o mesmo agrupamento visual.

A prefeitura revisa o plano da promessa a cada seis horas. O plano articula projetos com vereadores, acompanha decisões e motivos de bloqueio, prioriza contratos existentes, mantém custeio de serviços municipais, contrata acessos/manutenção e encomenda alimentação pública conforme a meta. Cadeias como floresta → papel → publicação e girassol → moinho → transporte são planejadas pelas etapas ausentes. Produção, emprego, transporte e obras continuam físicos e pagos: a rotina não cria recursos nem marca metas como cumpridas por decreto. Há no máximo dois projetos de lei do plano em tramitação; propostas semelhantes e contratos existentes são acompanhados em vez de duplicados. O custeio usa o tesouro e preserva a reserva essencial.

Promessas e a avaliação mostram as medidas efetivas, seus contratos, projetos de lei e pendências. Apresentar uma proposta por si só não melhora a aprovação. Contratos/custeio/entregas reais podem render até seis pontos de iniciativa, enquanto a meta está pendente. O avanço parcial rende até doze pontos. A cobrança de atraso começa depois do primeiro quarto do mandato e aumenta gradualmente até o prazo final. Pioras continuam descontando, com amortecimento de quedas correlacionadas ao arranque da cidade e limite conjunto de −25 pontos para mudanças; melhoras podem somar até 40. Conclusão, rapidez e superação continuam com seus bônus, e corrupção e vetos mantêm suas penalidades.

A aprovação individual nas pesquisas também parte da referência neutra de 50: o índice geral entra como desvio em relação a 50, combinado com a situação pessoal de alimentação, moradia, trabalho e felicidade. Isso elimina o desconto artificial que antes multiplicava a nota neutra por 65% antes de considerar as necessidades do entrevistado.

### Mobilidade individual, saúde e lazer

A antiga cadeia automotiva foi convertida em quadros, rolamentos, rodas, correntes, selins e plataformas. Montadoras e oficinas produzem bicicletas, bicicletas de carga, patinetes e skates preservando fabricante, modelo, lote e fornecedores. Lojas vendem unidades reais; locadoras alugam bicicletas por viagem. Equipamentos aceleram o cidadão nas ruas, acompanham caminhos terrestres e são levados a pé fora delas. Não há voo, tanque ou abastecimento. Reparos usam peças entregues fisicamente.

Em **Transportes → Frota / Modelos / Aluguel** é possível acompanhar a cadeia. **Cidade → Saúde e lazer** mostra equipe presente, capacidade, ocupação e impedimentos de atendimento. Hospital, parque público, centro esportivo, biblioteca e teatro têm demanda e planejamento municipal de obras, respeitando alimentos, caixa e o orçamento executivo. Hospitais e clínicas consomem medicamentos reais; hospitais também usam sabão. Bibliotecas precisam de livros e preservam seu acervo. Atendimento depende de funcionários presentes, com limite de usuários simultâneos.

### Personagens 3D por quadros OBJ

O renderizador usa os arquivos de `data/model/idle/`, `data/model/run/` e `data/model/use/` para repouso, deslocamento e ações. Os nove OBJ são carregados uma vez; cada quadro compartilha geometria e material entre os cidadãos, com cores individuais por instância. A orientação acompanha o deslocamento, a pausa congela a animação e os personagens continuam ocultos dentro dos prédios. Bicicletas usam uma pose fixa da ação disponível, pois o conjunto não contém uma animação própria de pedalada. Seleção, bandeiras e marcadores de atividade são mantidos. Enquanto os modelos carregam, ou caso um arquivo falhe, os sprites existentes continuam disponíveis. O renderizador 2D mantém sua representação anterior.

### Bicicletários, procedência e cadeia pública inicial

A fundação inclui dois bicicletários e uma cadeia municipal de mobilidade: extração e beneficiamento, madeira, borracha, tecido, componentes, montagem, loja e oficina. Os estabelecimentos recebem capital real do tesouro e reservas iniciais de insumos registradas no balanço de materiais; os produtos novos continuam exigindo trabalho e peças transportadas. Patinetes têm receita, unidades físicas e modelos próprios.

Em **Transportes → Bicicletários**, cada vaga mostra o equipamento, proprietário e estado de reserva. A viagem reserva uma vaga próxima quando disponível, libera a origem ao montar, estaciona e conclui o trecho final a pé. Sem vaga próxima, o equipamento fica junto ao destino e aparece como estacionado fora de bicicletário. Cancelamentos liberam reservas. Novas instalações dependem de orçamento, materiais e construção.

Clicar numa bike ou patinete abre sua ficha: proprietário e antigos donos, marca, modelo, lote, fabricantes e revisões dos componentes, reparos e peças aplicadas, localização e estacionamento. Equipamentos de fundação/importados indicam explicitamente quando não há procedência registrada das peças. A animação de corrida agora avança por distância efetivamente percorrida, permanecendo congelada quando o cidadão está bloqueado ou parado.

### Cores, pintura e personalização

Cada cidadão tem afinidades individuais por cores, usadas ao escolher roupas, imóveis e veículos. A ficha pessoal tem uma aba **Cores**, com preferências e compras de tinta. Fábricas de tintas alternam uma paleta própria e atendem encomendas de cores hexadecimais com adicional de 75%; óleo, argila, ervas, trabalho e transporte continuam necessários.

A aba **Pintura** de um prédio contrata uma construtora para pintar os cômodos do proprietário escolhido. A ficha de uma bicicleta ou patinete tem **Pintura e bandeiras**: o proprietário leva o veículo à oficina, que usa tinta de seu estoque ou tinta entregue pelo cliente, cobra o serviço e emprega um mecânico. A procedência da tinta e o histórico de pintura ficam registrados. Bandeiras montadas são itens físicos e retornam ao proprietário ao serem retiradas; militantes também carregam na bicicleta suas bandeiras de campanha.

As paredes usam cores lisas, preservando o dither da iluminação. A pose na bicicleta permanece fixa em `use/1`; o deslocamento usa interpolação cúbica monotônica entre amostras da simulação para manter continuidade de velocidade sem prever posições além das recebidas.

### Células de atividade e cores dos fundadores

Novos partidos escolhem a cor principal pela afinidade conjunta dos fundadores, com peso igual e preferência por um consenso. A cor dos símbolos considera os mesmos gostos e precisa contrastar com o fundo. Os partidos iniciais usam seu primeiro núcleo de filiados como fundadores; a ficha do partido registra a origem das cores.

Trabalho, banheiro e alimentação exigem chegar à célula correspondente. `indoorLocation.position` e seu percurso registram a circulação interna e as mudanças de andar; o ponto externo permanece na entrada para a navegação da cidade. Postos de trabalho e cômodos reservam suas vagas. Fazendeiros cultivam e colhem célula por célula, construtores percorrem a área da obra e vereadores precisam alcançar o plenário para contar no quórum. A ficha pessoal mostra a célula da atividade e o percurso interno.

### Mercado e riquezas

O botão **Mercado e riquezas** da barra superior abre um painel com seis abas: panorama, pessoas, empresas, localizações, mercado e vendas. Clique em uma pessoa ou empresa para examinar caixa, poupança, reservas, imóveis, terrenos, estoques, bens móveis, dívidas e participações; clique em um local ou produto para descobrir seus titulares. Os detalhes permitem abrir as fichas e localizar bens no mapa. A busca e a paginação ajudam a consultar cidades grandes.

O patrimônio usa os preços atuais dos produtos, a conservação dos bens e os valores registrados dos imóveis e terrenos. As empresas aparecem com seu patrimônio direto; no ranking pessoal, esse patrimônio é repartido entre os sócios. Poupanças e reservas continuam pertencendo ao cliente, incluindo a verba municipal de obras. Cargas reservadas não se repetem no estoque do destino. Créditos e dívidas se compensam no balanço geral. Caixa externo fica separado do dinheiro local; ruas e recursos naturais ainda não extraídos não recebem avaliação monetária. A distribuição mostra patrimônio mediano, concentração de Gini e participação dos 10% mais ricos.

O diário comercial guarda até 600 pagamentos recentes de varejo, atacado, serviços, imóveis e aluguéis, separadamente do histórico de salários e impostos. Cada operação preserva comprador, vendedor, valor, momento, produto e quantidade quando informados pelo sistema, com acesso ao evento correspondente. Reservas de frete e estornos não são vendas. O painel recalcula os valores no máximo a cada 750 ms enquanto estiver aberto; o diário acompanha a sincronização incremental da simulação.

### Trabalho e comércio com o exterior

As vagas agrícolas acompanham a área cultivável (até 32 postos); fazendeiros percorrem as células, dão prioridade à colheita madura e iniciam outras áreas antes de repetir o mesmo campo. A pedreira escolhe rocha acessível e, quando esgota uma célula, abre terreno para alcançar novos depósitos. Fretes consideram a capacidade das bicicletas de carga, reencontram transportadoras e repartem cargas sem perder materiais ou procedência; entregas antigas ganham prioridade. Funcionários presentes em seu posto recebem salário mesmo enquanto aguardam matéria-prima ou clientes. Refeitórios respeitam a prioridade de outras necessidades urgentes e a espera por vaga tem limite. A prefeitura inicial ganha andares e mais cômodos reais para refeições, banheiros e atendimento quando a população é maior.

A economia externa começa com 2% da base monetária inicial, transferidos do tesouro, e também recebe pagamentos por sementes e outras compras externas. Saldos de importações de veículos também podem financiar essas compras. Clientes externos compram excedentes de matérias-primas e componentes diretamente dos produtores, respeitando reservas para a demanda local. O valor é transferido da reserva externa ao vendedor; se a reserva estiver vazia, as exportações aguardam novos recursos. A operação não emite moeda nem altera o índice monetário por si só, embora preços individuais ainda possam variar conforme oferta e procura. As exportações aparecem no histórico de vendas e em **Mercado e riquezas**.

### Otimização de simulação e renderização — 05/11/2026

Em um perfil local de 1.024 moradores (seed 1337, mapa 128×128), as venezianas passaram de seis malhas instanciadas para duas por orientação, combinando painel e ripas com cores por vértice. Na mesma vista de 28 prédios, as chamadas de fachada caíram de 202 para 160. As venezianas continuam abrindo e fechando; os cidadãos e as roupas continuam em 3D.

O recálculo das sombras mantém a atualização de um segundo em condições normais, mas exige ao menos 12 quadros entre passagens quando o renderizador está lento. Um deslocamento de câmera de três tiles ainda atualiza as sombras imediatamente. Um perfil anterior, com 1.024 cidadãos projetados, observou 25–31 FPS, 30–36 ms de CPU por quadro e 12–14 ms no render WebGL; a cena tinha cerca de 1,58 milhão de triângulos. Uma repetição posterior no Firefox local ficou entre 15–23 FPS e 41–59 ms de CPU por quadro, com 13–22 ms no render WebGL. Esses números variam por ambiente e não substituem uma medição em celulares antigos.

As rotas de busca de emprego e banheiro que se acumulavam no mesmo minuto foram distribuídas por cidadão. No perfil determinístico de 1.024 moradores, o minuto 721 passou de 646 para 13 buscas de rota; o custo medido da escolha de tarefas caiu de 190 para 6 ms e o da busca de banheiro de 87 para 3 ms. A revisão de vagas no minuto 724 caiu de 61 para 15 ms. A pesquisa emergencial de emprego continua imediata, e as necessidades urgentes de banheiro não aguardam a distribuição.

O benchmark de snapshots com seed 1337 e 1.024 moradores mediu 167 ms para codificar e 32 ms para aplicar o pacote de 1,60 MB. O hash do estado da simulação e do espelho coincidiu. Um perfil anterior registrou pico de 172 ms no worker até o minuto 743; uma repetição determinística posterior encontrou 363 ms no minuto 481. Portanto, o primeiro valor não é um limite confiável: ainda há picos de simulação a reduzir. Os identificadores de versão do worker, estado e simulação foram alinhados para impedir que a página carregue a lógica antiga em cache.

Uma rodada gráfica adicional unifica as peças dos batentes externos em uma malha por prédio: o detalhe de pedra agora compartilha a configuração de sombras do restante do batente, mantendo as duas cores e as sombras. No perfil determinístico de 1.024 moradores (seed 1337, arquipélago, mapa 128×128), a vista registrou 25 chamadas para 25 batentes externos; antes, cada batente era separado em duas malhas por causa das flags de sombra. A cena manteve os modelos 3D e contabilizou 993 cidadãos projetados, 1,34 milhão de triângulos e 729 chamadas de desenho. A preparação estável do quadro ficou em 40,8 ms de CPU, dos quais 13,6 ms na submissão WebGL. A criação inicial da cidade ainda apresentou um pico de vários segundos ao montar prédios e terreno; essa inicialização continua sendo um alvo de otimização.

Na rodada de 5 de novembro, o benchmark determinístico de 1.024 moradores passou de 18,38 s para amostras entre 15,73 e 16,99 s em 360 atualizações; o hash do estado permaneceu idêntico. No minuto 542, o passo de política caiu de 99,7 ms para 71,1 ms; o cálculo de indicadores do mandato foi reunido em passagens únicas, e as pontuações de vagas são calculadas uma vez por candidato. O benchmark de sincronização 3D reduziu de 81,4 para 68,3 ms em 300 quadros no mesmo cenário sintético. Ele exercita a expansão do lote de suportes até 128 instâncias (96 visíveis), além de 72 escadas, 48 pisos e 12 lajes, com hash igual. Essa carga mede CPU e invalidação de lotes, não FPS nem GPU. Os testes de contratação agora inicializam a Secretaria do Trabalho e avançam entrevista e prazo de resposta antes de esperar a contratação; 11 testes de carreira e desempenho passaram.

Na rodada seguinte, a rede de ruas conectadas e as áreas de acesso dos lotes passaram a ser reutilizadas enquanto mapa, ocupação, prédios e geometria dos lotes permanecem iguais. Com seed 1337 e 1.024 habitantes, 360 atualizações caíram de 16,43 s para amostras entre 14,26 e 14,66 s; o p95 caiu de 113,7 ms para 92,5–98 ms e o máximo observado de 241 ms para 160–177 ms. O hash do estado ficou idêntico (`4a47f58a…638eea7`). O perfil da fase de obras no minuto 665 caiu de 61,4 ms para 19,0 ms. Os testes de desenvolvimento, acesso à construção e pontes passaram (18/18). Na rodada atual, a coleta de demanda calcula as métricas de lixo uma vez para os três serviços de resíduos e evita avaliar serviços fora do escopo solicitado; mais medições são necessárias para separar o ganho dessa parte da variação normal do benchmark.

### Avanço rápido ff e rotinas

Depois de 32x, a barra de velocidade e o atalho **+** oferecem **ff**, com meta de 64x e indicação da velocidade efetivamente alcançada. O modo reduz a frequência de revisões de viagens e sono previsíveis, encontros novos e dispersão de aglomerações; preserva os cidadãos individuais e o processamento por minuto de produção, pagamentos e ocorrências críticas. **−** retorna a 32x.

Serviços conhecidos passam a fazer parte da rotina dos moradores. Transportadoras agrupam pedidos comerciais compatíveis respeitando a capacidade total, mantendo cada estoque e pagamento separado. O acesso comum a cômodos usa reserva e tempo de percurso; observar o interior restaura a circulação detalhada. Veja o [planejamento e os compromissos de detalhe](docs/plano-mecanicas-ff.md).

### Mundo online (multi-cidades entre jogadores)

Cada cliente pode conectar seu mundo single-player a um servidor e abrir rotas de comércio e migração com as outras cidades conectadas. Veja o [plano e o estado](docs/plano-multicity-online.md).

```bash
node server/world_server.mjs --port 8787 --data server/data   # servidor do mundo
```

No jogo, abra **Mundo, comércio e migração** e clique em **CONECTAR AO SERVIDOR** (`ws://localhost:8787` por padrão). Cada cidade mantém seu relógio local; o servidor coordena embarques, entregas e migração e persiste um ledger que retoma transferências quando uma cidade se reconecta. Sem dependências externas: o servidor Node implementa o WebSocket (RFC 6455) internamente.

### Resposta do governo à desaprovação

A cada seis horas simuladas, a gestão identifica e compara as perdas reais no cálculo da aprovação. Problemas do mesmo indicador são agrupados; efeitos positivos, limites contábeis e escândalos não viram demandas artificiais por serviços. A prioridade recebe medidas pela agenda existente: projetos na Câmara, obras, custeio e revisão fiscal, respeitando orçamento, reserva essencial e tramitação. Serviços funerários e estrutura da Justiça recebem apoio material, sem interferência nas decisões judiciais.

A promessa eleitoral continua sendo executada separadamente. A resposta não cria outra promessa nem concede bônus por iniciativa. A gestão acompanha a mudança do indicador e da perda de aprovação; após um dia sem melhora, permite que outro problema urgente receba atenção. O painel de governo mostra diagnóstico, prioridade, pendências e revisões recentes. Aprovação só muda pelos resultados e regras existentes.

### Cores das gramas

A grama combina verde escuro, verde médio, verde claro, oliva, amarelo-palha e laranja-cobre em manchas definidas, com faixas estreitas de transição determinadas pela semente do mundo. Os verdes têm tons quentes e contraste moderado; uma minoria de folhas mistura palha, verde claro e verde escuro à cor predominante. As lâminas usam a fotografia CC0 Leafy Grass, da Poly Haven, com os tons ajustados à paleta de cada região. A terra aparece entre as folhas de perto. Quando a câmera recua e a quantidade de lâminas 3D diminui, a mesma textura preenche os intervalos para a cobertura não parecer rala. As folhas são finas, afiladas e levemente curvas, com larguras variadas e raízes em tons terrosos; altura e densidade continuam independentes da cor. O cobre é claro e menos frequente, e a proximidade da água favorece os verdes. A paleta permanece estável ao cortar a grama, mover a câmera ou pavimentar ruas e também aparece no 2D. A [prévia das gramas](tests/grass_palette_preview.html) permite comparar o chão, as folhas, as distâncias e outras sementes.

### Superfície das pedras

As pedras usam scans fotográficos CC0 do Poly Haven em 2048×2048: Rock 06 nos afloramentos, Dark Rock 02 nas montanhas e Rock Boulder Dry nos picos. Os nove mapas PBR ficam em `data/textures/rocks/`, com fontes, autores e licença registrados em `sources.json`. Cor, normais OpenGL, rugosidade e oclusão acompanham a mesma projeção contínua no mundo, inclusive nas encostas e faces verticais, na escala física dos scans. Cada conjunto é carregado uma vez e compartilhado pelas tiles e câmeras. A cor fotográfica preserva seus detalhes sem a quantização retrô. Deslocamentos do scan se misturam em manchas contínuas para reduzir a repetição, mantendo cor, normais e rugosidade alinhadas. Montanhas e picos recebem relevo compartilhado e misturam seus minerais gradualmente com a rocha da base, sem recortes escuros por tile. A geometria dos afloramentos baixos é preservada. As bordas compartilhadas permanecem fechadas e a altura de caminhada acompanha os triângulos renderizados. A [prévia das pedras](tests/stone_lighting_preview.html) permite comparar os três scans, o maciço com montanhas e picos, a variação da textura, aproximações, faces e luz de dia, fim de tarde e noite, com ou sem relevo e umidade.

O jogo usa texturas CC0 para a praia, a terra exposta, as lavouras, os canteiros de obra e os resíduos de terra e areia deixados por passos e pneus. Folhas e troncos usam um atlas com fotografia e relevo. Barcos e cais usam madeira e metal. Ninhos e coberturas dos parques usam palha. As sacolas de resíduos e as lixeiras usam plástico. A trama do algodão aparece também nas roupas, bandeiras e velas, preservando as estampas. Reboco, madeira e metal dão detalhe às fachadas, e um mapa gerado no projeto dá irregularidades aos vidros. Móveis, equipamentos e barracas combinam madeira, metal e tecidos. Bicicletas, patinetes, skates e carrinhos mantêm suas cores individuais sobre os mapas compartilhados. Veja a [prévia das superfícies](tests/cc0_surfaces_preview.html), a [galeria de roupas](tests/clothing_fit_preview.html) e as [fontes e instruções de reprodução](data/textures/surfaces/README.md).

### Estradas de barro visuais

Estradas de barro continuam com as mesmas regras de navegação, velocidade, desgaste, custos, manutenção e geometria. Cortes de nível e muros de arrimo aparecem tanto em ruas de barro quanto pavimentadas, sem gerar corrimãos na transição entre as duas superfícies. Na renderização, usam a superfície natural correspondente — grama, colina ou areia — sem uma textura própria de estrada. As partes ainda não pisadas conservam a vegetação; pegadas, rodas e cascos arrastados deixam marcas permanentes somente dentro das células de estrada de barro. Fora delas, a grama e a areia mantêm seus prazos normais de recuperação. Resíduos transportados pelas pessoas também permanecem nas estradas de barro e não são apagados por novas pisadas. Fora delas, continuam temporários.

O desgaste permanente usa um atlas separado na GPU, sem leitura de volta para a CPU. Pavimentar ou remover uma estrada limpa suas marcas permanentes. Como os demais rastros visuais, essas marcas pertencem à sessão de renderização e reiniciam ao recarregar a cidade; não integram o save.

### Vida e gestão no modo jogável

Durante o controle de um personagem, clique com o botão direito na estrutura, pessoa, objeto ou terreno. O menu mostra o nome do alvo e oferece **Andar até aqui**, serviços, compras, vendas e outras ações disponíveis. Quantidade e valor podem ser ajustados no próprio menu; o personagem se desloca antes de executar uma ação presencial. Para viajar em um veículo próprio, escolha-o no menu contextual e clique no chão para definir o destino.

Pressione **G** para abrir **Vida e gestão** quando precisar configurar detalhes da administração. As abas permitem:

- Comprar, vender, presentear, guardar, largar e recolher mercadorias; escolher roupas e equipamentos; fabricar com insumos próprios na oficina onde trabalha.
- Comprar terrenos e moradias; contratar construção, ampliação, reforma e demolição; instalar ou retirar móveis adicionais.
- Abrir e financiar empresas; definir vagas, salários, formação, seleção manual, preços e encomendas; negociar participações.
- Depositar, sacar, solicitar crédito e amortizar dívidas; comprar veículos disponíveis e escolher trajetos terrestres ou aquáticos.
- Conversar, flertar, propor namoro, casar, separar e planejar filhos; trabalhar no emprego ou numa obra vinculada.
- Entrar em estabelecimentos e escolher cômodos e andares. Entradas privadas sem autorização exigem confirmação e geram a ocorrência correspondente.
- Filiar-se, aceitar candidaturas e exercer o mandato do próprio personagem. Vereadores podem comparecer à Câmara e declarar votos; o prefeito pode apresentar solicitações, contratar obras autorizadas e vetar projetos.

As operações usam dinheiro, estoque, propriedade e contratos reais da cidade. Atendimento presencial exige chegada ao destino e nova conferência das condições. Crédito mantém as regras bancárias; relações exigem consentimento; obras exigem recursos e trabalho. Votos do jogador contam somente com presença e quorum. A simulação não escolhe o voto de um vereador sob controle manual.
