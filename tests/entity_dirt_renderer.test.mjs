import test from 'node:test';
import assert from 'node:assert/strict';
import {enableInstancedDirt,instancedDirtGeometry,setInstanceDirt,copyInstanceDirt,flushInstanceDirt,syncTreeDirt} from '../js/entity_dirt_renderer.js';
import {CityAnimalModels} from '../js/city_animal_models.js';
import {soilDirt,washDirt} from '../js/city_dirt.js';

class Attribute {constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
class Geometry {
  constructor(){this.attributes={};}
  setAttribute(name,value){this.attributes[name]=value;return this;}
  clone(){const next=new Geometry();next.attributes={...this.attributes};return next;}
  dispose(){this.disposed=true;}
}
class Material {
  constructor(options={}){Object.assign(this,options);}
  clone(){return Object.assign(new Material(),this);}
}
class Vector3 {constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}set(x,y,z){Object.assign(this,{x,y,z});return this;}}
class Matrix4 {compose(){return this;}}
class Quaternion {setFromAxisAngle(){return this;}multiply(){return this;}}
class Color {setHex(hex){this.hex=hex;return this;}}
class Group {
  constructor(){this.children=[];this.position=new Vector3();}
  add(object){this.children.push(object);}
  remove(object){this.children=this.children.filter(child=>child!==object);}
  traverse(visit){visit(this);for(const child of this.children)visit(child);}
}
class InstancedMesh {
  constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,instanceMatrix:{setUsage(){}},instanceColor:{}});}
  setMatrixAt(){} getMatrixAt(){} setColorAt(){} getColorAt(){} dispose(){this.disposed=true;}
}
const THREE={Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,MeshLambertMaterial:Material,Vector3,Matrix4,Quaternion,Color,InstancedMesh,DynamicDrawUsage:1};
const sourceGeometry=()=>new Geometry().setAttribute('position',new Attribute(new Float32Array([0,0,0,.2,.8,.4,-.2,.4,-.4]),3));
const shader=()=>({uniforms:{},vertexShader:'#include <common>\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\n}',fragmentShader:'#include <common>\nvoid main(){\n#include <color_fragment>\n}'});

test('colored localized dirt belongs to each instance and clears when washed',()=>{
  const source=sourceGeometry(),one={geometry:instancedDirtGeometry(THREE,source,2)},two={geometry:instancedDirtGeometry(THREE,source,2)};
  assert.notEqual(one.geometry,two.geometry);
  assert.equal(source.attributes.instanceEntityDirt,undefined);
  const target={};soilDirt(target,'tinta',60,0xff0000,'feet');setInstanceDirt(one,0,target);flushInstanceDirt(one);
  assert.equal(one.geometry.attributes.instanceEntityDirt.array[0],1);
  assert.equal(one.geometry.attributes.instanceEntityDirt.array[1],0);
  assert(one.geometry.attributes.instanceEntityDirtZones.array[0]>0);
  assert.equal(one.geometry.attributes.instanceEntityDirtZones.array[2],0,'feet do not soil head');
  assert.equal(two.geometry.attributes.instanceEntityDirt.array[3],0,'other batch stays clean');
  assert.equal(one.geometry.attributes.instanceEntityDirt.needsUpdate,true);
  washDirt(target);setInstanceDirt(one,0,target);
  assert.equal(one.geometry.attributes.instanceEntityDirt.array[3],0);
  const material=new Material();let compiled=0;material.onBeforeCompile=()=>compiled++;enableInstancedDirt(THREE,material);
  const program=shader();material.onBeforeCompile(program);
  assert.equal(compiled,1);assert.match(program.vertexShader,/instanceEntityDirtZones/);
  assert.match(program.fragmentShader,/float speck/);assert.match(program.fragmentShader,/diffuseColor.rgb = mix/);
  assert.doesNotMatch(program.fragmentShader,/\bfloat patch\b/,'reserved GLSL qualifiers cannot be variable names');
});

test('dirt on buildings preserves independently animated flag materials',()=>{
  const group=new Group(),flagMaterial=new Material(),boatMaterial=new Material({userData:{boatFlag:true}});
  const flag={material:flagMaterial,userData:{partyFlagTexture:{}}},boatFlag={material:boatMaterial,userData:{}};
  group.add(flag);group.add(boatFlag);
  const subject={};soilDirt(subject,'barro',60,null,'side');syncTreeDirt(THREE,group,subject);
  assert.equal(flag.material,flagMaterial);assert.equal(boatFlag.material,boatMaterial);
});

