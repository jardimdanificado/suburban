import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,ensureBusiness,putAtWorkCell,finishActivityRoute,totalMoney} from './helpers/city.mjs';
import {barberQuote,barberOffer,barberStaff,requestBarberVisit,advanceBarberVisit,cancelInvalidBarberVisit} from '../js/city_barber.js';
import {citizenHair,setCitizenHair,HAIR_COLORS} from '../js/city_hair.js';
import {activityCellAvailable,syncCitizenInterior} from '../js/city_interiors.js';
import {furnitureInteraction} from '../js/city_furniture_catalog.js';
import {taxRate} from '../js/city_sales_tax.js';

function fixture(){
 const city=setup(),barber=ensureBusiness(city,'barber');city.minute=9*60;
 for(const c of city.citizens){c.task=null;c.path=[];c.indoorLocation=null;c.furnitureUse=null;c.seated=false;c.conversation=null;for(const need of Object.keys(c.needs))c.needs[need]=90;}
 const worker=city.society.citizen(barber.workers[0]);assert(worker);putAtWorkCell(city,worker,barber);
 const buyer=city.citizens.find(c=>c!==worker&&city.society.isAdult(c)&&!city.politics.officeHolder(c));assert(buyer);
 if(buyer.balance<20000)assert(city.transfer('treasury',buyer.accountId,20000-buyer.balance,'Barber fixture budget'));
 buyer.entity.x=barber.door.x;buyer.entity.y=barber.door.y;buyer.appearance={kept:'existing appearance'};setCitizenHair(buyer,{style:'social',color:HAIR_COLORS[0].color});
 return {city,barber,buyer,worker};
}
function arrive(city,buyer){finishActivityRoute(city,buyer);city.furniture.syncCitizen(buyer);assert(buyer.seated);assert.equal(buyer.furnitureUse.type,'chair');}
function finish(city,buyer){
 city.performTask(buyer);const duration=buyer.barberVisit.duration;
 for(let i=0;i<duration;i++){city.minute++;city.performTask(buyer);}
}

test('barber requires an open business, a professional physically at work, and a valid selection',()=>{
 const {city,barber,buyer,worker}=fixture();assert.equal(barberStaff(city,barber).length,1);
 assert(barberQuote(city,buyer,barber,{style:'flat-top'}).ok);
 worker.indoorLocation=null;assert(!barberQuote(city,buyer,barber,{style:'flat-top'}).ok);
 putAtWorkCell(city,worker,barber);city.minute=17*60;assert(!barberQuote(city,buyer,barber,{style:'flat-top'}).ok);
 city.minute=9*60;assert(!barberQuote(city,buyer,barber,{style:'missing'}).ok);assert(!barberQuote(city,buyer,barber,{color:'invalid'}).ok);assert(!barberQuote(city,buyer,barber,{}).ok);
 assert(!barberQuote(city,buyer,barber,{color:null}).ok);
});

test('hair changes only after a seated timed visit; payment happens once and preserves total money',()=>{
 const {city,barber,buyer}=fixture(),before={...citizenHair(buyer)},money=totalMoney(city),balance=buyer.balance,shopBalance=barber.balance,revenue=barber.totalRevenue||0,taxes=barber.salesTaxPaid||0,treasury=city.accounts.get('treasury').balance;
 const quote=requestBarberVisit(city,buyer,barber,{style:'black-power',color:HAIR_COLORS.at(-1).id});assert(quote.ok);assert.equal(quote.duration,25);
 assert.equal(advanceBarberVisit(city,buyer,barber),false);assert.equal(buyer.barberVisit,null);assert.deepEqual(citizenHair(buyer),before);
 arrive(city,buyer);city.performTask(buyer);assert.equal(buyer.barberVisit.elapsed,0);
 for(let i=0;i<quote.duration-1;i++){city.minute++;city.performTask(buyer);}
 assert.deepEqual(citizenHair(buyer),before);assert.equal(buyer.balance,balance);
 city.minute++;city.performTask(buyer);
 assert.deepEqual(citizenHair(buyer),{style:'black-power',color:HAIR_COLORS.at(-1).color});assert.equal(buyer.appearance.kept,'existing appearance');
 const rate=taxRate(city,'services'),salesTax=Math.floor(quote.price*rate/(1+rate));assert(salesTax>0);
 assert.equal(balance-buyer.balance,quote.price);assert.equal(barber.balance-shopBalance,quote.price-salesTax);assert.equal(totalMoney(city),money);
 assert.equal(barber.totalRevenue-revenue,quote.price);assert.equal(barber.salesTaxPaid-taxes,salesTax);assert.equal(city.accounts.get('treasury').balance-treasury,salesTax);
 assert.equal(buyer.task,null);assert.equal(buyer.barberRequest,null);assert.equal(buyer.barberVisit,null);
 assert(!advanceBarberVisit(city,buyer,barber));assert.equal(balance-buyer.balance,quote.price);
 const room=city.units.get(buyer.indoorLocation.unitId);assert(!room.activityReservedIds.includes(buyer.id));
});

