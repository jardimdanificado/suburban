import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WorldNetCoordinator } from '../js/world_net.js?v=world-net-1';

const makeCity = () => {
  const building = overrides => ({
    id: 'b-1', active: true, entity: { destroyed: false }, type: 'bakery',
    door: { x: 5, y: 5 }, workers: [{ wage: 10 }, { wage: 10 }], accountId: 'acc-bakery',
    inventory: {}, incoming: {}, worldIncoming: {}, importIncoming: {}, ...overrides,
  });
  const city = {
    minute: 100,
    buildings: [building({ type: 'market', inventory: { trigo: 40 } }), building({ id: 'b-2', inventory: { trigo: 0 } })],
    citizens: [],
    accounts: new Map([['acc-bakery', { balance: 100000 }], ['treasury', { balance: 0 }]]),
    worldPort: { cityId: 'city-1', door: { x: 8, y: 8 }, berth: { x: 8, y: 9 }, x: 8, y: 8 },
    economy: {
      goods: { trigo: { label: 'Trigo', price: 10 } },
      importDepot: null,
      accepts: () => true,
      retailAssortment: () => [],
    },
    currency: { price: cents => Math.ceil(cents / 100) },
    society: { isAdult: person => person.initialAge >= 18, age: person => person.initialAge, citizen: id => city.citizens.find(person => person.id === id) },
    vehicles: { recipeFor: () => ({ inputs: { trigo: 2 } }), units: new Map() },
    stats: () => ({ units: 10, occupied: 8, vacancies: 12, population: 40, happiness: 60 }),
    worldMigrationHousehold: citizenId => [citizenId],
    citizensById: null,
  };
  return city;
};

const makeCitizen = (overrides = {}) => ({
  id: 7, globalId: 'city-1:7', dead: false, entity: { destroyed: false, properties: { name: 'Zé' } },
  initialAge: 30, happiness: 40, jobId: null, homeUnitId: null, businessIds: [],
  needs: { food: 40, water: 50 }, traits: { ambition: .8, riskTolerance: .4 },
  worldMigrationPending: undefined, partnerId: null, childIds: [], ...overrides,
});

test('coordenador de rede: registro, diretório e rotas derivadas', () => {
  const city = makeCity();
  const coordinator = new WorldNetCoordinator({ cityId: 'city-1', cityGetter: () => ({ city, world: {} }) });
  coordinator.attachCity(city, {}, { preset: 'archipelago' });
  coordinator.setConnected(true, 'ws://test');
  assert.equal(coordinator.minute, 100);
  coordinator.cityOnline({ cityId: 'city-2', name: 'Vila Nova', summary: { population: 50 }, port: { x: 1, y: 1 }, minute: 90 });
  assert.ok(coordinator.routes.has('route:city-1>city-2'));
  assert.ok(coordinator.routes.has('route:city-2>city-1'));
  const vessel = coordinator.vessels.get('vessel:route:city-1>city-2');
  assert.equal(vessel.status, 'idle');
  assert.equal(coordinator.ports.get('city-2:port').cityId, 'city-2');
  coordinator.cityOffline('city-2');
  assert.equal(coordinator.routes.size, 0);
  assert.equal(coordinator.vessels.size, 0);
});

