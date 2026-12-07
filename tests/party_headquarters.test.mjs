import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney,finishShipment} from './helpers/city.mjs';
import {headquartersAccount,leaseHeadquarters,headquartersHourly,stockHeadquarters} from '../js/city_party_headquarters.js';
import {officeFloors} from '../js/city_offices.js';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {illegalPartyFunding} from '../js/city_party_funds.js';
function add(city,type,opts={}){for(const site of city.economy.locateBuilding(type)){const b=city.addBuilding(type,site.x,site.y,{...site,width:3,depth:3,floors:3,free:true,...opts});if(b)return b;}throw Error('No site '+type);}
test('every active party has a physical provisional site and separate real accounts without stacking flags at the town hall door',()=>{const city=setup({starter:true,population:64});for(const party of city.politics.parties.filter(p=>p.active)){const h=party.headquarters,store=headquartersAccount(city.politics,party);assert(h);assert(city.building(h.buildingId));assert(city.units.has(h.unitId));assert.equal(h.flagEntity,null);assert(store.inventory);assert(city.accounts.has(party.secretAccountId));assert.equal(store.balance,0);}});
test('party rents one whole office floor, pays rent and preserves its identity across snapshots',()=>{const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),tower=add(city,'office_tower'),owner=city.citizens.find(c=>!p.officeHolder(c));city.economy.activateBusiness(tower,owner);city.transfer('treasury',p.partyAccount(party).accountId,50000,'Test funding');const total=totalMoney(city),before=tower.balance,h=leaseHeadquarters(p,party.id,tower.id,1);assert(h,city.lastError);assert.equal(h.kind,'office');assert.equal(h.flagEntity,null);assert(officeFloors(city,tower)[1].units.every(u=>u.occupantId===party.accountId));assert(tower.balance>before);assert.equal(totalMoney(city),total);city.minute+=1440;const rent=tower.balance;headquartersHourly(p);assert.equal(tower.balance,rent+h.rent);const graph=new CityStateGraph(),mirror=new CityStateGraph().apply(graph.encode({city})).city;bindCityState(mirror);assert.equal(mirror.politics.party(party.id).headquarters.buildingId,tower.id);assert.equal(officeFloors(mirror,mirror.building(tower.id))[1].tenantId,party.accountId);});
test('campaign supplies are purchased, physically delivered to and counted at the party headquarters',()=>{const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),seller=city.economy.businesses.find(b=>b.type==='builder'),store=headquartersAccount(p,party),total=totalMoney(city);seller.inventory.bandeiras=10;city.transfer('treasury',store.accountId,100000,'Test fund');const before=city.goodsStock('bandeiras');const shipment=city.logistics.order(seller,store,'bandeiras',2,city.economy.goods.bandeiras.price,{payerAccountId:store.accountId,purpose:'campaign-headquarters'});assert(shipment);assert.equal(store.inventory.bandeiras,0);finishShipment(city,shipment);assert.equal(store.inventory.bandeiras,2);assert.equal(city.goodsStock('bandeiras'),before);assert.equal(totalMoney(city),total);});
test('campaign procurement orders supplies only when money and suppliers exist',()=>{const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');seller.inventory.bandeiras=10;city.transfer('treasury',store.accountId,100000,'Test fund');stockHeadquarters(p,{status:'campaign'});assert(city.logistics.shipments.some(s=>s.buyer===store&&s.good==='bandeiras'));});
test('campaign workers pick up flags stored at the headquarters without buying them again',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics;p.beginElection();const election=p.active,nomination=election.candidates[0],party=p.party(nomination.partyId),store=headquartersAccount(p,party),worker=city.citizens.find(c=>!c.entity.destroyed&&!p.officeHolder(c)&&c.id!==nomination.citizenId&&!c.businessIds.length);assert(worker);city.economy.leaveJob(worker);city.transfer('treasury',store.accountId,100000,'Test campaign');store.inventory.bandeiras=1;
 for(const key of Object.keys(worker.needs))worker.needs[key]=95;worker.entity.x=store.door.x;worker.entity.y=store.door.y;worker.path=[];worker.task='campaign';nomination.campaignFinance??={received:0,spent:0,donors:[]};const system=p.campaigns.getMaterials(),mission={id:system.nextId++,electionId:election.id,candidateId:nomination.citizenId,partyId:party.id,partyNumber:party.number,workerId:worker.id,shopId:store.id,kind:'flag',good:'bandeiras',quantity:1,unitPrice:0,fee:0,destination:{...store.door},status:'assigned',stage:'pickup',until:city.minute+100,paid:0,docIds:[]};system.missions.push(mission);worker.campaign={type:'paid',missionId:mission.id};system.work(worker);assert.equal(mission.stage,'outreach');assert.equal(store.inventory.bandeiras,0);assert.equal(worker.campaignInventory.bandeiras,1);
});

test('illegal financing goes to a separate headquarters cash account with a traceable case',()=>{const city=setup({starter:true,funded:true,population:64}),p=city.politics,mayor=city.society.citizen(city.economy.mayorId),party=p.partyOfId(mayor.id);mayor.traits={...mayor.traits,honesty:0};const before=totalMoney(city),random=city.random;city.random=()=>0;p.partyFundCrimeDay=null;illegalPartyFunding(p);city.random=random;const record=p.corruption.find(r=>r.type==='party-fund-diversion');assert(record);assert.equal(record.to,party.secretAccountId);assert(city.accounts.get(party.secretAccountId).balance>0);assert.equal(record.headquartersBuildingId,party.headquarters.buildingId);assert.equal(totalMoney(city),before);});

test('headquarters reserve the full landed pamphlet price and receive paper only after delivery',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder'),base=city.economy.goods.panfletos.price,landed=base+400.25;
 seller.inventory.panfletos=4;seller.importedUnitPrice={panfletos:base+175};seller.inventoryUnitCost={panfletos:landed};
 assert(city.transfer('treasury',store.accountId,100000,'Test imported campaign supply fund'));
 const total=totalMoney(city),balance=store.balance,stock=city.goodsStock('panfletos');
 stockHeadquarters(p,{status:'campaign'});
 const shipment=city.logistics.shipments.find(s=>s.buyer===store&&s.good==='panfletos');assert(shipment);
 assert.equal(shipment.cost,shipment.quantity*Math.ceil(landed));assert.equal(shipment.quantity,4);
 const reserved=shipment.cost+shipment.fee+shipment.serviceFee;
 assert.equal(balance-store.balance,reserved);assert.equal(shipment.balance,reserved);
 assert.equal(store.inventory.panfletos,0);assert.equal(store.incoming.panfletos,shipment.quantity);assert.equal(shipment.inventory.panfletos,shipment.quantity);
 assert.equal(city.goodsStock('panfletos'),stock);assert.equal(totalMoney(city),total);
 finishShipment(city,shipment);
 assert.equal(store.inventory.panfletos,shipment.quantity);assert.equal(store.incoming.panfletos,0);assert.equal(shipment.inventory.panfletos,0);
 assert(city.ledger.some(entry=>entry.from===shipment.accountId&&entry.to===seller.accountId&&entry.amount===shipment.cost));
 assert.equal(city.goodsStock('panfletos'),stock);assert.equal(totalMoney(city),total);
});

