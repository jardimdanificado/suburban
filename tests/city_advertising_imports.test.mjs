import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,finishShipment,totalMoney} from './helpers/city.mjs';
import {updateAdvertising,ADVERTISING_RULES} from '../js/city_advertising.js';
import {inventoryUsed} from '../js/city_inventory.js';

function fixture(){
  const city=setup({starter:true,funded:true,population:48}),company=city.buildings.find(b=>b.type==='builder'),owner=city.citizens.find(c=>c.fixtureInvestor);
  company.municipal=false;company.ownerId=owner.id;company.advertisingAreaCursor=city.buildings.indexOf(company);
  for(const c of city.citizens){for(const key of Object.keys(c.needs))c.needs[key]=100;c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;c.workMeal=null;c.mobilityTrip=null;c.ridingVehicleId=null;}
  return {city,company};
}
function review(city){city.minute=Math.floor(city.minute/60)*60+30;if(city.minute===city.gigs.lastAdvertisingMinute)city.minute+=60;updateAdvertising(city.gigs);}
const imports=city=>city.logistics.shipments.filter(s=>s.imported&&s.purpose==='advertising');

test('automatic advertising reserves a small paid import without creating ready stock or a poster',()=>{
  const {city,company}=fixture(),cash=company.balance,money=totalMoney(city);
  review(city);
  const [shipment]=imports(city);assert(shipment);assert.equal(imports(city).length,1);
  assert.equal(shipment.quantity,3);assert.equal(shipment.importClaimBuyerId,company.id);
  assert(company.balance<cash);assert.equal(company.balance+shipment.balance,cash);
  assert.equal(totalMoney(city),money);assert.equal(company.inventory.panfletos,0);assert.equal(company.importIncoming.panfletos,3);
  assert.equal(city.justice.art.length,0);assert.equal(city.gigs.jobs.filter(j=>j.advertisement).length,0);
  review(city);assert.equal(imports(city).length,1,'pending import must not create another order');
  city.logistics.cancel(shipment);review(city);
  assert.equal(imports(city).length,1,'cancelled import cannot bypass the daily import limit');
});

for(const blocked of ['funds','capacity','municipal','cap','cooldown','pending-job'])test(`advertising does not import when blocked by ${blocked}`,()=>{
  const {city,company}=fixture();
  if(blocked==='funds')assert(city.transfer(company.accountId,'treasury',company.balance-1,'Fixture insufficient advertising budget'));
  if(blocked==='capacity')company.inventoryCapacity=inventoryUsed(company);
  if(blocked==='municipal')company.municipal=true;
  if(blocked==='cap')city.gigs.jobs=Array.from({length:ADVERTISING_RULES.maxAutomaticAds},()=>({status:'open',advertisement:{companyId:company.id+1}}));
  if(blocked==='cooldown')company.lastAdvertisementOrderAt=city.minute;
  if(blocked==='pending-job')city.gigs.jobs.push({status:'open',advertisement:{companyId:company.id}});
  const money=totalMoney(city);review(city);
  assert.equal(imports(city).length,0);assert.equal(company.inventory.panfletos,0);assert.equal(totalMoney(city),money);
});

test('imported sheets travel from depot to the advertiser before an automatic wall poster can install',()=>{
  const {city,company}=fixture();review(city);const [foreign]=imports(city);
  finishShipment(city,foreign);
  const depot=city.economy.importDepot;assert.equal(depot.claims[company.id].panfletos,3);assert.equal(company.inventory.panfletos,0);
  review(city);
  const local=city.logistics.shipments.find(s=>s.seller===depot&&s.buyer===company&&s.good==='panfletos');assert(local);
  assert.equal(local.cost,0,'the importer already paid for these claimed sheets');
  assert.equal(local.importDepotClaim.quantity,3);assert.equal(depot.claims[company.id].panfletos,0);
  assert.equal(company.inventory.panfletos,0);assert.equal(city.justice.art.length,0);
  finishShipment(city,local);assert.equal(company.inventory.panfletos,3);
  assert(company.inventoryUnitCost.panfletos>company.importedUnitPrice.panfletos,'the final delivery adds to the paid import cost');
  const landed=Math.ceil(company.inventoryUnitCost.panfletos);assert(landed>city.economy.goods.panfletos.price);
  const expenses=company.totalExpenses||0;
  review(city);
  const job=city.gigs.jobs.find(j=>j.advertisement?.companyId===company.id);assert(job);
  assert(job.artworkFacadeSupport.paper);assert.equal(job.advertisement.format,'poster');
  assert.equal(job.fee,landed+job.advertisement.permissionFee+job.advertisement.laborFee);
  for(let i=0;i<180&&job.status!=='completed';i++){
    for(const c of city.citizens){const point=c.path.shift();if(point)Object.assign(c.entity,point);}
    city.gigs.updateMinute();city.minute++;
  }
  assert.equal(job.status,'completed',job.cancelReason||job.waitingReason);
  assert.equal(company.inventory.panfletos,2);assert.equal(city.economy.consumed.panfletos,1);
  assert.equal(company.totalExpenses-expenses,job.advertisement.permissionFee+job.advertisement.laborFee,'own imported stock was already expensed during purchase and freight');
  assert(city.justice.art.some(piece=>piece.installationJobId===job.id&&piece.support.paper&&!piece.entity.destroyed));
  assert.equal(totalMoney(city),city.currency.netIssued());
});

test('prepaid depot pickup proceeds while the company has an active advertising contract',()=>{
  const {city,company}=fixture();review(city);finishShipment(city,imports(city)[0]);
  city.gigs.jobs.push({status:'open',advertisement:{companyId:company.id}});company.lastAdvertisementOrderAt=city.minute;
  review(city);
  assert(city.logistics.shipments.some(s=>s.seller.importDepot&&s.buyer===company&&s.good==='panfletos'));
  assert.equal(imports(city).length,1);
});
