import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {confirmMayorReview} from '../js/city_mayor_decisions.js';

const proposal=()=>({metric:'publicHomes',title:'Construir moradias públicas perto do emprego',target:5,higher:true,campaignBaseline:0});

test('election opening and runoff bind new slogans to the program and keep saved identity stable',()=>{
  const city=setup({population:32}),p=city.politics;
  city.municipalIdentity.name='Vila das Águas';
  p.mandates.program=()=>[proposal()];
  p.beginElection();
  const first=p.active;
  assert(first.candidates.length>=2);
  assert.equal(first.sloganGeneratorVersion,1);
  for(const n of first.candidates)assert.match(n.slogan,/moradia|moradias/iu);
  first.candidates[0].slogan='Uma identidade já impressa.';
  first.sloganGeneratorVersion=0;
  const names=first.candidates.map(n=>n.slogan);
  p.organize();
  assert.deepEqual(first.candidates.map(n=>n.slogan),names);
  assert.equal(first.sloganGeneratorVersion,1);
  p.beginRunoff(first,first.candidates.slice(0,2));
  assert.equal(p.active.sloganGeneratorVersion,1);
  for(const n of p.active.candidates)assert.match(n.slogan,/moradia|moradias/iu);
});

test('confirming a changed campaign program updates the slogan and daily planning keeps it stable',()=>{
  const city=setup({population:32}),p=city.politics;
  p.beginElection();
  const n=p.active.candidates[0],pr=proposal();
  city.mayorCampaign={mode:'play',status:'active',partyId:n.partyId,programReview:{key:'test',electionId:p.active.id,originalCandidateId:n.citizenId,candidateId:n.citizenId,viceId:n.viceId,choices:[pr],selected:[pr.metric]}};
  const seedBefore=city.seed;
  assert(confirmMayorReview(city,'program'),city.lastError);
  assert.equal(city.seed,seedBefore,'editing campaign words does not consume electoral randomness');
  assert.match(n.slogan,/moradia|moradias/iu);
  assert.equal(n.promises[0].metric,'publicHomes');
  const current=n.slogan;
  p.campaigns.daily(p.active);
  assert.equal(n.slogan,current,'daily planning does not create a different campaign identity');
});
