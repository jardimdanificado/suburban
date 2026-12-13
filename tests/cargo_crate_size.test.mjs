import test, {before} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CityCitizenModels,CITIZEN_MODEL_FRAMES} from '../js/city_citizen_models.js';
import {mobilityModelSurface} from '../js/city_mobility_models.js';

class Vector3{
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){Object.assign(this,{x,y,z});return this;}
  applyMatrix4(matrix){const e=matrix.elements,{x,y,z}=this;return this.set(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);}
}
class Quaternion{
  constructor(){this.x=this.y=this.z=0;this.w=1;}
  setFromAxisAngle(axis,angle){const s=Math.sin(angle/2);Object.assign(this,{x:axis.x*s,y:axis.y*s,z:axis.z*s,w:Math.cos(angle/2)});return this;}
  multiply(q){const {x,y,z,w}=this;Object.assign(this,{x:w*q.x+x*q.w+y*q.z-z*q.y,y:w*q.y-x*q.z+y*q.w+z*q.x,z:w*q.z+x*q.y-y*q.x+z*q.w,w:w*q.w-x*q.x-y*q.y-z*q.z});return this;}
}
class Matrix4{
  constructor(){this.elements=new Float32Array(16);}
  compose(p,q,s){
    const {x,y,z,w}=q,e=this.elements;
    e.set([(1-2*(y*y+z*z))*s.x,2*(x*y+z*w)*s.x,2*(x*z-y*w)*s.x,0,2*(x*y-z*w)*s.y,(1-2*(x*x+z*z))*s.y,2*(y*z+x*w)*s.y,0,2*(x*z+y*w)*s.z,2*(y*z-x*w)*s.z,(1-2*(x*x+y*y))*s.z,0,p.x,p.y,p.z,1]);return this;
  }
  copy(matrix){this.elements.set(matrix.elements);return this;}
  setPosition(position){this.elements[12]=position.x;this.elements[13]=position.y;this.elements[14]=position.z;return this;}
}
class Color{setHex(value){this.value=value;this.r=(value>>>16&255)/255;this.g=(value>>>8&255)/255;this.b=(value&255)/255;return this;}}
class BufferGeometry{constructor(){this.attributes={};}setAttribute(name,value){this.attributes[name]=value;}setIndex(index){this.index=index;}computeBoundingSphere(){}}
class Attribute{constructor(array,itemSize){Object.assign(this,{array,itemSize});}}
class InstancedMesh{
  constructor(geometry,material,capacity){Object.assign(this,{geometry,material,capacity,userData:{},colors:[],instanceMatrix:{array:new Float32Array(capacity*16),setUsage(){}},instanceColor:null});}
  setMatrixAt(index,matrix){this.instanceMatrix.array.set(matrix.elements,index*16);}
  getMatrixAt(index,matrix){matrix.elements.set(this.instanceMatrix.array.subarray(index*16,index*16+16));}
  setColorAt(index,color){this.colors[index]=color.value;this.instanceColor??={array:new Float32Array(this.capacity*3)};this.instanceColor.array.set([color.r,color.g,color.b],index*3);}
  getColorAt(index,color){color.setHex(this.colors[index]);}
  dispose(){}
}
const THREE={Vector3,Quaternion,Matrix4,Color,BufferGeometry,Float32BufferAttribute:Attribute,InstancedMesh,DoubleSide:2,DynamicDrawUsage:1,MeshLambertMaterial:class{constructor(options){this.options=options;}}};
const extents=positions=>[0,1,2].map(axis=>{const values=positions.filter((_,index)=>index%3===axis);return Math.max(...values)-Math.min(...values);});
const close=(a,b,message)=>assert(Math.abs(a-b)<2e-6,`${message}: ${a} != ${b}`);
const bikeSize=extents(mobilityModelSurface('bicicleta_carga').cargo.positions);
let model;
before(async()=>{
  const group={add(){},remove(){}};
  model=new CityCitizenModels(THREE,group,{lazySecondaryClips:true,fetchAsset:async url=>({ok:true,text:()=>readFile(url,'utf8')})});
  await model.loading;assert(model.ready,model.error);
  model.ensureClipLoaded('carregar');model.ensureClipLoaded('carregar_parado');await model._clipChain;
});
function carrier(id,options={}){
  return {id,x:id*2+3,y:id*3+4,properties:{render:{color:0xad8162,size:options.size??1},citizen:{task:null,path:[],carryLoad:true,bodyHeightCm:options.height??170,bodyWeightKg:options.weight??72,combatAnimation:{clip:options.clip??'carregar',sequence:1},facingTarget:{x:id*2+4,y:id*3+5}}}};
}
function assertRigidSize(mesh,index,context){
  const matrix=mesh.instanceMatrix.array.subarray(index*16,index*16+16),localSize=extents(mesh.geometry.attributes.position.array),axes=[0,4,8].map(offset=>Array.from(matrix.subarray(offset,offset+3)));
  assert(Array.from(matrix).every(Number.isFinite),`${context}: finite transform`);
  for(let axis=0;axis<3;axis++){
    const scale=Math.hypot(...axes[axis]);close(scale,1,`${context}: rigid axis ${axis}`);close(localSize[axis]*scale,bikeSize[axis],`${context}: world dimension ${axis} matches the bike crate`);
    for(let other=axis+1;other<3;other++)close(axes[axis].reduce((sum,value,i)=>sum+value*axes[other][i],0),0,`${context}: no shear between ${axis}/${other}`);
  }
  return Array.from(matrix);
}
test('carried crates keep the bike crate dimensions across people, views and animation frames',()=>{
  const entity=carrier(0),positions=[];
  for(const clip of ['carregar','carregar_parado'])for(const frame of CITIZEN_MODEL_FRAMES[clip])for(const height of [148,196])for(const weight of [48,72,150])for(const size of [.8,1.2])for(const perspective of [false,true]){
    entity.properties.render.size=size;Object.assign(entity.properties.citizen,{bodyHeightCm:height,bodyWeightKg:weight,combatAnimation:{clip,sequence:1}});
    model.begin(0,0);model.clock=(frame+.01)/(clip==='carregar'?8:4);model.add(entity,2,{perspective});model.end();
    const batch=model.headwearBatches.get('carry-box');assert.equal(batch?.count,1);
    const matrix=assertRigidSize(batch.mesh,0,`${clip}:${frame}, ${height}cm/${weight}kg/size${size}/perspective${perspective}`);
    if(height===148&&weight===48&&size===.8&&!perspective)positions.push(matrix.slice(12,15));
  }
  assert(new Set(positions.map(position=>position.join(','))).size>2,'the fixed crate still follows the moving hands');
});
test('all carried crates turn ninety degrees horizontally without tilting or changing size',()=>{
  model.clear();const entity=carrier(0),orientations=[];
  for(const clip of ['carregar','carregar_parado'])for(const frame of CITIZEN_MODEL_FRAMES[clip])for(const height of [148,196])for(const weight of [48,72,150])for(const size of [.8,1.2])for(const perspective of [false,true]){
    entity.properties.render.size=size;Object.assign(entity.properties.citizen,{bodyHeightCm:height,bodyWeightKg:weight,combatAnimation:{clip,sequence:1}});
    model.begin(0,0);model.clock=(frame+.01)/(clip==='carregar'?8:4);model.add(entity,2,{perspective});model.end();
    const batch=model.headwearBatches.get('carry-box'),context=`${clip}:${frame}, ${height}cm/${weight}kg/size${size}/perspective${perspective}`;
    assert.equal(batch?.count,1);const matrix=assertRigidSize(batch.mesh,0,context);
    const motion=model.motion.get(entity),body=motion.bodyBatch.mesh.instanceMatrix.array.subarray(motion.bodyIndex*16,motion.bodyIndex*16+16),anchor=model.carryAnchors.get(`${clip}:${frame}`),fat=model.bodyShapeFor(entity.properties.citizen).fat;
    const handWorld=hand=>{const point=hand.position.map((value,axis)=>value+fat*hand.delta[axis]);return [0,1,2].map(row=>body[row]*point[0]+body[4+row]*point[1]+body[8+row]*point[2]+body[12+row]);};
    const left=handWorld(anchor.left),right=handWorld(anchor.right),direction=[right[0]-left[0],0,right[2]-left[2]],length=Math.hypot(...direction),crateRight=matrix.slice(0,3),crateUp=matrix.slice(4,7),crateForward=matrix.slice(8,11);
    const widthAlignment=crateRight.reduce((sum,value,axis)=>sum+value*direction[axis]/length,0),depthAlignment=crateForward.reduce((sum,value,axis)=>sum+value*direction[axis]/length,0);
    close(widthAlignment,0,`${context}: every carried crate is turned ninety degrees horizontally`);
    close(depthAlignment,-1,`${context}: every carried crate has the short side between the hands`);
    crateUp.forEach((value,axis)=>close(value,axis===1?1:0,`${context}: uneven hand heights never tilt the crate`));
    const cross=[crateRight[1]*crateUp[2]-crateRight[2]*crateUp[1],crateRight[2]*crateUp[0]-crateRight[0]*crateUp[2],crateRight[0]*crateUp[1]-crateRight[1]*crateUp[0]];
    close(cross.reduce((sum,value,axis)=>sum+value*crateForward[axis],0),1,`${context}: rotation keeps a positive determinant`);
    if(height===148&&weight===48&&size===.8&&!perspective)orientations.push(matrix.slice(0,12));
  }
  assert(new Set(orientations.map(orientation=>orientation.map(value=>value.toFixed(4)).join(','))).size>2,'the level crate follows changes in hand direction');
});
test('fixed crate dimensions and owner positions survive carried-crate batch growth',()=>{
  const people=Array.from({length:33},(_,id)=>carrier(id,{height:id%2?148:196,weight:[48,72,150][id%3],size:id%2?.8:1.2,clip:id%2?'carregar':'carregar_parado'}));
  const draw=()=>{model.begin(0,0);model.clock=.26;for(const [index,entity]of people.entries())model.add(entity,2,{perspective:index%2===0});model.end();};
  draw();const batch=model.headwearBatches.get('carry-box'),mesh=batch.mesh;assert.equal(batch.count,33);assert.equal(batch.capacity,64);
  const snapshot=Array.from(mesh.instanceMatrix.array.subarray(0,people.length*16));
  for(const [index,entity]of people.entries()){
    const matrix=assertRigidSize(mesh,index,`carrier ${index}`);
    assert(Math.abs(matrix[12]-entity.x)<1,`carrier ${index}: crate follows its owner X`);assert(Math.abs(matrix[14]-entity.y)<1,`carrier ${index}: crate follows its owner Z`);
  }
  draw();assert.equal(batch.mesh,mesh);assert.deepEqual(Array.from(mesh.instanceMatrix.array.subarray(0,people.length*16)),snapshot,'stable people retain their transforms');
});
test('carried crates vary by citizen and retain their color through poses, growth and rebuilding',()=>{
  model.clear();
  const people=Array.from({length:33},(_,id)=>{const entity=carrier(100+id);entity.properties.citizen.id=id;return entity;});
  const draw=list=>{model.begin(0,0);model.clock=.26;for(const entity of list)model.add(entity,2,{perspective:entity.id%2===0});model.end();return model.headwearBatches.get('carry-box');};
  const first=draw(people.slice(0,16)),firstMesh=first.mesh,initial=first.mesh.colors.slice(0,16);
  assert(new Set(initial).size>=4,'different citizens receive visibly different crate colors');
  const grown=draw(people);assert.notEqual(grown.mesh,firstMesh,'the fixture expands the crate batch');assert.equal(grown.count,33);
  assert.deepEqual(grown.mesh.colors.slice(0,16),initial,'growing the batch preserves existing crate colors');
  const expected=new Map(people.map((entity,index)=>[entity.properties.citizen.id,grown.mesh.colors[index]]));
  for(const entity of people){entity.properties.render.size=.8;Object.assign(entity.properties.citizen,{bodyWeightKg:150,bodyHeightCm:196,combatAnimation:{clip:'carregar_parado',sequence:2}});}
  const reversed=[...people].reverse(),posed=draw(reversed);
  for(const [index,entity]of reversed.entries()){assert.equal(posed.mesh.colors[index],expected.get(entity.properties.citizen.id),'color belongs to the citizen across pose and batch ordering');assertRigidSize(posed.mesh,index,`colored carrier ${index}`);}
  model.clear();
  const recreated=reversed.map((entity,index)=>({...entity,id:2000+index,properties:{...entity.properties,citizen:{...entity.properties.citizen}}})),rebuilt=draw(recreated);
  for(const [index,entity]of recreated.entries())assert.equal(rebuilt.mesh.colors[index],expected.get(entity.properties.citizen.id),'rebuilding from citizen IDs keeps crate colors stable');
});
