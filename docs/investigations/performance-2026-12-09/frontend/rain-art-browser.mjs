import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.');
const html=`<!doctype html><meta charset="utf-8"><script type="module">
import * as THREE from '/three.mjs';
import {syncUrbanArt} from '/js/city_renderer_3d.js';
import {weatherAtMinute,updateCityWeather} from '/js/city_weather.js';
import {surfaceElevation} from '/js/city_terrain.js';
const world={width:128,height:128,revision:0,getTile:()=>8};
window.run=async count=>{
 const city={world,minute:0,buildings:[],justice:{art:[],artRevision:0},building:()=>null,walkable:()=>true};
 for(let i=0;i<count;i++){const x=30+i%64,y=30+Math.floor(i/64);city.justice.art.push({id:i+1,kind:'graffiti',message:'A RUA É NOSSA',graffitiStyle:'tag',color:0x222128,entity:{x,y,destroyed:false},layers:[],support:{kind:'street-graffiti',surface:'ground',position:{x,y,z:surfaceElevation(world,x,y)},tileX:x,tileY:y,tileWidth:1,tileHeight:1,width:.86,height:.86},flagArtworkCleanupVersion:1});}
 const renderer={scene:new THREE.Group(),renderedMinTx:0,renderedMaxTx:10,renderedMinTy:0,renderedMaxTy:10};
 syncUrbanArt(renderer,THREE,city,world);
 const rows=[];
 for(const wear of [0,.003,.006,.13,.133,.26]){
  const before=new Map(renderer.urbanArtMeshes);for(const p of city.justice.art)p.rainWear=wear;city.justice.artRevision++;
  const at=performance.now();syncUrbanArt(renderer,THREE,city,world);const ms=performance.now()-at;
  let recreated=0,visible=0,pixels=0;for(const [id,g] of renderer.urbanArtMeshes){if(g!==before.get(id)){recreated++;g.traverse(o=>{const image=o.material?.map?.image;if(image)pixels+=image.width*image.height;});}if(g.visible)visible++;}
  rows.push({wear,ms,recreated,visible,newTexturePixels:pixels});
 }
 for(const piece of city.justice.art)piece.rainWear=0;city.justice.artRevision++;syncUrbanArt(renderer,THREE,city,world);
 let rainMinute=0;while(weatherAtMinute(1337,rainMinute).rain<.1)rainMinute+=5;
 city.initialSeed=1337;city.minute=rainMinute;const oldRevision=city.justice.artRevision;updateCityWeather(city);
 const beforeRain=new Map(renderer.urbanArtMeshes),at=performance.now();syncUrbanArt(renderer,THREE,city,world);const actualRainMs=performance.now()-at;
 const actualRain={minute:rainMinute,rain:city.weather.rain,artRevisionDelta:city.justice.artRevision-oldRevision,wetArt:city.justice.art.filter(p=>p.rainWear>0).length,recreated:[...renderer.urbanArtMeshes].filter(([id,g])=>g!==beforeRain.get(id)).length,visible:[...renderer.urbanArtMeshes.values()].filter(g=>g.visible).length,ms:actualRainMs};
 return {count,rows,actualRain};
};window.ready=true;
</script>`;
const server=createServer(async(req,res)=>{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}const file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':resolve(root,path.slice(1));if(path!=='/three.mjs'&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}try{const data=await readFile(file);res.writeHead(200,{'Content-Type':['.js','.mjs'].includes(extname(file))?'text/javascript':'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>window.ready,undefined,{timeout:60000});
 const rows=[];for(const n of [32,128,512,512,128,32])rows.push(await page.evaluate(n=>run(n),n));
 assert.deepEqual(errors,[]);
 for(const sample of rows){
  for(const row of sample.rows){assert.equal(row.visible,0);assert.equal(row.recreated,[.003,.13,.26].includes(row.wear)?sample.count:0);}
  assert.equal(sample.actualRain.artRevisionDelta,1);assert.equal(sample.actualRain.wetArt,sample.count);assert.equal(sample.actualRain.recreated,sample.count);assert.equal(sample.actualRain.visible,0);
 }
 const result={node:process.version,chromium:browser.version(),scope:'Synthetic graffiti counts, all outside viewport. Real Canvas2D rasterization and real Three objects, no WebGL/GPU rendering. Scalar wear crosses renderer stage. Stable-stage rows are controls.',rows,errors};
 await writeFile(new URL('./rain-art-browser-results.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
