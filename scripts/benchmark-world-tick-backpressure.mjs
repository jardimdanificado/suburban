// Controlled slow-request reproduction: eight timer attempts arrive before a
// pilot reservation resolves. Runs all real world phases; only the city request
// boundary is simulated. Counts redundant commands, not realtime throughput.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const current=fileURLToPath(new URL('../',import.meta.url)),baseline=resolve(process.argv[2]||current);
const results=[];
for(const [name,root] of [['before',baseline],['after',current]]){
  const {WorldServer}=await import(pathToFileURL(resolve(root,'server/world_server.mjs')).href);
  const world=new WorldServer({now:()=>0}),requests=[];let release;
  const blocked=new Promise(resolve=>{release=resolve;});
  for(const cityId of ['origin','destination'])world.cities.set(cityId,{cityId,online:true,minute:100,summary:{population:24}});
  const transfer={id:'slow',kind:'goods',status:'scheduled',originCityId:'origin',destinationCityId:'destination',departureMinute:1,arrivalMinute:500,
    payload:{crewTransferId:'pilot',shipments:[{id:'cargo'}]}};
  world.transfers.set(transfer.id,transfer);
  world.request=async(cityId,method,args)=>{
    requests.push({cityId,method,args});
    if(method==='reserveWorldBoatCrew'){await blocked;return {ok:true,value:{ready:true,citizenId:7}};}
    return {ok:true,value:true};
  };
  const ticks=Array.from({length:8},()=>world.tick());
  const simultaneousReservations=requests.filter(r=>r.method==='reserveWorldBoatCrew').length;
  release();await Promise.all(ticks);
  const counts={};for(const request of requests)counts[request.method]=(counts[request.method]||0)+1;
  results.push({name,root,timerAttempts:8,simultaneousReservations,requests:requests.length,counts,status:transfer.status,
    ledgerHash:createHash('sha256').update(JSON.stringify(world._ledgerPayload())).digest('hex')});
}
if(results[0].ledgerHash!==results[1].ledgerHash)throw Error('World ledgers differ');
console.log(JSON.stringify({scenario:'eight-overlapping-ticks-with-a-blocked-pilot-reservation',results}));
