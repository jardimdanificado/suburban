import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {DEVELOPMENT_SECTORS,developmentSector,developmentIncentive,fundDevelopmentStartup,runDevelopmentPrograms} from '../js/city_development_incentives.js';
import {ECONOMIC_POLICIES,economicPolicy,setEconomicPolicy,economicPolicyAffinity} from '../js/city_economic_policies.js';
import {GOVERNMENT_INITIATIVES} from '../js/city_mandates.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

function newBusiness(city,type='soapworks'){
  const founder=city.citizens.find(c=>!city.politics.officeHolder(c)&&!c.businessIds.length),business=ensureBusiness(city,type,{budget:0,worker:false});
  business.municipal=false;city.economy.activateBusiness(business,founder);return {business,founder};
}

test('five sector incentives pass through the existing legislature without changing policy on proposal',()=>{
  const city=setup({starter:true,population:24});
  assert.equal(Object.keys(DEVELOPMENT_SECTORS).length,5);
  assert.equal(developmentSector('farm'),'agriculture');assert.equal(developmentSector('soapworks'),'industry');assert.equal(developmentSector('market'),'commerce');assert.equal(developmentSector('carrier'),'services');assert.equal(developmentSector('publisher'),'culture');assert.equal(developmentSector('bank'),null);
  for(const {policy} of Object.values(DEVELOPMENT_SECTORS)){
    assert(ECONOMIC_POLICIES[policy]);const previous=economicPolicy(city,policy),bill=city.politics.submitBill('economicPolicy',{key:policy,value:.4});assert(bill);assert.equal(economicPolicy(city,policy),previous);city.politics.council.execute(bill);assert.equal(economicPolicy(city,policy),.4);
  }
  assert.equal(developmentIncentive(city,'soapworks').rate,.4);
});

test('new productive firms receive existing treasury money once after the founder invests and takes a real job',()=>{
  const city=setup({starter:true,population:24}),supply=totalMoney(city),treasury=city.treasury,{business,founder}=newBusiness(city);
  assert.equal(founder.jobId,business.id);assert(business.workers.includes(founder.id));
  const grant=business.developmentStartupGrant;assert(grant?.amount>0);assert.equal(grant.sector,'industry');assert(city.treasury<treasury);
  assert.equal(business.totalRevenue,0);assert.equal(fundDevelopmentStartup(city,business,{invested:12000}),0);
  assert.equal(city.politics.developmentPrograms.startups,1);assert.equal(city.politics.developmentPrograms.totalSpent,grant.amount);assert(city.politics.developmentPrograms.beneficiaries.includes(business.id));
  assert(city.politics.developmentPrograms.spentToday<=city.politics.developmentPrograms.dailyBudget);
  assert.equal(city.fiscal.report().payments.development,grant.amount);assert.equal(totalMoney(city),supply);assert.equal(totalMoney(city),city.currency.netIssued());
});

test('operating incentives reimburse paid wages once and preserve normal transfers to workers',()=>{
  const city=setup({starter:true,population:24});setEconomicPolicy(city,'industryIncentive',.4);const {business,founder}=newBusiness(city),worker=city.citizens.find(c=>c.id!==founder.id),beforeWorker=worker.balance;
  assert(city.transfer(business.accountId,worker.accountId,1000,'Salário'));const before=business.balance,total=totalMoney(city),paid=runDevelopmentPrograms(city);
  assert.equal(paid,400);assert.equal(business.balance,before+400);assert.equal(worker.balance,beforeWorker+1000);assert.equal(runDevelopmentPrograms(city),0);
  city.minute+=1440;assert.equal(runDevelopmentPrograms(city),0);assert.equal(totalMoney(city),total);
});

test('development programs stop at the voted budget and protect the fiscal reserve',()=>{
  const city=setup({starter:true,population:24});setEconomicPolicy(city,'developmentSpendingShare',0);const {business}=newBusiness(city);assert.equal(business.developmentStartupGrant,undefined);
  assert.equal(fundDevelopmentStartup(city,business,{invested:12000}),0);setEconomicPolicy(city,'developmentSpendingShare',.6);
  const reserve=city.fiscal.reserve();city.transfer('treasury','supplier',Math.max(0,city.treasury-Math.ceil(reserve*1.25)),'Test reserve boundary');
  assert.equal(fundDevelopmentStartup(city,business,{invested:12000}),0);assert(city.treasury>=reserve);
});

test('a startup denied by its first budget can receive its grant and actual wage support during the first day',()=>{
  const city=setup({starter:true,population:24});setEconomicPolicy(city,'developmentSpendingShare',0);const {business,founder}=newBusiness(city),worker=city.citizens.find(c=>c.id!==founder.id);
  assert.equal(business.developmentStartupGrant,undefined);assert(business.developmentInitialCapital>0);assert(city.transfer(business.accountId,worker.accountId,1000,'Salário'));
  setEconomicPolicy(city,'developmentSpendingShare',.6);city.minute+=60;const paid=runDevelopmentPrograms(city);
  assert(business.developmentStartupGrant?.amount>0);assert.equal(business.developmentOperatingSupport,200);assert.equal(paid,business.developmentStartupGrant.amount+200);
  assert.equal(totalMoney(city),city.currency.netIssued());
});

test('parties differ on sector spending and campaigns include executable developmental commitments',()=>{
  const city=setup({starter:true,population:24}),developmentalist={ownership:.8,cooperation:.5,fiscal:-.7,green:.8,liberty:.3,economy:-.4,redistribution:.6},austere={ownership:-.5,cooperation:-.2,fiscal:.9,green:.2,liberty:.5,economy:.8,redistribution:-.6},payload={key:'industryIncentive',previousValue:.2,value:.4};
  assert(economicPolicyAffinity(city,developmentalist,payload)>0);assert(economicPolicyAffinity(city,austere,payload)<0);
  for(const sector of Object.keys(DEVELOPMENT_SECTORS))assert(GOVERNMENT_INITIATIVES.some(i=>i.id===`development-${sector}`&&i.metric===`development_${sector}`));
  const mayor=city.society.citizen(city.economy.mayorId),party=city.politics.partyOfId(mayor.id),promise={metric:'development_industry',title:'Polo industrial',target:1,initiativeId:'development-industry',fulfilled:false};
  const term=city.politics.mandates.start(mayor,party,[promise]);city.politics.agenda.execute(term,term.promises[0]);
  const proposal=city.politics.council.bills.find(b=>b.type==='economicPolicy'&&b.payload.key==='industryIncentive');assert(proposal);assert.equal(economicPolicy(city,'industryIncentive'),.2);
  city.politics.council.execute(proposal);assert.equal(economicPolicy(city,'industryIncentive'),.4);assert.equal(city.politics.mandates.metrics().development_industry,0);
});

test('development accounts and grant eligibility survive worker synchronization',()=>{
  const city=setup({starter:true,population:24}),{business}=newBusiness(city),source=new CityStateGraph(),target=new CityStateGraph(),copy=target.apply(source.encode({city})).city;bindCityState(copy);
  assert.equal(copy.politics.developmentPrograms.totalSpent,city.politics.developmentPrograms.totalSpent);assert.deepEqual(copy.politics.developmentPrograms.beneficiaries,city.politics.developmentPrograms.beneficiaries);
  assert.equal(fundDevelopmentStartup(copy,copy.building(business.id),{invested:12000}),0);assert.equal(totalMoney(copy),copy.currency.netIssued());
});
