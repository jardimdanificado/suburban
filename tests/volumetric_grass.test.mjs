import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {batchGrassBlades, grassBladeSurface, grassRoots, createVolumetricGrassMaterial} from '../js/volumetric_grass.js';

const tile = (x = 0, z = 0) => [x, 0, z, x, 0, z+1, x+1, 0, z+1, x, 0, z, x+1, 0, z+1, x+1, 0, z];
test('every grass tile has 100 unique roots, independent of chunk boundaries', () => {
  const a = grassRoots(tile()), b = grassRoots(tile(1));
  const both = grassRoots([...tile(), ...tile(1)]);
  assert.equal(a.roots.length / 3, 100);
  assert.equal(b.roots.length / 3, 100);
  assert.deepEqual(both.roots, new Float32Array([...a.roots, ...b.roots]));
  assert.equal(new Set(Array.from({length:100}, (_,i)=>`${a.roots[i*3]},${a.roots[i*3+2]}`)).size, 100);
  assert.ok(a.roots.every(Number.isFinite));
});
test('roots follow the exact sloped surface and never grow on vertical walls', () => {
  const positions = tile().map((value, i, all) => i % 3 === 1 ? all[i-1] * .4 + all[i+1] * .7 : value);
  const {roots} = grassRoots(positions);
  assert.equal(roots.length / 3, 100);
  for (let i=0;i<roots.length;i+=3) assert.ok(Math.abs(roots[i+1] - (roots[i]*.4 + roots[i+2]*.7 - .003)) < 1e-6);
  assert.equal(grassRoots([0,0,0, 0,1,0, 1,1,0]).roots.length, 0);
});
test('grass shader moves leaf tips, retains roots, and has no shells or random cutouts', () => {
  class Material { constructor(options) {Object.assign(this, options);} }
  const time = {value: 3};
  const material = createVolumetricGrassMaterial({MeshLambertMaterial: Material, DoubleSide: 2}, null, time);
  const shader = {uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>'};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.grassSimTick, time);
  assert.ok(shader.vertexShader.includes('float bend = h;'));
  assert.ok(shader.vertexShader.includes('transformed = grassRoot'));
  assert.ok(shader.fragmentShader.includes('vGrassShelter.z>vGrassShelter.x'));
  assert.ok(!shader.fragmentShader.includes('random'));
  assert.ok(!shader.fragmentShader.includes('cameraPosition'));
  assert.ok(!shader.vertexShader.includes('grassLayer'));
  assert.ok(shader.fragmentShader.includes('normal = normalize(vNormal)'));
  assert.equal(material.depthWrite, true);
});

test('grass inherits the tile texture and tint, with darker shading', () => {
  class Material { constructor(options) {Object.assign(this, options);} }
  const tint = {factor: 1, clone(){return {...this};}, multiplyScalar(value){this.factor *= value;return this;}};
  const map = {name:'terrain texture'};
  const material = createVolumetricGrassMaterial({MeshLambertMaterial: Material, DoubleSide: 2}, {color:tint,map}, {value:0});
  assert.equal(material.map,map);
  assert.equal(material.color.factor,.82);
  assert.equal(tint.factor,1,'the terrain material itself must stay unchanged');
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <uv_vertex>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>'};
  material.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('grassRoot.xz / 8.0'),'sample the same world-space texture coordinates as the ground');
});

test('grass wind holds seeded canopy poses using simulation ticks, without continuous-time sway',()=>{
 class Material{constructor(options){Object.assign(this,options);}}
 const tick={value:12},material=createVolumetricGrassMaterial({MeshLambertMaterial:Material,DoubleSide:2},null,tick);
 const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>'};
 material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.grassSimTick,tick);
 assert.ok(shader.vertexShader.includes('15.0 + floor(windSeed * 10.0)'));
 assert.ok(shader.vertexShader.includes('floor((grassSimTick + windSeed * 100.0) / interval)'));
 assert.ok(shader.vertexShader.includes('sin(windEpoch *'));
 assert.ok(!shader.vertexShader.includes('sin(grassSimTick'));
});

