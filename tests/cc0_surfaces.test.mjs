import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {CC0_SURFACES,cc0SurfaceTextures,addWorldSurfaceUV,cc0MaterialDetailTextures,surfaceCylinderGeometry,surfaceRepeatSize} from '../js/cc0_surface_textures.js';
import {indexWasteLoads,wasteBagFit} from '../js/city_waste_cargo.js';
import {addGrassTracksToMaterial} from '../js/terrain_tracks.js';

const directory=new URL('../data/textures/surfaces/',import.meta.url);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

test('every CC0 scan has verified local bytes and source provenance',async()=>{
  const manifest=JSON.parse(await readFile(new URL('sources.json',directory),'utf8'));
  assert.equal(manifest.license,'CC0-1.0');
  for(const [kind,asset] of Object.entries(CC0_SURFACES)){
    const source=manifest.sources.find(source=>source.id===asset.id);
    assert.ok(source?.authors);assert.ok(asset.worldSize>0);
    assert.equal(source.maps.length,3);
    const {THREE,requests}=runtime();
    cc0SurfaceTextures(THREE,kind);
    assert.deepEqual(requests.map(request=>request.url),source.maps.map(map=>new URL(map.derived.path,directory).href));
    for(const map of source.maps){
      const bytes=await readFile(new URL(map.derived.path,directory));
      assert.equal(bytes.toString('ascii',0,4),'RIFF');
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
      assert.equal(bytes.length,map.derived.bytes);
      assert.equal(sha256(bytes),map.derived.sha256,map.derived.path);
      if(kind==='dirt'||kind==='farm')assert.deepEqual(map.dimensions_px,[128,128]);
      else{
        assert.equal(map.dimensions_px[0],1024);
        assert.ok(map.dimensions_px[1]>=1000&&map.dimensions_px[1]<=1050);
      }
      assert.equal(new URL(map.original.url).hostname,'dl.polyhaven.org');
      assert.equal(map.derived.lossless,map.suffix!=='diff');
    }
  }
});

