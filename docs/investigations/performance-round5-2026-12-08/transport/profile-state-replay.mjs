import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {serialize,deserialize} from 'node:v8';
import {performance as clock} from 'node:perf_hooks';
import {Session} from 'node:inspector';
import {createHash} from 'node:crypto';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';

const cache='/tmp/suburban-round5-state-replay.bin',output=process.argv[2]||'/tmp/suburban-round5-state-replay.json';
if(!existsSync(cache)){
 const initial=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));
 for(const node of initial.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
 let now=1000,callback;const queue=[],messages=[],counts={};
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
 const originalInterval=globalThis.setInterval,originalTimeout=globalThis.setTimeout;
 globalThis.setInterval=fn=>{callback=fn;return 1;};globalThis.setTimeout=()=>1;globalThis.self=globalThis;
 globalThis.postMessage=(message,transfer=[])=>{queue.push(structuredClone(message,{transfer}));counts[message.type]=(counts[message.type]||0)+1;};
 await import('../../../../js/city_sim_worker.js');
 self.onmessage({data:{type:'init',cityId:'probe',packet:initial,stateFeatures:{fieldTailPatches:true,motionAck:true}}});
 const flush=()=>{while(queue.length){const message=queue.shift();if(message.type==='failure')throw Error(message.message);if(message.type==='state'){messages.push(message);self.onmessage({data:{type:'ack',cityId:'probe'}});}if(message.type==='motion')self.onmessage({data:{type:'motion-ack',cityId:'probe'}});}};
 flush();self.onmessage({data:{type:'control',cityId:'probe',paused:false,speed:1,observed:true}});
 for(let i=0;i<10000&&messages.length<33;i++){now+=16;callback();flush();}
 if(messages.length<33)throw Error(`Only ${messages.length} state packets recorded`);
 writeFileSync(cache,serialize({initial,messages,counts,lastTime:now}));
 globalThis.setInterval=originalInterval;globalThis.setTimeout=originalTimeout;
 Object.defineProperty(globalThis,'performance',{configurable:true,value:clock});
}
const recording=deserialize(readFileSync(cache)),rows=[],profiles=[];
for(const profiled of [false,true]){
 const graph=new CityStateGraph(),state=graph.apply(structuredClone(recording.initial));bindCityState(state.city);
 const messages=structuredClone(recording.messages),history=state.city.history,applyHistory=history.applySnapshot;
 let historyMs=0,historyCalls=0;history.applySnapshot=function(packet){const start=clock.now();try{return applyHistory.call(this,packet);}finally{historyMs+=clock.now()-start;historyCalls++;}};
 // Initial worker adoption and four graph packets warm the actual receiver.
 for(const message of messages.slice(0,5))graph.apply(message.packet);
 historyMs=historyCalls=0;
 let session;const call=(name,args={})=>new Promise((resolve,reject)=>session.post(name,args,(error,value)=>error?reject(error):resolve(value)));
 if(profiled){session=new Session();session.connect();await call('Profiler.enable');await call('Profiler.setSamplingInterval',{interval:250});await call('Profiler.start');}
 const cpuAt=process.threadCpuUsage(),start=clock.now(),packets=[];
 for(const message of messages.slice(5)){
  const at=clock.now();graph.apply(message.packet);const ms=clock.now()-at;
  const kinds={};for(const node of message.packet.nodes)kinds[node.kind]=(kinds[node.kind]||0)+1;
  packets.push({ms,nodes:message.packet.nodes.length,removed:message.packet.removed.length,histories:message.packet.histories.length,historyEntries:message.packet.histories.reduce((n,h)=>n+h.entries.length,0),historyFinance:message.packet.histories.reduce((n,h)=>n+(h.financeEntries?.length||0),0),kinds});
 }
 const cpu=process.threadCpuUsage(cpuAt),wallMs=clock.now()-start;
 if(profiled){const {profile}=await call('Profiler.stop');session.disconnect();writeFileSync(`${output}.cpuprofile`,JSON.stringify(profile));const nodes=new Map(profile.nodes.map(node=>[node.id,node])),counts=new Map();for(const id of profile.samples)counts.set(id,(counts.get(id)||0)+1);profiles.push([...counts].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([id,count])=>({frame:nodes.get(id).callFrame,count})));}
 delete history.applySnapshot;
 const checkpoint=new CityStateGraph().encode(state),json=JSON.stringify(checkpoint,(_key,value)=>ArrayBuffer.isView(value)?Array.from(value):value),fingerprint=createHash('sha256').update(json).digest('hex');
 writeFileSync(`/tmp/suburban-round5-applied-${profiled}.json`,json);
 rows.push({profiled,packets:packets.length,threadCpuMs:(cpu.user+cpu.system)/1000,wallMs,historyMs,historyCalls,minute:state.city.minute,objects:graph.objects.size,fingerprint,frames:packets});
}
const result={node:process.version,head:'ae39510',cache,capture:{packets:recording.messages.length,lastTime:recording.lastTime,counts:recording.counts},scope:'Actual worker from developed512, deterministic16ms callbacks, ordinary1x publication; source simulation and cloning recorded once outside replay timing. Graph apply only, warmed first5packets. Profiled row diagnostic only.',rows,profiles};
writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:rows.map(({frames,...row})=>row)}));
