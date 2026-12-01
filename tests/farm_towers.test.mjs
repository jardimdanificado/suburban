import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {officeFloors,collectOfficeRents} from '../js/city_offices.js';
import {rentAvailableFarmFloor} from '../js/city_farm_towers.js';
import {automaticBuildingSize} from '../js/city_building_geometry.js';
import {interiorRoute,interiorUsePoint} from '../js/city_interior_layout.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {investProductionPlan} from '../js/city_production_planner.js';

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
 assert(project,city.lastError);assert.equal(project.type,'farm_tower');assert.equal(project.kind,'building');assert.equal(project.floors,3);assert.equal(project.crop,null);
});

test('municipal construction creates a multi-floor agricultural landlord',()=>{
 const {city}=fixture(),project=city.politics.startPublicWork('farm_tower',null,{observer:true});
 assert(project,city.lastError);assert.equal(project.type,'farm_tower');assert.equal(project.floors,3);assert(project.stone>0);
 project.inventory.pedra=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower,city.lastError);assert(tower.active&&tower.municipal);assert.equal(officeFloors(city,tower).filter(f=>!f.tenantId).length,3);
});
