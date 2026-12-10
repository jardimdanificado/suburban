import {gerarAnuncioComercial} from './gerador_comercial.js';
import {INDUSTRIES} from './city_industries.js';
import {SUBSTANCE_CONTROLLED_GOODS} from './city_substance_catalog.js';

const mealShops = new Set(['market', 'greengrocer', 'bakery', 'restaurant', 'kitchen']);
// These products have individual stock and prices outside the goods catalog.
// Their institutional ads must not quote the wholesale reference price.
const individualStock = new Set(['tailor', 'clothing_store', 'thrift_store',
  'cycle_shop', 'boat_shop', 'cycle_assembler', 'skate_workshop', 'shipyard']);
const validPrice = price => Number.isSafeInteger(price) && price >= 0;

// These subjects describe implemented activities, not current stock or service
// readiness. Institutional copy invites a consultation before any transaction.
const institutionalContexts = [
  {types: ['laundromat'],
    subjects: ['lavagem de roupas', 'limpeza de peças do vestuário', 'cuidado com as roupas'],
    uses: ['organizar a lavagem das roupas', 'cuidar das peças do dia a dia', 'planejar a limpeza do vestuário']},
  {types: ['tailor', 'clothing_store'],
    subjects: ['roupas e estilos', 'peças do vestuário', 'escolhas para o guarda-roupa'],
    uses: ['renovar o guarda-roupa', 'compor seu próximo visual', 'escolher o que vestir']},
  {types: ['thrift_store'],
    subjects: ['roupas usadas', 'peças de segunda mão', 'compra e venda de roupas usadas'],
    uses: ['renovar o vestuário', 'reaproveitar peças de roupa', 'repensar seu guarda-roupa']},
  {types: ['cycle_shop', 'cycle_assembler'],
    subjects: ['bicicletas e patinetes', 'modelos de bicicletas', 'equipamentos de mobilidade'],
    uses: ['escolher como circular pela cidade', 'planejar seus deslocamentos', 'comparar opções de mobilidade']},
  {types: ['cycle_workshop'],
    subjects: ['reparo de bicicletas', 'manutenção de patins', 'consertos de equipamentos de mobilidade'],
    uses: ['planejar a manutenção do equipamento', 'avaliar o que precisa de conserto', 'cuidar dos seus meios de transporte']},
  {types: ['vehicle_wash'],
    subjects: ['lavagem de bicicletas e patinetes', 'limpeza com sabão de carrinhos e pranchas', 'higiene de equipamentos e cascos em terra'],
    uses: ['tirar barro, poeira e manchas difíceis', 'manter sua mobilidade limpa e conservada', 'contratar lavagem rápida ou em domicílio']},
  {types: ['bicycle_rental'],
    subjects: ['aluguel de bicicletas', 'locação de bicicletas por viagem', 'uso de bicicletas alugadas'],
    uses: ['planejar seu próximo trajeto', 'conhecer alternativas para pedalar', 'circular pela cidade de bicicleta']},
  {types: ['skate_workshop'],
    subjects: ['montagem de skates', 'modelos de skate', 'peças para a montagem de skates'],
    uses: ['escolher seu próximo skate', 'conhecer a montagem de um skate', 'planejar seus passeios de skate']},
  {types: ['boat_shop', 'shipyard'],
    subjects: ['modelos de embarcações', 'barcos para navegação', 'canoas, lanchas e balsas'],
    uses: ['escolher uma embarcação', 'planejar viagens pela água', 'conhecer opções para navegar']},
  {types: ['boat_workshop'],
    subjects: ['reparo de embarcações', 'manutenção de barcos', 'consertos de barcos atracados'],
    uses: ['cuidar da sua embarcação', 'planejar a manutenção do barco', 'avaliar os reparos do barco']},
  {types: ['barber'],
    subjects: ['cortes de cabelo', 'tinturas de cabelo', 'corte e tintura de cabelo'],
    uses: ['planejar uma mudança no cabelo', 'escolher seu próximo visual', 'cuidar do seu cabelo']},
  {types: ['bank'],
    subjects: ['depósitos e saques', 'crédito bancário', 'poupança e empréstimos'],
    uses: ['organizar suas finanças', 'conhecer as condições bancárias', 'planejar suas decisões financeiras']},
  {types: ['legal_office'],
    subjects: ['atendimento jurídico', 'defesa criminal', 'serviços de advocacia'],
    uses: ['buscar orientação jurídica', 'conhecer suas opções de defesa', 'entender o atendimento jurídico']},
  {types: ['hotel'],
    subjects: ['hospedagem de visitantes', 'estadia de viajantes', 'serviços de hospedagem'],
    uses: ['planejar uma estadia na cidade', 'organizar sua próxima viagem', 'conhecer opções para se hospedar']},
  {types: ['show_house', 'theater'],
    subjects: ['apresentações culturais', 'música e teatro', 'atividades culturais'],
    uses: ['planejar seu próximo passeio cultural', 'reservar um tempo para a cultura', 'conhecer a programação cultural']},
  {types: ['gym', 'sports_center'],
    subjects: ['atividades físicas', 'prática de esportes', 'exercícios e condicionamento'],
    uses: ['planejar uma rotina de exercícios', 'escolher uma atividade física', 'abrir espaço para o esporte']},
  {types: ['publisher'],
    subjects: ['livros e panfletos', 'encadernação de livros', 'publicações em papel'],
    uses: ['preservar seus relatos por escrito', 'planejar uma publicação', 'organizar textos em papel']},
  {types: ['newsroom'],
    subjects: ['jornais temáticos', 'notícias da cidade', 'publicidade em jornal'],
    uses: ['conhecer o trabalho da redação', 'acompanhar as publicações locais', 'entender como funciona o jornal']},
  {types: ['library'],
    subjects: ['leitura de livros', 'acervo de livros', 'atividades de leitura'],
    uses: ['reservar um tempo para ler', 'conhecer outras histórias', 'ampliar suas leituras']},
  {types: ['research_institute'],
    subjects: ['pesquisas eleitorais', 'entrevistas presenciais', 'pesquisas de opinião eleitoral'],
    uses: ['conhecer as opiniões dos moradores', 'planejar uma pesquisa eleitoral', 'entender as preferências do eleitorado']},
  {types: ['repair_shop'],
    subjects: ['conserto de móveis', 'reparo de utensílios', 'manutenção de equipamentos domésticos'],
    uses: ['cuidar dos objetos da casa', 'planejar os reparos domésticos', 'avaliar o que precisa de conserto']},
  {types: ['cleaner'],
    subjects: ['limpeza de banheiros', 'remoção de fezes', 'limpeza de manchas'],
    uses: ['planejar os cuidados com a higiene do local', 'organizar a limpeza do espaço', 'conhecer os serviços de limpeza']},
  {types: ['carrier'],
    subjects: ['fretes de mercadorias', 'transporte de cargas', 'entregas entre estabelecimentos'],
    uses: ['planejar o transporte de produtos', 'organizar a circulação de mercadorias', 'entender as opções de frete']},
];
const institutionalByType = new Map(institutionalContexts
  .flatMap(context => context.types.map(type => [type, context])));
