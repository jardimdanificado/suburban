import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {officeFloors,collectOfficeRents} from '../js/city_offices.js';
import {farmFloorStartupCost,rentAvailableFarmFloor,investFarmTowerUpgrade} from '../js/city_farm_towers.js';
import {automaticBuildingSize} from '../js/city_building_geometry.js';
import {interiorRoute,interiorUsePoint} from '../js/city_interior_layout.js';
import {advanceCitizenInterior} from '../js/city_interiors.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {investProductionPlan} from '../js/city_production_planner.js';
import {investOilChain} from '../js/city_oil_supply.js';
import {DEVELOPMENT_RULES} from '../js/city_development.js';

function fixture(){
 const city=setup({starter:true,funded:true,population:24}),owners=city.citizens.filter(c=>c.fixtureInvestor);
 ensureExternalAccount(city,'fixture-funding','Capital do teste');
 for(const owner of owners)city.transfer('fixture-funding',owner.accountId,city.currency.price(20000000),'Capital do teste');
 return {city,owners};
}
function buildTower(city){
 let tower;
 for(const lot of city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8)){
  tower=city.addBuilding('farm_tower',lot.x,lot.y,{width:8,depth:8,floors:3,free:true,plotId:lot.id});if(tower)break;
 }
 assert(tower,city.lastError);city.economy.activateMunicipalBusiness(tower,0);return tower;
}
function buildFarm(city,owner,crop='alface'){
 const lot=city.development.plots.find(p=>p.type==='farm'&&!p.buildingId&&!p.projectId);assert(lot);
 assert(city.development.buyPlot(owner.accountId,lot.id));
 const farm=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id,ownerAccountId:owner.accountId});assert(farm,city.lastError);
 city.economy.activateBusiness(farm,owner,crop);return farm;
}

test('ordinary office towers stay modest while farming floors keep broad footprints',()=>{
 const {city}=fixture(),office=city.buildings.find(b=>b.type==='office_tower');
 assert.equal(office.width,4);assert.equal(office.depth,4);
 assert.deepEqual(automaticBuildingSize('office_tower',{width:32,depth:32}),{width:6,depth:6});
 assert.equal(automaticBuildingSize('farm_tower',{width:4,depth:4}),null);
});

test('different farmers lease whole floors with separate crops, stocks, accounts and rent',t=>{
 const {city,owners}=fixture(),tower=buildTower(city),cash=totalMoney(city);
 t.mock.method(city.economy,'buySeeds',()=>false);
 const first=city.economy.rentFarmFloor(tower.id,0,owners[0].id,'alface'),second=city.economy.rentFarmFloor(tower.id,1,owners[1].id,'trigo');
 assert(first,city.lastError);assert(second,city.lastError);assert.notEqual(first.accountId,second.accountId);
 assert.equal(first.crop,'alface');assert.equal(second.crop,'trigo');assert(first.units.every(u=>u.z===0));assert(second.units.every(u=>u.z===1));
 first.inventory.alface=9;assert.equal(second.inventory.alface,0);assert(first.fields.every(f=>f.unitIds.every(id=>city.units.get(id).buildingId===first.id)));
 assert.equal(officeFloors(city,tower)[1].tenantId,second.accountId);assert.equal(totalMoney(city),cash);
 const balance=owners[2].balance;assert.equal(city.economy.rentFarmFloor(tower.id,1,owners[2].id,'milho'),null);assert.equal(owners[2].balance,balance);
 assert.equal(city.economy.rentFarmFloor(tower.id,2,owners[2].id,'maca'),null);assert.equal(owners[2].balance,balance);
});

test('leased upper-floor beds have a real route through the landlord staircase',()=>{
 const {city,owners}=fixture(),tower=buildTower(city),farm=city.economy.rentFarmFloor(tower.id,2,owners[0].id,'alface');assert(farm);
 const unit=farm.units.find(u=>u.roomType==='workspace'),target=interiorUsePoint(farm,unit,'workspace'),route=interiorRoute(tower,{...tower.door,z:0},target);
 assert(route?.length);assert(route.some(p=>p.z>0));assert.deepEqual(route.at(-1),target);
});

