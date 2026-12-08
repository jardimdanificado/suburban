import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {DEVELOPMENT_RULES} from '../js/city_development.js';
import {officeFloors} from '../js/city_offices.js';
import {interiorRoute,interiorUsePoint} from '../js/city_interior_layout.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {advanceCitizenInterior} from '../js/city_interiors.js';
import {investFarmConsolidation,completeFarmRelocation,cleanupFarmRelocations} from '../js/city_farm_consolidation.js';

function fixture({municipal=false,crop='alface'}={}){
 const city=setup({starter:true,funded:true,population:24}),owner=city.citizens.find(c=>c.fixtureInvestor);
 ensureExternalAccount(city,'consolidation-capital','Capital de teste');
 city.transfer('consolidation-capital',owner.accountId,city.currency.price(20000000),'Capital de teste');
 city.transfer('consolidation-capital','treasury',city.currency.price(20000000),'Capital municipal de teste');
 const lot=city.development.plots.find(p=>p.type==='farm'&&!p.buildingId&&!p.projectId);assert(lot);
 if(!municipal)assert(city.development.buyPlot(owner.accountId,lot.id));
 const farm=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id,ownerAccountId:municipal?'treasury':owner.accountId});assert(farm,city.lastError);
 if(municipal)city.economy.activateMunicipalBusiness(farm,100000,crop);else city.economy.activateBusiness(farm,owner,crop);
 let tower;
 for(const site of city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8)){
  tower=city.addBuilding('farm_tower',site.x,site.y,{width:8,depth:8,floors:3,free:true,plotId:site.id});if(tower)break;
 }
 assert(tower,city.lastError);city.economy.activateMunicipalBusiness(tower,0);
 return {city,owner,farm,tower,lot};
}
const invest=city=>investFarmConsolidation(city,DEVELOPMENT_RULES);

test('existing farmers consolidate through paid work without changing business identity or employment',()=>{
 const {city,owner,farm,tower,lot}=fixture(),money=totalMoney(city),id=farm.id,account=farm.accountId,inventory=farm.inventory,balance=farm.balance,workers=[...farm.workers],landlord=lot.ownerId,oldUnits=farm.units.map(u=>u.id);
 farm.inventory.alface=17;farm.seedStock=29;
 const project=invest(city);assert(project);assert(project.farmRelocation);assert(project.fee>0&&project.stone>0&&project.requiredLabor>0);assert.equal(project.materialFundingGap,0);assert.equal(farm.officeTenantOf,undefined);
 assert.equal(officeFloors(city,tower)[0].tenantId,farm.accountId);assert.equal(city.development.complete(project),null);
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const result=city.development.complete(project);assert.equal(result,farm);assert.equal(project.status,'completed');
 assert.equal(farm.id,id);assert.equal(farm.accountId,account);assert.equal(farm.inventory,inventory);assert.equal(farm.inventory.alface,17);assert.equal(farm.seedStock,29);assert.equal(farm.balance,balance);assert.deepEqual(farm.workers,workers);assert.equal(owner.jobId,farm.id);
 assert.equal(farm.officeTenantOf,tower.id);assert.equal(farm.officeFloor,0);assert.equal(farm.constructionKind,'building');assert(farm.units.every(u=>u.z===0&&u.buildingId===farm.id));assert(oldUnits.every(id=>!city.units.has(id)));assert(farm.fields.every(f=>f.unitIds.every(id=>city.units.get(id)?.buildingId===farm.id)));
 assert.equal(lot.ownerId,landlord);assert.equal(lot.buildingId,null);assert.equal(lot.type,null);assert(lot.forSale);assert.equal(totalMoney(city),money);
 const facility=[...city.sanitation.facilities.values()].filter(f=>f.buildingId===farm.id);assert.equal(facility.length,1);assert(farm.units.some(u=>u.id===facility[0].unitId));
 assert(!farm.farmRelocationProjectId&&!farm.farmRelocationWaiting);assert.equal(officeFloors(city,tower)[0].tenant,farm);
});

