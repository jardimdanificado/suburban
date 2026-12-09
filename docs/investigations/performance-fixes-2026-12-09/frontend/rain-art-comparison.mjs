import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.');
const html=`<!doctype html><meta charset="utf-8"><script type="module">
import * as THREE from '/three.mjs';
import {syncUrbanArt as fixedSync} from '/js/city_renderer_3d.js';
import {syncUrbanArt as baselineSync} from '/js/.baseline-urban-art.mjs';
import {weatherAtMinute,updateCityWeather} from '/js/city_weather.js';
import {surfaceElevation} from '/js/city_terrain.js';
const world={width:128,height:128,revision:0,getTile:()=>8};
const visibleBounds={renderedMinTx:28,renderedMaxTx:100,renderedMinTy:28,renderedMaxTy:45};
const hiddenBounds={renderedMinTx:0,renderedMaxTx:10,renderedMinTy:0,renderedMaxTy:10};
function fixture(count){
 const city={world,minute:0,buildings:[],justice:{art:[],artRevision:0},building:()=>null,walkable:()=>true};
 for(let i=0;i<count;i++){const x=30+i%64,y=30+Math.floor(i/64);city.justice.art.push({id:i+1,kind:'graffiti',message:'A RUA É NOSSA',graffitiStyle:'tag',color:0x222128,entity:{x,y,destroyed:false},layers:[],support:{kind:'street-graffiti',surface:'ground',position:{x,y,z:surfaceElevation(world,x,y)},tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:.86,height:.86},flagArtworkCleanupVersion:1});}
 return city;
}
function settle(sync,renderer,city){let frames=0;do{sync(renderer,THREE,city,world);if(++frames>2000)throw Error('did not converge');}while(renderer._urbanArtPending?.size);return frames;}
function canvasPixels(renderer){const pixels=new Map();for(const [id,group]of renderer.urbanArtMeshes)group.traverse(o=>{const image=o.material?.map?.image;if(image)pixels.set(id,image.getContext('2d').getImageData(0,0,image.width,image.height).data);});return pixels;}
function comparePixels(a,b){let mismatches=0,bytes=0;for(const [id,actual]of a){const expected=b.get(id);if(!expected||actual.length!==expected.length)throw Error('pixel dimensions mismatch');for(let i=0;i<actual.length;i++){bytes++;if(actual[i]!==expected[i])mismatches++;}}return{mismatches,bytes};}
function updateRain(city){let rainMinute=0;while(weatherAtMinute(1337,rainMinute).rain<.1)rainMinute+=5;city.initialSeed=1337;city.minute=rainMinute;const revision=city.justice.artRevision;updateCityWeather(city);return{minute:rainMinute,rain:city.weather.rain,wetArt:city.justice.art.filter(p=>p.rainWear>0).length,revisionDelta:city.justice.artRevision-revision};}
window.run=count=>{
 const results=[];let baselinePixels;
 for(const [label,sync]of [['baseline',baselineSync],['fixed',fixedSync]]){
  const city=fixture(count),renderer={scene:new THREE.Group(),...visibleBounds};
  settle(sync,renderer,city);
  Object.assign(renderer,hiddenBounds);sync(renderer,THREE,city,world);
  const rain=updateRain(city),before=new Map(renderer.urbanArtMeshes);
  let canvases=0;const create=document.createElement;document.createElement=function(name,...args){if(name==='canvas')canvases++;return create.call(this,name,...args);};
  let offscreenMs;
  try{const at=performance.now();sync(renderer,THREE,city,world);offscreenMs=performance.now()-at;}finally{document.createElement=create;}
  const offscreenRebuilt=[...renderer.urbanArtMeshes].filter(([id,g])=>g!==before.get(id)).length;
  Object.assign(renderer,visibleBounds);
  const frames=[];
  do{
   const previous=new Map(renderer.urbanArtMeshes),at=performance.now();sync(renderer,THREE,city,world);
   frames.push({ms:performance.now()-at,rebuilt:[...renderer.urbanArtMeshes].filter(([id,g])=>g!==previous.get(id)).length});
   if(frames.length>2000)throw Error('camera queue did not converge');
  }while(renderer._urbanArtPending?.size);
  const pixels=canvasPixels(renderer);let parity;
  if(label==='baseline')baselinePixels=pixels;else parity=comparePixels(pixels,baselinePixels);
  results.push({label,rain,offscreenMs,offscreenRebuilt,offscreenCanvasAllocations:canvases,cameraFrames:frames.length,maxFrameMs:Math.max(...frames.map(f=>f.ms)),maxRebuiltPerFrame:Math.max(...frames.map(f=>f.rebuilt)),totalCameraMs:frames.reduce((n,f)=>n+f.ms,0),visible:[...renderer.urbanArtMeshes.values()].filter(g=>g.visible).length,parity,frames});
  renderer.scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
 }
 return{count,results};
};window.ready=true;
</script>`;
const baseline=await readFile('/tmp/suburban-urban-art-baseline.mjs');
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.SUBURBAN_CHROMIUM_PATH||'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--no-zygote','--single-process','--disable-gpu','--disable-crashpad-for-testing']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(String(error)));
 await page.route('http://suburban.test/**',async route=>{
  const path=decodeURIComponent(new URL(route.request().url()).pathname);
  if(path==='/'){await route.fulfill({contentType:'text/html',body:html});return;}
  if(path==='/js/.baseline-urban-art.mjs'){await route.fulfill({contentType:'text/javascript',body:baseline});return;}
  const file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':resolve(root,path.slice(1));
  if(path!=='/three.mjs'&&!file.startsWith(root+sep)){await route.fulfill({status:403});return;}
  try{await route.fulfill({contentType:['.js','.mjs'].includes(extname(file))?'text/javascript':'application/octet-stream',body:await readFile(file)});}catch{await route.fulfill({status:404});}
 });
 await page.goto('http://suburban.test/');await page.waitForFunction(()=>window.ready,undefined,{timeout:60000});
 const rows=[];for(const count of [32,128,512,512,128,32])rows.push(await page.evaluate(count=>run(count),count));
 assert.deepEqual(errors,[]);
 for(const {count,results}of rows){const [before,after]=results;for(const r of results){assert.equal(r.rain.wetArt,count);assert.equal(r.rain.revisionDelta,1);assert.equal(r.visible,count);}assert.equal(before.offscreenRebuilt,count);assert.equal(after.offscreenRebuilt,0);assert.equal(after.offscreenCanvasAllocations,0);assert(after.maxRebuiltPerFrame>0&&after.maxRebuiltPerFrame<=4);assert.equal(after.parity.mismatches,0);}
 const output={node:process.version,chromium:browser.version(),scope:'Real Canvas2D and Three; no WebGL/GPU. Same synthetic counts and actual weather trigger. Initial visible build excluded. Fixed camera queue drains while city minute is unchanged. Each final texture byte compared to baseline.',rows,errors};
 await writeFile(new URL('./rain-art-comparison-results.json',import.meta.url),JSON.stringify(output,null,2));
 console.log(JSON.stringify(rows.map(row=>({count:row.count,results:row.results.map(({frames,...r})=>r)})),null,2));
}finally{await browser?.close();}
