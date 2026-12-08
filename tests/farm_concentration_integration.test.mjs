import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney,finishActivityRoute} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {createPublicFarmFloor} from '../js/city_farm_towers.js';
import {investProductionPlan,productionPlan} from '../js/city_production_planner.js';

function fixture({withTower=true}={}){
 const city=setup({starter:true,population:24,privateBanks:false});
 ensureExternalAccount(city,'farm-integration-funding','Capital de teste');
 city.transfer('farm-integration-funding','treasury',city.currency.price(200000000),'Receita acumulada de teste');
 city.minute=22*1440;city.fiscal.days=[];
 const founders=city.citizens.filter(c=>city.politics.canOwnBusiness(c));
 for(const person of city.citizens)person.creditAllowed=false;
 for(const founder of founders.slice(0,3))city.transfer('farm-integration-funding',founder.accountId,city.currency.price(20000000),'Capital de teste');
 let tower;
 for(const lot of withTower?city.development.plots.filter(p=>!p.buildingId&&!p.projectId&&p.width>=8&&p.depth>=8):[]){
  tower=city.addBuilding('farm_tower',lot.x,lot.y,{width:8,depth:8,floors:3,free:true,plotId:lot.id});if(tower)break;
 }
 if(withTower){assert(tower,city.lastError);city.economy.activateMunicipalBusiness(tower,0);}
 return {city,tower,founders};
}
function fillTower(city){for(const crop of ['alface','tomate','milho'])assert(createPublicFarmFloor(city,crop,0));}
function demand(city,type,crop=null){city.economy.demands=[{type,crop,score:300,required:100,supply:0,stock:0,reason:'Demanda agrícola do teste'}];}
function investUntil(city,condition){for(let i=0;i<8&&!condition();i++){city.minute+=240;investProductionPlan(city.economy);}assert(condition());}
const agriculturalProjects=city=>city.development.projects.filter(p=>p.type==='farm_tower'&&!p.cancelled&&p.status!=='completed');
function addOutdoorFarm(city,crop){
 let farm;
 for(const lot of city.development.plots.filter(p=>p.type==='farm'&&!p.buildingId&&!p.projectId)){
  farm=city.addBuilding('farm',lot.x,lot.y,{width:8,depth:8,floors:1,free:true,plotId:lot.id});if(farm)break;
 }
 assert(farm,city.lastError);city.economy.activateMunicipalBusiness(farm,0,crop);return farm;
}

test('a saved city with satisfied crop demand still plans a shared building for its separate fields',()=>{
 const {city}=fixture({withTower:false});
 const farms=['alface','trigo'].map(crop=>addOutdoorFarm(city,crop));
 city.economy.demands=farms.map(farm=>({type:'farm',crop:farm.crop,score:0,required:1,supply:100,stock:100,reason:'Demanda já atendida'}));
 const plan=productionPlan(city.economy),row=plan.find(r=>r.type==='farm_tower');
 assert(row?.missing);assert(row.essentialChain);assert.equal(city.economy.businesses.filter(b=>b.type==='farm_tower').length,0);
 for(const farm of farms)assert(!plan.some(r=>r.type==='farm'&&r.crop===farm.crop&&r.missing));
 const plots=city.development.plots.length;
 investUntil(city,()=>agriculturalProjects(city).length>0);
 const projects=agriculturalProjects(city);assert.equal(projects.length,1);assert(projects[0].farmTowerUpgrade);
 assert(farms.some(farm=>farm.id===projects[0].buildingId));
 assert.equal(city.development.plots.length,plots);assert.equal(city.development.projects.filter(p=>p.type==='farm_tower'&&p.service==='building').length,0);
});

test('saved outdoor farms extend a full tower even when no crop production is missing',()=>{
 const {city,tower}=fixture();fillTower(city);const outdoor=addOutdoorFarm(city,'trigo');
 city.economy.demands=city.economy.businesses.filter(b=>b.type==='farm').map(farm=>({type:'farm',crop:farm.crop,score:0,required:1,supply:100,stock:100,reason:'Demanda já atendida'}));
 const plots=city.development.plots.length;
 assert(investProductionPlan(city.economy));
 let projects=agriculturalProjects(city);assert.equal(projects.length,1);
 const project=projects[0];assert.equal(project.service,'expansion');assert.equal(project.buildingId,tower.id);
 assert.equal(city.development.plots.length,plots);assert.equal(city.development.projects.filter(p=>p.type==='farm_tower'&&p.service==='building').length,0);
 project.inventory.pedra=project.stone;city.economy.initialStock.pedra+=project.stone;project.labor=project.requiredLabor;assert.equal(city.development.complete(project),tower);
 city.minute++;assert(investProductionPlan(city.economy));
 const relocation=city.development.projects.find(p=>p.farmRelocation&&!p.cancelled&&p.status!=='completed');assert(relocation);
 assert.equal(relocation.buildingId,outdoor.id);assert.equal(relocation.targetTowerId,tower.id);
 city.minute++;investProductionPlan(city.economy);
 projects=agriculturalProjects(city);assert(projects.every(p=>p.service==='expansion'&&p.buildingId===tower.id));assert.equal(city.economy.businesses.filter(b=>b.type==='farm_tower').length,1);
 assert.equal(city.development.projects.filter(p=>p.type==='farm_tower'&&p.service==='building').length,0);
});

