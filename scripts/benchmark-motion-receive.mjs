// Synthetic, deterministic main-thread workload: real bridge and pose helpers,
// 100 ms worker packets plus six render samples per packet. No simulation/GPU.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance as clock} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||fileURLToPath(new URL('../',import.meta.url)));
const {CitySimulationBridge}=await import(pathToFileURL(resolve(root,'js/city_sim_bridge.js')).href);
const {TILE_FLOOR}=await import(pathToFileURL(resolve(root,'js/world_gen.js')).href);
const population=Number(process.env.SUBURBAN_BENCH_POPULATION)||1024;
const packets=Number(process.env.SUBURBAN_BENCH_PACKETS)||600;
let now=1000;
Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
function fixture(moving,indoors){
 const citizens=Array.from({length:population},(_,i)=>({id:i+1,needs:{},path:[],entity:{x:10.5+i%16,y:10.5+Math.floor(i/16)},
  ...(indoors?{indoorLocation:{buildingId:1,position:{x:10.5+i%16,y:10.5+Math.floor(i/16),z:0}}}:{})}));
 const byId=new Map(citizens.map(c=>[c.id,c])),counts={passes:0,lookups:0,collision:0};
 const iterator=citizens[Symbol.iterator].bind(citizens);
 citizens[Symbol.iterator]=()=>{counts.passes++;return iterator();};
 const blocked=new Uint8Array(128*128);
 const city={citizens,world:{width:128,height:128,revision:1,getTile:()=>TILE_FLOOR},occupied:new Set(),obstacleRevision:1,
  society:{citizen(id){counts.lookups++;return byId.get(id);}},vehicles:{units:new Map()},
  _ensureBlockedGrid(){counts.collision++;return blocked;}};
 const bridge=new CitySimulationBridge({city,entities:citizens.map(c=>c.entity),nextId:population+1,time:{paused:false},changed(){},notice(){}});
 for(const c of citizens)bridge.motionSamples.set(c.id,{id:c.id,citizen:c,entity:c.entity,city,from:{...c.entity},to:{...c.entity}});
 const packet={positions:new Float64Array(population*4),inside:new Float64Array(indoors?population*4:0),
  boatRiders:Float64Array.from(citizens.flatMap(c=>[c.id,0,0])),boatTows:new Float64Array(),fishing:new Float64Array(),benchSeats:[],vehicles:new Float64Array(),tick:0,elapsed:0};
 function prepare(tick){
  packet.tick=tick;packet.elapsed=tick/10;
  for(let i=0;i<population;i++){
   const active=i<population*moving,phase=tick%80,offset=active?(phase<=40?phase:80-phase)*.025:0;
   const x=10.5+i%16+offset,y=10.5+Math.floor(i/16);
   packet.positions.set([i+1,x,y,+active],i*4);
   if(indoors)packet.inside.set([i+1,x,y,phase%3*.2],i*4);
  }
 }
 return{bridge,citizens,counts,packet,prepare};
}
const results=[];
for(const [scenario,moving,indoors]of [['idle',0,false],['mixed',.25,false],['moving',1,false],['indoors',1,true]]){
 const {bridge,citizens,counts,packet,prepare}=fixture(moving,indoors);
 const samples=[],trajectory=[];let receiveMs=0,frameMs=0;
 for(let tick=0;tick<packets+100;tick++){
  now=1000+tick*100;prepare(tick);
  if(tick===100)for(const key of Object.keys(counts))counts[key]=0;
  const start=clock.now();bridge.receiveMotion(packet);const received=clock.now();
  for(let frame=0;frame<6;frame++)bridge.interpolate(now+frame*100/6);
  const end=clock.now();
  if(tick>=100){receiveMs+=received-start;frameMs+=end-received;samples.push(end-start);}
  trajectory.push(...[citizens[0],citizens.at(-1)].map(c=>[c.entity.x,c.entity.y,c._renderInside,c._renderIndoorPosition]));
 }
 const checksum=createHash('sha256').update(JSON.stringify({trajectory,final:citizens.map(c=>[c.id,c.entity.x,c.entity.y,c._renderInside,c._renderIndoorPosition,c.boatClass,c.fishingPose,c.seated])})).digest('hex');
 samples.sort((a,b)=>a-b);
 results.push({scenario,moving,indoors,packets,receiveMs,frameMs,totalMs:receiveMs+frameMs,p50:samples[Math.floor(samples.length*.5)],p95:samples[Math.floor(samples.length*.95)],max:samples.at(-1),counts,activeCitizens:bridge.motion.size,maxOutdoorPoints:Math.max(...[...bridge.motionSamples.values()].map(s=>s.points?.length||0)),maxIndoorPoints:Math.max(0,...[...bridge.interiorMotion.values()].map(s=>s.points?.length||0)),checksum});
}
console.log(JSON.stringify({root,population,framesPerPacket:6,results}));
