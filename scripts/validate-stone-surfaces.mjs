import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Use the installed browser runtime without adding application dependencies.
const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM,threePath=process.env.SUBURBAN_BENCH_THREE;
if(!playwright||!chromiumPath||!threePath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT, SUBURBAN_BENCH_CHROMIUM and SUBURBAN_BENCH_THREE to the installed browser and Three.js runtime.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href);
const root=fileURLToPath(new URL('../',import.meta.url)),output=resolve(process.argv[2]||'/tmp/suburban-stone-cc0');
const browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  await mkdir(output,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1}),errors=[],checks=[],scenes=[],failedRequests=[],missingFiles=[];
  page.on('pageerror',error=>errors.push({kind:'pageerror',message:String(error),stack:error.stack}));
  page.on('console',message=>{if(message.type()==='error')errors.push({kind:'console',message:message.text(),location:message.location()});});
  page.on('requestfailed',request=>failedRequests.push({url:request.url(),failure:request.failure()}));
  page.on('response',response=>{if(response.status()>=400)failedRequests.push({url:response.url(),status:response.status()});});
  await page.route('https://**/*',async route=>{
    if(new URL(route.request().url()).hostname==='esm.sh'&&new URL(route.request().url()).pathname.startsWith('/three@0.160.0')){
      await route.fulfill({contentType:'text/javascript',body:await readFile(resolve(threePath))});
    }else await route.abort();
  });
  await page.route('http://suburban.local/**',async route=>{
    try{
      const pathname=decodeURIComponent(new URL(route.request().url()).pathname);
      if(pathname==='/favicon.ico'){await route.fulfill({status:204,body:''});return;}
      const path=resolve(root,'.'+pathname);if(!path.startsWith(root))throw Error('Outside root');
      const contentType=({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.obj':'text/plain'})[extname(path)]||'application/octet-stream';
      await route.fulfill({contentType,body:await readFile(path)});
    }catch(error){missingFiles.push({url:route.request().url(),error:String(error)});await route.fulfill({status:404,body:''});}
  });
  await page.goto('http://suburban.local/tests/stone_lighting_preview.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.dataset.ready,{timeout:120000});
  const initial=await page.evaluate(()=>({ready:window.stoneLightingPreview.ready,errors:window.stoneLightingPreview.errors,shaderErrors:window.stoneLightingPreview.shaderErrors,state:window.stoneLightingPreview.snapshot?.()}));
  const check=(name,ok,details)=>checks.push({name,ok:!!ok,...(details?{details}:{})});
  check('Stone fixture builds and renders',initial.ready,initial);
  check('Rock has physical roughness, occlusion and surface normals',initial.state?.material==='MeshStandardMaterial'&&initial.state?.albedo&&initial.state?.normal&&initial.state?.roughness&&initial.state?.ao,initial.state);
  if(initial.ready){
    const surfaces=await page.evaluate(()=>{
      const p=window.stoneLightingPreview,r=p.renderer,m=r.materials.terrainRock0,rockMeshes=[],stoneMaterials=[];
      for(const chunk of r.terrainChunks.values())chunk.terrain.traverse(mesh=>{const key=mesh.userData.terrainMaterialKey;if(key?.startsWith('terrainRock'))rockMeshes.push({key,vertices:mesh.geometry.attributes.position.count,materialMatches:mesh.material===m});});
      for(const dict of [r.materialsIso,r.materialsPerspective])for(const [key,material]of Object.entries(dict))if(material.userData?.naturalRock){
        const maps=[material.map,material.normalMap,material.roughnessMap,material.aoMap].filter(Boolean);
        const iso=r.materialsIso[key];
        stoneMaterials.push({key,type:material.type,roughness:material.roughness,metalness:material.metalness,sizes:maps.map(map=>[map.image.width,map.image.height]),
          albedoSrgb:material.map.colorSpace==='srgb',normalLinear:!material.normalMap||material.normalMap.colorSpace==='',surfaceLinear:material.roughnessMap.colorSpace==='',
          packedSurface:material.roughnessMap===material.aoMap,allFlipY:maps.every(map=>map.flipY===true),
          sharedAcrossViews:material.map===iso.map&&(!iso.normalMap||material.normalMap===iso.normalMap)&&material.roughnessMap===iso.roughnessMap});
      }
      return{rockMeshes,stoneMaterials};
    });
    check('Continuous rock geometry uses terrainRock0 exclusively',surfaces.rockMeshes.length>0&&surfaces.rockMeshes.every(mesh=>mesh.key==='terrainRock0'&&mesh.materialMatches&&mesh.vertices>0),surfaces.rockMeshes);
    check('CC0 rock maps share 2048px scans, linear normal/ARM channels and flipped image orientation',surfaces.stoneMaterials.length>0&&surfaces.stoneMaterials.every(m=>m.type==='MeshStandardMaterial'&&m.roughness===1&&m.metalness===0&&m.sizes.every(([w,h])=>w===2048&&h===2048)&&m.albedoSrgb&&m.normalLinear&&m.surfaceLinear&&m.packedSurface&&m.allFlipY&&m.sharedAcrossViews),surfaces.stoneMaterials);
    for(const [name,hour,zoom,opposite]of [['midday',12,4,false],['late-afternoon',17,4,false],['night',21,4,false],['close',17,7,false],['opposite',17,4,true]]){
      const state=await page.evaluate(({hour,zoom,opposite})=>{const p=window.stoneLightingPreview;p.setHour(hour);p.setZoom(zoom);return p.setView(opposite);},{hour,zoom,opposite});
      scenes.push({name,...state});check(`${name}: scene renders without WebGL errors`,!state.shaderErrors&&!state.webglErrors&&state.webglError===0&&state.calls>0,state);
      await page.screenshot({path:resolve(output,`${name}.png`)});
    }
    const toggle=await page.evaluate(()=>{const p=window.stoneLightingPreview;p.setView(false);p.setZoom(4);const before=p.renderer.materials.terrainRock0.normalMap;const disabled=p.setNormalMaps(false),enabled=p.setNormalMaps(true);return{disabled,enabled,sameMap:p.renderer.materials.terrainRock0.normalMap===before};});
    check('Surface detail switches off and restores its original map',!toggle.disabled.normal&&toggle.enabled.normal&&toggle.sameMap&&toggle.disabled.webglError===0&&toggle.enabled.webglError===0,toggle);
    const lighting=await page.evaluate(()=>{
      const p=window.stoneLightingPreview;
      const difference=(a,b)=>{let total=0,changed=0;for(let i=0;i<a.length;i++){const delta=Math.abs(a[i]-b[i]);total+=delta;if(delta>1)changed++;}return{channels:a.length,changed,meanDifference:total/Math.max(1,a.length)};};
      p.setView(false);p.setZoom(4);p.setWetness(0);p.setHour(17);const dry=p.captureStoneSamples();
      const wet=p.setWetness(.85),wetDifference=difference(dry,p.captureStoneSamples());
      p.setWetness(0);p.setHour(21);const unlit=p.setLamp(false),dark=p.captureStoneSamples();
      const lit=p.setLamp(true),nightDifference=difference(dark,p.captureStoneSamples());
      return{wet,wetDifference,unlit,lit,nightDifference};
    });
    check('Weather wetness changes the rendered rock surface',lighting.wet.wetness===.85&&lighting.wetDifference.channels>0&&lighting.wetDifference.changed>0&&!lighting.wet.shaderErrors&&!lighting.wet.webglErrors,lighting.wetDifference);
    check('Local NightLighting illuminates Standard rock',lighting.unlit.localNightLights===0&&lighting.lit.localNightLights>0&&lighting.lit.nightLightingHook&&lighting.nightDifference.changed>0&&!lighting.lit.shaderErrors&&!lighting.lit.webglErrors,lighting);
    await page.screenshot({path:resolve(output,'night-local-lamp.png')});
    await page.evaluate(()=>{const p=window.stoneLightingPreview;p.setHour(17);p.setWetness(.85);});
    await page.screenshot({path:resolve(output,'wet-rock.png')});
    const scanSets=[];
    for(const style of ['rock','mountain','peak']){
      const state=await page.evaluate(style=>{
        const p=window.stoneLightingPreview;p.setHour(12);p.setWetness(0);p.setZoom(5);p.setRockStyle(style);
        const surface=p.surfaces[style],material=p.renderer.materials.terrainRock0,maps=[surface.map,surface.normalMap,surface.roughnessMap,surface.aoMap];
        return{...p.snapshot(),sameMaps:material.map===surface.map&&material.normalMap===surface.normalMap&&material.roughnessMap===surface.roughnessMap&&material.aoMap===surface.aoMap,
          physicalScale:material.userData.rockSurfaceScale.value,expectedScale:1/surface.asset.worldSize,
          distinctMapIds:maps.map(map=>map.uuid),imageSources:maps.map(map=>map.image.currentSrc||map.image.src||''),all2048:maps.every(map=>map.image.width===2048&&map.image.height===2048),allFlipY:maps.every(map=>map.flipY===true)};
      },style);
      scanSets.push(state);await page.screenshot({path:resolve(output,`scan-${style}.png`)});
    }
    check('Three selectable scan sets preserve their loaded maps and physical scale',scanSets.length===3&&new Set(scanSets.map(state=>state.distinctMapIds[0])).size===3&&scanSets.every(state=>state.sameMaps&&state.physicalScale===state.expectedScale&&state.all2048&&state.allFlipY&&!state.shaderErrors&&!state.webglErrors),scanSets);
    const scanIds={rock:'rock_06',mountain:'dark_rock_02',peak:'rock_boulder_dry'};
    check('Each scan uses its matching local diffuse, OpenGL normal and ARM images',scanSets.every(state=>state.imageSources.every((src,index)=>new URL(src).pathname.endsWith(`/${scanIds[state.rockStyle]}_${['diff','nor_gl','arm','arm'][index]}_2k.webp`))),scanSets.map(({rockStyle,imageSources})=>({rockStyle,imageSources})));
    const provenance=await page.evaluate(async imageSource=>{
      const url=new URL('sources.json',imageSource),response=await fetch(url);
      return{url:url.href,status:response.status,manifest:response.ok?await response.json():null};
    },scanSets[0].imageSources[0]);
    check('Local scan provenance identifies the three CC0-1.0 sources',provenance.status===200&&provenance.manifest?.license==='CC0-1.0'&&Object.values(scanIds).every(id=>provenance.manifest.sources?.some(source=>source.id===id)),provenance);
    const styleToggle=await page.evaluate(()=>{const p=window.stoneLightingPreview;p.setNormalMaps(false);p.setRockStyle('mountain');const disabled=p.snapshot();const enabled=p.setNormalMaps(true),correctMap=p.renderer.materials.terrainRock0.normalMap===p.surfaces.mountain.normalMap;p.setRockStyle('rock');p.setZoom(4);p.setHour(17);return{disabled,enabled,correctMap,restored:p.renderer.materials.terrainRock0.map===p.surfaces.rock.map};});
    check('Changing scan while normals are disabled restores the selected normal map',!styleToggle.disabled.normal&&styleToggle.enabled.normal&&styleToggle.correctMap&&styleToggle.restored,styleToggle);
    const mixed=await page.evaluate(async()=>{
      const p=window.stoneLightingPreview,r=p.renderer,{TILE_MOUNTAIN,TILE_PEAK}=await import('/js/world_gen.js');
      p.setWetness(0);p.setView(false);p.setRockStyle('rock');p.setTerrainScenario('mixed');p.setHour(12);p.setZoom(5);
      const tiers=[['terrainMountain0',TILE_MOUNTAIN],['terrainPeak0',TILE_PEAK]].map(([key,type])=>{
        const meshes=[];let vertices=0,min=Infinity,max=-Infinity,hasBlend=true;
        for(const chunk of r.terrainChunks.values())chunk.terrain.traverse(mesh=>{
          if(mesh.userData.terrainMaterialKey!==key)return;
          const position=mesh.geometry.getAttribute('position'),blend=mesh.geometry.getAttribute('rockBlend');
          vertices+=position.count;hasBlend&&=!!blend&&blend.count===position.count;
          if(blend)for(const value of blend.array){min=Math.min(min,value);max=Math.max(max,value);}
          meshes.push({vertices:position.count,blendCount:blend?.count||0,activeMaterial:mesh.material===r.materials[key]});
        });
        const material=r.materials[key],base=material.userData.rockBaseSurface;
        return{key,tiles:Array.from(p.world.map).filter(tile=>tile===type).length,vertices,min,max,hasBlend,meshes,
          layered:material.defines?.STONE_LAYERED===1,baseMaps:base?.map===p.surfaces.rock.map&&base?.normalMap===p.surfaces.rock.normalMap&&base?.surfaceMap===p.surfaces.rock.surfaceMap,
          baseScale:base?1/base.asset.worldSize:null,lowScale:r.materials.terrainRock0.userData.rockSurfaceScale.value};
      });
      return{state:p.snapshot(),tiers};
    });
    check('Mixed high rocks use curved facets and continuous bounded mineral blending',mixed.tiers.every(tier=>tier.tiles>0&&tier.vertices>=tier.tiles*24&&tier.hasBlend&&tier.min===0&&tier.max>0&&tier.max<=.420001&&tier.meshes.every(mesh=>mesh.activeMaterial)),mixed);
    check('High rock layers share the foothill maps and projection scale at their boundary',mixed.tiers.every(tier=>tier.layered&&tier.baseMaps&&tier.baseScale===tier.lowScale),mixed.tiers);
    for(const [name,hour,zoom]of [['mixed-midday',12,5],['mixed-close',12,7],['mixed-night',21,5]]){
      const state=await page.evaluate(({hour,zoom})=>{const p=window.stoneLightingPreview;p.setHour(hour);return p.setZoom(zoom);},{hour,zoom});
      scenes.push({name,...state});check(`${name}: scene renders without WebGL errors`,state.terrainScenario==='mixed'&&!state.shaderErrors&&!state.webglErrors&&state.webglError===0&&state.calls>0,state);
      await page.screenshot({path:resolve(output,`${name}.png`)});
    }
    const mixedNormals=await page.evaluate(()=>{
      const p=window.stoneLightingPreview,r=p.renderer;p.setHour(12);p.setZoom(5);
      const before=['terrainMountain0','terrainPeak0'].map(key=>({key,base:r.materials[key].userData.rockBaseSurface,normal:r.materials[key].normalMap}));
      const disabled=p.setNormalMaps(false),off=before.map(({key,base})=>({key,noNormal:!r.materials[key].normalMap,basePreserved:r.materials[key].userData.rockBaseSurface===base,layered:r.materials[key].defines?.STONE_LAYERED===1}));
      const enabled=p.setNormalMaps(true),on=before.map(({key,base,normal})=>({key,normalRestored:r.materials[key].normalMap===normal,basePreserved:r.materials[key].userData.rockBaseSurface===base,layered:r.materials[key].defines?.STONE_LAYERED===1}));
      return{disabled,enabled,off,on};
    });
    check('Mixed layers preserve base blending when surface normals switch off and on',mixedNormals.off.every(tier=>tier.noNormal&&tier.basePreserved&&tier.layered)&&mixedNormals.on.every(tier=>tier.normalRestored&&tier.basePreserved&&tier.layered)&&!mixedNormals.disabled.shaderErrors&&!mixedNormals.enabled.shaderErrors&&!mixedNormals.enabled.webglErrors,mixedNormals);
    const variation=await page.evaluate(()=>{
      const p=window.stoneLightingPreview;p.setHour(12);p.setWetness(0);p.setZoom(5);p.setTextureVariation(false);const repeated=p.captureStoneSamples();
      const enabled=p.setTextureVariation(true),varied=p.captureStoneSamples();let total=0,changed=0;
      for(let i=0;i<repeated.length;i++){const delta=Math.abs(repeated[i]-varied[i]);total+=delta;if(delta>1)changed++;}
      return{enabled,channels:repeated.length,changed,meanDifference:total/Math.max(1,repeated.length)};
    });
    check('World-space texture variation visibly changes the mixed rock surface',variation.channels>0&&variation.changed>0&&variation.meanDifference>1&&!variation.enabled.shaderErrors&&!variation.enabled.webglErrors,variation);
    const repetitionProbe=await page.evaluate(async()=>{
      const THREE=await import('https://esm.sh/three@0.160.0');
      const {createRockSurfaceMaterial}=await import('/js/rock_surface_material.js?v=cc0-rock-patches-2');
      const surface=window.stoneLightingPreview.surfaces.rock,material=createRockSurfaceMaterial(THREE,surface,false);
      material.aoMap=null;material.roughnessMap=null;material.vertexColors=false;material.dithering=false;
      const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
      renderer.setPixelRatio(1);renderer.setSize(768,384,false);renderer.toneMapping=THREE.NoToneMapping;
      const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3,3,1.5,-1.5,.1,20);
      camera.position.set(3,10,1.5);camera.up.set(0,0,-1);camera.lookAt(3,0,1.5);
      const geometry=new THREE.PlaneGeometry(6,3);geometry.rotateX(-Math.PI/2);
      const plane=new THREE.Mesh(geometry,material);plane.position.set(3,0,1.5);scene.add(plane,new THREE.AmbientLight(0xffffff,Math.PI));
      const shaderErrors=[];renderer.debug.onShaderError=(gl,program,vertex,fragment)=>shaderErrors.push({program:gl.getProgramInfoLog(program),vertex:gl.getShaderInfoLog(vertex),fragment:gl.getShaderInfoLog(fragment)});
      const capture=enabled=>{material.userData.rockSurfaceVariation.value=enabled?1:0;renderer.render(scene,camera);const gl=renderer.getContext(),pixels=new Uint8Array(768*384*4);gl.readPixels(0,0,768,384,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return{pixels,error:gl.getError(),image:renderer.domElement.toDataURL('image/png')};};
      const repeated=capture(false),varied=capture(true);
      const compare=(pixels,shift)=>{
        let absolute=0,channels=0,sumA=0,sumB=0,sumAA=0,sumBB=0,sumAB=0;
        for(let y=8;y<376;y++)for(let x=8;x<768-shift-8;x++)for(let channel=0;channel<3;channel++){
          const a=pixels[(y*768+x)*4+channel],b=pixels[(y*768+x+shift)*4+channel];
          absolute+=Math.abs(a-b);channels++;sumA+=a;sumB+=b;sumAA+=a*a;sumBB+=b*b;sumAB+=a*b;
        }
        const covariance=sumAB-sumA*sumB/channels,varianceA=sumAA-sumA*sumA/channels,varianceB=sumBB-sumB*sumB/channels;
        return{shiftPixels:shift,shiftMeters:shift/128,channels,meanDifference:absolute/channels,correlation:covariance/Math.sqrt(varianceA*varianceB)};
      };
      const result={size:[768,384],periodMeters:surface.asset.worldSize,shaderErrors,webglErrors:[repeated.error,varied.error],
        repeated:[192,384,576].map(shift=>compare(repeated.pixels,shift)),varied:[192,384,576].map(shift=>compare(varied.pixels,shift)),images:{repeated:repeated.image,varied:varied.image}};
      geometry.dispose();material.dispose();renderer.dispose();return result;
    });
    for(const [name,dataUrl]of Object.entries(repetitionProbe.images))await writeFile(resolve(output,`texture-period-${name}.png`),Buffer.from(dataUrl.split(',')[1],'base64'));
    delete repetitionProbe.images;
    check('Planar albedo probe removes the scan repeat at three physical period offsets',!repetitionProbe.shaderErrors.length&&repetitionProbe.webglErrors.every(error=>error===0)&&repetitionProbe.repeated.every(sample=>sample.meanDifference<.25&&sample.correlation>.999)&&repetitionProbe.varied.every(sample=>sample.meanDifference>1&&sample.correlation<.995),repetitionProbe);
    await page.evaluate(()=>{const p=window.stoneLightingPreview;p.setTerrainScenario('low');p.setTextureVariation(true);p.setRockStyle('rock');p.setZoom(4);p.setHour(17);});
  }
  const final=await page.evaluate(()=>({errors:window.stoneLightingPreview.errors,shaderErrors:window.stoneLightingPreview.shaderErrors,webglErrors:window.stoneLightingPreview.webglErrors}));
  // This fixture has no animals. The main renderer eagerly requests optional
  // species that are absent from this checkout; retain those known 404s in the
  // report while treating every terrain, shader or unexpected error as a failure.
  const optionalFauna=url=>/^\/data\/animals\/(anolis_nitens|anolis_ortonii|polychrus)\//.test(new URL(url||'http://suburban.local/').pathname);
  const optionalAssetErrors=errors.filter(error=>error.kind==='console'&&error.message.includes('404')&&optionalFauna(error.location?.url));
  const browserErrors=errors.filter(error=>!optionalAssetErrors.includes(error));
  const unexpectedRequests=failedRequests.filter(request=>!optionalFauna(request.url));
  check('No shader compilation or unexpected browser errors',!browserErrors.length&&!unexpectedRequests.length&&!final.errors.length&&!final.shaderErrors.length&&!final.webglErrors.length,{browserErrors,unexpectedRequests,optionalAssetErrors,...final});
  const report={browser:browser.version(),scope:'Local 2K CC0 rock scans in a deterministic WebGL visual fixture with software rendering; no gameplay FPS measurement.',checks,scenes,failedRequests,missingFiles,optionalAssetErrors};
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({output,...report},null,2));
  if(checks.some(item=>!item.ok))process.exitCode=1;
}finally{await browser.close();}
