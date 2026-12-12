import test from 'node:test';
import assert from 'node:assert/strict';
import {CityHistory} from '../js/city_history.js';
import {CityEventEffectTracker,syncCityEventEffects} from '../js/city_event_effects.js';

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
  {name:'completed construction',kind:'construction',x:21.5,y:27.5,
    record:city=>city.log('Mercado concluído.','construction',[11],{kind:'project-completed',buildingId:2,plotId:8,projectId:'project:4'})},
  {name:'business opening',kind:'streamers',x:20,y:30,
    record:city=>city.log('Ana fundou um mercado.','business',[11],{kind:'business-founded',buildingId:2,type:'market',crop:null})},
  {name:'street market opening',kind:'feast',x:14.5,y:15.5,
    record:city=>city.log('Comerciantes abriram a feira.','business',[11],{kind:'street-markets-opened',markets:[{id:'1:1',x:12,y:13,vendorIds:[2]}]})},
  {name:'paid sale',kind:'coins',x:20,y:30,record:sale},
  {name:'theater attendance',kind:'music',x:40,y:50,record:leisureVisit},
];
for(const trigger of triggers)test(`real ${trigger.name} event produces its local effect`,()=>{
  const city=fixture(),tracker=prime(city),event=trigger.record(city),before=snapshot(city);
  const {reset,cues}=tracker.collect(city,.05);
  assert.equal(reset,false);
  assert.equal(cues.length,1+(trigger.extraKinds?.length??0));
  assert.deepEqual(cues.map(effect=>effect.kind),[trigger.kind,...(trigger.extraKinds||[])]);
  assert.deepEqual({kind:cues[0].kind,x:cues[0].x,y:cues[0].y,seed:cues[0].seed},
    {kind:trigger.kind,x:trigger.x,y:trigger.y,seed:event.id});
  assert.equal(typeof cues[0].key,'string');
  assert.equal(snapshot(city),before,'visual tracking must not change simulation or history');
  if(trigger.kind!=='coins'&&trigger.kind!=='music')assert.notEqual(event.kind,event.data.action,
    'CityHistory stores the city.log subtype inside data.action');
  assert.deepEqual(tracker.collect(city,.05).cues,[],'one event must play only once');
});

test('election fireworks use the winning party rather than other parties referenced by the result',()=>{
  const city=fixture(),parties=[{id:1,flag:{background:'#c7665b'}},{id:2,flag:{background:'#668eaf'}}];
  city.politics={party(id){return parties.find(party=>party.id===id);}};
  city.citizens[0].political={partyId:1};
  const tracker=prime(city);
  city.log('Ana venceu a eleição.','government',[11],
    {kind:'election-completed',electionId:7,winnerId:11,partyId:2,partyIds:[1,2]});
  const before=snapshot(city),{cues}=tracker.collect(city,.05);
  assert.equal(cues.length,1);
  assert.equal(cues[0].kind,'fireworks');
  assert.equal(cues[0].color,0x668eaf);
  assert.equal(snapshot(city),before,'resolving party colors must not change simulation or history');
});

test('election fireworks follow different official flag colors, including black',()=>{
  for(const background of ['#c7665b','#649f84','#668EAF','#000000']){
    const city=fixture(),tracker=prime(city);
    city.politics={party(id){return id===2?{flag:{background}}:null;}};
    city.log('Ana venceu a eleição.','government',[11],{kind:'election-completed',winnerId:11,partyId:2});
    assert.equal(tracker.collect(city).cues[0].color,parseInt(background.slice(1),16));
  }
});

