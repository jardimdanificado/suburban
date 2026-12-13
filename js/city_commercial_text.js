import {gerarAnuncioComercial} from './gerador_comercial.js';
import {INDUSTRIES} from './city_industries.js';
import {SUBSTANCE_CONTROLLED_GOODS} from './city_substance_catalog.js';

const mealShops = new Set(['market', 'greengrocer', 'bakery', 'restaurant', 'kitchen']);
// These products have individual stock and prices outside the goods catalog.
// Their institutional ads must not quote the wholesale reference price.
const individualStock = new Set(['tailor', 'clothing_store', 'thrift_store',
  'cycle_shop', 'boat_shop', 'cycle_assembler', 'skate_workshop', 'shipyard']);
const validPrice = price => Number.isSafeInteger(price) && price >= 0;

// Whole sentences keep the joke and the service together. These invitations
// describe the business without quoting stock, prices or a delivery deadline.
const institutionalContexts = [
  {types: ['laundromat'],
    messages: ['Roupa suja não se lava sozinha. Pergunte pela lavagem.',
      'A pilha de roupas cresceu? Fale com a lavanderia.',
      'Cadê a roupa limpa? Veja os serviços de lavagem.',
      'A roupa da cadeira já pode ir pra lavanderia?',
      'Lavagem de roupas: uma preocupação a menos na semana.',
      'Roupa pra lavar? Pergunte pelos valores e horários.',
      'O cesto de roupas já tá transbordando? Tem lavanderia.',
      'Lavanderia também é assunto de família. Principalmente de quem lava.']},
  {types: ['tailor', 'clothing_store'],
    messages: ['Guarda-roupa cheio e nada pra vestir? Vem olhar.',
      'Roupa pra sair ou pra ficar? Veja os modelos.',
      'Tá repetindo roupa? Vem dar uma olhada.',
      'Bora escolher roupa sem pressa? Pergunte pelas peças.',
      'Roupa também tem que combinar com você.',
      'Não sabe o que vestir? Comece dando uma olhada.',
      'A ocasião mudou? Hora de olhar o guarda-roupa.',
      'Quem disse que roupa precisa de ocasião? Venha conhecer.']},
  {types: ['thrift_store'],
    messages: ['Roupa de segunda mão, ideia de primeira.',
      'Roupa usada ainda tem muita história pra contar.',
      'Seu próximo achado pode estar no brechó. Venha olhar.',
      'O guarda-roupa mudou? Converse sobre roupas usadas.',
      'Brechó é pra quem gosta de garimpar roupa.',
      'Roupa usada merece outra volta no quarteirão.',
      'Nem toda roupa precisa começar do zero. Conheça o brechó.',
      'Tem roupa parada aí? Pergunte sobre compra e venda.']},
  {types: ['cycle_shop', 'cycle_assembler'],
    messages: ['Pensando numa bicicleta? Vem conversar.',
      'O caminho de casa combina com bicicleta? Veja os modelos.',
      'Bicicleta na cabeça? Falta conhecer as opções.',
      'Bora de bicicleta? Pergunte pelos modelos e valores.',
      'Qual bicicleta faz seu caminho? Passe por aqui.',
      'Duas rodas, um monte de planos. Conheça as bicicletas.',
      'Sua próxima bicicleta começa com uma boa conversa.',
      'Bicicletas e patinetes: escolha com calma. A subida espera.']},
  {types: ['cycle_workshop'],
    messages: ['Sua bicicleta tá fazendo barulho? Fale com a oficina.',
      'Bicicleta parada não passeia. Pergunte pelo conserto.',
      'O pedal anda reclamando? Traga a dúvida pra oficina.',
      'Corrente soltando? Converse sobre o reparo da bicicleta.',
      'Conserto de bicicletas: conte onde tá o problema.',
      'Patinete precisando de manutenção? Pergunte na oficina.',
      'Bicicleta também tem dia de oficina.',
      'A bicicleta encostou? Veja o que precisa de reparo.']},
  {types: ['vehicle_wash'],
    messages: ['O barro veio junto no passeio? Pergunte pela lavagem.',
      'Sua bicicleta mudou pra cor de terra? Fale da lavagem.',
      'Patinete empoeirado? Veja os serviços de limpeza.',
      'Lavagem de bicicletas: o passeio acaba, o barro fica.',
      'Carrinho sujo? Converse sobre a lavagem.',
      'Lavagem de equipamentos: pergunte pelos valores e locais.',
      'A prancha voltou suja? Fale com quem faz a limpeza.',
      'Lavagem de bicicletas: poeira não é pintura.']},
  {types: ['bicycle_rental'],
    messages: ['Bicicleta por uma viagem? Pergunte pelo aluguel.',
      'Vai de bicicleta? Veja as condições de aluguel.',
      'Sem bicicleta em casa? Conheça o aluguel por viagem.',
      'Aluguel de bicicletas: pedalar também pode ser de passagem.',
      'Bora pedalar? Pergunte como alugar uma bicicleta.',
      'O trajeto pede bicicleta? Consulte o aluguel.',
      'Alugar bicicleta não faz a subida sumir.',
      'Um passeio de bicicleta nos planos? Veja como alugar.']},
  {types: ['skate_workshop'],
    messages: ['Seu skate começa pelas peças. Vem conversar.',
      'Pensando em montar um skate? Passe na oficina.',
      'Skate na cabeça e pé no chão? Veja os modelos.',
      'Qual vai ser seu skate? Pergunte sobre a montagem.',
      'Skate tem seu jeito. Converse sobre as peças.',
      'Bora montar um skate? Pergunte pelas opções.',
      'Rodas, peças e planos de skate. Passe por aqui.',
      'O próximo rolê de skate começa na oficina.']},
  {types: ['boat_shop', 'shipyard'],
    messages: ['Pensando num barco? Vem conversar em terra firme.',
      'Seu caminho passa pela água? Veja as embarcações.',
      'Barco é conversa pra antes de embarcar. Passe aqui.',
      'Uma canoa nos planos? Pergunte pelos modelos.',
      'Quer conhecer os barcos? Chega mais.',
      'Antes de escolher o barco, conte aonde quer ir.',
      'Barcos e canoas: veja o que combina com sua viagem.',
      'Planos de navegar? Vamos conversar sobre embarcações.']},
  {types: ['boat_workshop'],
    messages: ['Seu barco tá pedindo reparo? Fale com a oficina.',
      'Barco também precisa de manutenção. Pergunte por aqui.',
      'Antes de navegar, converse sobre os reparos do barco.',
      'O barco encostou? Veja o que precisa de conserto.',
      'Conserto de barcos: melhor conversar em terra firme.',
      'Tem algo errado na embarcação? Conte pra oficina.',
      'Manutenção de barcos: conte como foi a última viagem.',
      'Barco com problema não precisa de torcida. Precisa de avaliação.']},
  {types: ['barber'],
    messages: ['O cabelo cresceu e você nem viu? Vem conversar.',
      'Seu cabelo tá pedindo tesoura? Pergunte pelos horários.',
      'Corte de cabelo: aparar também é mudar.',
      'Vai mudar a cor do cabelo? Converse sobre a tintura.',
      'O cabelo não tira folga. Seu corte tá em dia?',
      'Cabelo no olho? Talvez seja hora de cortar.',
      'Quer outro corte de cabelo? Traga sua ideia.',
      'Cabelo crescendo, coragem faltando? Vamos falar de corte.']},
  {types: ['bank'],
    messages: ['Empréstimo se conversa antes de assinar. Veja as condições.',
      'Depósitos e saques: pergunte como funciona.',
      'A conta não fecha? Converse sobre crédito bancário.',
      'Poupança e empréstimos: entenda os juros antes de decidir.',
      'Dinheiro é assunto sério. Tire suas dúvidas no banco.',
      'Vai pedir empréstimo? Primeiro, olhe os números.',
      'Dúvida sobre sua conta? Fale com o banco.',
      'Vai ao banco? Leve suas dúvidas e faça as contas.']},
  {types: ['legal_office'],
    messages: ['Dúvida jurídica não se resolve no palpite. Vem conversar.',
      'Advocacia: antes de decidir, entenda seus direitos.',
      'Precisa de orientação jurídica? Pergunte pelo atendimento.',
      'Cada caso tem sua história. Converse com a advocacia.',
      'Defesa criminal: conte seu caso e tire suas dúvidas.',
      'Conversa de vizinho não substitui orientação jurídica.',
      'Atendimento jurídico: traga as dúvidas e conte o caso.',
      'Papel complicado? Procure orientação jurídica antes de assinar.']},
  {types: ['hotel'],
    messages: ['Vai passar a noite na cidade? Pergunte pela hospedagem.',
      'O passeio acaba, o sono chega. Veja a hospedagem.',
      'Procurando onde se hospedar? Fale com a gente.',
      'Viagem marcada? Consulte os valores de hospedagem.',
      'Hospedagem: pergunte antes de desfazer a mala.',
      'Chegou de viagem? Consulte a disponibilidade de hospedagem.',
      'Quem viaja também precisa dormir. Conheça a hospedagem.',
      'Estadia na cidade: venha perguntar, a mala pode esperar.']},
  {types: ['show_house', 'theater'],
    messages: ['Bora ver um espetáculo? Pergunte pela programação.',
      'Troque o sofá por um espetáculo. Conheça a programação.',
      'Música e teatro: veja o que tá na programação.',
      'Quer sair da rotina? Pergunte pelos espetáculos.',
      'Um passeio cultural nos planos? Confira a programação.',
      'Cultura também é programa pra sair de casa.',
      'Quem vai com você ao espetáculo? Consulte a programação.',
      'Programa cultural: antes de combinar, veja a programação.']},
  {types: ['gym', 'sports_center'],
    messages: ['Bora mexer o corpo? Pergunte pelas atividades físicas.',
      'Seu tênis tá pedindo treino? Conheça as atividades.',
      'Exercício na lista de segunda-feira? Vem conversar.',
      'Quer começar uma atividade física? Pergunte por aqui.',
      'Esporte também é um jeito de encontrar a turma.',
      'Treino nos planos? Veja as atividades e horários.',
      'Uma pausa pra se mexer? Conheça as atividades físicas.',
      'A vontade de fazer exercício apareceu? Passe aqui.']},
  {types: ['publisher'],
    messages: ['Seu texto merece sair da gaveta. Pergunte pela publicação.',
      'Livros e panfletos: sua ideia também cabe no papel.',
      'Escreveu um livro? Vamos conversar sobre a publicação.',
      'Publicar dá conversa. Traga sua ideia de livro.',
      'Panfleto na mão, ideia na rua. Pergunte como publicar.',
      'Seu livro tá só na cabeça? Converse com a editora.',
      'Encadernação de livros: conte o que quer publicar.',
      'Uma história pra virar livro? Passe pela editora.']},
  {types: ['newsroom'],
    messages: ['O bairro tem história pra virar notícia.',
      'Tem notícia pra contar? Fale com a redação.',
      'Jornal se faz com assunto. Qual é o seu?',
      'Quer anunciar no jornal? Converse com a redação.',
      'As notícias da cidade também passam por aqui.',
      'Tem notícia na conversa da esquina? Procure o jornal.',
      'Seu bairro no jornal: venha contar o que aconteceu.',
      'Notícias no papel pra ler com calma. Conheça a redação.']},
  {types: ['library'],
    messages: ['Um livro não precisa de bateria. Venha conhecer o acervo.',
      'O próximo assunto pode estar num livro.',
      'Tá sem assunto? Que tal um livro?',
      'Leitura pra quem gosta de ir longe sem sair daqui.',
      'Tem espaço pra mais uma história? Conheça os livros.',
      'Uma pausa pra ler também conta. Visite a biblioteca.',
      'Cada livro puxa uma conversa. Venha conhecer o acervo.',
      'Livros: companhia que não disputa o último pedaço.']},
  {types: ['research_institute'],
    messages: ['Pesquisa eleitoral começa ouvindo gente. Converse com o instituto.',
      'Palpite não é pesquisa eleitoral. Pergunte como funciona.',
      'O que o eleitor tá pensando? Conheça as pesquisas.',
      'Pesquisa de opinião: antes de concluir, é preciso perguntar.',
      'Entrevistas presenciais: opinião se escuta de perto.',
      'Quer entender o eleitorado? Converse sobre pesquisa eleitoral.',
      'Eleição rende conversa. Pesquisa eleitoral rende informação.',
      'Seu palpite tem companhia? Pergunte sobre as pesquisas eleitorais.']},
  {types: ['repair_shop'],
    messages: ['Móvel bambo? Pergunte pelo conserto antes de desistir.',
      'Quebrou em casa? Converse sobre o reparo.',
      'Seu móvel tá pedindo ajuda? Conte pra oficina.',
      'Conserto de móveis: jogar fora pode esperar uma conversa.',
      'Utensílio quebrado não se conserta no olhar. Fale com a oficina.',
      'Reparo de equipamentos domésticos: conte o que aconteceu.',
      'A cadeira tá dançando sozinha? Pergunte pelo conserto.',
      'Antes de trocar o móvel, veja se tem conserto.']},
  {types: ['cleaner'],
    messages: ['O banheiro não vai se limpar sozinho. Pergunte pelo serviço.',
      'Mancha no chão? Converse sobre a limpeza.',
      'Limpeza de banheiros: alguém precisa encarar o assunto.',
      'Sujeira acumulada? Pergunte pelos serviços de limpeza.',
      'Fezes pelo caminho? Fale com quem faz a limpeza.',
      'A visita vem aí? Converse sobre a limpeza do banheiro.',
      'O chão tá contando histórias? Veja os serviços de limpeza.',
      'Limpeza de manchas: fingir que não viu não adianta.']},
  {types: ['carrier'],
    messages: ['A carga não vai andando. Pergunte pelo frete.',
      'Tem mercadoria pra levar? Converse sobre o transporte.',
      'Frete de mercadorias: conte de onde sai e aonde vai.',
      'Pesou pra carregar? Pergunte pelo transporte de cargas.',
      'Mercadoria parada? Veja as condições de transporte.',
      'Antes de abraçar a carga, converse sobre o frete.',
      'Entrega entre estabelecimentos: vamos falar do trajeto.',
      'Vai levar tudo isso? Pergunte pelo frete de mercadorias.']},
  {types: ['market', 'greengrocer'],
    messages: ['O que faltou na lista do mercado? Venha perguntar.',
      'A despensa tá pedindo reforço? Hora de olhar a lista.',
      'Foi pegar uma coisa e lembrou de dez? Coisa de mercado.',
      'Lista na mão? Passe por aqui e veja os produtos.',
      'O almoço começa na lista de compras.',
      'Voltou sem o que foi buscar? Acontece nas melhores listas.']},
  {types: ['bakery'],
    messages: ['O café tá sem companhia? Pergunte pelo pão.',
      'Passando na padaria? Veja o que tem pra levar.',
      'Pão na lista de compras? Passe por aqui.',
      'O café da tarde virou assunto? Converse com a padaria.',
      'Quem vai buscar o pão? Veja as opções da padaria.',
      'Padaria é parada pra quem lembra do café em casa.']},
  {types: ['restaurant', 'kitchen'],
    messages: ['Bateu a fome? Pergunte pelo cardápio.',
      'Hoje não deu pra cozinhar? Veja as opções de refeição.',
      'Almoço virou dúvida? Converse sobre o cardápio.',
      'Quem vai cozinhar? Antes da votação, veja o cardápio.',
      'O que vai ser o almoço? Pergunte por aqui.',
      'Fome não gosta de reunião. Veja as opções de refeição.']},
  {types: ['pharmacy'],
    messages: ['Dúvida sobre remédios? Converse com a farmácia.',
      'Remédio é assunto pra perguntar, não pra adivinhar.',
      'Antes de levar o remédio, tire suas dúvidas.',
      'Precisa passar na farmácia? Pergunte pelos produtos.',
      'Farmácia: traga a dúvida junto com a lista.',
      'Tem pergunta sobre remédios? Faça antes de comprar.']},
  {types: ['clinic'],
    messages: ['Sua saúde anda ficando pra depois? Pergunte pelo atendimento.',
      'Consulta nos planos? Veja os horários de atendimento.',
      'Clínica: conversar sobre saúde também é se cuidar.',
      'A dúvida sobre saúde cresceu? Procure atendimento.',
      'Saúde não é assunto pra deixar só no palpite.',
      'Precisando de consulta? Pergunte como funciona o atendimento.']},
];
const institutionalByType = new Map(institutionalContexts
  .flatMap(context => context.types.map(type => [type, context])));
