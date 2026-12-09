// Deterministic drawing-command parity, not a Canvas2D pixel or timing benchmark.
// Capture baseline first: git show cdd1e33:js/city_renderer_3d.js > /tmp/suburban-urban-art-baseline.mjs
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from '/tmp/suburban-three-0.160.0.mjs';
import {syncUrbanArt} from '../../../../js/city_renderer_3d.js';
import {surfaceElevation} from '../../../../js/city_terrain.js';
import {updateCityWeather,weatherAtMinute} from '../../../../js/city_weather.js';
const baseline=await readFile('/tmp/suburban-urban-art-baseline.mjs','utf8');
const baselineCode=baseline.replace(/from (['"])(\.\/[^'"]+)\1/g,(_match,q,specifier)=>`from ${q}${new URL(specifier,pathToFileURL(resolve('js')+'/')).href}${q}`);
const {syncUrbanArt:baselineSync}=await import(`data:text/javascript;base64,${Buffer.from(baselineCode).toString('base64')}`);
const hash=value=>createHash('sha256').update(typeof value==='string'?value:Buffer.from(value.buffer,value.byteOffset,value.byteLength)).digest('hex');
let allocations=0;
function canvas(){
 allocations++;const image={width:0,height:0,commands:[]},state={font:'12px sans-serif',textAlign:'center',textBaseline:'middle',direction:'ltr',fillStyle:'#fff'};
 const arg=value=>value?.commands?{canvas:value.width+'x'+value.height,commands:value.commands}:value?.data?{pixels:hash(value.data)}:value;
 const context=new Proxy(state,{get(target,key){
  if(key==='canvas')return image;
  if(key==='measureText')return text=>({width:String(text).length*10});
  if(key==='getTransform')return ()=>({transformPoint:p=>p});
  if(key==='getImageData')return (x,y,width,height)=>{
   image.commands.push(['getImageData',x,y,width,height]);
   const data=new Uint8ClampedArray(width*height*4);for(let i=0;i<data.length;i+=4){data[i]=(i/4)%255;data[i+1]=120;data[i+2]=200;data[i+3]=(i/4)%7?255:0;}return{data};
  };
  if(key in target)return target[key];
  return (...args)=>image.commands.push([key,...args.map(arg)]);
 },set(target,key,value){target[key]=value;image.commands.push(['set',key,value]);return true;}});
 image.getContext=()=>context;return image;
}
const oldDocument=globalThis.document;globalThis.document={createElement:()=>canvas()};
const world={width:128,height:128,revision:0,getTile:()=>8},visible={renderedMinTx:28,renderedMaxTx:100,renderedMinTy:28,renderedMaxTy:45},hidden={renderedMinTx:0,renderedMaxTx:10,renderedMinTy:0,renderedMaxTy:10};
function fixture(count){
 const city={world,minute:0,buildings:[],justice:{art:[],artRevision:0},building:()=>null,walkable:()=>true};
 for(let i=0;i<count;i++){const x=30+i%64,y=30+Math.floor(i/64);city.justice.art.push({id:i+1,kind:'graffiti',message:'A RUA É NOSSA',graffitiStyle:['tag','bomb','pixo','irregular'][i%4],color:0x222128,entity:{x,y,destroyed:false},layers:[],support:{kind:'street-graffiti',surface:'ground',position:{x,y,z:surfaceElevation(world,x,y)},tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:.86,height:.86},flagArtworkCleanupVersion:1});}return city;
}
function signature(renderer){
 return [...renderer.urbanArtMeshes].map(([id,group])=>{const meshes=[];group.traverse(object=>{if(!object.isMesh)return;meshes.push({geometry:Object.fromEntries(Object.entries(object.geometry.attributes).map(([key,attribute])=>[key,Array.from(attribute.array)])),index:Array.from(object.geometry.index?.array||[]),commands:object.material.map?.image?.commands});});return{id,key:group.userData.key,visible:group.visible,position:group.position.toArray(),meshes};});
}
function settle(sync,renderer,city){let frames=0;do{sync(renderer,THREE,city,world);assert(++frames<1000);}while(renderer._urbanArtPending?.size);return frames;}
try{
 const rows=[];
 for(const count of [32,128,512]){
  const a=fixture(count),b=fixture(count),before={scene:new THREE.Group(),...visible},after={scene:new THREE.Group(),...visible};
  settle(baselineSync,before,a);settle(syncUrbanArt,after,b);
  assert.deepEqual(signature(after),signature(before));
  for(const renderer of [before,after])Object.assign(renderer,hidden);
  baselineSync(before,THREE,a,world);syncUrbanArt(after,THREE,b,world);
  let minute=0;while(weatherAtMinute(1337,minute).rain<.1)minute+=5;
  for(const city of [a,b]){city.minute=minute;city.initialSeed=1337;updateCityWeather(city);}
  allocations=0;baselineSync(before,THREE,a,world);const baselineCanvases=allocations;
  allocations=0;syncUrbanArt(after,THREE,b,world);const fixedCanvases=allocations;assert.equal(fixedCanvases,0);
  for(const renderer of [before,after])Object.assign(renderer,visible);
  baselineSync(before,THREE,a,world);const frames=settle(syncUrbanArt,after,b);
  assert.deepEqual(signature(after),signature(before));
  const stages=[];
  for(const wear of [.13,.26,.51,.9]){
   for(const city of [a,b]){for(const piece of city.justice.art)piece.rainWear=wear;city.justice.artRevision++;}
   baselineSync(before,THREE,a,world);const frames=settle(syncUrbanArt,after,b);assert.deepEqual(signature(after),signature(before));stages.push({wear,frames});
  }
  rows.push({count,baselineOffscreenCanvasAllocations:baselineCanvases,fixedOffscreenCanvasAllocations:fixedCanvases,cameraConvergenceFrames:frames,stages,finalSignatureSha256:hash(JSON.stringify(signature(after))),drawingCommandsAndGeometryEqual:true});
 }
 const result={node:process.version,baseline:'cdd1e33',scope:'Deterministic Canvas command traces with synthetic image-data inputs plus real Three geometry. Does not prove actual browser raster pixels or frame times.',rows};
 await writeFile(new URL('./rain-art-command-parity-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
