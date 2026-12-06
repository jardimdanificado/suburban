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
  return {nome: texto(dados.nome), contexto: escolher(CONTEXTOS[grupo], random), random};
}

function chamada({nome, contexto: c, random}) {
  return escolher([
    () => `${c.pergunta} Confira ${nome}.`,
    () => `Escolha ${nome} para ${c.uso}.`,
    () => `${nome}: uma opção para ${c.uso}.`,
    () => `Pensando em ${c.uso}? Conheça ${nome}.`,
    () => `Inclua ${nome} na lista para ${c.uso}.`,
  ], random)();
}

function slogan({nome, contexto: c, random}) {
  return escolher([
    () => `${nome}. ${c.foco}, ${c.ideia}.`,
    () => `${nome}: ${minuscula(c.foco)} em primeiro plano.`,
    () => `${nome}. Um convite para ${c.uso}.`,
    () => `${nome}: espaço para ${c.ideia}.`,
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
  ], random)();
  const argumento = escolher([
    () => `${c.pergunta} Uma opção para ${c.uso}.`,
    () => `Que tal ${c.uso}? Confira essa opção.`,
    () => `${c.foco} em primeiro plano: espaço para ${c.ideia}.`,
  ], random)();
  const loja = texto(estabelecimento);
  const convite = loja
    ? escolher(['Esperamos sua visita.', 'Passe por aqui.', 'Venha conhecer.'], random)
    : escolher(['Veja se combina com seus planos.', 'Inclua na sua lista.', 'Faça sua escolha.'], random);
  return `${loja ? `${loja} — ` : ''}${oferta} ${argumento} ${convite}`;
}
