import test from 'node:test';
import assert from 'node:assert/strict';
import {anuncioDoEstabelecimento} from '../js/city_commercial_text.js';
import {CityPublications} from '../js/city_publications.js';
import {renderPublications} from '../js/city_publications_ui.js';
import {CitySubstances} from '../js/city_substances.js';

const seed = initial => {
  let value = initial;
  return () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
};
const clean = text => text.replace(/\s+/gu, ' ');
function fixture(type = 'pharmacy') {
  const firm = {id: 10, type, active: true, accountId: 'business:10', door: {x: 12.8, y: 34.2},
    entity: {properties: {name: 'Estrela do Bairro'}, destroyed: false}, inventory: {ervas: 7, vidro: 8, remedio: 2}};
  const city = {initialSeed: 42, minute: 100, day: 1, hour: 1, random: seed(42),
    buildingTypes: {[type]: {label: 'Comércio local'}},
    economy: {goods: {ervas: {label: 'Ervas', price: 220}, vidro: {label: 'Vidro', price: 1200},
      remedio: {label: 'Remédio', price: 1899}, pao: {label: 'Pão', price: 180},
      oleo: {label: 'Óleo', price: 1099}, maca: {label: 'Maçã', price: 123}}},
    building: id => id === firm.id ? firm : null};
  return {city, firm};
}

test('commercial ads use an available output and current cents, preserving company and location', () => {
  const {city, firm} = fixture(), before = {...firm.inventory};
  const text = clean(anuncioDoEstabelecimento(city, firm, {random: seed(1)}));
  assert(text.includes('Estrela do Bairro'), text);
  assert(text.includes('Remédio'), text);
  assert(text.includes('R$ 18,99'), text);
  assert(text.includes('(12, 34)'), text);
  assert(!text.includes('Ervas') && !text.includes('Vidro'), text);
  assert.deepEqual(firm.inventory, before);
  city.economy.goods.remedio.price = 2575;
  assert(clean(anuncioDoEstabelecimento(city, firm, {random: seed(1)})).includes('R$ 25,75'));
});

test('meal ads use the prepared offer name, portion and charge rather than ingredient prices', () => {
  const {city, firm} = fixture('restaurant');
  firm.inventory = {pao: 3, ervas: 7};
  city.economy.mealOffer = building => {
    assert.equal(building, firm);
    return {good: 'pao', quantity: 3, price: 729, inputs: {pao: 3}};
  };
  const text = clean(anuncioDoEstabelecimento(city, firm));
  assert(text.includes('Pão (porção de 3 unidades)'), text);
  assert(text.includes('R$ 7,29'), text);
  assert(!text.includes('R$ 1,80') && !text.includes('Ervas'), text);
});

test('kitchen ads quote the available prepared meal and never its wholesale reference', () => {
  const {city, firm} = fixture('kitchen');
  firm.inventory = {marmita: 3, feijao: 10};
  city.economy.goods.marmita = {label: 'Marmita completa', price: 850};
  city.economy.mealOffer = building => {
    assert.equal(building, firm);
    return {good: 'marmita', label: 'Marmita completa', quantity: 1, price: 1148, inputs: {marmita: 1}};
  };
  let text = clean(anuncioDoEstabelecimento(city, firm));
  assert(text.includes('Marmita completa') && text.includes('R$ 11,48'), text);
  assert(!text.includes('R$ 8,50') && !text.includes('feijao'), text);
  city.economy.mealOffer = () => null;
  text = anuncioDoEstabelecimento(city, firm);
  assert(!text.includes('R$'), text);
});

test('beverage ads preserve lot brands and use the legal quality and strength quote', () => {
  const {city, firm} = fixture('brewery');
  firm.inventory = {cerveja: 3, trigo: 20};
  city.economy.goods.cerveja = {label: 'Cerveja', price: 520};
  city.substances = new CitySubstances(city);
  city.substances.addLot(firm, 'cerveja', 3, 90, 'production',
    {brandName: 'Cerveja Aurora', brandKey: 'aurora', intensity: 7});
  const lot = firm.substanceLots.cerveja[0];
  const expected = city.substances.quote(firm, 'cerveja', false, lot);
  assert.notEqual(expected, city.economy.goods.cerveja.price);
  let text = clean(anuncioDoEstabelecimento(city, firm));
  const value = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'}).format(expected / 100);
  assert(text.includes(clean(value)) && text.includes('Cerveja Aurora'), text);
  assert(!text.includes('Trigo'), text);
  city.substances.laws.alcool.regime = 'prohibited';
  text = anuncioDoEstabelecimento(city, firm);
  assert(!text.includes('R$') && !text.includes('Cerveja Aurora'), text);
  city.substances.laws.alcool.regime = 'free';
  delete firm.substanceLots;
  text = anuncioDoEstabelecimento(city, firm);
  assert(!text.includes('R$'), text);
  assert.equal(firm.substanceLots, undefined);
});

