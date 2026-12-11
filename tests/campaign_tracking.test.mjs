import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignCandidates,campaignInstallationActive,campaignTracking} from '../js/city_campaign_tracking.js';
import {setup} from './helpers/city.mjs';
import {planPropertyFlags} from '../js/city_campaign_property.js';
import {headquartersAccount} from '../js/city_party_headquarters.js?v=wardrobe-expansion-1';

const nomination=(citizenId,name)=>({citizenId,name});
const material=(candidateId,electionId=7,extra={})=>({candidateId,electionId,campaignFormat:'santinho',slogan:'Conteúdo impresso',...extra});
const mission=(id,candidateId,extra={})=>({id,candidateId,electionId:7,status:'assigned',startedAt:id,...extra});
const installation=(id,candidateId,extra={})=>({id,candidateId,electionId:7,kind:'poster',installedAt:id,until:200,entity:{destroyed:false,x:id,y:id},...extra});
function fixture(){
  const election={id:7,candidates:[nomination(11,'Prefeita')],councilCandidates:[nomination(22,'Vereador')]};
  const city={minute:100,politics:{campaigns:{materials:{missions:[],decorations:[]},getMaterials(){throw new Error('Tracking must not create campaign state');}}},publications:{documents:new Map()},buildings:[]};
  return {city,election,materials:city.politics.campaigns.materials,documents:city.publications.documents};
}

test('campaign nominations include council candidates once and tolerate incomplete saved elections',()=>{
  const mayor=nomination(11,'Prefeita'),council=nomination(22,'Vereador'),e={candidates:[mayor],councilCandidates:[council,nomination(11,'Duplicada'),{}]};
  assert.deepEqual(campaignCandidates(e),[mayor,council]);assert.equal(campaignCandidates(e)[1],council);assert.deepEqual(campaignCandidates(null),[]);
});

test('tracking separates elections and candidates, includes every installation source and counts actual distribution',()=>{
  const f=fixture();
  f.materials.missions.push(mission(1,11,{status:'completed',completedAt:70,distributedCount:2}),mission(2,22,{status:'active',distributedCount:1}),mission(3,22,{electionId:6,status:'completed',distributedCount:30}),mission(4,22,{status:'interrupted',interruptedAt:90}),mission(5,22,{status:'completed',completedAt:80,distributedCount:2}));
  f.materials.decorations.push(installation(1,22,{kind:'window_flag'}),installation(2,22,{kind:'roof_flag'}),installation(3,22,{kind:'flag',source:'rally'}),installation(4,22,{until:100}),installation(5,22,{entity:{destroyed:true}}),installation(6,11),installation(7,22,{electionId:6}));
  f.documents.set(1,{id:1,good:'panfletos',createdAt:1,ownerAccountId:'citizen:11',campaignMaterial:material(22,7,{printedAt:80})});
  f.documents.set(2,{id:2,good:'panfletos',createdAt:90,ownerAccountId:'citizen:22',campaignMaterial:material(22)});
  f.documents.set(3,{id:3,good:'panfletos',campaignMaterial:material(11)});
  f.documents.set(4,{id:4,good:'panfletos',campaignMaterial:material(22,6)});
  f.documents.set(5,{id:5,good:'jornais',campaignMaterial:material(22),entries:[]});
  const tracked=campaignTracking(f.city,f.election,22);
  assert.deepEqual(tracked.missions.map(m=>m.id),[4,5,2]);assert.deepEqual(tracked.installations.map(d=>d.id),[5,4,3,2,1]);assert.deepEqual(tracked.copies.map(d=>d.id),[2,1]);
  assert.deepEqual(tracked.summary,{activeContracts:1,completedContracts:1,installed:3,producedCopies:2,distributedCopies:3,queuedAds:0,publishedAds:0});
  assert.equal(tracked.copies[1],f.documents.get(1));assert.equal(tracked.copies[1].campaignMaterial.slogan,'Conteúdo impresso');
  assert.equal(campaignTracking(f.city,f.election).summary.distributedCopies,5);
});

