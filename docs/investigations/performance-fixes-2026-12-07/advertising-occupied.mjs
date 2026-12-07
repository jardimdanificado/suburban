import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||process.cwd());
const {advertisementSurfaces,selectAdvertisementSurface}=await import(pathToFileURL(resolve(root,'js/city_advertising_surfaces.js')).href);
const results=[];
for(const population of [256,1024]){
  let reads=0,missions=0;
  const building={id:1,active:true,width:8,depth:8,floors:1,entity:{x:60,y:60},door:{x:64.5,y:68.5},units:[]};
  const city={world:{width:128,height:128,getTile(){reads++;return 8;}},buildings:[building],building:id=>id===1?building:null,
    walkable:(x,y)=>!(x>=60&&y>=60&&x<68&&y<68),justice:{art:[]},gigs:{jobs:[]},furniture:{benches:[]},
    citizens:Array.from({length:population},()=>({get graffitiMission(){missions++;return null;}}))};
  const company={door:{x:64.5,y:70.5}};
  for(let r=0;r<5;r++)advertisementSurfaces(city,company,{surface:'wall'});
  const rounds=20,cpu=process.threadCpuUsage(),start=performance.now();let supports;
  for(let r=0;r<rounds;r++)supports=advertisementSurfaces(city,company,{surface:'wall'});
  const msPerSearch=(performance.now()-start)/rounds,usage=process.threadCpuUsage(cpu);
  reads=0;missions=0;supports=advertisementSurfaces(city,company,{surface:'wall'});
  const tileReadsPerSearch=reads,citizenMissionReadsPerSearch=missions;
  const hash=createHash('sha256').update(JSON.stringify(supports)).digest('hex');
  const selected=selectAdvertisementSurface?.(city,company,{surface:'wall'});
  results.push({population,count:supports.length,hash,selectedKey:selected?.key??null,firstKey:supports[0]?.key,rounds,msPerSearch,cpuMsPerSearch:(usage.user+usage.system)/1000/rounds,tileReadsPerSearch,citizenMissionReadsPerSearch});
}
console.log(JSON.stringify(results,null,2));