test('market direct stock and farm ads exclude products that are not sold there', () => {
  const {city, firm} = fixture('market');
  firm.inventory = {oleo: 2, remedio: 10};
  city.economy.mealOffer = () => null;
  city.economy.retailAssortment = () => ['pao', 'oleo'];
  let text = clean(anuncioDoEstabelecimento(city, firm));
  assert(text.includes('Óleo') && text.includes('R$ 10,99'), text);
  assert(!text.includes('Remédio'), text);
  firm.type = 'farm';firm.crop = 'maca';firm.inventory.maca = 2;
  text = clean(anuncioDoEstabelecimento(city, firm));
  assert(text.includes('Maçã (unidade)') && text.includes('R$ 1,23'), text);
  assert(!text.includes('Remédio') && !text.includes('Óleo'), text);
});

test('food producer output quotes identify raw catalog units rather than prepared meals', () => {
  const {city, firm} = fixture('flour_mill');
  firm.inventory = {farinha: 5, trigo: 20};
  city.economy.goods.farinha = {label: 'Farinha', price: 320};
  city.economy.mealOffer = () => {throw Error('An input meal is not the advertised output');};
  const text = clean(anuncioDoEstabelecimento(city, firm));
  assert(text.includes('Farinha (unidade)') && text.includes('R$ 3,20'), text);
  assert(!text.includes('Trigo'), text);
});

test('empty outputs, services, closed firms and individually priced products use institutional text', () => {
  const {city, firm} = fixture();
  firm.inventory.remedio = 0;
  let text = anuncioDoEstabelecimento(city, firm);
  assert(!text.includes('R$') && !text.includes('Ervas'), text);
  for (const type of ['laundromat', 'tailor', 'clothing_store', 'cycle_assembler', 'shipyard']) {
    firm.type = type;firm.inventory = {sabao: 5, roupas: 10, bicicleta: 7, canoe: 2};
    text = anuncioDoEstabelecimento(city, firm);
    assert(text.includes('Estrela do Bairro') && !text.includes('R$'), `${type}: ${text}`);
  }
  firm.active = false;
  text = anuncioDoEstabelecimento(city, firm);
  assert(text.includes('não está em funcionamento') && !text.includes('R$'), text);
  firm.active = true;firm.entity.destroyed = true;
  assert(anuncioDoEstabelecimento(city, firm).includes('não está em funcionamento'));
});

test('commercial adapter stays deterministic and rejects missing or invalid catalog quotes', () => {
  const {city, firm} = fixture();
  assert.equal(anuncioDoEstabelecimento(city, firm, {random: seed(77)}),
    anuncioDoEstabelecimento(city, firm, {random: seed(77)}));
  for (const price of [NaN, Infinity, -1, 18.99, undefined]) {
    city.economy.goods.remedio.price = price;
    assert(!anuncioDoEstabelecimento(city, firm).includes('R$'));
  }
  assert.equal(anuncioDoEstabelecimento(city, null), '');
});