test('founders and the production planner prefer farm leases over new standalone plots',()=>{
 const {city,owners}=fixture(),tower=buildTower(city),plots=city.development.plots.length;
 const farm=city.economy.foundBusiness(owners[0].id,'farm','alface');assert(farm);assert.equal(farm.officeTenantOf,tower.id);
 city.economy.demands=[{type:'farm',crop:'trigo',score:300,required:30,supply:0,stock:0,reason:'Demanda de teste'}];
 investProductionPlan(city.economy);
 assert(city.economy.businesses.some(b=>b.type==='farm'&&b.crop==='trigo'&&b.officeTenantOf===tower.id));
 assert.equal(city.development.plots.length,plots);assert.equal(city.development.projects.filter(p=>p.type==='farm').length,0);
});

test('rent arrears release only the defaulting farmer floor',()=>{
 const {city,owners}=fixture(),tower=buildTower(city),a=city.economy.rentFarmFloor(tower.id,0,owners[0].id,'alface'),b=city.economy.rentFarmFloor(tower.id,1,owners[1].id,'trigo');
 city.transfer(a.accountId,'treasury',a.balance,'Saldo de teste');city.transfer('fixture-funding',b.accountId,city.currency.price(100000),'Capital do teste');
 for(let i=0;i<3;i++){city.minute+=1440;collectOfficeRents(city);}
 assert.equal(a.officeLease.status,'ended');assert.equal(officeFloors(city,tower)[0].tenantId,null);assert.equal(b.officeLease.status,'active');
 assert(city.economy.rentFarmFloor(tower.id,0,owners[2].id,'milho'));
});

test('regular farms upgrade through paid construction and retain their original farming business',()=>{
 const {city,owners}=fixture(),farm=buildFarm(city,owners[0]),id=farm.id,lotId=farm.plotId,inventory=farm.inventory,workers=[...farm.workers];
 farm.inventory.alface=17;farm.fields[0].plantedAt=123;farm.fields[0].labor=5;
 const project=city.economy.upgradeFarm(farm.id,3);assert(project,city.lastError);assert(project.stone>0);assert(project.requiredLabor>0);assert.equal(city.development.complete(project),null);
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower,city.lastError);assert.equal(tower.type,'farm_tower');assert.equal(tower.floors,3);
 assert.equal(city.building(id),farm);assert.equal(farm.inventory,inventory);assert.equal(farm.inventory.alface,17);assert.equal(farm.fields[0].plantedAt,123);assert.deepEqual(farm.workers,workers);
 assert.equal(farm.officeTenantOf,tower.id);assert.equal(farm.officeFloor,0);assert.equal(city.development.plots.find(p=>p.id===lotId).buildingId,tower.id);
 const second=rentAvailableFarmFloor(city,owners[1],'trigo');assert(second);assert.equal(second.officeTenantOf,tower.id);assert.equal(second.officeFloor,1);
 const mirror=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(mirror);
 assert.equal(mirror.building(id).inventory.alface,17);assert.equal(mirror.building(second.id).crop,'trigo');assert.equal(officeFloors(mirror,mirror.building(tower.id))[1].tenantId,second.accountId);
 assert(mirror.buildingTypes.farm_tower);
});

test('orchards remain outdoors and cannot be converted to farm towers',()=>{
 const {city,owners}=fixture(),farm=buildFarm(city,owners[0],'maca'),before=owners[0].balance;
 assert.equal(city.economy.upgradeFarm(farm.id,3),null);assert.equal(owners[0].balance,before);assert.equal(farm.constructionKind,'open-air');
});

