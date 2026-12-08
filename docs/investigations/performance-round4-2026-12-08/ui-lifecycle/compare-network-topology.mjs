import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {WorldNetCoordinator} from '../../../../js/world_net.js';
const baselineRoot=process.argv[3];
if(!baselineRoot)throw Error('Usage: node compare-network-topology.mjs OUTPUT BASELINE_ROOT');
const {WorldNetCoordinator:BaselineCoordinator}=await import(pathToFileURL(`${baselineRoot}/js/world_net.js`));

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const message=(id,minute=100)=>({cityId:`remote-${id}`,name:`Cidade ${id}`,minute,summary:{minute,population:512,homeless:50,averageHappiness:60,openJobs:10,units:300,occupied:250},port:{x:id,y:20,berth:{x:id+1,y:21}},goods:{comida:{label:'Comida',price:20}}});
function fixture(size,Coordinator){
 const coordinator=new Coordinator({cityId:'own',cityGetter:()=>null});
 // Exclude the separately measured welcome/setup path from recurring timings.
 for(let i=0;i<size;i++){const row=message(i);coordinator.cities.set(row.cityId,{id:row.cityId,city:null,world:null,online:true,metadata:{name:row.name},summary:row.summary,port:row.port,goods:row.goods,minute:row.minute});}
 coordinator.recompute();
 coordinator.transfers.set('active-cargo',{id:'active-cargo',originCityId:'remote-0',destinationCityId:'remote-1',status:'in-transit'});coordinator.syncVessels();
 return coordinator;
}
const rows=[];
for(const size of [8,32,64,128]){
 const results=[];
 for(const mode of ['before','after','after','before']){
  const coordinator=fixture(size,mode==='before'?BaselineCoordinator:WorldNetCoordinator),recompute=coordinator.recompute;let rebuilds=0;
  coordinator.recompute=function(){rebuilds++;return recompute.call(this);};
  for(let i=0;i<4;i++)coordinator.citySummary(message(i%size,101+i));
  rebuilds=0;const times=[],cpuAt=process.threadCpuUsage(),start=performance.now(),rounds=24;
  for(let i=0;i<rounds;i++){const at=performance.now();coordinator.citySummary(message(i%size,110+i));times.push(performance.now()-at);}
  const cpu=process.threadCpuUsage(cpuAt),wallMs=performance.now()-start;
  const fingerprint=hash({cities:[...coordinator.cities],routes:[...coordinator.routes],ports:[...coordinator.ports],vessels:[...coordinator.vessels]});
  results.push({mode,size,rounds,rebuilds,routeObjectsCreated:rebuilds*size*(size-1),vesselObjectsCreated:rebuilds*size*(size-1),threadCpuMeanMs:(cpu.user+cpu.system)/1000/rounds,wallMeanMs:wallMs/rounds,maxMs:Math.max(...times),fingerprint,times});
 }
 if(new Set(results.map(row=>row.fingerprint)).size!==1)throw Error(`Output mismatch at ${size}`);
 rows.push({size,routes:size*(size-1),results});
}
const result={node:process.version,baselineRoot,scope:'Baseline/current WorldNetCoordinator, online-city scale fixture and stable port/membership, 24 summary messages per block ABBA. No network/DOM/rendering or hash in timing. Real app sends summaries every five seconds per city.',rows};
writeFileSync(process.argv[2]||'/tmp/suburban-network-topology.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,rows:rows.map(row=>({...row,results:row.results.map(({times,...result})=>result)}))}));
