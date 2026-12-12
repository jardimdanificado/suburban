import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {advertisementSurfaces} from '../js/city_advertising_surfaces.js';
import {renderMayorElection} from '../js/city_mayor_play.js';
import {campaignPortraitPose,CAMPAIGN_PORTRAIT_POSES} from '../js/city_campaign_pose.js';
import {wallPosterSupport} from '../js/city_wall_posters.js';
import {planPropertyFlags} from '../js/city_campaign_property.js';
import {headquartersAccount} from '../js/city_party_headquarters.js?v=wardrobe-expansion-1';

function fixture({availableWorkers=1}={}){
  const city=setup({starter:true,funded:true,population:24});city.minute=8*60;
  assert(city.mayorAction('start'));assert(city.mayorAction('confirmReview',{kind:'government'}));
  const p=city.politics,party=p.party(city.mayorCampaign.partyId),candidate=city.society.citizen(city.economy.mayorId),owner=city.citizens.find(c=>c.fixtureInvestor&&c.id!==candidate.id),site=city.buildings.find(b=>b.type==='builder');
  assert(candidate&&owner&&site);
  for(const b of city.buildings)b.municipal=b!==site;
  for(const u of site.units)u.ownerId=owner.accountId;
  site.inventory.panfletos=10;
  candidate.skinColor='#9b6c42';candidate.wardrobe=[{color:'#3570ad'}];candidate.wearingIndex=0;
  const n={citizenId:candidate.id,partyId:party.id,name:candidate.entity.properties.name,promises:[],slogan:'Trabalho e moradia',campaignFinance:{received:0,spent:0,donors:[]},campaignFinanceDay:city.day},e={id:990,status:'campaign',candidates:[n],voteAt:city.minute+1440,events:[],councilCandidates:[]};p.active=e;
  assert(city.transfer('treasury',p.partyAccount(party).accountId,100000,'Capital de campanha do teste'));
  for(const c of city.citizens){c.task=null;c.path=[];c.indoorLocation=null;c.conversation=null;c.deliveryId=null;c.cleaningJobId=null;c.workMeal=null;c.mobilityTrip=null;c.ridingVehicleId=null;for(const key of Object.keys(c.needs))c.needs[key]=100;}
  const workers=city.citizens.filter(c=>c.id!==candidate.id&&c.id!==owner.id&&city.society.isAdult(c)).slice(0,availableWorkers);
  for(const c of city.citizens)if(c.id!==candidate.id&&!workers.includes(c))c.task='work';
  city.random=()=>0;
  const materials=p.campaigns.getMaterials();materials.propertyFlagsHour=Math.floor(city.minute/60);
  return {city,party,candidate,owner,site,n,e,materials};
}
function plan(f){
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});
  const mission=f.materials.missions.find(m=>m.kind==='poster');assert(mission,'a real authorized wall must produce a poster contract');
  return mission;
}
function arrive(c,point){c.entity.x=point.x;c.entity.y=point.y;c.path=[];}
function pickUp(f,m){const c=f.city.society.citizen(m.workerId);arrive(c,f.site.door);f.materials.work(c);assert.equal(m.stage,'outreach');return c;}
function install(f,m,c){arrive(c,m.destination);for(let i=0;i<12&&m.status==='active';i++){f.city.minute++;f.materials.work(c);}assert.equal(m.status,'completed',m.reason);return f.materials.decorations.find(d=>d.id===m.id);}
function upperFixture(){
  const f=fixture();
  // The starter builder has an empty upper shell; give this fixture titled
  // rooms on its first upper floor instead of attaching paper to that void.
  for(const unit of f.site.units.filter(unit=>unit.z===0)){
    const upper={...unit,id:`campaign-upper:${unit.id}`,z:1,hasWindow:false};
    f.site.units.push(upper);f.city.units.set(upper.id,upper);
  }
  for(const unit of f.site.units){unit.hasWindow=false;if(unit.z===0)unit.ownerId='treasury';}
  const m=plan(f);assert(m.destination.support.floor>0,'only the owners of upper floors authorize this campaign');
  const c=pickUp(f,m);arrive(c,m.destination);f.city.random=()=>.5;
  return {...f,m,c};
}
function advanceUpper(f,until){
  for(let i=0;i<100&&!until();i++){f.city.minute++;f.materials.work(f.c);}
  assert(until(),f.m.reason||'upper campaign installation did not advance');
}

