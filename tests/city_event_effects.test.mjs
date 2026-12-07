import test from 'node:test';
import assert from 'node:assert/strict';
import {CityHistory} from '../js/city_history.js';
import {CityEventEffectTracker} from '../js/city_event_effects.js';

function fixture(){
  const buildings=[
    {id:1,type:'townhall',door:{x:4,y:5}},
    {id:2,type:'market',door:{x:20,y:30}},
    {id:3,type:'theater',door:{x:40,y:50}},
    {id:4,type:'leisure',door:{x:55,y:60}},
    {id:5,type:'library',door:{x:70,y:80}},
    {id:6,type:'hospital',door:{x:90,y:100}},
  ].map(building=>({...building,width:3,depth:3,accountId:`business:${building.id}`,
    entity:{x:building.door.x,y:building.door.y-4,destroyed:false,properties:{name:`Local ${building.id}`}}}));
  const city={minute:120,buildings,citizens:[{id:11,task:'work',action:'Trabalhando',path:[],balance:1000}],
    accounts:new Map(buildings.map(building=>[building.accountId,{name:building.entity.properties.name,balance:5000}])),
    economy:{streetMarkets:[{id:'1:1',x:12,y:13,vendors:[{businessId:2,position:{x:14.5,y:15.5}}]}]},events:[],
    building(id){return this.buildings.find(building=>building.id===id);},
    accountName(id){return this.accounts.get(id)?.name||id;},
    log(message,category='city',citizenIds=[],data={}){
      const event=this.history.record(category,message,data.accounts||[],{...data,category,citizenIds});
      this.events.push(event);return event;
    },
  };
  city.accounts.set('citizen:11',{name:'Ana',balance:1000});
  city.history=new CityHistory(city);
  return city;
}

function sale(city,details={}){
  return city.history.record('sale','Ana comprou uma refeição em Local 2.',
    ['citizen:11','business:2'],{amount:150,meal:'Marmita',quality:2,...details});
}

function leisureVisit(city,buildingId=3,service='leisure'){
  return city.history.record('service',`Ana iniciou atendimento em Local ${buildingId}.`,
    ['citizen:11',`business:${buildingId}`],{buildingId,service,amount:0});
}

function prime(city){
  const tracker=new CityEventEffectTracker();
  assert.deepEqual(tracker.collect(city),{reset:true,cues:[]});
  return tracker;
}

function advance(tracker,city,seconds){
  for(let remaining=seconds;remaining>0;remaining-=.05)tracker.collect(city,Math.min(.05,remaining));
}

function snapshot(city){
  return JSON.stringify(city,(key,value)=>key==='city'&&value===city?undefined:value instanceof Map?[...value]:value);
}

test('opening a city primes existing history without replaying celebrations',()=>{
  const city=fixture();
  sale(city);
  city.log('Obra entregue.','construction',[11],{kind:'project-completed',buildingId:2,projectId:'project:1'});
  const tracker=prime(city);
  assert.deepEqual(tracker.collect(city,.05),{reset:false,cues:[]});
  const event=sale(city);
  const {cues}=tracker.collect(city,.05);
  assert.equal(cues.length,1);
  assert.equal(cues[0].seed,event.id);
});

const triggers=[
  {name:'election result',kind:'fireworks',x:4,y:5,
    record:city=>city.log('Ana venceu a eleição.','government',[11],{kind:'election-completed',electionId:7,winnerId:11,votes:12,turnout:20})},
  {name:'completed construction',kind:'confetti',x:20,y:30,
    record:city=>city.log('Mercado concluído.','construction',[11],{kind:'project-completed',buildingId:2,plotId:8,projectId:'project:4'})},
  {name:'business opening',kind:'streamers',x:20,y:30,
    record:city=>city.log('Ana fundou um mercado.','business',[11],{kind:'business-founded',buildingId:2,type:'market',crop:null})},
  {name:'street market opening',kind:'feast',x:12,y:13,
    record:city=>city.log('Comerciantes abriram a feira.','business',[11],{kind:'street-markets-opened',markets:[{id:'1:1',x:12,y:13,vendorIds:[2]}]})},
  {name:'paid sale',kind:'coins',x:20,y:30,record:sale},
  {name:'theater attendance',kind:'music',x:40,y:50,record:leisureVisit},
];
for(const trigger of triggers)test(`real ${trigger.name} event produces its local effect`,()=>{
  const city=fixture(),tracker=prime(city),event=trigger.record(city),before=snapshot(city);
  const {reset,cues}=tracker.collect(city,.05);
  assert.equal(reset,false);
  assert.equal(cues.length,1);
  assert.deepEqual({kind:cues[0].kind,x:cues[0].x,y:cues[0].y,seed:cues[0].seed},
    {kind:trigger.kind,x:trigger.x,y:trigger.y,seed:event.id});
  assert.equal(typeof cues[0].key,'string');
  assert.equal(snapshot(city),before,'visual tracking must not change simulation or history');
  if(trigger.kind!=='coins'&&trigger.kind!=='music')assert.notEqual(event.kind,event.data.action,
    'CityHistory stores the city.log subtype inside data.action');
  assert.deepEqual(tracker.collect(city,.05).cues,[],'one event must play only once');
});

