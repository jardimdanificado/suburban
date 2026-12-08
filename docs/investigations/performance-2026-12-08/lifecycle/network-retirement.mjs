import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {WorldNetCoordinator} from '../../../../js/world_net.js';

const completedTransfer=i=>({id:`t-${i}`,kind:'goods',originCityId:'a',destinationCityId:'b',status:'delivered',payload:{good:'madeira',quantity:20,shipments:[{id:`s-${i}`,manifest:{sourceBuildingId:7,sourceAccountId:'business:7',good:'madeira',quantity:20,unitPrice:200}}]}});
const result={node:process.version,head:'36d5cc3',scenario:'Synthetic online lifecycle. Real transferUpdate/syncVessels; historical map preloaded to exclude quadratic setup from measured event latency. No network/browser/GPU.',samples:[]};
for(const completed of [0,1000,10000,30000]){
 const coordinator=new WorldNetCoordinator({cityId:'a'});
 coordinator.cities.set('a',{id:'a',online:true,port:{x:0,y:0}});
 coordinator.cityOnline({cityId:'b',name:'B'});
 for(let i=0;i<completed;i++)coordinator.rawTransfers.set(`t-${i}`,completedTransfer(i));
 const map=coordinator.rawTransfers;
 const at=performance.now();
 for(let i=0;i<100;i++)coordinator.transferUpdate(completedTransfer(completed+i));
 const elapsedMs=performance.now()-at;
 assert.equal(coordinator.transfers.size,0);assert.equal(map.size,completed+100);assert.equal(coordinator.routes.size,2);
 // Count operations separately so counters do not distort the event timings.
 let visits=0;const values=map.values;map.values=function*(){for(const value of values.call(this)){visits++;yield value;}};
 coordinator.syncVessels();delete map.values;
 result.samples.push({completedBefore:completed,events:100,elapsedMs,rawRetained:map.size,activeTransfers:coordinator.transfers.size,visitsPerSyncAfter:visits,rawJsonReferenceBytes:Buffer.byteLength(JSON.stringify([...map.values()]))});
}
writeFileSync(new URL('./network-retirement-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