test('institutional ads use complete everyday sentences tied to implemented services', () => {
  const domains = [
    [['laundromat'], /roupa|lavanderia|lavagem/iu],
    [['tailor', 'clothing_store'], /roupa|vestir|guarda-roupa/iu],
    [['thrift_store'], /roupa|segunda mão|brechó/iu],
    [['cycle_shop', 'cycle_assembler'], /bicicleta/iu],
    [['cycle_workshop'], /bicicleta|pedal|patinete/iu],
    [['vehicle_wash'], /lavagem|limpeza/iu],
    [['bicycle_rental'], /aluguel|alugar/iu],
    [['skate_workshop'], /skate/iu],
    [['boat_shop', 'shipyard'], /embarcaç|barco|canoa/iu],
    [['boat_workshop'], /barco|embarcaç/iu],
    [['barber'], /cabelo/iu],
    [['bank'], /banco|empréstimo|depósitos|crédito bancário|poupança/iu],
    [['legal_office'], /jurídic|defesa criminal|advocacia/iu],
    [['hotel'], /hospeda|estadia/iu],
    [['show_house', 'theater'], /cultur|espetáculo|música e teatro/iu],
    [['gym', 'sports_center'], /atividades? físicas?|exercício|esporte|treino/iu],
    [['publisher'], /livro|panfleto|publicaç/iu],
    [['newsroom'], /jornal|notícia/iu],
    [['library'], /livro|leitura|biblioteca/iu],
    [['research_institute'], /eleitor|pesquisa de opinião|entrevistas presenciais/iu],
    [['repair_shop'], /móvel|móveis|utensílio|equipamentos domésticos|reparo|cadeira/iu],
    [['cleaner'], /banheiro|mancha|limpeza/iu],
    [['carrier'], /frete|mercadoria|carga|entrega/iu],
    [['market', 'greengrocer'], /mercado|despensa|compras|produtos|lista/iu],
    [['bakery'], /café|padaria|pão/iu],
    [['restaurant', 'kitchen'], /fome|cozinhar|refeição|almoço|cardápio/iu],
    [['pharmacy'], /remédio|farmácia/iu],
    [['clinic'], /saúde|consulta|clínica/iu],
  ];
  for (const [types, domain] of domains) for (const type of types) {
    const {city, firm} = fixture(type), random = seed(123);
    firm.inventory = {};
    const before = JSON.stringify(firm), results = new Set();
    for (let i = 0; i < 300; i++) {
      const text = anuncioDoEstabelecimento(city, firm, {random});
      assert(domain.test(text), `${type}: ${text}`);
      assert(text.includes('Estrela do Bairro') && text.includes('(12, 34)'), text);
      assert(text.startsWith('Estrela do Bairro — '), 'the company is separate from the actual invitation');
      const invitation = text.slice('Estrela do Bairro — '.length).replace(/ Localização:.*$/u, '');
      assert.match(invitation, /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ].*[.!?]$/u, invitation);
      assert(!/R\$|desconto|promoção|garantid|pronta entrega|estoque limitado|elétric/iu.test(text), text);
      assert(!/undefined|null|\s{2}/u.test(text), text);
      assert(!/(?<![\p{L}])(?:por|de|em) (?:o|a|os|as)(?=\s)/iu.test(text), text);
      results.add(text);
    }
    assert(results.size >= 6, `${type}: ${results.size} complete invitations`);
    assert.equal(JSON.stringify(firm), before);
    assert.equal(anuncioDoEstabelecimento(city, firm, {random: seed(83)}),
      anuncioDoEstabelecimento(city, firm, {random: seed(83)}));
  }
});

test('unknown branches use varied neutral copy without inventing services or opening closed firms', () => {
  const {city, firm} = fixture('new_unclassified_business'), random = seed(456), results = new Set();
  firm.inventory = {};
  for (let i = 0; i < 300; i++) {
    const text = anuncioDoEstabelecimento(city, firm, {random});
    assert(/pergunt|convers|funciona|dúvida|conheça|conta/iu.test(text), text);
    assert(!/cabelo|empréstimo|roupas|barcos|R\$/u.test(text), text);
    results.add(text);
  }
  assert(results.size >= 6, `${results.size} complete neutral invitations`);
  firm.active = false;
  const unavailableRandom = () => {throw Error('Closed copy must not select a service');};
  const text = anuncioDoEstabelecimento(city, firm, {random: unavailableRandom});
  assert(text.includes('não está em funcionamento') && text.includes('Estrela do Bairro'), text);
});

test('hourly pamphlets preserve company metadata and generated current offers', () => {
  const {city, firm} = fixture();
  const author = {id: 1, accountId: 'citizen:1', businessIds: [firm.id],
    entity: {properties: {name: 'Ana'}, destroyed: false, x: 12, y: 34}};
  city.citizens = [author];city.accounts = new Map([[author.accountId, author]]);
  city.society = {isAdult: () => true, citizen: id => id === author.id ? author : null};
  city.urgentNeed = () => false;
  city.history = {byCitizen: new Map(), record: () => ({id: 1})};
  const library = city.publications = new CityPublications(city);
  const doc = library.stock(firm, 'panfletos', 1);library.move(doc, author.accountId);
  library.hourly();
  assert.equal(doc.entries.length, 1);
  assert.equal(doc.entries[0].type, 'advertisement');
  assert.equal(doc.entries[0].buildingId, firm.id);
  assert.equal(doc.entries[0].companyLogo, firm.logo);
  assert.equal(doc.entries[0].companyId, firm.id);
  assert.equal(doc.entries[0].companyName, 'Estrela do Bairro');
  assert.equal(doc.entries[0].sellerId, author.id);
  assert.equal(doc.entries[0].sellerName, 'Ana');
  assert(clean(doc.entries[0].text).includes('Remédio'));
  assert(clean(doc.entries[0].text).includes('R$ 18,99'));
  author.publicationReading = {[doc.id]: 1};
  library.hourly();assert.equal(doc.entries.length, 1);
});

