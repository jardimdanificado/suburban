// Measures the real client welcome handler. The batched variant is a diagnostic
// control only: it defers recompute calls until the handler's final recompute.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {WorldNetCoordinator} from '../../../../js/world_net.js';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function run(count,batched){
  const cities=Array.from({length:count-1},(_,i)=>({cityId:`c${i}`,name:`City ${i}`,minute:100,port:{x:i,y:i},summary:{population:1024},goods:{}}));
  const coordinator=new WorldNetCoordinator({cityId:'own',cityGetter:()=>null});
  coordinator.cities.set('own',{id:'own',online:true,port:{x:0,y:0},metadata:{name:'Own'}});
  const recompute=coordinator.recompute.bind(coordinator);
  let recomputeCalls=0,allocatedRouteRecords=0;
  coordinator.recompute=()=>{
    recomputeCalls++;
    if(batched&&recomputeCalls<count)return;
    recompute();allocatedRouteRecords+=coordinator.routes.size;
  };
  const cpu=process.threadCpuUsage(),start=performance.now();
  coordinator.adoptWelcome({cities});
  const wallMs=performance.now()-start,used=process.threadCpuUsage(cpu);
  // Deferring intermediate updates changes historical vessel insertion order.
  // Compare keyed contents, but expose the order separately: this control is
  // not a production patch or proof of full behavioral equivalence.
  const vesselOrderHash=hash([...coordinator.vessels.keys()]);
  const stateHash=hash({cities:[...coordinator.cities],routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels].sort(([a],[b])=>a.localeCompare(b))});
  assert.equal(coordinator.routes.size,count*(count-1));
  assert.equal(coordinator.vessels.size,count*(count-1));
  return {count,batched,wallMs,threadCpuMs:(used.user+used.system)/1000,recomputeCalls,allocatedRouteRecords,stateHash,vesselOrderHash};
}
run(32,false);run(32,true);
const runs=[];
for(const count of [8,32,64,128,256]){
  const block=[false,true,true,false].map(batched=>run(count,batched));
  assert.equal(new Set(block.map(row=>row.stateHash)).size,1);
  runs.push(...block);
}
const result={node:process.version,kind:'synthetic online welcome; CPU only, no network/GPU/FPS',control:'defer intermediate recompute; final keyed contents preserved; vessel Map insertion order differs',runs};
const json=JSON.stringify(result,null,2)+'\n';
if(process.argv[2])writeFileSync(process.argv[2],json);else process.stdout.write(json);
