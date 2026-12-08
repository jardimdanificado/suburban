import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [beforeRoot,afterRoot,out]=process.argv.slice(2);
if(!beforeRoot||!afterRoot)throw Error('Usage: node compare-route-scope.mjs BEFORE_ROOT AFTER_ROOT [OUTPUT]');
const sources=await Promise.all([beforeRoot,afterRoot].map(root=>import(pathToFileURL(`${root}/server/world_server.mjs`))));
const results=[];
for(const count of [8,32,64,128]){
 const variants=sources.map(({WorldServer},index)=>{
  const world=new WorldServer(),requests=[];
  for(let i=0;i<count;i++){
   const cityId=`city-${i}`;
   world.cities.set(cityId,{cityId,online:true,minute:1440,name:cityId,summary:{population:512},port:{x:i,y:1},goods:{trigo:{price:12}}});
  }
  world.request=async(cityId,method,args)=>{requests.push([cityId,method,args]);return {ok:true,value:null};};
  return {mode:index?'after':'before',world,requests,blocks:[]};
 });
 for(const v of variants)for(let i=0;i<2;i++){v.world.autonomousMigrationDays.clear();await v.world._processAutonomousMigrations();v.requests.length=0;}
 for(const index of [0,1,1,0,0,1,1,0]){
  const v=variants[index];v.world.autonomousMigrationDays.clear();v.requests.length=0;
  const cpu=process.threadCpuUsage(),at=performance.now();
  await v.world._processAutonomousMigrations();
  const wallMs=performance.now()-at,usage=process.threadCpuUsage(cpu);
  v.blocks.push({wallMs,threadCpuMs:(usage.user+usage.system)/1000});
 }
 for(const v of variants){
  const state={requests:v.requests,days:[...v.world.autonomousMigrationDays],transfers:[...v.world.transfers],history:v.world.history};
  results.push({count,mode:v.mode,requests:v.requests.length,blocks:v.blocks,wallMeanMs:v.blocks.reduce((n,b)=>n+b.wallMs,0)/v.blocks.length,threadCpuMeanMs:v.blocks.reduce((n,b)=>n+b.threadCpuMs,0)/v.blocks.length,hash:createHash('sha256').update(JSON.stringify(state)).digest('hex')});
 }
 assert.equal(results.at(-1).hash,results.at(-2).hash,'migration requests/order/state differ');
}
const result={node:process.version,scope:'Actual autonomous-migration pass, all online cities due for daily review. Requests immediately return no eligible resident; no network, sockets, disk, rendering, source simulation or hash in timing. Every destination/order and state are hashed after timing. ABBA ABBA after two warmups per source.',results};
if(out)writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
