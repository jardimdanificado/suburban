// Compare actual pixels and frame counters against another checkout.
// Supply installed Playwright, Chromium and Three.js via the three env paths;
// this benchmark adds no runtime dependency to the application.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),baseline=process.argv[2]&&resolve(process.argv[2]);
const paths={playwright:process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromium:process.env.SUBURBAN_BENCH_CHROMIUM,three:process.env.SUBURBAN_BENCH_THREE};
if(!baseline||Object.values(paths).some(value=>!value))throw Error('Pass baseline checkout; set SUBURBAN_BENCH_PLAYWRIGHT, SUBURBAN_BENCH_CHROMIUM and SUBURBAN_BENCH_THREE to installed module/executable/file paths.');
const {chromium}=await import(pathToFileURL(resolve(paths.playwright)).href);
const server=createServer(async(request,response)=>{
  const pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
  let file;
  if(pathname==='/three.mjs')file=resolve(paths.three);
  else{
    const base=pathname.startsWith('/before/')?baseline:root,relative=pathname.startsWith('/before/')?pathname.slice(8):pathname.slice(1);
    file=resolve(base,relative);if(!file.startsWith(resolve(base)+sep)){response.writeHead(403);response.end();return;}
  }
  try{const data=await readFile(file);response.writeHead(200,{'Content-Type':extname(file)==='.html'?'text/html':'text/javascript','Cache-Control':'no-store'});response.end(data);}
  catch{response.writeHead(404);response.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
let browser;
try{
  browser=await chromium.launch({executablePath:resolve(paths.chromium),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.stack||String(error)));page.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});
  await page.goto(`http://127.0.0.1:${server.address().port}/tests/terrain_track_layers_benchmark.html?three=/three.mjs`);
  await page.waitForFunction(()=>window.done||window.error,undefined,{timeout:60000});
  const result=await page.evaluate(()=>({result:window.result,error:window.error}));
  console.log(JSON.stringify({baseline,root,node:process.version,chromium:browser.version(),scope:'Small paired WebGL fixture, software rendering. No GPU speed, device memory or gameplay FPS claim.',...result,consoleErrors:errors},null,2));
  if(result.error||errors.length)process.exitCode=1;
}finally{
  if(browser)await browser.close();await new Promise(ok=>server.close(ok));
}
