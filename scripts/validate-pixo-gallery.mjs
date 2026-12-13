import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM;
if(!playwright||!chromiumPath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT and SUBURBAN_BENCH_CHROMIUM to the installed browser runtime.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href);
const output=resolve(process.argv[2]||'/tmp/suburban-pixo-gallery-smoke.json'),root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
const expected={pixo:6,tag:4,bomb:4,bubble:4,stencil:2,block:2,'3d':2,calligraffiti:2,throwup:4,blackletter:2},styleCount=Object.keys(expected).length,familyCount=Object.values(expected).reduce((a,b)=>a+b,0),compositionCount=styleCount*4+familyCount+11;
const report={startedAt:new Date().toISOString(),scope:'Gallery browser smoke',checks:[],consoleErrors:[],pageErrors:[],failedRequests:[],externalNetwork:'blocked',imagesGenerated:0};
const check=(name,passed,details={})=>{report.checks.push({name,passed,...details});if(!passed)throw Error(name);};
let browser;
try{
 browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox']});
 report.browser=browser.version();
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on('pageerror',e=>report.pageErrors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.route('https://**/*',r=>r.abort());
 await page.route('http://suburban.local/**',async route=>{
  try{const path=resolve(root,'.'+decodeURIComponent(new URL(route.request().url()).pathname));if(!path.startsWith(root+'/'))throw Error('Outside workspace');
   await route.fulfill({contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[extname(path)]||'application/octet-stream',body:await readFile(path)});
  }catch{await route.fulfill({status:404,body:''});}
 });
 await page.goto('http://suburban.local/tests/graffiti_lettering_preview.html',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.evaluate(()=>{window.__api=window.letteringPreview;window.__results=window.letteringPreview.results;window.__errors=window.letteringPreview.errors;});
 const snapshot=()=>page.evaluate(()=>{
  const api=window.letteringPreview;
  const hash=canvas=>{let h=2166136261;const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let painted=0;for(let i=0;i<data.length;i++){h=Math.imul(h^data[i],16777619);if(i%4===3&&data[i])painted++;}return{hash:h>>>0,painted};};
  return{status:document.getElementById('status').textContent,errors:[...api.errors],count:api.results.length,atlas:[...document.querySelectorAll('#atlas article')].map((a,i)=>({index:i,label:a.querySelector('h3').textContent,caption:a.querySelector('.caption span').textContent,button:a.querySelector('button').getAttribute('aria-label'),pressed:a.querySelector('button').getAttribute('aria-pressed'),dark:a.querySelector('.wall').classList.contains('dark'),backgroundImage:getComputedStyle(a.querySelector('.wall')).backgroundImage,...hash(a.querySelector('canvas'))})),results:api.results.map(r=>({style:r.style,text:r.text,width:r.width,height:r.height,bounds:r.bounds,lines:r.lines,fontSize:r.fontSize,writerSeed:r.writerSeed,seed:r.seed})),silhouette:document.body.dataset.silhouette,writer:document.getElementById('writer').value,seed:document.getElementById('seed').value,tool:document.getElementById('tool').value,surface:document.getElementById('surface').value,api:{keys:Object.keys(api).sort(),sameApi:window.__api===api,sameResults:window.__results===api.results,sameErrors:window.__errors===api.errors,functions:['render','layoutGraffitiLettering','drawGraffitiLettering'].every(k=>typeof api[k]==='function')}};
 });
 let state=await snapshot();
 check(`Initial gallery renders all ${styleCount} executions and ${compositionCount} valid compositions`,state.count===compositionCount&&state.errors.length===0,{count:state.count,status:state.status});
 check('Existing preview API and array identities are preserved',state.api.sameApi&&state.api.sameResults&&state.api.sameErrors&&state.api.functions,{api:state.api});
 const families=await page.evaluate(()=>[...document.querySelectorAll('#atlas article')].map(article=>{
  const style=article.dataset.style,writerSeed=Number(article.dataset.writer);
  const plan=window.letteringPreview.layoutGraffitiLettering('SERENO',{style,writerSeed,width:480,height:230});
  return{style,writerSeed,family:plan.writer.familyName,declaredFamily:article.dataset.family,label:article.querySelector('h3').textContent};
 }));
 const counts=Object.fromEntries(Object.keys(expected).map(style=>[style,new Set(families.filter(f=>f.style===style).map(f=>f.family)).size]));
 check(`Atlas exposes all ${familyCount} distinct style/family combinations`,families.length===familyCount&&Object.entries(expected).every(([style,count])=>counts[style]===count)&&families.every(f=>f.family===f.declaredFamily),{counts,families});
 const mainStyles=await page.locator('#main-grid article').evaluateAll(articles=>articles.map(a=>a.dataset.style));
 check(`All ${styleCount} executions have a main comparison`,mainStyles.length===styleCount&&Object.keys(expected).every(style=>mainStyles.includes(style)),{styles:mainStyles});
 check('All atlas canvases contain paint',state.atlas.every(a=>a.painted>0),{paintedPixels:state.atlas.map(a=>({family:a.label,pixels:a.painted}))});
 const authorActions=[];
 for(let i=0;i<families.length;i++){
  await page.locator('#atlas button').nth(i).click();state=await snapshot();
  authorActions.push({index:i,...families[i],selected:Number(state.writer),pressed:state.atlas[i].pressed,mainWriters:state.results.slice(0,styleCount).map(r=>r.writerSeed)});
  check(`Usar autor selects ${families[i].style}/${families[i].family}`,Number(state.writer)===families[i].writerSeed&&state.atlas[i].pressed==='true'&&state.results.slice(0,styleCount).every(r=>r.writerSeed===families[i].writerSeed)&&state.errors.length===0);
 }
 report.authorActions=authorActions;
 let previous=state;
 await page.locator('#message').fill('AÇÃO & UNIÃO 2026!');state=await snapshot();
 let changed=state.atlas.filter((a,i)=>a.hash!==previous.atlas[i].hash).length;
 check('Text control updates every atlas canvas and preserves the full inscription',changed===familyCount&&state.results.filter(r=>r.width===480&&r.height===230).every(r=>r.text==='AÇÃO & UNIÃO 2026!')&&state.errors.length===0,{changedAtlasCanvases:changed});
 previous=state;
 await page.selectOption('#tool','roller');state=await snapshot();changed=state.atlas.filter((a,i)=>a.hash!==previous.atlas[i].hash).length;
 check('Tool control repaints every atlas canvas with roller',state.tool==='roller'&&changed===familyCount&&state.errors.length===0,{changedAtlasCanvases:changed});
 previous=state;
 await page.selectOption('#surface','dark');state=await snapshot();changed=state.atlas.filter((a,i)=>a.hash!==previous.atlas[i].hash).length;
 check('Surface control updates all atlas walls and paint contrast',state.surface==='dark'&&state.atlas.every(a=>a.dark)&&changed===familyCount&&state.errors.length===0,{changedAtlasCanvases:changed});
 previous=state;
 await page.locator('#silhouette').check();state=await snapshot();changed=state.atlas.filter((a,i)=>a.hash!==previous.atlas[i].hash).length;
 const massIndexes=families.flatMap((f,i)=>['bomb','bubble','block','3d','throwup','calligraffiti'].includes(f.style)?[i]:[]);
 check('Tinta única removes wall grids and flattens colored faces and depth planes',state.silhouette==='true'&&state.atlas.every(a=>a.backgroundImage==='none')&&massIndexes.every(i=>state.atlas[i].hash!==previous.atlas[i].hash)&&state.errors.length===0,{changedAtlasCanvases:changed,changedMassCanvases:massIndexes.length});
 const mono=await page.evaluate(()=>[...document.querySelectorAll('#atlas article')].map(a=>{
  const c=a.querySelector('canvas'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
  for(let i=0;i<data.length;i+=4)if(data[i+3]>200)colors.add(`${data[i]},${data[i+1]},${data[i+2]}`);
  return{style:a.dataset.style,family:a.dataset.family,colorCount:colors.size};
 }));
 check('Single-ink proof retains opaque paint in all families without depth shading',mono.every(m=>m.colorCount>0&&m.colorCount<=8),{families:mono});
 await page.locator('#show-bounds').check();state=await snapshot();check('Bounds toggle renders without errors',state.errors.length===0&&await page.locator('#show-bounds').isChecked());
 await page.locator('[data-text="NINGUÉM APAGA A MEMÓRIA DE UMA CIDADE QUE INSISTE EM CRIAR."]').click();state=await snapshot();
 check('Long-text preset updates all atlas inscriptions without overflow',state.errors.length===0&&state.results.filter(r=>r.width===480&&r.height===230).every(r=>r.text==='NINGUÉM APAGA A MEMÓRIA DE UMA CIDADE QUE INSISTE EM CRIAR.'));
 await page.locator('[data-text="MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE"]').click();state=await snapshot();
 await page.locator('#silhouette').uncheck();await page.selectOption('#surface','light');state=await snapshot();
 const facadeProofs=await page.evaluate(({text,styles})=>styles.map(style=>{
  const plan=window.letteringPreview.layoutGraffitiLettering(text,{style,writerSeed:77,seed:19,width:1280,height:320});
  return{style,text:plan?.text,lines:plan?.lines.length,bounds:plan?.bounds};
 }),{text:'MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE',styles:Object.keys(expected)});
 const visibleFacade=state.results.find(r=>r.width===1280&&r.height===320);
 check('Four-tile facade composes a complete phrase across broad lines',facadeProofs.length===styleCount&&facadeProofs.every(r=>r.text==='MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE'&&r.lines<=3&&r.bounds.width>=1280*.8&&r.bounds.width/r.bounds.height>=2)&&visibleFacade?.style==='bomb'&&visibleFacade.text==='MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE'&&state.errors.length===0,{facades:facadeProofs.map(r=>({style:r.style,lines:r.lines,horizontalCoverage:r.bounds.width/1280,aspect:r.bounds.width/r.bounds.height})),visibleFacade:visibleFacade?{style:visibleFacade.style,lines:visibleFacade.lines,bounds:visibleFacade.bounds}:null});
 const facadeScreenshot=output.replace(/\.json$/,'-facade.jpg');
 await page.locator('#ratios article').nth(1).screenshot({path:facadeScreenshot,type:'jpeg',quality:88});
 report.facadeScreenshot=facadeScreenshot;report.imagesGenerated++;
 await page.locator('#new-writer').click();const nextWriter=await page.locator('#writer').inputValue();check('Outro autor button advances existing control',Number(nextWriter)===Number(state.writer)+19);
 await page.locator('#new-seed').click();const nextSeed=await page.locator('#seed').inputValue();check('Outra execução button advances existing control',Number(nextSeed)===Number(state.seed)+83);
 await page.locator('#message').fill('SERENO');
 const nativeSizes=[];
 for(const width of [1440,850,375,320]){
  await page.setViewportSize({width,height:1000});
  const dimensions=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,canvases:[...document.querySelectorAll('#pixel-proofs canvas')].map(c=>{const r=c.getBoundingClientRect();return{width:c.width,height:c.height,cssWidth:r.width,cssHeight:r.height,maxWidth:getComputedStyle(c).maxWidth};})}));
  nativeSizes.push(dimensions);
  check(`Native pixel proof sizes remain 1:1 at ${width}px viewport`,dimensions.canvases.length===styleCount*2&&dimensions.canvases.every(c=>c.cssWidth===c.width&&c.cssHeight===c.height&&c.maxWidth==='none'),dimensions);
  check(`Gallery fits ${width}px viewport without document overflow`,dimensions.documentWidth<=width,{documentWidth:dimensions.documentWidth,viewport:width});
 }
 report.nativeSizes=nativeSizes;
 state=await snapshot();check('Preview API remains valid after all interactions',state.api.sameApi&&state.api.sameResults&&state.api.sameErrors&&state.api.functions&&state.errors.length===0,{api:state.api,compositionCount:state.count});
 await page.goto('http://suburban.local/tests/graffiti_lettering_preview.html?text=SERENO&writer=8&seed=102&tool=roller&surface=dark&silhouette',{waitUntil:'networkidle'});
 const query=await page.evaluate(()=>({text:document.getElementById('message').value,writer:document.getElementById('writer').value,seed:document.getElementById('seed').value,tool:document.getElementById('tool').value,surface:document.getElementById('surface').value,silhouette:document.getElementById('silhouette').checked,errors:window.letteringPreview.errors.length}));
 check('Existing query controls plus silhouette initialize correctly',query.text==='SERENO'&&query.writer==='8'&&query.seed==='102'&&query.tool==='roller'&&query.surface==='dark'&&query.silhouette&&query.errors===0,query);
 check('No browser console errors, page errors, or failed requests',!report.consoleErrors.length&&!report.pageErrors.length&&!report.failedRequests.length,{consoleErrors:report.consoleErrors,pageErrors:report.pageErrors,failedRequests:report.failedRequests});
 report.passed=true;
}catch(error){report.passed=false;report.failure=String(error);process.exitCode=1;}
finally{if(browser)await browser.close();report.completedAt=new Date().toISOString();await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,passed:report.passed,checks:report.checks.length,failed:report.checks.filter(c=>!c.passed),consoleErrors:report.consoleErrors,pageErrors:report.pageErrors,failure:report.failure},null,2));}
