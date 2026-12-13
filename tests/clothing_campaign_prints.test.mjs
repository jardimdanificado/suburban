import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCampaignShirtPrint} from '../js/city_clothing_campaign_prints.js';
import {manufactureClothes} from '../js/city_clothing.js';
import {campaignPortraitPose} from '../js/city_campaign_pose.js';

function fixture(){
  const flag={background:'#153e43',foreground:'#f2e6bd',colors:['#153e43','#f2e6bd'],emblems:[{skin:'Feature_Flower.png',x:.2,y:.2,w:.6,h:.6}],texts:[]};
  const party={id:8,active:true,name:'Partido da Cidade',short:'PC',number:42,flag};
  const rival={id:9,active:true,name:'Outro Partido',short:'OP',number:17,flag:{...flag,background:'#613d57'}};
  const person=(id,partyId)=>({id,accountId:`citizen:${id}`,bodyHeightCm:178,bodyWeightKg:76,bodyMetricsSeed:91,political:{partyId},wardrobe:[{color:'#226677'}],wearingIndex:0,entity:{destroyed:false,properties:{name:`Pessoa ${id}`,render:{color:0xb37f53,size:1.1}}}});
  const mayor=person(11,party.id),council=person(12,party.id),opponent=person(13,rival.id),leader=person(14,party.id);
  party.leaderId=leader.id;
  const citizens=[mayor,council,opponent,leader],parties=[party,rival];
  const nomination={citizenId:mayor.id,name:'Ana da Praça',partyId:party.id,partyNumber:party.number,candidateNumber:'42',slogan:'Moradia e trabalho',promises:[{title:'Moradias públicas',metric:'publicHomes',target:15}]};
  const councilNomination={citizenId:council.id,name:'João do Bairro',partyId:party.id,partyNumber:party.number,candidateNumber:'42123',promises:[]};
  const election={id:203,status:'campaign',round:1,voteAt:4000,candidates:[nomination,{citizenId:opponent.id,name:'Rival',partyId:rival.id}],councilCandidates:[councilNomination]};
  const city={minute:2000,initialSeed:91,nextGarmentId:0,society:{citizen:id=>citizens.find(c=>c.id===id)||null},politics:{active:election,party:id=>parties.find(p=>p.id===id)||null,eligible:c=>!!c&&!c.ineligible},economy:{goods:{roupas:{price:100}},businesses:[],consumed:{roupas:0},recordGoods(){}}};
  return {city,party,rival,mayor,council,opponent,leader,nomination,councilNomination,election,citizens};
}

test('campaign shirt photographs actual nominees with real numbers and separate front or back placement',()=>{
  const f=fixture(),before=structuredClone(f.citizens);
  const prints=[1,2,3,4].map(serial=>makeCampaignShirtPrint(f.city,f.party,serial));
  assert.deepEqual(prints.map(p=>p.candidateId),[f.mayor.id,f.mayor.id,f.council.id,f.council.id]);
  assert.deepEqual(prints.map(p=>p.photoSide),['front','back','front','back']);
  assert.deepEqual(prints.map(p=>p.layoutId),['foto-retrato-frente','foto-retrato-costas','foto-retrato-frente','foto-retrato-costas']);
  for(const print of prints){
    assert.equal(print.kind,'campaign-photo');assert.equal(print.garmentUV,'panels-v1');assert.equal(print.picture.kind,'candidate');
    const data=print.picture.data;
    assert.equal(data.electionId,f.election.id);assert.equal(data.partyId,f.party.id);assert.equal(data.partyNumber,42);
    assert.equal(data.candidateAppearance.bodyHeightCm,178);assert.equal(data.candidateAppearance.bodyWeightKg,76);assert.equal(data.candidateAppearance.render.color,0xb37f53);
    assert.deepEqual(data.candidatePose,campaignPortraitPose(data));
    assert.equal(data.flag,print.partyFlag);
    assert(Object.isFrozen(print)&&Object.isFrozen(data)&&Object.isFrozen(data.flag.emblems[0]));
  }
  assert.equal(prints[0].candidateName,'Ana da Praça');assert.equal(prints[0].candidateNumber,'42');
  assert.equal(prints[2].candidateNumber,'42123');assert.equal(prints[2].picture.data.candidateRole,'vereador');
  assert.deepEqual(f.citizens,before,'printing never changes the candidate');
});

