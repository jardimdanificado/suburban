import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANT_SPECIES} from '../js/city_nature.js';
import {BOTANICAL_TREE_MODELS,botanicalMeshBuilder,botanicalTreeSurface,addBotanicalTreeWind,BotanicalTreeInstances} from '../js/botanical_trees.js';

const excluded=new Set(['coconut_palm','traveller_palm']);
test('every existing tree and broad-leaf model has a species model; revised reference models stay excluded',()=>{
  for(const [id,spec] of Object.entries(PLANT_SPECIES)){
    if((spec.wood>0||spec.tree||id==='berry')&&!excluded.has(id))assert.ok(BOTANICAL_TREE_MODELS[id],id);
  }
  for(const id of [...excluded,'water_lily','waterlily'])assert.equal(botanicalTreeSurface(id),null);
});
test('ipê and pau-ferro models preserve compound leaf divisions',()=>{
  assert.equal(BOTANICAL_TREE_MODELS.yellow_ipe.shape,'digitate');
  assert.equal(BOTANICAL_TREE_MODELS.yellow_ipe.leafletCount,undefined);
  assert.equal(BOTANICAL_TREE_MODELS.pau_ferro.shape,'bipinnate');
  assert.equal(BOTANICAL_TREE_MODELS.pau_ferro.leafletPairs,4);
  for(const id of ['yellow_ipe','pau_ferro']){
    const surface=botanicalTreeSurface(id);
    assert.ok(surface.positions.length/3>100,id);
    assert.ok(surface.positions.every(Number.isFinite),id);
  }
});
test('Costus spiralis keeps its spiral leaves and terminal bract spike in a herbaceous model',()=>{
  const model=BOTANICAL_TREE_MODELS.canela_de_ema,surface=botanicalTreeSurface('canela_de_ema');
  assert.equal(PLANT_SPECIES.canela_de_ema.tree,false);
  assert.equal(model.kind,'zingiberale');
  assert.equal(model.leafCount,7);
  assert.equal(model.bractCount,7);
  assert.ok(surface.parts.some(part=>part===2));
  assert.ok(surface.woodMask.every(wood=>wood===0));
  assert.ok(surface.positions.length/3>100);
  assert.ok(surface.positions.every(Number.isFinite));
  const terminalYs=[];
  for(let vertex=0;vertex<surface.parts.length;vertex++)if(surface.parts[vertex]===2)terminalYs.push(surface.positions[vertex*3+1]);
  assert.ok(Math.min(...terminalYs)>model.height*.7);
});
test('all species produce finite, aligned, deterministic geometry within the per-model budget',()=>{
  const signatures=new Set();
  for(const id of Object.keys(BOTANICAL_TREE_MODELS)){
    const a=botanicalTreeSurface(id),b=botanicalTreeSurface(id),vertices=a.positions.length/3;
    assert.ok(vertices>100,id);assert.ok(vertices/3<=4500,`${id}: ${vertices/3} triangles`);
    assert.equal(a.colors.length,vertices*3,id);assert.equal(a.uvs.length,vertices*2,id);
    assert.equal(a.flex.length,vertices,id);assert.equal(a.parts.length,vertices,id);assert.equal(a.woodMask.length,vertices,id);
    for(const array of Object.values(a))assert.ok(array.every(Number.isFinite),id);
    assert.ok(a.uvs.every(v=>v>=0&&v<=1),id);
    assert.ok(a.flex.every(v=>v>=0&&v<=1),id);
    assert.deepEqual(a,b,id);
    signatures.add(JSON.stringify(a.positions));
  }
  assert.equal(signatures.size,Object.keys(BOTANICAL_TREE_MODELS).length);
});
test('cacao, jackfruit and jabuticaba bear fruit against the trunk instead of the generic crown offsets',()=>{
  for(const id of ['cacao','jackfruit','jabuticaba']){
    const surface=botanicalTreeSurface(id),fruit=surface.parts.flatMap((part,i)=>part===1?[surface.positions.slice(i*3,i*3+3)]:[]);
    assert.ok(fruit.length>0,id);
    assert.ok(fruit.every(([x,,z])=>Math.hypot(x,z)<.48),id);
    assert.ok(fruit.every(([,y])=>y<BOTANICAL_TREE_MODELS[id].height*.8),id);
  }
});
test('mangrove stilt roots extend outward to the ground and fan palm remains short',()=>{
  const roots=botanicalTreeSurface('mangrove').positions;
  assert.ok(roots.some((x,i)=>i%3===0&&Math.hypot(x,roots[i+2])>.7&&roots[i+1]<.08));
  const palm=botanicalTreeSurface('licuala_palm').positions;
  assert.ok(Math.max(...palm.filter((_,i)=>i%3===1))<2);
});
test('tree wind preserves prior shader hooks, uses the existing stepped clock and hides immature fruit and blooms',()=>{
  const material={userData:{},customProgramCacheKey:()=> 'lighting',onBeforeCompile(shader){shader.kept=true;}};
  addBotanicalTreeWind(material);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>'};material.onBeforeCompile(shader);
  assert.equal(shader.kept,true);assert.equal(material.userData.foliageShader,shader);
  assert.equal(shader.uniforms.uSimTick.value,0);assert.match(shader.vertexShader,/floor\(\(uSimTick/);
  assert.match(shader.vertexShader,/#ifdef USE_INSTANCING[\s\S]*instanceMatrix\[3\]\.xz[\s\S]*#else[\s\S]*modelMatrix\[3\]\.xz/);
  assert.match(shader.vertexShader,/#ifdef USE_INSTANCING[\s\S]*treePart>0.5&&instanceGrowth<0.8/);
  assert.match(material.customProgramCacheKey(),/lighting:botanical-tree/);
});


// Exercise batching independently of WebGL; the browser fixture compiles both
// real materials and verifies the renderer's entity classification routes.
class Attribute{
  constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.ranges=[];}
  setX(i,value){this.array[i]=value;}
  clearUpdateRanges(){this.ranges=[];}
  addUpdateRange(start,count){this.ranges.push({start,count});}
}
class Geometry{
  constructor(){this.attributes={};}
  setAttribute(name,attribute){this.attributes[name]=attribute;return this;}
  computeVertexNormals(){}
  computeBoundingSphere(){}
  dispose(){this.disposed=true;}
}
class Mesh{
  constructor(geometry,material,capacity){Object.assign(this,{geometry,material,count:capacity});this.instanceMatrix=new Attribute(new Float32Array(capacity*16),16);this.matrices=[];}
  setMatrixAt(index,matrix){this.matrices[index]=matrix;this.instanceMatrix.array.set(matrix.elements,index*16);}
  dispose(){this.disposed=true;}
}
const THREE={BufferGeometry:Geometry,Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,InstancedMesh:Mesh,MeshDepthMaterial:class{constructor(values){Object.assign(this,values);}},DoubleSide:2,RGBADepthPacking:3201};
test('compact leaves retain a visible width for vertical and horizontal blades', () => {
  for (const tip of [[0, 1, 0], [1, 0, 0]]) {
    const leaf = botanicalMeshBuilder(1337, true);
    leaf.blade([0, 0, 0], tip, .2, [1, 1, 1]);
    // The builder discards zero-area triangles.
    assert.equal(leaf.positions.length, 2 * 9);
    assert.deepEqual(leaf.flex, [0, .5, .5, .5, 1, .5]);
  }
});
test('zoom changes reuse each tree mesh and draw each tree once at its current growth and position', () => {
  const children = new Set();
  const models = new BotanicalTreeInstances(THREE, {
    add(mesh) { children.add(mesh); }, remove(mesh) { children.delete(mesh); }
  }, {}, 2);
  const matrix = {elements: [1,0,0,0, 0,1,0,0, 0,0,1,0, 7,2,8,1]};
  function renderTree(compact, growth) {
    models.begin();
    models.add('oak', matrix, growth, compact);
    models.end();
    const visible = [...children].filter(mesh => mesh.visible);
    assert.equal(visible.length, 1);
    const [mesh] = visible;
    assert.equal(mesh.count, 1);
    assert.deepEqual([...mesh.instanceMatrix.array.slice(0, 16)], matrix.elements);
    assert.equal(mesh.geometry.attributes.instanceGrowth.array[0], Math.fround(growth));
    return mesh;
  }
  const overview = renderTree(true, .3);
  const close = renderTree(false, .6);
  assert.ok(overview.geometry.attributes.position.array.length < close.geometry.attributes.position.array.length);
  matrix.elements[12] = 9;
  assert.equal(renderTree(true, .8), overview);
  assert.equal(children.size, 2);
  models.clear();
  assert.equal(children.size, 0);
  assert.ok(overview.geometry.disposed && close.geometry.disposed);
});
test('batches reuse geometry, preserve growth, reset removed instances, rebind materials and dispose owned resources',()=>{
  const group={children:new Set(),add(mesh){this.children.add(mesh);},remove(mesh){this.children.delete(mesh);}},first={},next={};
  const models=new BotanicalTreeInstances(THREE,group,first,2),matrix={elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};models.begin();
  assert.equal(models.add('coconut_palm',matrix),false);assert.equal(models.batches.size,0);
  assert.equal(models.add('tree',matrix,.3),true);models.add('oak',matrix,1);models.add('oak',matrix,1);models.end();
  const batch=models.batches.get('oak'),geometry=batch.mesh.geometry;
  assert.equal(batch.mesh.count,2);assert.equal(group.children.size,1);
  assert.ok(Math.abs(batch.age.array[0]-.3)<1e-6);assert.equal(batch.age.array[1],1);
  assert.deepEqual(batch.mesh.instanceMatrix.ranges,[{start:0,count:32}]);
  assert.equal(batch.mesh.customDepthMaterial,models.shadowMaterial);
  const shader={vertexShader:'#include <begin_vertex>'};models.shadowMaterial.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/if\(treeWood<0.5\)/);
  models.begin();models.add('oak',matrix,.65);models.end();
  assert.equal(batch.mesh.geometry,geometry);assert.equal(batch.mesh.count,1);
  models.setMaterial(next);assert.equal(batch.mesh.material,next);
  models.begin();models.end();assert.equal(batch.mesh.count,0);
  models.clear();assert.equal(models.batches.size,0);assert.equal(group.children.size,0);
  assert.equal(geometry.disposed,true);assert.equal(batch.mesh.disposed,true);
});

test('camera refreshes skip identical matrix and growth uploads; edits upload only changed instances',()=>{
 const group={add(){},remove(){}},models=new BotanicalTreeInstances(THREE,group,{},8),matrix={elements:[1,0,0,0,0,1,0,0,0,0,1,0,1.1,0,2.2,1]};
 models.begin();for(let i=0;i<3;i++)models.add('oak',matrix,.65);models.end();
 const {mesh,age}=models.batches.get('oak');mesh.instanceMatrix.needsUpdate=age.needsUpdate=false;
 models.begin();for(let i=0;i<3;i++)models.add('oak',matrix,.65);models.end();
 assert.equal(mesh.instanceMatrix.needsUpdate,false);assert.equal(age.needsUpdate,false);
 models.begin();models.add('oak',matrix,.65);matrix.elements[12]=4;models.add('oak',matrix,.9);matrix.elements[12]=1.1;models.add('oak',matrix,.65);models.end();
 assert.deepEqual(mesh.instanceMatrix.ranges,[{start:16,count:16}]);assert.deepEqual(age.ranges,[{start:1,count:1}]);
 assert.equal(mesh.instanceMatrix.array[28],4);assert.equal(mesh.instanceMatrix.array[44],Math.fround(1.1));
 assert.equal(mesh.count,3);models.clear();
});