test('growing crops drain before a relocation can be funded',()=>{
 const {city,farm}=fixture(),field=farm.fields[0],money=totalMoney(city);field.plantedAt=city.minute;field.labor=5;
 assert.equal(invest(city),null);assert(farm.farmRelocationWaiting);assert.equal(field.labor,5);assert.equal(field.plantedAt,city.minute);assert.equal(totalMoney(city),money);
 field.plantedAt=null;field.labor=0;assert(invest(city));
});

test('pending shipments retain their original destination until delivered',()=>{
 const {city,farm}=fixture();city.logistics.shipments.push({id:'farm-input',buyer:farm,status:'waiting'});
 assert.equal(invest(city),null);assert(farm.farmRelocationWaiting);assert.equal(farm.officeTenantOf,undefined);
 city.logistics.shipments[0].status='delivered';assert(invest(city));
});

test('reserved upper floors cannot be leased twice and retain their real staircase route',()=>{
 const {city,farm,tower,owner}=fixture(),other=city.citizens.find(c=>c.fixtureInvestor&&c!==owner);
 assert(city.economy.rentFarmFloor(tower.id,0,other.id,'trigo'));
 const project=invest(city);assert(project);assert.equal(project.targetFloor,1);
 assert.equal(city.economy.rentFarmFloor(tower.id,1,other.id,'milho'),null);
 assert.equal(completeFarmRelocation(city,project),farm);
 const unit=farm.units.find(u=>u.roomType==='workspace'),target=interiorUsePoint(farm,unit,'workspace'),route=interiorRoute(tower,{...tower.door,z:0},target);
 assert(route?.length);assert(route.some(p=>p.z>0));assert.deepEqual(route.at(-1),target);assert(farm.units.every(u=>u.z===1));
});

test('completion refuses to move newly growing crops or active delivery contracts',()=>{
 const {city,farm}=fixture(),project=invest(city);assert(project);project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 farm.fields[0].plantedAt=1;assert.equal(completeFarmRelocation(city,project),null);assert.equal(farm.officeTenantOf,undefined);
 farm.fields[0].plantedAt=null;city.logistics.shipments.push({id:'late-sale',sellerId:farm.id,status:'in-transit'});assert.equal(completeFarmRelocation(city,project),null);
 city.logistics.shipments.at(-1).status='delivered';assert.equal(completeFarmRelocation(city,project),farm);
});

test('cancelling a relocation releases its reserved floor and rent without moving the farm',()=>{
 const {city,farm,tower,lot}=fixture(),project=invest(city);assert(project);const payer=city.accounts.get(project.accountId),before=payer.balance,rent=city.accounts.get(project.rentAccountId).balance,refund=[project.rentAccountId,project.feeAccountId,project.materialAccountId].reduce((n,id)=>n+(city.accounts.get(id)?.balance||0),0);
 assert(rent>0);project.cancelled=true;project.status='cancelled';cleanupFarmRelocations(city);
 assert.equal(officeFloors(city,tower)[0].tenantId,null);assert(officeFloors(city,tower)[0].units.every(u=>u.forRent&&!u.farmRelocationReservation));assert.equal(payer.balance,before+refund);assert.equal(lot.buildingId,farm.id);assert.equal(farm.constructionKind,'open-air');assert(!farm.farmRelocationProjectId&&!farm.farmRelocationWaiting);
 const revision=city.structureRevision;cleanupFarmRelocations(city);assert.equal(city.structureRevision,revision);
});

test('autonomous consolidation preserves private titles, shareholders and player control',async t=>{
 for(const [name,alter]of [
  ['another property owner',({farm})=>{farm.units[0].ownerId='other-owner';}],
  ['outside shareholders',({farm})=>{farm.equityPartners=[{citizenId:99999,amount:50}];farm.equityShares=[{accountId:'treasury',points:1}];}],
  ['player management',({owner})=>{owner.playerManaged=true;}],
  ['outdoor orchard',({farm,city})=>{farm.crop='maca';city.economy.setupFarm(farm);}],
 ])await t.test(name,()=>{const context=fixture();alter(context);const cash=totalMoney(context.city);assert.equal(invest(context.city),null);assert.equal(context.farm.constructionKind,'open-air');assert.equal(totalMoney(context.city),cash);});
});

