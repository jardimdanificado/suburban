import test from 'node:test';
import assert from 'node:assert/strict';
import {artworkNarrative,artworkParticipants,narrativeReception,narrativeSceneType,gerarDescricaoNarrativaArte} from '../js/city_art_narratives.js';
import {setup} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';

test('a historical narrative preserves its source without rewriting the event',()=>{
  const event={id:4,message:'Abertura da praça',minute:123,citizenIds:[1,2],kind:'city'},city={history:{get:id=>id===4?event:null}};
  const narrative=artworkNarrative(city,{mode:'distorted',sourceEventId:4,description:'Outra pessoa inaugurou a praça',participantIds:[3,3]});
  assert.deepEqual(narrative.participantIds,[3]);assert.equal(narrative.source.message,event.message);narrative.source.citizenIds.push(8);assert.deepEqual(event.citizenIds,[1,2]);
  city.history.get=()=>null;assert.deepEqual(artworkNarrative(city,narrative).source,narrative.source);
  assert.equal(artworkNarrative(city,{mode:'faithful',sourceEventId:99}),null);
});

test('selected historical artworks include the event participants and choose scene motifs from the artist-facing story',()=>{
  const participants=artworkParticipants({citizenIds:[2,4,2,7]},4);assert.deepEqual(participants,[2,4,7]);assert.deepEqual(artworkParticipants(null,9),[9]);
  assert.equal(narrativeSceneType({source:{kind:'protest-started',message:'Ato público'},title:'Vozes da praça'}),'protest');
  assert.equal(narrativeSceneType({source:{kind:'city',message:'Inauguração de uma ponte'},title:'A nova travessia'}),'civic');
  assert.equal(narrativeSceneType({source:{kind:'city',message:'Evento municipal'},title:'O resgate heroico',mode:'invented'}),'care');
});

test('invented events never acquire a historical identity and hidden accuracy does not determine belief',()=>{
  const narrative=artworkNarrative({}, {mode:'invented',sourceEventId:20,title:'O resgate que nunca aconteceu',participantIds:[7]});
  assert.equal(narrative.sourceEventId,null);assert.equal(narrative.source,null);
  const observer={traits:{openness:.5},political:{criticalSense:.8},social:{memories:[],beliefs:[]}};
  assert.deepEqual(narrativeReception(observer,{...narrative,mode:'faithful'}),narrativeReception(observer,{...narrative,mode:'distorted'}));
});

test('a reader can contest participants using a personal memory without consulting the real event',()=>{
  const observer={social:{memories:[{kind:'assault',eventId:8,actorId:2,targetId:3}],beliefs:[]}};
  const remembered=narrativeReception(observer,{sourceEventId:8,participantIds:[2,3]}),changed=narrativeReception(observer,{sourceEventId:8,participantIds:[4,3]});
  assert.equal(remembered.contradiction,false);assert.equal(changed.contradiction,true);assert.ok(changed.acceptance<remembered.acceptance);
});

test('art narratives and archived source summaries survive snapshots and deltas',()=>{
  const city=setup({starter:true,population:32}),event=city.log('Uma inauguração pública','city',[city.citizens[0].id]);
  const art=city.justice.createArtwork({kind:'painting',message:'Memória da inauguração',x:4,y:4,narrative:{mode:'faithful',sourceEventId:event.id}});
  const sender=new CityStateGraph(),receiver=new CityStateGraph(),restored=receiver.apply(sender.encode({city}));bindCityState(restored.city);
  const copy=restored.city.justice.art.find(a=>a.id===art.id);assert.deepEqual(copy.narrative,art.narrative);
  art.narrative.description='Uma nova interpretação';bindCityState(receiver.apply(sender.encode({city})).city);assert.equal(copy.narrative.description,'Uma nova interpretação');assert.equal(copy.narrative.source.message,'Uma inauguração pública');
});