test('a new compatible farm venture commissions a shared tower when no floor is available',()=>{
 const {city,owners}=fixture(),project=city.economy.foundBusiness(owners[0].id,'farm','alface');
 assert(project,city.lastError);assert.equal(project.type,'farm_tower');assert.equal(project.kind,'building');assert.equal(project.floors,3);assert.equal(project.crop,null);assert.equal(project.requestedFarmCrop,'alface');
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower,city.lastError);
 const farm=officeFloors(city,tower)[0].tenant;assert(farm);assert.equal(farm.ownerId,owners[0].id);assert.equal(farm.crop,'alface');assert.equal(farm.officeLease.rent,0);
});

test('municipal construction creates a multi-floor agricultural landlord',()=>{
 const {city}=fixture(),project=city.politics.startPublicWork('farm_tower',null,{observer:true});
 assert(project,city.lastError);assert.equal(project.type,'farm_tower');assert.equal(project.floors,3);assert(project.stone>0);
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower,city.lastError);assert(tower.active&&tower.municipal);assert.equal(officeFloors(city,tower).filter(f=>!f.tenantId).length,3);
});


test('upper-floor tenants reach their own beds before using seeds or planting labor',()=>{
 const {city,owners}=fixture(),tower=buildTower(city),farm=city.economy.rentFarmFloor(tower.id,2,owners[0].id,'alface'),farmer=owners[0];assert(farm);
 farm.seedStock=100;farmer.task='work';farmer.jobId=farm.id;farmer.targetId=farm.id;farmer.path=[];farmer.workCell=null;farmer.indoorLocation=null;farmer.entity.x=farm.door.x;farmer.entity.y=farm.door.y;
 const seeds=farm.seedStock;city.economy.farmWork(farm,farmer);assert.equal(farm.seedStock,seeds);assert(farm.fields.every(field=>field.plantedAt===null&&field.labor===0));
 for(let i=0;i<400&&farm.fields.every(field=>field.plantedAt===null);i++){
  if(farmer.path.length){const point=farmer.path.at(-1);farmer.entity.x=point.x;farmer.entity.y=point.y;farmer.path=[];}
  advanceCitizenInterior(city,farmer,.25);city.economy.farmWork(farm,farmer);
 }
 assert(farm.fields.some(field=>field.plantedAt!==null&&field.labor>0));assert.equal(farmer.indoorLocation.floor,2);assert(farm.seedStock<seeds);assert.equal(tower.seedStock,0);
});

test('farm founders can commission towers on agricultural parcels',()=>{
 const {city,owners}=fixture();
 for(const plot of city.development.plots)if(!plot.buildingId&&!plot.projectId&&plot.type!=='farm'){plot.ownerId=owners[1].accountId;plot.forSale=false;}
 city.development.ensurePlots=()=>{};
 const project=city.economy.foundBusiness(owners[0].id,'farm','trigo');assert(project,city.lastError);assert.equal(project.type,'farm_tower');assert.equal(city.development.plots.find(plot=>plot.id===project.plotId).type,'farm');
});


test('automatic leasing honors the same municipal rent discount as a direct lease',()=>{
 const {city,owners}=fixture(),tower=buildTower(city),founder=owners[0],row=officeFloors(city,tower)[0];
 city.politics.policy.economicPolicies={...city.politics.policy.economicPolicies,municipalRentDiscount:.75};
 const budget=farmFloorStartupCost(city,tower,row,founder);city.transfer(founder.accountId,'treasury',founder.balance-budget,'Capital limitado do teste');
 assert(founder.balance<row.rent+city.currency.price(20000));
 const farm=rentAvailableFarmFloor(city,founder,'alface');assert(farm,city.lastError);assert.equal(farm.officeLease.rent,Math.max(city.currency.price(100),Math.round(row.rent*.25)));
});

