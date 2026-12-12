import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM;
if(!playwright||!chromiumPath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT and SUBURBAN_BENCH_CHROMIUM.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href),root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(process.argv[2]||'/tmp/suburban-graffiti-horizontal'),baseline=process.env.SUBURBAN_HORIZONTAL_BASELINE;
const report={startedAt:new Date().toISOString(),externalNetwork:'blocked',pageErrors:[],consoleErrors:[],failedRequests:[],violations:[]};
let browser;
try{
 await mkdir(output,{recursive:true});
 browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox']});report.browser=browser.version();
 const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
 page.on('pageerror',e=>report.pageErrors.push(String(e)));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 await page.route('**/*',async route=>{
  try{
   const url=new URL(route.request().url());
   if(!['before.suburban.local','after.suburban.local'].includes(url.hostname)){await route.abort();return;}
   if(url.pathname==='/validation-horizontal.html'){await route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>Composição horizontal</title><body></body>'});return;}
   let path=resolve(root,'.'+decodeURIComponent(url.pathname));if(!path.startsWith(root))throw Error('Outside workspace');
   if(url.hostname==='before.suburban.local'&&baseline&&['city_graffiti_lettering.js','city_renderer_3d.js'].includes(basename(path)))path=resolve(baseline,basename(path));
   await route.fulfill({contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[extname(path)]||'application/octet-stream',body:await readFile(path)});
  }catch(error){await route.fulfill({status:404,body:String(error)});}
 });
 const samples={};
 for(const phase of baseline?['before','after']:['after']){
  await page.goto(`http://${phase}.suburban.local/validation-horizontal.html`,{waitUntil:'networkidle'});
  const result=await page.evaluate(async({phase})=>{
   const {drawGraffitiLettering,layoutGraffitiLettering}=await import('/js/city_graffiti_lettering.js'),{drawStyledStreetGraffiti,drawArtworkPreview}=await import('/js/city_renderer_3d.js');
   const {VECTOR_GRAFFITI_STYLES:styles}=await import('/js/city_graffiti_styles.js'),{graffitiCanvasSize}=await import('/js/city_graffiti_size.js');
   const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},violations=[],sample=[];
   const stats=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let minX=c.width,minY=c.height,maxX=-1,maxY=-1,count=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>2){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);count++;}return{bounds:[minX,minY,maxX,maxY],pixels:count};};
   const metadata=p=>({text:p.text,rows:p.lines.map(l=>l.text),fontSize:p.fontSize,bounds:p.bounds,orientation:p.orientation});
   const support={kind:'street-graffiti',surface:'wall',width:.86,height:1.64,tileWidth:1,tileHeight:1},piece={id:49,kind:'graffiti',creatorId:42,graffitiStyle:'bomb',message:'LINDONALDO XANTAZARINA EMISSIVO, TONTO DOS INFERNOS?',layers:[],color:0x4488aa,support};
   const size=graffitiCanvasSize(support,{preserveAspect:true}),wall=canvas(size.width,size.height),plan=drawStyledStreetGraffiti(wall.getContext('2d'),piece,piece,piece.color),preview=canvas(512,256),previewCtx=preview.getContext('2d');
   let framing;const drawImage=previewCtx.drawImage.bind(previewCtx);previewCtx.drawImage=(...args)=>{framing=args.slice(1);return drawImage(...args);};const previewPlan=drawArtworkPreview(previewCtx,piece);
   sample.push({id:'single-wall',image:wall.toDataURL('image/png'),...metadata(plan),width:wall.width,height:wall.height});sample.push({id:'inspector',image:preview.toDataURL('image/png'),...metadata(previewPlan),width:preview.width,height:preview.height});
   const wide=canvas(768,256),widePlan=drawGraffitiLettering(wide.getContext('2d'),'A RUA É NOSSA',{style:'bomb',width:768,height:256,writerSeed:42,seed:49,inkColor:'#4488aa'});sample.push({id:'wide-phrase',image:wide.toDataURL('image/png'),...metadata(widePlan),width:wide.width,height:wide.height});
   if(phase==='before')return{samples:sample};
   const check=(name,passed,details={})=>{if(!passed)violations.push({name,...details});};
   check('inspector retains installed wall plan',JSON.stringify(previewPlan)===JSON.stringify(plan));
   const [sx,sy,sw,sh,dx,dy,dw,dh]=framing||[],pb=previewPlan.bounds;
   check('inspector framing contains every painted mark',framing?.length===8&&sx<=pb.minX&&sy<=pb.minY&&sx+sw>=pb.maxX&&sy+sh>=pb.maxY&&sx>=0&&sy>=0&&sx+sw<=wall.width&&sy+sh<=wall.height,{framing,bounds:pb});
   check('inspector uses horizontal panel without stretching',framing?.length===8&&dw>preview.width*.8&&dx>=0&&dy>=0&&dx+dw<=preview.width+.01&&dy+dh<=preview.height+.01&&Math.abs(dw*sh-dh*sw)<.001,{framing});
   check('single tile keeps complete words',plan.lines.every(l=>!/^\p{L}/u.test(l.text)||[...plan.lines].slice(0,plan.lines.indexOf(l)).map(l=>l.text).join('').length===0||/\s$/u.test(plan.lines[plan.lines.indexOf(l)-1].text)),{rows:plan.lines.map(l=>l.text)});
   check('wide short phrase stays on one line',widePlan.lines.length===1,{rows:widePlan.lines.map(l=>l.text)});
   let rasterCases=0,installedCases=0;const textCases=['LINDONALDO DOS INFERNOS?','A RUA É NOSSA','SUBURBAN','AÇÃO & UNIÃO 2026!','  MEMÓRIA\nDA RUA!  '];
   for(const style of styles)for(const tool of ['spray','roller'])for(const [width,height]of [[128,244],[256,256],[768,256],[64,488]])for(const text of textCases){
    const c=canvas(width,height),ctx=c.getContext('2d'),opts={style,tool,width,height,writerSeed:42,seed:49,paintMode:'color',inkColor:'#4488aa'},p=drawGraffitiLettering(ctx,text,opts),s=stats(c),meta={style,tool,width,height,text};rasterCases++;
    check('all graphemes retained',p?.glyphs.map(g=>g.char).join('')===text,meta);
    const [x,y,r,b]=s.bounds,bb=p.bounds;check('visible ink and no surface clipping',s.pixels>0&&x>=1&&y>=1&&r<width-1&&b<height-1,{...meta,ink:s.bounds});
    check('paint stays in measured envelope',x>=bb.minX-1.6&&y>=bb.minY-1.6&&r<=bb.maxX+1.6&&b<=bb.maxY+1.6,{...meta,ink:s.bounds,plan:bb});
   }
   for(const style of styles)for(const [width,height]of [[.86,1.64],[2.58,1.64],[6.02,.86]]){
    const art={...piece,graffitiStyle:style,support:{...support,width,height}},sz=graffitiCanvasSize(art.support,{preserveAspect:true}),c=canvas(sz.width,sz.height),installed=drawStyledStreetGraffiti(c.getContext('2d'),art,art,art.color),inspector=drawArtworkPreview(canvas(512,256).getContext('2d'),art);installedCases++;
    check('installed and inspector composition match',JSON.stringify(installed)===JSON.stringify(inspector),{style,width,height});
   }
   for(const [width,height,columns,orientation]of [[256,488,2,'vertical'],[48,640,1,undefined]]){const p=layoutGraffitiLettering('SUBURBAN',{style:'pixo',width,height,writerSeed:42,padding:0,orientation});check('pixo pillar retains upright columns',p.orientation==='vertical'&&p.columnCount===columns,{width,height,orientation:p.orientation,columnCount:p.columnCount});}
   const pixoTile=layoutGraffitiLettering('SUBURBAN',{style:'pixo',width:256,height:488,writerSeed:42});check('pixo single tile reads horizontally by default',pixoTile.orientation==='horizontal'&&pixoTile.lines.length===1,{orientation:pixoTile.orientation,rows:pixoTile.lines.map(l=>l.text)});
   return{samples:sample,rasterCases,installedCases,violations};
  },{phase});
  samples[phase]=result.samples;delete result.samples;report[phase]=result;if(result.violations)report.violations.push(...result.violations);
 }
 const image=await page.evaluate(async samples=>{
  const sheet=document.createElement('canvas');sheet.width=1360;sheet.height=1170;const ctx=sheet.getContext('2d');ctx.fillStyle='#ece6d9';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.fillStyle='#292c2a';ctx.font='25px sans-serif';ctx.fillText('Composição · palavras inteiras e espaço horizontal',30,42);ctx.font='16px sans-serif';
  const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;});
  const phases=Object.keys(samples),labels={'inspector':'Ficha da obra · enquadramento da inscrição','single-wall':'Mesma parede de 1 tile · proporção física preservada','wide-phrase':'Faixa larga · A RUA É NOSSA'};
  for(let column=0;column<phases.length;column++){
   const phase=phases[column],x=30+column*670;ctx.fillStyle='#292c2a';ctx.font='21px sans-serif';ctx.fillText(phase==='before'?'Antes':'Depois',x,81);
   for(let row=0;row<3;row++){
    const id=['inspector','single-wall','wide-phrase'][row],entry=samples[phase].find(s=>s.id===id),image=await load(entry.image),y=118+row*340;ctx.font='15px sans-serif';ctx.fillStyle='#292c2a';ctx.fillText(labels[id],x,y);ctx.fillStyle='#d5c9b1';ctx.fillRect(x,y+15,630,280);
    const fit=Math.min(610/image.width,264/image.height);ctx.drawImage(image,x+(630-image.width*fit)/2,y+23+(264-image.height*fit)/2,image.width*fit,image.height*fit);
    ctx.font='12px sans-serif';ctx.fillStyle='#44483f';ctx.fillText(entry.rows.map(l=>l.trim()).join(' / '),x,y+317,630);
   }
  }
  return sheet.toDataURL('image/jpeg',.86);
 },samples);
 const bytes=Buffer.from(image.split(',')[1],'base64');if(bytes.length>=1000000)throw Error('Comparison exceeds 1 MB');await writeFile(resolve(output,'horizontal-antes-depois.jpg'),bytes);report.image={name:'horizontal-antes-depois.jpg',bytes:bytes.length};
 report.samples=Object.fromEntries(Object.entries(samples).map(([phase,entries])=>[phase,entries.map(({image,...rest})=>rest)]));
 report.passed=!report.violations.length&&!report.pageErrors.length&&!report.consoleErrors.length&&!report.failedRequests.length;
}catch(error){report.passed=false;report.failure=String(error);}
finally{if(browser)await browser.close();report.completedAt=new Date().toISOString();await mkdir(output,{recursive:true});await writeFile(resolve(output,'validacao.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,passed:report.passed,failure:report.failure,rasterCases:report.after?.rasterCases,installedCases:report.after?.installedCases,violations:report.violations.length,firstViolations:report.violations.slice(0,8),pageErrors:report.pageErrors,image:report.image},null,2));if(!report.passed)process.exitCode=1;}
