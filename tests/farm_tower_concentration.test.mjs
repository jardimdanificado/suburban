import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {officeFloors} from '../js/city_offices.js';
import {createPublicFarmFloor,farmTowerCanExpand,investFarmTowerExpansion} from '../js/city_farm_towers.js';
import {DEVELOPMENT_RULES} from '../js/city_development.js';

function fixture(){
 const city=setup({starter:true,population:24,privateBanks:false});
 ensureExternalAccount(city,'farm-concentration-funding','Receita de teste');
 city.transfer('farm-concentration-funding','treasury',city.currency.price(200000000),'Receita acumulada de teste');
 city.minute=22*1440;city.fiscal.days=[];
 for(const person of city.citizens)person.creditAllowed=false;
 return city;
}
function addTower(city,{floors=3,owner=null,corporate=false}={}){
 let tower;
 for(const lot of city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8)){
  tower=city.addBuilding('farm_tower',lot.x,lot.y,{width:8,depth:8,floors,free:true,plotId:lot.id,ownerAccountId:owner?.accountId||'treasury'});if(tower)break;
 }
 assert(tower,city.lastError);
 if(owner)city.economy.activateBusiness(tower,owner,null,false);
 else city.economy.activateMunicipalBusiness(tower,0);
 if(corporate)for(const unit of tower.units)unit.ownerId=tower.accountId;
 return tower;
}
function fillTower(city,tower){
 const tenants=[];
 for(const crop of ['alface','trigo','tomate','milho','arroz','feijao','cebola','coentro','mandioca','girassol','cevada','lupulo'].slice(0,tower.floors)){
  const farm=createPublicFarmFloor(city,crop,0);assert(farm,city.lastError);tenants.push(farm);
 }
 assert(officeFloors(city,tower).every(row=>row.tenantId));return tenants;
}

test('full agricultural towers add funded floors on the same parcel and retain working tenants',()=>{
 const city=fixture(),tower=addTower(city,{corporate:true}),tenants=fillTower(city,tower),farm=tenants[0];
 farm.inventory.alface=17;farm.fields[0].labor=11;
 const money=totalMoney(city),plot=tower.plotId,leases=tower.officeLeases.map(lease=>({...lease})),units=farm.units.map(unit=>unit.id),fields=farm.fields;
 assert(farmTowerCanExpand(city,tower));
 const project=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});assert(project,city.lastError);
 assert.equal(project.type,'farm_tower');assert.equal(project.service,'expansion');assert.equal(project.buildingId,tower.id);
 assert.equal(project.essentialChain,true);assert.equal(project.materialFundingGap,0);assert(project.materialAccountId);
 assert.equal(project.targetFloors,6);assert.equal(project.accountId,'treasury');assert(city.treasury>=city.fiscal.reserve());
 assert.equal(city.development.complete(project),null);
 project.inventory.pedra=project.stone;city.economy.initialStock.pedra+=project.stone;project.labor=project.requiredLabor;
 assert.equal(city.development.complete(project),tower);
 assert.equal(tower.floors,6);assert.equal(tower.plotId,plot);assert.equal(city.economy.businesses.filter(b=>b.type==='farm_tower').length,1);
 assert.deepEqual(tower.officeLeases,leases);assert.deepEqual(farm.units.map(unit=>unit.id),units);assert.equal(farm.fields,fields);
 assert.equal(farm.fields[0].labor,11);assert.equal(farm.inventory.alface,17);assert.equal(officeFloors(city,tower).filter(row=>!row.tenantId).length,3);
 assert.equal(totalMoney(city),money);
});

test('agricultural expansion waits for its existing construction and does not duplicate funding',()=>{
 const city=fixture(),tower=addTower(city);fillTower(city,tower);
 const project=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});assert(project);
 const cash=city.treasury,count=city.development.projects.length;
 assert.equal(investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true}),null);
 assert.equal(city.treasury,cash);assert.equal(city.development.projects.length,count);
});

test('available agricultural floors are occupied before any vertical expansion',()=>{
 const city=fixture(),tower=addTower(city),cash=city.treasury,count=city.development.projects.length;
 assert(farmTowerCanExpand(city,tower));assert.equal(investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true}),null);
 assert.equal(city.treasury,cash);assert.equal(city.development.projects.length,count);
});

test('an expandable tower remains eligible while waiting for money and preserves the social reserve',()=>{
 const city=fixture(),tower=addTower(city);fillTower(city,tower);
 const reserve=city.fiscal.reserve();city.transfer('treasury','farm-concentration-funding',city.treasury-reserve,'Retirada da receita de teste');
 const cash=city.treasury,count=city.development.projects.length;
 assert(farmTowerCanExpand(city,tower));assert.equal(investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true}),null);
 assert.equal(city.treasury,cash);assert.equal(city.development.projects.length,count);
});

test('automatic expansion respects player management and shared municipal ownership',()=>{
 const city=fixture(),tower=addTower(city,{corporate:true}),investor=city.citizens.find(c=>city.politics.canOwnBusiness(c));
 city.mayorCampaign={mode:'play'};assert.equal(farmTowerCanExpand(city,tower),false);city.mayorCampaign=null;
 tower.equityShares=[{accountId:'treasury',points:6000},{accountId:investor.accountId,points:4000}];assert.equal(farmTowerCanExpand(city,tower),false);
 tower.equityShares=[];tower.municipal=false;tower.ownerId=investor.id;
 investor.playerManaged=true;assert.equal(farmTowerCanExpand(city,tower),false);investor.playerManaged=false;
 investor.playerControlled=true;assert.equal(farmTowerCanExpand(city,tower),false);investor.playerControlled=false;
 assert(farmTowerCanExpand(city,tower));
});

test('the tallest full tower expands first, and maximum-height towers stop expanding',()=>{
 const city=fixture(),short=addTower(city,{floors:2});fillTower(city,short);
 const tall=addTower(city,{floors:4});fillTower(city,tall);
 const project=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});assert(project);
 assert.equal(project.buildingId,tall.id);assert.equal(project.targetFloors,7);
 tall.floors=12;assert.equal(farmTowerCanExpand(city,tall),false);
});

test('private corporate towers expand with company money while preserving company premises',()=>{
 const city=fixture(),owner=city.citizens.find(c=>city.politics.canOwnBusiness(c)),tower=addTower(city,{owner,corporate:true});fillTower(city,tower);
 city.transfer('farm-concentration-funding',tower.accountId,city.currency.price(20000000),'Capital para ampliação do teste');
 const money=totalMoney(city),treasury=city.treasury,ownerCash=owner.balance;
 const project=investFarmTowerExpansion(city,DEVELOPMENT_RULES,{essentialChain:true});assert(project,city.lastError);
 assert.equal(project.accountId,tower.accountId);assert.equal(project.materialFundingGap,0);
 assert.equal(city.treasury,treasury);assert.equal(owner.balance,ownerCash);assert(tower.units.every(unit=>unit.ownerId===tower.accountId));
 assert(tower.balance>=city.fiscal.businessReserve(tower));assert.equal(totalMoney(city),money);
});