test('election fireworks keep the default palette when the winning party or its color is unavailable',()=>{
  for(const party of [null,{}, {flag:{}}, {flag:{background:'#invalid'}}, {flag:{background:''}}]){
    const city=fixture(),tracker=prime(city);
    city.politics={party(){return party;}};
    city.log('Ana venceu a eleição.','government',[11],{kind:'election-completed',winnerId:11,partyId:2});
    const {cues}=tracker.collect(city);
    assert.equal(cues.length,1);
    assert.equal(cues[0].color,undefined);
  }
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
  city.economy.streetMarkets=Array.from({length:12},(_,index)=>({id:`1:${index+1}`,vendors:[{businessId:2,position:{x:index*3,y:13}}]}));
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
    assert.equal(cues.filter(cue=>cue.kind==='coins').length,7-(trigger.extraKinds?.length??0));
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

function expandedFixture(){
  const city=fixture();
  Object.assign(city.building(2),{constructionKind:'open-air',units:[
    {id:'work:2',buildingId:2,x:1,y:1,z:0,roomType:'workspace'},
    {id:'wash:2',buildingId:2,x:2,y:1,z:0,roomType:'laundry'},
    {id:'bath:2',buildingId:2,x:2,y:2,z:0,roomType:'bathroom'},
  ]});
  city.citizens[0].entity={x:30,y:31,destroyed:false};
  city.citizens.push({id:12,entity:{x:32,y:31,destroyed:false},path:[],task:'social'});
  city.accounts.set('citizen:12',{name:'Beto',balance:1000});
  city.society={citizen(id){return city.citizens.find(person=>person.id===id);}};
  city.gigs={jobs:[{id:7,buildingId:2,point:{x:22,y:33},status:'completed'}]};
  city.sanitation={facilities:new Map([[3,{id:3,buildingId:2,unitId:'bath:2',access:'public'}]]),
    jobs:[{id:8,scope:'street',door:{x:5.5,y:9.5},status:'completed'},
      {id:9,facilityId:3,status:'completed'}]};
  city.logistics={shipments:[{id:9,buyer:{id:4,door:{x:24,y:25},entity:{destroyed:false}},
    carrierId:44,status:'delivered',position:{x:90,y:91}}]};
  city.justice={art:[{id:15,creatorId:11,kind:'painting',entity:{x:13,y:14,destroyed:false},scene:{height:1.8}}],
    cases:[{id:1,victimId:12,scene:{buildingId:null},details:{position:{x:31.25,y:31.5}}}]};
  return city;
}

function productionBuilding(city,type){city.building(2).type=type;}

const expandedTriggers=[
  {name:'finished harvest',kind:'harvest',point:[21.5,27.5],
    record:city=>{productionBuilding(city,'farm');return city.log('Colheita pronta.','production',[11],{kind:'harvest',buildingId:2,crop:'milho',quantity:12});}},
  {name:'finished baking batch',kind:'baking',point:[21.5,27.5],
    record:city=>{productionBuilding(city,'bakery');return city.history.record('production','Fornada pronta.',['business:2'],{action:'baking',good:'pao',quantity:4,toBuildingId:2});}},
  {name:'completed shipment',kind:'delivery',point:[24,25],
    record:city=>city.log('Frete entregue.','transport',[11],{kind:'shipment-delivered',shipmentId:9,good:'pedra',quantity:5})},
  {name:'completed repair',kind:'repair',point:[22,33],
    record:city=>city.log('Reparo concluído.','work',[11],{kind:'gig-completed',gigId:7,buildingId:2,service:'repair'})},
  {name:'completed gardening',kind:'gardening',point:[22,33],
    record:city=>city.log('Jardinagem concluída.','work',[11],{kind:'gig-completed',gigId:7,buildingId:2,service:'gardening'})},
  {name:'washed clothes',kind:'laundry',point:[22.5,27.72],
    record:city=>city.log('Roupas lavadas.','economy',[11],{kind:'clothes-laundered',buildingId:2,quantity:3})},
  {name:'completed street cleaning',kind:'cleaning',point:[5.5,9.5],
    record:city=>city.log('Via pública limpa.','sanitation',[11],{kind:'feces-cleaned',jobId:8,scope:'street',buildingId:null})},
  {name:'completed recycling batch',kind:'recycling',point:[21.7,27.7],
    record:city=>{productionBuilding(city,'recycler');return city.history.record('production','Lixo transformado em pedra.',['business:2'],{good:'pedra',quantity:1,waste:8});}},
  {name:'installed artwork',kind:'art',point:[13,14],
    record:city=>city.log('Pintura instalada.','justice',[11],{kind:'art-installed',artId:15,buildingId:2})},
  {name:'published research report',kind:'research',point:[21.5,27.5],
    record:city=>{productionBuilding(city,'research_institute');return city.log('Relatório publicado.','economy',[],{kind:'research-service-completed',studyId:4,buildingId:2});}},
];
for(const trigger of expandedTriggers)test(`real ${trigger.name} produces a local effect without changing simulation`,()=>{
  const city=expandedFixture(),tracker=prime(city),event=trigger.record(city),before=snapshot(city);
  const {cues}=tracker.collect(city,.05);
  assert.equal(cues.length,1);
  assert.equal(cues[0].kind,trigger.kind);
  assert.deepEqual([cues[0].x,cues[0].y],trigger.point);
  assert.equal(cues[0].seed,event.id);
  assert.equal(snapshot(city),before);
  assert.deepEqual(tracker.collect(city,.05).cues,[]);
});

for(const index of [0,1,5,7,9])test(`${expandedTriggers[index].kind} stays at its exposed production source and never falls back to the frontage`,()=>{
  const trigger=expandedTriggers[index],hidden=expandedFixture();
  hidden.building(2).constructionKind='building';
  for(const unit of hidden.building(2).units)unit.z=2;
  const hiddenTracker=prime(hidden);trigger.record(hidden);
  assert.deepEqual(hiddenTracker.collect(hidden,.05,()=>true,()=>null).cues,[]);
  assert.deepEqual(hiddenTracker.collect(hidden,.05,()=>true,(scene,point)=>({...point,height:3.8})).cues,[],
    'exposing a room later must not replay an event consumed while hidden');
  const city=expandedFixture(),building=city.building(2),resolved=[];
  building.constructionKind='building';for(const unit of building.units)unit.z=2;
  const tracker=prime(city);trigger.record(city);const before=snapshot(city);
  const {cues}=tracker.collect(city,.05,()=>true,(scene,point)=>{resolved.push({scene,point});return {...point,height:3.8};});
  assert.equal(cues.length,1);assert.equal(cues[0].height,3.8);
  assert.deepEqual([cues[0].x,cues[0].y],trigger.point);
  assert.equal(resolved[0].scene.floor,2);assert.equal(resolved[0].point.z,3.6);
  assert.notDeepEqual([cues[0].x,cues[0].y],[building.door.x,building.door.y]);
  assert.equal(snapshot(city),before,'resolving visual furniture cannot change the simulation');
});

test('production without a corresponding physical field or machine stays quiet',()=>{
  for(const index of [0,1,5,7,9]){
    const city=expandedFixture(),tracker=prime(city);expandedTriggers[index].record(city);
    city.building(2).units=[];
    assert.deepEqual(tracker.collect(city,.05,()=>true,(scene,point)=>({...point,height:0})).cues,[]);
  }
  const city=expandedFixture(),tracker=prime(city);
  city.building(2).units=city.building(2).units.filter(unit=>unit.roomType!=='laundry');
  expandedTriggers[5].record(city);
  assert.deepEqual(tracker.collect(city).cues,[],'a counter cannot stand in for a washing machine');
});

test('outdoor harvest uses the actual occupied crop cell while upper-floor tenant farms use their own floor',()=>{
  const city=expandedFixture(),building=city.building(2),unit=building.units[0],tracker=prime(city);
  building.units.push({id:'crop:2',buildingId:2,x:2,y:0,z:0,roomType:'workspace',farmWorkerId:11});
  city.citizens[0].workCell={unitId:'crop:2'};
  expandedTriggers[0].record(city);
  assert.deepEqual(tracker.collect(city).cues.map(effect=>[effect.x,effect.y,effect.height]),[[22.5,26.5,0]]);
  const vertical=expandedFixture(),farm=vertical.building(2),floor=farm.units[0];
  Object.assign(farm,{constructionKind:'building',officeTenantOf:1,officeFloor:3});floor.z=3;
  const verticalTracker=prime(vertical);expandedTriggers[0].record(vertical);
  const [effect]=verticalTracker.collect(vertical,.05,()=>true,(scene,point)=>{
    assert.equal(scene.buildingId,farm.id);assert.equal(scene.unitId,floor.id);assert.equal(scene.floor,3);
    return {...point,height:point.z};
  }).cues;
  assert.equal(effect.height,5.4);assert.equal(unit.z,0);
});

test('interior gig repairs and cleaning follow their exposed room and preserve an outdoor job elevation',()=>{
  for(const service of ['repair','cleaning'])for(const exposed of [false,true]){
    const city=expandedFixture(),building=city.building(2),job=city.gigs.jobs[0];
    building.constructionKind='building';building.units[0].z=2;
    Object.assign(job,{scope:'interior',unitId:building.units[0].id,point:{x:21.25,y:27.3,z:3.6}});
    const tracker=prime(city);city.log('Serviço interno concluído.','work',[],{kind:'gig-completed',gigId:7,buildingId:2,service});
    const before=snapshot(city),{cues}=tracker.collect(city,.05,()=>true,(scene,point)=>exposed?{...point,height:4}:null);
    assert.equal(cues.length,exposed?1:0);
    if(exposed)assert.deepEqual([cues[0].x,cues[0].y,cues[0].height],[21.25,27.3,4]);
    assert.equal(snapshot(city),before);
  }
  const city=expandedFixture(),tracker=prime(city);city.gigs.jobs[0].point.z=3.6;
  expandedTriggers[3].record(city);
  assert.equal(tracker.collect(city).cues[0].height,3.6);
});

test('bathroom and indoor feces cleaning resolve their actual unit instead of the street entrance',()=>{
  for(const action of ['cleaning-completed','feces-cleaned'])for(const exposed of [false,true]){
    const city=expandedFixture(),building=city.building(2),unit=building.units.find(unit=>unit.roomType==='bathroom');
    building.constructionKind='building';unit.z=1;
    Object.assign(city.sanitation.jobs[1],{buildingId:2,scope:'building',unitId:unit.id});
    const tracker=prime(city);city.log('Limpeza interna concluída.','sanitation',[11],{kind:action,jobId:9,facilityId:3,buildingId:2});
    const {cues}=tracker.collect(city,.05,()=>true,(scene,point)=>{
      assert.equal(scene.unitId,unit.id);return exposed?{...point,height:2}:null;
    });
    assert.equal(cues.length,exposed?1:0);
    if(exposed)assert.deepEqual([cues[0].x,cues[0].y,cues[0].height],[22.68,28.16,2]);
  }
});

test('market opening uses one real stall and consumes openings whose stalls no longer exist',()=>{
  const city=fixture(),tracker=prime(city);city.economy.streetMarkets[0].vendors.push({businessId:4,position:{x:60,y:60}});
  city.economy.streetMarkets[0].vendors[0].position.z=1.8;
  city.log('Feira aberta.','business',[],{kind:'street-markets-opened',markets:[{id:'1:1',x:12,y:13,vendorIds:[2,4]}]});
  const {cues}=tracker.collect(city);assert.equal(cues.length,1);
  assert.deepEqual([cues[0].x,cues[0].y,cues[0].height,cues[0].sourceHeight],[14.5,15.5,1.8,.85]);
  const missing=fixture(),missingTracker=prime(missing);missing.economy.streetMarkets=[];
  triggers[3].record(missing);assert.deepEqual(missingTracker.collect(missing).cues,[]);
  missing.economy.streetMarkets=city.economy.streetMarkets;
  assert.deepEqual(missingTracker.collect(missing).cues,[]);
});

test('equipment repairs, thrift washing and bathroom cleaning use their native completion events',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.log('Equipamento consertado.','work',[11],{kind:'gig-completed',gigId:7,buildingId:2,service:'equipment-repair'});
  city.log('Peça higienizada.','economy',[11],{kind:'thrift-garment-cleaned',buildingId:2,quantity:1});
  city.log('Banheiro limpo.','sanitation',[11],{kind:'cleaning-completed',facilityId:3,jobId:9});
  assert.deepEqual(new Set(tracker.collect(city).cues.map(effect=>effect.kind)),new Set(['repair','laundry','cleaning']));
});

test('paired service records and completion logs produce one effect per job or study',()=>{
  const city=expandedFixture(),tracker=prime(city);
  for(const [service,kind]of [['gardening','gardening'],['repair','repair']]){
    city.history.record('service','Bico concluído.',['business:2','citizen:11'],
      {kind:'gig-completed',gigId:7,buildingId:2,service});
    city.log('Bico concluído.','work',[11],{kind:'gig-completed',gigId:7,buildingId:2,service});
    assert.equal(tracker.collect(city).cues.filter(effect=>effect.kind===kind).length,1);
  }
  productionBuilding(city,'research_institute');
  city.history.record('service','Pesquisa publicada.',['business:2'],{kind:'research-service-completed',studyId:4,buildingId:2});
  city.log('Pesquisa publicada.','economy',[],{kind:'research-service-completed',studyId:4,buildingId:2});
  assert.equal(tracker.collect(city).cues.length,1);
  city.log('Pesquisa publicada.','economy',[],{kind:'research-service-completed',studyId:4,buildingId:2});
  assert.deepEqual(tracker.collect(city).cues,[],'a later duplicate must remain inside the local cooldown');
});

test('deliveries use the destination and share its cooldown across different shipments',()=>{
  const city=expandedFixture(),tracker=prime(city),first=city.logistics.shipments[0];
  city.logistics.shipments.push({...first,id:10});
  city.log('Entrega.','transport',[],{kind:'shipment-delivered',shipmentId:9});
  city.log('Outra entrega.','transport',[],{kind:'import-delivered',shipmentId:10});
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,1);
  assert.deepEqual([cues[0].x,cues[0].y],[24,25]);
  city.log('Outra entrega.','transport',[],{kind:'import-delivered',shipmentId:10});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('incomplete shipments, demolished artwork and unrelated stone production do not fabricate completion effects',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.logistics.shipments[0].status='in-transit';city.justice.art[0].entity.destroyed=true;
  city.log('Entrega ainda pendente.','transport',[],{kind:'shipment-delivered',shipmentId:9});
  city.log('Arte removida.','justice',[11],{kind:'art-installed',artId:15});
  city.history.record('production','Pedra extraída.',['business:2'],{good:'pedra',quantity:1});
  city.history.record('production','Fornada vazia.',['business:2'],{action:'baking',good:'pao',quantity:0,toBuildingId:2});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('art effects distinguish paint and sculpture and retain a raised outdoor support height',()=>{
  for(const [kind,variant]of [['painting','painting'],['statue','sculpture'],['monument','sculpture'],['vase','sculpture']]){
    const city=expandedFixture(),tracker=prime(city);city.justice.art[0].kind=kind;
    city.log('Arte instalada.','justice',[11],{kind:'art-installed',artId:15});
    const [effect]=tracker.collect(city).cues;
    assert.equal(effect.variant,variant);assert.equal(effect.height,1.8);
  }
  const city=expandedFixture(),tracker=prime(city);city.justice.art[0].scene.buildingId=2;
  city.log('Arte interna instalada.','justice',[11],{kind:'art-installed',artId:15});
  assert.deepEqual(tracker.collect(city).cues,[],'hidden interior art must not splash paint onto the outside ground');
});

function hit(city,details={}){
  return city.log('Golpe atingiu Beto.','justice',[11,12],{kind:'combat-injury',caseId:1,damage:3.75,region:'braço',weapon:'desarmado',...details});
}

test('combat shows actual hit damage at the recorded impact location and preserves successive hits',()=>{
  const city=expandedFixture(),tracker=prime(city);hit(city);hit(city,{damage:2.25});
  city.citizens[1].entity.x=60;
  const before=snapshot(city),{cues}=tracker.collect(city);
  assert.equal(cues.length,4);
  assert.deepEqual(cues.filter(effect=>effect.kind==='damage').map(effect=>effect.amount),[2.25,3.75]);
  assert(cues.every(effect=>effect.x===31.25&&effect.y===31.5));
  assert.equal(snapshot(city),before);assert.deepEqual(tracker.collect(city).cues,[]);
});

test('surrender, fleeing, invalid damage and hidden indoor combat never produce damage numbers',()=>{
  for(const damage of [0,-1,NaN,Infinity,'3']){
    const city=expandedFixture(),tracker=prime(city);hit(city,{damage});assert.deepEqual(tracker.collect(city).cues,[]);
  }
  const city=expandedFixture(),tracker=prime(city);
  city.log('Beto se rendeu.','justice',[11,12],{kind:'combat-surrender',caseId:1});
  city.log('Beto fugiu.','justice',[11,12],{kind:'combat-flee-started',caseId:1});
  assert.deepEqual(tracker.collect(city).cues.map(effect=>effect.kind),['fright']);
  city.justice.cases[0].scene.buildingId=2;hit(city);assert.deepEqual(tracker.collect(city).cues,[]);
});

test('combat damage has priority over newer commerce without exceeding the frame budget',()=>{
  const city=expandedFixture(),tracker=prime(city);hit(city);
  city.economy.streetMarkets=Array.from({length:12},(_,id)=>({id,vendors:[{businessId:2,position:{x:id*3,y:20}}]}));
  city.log('Várias feiras.','business',[],{kind:'street-markets-opened',markets:
    Array.from({length:12},(_,id)=>({id,x:id*3,y:20,vendorIds:[2]}))});
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,8);assert.deepEqual(cues.slice(0,2).map(effect=>effect.kind),['damage','combat']);
});

test('friendship upgrades deduplicate both directions and ignore weaker or hostile bonds',()=>{
  const city=expandedFixture(),tracker=prime(city);
  for(const [observerId,targetId]of [[11,12],[12,11]])city.log('Nova amizade.','relationship',[observerId,targetId],
    {kind:'personal-bond-changed',observerId,targetId,previous:'known',status:'friend'});
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,1);assert.equal(cues[0].kind,'friendship');assert.deepEqual([cues[0].x,cues[0].y],[31,31]);
  advance(tracker,city,6.1);
  for(const status of ['known','enemy','estranged'])city.log('Vínculo mudou.','relationship',[11,12],
    {kind:'personal-bond-changed',observerId:11,targetId:12,previous:'friend',status});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('love follows reciprocal flirting or acceptance while rejection and breakup remain quiet',()=>{
  for(const kind of ['flirt','partnership','proposal']){
    const city=expandedFixture(),tracker=prime(city);
    city.log('Interesse recíproco.','relationship',[11,12],{kind,actorId:11,targetId:12,accepted:true});
    assert.deepEqual(tracker.collect(city).cues.map(effect=>effect.kind),['love']);
  }
  const city=expandedFixture(),tracker=prime(city);
  for(const kind of ['proposal','rejection','breakup'])city.log('Sem aproximação.','relationship',[11,12],{kind,actorId:11,targetId:12,accepted:false});
  assert.deepEqual(tracker.collect(city).cues,[]);
  city.log('Pedido aceito.','relationship',[11,12],{kind:'proposal',actorId:11,targetId:12,accepted:true});
  city.log('Relacionamento iniciado.','relationship',[11,12],{kind:'partnership',actorId:11,targetId:12});
  assert.equal(tracker.collect(city).cues.length,1,'accepted proposal and resulting partnership share one local reaction');
});

test('social reactions require two nearby people outside instead of inventing a remote meeting',()=>{
  for(const change of [city=>{city.citizens[1].entity.x=90;},city=>{city.citizens[1].indoorLocation={buildingId:2};},city=>{city.citizens[1].entity.destroyed=true;}]){
    const city=expandedFixture(),tracker=prime(city);change(city);
    city.log('Elogio.','social',[11,12],{kind:'praise',actorId:11,targetId:12});
    city.log('Paquera.','relationship',[11,12],{kind:'flirt',actorId:11,targetId:12});
    assert.deepEqual(tracker.collect(city).cues,[]);
  }
});

test('outdoor feces incidents use their tile while toilet use stays at its actual facility',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.log('Usou banheiro.','sanitation',[11],{kind:'toilet-use',facilityId:3});
  const toilet=tracker.collect(city).cues;
  assert.equal(toilet.length,1);assert.equal(toilet[0].kind,'poop');assert.deepEqual([toilet[0].x,toilet[0].y],[22.68,28.16]);
  city.log('Mesmo banheiro.','sanitation',[12],{kind:'toilet-use',facilityId:3});
  assert.deepEqual(tracker.collect(city).cues,[]);
  city.log('Incidente interno.','sanitation',[11],{kind:'feces-incident',scope:'building',buildingId:2,x:8.5,y:9.5});
  assert.deepEqual(tracker.collect(city).cues,[]);
  city.log('Incidente na rua.','sanitation',[11],{kind:'feces-incident',scope:'street',buildingId:null,x:8.5,y:9.5});
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,1);assert.equal(cues[0].kind,'poop');assert.deepEqual([cues[0].x,cues[0].y],[8.5,9.5]);
});

test('first harvest has one bonus even if the first event happens offscreen',()=>{
  const city=expandedFixture(),tracker=prime(city),harvest=expandedTriggers[0].record;
  harvest(city);assert.equal(tracker.collect(city).cues[0].milestone,true);
  advance(tracker,city,5.1);harvest(city);assert.equal(tracker.collect(city).cues[0].milestone,undefined);
  const other=expandedFixture(),otherTracker=prime(other);harvest(other);
  assert.deepEqual(otherTracker.collect(other,.05,()=>false).cues,[]);
  harvest(other);assert.equal(otherTracker.collect(other).cues[0].milestone,undefined);
});

test('first delivery belongs to the transport company and first artwork belongs to its creator',()=>{
  const city=expandedFixture(),tracker=prime(city),delivery=expandedTriggers[2].record,art=expandedTriggers[8].record;
  delivery(city);art(city);assert(tracker.collect(city).cues.every(effect=>effect.milestone===true));
  advance(tracker,city,5.1);delivery(city);art(city);assert(tracker.collect(city).cues.every(effect=>effect.milestone===undefined));
  advance(tracker,city,5.1);city.logistics.shipments[0].carrierId=55;city.justice.art[0].creatorId=12;
  delivery(city);art(city);assert(tracker.collect(city).cues.every(effect=>effect.milestone===true));
});

test('loading existing achievements primes their firsts without celebrating again',()=>{
  const city=expandedFixture();expandedTriggers[0].record(city);expandedTriggers[2].record(city);expandedTriggers[8].record(city);
  const tracker=prime(city);expandedTriggers[0].record(city);expandedTriggers[2].record(city);expandedTriggers[8].record(city);
  const {cues}=tracker.collect(city);assert.equal(cues.length,3);assert(cues.every(effect=>!effect.milestone));
});

test('pruned, missing or skipped journal entries cannot turn later achievements into false firsts',()=>{
  const harvest=expandedTriggers[0].record;
  for(const prepare of [
    city=>{harvest(city);city.history.pruneBefore(2);},city=>{city.history.nextId=8;},
    city=>{city.log('Arte antiga sem objeto retido.','justice',[11],{kind:'art-installed',artId:999});},
  ]){
    const city=expandedFixture();prepare(city);const tracker=prime(city);harvest(city);
    assert.equal(tracker.collect(city).cues[0].milestone,undefined);
  }
  const city=expandedFixture(),tracker=prime(city);harvest(city);city.history.pruneBefore(2);harvest(city);
  assert.equal(tracker.collect(city).cues[0].milestone,undefined,'a gap introduced after priming also invalidates first-achievement proof');
  const busy=expandedFixture(),busyTracker=prime(busy);
  for(let i=0;i<129;i++)busy.history.record('social','Conversa.',[]);
  harvest(busy);assert.equal(busyTracker.collect(busy).cues[0].milestone,undefined);
});

function streetSleeper(person){
  Object.assign(person,{task:'energy',targetId:null,homeUnitId:null,path:[],indoorLocation:null,
    sleep:{active:true},homelessSleepSpot:{x:person.entity.x,y:person.entity.y}});
  return person;
}

test('street sleepers emit sparse Zs at their body and wake immediately without changing sleep state',()=>{
  const city=expandedFixture(),tracker=prime(city),person=streetSleeper(city.citizens[0]),before=snapshot(city);
  const first=tracker.collectSleep(city,.05);
  assert.equal(first.cues.length,1);assert.equal(first.cues[0].kind,'sleep');assert.equal(first.cues[0].citizenId,11);
  assert.deepEqual([first.cues[0].x,first.cues[0].y],[30,31]);assert.equal(snapshot(city),before);
  assert.equal(tracker.collectSleep(city,.05).cues.length,0);
  person.sleep.active=false;assert.deepEqual([...tracker.collectSleep(city,0).activeIds],[],'waking clears existing Zs even on a paused frame');
});

test('walking, indoor and housed people never receive street-sleep Zs',()=>{
  for(const change of [person=>{person.path=[{x:40,y:31}];},person=>{person.indoorLocation={buildingId:2};},person=>{person.homeUnitId=7;},person=>{person.targetId=2;},person=>{person.sleep.active=false;},person=>{person.entity.destroyed=true;}]){
    const city=expandedFixture(),tracker=prime(city),person=streetSleeper(city.citizens[0]);change(person);
    assert.deepEqual(tracker.collectSleep(city,.05).cues,[]);
  }
});

test('sleep scan is bounded and live slots rotate instead of starving every other sleeper',()=>{
  const city=expandedFixture();let visited=0;
  city.citizens=Array.from({length:1000},(_,index)=>streetSleeper({id:index+100,
    entity:{x:index,y:20,destroyed:false},get sleep(){visited++;return {active:true};},set sleep(value){}}));
  delete city.society;
  const tracker=prime(city),first=tracker.collectSleep(city,.1);
  assert.equal(first.cues.length,2);assert(visited<=128);
  const ids=new Set(first.cues.map(effect=>effect.citizenId));
  for(let i=0;i<45;i++)for(const effect of tracker.collectSleep(city,.1).cues)ids.add(effect.citizenId);
  assert(ids.size>4,'sleepers beyond the first four must eventually receive a sparse cue');assert(tracker.sleepers.size<=4);
});

test('paused sync consumes new events without spawning or replaying them on resume',()=>{
  const city=expandedFixture(),tracker=prime(city),emitted=[],updates=[],camera={};
  const field={emit(effect){emitted.push(effect);},update(dt,actualCamera){updates.push([dt,actualCamera]);},clearSleepEffects(){},clear(){}};
  const world={width:128,height:128,getTile(){return 0;}},renderer={camera,cityEventEffects:{tracker,field,world}};
  expandedTriggers[0].record(city);streetSleeper(city.citizens[0]);
  syncCityEventEffects(renderer,{},city,world,0);
  assert.equal(emitted.length,0);assert.deepEqual(updates.at(-1),[0,camera]);
  city.citizens[0].sleep.active=false;syncCityEventEffects(renderer,{},city,world,.05);
  assert.equal(emitted.length,0,'events seen during pause must not replay later');
  expandedTriggers[1].record(city);syncCityEventEffects(renderer,{},city,world,.05);
  assert.equal(emitted.length,1);assert.equal(emitted[0].kind,'baking');assert(Number.isFinite(emitted[0].y));assert.equal(emitted[0].z,27.5);
});

test('raised combat and social reactions retain their outdoor bridge elevation',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.citizens[0].skybridgeZ=3.6;city.citizens[1].skybridgeZ=3.6;
  city.justice.cases[0].scene.height=3.6;
  hit(city);city.log('Elogio na passarela.','social',[11,12],{kind:'praise',actorId:11,targetId:12});
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,3);assert(cues.every(effect=>effect.height===3.6));
  advance(tracker,city,6.1);city.citizens[1].skybridgeZ=0;
  city.log('Pessoas em andares distintos.','social',[11,12],{kind:'praise',actorId:11,targetId:12});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('private toilet visits do not project stink onto the building frontage',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.citizens[0].indoorLocation={buildingId:2};city.sanitation.facilities.get(3).access='private';
  city.log('Banheiro residencial.','sanitation',[11],{kind:'toilet-use',facilityId:3});
  assert.deepEqual(tracker.collect(city).cues,[]);
});