test('welcome builds the directory once and preserves complete legacy state and vessel order',()=>{
  const make=()=>{
    const city=makeCity(),coordinator=new WorldNetCoordinator({cityId:'city-1',cityGetter:()=>({city,world:{}})});
    coordinator.attachCity(city,{},{});coordinator.setConnected(true,'ws://test');
    for(const cityId of ['city-old','city-return','city-kept'])coordinator.cityOnline({cityId,name:cityId,port:{x:1,y:2}});
    coordinator.cityOffline('city-return');
    return coordinator;
  };
  const legacyWelcome=function(welcome){
    for(const city of welcome.cities||[])this.cityOnline(city);
    for(const transfer of welcome.transfers||[])this.transferUpdate(transfer);
    for(const contract of welcome.contracts||[])this.contractUpdate(contract);
    for(const policy of welcome.policies||[])this.policyUpdate(policy);
    if(welcome.self){const own=this.own;if(own){own.online=true;own.summary=own.summary||welcome.self.summary;}}
    this.recompute();
  };
  const snapshot=c=>JSON.parse(JSON.stringify(Object.fromEntries(['cities','routes','ports','vessels','transfers','rawTransfers','contracts','policies'].map(key=>[key,[...c[key]]]))));
  for(const disconnect of [false,true]){
    const actual=make(),expected=make();
    if(disconnect){actual.setConnected(false,null);expected.setConnected(false,null);}
    const welcome={cities:[
      {cityId:'city-new',name:'New',port:{x:3,y:4}},
      {cityId:'city-return',name:'Return',port:{x:5,y:6}},
      {cityId:'city-1'},
      {cityId:'city-new',name:'Updated',port:{x:7,y:8}},
    ],self:{summary:{population:40}},transfers:[
      {id:'cargo',status:'in-transit',originCityId:'city-return',destinationCityId:'city-new'},
      {id:'done',status:'delivered',originCityId:'city-1',destinationCityId:'city-kept'},
    ],contracts:[{id:'contract'}],policies:[{id:'policy'}]};
    let rebuilds=0,syncs=0;const vessels=actual.vessels,recompute=actual.recompute.bind(actual),sync=actual.syncVessels.bind(actual);
    actual.recompute=()=>{rebuilds++;recompute();};actual.syncVessels=()=>{syncs++;sync();};
    actual.adoptWelcome(welcome);legacyWelcome.call(expected,welcome);
    assert.deepEqual(snapshot(actual),snapshot(expected));
    assert.equal(actual.vessels,vessels,'welcome preserves the vessel Map retained by consumers');
    assert.equal(rebuilds,1);assert.equal(syncs,1);
    // A repeated welcome and a self-only welcome retain the same order too.
    for(const repeat of [welcome,{self:{summary:{population:99}},transfers:welcome.transfers}]){
      actual.adoptWelcome(repeat);legacyWelcome.call(expected,repeat);assert.deepEqual(snapshot(actual),snapshot(expected));
    }
  }
});

test('welcome retains route collision behavior for city IDs containing the separator',()=>{
  const actual=new WorldNetCoordinator({cityId:'own',cityGetter:()=>null}),expected=new WorldNetCoordinator({cityId:'own',cityGetter:()=>null});
  const cities=['a','b>c','a>b','c'].map(cityId=>({cityId,name:cityId,port:{x:1,y:2}}));
  let rebuilds=0;const recompute=actual.recompute.bind(actual);actual.recompute=()=>{rebuilds++;recompute();};
  actual.adoptWelcome({cities});for(const city of cities)expected.cityOnline(city);expected.recompute();
  for(const key of ['cities','routes','ports','vessels'])assert.deepEqual([...actual[key]],[...expected[key]]);
  assert.equal(rebuilds,cities.length+1);
});

test('resumos de cidades online atualizam diretório e porto sem reconstruir rotas e navios',()=>{
  const city=makeCity(),coordinator=new WorldNetCoordinator({cityId:'city-1',cityGetter:()=>({city,world:{}})});
  coordinator.attachCity(city,{},{});coordinator.setConnected(true,'ws://test');
  coordinator.cityOnline({cityId:'city-2',name:'Vila Nova',minute:90,port:{x:1,y:1,berth:{x:1,y:2}}});
  coordinator.transferUpdate({id:'cargo',kind:'goods',status:'in-transit',originCityId:'city-1',destinationCityId:'city-2',routeId:'route:city-1>city-2'});
  const routes=coordinator.routes,route=routes.get('route:city-1>city-2'),vessel=coordinator.vessels.get('vessel:route:city-1>city-2');
  const message={cityId:'city-2',name:'Vila Renomeada',minute:120,summary:{population:75},goods:{trigo:{label:'Trigo',price:15}},port:{x:9,y:10,berth:{x:11,y:12}}};
  coordinator.citySummary(message);
  const remote=coordinator.cities.get('city-2');
  assert.equal(remote.metadata.name,message.name);assert.equal(remote.minute,120);
  assert.equal(remote.summary,message.summary);assert.equal(remote.goods,message.goods);assert.equal(remote.port,message.port);
  assert.deepEqual(coordinator.ports.get('city-2:port'),{id:'city-2:port',cityId:'city-2',x:9,y:10,berth:message.port.berth,dockedVesselId:null});
  assert.equal(coordinator.ports.get('city-2:port').berth,message.port.berth,'the berth follows the current directory record');
  assert.equal(coordinator.routes,routes);assert.equal(coordinator.routes.get(route.id),route);
  assert.equal(coordinator.vessels.get(vessel.id),vessel);assert.equal(vessel.transferId,'cargo');assert.equal(vessel.status,'at-sea');
  const expected=structuredClone({routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels]});
  coordinator.recompute();
  assert.deepEqual({routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels]},expected,'incremental summary matches a complete rebuild');
});

