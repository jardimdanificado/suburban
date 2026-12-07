import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,finishShipment,totalMoney} from './helpers/city.mjs';
import {advanceCitizenInterior} from '../js/city_interiors.js';

test('housing expansion workers enter the actual work floor instead of waiting for a service counter',()=>{
 const city=setup({starter:true,funded:true,population:24}),housing=city.buildings.find(b=>b.type==='super_popular_housing'),builder=city.economy.businesses.find(b=>b.type==='builder');
 const project=city.development.beginExpansion('treasury',housing.id,{floors:1});assert(project);
 const quarry=city.economy.businesses.find(b=>b.type==='quarry');
 if(quarry.inventory.pedra<project.stone){const amount=project.stone-quarry.inventory.pedra;quarry.inventory.pedra+=amount;city.economy.initialStock.pedra+=amount;}
 while(project.inventory.pedra<project.stone){const quantity=Math.min(24,project.stone-project.inventory.pedra),shipment=city.logistics.order(quarry,project,'pedra',quantity,city.economy.goods.pedra.price,{payerAccountId:'treasury'});assert(shipment);finishShipment(city,shipment);}
 const worker=city.society.citizen(builder.workers[0]);assert(worker);
 worker.path=[];worker.indoorLocation=null;worker.entity.x=housing.door.x;worker.entity.y=housing.door.y;worker.task='construction';worker.workProjectId=project.id;worker.targetId=builder.id;
 for(const need of Object.keys(worker.needs))worker.needs[need]=95;
 const money=totalMoney(city),floors=housing.floors;
 for(let i=0;i<2000&&project.status!=='completed';i++){
  city.minute=Math.floor(city.minute/1440)*1440+600;
  city.performTask(worker);
  if(worker.indoorLocation)advanceCitizenInterior(city,worker,4);
 }
 assert(project.labor>0,'crew must reach a work cell in residential premises without a public service room');
 assert.equal(project.status,'completed');assert.equal(housing.floors,floors+1);
 assert.equal(project.inventory.pedra,0);assert.equal(totalMoney(city),money);assert.equal(totalMoney(city),city.currency.netIssued());
});
