import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,finishActivityRoute,totalMoney} from './helpers/city.mjs';
import {apply,routeToInterview,advanceRecruitment} from '../js/city_employment.js';
import {productionPlan,investProductionPlan} from '../js/city_production_planner.js';
import {officeFloors,rentOffice,rentAvailableIndustry,industrialSpaceDemand} from '../js/city_offices.js';
import {initializeEquity} from '../js/city_equity.js';
import {automaticBuildingSize} from '../js/city_building_geometry.js';

test('deferred agency interviews release workers back from townhall and complete without infinite deferrals',()=>{
  const city=setup({starter:true,funded:true,population:48});
  city.minute=10*60;
  city.politics.ensureSecretaries();
  const office=city.politics.secretaries.find(r=>r.officeId==='labor');
  const secretary=city.society.citizen(office?.citizenId);
  const hall=city.buildings.find(b=>b.type==='townhall'&&b.active);
  assert(secretary&&hall);
  secretary.task='energy';secretary.indoorLocation=null;

  let farm=null;
  for(const site of city.economy.locateBuilding('farm')){
    farm=city.addBuilding('farm',site.x,site.y,{...site,width:8,depth:8,floors:1,free:true,ownerAccountId:'treasury'});
    if(farm)break;
  }
  assert(farm,city.lastError);
  city.economy.activateMunicipalBusiness(farm,farm.wage*500,'trigo');
  farm.jobs=2;farm.workers=[];

  const builder=city.economy.businesses.find(b=>b.type==='builder');
  const worker=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
  assert(builder&&worker);
  if(worker.jobId)city.economy.leaveJob(worker);
  worker.jobId=builder.id;if(!builder.workers.includes(worker.id))builder.workers.push(worker.id);
  worker.career={jobs:[{buildingId:builder.id,startedAt:0,endedAt:null,workedMinutes:3000,rating:70,earned:100}],applications:[],worked:{},motivation:60};
  worker.needs=Object.fromEntries(Object.keys(worker.needs).map(k=>[k,95]));

  farm.baseWage=25;
  const app=apply(city,worker,farm);
  assert(app&&app.status==='análise'&&app.recruitmentChannel==='agency');

  city.minute=app.interviewAt-10;
  worker.entity.x=hall.door.x;worker.entity.y=hall.door.y;
  assert(routeToInterview(city,worker));finishActivityRoute(city,worker);
  assert.equal(worker.task,'job-interview');

  city.minute=app.interviewAt;
  advanceRecruitment(city);
  assert.equal(app.agencyDeferrals,1);
  assert.notEqual(worker.task,'job-interview');
  assert.equal(worker.indoorLocation?.exiting,true);
  assert.equal(routeToInterview(city,worker),false);

  worker.indoorLocation=null;worker.path=[];
  city.minute=app.interviewAt-10;
  worker.entity.x=hall.door.x;worker.entity.y=hall.door.y;
  assert(routeToInterview(city,worker));finishActivityRoute(city,worker);
  city.minute=app.interviewAt;advanceRecruitment(city);
  city.minute=app.decideAt;advanceRecruitment(city);
  assert(app.submittedAt!=null,'agency desk should complete intake after first deferral during office hours');
  city.minute=app.resultDueAt;advanceRecruitment(city);
  assert.equal(app.status,'aprovado');
  assert.equal(worker.jobId,farm.id);
});