test('manufactured photograph snapshots survive candidate, nomination, party and election changes',()=>{
  const f=fixture(),print=makeCampaignShirtPrint(f.city,f.party,1),saved=JSON.parse(JSON.stringify(print));
  f.mayor.bodyWeightKg=150;f.mayor.entity.properties.render.color=0xeeeeee;
  f.nomination.name='Nome posterior';f.nomination.promises[0].title='Promessa posterior';
  f.party.flag.background='#000000';f.party.flag.colors[0]='#000000';f.party.flag.emblems[0].skin='Feature_Tree.png';
  f.election.id=999;f.election.candidates=[];
  assert.deepEqual(print,saved);
});

test('campaign portrait selection rejects unavailable, foreign and non-campaign nominations',()=>{
  const scenarios=[
    f=>{f.city.politics.active=null;},
    f=>{f.election.status='voting';},
    f=>{f.election.voteAt=f.city.minute;},
    f=>{f.election.candidates=[];f.election.councilCandidates=[];},
    f=>{f.mayor.dead=true;f.council.entity.destroyed=true;},
    f=>{f.mayor.ineligible=true;f.council.ineligible=true;},
    f=>{f.mayor.political.partyId=f.rival.id;f.council.political.partyId=f.rival.id;},
    f=>{f.city.politics.canRun=()=>false;},
    f=>{f.party.active=false;}
  ];
  for(const mutate of scenarios){const f=fixture();mutate(f);assert.equal(makeCampaignShirtPrint(f.city,f.party,1),null);}
  const f=fixture();f.election.candidates=[];f.election.round=2;
  assert.equal(makeCampaignShirtPrint(f.city,f.party,1),null,'council candidates do not run in the second round');
});

test('same captured content shares cache identity while changed photographs invalidate it',()=>{
  const f=fixture(),first=makeCampaignShirtPrint(f.city,f.party,1),repeat=makeCampaignShirtPrint(f.city,f.party,5);
  assert.equal(first.cacheKey,repeat.cacheKey,'serials are physical IDs, not extra copies of the same texture');
  assert.notEqual(first.artId,repeat.artId);
  assert.notEqual(first.cacheKey,makeCampaignShirtPrint(f.city,f.party,2).cacheKey);
  f.mayor.bodyWeightKg=101;assert.notEqual(first.cacheKey,makeCampaignShirtPrint(f.city,f.party,1).cacheKey);
});

function tailor(party,quantity=4){return {id:35,type:'tailor',accountId:'business:35',entity:{properties:{name:'Confecção da Praça'}},garments:[],workers:[],partyShirtOrders:[{partyId:party.id,piece:'camisa estampada',remaining:quantity}],partyCapOrders:[]};}

test('party orders produce physical photo shirts while legacy orders keep the flag print',()=>{
  const f=fixture(),shop=tailor(f.party);
  manufactureClothes(f.city,shop,4);
  assert.equal(shop.garments.length,4);assert.equal(shop.partyShirtOrders[0].remaining,0);
  assert.equal(new Set(shop.garments.map(g=>g.garmentId)).size,4);
  for(const garment of shop.garments){
    assert.equal(garment.piece,'camisa estampada');assert.equal(garment.reservedPartyId,f.party.id);assert.equal(garment.artPrint.kind,'campaign-photo');
    assert.equal(garment.artPrint.picture.data.electionId,f.election.id);assert.equal(garment.ownerHistory.at(-1).ownerId,shop.accountId);
  }
  const legacy=fixture(),legacyShop=tailor(legacy.party,1);legacy.city.politics.active=null;
  manufactureClothes(legacy.city,legacyShop,1);
  assert.equal(legacyShop.garments[0].artPrint.kind,'flags');assert.equal(legacyShop.garments[0].artPrint.partyFlag,legacy.party.flag);
  const caps=tailor(f.party,0);caps.partyCapOrders=[{partyId:f.party.id,piece:'boné',remaining:1}];
  manufactureClothes(f.city,caps,1);assert.equal(caps.garments[0].piece,'boné');assert.equal(caps.garments[0].artPrint,undefined);
});