test('visual lookup never calls simulation cache-building accessors',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.society.citizen=()=>{throw new Error('visual lookup must not mutate citizen cache');};
  city.justice.caseRecord=()=>{throw new Error('visual lookup must not mutate case cache');};
  hit(city);city.log('Elogio.','social',[11,12],{kind:'praise',actorId:11,targetId:12});
  assert.equal(tracker.collect(city).cues.length,3);
});

test('a first achievement keeps its bonus when another completion at the same location follows in one frame',()=>{
  const city=expandedFixture(),tracker=prime(city),first=expandedTriggers[0].record(city);
  expandedTriggers[0].record(city);
  const {cues}=tracker.collect(city);
  assert.equal(cues.length,1);assert.equal(cues[0].milestone,true);assert.equal(cues[0].seed,first.id);
});

test('exposed indoor combat and social reactions use the visible floor while concealed rooms stay quiet',()=>{
  const city=expandedFixture(),tracker=prime(city);
  for(const [index,person]of city.citizens.entries())person.indoorLocation={buildingId:2,unitId:50,floor:2,position:{x:30+index,y:32,z:3.6}};
  city.justice.cases[0].scene={buildingId:2,unitId:50,floor:2};
  city.justice.cases[0].position={x:31,y:32};
  const resolve=(scene,point)=>scene.unitId===50&&point?{x:point.x,y:point.y,height:3.8}:null;
  hit(city);city.log('Paquera na varanda.','relationship',[11,12],{kind:'flirt',actorId:11,targetId:12});
  const before=snapshot(city),{cues}=tracker.collect(city,.05,()=>true,resolve);
  assert.equal(cues.length,3);assert(cues.every(effect=>effect.height===3.8));
  assert.deepEqual(cues.filter(effect=>effect.kind==='damage').map(effect=>[effect.x,effect.y]),[[31,32]]);
  assert.equal(snapshot(city),before);
  advance(tracker,city,6.1);hit(city);city.log('Paquera interna.','relationship',[11,12],{kind:'flirt',actorId:11,targetId:12});
  assert.deepEqual(tracker.collect(city,.05,()=>true,()=>null).cues,[]);
});