test('resumos ainda criam topologia para cidades novas e reconectadas e acompanham transferências',()=>{
  const city=makeCity(),coordinator=new WorldNetCoordinator({cityId:'city-1',cityGetter:()=>({city,world:{}})});
  coordinator.attachCity(city,{},{});coordinator.setConnected(true,'ws://test');
  const expectComplete=()=>{
    const before=structuredClone({routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels]});
    coordinator.recompute();assert.deepEqual({routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels]},before);
  };
  coordinator.citySummary({cityId:'city-2',name:'Nova',minute:100,summary:{population:20},port:{x:2,y:3,berth:{x:2,y:4}}});
  assert.equal(coordinator.routes.size,2);expectComplete();
  const transfer={id:'cargo',kind:'goods',originCityId:'city-1',destinationCityId:'city-2',routeId:'route:city-1>city-2'};
  const vessel=()=>coordinator.vessels.get('vessel:route:city-1>city-2');
  for(const status of ['scheduled','in-transit','delivered']){
    coordinator.transferUpdate({...transfer,status});coordinator.citySummary({cityId:'city-2',minute:130});
    assert.equal(vessel().status,status==='scheduled'?'reserved':status==='in-transit'?'at-sea':'idle');expectComplete();
  }
  coordinator.cityOffline('city-2');assert.equal(coordinator.routes.size,0);
  coordinator.citySummary({cityId:'city-2',name:'Reconectada',minute:150,port:{x:8,y:9,berth:null}});
  assert.equal(coordinator.routes.size,2);assert.equal(coordinator.ports.get('city-2:port').berth,null);expectComplete();
  coordinator.citySummary({cityId:'city-3',name:'Sem porto',minute:151});assert.equal(coordinator.routes.size,6);expectComplete();
  coordinator.citySummary({cityId:'city-3',port:{x:20,y:21,berth:{x:22,y:23}}});
  assert.equal(coordinator.routes.size,6);assert.equal(coordinator.ports.get('city-3:port').x,20);expectComplete();
  coordinator.citySummary({cityId:'city-3',port:null,summary:null,goods:null,minute:NaN});
  assert.equal(coordinator.ports.get('city-3:port').x,20);assert.equal(coordinator.cities.get('city-3').minute,151);expectComplete();
});

test('coordenador de rede: transferências espelhadas e relógio por cidade observada', () => {
  const city = makeCity();
  const coordinator = new WorldNetCoordinator({ cityId: 'city-1', cityGetter: () => ({ city, world: {} }) });
  coordinator.attachCity(city, {}, {});
  coordinator.setConnected(true, 'ws://test');
  coordinator.cityOnline({ cityId: 'city-2', name: 'Vila Nova', summary: {}, port: { x: 1, y: 1 }, minute: 200 });
  coordinator.transferUpdate({ id: 't-1', kind: 'goods', originCityId: 'city-2', destinationCityId: 'city-1', status: 'in-transit', departureMinute: 210, arrivalMinute: 270, routeId: 'route:city-2>city-1', payload: { good: 'trigo', quantity: 10 } });
  assert.equal(coordinator.transfers.get('t-1').arrivalMinute, 270);
  const vessel = coordinator.vessels.get('vessel:route:city-2>city-1');
  assert.equal(vessel.status, 'at-sea');
  // Observando a cidade de origem, a partida acontece no relógio dela.
  coordinator.prepareForRender('city-2');
  let mirror = coordinator.transfers.get('t-1');
  assert.equal(mirror.departureMinute, 210);
  assert.equal(mirror.arrivalMinute, 270);
  // Observando o destino, a chegada usa o relógio local e a partida é derivada.
  coordinator.prepareForRender('city-1');
  mirror = coordinator.transfers.get('t-1');
  assert.equal(mirror.arrivalMinute, 270);
  assert.equal(mirror.departureMinute, 210);
  coordinator.transferUpdate({ id: 't-1', status: 'delivered' });
  assert.equal(coordinator.transfers.size, 0);
  assert.equal(coordinator.vessels.get('vessel:route:city-2>city-1').status, 'idle');
});

test('coordenador de rede: ofertas de excedente e demandas reais', () => {
  const city = makeCity();
  city.buildings[0].incoming = {};
  city.buildings[1].incoming = {};
  const coordinator = new WorldNetCoordinator({ cityId: 'city-1', cityGetter: () => ({ city, world: {} }) });
  coordinator.attachCity(city, {}, {});
  const offers = coordinator.computeOffers();
  assert.equal(offers.length, 1);
  assert.equal(offers[0].good, 'trigo');
  assert.equal(offers[0].quantity, 34); // 40 - reserva de 6
  assert.ok(offers[0].unitPrice >= 1);
  // Uma transferência em andamento reserva o excedente.
  coordinator.transferUpdate({ id: 't-9', kind: 'goods', originCityId: 'city-1', destinationCityId: 'city-2', status: 'scheduled', payload: { good: 'trigo', quantity: 34 } });
  assert.equal(coordinator.computeOffers().length, 0);

  city.buildings[0].inventory.trigo = 0;
  city.buildings[0].incoming.trigo = 0;
  const demand = coordinator.computeDemand();
  assert.ok(demand.some(entry => entry.good === 'trigo' && entry.destinationBuildingId === 'b-2' && entry.quantity > 0));
});

