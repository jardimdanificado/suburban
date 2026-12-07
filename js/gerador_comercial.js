// Textos comerciais usam o produto informado e contextos compatíveis com seu
// uso. Preços seguem a economia do jogo: valores inteiros em centavos.
const CONTEXTOS = {
  alimentacao: [
    {pergunta: 'O que vai na próxima receita?', uso: 'completar a despensa', foco: 'Sua cozinha', ideia: 'novas receitas'},
    {pergunta: 'Já fez a lista do mercado?', uso: 'preparar as refeições da semana', foco: 'Sua mesa', ideia: 'as combinações do dia a dia'},
    {pergunta: 'Vai cozinhar para quem hoje?', uso: 'montar o próximo cardápio', foco: 'Cada ingrediente', ideia: 'novas combinações'},
  ],
  refeicoes: [
    {pergunta: 'Chegou a hora do almoço?', uso: 'fazer a pausa para comer', foco: 'Sua pausa', ideia: 'o prazer de sentar à mesa'},
    {pergunta: 'O que vai comer hoje?', uso: 'resolver a próxima refeição', foco: 'A hora de comer', ideia: 'um lugar à mesa'},
    {pergunta: 'Vamos combinar a próxima refeição?', uso: 'reunir a turma à mesa', foco: 'Uma mesa compartilhada', ideia: 'bons encontros à mesa'},
  ],
  bebidas: [
    {pergunta: 'O que vai acompanhar a conversa?', uso: 'acompanhar o próximo encontro', foco: 'Sua conversa', ideia: 'uma pausa para os encontros'},
    {pergunta: 'Já escolheu o que servir?', uso: 'compor a seleção de bebidas', foco: 'Cada encontro', ideia: 'novas combinações à mesa'},
    {pergunta: 'Vai reunir a turma?', uso: 'completar a mesa de bebidas', foco: 'Sua mesa de bebidas', ideia: 'momentos em companhia'},
  ],
  moda: [
    {pergunta: 'Que tal mudar a combinação?', uso: 'compor seu próximo visual', foco: 'Seu estilo', ideia: 'novas combinações'},
    {pergunta: 'O que combina com você?', uso: 'renovar as escolhas do guarda-roupa', foco: 'Seu guarda-roupa', ideia: 'a liberdade de vestir'},
    {pergunta: 'Que visual vai usar no próximo passeio?', uso: 'expressar seu jeito de vestir', foco: 'Seu jeito de vestir', ideia: 'novas possibilidades no vestir'},
  ],
  limpeza: [
    {pergunta: 'Dia de cuidar da limpeza?', uso: 'organizar a rotina de limpeza', foco: 'O cuidado diário', ideia: 'a atenção aos detalhes'},
    {pergunta: 'O que falta na lista da limpeza?', uso: 'completar os materiais de limpeza', foco: 'Sua rotina de limpeza', ideia: 'cada etapa do cuidado'},
    {pergunta: 'Vamos cuidar da casa?', uso: 'cuidar da limpeza dos ambientes', foco: 'Cada ambiente', ideia: 'o cuidado com a casa'},
  ],
  casa: [
    {pergunta: 'Como você quer deixar seu espaço?', uso: 'compor os ambientes da casa', foco: 'Seu espaço', ideia: 'novas formas de morar'},
    {pergunta: 'Pensando no próximo canto da casa?', uso: 'renovar a composição da casa', foco: 'Cada canto', ideia: 'o seu jeito de morar'},
    {pergunta: 'Já imaginou a casa do seu jeito?', uso: 'dar forma às ideias para sua casa', foco: 'Sua casa', ideia: 'as escolhas de cada ambiente'},
  ],
  construcao: [
    {pergunta: 'Vai tirar a obra do papel?', uso: 'planejar a próxima etapa da obra', foco: 'Seu projeto', ideia: 'novas construções'},
    {pergunta: 'O que falta para a reforma?', uso: 'completar a lista de materiais', foco: 'Cada etapa da obra', ideia: 'os detalhes do projeto'},
    {pergunta: 'Já conferiu os materiais da obra?', uso: 'preparar os materiais da reforma', foco: 'Sua reforma', ideia: 'novas possibilidades para a reforma'},
  ],
  ferramentas: [
    {pergunta: 'Qual é o próximo reparo?', uso: 'preparar os próximos trabalhos', foco: 'Seu trabalho', ideia: 'a atenção a cada tarefa'},
    {pergunta: 'O que falta na oficina?', uso: 'completar os equipamentos da oficina', foco: 'Sua oficina', ideia: 'novos projetos'},
    {pergunta: 'Vamos organizar as ferramentas?', uso: 'equipar sua bancada de trabalho', foco: 'Cada tarefa', ideia: 'os detalhes do trabalho'},
  ],
  mobilidade: [
    {pergunta: 'Qual vai ser o próximo trajeto?', uso: 'planejar seus deslocamentos', foco: 'Seus caminhos', ideia: 'novos trajetos'},
    {pergunta: 'Como você quer circular pela cidade?', uso: 'escolher como circular pela cidade', foco: 'Seu percurso', ideia: 'as escolhas de cada viagem'},
    {pergunta: 'Já pensou no próximo passeio?', uso: 'preparar seus passeios', foco: 'Cada trajeto', ideia: 'novas formas de circular'},
  ],
  cultura: [
    {pergunta: 'Qual vai ser a próxima leitura?', uso: 'abrir espaço para a leitura', foco: 'Sua leitura', ideia: 'novas descobertas'},
    {pergunta: 'Quer conhecer outras ideias?', uso: 'explorar novas ideias', foco: 'Sua curiosidade', ideia: 'outras histórias'},
    {pergunta: 'Já reservou um tempo para ler?', uso: 'compor seu canto de leitura', foco: 'Cada página', ideia: 'novos assuntos'},
  ],
  agricultura: [
    {pergunta: 'O que vai plantar na próxima estação?', uso: 'planejar o próximo cultivo', foco: 'Seu cultivo', ideia: 'novos plantios'},
    {pergunta: 'Já preparou a lista para a horta?', uso: 'preparar o cuidado com a horta', foco: 'Sua horta', ideia: 'cada etapa do cultivo'},
    {pergunta: 'Vamos cuidar do próximo plantio?', uso: 'organizar os materiais do plantio', foco: 'Cada canteiro', ideia: 'o cuidado com a terra'},
  ],
  industria: [
    {pergunta: 'O que falta para a próxima produção?', uso: 'planejar a próxima etapa da produção', foco: 'Sua produção', ideia: 'novos projetos'},
    {pergunta: 'Já conferiu a lista de insumos?', uso: 'completar os insumos do trabalho', foco: 'Cada etapa', ideia: 'os detalhes da produção'},
    {pergunta: 'Vamos organizar o próximo lote?', uso: 'preparar os materiais de produção', foco: 'Seu trabalho', ideia: 'novas possibilidades de produção'},
  ],
  saude: [
    {pergunta: 'Já conferiu sua lista de cuidados?', uso: 'organizar sua rotina de cuidados', foco: 'Seu cuidado diário', ideia: 'a atenção à saúde'},
    {pergunta: 'O que falta na rotina de cuidados?', uso: 'completar sua lista de cuidados', foco: 'Sua rotina', ideia: 'o cuidado de cada dia'},
  ],
  generico: [
    {pergunta: 'O que falta na sua lista?', uso: 'completar sua próxima compra', foco: 'Sua escolha', ideia: 'novas possibilidades'},
    {pergunta: 'Já escolheu sua próxima compra?', uso: 'encontrar uma opção para sua lista', foco: 'Cada escolha', ideia: 'os planos do dia a dia'},
    {pergunta: 'Vamos conferir as opções?', uso: 'renovar suas escolhas', foco: 'Seus planos', ideia: 'a liberdade de escolher'},
  ],
};

