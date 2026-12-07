import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||process.cwd());
const {advertisementSurfaces}=await import(pathToFileURL(resolve(root,'js/city_advertising_surfaces.js')).href);
const results=[];
for(const population of [0,256,1024])for(const history of [0,1000]){
 let tiles=0,checks=0;
 const city={world:{width:128,height:128,getTile(){tiles++;return 8;}},buildings:[],building:()=>null,walkable:()=>true,justice:{art:Array.from({length:history},()=>({entity:{destroyed:true}}))},gigs:{jobs:[]},citizens:Array.from({length:population},()=>({})),furniture:{benches:[]}};
 const company={door:{x:64.5,y:64.5}};
 for(let r=0;r<3;r++)advertisementSurfaces(city,company,{surface:'wall'});
 tiles=0;checks=0;const started=performance.now(),rounds=10;let count;
 for(let r=0;r<rounds;r++)count=advertisementSurfaces(city,company,{surface:'wall'}).length;
 const msPerSearch=(performance.now()-started)/rounds;
 const nativeSome=city.citizens.some;city.citizens.some=function(cb){return nativeSome.call(this,c=>{checks++;return cb(c);});};
 checks=0;advertisementSurfaces(city,company,{surface:'wall'});
 results.push({population,history,surface:'wall',count,rounds,msPerSearch,worldTileReadsPerSearch:tiles/(rounds+1),citizenChecksPerSearch:checks});
}
console.log(JSON.stringify(results,null,2));
