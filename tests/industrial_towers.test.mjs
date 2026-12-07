import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,finishShipment,putAtWorkCell,totalMoney} from './helpers/city.mjs';
import {INDUSTRIES} from '../js/city_industries.js';
import {INDUSTRIAL_BUSINESSES,officeFloors,rentOffice,rentAvailableIndustry,industrialSpaceDemand,collectOfficeRents} from '../js/city_offices.js';
import {productionPlan,investProductionPlan} from '../js/city_production_planner.js';
import {advanceCitizenInterior} from '../js/city_interiors.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {setEconomicPolicy} from '../js/city_economic_policies.js';
import {fundDevelopmentStartup} from '../js/city_development_incentives.js';

function fixture({tower=true}={}){
 const city=setup({starter:true,funded:true,population:64});
 const [owner,a,b]=city.citizens.filter(c=>city.politics.canOwnBusiness(c));
 for(const person of [owner,a,b])if(person.balance<2000000)city.transfer('treasury',person.accountId,2000000-person.balance,'Fixture industrial capital');
 let industrial;
 if(tower){
  for(const site of city.economy.locateBuilding('industrial_tower')){industrial=city.addBuilding('industrial_tower',site.x,site.y,{...site,width:4,depth:4,floors:3,free:true});if(industrial)break;}
  assert(industrial);city.economy.activateBusiness(industrial,owner);
 }
 return {city,tower:industrial,owner,a,b};
}

test('industrial floors accept processors and preserve dedicated extraction and waterfront sites',()=>{
 const {city,tower,a}=fixture();
 for(const type of ['weaving','furniture','cycle_assembler','bakery'])assert(INDUSTRIAL_BUSINESSES.has(type),type);
 for(const type of ['iron_mine','quarry','forestry','fiber_farm','fishery','charcoal','shipyard','boat_workshop','boat_shop','newsroom','bank']){
  assert(!INDUSTRIAL_BUSINESSES.has(type),type);
  assert.equal(rentOffice(city,tower.id,0,type,a.id),null,type);
 }
 const first=rentOffice(city,tower.id,0,'weaving',a.id),second=rentOffice(city,tower.id,1,'furniture',a.id);
 assert(first);assert(second);assert.equal(rentOffice(city,tower.id,0,'furniture',a.id),null);
 assert.equal(first.inventoryCapacity,4*4*16);assert.equal(first.jobs,INDUSTRIES.weaving.jobs);
 assert.notEqual(first.inventory,second.inventory);assert.notEqual(first.accountId,second.accountId);
 assert(first.units.every(u=>u.z===0));assert(second.units.every(u=>u.z===1));
 assert.equal(tower.jobs,0);assert.equal(officeFloors(city,tower).filter(f=>f.tenantId).length,2);
 assert.equal(totalMoney(city),city.currency.netIssued());
});

test('industrial tenants pay actual daily rent, preserve leases in state transfers and release insolvent floors',()=>{
 const {city,tower,a}=fixture(),total=totalMoney(city),before=tower.balance,firm=rentAvailableIndustry(city,'weaving',a);
 assert(firm);assert(tower.balance>before);assert(firm.balance>=city.currency.price(60000));
 city.minute+=1440;const balance=tower.balance;collectOfficeRents(city);assert.equal(tower.balance,balance+firm.officeLease.rent);
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);
 assert.equal(mirror.building(firm.id).officeTenantOf,tower.id);assert.equal(officeFloors(mirror,mirror.building(tower.id))[firm.officeFloor].tenantId,firm.accountId);
 city.transfer(firm.accountId,'treasury',firm.balance,'Fixture insolvency');
 for(let i=0;i<3;i++){city.minute+=1440;collectOfficeRents(city);}
 assert.equal(firm.officeLease.status,'ended');assert(!firm.active);assert.equal(officeFloors(city,tower)[firm.officeFloor].tenantId,null);
 assert.equal(totalMoney(city),total);
});