test('a campaign poster climbs to its authorized floor, installs once and descends before freeing the worker',()=>{
  const f=upperFixture(),{m,c,city,materials,owner}=f,balance=owner.balance,consumed=city.economy.consumed.panfletos,money=totalMoney(city);
  materials.work(c);assert.equal(c.climbing.phase,'up');assert.equal(m.installationLabor,undefined);assert.equal(materials.decorations.length,0);
  advanceUpper(f,()=>m.stage==='descending');
  assert.equal(m.status,'active');assert.equal(c.task,'campaign');assert.equal(c.climbing.phase,'down');assert(c.climbing.z>0);
  const d=materials.decorations.find(d=>d.id===m.id),piece=city.justice.art.find(a=>a.campaignDecorationId===m.id);
  assert(d&&piece);assert.equal(d.support.floor,m.destination.support.floor);assert(d.support.position.z>1.8);
  assert.equal(owner.balance-balance,m.destination.permissionFee);assert.equal(city.economy.consumed.panfletos,consumed+1);assert.equal(city.justice.cases.length,0);
  advanceUpper(f,()=>m.status==='completed');
  assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);assert.equal(c.campaign,null);assert.equal(c.task,null);
  assert.equal(m.installationLabor,12);assert.equal(materials.decorations.filter(d=>d.id===m.id).length,1);
  assert.equal(owner.balance-balance,m.destination.permissionFee);assert.equal(city.economy.consumed.panfletos,consumed+1);assert.equal(totalMoney(city),money);
});

for(const reason of ['owner','custody'])test(`an ${reason} interruption during the climb clears the height without installing a campaign poster`,()=>{
  const f=upperFixture(),{m,c,city,materials,owner}=f,balance=owner.balance,consumed=city.economy.consumed.panfletos;
  materials.work(c);city.minute++;materials.work(c);assert(c.climbing.z>0);
  if(reason==='owner')f.site.units.find(unit=>m.destination.support.unitIds.includes(unit.id)).ownerId='treasury';else c.custody=true;
  materials.work(c);
  assert.equal(m.status,'interrupted');assert.equal(c.climbing,null);assert.equal(c.skybridgeZ,0);assert.equal(c.campaign,null);
  assert.equal(owner.balance,balance);assert.equal(city.economy.consumed.panfletos,consumed);assert.equal(materials.decorations.length,0);
});

test('falling during a campaign installation interrupts the climb before paying for permission or consuming paper',()=>{
  const f=upperFixture(),{m,c,city,materials,owner}=f,balance=owner.balance,consumed=city.economy.consumed.panfletos,health=c.needs.health;
  materials.work(c);city.random=()=>0;city.minute++;materials.work(c);
  assert.equal(m.status,'interrupted');assert(c.needs.health<health);assert(c.unconsciousUntil>city.minute);
  assert.equal(c.climbing,null);assert.equal(c.campaign,null);assert.equal(owner.balance,balance);
  assert.equal(city.economy.consumed.panfletos,consumed);assert.equal(materials.decorations.length,0);assert.equal(city.justice.cases.length,0);
});

test('saving an installed campaign poster during descent resumes without a second sheet or permission payment',()=>{
  const f=upperFixture();advanceUpper(f,()=>f.m.stage==='descending');
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;
  restored.world=f.city.world;bindCityState(restored);restored.random=()=>.5;
  const materials=restored.politics.campaigns.materials,m=materials.missions.find(m=>m.id===f.m.id),c=restored.society.citizen(f.c.id),owner=restored.society.citizen(f.owner.id),balance=owner.balance,consumed=restored.economy.consumed.panfletos;
  assert.equal(c.climbing.phase,'down');advanceUpper({city:restored,materials,m,c},()=>m.status==='completed');
  assert.equal(c.climbing,null);assert.equal(owner.balance,balance);assert.equal(restored.economy.consumed.panfletos,consumed);
  assert.equal(materials.decorations.filter(d=>d.id===m.id).length,1);assert.equal(m.installationLabor,12);
});

test('interrupting descent preserves the completed campaign installation and the worker new task',()=>{
  const f=upperFixture();advanceUpper(f,()=>f.m.stage==='descending');
  const {m,c,city,materials,owner}=f,balance=owner.balance,consumed=city.economy.consumed.panfletos;
  c.custody=true;c.task='custody';materials.work(c);
  assert.equal(m.status,'completed');assert.equal(c.climbing,null);assert.equal(c.campaign,null);assert.equal(c.task,'custody');
  assert.equal(materials.decorations.filter(d=>d.id===m.id&&!d.entity.destroyed).length,1);
  assert.equal(owner.balance,balance);assert.equal(city.economy.consumed.panfletos,consumed);assert.equal(f.n.lastPosterInterruptedAt,undefined);
});

