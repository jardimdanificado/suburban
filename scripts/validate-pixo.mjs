import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Same external browser setup as validate-cartazismo.mjs; no application dependency.
const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM,threePath=process.env.SUBURBAN_BENCH_THREE;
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
    const styles=['pixo','tag','bomb','bubble'],tools=['spray','roller'],sizes=[[256,256],[512,256],[128,512],[512,128],[96,192],[768,128]],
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
    const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1100;const sc=sheet.getContext('2d');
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
      const styles=['pixo','tag','bomb','bubble'],buildings=[],art=[];
      for(let i=0;i<styles.length;i++){
        const x=1+i*4;
        buildings.push({id:i+1,active:true,entity:{x,y:4,destroyed:false},width:3.6,depth:2,floors:2,units:[],terrain:{base:0}});
        const masonry=new THREE.Mesh(new THREE.BoxGeometry(3.6,3.6,2),new THREE.MeshLambertMaterial({color:[0xc8bba2,0xbbb5a5,0xc4b8ae,0xb0b9b6][i]}));
        masonry.position.set(x+1.8,1.8,5);scene.add(masonry);
        const support={kind:'street-graffiti',surface:'wall',buildingId:i+1,side:0,rotation:Math.PI,floor:0,tileHeight:i===0?2:1,
          position:{x:x+1.8,y:3.975,z:i===0?1.8:1.2},width:i===0?1.35:3.4,height:i===0?3.1:1.64};
        art.push({id:101+i,kind:'graffiti',creatorId:42,graffitiStyle:styles[i],message:['SUBURBAN','MEMÓRIA','SERENO','UNIÃO'][i],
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
      const camera=new THREE.PerspectiveCamera(33,2,.1,150);camera.position.set(11,5,-14);camera.lookAt(8.7,1.5,4.5);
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
