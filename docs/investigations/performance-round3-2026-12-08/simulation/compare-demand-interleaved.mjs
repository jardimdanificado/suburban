import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [beforeRoot,afterRoot,out]=process.argv.slice(2),variants=[];
for(const [name,root]of [['before',beforeRoot],['after',afterRoot]]){
 const {CityStateGraph,bindCityState}=await import(pathToFileURL(`${root}/js/city_state.js`));
 const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
 const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=d=>{const e={id:state.nextId++,destroyed:false,...d};state.entities.push(e);return e;};city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;
 let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<132;i++)city.update(.25);
 for(let i=0;i<12;i++)city.economy.updateDemand(true);
 variants.push({name,root,city,blocks:[]});
}
for(const index of [0,1,1,0,0,1,1,0]){
 const v=variants[index],at=performance.now(),cpu=process.threadCpuUsage();
 for(let i=0;i<16;i++)v.city.economy.updateDemand(true);
 const usage=process.threadCpuUsage(cpu);
 v.blocks.push({rounds:16,wallMeanMs:(performance.now()-at)/16,threadCpuMeanMs:(usage.user+usage.system)/1000/16});
}
const results=variants.map(v=>({name:v.name,sourceRoot:v.root,minute:v.city.minute,people:v.city.citizens.length,blocks:v.blocks,meanMs:v.blocks.reduce((n,b)=>n+b.wallMeanMs,0)/v.blocks.length,threadCpuMeanMs:v.blocks.reduce((n,b)=>n+b.threadCpuMeanMs,0)/v.blocks.length,demandsHash:createHash('sha256').update(JSON.stringify(v.city.economy.demands)).digest('hex')}));
if(results[0].demandsHash!==results[1].demandsHash)throw Error('Demand fingerprint mismatch');
const output={node:process.version,scope:'Forced review only, independent restored copies of the same real state. Alternating ABBA ABBA blocks in one process; no profiler, simulation, rendering or transport during timing.',results};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
