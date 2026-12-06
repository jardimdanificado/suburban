import {gerarAnuncioComercial} from './gerador_comercial.js';
import {INDUSTRIES} from './city_industries.js';
import {SUBSTANCE_CONTROLLED_GOODS} from './city_substance_catalog.js';

const mealShops = new Set(['market', 'greengrocer', 'bakery', 'restaurant', 'kitchen']);
// These products have individual stock and prices outside the goods catalog.
// Their institutional ads must not quote the wholesale reference price.
const individualStock = new Set(['tailor', 'clothing_store', 'thrift_store',
  'cycle_shop', 'boat_shop', 'cycle_assembler', 'skate_workshop', 'shipyard']);
const validPrice = price => Number.isSafeInteger(price) && price >= 0;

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
  const invitation = open ? 'Consulte os serviços e as condições de atendimento.'
    : 'Este estabelecimento não está em funcionamento.';
  return [`${name}: ${branch}.`, invitation, location].filter(Boolean).join(' ');
}