const PRODUTOS_POR_CATEGORIA = {
  alimentacao: 'arroz feijao milho mandioca maca banana laranja tomate cebola alface coentro cenoura batata abobora trigo cevada uva leite queijo ovos farinha massa conserva oleo carne_bovina carne_suina carne_ovina carne_caprina carne_ave file_peixe peixe',
  refeicoes: 'pao marmita marmita_simples marmita_rustica marmita_peixe petisco refeicao',
  bebidas: 'cafe suco bebida alcool cerveja vinho tequila',
  moda: 'roupas calcados joias_artesanais',
  limpeza: 'sabao',
  casa: 'moveis ceramica',
  construcao: 'pedra madeira tabuas tijolos areia vidro tinta',
  ferramentas: 'ferramentas faca cesta carrinho',
  mobilidade: 'bicicleta bicicleta_carga patinete patins skate capacete canoe launch ferry cargo',
  cultura: 'livros jornais panfletos',
  agricultura: 'sementes adubo fezes',
  industria: 'carvao minerio ferro argila fibras tecido papel bauxita aluminio aco resina borracha rolamentos quadro plataforma rodas corrente selim pecas botas cordas casco_naval mastros velas ferragens_navais couro la canhamo grao_cafe cana folha_tabaco flor_cannabis lupulo agave',
  saude: 'ervas remedio',
};
const categoriaPorId = new Map(Object.entries(PRODUTOS_POR_CATEGORIA)
  .flatMap(([categoria, ids]) => ids.split(' ').map(id => [id, categoria])));
