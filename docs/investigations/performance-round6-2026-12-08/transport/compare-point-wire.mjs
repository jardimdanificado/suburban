import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {deserialize} from 'node:v8';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve('.'),sourceFile=resolve('js/city_state.js'),source=readFileSync(sourceFile,'utf8'),directory=mkdtempSync(join(tmpdir(),'suburban-point-wire-'));
const needle="      else if(kind==='SocialMemory'||kind==='SocialFact')";
assert(source.includes(needle));
const candidate=source.replace(needle,"      else if(kind==='FrozenPoint'){object.x=data[0];object.y=data[1];object.z=data[2];}\n"+needle).replace("if(kind==='FrozenObject'||kind==='FrozenArray'||kind==='SocialMemory'||kind==='SocialFact')Object.freeze(object);","if(kind==='FrozenPoint'||kind==='FrozenObject'||kind==='FrozenArray'||kind==='SocialMemory'||kind==='SocialFact')Object.freeze(object);");
const absolute=text=>text.replace(/from (['"])(\.\/[^'"]+)\1/g,(_whole,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(sourceFile)).href}${quote}`);
writeFileSync(join(directory,'before.mjs'),absolute(source));writeFileSync(join(directory,'after.mjs'),absolute(candidate));
const modules={before:await import(pathToFileURL(join(directory,'before.mjs'))),after:await import(pathToFileURL(join(directory,'after.mjs')))};
const original=deserialize(readFileSync('/tmp/suburban-round5-state-replay.bin'));
const convert=recording=>{let points=0,slots=0;for(const packet of [recording.initial,...recording.messages.map(m=>m.packet)])for(const node of packet.nodes){const {data}=node;if(node.kind==='FrozenObject'&&Array.isArray(data)&&data.length===6&&data[0]==='x'&&data[2]==='y'&&data[4]==='z'&&typeof data[1]==='number'&&typeof data[3]==='number'&&typeof data[5]==='number'){node.kind='FrozenPoint';node.data=[data[1],data[3],data[5]];points++;slots+=3;}}return {points,slots};};
const compact=structuredClone(original),counts=convert(compact),results=[];
for(const mode of ['before','after','after','before','before','after','after','before']){
 const input=structuredClone(mode==='before'?original:compact),{CityStateGraph,bindCityState}=modules[mode],graph=new CityStateGraph(),state=graph.apply(input.initial);bindCityState(state.city);
 for(const message of input.messages.slice(0,5))graph.apply(message.packet);
 globalThis.gc?.();
 const times=[],cpuAt=process.threadCpuUsage(),at=performance.now();
 for(const message of input.messages.slice(5)){const start=performance.now();graph.apply(message.packet);times.push(performance.now()-start);}
 const wallMs=performance.now()-at,cpu=process.threadCpuUsage(cpuAt);
 const checkpoint=new CityStateGraph().encode(state),fingerprint=createHash('sha256').update(JSON.stringify(checkpoint,(_key,value)=>ArrayBuffer.isView(value)?Array.from(value):value)).digest('hex');
 results.push({mode,packets:times.length,wallMs,cpuMs:(cpu.user+cpu.system)/1000,times,fingerprint});
}
assert.equal(new Set(results.map(r=>r.fingerprint)).size,1);
const output={node:process.version,head:'8e7f872',scope:'Recorded real worker1x developed512. Initial+5warm packets outside timing;28graph deltas applied after all recording cloning. Prototype FrozenPoint wire preserves IDs and numbers; existing exports still ordinary FrozenObject. No producer simulation/encode, clone, hash, bind or profiler during measured region.',counts,results};
writeFileSync(process.argv[2]||'/tmp/suburban-point-wire-results.json',JSON.stringify(output,null,2));console.log(JSON.stringify({...output,results:results.map(({times,...r})=>r)}));
