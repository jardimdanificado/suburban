import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Same external browser setup as validate-cartazismo.mjs; no application dependency.
const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM,threePath=process.env.SUBURBAN_BENCH_THREE,
 baselinePath=process.env.SUBURBAN_BENCH_LETTERING_BASELINE;
if(!playwright||!chromiumPath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT and SUBURBAN_BENCH_CHROMIUM to the installed browser runtime.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href);
const root=fileURLToPath(new URL('../',import.meta.url)),output=resolve(process.argv[2]||'/tmp/suburban-pixo-validation');
const browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox']});
try{
  await mkdir(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://**/*',route=>route.abort());
  // Serve workspace files through browser interception without a listening
  // server or external requests. Browser launch still needs local OS sockets.
  await page.route('http://suburban.local/**',async route=>{
    try{
      if(threePath&&new URL(route.request().url()).pathname==='/validation-three.js'){
        await route.fulfill({contentType:'text/javascript',body:await readFile(resolve(threePath))});return;
      }
      if(baselinePath&&new URL(route.request().url()).pathname==='/validation-lettering-v1.js'){
        await route.fulfill({contentType:'text/javascript',body:await readFile(resolve(baselinePath))});return;
      }
      const path=resolve(root,'.'+decodeURIComponent(new URL(route.request().url()).pathname));
      if(!path.startsWith(root))throw Error('Outside root');
      const contentType=({'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.ttf':'font/ttf'})[extname(path)]||'application/octet-stream';
      await route.fulfill({contentType,body:await readFile(path)});
    }catch{await route.fulfill({status:404,body:''});}
  });
  await page.goto('http://suburban.local/tests/graffiti_lettering_preview.html',{waitUntil:'networkidle'});
  const result=await page.evaluate(async()=>{
    const {drawGraffitiLettering}=await import('../js/city_graffiti_lettering.js');
    const {drawStyledStreetGraffiti}=await import('../js/city_renderer_3d.js');
    const {graffitiCanvasSize}=await import('../js/city_graffiti_size.js');
    const {VECTOR_GRAFFITI_STYLES:styles}=await import('../js/city_graffiti_styles.js');
    const tools=['spray','roller'],sizes=[[256,256],[512,256],[128,512],[512,128],[96,192],[768,128]],
      texts=['SERENO','SUBURBAN','AÇÃO & UNIÃO 2026!','ÓRGÃO / CÊ / NÃO','A RUA É NOSSA. MORADIA JÁ!','ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789'],violations=[],times=[];
    let count=0,painted=0;
    const b=(rect,k)=>rect[k]??({left:rect.minX,top:rect.minY,right:rect.maxX,bottom:rect.maxY})[k];
    for(const style of styles)for(const tool of tools)for(const [width,height]of sizes)for(const text of texts)for(const writerSeed of [17,42]){
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true}),t=performance.now();
      ctx.globalAlpha=.73;ctx.lineWidth=3.14;ctx.fillStyle='#ad1843';ctx.setTransform(1,0,0,1,0,0);
      const originalState={alpha:ctx.globalAlpha,lineWidth:ctx.lineWidth,fillStyle:ctx.fillStyle};
      const plan=drawGraffitiLettering(ctx,text,{style,tool,width,height,writerSeed,seed:190,inkColor:0xa03f32});
      times.push(performance.now()-t);count++;
      const meta={style,tool,width,height,text,writerSeed};
      if(!plan){violations.push({...meta,kind:'no-plan'});continue;}
      if(plan.glyphs.map(g=>g.char).join('')!==text)violations.push({...meta,kind:'lost-text'});
      if(ctx.globalAlpha!==originalState.alpha||ctx.lineWidth!==originalState.lineWidth||ctx.fillStyle!==originalState.fillStyle)violations.push({...meta,kind:'context-state'});
      const data=ctx.getImageData(0,0,width,height).data;
      let minX=width,minY=height,maxX=-1,maxY=-1,n=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>2){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);n++;}
      painted+=n;
      if(!n)violations.push({...meta,kind:'empty-paint'});
      if(minX<1||minY<1||maxX>=width-1||maxY>=height-1)violations.push({...meta,kind:'paint-on-canvas-edge',bounds:{minX,minY,maxX,maxY}});
      const pb=plan.bounds;
      if(minX<b(pb,'left')-1.6||minY<b(pb,'top')-1.6||maxX>b(pb,'right')+1.6||maxY>b(pb,'bottom')+1.6)violations.push({...meta,kind:'paint-outside-plan',bounds:{minX,minY,maxX,maxY},planBounds:pb});
    }
    let integrationCount=0;
    for(const style of styles)for(const [width,height]of [[.86,1.64],[1.72,.42],[.86,.86],[6.02,14.76]]){
      const support={kind:'street-graffiti',surface:'wall',width,height},size=graffitiCanvasSize(support,{preserveAspect:true}),canvas=document.createElement('canvas');
      canvas.width=size.width;canvas.height=size.height;
      const art={id:33,creatorId:42,kind:'graffiti',graffitiStyle:style,message:'A RUA É NOSSA',support,layers:[]},ctx=canvas.getContext('2d');
      const intact=drawStyledStreetGraffiti(ctx,art,art,0xc94731),before=ctx.getImageData(0,0,canvas.width,canvas.height).data.reduce((n,v,i)=>n+(i%4===3?v:0),0);
      ctx.clearRect(0,0,canvas.width,canvas.height);drawStyledStreetGraffiti(ctx,art,art,0xc94731,.7);
      const after=ctx.getImageData(0,0,canvas.width,canvas.height).data.reduce((n,v,i)=>n+(i%4===3?v:0),0);
      if(!intact||after>=before)violations.push({kind:'integration-cleaning',style,width,height,before,after});
      integrationCount++;
    }
    const pngs={};
    const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=styles.length*275;const sc=sheet.getContext('2d');
    sc.fillStyle='#e8e4da';sc.fillRect(0,0,sheet.width,sheet.height);
    for(let row=0;row<styles.length;row++)for(let col=0;col<3;col++){
      const x=col*480,y=row*275,style=styles[row];sc.fillStyle='#d6d0c2';sc.fillRect(x+12,y+32,456,225);
      const canvas=document.createElement('canvas');canvas.width=456;canvas.height=225;
      drawGraffitiLettering(canvas.getContext('2d'),['SUBURBAN','SUBURBAN','AÇÃO & UNIÃO'][col],{style,tool:col===1?'roller':'spray',width:456,height:225,seed:7,writerSeed:42,inkColor:['bomb','bubble'].includes(style)?(col===2?0xb45c46:0x8babb1):(col===2?0x9d3e32:0x242126),outlineColor:'#17161b'});
      sc.drawImage(canvas,x+12,y+32);sc.fillStyle='#29272b';sc.font='16px sans-serif';sc.fillText(style+' · '+(col===1?'rolo':'spray'),x+14,y+22);
    }
    pngs.amostras=sheet.toDataURL('image/jpeg',.82);
    // Applied to a schematic wall in physical proportions, without texture distortion.
    const wall=document.createElement('canvas');wall.width=1440;wall.height=960;const wc=wall.getContext('2d');
    wc.fillStyle='#e5e0d5';wc.fillRect(0,0,1440,960);
    const fixtures=[{x:25,y:45,w:315,h:600,pw:.86,ph:1.64,style:'pixo',message:'SUBURBAN'},
      {x:370,y:45,w:1000,h:244,pw:1.72,ph:.42,style:'pixo',message:'A RUA É NOSSA'},
      {x:370,y:325,w:490,h:310,pw:2,ph:1.27,style:'bomb',message:'SERENO'},
      {x:890,y:325,w:480,h:310,pw:2,ph:1.29,style:'tag',message:'MEMÓRIA'},
      {x:25,y:695,w:1345,h:205,pw:6.02,ph:.92,style:'bubble',message:'AÇÃO & UNIÃO'}];
    for(const f of fixtures){
      wc.fillStyle='#cbc4b5';wc.fillRect(f.x,f.y,f.w,f.h);wc.strokeStyle='#b6ae9e';wc.lineWidth=1;
      for(let yy=f.y+31;yy<f.y+f.h;yy+=32){wc.beginPath();wc.moveTo(f.x,yy);wc.lineTo(f.x+f.w,yy);wc.stroke();}
      const support={kind:'street-graffiti',surface:'wall',width:f.pw,height:f.ph},size=graffitiCanvasSize(support,{preserveAspect:true}),c=document.createElement('canvas');c.width=size.width;c.height=size.height;
      const art={id:77,creatorId:42,kind:'graffiti',graffitiStyle:f.style,message:f.message,layers:[],support};drawStyledStreetGraffiti(c.getContext('2d'),art,art,0x26232b);
      wc.drawImage(c,f.x,f.y,f.w,f.h);wc.fillStyle='#302b29';wc.font='16px sans-serif';wc.fillText(f.style+' · '+f.pw+' × '+f.ph,f.x,f.y-12);
    }
    pngs.superficies=wall.toDataURL('image/jpeg',.82);
    times.sort((a,b)=>a-b);
    return{count,integrationCount,paintedPixels:painted,violations,timingsMs:{p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1)},images:pngs};
  });
  const atelier=await page.evaluate(async({baseline})=>{
    const current=await import('../js/city_graffiti_lettering.js'),old=baseline?await import('/validation-lettering-v1.js'):null;
    const {VECTOR_GRAFFITI_STYLES:styles,GRAFFITI_LETTER_FAMILIES}=await import('../js/city_graffiti_styles.js');
    const images={},violations=[];
    const sheet=(width,height)=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.fillStyle='#e7e2d7';ctx.fillRect(0,0,width,height);return{canvas,ctx};};
    const label=(ctx,text,x,y,size=16)=>{ctx.fillStyle='#37352f';ctx.font=`${size}px sans-serif`;ctx.fillText(text,x,y);};
    const cell=(ctx,text,x,y,width,height,options,draw=current.drawGraffitiLettering)=>{
      ctx.fillStyle='#d1c9b9';ctx.fillRect(x,y,width,height);
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const paint=c.getContext('2d'),plan=draw(paint,text,{width,height,...options});
      if(options.silhouette){paint.globalCompositeOperation='source-in';paint.fillStyle=options.color;paint.fillRect(0,0,width,height);}
      ctx.drawImage(c,x,y);return plan;
    };
    if(old){
      const {canvas,ctx}=sheet(1440,1120);
      label(ctx,'Primeira aplicação',24,35,22);label(ctx,'Nova construção',744,35,22);
      for(let i=0;i<4;i++){
        const style=styles[i],opts={style,writerSeed:42,seed:7,tool:'spray',color:i<2?'#242126':'#8babb1',outlineColor:'#17161b'};
        label(ctx,style,24,78+i*258);label(ctx,style,744,78+i*258);
        cell(ctx,'SUBURBAN',24,92+i*258,672,218,opts,old.drawGraffitiLettering);
        cell(ctx,'SUBURBAN',744,92+i*258,672,218,opts);
      }
      images.evolucao=canvas.toDataURL('image/jpeg',.84);
    }
    const families={},atlas=sheet(1440,styles.length*275);
    for(let row=0;row<styles.length;row++){
      const style=styles[row],count=GRAFFITI_LETTER_FAMILIES[style].length,seeds=new Map();
      for(let seed=0;seed<150&&seeds.size<count;seed++){
        const plan=current.layoutGraffitiLettering('SERENO',{style,width:640,height:240,writerSeed:seed});
        if(!seeds.has(plan.writer.familyName))seeds.set(plan.writer.familyName,seed);
      }
      if(seeds.size!==count)violations.push({kind:'missing-family',style,expected:count,found:seeds.size});
      families[style]=[...seeds].map(([family,writerSeed])=>({family,writerSeed}));
      const w=(1392-(count-1)*16)/count;
      label(atlas.ctx,style,24,row*275+34,20);
      let col=0;
      for(const [family,writerSeed]of seeds){
        const x=24+col*(w+16),y=row*275+62;
        label(atlas.ctx,family,x,y-9,14);
        cell(atlas.ctx,'SERENO',x,y,Math.floor(w),185,{style,writerSeed,seed:7,tool:'spray',color:style==='3d'?'#a7bfc7':'#242126',outlineColor:style==='3d'?'#242126':'#bfb6a5'});
        col++;
      }
    }
    images.autorias=atlas.canvas.toDataURL('image/jpeg',.84);
    const expansion=sheet(1440,1020),newHands=[['pixo',27],['pixo',3],['tag',4],['stencil',1],['stencil',0],['block',1],['block',0],['3d',1],['3d',0]];
    label(expansion.ctx,'Novas construções · mesmo renderer do mundo',24,34,22);
    for(let i=0;i<newHands.length;i++){
      const [style,writerSeed]=newHands[i],x=24+(i%3)*472,y=70+Math.floor(i/3)*312;
      const family=current.layoutGraffitiLettering('SERENO',{style,writerSeed}).writer.familyName;
      label(expansion.ctx,`${style==='3d'?'3D pintado':style} · ${family}`,x,y,17);
      const opts={style,writerSeed,seed:19,tool:'spray',color:style==='3d'?'#92b5bf':['block'].includes(style)?'#b08858':'#242126',outlineColor:'#242126'};
      cell(expansion.ctx,'SUBURBAN',x,y+14,448,140,opts);
      cell(expansion.ctx,'MEMÓRIA',x,y+162,448,116,opts);
    }
    images.expansao=expansion.canvas.toDataURL('image/jpeg',.84);
    const scale=sheet(1440,80+styles.length*240),sizes=[[128,64],[256,128],[384,192]];
    label(scale.ctx,'Texturas a 1:1 · sem ampliação dos pixels',24,33,20);
    for(let row=0;row<styles.length;row++){
      const style=styles[row],y=72+row*240;label(scale.ctx,style,24,y+24,18);
      for(let col=0;col<sizes.length;col++){
        const [w,h]=sizes[col],x=160+col*408;label(scale.ctx,`${w} × ${h}`,x,y+22,14);
        cell(scale.ctx,'SERENO',x,y+40,w,h,{style,writerSeed:42,seed:7,tool:'spray',color:row<2?'#242126':'#8babb1',outlineColor:'#242126'});
      }
    }
    images.escala=scale.canvas.toDataURL('image/jpeg',.84);
    const words=sheet(1440,20+styles.length*260),repertoire=sheet(1440,20+styles.length*365),proofText='ABCDEFGHIJKLM\nNOPQRSTUVWXYZ\n0123456789 ÀÁÂÃÉÊÍÓÔÕÚÜÇ\n& @ !? ·•… Nº 1ª +−= / #';
    for(let row=0;row<styles.length;row++){
      const style=styles[row],writerSeed=style==='bomb'?0:42;
      label(words.ctx,style,24,row*260+30,20);label(repertoire.ctx,style,24,row*365+30,20);
      for(let col=0;col<3;col++)cell(words.ctx,['SERENO','ALVORADA','MEMÓRIA'][col],24+col*472,row*260+48,448,188,
        {style,writerSeed,seed:19,tool:'spray',color:row<2?'#242126':'#839da5',outlineColor:'#242126'});
      cell(repertoire.ctx,proofText,24,row*365+48,1392,290,{style,writerSeed,seed:19,tool:'spray',color:'#242126',outlineColor:'#a69d8d'});
    }
    images.palavras=words.canvas.toDataURL('image/jpeg',.84);images.repertorio=repertoire.canvas.toDataURL('image/jpeg',.84);

    // Same five inscriptions in every construction, without a contrasting
    // outline, crease or shadow that could disguise the word silhouette.
    const names=['SERENO','SUBURBAN','ALVORADA','MEMÓRIA','AÇÃO & UNIÃO'];
    for(const style of styles){
      const proof=sheet(1440,80+families[style].length*205);
      label(proof.ctx,`${style} · parentesco entre nomes · tinta única`,24,32,20);
      for(let row=0;row<families[style].length;row++){
        const {family,writerSeed}=families[style][row],y=60+row*205;
        label(proof.ctx,family,24,y+15,14);
        for(let col=0;col<names.length;col++)cell(proof.ctx,names[col],24+col*280,y+30,264,158,
          {style,writerSeed,seed:19,tool:'spray',color:'#242126',outlineColor:'#242126',shadowColor:'#242126',silhouette:true});
      }
      images[`autores-${style}`]=proof.canvas.toDataURL('image/jpeg',.84);
    }

    // Check actual transparent counter pixels after outline, shadow, pigment
    // and details have been painted, including the small in-game scale.
    let counterCases=0,determinismCases=0;
    const eyes=sheet(1440,1520);label(eyes.ctx,'Contraformas · raster de 48 × 48 ampliado 2× sem interpolação',24,32,20);
    const counterChars=['A','B','D','O','P','Q','R','0','6','8','9','&'];
    const append=(ctx,path)=>{for(const c of path){if(c.op==='M')ctx.moveTo(c.x,c.y);else if(c.op==='L')ctx.lineTo(c.x,c.y);else if(c.op==='Q')ctx.quadraticCurveTo(c.x1,c.y1,c.x,c.y);else if(c.op==='C')ctx.bezierCurveTo(c.x1,c.y1,c.x2,c.y2,c.x,c.y);}};
    for(const style of ['bomb','bubble','block','3d']){
     // Both projection signs for each block hand, plus the narrow eye of 4.
     const writers=style==='3d'?[0,1,2,3].map(writerSeed=>({writerSeed,family:current.layoutGraffitiLettering('O',{style,writerSeed}).writer.familyName})):families[style];
     for(const {writerSeed,family}of writers)for(const tool of ['spray','roller'])for(const size of [48,128])for(const char of style==='block'||style==='3d'?[...counterChars,'4']:counterChars){
      const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d',{willReadFrequently:true});
      const plan=current.drawGraffitiLettering(ctx,char,{style,tool,width:size,height:size,writerSeed,seed:19,inkColor:'#44575b',outlineColor:'#111111'}),glyph=plan?.glyphs[0];
      if(!glyph||glyph.facePathCount<2){violations.push({kind:'missing-counter',style,tool,char,writerSeed,size});continue;}
      if(size===48&&tool==='spray'&&counterChars.includes(char)&&families[style].some(f=>f.writerSeed===writerSeed)){
        const row=(['bomb','bubble','block','3d'].indexOf(style)*2)+families[style].findIndex(f=>f.writerSeed===writerSeed),col=counterChars.indexOf(char),x=24+col*116,y=70+row*180;
        if(col===0)label(eyes.ctx,`${style} · ${family}`,24,y-8,14);
        eyes.ctx.fillStyle='#d1c9b9';eyes.ctx.fillRect(x,y,108,108);eyes.ctx.imageSmoothingEnabled=false;
        eyes.ctx.drawImage(c,x+6,y+6,96,96);label(eyes.ctx,char,x+42,y+132,16);
      }
      const data=ctx.getImageData(0,0,size,size).data;
      for(const path of glyph.paths.slice(1,glyph.facePathCount)){
        const mask=document.createElement('canvas');mask.width=mask.height=size;const mc=mask.getContext('2d',{willReadFrequently:true});mc.beginPath();append(mc,path);mc.fill();
        const md=mc.getImageData(0,0,size,size).data;let transparent=0,hole=0;
        for(let p=3;p<md.length;p+=4)if(md[p]>250){hole++;if(data[p]<24)transparent++;}
        if(!hole||!transparent)violations.push({kind:'closed-counter',style,tool,char,writerSeed,size,hole,transparent});
        counterCases++;
      }
    }
    }
    images.contraformas=eyes.canvas.toDataURL('image/jpeg',.86);
    // A stencil matrix has no floating negative islands. Flood-fill real
    // post-material pixels from the canvas border through each bridge channel.
    let stencilCases=0;
    for(const {writerSeed}of families.stencil)for(const tool of ['spray','roller'])for(const seed of [0,19,190])for(const size of [48,128])for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'){
      const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');
      current.drawGraffitiLettering(ctx,char,{style:'stencil',tool,width:size,height:size,writerSeed,seed});
      const data=ctx.getImageData(0,0,size,size).data,seen=new Uint8Array(size*size),queue=[];
      const visit=p=>{if(!seen[p]&&data[p*4+3]<24){seen[p]=1;queue.push(p);}};
      for(let i=0;i<size;i++){visit(i);visit((size-1)*size+i);visit(i*size);visit(i*size+size-1);}
      for(let i=0;i<queue.length;i++){const p=queue[i],x=p%size,y=Math.floor(p/size);
        if(x)visit(p-1);if(x<size-1)visit(p+1);if(y)visit(p-size);if(y<size-1)visit(p+size);
      }
      let islands=0;for(let p=0;p<seen.length;p++)if(data[p*4+3]<24&&!seen[p])islands++;
      if(islands)violations.push({kind:'floating-stencil-counter',char,writerSeed,size,tool,seed,islands});stencilCases++;
    }

    for(const style of styles)for(const tool of ['spray','roller'])for(const text of ['SUBURBAN','AÇÃO & UNIÃO']){
      const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=512;a.height=b.height=256;
      const opts={style,tool,width:512,height:256,writerSeed:42,seed:19};
      current.drawGraffitiLettering(a.getContext('2d'),text,opts);
      current.drawGraffitiLettering(b.getContext('2d'),'OUTRO AUTOR',{...opts,writerSeed:8,seed:99});b.getContext('2d').clearRect(0,0,512,256);
      current.drawGraffitiLettering(b.getContext('2d'),text,opts);
      if(a.toDataURL()!==b.toDataURL())violations.push({kind:'raster-nondeterministic',style,tool,text});
      determinismCases++;
    }
    // Equivalent local coordinates must remain visible when translated into
    // the target bitmap. Exercise CTMs before pigment enters its scratch layer.
    const matrices=[[1,0,0,1,0,0],[.8,0,0,.65,40,24],[.94,.342,-.342,.94,80,12],[.8,.15,.1,.9,25,10]];
    const transformed=(style,tool,matrix,shift)=>{
      const c=document.createElement('canvas');c.width=480;c.height=260;const ctx=c.getContext('2d');
      ctx.setTransform(...matrix);if(shift)ctx.translate(-1000,-500);ctx.globalAlpha=.61;
      const state=JSON.stringify(ctx.getTransform());
      current.drawGraffitiLettering(ctx,'SERENO',{style,tool,width:320,height:160,x:shift?1000:0,y:shift?500:0,seed:19,writerSeed:42,opacity:.7});
      const data=ctx.getImageData(0,0,480,260).data;let pixels=0,minX=480,minY=260,maxX=-1,maxY=-1;
      for(let y=0;y<260;y++)for(let x=0;x<480;x++)if(data[(y*480+x)*4+3]>2){pixels++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
      return{pixels,bounds:[minX,minY,maxX,maxY],stateRestored:ctx.globalAlpha===.61&&JSON.stringify(ctx.getTransform())===state};
    };
    let transformCases=0;
    for(const style of styles)for(const tool of ['spray','roller'])for(const matrix of matrices){
      const reference=transformed(style,tool,matrix,false),shifted=transformed(style,tool,matrix,true);transformCases++;
      if(!reference.pixels||!shifted.pixels||!reference.stateRestored||!shifted.stateRestored||
        reference.bounds.some((v,i)=>Math.abs(v-shifted.bounds[i])>1)||Math.abs(reference.pixels-shifted.pixels)>reference.pixels*.08)
        violations.push({kind:'canvas-transform',style,tool,matrix,reference,shifted});
    }
    const wall=document.createElement('canvas');wall.width=480;wall.height=260;const wc=wall.getContext('2d');
    wc.fillStyle='#ff00ff';wc.fillRect(0,0,480,260);wc.setTransform(.94,.342,-.342,.94,80,12);wc.translate(-1000,-500);
    current.drawGraffitiLettering(wc,'SERENO',{style:'bomb',tool:'roller',width:320,height:160,x:1000,y:500,seed:19,writerSeed:42});
    const wallPixels=wc.getImageData(0,0,480,260).data;let opaque=true,changed=0;
    for(let p=0;p<wallPixels.length;p+=4){if(wallPixels[p+3]!==255)opaque=false;if(wallPixels[p]!==255||wallPixels[p+1]!==0||wallPixels[p+2]!==255)changed++;}
    if(!opaque||!changed)violations.push({kind:'transformed-wall-preservation',opaque,changed});
    return{families,counterCases,stencilCases,determinismCases,transformCases,wallPreservation:{opaque,changed},violations,images};
  },{baseline:!!baselinePath});
  Object.assign(result.images,atelier.images);delete atelier.images;result.atelier=atelier;result.violations.push(...atelier.violations);
  if(threePath){
    const sceneProof=await page.evaluate(async()=>{
      const THREE=await import('/validation-three.js');
      const {syncUrbanArt,drawArtworkPreview}=await import('../js/city_renderer_3d.js');
      const {graffitiCanvasSize}=await import('../js/city_graffiti_size.js');
      const scene=new THREE.Scene();scene.background=new THREE.Color(0xe6e0d3);
      scene.add(new THREE.HemisphereLight(0xffffff,0x9c9584,2.2));
      const sun=new THREE.DirectionalLight(0xffffff,1.7);sun.position.set(0,10,-8);scene.add(sun);
      const ground=new THREE.Mesh(new THREE.PlaneGeometry(35,22),new THREE.MeshLambertMaterial({color:0x96958a}));
      ground.rotation.x=-Math.PI/2;ground.position.set(8,-.02,5);scene.add(ground);
      const world={width:32,height:32,revision:0,getTile:()=>8,getHeight:()=>0,hasSidewalk:()=>true};
      const {VECTOR_GRAFFITI_STYLES:styles}=await import('../js/city_graffiti_styles.js');
      const buildings=[],art=[];
      for(let i=0;i<styles.length;i++){
        const x=1+i*4;
        buildings.push({id:i+1,active:true,entity:{x,y:4,destroyed:false},width:3.6,depth:2,floors:2,units:[],terrain:{base:0}});
        const masonry=new THREE.Mesh(new THREE.BoxGeometry(3.6,3.6,2),new THREE.MeshLambertMaterial({color:[0xc8bba2,0xbbb5a5,0xc4b8ae,0xb0b9b6][i%4]}));
        masonry.position.set(x+1.8,1.8,5);scene.add(masonry);
        const support={kind:'street-graffiti',surface:'wall',buildingId:i+1,side:0,rotation:Math.PI,floor:0,tileHeight:i===0?2:1,
          position:{x:x+1.8,y:3.975,z:i===0?1.8:1.2},width:i===0?1.35:3.4,height:i===0?3.1:1.64};
        art.push({id:101+i,kind:'graffiti',creatorId:42,graffitiStyle:styles[i],message:['SUBURBAN','MEMÓRIA','SERENO','UNIÃO','MORADIA','BAIRRO','VOLUME'][i],
          color:i>1?0x648f9d:0x242126,layers:[],entity:{x:support.position.x,y:support.position.y,destroyed:false},support,flagArtworkCleanupVersion:1});
      }
      const city={world,minute:0,initialSeed:1337,buildings,building:id=>buildings.find(b=>b.id===id),justice:{art,artRevision:0}};
      const renderer={scene};
      let frames=0;
      do{syncUrbanArt(renderer,THREE,city,world);frames++;}while(renderer._urbanArtPending.size&&frames<100);
      const violations=[],textures=[];
      if(renderer._urbanArtPending.size)violations.push({kind:'3d-pending'});
      for(const piece of art){
        const group=renderer.urbanArtMeshes.get(piece.id),mesh=group?.children.find(child=>child.material?.map),canvas=mesh?.material.map.image;
        if(!group?.visible||!canvas){violations.push({kind:'3d-missing-art',style:piece.graffitiStyle});continue;}
        const expected=graffitiCanvasSize(piece.support,{preserveAspect:true}),ctx=canvas.getContext('2d');
        const alpha=ctx.getImageData(0,0,canvas.width,canvas.height).data.reduce((n,v,i)=>n+(i%4===3?v:0),0);
        if(canvas.width!==expected.width||canvas.height!==expected.height||!alpha)violations.push({kind:'3d-texture',style:piece.graffitiStyle});
        textures.push({style:piece.graffitiStyle,width:canvas.width,height:canvas.height,alpha,visible:group.visible});
      }
      const cached=renderer.urbanArtMeshes.get(art[0].id);syncUrbanArt(renderer,THREE,city,world);
      const cacheStable=cached===renderer.urbanArtMeshes.get(art[0].id);if(!cacheStable)violations.push({kind:'3d-paused-cache'});
      const textureBefore=cached.children[0].material.map.image.toDataURL();
      art[0].creatorId=81;city.justice.artRevision++;syncUrbanArt(renderer,THREE,city,world);
      const changed=renderer.urbanArtMeshes.get(art[0].id),writerInvalidation=changed!==cached&&changed.children[0].material.map.image.toDataURL()!==textureBefore;
      if(!writerInvalidation)violations.push({kind:'3d-writer-cache'});
      art[0].creatorId=42;city.justice.artRevision++;syncUrbanArt(renderer,THREE,city,world);
      const preview=document.createElement('canvas');preview.width=512;preview.height=256;drawArtworkPreview(preview.getContext('2d'),art[0]);
      const camera=new THREE.PerspectiveCamera(33,2,.1,150);camera.position.set(16,7,-29);camera.lookAt(14.5,1.5,4.5);
      const gpu=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});gpu.setSize(1440,720);gpu.setPixelRatio(1);
      gpu.render(scene,camera);
      const pixels=new Uint8Array(1440*720*4),gl=gpu.getContext();gl.readPixels(0,0,1440,720,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const glError=gl.getError();if(glError!==gl.NO_ERROR)violations.push({kind:'webgl-error',code:glError});
      const palette=new Set();for(let i=0;i<pixels.length;i+=64)palette.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`);
      if(palette.size<30)violations.push({kind:'webgl-empty-frame',colors:palette.size});
      const images={cena3d:gpu.domElement.toDataURL('image/jpeg',.82),inspetor:preview.toDataURL('image/jpeg',.82)};
      const info={threeRevision:THREE.REVISION,fixtureCount:art.length,frames,textures,cacheStable,writerInvalidation,webglError:glError,sampledColors:palette.size,drawCalls:gpu.info.render.calls,triangles:gpu.info.render.triangles,violations,images};
      gpu.dispose();return info;
    });
    Object.assign(result.images,sceneProof.images);delete sceneProof.images;
    result.scene3d=sceneProof;result.violations.push(...sceneProof.violations);
  }
  for(const [name,data]of Object.entries(result.images)){
    const bytes=Buffer.from(data.split(',')[1],'base64');if(bytes.length>=1000000)throw Error(name+' exceeds the 1 MB image limit');
    await writeFile(resolve(output,name+'.jpg'),bytes);
  }
  delete result.images;result.browser=browser.version();result.errors=errors;result.externalNetwork='blocked';
  await writeFile(resolve(output,'validacao.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({...result,violations:result.violations.slice(0,12),violationCount:result.violations.length},null,2));
  if(errors.length||result.violations.length)process.exitCode=1;
}finally{await browser.close();}
