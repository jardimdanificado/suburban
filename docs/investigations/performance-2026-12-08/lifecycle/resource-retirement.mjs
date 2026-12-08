import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CityResourceCatalog} from '../../../../js/city_resource_catalog.js';
import {CityResourceExtraction} from '../../../../js/city_resource_extraction.js';
import {CityStateGraph} from '../../../../js/city_state.js';
import {NATURAL_PLANTS} from '../../../../js/plant_catalog.js';

function fixture(){
 const holder={id:1,active:true,entity:{destroyed:false},inventory:{},incoming:{},accountId:'business:1'};
 const city={minute:600,world:{map:new Uint8Array(1),revision:1},worldPort:{cityId:'probe'},buildings:[holder],citizens:[],currency:{price:n=>n},politics:{policy:{}},building:id=>id===1?holder:null};
 city.economy={goods:{sabao:{label:'Sabão',price:300}},initialStock:{},produced:{},consumed:{},lost:{},recordGoods(){}};
 city.resources=new CityResourceCatalog(city);city.extraction=new CityResourceExtraction(city);
 return {city,holder,good:city.resources.material('plant',Object.keys(NATURAL_PLANTS)[0],'leaf')};
}
const samples=[];
for(const cycles of [0,1000,10000,30000]){
 const {city,holder,good}=fixture();if(!good)throw Error('fixture material unavailable');
 for(let i=0;i<cycles;i++){
  city.minute++;
  // One newly gathered input is processed then its soap is fully consumed.
  holder.inventory[good]=1;city.resources.addLot(holder,good,1,{sourceKind:'plant',sourceId:'one-source',workerId:7});
  city.resources.recordProduction(holder,{[good]:1},{sabao:1},{id:7});
  holder.inventory[good]=0;holder.inventory.sabao=1;city.resources.consume(holder,'sabao',1);
 }
 const root={city},graph=new CityStateGraph();const checkpoint=graph.encode(root,{stateRevision:0});
 const checkpointJsonBytes=Buffer.byteLength(JSON.stringify(checkpoint));
 const durations=[];let visited=0,changedNodes=0;const startCpu=process.threadCpuUsage();
 for(let i=1;i<=12;i++){const at=performance.now(),p=graph.encode(root,{stateRevision:i});durations.push(performance.now()-at);visited+=graph.lastEncodeVisited;changedNodes+=p.nodes.length;}
 const cpu=process.threadCpuUsage(startCpu);durations.sort((a,b)=>a-b);
 assert.equal(Object.values(holder.inventory).reduce((a,b)=>a+b,0),0);
 assert.equal(Object.values(holder.resourceLots||{}).reduce((a,b)=>a+b.length,0),0);
 assert.equal(Object.keys(city.resources.lots).length,cycles*2);
 assert.equal(changedNodes,0);
 samples.push({cycles,physicalUnits:Object.values(holder.inventory).reduce((a,b)=>a+b,0),holdingRows:Object.values(holder.resourceLots||{}).reduce((a,b)=>a+b.length,0),lots:Object.keys(city.resources.lots).length,graphObjects:graph.objects.size,checkpointJsonBytes,meanVisited:visited/12,meanChangedNodes:changedNodes/12,meanEncodeMs:durations.reduce((a,b)=>a+b,0)/12,medianEncodeMs:durations[6],threadCpuMs:(cpu.user+cpu.system)/1000});
 // Causal control: detach only dead lots when no current holding remains.
 // This is a measurement control, NOT a safe production retention policy.
 city.resources.lots={};const control=new CityStateGraph();control.encode(root,{stateRevision:0});
 const at=performance.now();for(let i=1;i<=12;i++)control.encode(root,{stateRevision:i});
 samples.at(-1).control={lots:0,graphObjects:control.objects.size,meanEncodeMs:(performance.now()-at)/12};
}

const result={node:process.version,head:'36d5cc3',scenario:'Synthetic subsystem lifecycle using real catalog methods, no pathfinding/rendering/full simulation. Changed revision on every encode represents active simulation; no profiler or GC time isolation. JSON is reference representation, not postMessage bytes.',samples};
writeFileSync(new URL('./resource-retirement-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