test('legacy campaign banner repair preserves saved commercial facade advertisements on upper floors',()=>{
  const f=upperFixture(),facade=advertisementSurfaces(f.city,f.site,{surface:'facade',format:'poster',radius:6}).find(s=>s.buildingId===f.site.id&&s.floor===1);assert(facade);
  const pieces=[];
  for(const format of ['poster','banner']){
    const support=format==='poster'?wallPosterSupport(facade,23):structuredClone(facade),piece=f.city.justice.createArtwork({kind:'banner',message:'Anúncio no andar superior',creatorId:f.c.id,sponsorId:f.owner.id,buildingId:f.site.id,x:support.position.x,y:support.position.y,support,commercial:true,materialUsed:format==='poster'?'panfletos':'faixas'});
    assert(piece);piece.companyId=f.site.id;pieces.push(piece);
  }
  const expected=pieces.map(piece=>structuredClone(piece.support)),restored=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;
  restored.world=f.city.world;bindCityState(restored);const materials=restored.politics.campaigns.materials;delete materials.bannerPlacementVersion;
  materials.repairBannerPlacements();
  for(let i=0;i<pieces.length;i++){
    const piece=restored.justice.art.find(piece=>piece.id===pieces[i].id);assert.deepEqual(piece.support,expected[i]);assert.equal(piece.entity.destroyed,false);
  }
});

test('campaign posters use one real pamphlet, walk to the wall and preserve candidate identity through saves',()=>{
  const f=fixture(),{city,materials,site,owner,candidate}=f,doc=city.publications.stock(site,'panfletos'),money=totalMoney(city),docs=city.publications.documents.size,stock=site.inventory.panfletos,consumed=city.economy.consumed.panfletos;
  const m=plan(f),support=m.destination.support,permissionBefore=owner.balance;
  assert.equal(m.good,'panfletos');assert.equal(m.quantity,1);assert.deepEqual({x:m.destination.x,y:m.destination.y},support.approach);
  assert(Math.hypot(m.destination.x-support.position.x,m.destination.y-support.position.y)>0);
  assert(support.paper&&Number.isFinite(support.paper.angle));
  assert.equal(site.inventory.panfletos,stock);assert.equal(materials.decorations.length,0);
  const c=pickUp(f,m);assert.equal(site.inventory.panfletos,stock-1);assert.equal(c.campaignInventory.panfletos,1);assert.equal(city.publications.documents.size,docs);
  assert.equal(doc.lost,true);assert.equal(doc.ownerAccountId,null,'the installed sheet cannot remain reusable in the supplier publication stock');
  assert.equal(owner.balance,permissionBefore);assert.equal(city.economy.consumed.panfletos,consumed);assert.deepEqual(c.path.at(-1),{x:m.destination.x,y:m.destination.y});
  const d=install(f,m,c);assert(d);assert.equal(d.kind,'poster');assert.equal(d.support,support);assert.equal(d.entity.x,support.position.x);assert.equal(d.entity.y,support.position.y);
  assert.equal(d.candidateId,candidate.id);assert.equal(d.candidateName,f.n.name);assert.equal(d.candidateSkinColor,'#9b6c42');assert.equal(d.candidateClothingColor,'#3570ad');assert.equal(d.slogan,f.n.slogan);
  assert.equal(owner.balance-permissionBefore,m.destination.permissionFee);assert.equal(c.campaignInventory.panfletos,0);assert.equal(city.economy.consumed.panfletos,consumed+1);assert.equal(totalMoney(city),money);
  const piece=city.justice.art.find(a=>a.campaignDecorationId===d.id);assert.equal(piece.support,support);
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city})).city;bindCityState(restored);
  const saved=restored.politics.campaigns.materials.decorations.find(a=>a.id===d.id);assert.deepEqual(saved.support.paper,d.support.paper);assert.equal(saved.candidateName,d.candidateName);assert.equal(saved.candidateSkinColor,d.candidateSkinColor);
  city.minute=d.until;materials.minute();assert.equal(d.entity.destroyed,true);assert(!materials.decorations.includes(d));assert.equal(city.economy.consumed.panfletos,consumed+1);assert.equal(owner.balance-permissionBefore,m.destination.permissionFee);
});

test('a poster can use a painted property while its own pending wall stays reserved',()=>{
  const f=fixture();f.site.campaignPaint={id:700};
  f.materials.decorations.push({id:701,kind:'banner',buildingId:f.site.id,entity:{destroyed:false}});
  const m=plan(f),key=m.destination.support.key;
  assert(!advertisementSurfaces(f.city,f.site,{surface:'wall',format:'poster',radius:6}).some(s=>s.key===key));
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.filter(m=>m.kind==='poster').length,1,'an assigned poster prevents duplicate contracts');
});

