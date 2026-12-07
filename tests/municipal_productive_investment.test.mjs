import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {createPublicFarmFloor,investFarmTowerUpgrade} from '../js/city_farm_towers.js';
import {investProductionPlan} from '../js/city_production_planner.js';
import {officeFloors} from '../js/city_offices.js';
import {DEVELOPMENT_RULES} from '../js/city_development.js';

function fixture(population=24){
 const city=setup({starter:true,population,privateBanks:false});
 ensureExternalAccount(city,'fixture-funding','Receita acumulada do teste');
 city.transfer('fixture-funding','treasury',city.currency.price(200000000),'Receita acumulada do teste');
 for(const person of city.citizens)person.creditAllowed=false;
 city.minute=22*1440;city.fiscal.days=[];
 return city;
}
function addFarm(city){
 const lot=city.development.plots.find(p=>p.type==='farm'&&!p.buildingId&&!p.projectId);assert(lot);
 const farm=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id,ownerAccountId:'treasury'});assert(farm,city.lastError);
 city.economy.activateMunicipalBusiness(farm,0,'alface');
 return farm;
}
function backlog(city){
 for(let i=0;i<2;i++)city.development.projects.push({id:`public:queued:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',accountId:'treasury',productionChain:true,stone:20,inventory:{pedra:0},incoming:{},materialAccountId:`funded:queued:${i}`});
}

test('accumulated municipal surplus finances productive investment without consuming social reserves',()=>{
 const city=fixture(),amount=city.currency.price(1000000),money=totalMoney(city),reserve=city.fiscal.reserve();
 assert(city.transfer('treasury',city.citizens[0].accountId,amount,'Capital inicial de empreendimento produtivo'));
 assert.equal(totalMoney(city),money);assert(city.treasury>=reserve);
 assert.equal(city.fiscal.allows(city.treasury-reserve+1,'Capital inicial de empreendimento produtivo'),false);
 city.fiscal.days=[{day:city.day,income:0,expenses:city.treasury,receipts:{},payments:{investment:city.treasury}}];
 assert.equal(city.fiscal.allows(amount,'Capital inicial de empreendimento produtivo'),false);
});

test('operating deficits retain a two-week cash buffer before discretionary investment expands',()=>{
 const city=fixture();city.fiscal.days=[{day:city.day,income:0,expenses:city.treasury/2,receipts:{},payments:{benefits:city.treasury/2}}];
 assert.equal(city.fiscal.allows(city.currency.price(1000000),'Capital inicial de empreendimento produtivo'),false);
});

test('a dispersed administration still prioritizes shared vertical farms for compatible crops',()=>{
 const city=fixture(),founder=city.citizens.find(c=>city.politics.canOwnBusiness(c));
 for(const party of city.politics.parties)party.urbanPlan={version:1,style:'dispersed'};
 city.politics.urbanPlan=null;
 city.transfer('fixture-funding',founder.accountId,city.currency.price(20000000),'Capital do teste');
 const money=totalMoney(city),project=city.economy.foundBusiness(founder.id,'farm','alface');assert(project,city.lastError);
 assert.equal(project.type,'farm_tower');assert.equal(project.kind,'building');assert.equal(project.requestedFarmCrop,'alface');
 assert.equal(city.economy.businesses.filter(b=>b.type==='farm'&&b.constructionKind==='open-air').length,0);assert.equal(totalMoney(city),money);
});

test('municipality rents an available private farm floor before financing more agricultural land',t=>{
 const city=fixture(),owner=city.citizens.find(c=>city.politics.canOwnBusiness(c));
 let tower;
 for(const lot of city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8)){
  tower=city.addBuilding('farm_tower',lot.x,lot.y,{width:8,depth:8,floors:3,free:true,plotId:lot.id,ownerAccountId:owner.accountId});if(tower)break;
 }
 assert(tower,city.lastError);city.economy.activateBusiness(tower,owner,null,false);t.mock.method(city.economy,'buySeeds',()=>false);
 const money=totalMoney(city),balance=tower.balance,projects=city.development.projects.length;
 const farm=createPublicFarmFloor(city,'trigo',city.currency.price(60000),{essentialChain:true});assert(farm,city.lastError);
 assert.equal(farm.officeTenantOf,tower.id);assert.equal(farm.municipal,true);assert.equal(farm.officeLease.ownerOccupied,false);assert(farm.officeLease.rent>0);
 assert.equal(tower.balance,balance+farm.officeLease.rent);assert.equal(tower.ownerId,owner.id);
 assert.equal(city.development.projects.length,projects);assert.equal(totalMoney(city),money);
});

test('municipal corporate farm titles can convert using treasury surplus and complete real construction',()=>{
 const city=fixture(),farm=addFarm(city);
 for(const unit of farm.units)unit.ownerId=farm.accountId;
 city.development.plots.find(p=>p.id===farm.plotId).ownerId=farm.accountId;
 farm.inventory.alface=17;const inventory=farm.inventory,money=totalMoney(city),reserve=city.fiscal.reserve();
 const project=investFarmTowerUpgrade(city,DEVELOPMENT_RULES,{essentialChain:true});assert(project,city.lastError);
 assert.equal(project.accountId,'treasury');assert.equal(project.materialFundingGap,0);assert(project.materialAccountId);assert(city.treasury>=reserve);
 assert.equal(city.development.complete(project),null);
 project.inventory.pedra=project.stone;city.economy.initialStock.pedra+=project.stone;project.labor=project.requiredLabor;
 const tower=city.development.complete(project);assert(tower,city.lastError);assert.equal(tower.essentialChain,true);
 assert.equal(farm.officeTenantOf,tower.id);assert.equal(farm.inventory,inventory);assert.equal(farm.inventory.alface,17);
 assert(officeFloors(city,tower).some(f=>f.floor>0&&!f.tenantId));assert.equal(totalMoney(city),money);
});

test('corporate municipal conversions preserve the social reserve',()=>{
 const city=fixture(),farm=addFarm(city);for(const unit of farm.units)unit.ownerId=farm.accountId;
 const conditions=city.welfare.conditions();city.welfare.conditions=()=>({...conditions,reserve:city.treasury});
 const money=totalMoney(city),cash=city.treasury;
 assert.equal(investFarmTowerUpgrade(city,DEVELOPMENT_RULES),null);assert.equal(city.treasury,cash);assert.equal(totalMoney(city),money);
});

test('a public conversion cannot move outside shareholders’ corporate premises into treasury ownership',()=>{
 const city=fixture(),farm=addFarm(city),investor=city.citizens.find(c=>!city.politics.officeHolder(c));
 for(const unit of farm.units)unit.ownerId=farm.accountId;
 farm.equityShares=[{accountId:'treasury',points:6000},{accountId:investor.accountId,points:4000}];
 const money=totalMoney(city),cash=city.treasury;
 assert.equal(investFarmTowerUpgrade(city,DEVELOPMENT_RULES),null);
 assert.equal(city.treasury,cash);assert(farm.units.every(u=>u.ownerId===farm.accountId));assert.equal(totalMoney(city),money);
});

test('the independent agricultural slot remains usable after two public production works',()=>{
 const city=fixture();backlog(city);
 city.economy.demands=[{type:'farm',crop:'alface',score:300,required:30,supply:0,stock:0,reason:'Alimentos locais'}];
 const money=totalMoney(city);assert(investProductionPlan(city.economy));
 const projects=city.development.projects.filter(p=>p.type==='farm_tower');assert.equal(projects.length,1);assert.equal(projects[0].accountId,'treasury');assert(projects[0].materialAccountId);
 assert.equal(city.economy.businesses.filter(b=>b.type==='farm'&&b.constructionKind==='open-air').length,0);assert.equal(totalMoney(city),money);
 city.minute++;investProductionPlan(city.economy);assert.equal(city.development.projects.filter(p=>p.type==='farm_tower').length,1);
});

test('essential public chains use available construction capacity beyond the old two-firm ceiling',()=>{
 const city=fixture(64),builder=city.economy.businesses.find(b=>b.type==='builder');
 builder.workers=city.citizens.filter(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)).slice(0,8).map(c=>{c.jobId=builder.id;return c.id;});
 backlog(city);city.economy.demands=[{type:'forestry',score:260,reason:'Madeira para papel'}];
 const money=totalMoney(city);assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.type==='forestry');assert(project);assert.equal(project.accountId,'treasury');assert(project.materialAccountId);assert.equal(project.essentialChain,true);
 assert(city.treasury>=city.fiscal.reserve());assert.equal(totalMoney(city),money);
});
