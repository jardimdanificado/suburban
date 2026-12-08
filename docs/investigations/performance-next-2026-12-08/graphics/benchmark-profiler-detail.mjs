// Paused, warmed, identical generated scene; no WebGL draws. BEFORE_RENDERER
// must point to the complete renderer source captured before the detail gate.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';

const root=resolve('.'),out=resolve(process.argv[2]||'/tmp/suburban-profiler-detail'),population=Number(process.argv[3]||1024);
const beforePath=process.env.BEFORE_RENDERER||'/tmp/suburban-profiler-detail-before.js',before=await readFile(beforePath),after=await readFile(resolve(root,'js/renderer_3d.js'));
await mkdir(out,{recursive:true});
const hash=value=>createHash('sha256').update(value).digest('hex');
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'),path=decodeURIComponent(url.pathname),file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':resolve(root,path.slice(1));
 if(path!=='/three.mjs'&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{
  let data=path==='/js/renderer_3d.js'&&url.searchParams.get('variant')==='before'?before:await readFile(file);
  if(extname(file)==='.js'||extname(file)==='.html')data=Buffer.from(data.toString().replaceAll('https://esm.sh/three@0.160.0','/three.mjs'));
  res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':['.js','.mjs'].includes(extname(file))?'text/javascript':extname(file)==='.png'?'image/png':'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const rows=[],controls=[],errors=[];
 for(const variant of ['before','after','after','before']){
  const page=await browser.newPage();page.on('pageerror',error=>errors.push(error.stack||String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}/docs/investigations/performance-next-2026-12-08/graphics/profile-profiler-detail.html?population=${population}&variant=${variant}`);
  await page.waitForFunction(()=>window.ready||window.error,undefined,{timeout:180000});
  const ready=await page.evaluate(()=>({ready:window.ready,error:window.error}));if(ready.error)throw Error(ready.error);
  await page.evaluate(()=>{context.view.profileFrame=true;context.view.profileCitizenDetails=false;});
  await page.evaluate(()=>run('cpu',30));
  const row=await page.evaluate(()=>run('cpu',300));delete row.parts;
  const details=await page.evaluate(async()=>{
   const {view}=context,original=performance.now.bind(performance);let clockCalls=0;
   performance.now=()=>{clockCalls++;return original();};
   try{context.frame();}finally{performance.now=original;}
   const records=[];
   const add=(kind,key,batch)=>{
    const mesh=batch.mesh;if(!mesh||!batch.count)return;
    records.push([kind,key.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,'<uuid>'),batch.count,Array.from(mesh.instanceMatrix.array.subarray(0,batch.count*16)),mesh.instanceColor?Array.from(mesh.instanceColor.array.subarray(0,batch.count*3)):null,Object.fromEntries(Object.entries(mesh.geometry.attributes).filter(([key])=>key.startsWith('instance')).map(([key,attribute])=>[key,Array.from(attribute.array.subarray(0,batch.count*attribute.itemSize))]))]);
   };
   for(const [key,batch]of view.cityCitizenModels.batches)add('body',key,batch);
   for(const [key,batch]of view.cityCitizenModels.headwearBatches)add('accessory',key,batch);
   for(const [key,batch]of view.cityCitizenModels.hair.batches)add('hair',key,batch);
   records.sort((a,b)=>JSON.stringify(a.slice(0,2)).localeCompare(JSON.stringify(b.slice(0,2))));
   const encoded=new TextEncoder().encode(JSON.stringify(records)),digest=await crypto.subtle.digest('SHA-256',encoded);
   return {clockCalls,frameProfile:view.frameProfile,instanceFingerprint:[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join(''),records:records.length,ready:window.ready};
  });
  rows.push({variant,...row,...details});console.log(JSON.stringify(rows.at(-1)));
  if(variant==='after'){
   await page.evaluate(()=>context.view.profileCitizenDetails=true);await page.evaluate(()=>run('cpu',30));
   const timing=await page.evaluate(()=>run('cpu',150));delete timing.parts;
   const detail=await page.evaluate(()=>{const original=performance.now.bind(performance);let calls=0;performance.now=()=>{calls++;return original();};try{context.frame();}finally{performance.now=original;}return {calls,profile:context.view.frameProfile};});
   controls.push({profileCitizenDetails:true,...timing,...detail});
  }
  await page.close();
 }
 if(new Set(rows.map(row=>row.instanceFingerprint)).size!==1)throw Error('Citizen instance data diverged');
 if(errors.length)throw Error(errors.join('\n'));
 const result={environment:{node:process.version,chromium:browser.version(),renderer:'ANGLE SwiftShader, draws disabled'},population,beforeRendererSha256:hash(before),afterRendererSha256:hash(after),rows,controls,errors,scope:'CPU preparation with aggregate profiling enabled, paused generated scene; ABBA, original native clock; count/fingerprint outside timings; no GPU or FPS measurement.'};
 await writeFile(resolve(out,'results.json'),JSON.stringify(result,null,2));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