test('campaign headquarters buy a crew-sized supply and count pending deliveries before reordering',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');
 seller.inventory.panfletos=80;
 assert(city.transfer('treasury',store.accountId,200000,'Test campaign printing fund'));
 const election={status:'campaign',candidates:[{partyId:party.id}]},money=totalMoney(city);
 stockHeadquarters(p,election);
 const shipments=()=>city.logistics.shipments.filter(s=>s.buyer===store&&s.good==='panfletos'),shipment=shipments()[0];assert(shipment);
 assert(shipment.quantity>6,'campaign crews need more than the old six-sheet supply');
 assert.equal(store.inventory.panfletos,0);assert.equal(store.incoming.panfletos,shipment.quantity);
 stockHeadquarters(p,election);assert.equal(shipments().length,1,'an incoming crew supply is not ordered again');
 finishShipment(city,shipment);assert.equal(store.inventory.panfletos,shipment.quantity);assert.equal(totalMoney(city),money);
});

test('headquarters procurement preserves unpaid campaign permission fees',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');
 seller.inventory.panfletos=80;
 assert(city.transfer('treasury',store.accountId,9000,'Test campaign permission fund'));
 p.campaigns.getMaterials().missions.push({partyId:party.id,status:'active',stage:'outreach',destination:{permissionFee:8000}});
 const money=totalMoney(city);stockHeadquarters(p,{status:'campaign',candidates:[{partyId:party.id}]});
 assert(store.balance>=8000,'printing procurement cannot spend existing wall permissions');
 assert.equal(city.logistics.shipments.filter(s=>s.buyer===store&&s.good==='panfletos').length,0);assert.equal(totalMoney(city),money);
});

