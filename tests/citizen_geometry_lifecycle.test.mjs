import test from 'node:test';
import assert from 'node:assert/strict';
import {CityCitizenModels} from '../js/city_citizen_models.js';

class Attribute {
  constructor(array,itemSize){Object.assign(this,{array,itemSize});}
  setUsage(){return this;}
}
class InstancedAttribute extends Attribute {
  constructor(...args){super(...args);this.isInstancedBufferAttribute=true;}
}
class Geometry {
  constructor(){this.attributes={};this.index=null;this.userData={};this.disposeCount=0;}
  setAttribute(name,attribute){this.attributes[name]=attribute;return this;}
  deleteAttribute(name){delete this.attributes[name];return this;}
  setIndex(index){this.index=index;return this;}
  dispose(){this.disposeCount++;this.disposedAttributes={...this.attributes};this.disposedIndex=this.index;}
}
class Vector3 {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){Object.assign(this,{x,y,z});return this;}
  applyMatrix4(matrix){this.x+=matrix.elements[12];this.y+=matrix.elements[13];this.z+=matrix.elements[14];return this;}
}
class Quaternion {
  setFromAxisAngle(axis,angle){this.angle=angle;return this;}
  multiply(){return this;}
}
class Matrix4 {
  constructor(){this.elements=new Float32Array(16);}
  compose(position,quaternion,scale){this.elements.fill(0);this.elements[0]=scale.x;this.elements[5]=scale.y;this.elements[10]=scale.z;this.elements[12]=position.x;this.elements[13]=position.y;this.elements[14]=position.z;this.elements[15]=1;return this;}
  copy(matrix){this.elements.set(matrix.elements);return this;}
  setPosition(position){this.elements[12]=position.x;this.elements[13]=position.y;this.elements[14]=position.z;return this;}
}
class Color {
  setHex(hex){this.r=(hex>>16&255)/255;this.g=(hex>>8&255)/255;this.b=(hex&255)/255;return this;}
}
class Mesh {
  constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,userData:{},disposeCount:0,instanceMatrix:new Attribute(new Float32Array(capacity*16),16),instanceColor:null});}
  setMatrixAt(index,matrix){this.instanceMatrix.array.set(matrix.elements,index*16);}
  getMatrixAt(index,matrix){matrix.elements.set(this.instanceMatrix.array.subarray(index*16,index*16+16));}
  setColorAt(index,color){this.instanceColor??=new Attribute(new Float32Array(this.capacity*3),3);this.instanceColor.array.set([color.r,color.g,color.b],index*3);}
  getColorAt(index,color){[color.r,color.g,color.b]=this.instanceColor.array.subarray(index*3,index*3+3);}
  dispose(){this.disposeCount++;}
}
const THREE={BufferGeometry:Geometry,BufferAttribute:Attribute,InstancedBufferAttribute:InstancedAttribute,InstancedMesh:Mesh,Vector3,Quaternion,Matrix4,Color,MeshLambertMaterial:class{constructor(options){Object.assign(this,options);}}};
class FixtureModels extends CityCitizenModels {load(){return Promise.resolve(false);}}
function surface(){
  const geometry=new Geometry();geometry.setAttribute('position',new Attribute(new Float32Array([0,0,0,1,0,0,0,1,0]),3));
  geometry.setAttribute('normal',new Attribute(new Float32Array([0,0,1,0,0,1,0,0,1]),3));
  geometry.setIndex(new Attribute(new Uint16Array([0,1,2]),1));return geometry;
}
function fixture(three=THREE){
  const group={children:new Set(),add(mesh){this.children.add(mesh);},remove(mesh){this.children.delete(mesh);}};
  const model=new FixtureModels(three,group),body=surface();model.ready=true;model.frames.set('idle:0',body);return {model,group,body};
}
function person(id,piece=null){
  const wardrobe=piece?[{piece,color:'#b35f26'}]:[];
  return {id,x:id/10,y:0,properties:{render:{color:0xc59a74,size:1},citizen:{path:[],wardrobe,wearingIndex:piece?0:-1,bodyWeightKg:70,bodyHeightCm:170}}};
}
function assertPrivateDisposal(geometry){
  assert.equal(geometry.disposeCount,1,'retired wrapper must release its geometry resources');
  assert.equal(geometry.disposedIndex,null,'shared index must not enter disposal');
  for (const name of ['instanceFat', 'instanceDirtPacked', 'instanceDirtZones']) {
    assert(geometry.disposedAttributes[name], 'missing owned attribute ' + name);
  }
  for(const attribute of Object.values(geometry.disposedAttributes))assert.equal(attribute.isInstancedBufferAttribute,true,'shared static attributes must not enter disposal');
}

