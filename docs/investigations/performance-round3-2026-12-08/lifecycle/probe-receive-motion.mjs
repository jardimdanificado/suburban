import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {performance as clock} from 'node:perf_hooks';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
import {packCitizenMotion} from '../../../../js/citizen_motion.js';
import {packBoatRiders,packBoatTows} from '../../../../js/boat_rider_motion.js?v=shared-crossings-1';
import {packFishing} from '../../../../js/fishing_motion.js';
import {packBenchSeats} from '../../../../js/bench_seat_motion.js';
const root=resolve('.'),snapshot=process.argv[2]||'/tmp/suburban-developed-512/developed-state.json',packets=Number(process.argv[3]||300),out=process.argv[4];
const packet=JSON.parse(readFileSync(snapshot));for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const source=new CityStateGraph().apply(packet);bindCityState(source.city);source.city.fastForward=false;source.city.fastForward2=false;source.city.profileDiagnostics=false;
source.city.createEntity=data=>{const e={id:source.nextId++,destroyed:false,...data};source.entities.push(e);return e;};
let random=1337;Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/4294967296);
const initial=structuredClone(new CityStateGraph().encode(source)),recordings=[],counts={citizens:source.city.citizens.length,animals:source.city.fauna.animals.size,indoorRows:0,totalRows:0,stationaryAnimalSteps:0,totalAnimalSteps:0};
let previousAnimals=new Map();
for(let tick=0;tick<packets+40;tick++){
 for(let frame=0;frame<6;frame++)source.city.update(1/60);
 const c=source.city,{positions,inside,needs}=packCitizenMotion(c.citizens),vehicles=Float64Array.from([...c.vehicles.units.values()].filter(v=>v.active&&!v.scrapped&&v.entity).flatMap(v=>[v.id,v.x||0,v.y||0,v.altitude||0,v.angle||0]));
 const animals=Float64Array.from([...c.fauna.animals.values()].filter(a=>a.entity&&!a.entity.destroyed).flatMap(a=>[a.id,a.x??a.entity.x??0,a.y??a.entity.y??0,a.angle||0,a.dead?5:({idle:0,walk:1,eat:2,sleep:3,flee:4}[a.state]??0),a.altitude||0]));
 for(let i=0;i<inside.length;i+=4){counts.totalRows++;if(Number.isFinite(inside[i+1]))counts.indoorRows++;}
 for(let i=0;i<animals.length;i+=6){const id=animals[i],row=Array.from(animals.slice(i,i+6)),old=previousAnimals.get(id);counts.totalAnimalSteps++;if(old&&old[1]===row[1]&&old[2]===row[2]&&old[3]===row[3])counts.stationaryAnimalSteps++;previousAnimals.set(id,row);}
 recordings.push({positions,inside,needs,vehicles,animals,boatRiders:packBoatRiders(c.citizens),boatTows:packBoatTows(c.citizens),fishing:packFishing(c.citizens),benchSeats:packBenchSeats(c.citizens),tick,elapsed:tick*.1});
}
const directory=mkdtempSync(join(tmpdir(),'suburban-receive-probe-')),original=readFileSync(resolve(root,'js/city_sim_bridge.js'),'utf8');
const needle='    const sample=bridge.motionSamples.get(id);\n    if(sample){';
assert(original.includes(needle));
const candidateKind=process.env.SUBURBAN_RECEIVE_CANDIDATE||'outside';
let candidate=original.replace(needle,`    const sample=bridge.motionSamples.get(id);
    if(!position&&!sample?.indoorPose&&!bridge.interiorMotion.has(id)&&!sample?.points?.some(point=>point.indoor)){
      if(sample){sample.indoorPose=null;const points=sample.points,last=points?.at(-1);if(last){last.indoor=false;last.z=0;if(points.length===2&&points[0].indoor===undefined){points[0].indoor=false;points[0].z=0;}}}
      if(c._renderInside!==false||c._renderIndoorPosition!==null)renderIndoorPosition(c,null);
      continue;
    }
    if(sample){`);
