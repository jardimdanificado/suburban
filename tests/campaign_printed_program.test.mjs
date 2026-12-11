import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {campaignMaterialData} from '../js/city_campaign_formats.js';

test('reading campaign paper teaches the printed program after the candidate changes proposals',()=>{
  const city=setup({starter:true,population:24}),p=city.politics,party=p.parties.find(row=>row.active),candidate=city.society.citizen(party.leaderId),reader=city.citizens.find(c=>c.id!==candidate.id&&city.society.isAdult(c)),library=city.publications;
  const original={title:'Construção de moradias públicas',metric:'publicHomes',campaignBaseline:0,target:10,attention:.4},nomination={citizenId:candidate.id,name:candidate.entity.properties.name,partyId:party.id,partyNumber:party.number,promises:[original],endorsementPartyIds:[party.id]},election={id:891,status:'campaign',candidates:[nomination],councilCandidates:[]};
  p.active=election;const doc=library.stock(city.buildings[0],'panfletos');library.move(doc,reader.accountId);
  doc.campaignMaterial=campaignMaterialData(city,election,nomination,{campaignFormat:'santinho'});
  const event=city.history.record('government','Programa impresso: construir moradias públicas.',[candidate.accountId],{electionId:election.id,candidateId:candidate.id,campaignMaterial:doc.campaignMaterial});
  assert(library.write(doc.id,reader.id,{eventId:event.id,type:'propaganda'}));doc.sealed=true;
  nomination.promises=[{title:'Novas clínicas',metric:'clinics',campaignBaseline:0,target:3,attention:.4}];city.random=()=>0;
  assert(library.read(doc.id,reader.id));
  const memory=reader.political.memories.find(row=>row.kind==='campaign-promise'&&row.candidateId===candidate.id);
  assert(memory);assert.equal(memory.promises[0].metric,'publicHomes');assert(memory.description.includes(original.title));
  assert.equal(doc.campaignMaterial.promises[0].metric,'publicHomes');assert.equal(nomination.promises[0].metric,'clinics');
  assert(!library.write(doc.id,reader.id,{text:'Reescrever programa'}),'the printed copy preserves its contents');
});