test('employees can write employer pamphlets with their own seller identity preserved', () => {
  const {city, firm} = fixture();
  const seller = {id: 1, accountId: 'citizen:1', jobId: firm.id, businessIds: [],
    entity: {properties: {name: 'Bia'}, destroyed: false, x: 12, y: 34}};
  city.citizens = [seller];city.accounts = new Map([[seller.accountId, seller]]);
  city.society = {isAdult: () => true, citizen: id => id === seller.id ? seller : null};
  city.urgentNeed = () => false;city.history = {byCitizen: new Map(), record: () => ({id: 1})};
  const library = city.publications = new CityPublications(city);
  const doc = library.stock(firm, 'panfletos', 1);library.move(doc, seller.accountId);
  library.hourly();
  assert.equal(doc.entries[0].sellerName, 'Bia');
  assert.equal(doc.entries[0].companyId, firm.id);
  seller.entity.properties.name = 'Outro nome';firm.entity.properties.name = 'Nova marca';
  assert.equal(doc.entries[0].sellerName, 'Bia');
  assert.equal(doc.entries[0].companyName, 'Estrela do Bairro');
});

test('editor generation fills the advertisement draft without writing a publication', () => {
  const {city, firm} = fixture();
  const owner = {id: 1, accountId: 'citizen:1', businessIds: [firm.id], entity: {properties: {name: 'Ana'}}};
  const doc = {id: 1, title: 'Panfleto em branco', ownerAccountId: owner.accountId, pages: 1, entries: []};
  city.citizens = [owner];city.accountName = () => 'Ana';city.history = {get: () => null};
  city.society = {isAdult: () => true};
  let writes = 0;
  city.publications = {documents: new Map([[doc.id, doc]]), capacity: () => 2,
    eventSnapshot: () => null, write: () => { writes++; }};
  const ui = {city, selectedPublicationId: doc.id, publicationTab: 'write', publicationContentType: 'advertisement',
    publicationDraft: {value: ''}, inputAt() {}};
  const buttons = new Map(), p = {x: 0, y: 0, w: 400, top: 0, bottom: 1000,
    heading() {}, kv() {}, links() {}, note() {}, buttons() {}, space() {},
    button: (label, action) => buttons.set(label, action)};
  renderPublications(ui, p);
  assert(buttons.has('GERAR ANÚNCIO'));
  buttons.get('GERAR ANÚNCIO')();
  assert(clean(ui.publicationDraft.value).includes('Remédio'));
  assert.equal(writes, 0);assert.equal(doc.entries.length, 0);
  buttons.get('ESCREVER NESTE EXEMPLAR')();assert.equal(writes, 1);
});

test('pamphlet reading shows company mark, offer text and seller separately from the author date', () => {
  const {city, firm} = fixture(), entry = {type: 'advertisement', text: 'Remédio por R$ 18,99.',
    companyLogo: {background: '#123456'}, companyName: 'Estrela do Bairro', sellerName: 'Ana',
    authorName: 'Ana', writtenAt: 100};
  const doc = {id: 1, title: 'Oferta', ownerAccountId: firm.accountId, pages: 1, entries: [entry]};
  city.citizens = [];city.accountName = () => 'Estrela do Bairro';
  city.publications = {documents: new Map([[doc.id, doc]]), capacity: () => 2};
  const values = new Map(), notes = [], ui = {city, selectedPublicationId: doc.id, publicationTab: 'read'};
  let visibleLogo = false;
  const p = {x: 0, y: 0, w: 400, heading() {}, button() {}, links() {},
    visible: () => { visibleLogo = true;return false; },
    kv: (label, value) => values.set(label, value), note: value => notes.push(value)};
  renderPublications(ui, p);
  assert.equal(visibleLogo, true);
  assert.equal(values.get('Empresa'), 'Estrela do Bairro');
  assert.equal(values.get('Vendedor'), 'Ana');
  assert(notes.includes(entry.text));
});