test('poster appearance and pose stay independent of later candidate changes and survive saving',()=>{
  const f=fixture(),candidate=f.candidate;
  delete candidate.skinColor;
  Object.assign(candidate,{bodyHeightCm:187.5,bodyWeightKg:104.25,bodyMetricsSeed:481});
  Object.assign(candidate.entity.properties.render,{color:0x76513b,size:1.15});
  const m=plan(f),c=pickUp(f,m),d=install(f,m,c),expected={id:candidate.id,skinColor:0x76513b,bodyHeightCm:187.5,bodyWeightKg:104.25,bodyMetricsSeed:481,render:{color:0x76513b,size:1.15}};
  const expectedPose={...campaignPortraitPose(d)};
  assert.deepEqual(d.candidatePose,expectedPose);
  assert(CAMPAIGN_PORTRAIT_POSES.some(pose=>pose.clip===d.candidatePose.clip&&pose.frame===d.candidatePose.frame));
  assert.notEqual(d.candidatePose,campaignPortraitPose(d),'the printed pose is a snapshot, not the shared animation definition');
  assert.deepEqual(d.candidateAppearance,expected);
  assert.notEqual(d.candidateAppearance.render,candidate.entity.properties.render);
  assert.equal(d.candidateClothingColor,'#3570ad','the legacy portrait field remains available');
  Object.assign(candidate,{skinColor:0x112233,bodyHeightCm:155,bodyWeightKg:60,bodyMetricsSeed:999});
  Object.assign(candidate.entity.properties.render,{color:0x334455,size:.75});candidate.wardrobe[0].color='#ffffff';
  assert.deepEqual(d.candidateAppearance,expected);
  assert.deepEqual(d.candidatePose,expectedPose);
  assert.deepEqual(JSON.parse(JSON.stringify(d.candidateAppearance)),expected,'the snapshot contains only physical JSON data');
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;bindCityState(restored);
  const saved=restored.politics.campaigns.materials.decorations.find(a=>a.id===d.id);
  assert.deepEqual(saved.candidateAppearance,expected);
  assert.deepEqual(saved.candidatePose,expectedPose);
  assert.deepEqual(campaignPortraitPose({...saved,candidateId:-1,partyId:-1,electionId:-1,id:-1}),expectedPose,'the saved photograph keeps its pose when live identity changes');
  const savedCandidate=restored.society.citizen(candidate.id);savedCandidate.entity.properties.render.color=0;savedCandidate.bodyWeightKg=200;
  assert.deepEqual(saved.candidateAppearance,expected);
  assert.deepEqual(saved.candidatePose,expectedPose);
});

test('the campaign screen contracts the selected poster through the mayor command',()=>{
  const f=fixture(),buttons=[],controls=[],panel=new Proxy({button(label,click){buttons.push({label,click});},buttons(rows){buttons.push(...rows);}}, {get:(object,key)=>object[key]||(()=>{})});
  const ui={city:f.city,mayorSection:'propaganda',mayorMaterialKind:'poster',host:{},selectControl(p,label,options){controls.push({label,options});}};
  renderMayorElection(ui,panel);
  assert(controls.find(c=>c.label==='Ação de propaganda').options.some(([format,label])=>format==='cartazete'&&label==='Cartazete'));
  const hire=buttons.find(b=>b.label==='CONTRATAR · CARTAZETE');assert(hire);hire.click();
  assert(f.materials.missions.some(m=>m.kind==='poster'&&m.partyId===f.party.id),ui.notice);
});

for(const change of ['owner','surface','reservation','material'])test(`an invalid ${change} prevents poster installation and owner payment`,()=>{
  const f=fixture(),m=plan(f),c=pickUp(f,m),ownerBalance=f.owner.balance,consumed=f.city.economy.consumed.panfletos;
  if(change==='owner'){const covered=f.site.units.find(u=>m.destination.support.unitIds?.includes(u.id))||f.site.units[0];covered.ownerId='treasury';}
  if(change==='surface')f.site.entity.destroyed=true;
  if(change==='reservation')f.city.gigs.jobs.push({id:800,status:'open',artworkFacadeSupport:m.destination.support});
  if(change==='material')c.campaignInventory.panfletos=0;
  arrive(c,m.destination);for(let i=0;i<12&&m.status==='active';i++){f.city.minute++;f.materials.work(c);}
  assert.equal(m.status,'interrupted');assert.equal(f.owner.balance,ownerBalance);assert.equal(f.city.economy.consumed.panfletos,consumed);assert(!f.materials.decorations.some(d=>d.id===m.id));
});