test('the production planner extends the full agricultural building before taking another parcel',()=>{
 const {city,tower}=fixture();fillTower(city);demand(city,'farm','trigo');
 const plots=city.development.plots.map(p=>({id:p.id,buildingId:p.buildingId})),money=totalMoney(city);
 investUntil(city,()=>agriculturalProjects(city).length>0);
 const projects=agriculturalProjects(city);assert.equal(projects.length,1);
 assert.equal(projects[0].service,'expansion');assert.equal(projects[0].buildingId,tower.id);assert.equal(projects[0].plotId,tower.plotId);
 assert.equal(city.economy.businesses.filter(b=>b.type==='farm_tower').length,1);
 for(const plot of plots)assert.equal(city.development.plots.find(p=>p.id===plot.id)?.buildingId,plot.buildingId);
 assert.equal(totalMoney(city),money);
});

test('a new farmer requests floors on the existing full building and waits for that expansion',()=>{
 const {city,tower,founders}=fixture();fillTower(city);
 const plots=city.development.plots.length,money=totalMoney(city),project=city.economy.foundBusiness(founders[0].id,'farm','trigo');assert(project,city.lastError);
 assert.equal(project.service,'expansion');assert.equal(project.buildingId,tower.id);assert.equal(project.plotId,tower.plotId);
 assert.equal(city.economy.foundBusiness(founders[1].id,'farm','arroz'),null);
 assert.equal(agriculturalProjects(city).length,1);assert.equal(city.development.plots.length,plots);assert.equal(totalMoney(city),money);
});

test('cash shortages wait for the existing agricultural building without commissioning a replacement',()=>{
 const {city,founders}=fixture();fillTower(city);
 const reserve=city.fiscal.reserve();city.transfer('treasury','farm-integration-funding',city.treasury-reserve,'Retirada da receita de teste');
 const plots=city.development.plots.length;
 assert.equal(city.economy.foundBusiness(founders[0].id,'farm','trigo'),null);assert.match(city.lastError,/ampliar/);
 demand(city,'farm','trigo');for(let i=0;i<3;i++){city.minute+=240;investProductionPlan(city.economy);}
 assert.equal(agriculturalProjects(city).length,0);assert.equal(city.economy.businesses.filter(b=>b.type==='farm_tower').length,1);
 assert.equal(city.development.plots.length,plots);assert(city.treasury>=city.fiscal.reserve());
});

test('new fiber and herb businesses share the agricultural building',t=>{
 const {city,tower,founders}=fixture(),plots=city.development.plots.length,money=totalMoney(city);
 t.mock.method(city.economy,'buySeeds',()=>false);
 for(const [index,type]of ['herb_farm','fiber_farm'].entries()){
  const business=city.economy.foundBusiness(founders[index].id,type);assert(business,city.lastError);
  assert.equal(business.type,type);assert.equal(business.officeTenantOf,tower.id);assert.equal(business.officeFloor,index);
  assert.equal(business.constructionKind,'building');assert.equal(business.plotId,undefined);
 }
 assert.equal(city.development.plots.length,plots);assert.equal(agriculturalProjects(city).length,0);assert.equal(totalMoney(city),money);
});

test('the production planner installs fiber and herb cultivation on existing agricultural floors',async t=>{
 for(const type of ['herb_farm','fiber_farm'])await t.test(type,()=>{
  const {city,tower}=fixture();demand(city,type);
  investUntil(city,()=>city.economy.businesses.some(b=>b.type===type));
  const business=city.economy.businesses.find(b=>b.type===type);assert.equal(business.officeTenantOf,tower.id);
  assert.equal(business.constructionKind,'building');assert.equal(city.development.projects.filter(p=>p.type===type&&p.service==='building').length,0);
 });
});

test('fiber and herb production requires reaching the upper floor and retains the regrowth interval',async t=>{
 for(const [type,good]of [['herb_farm','ervas'],['fiber_farm','fibras']])await t.test(type,()=>{
  const {city,tower,founders}=fixture();assert(createPublicFarmFloor(city,'alface',0));
  const worker=founders[0],business=city.economy.foundBusiness(worker.id,type);assert(business,city.lastError);assert.equal(business.officeFloor,1);
  for(const key of Object.keys(worker.needs))worker.needs[key]=100;
  worker.task='work';worker.targetId=business.id;worker.path=[];worker.workCell=null;worker.indoorLocation=null;
  worker.entity.x=business.door.x;worker.entity.y=business.door.y;business.productionLabor=0;business.inventory[good]=0;
  assert.equal(city.economy.productionWork(business,worker),false);assert.equal(business.productionLabor,0);assert.equal(business.inventory[good],0);
  finishActivityRoute(city,worker);assert.equal(worker.indoorLocation.floor,1);assert.equal(worker.indoorLocation.buildingId,business.id);
  for(let i=0;i<100&&business.inventory[good]===0;i++)city.economy.productionWork(business,worker);
  assert.equal(business.inventory[good],4);assert.equal(business.replantingAt,city.minute);
  const labor=business.productionLabor;
  assert.equal(city.economy.productionWork(business,worker),false);assert.equal(business.productionLabor,labor);
  city.minute+=179;city.economy.productionWork(business,worker);finishActivityRoute(city,worker);
  assert.equal(business.inventory[good],4);assert.equal(business.productionLabor,labor);
  city.minute++;for(let i=0;i<100&&business.inventory[good]===4;i++){city.economy.productionWork(business,worker);finishActivityRoute(city,worker);}
  assert.equal(business.inventory[good],8);assert.equal(business.officeTenantOf,tower.id);assert.equal(worker.indoorLocation.floor,1);
 });
});