if(candidateKind==='animals'){
 const branch='      if (reset) { a.x = x; a.y = y; a.entity.x = x; a.entity.y = y; a.angle = angle; }\n      else { sampleVehicleMotion(motion, now); a.x = a.entity.x; a.y = a.entity.y; }';
 assert(original.includes(branch));
 candidate=original.replace(branch,`      motion.stationary=!reset&&a.entity.x===x&&a.entity.y===y&&a.angle===angle&&motion.points.every(point=>point.x===x&&point.y===y&&point.angle===angle);
      if(motion.stationary){if(motion.points.length>2)motion.points.splice(0,motion.points.length-2);motion.previous=null;}
      if (reset) { a.x = x; a.y = y; a.entity.x = x; a.entity.y = y; a.angle = angle; }
      else if(!motion.stationary){ sampleVehicleMotion(motion, now); a.x = a.entity.x; a.y = a.entity.y; }`).replace("for(const motion of this.animalMotion.values())if(!motion.snap){", "for(const motion of this.animalMotion.values())if(!motion.snap&&!motion.stationary){");
}
const absolute=source=>source.replace(/from (['"])(\.\/[^'"]+)\1/g,(_,quote,path)=>`from ${quote}${new URL(path,pathToFileURL(resolve(root,'js/city_sim_bridge.js'))).href}${quote}`);
writeFileSync(join(directory,'before.mjs'),absolute(original));writeFileSync(join(directory,'after.mjs'),absolute(candidate));
let now=1000;Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
const classes={};for(const label of ['before','after'])classes[label]=(await import(pathToFileURL(join(directory,`${label}.mjs`)))).CitySimulationBridge;
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex'),results=[];
for(const label of ['before','after','after','before']){
 const copy=new CityStateGraph().apply(structuredClone(initial));bindCityState(copy.city);
 const bridge=new classes[label]({city:copy.city,entities:copy.entities,nextId:copy.nextId,time:{paused:false},changed(){},notice(){}});
 for(const c of copy.city.citizens)bridge.motionSamples.set(c.id,{id:c.id,citizen:c,entity:c.entity,city:copy.city,from:{...c.entity},to:{...c.entity}});
 const trajectory=[],samples=[];let receiveMs=0,interpolateMs=0,measuredCpuUs=0;const cpu=process.threadCpuUsage();
 for(let tick=0;tick<recordings.length;tick++){
  now=1000+tick*100;const tickCpu=process.threadCpuUsage(),start=clock.now();bridge.receiveMotion(recordings[tick]);const received=clock.now();
  for(let frame=0;frame<6;frame++)bridge.interpolate(now+frame*100/6);
  const done=clock.now();
  if(tick>=40){const tickUsed=process.threadCpuUsage(tickCpu);measuredCpuUs+=tickUsed.user+tickUsed.system;receiveMs+=received-start;interpolateMs+=done-received;samples.push(done-start);}
  trajectory.push(hash({people:copy.city.citizens.map(c=>[c.id,c.entity.x,c.entity.y,c._renderInside,c._renderIndoorPosition]),animals:[...copy.city.fauna.animals.values()].map(a=>[a.id,a.x,a.y,a.angle,a._renderMoving])}));
 }
 const used=process.threadCpuUsage(cpu);samples.sort((a,b)=>a-b);
 results.push({label,packets,receiveMs,interpolateMs,totalMs:receiveMs+interpolateMs,measuredThreadCpuMs:measuredCpuUs/1000,cpuIncludingHashesMs:(used.user+used.system)/1000,p95Ms:samples[Math.floor(samples.length*.95)],trajectoryHash:hash(trajectory),activeCitizenMotion:bridge.motion.size,animalMotion:bridge.animalMotion.size});
}
assert.equal(new Set(results.map(r=>r.trajectoryHash)).size,1,'visual trajectory must match');
const output={node:process.version,snapshot,candidateKind,counts,results,scope:'Real developed city restored once, real simulation records packets then replay only bridge receive+six interpolate samples. Geometry/tasks otherwise frozen at start like between graph packets. ABBA. Timing and measuredThreadCpu exclude source simulation, cloning, hashing, initial graph; cpuIncludingHashes is diagnostic only. Candidate is isolated in /tmp, product unchanged. No GPU/FPS.'};
if(out)writeFileSync(out,JSON.stringify(output,null,2));console.log(JSON.stringify(output));
