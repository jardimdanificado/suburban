import test from 'node:test';
import assert from 'node:assert/strict';
import {bindEntityRegistry} from '../js/city_entity_registry.js';
import {CityStateGraph} from '../js/city_state.js';
import {queueService} from '../js/city_service_queue.js';

const entity=id=>({id,destroyed:false,x:id,y:0,properties:{name:`Entity ${id}`}});
const fixture=entities=>({city:{world:{map:new Uint8Array(4),revision:0},citizens:[],events:[],ledger:[]},entities,nextId:100});

test('worker entities retain independent lifecycles, queue observers and checkpoint identity',()=>{
  const root=fixture([entity(1),entity(2)]),source=new CityStateGraph();
  root.city.person={id:1,task:'food',targetId:1,path:[{x:1,y:0}],entity:root.entities[0]};
  const copy=new CityStateGraph().apply(structuredClone(source.encode(root)),{worker:true});
  const [a,b]=copy.entities,registry=bindEntityRegistry(copy.entities,copy.city),person=copy.city.person;
  assert.equal(person.entity,a);assert.deepEqual(Object.keys(a),Object.keys(root.entities[0]));
  assert.deepEqual(structuredClone(a),root.entities[0]);
  const building={id:1,constructionKind:'open-air',door:{x:1,y:0},serviceQueue:[]};
  copy.city.minute=0;copy.city.society={citizen:()=>person};
  assert.equal(queueService(copy.city,person,building,'food','meal',false),false);
  a.destroyed=true;registry.flush();assert.deepEqual(copy.entities,[b]);
  assert.equal(b.destroyed,false);assert.equal(root.entities[0].destroyed,false);
  a.destroyed=false;registry.flush();assert.deepEqual(copy.entities,[b,a]);
  assert.equal(queueService(copy.city,person,building,'food','meal',true),true);
  a.destroyed=true;registry.flush();assert.deepEqual(copy.entities,[b]);
  a.destroyed=false;registry.flush();delete copy.city.society;
  const restored=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(copy)));
  assert.equal(restored.city.person.entity,restored.entities[1]);
  assert.deepEqual(restored.entities[1],root.entities[0]);
});

test('retirement releases render roots and preserves domain history and shared identity',()=>{
  const plant=entity(1),person=entity(2),vehicle=entity(3),root=fixture([plant,person,vehicle]);
  root.city.case={person,vehicle};root.city.family={person};
  const source=new CityStateGraph(),mirror=new CityStateGraph(),copy=mirror.apply(structuredClone(source.encode(root)));
  const plantId=source.ids.get(plant),personId=source.ids.get(person),copyPerson=copy.city.case.person;
  plant.destroyed=person.destroyed=vehicle.destroyed=true;
  for(let i=0;i<4;i++)mirror.apply(structuredClone(source.encode(root)));
  assert.equal(root.entities.length,0);assert.equal(copy.entities.length,0);
  assert.equal(copy.city.case.person,copyPerson);assert.equal(copy.city.family.person,copyPerson);
  assert.equal(copy.city.case.person.destroyed,true);assert.equal(mirror.objects.has(personId),true);
  assert.equal(source.objects.has(plantId),false);assert.equal(mirror.objects.has(plantId),false);
  const saved=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(root)));
  assert.equal(saved.city.case.person,saved.city.family.person);assert.equal(saved.city.case.vehicle.id,vehicle.id);
  assert.equal(saved.entities.length,0);
});

test('reviving a retired representation rejoins once, including repeated retirement and checkpoints',()=>{
  const a=entity(1),b=entity(2),entities=[a,b],registry=bindEntityRegistry(entities);
  a.destroyed=true;a.destroyed=false;registry.flush();assert.deepEqual(entities,[a,b]);
  a.destroyed=true;registry.flush();assert.deepEqual(entities,[b]);
  a.destroyed=true;registry.flush();a.destroyed=false;a.destroyed=false;registry.flush();
  assert.deepEqual(entities,[b,a]);
  a.destroyed=true;registry.flush();a.destroyed=false;registry.flush();assert.deepEqual(entities,[b,a]);
  const root=fixture(entities);root.city.storedVehicle={entity:a};
  const restored=new CityStateGraph().apply(structuredClone(new CityStateGraph().encode(root)));
  assert.equal(restored.entities[1],restored.city.storedVehicle.entity);
});