function runtime(){
  const requests=[];
  const THREE={RepeatWrapping:1,LinearFilter:2,LinearMipmapLinearFilter:3,SRGBColorSpace:'srgb',NoColorSpace:'',
    TextureLoader:class{load(url,done,progress,fail){const texture={};requests.push({url,texture,done,fail});return texture;}}};
  return {THREE,requests};
}
test('the lawn and blades share a single verified, mip-filtered CC0 grass map',async()=>{
  const root=new URL('../material-details/',directory);
  const manifest=JSON.parse(await readFile(new URL('sources.json',root),'utf8'));
  const source=manifest.sources.find(s=>s.id==='leafy_grass');
  const output=manifest.outputs.find(o=>o.path==='grass_color.webp');
  assert.equal(source.license,'CC0-1.0');
  assert.deepEqual(output.dimensions,[512,512]);
  const file=new URL(output.path,root);
  assert.equal(sha256(await readFile(file)),output.sha256);
  const {THREE,requests}=runtime(),grass=cc0MaterialDetailTextures(THREE,'grass');
  assert.equal(cc0MaterialDetailTextures(THREE,'grass'),grass);
  assert.equal(requests.length,1);
  assert.equal(new URL(requests[0].url).pathname,file.pathname);
  assert.equal(grass.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(grass.map.wrapS,THREE.RepeatWrapping);
  assert.equal(grass.map.wrapT,THREE.RepeatWrapping);
  assert.equal(grass.map.minFilter,THREE.LinearMipmapLinearFilter);
  assert.equal(grass.map.generateMipmaps,true);
  requests[0].done();await grass.ready;
});

test('city materials load the verified CC0 color and normal pair once per runtime',async()=>{
  const root=new URL('../city-materials/',directory);
  const manifest=JSON.parse(await readFile(new URL('sources.json',root),'utf8'));
  assert.equal(manifest.license,'CC0-1.0');
  const straw=manifest.sources.find(s=>s.material==='thatch');
  assert.equal(straw.id,'thatch_roof_angled');
  assert.ok(Math.abs(straw.dimensions_mm[0]/1000-surfaceRepeatSize('thatch'))<1e-5);
  for(const source of manifest.sources){
    assert.ok(source.license_url&&source.page_url);
    const {THREE,requests}=runtime();
    const scan=cc0MaterialDetailTextures(THREE,source.material);
    assert.equal(scan,cc0MaterialDetailTextures(THREE,source.material));
    assert.deepEqual(requests.map(r=>r.texture.colorSpace),['srgb','']);
    assert.equal(source.outputs.length,2);
    for(const [i,output] of source.outputs.entries()){
      const file=new URL(output.path,root),bytes=await readFile(file);
      assert.equal(new URL(requests[i].url).pathname,file.pathname);
      assert.equal(bytes.length,output.bytes);
      assert.equal(sha256(bytes),output.sha256,output.path);
      requests[i].done();
    }
    await scan.ready;
  }
});

test('cylinders have whole wraps, physical height and planar cap UVs',()=>{
  const pairs=[[0,0],[1,1],[.5,.5],[.5,.5]];
  const uv={count:4,getX:i=>pairs[i][0],getY:i=>pairs[i][1],setXY:(i,u,v)=>{pairs[i]=[u,v];}};
  const normal={getY:i=>[0,0,1,-1][i]},position={getX:i=>i===2?.25:0,getZ:i=>i===3?-.25:0};
  class CylinderGeometry {attributes={uv,normal,position};}
  surfaceCylinderGeometry({CylinderGeometry},.25,.25,.75,8,.5);
  assert.deepEqual(pairs,[[0,0],[3,1.5],[.5,0],[0,-.5]]);
});

test('only the active picked-up waste shipment replaces a carrier’s crate',()=>{
  const drivers=[{id:0,deliveryId:11,deliveryLeg:'delivery'},{id:1,deliveryId:12,deliveryLeg:'waiting'}];
  const shipments=[{id:11,good:'lixo',driverId:0},{id:12,good:'fezes',driverId:1},{id:13,good:'fezes',driverId:0}].map(s=>({...s,pickedUp:true}));
  const city={society:{citizen:id=>drivers[id]},logistics:{shipments}};
  const loads=indexWasteLoads(city);
  assert.deepEqual([...loads],[[0,'lixo'],[1,'fezes']]);
  drivers[0].deliveryLeg='pickup';shipments[1].pickedUp=false;
  assert.equal(indexWasteLoads(city,loads),loads);
  assert.equal(loads.size,0);
  drivers[0].deliveryLeg='delivery';shipments[1].pickedUp=true;
  for(const status of ['delivered','cancelled']){
    shipments[0].status=status;shipments[1].good='madeira';
    assert.equal(indexWasteLoads(city,loads).size,0);
  }
});
test('waste bags hang by the knot at rest and stay between the hands on the move',()=>{
  const resting=wasteBagFit([-.15,.51,-.015],[.17,.67,.12],true);
  const knot=.23*(.85-.78)*.32;
  for(const [axis,value] of Object.entries({x:.17,y:.67,z:.12})){
    const point=resting.position[axis]+resting.right[axis]*knot+resting.up[axis]*.85*.33;
    assert.ok(Math.abs(value-point)<1e-6);
  }
  for(const span of [.23,.30,.39]){
    const moving=wasteBagFit([1,.6,2-span/2],[1,.6,2+span/2],false);
    assert.equal(moving.position.z,2);
    assert.ok(Math.abs(moving.forward.z*.30+span)<1e-6);
  }
});

test('ground scans load once per runtime, preserve map identity and await every image',async()=>{
  const {THREE,requests}=runtime(),surface=cc0SurfaceTextures(THREE,'sand');
  assert.equal(cc0SurfaceTextures(THREE,'sand'),surface);assert.equal(requests.length,3);
  assert.equal(surface.map.colorSpace,'srgb');assert.equal(surface.normalMap.colorSpace,'');
  assert.equal(surface.roughnessMap,surface.aoMap);assert.equal(surface.aoMap.colorSpace,'');
  let ready=false;surface.ready.then(()=>{ready=true;});
  for(const request of requests){
    assert.match(request.url,/\/data\/textures\/surfaces\/sand_03_/);
    assert.equal(request.texture.wrapS,THREE.RepeatWrapping);
    assert.equal(request.texture.flipY,true);
    assert.equal(request.texture.generateMipmaps,true);
  }
  requests[0].done();requests[1].done();await Promise.resolve();assert.equal(ready,false);
  requests[2].done();await surface.ready;assert.equal(ready,true);
  const failed=cc0SurfaceTextures(THREE,'farm'),rejection=assert.rejects(failed.ready,/Could not load CC0 surface/);
  requests[3].fail(new Error('missing image'));requests[4].done();requests[5].done();await rejection;
});

test('world projection composes with footprint shaders and samples exposed earth at its physical scale',()=>{
  const material={onBeforeCompile(shader){shader.uniforms.original={value:1};},customProgramCacheKey(){return 'original';}};
  addWorldSurfaceUV(material,2);
  const earth={map:{},asset:{worldSize:1.3}};
  addGrassTracksToMaterial(material,{},earth);
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <uv_vertex>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.original.value,1);
  assert.equal(shader.uniforms.terrainTrackEarthMap.value,earth.map);
  for(const map of ['vMapUv','vNormalMapUv','vRoughnessMapUv','vAoMapUv'])assert.ok(shader.vertexShader.includes(`${map} = surfaceWorldUv`));
  assert.ok(shader.fragmentShader.includes('vTrackWorld / 1.300000'));
  assert.ok(shader.fragmentShader.includes('terrainPermanentTrackMap'));
  assert.ok(material.customProgramCacheKey().includes('original:cc0-world-uv'));
});

test('baked prop atlas records the actual CC0 inputs and generated outputs',async()=>{
  const root=new URL('../',import.meta.url),atlas=new URL('data/textures/outdoor-props/',root);
  const manifest=JSON.parse(await readFile(new URL('sources.json',atlas),'utf8'));
  assert.equal(manifest.license,'CC0-1.0');
  assert.deepEqual(manifest.sources.map(source=>source.id),['fine_grained_wood','cotton_jersey','hessian_230']);
  for(const source of manifest.sources)for(const input of source.inputs)assert.equal(sha256(await readFile(new URL(input.path,root))),input.sha256);
  for(const output of manifest.outputs)assert.equal(sha256(await readFile(new URL(output.path,atlas))),output.sha256);
});
