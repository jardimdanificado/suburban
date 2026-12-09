import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {CityStateGraph} from '../../../../js/city_state.js';
import {CitySanitation} from '../../../../js/city_sanitation.js';
import {CityGigs} from '../../../../js/city_gigs.js';

function fixture(){
 const city={minute:480,world:{width:32,height:32,revision:0,map:new Uint8Array(1024)},citizens:[]};
 city.sanitation=new CitySanitation(city);
 return {city,gigs:new CityGigs(city)};
}
function cleanup({city,gigs},i){
 const x=2+i%20,y=2+Math.floor(i/20)%20;
 city.sanitation.addStain({kind:'blood',scope:'street',x,y});
 gigs.cleanPublic({point:{x,y}});
}
const delivery=[];
for(const negotiated of [false,true]){
 const f=fixture(),sender=new CityStateGraph(),reader=new CityStateGraph(),root={city:f.city};
 const view=reader.apply(structuredClone(sender.encode(root,{omitTerrainErases:negotiated})));
 let consumed=0;
 for(let i=0;i<512;i++){
  cleanup(f,i);
  const batch=negotiated?structuredClone(f.city.sanitation.pendingTerrainErases.slice(0,256)):null;
  reader.apply(structuredClone(sender.encode(root,{omitTerrainErases:negotiated})));
  if(batch)view.city.sanitation.pendingTerrainErases.push(...batch);
  while(view.city.sanitation.pendingTerrainErases.length)consumed+=view.city.sanitation.pendingTerrainErases.splice(0,64).length;
  // Exactly the prefix accepted by the bridge is released on acknowledgment.
  if(batch)f.city.sanitation.pendingTerrainErases.splice(0,batch.length);
 }
 delivery.push({mode:negotiated?'fixed':'legacy',cleanups:512,consumed,repeated:consumed-512,authorityRetained:f.city.sanitation.pendingTerrainErases.length});
 assert.equal(consumed,negotiated?512:131328);
}
const scaling=[];
for(const count of [0,1000,10000,50000]){
 const f=fixture();for(let i=0;i<count;i++)cleanup(f,i);
 for(const omitTerrainErases of [false,true]){
  const encoder=new CityStateGraph(),root={city:f.city};encoder.encode(root,{omitTerrainErases});
  const samples=[];
  for(let i=0;i<16;i++){
   const cpuStart=process.threadCpuUsage(),at=performance.now();
   const packet=encoder.encode(root,{omitTerrainErases});const cpu=process.threadCpuUsage(cpuStart);
   samples.push({cpuMs:(cpu.user+cpu.system)/1000,wallMs:performance.now()-at,visited:encoder.lastEncodeVisited,changedNodes:packet.nodes.length});
  }
  scaling.push({count,mode:omitTerrainErases?'fixed':'legacy',meanCpuMs:samples.slice(4).reduce((n,s)=>n+s.cpuMs,0)/12,visited:samples.at(-1).visited,samples});
 }
}
const result={node:process.version,delivery,scaling,scope:'Same real addStain/cleanPublic producers and graph encoder/apply. Delivery loop models the acknowledged prefix; actual worker/bridge, interrupted observation, saves and legacy negotiation are covered by terrain_erase_delivery.test.mjs. CPU excludes WebGL and bridge overhead. Pending undelivered effects remain exportable and are not discarded.'};
await writeFile(new URL('./terrain-erase-comparison-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,scaling:scaling.map(({samples,...r})=>r)},null,2));
