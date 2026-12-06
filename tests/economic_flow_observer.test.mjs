import test from 'node:test';
import assert from 'node:assert/strict';
import {observeEconomicFlow} from '../scripts/economic-flow-observer.mjs';

function fixture(){
  const city={minute:480,economy:{produced:{trigo:10,pao:0},consumed:{trigo:0,pao:0}},logistics:{delivered:3},development:{projects:[]},sanitation:{jobs:[]},accounts:new Map(),buildings:[{accountId:'treasury',active:true,entity:{destroyed:false}}]};
  const account=(id,properties={},extra={})=>city.accounts.set(id,{balance:100000,entity:{properties},...extra});
  account('person:1',{citizen:true});account('person:2',{citizen:true});account('shop',{cityBuilding:true});account('farm',{cityBuilding:true});account('treasury');account('foreign',{}, {externalMoney:true});
  city.transfer=function(from,to,amount){const a=this.accounts.get(from),b=this.accounts.get(to);if(!a||!b||amount<0||a.balance<amount)return false;if(from!==to){a.balance-=amount;b.balance+=amount;}return true;};
  return city;
}

test('flow counts household purchases, takeaway and fair meals without a commercial journal',()=>{
  const city=fixture(),flow=observeEconomicFlow(city),initial=city.accounts.get('person:1').balance;
  for(const reason of ['Serviço: Alimentação (Pão)','Alimento para levar','Serviço: Refeição na feira de rua (Pão)','Serviço: Venda de Roupa'])assert(city.transfer('person:1','shop',100,reason,{good:'pao',quantity:3}));
  assert(city.transfer('person:2','shop',100,'Compra de bicicleta',{good:'bicicleta',quantity:1}));
  assert(city.transfer('person:1','shop',100,'Compra de participação empresarial'));
  assert(city.transfer('person:1','treasury',50,'Serviço: Alimentação (Pão)',{good:'pao',quantity:3}));
  const {cumulative}=flow.snapshot();
  assert.deepEqual(cumulative.consumer,{transactions:6,amount:550,buyers:2,sellers:2,units:{pao:15,bicicleta:1}});
  assert.equal(city.accounts.get('person:1').balance,initial-550);
  assert.equal(city.marketHistory,undefined);
});

test('flow settles wholesale against its actual payer and excludes external trade and reservations',()=>{
  const city=fixture(),flow=observeEconomicFlow(city);
  city.accounts.set('escrow',{balance:10000,seller:city.accounts.get('farm'),payerAccountId:'shop',good:'trigo',quantity:6});
  assert(city.transfer('shop','escrow',100,'Reserva de compra e frete'));
  assert(city.transfer('escrow','farm',600,'Atacado: Trigo'));
  assert(city.transfer('escrow','farm',50,'Frete entregue'));
  assert(city.transfer('foreign','farm',1000,'Exportação: Trigo',{good:'trigo',quantity:10}));
  assert(city.transfer('shop','foreign',1000,'Atacado: Trigo',{good:'trigo',quantity:10}));
  assert.equal(city.transfer('shop','farm',Number.MAX_SAFE_INTEGER,'Atacado: Trigo'),false);
  assert(city.transfer('shop','farm',0,'Atacado: Trigo'));
  assert.deepEqual(flow.snapshot().cumulative.wholesale,{transactions:1,amount:600,buyers:1,sellers:1,units:{trigo:6}});
});

test('flow reports production, consumption, delivery and wage deltas per period and since attachment',()=>{
  const city=fixture(),original=city.transfer,flow=observeEconomicFlow(city);
  city.minute+=60;city.economy.produced.pao+=3;city.economy.consumed.trigo+=2;city.logistics.delivered+=2;
  city.transfer('shop','person:1',200,'Salário');city.transfer('shop','person:1',200,'Salário');
  let snapshot=flow.snapshot();
  assert.equal(snapshot.period.fromMinute,480);assert.equal(snapshot.period.toMinute,540);
  assert.deepEqual(snapshot.period.produced,{pao:3});assert.deepEqual(snapshot.period.consumed,{trigo:2});assert.equal(snapshot.period.deliveries,2);
  assert.deepEqual(snapshot.period.wages,{payments:2,amount:400,recipients:1});
  city.minute+=60;city.economy.produced.pao+=6;city.economy.consumed.pao+=3;city.logistics.delivered++;
  city.transfer('shop','person:2',300,'Salário');snapshot=flow.snapshot();
  assert.deepEqual(snapshot.period.produced,{pao:6});assert.deepEqual(snapshot.cumulative.produced,{pao:9});
  assert.deepEqual(snapshot.period.consumed,{pao:3});assert.deepEqual(snapshot.cumulative.consumed,{trigo:2,pao:3});
  assert.equal(snapshot.period.deliveries,1);assert.equal(snapshot.cumulative.deliveries,3);
  assert.deepEqual(snapshot.period.wages,{payments:1,amount:300,recipients:1});assert.deepEqual(snapshot.cumulative.wages,{payments:3,amount:700,recipients:2});
  flow.restore();assert.equal(city.transfer,original);
});
