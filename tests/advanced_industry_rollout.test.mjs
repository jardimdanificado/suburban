import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment,putAtWorkCell,totalMoney} from './helpers/city.mjs';
import {productionPlan,investProductionPlan} from '../js/city_production_planner.js';
import {INDUSTRIES} from '../js/city_industries.js';
import {advanceCitizenInterior} from '../js/city_interiors.js';

function fixture({stock=true,workers=true,processingProject=false}={}){
 const city=setup({starter:true,funded:true,population:64}),supplier=ensureBusiness(city,'import_exporter',{worker:false});
 // Keep one ready missing processor. Multiple viable firms now share a
 // financed industrial tower, which has its own complete rollout test.
 ensureBusiness(city,'tailor',{worker:false});
 ensureBusiness(city,'mast_factory',{worker:false});
 city.minute=22*1440+9*60;
 for(const c of city.citizens){for(const need of Object.keys(c.needs))c.needs[need]=95;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
 if(stock){for(const [good,quantity] of Object.entries({tabuas:40,tecido:10})){supplier.inventory[good]=quantity;city.economy.initialStock[good]+=quantity;}}
 city.economy.updateDemand(true);
 assert(city.economy.demands.some(row=>row.type==='furniture'&&row.required>0));
 productionPlan(city.economy);city.minute+=721;
 for(let i=0;i<3;i++)city.development.projects.push({id:`housing-queue:${i}`,type:processingProject&&i===0?'sawmill':'popular_housing',service:'building',kind:'building',status:'materials',productionChain:processingProject&&i===0,materialAccountId:`housing-funded:${i}`,accountId:'treasury',stone:99,inventory:{pedra:0},incoming:{}});
 if(!workers)for(const c of city.citizens)if(!c.jobId&&!c.businessIds.length)c.custody={};
 return {city,supplier};
}

test('ordinary household demand funds one ready advanced processor despite a full housing queue',()=>{
 const {city}=fixture(),before=city.development.projects.length;
 assert(!city.economy.businesses.some(b=>b.type==='sawmill'||b.type==='weaving'));
 assert(investProductionPlan(city.economy));
 const projects=city.development.projects.slice(before),project=projects.find(p=>p.type==='furniture');
 assert(project);assert.equal(projects.filter(p=>p.productionChain&&p.kind!=='open-air').length,1);
 assert(project.materialAccountId);assert(city.accounts.get(project.materialAccountId).balance>=project.startupCapital);
 assert(project.startupCapital>=city.currency.price(60000));
 assert.equal(totalMoney(city),city.currency.netIssued());
 investProductionPlan(city.economy);
 assert.equal(city.development.projects.filter(p=>p.type==='furniture').length,1);
});

test('the extra processing slot requires actual inputs, available workers and no other processor in construction',()=>{
 for(const options of [{stock:false},{workers:false},{processingProject:true}]){
  const {city}=fixture(options),before=city.development.projects.length;
  investProductionPlan(city.economy);
  assert(!city.development.projects.slice(before).some(p=>p.type==='furniture'),JSON.stringify(options));
 }
});

test('a financed furniture factory receives paid construction and inputs before producing a real durable good',()=>{
 const {city,supplier}=fixture();
 assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.type==='furniture');assert(project);
 const quarry=city.economy.businesses.find(b=>b.type==='quarry');
 quarry.inventory.pedra+=project.stone;city.economy.initialStock.pedra+=project.stone;
 while(project.inventory.pedra<project.stone){
  const quantity=Math.min(24,project.stone-project.inventory.pedra),shipment=city.logistics.order(quarry,project,'pedra',quantity,city.economy.goods.pedra.price,{payerAccountId:project.materialAccountId});
  assert(shipment);finishShipment(city,shipment);
 }
 const builder=city.building(project.builderId),worker=city.society.citizen(builder.workers[0]);assert(worker);
 for(let i=0;i<10000&&project.status!=='completed';i++){
  if(worker.path.length){const point=worker.path.at(-1);worker.entity.x=point.x;worker.entity.y=point.y;worker.path=[];}
  if(worker.indoorLocation)advanceCitizenInterior(city,worker,100);
  assert(city.development.work(project,worker));
 }
 assert.equal(project.status,'completed');
 const furniture=city.buildings.find(b=>b.plotId===project.plotId),owner=city.society.citizen(furniture.ownerId);assert(owner);
 for(const [good,quantity] of Object.entries(INDUSTRIES.furniture.inputs)){
  const shipment=city.economy.transferGoods(supplier,furniture,good,quantity,city.economy.goods[good].price);assert(shipment);finishShipment(city,shipment);
 }
 const produced=city.economy.produced.moveis;
 putAtWorkCell(city,owner,furniture);
 for(let i=0;i<200&&city.economy.produced.moveis===produced;i++){
  advanceCitizenInterior(city,owner,10);city.economy.productionWork(furniture,owner);
 }
 assert.equal(city.economy.produced.moveis,produced+1);assert.equal(furniture.inventory.moveis,1);
 assert.equal(furniture.inventory.tabuas,0);assert.equal(furniture.inventory.tecido,0);
 assert.equal(totalMoney(city),city.currency.netIssued());
});