test('visible private toilet and indoor artwork effects stay at their actual exposed position and height',()=>{
  const city=expandedFixture(),tracker=prime(city);
  city.citizens[0].indoorLocation={buildingId:2,unitId:50,position:{x:25,y:26,z:1.8}};
  city.sanitation.facilities.get(3).access='private';
  city.justice.art[0].scene={buildingId:2,unitId:50,floor:1};
  city.log('Banheiro visível.','sanitation',[11],{kind:'toilet-use',facilityId:3});
  expandedTriggers[8].record(city);
  const {cues}=tracker.collect(city,.05,()=>true,(scene,point)=>({...point,height:2}));
  assert.equal(cues.length,2);assert(cues.every(effect=>effect.height===2));
  const poop=cues.find(effect=>effect.kind==='poop');assert.deepEqual([poop.x,poop.y],[25,26]);
});

test('first-person damage lettering receives the active perspective camera',()=>{
  const city=expandedFixture(),tracker=prime(city),camera={},fpCamera={},updates=[];
  const world={width:128,height:128,getTile(){return 0;}};
  const field={emit(){},update(dt,activeCamera){updates.push(activeCamera);},clearSleepEffects(){},clear(){}};
  const renderer={camera,fpCamera,isPerspectiveActive(){return true;},cityEventEffects:{tracker,field,world}};
  hit(city);syncCityEventEffects(renderer,{},city,world,.05);
  assert.equal(updates.at(-1),fpCamera);
});

