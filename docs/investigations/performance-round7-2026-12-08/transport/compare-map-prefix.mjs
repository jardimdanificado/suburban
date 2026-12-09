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
const candidate=source.replace(needle, "      else if (kind === 'Map') {\n        let start=0;\n        if(object.clear===Map.prototype.clear&&object.set===Map.prototype.set){\n          const size=Object.getOwnPropertyDescriptor(Map.prototype,'size').get.call(object);\n          if(size*2<=data.length){\n            let matches=true;\n            for(const [key,value] of Map.prototype.entries.call(object)){\n              if(!Object.is(key,resolve(data[start]))||!Object.is(value,resolve(data[start+1]))){matches=false;break;}\n              start+=2;\n            }\n            if(!matches){object.clear();start=0;}\n          }else object.clear();\n        }else object.clear();\n        for(let i=start;i<data.length;i+=2)object.set(resolve(data[i]),resolve(data[i+1]));\n      }");
const absolute=text=>text.replace(/from (['"])(\.\/[^'"]+)\1/g,(_whole,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(sourceFile)).href}${quote}`);
writeFileSync(join(directory,'before.mjs'),absolute(source));writeFileSync(join(directory,'after.mjs'),absolute(candidate));
const modules={before:await import(pathToFileURL(join(directory,'before.mjs'))),after:await import(pathToFileURL(join(directory,'after.mjs')))};
const original=deserialize(readFileSync('/tmp/suburban-round5-state-replay.bin'));
const compact=original,counts={format:"unchanged full Maps; verify receiver prefix against full wire"};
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
const output={node:process.version,head:'8d18e67',scope:'Recorded real worker1x developed512, legacy full wire unmodified. Initial+5warm packets outside timing;28graph deltas applied after precloning. Receiver validates actual Map entries vs incoming prefix. GC outside timing.',counts,results,cloneResults};
writeFileSync(process.argv[2]||'docs/investigations/performance-round7-2026-12-08/transport/map-prefix-prototype.json',JSON.stringify(output,null,2));console.log(JSON.stringify({...output,results:results.map(({times,...r})=>r)}));