test('free sales and unrelated payments never produce coins',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city,{amount:0});
  city.history.record('finance','Salário consolidado.',['business:2','citizen:11'],{amount:1200,reason:'Salário'});
  city.history.record('finance','Imposto pago.',['business:2','treasury'],{amount:100,reason:'Imposto empresarial'});
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
});

test('a market stall sale emits at the actual stall rather than its parent shop',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city,{marketId:'1:1',buildingId:2});
  const {cues}=tracker.collect(city,.05);
  assert.equal(cues.length,1);
  assert.deepEqual({x:cues[0].x,y:cues[0].y},{x:14.5,y:15.5});
  assert.notDeepEqual({x:cues[0].x,y:cues[0].y},city.building(2).door);
});

test('a missing stall consumes its sale without redirecting coins to the shop',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city,{marketId:'1:1',buildingId:2});
  city.economy.streetMarkets=[];
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
  city.economy.streetMarkets=[{id:'1:1',vendors:[{businessId:2,position:{x:14.5,y:15.5}}]}];
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
});

test('music comes from cultural leisure venues rather than libraries or medical care',()=>{
  const city=fixture(),tracker=prime(city);
  leisureVisit(city,5,'leisure');
  leisureVisit(city,6,'health');
  leisureVisit(city,3,'health');
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
  leisureVisit(city,4,'social');
  assert.deepEqual(tracker.collect(city,.05).cues.map(cue=>cue.kind),['music']);
});

test('unknown events, empty fairs and demolished venues do not invent celebrations',()=>{
  const city=fixture(),tracker=prime(city);
  city.log('A cidade segue a rotina.','city',[11],{kind:'unrecognized',buildingId:2});
  city.log('Feira sem comerciantes.','business',[],{kind:'street-markets-opened',markets:[{id:'empty',x:1,y:2,vendorIds:[]}]});
  city.log('Prédio inexistente.','business',[11],{kind:'business-founded',buildingId:999});
  city.building(2).entity.destroyed=true;
  sale(city);
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
});

for(const [kind,cooldown,record]of [['coins',2.4,sale],['music',4,leisureVisit]]){
  test(`${kind} reactions deduplicate and resume after their local cooldown`,()=>{
    const city=fixture(),tracker=prime(city);
    record(city);record(city);
    assert.deepEqual(tracker.collect(city).cues.map(cue=>cue.kind),[kind]);
    assert.deepEqual(tracker.collect(city).cues,[]);
    advance(tracker,city,cooldown-.15);
    record(city);
    assert.deepEqual(tracker.collect(city).cues,[],'a new event during the cooldown must be consumed');
    advance(tracker,city,.3);
    record(city);
    assert.deepEqual(tracker.collect(city).cues.map(cue=>cue.kind),[kind]);
    assert.deepEqual(tracker.collect(city).cues,[]);
  });
}

test('cooldowns are local: simultaneous sales at distinct shops both remain visible',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);
  city.history.record('sale','Compra no outro comércio.',['citizen:11','business:4'],{amount:100});
  assert.equal(tracker.collect(city).cues.length,2);
});

test('changing city or history primes the new snapshot without replaying old events',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);assert.equal(tracker.collect(city).cues.length,1);
  const other=fixture();sale(other);
  assert.deepEqual(tracker.collect(other),{reset:true,cues:[]});
  sale(other);assert.equal(tracker.collect(other).cues.length,1);
  other.history=new CityHistory(other);sale(other);
  assert.deepEqual(tracker.collect(other),{reset:true,cues:[]});
  sale(other);assert.equal(tracker.collect(other).cues.length,1);
});

test('rewinding simulation time clears active cooldowns and never replays retained history',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);assert.equal(tracker.collect(city).cues.length,1);
  city.minute--;
  assert.deepEqual(tracker.collect(city),{reset:true,cues:[]});
  assert.deepEqual(tracker.collect(city).cues,[]);
  sale(city);assert.equal(tracker.collect(city).cues.length,1);
});