test('tree dirt preserves material hooks, isolates neighbors and reuses clones after billboard rebinding',()=>{
  const base=new Material({map:{id:'shared-texture'}});let compiled=0;base.onBeforeCompile=()=>compiled++;
  const first=new Group(),second=new Group(),a={material:base},b={material:base};first.add(a);second.add(b);first.position.set(4,3,2);
  const dirty={};soilDirt(dirty,'barro',55,null,'torso');
  syncTreeDirt(THREE,first,dirty,{height:2});const own=a.material;
  assert.notEqual(own,base);assert.equal(b.material,base);assert.equal(own.map,base.map);
  const program=shader();own.onBeforeCompile(program);
  assert.equal(compiled,1);assert.equal(program.uniforms.entityDirtBounds.value.y,3);
  assert.equal(program.uniforms.entityDirtBounds.value.w,2);
  assert.match(program.vertexShader,/instanceMatrix\*dirtPosition/);
  a.material=base;syncTreeDirt(THREE,first,dirty);assert.equal(a.material,own,'resetting to shared billboard material reuses owned clone');
  washDirt(dirty);syncTreeDirt(THREE,first,dirty);assert.equal(program.uniforms.entityDirt.value.w,0);
  syncTreeDirt(THREE,second,{});assert.equal(b.material,base,'clean neighbors have no shader or material allocation');
});

test('multi-material objects and sprite shaders retain their shared clean source',()=>{
  const base=new Material(),materials=[base],group=new Group(),mesh={material:materials};group.add(mesh);
  const target={};soilDirt(target,'terra',35,null,'feet');syncTreeDirt(THREE,group,target);
  assert.notEqual(mesh.material,materials);assert.equal(materials[0],base);
  const own=mesh.material[0],program={uniforms:{},vertexShader:'#include <common>\nvoid main(){gl_Position = vec4(position,1.0);}',fragmentShader:'#include <common>\nvoid main(){vec4 diffuseColor=vec4(1.0);\n#include <map_particle_fragment>\n}'};
  own.onBeforeCompile(program);assert.match(program.vertexShader,/vEntityDirt=entityDirt/);assert.match(program.fragmentShader,/float speck/);
});

test('animal animation batches grow without sharing or losing their dirt attributes',()=>{
  const group=new Group(),models=new CityAnimalModels(THREE,group,{autoLoad:false}),source=sourceGeometry();
  models.ready=true;models.frames.set('vaca:idle:0',source);models.begin(.016,1);
  const animal={species:'vaca',angle:0};soilDirt(animal,'sangue',55,null,'torso');
  for(let i=0;i<17;i++)assert.equal(models.add({id:i,x:3,y:3,properties:{cityAnimal:animal,render:{}}}),true);
  models.end();const batch=group.children[0];assert.equal(batch.count,17);
  assert.equal(batch.geometry.attributes.instanceEntityDirt.array.length,32*4);
  assert(batch.geometry.attributes.instanceEntityDirt.array[3]>0,'first instance survives growth');
  assert(batch.geometry.attributes.instanceEntityDirt.array[16*4+3]>0,'new instance gets its dirt');
  assert.equal(source.attributes.instanceEntityDirt,undefined,'animation source remains reusable');
  models.clear();assert.equal(batch.geometry.disposed,true,'owned batch clone is released');
  assert.equal(source.disposed,undefined);
});

test('instanced and tree dirt shaders receive secondary and blended colors when multiple dirts mix',()=>{
  const source=sourceGeometry(),one={geometry:instancedDirtGeometry(THREE,source,2)},grown={geometry:instancedDirtGeometry(THREE,source,4)};
  const target={};
  soilDirt(target,'tinta',40,0xff0000,'feet');
  soilDirt(target,'tinta',20,0x0000ff,'feet');
  setInstanceDirt(one,0,target);flushInstanceDirt(one);
  assert.equal(one.geometry.attributes.instanceEntityDirt.array[0],1);
  assert.equal(one.geometry.attributes.instanceEntityDirt.array[2],0);
  assert.equal(one.geometry.attributes.instanceEntityDirtAlt.array[0],0);
  assert.equal(one.geometry.attributes.instanceEntityDirtAlt.array[2],1);
  assert(Math.abs(one.geometry.attributes.instanceEntityDirtAlt.array[3]-1/3)<1e-3);
  assert.equal(one.geometry.attributes.instanceEntityDirtAlt.needsUpdate,true);
  copyInstanceDirt(one,grown,1);
  assert.equal(grown.geometry.attributes.instanceEntityDirtAlt.array[2],1);

  const material=new Material();enableInstancedDirt(THREE,material);
  const program=shader();material.onBeforeCompile(program);
  assert.match(program.vertexShader,/instanceEntityDirtAlt/);
  assert.match(program.fragmentShader,/vec3 washRgb/);
  assert.match(program.fragmentShader,/vec3 speckRgb/);
  assert.doesNotMatch(program.fragmentShader,/\bfloat patch\b/);

  const tree=new Group(),mesh={material:new Material()};tree.add(mesh);tree.position.set(1,0,1);
  syncTreeDirt(THREE,tree,target,{height:2});
  const treeProg=shader();mesh.material.onBeforeCompile(treeProg);
  assert(treeProg.uniforms.entityDirtAlt.value.z>0.99);
  assert(treeProg.uniforms.entityDirtAlt.value.w>0.3);
});
