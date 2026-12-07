import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,totalMoney} from './helpers/city.mjs';
import {equityShares,offerShares,buyShares,listDailyPrivatization,privatizationQuota} from '../js/city_equity.js';

function fixture(){
 const city=setup({starter:true,funded:true,population:64}),business=ensureBusiness(city,'paper_mill');
 business.essentialChain=true;
 for(const other of city.economy.businesses)if(other!==business)other.officialJournal=true;
 const mayor=city.society.citizen(city.economy.mayorId),party=city.politics.partyOfId(mayor.id);
 party.name='Partido de teste';party.nameAgenda={};
 const doctrine=economy=>{party.ideology={economy,liberty:0,green:.4};};
 doctrine(1);
 return {city,business,doctrine};
}

test('essential company flotation follows the government doctrine without creating revenue',()=>{
 for(const [economy,offered] of [[-1,0],[0,4900],[.4,5100],[1,8000]]){
  const {city,business,doctrine}=fixture();doctrine(economy);const treasury=city.treasury;
  for(let day=0;day<20;day++){city.minute=day*1440;listDailyPrivatization(city);}
  assert.equal((business.shareOffers||[]).filter(o=>o.status==='open').reduce((n,o)=>n+o.remaining,0),offered,`doctrine ${economy}`);
  assert.equal(equityShares(city,business).find(s=>s.accountId==='treasury').points,10000);
  assert.equal(city.treasury,treasury);
 }
});

test('ultraliberal essential flotation sells at most eighty percent through the legal daily quota',()=>{
 const {city,business}=fixture(),buyer=city.citizens.find(c=>!city.politics.officeHolder(c)&&!business.workers.includes(c.id));
 assert(city.transfer('treasury',buyer.accountId,city.currency.price(10000000),'Capital para investimento de teste'));
 const total=totalMoney(city),treasury=city.treasury;let sold=0;
 for(let day=0;day<20;day++){
  city.minute=day*1440;const offer=listDailyPrivatization(city);if(!offer)continue;
  const trade=buyShares(city,business,offer.id,buyer.accountId,offer.remaining);assert(trade,city.lastError);
  assert(trade.points<=700);assert.equal(privatizationQuota(city).sold,trade.points);sold+=trade.points;
 }
 assert.equal(sold,8000);assert.equal(equityShares(city,business).find(s=>s.accountId==='treasury').points,2000);
 assert.equal(business.municipal,false);assert.equal(business.ownerId,buyer.id);
 assert(city.treasury>treasury);assert.equal(totalMoney(city),total);
});

test('essential company waits for staffing before automatic flotation',()=>{
 const {city,business}=fixture(),workers=business.workers;business.workers=[];
 assert.equal(listDailyPrivatization(city),null);assert.equal(business.shareOffers?.length||0,0);
 business.workers=workers;city.minute=1440;assert(listDailyPrivatization(city));
});

test('government changes clamp automatic offers and preserve manual and legislative offers',()=>{
 const {city,business,doctrine}=fixture();let automatic;
 for(let day=0;day<12;day++){city.minute=day*1440;automatic=listDailyPrivatization(city)||automatic;}
 assert.equal(automatic.remaining,8000);
 doctrine(.4);listDailyPrivatization(city);assert.equal(automatic.remaining,5100);
 const manual=offerShares(city,business,'treasury',100),legislative=offerShares(city,business,'treasury',100,{billId:900});
 assert(manual&&legislative);doctrine(-1);listDailyPrivatization(city);
 assert.equal(automatic.status,'cancelled');assert.equal(automatic.remaining,0);
 assert.equal(manual.status,'open');assert.equal(manual.remaining,100);
 assert.equal(legislative.status,'open');assert.equal(legislative.remaining,100);
});

test('a change of government prevents stale automatic sales before the next daily listing',()=>{
 const {city,business,doctrine}=fixture(),offer=listDailyPrivatization(city),buyer=city.citizens.find(c=>!city.politics.officeHolder(c));
 assert(offer);doctrine(-1);
 const treasury=city.treasury;assert.equal(buyShares(city,business,offer.id,buyer.accountId,100),null);
 assert.equal(offer.status,'cancelled');assert.equal(city.treasury,treasury);
});