const neutralMessages = ['Passando por aqui? Chega mais pra conversar.',
  'Pode perguntar. Pra isso também serve o balcão.',
  'Quer saber como funciona? Fale com a gente.',
  'Tá com alguma dúvida? Passe por aqui.',
  'Conheça a casa antes de decidir. Vem conversar.',
  'O que você procura? Conta pra gente.'];
const choose = (items, random) => items[Math.floor(Math.max(0, Math.min(0.999999999, random())) * items.length)];

function institutionalInvitation(type, random) {
  return choose(institutionalByType.get(type)?.messages || neutralMessages, random);
}

function productOffer(city, building, random) {
  const economy = city.economy;
  if (!economy || individualStock.has(building.type)) return null;
  const inventory = building.inventory || {}, offers = [];
  if (mealShops.has(building.type)) {
    const meal = economy.mealOffer?.(building);
    if (meal && validPrice(meal.price)) {
      const name = meal.label || economy.goods[meal.good]?.label;
      if (name) offers.push({
        produto: {id: meal.good, nome: meal.quantity > 1
          ? `${name} (porção de ${meal.quantity} unidades)` : name, categoria: 'refeicoes'},
        preco: meal.price,
      });
    }
    // Oil is also sold directly by markets, at the consumer catalog price.
    if (building.type === 'market'
      && economy.retailAssortment?.(building).includes('oleo')
      && inventory.oleo > 0 && validPrice(economy.goods.oleo?.price)) {
      offers.push({produto: {id: 'oleo', nome: economy.goods.oleo.label}, preco: economy.goods.oleo.price});
    }
  } else {
    const goods = building.type === 'farm' ? [building.crop]
      : building.type === 'sports_shop' ? ['capacete']
        : Object.keys(INDUSTRIES[building.type]?.outputs || {});
    for (const good of goods) {
      const item = economy.goods[good];
      if (!(inventory[good] > 0) || !item?.label) continue;
      if (Object.hasOwn(SUBSTANCE_CONTROLLED_GOODS, good)) {
        const substances = city.substances;
        if (!substances?.quote || !substances.canTrade?.(good, building, null)) continue;
        // Read existing lots only: producing an ad must not migrate stock.
        for (const lot of building.substanceLots?.[good] || []) {
          if (!(lot.quantity > 0) || !(lot.quality > 0)) continue;
          const price = substances.quote(building, good, false, lot);
          if (validPrice(price)) offers.push({produto: {id: good, nome: lot.brandName || item.label}, preco: price});
        }
      } else if (validPrice(item.price)) {
        // Food producers and farms also sell raw goods to other businesses.
        // Identify the catalog unit so it is not mistaken for a prepared meal.
        const name = building.type === 'farm' || INDUSTRIES[building.type]?.category === 'food'
          ? `${item.label} (unidade)` : item.label;
        offers.push({produto: {id: good, nome: name}, preco: item.price});
      }
    }
  }
  if (!offers.length) return null;
  return offers[Math.floor(Math.max(0, Math.min(0.999999999, random())) * offers.length)];
}

/** Announce current saleable stock; all prices stay in the game's cents. */
export function anuncioDoEstabelecimento(city, building, {random = () => city.random()} = {}) {
  if (!building) return '';
  const name = building.entity?.properties?.name || city.buildingTypes?.[building.type]?.label || building.type;
  const door = building.door;
  const location = Number.isFinite(door?.x) && Number.isFinite(door?.y)
    ? `Localização: (${Math.floor(door.x)}, ${Math.floor(door.y)}).` : '';
  const open = building.active && !building.entity?.destroyed;
  const offer = open ? productOffer(city, building, random) : null;
  if (offer) return [gerarAnuncioComercial({...offer, estabelecimento: name, random}), location].filter(Boolean).join(' ');
  const invitation = open ? institutionalInvitation(building.type, random)
    : 'Este estabelecimento não está em funcionamento.';
  return [`${name} — ${invitation}`, location].filter(Boolean).join(' ');
}
