import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM,threePath=process.env.SUBURBAN_BENCH_THREE;
if(!playwright||!chromiumPath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT and SUBURBAN_BENCH_CHROMIUM to the installed browser runtime.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href),root=fileURLToPath(new URL('../',import.meta.url));
const visualOnly=process.argv.includes('--visual-only'),output=resolve(process.argv[2]||'/tmp/suburban-graffiti-paint'),report={startedAt:new Date().toISOString(),scope:visualOnly?'Visual inspection and gallery smoke only':'Procedural paint, native raster and installed renderer',externalNetwork:'blocked',pageErrors:[],consoleErrors:[],failedRequests:[],violations:[]};
let browser;
try{
 await mkdir(output,{recursive:true});
 browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox']});report.browser=browser.version();
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on('pageerror',e=>report.pageErrors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.route('https://**/*',r=>r.abort());
 await page.route('http://suburban.local/**',async route=>{
  try{
   const url=new URL(route.request().url());
   if(threePath&&url.pathname==='/validation-three.js'){await route.fulfill({contentType:'text/javascript',body:await readFile(resolve(threePath))});return;}
   const path=resolve(root,'.'+decodeURIComponent(url.pathname));if(!path.startsWith(root))throw Error('Outside workspace');
   await route.fulfill({contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[extname(path)]||'application/octet-stream',body:await readFile(path)});
  }catch{await route.fulfill({status:404,body:''});}
 });
 await page.goto('http://suburban.local/tests/graffiti_paint_preview.html',{waitUntil:'networkidle'});await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 const images={};
 if(!visualOnly){report.raster=await page.evaluate(async()=>{
  const {drawGraffitiLettering,layoutGraffitiLettering}=await import('../js/city_graffiti_lettering.js'),{drawGraffitiMaterial}=await import('../js/city_graffiti_material.js');
  const {VECTOR_GRAFFITI_STYLES:styles,GRAFFITI_LETTER_FAMILIES}=await import('../js/city_graffiti_styles.js'),{resolveGraffitiPaint,GRAFFITI_PALETTES,GRAFFITI_PAINT_TREATMENTS:treatments}=await import('../js/city_graffiti_paint.js');
  const violations=[],timings=[],families={},canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const data=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,hash=d=>{let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619);return h>>>0;};
  const stats=c=>{const d=data(c);let pixels=0,minX=c.width,minY=c.height,maxX=-1,maxY=-1,r=0,g=0,b=0,solid=0;const colors=new Set();
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i+3]>2){pixels++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}if(d[i+3]>200){solid++;r+=d[i];g+=d[i+1];b+=d[i+2];colors.add(`${d[i]>>4},${d[i+1]>>4},${d[i+2]>>4}`);}}
   return{pixels,bounds:[minX,minY,maxX,maxY],colors:colors.size,average:[r/(solid||1),g/(solid||1),b/(solid||1)],hash:hash(d)};};
  const draw=(text,options)=>{const c=canvas(options.width,options.height),ctx=c.getContext('2d',{willReadFrequently:true}),t=performance.now();const plan=drawGraffitiLettering(ctx,text,options);timings.push(performance.now()-t);return{c,plan,stats:stats(c)};};
  for(const style of styles){
   const wanted=GRAFFITI_LETTER_FAMILIES[style]||[],found=new Map();
   for(let writerSeed=0;writerSeed<512&&found.size<wanted.length;writerSeed++){const p=layoutGraffitiLettering('SERENO',{style,writerSeed,width:320,height:160});if(p&&!found.has(p.writer.familyName))found.set(p.writer.familyName,writerSeed);}
   families[style]=[...found].map(([family,writerSeed])=>({family,writerSeed}));if(found.size!==wanted.length)violations.push({kind:'missing-family',style,wanted,found:[...found.keys()]});
  }
  let boundsCases=0;
  for(const style of styles)for(const paintTreatment of treatments)for(const tool of ['spray','roller'])for(const [width,height]of [[128,64],[256,128],[1024,160]])for(const writerSeed of [0,17]){
   const options={style,paintTreatment,paintMode:'color',tool,width,height,writerSeed,seed:19,inkColor:'#e46f38'},c=canvas(width,height),ctx=c.getContext('2d');ctx.globalAlpha=.73;ctx.lineWidth=3.14;ctx.fillStyle='#ad1843';const originalState={alpha:ctx.globalAlpha,lineWidth:ctx.lineWidth,fillStyle:ctx.fillStyle};
   const plan=drawGraffitiLettering(ctx,'AÇÃO & UNIÃO',options),s=stats(c),meta={style,paintTreatment,tool,width,height,writerSeed};boundsCases++;
   if(!plan||!s.pixels){violations.push({kind:'empty',...meta});continue;}
   if(ctx.globalAlpha!==originalState.alpha||ctx.lineWidth!==originalState.lineWidth||ctx.fillStyle!==originalState.fillStyle)violations.push({kind:'context-state',...meta});
   const [x,y,r,b]=s.bounds,p=plan.bounds;
   if(x<1||y<1||r>=width-1||b>=height-1)violations.push({kind:'paint-on-canvas-edge',...meta,bounds:s.bounds});
   if(x<p.minX-1.6||y<p.minY-1.6||r>p.maxX+1.6||b>p.maxY+1.6)violations.push({kind:'paint-outside-plan',...meta,bounds:s.bounds,planBounds:p});
  }
  let determinismCases=0,paletteCases=0;
  for(const style of styles)for(const paintTreatment of treatments)for(const tool of ['spray','roller']){
   const opts={style,paintTreatment,tool,width:384,height:160,writerSeed:42,seed:19,inkColor:'#242126'},a=draw('SUBURBAN',opts);draw('OUTRO AUTOR',{...opts,writerSeed:3,seed:91});const b=draw('SUBURBAN',opts);
   if(a.stats.hash!==b.stats.hash)violations.push({kind:'nondeterministic-raster',style,paintTreatment,tool});determinismCases++;
  }
  const gestureFinishHashes=[];let gestureFinishCases=0;
  for(const style of ['pixo','tag','calligraffiti','throwup']){
   const finishes=[];for(const paintTreatment of treatments){
    const sample=draw('SUBURBAN',{style,paintTreatment,paintMode:'color',width:512,height:192,writerSeed:42,seed:19,inkColor:'#242126'});
    finishes.push({paintTreatment,hash:sample.stats.hash,paintedPixels:sample.stats.pixels});gestureFinishCases++;
   }
   if(new Set(finishes.map(f=>f.hash)).size!==treatments.length)violations.push({kind:'indistinct-gesture-finishes',style,finishes});
   gestureFinishHashes.push({style,finishes});
  }
  for(const style of styles){
   const opts={style,width:512,height:192,writerSeed:42,inkColor:'#242126'},a=resolveGraffitiPaint(layoutGraffitiLettering('SERENO',{...opts,seed:1}),opts),b=resolveGraffitiPaint(layoutGraffitiLettering('ALVORADA',{...opts,seed:91}),opts);
   if(a.paletteId!==b.paletteId||JSON.stringify(a.stops)!==JSON.stringify(b.stops))violations.push({kind:'author-palette-changes-between-words',style});paletteCases++;
  }
  const paletteHashes=[];for(const palette of GRAFFITI_PALETTES){const d=draw('SERENO',{style:'bubble',paintPalette:palette.id,paintTreatment:'fade',width:384,height:160,writerSeed:42,seed:19,inkColor:'#242126'});paletteHashes.push({paletteId:palette.id,hash:d.stats.hash,colors:d.stats.colors});paletteCases++;}
  if(new Set(paletteHashes.map(p=>p.hash)).size!==GRAFFITI_PALETTES.length)violations.push({kind:'indistinct-palettes',paletteHashes});
  const append=(ctx,path)=>{for(const c of path){if(c.op==='M')ctx.moveTo(c.x,c.y);else if(c.op==='L')ctx.lineTo(c.x,c.y);else if(c.op==='Q')ctx.quadraticCurveTo(c.x1,c.y1,c.x,c.y);else if(c.op==='C')ctx.bezierCurveTo(c.x1,c.y1,c.x2,c.y2,c.x,c.y);}};
  let counterCases=0;const counterStyles=styles.filter(s=>['bomb','bubble','block','3d','throwup'].includes(s));
  for(const style of counterStyles){
   let seeds=families[style].map(f=>f.writerSeed);
   if(style==='3d')seeds=[0,1,2,3];
   for(const writerSeed of seeds)for(const paintTreatment of treatments)for(const tool of ['spray','roller'])for(const size of [48,128])for(const char of ['A','B','O','P','R','4','6','8','9','&']){
    const {c,plan}=draw(char,{style,writerSeed,paintTreatment,tool,width:size,height:size,seed:19,inkColor:'#44575b'}),glyph=plan?.glyphs[0],pixels=data(c);
    if(!glyph||glyph.facePathCount<2){violations.push({kind:'missing-counter',style,char,writerSeed,size});continue;}
    for(const path of glyph.paths.slice(1,glyph.facePathCount)){
     const mask=canvas(size,size),mc=mask.getContext('2d');mc.beginPath();append(mc,path);mc.fill();const md=data(mask);let hole=0,transparent=0;
     for(let i=3;i<md.length;i+=4)if(md[i]>250){hole++;if(pixels[i]<24)transparent++;}
     if(!hole||!transparent)violations.push({kind:'closed-counter',style,char,writerSeed,size,tool,paintTreatment,hole,transparent});counterCases++;
    }
   }
  }
  const matrices=[[1,0,0,1,0,0],[.8,0,0,.65,40,24],[.94,.342,-.342,.94,80,12],[.8,.15,.1,.9,25,10]];let transformCases=0,wallCases=0;
  for(const style of styles)for(const paintTreatment of treatments)for(const matrix of matrices){
   const transformed=shift=>{const c=canvas(480,260),ctx=c.getContext('2d');ctx.setTransform(...matrix);if(shift)ctx.translate(-1000,-500);ctx.globalAlpha=.61;const state=JSON.stringify(ctx.getTransform());
    drawGraffitiLettering(ctx,'SERENO',{style,paintMode:'color',paintTreatment,width:320,height:160,x:shift?1000:0,y:shift?500:0,seed:19,writerSeed:42,opacity:.7});
    return{...stats(c),stateRestored:ctx.globalAlpha===.61&&JSON.stringify(ctx.getTransform())===state};};
   const a=transformed(false),b=transformed(true);transformCases++;
   if(!a.pixels||!b.pixels||!a.stateRestored||!b.stateRestored||a.bounds.some((v,i)=>Math.abs(v-b.bounds[i])>1)||Math.abs(a.pixels-b.pixels)>a.pixels*.08||a.average.some((v,i)=>Math.abs(v-b.average[i])>12))violations.push({kind:'transformed-paint-field',style,paintTreatment,matrix,a,b});
  }
  for(const style of styles)for(const tool of ['spray','roller']){
   const c=canvas(480,260),ctx=c.getContext('2d');ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,480,260);ctx.setTransform(.94,.342,-.342,.94,80,12);ctx.translate(-1000,-500);
   drawGraffitiLettering(ctx,'SERENO',{style,tool,width:320,height:160,x:1000,y:500,seed:19,writerSeed:42});const d=data(c);let opaque=true,changed=0;
   for(let i=0;i<d.length;i+=4){if(d[i+3]!==255)opaque=false;if(d[i]!==255||d[i+1]!==0||d[i+2]!==255)changed++;}
   if(!opaque||!changed)violations.push({kind:'wall-erased',style,tool,opaque,changed});wallCases++;
  }
  const {drawStyledStreetGraffiti}=await import('../js/city_renderer_3d.js');let rendererCases=0;
  for(const style of styles){
   const support={kind:'street-graffiti',surface:'wall',width:8.6,height:1.64,tileWidth:10,tileHeight:1},art={id:97,creatorId:42,kind:'graffiti',graffitiStyle:style,message:'AÇÃO & UNIÃO',layers:[],support},c=canvas(1024,195),plan=drawStyledStreetGraffiti(c.getContext('2d'),art,art,0x705235);
   if(!plan||!stats(c).pixels)violations.push({kind:'renderer-empty',style});rendererCases++;
   const fecal={...art,materialUsed:'fezes'},f=canvas(1024,195),fp=drawStyledStreetGraffiti(f.getContext('2d'),fecal,fecal,0x705235),reference=canvas(1024,195);
   drawGraffitiMaterial(reference.getContext('2d'),fp,{inkColor:0x705235,paintMode:'mono',outlineColor:'#c7beb0'});
   if(hash(data(f))!==hash(data(reference)))violations.push({kind:'fecal-not-mono',style,actual:hash(data(f)),expected:hash(data(reference))});rendererCases++;
  }
  timings.sort((a,b)=>a-b);
  return{styles,families,paletteCount:GRAFFITI_PALETTES.length,treatments,boundsCases,counterCases,determinismCases,gestureFinishCases,gestureFinishHashes,paletteCases,transformCases,wallCases,rendererCases,paletteHashes,timingsMs:{count:timings.length,p50:timings[Math.floor(timings.length*.5)],p95:timings[Math.floor(timings.length*.95)],max:timings.at(-1)},violations};
 });
 report.violations.push(...report.raster.violations);console.log(JSON.stringify({stage:'raster',cases:report.raster.boundsCases,counters:report.raster.counterCases,violations:report.raster.violations.length}));}
 const visuals=await page.evaluate(async()=>{
  const {drawGraffitiLettering,layoutGraffitiLettering}=await import('../js/city_graffiti_lettering.js'),{VECTOR_GRAFFITI_STYLES:styles,GRAFFITI_LETTER_FAMILIES}=await import('../js/city_graffiti_styles.js'),{GRAFFITI_PALETTES,GRAFFITI_PAINT_TREATMENTS:treatments}=await import('../js/city_graffiti_paint.js'),images={};
  const sheet=(w,h,title)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#e8e2d4';ctx.fillRect(0,0,w,h);ctx.fillStyle='#262925';ctx.font='23px sans-serif';ctx.fillText(title,24,34);return{c,ctx};};
  const label=(ctx,t,x,y)=>{ctx.fillStyle='#363b35';ctx.font='15px sans-serif';ctx.fillText(t,x,y);};
  const cell=(ctx,text,x,y,w,h,opts)=>{ctx.fillStyle='#c5bda9';ctx.fillRect(x,y,w,h);const c=document.createElement('canvas');c.width=w;c.height=h;drawGraffitiLettering(c.getContext('2d'),text,{width:w,height:h,inkColor:'#242126',seed:19,writerSeed:42,...opts});ctx.drawImage(c,x,y);};
  const finish=sheet(1440,750,'Seis acabamentos · mesmo autor e construção');for(let i=0;i<treatments.length;i++){const x=24+i%3*472,y=74+Math.floor(i/3)*330;label(finish.ctx,treatments[i],x,y);cell(finish.ctx,'SUBURBAN',x,y+12,448,274,{style:'bubble',paintTreatment:treatments[i]});}images.acabamentos=finish.c.toDataURL('image/jpeg',.84);
  const gestureStyles=['pixo','tag','calligraffiti','throwup'],gestures=sheet(1440,65+gestureStyles.length*420,'Seis acabamentos nos gestos e contornos · cor solicitada explicitamente');
  for(let row=0;row<gestureStyles.length;row++)for(let i=0;i<treatments.length;i++){const x=24+(i%3)*472,y=72+row*420+Math.floor(i/3)*210;label(gestures.ctx,`${gestureStyles[row]} · ${treatments[i]}`,x,y);cell(gestures.ctx,'SERENO',x,y+12,448,165,{style:gestureStyles[row],paintTreatment:treatments[i],paintMode:'color'});}images.gestosAcabamentos=gestures.c.toDataURL('image/jpeg',.86);
  const palettes=sheet(1440,1140,'Doze paletas · mesmo autor, palavra e degradê');for(let i=0;i<GRAFFITI_PALETTES.length;i++){const x=24+i%3*472,y=76+Math.floor(i/3)*266;label(palettes.ctx,GRAFFITI_PALETTES[i].id,x,y);cell(palettes.ctx,'SERENO',x,y+12,448,222,{style:'bomb',paintTreatment:'fade',paintPalette:GRAFFITI_PALETTES[i].id});}images.paletas=palettes.c.toDataURL('image/jpeg',.84);
  const authors=sheet(1440,1050,'Autoria · construção, paleta e ritmo em três palavras');for(let row=0;row<4;row++){const style=['bomb','bubble','block','3d'][row],writerSeed=[0,17,42,81][row],y=72+row*240;label(authors.ctx,`${style} · autor ${writerSeed}`,24,y);for(let col=0;col<3;col++)cell(authors.ctx,['SERENO','ALVORADA','AÇÃO & UNIÃO'][col],24+col*472,y+12,448,190,{style,writerSeed,paintTreatment:'fade'});}images.autores=authors.c.toDataURL('image/jpeg',.84);
  const repertory=sheet(1440,65+styles.length*230,'Cor, contorno e gesto · renderer procedural');for(let row=0;row<styles.length;row++){const style=styles[row],y=72+row*230;label(repertory.ctx,style,24,y);for(let col=0;col<3;col++)cell(repertory.ctx,['SERENO','MEMÓRIA','SUBURBAN'][col],24+col*472,y+12,448,185,{style,writerSeed:[0,17,42][col]});}images.repertorios=repertory.c.toDataURL('image/jpeg',.83);
  const scales=sheet(1440,65+styles.length*180,'Texturas pequenas · 128 × 64 e 256 × 128 · pixels em 1:1');for(let row=0;row<styles.length;row++){const y=72+row*180;label(scales.ctx,styles[row],24,y+18);cell(scales.ctx,'SERENO',210,y,128,64,{style:styles[row]});cell(scales.ctx,'SUBURBAN',400,y,256,128,{style:styles[row]});cell(scales.ctx,'AÇÃO & UNIÃO',720,y,640,128,{style:styles[row]});}images.escala=scales.c.toDataURL('image/jpeg',.86);
  const world=sheet(1440,920,'Suportes reais · renderer do jogo, preservando a proporção física');const api=window.graffitiPaintPreview;for(let i=0;i<4;i++){const item=api.results.filter(r=>r.kind==='renderer')[i];if(!item)continue;const x=24+(i%2)*708,y=74+Math.floor(i/2)*410,c=item.canvas,w=684,h=360,r=Math.min(w/c.width,h/c.height);label(world.ctx,`${item.piece.graffitiStyle} · ${item.piece.support.tileWidth} × ${item.piece.support.tileHeight} tiles${item.piece.materialUsed?' · '+item.piece.materialUsed:''}`,x,y);world.ctx.fillStyle='#bfb7a5';world.ctx.fillRect(x,y+12,w,h);world.ctx.drawImage(c,x+(w-c.width*r)/2,y+12+(h-c.height*r)/2,c.width*r,c.height*r);}images.suportes=world.c.toDataURL('image/jpeg',.84);
  const familyRows=[];for(const style of styles.filter(s=>['bomb','bubble','throwup'].includes(s))){const found=new Map();for(let writerSeed=0;writerSeed<512&&found.size<GRAFFITI_LETTER_FAMILIES[style].length;writerSeed++){const plan=layoutGraffitiLettering('SERENO',{style,writerSeed,width:320,height:160});if(!found.has(plan.writer.familyName))found.set(plan.writer.familyName,writerSeed);}for(const [family,writerSeed]of found)familyRows.push({style,family,writerSeed});}
  const familyProof=sheet(1440,65+familyRows.length*220,'Quatro construções por repertório · massa e execução vazada');for(let row=0;row<familyRows.length;row++){const item=familyRows[row],y=72+row*220;label(familyProof.ctx,`${item.style} · ${item.family} · autor ${item.writerSeed}`,24,y);for(let col=0;col<3;col++)cell(familyProof.ctx,['SERENO','SUBURBAN','MEMÓRIA'][col],24+col*472,y+12,448,178,{...item});}images.familias=familyProof.c.toDataURL('image/jpeg',.84);
  const eyeRows=[...familyRows.filter(f=>f.style!=='throwup')];for(const style of ['block','3d'])for(const writerSeed of style==='3d'?[0,1,2,3]:[0,1])eyeRows.push({style,writerSeed,family:layoutGraffitiLettering('O',{style,writerSeed}).writer.familyName});
  const eyes=sheet(1440,65+eyeRows.length*158,'Contraformas · raster48 × 48 ampliado2× sem interpolação'),chars=['A','B','O','P','R','4','6','8','9','&'];for(let row=0;row<eyeRows.length;row++){const item=eyeRows[row],y=72+row*158;label(eyes.ctx,`${item.style} · ${item.family} · autor ${item.writerSeed}`,24,y);for(let col=0;col<chars.length;col++){const x=24+col*140,c=document.createElement('canvas');c.width=c.height=48;drawGraffitiLettering(c.getContext('2d'),chars[col],{...item,width:48,height:48,seed:19,inkColor:'#44575b'});eyes.ctx.fillStyle='#c5bda9';eyes.ctx.fillRect(x,y+12,124,124);eyes.ctx.imageSmoothingEnabled=false;eyes.ctx.drawImage(c,x+14,y+12,96,96);label(eyes.ctx,chars[col],x+58,y+124);}}images.contraformas=eyes.c.toDataURL('image/jpeg',.86);
  return images;
 });Object.assign(images,visuals);
 report.gallery={checks:[],initialErrors:await page.evaluate(()=>window.graffitiPaintPreview.errors)};
 const galleryCheck=(name,passed,details={})=>{report.gallery.checks.push({name,passed,...details});if(!passed)report.violations.push({kind:'gallery',name,...details});};
 galleryCheck('initial rendering',report.gallery.initialErrors.length===0);
 const control=(selector,value)=>page.locator(selector).fill(value);
 await control('#message','AÇÃO & UNIÃO 2026!');await page.selectOption('#style','bubble');await page.selectOption('#palette','pitanga');await page.selectOption('#treatment','spots');await page.locator('#mono').check();await page.selectOption('#tool','roller');
 const state=await page.evaluate(()=>({errors:window.graffitiPaintPreview.errors,main:window.graffitiPaintPreview.results[0]?.paint,text:window.graffitiPaintPreview.results[0]?.plan.text}));galleryCheck('text, palette, finish, mono and tool controls',!state.errors.length&&state.text==='AÇÃO & UNIÃO 2026!'&&state.main?.paletteId==='pitanga'&&!state.main?.colorful,state);
 await page.locator('#mono').uncheck();await page.selectOption('#style','pixo');await page.selectOption('#treatment','fade');
 const explicitPaint=await page.evaluate(()=>({main:window.graffitiPaintPreview.results[0]?.paint,errors:window.graffitiPaintPreview.errors}));galleryCheck('explicit finish activates colored pixo for exploration',explicitPaint.main?.colorful&&!explicitPaint.errors.length);
 await page.selectOption('#treatment','auto');const economical=await page.evaluate(()=>({main:window.graffitiPaintPreview.results[0]?.paint,comparisons:window.graffitiPaintPreview.results.slice(1,7).map(r=>r.paint?.colorful)}));galleryCheck('author default preserves economical pixo and six explicit colored comparisons',!economical.main?.colorful&&economical.comparisons.every(Boolean));
 await page.selectOption('#style','bubble');await page.selectOption('#palette','auto');await page.selectOption('#treatment','auto');await control('#message','SUBURBAN');
 for(const width of [1440,850,375,320]){await page.setViewportSize({width,height:1000});const dimensions=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,native:[...document.querySelectorAll('#native canvas')].map(c=>{const r=c.getBoundingClientRect();return{w:c.width,h:c.height,cw:r.width,ch:r.height};})}));galleryCheck(`native scale and no overflow at ${width}`,dimensions.documentWidth<=width&&dimensions.native.every(c=>c.w===c.cw&&c.h===c.ch),dimensions);}
 await page.setViewportSize({width:1440,height:1000});await page.selectOption('#tool','spray');await page.screenshot({path:resolve(output,'galeria.jpg'),type:'jpeg',quality:82,fullPage:false});
 const galleryImage=await readFile(resolve(output,'galeria.jpg'));if(galleryImage.length>=1000000)throw Error('Gallery screenshot exceeds1 MB');
 images.galeria='data:image/jpeg;base64,'+galleryImage.toString('base64');
 if(threePath){
  report.scene3d=await page.evaluate(async()=>{
   const THREE=await import('/validation-three.js'),{syncUrbanArt}=await import('../js/city_renderer_3d.js'),{VECTOR_GRAFFITI_STYLES:styles}=await import('../js/city_graffiti_styles.js');
   const scene=new THREE.Scene();scene.background=new THREE.Color(0xdad6c9);scene.add(new THREE.HemisphereLight(0xffffff,0x7c8172,2.2));const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-2,10,-8);scene.add(sun);
   const floor=new THREE.Mesh(new THREE.PlaneGeometry(22,24),new THREE.MeshLambertMaterial({color:0x8d9083}));floor.rotation.x=-Math.PI/2;floor.position.set(6,-.02,7);scene.add(floor);
   const world={width:32,height:32,revision:0,getTile:()=>8,getHeight:()=>0,hasSidewalk:()=>true},buildings=[],art=[];
   for(let i=0;i<styles.length;i++){
    const x=1+(i%3)*4.2,y=2,z=1.8+Math.floor(i/3)*3.6,wall=new THREE.Mesh(new THREE.BoxGeometry(3.7,3.6,1.4),new THREE.MeshLambertMaterial({color:[0xc8bba2,0xb5b9ad,0xc4b8ae][i%3]}));wall.position.set(x+1.85,z,y+.7);scene.add(wall);
    buildings.push({id:i+1,active:true,entity:{x,y,destroyed:false},width:3.7,depth:1.4,floors:6,units:[],terrain:{base:0}});
    const support={kind:'street-graffiti',surface:'wall',buildingId:i+1,side:0,rotation:Math.PI,floor:0,tileWidth:4,tileHeight:2,position:{x:x+1.85,y:y-.025,z},width:3.44,height:3.28};
    art.push({id:101+i,kind:'graffiti',creatorId:[0,17,42][i%3],graffitiStyle:styles[i],message:['RUA','UNIÃO','SERENO'][i%3],color:0xd76a35,layers:[],entity:{x:support.position.x,y:support.position.y,destroyed:false},support,flagArtworkCleanupVersion:1});
   }
   const city={world,minute:0,initialSeed:1337,buildings,building:id=>buildings.find(b=>b.id===id),justice:{art,artRevision:0}},renderer={scene};let frames=0;do{syncUrbanArt(renderer,THREE,city,world);frames++;}while(renderer._urbanArtPending.size&&frames<100);
   const textures=[],violations=[];for(const piece of art){const group=renderer.urbanArtMeshes.get(piece.id),mesh=group?.children.find(c=>c.material?.map),canvas=mesh?.material.map.image;if(!group?.visible||!canvas){violations.push({kind:'scene-art-missing',style:piece.graffitiStyle});continue;}const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,colors=new Set();let opaque=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>200){opaque++;colors.add(`${pixels[i]>>4},${pixels[i+1]>>4},${pixels[i+2]>>4}`);}if(!opaque)violations.push({kind:'scene-empty-texture',style:piece.graffitiStyle});textures.push({style:piece.graffitiStyle,width:canvas.width,height:canvas.height,colors:colors.size,opaque});}
   const cached=renderer.urbanArtMeshes.get(art[0].id);syncUrbanArt(renderer,THREE,city,world);const cacheStable=cached===renderer.urbanArtMeshes.get(art[0].id);if(!cacheStable)violations.push({kind:'scene-cache-invalid'});
   const gpu=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gpu.setSize(1440,1000);gpu.setPixelRatio(1);const camera=new THREE.PerspectiveCamera(38,1.44,.1,150);camera.position.set(16,10,-19);camera.lookAt(6.9,5.4,2.7);gpu.render(scene,camera);const gl=gpu.getContext(),webglError=gl.getError();if(webglError!==0)violations.push({kind:'webgl-error',code:webglError});const image=gpu.domElement.toDataURL('image/jpeg',.84);gpu.dispose();return{fixtureCount:art.length,frames,textures,cacheStable,webglError,violations,image};
  });images.cena3d=report.scene3d.image;delete report.scene3d.image;report.violations.push(...report.scene3d.violations);
 }
 report.images=[];for(const [name,data]of Object.entries(images)){const bytes=Buffer.from(data.split(',')[1],'base64');if(bytes.length>=1000000)throw Error(`${name} exceeds the 1 MB image limit`);await writeFile(resolve(output,name+'.jpg'),bytes);report.images.push({name:name+'.jpg',bytes:bytes.length});}
 report.passed=!report.violations.length&&!report.pageErrors.length&&!report.consoleErrors.length&&!report.failedRequests.length;
}catch(error){report.passed=false;report.failure=String(error);}
finally{if(browser)await browser.close();report.completedAt=new Date().toISOString();await mkdir(output,{recursive:true});await writeFile(resolve(output,'validacao.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,passed:report.passed,failure:report.failure,violations:report.violations.length,firstViolations:report.violations.slice(0,8),pageErrors:report.pageErrors,images:report.images},null,2));if(!report.passed)process.exitCode=1;}
