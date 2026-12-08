import {createServer} from 'node:http';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.');
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':path==='/developed-state.json'?'/tmp/suburban-developed-512/developed-state.json':resolve(root,path.slice(1));
 if(!['/three.mjs','/developed-state.json'].includes(path)&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let data=await readFile(file);if(extname(file)==='.js'||extname(file)==='.html')data=Buffer.from(data.toString().replaceAll('https://esm.sh/three@0.160.0','/three.mjs'));res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':['.js','.mjs'].includes(extname(file))?'text/javascript':'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/docs/investigations/performance-round3-2026-12-08/graphics/profile-render-submit.html?population=512&fixture=developed`);
 await page.waitForFunction(()=>window.ready||window.error,undefined,{timeout:180000});
 const result=await page.evaluate(async()=>{
  if(window.error)throw Error(window.error);
  const {view,world,city,frame}=context;view.setCamera(world.spawnCenter.x,world.spawnCenter.y,6);
  for(let i=0;i<1600;i++){frame();if(i>30&&!view._terrainBuildJobs?.size&&!view.grassRootJobs?.running&&!view.grassRootJobs?.queue.length&&!view._terrainFades?.size)break;if(i%4===0)await new Promise(ok=>setTimeout(ok,2));if(i===1599)throw Error('warmup incomplete');}
  const surfaces=[];
  for(const[key,chunk]of view.terrainChunks)for(const mesh of chunk.terrain.children){
   const materialKey=String(mesh.userData.terrainMaterialKey||'');
   if(!/^(?:grassSoil)?(?:0|9)(?:_|$)/.test(materialKey))continue;
   const positions=mesh.geometry?.getAttribute('position'),colors=mesh.geometry?.getAttribute('color');
   if(positions)surfaces.push({key,materialKey,positions:Array.from(positions.array),colors:colors?Array.from(colors.array):null});
  }
  return {minute:city.minute,people:city.citizens.length,zoom:view.zoom,axis:6,circles:[...city.fauna.grazedTiles.values()],excluded:[...view._grassExclusionCells],surfaces};
 });
 await writeFile(process.argv[2]||'/tmp/suburban-real-grass-surfaces.json',JSON.stringify(result));console.log(JSON.stringify({...result,surfaces:result.surfaces.map(({positions,colors,...rest})=>({...rest,triangles:positions.length/9})),excluded:result.excluded.length}));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