test('cut-only and dye-only appointments preserve the unselected hair property',()=>{
 const {city,barber,buyer}=fixture(),originalColor=citizenHair(buyer).color;
 assert(requestBarberVisit(city,buyer,barber,{style:'mullet'}).ok);arrive(city,buyer);finish(city,buyer);
 assert.deepEqual(citizenHair(buyer),{style:'mullet',color:originalColor});
 assert(requestBarberVisit(city,buyer,barber,{color:HAIR_COLORS.at(-1).id}).ok);arrive(city,buyer);finish(city,buyer);
 assert.deepEqual(citizenHair(buyer),{style:'mullet',color:HAIR_COLORS.at(-1).color});
});

test('interruption, closing time and lack of funds leave hair and money untouched',()=>{
 for(const reason of ['interrupted','closed','poor']){
  const {city,barber,buyer}=fixture(),before={...citizenHair(buyer)};assert(requestBarberVisit(city,buyer,barber,{style:'coque'}).ok);arrive(city,buyer);city.performTask(buyer);
  if(reason==='interrupted'){buyer.task='walk';cancelInvalidBarberVisit(city,buyer);assert.equal(buyer.barberVisit,null);assert.equal(buyer.barberRequest,null);}
  if(reason==='closed'){city.minute=17*60;city.performTask(buyer);assert.equal(buyer.task,null);}
  if(reason==='poor'){assert(city.transfer(buyer.accountId,'treasury',buyer.balance,'Empty barber fixture wallet'));finish(city,buyer);assert.equal(buyer.task,null);}
  assert.deepEqual(citizenHair(buyer),before);assert.equal(barber.completedVisits||0,0);
 }
});

test('household purchasing cannot perform a remote haircut and autonomous visits keep a weekly interval',()=>{
 const {city,barber,buyer}=fixture(),before={...citizenHair(buyer)};
 buyer.lastBarberAt=city.minute-7*1440;assert(barberOffer(city,buyer,barber));
 assert.equal(city.economy.buyConsumerGood(buyer,barber),false);assert.deepEqual(citizenHair(buyer),before);
 buyer.lastBarberAt=city.minute;assert.equal(barberOffer(city,buyer,barber),null);
 buyer.lastBarberAt=city.minute-7*1440;buyer.playerControlled=true;assert.equal(barberOffer(city,buyer,barber),null);
});

test('a barber service room has one physical chair and reserves capacity for one customer',()=>{
 const {city,barber,buyer,worker}=fixture(),room=barber.units.find(u=>u.roomType==='service');assert(room);
 const interaction=furnitureInteraction(barber,room,'service',0,'shopping');assert.equal(interaction.item.type,'chair');assert.equal(interaction.pose,'seated');
 assert(requestBarberVisit(city,buyer,barber,{style:'flat-top'}).ok);arrive(city,buyer);
 const occupied=city.units.get(buyer.indoorLocation.unitId),other=city.citizens.find(c=>c!==buyer&&c!==worker);assert(!activityCellAvailable(city,occupied,other,'service'));
 buyer.task=null;syncCitizenInterior(city,buyer);assert(activityCellAvailable(city,occupied,other,'service'));
});

test('one present barber serves seated customers in order without parallel labor',()=>{
 const {city,barber,buyer,worker}=fixture(),other=city.citizens.find(c=>c!==buyer&&c!==worker&&city.society.isAdult(c));
 if(other.balance<20000)assert(city.transfer('treasury',other.accountId,20000-other.balance,'Second customer budget'));
 other.entity.x=barber.door.x;other.entity.y=barber.door.y;
 assert(requestBarberVisit(city,buyer,barber,{style:'coque'}).ok);arrive(city,buyer);city.performTask(buyer);
 city.minute++;
 assert(requestBarberVisit(city,other,barber,{style:'flat-top'}).ok);arrive(city,other);city.performTask(other);
 assert.notEqual(buyer.indoorLocation.unitId,other.indoorLocation.unitId);assert.equal(other.barberVisit.elapsed,0);
 for(let i=0;i<11;i++){city.performTask(buyer);city.performTask(other);assert.equal(other.barberVisit.elapsed,0);city.minute++;}
 city.performTask(buyer);assert.equal(buyer.task,null);city.performTask(other);assert.equal(other.barberVisit.elapsed,1);
 for(let i=0;i<11;i++){city.minute++;city.performTask(other);}
 assert.equal(other.task,null);assert.equal(citizenHair(other).style,'flat-top');assert.equal(barber.completedVisits,2);
});

test('closing or staff departure cancels appointments while customers are still queued or traveling',()=>{
 const {city,barber,buyer,worker}=fixture();assert(requestBarberVisit(city,buyer,barber,{style:'coque'}).ok);
 worker.task=null;city.performTask(buyer);assert.equal(buyer.barberRequest,null);assert.equal(buyer.task,null);assert.equal(buyer.barberVisit,null);
 putAtWorkCell(city,worker,barber);assert(requestBarberVisit(city,buyer,barber,{style:'coque'}).ok);
 city.minute=17*60;cancelInvalidBarberVisit(city,buyer);assert.equal(buyer.barberRequest,null);assert.equal(buyer.task,null);
});
