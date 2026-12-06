import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,finishShipment,totalMoney,ensureBusiness} from './helpers/city.mjs';
import {setEconomicPolicy} from '../js/city_economic_policies.js';

function fixture(){
  const city=setup(),shop=city.economy.businesses.find(b=>b.type==='market');
  const farm=city.economy.businesses.find(b=>b.type==='farm'&&b.crop==='maca');
  const buyer=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.businessIds.length);
  city.minute=9*60;
  for(const c of city.citizens){for(const need of Object.keys(c.needs))c.needs[need]=95;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
  shop.retailAssortment=['maca','oleo'];shop.retailAssortmentDay=city.day;
  city.economy.accepts=(building,good)=>building===shop&&good==='maca';
  assert(city.transfer('treasury',buyer.accountId,10000,'Test household purchasing capital'));
  return {city,shop,farm,buyer};
}

test('local supply can replenish, sell out and replenish again without losing acquisition costs or money',()=>{
  const {city,shop,farm,buyer}=fixture(),money=totalMoney(city),beforeGoods=city.goodsStock('maca');
  city.politics.policy.salesTaxes.food=.5;assert(setEconomicPolicy(city,'essentialConsumptionRelief',0));
  assert(city.transfer('treasury',buyer.accountId,10000,'Test taxed meal budget'));
  farm.inventory.maca+=24;city.economy.initialStock.maca+=24;
  const consumed=city.economy.consumed.maca;
  for(let cycle=0;cycle<2;cycle++){
    const supplierCash=farm.balance,shopRevenue=shop.totalRevenue;
    city.economy.trade();
    const shipment=city.logistics.shipments.find(s=>s.seller===farm&&s.buyer===shop&&s.status==='waiting');
    assert(shipment);assert.equal(shipment.quantity,12);
    assert.equal(shop.inventory.maca,0);
    const acquisition=shipment.cost+shipment.fee+(shipment.serviceFee||0);
    finishShipment(city,shipment);
    assert.equal(farm.balance-supplierCash,shipment.cost);
    const shopCash=shop.balance;
    buyer.entity.x=shop.door.x;buyer.entity.y=shop.door.y;
    for(let meal=0;meal<4;meal++){buyer.needs.food=30;assert(city.economy.consumeMeal(buyer,shop));}
    assert.equal(shop.inventory.maca,0);
    assert(shop.totalRevenue-shopRevenue>=acquisition*1.35);
    assert(shop.balance-shopCash>=acquisition*1.35);
    assert.equal(totalMoney(city),money);
  }
  assert.equal(city.economy.consumed.maca-consumed,24);
  assert.equal(city.goodsStock('maca'),beforeGoods);
});

test('automatic replenishment buys a smaller batch when freight would consume the operating reserve',()=>{
  const {city,shop,farm}=fixture();
  for(const carrier of city.economy.businesses.filter(b=>b.type==='carrier'))carrier.active=false;
  farm.inventory.maca=12;
  const reserve=Math.max(city.currency.price(5000),city.fiscal.businessReserve(shop));
  const target=reserve+12*city.economy.goods.maca.price;
  assert(city.transfer(shop.accountId,'treasury',shop.balance-target,'Test operating reserve'));
  const money=totalMoney(city);
  city.economy.trade();
  const shipment=city.logistics.shipments.find(s=>s.seller===farm&&s.buyer===shop&&s.status==='waiting');
  assert(shipment);assert(shipment.quantity>0&&shipment.quantity<12);
  assert(shipment.fee>0);assert(shop.balance>=reserve);
  assert.equal(shop.incoming.maca,shipment.quantity);
  assert.equal(totalMoney(city),money);
});

test('shops review their assortment when the next day brings a new local harvest',()=>{
  const {city,shop,farm}=fixture();
  shop.retailAssortment=['maca','goiaba','coentro','feijao','oleo'];
  assert(!city.economy.retailAssortment(shop).includes('milho'));
  farm.crop='milho';farm.inventory.milho=500;
  city.minute+=1440;
  // Restore the ordinary retail acceptance rules after the isolated trade fixture.
  delete city.economy.accepts;
  assert(city.economy.retailAssortment(shop).includes('milho'));
  assert(shop.retailAssortment.includes('oleo'));
});

