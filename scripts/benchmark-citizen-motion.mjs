// Isolated packet packing; excludes simulation, transport, rendering and FPS.
// Optional first argument selects a baseline checkout; trial order alternates.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {CITY_NEED_FIELDS,packCitizenMotion} from '../js/citizen_motion.js';

const current=fileURLToPath(new URL('../',import.meta.url)),baseline=resolve(process.argv[2]||current),iterations=2000;
const source=readFileSync(resolve(baseline,'js/city_sim_worker.js'),'utf8');
let before;
if(source.includes('function positions()')){
  const start=source.indexOf('function positions()'),end=source.indexOf('function vehiclePositions()');
  const vitalsStart=source.indexOf('function vitals()'),vitalsEnd=source.indexOf('function recordProfile(');
  if(start<0||end<start||vitalsStart<0||vitalsEnd<vitalsStart)throw Error('Baseline worker packing functions not found');
  // Run the baseline's actual loops, replacing only their city-state lookup.
  const bodies=(source.slice(start,end)+source.slice(vitalsStart,vitalsEnd)).replaceAll('state.city.citizens','citizens');
  const pack=new Function('citizens','CITY_NEED_FIELDS','includeNeeds',bodies+'\nreturn {positions:positions(),inside:interiorPositions(),needs:includeNeeds?vitals():null};');
  before=(people,includeNeeds)=>pack(people,CITY_NEED_FIELDS,includeNeeds);
}else{
  before=(await import(pathToFileURL(resolve(baseline,'js/citizen_motion.js')).href)).packCitizenMotion;
}

function fixture(population){
  return Array.from({length:population},(_,i)=>{
    const c={id:i+1,entity:{x:i%128+.25,y:Math.floor(i/128)+.75},path:i%3?[{}]:[],needs:Object.fromEntries(CITY_NEED_FIELDS.map((key,j)=>[key,(i+j)%101])),happiness:i%100,mood:i%30-15};
    if(i%7===0)c.indoorLocation={position:{x:c.entity.x,y:c.entity.y,z:i%4*3}};
    if(i%11===0)c.climbing={x:c.entity.x,y:c.entity.y,z:2};
    if(i%13===0)c.skybridgeZ=5;
    // Real restored residents have many optional fields, beyond these buffers.
    for(let j=0;j<80;j++)c[`unrelated${j}`]=j;
    return c;
  });
}

function run(pack,people,includeNeeds,count){
  let packet,sum=0;
  const started=process.threadCpuUsage?.()||process.cpuUsage();
  for(let i=0;i<count;i++){packet=pack(people,includeNeeds);sum+=packet.positions[(i%people.length)*4+1];}
  const cpu=process.threadCpuUsage?process.threadCpuUsage(started):process.cpuUsage(started),hash=createHash('sha256');
  for(const value of Object.values(packet))if(value)hash.update(Buffer.from(value.buffer));
  return {threadCpuMs:(cpu.user+cpu.system)/1000,checksum:hash.update(String(sum)).digest('hex')};
}

for(const population of [512,1024])for(const includeNeeds of [false,true]){
  const people=fixture(population),trials=[];
  run(before,people,includeNeeds,200);run(packCitizenMotion,people,includeNeeds,200);
  for(let i=0;i<4;i++){
    const trial={};
    for(const name of i%2?['after','before']:['before','after'])trial[name]=run(name==='before'?before:packCitizenMotion,people,includeNeeds,iterations);
    if(trial.before.checksum!==trial.after.checksum)throw Error('Citizen packet bytes changed');
    trials.push(trial);
  }
  console.log(JSON.stringify({current,baseline,population,includeNeeds,iterations,trials}));
}