const neutralContext = {
  subjects: ['atendimento ao público', 'funcionamento do estabelecimento', 'contato com o estabelecimento'],
  uses: ['conhecer o estabelecimento', 'planejar sua visita', 'esclarecer suas dúvidas'],
};
const choose = (items, random) => items[Math.floor(Math.max(0, Math.min(0.999999999, random())) * items.length)];

function institutionalInvitation(type, random) {
  const context = institutionalByType.get(type) || neutralContext;
  const subject = choose(context.subjects, random), use = choose(context.uses, random);
  return choose([
    () => `Pensando em ${use}? Informe-se sobre ${subject}.`,
    () => `Para ${use}, consulte as informações sobre ${subject}.`,
    () => `Quer ${use}? Converse sobre ${subject}.`,
    () => `Antes de ${use}, procure saber mais sobre ${subject}.`,
    () => `Que tal ${use}? Tire suas dúvidas sobre ${subject}.`,
    () => `Seu interesse é ${use}? Consulte as condições para saber mais sobre ${subject}.`,
  ], random)();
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
  const branch = city.buildingTypes?.[building.type]?.label || INDUSTRIES[building.type]?.label || building.type;
  const door = building.door;
  const location = Number.isFinite(door?.x) && Number.isFinite(door?.y)
    ? `Localização: (${Math.floor(door.x)}, ${Math.floor(door.y)}).` : '';
  const open = building.active && !building.entity?.destroyed;
  const offer = open ? productOffer(city, building, random) : null;
  if (offer) return [gerarAnuncioComercial({...offer, estabelecimento: name, random}), location].filter(Boolean).join(' ');
  const invitation = open ? institutionalInvitation(building.type, random)
    : 'Este estabelecimento não está em funcionamento.';
  return [`${name}: ${branch}.`, invitation, location].filter(Boolean).join(' ');
}