test('rooftop artwork retains its exposed terrace and exact support elevation',()=>{
  const city=expandedFixture(),tracker=prime(city),piece=city.justice.art[0];
  piece.scene={buildingId:2,unitId:null,floor:2,height:0};
  piece.support={kind:'roof-terrace',position:{x:21,y:29,z:3.6}};
  expandedTriggers[8].record(city);
  const {cues}=tracker.collect(city,.05,()=>true,(location,point)=>{
    assert.equal(location.roomType,'roof_terrace');assert.equal(point.z,3.6);
    return {...point,height:point.z};
  });
  assert.equal(cues.length,1);assert.deepEqual([cues[0].x,cues[0].y,cues[0].height],[21,29,3.6]);
});

test('renderer forwards observed mechanical failures once and clears observations on history reset',()=>{
  const city=expandedFixture(),tracker=prime(city),emitted=[];
  const world={width:128,height:128,getTile(){return 0;}};
  const vehicle={id:19,x:8,y:9,active:true,condition:16,angle:Math.PI/2,entity:{destroyed:false}};
  city.world=world;city.vehicles={units:new Map([[19,vehicle]])};
  const field={emit(effect){emitted.push(effect);},update(){},clearSleepEffects(){},clear(){}};
  const renderer={camera:{},cityEventEffects:{tracker,field,world}};
  syncCityEventEffects(renderer,{},city,world,.05);
  vehicle.condition=15;syncCityEventEffects(renderer,{},city,world,.05);
  assert.equal(emitted.length,1);assert.equal(emitted[0].kind,'breakdown');assert.equal(emitted[0].motorized,false);
  assert.equal(emitted[0].x,8);assert.equal(emitted[0].z,9);assert(Number.isFinite(emitted[0].y));
  assert(Math.abs(emitted[0].direction.x-1)<1e-8);
  syncCityEventEffects(renderer,{},city,world,.05);assert.equal(emitted.length,1);
  city.history=new CityHistory(city);vehicle.condition=12;
  syncCityEventEffects(renderer,{},city,world,.05);assert.equal(emitted.length,1,'loading cannot replay an old breakdown');
});

