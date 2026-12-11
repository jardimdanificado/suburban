import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NightLighting,hasOutdoorTorch} from '../js/night_lighting.js';
class Vector{constructor(...values){this.set(...values);}set(...values){this.values=values;return this;}}
class Matrix{constructor(){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}}
class Texture{constructor(data,width,height){this.image={data,width,height};this.version=0;}set needsUpdate(value){if(value)this.version++;}dispose(){this.disposed=true;}}
const THREE={Vector2:Vector,Vector4:Vector,Matrix4:Matrix,DataTexture:Texture};
const source=()=>({visible:true,intensity:2,distance:10,decay:1.6,position:{x:10,y:3,z:20},color:{r:1,g:.5,b:.25}});
const camera=()=>({matrixWorld:new Matrix(),matrixWorldInverse:new Matrix(),updateMatrixWorld(){}});
const scene={traverseVisible(){}};
test('stationary lights/camera do not rebuild or upload the grid, and camera motion only uploads view positions',()=>{
 const n=new NightLighting(THREE),c=camera(),sources=[source()];n.update(sources,c,scene);
 const versions=[n.data.version,n.cells.version,n.indices.version];n.update(sources,c,scene);
 assert.deepEqual([n.data.version,n.cells.version,n.indices.version],versions);
 c.matrixWorldInverse.elements[12]=-4;n.update(sources,c,scene);
 assert.equal(n.viewLights[0],6);assert.equal(n.grid.lights[0],10);
 assert.equal(n.data.version,versions[0]+1);assert.equal(n.cells.version,versions[1]);assert.equal(n.indices.version,versions[2]);
 sources[0].position.x=12;n.update(sources,c,scene);assert.equal(n.viewLights[0],8);assert.ok(n.cells.version>versions[1]);
 sources[0].visible=false;n.update(sources,c,scene);assert.equal(n.uniforms.nightLightCount.value,0);
 sources[0].visible=true;n.update(sources,c,scene);assert.equal(n.uniforms.nightLightCount.value,1);assert.equal(n.viewLights[0],8);
});
test('lighting preserves model shader hooks and shares live uniforms across material variants',()=>{
 const n=new NightLighting(THREE);let previousCalls=0;
 const material={isMeshLambertMaterial:true,onBeforeCompile(shader){previousCalls++;shader.uniforms.bodyMorph={value:2};shader.vertexShader+='\n// existing morph';},customProgramCacheKey(){return 'morph-print';}};
 n.decorate(material);const key=material.customProgramCacheKey(),hook=material.onBeforeCompile;n.decorate(material);assert.equal(material.onBeforeCompile,hook);
 for(let i=0;i<2;i++){
  const shader={uniforms:{},vertexShader:'void main() {}',fragmentShader:'#include <lights_fragment_begin>'};material.onBeforeCompile(shader,{});
  assert.equal(shader.uniforms.bodyMorph.value,2);assert.match(shader.vertexShader,/existing morph/);
  assert.equal(shader.uniforms.nightLightCount,n.uniforms.nightLightCount);
  assert.match(shader.fragmentShader,/#include <lights_fragment_begin>/);assert.match(shader.fragmentShader,/RE_Direct\(directLight/);
 }
 n.update([source()],camera(),scene);assert.equal(material.customProgramCacheKey(),key);assert.equal(previousCalls,2);
});

test('a cloned terrain variant retaining the decorated source hook injects lighting only once',()=>{
 const n=new NightLighting(THREE),base={isMeshLambertMaterial:true,onBeforeCompile(){},customProgramCacheKey(){return 'ground';}};
 n.decorate(base);
 const variant={isMeshLambertMaterial:true,onBeforeCompile(shader){base.onBeforeCompile(shader);shader.vertexShader+='// terrain blend';},customProgramCacheKey(){return base.customProgramCacheKey()+':blend';}};
 const inheritedKey=variant.customProgramCacheKey();
 n.decorate(variant);
 assert.equal(variant.customProgramCacheKey(),inheritedKey,'the inherited lighting hook must not create another program identity');
 const shader={uniforms:{},vertexShader:'',fragmentShader:'#include <lights_fragment_begin>'};variant.onBeforeCompile(shader,{});
 assert.equal(shader.fragmentShader.match(/uniform sampler2D nightLightData;/g).length,1);
 assert.equal(shader.fragmentShader.match(/RE_Direct\(directLight/g).length,1);
 assert.match(shader.vertexShader,/terrain blend/);
});

test('nested terrain wrappers retain one lighting identity and bind the current lighting uniforms',()=>{
 const first=new NightLighting(THREE),second=new NightLighting(THREE);
 let material={isMeshLambertMaterial:true,userData:{nightTerrainSlopeLighting:true},onBeforeCompile(){},customProgramCacheKey(){return 'terrain';}};
 first.decorate(material);
 for(const suffix of [':blend','|quality-fade']){
  const parent=material,key=parent.customProgramCacheKey()+suffix;
  material={isMeshLambertMaterial:true,userData:parent.userData,onBeforeCompile(shader){parent.onBeforeCompile(shader);},customProgramCacheKey(){return key;}};
  second.decorate(material);
  assert.equal(material.customProgramCacheKey(),key);
 }
 const shader={uniforms:{},vertexShader:'',fragmentShader:'#include <lights_fragment_begin>'};
 material.onBeforeCompile(shader,{});
 assert.equal(shader.fragmentShader.match(/uniform sampler2D nightLightData;/g).length,1);
 assert.equal(shader.fragmentShader.match(/RE_Direct\(directLight/g).length,1);
 assert.equal(shader.uniforms.nightLightCount,second.uniforms.nightLightCount);
 assert.equal(material.customProgramCacheKey().match(/:local-night-lights-v1/g).length,1);
});


test('blocker rows include nearby buildings and update when a building changes',()=>{
 const n=new NightLighting(THREE),c=camera(),light=source();
 const nearby={min:[11,0,19],max:[14,6,22]},far={min:[100,0,100],max:[104,6,104]};
 n.update([light],c,scene,[nearby,far]);
 assert.equal(n.blockers.image.data[3],1);
 assert.deepEqual([...n.blockers.image.data.slice(0,3)],nearby.min);
 assert.deepEqual([...n.blockers.image.data.slice(4,7)],nearby.max);
 const version=n.blockers.version;n.update([light],c,scene,[nearby,far]);
 assert.equal(n.blockers.version,version);
 nearby.max[1]=9;n.update([light],c,scene,[nearby,far]);
 assert.equal(n.blockers.image.data[5],9);
 n.update([light],c,scene,[]);assert.equal(n.blockers.image.data[3],0);
});

test('carried torches emit outdoors only, including fueled torches taken indoors',()=>{
 const entity={properties:{citizen:{},heldItem:{resourceType:'torch',fuel:48}}};
 assert.equal(hasOutdoorTorch(entity),true);
 entity.properties.citizen.indoorLocation={buildingId:1,floor:0};
 assert.equal(hasOutdoorTorch(entity),false);
 assert.equal(entity.properties.heldItem.fuel,48);
 delete entity.properties.citizen.indoorLocation;
 assert.equal(hasOutdoorTorch(entity),true);
 entity.properties.heldItem.fuel=0;
 assert.equal(hasOutdoorTorch(entity),false);
});

test('terrain materials bias upward-facing ramp normals toward world up without affecting vertical walls',()=>{
 const n=new NightLighting(THREE);
 const terrain={isMeshLambertMaterial:true,userData:{nightTerrainSlopeLighting:true},onBeforeCompile(){},customProgramCacheKey(){return 'paved';}};
 const wall={isMeshLambertMaterial:true,userData:{},onBeforeCompile(){},customProgramCacheKey(){return 'wall';}};
 n.decorate(terrain);n.decorate(wall);
 assert.notEqual(terrain.customProgramCacheKey(),wall.customProgramCacheKey());
 assert.match(terrain.customProgramCacheKey(),/:terrain-slope$/);
 const terrainShader={uniforms:{},vertexShader:'',fragmentShader:'#include <lights_fragment_begin>'};
 const wallShader={uniforms:{},vertexShader:'',fragmentShader:'#include <lights_fragment_begin>'};
 terrain.onBeforeCompile(terrainShader,{});wall.onBeforeCompile(wallShader,{});
 assert.match(terrainShader.fragmentShader,/nightWorldUp/);
 assert.match(terrainShader.fragmentShader,/RE_Direct\(directLight, geometryPosition, nightSurfaceNormal/);
 assert.doesNotMatch(wallShader.fragmentShader,/nightWorldUp/);
});

test('city night lights use the full light pool without reserving slots for oil carriers',()=>{
 const rendererSource=readFileSync(new URL('../js/renderer_3d.js',import.meta.url),'utf8');
 const cityRendererSource=readFileSync(new URL('../js/city_renderer_3d.js',import.meta.url),'utf8');
 assert.doesNotMatch(cityRendererSource,/cityOilCarriers/);
 const start=rendererSource.indexOf('    if (nightGlow > 0.02) {');
 const end=rendererSource.indexOf('\n    if (shouldUpdateStaticInstances)',start);
 assert(start!==-1&&end!==-1);
 const selectLights=new Function('map','visibleEntities','nightGlow','selectedPos','hasOutdoorTorch','currentZoneSize',`
  let lightIdx=0;
  ${rendererSource.slice(start,end)}
  return lightIdx;
 `);
 const maxNightLights=32;
 const cityNightLights=Array.from({length:32},(_,i)=>({x:i,y:2.1,z:i,color:0xffbc63,distance:10,decay:2,intensity:2.6,priority:-2,distSq:i+1}));
 const pool=Array.from({length:maxNightLights},()=>({visible:false,intensity:0,distance:0,decay:0,color:{hex:0,setHex(v){this.hex=v;}},position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z});}}}));
 const candidates=Array.from({length:64},()=>({x:0,y:0,z:0,color:0,distance:0,decay:0,intensity:0,priority:0,distSq:0}));
 const ctx={
  maxNightLights,
  selectedEntityId:0,
  camX:0,
  camY:0,
  cityNightLights,
  cityOilCarriers:new Set([7]),
  lightCandidatesPool:candidates,
  nightLightPool:pool,
  isPerspectiveActive:()=>false,
  getSurfaceElevation:()=>0,
 };
 const used=selectLights.call(ctx,{},[{id:7,x:1,y:1,destroyed:false,properties:{citizen:{id:7}}}],1,null,hasOutdoorTorch,8);
 assert.equal(used,32);
 assert.equal(pool.filter(l=>l.visible).length,32);
 assert(pool.every(l=>l.color.hex===0xffbc63&&l.distance===10));
});
