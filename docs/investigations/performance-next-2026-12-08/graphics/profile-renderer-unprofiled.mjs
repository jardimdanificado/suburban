import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright-core/index.mjs';
const root=resolve('.'),out=resolve(process.argv[2]||'/tmp/suburban-render-unprofiled'),population=Number(process.argv[3]||1024);await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path==='/three.mjs'?'/tmp/suburban-three-0.160.0.mjs':resolve(root,path.slice(1));if(path!=='/three.mjs'&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let data=await readFile(file);if(extname(file)==='.js'||extname(file)==='.html')data=Buffer.from(data.toString().replaceAll('https://esm.sh/three@0.160.0','/three.mjs'));res.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':['.js','.mjs'].includes(extname(file))?'text/javascript':extname(file)==='.png'?'image/png':'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise((ok,fail)=>{server.on('error',fail);server.listen(0,'127.0.0.1',ok);});let browser;
try{
 browser=await chromium.launch({executablePath:'/home/jardel/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.stack||String(error)));page.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});
 await page.goto(`http://127.0.0.1:${server.address().port}/docs/investigations/performance-next-2026-12-08/graphics/profile-renderer.html?population=${population}`);
 await page.waitForFunction(()=>window.ready||window.error,undefined,{timeout:180000});
 const ready=await page.evaluate(()=>({ready:window.ready,error:window.error}));if(ready.error)throw Error(ready.error);console.log(JSON.stringify({ready}));
 const timings=[];
 for(const enabled of [false,true,true,false]){
  await page.evaluate(v=>context.view.profileFrame=v,enabled);
  await page.evaluate(()=>run('cpu',30));
  const row=await page.evaluate(()=>run('cpu',300));delete row.parts;timings.push({profileFrame:enabled,...row});
 }
 const clockCalls=await page.evaluate(()=>{
  const original=performance.now.bind(performance),rows=[];let count=0;
  performance.now=()=>{count++;return original();};
  try{for(const enabled of [false,true]){context.view.profileFrame=enabled;count=0;context.frame();rows.push({profileFrame:enabled,clockCalls:count});}}finally{performance.now=original;context.view.profileFrame=false;}
  return rows;
 });
 const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
 const cpu=await page.evaluate(()=>window.run('cpu',400));const {profile}=await cdp.send('Profiler.stop');await writeFile(resolve(out,'renderer.cpuprofile'),JSON.stringify(profile));
 delete cpu.parts;
 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),samples=new Map(),sampleCounts=new Map();for(let i=0;i<profile.samples.length;i++){const node=nodes.get(profile.samples[i]),f=node.callFrame,key=`${f.url}:${f.lineNumber+1} ${f.functionName}`;samples.set(key,(samples.get(key)||0)+(profile.timeDeltas[i]||0));sampleCounts.set(key,(sampleCounts.get(key)||0)+1);}
 const result={environment:{node:process.version,chromium:browser.version(),renderer:'ANGLE SwiftShader'},ready,timings,clockCalls,cpu,errors,topSelf:[...samples].sort((a,b)=>b[1]-a[1]).slice(0,50).map(([source,us])=>({source,ms:us/1000,samples:sampleCounts.get(source)}))};
 await writeFile(resolve(out,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
