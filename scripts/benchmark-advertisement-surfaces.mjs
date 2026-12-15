// Run with an optional checkout path to compare the same six towers across versions.
// Hash discovery and selected supports outside the timed automatic-order loop.
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../',import.meta.url));
const {selectAdvertisementSurface,advertisementSurfaces}=await import(pathToFileURL(resolve(root,'js/city_advertising_surfaces.js')));
const buildings=Array.from({length:6},(_,i)=>{
  const x=8+12*(i%3),y=8+12*Math.floor(i/3);
  const units=Array.from({length:640},(_,j)=>({id:`room:${i}:${j}`,x:j%8,y:Math.floor(j/8)%8,z:Math.floor(j/64),roomType:'storage'}));
  return {id:i+1,active:true,width:8,depth:8,floors:10,rotation:0,ownerId:7,accountId:`building:${i+1}`,
    entity:{x,y},door:{x:x+4.5,y:y+8.5},terrain:{base:0},units};
});
const city={buildings,building:id=>buildings[id-1],world:{width:64,height:64,getTile:()=>0},
  walkable:(x,y)=>!buildings.some(b=>x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth),
  justice:{art:[]},gigs:{jobs:[]},citizens:[]};
const origins=buildings.map(b=>({door:b.door})),rounds=4,results=[],timings={};
for(const surface of ['wall','facade']){
  const options={surface,format:'poster',radius:18};
  const all=advertisementSurfaces(city,origins[0],options);results.push(all);
  for(const company of origins)selectAdvertisementSurface(city,company,options);
  const start=performance.now();
  for(let i=0;i<rounds;i++)for(const company of origins)results.push(selectAdvertisementSurface(city,company,options));
  timings[surface]={ms:performance.now()-start,candidates:all.length,searches:rounds*origins.length};
}
const checksum=createHash('sha256').update(JSON.stringify(results)).digest('hex');
console.log(JSON.stringify({root,timings,checksum}));
