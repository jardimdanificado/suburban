import test from 'node:test';
import assert from 'node:assert/strict';
import {CityEconomy} from '../js/city_economy.js';
import {CityResourceCatalog} from '../js/city_resource_catalog.js';

function fixture(){
 let nextEvent=1;const buildings=[1,2].map(id=>({id,active:true,entity:{properties:{name:`Empresa ${id}`}},inventory:{sabao:0,tabuas:0},incoming:{}}));
 const city={minute:600,buildings,citizens:[],currency:{price:n=>Math.round(n)},politics:{policy:{}},worldPort:{cityId:'test:provenance'},development:{projects:[]},building:id=>buildings.find(b=>b.id===id),history:{lastGoodsEvent:new Map(),record:(type,message,accounts,details)=>({id:nextEvent++,...details})}};
 const economy=Object.assign(Object.create(CityEconomy.prototype),{city,goods:{sabao:{label:'Sabão'},tabuas:{label:'Tábuas'}},goodsLedger:[],produced:{},consumed:{},initialStock:{},lost:{}});city.economy=economy;city.resources=new CityResourceCatalog(city);
 return {city,economy,source:buildings[0],destination:buildings[1]};
}

test('soap consumed by an ordinary service retires its holdings and retains provenance in the event',()=>{
 const {city,economy,source}=fixture();source.inventory.sabao=3;const lot=city.resources.addLot(source,'sabao',3,{sourceKind:'production'});
 source.inventory.sabao--;const event=economy.recordGoods('laundry-soap','sabao',1,source.id,null);
 assert.deepEqual(source.resourceLots.sabao,[{lotId:lot.id,quantity:2}]);assert.deepEqual(event.sourceLots,[{lotId:lot.id,quantity:1}]);
 assert.deepEqual(economy.goodsLedger.at(-1).sourceLots,event.sourceLots);assert.equal(source.inventory.sabao,2);
 source.inventory.sabao=0;economy.recordGoods('civic-service','sabao',2,source.id,null);
 assert.deepEqual(source.resourceLots.sabao,[]);assert.equal(city.resources.lots[lot.id].quantity,3);
});

test('recording reconciles only outstanding excess after industrial consumption and logistics movement',()=>{
 const {city,economy,source,destination}=fixture();source.inventory.tabuas=6;const lot=city.resources.addLot(source,'tabuas',6,{sourceKind:'production'});
 city.resources.recordProduction(source,{tabuas:2},{sabao:1},{id:7});source.inventory.tabuas-=2;source.inventory.sabao++;
 const input=economy.recordGoods('recipe-input','tabuas',2,source.id,null);assert.equal(input.sourceLots,undefined);assert.deepEqual(source.resourceLots.tabuas,[{lotId:lot.id,quantity:4}]);
 city.resources.moveLots(source,destination,'tabuas',3);source.inventory.tabuas-=3;destination.inventory.tabuas+=3;
 economy.recordGoods('dispatch','tabuas',3,source.id,destination.id);economy.recordGoods('delivery','tabuas',3,source.id,destination.id);
 assert.deepEqual(source.resourceLots.tabuas,[{lotId:lot.id,quantity:1}]);assert.deepEqual(destination.resourceLots.tabuas,[{lotId:lot.id,quantity:3}]);
 source.inventory.tabuas=0;const supplied=[{lotId:'explicit',quantity:1}];const event=economy.recordGoods('boat-repair','tabuas',1,source.id,null,{sourceLots:supplied});
 assert.equal(event.sourceLots,supplied);assert.deepEqual(source.resourceLots.tabuas,[]);
});