test('a campaign poster needs consent only from owners of its covered wall rooms',()=>{
  const f=fixture(),destination=f.materials.property(f.n,'poster'),covered=new Set(destination.support.unitIds);
  assert(covered.size>0,'wall ownership must identify its rooms, including string room IDs');
  const elsewhere=f.site.units.find(u=>!covered.has(u.id));assert(elsewhere);
  elsewhere.ownerId='treasury';
  const m=plan(f);assert.deepEqual(m.destination.support.unitIds,destination.support.unitIds);
  assert(m.destination.permissionOwners.every(owner=>owner.accountId===f.owner.accountId));
  const c=pickUp(f,m),before=f.owner.balance;install(f,m,c);
  assert.equal(f.owner.balance-before,m.destination.permissionFee);
});

test('a private company can authorize its wall and receives the installation permission payment',()=>{
  const f=fixture();f.site.ownerId=f.owner.id;
  for(const u of f.site.units)u.ownerId=f.site.accountId;
  const m=plan(f),c=pickUp(f,m),before=f.site.balance,taxBefore=f.site.salesTaxPaid||0,money=totalMoney(f.city);
  assert.deepEqual(m.destination.permissionOwners,[{accountId:f.site.accountId,share:1,controllerId:f.owner.id,amount:m.destination.permissionFee}]);
  install(f,m,c);
  assert.equal(f.site.balance-before+(f.site.salesTaxPaid||0)-taxBefore,m.destination.permissionFee);assert.equal(totalMoney(f.city),money);
  f.materials.work(c);assert.equal(f.city.ledger.filter(entry=>entry.to===f.site.accountId&&entry.reason==='Serviço: Autorização de publicidade em fachada').length,1,'completion cannot pay the permission twice');
});

test('changing a covered wall owner before pickup cancels the poster without buying paper',()=>{
  const f=fixture(),m=plan(f),c=f.city.society.citizen(m.workerId),stock=f.site.inventory.panfletos,money=totalMoney(f.city),balance=f.owner.balance;
  const covered=f.site.units.find(u=>m.destination.support.unitIds.includes(u.id));covered.ownerId='treasury';
  arrive(c,f.site.door);f.materials.work(c);
  assert.equal(m.status,'interrupted');assert.equal(f.site.inventory.panfletos,stock);assert.equal(f.owner.balance,balance);assert.equal(totalMoney(f.city),money);
});

test('automatic campaign hiring gives its only available worker to a wall poster',()=>{
  const f=fixture(),worker=f.city.citizens.find(c=>c.id!==f.candidate.id&&f.city.society.isAdult(c));
  worker.task=null;for(const c of f.city.citizens)if(c!==worker&&c!==f.candidate)c.task='work';
  f.materials.plan(f.e,{candidateId:f.candidate.id});
  const missions=f.materials.missions;assert.equal(missions.length,1);assert.equal(missions[0].kind,'poster');assert.equal(missions[0].workerId,worker.id);
});

test('interrupted posters retry after fifteen minutes without a daily attempt cap',()=>{
  const f=fixture(),retry=()=>f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});plan(f);
  for(let count=1;count<=12;count++){
    const latest=f.materials.missions.at(-1);f.materials.release(f.city.society.citizen(latest.workerId),'Interrupção do teste');
    retry();assert.equal(f.materials.missions.length,count);
    f.city.minute+=14;retry();assert.equal(f.materials.missions.length,count);
    f.city.minute++;retry();assert.equal(f.materials.missions.length,count+1);
  }
});

test('one planning pass fills population-scaled crews without assigning the same worker or sheet twice',()=>{
  const f=fixture({availableWorkers:12}),capacity=f.materials.posterCrewLimit(f.e.candidates.length);f.site.inventory.panfletos=100;
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});
  const active=f.materials.missions.filter(m=>['assigned','active'].includes(m.status));
  assert(capacity>=2);assert.equal(active.length,capacity);assert.equal(new Set(active.map(m=>m.workerId)).size,capacity);
  assert.equal(new Set(active.map(m=>m.destination.support.key)).size,capacity);
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.length,capacity);
});

