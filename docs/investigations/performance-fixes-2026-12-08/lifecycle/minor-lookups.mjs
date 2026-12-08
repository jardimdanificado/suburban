import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const baseline=resolve(process.argv[2]),candidate=resolve(process.argv[3]||'.');
const implementations={};
for(const [label,root]of Object.entries({baseline,candidate}))implementations[label]={
 WorldNetCoordinator:(await import(pathToFileURL(resolve(root,'js/world_net.js')))).WorldNetCoordinator,
 CityJustice:(await import(pathToFileURL(resolve(root,'js/city_justice.js')))).CityJustice,
};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const timed=operation=>{const cpu=process.threadCpuUsage(),at=performance.now();operation();const elapsed=performance.now()-at,used=process.threadCpuUsage(cpu);return {wallMs:elapsed,threadCpuMs:(used.user+used.system)/1000};};
const transfer=(id,status='delivered')=>({id,kind:'goods',originCityId:'a',destinationCityId:'b',status,routeId:'route:a>b',payload:{good:'madeira',quantity:20}});
function networkFixture(Type,history){
 const coordinator=new Type({cityId:'a'});coordinator.cities.set('a',{id:'a',online:true,port:{x:0,y:0}});coordinator.cityOnline({cityId:'b',name:'B'});
 for(let i=0;i<history;i++)coordinator.rawTransfers.set(`old:${i}`,transfer(`old:${i}`));
 coordinator.transferUpdate(transfer('active','scheduled'));return coordinator;
}
const network=[];
for(const history of [0,1000,10000,30000]){
 const rows=[];
 for(const label of ['baseline','candidate','candidate','baseline']){
  const coordinator=networkFixture(implementations[label].WorldNetCoordinator,history);
  for(let i=0;i<20;i++)coordinator.syncVessels();
  const timing=timed(()=>{for(let i=0;i<100;i++)coordinator.transferUpdate(transfer(`new:${i}`));});
  assert.equal(coordinator.transfers.size,1);assert.equal(coordinator.rawTransfers.size,history+101);
  assert.equal(coordinator.vessels.get('vessel:route:a>b').transferId,'active');
  const checksum=hash({vessels:[...coordinator.vessels],transfers:[...coordinator.transfers],history:[...coordinator.rawTransfers]});
  rows.push({label,...timing,checksum});
 }
 assert.equal(new Set(rows.map(row=>row.checksum)).size,1);
 const counts=[];
 for(const [label,{WorldNetCoordinator:Type}]of Object.entries(implementations)){
  const coordinator=networkFixture(Type,history),visits={raw:0,active:0};
  for(const [key,map]of [['raw',coordinator.rawTransfers],['active',coordinator.transfers]]){
   const values=map.values;map.values=function*(){for(const value of values.call(this)){visits[key]++;yield value;}};
  }
  coordinator.syncVessels();counts.push({label,visits});
 }
 assert.equal(counts[1].visits.raw,0);assert.equal(counts[1].visits.active,1);
 network.push({history,events:100,rows,counts});
}

const records=Array.from({length:8192},(_,i)=>({id:i+1,status:'dismissed',details:{},chargedCitizenId:1})),corruption=[];
for(const label of ['baseline','candidate','candidate','baseline']){
 const city={minute:1000,citizens:[],politics:{corruption:Array.from({length:128},(_,i)=>({id:i+1,convictedIds:[]}))}},justice=new implementations[label].CityJustice(city);
 for(let i=0;i<10;i++)for(const record of records)justice.syncCorruptionOutcome(record);
 const batches=100,timing=timed(()=>{for(let i=0;i<batches;i++)for(const record of records)justice.syncCorruptionOutcome(record);});
 corruption.push({label,cases:records.length,catalogue:128,batches,...timing,checksum:hash(city.politics.corruption)});
}
assert.equal(new Set(corruption.map(row=>row.checksum)).size,1);
const corruptionCounts=[];
for(const [label,{CityJustice:Type}]of Object.entries(implementations)){
 let visits=0;const city={minute:1000,citizens:[],politics:{corruption:Array.from({length:128},(_,i)=>({get id(){visits++;return i+1;},convictedIds:[]}))}},justice=new Type(city);
 for(const record of records)justice.syncCorruptionOutcome(record);
 corruptionCounts.push({label,visits});
}
assert.equal(corruptionCounts[0].visits,8192*128);assert.equal(corruptionCounts[1].visits,0);

// Linked and absent IDs, repeat deliveries, reconnection and multiple routes
// use normal API transitions. The digest is a behavioral check, outside timing.
const behavior=[];
for(const [label,{WorldNetCoordinator:Net,CityJustice:Justice}]of Object.entries(implementations)){
 const coordinator=networkFixture(Net,20);
 const snapshot=[];
 for(const status of ['reserving','scheduled','in-transit','delivered','delivered']){coordinator.transferUpdate(transfer('active',status));snapshot.push([...coordinator.vessels]);}
 coordinator.transferUpdate({...transfer('return','scheduled'),originCityId:'b',destinationCityId:'a',routeId:'route:b>a'});
 coordinator.cityOffline('b');snapshot.push([...coordinator.vessels]);coordinator.cityOnline({cityId:'b',name:'B'});snapshot.push([...coordinator.vessels]);
 coordinator.adoptWelcome({cities:[{cityId:'b',name:'B'}],transfers:[{...transfer('return','in-transit'),originCityId:'b',destinationCityId:'a',routeId:'route:b>a'}]});snapshot.push([...coordinator.vessels]);
 const city={minute:1000,citizens:[],politics:{corruption:[{id:0,convictedIds:[4]},{id:8,convictedIds:[7]}]}},justice=new Justice(city),outcomes=[];
 for(const id of [undefined,null,0,8,404])for(const status of ['convicted','convicted','acquitted','reported','convicted','decriminalized']){justice.syncCorruptionOutcome({id:22,status,chargedCitizenId:1,details:{corruptionCaseId:id},investigation:{status:'completed'}});outcomes.push(structuredClone(city.politics.corruption));}
 behavior.push({label,checksum:hash({snapshot,outcomes})});
}
assert.equal(behavior[0].checksum,behavior[1].checksum);
const result={node:process.version,baseline,candidate,baselineCommit:'36d5cc3',network,corruption,corruptionCounts,behavior,limits:'Synthetic isolated methods; setup, hashes and counters are outside timings. ABBA order, two samples per version. Network timer includes 100 completed transfer events with one active transfer, no sockets. Corruption timer is 100 batches of 8192 unrelated cases. Neither is FPS or full simulation throughput. Historical payloads remain retained intentionally by this patch.'};
if(process.argv[4])writeFileSync(resolve(process.argv[4]),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
