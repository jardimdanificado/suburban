// CPU probe of real extraction.work on non-extraction workers. An optional
// baseline module path supplies the previous CityResourceExtraction class.
// Each worker minute advances city.minute, including the candidate's history
// audit. Synthetic terminal orders demonstrate scale, not city growth or FPS.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {CityResourceExtraction as Candidate} from '../js/city_resource_extraction.js';
const baseline=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2])).href):null;
const variants=baseline?{before:baseline.CityResourceExtraction,after:Candidate}:{after:Candidate};
const iterations=Number(process.env.SUBURBAN_BENCH_ORDER_MINUTES)||60;
function trial(Extraction,count,workers){
 const city={minute:1000},extraction=new Extraction(city),building={id:1,type:'market',active:true,entity:{destroyed:false}},worker={id:2,entity:{destroyed:false}};
 extraction.orders=Array.from({length:count},(_,i)=>({id:`past:${i}`,providerId:i%32+100,status:i%5===0?'completed':'cancelled',buildingId:500,quantity:1,delivered:1,shipmentIds:[],sourceIds:[]}));
 extraction.orders.push({id:'active:first',providerId:99,status:'extracting'},{id:'active:other',providerId:98,status:'waiting-worker'},{id:'active:second',providerId:99,status:'waiting-source'});
 for(let minute=0;minute<10;minute++){city.minute++;for(let i=0;i<workers;i++)extraction.work(building,worker);}
 let undefinedResults=0;const cpuStart=process.threadCpuUsage(),at=performance.now();
 for(let minute=0;minute<iterations;minute++){city.minute++;for(let i=0;i<workers;i++)if(extraction.work(building,worker)===undefined)undefinedResults++;}
 const wallMs=performance.now()-at,cpu=process.threadCpuUsage(cpuStart),selected=extraction.pendingFor(99).map(o=>o.id);
 return {count,workers,iterations,wallMs,threadCpuMs:(cpu.user+cpu.system)/1000,msPerWorkerMinute:wallMs/iterations,undefinedResults,checksum:createHash('sha256').update(JSON.stringify({selected,undefinedResults,minute:city.minute})).digest('hex')};
}
const results=[];for(const count of [0,512,2048,8192])for(const workers of [128,512])for(const name of baseline?['before','after','after','before']:['after'])results.push({variant:name,...trial(variants[name],count,workers)});
const comparisons=[];if(baseline)for(const count of [0,512,2048,8192])for(const workers of [128,512]){const rows=results.filter(r=>r.count===count&&r.workers===workers),mean=variant=>rows.filter(r=>r.variant===variant).reduce((n,r)=>n+r.threadCpuMs/r.iterations,0)/2;comparisons.push({count,workers,beforeCpuMsPerMinute:mean('before'),afterCpuMsPerMinute:mean('after'),sameChecksum:new Set(rows.map(r=>r.checksum)).size===1});}
const output={node:process.version,baselineModule:process.argv[2]||null,workload:'real extraction.work and pendingFor; 3 active orders of other providers plus synthetic terminal history; minute advances once per worker batch; no full-city or FPS claim',results,comparisons};
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(output,null,2));console.log(JSON.stringify(output));
