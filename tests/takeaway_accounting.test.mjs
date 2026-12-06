import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {POCKET_RULES} from '../js/city_supplies.js';
import {taxRate} from '../js/city_sales_tax.js';
import {observeEconomicFlow} from '../scripts/economic-flow-observer.mjs';

test('takeaway purchases record business revenue, food sales tax, commercial history and household circulation',()=>{
  const city=setup({starter:true,population:24}),shop=ensureBusiness(city,'market',{worker:false}),person=city.citizens.find(c=>city.society.isAdult(c));
  for(const good of Object.keys(shop.inventory))shop.inventory[good]=0;
  shop.inventory.pao=POCKET_RULES.foodCapacity*3;
  person.provisions=0;person.pocket={food:[],water:0,receivedMeals:0,receivedWater:0};person.needs.food=100;person.needs.water=100;
  person.task='supplies';person.targetId=shop.id;person.path=[];person.entity.x=shop.door.x;person.entity.y=shop.door.y;
  const offer=city.economy.mealOffer(shop,person);assert(offer);assert.equal(offer.inputs.pao,3);
  const gross=offer.price*POCKET_RULES.foodCapacity,rate=taxRate(city,'food'),tax=Math.floor(offer.price*rate/(1+rate))*POCKET_RULES.foodCapacity;
  const before={buyer:person.balance,shop:shop.balance,revenue:shop.totalRevenue,tax:shop.salesTaxPaid||0,treasury:city.treasury,money:totalMoney(city)},flow=observeEconomicFlow(city);
  city.supplies.arrive(person);
  assert.equal(person.pocket.food.length,POCKET_RULES.foodCapacity);assert.equal(shop.inventory.pao,0);
  assert.equal(person.balance,before.buyer-gross);assert.equal(shop.balance,before.shop+gross-tax);
  assert.equal(shop.totalRevenue,before.revenue+gross);assert.equal(shop.salesTaxPaid,before.tax+tax);assert.equal(city.treasury,before.treasury+tax);
  const sales=city.marketHistory.filter(row=>row.reason==='Serviço: Alimentação para levar');
  assert.equal(sales.length,POCKET_RULES.foodCapacity);assert(sales.every(row=>row.buyer===person.accountId&&row.seller===shop.accountId&&row.kind==='service'));
  const circulation=flow.snapshot().cumulative.consumer;
  assert.equal(circulation.transactions,POCKET_RULES.foodCapacity);assert.equal(circulation.amount,gross);assert.equal(circulation.buyers,1);assert.equal(circulation.sellers,1);
  assert.equal(totalMoney(city),before.money);assert.equal(totalMoney(city),city.currency.netIssued());
});
