// Isolated CPU scaling probe. Uses the real justice scheduler and a real crimeRecord
// schema, then expands already-closed records synthetically. No FPS claim.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd()),out=process.argv[3];
const load=name=>import(pathToFileURL(resolve(root,'js',name)).href);
const {CitySimulation}=await load('city_simulation.js'),{World}=await load('world.js');
let nextId=1;const city=new CitySimulation({world:new World(1,1337,128),population:32,seed:1337,createEntity:d=>({id:nextId++,destroyed:false,...d})});city.initialize();
city.minute=481;const justice=city.justice;
const template=structuredClone(justice.crimeRecord('assault',null,null,{}, {observe:false}));template.status='closed';template.closedAt=city.minute;
const original=justice.syncCorruptionOutcome;
const checksum=records=>createHash('sha256').update(JSON.stringify(records)).digest('hex');
function fixture(count,corruption){justice.cases=Array.from({length:count},(_,i)=>({...structuredClone(template),id:i+1}));justice.nextCaseId=count+1;justice._caseIndex=null;city.politics.corruption=Array.from({length:corruption},(_,i)=>({id:i+1,convictedIds:[]}));}
function run(count,corruption,guarded){
 fixture(count,corruption);const startMinute=city.minute,before=checksum(justice.cases);
 justice.syncCorruptionOutcome=guarded?function(r){if(r.details?.corruptionCaseId==null)return;return original.call(this,r);}:original;
 for(let i=0;i<30;i++){city.minute++;justice.updateMinute();}
 const iterations=Math.max(40,Math.floor(400000/count)),times=[];const cpuStart=process.threadCpuUsage(),start=performance.now();
 for(let i=0;i<iterations;i++){const at=performance.now();city.minute++;justice.updateMinute();times.push(performance.now()-at);}
 const wallMs=performance.now()-start,cpu=process.threadCpuUsage(cpuStart);times.sort((a,b)=>a-b);
 const after=checksum(justice.cases);justice.syncCorruptionOutcome=original;
 return {count,corruption,guarded,iterations,startMinute,wallMs,threadCpuMs:(cpu.user+cpu.system)/1000,meanMs:wallMs/iterations,p50Ms:times[times.length>>1],p95Ms:times[Math.floor(times.length*.95)],unchangedCases:before===after};
}
const results=[];
for(const count of [256,2048,8192,32768])for(const corruption of [0,128])for(const guarded of [false,true,true,false])results.push(run(count,corruption,guarded));
// Count predicate invocations separately; counting wrappers are outside timed runs.
fixture(8192,128);let corruptionPredicates=0;const originalFind=city.politics.corruption.find;
city.politics.corruption.find=function(callback,...rest){return originalFind.call(this,(...args)=>{corruptionPredicates++;return callback(...args)},...rest)};
city.minute=481;justice.lastMinute=null;justice.updateMinute();
const output={root,node:process.version,fixture:'32 real citizens, real crimeRecord schema; synthetic expansion of closed assault records; 0/128 corruption records (128 is product retention cap)',timing:'justice.updateMinute only; 30 warmups per scenario; no state encode, rendering or city.update',results,counting:{cases:8192,corruption:128,corruptionPredicates,expected:8192*128},guard:'experimental runtime wrapper: skip syncCorruptionOutcome only when details.corruptionCaseId is null/undefined; product untouched'};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
