import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const {SUBURBAN_BENCH_PLAYWRIGHT:playwright,SUBURBAN_BENCH_CHROMIUM:chrome,SUBURBAN_BENCH_THREE:three}=process.env;
if(!playwright||!chrome||!three)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT, SUBURBAN_BENCH_CHROMIUM and SUBURBAN_BENCH_THREE.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href);
const root=fileURLToPath(new URL('../',import.meta.url)),output=resolve(process.argv[2]||'/tmp/suburban-cc0-surfaces');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=[],errors=[],missing=[];
const check=(name,ok,details)=>checks.push({name,ok:!!ok,details});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on('pageerror',error=>errors.push(String(error)));
 page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('404'))errors.push(message.text());});
 await page.route('https://**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname==='esm.sh'&&url.pathname.startsWith('/three@0.160.0'))await route.fulfill({contentType:'text/javascript',body:await readFile(three)});else await route.abort();
 });
 await page.route('http://suburban.local/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/favicon.ico'){await route.fulfill({status:204,body:''});return;}
  const path=resolve(root,'.'+decodeURIComponent(url.pathname));
  try{
   if(!path.startsWith(root))throw Error('Outside project');
   await route.fulfill({contentType:({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.obj':'text/plain'})[extname(path)]||'application/octet-stream',body:await readFile(path)});
  }catch(error){missing.push(url.pathname);await route.fulfill({status:404,body:''});}
 });
 await page.goto('http://suburban.local/tests/cc0_surfaces_preview.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.ready,null,{timeout:120000});
 const state=await page.evaluate(()=>({ready:cc0SurfacesPreview.ready,errors:cc0SurfacesPreview.errors,shaderErrors:cc0SurfacesPreview.shaderErrors}));
 check('Actual renderer builds the CC0 terrain, construction site and furniture',state.ready,state);
 if(state.ready){
  const materials=await page.evaluate(()=>{
   const p=cc0SurfacesPreview,r=p.renderer;
   return [r.materialsIso,r.materialsPerspective].flatMap((dict,i)=>['sandClean','shoreSand','farmSoil','terrainDirtRoad0'].map(key=>{const m=dict[key];return {key,perspective:!!i,source:m.map.image.currentSrc||m.map.image.src,normal:!!m.normalMap,standard:m.isMeshStandardMaterial,sizes:[m.map,m.normalMap,m.roughnessMap].filter(Boolean).map(t=>[t.image.naturalWidth,t.image.naturalHeight]),srgb:m.map.colorSpace==='srgb',dataLinear:m.roughnessMap.colorSpace==='',packed:m.aoMap===m.roughnessMap};}));
  });
  check('Both cameras use 128 px soil maps and 1K sand maps',materials.length===8&&materials.every(m=>{
   const size=m.key==='farmSoil'||m.key==='terrainDirtRoad0'?128:1024;
   return m.standard&&m.sizes.every(([w,h])=>w===size&&h===size)&&m.srgb&&m.dataLinear&&m.packed&&m.normal===m.perspective;
  }),materials);
  for(const [name,hour,wetness,zoom,perspective]of [['day',12,0,4,false],['late-afternoon',17,0,4,false],['wet',17,.85,4,false],['close',12,0,7,false],['perspective',12,0,4,true]]){
   const result=await page.evaluate(({hour,wetness,zoom,perspective})=>{const p=cc0SurfacesPreview;p.setHour(hour);p.setWetness(wetness);p.setZoom(zoom);return p.setPerspective(perspective);},{hour,wetness,zoom,perspective});
   check(`${name}: WebGL renders without shader errors`,result.calls>0&&!result.shaderErrors&&!result.webglError,result);
   await page.screenshot({path:resolve(output,`${name}.png`)});
  }
  const toggles=await page.evaluate(()=>{const p=cc0SurfacesPreview;p.setPerspective(false);p.setNormals(false);const disabled=p.renderer.materials.farmSoil.normalMap===null;p.setNormals(true);const enabled=!!p.renderer.materials.farmSoil.normalMap;p.setZoom(4);p.setHour(12);return{disabled,enabled};});
  check('Normal map option disables and restores new ground surfaces',toggles.disabled&&toggles.enabled,toggles);
  const cityProps=await page.evaluate(()=>{
   const {renderer:r,bins,detail,props}=cc0SurfacesPreview;
   const dock=r.worldPortVisuals.values().next().value,nest=r.entityGroup.getObjectByName('bird-nests');
   const boat=r.portVesselVisuals.get('city-vehicle:1'),cycle=boat.userData.carriedCycle;
   const uses=(root,kind)=>{
    let found=false;
    root?.traverse(m=>{if(m.material?.map===detail[kind].map&&m.geometry.attributes.uv)found=true;});
    return found;
   };
   return {wood:uses(dock,'wood'),metal:uses(dock,'metal'),nest:uses(nest,'thatch'),bins:uses(bins,'plastic'),
    glaze:uses(props.find(p=>p.type==='sink').model,'plaster'),cycle:cycle?.parent===boat&&cycle.visible&&uses(cycle,'metal')};
  });
  check('Dock, nest, bins, glazed sink and bicycle on deck use the shared scans',Object.values(cityProps).every(Boolean),cityProps);
  const drawing=await page.evaluate(async()=>{
   const p=cc0SurfacesPreview,r=p.renderer;
   const {cc0SurfaceTextures}=await import('/js/cc0_surface_textures.js');
   const THREE=await import('https://esm.sh/three@0.160.0');
   const dirt=cc0SurfaceTextures(THREE,'dirt'),material=r.materialsIso.grassSoil0_1;
   const tiles=[];for(const chunk of r.terrainChunks.values())chunk.terrain.traverse(m=>{if(m.userData.terrainMaterialKey)tiles.push(m.userData.terrainMaterialKey);});
   const construction=[];for(const site of r.constructionMeshes.values())site.traverse(mesh=>{if(mesh.material?.userData?.cc0Surface)construction.push({map:mesh.material.map===dirt.map,vertexColors:mesh.material.vertexColors,hasColor:!!mesh.geometry.attributes.color});});
   return {earthMap:material?.map===dirt.map,tiles,construction};
  });
  check('Farm and sand scans are bound to rendered geometry; construction and exposed soil are present',drawing.tiles.includes('farmSoil')&&drawing.tiles.includes('sandClean')&&drawing.earthMap&&drawing.construction.length>0&&drawing.construction.every(m=>m.map&&(!m.vertexColors||m.hasColor)),drawing);
  const surfaces=await page.evaluate(()=>{
   const {renderer:r,detail,tree,house,wallMaterial}=cc0SurfacesPreview;
   const glazing=[];house.traverse(mesh=>{if(mesh.material?.map===detail.glass.map)glazing.push(mesh);});
   const boat=r.portVesselVisuals.get('city-vehicle:1'),boatMaterials=[];boat?.traverse(mesh=>{if(mesh.material)boatMaterials.push(mesh.material);});
   const terrain=r.materialsIso.sandClean,shader={uniforms:{},vertexShader:'#include <common>\n#include <uv_vertex>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
   terrain.onBeforeCompile(shader);
   return {atlas:[tree.material.map.image.width,tree.material.map.image.height],plaster:wallMaterial.map===detail.plaster.map,
    glass:glazing.filter(m=>m.isInstancedMesh&&m.material.transparent&&!m.material.depthWrite&&m.count>0).length,
    wood:boatMaterials.some(m=>m.map===detail.wood.map),metal:boatMaterials.some(m=>m.map===detail.metal.map),
    flags:boatMaterials.filter(m=>m.customProgramCacheKey().includes('cc0-cotton-weave')).length,
    residues:!!r.terrainTracks.target&&shader.uniforms.terrainTrackCarrySandMap?.value===r.carriedGroundSurfaces.sand.map&&shader.uniforms.terrainTrackCarryDirtMap?.value===r.carriedGroundSurfaces.dirt.map};
  });
  check('Scans reach the rendered trees, walls, glass, boats, flags and carried deposits',surfaces.atlas[0]===768&&surfaces.atlas[1]===512&&surfaces.plaster&&surfaces.glass>0&&surfaces.wood&&surfaces.metal&&surfaces.flags>=2&&surfaces.residues,surfaces);
 }
 await page.goto('http://suburban.local/tests/clothing_fit_preview.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.clothingFitPreview?.ready||window.clothingFitPreview?.errors.length,null,{timeout:120000});
 const clothing=await page.evaluate(async()=>{
  const {cc0MaterialDetailTextures}=await import('/js/cc0_surface_textures.js');
  const THREE=await import('https://esm.sh/three@0.160.0');
  await cc0MaterialDetailTextures(THREE,'cotton').ready;
  const p=clothingFitPreview;p.render();
  const usesWeave=m=>m.customProgramCacheKey().includes('cc0-cotton-weave');
  const materials=p.group.children.filter(mesh=>mesh.visible&&mesh.count>0&&mesh.material).map(mesh=>mesh.material);
  return {ready:p.ready,errors:p.errors,shaderErrors:p.shaderErrors,skin:materials.includes(p.models.material)&&!usesWeave(p.models.material),combined:materials.includes(p.models.combinedMaterial)&&usesWeave(p.models.combinedMaterial),plain:materials.some(m=>m===p.models.skirtMaterial&&usesWeave(m)),print:materials.some(m=>!!m.map&&usesWeave(m))};
 });
 check('Citizen clothes use cotton with solid colors and prints, while skin stays separate',clothing.ready&&!clothing.errors.length&&!clothing.shaderErrors&&clothing.skin&&clothing.combined&&clothing.plain&&clothing.print,clothing);
 if(clothing.ready)await page.screenshot({path:resolve(output,'clothing.png')});
 if(clothing.ready){
  const parcels=await page.evaluate(async()=>{
   const p=clothingFitPreview,THREE=await import('https://esm.sh/three@0.160.0');
   const {cc0MaterialDetailTextures}=await import('/js/cc0_surface_textures.js');
   const plastic=cc0MaterialDetailTextures(THREE,'plastic');await plastic.ready;
   p.models.wasteLoads=new Map([[p.people[0].c.id,'lixo'],[p.people[1].c.id,'fezes']]);
   await p.selectPose('carregar_parado');p.render();
   const bag=p.models.headwearBatches.get('waste-bag'),box=p.models.headwearBatches.get('carry-box');
   return {bags:bag?.count,boxes:box?.count,people:p.people.length,plastic:bag?.mesh.material.map===plastic.map,errors:p.shaderErrors};
  });
  check('Waste carriers have textured bags while other deliveries keep their crates',parcels.bags===2&&parcels.boxes===parcels.people-2&&parcels.plastic&&!parcels.errors,parcels);
  await page.waitForFunction(()=>clothingFitPreview.models.headwearBatches.get('carry-box')?.mesh.material.map.image?.naturalWidth>0);
  await page.evaluate(()=>clothingFitPreview.render());
  await page.screenshot({path:resolve(output,'cargo.png')});
  await page.evaluate(()=>clothingFitPreview.selectPose('carregar',2));
  await page.screenshot({path:resolve(output,'cargo-walking.png')});
 }
 await page.goto('http://suburban.local/tests/outdoor_props_preview.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.outdoorPropsPreview?.ready||window.outdoorPropsPreview?.errors.length,{timeout:60000});
 await page.evaluate(async()=>{await Promise.all(['color','normal'].map(name=>{const image=new Image();image.src=`/data/textures/outdoor-props/${name}.png?v=cc0-fibers-3`;return image.decode();}));outdoorPropsPreview.setView('all');});
 const props=await page.evaluate(()=>({ready:outdoorPropsPreview.ready,errors:outdoorPropsPreview.errors,shaderErrors:outdoorPropsPreview.shaderErrors,stats:outdoorPropsPreview.stats}));
 check('Existing market and beach models render the baked CC0 atlas',props.ready&&!props.errors.length&&!props.shaderErrors,props);
 if(props.ready)for(const name of ['market','chair','umbrella']){await page.evaluate(name=>outdoorPropsPreview.setView(name),name);await page.screenshot({path:resolve(output,`${name}.png`)});}
 check('No browser exceptions or missing CC0 files',!errors.length&&!missing.some(path=>path.includes('/textures/')),{errors,missingTextures:missing.filter(path=>path.includes('/textures/'))});
 const report={checks,errors,missing};await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({output,checks},null,2));
 if(checks.some(c=>!c.ok))process.exitCode=1;
}finally{await browser.close();}