test('installed means a surviving physical entity with unexpired validity',()=>{
  assert.equal(campaignInstallationActive({minute:100},installation(1,11)),true);
  for(const extra of [{until:100},{until:99},{entity:null},{entity:{destroyed:true}},{until:null}])assert.equal(campaignInstallationActive({minute:100},installation(1,11,extra)),false);
});

test('newspaper tracking consolidates orders and physical copies without multiplying paid editions',()=>{
  const f=fixture(),queued={id:'queued',electionId:7,candidateId:22,status:'queued',requestedAt:95,campaignMaterial:material(22)},published={id:'printed',electionId:7,candidateId:22,status:'published',publishedAt:70,requestedAt:60,campaignMaterial:material(22,7,{slogan:'Rascunho solicitado'})},cancelled={id:'cancelled',electionId:7,candidateId:22,status:'cancelled',cancelledAt:80},building={id:5,campaignAdOrders:[published,queued,cancelled,{id:'rival',electionId:7,candidateId:11,status:'queued'},{id:'old',electionId:6,candidateId:22,status:'queued'}]};f.city.buildings.push(building);
  const ad={id:31,electionId:7,candidateId:22,type:'propaganda',adOrderId:'printed',paidAmount:1600,writtenAt:70,campaignMaterial:material(22,7,{slogan:'Versão realmente impressa'})},automatic={id:32,electionId:7,candidateId:22,type:'lie',targetId:11,paidAmount:1600,writtenAt:72,text:'Publicidade paga automática'};
  for(const [id,createdAt]of [[1,70],[2,75]])f.documents.set(id,{id,good:'jornais',producerId:5,editionKey:'5:1',createdAt,entries:[{...ad,id:31+id,writtenAt:createdAt},{...automatic,id:41+id,writtenAt:createdAt+1}]});
  f.documents.set(3,{id:3,good:'jornais',producerId:5,editionKey:'5:2',createdAt:85,entries:[{...automatic,id:50,writtenAt:85},{electionId:7,candidateId:22,type:'event',text:'Editorial sem anúncio'},{...automatic,electionId:6},{...automatic,candidateId:11}]});
  const result=campaignTracking(f.city,f.election,22),rows=result.advertisements;
  assert.equal(rows.length,5);assert.equal(result.summary.queuedAds,1);assert.equal(result.summary.publishedAds,3);assert.equal(result.summary.producedCopies,0);
  assert.deepEqual(rows.map(row=>row.key),['order:queued','edition:5:2:22','order:cancelled','edition:5:1:22','order:printed']);
  const printed=rows.find(row=>row.order===published);assert.equal(printed.building,building);assert.deepEqual(printed.documents.map(doc=>doc.id),[2,1]);assert.equal(printed.entry.writtenAt,70);assert.equal(printed.materialData.slogan,'Versão realmente impressa');
  const auto=rows.find(row=>row.key==='edition:5:1:22');assert.equal(auto.order,null);assert.equal(auto.materialData,null);assert.equal(auto.entry.candidateId,22);assert.equal(auto.entry.targetId,11);assert.equal(auto.documents.length,2);
  assert.equal(rows.find(row=>row.order===queued).materialData,queued.campaignMaterial);
});

test('retained newspaper copies survive a removed order and unknown editions are kept distinct',()=>{
  const f=fixture(),entry={electionId:7,candidateId:22,adOrderId:'archived',paidAmount:1600,writtenAt:90,campaignMaterial:material(22,7,{producerId:5})};
  f.city.buildings.push({id:5});f.documents.set(1,{id:1,good:'jornais',createdAt:90,entries:[entry]});
  const automatic={electionId:7,candidateId:22,paidAmount:1600,writtenAt:95};
  f.documents.set(2,{id:2,good:'jornais',createdAt:95,entries:[automatic]});f.documents.set(3,{id:3,good:'jornais',createdAt:96,entries:[automatic]});
  const result=campaignTracking(f.city,f.election,22);assert.equal(result.advertisements.length,3);assert.equal(result.summary.publishedAds,3);const archived=result.advertisements.find(a=>a.key==='order:archived');assert.equal(archived.order,null);assert.equal(archived.building.id,5);assert.equal(archived.materialData,entry.campaignMaterial);
});

