import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {deserialize} from 'node:v8';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const sourceFile=resolve('js/city_state.js'),source=readFileSync(sourceFile,'utf8'),needle='const keys=patch||sameShape?null:new Set();',variant=process.env.SUBURBAN_APPLY_VARIANT||'point-literal';
assert(source.includes(needle));
const directory=mkdtempSync(join(tmpdir(),'suburban-frozen-apply-'));
const absolute=text=>text.replace(/from (['"])(\.\/[^'"]+)\1/g,(_whole,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(sourceFile)).href}${quote}`);
const applyStart='    this.mutableIds=null;this.resourceLotArchive=null;',allocated='      this.objects.set(id, object); this.ids.set(object, id);';
assert(source.includes(applyStart));assert(source.includes(allocated));
let candidate;
if(variant==='skip-cleanup')candidate=source.replace(applyStart,`${applyStart}let freshFrozenIds=null;`).replace(allocated,`${allocated}if(kind==='FrozenObject')(freshFrozenIds??=new Set()).add(id);`).replace(needle,"const keys=patch||sameShape||kind==='FrozenObject'&&freshFrozenIds?.has(id)?null:new Set();");
else{
 const loop='    for (const { id, kind, data } of packet.nodes) if (!this.objects.has(id)) {',first='      const object = kind ===',decode="      if (kind === 'CityFeed') { /* Resolved after journal deltas below. */ }";
 assert(source.includes(loop));assert(source.includes(first));assert(source.includes(decode));
 candidate=source.replace(applyStart,`${applyStart}let freshPoints=null;`).replace(loop,`    for (const { id, kind, data, patch, tailPatch } of packet.nodes) if (!this.objects.has(id)) {\n      const point=kind==='FrozenObject'&&!patch&&!tailPatch&&Array.isArray(data)&&data.length===6&&data[0]==='x'&&data[2]==='y'&&data[4]==='z'&&typeof data[1]==='number'&&typeof data[3]==='number'&&typeof data[5]==='number';`).replace(first,"      const object = point ? {x:data[1],y:data[3],z:data[5]} : kind ===").replace(allocated,`${allocated}if(point)(freshPoints??=new Set()).add(id);`).replace(decode,`      if(kind==='FrozenObject'&&freshPoints?.delete(id)){ /* Numeric coordinates assigned during this apply's allocation. */ }\n${decode.replace('      if (','      else if (')}`);
}
writeFileSync(join(directory,'before.mjs'),absolute(source));writeFileSync(join(directory,'after.mjs'),absolute(candidate));
const modules={before:await import(pathToFileURL(join(directory,'before.mjs'))),after:await import(pathToFileURL(join(directory,'after.mjs')))};
const recording=deserialize(readFileSync('/tmp/suburban-round5-state-replay.bin')),results=[];
for(const mode of process.argv[3]?[process.argv[3]]:['before','after','after','before']){
 const {CityStateGraph,bindCityState}=modules[mode],graph=new CityStateGraph(),state=graph.apply(structuredClone(recording.initial));bindCityState(state.city);
 for(const message of structuredClone(recording.messages.slice(0,5)))graph.apply(message.packet);
 const times=[],cloneTimes=[],cpuAt=process.threadCpuUsage(),start=performance.now();let cloneMs=0,applyMs=0,cloneCpuUs=0,applyCpuUs=0;
 for(const original of recording.messages.slice(5)){
  const cpuStart=process.threadCpuUsage(),at=performance.now(),message=structuredClone(original),cloned=performance.now(),cpuCloned=process.threadCpuUsage();graph.apply(message.packet);const applied=performance.now(),cpuApplied=process.threadCpuUsage();
  cloneCpuUs+=cpuCloned.user+cpuCloned.system-cpuStart.user-cpuStart.system;applyCpuUs+=cpuApplied.user+cpuApplied.system-cpuCloned.user-cpuCloned.system;
  cloneMs+=cloned-at;applyMs+=applied-cloned;times.push(applied-cloned);cloneTimes.push(cloned-at);
 }
 const cpu=process.threadCpuUsage(cpuAt),wallMs=performance.now()-start;
 const checkpoint=new CityStateGraph().encode(state),fingerprint=createHash('sha256').update(JSON.stringify(checkpoint,(_key,value)=>ArrayBuffer.isView(value)?Array.from(value):value)).digest('hex');
 results.push({mode,packets:times.length,cloneMs,applyMs,wallMs,cloneCpuMs:cloneCpuUs/1000,applyCpuMs:applyCpuUs/1000,threadCpuMs:(cpu.user+cpu.system)/1000,fingerprint,times,cloneTimes});
}
assert.equal(new Set(results.map(row=>row.fingerprint)).size,1,'checkpoint values/IDs/aliases differ');
const result={node:process.version,variant,experiment:variant==='skip-cleanup'?'Skip old-field cleanup only for FrozenObject actually allocated in this apply, tracked in a packet-local lazily created Set of fresh FrozenObject IDs.':'Allocate exact six-slot numeric x/y/z FrozenObject as a literal and skip its repeated decode once via packet-local Set. Existing wire and IDs preserved; no changes to existing object updates.',scope:'Recorded real1x developed512 worker messages: initial legacy packet and first5worker packets outside timing,28deltas measured. CPU separated for structuredClone/apply; no source simulation, encoding, bind or hash in timing. Optional single-mode subprocess; no profiler.',directory,results};
writeFileSync(process.argv[2]||'/tmp/suburban-fresh-frozen-apply.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,results:results.map(({times,cloneTimes,...row})=>row)}));