test('paper and remaining party funds bound concurrent campaign contracts',()=>{
  for(const scarce of ['paper','funds']){
    const f=fixture({availableWorkers:12});
    if(scarce==='paper')f.site.inventory.panfletos=1;
    else{const payer=f.city.politics.partyAccount(f.party),permission=f.materials.property(f.n,'poster').permissionFee,cost=f.city.economy.goods.panfletos.price+f.city.currency.price(600)+permission;assert(f.city.transfer(payer.accountId,'treasury',payer.balance-cost,'Test committed campaign funds'));}
    f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.length,1,scarce);
  }
});

test('campaign hiring preserves other service workers and rejects unavailable or exhausted people',()=>{
  for(const blocked of ['informalJobId','playerControlled','custody','dead','lowNeeds']){
    const f=fixture(),worker=f.city.citizens.find(c=>c.task===null&&c.id!==f.candidate.id);assert(worker);
    if(blocked==='lowNeeds')worker.needs.energy=24;else worker[blocked]=true;
    f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.length,0,blocked);
  }
});

test('saved poster contracts with one owner keep their original authorization and payment',()=>{
  const f=fixture(),m=plan(f);delete m.destination.permissionOwners;
  const c=pickUp(f,m),before=f.owner.balance;install(f,m,c);
  assert.equal(f.owner.balance-before,m.destination.permissionFee);
});

test('a poster without the full remaining permission fee pays no owner and consumes no sheet',()=>{
  const f=fixture(),m=plan(f),c=pickUp(f,m),account=f.city.politics.partyAccount(f.party),balance=f.owner.balance,consumed=f.city.economy.consumed.panfletos;
  assert(f.city.transfer(account.accountId,'treasury',account.balance-m.destination.permissionFee+1,'Retirada de recursos do teste'));
  arrive(c,m.destination);for(let i=0;i<12&&m.status==='active';i++){f.city.minute++;f.materials.work(c);}
  assert.equal(m.status,'interrupted');assert.equal(f.owner.balance,balance);assert.equal(f.city.economy.consumed.panfletos,consumed);assert(!f.materials.decorations.length);
});

test('a shared wall pays each legal owner once and preserves the complete permission fee',()=>{
  const f=fixture(),wall=advertisementSurfaces(f.city,f.site,{surface:'wall',format:'poster',radius:6,preferWideWalls:false}).find(s=>s.buildingId===f.site.id&&s.unitIds?.length===2);
  assert(wall,'fixture must expose a real wall across two titled rooms');
  f.site.door={x:wall.approach.x+Math.sin(wall.rotation)*2,y:wall.approach.y+Math.cos(wall.rotation)*2};
  const second=f.city.citizens.find(c=>c.id!==f.owner.id&&c.id!==f.candidate.id&&f.city.society.isAdult(c));
  f.site.units.find(u=>u.id===wall.unitIds[1]).ownerId=second.accountId;
  const m=plan(f);assert.equal(m.destination.permissionOwners.length,2);
  const c=pickUp(f,m),before=new Map([f.owner,second].map(owner=>[owner.accountId,owner.balance])),money=totalMoney(f.city);
  install(f,m,c);
  let paid=0;
  for(const owner of m.destination.permissionOwners){
    assert.equal(f.city.accounts.get(owner.accountId).balance-before.get(owner.accountId),owner.amount);paid+=owner.amount;
    assert.equal(f.city.ledger.filter(entry=>entry.to===owner.accountId&&entry.reason==='Serviço: Autorização de publicidade em fachada').length,1);
  }
  assert.equal(paid,m.destination.permissionFee);assert.equal(totalMoney(f.city),money);
});


test('campaign posters pay the landed supplier price for an imported sheet',()=>{
  const f=fixture(),base=f.city.economy.goods.panfletos.price,landed=base+375;
  f.site.importedUnitPrice={panfletos:landed};
  const m=plan(f),payer=f.city.politics.partyAccount(f.party),balance=payer.balance;
  assert.equal(m.unitPrice,landed);pickUp(f,m);
  assert.equal(balance-payer.balance,landed+m.fee);
  const purchase=f.city.ledger.find(entry=>entry.from===payer.accountId&&entry.to===f.site.accountId&&entry.reason==='Serviço: Material de campanha');
  assert(purchase);assert.equal(purchase.amount,landed);
});


