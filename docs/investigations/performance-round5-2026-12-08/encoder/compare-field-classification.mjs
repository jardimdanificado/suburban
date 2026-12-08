import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const [beforeRoot,afterRoot,out]=process.argv.slice(2),variants=[];
if(!beforeRoot||!afterRoot)throw Error('Usage: node compare-field-classification.mjs BEFORE_ROOT AFTER_ROOT [OUTPUT]');
for(const [name,root]of [['before',beforeRoot],['after',afterRoot]]){
 const {CityStateGraph,bindCityState}=await import(pathToFileURL(`${root}/js/city_state.js`));
 const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));
 for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
 const graph=new CityStateGraph(),state=graph.apply(packet);bindCityState(state.city);
 state.city.resources.sealProvenance();state.city.resources.compactCitizenInventories();
 const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true};
 for(let revision=0;revision<6;revision++)graph.encode(state,{...options,stateRevision:revision});
 variants.push({name,root,CityStateGraph,graph,state,options,revision:6,blocks:[],changed:0,removed:0});
}
for(const index of [0,1,1,0,0,1,1,0]){
 const v=variants[index],cpu=process.threadCpuUsage(),at=performance.now();
 for(let i=0;i<12;i++){
  const packet=v.graph.encode(v.state,{...v.options,stateRevision:v.revision++});
  v.changed+=packet.nodes.length;v.removed+=packet.removed.length;
 }
 const wallMs=performance.now()-at,usage=process.threadCpuUsage(cpu);
 v.blocks.push({rounds:12,wallMeanMs:wallMs/12,threadCpuMeanMs:(usage.user+usage.system)/1000/12});
}
const results=variants.map(v=>({name:v.name,sourceRoot:v.root,people:v.state.city.citizens.length,minute:v.state.city.minute,blocks:v.blocks,
 wallMeanMs:v.blocks.reduce((n,b)=>n+b.wallMeanMs,0)/v.blocks.length,
 threadCpuMeanMs:v.blocks.reduce((n,b)=>n+b.threadCpuMeanMs,0)/v.blocks.length,
 changed:v.changed,removed:v.removed,lastVisited:v.graph.lastEncodeVisited,
 fingerprint:createHash('sha256').update(JSON.stringify(new v.CityStateGraph().encode(v.state))).digest('hex')}));
const result={node:process.version,scope:'Static real developed city, forced revision on every encode, ABBA ABBA. No profiler, simulation, transport or rendering during timing. Temporary candidate combines local/accessor field classification into one lookup.',results};
if(out)writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