test('readers and gossip retain the artistic source without creating criminal evidence',()=>{
  const city=setup({starter:true,population:32}),[subject,speaker,listener]=city.citizens;
  const art=city.justice.createArtwork({kind:'painting',message:'Um resgate inventado',creatorId:speaker.id,subjectId:subject.id,x:4,y:4,narrative:{mode:'invented',title:'O resgate',participantIds:[subject.id]}});
  for(const c of [speaker,listener]){c.entity.x=4;c.entity.y=4;c.indoorLocation=null;c.social.memories=[];c.social.beliefs=[];c.social.heardFacts=[];}
  speaker.traits={...speaker.traits,honesty:1};city.random=()=>0;city.justice.canObserve=()=>true;const cases=city.justice.cases.length;
  city.justice.reactToArt();const memory=speaker.social.memories.find(m=>m.artId===art.id);assert.equal(memory.narrative.title,'O resgate');assert.equal(memory.firsthand,false);assert.equal(art.truth,false);
  assert.equal(city.relationships.gossip(speaker,listener,null),true);const belief=listener.social.beliefs.find(b=>b.artId===art.id);assert.equal(belief.narrative.title,'O resgate');assert.equal(belief.sourceId,speaker.id);assert.equal(city.justice.cases.length,cases);
});

test('art descriptions compose visual motifs from the chosen subject without adding facts',()=>{
 const cases=[
  ['Uma manifestação na praça','protest',/cartaz|cortejo|gesto|estandarte|faixa|roda|palavra|presença/u],
  ['A eleição municipal','election',/voto|debate|gesto|símbolo|urna|escolha|proposta|palavra/u],
  ['A audiência no tribunal','justice',/testemunho|registro|silêncio|olhar|defesa|escuta|palavra|espera/u],
  ['A despedida no funeral','funeral',/retrato|lenço|silêncio|vestígio|flor|ausência|despedida|lembrança/u],
  ['As marcas da enchente','disaster',/abrigo|vestígio|chão|fragmento|marca|ruína|pausa|soleira/u],
  ['O trabalho na oficina','work',/ofício|gesto|instrumento|material|mão|bancada|matéria|jornada/u],
  ['Um reencontro de família','reunion',/abraço|gesto|laço|olhar|roda|presença|companhia|visita/u],
  ['Um conflito na rua','conflict',/gesto|intervalo|limite|olhar|tensão|distância|ruptura|pausa/u],
  ['O atendimento na clínica de saúde','care',/amparo|gesto|repouso|cuidado|mão|escuta|espera|presença/u],
  ['Inauguração da ponte','civic',/espaço|marco|traçado|acesso|praça|passagem|soleira|fachada/u],
  ['Uma festa na vila','celebration',/ritmo|gesto|passo|cortejo|roda|cor|dança|festa/u],
  ['Figuras em um pátio','gathering',/gesto|olhar|intervalo|contorno|presença|roda|pausa|figura/u],
 ];
 for(const [title,type,expected] of cases){
  let seed=431;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),values=new Set();
  for(let i=0;i<300;i++){
   const description=gerarDescricaoNarrativaArte({title},{random});
   assert.match(description,expected,description);
   assert.match(description,/\.$/u);
   assert.doesNotMatch(description,/\d|R\$|culpado|culpada|salvou|roubou|inaugurou|elétric|eletric|undefined|\s{2}/iu,description);
   assert.equal(narrativeSceneType({title,description}),type,description);
   values.add(description);
  }
  assert(values.size>200,`${type}: ${values.size}`);
 }
});

test('only omitted art descriptions are generated; authored and saved text survives normalization',()=>{
 const event={id:51,message:'Inauguração da ponte',minute:123,citizenIds:[1,2],kind:'city'};
 const city={history:{get:()=>event},random:()=>{throw Error('Description must use a private random stream');}};
 const input={mode:'faithful',sourceEventId:51,title:'A nova passagem',participantRoles:[{citizenId:1,role:'witness'}]};
 const first=artworkNarrative(city,input),second=artworkNarrative(city,input);
 assert.equal(first.description,second.description);assert(first.description.length>40);
 assert.deepEqual(first.source,{...event});assert.deepEqual(first.participantIds,[1,2]);
 assert.deepEqual(first.participantRoles,input.participantRoles);assert.equal(first.claimedMinute,123);
 assert.equal(first.title,input.title);assert.equal(first.sourceEventId,51);assert.equal(first.mode,'faithful');
 assert.deepEqual(artworkNarrative(city,first),first);
 for(const description of ['', 'Minha interpretação em palavras.']){
  assert.equal(artworkNarrative(city,{...input,description}).description,description);
 }
 const invented=artworkNarrative({}, {mode:'invented',title:'Uma festa imaginada',sourceEventId:51});
 assert.equal(invented.source,null);assert.equal(invented.sourceEventId,null);assert(invented.description.length>40);
});
