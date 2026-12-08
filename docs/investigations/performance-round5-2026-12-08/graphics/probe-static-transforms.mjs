import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.'),out=resolve(process.argv[2]||'/tmp/suburban-static-transforms');await mkdir(out,{recursive:true});
const vectorVersion=process.env.SUBURBAN_VECTOR_VERSION||'after',baselineBotanical=vectorVersion==='before'?execFileSync('git',['show','ae39510:js/botanical_trees.js']):null;
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':path==='/developed-state.json'?'/tmp/suburban-developed-512/developed-state.json':resolve(root,path.slice(1));
 if(!['/three.mjs','/developed-state.json'].includes(path)&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let data=baselineBotanical&&file===resolve('js/botanical_trees.js')?baselineBotanical:await readFile(file);if(extname(file)==='.js'||extname(file)==='.html')data=Buffer.from(data.toString().replaceAll('https://esm.sh/three@0.160.0','/three.mjs'));res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':['.js','.mjs'].includes(extname(file))?'text/javascript':'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(`http://127.0.0.1:${server.address().port}/docs/investigations/performance-round3-2026-12-08/graphics/profile-render-submit.html?population=512&fixture=developed`);
 await page.waitForFunction(()=>window.ready||window.error,undefined,{timeout:180000});
 const setup=await page.evaluate(()=>{
  if(window.error)throw Error(window.error);
  const {view,gpu}=context;gpu.renderBufferDirect=()=>{};
  const nodes=[];view.scene.traverse(n=>nodes.push([n,n.matrixAutoUpdate]));context.nodes=nodes;
  context.geometryBuilds=[];
  const botanical=view.botanicalTrees,build=botanical.geometryFactory;
  botanical.geometryFactory=function(...args){const start=performance.now(),geometry=build.apply(this,args);context.geometryBuilds.push({species:args[1],compact:args[3],ms:performance.now()-start,vertices:geometry?.attributes.position.count,mode:context.probeMode,index:context.probeIndex});return geometry;};
  context.setMode=mode=>{for(const[n,auto]of nodes)n.matrixAutoUpdate=mode==='ceiling'?false:auto;if(mode!=='baseline')view.scene.matrixAutoUpdate=false;};
  return {ready:window.ready,nodes:nodes.length};
 });
 const rows=[];
 for(const mode of process.env.SUBURBAN_CAMERA_PROBE?[]:['baseline','root','ceiling','ceiling','root','baseline']){
  await page.evaluate(mode=>{context.setMode(mode);},mode);
  await page.evaluate(()=>run('submit',30));
  const row=await page.evaluate(()=>run('submit',180));delete row.parts;rows.push({...row,mode});
 }
 await page.evaluate(()=>context.setMode('baseline'));
 const count=await page.evaluate(()=>{
  const proto=Object.getPrototypeOf(context.view.scene),base=Object.getPrototypeOf(proto),original=base.updateMatrixWorld;let calls=0;
  base.updateMatrixWorld=function(...args){calls++;return original.apply(this,args);};
  context.frame();base.updateMatrixWorld=original;return calls;
 });
 const camera=process.env.SUBURBAN_CAMERA_PROBE?await page.evaluate(async()=>{
  const {view,city,world}=context;view.profileFrame=true;context.gpu.render=()=>{};
  const result=[];
  for(const mode of ['zoom-in','zoom-out','zoom-in-warm']){
   const frames=[];const building=city.buildings.find(b=>b.units?.length>4);
   for(let i=0;i<120;i++){
    context.probeMode=mode;context.probeIndex=i;
    if(mode==='pan')view.setCamera(world.spawnCenter.x+Math.sin(i/30)*24,world.spawnCenter.y+Math.cos(i/30)*24,1.2);
    if(mode.startsWith('zoom-in'))view.setCamera(world.spawnCenter.x,world.spawnCenter.y,1.2+Math.min(1,i/45)*4.8);
    if(mode==='cutaway'&&building){view.selectedEntityId=building.entity.id;view.selectedCityUnitId=i%40<20?building.units[0].id:null;}
    if(mode.startsWith('zoom-out'))view.setCamera(world.spawnCenter.x,world.spawnCenter.y,6-Math.min(1,i/45)*5.7);
    const start=performance.now();context.frame();frames.push({ms:performance.now()-start,...view.frameProfile,terrainJobs:view._terrainBuildJobs?.size||0,rootJobs:(view.grassRootJobs?.queue.length||0)+Number(!!view.grassRootJobs?.running)});
    if(i%4===0)await new Promise(resolve=>setTimeout(resolve,0));
   }
   result.push({mode,frames});
  }
  return result;
 }):null;
 const geometryBuilds=await page.evaluate(()=>context.geometryBuilds);
 const result={environment:{node:process.version,chromium:browser.version(),vectorVersion,baselineRef:'ae39510',scope:process.env.SUBURBAN_CAMERA_PROBE?'CPU preparation only while zoom changes; rendering suppressed.':'Preparation and renderer traversal with renderBufferDirect suppressed; frozen-all mode is an invalidation-free ceiling only, not a product candidate or FPS result.'},setup,rows,matrixWorldCallsPerFrame:count,camera,geometryBuilds,errors};
 await writeFile(resolve(out,process.env.SUBURBAN_CAMERA_PROBE?'camera-spikes.json':'static-transforms.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,camera:camera?.map(r=>({mode:r.mode,maxMs:Math.max(...r.frames.map(f=>f.ms)),p95Ms:r.frames.map(f=>f.ms).sort((a,b)=>a-b)[114],maxTerrain:Math.max(...r.frames.map(f=>f.terrain)),maxCity:Math.max(...r.frames.map(f=>f.city)),maxEntity:Math.max(...r.frames.map(f=>f.entities))}))}));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
