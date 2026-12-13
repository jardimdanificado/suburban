import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseCitizenOBJ,CITIZEN_MODEL_FRAMES} from '../js/city_citizen_models.js';
import {createPoseWeightMorph,createCarryWeightMorph,fitCarryPose} from '../js/city_citizen_weight_morph.js';

const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const area=(a,b,c)=>Math.hypot(...cross(sub(b,a),sub(c,a)));
const pointAt=(data,at)=>Array.from(data.positions.subarray(at,at+3));

test('carry grip morph preserves connected limbs and the surrounding body at extreme weights',async()=>{
  for(const clip of ['carregar','carregar_parado'])for(const frame of CITIZEN_MODEL_FRAMES[clip]){
    const data=parseCitizenOBJ(await readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'));
    const base=createPoseWeightMorph(data),carry=createCarryWeightMorph(data,base),armVertices=new Set();
    for(const offset of [0,123])for(const [lo,hi]of [[66,81],[82,97]])for(let face=lo+offset;face<=hi+offset;face++)for(let corner=0;corner<3;corner++)armVertices.add(pointAt(data,face*9+corner*3).join(','));
    const shared=new Map();let corrected=0;
    for(let at=0;at<data.positions.length;at+=3){
      const point=pointAt(data,at),key=point.join(','),delta=carry(point),original=base(point);
      if(shared.has(key))assert.deepEqual(delta,shared.get(key),`${clip}:${frame}: adjacent faces retain a shared vertex`);
      shared.set(key,delta);
      assert.equal(delta[1],original[1],`${clip}:${frame}: the grip correction preserves vertical body shape`);
      if(!armVertices.has(key))assert.deepEqual(delta,original,`${clip}:${frame}: torso, shoulder, head and legs keep their body morph`);
      else if(Math.hypot(...sub(delta,original))>1e-9)corrected++;
    }
    assert(corrected>0,`${clip}:${frame}: the arms adjust their grip`);
    for(const fat of [-.42,1.8])for(let face=0;face<data.positions.length/9;face++){
      const vertices=[0,1,2].map(corner=>pointAt(data,face*9+corner*3));
      const morphed=vertices.map(point=>point.map((value,axis)=>value+fat*carry(point)[axis]));
      assert(area(...morphed)>area(...vertices)*.5,`${clip}:${frame}, fat ${fat}, face ${face}: carrying limbs retain their surface`);
    }
  }
});

test('carrying arms bend toward the torso with connected joints and valid surfaces',async()=>{
  const idle=parseCitizenOBJ(await readFile(new URL('../data/animals/humano/idle/0.obj',import.meta.url),'utf8'));
  const factor=1.05/(idle.bounds.max[1]-idle.bounds.min[1]);
  for(const clip of ['carregar','carregar_parado'])for(const frame of CITIZEN_MODEL_FRAMES[clip]){
    const data=parseCitizenOBJ(await readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'));
    for(let at=0;at<data.positions.length;at++)data.positions[at]*=factor;
    const before=data.positions.slice(),normals=data.normals.slice(),armVertices=new Set();
    for(const offset of [0,123])for(let face=66+offset;face<=97+offset;face++)for(let corner=0;corner<3;corner++)armVertices.add(Array.from(before.subarray(face*9+corner*3,face*9+corner*3+3)).join(','));
    const center=(positions,offset)=>{
      const out=[0,0,0];for(let face=82+offset;face<=93+offset;face++)for(let corner=0;corner<3;corner++)for(let axis=0;axis<3;axis++)out[axis]+=positions[face*9+corner*3+axis]/36;return out;
    };
    const left=center(before,0),right=center(before,123),dx=right[0]-left[0],dz=right[2]-left[2],span=Math.hypot(dx,dz),ahead=[-dz/span,0,dx/span];
    const amount=clip==='carregar_parado'?.005:.05;
    fitCarryPose(data,amount);const morph=createCarryWeightMorph(data),shared=new Map();
    for(const offset of [0,123]){
      const moved=sub(center(data.positions,offset),center(before,offset));
      assert(Math.abs(moved.reduce((sum,v,i)=>sum+v*ahead[i],0)+amount)<1e-6,'both hands move toward the torso');
    }
    for(let at=0;at<before.length;at+=3){
      const original=Array.from(before.subarray(at,at+3)),key=original.join(','),point=pointAt(data,at);
      if(shared.has(key))assert.deepEqual(point,shared.get(key),'adjacent faces retain one connected joint');
      shared.set(key,point);
      assert.equal(point[1],original[1],'the carrying pose keeps its hand and arm heights');
      if(!armVertices.has(key))assert.deepEqual(point,original,'the torso, head and legs retain their pose');
    }
    for(let face=0;face<before.length/9;face++){
      const original=[0,1,2].map(c=>Array.from(before.subarray(face*9+c*3,face*9+c*3+3))),posed=[0,1,2].map(c=>pointAt(data,face*9+c*3));
      for(const fat of [-.42,0,1.8]){
        const morphed=posed.map(point=>point.map((value,axis)=>value+fat*morph(point)[axis]));
        assert(area(...morphed)>area(...original)*.2,'bending the carrying arms does not collapse their triangles');
      }
      if(original.every((point,c)=>point.every((value,axis)=>value===posed[c][axis])))assert.deepEqual(data.normals.subarray(face*9,face*9+9),normals.subarray(face*9,face*9+9),'unchanged faces retain their authored normals');
      else for(let corner=0;corner<3;corner++)assert(Math.abs(Math.hypot(...data.normals.subarray(face*9+corner*3,face*9+corner*3+3))-1)<1e-6,'adjusted faces have unit normals');
    }
  }
});
