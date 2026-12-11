import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney,ensureBusiness,putAtWorkCell} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {CAMPAIGN_FORMATS} from '../js/city_campaign_formats.js';
import {partyMediaAction} from '../js/city_party_media.js';
import {INDUSTRIES} from '../js/city_industries.js';

function fixture(){
  const city=setup({starter:true,funded:true,population:24});city.minute=8*60;assert(city.mayorAction('start'));assert(city.mayorAction('confirmReview',{kind:'government'}));
  const p=city.politics,party=p.party(city.mayorCampaign.partyId),candidate=city.society.citizen(city.economy.mayorId),owner=city.citizens.find(c=>c.fixtureInvestor&&c.id!==candidate.id),shop=city.buildings.find(b=>b.type==='builder');
  for(const b of city.buildings)b.municipal=b!==shop;
  for(const unit of shop.units)unit.ownerId=owner.accountId;
  shop.inventory.panfletos=60;shop.inventory.bandeiras=8;shop.inventory.faixas=8;
  const n={citizenId:candidate.id,name:candidate.entity.properties.name,partyId:party.id,partyNumber:party.number,promises:[{title:'Habitação pública',metric:'publicHomes',target:10}],viceName:'Vice do teste',vicePartyId:party.id,slogan:'Compromisso com a moradia',campaignFinance:{received:0,spent:0,donors:[]},campaignFinanceDay:city.day},e={id:990,status:'campaign',candidates:[n],councilCandidates:[],voteAt:city.minute+3*1440,events:[]};p.active=e;
  assert(city.transfer('treasury',p.partyAccount(party).accountId,100000,'Fixture campaign funds'));
  for(const c of city.citizens){c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;c.deliveryId=null;c.cleaningJobId=null;c.workMeal=null;c.mobilityTrip=null;c.ridingVehicleId=null;for(const key of Object.keys(c.needs))c.needs[key]=100;}
  city.traffic.set(`${Math.floor(shop.door.x)},${Math.floor(shop.door.y)}`,20);city.random=()=>0;
  const materials=p.campaigns.getMaterials();materials.propertyFlagsHour=Math.floor(city.minute/60);
  return {city,p,party,candidate,owner,shop,n,e,materials};
}
const arrive=(c,point)=>{c.entity.x=point.x;c.entity.y=point.y;c.path=[];};
function request(f,id){const previous=f.materials.nextId;f.materials.plan(f.e,{candidateId:f.n.citizenId,campaignFormat:id});const m=f.materials.missions.find(m=>m.id>=previous&&m.campaignFormat===id);assert(m,`contract for ${id}`);return m;}
function pickup(f,m){const worker=f.city.society.citizen(m.workerId),source=f.city.building(m.shopId)||f.city.accounts.get(m.shopId);arrive(worker,source.door);f.materials.work(worker);assert.equal(m.stage,'outreach',m.reason);return worker;}

for(const format of CAMPAIGN_FORMATS.filter(f=>f.distribution==='handout'))test(`${format.id} creates sealed physical copies, distributes each once and preserves identity through a save`,()=>{
  const f=fixture(),money=totalMoney(f.city),stock=f.shop.inventory.panfletos,consumed=f.city.economy.consumed.panfletos,m=request(f,format.id),worker=pickup(f,m);
  assert.equal(m.campaignFormat,format.id);assert.equal(f.shop.inventory.panfletos,stock-3);assert.equal(m.docIds.length,3);assert.equal(f.city.economy.consumed.panfletos,consumed);
  const docs=m.docIds.map(id=>f.city.publications.documents.get(id)),snapshot=structuredClone(docs[0].campaignMaterial);for(const doc of docs){assert.equal(doc.sealed,true);assert.equal(doc.campaignMaterial.campaignFormat,format.id);assert.equal(doc.campaignMaterial.viceName,'Vice do teste');assert.equal(doc.campaignMaterial.printerName,f.shop.entity.properties.name);assert.equal(doc.entries.length,1);assert.equal(doc.ownerAccountId,worker.accountId);}
  f.n.slogan='Mudou';f.candidate.bodyHeightCm=155;assert.deepEqual(docs[0].campaignMaterial,snapshot);
  for(const c of f.city.citizens)if(c!==worker){c.entity.x=120;c.entity.y=120;}arrive(worker,m.destination);
  const recipients=f.city.citizens.filter(c=>c.id!==worker.id&&f.city.society.isAdult(c)).slice(0,3);
  for(const voter of recipients){arrive(voter,m.destination);f.city.minute+=10;f.materials.work(worker);voter.entity.x=120;voter.entity.y=120;}
  assert.equal(m.status,'completed');assert.equal(m.distributedCount,3);assert.equal(new Set(docs.map(d=>d.ownerAccountId)).size,3);assert.equal(worker.campaign,null);assert.equal(f.city.economy.consumed.panfletos,consumed);assert.equal(totalMoney(f.city),money);
  assert.equal(f.e.events.filter(e=>e.kind==='campaign-material-delivered').length,3);
  const copy=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;bindCityState(copy);assert.deepEqual(copy.publications.documents.get(docs[0].id).campaignMaterial,snapshot);assert.equal(copy.publications.documents.get(docs[0].id).sealed,true);
});