test('replacing history entries with an older save resets the cursor even at the same minute',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);sale(city);
  assert.equal(tracker.collect(city).cues.length,1);
  city.history.entries.length=1;
  assert.deepEqual(tracker.collect(city),{reset:true,cues:[]});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('events outside the visible world are consumed and do not appear after camera movement',()=>{
  const city=fixture(),tracker=prime(city),checked=[];
  sale(city);
  assert.deepEqual(tracker.collect(city,.05,(x,y)=>{checked.push([x,y]);return false;}).cues,[]);
  assert.deepEqual(checked,[[20,30]]);
  assert.deepEqual(tracker.collect(city,.05,()=>true).cues,[]);
  sale(city);
  assert.equal(tracker.collect(city,.05,()=>true).cues.length,1,'offscreen events must not consume the onscreen cooldown');
});

test('a large backlog examines only the newest 128 events and never queues discarded effects',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);
  for(let i=0;i<128;i++)city.history.record('social','Conversa cotidiana.',['citizen:11']);
  assert.deepEqual(tracker.collect(city).cues,[]);
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('one busy frame emits at most eight local effects and consumes the excess',()=>{
  const city=fixture(),tracker=prime(city);
  city.log('Abertura de feiras.','business',[11],{kind:'street-markets-opened',
    markets:Array.from({length:12},(_,index)=>({id:`1:${index+1}`,x:index*3,y:13,vendorIds:[2]}))});
  assert.equal(tracker.collect(city).cues.length,8);
  assert.deepEqual(tracker.collect(city).cues,[]);
});

for(const trigger of [triggers[0],triggers[1]]){
  test(`the ${trigger.name} celebration stays visible when newer shop sales exceed the frame budget`,()=>{
    const city=fixture(),tracker=prime(city),celebration=trigger.record(city);
    let previousSale;
    for(let index=0;index<12;index++){
      const id=10+index,accountId=`business:${id}`,door={x:100+index*4,y:30};
      city.buildings.push({id,type:'market',accountId,door,width:3,depth:3,
        entity:{x:door.x,y:26,destroyed:false,properties:{name:`Comércio ${id}`}}});
      city.accounts.set(accountId,{name:`Comércio ${id}`,balance:5000});
      previousSale=city.history.record('sale',`Compra em Comércio ${id}.`,['citizen:11',accountId],{amount:150});
    }
    const latestSale=city.history.record('sale','Outra compra em Comércio 21.',
      ['citizen:11','business:21'],{amount:200});
    const {cues}=tracker.collect(city);
    assert.equal(cues.length,8);
    assert(cues.some(cue=>cue.kind===trigger.kind&&cue.seed===celebration.id),
      'a major celebration must retain a slot despite newer routine sales');
    assert.equal(cues.filter(cue=>cue.kind==='coins').length,7);
    assert(cues.some(cue=>cue.seed===latestSale.id),'the newest sale at a shop should represent that location');
    assert(!cues.some(cue=>cue.seed===previousSale.id),'older sales at the same shop must not replay');
    assert.deepEqual(tracker.collect(city).cues,[]);
  });
}

test('routine finance and social events avoid building lookups entirely',()=>{
  const city=fixture(),tracker=prime(city);
  for(let index=0;index<40;index++){
    city.history.record('finance','Pagamento rotineiro.',['business:2','citizen:11'],{amount:100,buildingId:2});
    city.log('Conversa cotidiana.','social',[11],{kind:'conversation',buildingId:2});
  }
  const building=city.building.bind(city);
  let lookups=0;
  city.building=id=>{lookups++;return building(id);};
  assert.deepEqual(tracker.collect(city).cues,[]);
  assert.equal(lookups,0,'unrelated history must be rejected before resolving simulation buildings');
});

test('stale and future events are consumed without playing at the wrong simulation time',()=>{
  const city=fixture(),tracker=prime(city);
  sale(city);
  city.minute+=61;
  assert.deepEqual(tracker.collect(city).cues,[]);
  const future=sale(city);future.minute=city.minute+1;
  assert.deepEqual(tracker.collect(city).cues,[]);
  city.minute++;
  assert.deepEqual(tracker.collect(city).cues,[]);
  sale(city);assert.equal(tracker.collect(city).cues.length,1);
});

test('journal pruning preserves monotonic event tracking without replaying the retained tail',()=>{
  const city=fixture(),tracker=prime(city);
  const first=sale(city);
  tracker.collect(city);
  city.history.pruneBefore(first.id+1);
  city.history.record('social','Conversa cotidiana.',['citizen:11']);
  assert.deepEqual(tracker.collect(city),{reset:false,cues:[]});
  advance(tracker,city,2.6);
  sale(city);assert.equal(tracker.collect(city).cues.length,1);
});
