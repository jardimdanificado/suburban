import test from 'node:test';
import assert from 'node:assert/strict';
import {INTERESSES_SOCIAIS,gerarAssuntoSocial} from '../js/gerador_assuntos_sociais.js';
import {CitySociety} from '../js/city_society.js';
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sequence=(first,...rest)=>{let i=0;return()=>i++===0?first:rest[(i-2)%rest.length];};

test('the eight saved interests each generate many coherent subjects without invented incidents',()=>{
  assert.deepEqual(INTERESSES_SOCIAIS,['bairro','trabalho','futuro','familia','cidade','musica','comida','cotidiano']);
  for(let interesse=0;interesse<8;interesse++){
    const topics=new Set();
    for(let seed=0;seed<900;seed++){
      const options={interesse,random:seeded(seed*977)},topic=gerarAssuntoSocial(options);
      assert.equal(topic,gerarAssuntoSocial({...options,random:seeded(seed*977)}));
      assert.doesNotMatch(topic,/undefined|NaN|eletric|elétric|\b(?:a a|a o|a os|a as)\b|\s{2}/iu);
      assert.doesNotMatch(topic,/roubou|morreu|comprou|casou|inaugurou|concluiu|foi preso/iu);
      topics.add(topic);
    }
    assert(topics.size>=90,`${INTERESSES_SOCIAIS[interesse]}: ${topics.size}`);
  }
  assert.match(gerarAssuntoSocial({interesse:5,random:()=>0}),/canções/u);
  assert.match(gerarAssuntoSocial({interesse:6,random:()=>0}),/receitas/u);
});

test('both speakers and their shared context can guide the topic without changing stored interests',()=>{
  assert.match(gerarAssuntoSocial({interesse:0,outroInteresse:5,random:sequence(.6,0)}),/canções/u);
  assert.match(gerarAssuntoSocial({interesse:0,outroInteresse:5,contexto:'trabalho',random:sequence(.99,0)}),/ofícios/u);
  assert.match(gerarAssuntoSocial({interesse:0,outroInteresse:5,contexto:'familia',random:sequence(.99,0)}),/família/u);
  for(const value of [0,1,-1,NaN,Infinity])assert(gerarAssuntoSocial({interesse:-9,outroInteresse:100,random:()=>value}));
  assert.throws(()=>gerarAssuntoSocial({random:false}),TypeError);
});

test('the running conversation shares the composed topic across actions and event metadata',()=>{
  const records=[],city={minute:50,random:sequence(.99,0),log(...args){records.push(args);return{id:81};}},society=new CitySociety(city);
  society.canConverse=()=>true;
  const person=(id,name)=>({id,entity:{properties:{name}},personality:Object.freeze({interest:0}),path:[],jobId:17,homeUnitId:null,task:'social'});
  const a=person(1,'Ana'),b=person(2,'Bento'),original=a.personality;
  assert(society.startConversation(a,b,[3]));assert.equal(a.conversation,b.conversation);
  const conversation=a.conversation;assert.match(conversation.topic,/ofícios/u);assert.deepEqual(conversation.witnessIds,[3]);
  assert.equal(conversation.eventId,81);assert.equal(conversation.startedAt,50);assert.equal(conversation.until,54);
  assert(a.action.includes(conversation.topic));assert(b.action.includes(conversation.topic));
  assert.equal(records[0][3].topic,conversation.topic);assert.equal(records[0][3].kind,'conversation');
  assert.equal(a.personality,original);assert.equal(a.personality.interest,0);
});
