import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,totalMoney} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {advertisementSurfaces} from '../js/city_advertising_surfaces.js';
import {renderMayorElection} from '../js/city_mayor_play.js';
import {campaignPortraitPose,CAMPAIGN_PORTRAIT_POSES} from '../js/city_campaign_pose.js';

function fixture(){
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
  f.materials.plan(f.e,{candidateId:f.candidate.id,kind:'poster'});assert.equal(f.materials.missions.filter(m=>m.kind==='poster').length,1,'daily quota prevents duplicate contracts');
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
  assert(controls.find(c=>c.label==='Ação de propaganda').options.some(([kind,label])=>kind==='poster'&&label==='Cartaz colado com retrato'));
  const hire=buttons.find(b=>b.label==='CONTRATAR PROPAGANDA');assert(hire);hire.click();
  assert(f.materials.missions.some(m=>m.kind==='poster'&&m.partyId===f.party.id),ui.notice);
});

for(const change of ['owner','surface','reservation','material'])test(`an invalid ${change} prevents poster installation and owner payment`,()=>{
  const f=fixture(),m=plan(f),c=pickUp(f,m),ownerBalance=f.owner.balance,consumed=f.city.economy.consumed.panfletos;
  if(change==='owner')f.site.units[0].ownerId='treasury';
  if(change==='surface')f.site.entity.destroyed=true;
  if(change==='reservation')f.city.gigs.jobs.push({id:800,status:'open',artworkFacadeSupport:m.destination.support});
  if(change==='material')c.campaignInventory.panfletos=0;
  arrive(c,m.destination);for(let i=0;i<12&&m.status==='active';i++){f.city.minute++;f.materials.work(c);}
  assert.equal(m.status,'interrupted');assert.equal(f.owner.balance,ownerBalance);assert.equal(f.city.economy.consumed.panfletos,consumed);assert(!f.materials.decorations.some(d=>d.id===m.id));
});
