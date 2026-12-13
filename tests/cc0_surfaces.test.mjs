import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {CC0_SURFACES,cc0SurfaceTextures,addWorldSurfaceUV} from '../js/cc0_surface_textures.js';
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