test('startup incentives match the full industrial contribution before paying the grant once',()=>{
 const {city,tower,a}=fixture(),capital=city.currency.price(600000),money=totalMoney(city),before=a.balance;
 setEconomicPolicy(city,'industryIncentive',.05);setEconomicPolicy(city,'startupCapitalMatch',.25);setEconomicPolicy(city,'developmentSpendingShare',.6);
 const firm=rentOffice(city,tower.id,0,'cycle_assembler',a.id);assert(firm);
 const grant=firm.developmentStartupGrant,expected=Math.floor(capital*.05*.25*2);
 assert.equal(firm.developmentInitialCapital,capital);assert.equal(before-a.balance,capital+firm.officeLease.rent);
 assert.equal(grant?.amount,expected);assert.equal(firm.balance,capital+expected);
 const balance=firm.balance,spent=city.politics.developmentPrograms.totalSpent;
 assert.equal(fundDevelopmentStartup(city,firm,{invested:capital}),0);assert.equal(firm.balance,balance);
 assert.equal(city.politics.developmentPrograms.totalSpent,spent);assert.equal(city.politics.developmentPrograms.startups,1);
 assert.equal(totalMoney(city),money);assert.equal(totalMoney(city),city.currency.netIssued());
});

test('invalid requested capital falls back safely and explicit zero never creates an investment or grant',()=>{
 const {city,a}=fixture(),total=totalMoney(city);
 for(const [type,capital]of [['weaving',NaN],['furniture',Infinity],['ropeworks',-1],['paper_mill',12.5],['mast_factory',Number.MAX_SAFE_INTEGER+1]]){
  const firm=ensureBusiness(city,type,{budget:0,worker:false}),before=a.balance;firm.municipal=false;
  city.economy.activateBusiness(firm,a,null,true,{capital});
  assert.equal(firm.developmentInitialCapital,city.currency.price(20000));assert.equal(before-a.balance,city.currency.price(20000));
 }
 const firm=ensureBusiness(city,'tailor',{budget:0,worker:false}),before=a.balance;firm.municipal=false;
 city.economy.activateBusiness(firm,a,null,true,{capital:0});
 assert.equal(firm.developmentInitialCapital,0);assert.equal(firm.balance,0);assert.equal(a.balance,before);assert.equal(firm.developmentStartupGrant,undefined);
 assert.equal(totalMoney(city),total);assert.equal(totalMoney(city),city.currency.netIssued());
});

test('two upstairs factories receive paid inputs and turn fibers into cloth and furniture',()=>{
 const {city,tower,a,b}=fixture(),supplier=ensureBusiness(city,'import_exporter',{worker:false}),weaving=rentOffice(city,tower.id,1,'weaving',a.id),furniture=rentOffice(city,tower.id,2,'furniture',b.id);
 assert(weaving);assert(furniture);
 for(const [good,quantity] of Object.entries({fibras:4,tabuas:4})){supplier.inventory[good]+=quantity;city.economy.initialStock[good]+=quantity;}
 for(const [target,good,quantity] of [[weaving,'fibras',4],[furniture,'tabuas',4]]){
  const shipment=city.economy.transferGoods(supplier,target,good,quantity,city.economy.goods[good].price);assert(shipment);finishShipment(city,shipment);
 }
 putAtWorkCell(city,a,weaving);
 for(let i=0;i<100&&weaving.inventory.tecido<1;i++){advanceCitizenInterior(city,a,10);city.economy.productionWork(weaving,a);}
 assert.equal(weaving.inventory.tecido,3);assert.equal(weaving.inventory.fibras,0);
 assert.equal(a.indoorLocation.buildingId,weaving.id);assert.equal(city.units.get(a.indoorLocation.unitId).z,1);
 const fabric=city.economy.transferGoods(weaving,furniture,'tecido',1,city.economy.goods.tecido.price);assert(fabric);finishShipment(city,fabric);
 putAtWorkCell(city,b,furniture);
 for(let i=0;i<100&&furniture.inventory.moveis<1;i++){advanceCitizenInterior(city,b,10);city.economy.productionWork(furniture,b);}
 assert.equal(furniture.inventory.moveis,1);assert.equal(furniture.inventory.tabuas,0);assert.equal(furniture.inventory.tecido,0);
 assert.equal(city.units.get(b.indoorLocation.unitId).z,2);assert.equal(city.economy.produced.moveis,1);
 assert.equal(totalMoney(city),city.currency.netIssued());
});

