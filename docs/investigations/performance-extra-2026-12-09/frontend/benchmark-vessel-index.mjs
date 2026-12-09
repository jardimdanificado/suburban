// node benchmark-vessel-index.mjs [repository root] [three.module.mjs] [frames/sample]
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]||fileURLToPath(new URL('../../../../',import.meta.url))),threePath=resolve(process.argv[3]||'/tmp/suburban-three-0.160.0.mjs'),frames=Number(process.argv[4]||30),samples=5,warmupFrames=80,countOnly=process.env.SUBURBAN_WATERCRAFT_COUNT_ONLY==='1';
const [RealTHREE,{World},{CitySimulation},{WorldNetCoordinator},{syncCityWatercraft}]=await Promise.all([
 import(pathToFileURL(threePath)),...['world.js','city_simulation.js','world_net.js','city_watercraft_renderer.js'].map(name=>import(pathToFileURL(name==='city_watercraft_renderer.js'&&process.env.SUBURBAN_WATERCRAFT_MODULE?resolve(process.env.SUBURBAN_WATERCRAFT_MODULE):resolve(root,'js',name))))
]);
let nextId=1,seed=1337;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const world=new World(1,1337,128),city=new CitySimulation({world,population:24,startFoundingWorks:false,createEntity:description=>({id:nextId++,destroyed:false,...description})});city.initialize();city.municipalIdentity=null;
const coordinator=new WorldNetCoordinator({cityId:'own',cityGetter:()=>({city,world})});coordinator.attachCity(city,world,{});coordinator.setConnected(true,'ws://test');city.municipalIdentity=null;
let extrudes=0,shapes=0,disposals=0,tileReads=0;
const THREE={...RealTHREE,ExtrudeGeometry:class extends RealTHREE.ExtrudeGeometry{constructor(...args){super(...args);extrudes++;}},ShapeGeometry:class extends RealTHREE.ShapeGeometry{constructor(...args){super(...args);shapes++;}}};
const dispose=RealTHREE.BufferGeometry.prototype.dispose;RealTHREE.BufferGeometry.prototype.dispose=function(){disposals++;return dispose.call(this);};
const getTile=world.getTile.bind(world);world.getTile=(...args)=>{tileReads++;return getTile(...args);};
const renderer={scene:new THREE.Group(),worldCoordinator:coordinator,waterTime:0},result={node:process.version,three:RealTHREE.REVISION,root,frames,samples,warmupFrames:countOnly?8:warmupFrames,countOnly,seed:1337,preset:1,mapSize:128,population:24,rendererModule:resolve(process.env.SUBURBAN_WATERCRAFT_MODULE||resolve(root,'js/city_watercraft_renderer.js')),rendererSourceSHA256:createHash('sha256').update(readFileSync(process.env.SUBURBAN_WATERCRAFT_MODULE||resolve(root,'js/city_watercraft_renderer.js'))).digest('hex'),scenarios:[]};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const reset=()=>{extrudes=shapes=disposals=tileReads=0;};
for(const count of [32,64,128,256]){
 coordinator.adoptWelcome({cities:Array.from({length:count-1},(_,i)=>({cityId:`remote-${i}`,port:{x:1,y:2},minute:0}))});
 for(let i=0;i<(countOnly?8:warmupFrames);i++)syncCityWatercraft(renderer,THREE,city,world);
 let valuesCalls=null,vesselVisits=null;
 if(countOnly){
  const oldValues=coordinator.vessels.values;valuesCalls=vesselVisits=0;
  coordinator.vessels.values=function*(){valuesCalls++;for(const value of oldValues.call(this)){vesselVisits++;yield value;}};
  syncCityWatercraft(renderer,THREE,city,world);delete coordinator.vessels.values;
 }
 const measurements=[];
 for(let sample=0;sample<(countOnly?0:samples);sample++){
  reset();const cpuStart=process.threadCpuUsage(),wallStart=performance.now();
  for(let frame=0;frame<frames;frame++)syncCityWatercraft(renderer,THREE,city,world);
  const wallMs=performance.now()-wallStart,cpu=process.threadCpuUsage(cpuStart);
  measurements.push({cpuMsPerFrame:(cpu.user+cpu.system)/1000/frames,wallMsPerFrame:wallMs/frames,extrudesPerFrame:extrudes/frames,shapesPerFrame:shapes/frames,geometryDisposalsPerFrame:disposals/frames,tileReadsPerFrame:tileReads/frames});
 }
 const cpu=measurements.map(sample=>sample.cpuMsPerFrame).sort((a,b)=>a-b),visuals=[...renderer.portVesselVisuals].map(([id,group])=>[id,group.userData.kind,group.position.toArray(),group.rotation.y]),moorings=[...renderer.vesselMoorings];
 result.scenarios.push({cities:count,globalVessels:coordinator.vessels.size,valuesCalls,vesselVisits,localBoats:[...city.vehicles.units.values()].filter(v=>v.boatClass&&!v.scrapped&&!v.entity?.destroyed).length,renderedVessels:visuals.length,moorings:moorings.length,visualsHash:hash(visuals),mooringsHash:hash(moorings),medianCpuMsPerFrame:cpu[Math.floor(cpu.length/2)],measurements});
}
// Free an occupied slot while the remaining boats retain their cached positions.
const removed=[...renderer.portVesselVisuals.keys()].find(id=>coordinator.vessels.has(id)),waiting=[...coordinator.vessels.values()].find(v=>v.currentPortId==='own:port'&&!renderer.portVesselVisuals.has(v.id));
coordinator.vessels.delete(removed);reset();syncCityWatercraft(renderer,THREE,city,world);
result.slotFreed={removed,waiting:waiting?.id,waitingNowVisible:renderer.portVesselVisuals.has(waiting?.id),renderedVessels:renderer.portVesselVisuals.size,extrudes,shapes,tileReads};
console.log(JSON.stringify(result,null,2));