// Um produto pronto não recebe a chamada de seu insumo. Dentro de cada perfil,
// perguntas, usos e imagens de venda podem se combinar sem trocar de atividade.
const perfil = (categoria, ids, perguntas, usos, focos, ideias) => ({
  categoria, ids: ids.split(' '), perguntas: perguntas.split('|'), usos: usos.split('|'),
  focos: focos.split('|'), ideias: ideias.split('|'),
});
const PERFIS = [
  perfil('alimentacao', 'arroz feijao milho mandioca batata abobora trigo cevada farinha massa',
    'O que vai na próxima receita?|Já escolheu os ingredientes do almoço?|Como vai combinar os ingredientes?|O que falta para cozinhar?',
    'preparar as refeições da semana|completar a despensa|planejar o cardápio da casa|combinar os ingredientes da próxima receita',
    'Sua cozinha|Sua mesa|O preparo das refeições|Cada receita',
    'novas receitas|as combinações do dia a dia|o cuidado com o preparo|a escolha dos ingredientes'),
  perfil('alimentacao', 'maca banana laranja uva maracuja caju goiaba manga abacaxi acerola coco',
    'Que fruta vai escolher hoje?|O que vai compor a próxima salada de frutas?|Já pensou nas frutas da semana?|O que falta na fruteira?',
    'compor a fruteira|variar as frutas à mesa|preparar receitas com frutas|escolher as frutas da semana',
    'Sua fruteira|A mesa do dia a dia|Sua seleção de frutas|As receitas com frutas',
    'as frutas de cada dia|novas combinações com frutas|a variedade na fruteira|os sabores das frutas'),
  perfil('alimentacao', 'tomate cebola alface coentro cenoura couve pepino pimentao',
    'O que vai na próxima salada?|Já escolheu os ingredientes do tempero?|Como vai compor a próxima receita?|O que falta na lista de hortaliças?',
    'compor saladas e acompanhamentos|selecionar os ingredientes da receita|planejar os temperos da cozinha|variar as hortaliças nas refeições',
    'Sua salada|Os ingredientes da cozinha|O preparo do dia|Sua lista de hortaliças',
    'as combinações da cozinha|os temperos de cada receita|a variedade à mesa|os ingredientes do dia a dia'),
  perfil('alimentacao', 'tilapia pacu robalo cavala file_peixe peixe',
    'Vai preparar peixe na próxima refeição?|Como vai compor a receita com peixe?|Já escolheu o pescado da receita?|O que vai acompanhar o peixe?',
    'preparar receitas com pescado|planejar uma refeição com peixe|escolher o pescado da cozinha|compor o cardápio com peixe',
    'Sua receita de peixe|O preparo do pescado|O cardápio com peixe|Sua cozinha',
    'as receitas com pescado|as combinações à mesa|o planejamento da refeição|os ingredientes do preparo do pescado'),
  perfil('refeicoes', 'pao marmita marmita_simples marmita_rustica marmita_peixe petisco refeicao',
    'Chegou a hora de comer?|O que vai comer na próxima pausa?|Já escolheu a próxima refeição?|Vamos fazer uma pausa à mesa?',
    'resolver a próxima refeição|fazer a pausa para comer|reunir a turma à mesa|planejar a hora do almoço',
    'Sua pausa para comer|Sua refeição|Uma mesa compartilhada|A hora do almoço',
    'o encontro à mesa|as escolhas da próxima refeição|a pausa do dia|os momentos de comer em companhia'),
  perfil('bebidas', 'cafe',
    'O café vai acompanhar qual conversa?|Já reservou uma pausa para o café?|Com quem vai tomar café?|Como será a próxima pausa para o café?',
    'acompanhar a conversa com café|planejar a pausa para o café|compor a mesa do café|reunir companhia na hora do café',
    'Sua conversa|Sua pausa para o café|A mesa do café|Cada encontro',
    'os encontros em torno do café|a pausa para conversar|as conversas à mesa|a companhia na hora do café'),
  perfil('bebidas', 'suco',
    'O que vai acompanhar a próxima refeição?|Já escolheu o suco da mesa?|Como vai compor sua seleção de sucos?|Qual suco vai levar para o encontro?',
    'acompanhar a refeição com suco|compor a seleção de sucos|planejar o que servir à mesa|escolher o suco do próximo encontro',
    'Sua mesa de sucos|A escolha do suco|Seu encontro à mesa|Sua próxima refeição',
    'as combinações com sucos|as escolhas para servir|os encontros à mesa|os acompanhamentos da refeição'),
  perfil('moda', 'calcados',
    'O que vai calçar no próximo passeio?|Já pensou nos calçados do seu visual?|Que calçado combina com sua escolha?|Como vai completar o visual?',
    'escolher o que calçar|compor seu visual com calçados|renovar as escolhas da sapateira|planejar os calçados do próximo passeio',
    'Seu jeito de calçar|Seu visual|Sua seleção de calçados|O estilo de cada passeio',
    'as escolhas para calçar|as combinações do seu visual|o seu jeito de calçar|novos caminhos para seu estilo'),
  perfil('moda', 'joias_artesanais',
    'Que detalhe vai completar seu visual?|Como vai combinar seus acessórios?|Já escolheu a bijuteria do próximo encontro?|O que expressa seu jeito de vestir?',
    'combinar acessórios com seu visual|compor sua seleção de bijuterias|escolher os detalhes do seu estilo|planejar uma combinação com acessórios',
    'Seu estilo|Os detalhes do visual|Sua seleção de acessórios|Seu jeito de vestir',
    'as combinações com bijuterias|o encontro das formas e cores|os detalhes de cada escolha|a liberdade de compor seu visual'),
  perfil('ferramentas', 'cesta carrinho',
    'O que precisa levar no próximo trajeto?|Como vai transportar suas compras?|Já planejou o transporte dos materiais?|O que vai acompanhar sua próxima carga?',
    'organizar o transporte das compras|planejar o transporte de materiais|levar os objetos do dia a dia|escolher como carregar sua próxima compra',
    'O transporte das compras|Sua próxima carga|Os objetos de cada trajeto|Seu caminho com as compras',
    'a organização do transporte|as escolhas para carregar|o planejamento de cada carga|os caminhos das suas compras'),
  perfil('mobilidade', 'bicicleta patinete patins skate',
    'Qual vai ser o próximo trajeto?|Como vai circular pela cidade?|Já pensou no próximo passeio?|Por onde pretende passear?',
    'planejar seus deslocamentos|escolher como circular pela cidade|preparar seus passeios|organizar seus trajetos pelas ruas',
    'Seus caminhos|Seu percurso pela cidade|Cada passeio|Sua escolha de mobilidade',
    'novos trajetos|os caminhos de cada dia|as escolhas de cada passeio|novas formas de circular'),
  perfil('mobilidade', 'bicicleta_carga',
    'Como vai transportar sua próxima carga?|Já planejou o trajeto das compras?|Que carga precisa levar pela cidade?|Qual será o próximo percurso com carga?',
    'planejar trajetos com carga|organizar o transporte de compras|escolher como levar materiais pela cidade|preparar seus deslocamentos com carga',
    'Sua carga pela cidade|Seus trajetos com compras|O transporte de materiais|Cada percurso com carga',
    'os caminhos da próxima carga|a organização dos seus trajetos com carga|as escolhas de transporte|a circulação de materiais pelo bairro'),
  perfil('mobilidade', 'canoe launch ferry cargo',
    'Qual será a próxima travessia?|Já pensou no percurso pela água?|Como vai planejar sua navegação?|Por onde pretende navegar?',
    'planejar seus percursos pela água|escolher uma embarcação|organizar a próxima travessia|conhecer opções para navegar',
    'Sua próxima travessia|Seus caminhos pela água|Sua escolha de embarcação|Cada percurso de navegação',
    'os caminhos da navegação|as possibilidades de travessia|os percursos pela água|o planejamento de cada viagem pela água'),
  perfil('mobilidade', 'capacete',
    'Já conferiu seu equipamento de proteção?|O que falta no equipamento do passeio?|Como vai organizar sua proteção para circular?|Já incluiu a proteção na lista?',
    'compor seu equipamento de proteção|planejar a proteção nos deslocamentos|organizar os equipamentos do passeio|escolher a proteção para circular',
    'Sua proteção no trajeto|O equipamento do passeio|A preparação para circular|Cada deslocamento',
    'a escolha dos equipamentos de proteção|o planejamento do passeio|os cuidados antes de circular|a atenção ao equipamento'),
  perfil('industria', 'rolamentos quadro plataforma rodas corrente selim pecas botas',
    'O que falta para a montagem de mobilidade?|Já conferiu as peças do projeto?|Qual será a próxima etapa da montagem?|Como vai compor seu conjunto de peças?',
    'planejar a montagem de equipamentos de mobilidade|selecionar peças para o projeto|organizar a lista de componentes|preparar os materiais da montagem',
    'Seu projeto de mobilidade|A seleção de componentes|Cada etapa da montagem|O conjunto de peças',
    'o planejamento da montagem|as escolhas de componentes|os detalhes do projeto|a organização das peças de mobilidade'),
  perfil('industria', 'cordas casco_naval mastros velas ferragens_navais',
    'O que falta na montagem da embarcação?|Já conferiu os materiais do estaleiro?|Qual será a próxima etapa do barco?|Como vai organizar os componentes navais?',
    'planejar a montagem de embarcações|organizar os materiais do estaleiro|selecionar os componentes navais|compor a lista de peças do barco',
    'Seu projeto naval|A montagem da embarcação|Os materiais do estaleiro|Cada etapa do barco',
    'as escolhas da montagem naval|o planejamento do estaleiro|os detalhes da embarcação|a organização dos componentes navais'),
  perfil('industria', 'fibras tecido couro la canhamo',
    'O que falta no próximo trabalho com fibras?|Já escolheu os materiais da produção?|Como vai organizar os insumos do trabalho?|Qual será a próxima combinação de materiais?',
    'planejar trabalhos com fibras e tecidos|selecionar materiais para a produção|compor os insumos do próximo trabalho|organizar os materiais da oficina',
    'Os materiais do seu trabalho|Sua seleção de fibras e tecidos|A organização da produção|Cada escolha de material',
    'as combinações de materiais|o planejamento do próximo trabalho|os insumos da produção|as escolhas da oficina'),
  perfil('industria', 'ferro minerio bauxita aluminio aco',
    'Já conferiu os insumos da produção?|Qual será a próxima etapa de trabalho com metal?|O que falta nos materiais do projeto?|Como vai planejar a produção?',
    'planejar a produção com metais|completar os insumos do trabalho|organizar os materiais da próxima produção|selecionar os insumos do projeto',
    'Sua produção com metais|Os insumos do projeto|Cada etapa da produção|Seu trabalho com metal',
    'a organização dos materiais|o planejamento da produção|as escolhas de insumos|os materiais do próximo lote'),
  perfil('industria', 'carvao',
    'Já planejou o combustível do forno?|O que falta para a próxima fornada?|Como vai organizar o combustível da produção?|Já conferiu os materiais do aquecimento?',
    'planejar o combustível dos fornos|organizar o aquecimento da produção|compor os insumos da próxima fornada|preparar os materiais para o forno',
    'Seu forno|A próxima fornada|O combustível da produção|O planejamento do aquecimento',
    'a organização do combustível|o preparo da próxima fornada|as escolhas para os fornos|os insumos do aquecimento'),
  perfil('industria', 'grao_cafe cana folha_tabaco flor_cannabis lupulo agave folha_coca',
    'Já conferiu os insumos do próximo processamento?|O que falta para preparar o próximo lote?|Qual será a próxima etapa do beneficiamento?|Como vai organizar os insumos agrícolas?',
    'planejar o processamento dos insumos|organizar os materiais do próximo lote|preparar os insumos do beneficiamento|selecionar a matéria-prima da produção',
    'Os insumos do processamento|A matéria-prima da produção|Seu próximo lote|Cada etapa do beneficiamento',
    'a organização dos insumos agrícolas|o planejamento do processamento|as escolhas de matéria-prima|os materiais do próximo lote'),
  perfil('cultura', 'jornais',
    'Que notícias vai acompanhar?|Já reservou um tempo para ler o jornal?|Que assunto desperta sua curiosidade?|Como vai acompanhar as publicações da cidade?',
    'acompanhar as notícias por escrito|reservar um tempo para a leitura do jornal|conhecer os assuntos da cidade|escolher suas próximas leituras',
    'Sua leitura do jornal|Cada página de notícias|Sua curiosidade|As notícias da cidade',
    'novos assuntos para ler|as leituras do cotidiano|o contato com outras ideias|as histórias da cidade'),
  perfil('cultura', 'panfletos',
    'Que texto pretende registrar?|Como vai apresentar suas ideias no papel?|Já planejou a próxima publicação?|O que quer compartilhar por escrito?',
    'registrar suas ideias por escrito|planejar um texto para circular|organizar os relatos no papel|preparar uma publicação em panfleto',
    'Seu texto no papel|Suas ideias por escrito|Cada relato|A próxima publicação',
    'as possibilidades da escrita|o registro das ideias|as palavras que circulam|os relatos no papel'),
  perfil('industria', 'papel',
    'O que vai registrar no papel?|Já preparou os materiais da publicação?|Como vai organizar seus próximos textos?|O que falta no material da encadernação?',
    'preparar os materiais de escrita|planejar publicações em papel|organizar os materiais da encadernação|compor os insumos da gráfica',
    'Seu trabalho no papel|Os materiais da publicação|A preparação dos textos|Cada página a preparar',
    'as possibilidades de escrita|a organização dos materiais|o planejamento da publicação|os insumos da gráfica'),
  perfil('agricultura', 'fezes',
    'Já planejou os insumos da compostagem?|O que falta no próximo lote de adubo?|Como vai organizar o aproveitamento dos resíduos?|Qual será a próxima etapa da compostagem?',
    'planejar a produção de adubo|organizar os insumos da compostagem|preparar o reaproveitamento dos resíduos|compor os materiais do próximo lote de adubo',
    'Sua compostagem|A produção de adubo|O reaproveitamento de resíduos|Cada lote de adubo',
    'o planejamento da compostagem|a organização dos resíduos|os insumos para o adubo|as etapas do reaproveitamento'),
];
const perfilPorId = new Map(PERFIS.flatMap(item => item.ids.map(id => [id, item])));
for (const item of PERFIS) for (const id of item.ids) categoriaPorId.set(id, item.categoria);
export const CATEGORIAS_COMERCIAIS = Object.freeze(Object.keys(CONTEXTOS));
const normalizar = value => String(value ?? '').trim().toLocaleLowerCase('pt-BR')
  .normalize('NFD').replace(/[\u0300-\u036f]/gu, '').replace(/\s+/gu, '_');
