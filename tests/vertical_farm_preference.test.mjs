import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {ensureExternalAccount} from '../js/city_currency.js';
import {canFarmVertically} from '../js/city_farm_layout.js';
import {investProductionPlan} from '../js/city_production_planner.js';
import {investOilChain} from '../js/city_oil_supply.js';

function fixture(){
 const city=setup({starter:true,funded:true,population:24});ensureExternalAccount(city,'fixture-funding','Capital do teste');
 for(const c of city.citizens.filter(c=>c.fixtureInvestor))city.transfer('fixture-funding',c.accountId,city.currency.price(20000000),'Capital do teste');
 return city;
}
function backlog(city,count){for(let i=0;i<count;i++)city.development.projects.push({id:`backlog:${i}`,type:'charcoal',service:'building',kind:'building',status:'materials',inventory:{pedra:0},incoming:{},materialAccountId:`funded:${i}`});}
const demand=crop=>[{type:'farm',crop,score:300,required:30,supply:0,stock:0,reason:'Alimentação local'}];
const outdoor=city=>city.economy.businesses.filter(b=>b.type==='farm'&&b.constructionKind==='open-air');

test('a small city does not demand a separate outdoor orchard for every fruit',()=>{
 const city=fixture();city.economy.updateDemand();
 const orchards=city.economy.demands.filter(d=>d.type==='farm'&&d.score>0&&!canFarmVertically(d.crop));
 assert(orchards.length<=1,`${orchards.length} orchard ventures requested for 24 residents`);
 assert(city.economy.demands.some(d=>d.type==='farm'&&d.score>0&&canFarmVertically(d.crop)));
});

test('sunflower planning waits for agricultural floors instead of bypassing them with an outdoor farm',()=>{
 const city=fixture();city.lighting.sites.set('oil-demand',{id:'oil-demand',built:true,fuel:0,status:'ready'});
 assert.equal(investOilChain(city.economy),false);assert.equal(outdoor(city).length,0);assert.equal(city.development.projects.filter(p=>p.type==='farm').length,0);
});

test('the first shared farm gets a construction slot despite the normal factory backlog',()=>{
 const city=fixture();backlog(city,2);city.economy.demands=demand('alface');assert(investProductionPlan(city.economy));
 const project=city.development.projects.find(p=>p.type==='farm_tower');assert(project);assert.equal(project.kind,'building');assert.equal(project.width,8);assert.equal(project.depth,8);assert.equal(outdoor(city).length,0);
});

test('a prolonged food emergency cannot commission an outdoor field for every compatible crop',()=>{
 const city=fixture();backlog(city,3);city.development.projects[2].type='farm_tower';const needs=city.welfare.conditions();city.welfare.conditions=()=>({...needs,foodDays:.5,hungry:10});
 city.economy.demands=demand('alface');assert(investProductionPlan(city.economy));assert.equal(outdoor(city).length,1);
 city.economy.demands=demand('trigo');investProductionPlan(city.economy);assert.equal(outdoor(city).length,1);
});

test('public farm works default to vertical growing and honor an explicit outdoor choice',()=>{
 const city=fixture(),project=city.politics.startPublicWork('farm','alface',{observer:true});assert(project,city.lastError);assert.equal(project.kind,'building');assert.equal(project.floors,3);
 const field=city.politics.startPublicWork('farm','milho',{observer:true,vertical:false});assert(field,city.lastError);assert.equal(field.kind,'open-air');
 const orchard=city.politics.startPublicWork('farm','maca',{observer:true});assert(orchard,city.lastError);assert.equal(orchard.kind,'open-air');
});

test('repeated autonomous investment prefers a shared tower over many ground farms',()=>{
 const city=fixture();
 for(let i=0;i<5;i++){city.minute+=240;city.economy.nextEnterpriseInvestmentAt=0;city.economy.invest();}
 assert(city.development.projects.some(p=>p.type==='farm_tower')||city.economy.businesses.some(b=>b.type==='farm_tower'));
 assert(outdoor(city).length<=1,`${outdoor(city).length} outdoor farms opened during startup`);
});

test('an existing orchard remains part of the diet without generating other fruit orchards',()=>{
 const city=fixture(),owner=city.citizens.find(c=>c.fixtureInvestor),farm=city.economy.foundBusiness(owner.id,'farm','maca',{vertical:false});assert(farm,city.lastError);
 city.economy.updateDemand();const orchards=city.economy.demands.filter(d=>d.type==='farm'&&d.required>0&&!canFarmVertically(d.crop));
 assert.deepEqual(orchards.map(d=>d.crop),['maca']);
});

test('council farm works choose vertical growing by default',()=>{
 const city=fixture();city.transfer('fixture-funding','treasury',city.currency.price(200000000),'Verba de obras do teste');
 const council=city.politics.council,bill=council.propose(council.people()[0],'build',{buildingType:'farm',crop:'alface'},'Horta municipal vertical');assert(bill);
 council.execute(bill);const project=city.development.projects.find(p=>p.id===bill.projectId);assert(project,bill.result);assert.equal(project.kind,'building');assert.equal(project.floors,3);
});

test('mayor building and municipal-firm orders prefer vertical farms and preserve explicit outdoor choices',async t=>{
 for(const action of ['build','firm'])for(const vertical of [undefined,false])await t.test(`${action}: ${vertical===false?'explicit outdoor':'default vertical'}`,()=>{
  const city=fixture();city.transfer('fixture-funding','treasury',city.currency.price(200000000),'Verba municipal do teste');city.politics.worksAccount();city.transfer('fixture-funding','works-budget',city.currency.price(200000000),'Orçamento de obras do teste');
  assert(city.mayorAction('start'),city.lastError);assert(city.mayorAction('confirmReview',{kind:'government'}),city.lastError);
  const result=city.mayorAction(action,{type:'farm',crop:'alface',...(vertical===false?{vertical:false}:{})});assert(result,city.lastError);
  const project=city.development.projects.find(p=>p.type==='farm'&&p.crop==='alface');assert(project);assert.equal(project.kind,vertical===false?'open-air':'building');
 });
});