test('legacy saves and newly created representations normalize without retaining removal history',()=>{
  const original=entity(1),old=entity(2);old.destroyed=true;
  const entities=[original,old],registry=bindEntityRegistry(entities);
  assert.deepEqual(entities,[original]);
  for(let i=3;i<1003;i++){
    const next=entity(i);entities.push(next);registry.flush();next.destroyed=true;registry.flush();
  }
  assert.deepEqual(entities,[original]);
  old.destroyed=false;registry.flush();assert.deepEqual(entities,[original,old]);
});

test('a new city can reuse the editor array without retaining the previous registration cursor',()=>{
  const entities=[entity(1),entity(2)],firstCity={};bindEntityRegistry(entities,firstCity);
  entities.length=0;const next=entity(3);entities.push(next);
  const registry=bindEntityRegistry(entities,{});registry.flush();next.destroyed=true;registry.flush();
  assert.equal(entities.length,0);
});

test('a mirror with a previously bound registry can resume authority after array replacement',()=>{
  const root=fixture([entity(1),entity(2)]),source=new CityStateGraph(),mirror=new CityStateGraph();
  const copy=mirror.apply(structuredClone(source.encode(root)));bindEntityRegistry(copy.entities,copy.city);
  root.entities[0].destroyed=true;const replacement=entity(3);root.entities.push(replacement);
  mirror.apply(structuredClone(source.encode(root)));
  const revivedRegistry=bindEntityRegistry(copy.entities,copy.city);
  const actual=copy.entities.find(e=>e.id===3);actual.destroyed=true;revivedRegistry.flush();
  assert.deepEqual(copy.entities.map(e=>e.id),[2]);
});

test('independent rendering roots can share lifecycle identity without overwriting observers',()=>{
  const e=entity(1),first=[e],second=[e],a=bindEntityRegistry(first),b=bindEntityRegistry(second);
  e.destroyed=true;a.flush();b.flush();assert.equal(first.length,0);assert.equal(second.length,0);
  e.destroyed=false;a.flush();b.flush();assert.equal(first[0],e);assert.equal(second[0],e);
});

function queuedBeforeRegistration(){
  const person={id:1,task:'food',targetId:1,path:[{x:1,y:0}],entity:entity(1)},
    building={id:1,constructionKind:'open-air',door:{x:1,y:0},serviceQueue:[]},
    city={minute:0,world:{revision:0},society:{citizen:id=>id===person.id?person:null}};
  assert.equal(queueService(city,person,building,'food','meal',false),false);
  assert.equal(building.serviceQueue.length,1);
  assert.equal(typeof Object.getOwnPropertyDescriptor(person.entity,'destroyed').get,'function','The real queue must install its observer before registration');
  const entities=[person.entity],registry=bindEntityRegistry(entities,city);
  return {person,building,city,entities,registry};
}

test('retirement observes destruction while a preexisting service queue owns the entity accessor',()=>{
  const {person,entities,registry}=queuedBeforeRegistration();
  person.entity.destroyed=true;registry.flush();
  assert.equal(person.entity.destroyed,true);
  assert.deepEqual(entities,[],'A queue observer installed first must not retain a retired render root');
  registry.flush();assert.deepEqual(entities,[]);
});

test('retirement takes over observation after the preexisting service queue restores its data descriptor',()=>{
  const {person,building,city,entities,registry}=queuedBeforeRegistration();
  assert.equal(queueService(city,person,building,'food','meal',true),true);
  assert.equal(building.serviceQueue.length,0);assert.equal(person.serviceQueue,null);
  const released=Object.getOwnPropertyDescriptor(person.entity,'destroyed');
  assert.equal(released.get,undefined);assert.equal(released.value,false,'Leaving the queue restores the original live data value');
  registry.flush();
  person.entity.destroyed=true;registry.flush();
  assert.deepEqual(entities,[]);
  person.entity.destroyed=false;registry.flush();
  assert.deepEqual(entities,[person.entity],'A representation revived after the queue exits must rejoin once');
  person.entity.destroyed=false;registry.flush();assert.equal(entities.length,1);
});