test('a full pipeline still rents existing farm floors without commissioning construction',()=>{
 const {city}=fixture(),tower=buildTower(city);
 city.development.projects.push(...[1,2,3,4].map(id=>({id:`queued:${id}`,type:'charcoal',kind:'building',service:'building',status:'materials',inventory:{},incoming:{},materialAccountId:`funded:${id}`})));
 city.economy.demands=[{type:'farm',crop:'trigo',score:300,required:30,supply:0,stock:0,reason:'Alimentação local'}];
 assert(investProductionPlan(city.economy));assert(officeFloors(city,tower).some(row=>row.tenant?.crop==='trigo'));assert.equal(city.development.projects.length,4);
});


test('the complete investment pass keeps automatic compatible farms inside shared towers',t=>{
 const {city}=fixture(),tower=buildTower(city);
 t.mock.method(city.economy,'updateDemand',()=>{city.economy.demands=[{type:'farm',crop:'trigo',score:260,required:30,supply:0,stock:0,reason:'Trigo local'}];});
 t.mock.method(city.economy.serviceInvestment,'invest',()=>false);
 city.economy.nextEnterpriseInvestmentAt=0;city.economy.invest();
 const farms=city.economy.businesses.filter(b=>b.type==='farm'&&b.crop==='trigo');assert(farms.length);assert(farms.every(b=>b.officeTenantOf===tower.id));assert.equal(city.development.projects.filter(p=>p.type==='farm'&&p.crop==='trigo').length,0);
});


test('oil supply prefers a vacant agricultural floor for sunflower growing',()=>{
 const {city}=fixture(),tower=buildTower(city);
 city.lighting.sites.set('oil-demand',{id:'oil-demand',built:true,fuel:0,status:'ready'});
 assert(investOilChain(city.economy));
 const farm=city.economy.businesses.find(b=>b.type==='farm'&&b.crop==='girassol');assert(farm);assert.equal(farm.officeTenantOf,tower.id);assert(farm.municipal);
});

test('ordinary food demand reserves shared construction beyond an unrelated full pipeline',()=>{
 const {city}=fixture();
 city.development.projects.push(...[1,2,3,4].map(id=>({id:`queued:${id}`,type:'charcoal',kind:'building',service:'building',status:'materials',inventory:{},incoming:{},materialAccountId:`funded:${id}`})));
 city.economy.demands=[{type:'farm',crop:'alface',score:300,required:30,supply:0,stock:0,reason:'Hortaliças locais'}];
 assert(city.welfare.conditions().foodDays>=1);investProductionPlan(city.economy);
 assert(!city.economy.businesses.some(b=>b.type==='farm'&&b.crop==='alface'));assert.equal(city.development.projects.length,5);assert.equal(city.development.projects.at(-1).type,'farm_tower');
 investProductionPlan(city.economy);assert.equal(city.development.projects.length,5,'the dedicated agricultural slot must not duplicate an unfinished tower');
});

test('automatic investment upgrades an eligible farm before commissioning a new tower',()=>{
 const {city,owners}=fixture(),farm=buildFarm(city,owners[0]),inventory=farm.inventory,workers=[...farm.workers],money=totalMoney(city);
 farm.inventory.alface=17;farm.fields[0].plantedAt=123;
 city.economy.demands=[{type:'farm',crop:'trigo',score:300,required:30,supply:0,stock:0,reason:'Mais espaço agrícola'}];
 assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.farmTowerUpgrade);assert(project,'the investment pass should convert an existing farm');
 assert.equal(project.buildingId,farm.id);assert.equal(project.accountId,owners[0].accountId);assert.equal(project.targetFloors,3);assert(project.materialAccountId);assert.equal(project.materialFundingGap,0);
 assert.equal(city.development.projects.filter(p=>p.type==='farm_tower'&&p.service==='building').length,0);assert.equal(farm.constructionKind,'open-air');assert.equal(totalMoney(city),money);
 assert.equal(city.development.complete(project),null);
 investProductionPlan(city.economy);assert.equal(city.development.projects.filter(p=>p.farmTowerUpgrade).length,1);
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower);assert.equal(farm.officeTenantOf,tower.id);assert.equal(farm.inventory,inventory);assert.equal(farm.inventory.alface,17);assert.equal(farm.fields[0].plantedAt,123);assert.deepEqual(farm.workers,workers);
 assert(officeFloors(city,tower).some(row=>row.floor>0&&!row.tenantId));
 investProductionPlan(city.economy);assert(officeFloors(city,tower).some(row=>row.tenant?.crop==='trigo'));
});