test('distant blades and meadow accents shrink monotonically instead of inflating their silhouettes',()=>{
 class Material{constructor(options){Object.assign(this,options);}}
 const mix=(a,b,t)=>a+(b-a)*t;
 for(const options of [{},{details:true},{details:true,tallMeadow:true}]){
  const material=createVolumetricGrassMaterial({MeshLambertMaterial:Material,DoubleSide:2},null,{value:0},null,options);
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>'};
  material.onBeforeCompile(shader);
  for(const dimension of ['widthScale','heightScale']){
   const expression=shader.vertexShader.match(new RegExp(`float ${dimension} = ([^;]+);`))?.[1];
   assert.ok(expression,`${dimension} must be emitted for ${JSON.stringify(options)}`);
   const values=[];
   for(let step=0;step<=10;step++){
    // Evaluate the actual emitted scale, holding shape, growth and density
    // fixed so this checks only the camera-distance contribution.
    const state={bandT:step/10,bandFade:1,fieldWidthScale:1.48,bladeWidthRank:.8,fieldScale:6.5,fieldTall:1,tuftShape:1,tallBloomActive:1,tallDetailScale:1.28,detailFieldScale:2.35,regrowth:1};
    const value=new Function('mix',...Object.keys(state),`return (${expression});`)(mix,...Object.values(state));
    assert.ok(Number.isFinite(value)&&value>0);
    if(values.length)assert.ok(value<=values.at(-1)+1e-12,`${dimension} grew with distance for ${JSON.stringify(options)}`);
    values.push(value);
   }
   assert.ok(values.at(-1)<values[0],`${dimension} should recede into the distant canopy`);
  }
 }
});

test('folded blade normals vary with orientation and leaf side while staying normalized and upward',()=>{
 class Material{constructor(options){Object.assign(this,options);}}
 const material=createVolumetricGrassMaterial({MeshLambertMaterial:Material,DoubleSide:2},null,{value:0});
 const shader={uniforms:{},vertexShader:'#include <common>\n#include <beginnormal_vertex>\n#include <defaultnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>'};
 material.onBeforeCompile(shader);
 const source=shader.vertexShader;
 const normalBlock=source.slice(source.indexOf('#include <beginnormal_vertex>'),source.indexOf('#include <defaultnormal_vertex>'));
 assert.ok(normalBlock.includes('objectNormal=normalize('),'folding must reach the normal before Three transforms it');
 const expression=name=>normalBlock.match(new RegExp(`${name}=([^;]+);`))?.[1];
 const across=expression('normalAcross'),forward=expression('normalForward'),tilt=expression('leafTilt'),normal=expression('objectNormal');
 assert.ok(across&&forward&&tilt&&normal);
 const vec2=(x,y)=>({x,y}),vec3=(...v)=>v,normalize=v=>{const length=Math.hypot(...v);return v.map(c=>c/length);};
 const evaluate=new Function('angle','x','vec2','vec3','normalize','cos','sin',`
  const normalAcross=${across.replaceAll('grassShape.x','angle')};
  const normalForward=${forward};
  const leafTilt={};
  for(const component of ['x','y'])leafTilt[component]=${tilt.replaceAll('normalForward','normalForward[component]').replaceAll('normalAcross','normalAcross[component]').replaceAll('position.x','x')};
  return ${normal};
 `);
 const sample=(angle,x)=>evaluate(angle,x,vec2,vec3,normalize,Math.cos,Math.sin);
 for(const angle of [0,.7,Math.PI,4.8]){
  const left=sample(angle,-1),right=sample(angle,1);
  for(const n of [left,sample(angle,0),right]){
   assert.ok(n.every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...n)-1)<1e-12);
   assert.ok(n[1]>0,'folded leaves must not expose downward lighting normals');
  }
  assert.ok(Math.hypot(...left.map((c,i)=>c-right[i]))>.1,'opposite leaf sides should catch different light');
 }
 assert.notDeepEqual(sample(0,0),sample(Math.PI/2,0),'leaf orientation must change its lighting');
});

test('each angular blade has only one triangle, two fixed roots and a sharp offset tip',()=>{
 const blade=grassBladeSurface();assert.equal(blade.positions.length,9);assert.deepEqual(blade.indices,[0,1,2]);
 assert.equal(blade.positions[1],0);assert.equal(blade.positions[4],0);assert.equal(blade.positions[7],1);
 assert.ok(blade.positions[6]>0&&blade.positions[6]<1);assert.equal(blade.normals.length,blade.positions.length);
 assert.ok(blade.positions.every(Number.isFinite));
});