test('journal cues and observations share the eight-cue renderer budget without deferred replay',()=>{
  const city=expandedFixture(),tracker=prime(city),emitted=[];
  const world={width:128,height:128,getTile(){return 0;}};
  const vehicle={id:19,x:8,y:9,active:true,condition:16,entity:{destroyed:false}};
  city.world=world;city.vehicles={units:new Map([[19,vehicle]])};
  const field={emit(effect){emitted.push(effect);},update(){},clearSleepEffects(){},clear(){}};
  const renderer={camera:{},cityEventEffects:{tracker,field,world}};
  syncCityEventEffects(renderer,{},city,world,.05);
  city.economy.streetMarkets=Array.from({length:8},(_,id)=>({id,vendors:[{businessId:2,position:{x:id*3,y:20}}]}));
  city.log('Feiras abertas.','business',[],{kind:'street-markets-opened',markets:
    Array.from({length:8},(_,id)=>({id,x:id*3,y:20,vendorIds:[2]}))});
  vehicle.condition=15;syncCityEventEffects(renderer,{},city,world,.05);
  assert.equal(emitted.length,8);assert(emitted.every(effect=>effect.kind==='feast'));
  syncCityEventEffects(renderer,{},city,world,.05);assert.equal(emitted.length,8,'discarded transitions stay consumed');
});

