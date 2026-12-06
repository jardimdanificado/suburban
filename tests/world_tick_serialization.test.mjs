import test from 'node:test';
import assert from 'node:assert/strict';
import {WorldServer} from '../server/world_server.mjs';

test('overlapping world ticks share one ordered cycle instead of multiplying requests',async t=>{
  const world=new WorldServer(),calls=[];let release;
  const blocked=new Promise(resolve=>{release=resolve;});
  t.after(()=>release());
  world._departDueTransfers=async()=>{calls.push('depart');await blocked;};
  const phases=['_deliverDueTransfers','_processContracts','_processRegionalTrade','_processMigrationPolicies','_processAutonomousMigrations'];
  for(const phase of phases)world[phase]=async()=>{calls.push(phase);};
  const ticks=Array.from({length:8},()=>world.tick());
  assert.deepEqual(calls,['depart'],'slow requests must not admit another world cycle');
  release();await Promise.all(ticks);
  assert.deepEqual(calls,['depart',...phases]);
  await world.tick();
  assert.deepEqual(calls,['depart',...phases,'depart',...phases],'a completed cycle must allow the next scheduled tick');
});

test('a rejected world cycle releases its slot and rejects every waiting caller',async()=>{
  const world=new WorldServer(),failure=new Error('controlled failure'),rejects=[];let calls=0;
  world._departDueTransfers=()=>{calls++;return new Promise((resolve,fail)=>{rejects.push(fail);});};
  const first=world.tick(),second=world.tick();for(const reject of rejects)reject(failure);
  const results=await Promise.allSettled([first,second]);
  assert.equal(calls,1);assert.ok(results.every(result=>result.status==='rejected'&&result.reason===failure));
  world._departDueTransfers=async()=>{calls++;};
  await world.tick();assert.equal(calls,2);
});

test('a slow real departure sends each crew and cargo command only once',async()=>{
  const world=new WorldServer({now:()=>0}),requests=[];let release;
  const blocked=new Promise(resolve=>{release=resolve;});
  for(const cityId of ['origin','destination'])world.cities.set(cityId,{cityId,online:true,minute:100,summary:{population:24}});
  const transfer={id:'slow',kind:'goods',status:'scheduled',originCityId:'origin',destinationCityId:'destination',departureMinute:1,arrivalMinute:500,
    payload:{crewTransferId:'pilot',shipments:[{id:'cargo'}]}};
  world.transfers.set(transfer.id,transfer);
  world.request=async(cityId,method,args)=>{
    requests.push({cityId,method,args});
    if(method==='reserveWorldBoatCrew'){await blocked;return {ok:true,value:{ready:true,citizenId:7}};}
    return {ok:true,value:true};
  };
  const ticks=Array.from({length:8},()=>world.tick());
  release();await Promise.all(ticks);
  assert.deepEqual(requests.map(r=>r.method),['reserveWorldBoatCrew','departWorldBoatCrew','departWorldExport','worldMigrationCandidates','worldMigrationCandidates']);
  assert.equal(transfer.status,'in-transit');assert.equal(world.transfers.size,1);
});
