import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ} from '../js/city_citizen_models.js';
import {createPoseWeightMorph} from '../js/city_citizen_weight_morph.js';
import {citizenHeadAttachment} from '../js/city_head_flag.js';
import {HAIR_STYLES,HAIR_COLORS,citizenHair,setCitizenHair,validHairSelection} from '../js/city_hair.js';
import {citizenHairFrame,hairFrameAtWeight,hairSurface} from '../js/city_hair_geometry.js';

const values=v=>[v.x,v.y,v.z];
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
const load=async(clip,frame=0)=>parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'));

test('hair defaults are deterministic without mutating old saves; barber persists validated choices',()=>{
  const citizen={id:41,appearance:{freckles:true}},snapshot=JSON.stringify(citizen),defaultHair=citizenHair(citizen);
  assert.equal(citizenHair(citizen),defaultHair);
  assert.deepEqual(citizenHair(structuredClone(citizen)),defaultHair);
  assert.equal(JSON.stringify(citizen),snapshot);
  const population=Array.from({length:64},(_,id)=>citizenHair({id,bodyMetricsSeed:9182}));
  assert.ok(new Set(population.map(hair=>hair.style)).size>=10,'shared city seed still gives diverse citizen hairstyles');
  assert.ok(new Set(population.map(hair=>hair.color)).size>=4,'shared city seed still gives diverse citizen colors');
  for(const style of HAIR_STYLES)for(const color of HAIR_COLORS){
    assert.ok(validHairSelection({style:style.id,color:color.id}));
    assert.ok(setCitizenHair(citizen,{style:style.id,color:color.id}));
    assert.deepEqual(citizenHair(citizen),{style:style.id,color:color.color});
    assert.equal(citizen.appearance.freckles,true);
  }
  const appearance=citizen.appearance;
  assert.equal(setCitizenHair(citizen,{style:'unknown',color:'preto'}),false);
  assert.equal(setCitizenHair(citizen,{style:'social',color:'transparent'}),false);
  assert.equal(citizen.appearance,appearance);
  assert.deepEqual(citizenHair(JSON.parse(JSON.stringify(citizen))),citizenHair(citizen));
  citizen.appearance.hair.color='#355CAE';
  assert.equal(citizenHair(citizen).color,'#355cae');
  assert.ok(setCitizenHair(citizen,{style:'social',color:'#27AB54'}));
  assert.equal(citizenHair(citizen).color,'#27ab54');
});

test('all hairstyles have finite outward geometry and distinct silhouettes; hats keep compact sides',()=>{
  const shapes=new Set();
  for(const {id}of HAIR_STYLES){
    const normal=hairSurface(id),covered=hairSurface(id,{covered:true});
    assert.equal(hairSurface(id),normal,'geometry is shared across citizens');
    for(const surface of [normal,covered]){
      assert.ok(surface.positions.length>0);
      assert.equal(surface.positions.length%9,0);
      assert.equal(surface.positions.length,surface.normals.length);
      assert.ok(surface.positions.every(Number.isFinite));
      for(let i=0;i<surface.normals.length;i+=3)close(Math.hypot(...surface.normals.subarray(i,i+3)),1);
    }
    const y=[];for(let i=1;i<covered.positions.length;i+=3)y.push(covered.positions[i]);
    assert.ok(Math.max(...y)<=-.074,'covered hair never pokes above the hat brim');
    assert.ok(Math.min(...y)<-.14,'covered hair remains visible on the back and sides');
    shapes.add(Array.from(normal.positions).join(','));
  }
  assert.equal(shapes.size,12);
  const flat=hairSurface('flat-top');let topFaces=0;
  for(let i=0;i<flat.positions.length;i+=9){
    if([i+1,i+4,i+7].every(offset=>Math.abs(flat.positions[offset]-.12)<1e-6)){
      assert.ok(flat.normals[i+1]>.999,'flat-top top faces point outward');topFaces++;
    }
  }
  assert.equal(topFaces,12);
});

test('anatomical hair frame follows complete rigid rotation, including twist around the crown normal',async()=>{
  const data=await load('idle'),bind=citizenHairFrame(data);
  for(const scale of Object.values(bind.scale))close(scale,1);
  const rotate=p=>[-p[2],p[0],-p[1]],translation=[2,-3,4],positions=new Float32Array(data.positions.length);
  for(let i=0;i<positions.length;i+=3){const point=rotate(Array.from(data.positions.subarray(i,i+3)));for(let axis=0;axis<3;axis++)positions[i+axis]=point[axis]+translation[axis];}
  const posed=citizenHairFrame({positions});
  for(const axis of ['right','up','forward'])rotate(values(bind[axis])).forEach((value,i)=>close(value,values(posed[axis])[i],2e-6));
  rotate(values(bind.position)).forEach((value,i)=>close(value+translation[i],values(posed.position)[i],2e-6));
  const twist=new Float32Array(data.positions.length);
  for(let i=0;i<twist.length;i+=3){twist[i]=data.positions[i+2];twist[i+1]=data.positions[i+1];twist[i+2]=-data.positions[i];}
  const twisted=citizenHairFrame({positions:twist});
  close(twisted.up.y,bind.up.y);
  close(twisted.forward.x,1);
  close(twisted.right.z,-1);
});

test('every supplied pose has a complete head basis and preserves morphed crown attachment',async()=>{
  let count=0;
  for(const [clip,frames]of Object.entries(CITIZEN_MODEL_FRAMES))for(const index of frames){
    const data=await load(clip,index),morph=createPoseWeightMorph(data),frame=citizenHairFrame(data,morph);
    for(const fat of [0,1.2]){
      const actual=hairFrameAtWeight(frame,fat),axes=['right','up','forward'].map(key=>values(actual[key]));
      for(const axis of axes){assert.ok(axis.every(Number.isFinite),`${clip}:${index}`);close(Math.hypot(...axis),1);}
      close(dot(axes[0],axes[1]),0);close(dot(axes[0],axes[2]),0);close(dot(axes[1],axes[2]),0);
      close(dot(cross(axes[0],axes[1]),axes[2]),1);
      const faceDirection=frame.landmarks[5].map((value,i)=>value+frame.morphDeltas[5][i]*fat-frame.landmarks[6][i]-frame.morphDeltas[6][i]*fat);
      assert.ok(dot(axes[2],faceDirection)>0,`${clip}:${index}: hair faces the anatomical front`);
      // Some authored climbing/dance poses widen the head by almost 50%.
      // Hair fits that actual pose rather than assuming rigid bind dimensions.
      for(const scale of Object.values(actual.scale))assert.ok(scale>.9&&scale<2,`${clip}:${index}: unexpected scale ${scale}`);
      const crown=values(citizenHeadAttachment(data).position),delta=morph(crown);
      values(actual.position).forEach((value,i)=>close(value,crown[i]+delta[i]*fat));
      // Independent extraction from the fully morphed pose must produce the same
      // frame as the seven retained landmarks, without retaining the OBJ array.
      const morphed=new Float32Array(data.positions.length);
      for(let i=0;i<morphed.length;i+=3){const point=Array.from(data.positions.subarray(i,i+3)),d=morph(point);for(let axis=0;axis<3;axis++)morphed[i+axis]=point[axis]+d[axis]*fat;}
      const expected=citizenHairFrame({positions:morphed});
      for(const key of ['position','right','up','forward','scale'])values(actual[key]).forEach((value,i)=>close(value,values(expected[key])[i],2e-6));
    }
    count++;
  }
  assert.ok(count>=291);
});