test('ordinary demand leases an industrial floor even when housing occupies the construction queue',()=>{
 const {city,tower}=fixture(),supplier=ensureBusiness(city,'import_exporter',{worker:false});
 city.minute=22*1440+9*60;
 for(const citizen of city.citizens){for(const need of Object.keys(citizen.needs))citizen.needs[need]=95;citizen.task=null;citizen.path=[];citizen.indoorLocation=null;citizen.conversation=null;}
 for(const [good,quantity]of Object.entries({tabuas:40,tecido:10})){supplier.inventory[good]+=quantity;city.economy.initialStock[good]+=quantity;}
 city.economy.updateDemand(true);
 for(let i=0;i<4;i++)city.development.projects.push({id:`industrial-housing:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',materialAccountId:`industrial-housing-funded:${i}`,accountId:'treasury',stone:99,inventory:{pedra:0},incoming:{}});
 const before=city.development.projects.length;
 assert(investProductionPlan(city.economy));
 const tenant=city.economy.businesses.find(f=>f.officeTenantOf===tower.id&&f.type==='furniture');assert(tenant);
 assert(!city.development.projects.slice(before).some(p=>p.type==='furniture'));
 assert(tenant.balance>=city.currency.price(60000));assert.equal(totalMoney(city),city.currency.netIssued());
});

test('industrial space demand requires multiple viable processors and counts existing floors',()=>{
 const {city,tower}=fixture(),supplier=ensureBusiness(city,'import_exporter',{worker:false});
 city.economy.demands=[{type:'furniture',score:100},{type:'weaving',score:100},{type:'iron_mine',score:200}];
 assert.equal(industrialSpaceDemand(city).needed,0);
 supplier.inventory.tabuas=8;supplier.inventory.tecido=2;supplier.inventory.fibras=8;
 let demand=industrialSpaceDemand(city);assert.equal(demand.needed,2);assert.equal(demand.vacant,3);assert.equal(demand.missing,0);
 tower.active=false;demand=industrialSpaceDemand(city);assert.equal(demand.missing,2);
 city.development.projects.push({id:'industrial-planned',type:'industrial_tower',floors:3,status:'materials'});
 assert.equal(industrialSpaceDemand(city).missing,0);
});

test('normal household demand finances one shared industrial tower through a full queue and produces furniture upstairs',()=>{
 const {city}=fixture({tower:false}),supplier=ensureBusiness(city,'import_exporter',{worker:false});
 city.minute=22*1440+9*60;
 for(const c of city.citizens){for(const need of Object.keys(c.needs))c.needs[need]=95;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
 for(const [good,quantity]of Object.entries({tabuas:40,tecido:10})){supplier.inventory[good]+=quantity;city.economy.initialStock[good]+=quantity;}
 city.economy.updateDemand(true);
 assert(industrialSpaceDemand(city).missing>=2);productionPlan(city.economy);city.minute+=721;
 for(let i=0;i<7;i++)city.development.projects.push({id:`industrial-full-queue:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',materialAccountId:`industrial-queue-funded:${i}`,accountId:'treasury',stone:99,inventory:{pedra:0},incoming:{}});
 assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.type==='industrial_tower');assert(project);assert(project.materialAccountId);assert(project.stone>0);
 assert(!city.development.projects.some(p=>p.type==='furniture'));
 investProductionPlan(city.economy);assert.equal(city.development.projects.filter(p=>p.type==='industrial_tower').length,1);
 const quarry=city.economy.businesses.find(b=>b.type==='quarry');quarry.inventory.pedra+=project.stone;city.economy.initialStock.pedra+=project.stone;
 while(project.inventory.pedra<project.stone){
  const shipment=city.logistics.order(quarry,project,'pedra',Math.min(24,project.stone-project.inventory.pedra),city.economy.goods.pedra.price,{payerAccountId:project.materialAccountId});assert(shipment);finishShipment(city,shipment);
 }
 const builder=city.building(project.builderId),worker=city.society.citizen(builder.workers[0]);assert(worker);
 for(let i=0;i<10000&&project.status!=='completed';i++){
  if(worker.path.length){const point=worker.path.at(-1);worker.entity.x=point.x;worker.entity.y=point.y;worker.path=[];}
  if(worker.indoorLocation)advanceCitizenInterior(city,worker,100);
  assert(city.development.work(project,worker));
 }
 assert.equal(project.status,'completed');const tower=city.buildings.find(b=>b.plotId===project.plotId);assert(tower?.active);assert.equal(tower.type,'industrial_tower');
 assert(investProductionPlan(city.economy));
 const firm=city.economy.businesses.find(b=>b.type==='furniture'&&b.officeTenantOf===tower.id);assert(firm);
 for(const [good,quantity]of Object.entries(INDUSTRIES.furniture.inputs)){const shipment=city.economy.transferGoods(supplier,firm,good,quantity,city.economy.goods[good].price);assert(shipment);finishShipment(city,shipment);}
 const owner=city.society.citizen(firm.ownerId);assert(owner);putAtWorkCell(city,owner,firm);
 for(let i=0;i<100&&firm.inventory.moveis<1;i++){advanceCitizenInterior(city,owner,10);city.economy.productionWork(firm,owner);}
 assert.equal(firm.inventory.moveis,1);assert.equal(firm.inventory.tabuas,0);assert.equal(firm.inventory.tecido,0);assert.equal(totalMoney(city),city.currency.netIssued());
});

test('a shared tower cannot bypass a full queue before waiting or without a workforce',()=>{
 for(const noWorkers of [false,true]){
  const {city}=fixture({tower:false}),supplier=ensureBusiness(city,'import_exporter',{worker:false});
  city.minute=22*1440+9*60;for(const [good,quantity]of Object.entries({tabuas:40,tecido:10})){supplier.inventory[good]+=quantity;city.economy.initialStock[good]+=quantity;}
  city.economy.updateDemand(true);productionPlan(city.economy);if(noWorkers)city.minute+=721;
  for(let i=0;i<7;i++)city.development.projects.push({id:`industrial-slot:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',materialAccountId:`industrial-slot-funded:${i}`,accountId:'treasury',stone:99,inventory:{pedra:0},incoming:{}});
  if(noWorkers)for(const c of city.citizens)if(!c.jobId&&!c.businessIds.length)c.custody={};
  investProductionPlan(city.economy);assert(!city.development.projects.some(p=>p.type==='industrial_tower'),noWorkers?'workforce':'wait');
 }
});

test('an unfunded shared shell does not freeze an independently financeable processor',()=>{
 const {city,a}=fixture({tower:false}),supplier=ensureBusiness(city,'import_exporter',{worker:false});
 city.minute=22*1440+9*60;for(const c of city.citizens){for(const need of Object.keys(c.needs))c.needs[need]=95;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;}
 for(const [good,quantity]of Object.entries({tabuas:40,tecido:10})){supplier.inventory[good]+=quantity;city.economy.initialStock[good]+=quantity;}
 city.economy.updateDemand(true);productionPlan(city.economy);city.minute+=721;
 city.transfer(a.accountId,'treasury',a.balance,'Fixture unfunded project');a.creditAllowed=false;
 city.development.projects.push({id:'unfunded-industrial-shell',type:'industrial_tower',ownerId:a.id,service:'building',kind:'building',status:'materials',accountId:a.accountId,floors:3,stone:99,inventory:{pedra:0},incoming:{}});
 for(let i=0;i<6;i++)city.development.projects.push({id:`unfunded-industrial-queue:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',materialAccountId:`unfunded-industrial-funded:${i}`,accountId:'treasury',stone:99,inventory:{pedra:0},incoming:{}});
 investProductionPlan(city.economy);assert(city.development.projects.some(p=>p.type==='furniture'));
 assert.equal(totalMoney(city),city.currency.netIssued());
});