test('owned wrapper disposal preserves shared static attributes, index and live peer',()=>{
  const {model,body}=fixture();body.userData.citizenCombinedSurface=true;
  const first=model.instancedGeometry(body,32),peer=model.instancedGeometry(body,64),mesh=new Mesh(first,model.material,32);
  assert.equal(first.attributes.position,peer.attributes.position);assert.equal(first.index,peer.index);
  const position=peer.attributes.position,index=peer.index;
  model.disposeBatchMesh(mesh);assert.equal(mesh.disposeCount,1);assertPrivateDisposal(first);
  assert(first.disposedAttributes.instanceGarmentColor,'combined wrapper releases its garment colors');
  assert.equal(body.disposeCount,0);assert.equal(body.attributes.position,position);assert.equal(body.index,index);
  assert.equal(peer.attributes.position,position);assert.equal(peer.index,index);assert.equal(peer.disposeCount,0);
  model.disposeBatchMesh(mesh);assert.equal(first.disposeCount,1,'wrapper ownership is consumed once');
});

test('fallback and static accessory geometries stay alive when their meshes are disposed',()=>{
  const {InstancedBufferAttribute,...fallback}=THREE;
  const {model,body}=fixture(fallback);assert.equal(model.instancedGeometry(body,32),body);
  const mesh=new Mesh(body,model.material,32);model.disposeBatchMesh(mesh);
  assert.equal(mesh.disposeCount,1);assert.equal(body.disposeCount,0);assert(body.index);assert(body.attributes.position);
});

test('repeated poses reuse accessory batches and follow wardrobe changes, skipped draws and clear', t => {
  const {model} = fixture(), first = person(1), second = person(2);
  const shoe = {piece: 'sapatos', color: '#ff0000'};
  Object.assign(first.properties.citizen, {wardrobe: [shoe], footwearIndex: 0});
  Object.assign(second.properties.citizen, {wardrobe: [{piece: 'botas', color: '#00ff00'}], footwearIndex: 0});
  model.headwear.set('idle:0:sapatos', surface());
  model.headwear.set('idle:0:botas', surface());
  const resolveAccessory = t.mock.method(model.headwearBatches, 'get');
  const draw = (options = {}) => {
    model.begin(1 / 60, 1);
    model.add(first, 0, options);
    model.add(second, 0);
    model.end();
  };
  const color = mesh => Array.from(mesh.instanceColor.array.slice(0, 3));
  draw();
  const lookups = resolveAccessory.mock.callCount();
  draw();
  assert.equal(resolveAccessory.mock.callCount(), lookups, 'same pose and clothes skip batch lookups');
  const shoes = model.headwearBatches.get('idle:0:sapatos').mesh;
  const boots = model.headwearBatches.get('idle:0:botas').mesh;
  assert.deepEqual(color(shoes), [1, 0, 0]);
  shoe.piece = 'botas';
  draw();
  assert.equal(shoes.count, 0);
  assert.equal(boots.count, 2);
  assert.deepEqual(color(boots), [1, 0, 0]);
  shoe.color = '#0000ff';
  draw();
  assert.deepEqual(color(boots), [0, 0, 1]);
  for (const options of [{mobileMode: true}, {hidden: true}]) {
    draw(options);
    assert.equal(boots.count, 1);
    assert.deepEqual(color(boots), [0, 1, 0]);
    draw();
    assert.equal(boots.count, 2);
    assert.deepEqual(color(boots), [0, 0, 1]);
    assert.equal(boots.instanceMatrix.array[12], Math.fround(first.x));
  }
  model.clear();
  draw();
  const restored = model.headwearBatches.get('idle:0:botas').mesh;
  assert.notEqual(restored, boots);
  assert.deepEqual(color(restored), [0, 0, 1]);
});

