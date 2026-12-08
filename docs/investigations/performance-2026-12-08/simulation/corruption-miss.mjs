import {writeFileSync} from 'node:fs';
import {CityJustice} from '../../../../js/city_justice.js';
const city={minute:1000,citizens:[],politics:{corruption:[]}},justice=new CityJustice(city);
const records=Array.from({length:8192},(_,i)=>({id:i+1,type:'assault',status:'closed',details:{},evidence:[],witnesses:[]}));
const original=justice.syncCorruptionOutcome;
function guarded(record){if(record.details?.corruptionCaseId==null)return;return original.call(this,record);}
const results=[];
for(const size of [0,32,128]){
 city.politics.corruption=Array.from({length:size},(_,i)=>({id:i+1,convictedIds:[]}));
 for(const guard of [false,true,true,false]){
  const method=guard?guarded:original;for(let i=0;i<10;i++)for(const record of records)method.call(justice,record);
  const iterations=100,cpuStart=process.threadCpuUsage(),at=performance.now();for(let i=0;i<iterations;i++)for(const record of records)method.call(justice,record);
  const cpu=process.threadCpuUsage(cpuStart);results.push({cases:records.length,corruption:size,guarded:guard,iterations,wallMs:performance.now()-at,threadCpuMs:(cpu.user+cpu.system)/1000});
 }
}
let predicateCalls=0;city.politics.corruption=Array.from({length:128},(_,i)=>({get id(){predicateCalls++;return i+1}}));for(const record of records)original.call(justice,record);
const output={node:process.version,fixture:'8192 closed non-corruption records; method syncCorruptionOutcome only; product corruption retention cap128; 100 warmed batches per timing',results,counting:{cases:8192,corruption:128,predicateCalls,expected:8192*128},interpretation:'precise new avoidable mechanism; full justice backlog growth was already documented in performance-lod-32.md; no whole-simulation speedup claim',candidate:'runtime-only early guard for absent corruptionCaseId; product untouched'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(output,null,2));console.log(JSON.stringify(output));
