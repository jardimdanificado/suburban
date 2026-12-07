import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarDescricaoBoato,gerarRelatoCompartilhado} from '../js/gerador_textos_boatos.js';
import {CityRelationships} from '../js/city_relationships.js';

const seeded = initial => {
  let state = initial >>> 0;
  return () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
};

test('false gossip composes compatible conditional claims for the existing social kinds', () => {
  for (const tipo of ['insult','betrayal']) {
    const random = seeded(810), texts = new Set();
    for (let i=0;i<1000;i++) {
      const text = gerarDescricaoBoato({alvo:'Ana da Silva',tipo,random});
      assert(text.includes('Ana da Silva'),text);
      assert.match(text,/teria /u);
      assert.match(text,/boato|versão|comentário|história/iu);
      assert.doesNotMatch(text,/roubou|assassinou|corrupção|culpado|comprovado|testemunha|verbas|elétric/iu);
      if(tipo==='insult') {
        assert.match(text,/ofendido|desrespeitado|insultado|menosprezado|zombado|debochado|caçoado|palavras ofensivas|provocação|comentário cruel/u);
        assert.doesNotMatch(text,/amoros|fidelidade|relacionamento|compromisso|pacto/u);
      } else {
        assert.match(text,/compromisso|fidelidade|exclusividade|relação/u);
        assert.doesNotMatch(text,/insultado|zombado|debochado|ofensivas/u);
      }
      assert.doesNotMatch(text,/undefined|null|\s{2}/u);assert(text.length < 260,text);
      texts.add(text);
    }
    assert(texts.size > (tipo==='insult'?300:190),`${tipo}: ${texts.size}`);
    assert.equal(gerarDescricaoBoato({alvo:'Érica D’Água',tipo,random:seeded(3)}),
      gerarDescricaoBoato({alvo:'Érica D’Água',tipo,random:seeded(3)}));
  }
  assert.throws(()=>gerarDescricaoBoato({alvo:'Ana',tipo:'crime'}),RangeError);
  assert.throws(()=>gerarDescricaoBoato({alvo:''}),TypeError);
  assert.throws(()=>gerarDescricaoBoato({alvo:'Ana',random:false}),TypeError);
});

test('circulation quotes its source verbatim and only describes the supplied reception', () => {
  const description='João da Mata disse: “Não foi isso que eu contei.”';
  for(const acreditou of [true,false]) {
    const random=seeded(23),texts=new Set();
    for(let i=0;i<100;i++) {
      const text=gerarRelatoCompartilhado({falante:'Érica',ouvinte:'Bia',alvo:'João da Mata',descricao:description,acreditou,random});
      assert(text.includes(`“${description}”`),text);
      assert(text.includes('Érica')&&text.includes('Bia')&&text.includes('João da Mata'),text);
      assert.match(text,acreditou?/Bia (?:acreditou|deu crédito|aceitou)/u:/Bia (?:ficou em dúvida|recebeu a história com reserva|não se convenceu)/u);
      assert.doesNotMatch(text,/comprovou|confirmou a culpa|evidência|testemunhou/iu);
      texts.add(text);
    }
    assert.equal(texts.size,12);
  }
  for (const descricao of ['Relato sem pontuação', 'Relato encerrado.', 'Pergunta?', 'Disse: “Um relato.”']) {
    const text = gerarRelatoCompartilhado({falante: 'Érica', ouvinte: 'Bia', alvo: 'João', descricao, random: () => 0});
    assert(text.includes(`“${descricao}”`), text);
    assert.match(text, descricao === 'Relato sem pontuação' ? /”\. Bia/u : /” Bia/u);
  }
});

function fixture({partner = null, evidence = false} = {}) {
  const people = ['Origem','Ouvinte','Pessoa citada','Par da pessoa'].map((name,index)=>({
    id:index+1,parentIds:[],partnerId:null,mood:0,traits:{honesty:1,skepticism:.5},
    entity:{properties:{name},x:0,y:0},socialProfile:{jealousy:.5},
    social:{memories:[],beliefs:[],heardFacts:[]},wardrobe:[],
  }));
  const [speaker,listener,accused] = people;accused.partnerId=partner;
  let draws=0,eventId=20;
  const logs=[],city={initialSeed:41,minute:100,random:()=>{draws++;return .1;},
    society:{citizen:id=>people.find(c=>c.id===id),relationsFor:()=>[{a:speaker.id,b:accused.id}]},
    log:(description,category,ids,details)=>{
      const event={id:eventId++,description,category,ids,...details};logs.push(event);return event;
    }};
  const relationships=new CityRelationships(city);
  relationships.view=()=>({trust:60,affection:0});relationships.shift=()=>{};relationships.updateBond=()=>{};
  if(evidence){
    relationships.facts.set(70,{id:70,kind:'support',truth:true,actorId:accused.id});
    speaker.social.memories.push({factId:70});
  }
  return {city,relationships,speaker,listener,accused,logs,draws:()=>draws};
}

test('fabricated descriptions retain false truth, target identities and evidence without extra simulation draws', () => {
  for(const options of [{partner:null},{partner:4},{partner:4,evidence:true}]) {
    const {relationships,speaker,listener,accused,logs,draws}=fixture(options);
    const fact=relationships.fabricate(speaker,listener,91);
    assert.equal(fact.truth,false);assert.equal(fact.actorId,accused.id);assert.equal(fact.aboutId,accused.id);
    assert.equal(fact.targetId,options.partner||listener.id);assert.equal(fact.creatorId,speaker.id);
    assert.equal(fact.evidenceFactId,options.evidence?70:null);
    assert.equal(fact.kind,!options.evidence&&options.partner?'betrayal':'insult');
    assert.equal(draws(),options.evidence?0:1);
    assert.match(fact.description,/teria /u);assert(Object.isFrozen(fact));
    assert.equal(relationships.facts.get(fact.id),fact);
    assert.equal(logs[0].kind,'rumor-fabricated');assert.equal(logs[0].accusedId,accused.id);
    assert.equal(logs[0].parentEventId,91);assert(logs[0].description.includes(fact.description));
    assert.equal(speaker.social.memories.at(-1).description,fact.description);
    assert.equal(speaker.social.memories.at(-1).truth,false);
  }
});

test('gossip retains source descriptions, belief metadata and two decision draws', () => {
  const {relationships,speaker,listener,accused,logs,draws}=fixture();
  const source=Object.freeze({id:88,kind:'praise',truth:true,actorId:accused.id,targetId:speaker.id,aboutId:accused.id,creatorId:accused.id,minute:90,eventId:301,description:'Pessoa citada elogiou Origem pelo trabalho.'});
  relationships.facts.set(source.id,source);speaker.social.memories=[{factId:source.id}];
  assert.equal(relationships.gossip(speaker,listener,90),true);
  assert.equal(draws(),2,'word choices must not alter topic or belief decisions');
  const belief=listener.social.beliefs[0];assert.equal(belief.description,source.description);
  assert.equal(belief.factId,source.id);assert.equal(belief.eventId,source.eventId);
  assert.equal(belief.sourceId,speaker.id);assert.equal(belief.believes,true);assert.equal(belief.hops,1);
  assert.equal(relationships.facts.get(source.id),source);assert.equal(relationships.rumorsShared,1);
  const log=logs.find(item=>item.kind==='rumor-heard');assert(log.description.includes(source.description));
  assert.equal(log.objectiveTruth,true);assert.equal(log.parentEventId,source.eventId);assert.equal(log.conversationEventId,90);
});