test('batched blades preserve triangle order, per-blade attributes and world bounds', () => {
  class BufferGeometry {
    attributes = {};
    userData = {};
    setAttribute(name, attribute) { this.attributes[name] = attribute; }
  }
  class BufferAttribute {
    constructor(array, itemSize, normalized = false) { Object.assign(this, {array, itemSize, normalized}); }
  }
  const source = new BufferGeometry(), surface = grassBladeSurface();
  let disposals = 0;
  Object.assign(source, {isInstancedBufferGeometry:true, instanceCount:2, boundingBox:{}, boundingSphere:{}, dispose(){ disposals++; }});
  for (const [name, values, size] of [
    ['position', surface.positions, 3], ['normal', surface.normals, 3], ['uv', surface.uvs, 2],
  ]) source.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  for (const [name, size] of [['grassRoot',3], ['grassShape',4], ['grassShade',1], ['grassTint',3]]) {
    const attribute = new BufferAttribute(Float32Array.from({length:2*size}, (_,i) => i + .25), size);
    attribute.isInstancedBufferAttribute = true;
    source.setAttribute(name, attribute);
  }
  const mesh = {geometry:source};
  assert.equal(batchGrassBlades({BufferGeometry, BufferAttribute}, mesh), true);
  assert.equal(mesh.geometry.userData.grassBladeCount, 2);
  assert.equal(mesh.geometry.boundingBox, source.boundingBox);
  assert.equal(mesh.geometry.boundingSphere, source.boundingSphere);
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const actual = mesh.geometry.attributes[name], size = attribute.itemSize;
    assert.equal(actual.array.length, 6 * size);
    assert.ok(!actual.isInstancedBufferAttribute);
    for (let vertex = 0; vertex < 6; vertex++) {
      const index = attribute.isInstancedBufferAttribute ? Math.floor(vertex / 3) : surface.indices[vertex % 3];
      assert.deepEqual(actual.array.slice(vertex * size, (vertex + 1) * size),
        attribute.array.slice(index * size, (index + 1) * size));
    }
  }
  assert.equal(batchGrassBlades({}, mesh), false);
  assert.equal(disposals, 1);
});

test('large and empty fields keep their compact instance buffers', () => {
  for (const instanceCount of [4097, 147456, 0]) {
    const geometry = {isInstancedBufferGeometry:true, instanceCount};
    const mesh = {geometry};
    assert.equal(batchGrassBlades({}, mesh), false);
    assert.equal(mesh.geometry, geometry);
  }
});

test('early root selection preserves the exact retained roots, shapes and shading',()=>{
 const positions=[...tile(),...tile(1)],all=grassRoots(positions),selected=grassRoots(positions,undefined,undefined,{acceptRoot:x=>x>=.5&&x<1.5});
 const roots=[],shapes=[],shades=[];
 for(let i=0;i<all.roots.length/3;i++)if(all.roots[i*3]>=.5&&all.roots[i*3]<1.5){roots.push(...all.roots.slice(i*3,i*3+3));shapes.push(...all.shapes.slice(i*4,i*4+4));shades.push(all.shades[i]);}
 assert.deepEqual(selected.roots,new Float32Array(roots));assert.deepEqual(selected.shapes,new Float32Array(shapes));assert.deepEqual(selected.shades,new Float32Array(shades));
});

test('faster root occupancy preserves original binary geometry, shades and exclusions',()=>{
 const positions=new Float32Array([0,0,0,0,.1,1,1,.2,1,0,0,0,1,.2,1,1,.1,0,-1,0,0,-1,0,1,0,0,1,-1,0,0,0,0,1,0,0,0]);
 const colors=Float32Array.from(positions,(_,i)=>.6+(i%7)*.03);
 const data=grassRoots(positions,colors,new Set(['-1,0'])),hash=createHash('sha256');
 for(const key of ['roots','shapes','shades'])hash.update(Buffer.from(data[key].buffer));
 assert.equal(hash.digest('hex'),'471e788fc64c696741dd0b6d95891bb92a89299c050295e2d25ccf8cea7f65e0');
});
