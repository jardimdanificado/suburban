// Isolated scheduler-boundary CPU workload. Terminal histories are synthetic;
// calls use real work/pendingFor. Does not measure full city or FPS.
import {writeFileSync} from 'node:fs';
import {CityResourceExtraction} from '../../../../js/city_resource_extraction.js';
const outputPath=process.argv[2];
const city={minute:1000},ext=new CityResourceExtraction(city),building={id:1,type:'market',active:true,entity:{destroyed:false}},worker={id:2,entity:{destroyed:false}};
const original=ext.pendingFor;
function trial(count,workers,guarded){
 ext.orders=Array.from({length:count},(_,i)=>({id:`extraction:probe:${i}`,providerId:i%32+100,status:i%5===0?'completed':'cancelled',buildingId:500,quantity:1,delivered:1,shipmentIds:[],sourceIds:[]}));
 // All records are terminal; this is the exact result a maintained active-order
 // index would produce in this fixture. The full work method is otherwise real.
 ext.pendingFor=guarded?()=>[]:original;
 let undefinedResults=0;
 for(let i=0;i<workers*10;i++)ext.work(building,worker);
 const iterations=30,cpuStart=process.threadCpuUsage(),start=performance.now();
 for(let i=0;i<workers*iterations;i++)if(ext.work(building,worker)===undefined)undefinedResults++;
 const cpu=process.threadCpuUsage(cpuStart),wallMs=performance.now()-start;
 ext.pendingFor=original;
 return {count,workers,guarded,iterations,wallMs,threadCpuMs:(cpu.user+cpu.system)/1000,msPerWorkerMinute:wallMs/iterations,undefinedResults,expected:workers*iterations};
}
const results=[];for(const count of [0,512,2048,8192])for(const workers of [128,512])for(const guarded of [false,true,true,false])results.push(trial(count,workers,guarded));
let visited=0;ext.orders=Array.from({length:2048},(_,i)=>({id:i,get status(){visited++;return 'completed'},providerId:500}));for(let i=0;i<512;i++)ext.work(building,worker);
const output={node:process.version,fixture:'market worker, 0/512/2048/8192 terminal extraction orders; product extraction.work and pendingFor. 128/512 work calls model one productive minute. Synthetic history, not observed population or growth rate.',results,counting:{orders:2048,workers:512,visited,expected:2048*512},sourceCall:'city_economy.productionWork invokes extraction.work for every eligible worker except botanical_processor; extraction.work calls pendingFor before checking resource work',candidate:'runtime-only empty active-order index for a history containing only terminal orders; product untouched'};
if(outputPath)writeFileSync(outputPath,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
