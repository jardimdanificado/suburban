import test from 'node:test';
import assert from 'node:assert/strict';
import {WorldServer} from '../server/world_server.mjs';

const worldWith=ids=>{
  const world=new WorldServer();
  for(const cityId of ids)world.cities.set(cityId,{cityId,online:true,minute:1440,name:cityId});
  return world;
};

test('origin-scoped routes match the complete route map in order and values',()=>{
  const world=worldWith(['a','b','c','offline']);world.cities.get('offline').online=false;
  for(const origin of ['a','b','c','offline','unknown']){
    const all=world.routes(),expected=[...all].filter(([,route])=>route.originCityId===origin);
    assert.deepEqual([...world.routes(origin)],expected);
    for(const destination of ['a','b','c','offline','unknown'])assert.deepEqual(world.routeFor(origin,destination),all.get(`route:${origin}>${destination}`)||null);
  }
  world.cities.get('b').online=false;
  assert.deepEqual([...world.routes('a').keys()],['route:a>c']);
  world.cities.get('b').online=true;
  assert.deepEqual([...world.routes('a').keys()],['route:a>b','route:a>c']);
});

test('route IDs with separators retain complete-map collision and lookup semantics',()=>{
  const world=worldWith(['a','b>c','a>b','c','1']);
  for(const origin of world.cities.keys()){
    const all=world.routes();
    assert.deepEqual([...world.routes(origin)],[...all].filter(([,route])=>route.originCityId===origin));
    for(const destination of world.cities.keys())assert.deepEqual(world.routeFor(origin,destination),all.get(`route:${origin}>${destination}`)||null);
  }
  assert.deepEqual(world.routeFor(1,'a'),world.routes().get('route:1>a'));
});

test('daily migration retains destination order and takes a new topology snapshot for each origin',async()=>{
  const world=worldWith(['a','b','c']),requests=[];
  world.request=async(cityId,method,args)=>{
    const destination=args[0].cityId;requests.push([cityId,method,destination]);
    if(cityId==='a'&&destination==='b')world.cities.get('c').online=false;
    if(cityId==='b'&&destination==='a')world.cities.get('c').online=true;
    return {ok:true,value:null};
  };
  await world._processAutonomousMigrations();
  assert.deepEqual(requests,[['a','worldMigrationCandidates','b'],['a','worldMigrationCandidates','c'],['b','worldMigrationCandidates','a'],['c','worldMigrationCandidates','a'],['c','worldMigrationCandidates','b']]);
  assert.deepEqual([...world.autonomousMigrationDays],[['a',1],['b',1],['c',1]]);
  await world._processAutonomousMigrations();assert.equal(requests.length,5);
  assert.equal(world.transfers.size,0);
});