test('headquarters purchases leave a contracted installer its promised sheet',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');
 seller.inventory.panfletos=2;assert(city.transfer('treasury',store.accountId,100000,'Test campaign supply fund'));
 city.gigs.jobs.push({status:'working',advertisement:{companyId:seller.id},artworkMaterial:{good:'panfletos',quantity:1}});
 stockHeadquarters(p,{status:'campaign',candidates:[{partyId:party.id}]});
 const shipment=city.logistics.shipments.find(s=>s.buyer===store&&s.good==='panfletos');assert(shipment);
 assert.equal(shipment.quantity,1);assert.equal(seller.inventory.panfletos,1,'the paid installer retains a physical sheet at the supplier');
});

test('large campaign supplies split into transportable loads instead of rejecting the whole purchase',()=>{
 const city=setup({starter:true,funded:true,population:256}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');
 seller.inventoryCapacity=500;seller.inventory.panfletos=250;
 assert(city.transfer('treasury',store.accountId,300000,'Test large campaign supply fund'));
 const election={status:'campaign',candidates:[{partyId:party.id}]},limit=city.logistics.transportLimit(seller,store),money=totalMoney(city);
 assert(p.campaigns.getMaterials().posterCrewLimit(1)*4+3>limit);
 stockHeadquarters(p,election);
 const shipments=()=>city.logistics.shipments.filter(s=>s.buyer===store&&s.good==='panfletos');
 assert.equal(shipments().length,1);assert.equal(shipments()[0].quantity,limit);assert.equal(store.inventory.panfletos,0);
 stockHeadquarters(p,election);assert.equal(shipments().length,2);assert(shipments().every(s=>s.quantity<=limit));
 assert.equal(store.incoming.panfletos,shipments().reduce((total,s)=>total+s.quantity,0));assert.equal(totalMoney(city),money);
});

test('a campaign with a small fund purchases an affordable partial paper load and retains installer money',()=>{
 const city=setup({starter:true,funded:true,population:64}),p=city.politics,party=p.parties.find(p=>p.active),store=headquartersAccount(p,party),seller=city.economy.businesses.find(b=>b.type==='builder');
 seller.inventory.panfletos=48;assert(city.transfer('treasury',store.accountId,20000,'Test limited campaign printing fund'));
 const money=totalMoney(city);stockHeadquarters(p,{status:'campaign',candidates:[{partyId:party.id}]});
 const shipment=city.logistics.shipments.find(s=>s.buyer===store&&s.good==='panfletos');assert(shipment);
 assert(shipment.quantity>0&&shipment.quantity<48,'a smaller affordable shipment must proceed');
 assert(store.balance>=city.currency.price(600),'printing cannot exhaust the installer fund');
 assert.equal(store.inventory.panfletos,0);assert.equal(store.incoming.panfletos,shipment.quantity);assert.equal(totalMoney(city),money);
 const remaining=store.balance;stockHeadquarters(p,{status:'campaign',candidates:[{partyId:party.id}]});
 assert.equal(store.balance,remaining,'paper already in transit retains its future installation budget');
 assert.equal(city.logistics.shipments.filter(s=>s.buyer===store&&s.good==='panfletos').length,1);
});
