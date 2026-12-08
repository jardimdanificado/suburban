import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [sourceRoot,out]=process.argv.slice(2);
const {CityStateGraph,bindCityState}=await import(pathToFileURL(`${sourceRoot}/js/city_state.js`));
const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));for(const n of packet.nodes)if(n.kind==='Uint8Array'&&!Array.isArray(n.data))n.data=Object.values(n.data);
const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);city.createEntity=d=>{const e={id:state.nextId++,destroyed:false,...d};state.entities.push(e);return e;};city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;
let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<132;i++)city.update(.25);
for(let i=0;i<5;i++)city.economy.updateDemand(true);
const at=performance.now(),cpu=process.threadCpuUsage(),times=[];
for(let i=0;i<40;i++){const start=performance.now();city.economy.updateDemand(true);times.push(performance.now()-start);}
const usage=process.threadCpuUsage(cpu),elapsed=performance.now()-at;
const hash=createHash('sha256').update(JSON.stringify(city.economy.demands)).digest('hex');
const output={node:process.version,sourceRoot,minute:city.minute,people:city.citizens.length,scope:'Forced demand review only; same real developed state. No profiler, rendering, transport or simulation updates during timing.',rounds:times.length,meanMs:elapsed/times.length,threadCpuMeanMs:(usage.user+usage.system)/1000/times.length,times,hash};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