test('automatic upgrades preserve property rights, player control and available cash',async t=>{
 const cases=[
  ['orchards',({city,owners})=>buildFarm(city,owners[0],'maca')],
  ['player-managed farmers',({city,owners})=>{const farm=buildFarm(city,owners[0]);owners[0].playerManaged=true;return farm;}],
  ['insufficient funds',({city,owners})=>{const farm=buildFarm(city,owners[0]);city.transfer(owners[0].accountId,'treasury',owners[0].balance,'Capital indisponível do teste');return farm;}],
  ['mixed ownership',({city,owners})=>{const farm=buildFarm(city,owners[0]);farm.units.at(-1).ownerId=owners[1].accountId;return farm;}],
  ['another conversion already contracted',({city,owners})=>{const farm=buildFarm(city,owners[0]);assert(city.economy.upgradeFarm(farm.id,3));return farm;}],
  ['vacant agricultural floors',({city,owners})=>{buildTower(city);return buildFarm(city,owners[0]);}],
 ];
 for(const [name,prepare] of cases)await t.test(name,()=>{
  const context=fixture(),farm=prepare(context),before=context.city.development.projects.length,money=totalMoney(context.city),balance=context.owners[0].balance;
  assert.equal(investFarmTowerUpgrade(context.city,DEVELOPMENT_RULES),null);assert.equal(context.city.development.projects.length,before);assert.equal(farm.constructionKind,'open-air');assert.equal(context.owners[0].balance,balance);assert.equal(totalMoney(context.city),money);
 });
});

test('municipal farm conversions use surplus funds and respect mayor control',async t=>{
 for(const mode of ['funded','reserve-protected','player-mayor'])await t.test(mode,()=>{
  const {city}=fixture(),lot=city.development.plots.find(p=>p.type==='farm'&&!p.buildingId&&!p.projectId);
  const farm=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id,ownerAccountId:'treasury'});assert(farm,city.lastError);city.economy.activateMunicipalBusiness(farm,0,'alface');
  const conditions=city.welfare.conditions(),money=totalMoney(city);
  if(mode==='reserve-protected')city.welfare.conditions=()=>({...conditions,reserve:city.treasury});
  if(mode==='player-mayor')city.mayorCampaign={mode:'play'};
  city.economy.demands=[{type:'farm',crop:'trigo',score:300,required:30,supply:0,stock:0,reason:'Mais espaço agrícola'}];
  investProductionPlan(city.economy);
  const upgrade=city.development.projects.find(p=>p.farmTowerUpgrade);
  if(mode==='funded'){assert(upgrade);assert.equal(upgrade.buildingId,farm.id);assert.equal(upgrade.accountId,'treasury');assert.equal(upgrade.materialFundingGap,0);assert(city.treasury>=conditions.reserve);}
  else assert.equal(upgrade,undefined);
  assert.equal(totalMoney(city),money);
 });
});

test('ongoing farm conversions count toward the automatic construction limit',()=>{
 const {city,owners}=fixture(),farm=buildFarm(city,owners[0]),upgrade=city.economy.upgradeFarm(farm.id,3);assert(upgrade);
 city.development.projects.push({id:'queued:market',type:'market',kind:'building',service:'building',status:'materials',inventory:{},incoming:{},materialAccountId:'funded:market'});
 city.economy.demands=[{type:'restaurant',score:300,required:30,supply:0,stock:0,reason:'Restaurante local'}];
 investProductionPlan(city.economy);assert.equal(city.development.projects.length,2);
});
