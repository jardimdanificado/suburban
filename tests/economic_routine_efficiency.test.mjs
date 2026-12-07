import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {pocket} from '../js/city_supplies.js';
import {career,reviewMarket} from '../js/city_employment.js';
import {createServiceOrder} from '../js/city_gig_services.js';

function suppliesFixture(){
 const city=setup({starter:true,population:48}),c=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length),utility=ensureBusiness(city,'utility');
 city.economy.leaveJob(c);c.provisions=0;c.path=[];c.indoorLocation=null;c.conversation=null;c.pocket={food:[],water:0,receivedWater:0};
 for(const need in c.needs)c.needs[need]=95;
 return {city,c,utility};
}

test('a person can buy one affordable clean-water portion instead of failing an all-or-nothing refill',()=>{
 const {city,c,utility}=suppliesFixture(),price=city.currency.price(35);
 for(const b of city.buildings)b.active=b===utility;
 if(c.balance>price)assert(city.transfer(c.accountId,'treasury',c.balance-price,'Fixture single-water budget'));
 else if(c.balance<price)assert(city.transfer('treasury',c.accountId,price-c.balance,'Fixture single-water budget'));
 c.needs.water=5;const money=totalMoney(city);assert(city.supplies.route(c));assert.equal(c.targetId,utility.id);
 c.path=[];city.supplies.arrive(c);
 assert.equal(c.needs.water,45);assert.equal(pocket(c).water,0);assert.equal(c.balance,0);assert.equal(pocket(c).receivedWater,1);assert.equal(totalMoney(city),money);
});

test('thirst is handled before discretionary takeaway meals can spend the water budget',()=>{
 const {city,c,utility}=suppliesFixture(),water=city.currency.price(35);
 utility.inventory.pao=30;
 // Utilities do not sell meals. A public water site with a paid meal offer
 // isolates the replenishment order while retaining the real cash transfers.
 const meal={good:'pao',inputs:{pao:3},price:water*2,quality:1};
 const original=city.economy.mealOffer.bind(city.economy);city.economy.mealOffer=(b,person)=>b===utility?meal:original(b,person);
 const budget=water*2;if(c.balance>budget)city.transfer(c.accountId,'treasury',c.balance-budget,'Fixture water priority budget');else city.transfer('treasury',c.accountId,budget-c.balance,'Fixture water priority budget');
 c.needs.water=5;c.task='supplies';c.targetId=utility.id;const before=utility.inventory.pao;city.supplies.arrive(c);
 assert.equal(pocket(c).receivedWater,2);assert(c.needs.water>5);assert.equal(utility.inventory.pao,before);assert.equal(c.balance,0);
});

test('critical hunger buys one meal before water and optional extra meals',()=>{
 const {city,c,utility}=suppliesFixture(),water=city.currency.price(35),meal={good:'pao',inputs:{pao:3},price:water*2,quality:1};
 utility.inventory.pao=30;const original=city.economy.mealOffer.bind(city.economy);city.economy.mealOffer=(b,person)=>b===utility?meal:original(b,person);
 const budget=water*4;if(c.balance>budget)city.transfer(c.accountId,'treasury',c.balance-budget,'Fixture hunger and thirst budget');else city.transfer('treasury',c.accountId,budget-c.balance,'Fixture hunger and thirst budget');
 c.needs.food=0;c.needs.water=5;c.task='supplies';c.targetId=utility.id;city.supplies.arrive(c);
 assert(c.needs.food>0);assert(c.needs.water>5);assert.equal(pocket(c).receivedWater,2);assert.equal(utility.inventory.pao,27);assert.equal(c.balance,0);
});

test('a small stocked supplier can replenish a shop below the long-term dividend reserve',()=>{
 const city=setup(),shop=city.economy.businesses.find(b=>b.type==='market'),farm=city.economy.businesses.find(b=>b.type==='farm'&&b.crop==='maca');
 city.minute=9*60;shop.retailAssortment=['maca'];shop.retailAssortmentDay=city.day;shop.inventory.maca=0;farm.inventory.maca=24;
 const target=city.currency.price(5000);if(shop.balance>target)city.transfer(shop.accountId,'treasury',shop.balance-target,'Fixture small purchasing budget');
 assert(shop.balance<city.fiscal.businessReserve(shop));const money=totalMoney(city);city.economy.trade();
 const order=city.logistics.shipments.find(s=>s.seller===farm&&s.buyer===shop&&s.good==='maca');
 assert(order,'working capital must buy physical stock instead of being frozen as a dividend reserve');
 assert(shop.balance>=shop.workers.length*shop.wage*90);assert.equal(totalMoney(city),money);
});

test('an unemployed candidate responds to a newly published vacancy on the first market review',()=>{
 const city=setup({starter:true,population:48}),b=city.buildings.find(b=>b.type==='builder'),c=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
 city.economy.leaveJob(c);c.career={jobs:[],applications:[],worked:{},motivation:50};c.indoorLocation=null;
 b.jobs=b.workers.length+1;b.hiringPolicy={minSkill:0,minExperienceMinutes:0,minRating:0,allowTraining:true,interviewLocation:'employer'};
 city.politics.policy.economicReform??={};city.politics.policy.economicReform.directHiring=true;
 reviewMarket(city,[b]);assert(career(c).pendingInterview,'board publication should start the normal interview without an extra hourly idle cycle');assert.equal(c.jobId,null);
});

test('the initial operating crew is assigned before public recruitment starts',()=>{
 const city=setup({starter:true,population:48});
 const crew=city.citizens.filter(c=>c.jobId&&!city.politics.officeHolder(c));assert(crew.length>0);
 assert(crew.every(c=>!c.career?.pendingInterview),'an appointed worker must not retain a competing pending interview from the same startup pass');
});

test('an outdoor agricultural contractor cultivates actual fields and cannot borrow another contract',()=>{
 const city=setup({starter:true,funded:true}),b=ensureBusiness(city,'farm',{crop:'trigo',worker:false}),worker=city.citizens.find(c=>city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length);
 city.economy.leaveJob(worker);worker.path=[];worker.indoorLocation=null;worker.conversation=null;for(const need in worker.needs)worker.needs[need]=95;
 worker.skills.agriculture=35;city.minute=541;city.syncClock();b.seedStock=24;
 const job=createServiceOrder(city.gigs,b.accountId,b.id,'harvest-assistant');assert(job);
 worker.informalJobId=job.id;worker.task='informal-frontage';worker.targetId=b.id;worker.entity.x=b.door.x;worker.entity.y=b.door.y;job.workerId=worker.id;job.status='working';job.startedAt=city.minute;
 const before=b.fields.reduce((n,f)=>n+(f.labor||0),0);
 const stranger=city.citizens.find(c=>c!==worker&&city.society.isAdult(c)&&!city.politics.officeHolder(c));stranger.informalJobId=job.id;stranger.task='informal-frontage';
 assert.equal(city.economy.productionWork(b,stranger),false);
 for(let i=0;i<60&&job.status==='working';i++){
  if(worker.path.length){const point=worker.path.at(-1);worker.entity.x=point.x;worker.entity.y=point.y;worker.path=[];}
  city.gigs.updateMinute();city.minute++;city.syncClock();
 }
 assert(b.fields.reduce((n,f)=>n+(f.labor||0),0)>before);assert(b.fields.some(f=>f.plantedAt!=null));assert(job.progress>0);assert.equal(worker.jobId,null);
});
