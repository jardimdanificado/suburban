import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CityCitizenHair,hairWorldMatrix,headwearWorldMatrix} from '../js/city_citizen_hair_renderer.js';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ,headwearSurface} from '../js/city_citizen_models.js';
import {createPoseWeightMorph} from '../js/city_citizen_weight_morph.js';
import {hairFrameAtWeight} from '../js/city_hair_geometry.js';
import {setCitizenHair} from '../js/city_hair.js';
import {citizenHeadAttachment} from '../js/city_head_flag.js';

class Attribute {
  constructor(array,itemSize){Object.assign(this,{array,itemSize,needsUpdate:false});}
  setUsage(value){this.usage=value;return this;}
}
class Matrix4 {
  constructor(){this.elements=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);}
}
class Color {
  setHex(hex){this.r=(hex>>16&255)/255;this.g=(hex>>8&255)/255;this.b=(hex&255)/255;return this;}
}
class Geometry {
  constructor(){this.attributes={};this.disposeCount=0;}
  setAttribute(name,attribute){this.attributes[name]=attribute;return this;}
  computeBoundingSphere(){}
  dispose(){this.disposeCount++;}
}
class InstancedMesh {
  constructor(geometry,material,capacity){
    Object.assign(this,{geometry,material,capacity,disposeCount:0,instanceMatrix:new Attribute(new Float32Array(capacity*16),16),instanceColor:null});
    for(let i=0;i<capacity;i++)this.instanceMatrix.array.set(new Matrix4().elements,i*16);
  }
  setMatrixAt(index,matrix){this.instanceMatrix.array.set(matrix.elements,index*16);}
  getMatrixAt(index,matrix){matrix.elements.set(this.instanceMatrix.array.subarray(index*16,index*16+16));}
  setColorAt(index,color){this.instanceColor??=new Attribute(new Float32Array(this.capacity*3),3);this.instanceColor.array.set([color.r,color.g,color.b],index*3);}
  getColorAt(index,color){[color.r,color.g,color.b]=this.instanceColor.array.subarray(index*3,index*3+3);}
  dispose(){this.disposeCount++;}
}
const THREE={Matrix4,Color,BufferGeometry:Geometry,Float32BufferAttribute:Attribute,InstancedMesh,DoubleSide:2,DynamicDrawUsage:35048,MeshLambertMaterial:class{constructor(options){Object.assign(this,options);}}};
const load=async(clip,index=0)=>parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${index}.obj`,import.meta.url),'utf8'));
const idle=await load('idle');
const close=(actual,expected,label='',tolerance=3e-6)=>assert.ok(Math.abs(actual-expected)<tolerance,`${label}: ${actual} != ${expected}`);
const closePoint=(actual,expected,label='')=>actual.forEach((value,i)=>close(value,expected[i],`${label} axis ${i}`));
const point=(matrix,[x,y,z])=>{const a=matrix.elements;return [a[0]*x+a[4]*y+a[8]*z+a[12],a[1]*x+a[5]*y+a[9]*z+a[13],a[2]*x+a[6]*y+a[10]*z+a[14]];};
const matrixAt=(mesh,index=0)=>{const matrix=new Matrix4();mesh.getMatrixAt(index,matrix);return matrix;};
const colorAt=(mesh,index=0)=>Array.from(mesh.instanceColor.array.subarray(index*3,index*3+3));
const expectedColor=hex=>{const c=new Color().setHex(hex);return [c.r,c.g,c.b];};
function citizen(id,style='social',color='preto'){const c={id};assert.ok(setCitizenHair(c,{style,color}));return c;}
function bodyAt(x=0,y=0,z=0){const matrix=new Matrix4();matrix.elements.set([x,y,z],12);return matrix;}
function fixture(){
  const group={children:new Set(),add(mesh){this.children.add(mesh);},remove(mesh){this.children.delete(mesh);}},decorated=[];
  const hair=new CityCitizenHair(THREE,group,material=>decorated.push(material));hair.setFrame('idle:0',idle,createPoseWeightMorph(idle));return {hair,group,decorated};
}

test('one style shares geometry and draw batch while retaining individual colors and body transforms',()=>{
  const {hair,group,decorated}=fixture(),first=citizen(1,'social','preto'),second=citizen(2,'social','loiro');
  hair.begin();hair.add(first,'idle:0',bodyAt(2,1,-3));hair.add(second,'idle:0',bodyAt(-4,2,5));hair.end();
  assert.equal(hair.batches.size,1);assert.equal(hair.geometries.size,1);assert.equal(group.children.size,1);assert.deepEqual(decorated,[hair.material]);
  const batch=[...hair.batches.values()][0];assert.equal(batch.mesh.count,2);assert.equal(batch.mesh.visible,true);
  closePoint(colorAt(batch.mesh),expectedColor(0x181313));closePoint(colorAt(batch.mesh,1),expectedColor(0xc49b53));
  const a=point(matrixAt(batch.mesh),[0,0,0]),b=point(matrixAt(batch.mesh,1),[0,0,0]);closePoint(b.map((value,i)=>value-a[i]),[-6,1,8]);
  assert.equal(batch.mesh.castShadow,false);assert.equal(batch.mesh.receiveShadow,false);assert.equal(batch.mesh.frustumCulled,false);
});

test('world composition preserves crown attachment and full head twist under a rotated, nonuniform body transform',()=>{
  const body=new Matrix4();body.elements.set([0,2,0,0,0,0,-4,0,-3,0,0,0,5,-2,7,1]);
  const frame={position:{x:.2,y:.4,z:.6},right:{x:0,y:0,z:-1},up:{x:0,y:1,z:0},forward:{x:1,y:0,z:0},scale:{x:.8,y:1.1,z:.9}},world=hairWorldMatrix(new Matrix4(),body,frame);
  closePoint(point(world,[0,0,0]),[3.2,-1.6,5.4]);
  closePoint(point(world,[1,0,0]),[5.6,-1.6,5.4]);
  closePoint(point(world,[0,1,0]),[3.2,-1.6,1]);
  closePoint(point(world,[0,0,1]),[3.2,.2,5.4]);
});

test('idle headwear retains its authored anchor and units under arbitrary body rotation',()=>{
  const {hair}=fixture(),bind=hair.frames.get('idle:0'),anchor=headwearSurface(idle,'boné').anchor,body=new Matrix4();
  body.elements.set([0,2,0,0,0,0,-4,0,-3,0,0,0,5,-2,7,1]);
  const world=headwearWorldMatrix(new Matrix4(),body,bind,bind,anchor);
  for(const local of [[0,0,0],[.08,.03,.15],[-.1,.07,-.06]]){
    const authored=[local[0]+anchor.x,local[1]+anchor.y,local[2]+anchor.z];
    closePoint(point(world,local),[5-3*authored[2],-2+2*authored[0],7-4*authored[1]]);
  }
});

test('headwear follows the morphed crown and full head basis in every normalized pose, including raised hands and breakdance',async()=>{
  const {hair}=fixture(),height=idle.bounds.max[1]-idle.bounds.min[1],factor=1.05/height;
  const origin=[(idle.bounds.min[0]+idle.bounds.max[0])/2,idle.bounds.min[1],(idle.bounds.min[2]+idle.bounds.max[2])/2];
  const normalize=data=>({...data,positions:Float32Array.from(data.positions,(value,index)=>(value-origin[index%3])*factor)});
  const normalizedIdle=normalize(idle);hair.setFrame('idle:0',normalizedIdle,createPoseWeightMorph(normalizedIdle));
  const bind=hair.frames.get('idle:0'),anchor=headwearSurface(normalizedIdle,'boné').anchor,body=new Matrix4();
  body.elements.set([0,1.1,0,0,0,0,-1.3,0,-.9,0,0,0,4,-2,3,1]);
  const toWorld=([x,y,z])=>[4-z*.9,-2+x*1.1,3-y*1.3],crownInHat=[bind.position.x-anchor.x,bind.position.y-anchor.y,bind.position.z-anchor.z];let checked=0;
  for(const [clip,frames]of Object.entries(CITIZEN_MODEL_FRAMES))for(const index of frames){
    const key=`${clip}:${index}`,data=normalize(await load(clip,index)),morph=createPoseWeightMorph(data);hair.setFrame(key,data,morph);
    for(const fat of [0,1.2]){
      const posed=hairFrameAtWeight(hair.frames.get(key),fat),world=headwearWorldMatrix(new Matrix4(),body,posed,bind,anchor);
      const crown=citizenHeadAttachment(data).position,delta=morph([crown.x,crown.y,crown.z]),morphedCrown=[crown.x+fat*delta[0],crown.y+fat*delta[1],crown.z+fat*delta[2]];
      closePoint(point(world,crownInHat),toWorld(morphedCrown),`${key}, fat ${fat}, hat crown`);
      for(const [axis,scale,distance]of [['right','x',.09],['up','y',.08],['forward','z',.14]]){
        const bindAxis=bind[axis],posedAxis=posed[axis],local=crownInHat.map((value,i)=>value+[bindAxis.x,bindAxis.y,bindAxis.z][i]*distance);
        const expected=morphedCrown.map((value,i)=>value+[posedAxis.x,posedAxis.y,posedAxis.z][i]*distance*posed.scale[scale]/bind.scale[scale]);
        closePoint(point(world,local),toWorld(expected),`${key}, fat ${fat}, hat ${axis}`);
      }
    }
    checked++;
  }
  assert.ok(checked>=291);
});

test('every supplied pose keeps hair on its morphed crown through world rotation, translation and body height scaling',async()=>{
  const {hair}=fixture(),c=citizen(8,'mullet','castanho'),body=new Matrix4();
  // Rotate after scaling: body X faces world +Y, body Y faces world -Z,
  // and body Z faces world -X. Unequal scales expose wrong multiplication order.
  body.elements.set([0,1.1,0,0,0,0,-1.3,0,-.9,0,0,0,4,-2,3,1]);
  const toWorld=([x,y,z])=>[4-z*.9,-2+x*1.1,3-y*1.3];let checked=0;
  for(const [clip,frames]of Object.entries(CITIZEN_MODEL_FRAMES))for(const index of frames){
    const data=await load(clip,index),morph=createPoseWeightMorph(data),key=`${clip}:${index}`;hair.setFrame(key,data,morph);
    for(const fat of [0,1.2]){
      hair.begin();hair.add(c,key,body,{fat});hair.end();const batch=[...hair.batches.values()][0],world=matrixAt(batch.mesh),frame=hairFrameAtWeight(hair.frames.get(key),fat);
      const attachment=citizenHeadAttachment(data).position,crown=[attachment.x,attachment.y,attachment.z],delta=morph(crown),morphedCrown=crown.map((value,axis)=>value+delta[axis]*fat);
      closePoint(point(world,[0,0,0]),toWorld(morphedCrown),`${key}, fat ${fat}, crown`);
      for(const [coordinate,axis,scale]of [[[.08,0,0],'right','x'],[[0,-.15,0],'up','y'],[[0,0,.12],'forward','z']]){
        const distance=coordinate.find(value=>value!==0),direction=frame[axis],local=morphedCrown.map((value,i)=>value+[direction.x,direction.y,direction.z][i]*frame.scale[scale]*distance);
        closePoint(point(world,coordinate),toWorld(local),`${key}, fat ${fat}, ${axis}`);
      }
    }
    checked++;
  }
  assert.ok(checked>=291);
});

test('stationary haircut and dye changes update batches and colors, including reassigned instance slots',()=>{
  const {hair}=fixture(),c=citizen(1),other=citizen(2,'social','loiro'),body=bodyAt(3,2,1);
  const draw=people=>{hair.begin();for(const person of people)hair.add(person,'idle:0',body);hair.end();};
  draw([c,other]);const social=hair.batches.get('social:open');
  assert.ok(setCitizenHair(c,{style:'social',color:'azul'}));draw([other,c]);closePoint(colorAt(social.mesh,1),expectedColor(0x355cae));closePoint(colorAt(social.mesh,0),expectedColor(0xc49b53));
  assert.ok(setCitizenHair(c,{style:'black-power',color:'ruivo'}));draw([c]);
  assert.equal(social.mesh.count,0);assert.equal(social.mesh.visible,false);const afro=hair.batches.get('black-power:open');assert.equal(afro.mesh.count,1);closePoint(colorAt(afro.mesh),expectedColor(0xa64c28));
  assert.notEqual(afro.mesh.geometry,social.mesh.geometry);
  hair.begin();hair.add(c,'idle:0',body,{dimmed:true});hair.end();closePoint(colorAt(afro.mesh),expectedColor(0x555555));
  hair.begin();hair.add(c,'idle:0',body,{dimmed:true,combatFlash:true});hair.end();closePoint(colorAt(afro.mesh),expectedColor(0xff3333));
  draw([c]);closePoint(colorAt(afro.mesh),expectedColor(0xa64c28));
});

test('headwear selects compact visible hair and the outline uses the exact rendered head transform',()=>{
  const {hair}=fixture(),c=citizen(4,'mullet','castanho'),body=bodyAt(1,2,-3),outlines=[];
  hair.begin();hair.add(c,'idle:0',body);hair.end();const open=hair.batches.get('mullet:open');
  hair.begin();hair.add(c,'idle:0',body,{covered:true,fat:.8,outline:{add(geometry,matrix,fat){outlines.push({geometry,matrix:Array.from(matrix.elements),fat});}}});hair.end();
  const covered=hair.batches.get('mullet:covered');assert.equal(open.mesh.visible,false);assert.equal(covered.mesh.visible,true);assert.notEqual(open.mesh.geometry,covered.mesh.geometry);
  const positions=covered.mesh.geometry.attributes.position.array,y=[];for(let i=1;i<positions.length;i+=3)y.push(positions[i]);assert.ok(Math.max(...y)<=-.074);assert.ok(Math.min(...y)<-.2);
  assert.equal(outlines.length,1);assert.equal(outlines[0].geometry,covered.mesh.geometry);assert.equal(outlines[0].fat,0);
  Array.from(matrixAt(covered.mesh).elements).forEach((value,i)=>close(value,outlines[0].matrix[i],`outline matrix ${i}`));
});

test('begin and end remove stale hair when citizens disappear, become hidden or have no loaded pose',()=>{
  const {hair}=fixture(),c=citizen(1),body=bodyAt();hair.begin();hair.add(c,'idle:0',body);hair.end();const mesh=[...hair.batches.values()][0].mesh;assert.equal(mesh.visible,true);
  hair.begin();hair.end();assert.equal(mesh.count,0);assert.equal(mesh.visible,false);
  hair.begin();hair.add(c,'not-loaded:0',body);hair.end();assert.equal(mesh.count,0);assert.equal(mesh.visible,false);
  hair.begin();hair.add(c,'idle:0',body);hair.end();assert.equal(mesh.count,1);assert.equal(mesh.visible,true);
});

test('capacity growth preserves existing instances and clear retains reusable source geometry',()=>{
  const {hair,group}=fixture(),people=Array.from({length:33},(_,id)=>citizen(id,'social',id%2?'loiro':'preto'));
  hair.begin();for(const [index,c]of people.slice(0,32).entries())hair.add(c,'idle:0',bodyAt(index/3,index/10,-index/5));hair.end();
  const batch=hair.batches.get('social:open'),previous=batch.mesh,geometry=previous.geometry,matrices=previous.instanceMatrix.array.slice(),colors=previous.instanceColor.array.slice();
  hair.add(people[32],'idle:0',bodyAt(11,3,-6));hair.end();assert.equal(batch.capacity,64);assert.equal(batch.mesh.count,33);assert.equal(previous.disposeCount,1);assert.equal(geometry.disposeCount,0);assert.equal(group.children.size,1);
  assert.deepEqual(batch.mesh.instanceMatrix.array.subarray(0,32*16),matrices);assert.deepEqual(batch.mesh.instanceColor.array.subarray(0,32*3),colors);
  closePoint(point(matrixAt(batch.mesh,32),[0,0,0]),point(hairWorldMatrix(new Matrix4(),bodyAt(11,3,-6),hair.frames.get('idle:0')),[0,0,0]));
  const current=batch.mesh;hair.clear();assert.equal(current.disposeCount,1);assert.equal(group.children.size,0);assert.equal(hair.batches.size,0);assert.equal(geometry.disposeCount,0);
  hair.begin();hair.add(people[0],'idle:0',bodyAt());hair.end();const restored=hair.batches.get('social:open');assert.equal(restored.mesh.geometry,geometry);assert.equal(restored.mesh.count,1);assert.equal(group.children.size,1);
});

test('repeated poses reuse the posed head and skip stable color conversions while tracking live changes', t => {
  const {hair, group} = fixture(), c = citizen(42, 'social', 'castanho');
  const color = t.mock.method(hair.color, 'setHex');
  const draw = (body, covered = false) => {
    hair.begin();
    hair.add(c, 'idle:0', body, {fat: .6, covered});
    hair.end();
  };
  draw(bodyAt());
  const posed = hair.frameFor(c, 'idle:0', .6), batch = hair.batches.get('social:open');
  const start = point(matrixAt(batch.mesh), [0, 0, 0]);
  assert.equal(color.mock.callCount(), 1);
  draw(bodyAt());
  draw(bodyAt(2, 1, -3));
  assert.equal(hair.frameFor(c, 'idle:0', .6), posed);
  assert.equal(color.mock.callCount(), 1);
  closePoint(point(matrixAt(batch.mesh), [0, 0, 0]), [start[0] + 2, start[1] + 1, start[2] - 3]);

  c.appearance.hair.color = '#355cae';
  draw(bodyAt(2, 1, -3));
  assert.equal(color.mock.callCount(), 2);
  closePoint(colorAt(batch.mesh), expectedColor(0x355cae));
  c.appearance.hair.style = 'mullet';
  draw(bodyAt(2, 1, -3));
  const mullet = hair.batches.get('mullet:open');
  assert.equal(batch.mesh.visible, false);
  assert.equal(mullet.mesh.visible, true);
  c.appearance.hair.color = '#a64c28';
  draw(bodyAt(2, 1, -3), true);
  const covered = hair.batches.get('mullet:covered');
  assert.equal(mullet.mesh.visible, false);
  assert.equal(covered.mesh.visible, true);
  closePoint(colorAt(covered.mesh), expectedColor(0xa64c28));
  hair.clear();
  draw(bodyAt());
  assert.equal(group.children.size, 1);
  const restored = hair.batches.get('mullet:open');
  assert.notEqual(restored.mesh, mullet.mesh);
  closePoint(colorAt(restored.mesh), expectedColor(0xa64c28));
});
