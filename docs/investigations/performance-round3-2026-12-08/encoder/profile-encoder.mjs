import {readFileSync,writeFileSync} from 'node:fs';
import {Session} from 'node:inspector';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const file=process.argv[2]||'/tmp/suburban-developed-512/developed-state.json';
const out=process.argv[3]||'/tmp/suburban-encoder-profile';
const packet=JSON.parse(readFileSync(file));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const graph=new CityStateGraph(),state=graph.apply(packet);bindCityState(state.city);
state.city.resources.sealProvenance();state.city.resources.compactCitizenInventories();
const options={packNeeds:true,packPositions:true,omitCitizenPaths:true,fieldTailPatches:true};
for(let i=0;i<5;i++)graph.encode(state,{...options,stateRevision:i});
const session=new Session();session.connect();
const call=(name,args={})=>new Promise((resolve,reject)=>session.post(name,args,(error,value)=>error?reject(error):resolve(value)));
await call('Profiler.enable');await call('Profiler.setSamplingInterval',{interval:250});await call('Profiler.start');
const start=performance.now(),cpuStart=process.threadCpuUsage(),times=[];let changed=0;
for(let i=5;i<37;i++){const at=performance.now(),delta=graph.encode(state,{...options,stateRevision:i});times.push(performance.now()-at);changed+=delta.nodes.length;}
const used=process.threadCpuUsage(cpuStart),wallMs=performance.now()-start,{profile}=await call('Profiler.stop');session.disconnect();
writeFileSync(`${out}.cpuprofile`,JSON.stringify(profile));
const kinds={},wide=[];
for(const [id,node]of graph.previous){
 const object=graph.objects.get(id),row=kinds[node.kind]??={nodes:0,wireSlots:0,ownKeys:0};row.nodes++;row.wireSlots+=node.data?.length||0;
 if(object&&node.kind!=='CityHistory'){const keys=Object.keys(object);row.ownKeys+=keys.length;if(keys.length>=80)wide.push({id,kind:node.kind,keys:keys.length,preview:keys.slice(0,7)});}
}
wide.sort((a,b)=>b.keys-a.keys);
const nodes=new Map(profile.nodes.map(node=>[node.id,node])),counts=new Map();
for(const id of profile.samples)counts.set(id,(counts.get(id)||0)+1);
const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([id,count])=>({frame:nodes.get(id).callFrame,count,positionTicks:nodes.get(id).positionTicks}));
const result={node:process.version,file,scope:'Static real developed city, changing revision forces discovery. V8 profile enabled only in this diagnostic; no simulation, transport or rendering in timing.',minute:state.city.minute,people:state.city.citizens.length,rounds:times.length,wallMs,threadCpuMs:(used.user+used.system)/1000,meanMs:wallMs/times.length,changed,lastVisited:graph.lastEncodeVisited,objects:graph.objects.size,kinds,wide:wide.slice(0,25),top};
writeFileSync(`${out}.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