test('a recorded blocked stop and its observed transition share one local cooldown',()=>{
  const city=expandedFixture(),tracker=prime(city),emitted=[],driver=city.citizens[0];
  const world={width:128,height:128,getTile(x,y){return x===5&&y===4?2:0;}};
  const vehicle={id:19,x:4.5,y:4.5,active:true,condition:100,driverId:driver.id,entity:{destroyed:false}};
  city.world=world;city.vehicles={units:new Map([[19,vehicle]])};city.walkable=(x,y)=>world.getTile(x,y)!==2;
  driver.path=[{x:5.5,y:4.5}];driver.ridingVehicleId=19;
  const field={emit(effect){emitted.push(effect);},update(){},clearSleepEffects(){},clear(){}};
  const renderer={camera:{},cityEventEffects:{tracker,field,world}};
  syncCityEventEffects(renderer,{},city,world,.05);
  driver.path=[];driver.ridingVehicleId=null;vehicle.driverId=null;
  city.log('Rota bloqueada.','city',[driver.id],{kind:'hard-braking',vehicleId:19,position:{x:4.5,y:4.5}});
  syncCityEventEffects(renderer,{},city,world,.05);
  assert.deepEqual(emitted.map(effect=>effect.kind),['braking']);
  syncCityEventEffects(renderer,{},city,world,.05);assert.equal(emitted.length,1);
});