test('a late accessory asset is picked up without creating a mesh for its missing source', () => {
  const {model, group} = fixture(), entity = person(9);
  const c = entity.properties.citizen;
  c.wardrobe.push({piece: 'sapatos', color: '#433025'});
  c.footwearIndex = 0;
  model.begin(1 / 60, 1);
  model.add(entity, 0);
  model.end();
  assert.equal(group.children.size, 1, 'the body renders while shoes remain unloaded');
  assert.equal(model.headwearBatches.has('idle:0:sapatos'), false);
  model.headwear.set('idle:0:sapatos', surface());
  model.begin(1 / 60, 1);
  model.add(entity, 0);
  model.end();
  assert.ok(model.headwearBatches.get('idle:0:sapatos').mesh.geometry);
  assert.equal(model.headwearBatches.get('idle:0:sapatos').count, 1);
});

test('body, clothing and fitted accessory growth and clear release only owned wrappers',()=>{
  const {model,group,body}=fixture(),clothes=surface(),shoes=surface(),hat=surface();
  model.outfits.set('idle:0:camisa social',{body,clothes,material:model.material});
  model.headwear.set('idle:0:sapatos',shoes);model.headwear.set('static:chapéu',hat);
  model.headwearAnchors.set('idle:0:chapéu',{x:0,y:1,z:0});
  const people=Array.from({length:33},(_,id)=>{const entity=person(id+1,'camisa social'),c=entity.properties.citizen;c.wardrobe.push({piece:'sapatos',color:'#433025'},{piece:'chapéu',color:'#806b4e'});c.footwearIndex=1;c.headwearIndex=2;return entity;});
  model.begin(1/60,1);for(const entity of people.slice(0,32))model.add(entity,0);
  const batch=[...model.batches.values()][0],oldBody=batch.mesh,oldClothes=batch.clothingMesh,oldShoes=model.headwearBatches.get('idle:0:sapatos').mesh,oldHat=model.headwearBatches.get('chapéu').mesh;
  const firstMatrix=oldBody.instanceMatrix.array.slice(0,16),firstColor=oldBody.instanceColor.array.slice(0,3);
  model.add(people[32],0);model.end();
  for(const mesh of [oldBody,oldClothes,oldShoes]){assert.equal(mesh.disposeCount,1);assertPrivateDisposal(mesh.geometry);}
  assert.equal(oldHat.disposeCount,1);assert.equal(hat.disposeCount,0);
  assert.equal(batch.capacity,64);assert.equal(batch.count,33);
  assert.deepEqual(batch.mesh.instanceMatrix.array.slice(0,16),firstMatrix);assert.deepEqual(batch.mesh.instanceColor.array.slice(0,3),firstColor);
  const current=[...group.children];assert.equal(current.length,4);
  model.clear();assert.equal(group.children.size,0);
  for(const mesh of current){assert.equal(mesh.disposeCount,1);if(mesh.geometry!==hat)assertPrivateDisposal(mesh.geometry);}
  for(const source of [body,clothes,shoes,hat]){assert.equal(source.disposeCount,0);assert(source.attributes.position);assert(source.index);}
  assert.equal(model.batches.size,0);assert.equal(model.headwearBatches.size,0);
  model.begin(1/60,1);model.add(people[0],0);model.end();assert.equal(group.children.size,4,'loaded sources remain reusable after clear');
});