test('campaign paper demand covers a full day of population-scaled crews and pamphlet outreach',()=>{
  const f=fixture(),one=f.materials.posterCrewLimit(1);assert.equal(f.materials.demand('panfletos'),one*60+24);assert(f.materials.demand('panfletos')>=144);
  f.e.candidates.push({...f.n});assert.equal(f.materials.demand('panfletos'),(f.materials.posterCrewLimit(2)*60+24)*2);
  f.city.politics.active=null;f.city.politics.nextElectionAt=f.city.minute+5*1440;
  const parties=f.city.politics.parties.filter(p=>p.active).length;
  assert.equal(f.materials.demand('panfletos'),(f.materials.posterCrewLimit(parties)*60+24)*parties);assert.equal(f.materials.demand('tinta'),6*parties);
  f.city.politics.nextElectionAt=f.city.minute+7*1440;assert.equal(f.materials.demand('panfletos'),0);
});

for(const status of ['completed','interrupted'])test(`saved ${status} poster contracts keep their available crew slots and legacy interruption timing`,()=>{
  const f=fixture(),m=plan(f);
  if(status==='completed'){
    const c=pickUp(f,m);install(f,m,c);delete m.completedAt;
  }else{
    f.materials.release(f.city.society.citizen(m.workerId),'Interrupção do teste');delete m.interruptedAt;delete f.n.lastPosterInterruptedAt;
  }
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;
  // The helper's terrain methods close over its tile array, outside the save graph.
  restored.world=f.city.world;bindCityState(restored);restored.random=()=>0;
  const materials=restored.politics.campaigns.materials,mission=materials.missions[0],retry=()=>materials.plan(restored.politics.active,{candidateId:f.candidate.id,kind:'poster'});
  if(status==='interrupted'){restored.minute=mission.startedAt+14;retry();assert.equal(materials.missions.length,1);restored.minute++;}
  retry();assert.equal(materials.missions.length,2);
});

test('automatic poster dispatch refills available crews every fifteen minutes and respects manual candidate control',()=>{
  const f=fixture(),calls=[],original=f.materials.plan.bind(f.materials);f.city.mayorCampaign.campaignControl='manual';f.materials.plan=(e,options)=>{calls.push(f.city.minute);return original(e,options);};
  f.city.minute=481;f.materials.minute();assert.equal(calls.length,0);
  f.city.minute=495;f.materials.minute();f.materials.minute();assert.deepEqual(calls,[495]);
  assert.equal(f.materials.missions.length,0,'the player candidate remains under manual campaign control');
  f.city.mayorCampaign=null;f.city.minute=510;f.materials.minute();assert.deepEqual(calls,[495,510]);assert.equal(f.materials.missions.length,1);
  const restored=new CityStateGraph().apply(new CityStateGraph().encode({city:f.city})).city;restored.world=f.city.world;bindCityState(restored);
  const saved=restored.politics.campaigns.materials;let planned=0;saved.plan=()=>planned++;
  saved.minute();assert.equal(planned,0,'loading the current quarter hour cannot dispatch twice');
  restored.minute+=15;saved.minute();assert.equal(planned,1);
});

test('bounded poster history cannot erase active crews or a recent interrupted-candidate cooldown',()=>{
  const f=fixture(),first=plan(f),worker=f.city.society.citizen(first.workerId);f.materials.release(worker,'Interrupção do teste');
  const old={...first,workerId:null,status:'completed',startedAt:0,completedAt:1};
  const dailyPamphlet={...old,id:900,kind:'pamphlet',requestDay:f.city.day};f.materials.missions.push(dailyPamphlet);
  for(let i=0;i<160;i++)f.materials.missions.push({...old,id:1000+i});
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.length,128);assert(!f.materials.missions.some(m=>['assigned','active'].includes(m.status)));
  f.city.minute+=15;f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});
  const active=f.materials.missions.find(m=>['assigned','active'].includes(m.status));assert(active);assert.equal(f.materials.missions.length,128);
  for(let i=0;i<160;i++)f.materials.missions.push({...old,id:2000+i});
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert(f.materials.missions.includes(active));assert.equal(f.materials.missions.length,128);
  assert(f.materials.missions.includes(dailyPamphlet),'poster history cannot erase another material daily quota');
  f.materials.release(f.city.society.citizen(active.workerId),'Interrupção do teste');
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'pamphlet'});assert.equal(f.materials.missions.filter(m=>m.kind==='pamphlet').length,1);
});