test('coordenador de rede: candidatos de migração pontuam dificuldade local', () => {
  const city = makeCity();
  city.citizens = [makeCitizen()];
  const coordinator = new WorldNetCoordinator({ cityId: 'city-1', cityGetter: () => ({ city, world: {} }) });
  coordinator.attachCity(city, {}, {});
  const destination = { summary: { population: 50, units: 20, occupied: 10, openJobs: 10, averageHappiness: 70 } };
  const choice = coordinator.migrationCandidates(destination);
  assert.equal(choice.citizenId, 7);
  assert.equal(choice.household, false);
  // Cidadão satisfeito e empregado não migra.
  city.citizens = [makeCitizen({ jobId: 'b-1', homeUnitId: 'u-1', happiness: 80, needs: { food: 90, water: 90 } })];
  assert.equal(coordinator.migrationCandidates(destination).citizenId, undefined);
  // Destino sem vagas bloqueia a decisão.
  city.citizens = [makeCitizen()];
  assert.equal(coordinator.migrationCandidates({ summary: { population: 50, units: 20, occupied: 20, openJobs: 0, averageHappiness: 70 } }).citizenId, undefined);
});

test('coordenador de rede: resolveCitizen local e falha elegante para remotos', () => {
  const city = makeCity();
  city.citizens = [makeCitizen()];
  const coordinator = new WorldNetCoordinator({ cityId: 'city-1', cityGetter: () => ({ city, world: {} }) });
  coordinator.attachCity(city, {}, {});
  const person = coordinator.resolveCitizen('city-1:7');
  assert.equal(person.name, 'Zé');
  assert.equal(coordinator.resolveCitizen('city-2:99'), null);
});

test('navios usam apenas transferências ativas e preservam encerramentos para reconciliação', () => {
  const city=makeCity(),coordinator=new WorldNetCoordinator({cityId:'city-1',cityGetter:()=>({city,world:{}})});
  coordinator.attachCity(city,{},{});coordinator.setConnected(true,'ws://test');
  const remote={cityId:'city-2',name:'Vila Nova',minute:200,port:{x:1,y:1}};
  coordinator.cityOnline(remote);
  const transfer=(id,status)=>({id,status,kind:'goods',originCityId:'city-1',destinationCityId:'city-2',routeId:'route:city-1>city-2',departureMinute:101,arrivalMinute:260,payload:{good:'trigo',quantity:10}});
  for(let i=0;i<128;i++)coordinator.transferUpdate(transfer(`old-${i}`,i%2?'cancelled':'delivered'));
  coordinator.transferUpdate(transfer('active','reserving'));
  const vessel=()=>coordinator.vessels.get('vessel:route:city-1>city-2');
  assert.equal(vessel().status,'at-sea');
  coordinator.transferUpdate(transfer('active','scheduled'));assert.equal(vessel().status,'reserved');
  coordinator.transferUpdate(transfer('active','in-transit'));assert.equal(vessel().status,'at-sea');
  coordinator.prepareForRender('city-2');
  assert.equal(coordinator.rawTransfers.get('active').departureMinute,101);
  coordinator.cityOffline('city-2');assert.equal(coordinator.vessels.size,0);
  coordinator.adoptWelcome({cities:[remote],transfers:[transfer('active','in-transit')]});
  assert.equal(vessel().transferId,'active');assert.equal(vessel().status,'at-sea');
  let historicalReads=0;const values=coordinator.rawTransfers.values;
  coordinator.rawTransfers.values=function*(){for(const row of values.call(this)){historicalReads++;yield row;}};
  coordinator.syncVessels();
  assert.equal(vessel().transferId,'active');
  const finished=transfer('active','delivered');coordinator.transferUpdate(finished);coordinator.transferUpdate(finished);
  assert.equal(vessel().status,'idle');assert.equal(vessel().transferId,null);
  assert.equal(coordinator.transfers.size,0);assert.equal(coordinator.rawTransfers.size,129);
  assert.deepEqual(coordinator.rawTransfers.get('active'),finished);
  assert.equal(historicalReads,0,'encerramentos históricos não participam da seleção dos navios');
});
