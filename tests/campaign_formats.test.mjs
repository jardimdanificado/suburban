import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN_FORMATS,campaignFormat,campaignFormatOrDefault,campaignMaterialData} from '../js/city_campaign_formats.js';

test('format lookups preserve legacy physical kinds and reject a mismatched saved format',()=>{
  for(const [kind,id]of Object.entries({poster:'cartazete',pamphlet:'santinho',flag:'bandeira',banner:'faixa',paint:'pintura',window_flag:'bandeira'}))assert.equal(campaignFormatOrDefault(null,kind).id,id);
  assert.equal(campaignFormatOrDefault('cartazete','pamphlet').id,'santinho');
  assert.equal(campaignFormat('invalid'),null);assert.equal(campaignFormat(null),null);
  assert.equal(campaignFormat('folder').width/campaignFormat('folder').height,29.7/21);
  assert.equal(campaignFormat('praguinha').shape,'circle');
});

test('every selected format keeps real nomination digits, slate, promises and portrait without mutating citizens',()=>{
  const person={id:1,entity:{properties:{name:'Ana',render:{color:0x224466,size:1.1}}},bodyHeightCm:180,bodyWeightKg:80,bodyMetricsSeed:42,wardrobe:[{color:'#556677'}],wearingIndex:0},party={id:2,name:'Partido da Cidade',short:'PC',number:42,flag:{background:'#112233',foreground:'#ffffff'}},city={initialSeed:9,politics:{party:id=>id===party.id?party:null},society:{citizen:id=>id===1?person:null}},n={citizenId:1,name:'Ana',partyId:2,partyNumber:42,viceName:'Bia',vicePartyId:2,promises:[{title:'Ampliar moradia',metric:'housed',target:80}],slogan:'Moradia com compromisso'},council={citizenId:3,name:'Caio',partyId:2,candidateNumber:'42123'},e={id:7,candidates:[n],councilCandidates:[council]},before=structuredClone(person);
  for(const f of CAMPAIGN_FORMATS){
    const d=campaignMaterialData(city,e,n,{campaignFormat:f.id});assert.equal(d.campaignFormat,f.id);assert.equal(d.candidateRole,'prefeito');assert.equal(d.candidateNumber,42);assert.equal(d.viceName,'Bia');assert.equal(d.slate[1].candidateNumber,'42123');assert.equal(d.candidateAppearance.bodyHeightCm,180);assert.notEqual(d.promises,n.promises);assert.notEqual(d.flag,party.flag);assert.notEqual(d.candidateAppearance.render,person.entity.properties.render);assert.deepEqual(person,before);
  }
  const d=campaignMaterialData(city,e,council,{campaignFormat:'colinha'});assert.equal(d.candidateRole,'vereador');assert.equal(d.candidateNumber,'42123');assert.equal(d.cargo,'Vereador');
  const second=campaignMaterialData(city,{...e,round:2},n,{campaignFormat:'colinha'});assert.equal(second.slate.length,1);
});