test('campaign crews can install at least twenty paid physical posters in one simulation day',()=>{
  const f=fixture({availableWorkers:12}),start=f.city.minute,stock=100,money=totalMoney(f.city),consumed=f.city.economy.consumed.panfletos;f.site.inventory.panfletos=stock;
  for(let i=0;i<6;i++){
    let building;
    for(const site of f.city.economy.locateBuilding('residential')){building=f.city.addBuilding('residential',site.x,site.y,{...site,floors:1,free:true});if(building)break;}
    assert(building,'throughput fixture needs distinct real exterior walls');building.active=true;building.municipal=false;
    for(const u of building.units)u.ownerId=f.owner.accountId;
  }
  for(let wave=0;wave<8&&f.materials.decorations.length<20;wave++){
    f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});
    const missions=f.materials.missions.filter(m=>m.status==='assigned');assert(missions.length,`a funded crew must find another authorized wall after ${f.materials.decorations.length} installations`);
    const workers=missions.map(m=>pickUp(f,m));
    for(let i=0;i<missions.length;i++)install(f,missions[i],workers[i]);
    f.city.minute=Math.ceil(f.city.minute/15)*15;
  }
  const completed=f.materials.decorations.length;assert(completed>=20);assert(f.city.minute-start<1440);assert.equal(f.city.day,1);
  assert.equal(f.site.inventory.panfletos,stock-completed);assert.equal(f.city.economy.consumed.panfletos,consumed+completed);
  assert(f.materials.missions.every(m=>m.status==='completed'&&m.installationLabor===12&&m.paid===m.unitPrice+m.fee+m.destination.permissionFee));
  assert.equal(totalMoney(f.city),money);
});

test('poster scheduling leaves paper already committed to commercial installers available to their jobs',()=>{
  const f=fixture({availableWorkers:12});f.site.inventory.panfletos=2;
  f.city.gigs.jobs.push({id:700,status:'open',artworkMaterial:{good:'panfletos',quantity:1}});
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.length,1);
});

test('campaign planning skips property geometry scans without funds or stock and shares occupancy across poster slots',()=>{
  const f=fixture({availableWorkers:8});
  const origProperty=f.materials.property.bind(f.materials);
  let propertyCalls=0;
  f.materials.property=(...args)=>{propertyCalls++;return origProperty(...args);};
  // Without stock or party funds, planning must bail out before scanning property walls.
  f.site.inventory.panfletos=0;
  f.city.politics.partyAccount(f.party).balance=100;
  f.materials.plan(f.e);
  assert.equal(propertyCalls,0,'missing stock and budget must skip all property searches');
  assert.equal(f.materials.missions.length,0);
  // With stock and funds across multiple concurrent poster slots, surfaceOccupancyIndex builds once per plan.
  f.site.inventory.panfletos=20;
  f.city.politics.partyAccount(f.party).balance=100000;
  let missionReads=0;
  const citizenCount=f.city.citizens.length;
  for(const c of f.city.citizens){
    const raw=c.graffitiMission??null;
    Object.defineProperty(c,'graffitiMission',{configurable:true,get(){missionReads++;return raw;}});
  }
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});
  assert(f.materials.missions.length>=2,'funded crew must schedule concurrent poster missions');
  assert.equal(missionReads,citizenCount,'concurrent poster slots must reuse a single surfaceOccupancyIndex');
});

test('planPropertyFlags installs authorized window or roof flags with real candidate appearance',()=>{
  const f=fixture(),hq=headquartersAccount(f.city.politics,f.party);
  hq.balance=10000;hq.inventory.bandeiras=5;
  f.site.officeTenantOf=null;
  for(const u of f.site.units){u.tenantId=null;u.occupantId=null;u.hasWindow=true;}
  planPropertyFlags(f.city,f.materials,f.e);
  const installed=f.materials.decorations.filter(d=>['window_flag','roof_flag'].includes(d.kind));
  assert(installed.length>=1,'funded campaign with bandeiras must install at least one property flag');
  assert.equal(installed[0].candidateSkinColor,f.candidate.skinColor);
  assert.equal(installed[0].candidateClothingColor,f.candidate.wardrobe[0].color);
});

test('campaigns hourly does not duplicate material planning right after daily open or quarter-hour dispatch',()=>{
  const f=fixture();
  f.e.startedAt=f.city.minute;
  const planCalls=[];
  const origPlan=f.materials.plan.bind(f.materials);
  f.materials.plan=(e,opts={})=>{planCalls.push({minute:f.city.minute,opts});return origPlan(e,opts);};
  assert.equal(f.city.politics.campaigns.daily(f.e),true);
  assert.equal(planCalls.length,1);
  f.city.politics.campaigns.hourly(f.e);
  assert.equal(planCalls.length,1,'hourly on same minute must not repeat daily plan');
  f.city.minute=9*60;
  f.materials.minute();
  assert.equal(planCalls.at(-1).opts.kind,'poster');
  f.city.minute+=2;
  f.city.politics.campaigns.hourly(f.e);
  assert.deepEqual(planCalls.at(-1).opts,{skipKinds:['poster']});
});