test('daily handout quotas are per format, unknown formats consume nothing, and empty paper prevents every handout',()=>{
  const f=fixture(),first=request(f,'santinho');assert(first);const n=f.materials.missions.length;f.materials.plan(f.e,{candidateId:f.n.citizenId,campaignFormat:'santinho'});assert.equal(f.materials.missions.length,n);assert(request(f,'folder'));
  const before=f.materials.missions.length,stock=f.shop.inventory.panfletos,money=totalMoney(f.city);f.materials.plan(f.e,{candidateId:f.n.citizenId,campaignFormat:'invented'});assert.equal(f.materials.missions.length,before);assert.equal(f.shop.inventory.panfletos,stock);assert.equal(totalMoney(f.city),money);
  const g=fixture();g.shop.inventory.panfletos=0;for(const id of ['santinho','colinha','santao','folder','praguinha'])g.materials.plan(g.e,{candidateId:g.n.citizenId,campaignFormat:id});assert.equal(g.materials.missions.length,0);
});

for(const id of ['cartazete','adesivo'])test(`${id} fits its physical aspect ratio on an authorized wall, uses one sheet and freezes printed portrait`,()=>{
  const f=fixture(),money=totalMoney(f.city),m=request(f,id),worker=pickup(f,m),format=CAMPAIGN_FORMATS.find(f=>f.id===id),paper=m.destination.support.paper;
  assert(Math.abs(paper.width/paper.height-format.width/format.height)<1e-10);const cos=Math.abs(Math.cos(paper.angle)),sin=Math.abs(Math.sin(paper.angle)),support=m.destination.support;assert(paper.width*cos+paper.height*sin<=support.width+.0001);assert(paper.height*cos+paper.width*sin<=support.height+.0001);
  const appearance=structuredClone(m.materialData.candidateAppearance);f.candidate.bodyHeightCm=155;arrive(worker,m.destination);for(let i=0;i<12;i++){f.city.minute++;f.materials.work(worker);}assert.equal(m.status,'completed');const d=f.materials.decorations.find(d=>d.id===m.id);assert.equal(d.campaignFormat,id);assert.deepEqual(d.candidateAppearance,appearance);assert.equal(d.viceName,f.n.viceName);assert.equal(d.printerName,f.shop.entity.properties.name);assert.equal(f.city.economy.consumed.panfletos,1);assert.equal(totalMoney(f.city),money);
  f.materials.minute();assert.equal(f.city.economy.consumed.panfletos,1);
});

test('newspaper program orders wait for real paper and labor, charge the party once, and reach only a reader of the printed copy',()=>{
  const f=fixture(),host=ensureBusiness(f.city,'newsroom',{worker:true}),editor=f.city.society.citizen(host.workers[0]);assert(editor);host.municipal=false;host.newsEditionDay=null;host.inventory.papel=0;host.inventory.jornais=0;putAtWorkCell(f.city,editor,host);
  f.city.mayorCampaign.campaignControl='manual';const money=totalMoney(f.city),treasury=f.city.treasury,salesTaxPaid=host.salesTaxPaid||0,balance=f.p.partyAccount(f.party).balance,opts={command:'newspaper',citizenId:f.n.citizenId,buildingId:host.id},order=partyMediaAction(f.city,opts);assert(order);assert.equal(order.status,'queued');assert(!partyMediaAction(f.city,opts));assert.equal(f.p.partyAccount(f.party).balance,balance);
  assert.equal(f.city.economy.industrialWork(host,editor,INDUSTRIES.newsroom),false);assert.equal(order.status,'queued');assert.equal(f.city.publications.owned(host.accountId).filter(d=>d.good==='jornais').length,0);
  host.inventory.papel=8;const consumed=f.city.economy.consumed.papel;host.productionLabor=INDUSTRIES.newsroom.labor;f.city.economy.industrialWork(host,editor,INDUSTRIES.newsroom);assert.equal(order.status,'published');assert.equal(f.p.partyAccount(f.party).balance,balance-order.fee);const usedPaper=f.city.economy.consumed.papel-consumed;assert(usedPaper>=3&&usedPaper<=5);assert.equal(host.inventory.papel,8-usedPaper);assert.equal(f.city.treasury,treasury+(host.salesTaxPaid||0)-salesTaxPaid);assert.equal(totalMoney(f.city),money);
  const doc=f.city.publications.owned(host.accountId).find(d=>d.good==='jornais'),ad=doc.entries.find(e=>e.adOrderId===order.id);assert(ad);assert.equal(ad.type,'propaganda');assert.equal(ad.campaignMaterial.viceName,f.n.viceName);assert.match(ad.text,/Publicidade paga:/u);assert.equal(ad.paidAmount,order.fee);assert.equal(f.n.campaignFinance.spent,order.fee);
  const voter=f.city.citizens.find(c=>c.id!==editor.id&&c.id!==f.n.citizenId&&f.city.society.isAdult(c));f.p.initializeCitizen(voter);const before=voter.political.candidateContacts?.[`${f.e.id}:${f.n.citizenId}`]?.count||0;assert.equal(before,0);arrive(voter,host.door);assert(f.city.publications.read(doc.id,voter.id));assert.equal(voter.political.candidateContacts[`${f.e.id}:${f.n.citizenId}`].count,1);
  host.productionLabor=INDUSTRIES.newsroom.labor;f.city.economy.industrialWork(host,editor,INDUSTRIES.newsroom);assert.equal(f.p.partyAccount(f.party).balance,balance-order.fee);
  const copy=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;bindCityState(copy);assert.equal(copy.building(host.id).campaignAdOrders[0].status,'published');assert.deepEqual(copy.publications.documents.get(doc.id).entries.find(e=>e.adOrderId===order.id).campaignMaterial,ad.campaignMaterial);
});