test('meal selection checks the final acquired price and keeps affordable alternatives available',()=>{
  const {city,shop,buyer}=fixture();
  shop.inventory.maca=3;shop.inventory.milho=3;shop.inventoryUnitCost={maca:10000};
  buyer.foodPreferences={maca:1,milho:-1};
  assert(city.transfer(buyer.accountId,'treasury',buyer.balance-1000,'Test meal budget'));
  const offer=city.economy.mealOffer(shop,buyer);
  assert(offer);assert.deepEqual(offer.inputs,{milho:3});assert(offer.price<=buyer.balance);
  const publicKitchen=city.buildings.find(b=>b.type==='popular_refectory')||city.townhall();
  publicKitchen.inventoryUnitCost={pao:10000};
  const poor=city.citizens.find(c=>c!==buyer&&!c.businessIds.length&&!city.politics.officeHolder(c));
  if(poor.balance)assert(city.transfer(poor.accountId,'treasury',poor.balance,'Test assistance eligibility'));
  assert.equal(city.economy.mealOffer(publicKitchen,poor).price,0);
});

test('retail consumer goods recover their delivered cost and reject unaffordable offers',()=>{
  const {city,shop,buyer}=fixture();
  shop.inventory.oleo=2;shop.inventoryUnitCost={oleo:500};buyer.inventory={};
  const offer=city.economy.consumerOffer(buyer,shop);
  assert(offer);assert.equal(offer.good,'oleo');assert.equal(offer.price,810);
  buyer.entity.x=shop.door.x;buyer.entity.y=shop.door.y;
  const money=totalMoney(city),cash=shop.balance;
  assert(city.economy.buyConsumerGood(buyer,shop));
  assert(shop.balance-cash>=500*1.35);assert.equal(buyer.inventory.oleo,1);assert.equal(totalMoney(city),money);
  buyer.inventory.oleo=0;
  assert(city.transfer(buyer.accountId,'treasury',buyer.balance-809,'Test consumer budget'));
  assert.equal(city.economy.consumerOffer(buyer,shop),null);
});

test('laundry covers acquired soap and tax, then consumes one real unit per service',()=>{
  const {city,buyer}=fixture(),laundry=ensureBusiness(city,'laundromat');
  laundry.inventory.sabao=1;laundry.inventoryUnitCost={sabao:2000};buyer.wardrobe[0].dirt=20;
  const offer=city.economy.consumerOffer(buyer,laundry);assert(offer);assert.equal(offer.service,'laundry');
  buyer.entity.x=laundry.door.x;buyer.entity.y=laundry.door.y;
  const money=totalMoney(city),cash=laundry.balance,consumed=city.economy.consumed.sabao;
  assert(city.economy.buyConsumerGood(buyer,laundry));
  assert(laundry.balance-cash>=2000*1.35);
  assert.equal(laundry.inventory.sabao,0);assert.equal(city.economy.consumed.sabao-consumed,1);
  assert.equal(totalMoney(city),money);assert.equal(city.economy.consumerOffer(buyer,laundry),null);
});

test('prepared meals compare affordable final prices before selecting the favorite dish',()=>{
  const {city,shop,buyer}=fixture();
  shop.inventory.marmita=1;shop.inventory.marmita_simples=1;
  shop.inventoryUnitCost={marmita:2000,marmita_simples:300};buyer.foodPreferences={marmita:1,marmita_simples:-1};
  assert(city.transfer(buyer.accountId,'treasury',buyer.balance-1200,'Test packed meal budget'));
  const offer=city.economy.mealOffer(shop,buyer);
  assert(offer);assert.equal(offer.good,'marmita_simples');assert(offer.price<=buyer.balance);
});

test('fair meals use food tax relief even when their synthetic recipe id has no goods tax category',()=>{
  const {city,shop,buyer}=fixture();
  city.politics.policy.salesTaxes.services=.5;assert(setEconomicPolicy(city,'essentialConsumptionRelief',1));
  shop.inventory.maca=3;shop.inventoryUnitCost={maca:300};
  const vendor={businessId:shop.id,position:{...shop.door},stock:{maca:3}},site={id:'tax-regression'};
  buyer.entity.x=vendor.position.x;buyer.entity.y=vendor.position.y;
  const offer=city.economy.streetMarketMealOffer(buyer,vendor),cash=shop.balance,tax=shop.salesTaxPaid||0;
  assert(offer);assert.equal(offer.good,'single_maca');
  assert(city.economy.consumeStreetMarketMeal(buyer,{site,vendor}));
  assert.equal(shop.balance-cash,offer.price);assert.equal(shop.salesTaxPaid||0,tax);
  assert(shop.balance-cash>=900*1.35);
});
