import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {deserialize} from 'node:v8';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sourceFile=resolve('js/city_state.js'),source=readFileSync(sourceFile,'utf8'),directory=mkdtempSync(join(tmpdir(),'suburban-map-append-'));
const needle="      else if (kind === 'Map') { object.clear(); for (let i = 0; i < data.length; i += 2) object.set(resolve(data[i]), resolve(data[i + 1])); }";
assert(source.includes(needle));
const candidate=source.replace('for (const { id, kind, data, patch, tailPatch } of packet.nodes)', 'for (const { id, kind, data, patch, tailPatch, append } of packet.nodes)').replace(needle,"      else if (kind === 'Map') {if(append){const previous=this.previous.get(id);if(previous?.kind!=='Map')throw Error('Missing Map baseline');for(let i=0;i<data.length;i+=2)object.set(resolve(data[i]),resolve(data[i+1]));this.previous.set(id,{kind,data:previous.data.concat(data)});continue;} object.clear(); for (let i = 0; i < data.length; i += 2) object.set(resolve(data[i]), resolve(data[i + 1])); }");
const absolute=text=>text.replace(/from (['"])(\.\/[^'"]+)\1/g,(_whole,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(sourceFile)).href}${quote}`);
writeFileSync(join(directory,'before.mjs'),absolute(source));writeFileSync(join(directory,'after.mjs'),absolute(candidate));
const modules={before:await import(pathToFileURL(join(directory,'before.mjs'))),after:await import(pathToFileURL(join(directory,'after.mjs')))};
const original=deserialize(readFileSync('/tmp/suburban-round5-state-replay.bin'));
const compact=structuredClone(original),previous=new Map(),counts={maps:0,appends:0,omittedSlots:0,beforeBytes:0,afterBytes:0};
for(const packet of [compact.initial,...compact.messages.map(m=>m.packet)]){
 for(const node of packet.nodes)if(node.kind==='Map'){
  const old=previous.get(node.id),data=node.data;previous.set(node.id,data);counts.maps++;
  if(old&&old.length<data.length&&old.length>=8&&old.every((v,i)=>Object.is(v,data[i]))){counts.beforeBytes+=Buffer.byteLength(JSON.stringify(node));node.data=data.slice(old.length);node.append=true;counts.appends++;counts.omittedSlots+=old.length;counts.afterBytes+=Buffer.byteLength(JSON.stringify(node));}
 }
 for(const id of packet.removed)previous.delete(id);
}
const results=[];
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
const cloneResults=[];
for(const mode of ['before','after','after','before']){
 const input=(mode==='before'?original:compact).messages.slice(5);globalThis.gc?.();const cpuAt=process.threadCpuUsage(),at=performance.now();let cloned;for(const message of input)cloned=structuredClone(message);const cpu=process.threadCpuUsage(cpuAt);cloneResults.push({mode,wallMs:performance.now()-at,cpuMs:(cpu.user+cpu.system)/1000});
}
const output={node:process.version,head:'8e7f872',scope:'Recorded real worker1x developed512. Initial+5warm packets outside timing;28graph deltas applied after all recording cloning. Prototype Map append only exact prefix at least8slots, all other mutations use original full map. Clone measured independently, GC outside timing.',counts,results,cloneResults};
writeFileSync(process.argv[2]||'/tmp/suburban-map-append-results.json',JSON.stringify(output,null,2));console.log(JSON.stringify({...output,results:results.map(({times,...r})=>r)}));
