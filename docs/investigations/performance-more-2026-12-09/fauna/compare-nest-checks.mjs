import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
const url=new URL('../../../../js/city_fauna.js',import.meta.url);
const load=source=>import('data:text/javascript;base64,'+Buffer.from(source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_,q,path)=>`from ${q}${new URL(path,url).href}${q}`)).toString('base64'));
const before=await load(readFileSync('/tmp/suburban-more-fauna-baseline.js','utf8'));
const after=await load(readFileSync(url,'utf8'));
const packet=JSON.parse(readFileSync(process.argv[2]||'/tmp/suburban-developed-512/developed-state.json'));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const scrub=(value,seen=new Set())=>{
 if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value);
 if(value instanceof Map){for(const v of value.values())scrub(v,seen);return;}
 if(value instanceof Set){for(const v of value)scrub(v,seen);return;}
 for(const key of Object.keys(value))if(/Profile$/.test(key))value[key]=null;else if(!ArrayBuffer.isView(value))scrub(value[key],seen);
};
function run(name,Version){
 let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
 const state=new CityStateGraph().apply(structuredClone(packet));bindCityState(state.city);const city=state.city;
 city.createEntity=data=>{const e={id:state.nextId++,destroyed:false,...data};state.entities.push(e);return e;};
 city.fastForward=false;city.fastForward2=false;city.profileDiagnostics=false;city.staggerInitialTaskDecisions();
 city.fauna.treePerchSpot=Version.prototype.treePerchSpot;
 let pruneCpuMs=0,pruneWallMs=0,calls=0;
 city.fauna.pruneOrphanedNests=function(){const cpu=process.threadCpuUsage(),at=performance.now();Version.prototype.pruneOrphanedNests.call(this);const used=process.threadCpuUsage(cpu);pruneCpuMs+=(used.user+used.system)/1000;pruneWallMs+=performance.now()-at;calls++;};
 const steps=Number(process.argv[3]||1800),startMinute=city.minute,startNests=city.fauna.nests.size,startCpu=process.threadCpuUsage(),start=performance.now();
 for(let i=0;i<steps;i++)city.update(1/60);
 const used=process.threadCpuUsage(startCpu),wallMs=performance.now()-start;
 const records=map=>[...map].map(([id,value])=>[id,Object.fromEntries(Object.entries(value).filter(([key])=>key!=='entity'))]);
 const faunaHash=digest({animals:records(city.fauna.animals),nests:records(city.fauna.nests)});
 scrub(state);const stateHash=digest(new CityStateGraph().encode(state));
 return {name,steps,startMinute,endMinute:city.minute,startNests,endNests:city.fauna.nests.size,cpuMs:(used.user+used.system)/1000,wallMs,pruneCpuMs,pruneWallMs,calls,faunaHash,stateHash};
}
const rows=[];
for(const [name,{CityFauna}]of [['before',before],['after',after],['after',after],['before',before]]){const row=run(name,CityFauna);rows.push(row);console.log(JSON.stringify(row));}
assert.equal(new Set(rows.map(r=>r.faunaHash)).size,1);
assert.equal(new Set(rows.map(r=>r.stateHash)).size,1);
writeFileSync(process.argv[4]||new URL('./nest-checks-comparison.json',import.meta.url),JSON.stringify({node:process.version,baseline:'a697324',rows,scope:'Real restored developed city, same current simulation and only tree nest check implementation differs. ABBA, deterministic random. Hashes exclude diagnostic Profile fields. CPU includes timing wrappers; no browser, GPU or transport.'},null,2)+'\n');
