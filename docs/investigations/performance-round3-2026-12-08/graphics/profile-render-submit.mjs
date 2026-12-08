import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.'),out=resolve(process.argv[2]||'/tmp/suburban-render-submit'),population=Number(process.argv[3]||1024);await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':path==='/developed-state.json'?(process.env.SUBURBAN_RENDER_STATE||'/tmp/suburban-developed-512/developed-state.json'):resolve(root,path.slice(1));if(!['/three.mjs','/developed-state.json'].includes(path)&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let data=await readFile(file);if(extname(file)==='.js'||extname(file)==='.html')data=Buffer.from(data.toString().replaceAll('https://esm.sh/three@0.160.0','/three.mjs'));res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':['.js','.mjs'].includes(extname(file))?'text/javascript':extname(file)==='.png'?'image/png':'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.stack||String(error)));page.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});
 await page.goto(`http://127.0.0.1:${server.address().port}/docs/investigations/performance-round3-2026-12-08/graphics/profile-render-submit.html?population=${population}&fixture=${process.env.SUBURBAN_RENDER_FIXTURE||'initial'}`);
 await page.waitForFunction(()=>window.ready||window.error,undefined,{timeout:180000});
 const ready=await page.evaluate(()=>({ready:window.ready,error:window.error}));if(ready.error)throw Error(ready.error);console.log(JSON.stringify({ready}));
 const setup=await page.evaluate(()=>{
  context.view.profileFrame=false;
  context.originalRenderBufferDirect=context.gpu.renderBufferDirect;
  context.submitted=0;
  context.gpu.renderBufferDirect=()=>context.submitted++;
  let nodes=0,visible=0,meshes=0,hiddenMeshes=0,matrixAutoUpdate=0;const types={};
  context.view.scene.traverse(node=>{nodes++;if(node.visible)visible++;if(node.isMesh){meshes++;if(!node.visible)hiddenMeshes++;}if(node.matrixAutoUpdate)matrixAutoUpdate++;types[node.type]=(types[node.type]||0)+1;});
  return {nodes,visible,meshes,hiddenMeshes,matrixAutoUpdate,types};
 });
 const timings=[];
 for(const mode of process.env.SUBURBAN_RENDER_COUNTS_ONLY?[]:['cpu','submit','submit','cpu']){
  await page.evaluate(mode=>run(mode,30),mode);
  await page.evaluate(()=>context.submitted=0);
  const row=await page.evaluate(mode=>run(mode,300),mode);delete row.parts;
  timings.push({...row,submitted:await page.evaluate(()=>context.submitted)});
 }
 const clockCalls=[];
 const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
 const cpu=await page.evaluate(frames=>window.run('submit',frames),process.env.SUBURBAN_RENDER_COUNTS_ONLY?1:400);const {profile}=await cdp.send('Profiler.stop');await writeFile(resolve(out,'renderer.cpuprofile'),JSON.stringify(profile));
 delete cpu.parts;
 const submissions=await page.evaluate(()=>{
  const {view,gpu}=context,owners=new WeakMap(),rows=new Map();
  const own=(root,label)=>root?.traverse(node=>owners.set(node,label));
  for(const chunk of view.terrainChunks.values()){own(chunk.terrain,'terrain');own(chunk.water,'water');own(chunk.grid,'grid');}
  for(const [id,group]of view.cityMeshes||[]){const b=context.city.buildings.find(b=>b.entity.id===id);own(group,'building:'+b?.type);}
  for(const batch of view.cityCitizenModels.batches.values()){own(batch.mesh,'citizen-body');own(batch.clothingMesh,'citizen-clothes');}
  for(const batch of view.cityCitizenModels.headwearBatches.values())own(batch.mesh,'citizen-accessory');
  for(const batch of view.cityCitizenModels.hair.batches.values())own(batch.mesh,'citizen-hair');
  for(const batch of view.cityAnimalModels?.batches.values()||[])own(batch.mesh,'animal-body');
  own(view.cityAnimalModels?.shadowMesh,'animal-shadow');own(view.cityAnimalModels?.flyMesh,'animal-flies');
  own(view.cityCitizenModels.flyMesh,'citizen-flies');own(view.cityCitizenModels.swimFoamMesh,'citizen-swim-foam');
  for(const flag of view.cityCitizenModels.campaignFlags.values())own(flag.group,'citizen-flag');
  gpu.renderBufferDirect=(camera,scene,geometry,material,object)=>{
   let label=owners.get(object);
   if(!label){let root=object;while(root.parent&&root.parent!==view.scene)root=root.parent;label='other:'+(root.name||root.type);}
   const key=JSON.stringify([label,material.type,material.name||'',geometry.type,object.name||'',material.color?.getHexString()||'']);
   rows.set(key,(rows.get(key)||0)+1);
  };
  gpu.shadowMap.needsUpdate=false;context.frame();
  return [...rows].sort((a,b)=>b[1]-a[1]).map(([key,count])=>({key:JSON.parse(key),count}));
 });

 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),samples=new Map(),sampleCounts=new Map();for(let i=0;i<profile.samples.length;i++){const node=nodes.get(profile.samples[i]),f=node.callFrame,key=`${f.url}:${f.lineNumber+1} ${f.functionName}`;samples.set(key,(samples.get(key)||0)+(profile.timeDeltas[i]||0));sampleCounts.set(key,(sampleCounts.get(key)||0)+1);}
 const result={environment:{node:process.version,chromium:browser.version(),renderer:'ANGLE SwiftShader'},ready,setup,timings,clockCalls,cpu,submissions,errors,topSelf:[...samples].sort((a,b)=>b[1]-a[1]).slice(0,50).map(([source,us])=>({source,ms:us/1000,samples:sampleCounts.get(source)}))};
 await writeFile(resolve(out,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