test('campaign dossier reads frozen save data and leaves absent systems uninitialized',()=>{
  const f=fixture();f.materials.missions.push(mission(1,22,{distributedCount:1}));f.materials.decorations.push(installation(1,22));f.documents.set(1,{id:1,good:'panfletos',campaignMaterial:material(22)});
  const saved={materials:f.materials,documents:f.documents,election:f.election,buildings:f.city.buildings},before=structuredClone(saved);
  const freeze=value=>{if(!value||typeof value!=='object'||Object.isFrozen(value))return;for(const child of value instanceof Map?value.values():Object.values(value))freeze(child);Object.freeze(value);};freeze(saved);
  const first=campaignTracking(f.city,f.election,22),second=campaignTracking(f.city,f.election,22);assert.deepEqual(first,second);assert.deepEqual(saved,before);
  const campaigns=Object.freeze({getMaterials(){throw new Error('The read-only dossier must not initialize materials');}}),empty={politics:{campaigns}};
  assert.deepEqual(campaignTracking(empty,f.election).summary,{activeContracts:0,completedContracts:0,installed:0,producedCopies:0,distributedCopies:0,queuedAds:0,publishedAds:0});assert.equal(Object.hasOwn(campaigns,'materials'),false);
  assert.deepEqual(campaignTracking({},null).installations,[]);
});

test('new window and roof flags appear in their election dossier immediately with preserved candidate identity',()=>{
  const city=setup({starter:true,funded:true,population:24});city.minute=8*60;city.politics.beginElection();
  const election=city.politics.active,nomination=election.candidates[0],party=city.politics.party(nomination.partyId),candidate=city.society.citizen(nomination.citizenId),site=city.buildings.find(b=>b.type==='builder'),materials=city.politics.campaigns.getMaterials(),hq=headquartersAccount(city.politics,party);
  election.candidates=[nomination];materials.decorations=[];hq.balance=10000;hq.inventory.bandeiras=5;
  for(const building of city.buildings){building.municipal=building!==site;for(const unit of building.units)unit.hasWindow=false;}
  site.officeTenantOf=null;for(const unit of site.units){unit.ownerId=candidate.accountId;unit.tenantId=null;unit.occupantId=null;}
  site.units.find(unit=>unit.z===0&&unit.y===0).hasWindow=true;
  city.random=()=>0;city.politics.campaigns.sample=choices=>choices;
  nomination.slogan='Identidade da instalação';nomination.promises=[{title:'Moradia pública',metric:'publicHomes',target:10}];
  planPropertyFlags(city,materials,election);
  const tracking=campaignTracking(city,election,candidate.id);assert.equal(tracking.installations.length,2,'both property flags must be discoverable before the next simulation minute');assert.equal(tracking.summary.installed,2);assert.deepEqual(new Set(tracking.installations.map(d=>d.kind)),new Set(['roof_flag','window_flag']));
  for(const d of tracking.installations){assert.equal(d.electionId,election.id);assert.equal(d.campaignFormat,'bandeira');assert.equal(d.buildingId,site.id);assert.equal(d.controllerId,candidate.id);assert.equal(d.slogan,'Identidade da instalação');assert.equal(d.candidateAppearance.skinColor,candidate.skinColor);assert.equal(d.candidateClothingColor,candidate.wardrobe?.[candidate.wearingIndex]?.color??null);assert(d.candidatePose);assert.equal(d.entity.properties.campaignDecoration,d);}
  const snapshots=tracking.installations.map(d=>structuredClone({slogan:d.slogan,promises:d.promises,flag:d.flag,appearance:d.candidateAppearance}));
  nomination.slogan='Mudança posterior';nomination.promises[0].title='Programa alterado';party.flag={...party.flag,background:'#123456'};candidate.bodyHeightCm=155;candidate.skinColor=0x9b6c42;
  assert.deepEqual(tracking.installations.map(d=>({slogan:d.slogan,promises:d.promises,flag:d.flag,appearance:d.candidateAppearance})),snapshots);
});
