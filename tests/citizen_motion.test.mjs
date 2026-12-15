import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_NEED_FIELDS,packCitizenMotion,applyCitizenNeeds} from '../js/citizen_motion.js';
import {CITY_NEED_FIELDS as graphFields} from '../js/city_state.js';

// Reference layouts from the worker's three independent packing passes.
function reference(citizens){
  const positions=new Float64Array(citizens.length*4),inside=new Float64Array(citizens.length*4),needs=new Float64Array(citizens.length*12);
  for(let i=0;i<citizens.length;i++){
    const c=citizens[i],at=i*4;
    positions[at]=c.id;positions[at+1]=c.entity.x;positions[at+2]=c.entity.y;positions[at+3]=c.path?.length||c.indoorLocation?.path?.length?1:0;
  }
  for(let i=0;i<citizens.length;i++){
    const c=citizens[i],location=c.indoorLocation,climb=!location&&c.climbing?.z>0,bridge=!location&&c.skybridgeZ>0,at=i*4;
    inside[at]=c.id;inside[at+1]=climb?c.climbing.x:bridge?c.entity.x:location?.position?.x??NaN;
    inside[at+2]=climb?c.climbing.y:bridge?c.entity.y:location?.position?.y??NaN;
    inside[at+3]=climb?c.climbing.z:bridge?c.skybridgeZ:location?.position?.z??NaN;
  }
  for(let i=0;i<citizens.length;i++){
    const c=citizens[i],at=i*12;
    for(let j=0;j<CITY_NEED_FIELDS.length;j++)needs[at+j]=c.needs[CITY_NEED_FIELDS[j]];
    needs[at+10]=c.happiness;needs[at+11]=c.mood;
  }
  return {positions,inside,needs};
}

function person(id,extra={}){
  return {id,entity:{x:id+.25,y:id+.75},path:[],needs:Object.fromEntries(CITY_NEED_FIELDS.map((key,i)=>[key,id*10+i])),happiness:id+.1,mood:-id,...extra};
}

function assertBuffers(actual,expected){
  for(const name of ['positions','inside','needs']){
    assert(actual[name] instanceof Float64Array);
    assert.deepEqual(Buffer.from(actual[name].buffer),Buffer.from(expected[name].buffer),name);
  }
}

test('motion and graph snapshots share the established compact needs field order',()=>{
  assert.equal(graphFields,CITY_NEED_FIELDS);
  assert.deepEqual(CITY_NEED_FIELDS,['food','water','energy','hygiene','toilet','social','leisure','health','shelter','safety']);
});

test('compact needs restore each resident at the correct offset',()=>{
  const people=[person(2),person(5)],{needs}=reference(people);
  people.forEach((c,i)=>{
    const target={needs:{}};applyCitizenNeeds(target,needs,i*12);
    assert.deepEqual(target,{needs:c.needs,happiness:c.happiness,mood:c.mood});
  });
});

test('motion packets preserve outdoor, indoor, climbing and bridge layouts byte for byte',()=>{
  const people=[
    person(1),person(2,{path:[{}]}),person(3,{path:null}),
    person(4,{indoorLocation:{position:{x:8,y:9,z:10}},climbing:{x:80,y:90,z:100},skybridgeZ:20}),
    person(5,{climbing:{x:18,y:19,z:3},skybridgeZ:30}),
    person(6,{skybridgeZ:40,climbing:{x:99,y:99,z:0}}),
    person(7,{indoorLocation:{position:{x:0,y:null,z:0}}}),
    person(8,{indoorLocation:{}}),
  ];
  const before=structuredClone(people);
  assertBuffers(packCitizenMotion(people),reference(people));
  assert.deepEqual(people,before);
});

test('numeric conversion preserves zero signs, nonfinite values and missing needs',()=>{
  const c=person(-0,{entity:{x:-0,y:Infinity},indoorLocation:{position:{x:NaN,y:-Infinity,z:-0}},happiness:null,mood:undefined});
  const values=[-0,NaN,Infinity,-Infinity,undefined,null,'23',0,100,-1];
  CITY_NEED_FIELDS.forEach((key,i)=>{c.needs[key]=values[i];});
  assertBuffers(packCitizenMotion([c]),reference([c]));
});

test('the active path bit follows indoor walking and clears on arrival',()=>{
  const c=person(1,{indoorLocation:{position:{x:8,y:9,z:0},path:[{x:8.5,y:9,z:0}]}});
  assert.equal(packCitizenMotion([c]).positions[3],1,'an indoor route keeps the walking direction active between graph snapshots');
  c.indoorLocation.path=[];
  assert.equal(packCitizenMotion([c]).positions[3],0,'arrival allows the stationary furniture orientation again');
});

test('snapshot position packing skips needs and handles an empty city',()=>{
  const c=person(1),expected=reference([c]);
  for(const key of ['needs','happiness','mood'])Object.defineProperty(c,key,{get(){throw Error(`Unexpected ${key} read`);}});
  const result=packCitizenMotion([c],false);
  assert.deepEqual(result.positions,expected.positions);
  assert.deepEqual(result.inside,expected.inside);
  assert.equal(result.needs,null);
  assertBuffers(packCitizenMotion([]),reference([]));
  assert.equal(packCitizenMotion([],false).needs,null);
});

test('transferring one packet never detaches a later packet or citizen state',()=>{
  const people=[person(1)],expected=reference(people),first=packCitizenMotion(people),second=packCitizenMotion(people);
  const copy=structuredClone(first,{transfer:[first.positions.buffer,first.inside.buffer,first.needs.buffer]});
  assert.equal(first.positions.byteLength,0);assert.equal(first.inside.byteLength,0);assert.equal(first.needs.byteLength,0);
  assertBuffers(copy,expected);assertBuffers(second,expected);assertBuffers(packCitizenMotion(people),expected);
});