test('municipal consolidation protects the treasury reserve and the human mayor',async t=>{
 for(const mode of ['funded','reserve','player'])await t.test(mode,()=>{
  const {city,farm}=fixture({municipal:true}),conditions=city.welfare.conditions();
  if(mode==='reserve'){city.welfare.conditions=()=>({...conditions,reserve:city.treasury});farm.fields[0].plantedAt=city.minute;}
  if(mode==='player')city.mayorCampaign={mode:'play'};
  const project=invest(city);if(mode==='funded'){assert(project);assert.equal(project.accountId,'treasury');assert(city.treasury>=conditions.reserve);}else{assert.equal(project,null);assert(!farm.farmRelocationWaiting);}
  assert.equal(farm.constructionKind,'open-air');
 });
});

test('one relocation in progress allows other farms to keep planting',()=>{
 const {city,farm}=fixture(),project=invest(city);assert(project);
 const lot=city.development.plots.find(p=>p.type==='farm'&&!p.buildingId&&!p.projectId);assert(lot);
 const other=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id});assert(other,city.lastError);city.economy.activateMunicipalBusiness(other,0,'trigo');other.farmRelocationWaiting=true;
 assert.equal(invest(city),null);assert(!other.farmRelocationWaiting);assert(farm.farmRelocationProjectId);
});

test('blocked rent or material funding rolls back the complete relocation contract',async t=>{
 for(const stage of ['rent','materials'])await t.test(stage,()=>{
  const {city,farm,tower}=fixture(),money=totalMoney(city),ownerBalance=city.accounts.get(`citizen:${farm.ownerId}`).balance,transfer=city.transfer.bind(city);
  t.mock.method(city,'transfer',(from,to,...args)=>typeof to==='string'&&to.startsWith(stage==='rent'?'farm-relocation-rent:':'materials:')?false:transfer(from,to,...args));
  assert.equal(invest(city),null);const project=city.development.projects.find(p=>p.farmRelocation);assert(project?.cancelled);assert.equal(city.accounts.get(`citizen:${farm.ownerId}`).balance,ownerBalance);assert.equal(totalMoney(city),money);
  assert(!farm.farmRelocationWaiting&&!farm.farmRelocationProjectId);assert.equal(farm.constructionKind,'open-air');assert(officeFloors(city,tower)[0].units.every(u=>u.forRent&&!u.farmRelocationReservation));
 });
});

test('cancelled relocations recover delivered stones or record the actual storage loss',async t=>{
 for(const full of [false,true])await t.test(full?'full municipal stock':'available municipal stock',()=>{
  const {city,owner,farm}=fixture(),project=invest(city);assert(project);const hall=city.buildings.find(b=>b.type==='townhall'),stock=hall.inventory.pedra,lost=city.economy.lost.pedra||0;
  if(full)hall.inventoryCapacity=Object.values(hall.inventory).reduce((n,q)=>n+q,0);
  project.inventory.pedra=project.stone;owner.playerManaged=true;cleanupFarmRelocations(city);
  assert(project.cancelled);assert.equal(project.inventory.pedra,0);assert.equal(hall.inventory.pedra,stock+(full?0:project.stone));assert.equal(city.economy.lost.pedra,lost+(full?project.stone:0));assert(!farm.farmRelocationProjectId);
 });
});

test('the municipality funds relocation costs for farmers without changing private ownership',async t=>{
 for(const mode of ['funded','reserve','player'])await t.test(mode,()=>{
  const {city,owner,farm,tower,lot}=fixture(),inventory=farm.inventory,workers=[...farm.workers],title=lot.ownerId;
  city.transfer(owner.accountId,'treasury',owner.balance,'Poupança indisponível para teste');farm.inventory.alface=11;
  const reserve=city.welfare.conditions();
  if(mode==='reserve'){city.welfare.conditions=()=>({...reserve,reserve:city.treasury});farm.fields[0].plantedAt=city.minute;}
  if(mode==='player')city.mayorCampaign={mode:'play'};
  const money=totalMoney(city),project=invest(city);
  if(mode!=='funded'){assert.equal(project,null);assert(!farm.farmRelocationWaiting);return;}
  assert(project);assert.equal(project.accountId,'treasury');assert(project.essentialChain);assert.equal(owner.balance,0);assert(city.treasury>=reserve.reserve);
  project.inventory.pedra=project.stone;project.labor=project.requiredLabor;assert.equal(city.development.complete(project),farm);
  assert.equal(farm.ownerId,owner.id);assert(!farm.municipal);assert.equal(lot.ownerId,title);assert.equal(farm.inventory,inventory);assert.equal(farm.inventory.alface,11);assert.deepEqual(farm.workers,workers);assert.equal(farm.officeTenantOf,tower.id);assert.equal(owner.balance,0);assert.equal(totalMoney(city),money);
 });
});