const texto = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
const minuscula = value => value.charAt(0).toLocaleLowerCase('pt-BR') + value.slice(1);
const moeda = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(0.999999999, random())) * lista.length)];

function preparar({produto, categoria, random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const dados = typeof produto === 'string' ? {nome: produto} : produto;
  if (!dados || typeof dados !== 'object' || !texto(dados.nome)) throw new TypeError('Informe o nome do produto');
  const categoriaInformada = categoria ?? dados.categoria;
  const grupo = categoriaInformada == null
    ? categoriaPorId.get(normalizar(dados.id ?? dados.nome)) || 'generico'
    : normalizar(categoriaInformada);
  if (!Object.hasOwn(CONTEXTOS, grupo)) throw new RangeError(`Categoria comercial desconhecida: ${categoriaInformada}`);
  const especifico = perfilPorId.get(normalizar(dados.id ?? dados.nome));
  const fonte = especifico?.categoria === grupo ? especifico : {
    perguntas: CONTEXTOS[grupo].map(item => item.pergunta), usos: CONTEXTOS[grupo].map(item => item.uso),
    focos: CONTEXTOS[grupo].map(item => item.foco), ideias: CONTEXTOS[grupo].map(item => item.ideia),
  };
  const contexto = {pergunta: escolher(fonte.perguntas, random), uso: escolher(fonte.usos, random),
    foco: escolher(fonte.focos, random), ideia: escolher(fonte.ideias, random)};
  return {nome: texto(dados.nome), contexto, random};
}

function chamada({nome, contexto: c, random}) {
  return escolher([
    () => `${c.pergunta} Confira ${nome}.`,
    () => `Escolha ${nome} para ${c.uso}.`,
    () => `${nome}: uma opção para ${c.uso}.`,
    () => `Pensando em ${c.uso}? Conheça ${nome}.`,
    () => `Inclua ${nome} na lista para ${c.uso}.`,
    () => `Para ${c.uso}, considere ${nome}.`,
    () => `${c.pergunta} ${nome} pode entrar na sua lista.`,
    () => `Seu próximo plano é ${c.uso}? Confira ${nome}.`,
    () => `Na hora de ${c.uso}, conheça ${nome}.`,
    () => `${nome}. Que tal incluir essa opção nos planos para ${c.uso}?`,
    () => `${c.pergunta} ${nome}: uma opção para ${c.uso}.`,
    () => `${nome}. ${c.foco}: faça planos para ${c.uso}.`,
    () => `Seu plano inclui ${c.ideia}? Considere ${nome} para ${c.uso}.`,
    () => `${c.foco} em vista? Conheça ${nome} e planeje como ${c.uso}.`,
    () => `${nome}: para quem deseja ${c.uso} e conhecer ${c.ideia}.`,
    () => `${c.pergunta} Confira ${nome} e explore ${c.ideia}.`,
  ], random)();
}

function slogan({nome, contexto: c, random}) {
  return escolher([
    () => `${nome}. ${c.foco}, ${c.ideia}.`,
    () => `${nome}: ${minuscula(c.foco)} em primeiro plano.`,
    () => `${nome}. Um convite para ${c.uso}.`,
    () => `${nome}: espaço para ${c.ideia}.`,
    () => `${nome}. ${c.foco}: um olhar para ${c.ideia}.`,
    () => `${nome}: na escolha de hoje, ${c.ideia}.`,
    () => `${nome}. Para ${c.uso}, uma escolha por vez.`,
    () => `${nome}. ${c.foco}: o começo está nas escolhas.`,
    () => `${nome}: um convite para explorar ${c.ideia}.`,
    () => `${nome}. ${c.foco}, em cada plano para ${c.uso}.`,
    () => `${nome}. Para ${c.uso}, explore ${c.ideia}.`,
    () => `${nome}: pensar, escolher e ${c.uso}. ${c.foco} em vista.`,
    () => `${nome}. ${c.foco} na conversa sobre ${c.ideia}.`,
    () => `${nome}: conhecer ${c.ideia} para ${c.uso}.`,
  ], random)();
}

/** Chamada de venda vinculada ao uso do produto, sem preço obrigatório. */
export function gerarChamadaComercial(opcoes = {}) {
  return chamada(preparar(opcoes));
}

/** Slogan que preserva o nome e usa somente o contexto do produto. */
export function gerarSloganComercial(opcoes = {}) {
  return slogan(preparar(opcoes));
}

/** Anúncio com nome e preço em centavos; não inventa promoções ou atributos. */
export function gerarAnuncioComercial(opcoes = {}) {
  const {preco, estabelecimento} = opcoes;
  if (!Number.isSafeInteger(preco) || preco < 0) throw new RangeError('preco precisa ser um inteiro não negativo em centavos');
  const dados = preparar(opcoes), {nome, contexto: c, random} = dados;
  const valor = moeda.format(preco / 100).replace(/\u00a0/gu, ' ');
  const oferta = escolher([
    () => `${nome} por ${valor}.`,
    () => `Na sua próxima compra: ${nome} por ${valor}.`,
    () => `Confira: ${nome}, ${valor}.`,
    () => `${nome}: ${valor}.`,
    () => `Uma opção na sua lista: ${nome}, ${valor}.`,
    () => `Conheça esta opção: ${nome} por ${valor}.`,
    () => `Para conferir: ${nome}, ${valor}.`,
    () => `Anote na sua lista: ${nome} por ${valor}.`,
  ], random)();
  const argumento = escolher([
    () => `${c.pergunta} Uma opção para ${c.uso}.`,
    () => `Que tal ${c.uso}? Confira essa opção.`,
    () => `${c.foco} em primeiro plano: espaço para ${c.ideia}.`,
    () => `Pensando em ${c.uso}? Conheça essa possibilidade.`,
    () => `${c.pergunta} Veja se esta opção combina com seus planos.`,
    () => `Para ${c.uso}, vale conferir as opções.`,
    () => `${c.foco}: planeje suas escolhas e conheça as opções.`,
    () => `Cada escolha abre espaço para ${c.ideia}.`,
  ], random)();
  const loja = texto(estabelecimento);
  const convite = loja
    ? escolher(['Esperamos sua visita.', 'Passe por aqui.', 'Venha conhecer.', 'Converse conosco.', 'Conheça as opções por aqui.', 'Consulte o estabelecimento.'], random)
    : escolher(['Veja se combina com seus planos.', 'Inclua na sua lista.', 'Faça sua escolha.', 'Compare com o que procura.', 'Planeje sua próxima compra.', 'Considere essa possibilidade.'], random);
  return `${loja ? `${loja} — ` : ''}${oferta} ${argumento} ${convite}`;
}