test('delayed office_tower bypasses unrelated construction backlog and unlocks council research_institute',()=>{
  const city=setup({starter:true,funded:true,population:64});
  const tower=city.economy.businesses.find(b=>b.type==='office_tower');
  assert(tower);
  for(const row of officeFloors(city,tower))for(const u of row.units){u.occupantId='reserved:fixture';u.forRent=false;}
  for(let i=0;i<6;i++)city.development.projects.push({id:`housing-backlog:${i}`,type:'popular_housing',service:'building',kind:'building',status:'materials',accountId:'treasury',materialAccountId:`hf:${i}`,stone:99,inventory:{pedra:0},incoming:{}});
  productionPlan(city.economy);
  city.economy.productionWaitSince['office_tower:']=city.minute-721;
  city.minute++;
  const beforeMoney=totalMoney(city),seedsBefore=city.economy.initialStock.sementes;
  assert(investProductionPlan(city.economy));
  const officeProj=city.development.projects.find(p=>p.type==='office_tower'&&!p.cancelled);
  assert(officeProj,'office_tower should break through full backlog via useOfficeSlot');
  assert.equal(totalMoney(city)+(city.economy.initialStock.sementes-seedsBefore)*city.economy.goods.sementes.price,beforeMoney);

  officeProj.inventory.pedra=officeProj.stone;city.economy.initialStock.pedra+=officeProj.stone;officeProj.labor=officeProj.requiredLabor;
  const builtTower=city.development.complete(officeProj);
  assert(builtTower&&builtTower.type==='office_tower');

  const afterTowerMoney=totalMoney(city),cond=city.welfare.conditions();
  city.welfare.conditions=()=>({...cond,crisis:false});
  const author=city.politics.council.people()[0];
  const bill=city.politics.council.propose(author,'build',{buildingType:'research_institute'},'Instalar instituto via Câmara');
  assert(bill);
  bill.status='approved';
  city.politics.council.execute(bill);
  assert.equal(bill.status,'executed');
  const institute=city.economy.businesses.find(b=>b.type==='research_institute');
  assert(institute&&institute.officeTenantOf===builtTower.id);
  assert.equal(bill.officeBuildingId,institute.id);
  assert.equal(totalMoney(city),afterTowerMoney);
  assert.equal(totalMoney(city),city.currency.netIssued());
});

test('equity conversion preserves rentable floors on shared industrial towers',()=>{
  const city=setup({starter:true,funded:true,population:64});
  const owner=city.citizens.find(c=>c.fixtureInvestor);
  let tower;
  for(const site of city.economy.locateBuilding('industrial_tower')){
    if(site.plotId)city.development.buyPlot(owner.accountId,site.plotId);
    tower=city.addBuilding('industrial_tower',site.x,site.y,{...site,width:6,depth:6,floors:4,free:true,ownerAccountId:owner.accountId});
    if(tower)break;
  }
  assert(tower);
  for(const u of tower.units)u.ownerId=owner.accountId;
  city.economy.activateBusiness(tower,owner,null,false);
  const first=rentOffice(city,tower.id,0,'sawmill',owner.id);
  assert(first);
  assert.equal(industrialSpaceDemand(city).vacant,3);
  assert.equal(initializeEquity(city,tower),true);
  assert.equal(industrialSpaceDemand(city).vacant,3);
  const second=rentAvailableIndustry(city,'furniture',owner);
  assert(second&&second.officeTenantOf===tower.id);
  assert.equal(industrialSpaceDemand(city).vacant,2);
});

test('standalone ordinary firms stay compact and private invest skips unsupported downstream factories',()=>{
  assert.deepEqual(automaticBuildingSize('bicycle_rental',{width:16,depth:16}),{width:6,depth:6});
  assert.deepEqual(automaticBuildingSize('residential',{width:16,depth:16}),{width:16,depth:16});
  assert.deepEqual(automaticBuildingSize('farm',{width:12,depth:12}),{width:12,depth:12});

  const city=setup({starter:true,funded:true,population:64});
  city.economy.demands=[{type:'bearing_factory',score:140,required:5,supply:0,stock:0}];
  city.economy.updateDemand=()=>{};
  city.economy.serviceInvestment.invest=()=>false;
  city.economy.nextEnterpriseInvestmentAt=0;
  const before=city.development.projects.length;
  city.economy.invest();
  assert(!city.development.projects.slice(before).some(p=>p.type==='bearing_factory'));
});