test('a saved relocation retains its reserved floor and funding and completes after loading',()=>{
 const {city,owner,farm,tower,lot}=fixture(),workers=[...farm.workers],title=lot.ownerId;
 city.transfer(owner.accountId,'treasury',owner.balance,'Poupança indisponível para teste');farm.inventory.alface=23;
 const project=invest(city);assert(project);assert.equal(project.accountId,'treasury');
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);
 const savedFarm=mirror.building(farm.id),savedTower=mirror.building(tower.id),savedProject=mirror.development.projects.find(p=>p.id===project.id),savedLot=mirror.development.plots.find(p=>p.id===lot.id),money=totalMoney(mirror);
 assert.equal(savedProject.accountId,project.accountId);assert.equal(savedProject.materialAccountId,project.materialAccountId);assert.equal(savedProject.rentAccountId,project.rentAccountId);assert.equal(savedFarm.farmRelocationProjectId,savedProject.id);assert(savedFarm.farmRelocationWaiting);
 assert(officeFloors(mirror,savedTower)[project.targetFloor].units.every(u=>u.farmRelocationReservation===savedProject.id&&u.occupantId===savedFarm.accountId&&!u.forRent));
 assert.equal(mirror.accounts.get(savedProject.materialAccountId).balance,city.accounts.get(project.materialAccountId).balance);assert.equal(mirror.accounts.get(savedProject.rentAccountId).balance,city.accounts.get(project.rentAccountId).balance);
 savedProject.inventory.pedra=savedProject.stone;savedProject.labor=savedProject.requiredLabor;
 assert.equal(mirror.development.complete(savedProject),savedFarm);assert.equal(savedProject.status,'completed');assert.equal(savedFarm.officeTenantOf,savedTower.id);assert.equal(savedFarm.ownerId,owner.id);assert(!savedFarm.municipal);assert.equal(savedFarm.inventory.alface,23);assert.deepEqual(savedFarm.workers,workers);assert.equal(mirror.society.citizen(owner.id).jobId,savedFarm.id);
 assert.equal(savedLot.ownerId,title);assert.equal(savedLot.buildingId,null);assert(savedLot.forSale);assert(!savedFarm.farmRelocationProjectId&&!savedFarm.farmRelocationWaiting);assert.equal(totalMoney(mirror),money);
});

test('contracted relocation labor stays stable and builders complete it through physical work routes',()=>{
 const {city,farm,tower}=fixture(),project=invest(city);assert(project);const contractedLabor=project.requiredLabor,builder=city.building(project.builderId),worker=city.society.citizen(builder.workers[0]);assert(worker);
 project.inventory.pedra=project.stone;city.development.updateHourly();assert.equal(project.requiredLabor,contractedLabor);assert.equal(project.labor,0);
 worker.task='construction';worker.workProjectId=project.id;worker.targetId=builder.id;worker.path=[];worker.indoorLocation=null;worker.mobilityTrip=null;worker.ridingVehicleId=null;worker.entity.x=farm.door.x;worker.entity.y=farm.door.y;
 const workCells=new Set();let travelled=false;
 for(let i=0;i<contractedLabor*10&&project.status!=='completed';i++){
  city.minute++;assert(city.development.work(project,worker));
  if(worker.workCell)workCells.add(worker.workCell.unitId);
  if(worker.path.length){travelled=true;const destination=worker.path.at(-1);worker.entity.x=destination.x;worker.entity.y=destination.y;worker.path=[];}
  if(worker.indoorLocation?.path?.length)travelled=true;
  advanceCitizenInterior(city,worker,100);
 }
 assert(travelled);assert(workCells.size>1);assert.equal(project.status,'completed');assert.equal(project.labor,contractedLabor);assert.equal(farm.officeTenantOf,tower.id);assert.equal(project.inventory.pedra,0);
});
