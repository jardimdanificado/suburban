import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ,headwearSurface} from '../js/city_citizen_models.js';
import {HEADWEAR_TYPES} from '../js/city_clothing.js';
import {citizenHeadAttachment} from '../js/city_head_flag.js';
import {citizenHairFrame,hairFrameAtWeight,hairSurface} from '../js/city_hair_geometry.js';
import {HAIR_STYLES} from '../js/city_hair.js';
import {headwearWorldMatrix} from '../js/city_citizen_hair_renderer.js';
import {createPoseWeightMorph} from '../js/city_citizen_weight_morph.js';

const pieces=[...HEADWEAR_TYPES,'cesta'];
const values=v=>[v.x,v.y,v.z];
const close=(actual,expected,label='',tolerance=3e-6)=>assert.ok(Math.abs(actual-expected)<tolerance,`${label}: ${actual} != ${expected}`);
const closePoint=(actual,expected,label='')=>actual.forEach((value,i)=>close(value,expected[i],`${label}, axis ${i}`));
const point=(matrix,[x,y,z])=>{const e=matrix.elements;return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];};
const matrix=()=>({elements:new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])});
const bounds=positions=>{
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<positions.length;i++){
    min[i%3]=Math.min(min[i%3],positions[i]);max[i%3]=Math.max(max[i%3],positions[i]);
  }
  return {min,max,width:max[0]-min[0],height:max[1]-min[1],depth:max[2]-min[2]};
};
function surfaceDepthAt(positions,x,y){
  let back=Infinity,front=-Infinity;
  for(let i=0;i<positions.length;i+=9){
    const ax=positions[i],ay=positions[i+1],bx=positions[i+3],by=positions[i+4],cx=positions[i+6],cy=positions[i+7];
    const denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(denominator)<1e-12)continue;
    const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/denominator,b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/denominator,c=1-a-b;
    if(a>=-1e-6&&b>=-1e-6&&c>=-1e-6){
      const z=a*positions[i+2]+b*positions[i+5]+c*positions[i+8];back=Math.min(back,z);front=Math.max(front,z);
    }
  }
  return {back,front};
}
let normalizedFrames;
function frames(){
  normalizedFrames??=(async()=>{
    const entries=await Promise.all(Object.entries(CITIZEN_MODEL_FRAMES).flatMap(([clip,indices])=>indices.map(async index=>({
      key:`${clip}:${index}`,data:parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${index}.obj`,import.meta.url),'utf8')),
    }))));
    const idle=entries.find(entry=>entry.key==='idle:0').data,b=idle.bounds;
    const factor=1.05/(b.max[1]-b.min[1]),origin=[(b.min[0]+b.max[0])/2,Math.min(...entries.map(entry=>entry.data.bounds.min[1])),(b.min[2]+b.max[2])/2];
    for(const {data}of entries)data.positions=Float32Array.from(data.positions,(value,i)=>(value-origin[i%3])*factor);
    return entries;
  })();
  return normalizedFrames;
}

test('cap fits the actual normalized upper skull and has a front visor without a circular rear brim',async()=>{
  const data=(await frames()).find(entry=>entry.key==='idle:0').data;
  const upperHead=[];
  for(const face of [17,18,19,20,21,140,141,142,143,144])upperHead.push(...data.positions.subarray(face*9,face*9+9));
  const skull=bounds(upperHead),cap=headwearSurface(data,'boné'),shape=bounds(cap.positions),ratio=shape.width/skull.width;
  assert.ok(ratio>=1&&ratio<=1.35,`cap width / upper skull width = ${ratio}`);
  let visorFaces=0;
  for(let i=0;i<cap.positions.length;i+=9){
    const a=Array.from(cap.positions.subarray(i,i+3)),b=Array.from(cap.positions.subarray(i+3,i+6)),c=Array.from(cap.positions.subarray(i+6,i+9));
    if(cap.normals[i+1]<.9||Math.max(a[1],b[1],c[1])>-.02)continue;
    assert.ok(Math.min(a[2],b[2],c[2])>=0,'a cap visor cannot form a brim behind the head');
    assert.ok(cap.normals[i+1]>.9,'the visible visor surface faces upward');
    visorFaces++;
  }
  assert.ok(visorFaces>=2,'the cap retains its front visor');
  assert.ok(shape.max[2]>Math.abs(shape.min[2])*1.4,'the visor projects forward beyond the fitted crown');
});

test('covered hair starts below the fitted cap opening for every hairstyle',async()=>{
  const data=(await frames())[0].data,cap=headwearSurface(data,'boné'),bind=citizenHairFrame(data);
  const back=bounds(cap.positions).min[2];let openingY=Infinity;
  for(let i=0;i<cap.positions.length;i+=3)if(Math.abs(cap.positions[i+2]-back)<1e-7)openingY=Math.min(openingY,cap.positions[i+1]);
  for(const {id}of HAIR_STYLES){
    const hair=hairSurface(id,{covered:true});
    for(let i=1;i<hair.positions.length;i+=3)assert(hair.positions[i]*bind.scale.y<openingY,`${id}: covered hair must not emerge above the cap opening`);
  }
});

test('all ten hats retain distinct silhouettes, outward crown normals and intentional straw brim sizes',async()=>{
  const data=(await frames())[0].data,signatures=new Set(),surfaces=new Map();
  for(const piece of HEADWEAR_TYPES){
    const surface=headwearSurface(data,piece);surfaces.set(piece,surface);
    assert.ok(surface.positions.length>0,piece);
    assert.equal(surface.positions.length%9,0,piece);
    assert.equal(surface.positions.length,surface.normals.length,piece);
    assert.ok(surface.positions.every(Number.isFinite),piece);
    signatures.add(Array.from(surface.positions).join(','));
    const shape=bounds(surface.positions),upperHalf=(shape.min[1]+shape.max[1])/2;
    for(let i=0;i<surface.positions.length;i+=9){
      const p=surface.positions,n=surface.normals;
      const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2];
      const vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
      const cross=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],area=Math.hypot(...cross);
      assert.ok(area>1e-12,`${piece}, triangle ${i/9}: nondegenerate surface`);
      for(let corner=0;corner<3;corner++){
        const offset=i+corner*3;close(Math.hypot(n[offset],n[offset+1],n[offset+2]),1,piece);
        assert.ok((cross[0]*n[offset]+cross[1]*n[offset+1]+cross[2]*n[offset+2])/area>.999,`${piece}: winding agrees with outward normals`);
      }
      // Crown sides above the brim must face away from the head's centerline.
      if(Math.max(p[i+1],p[i+4],p[i+7])>upperHalf&&Math.abs(n[i+1])<.95){
        const x=(p[i]+p[i+3]+p[i+6])/3,z=(p[i+2]+p[i+5]+p[i+8])/3;
        assert.ok(x*n[i]+z*n[i+2]>0,`${piece}, triangle ${i/9}: crown faces outward`);
      }
    }
  }
  assert.equal(signatures.size,HEADWEAR_TYPES.size);
  const sizes=['chapéu de palha pequeno','chapéu de palha médio','chapéu de palha grande'].map(piece=>bounds(surfaces.get(piece).positions));
  assert.ok(sizes[0].width<sizes[1].width&&sizes[1].width<sizes[2].width);
  assert.ok(sizes[0].depth<sizes[1].depth&&sizes[1].depth<sizes[2].depth);
});

test('every hat and basket anchors to the anatomical crown in every supplied pose',async()=>{
  const all=await frames(),reference=new Map();let checked=0;
  for(const {key,data}of all){
    const crown=citizenHeadAttachment(data).position;
    for(const piece of pieces){
      const surface=headwearSurface(data,piece),label=`${key}, ${piece}`;
      closePoint(values(surface.anchor),values(crown),label);
      if(!reference.has(piece))reference.set(piece,surface);
      else{
        assert.deepEqual(surface.positions,reference.get(piece).positions,`${label}: one shape shared across poses`);
        assert.deepEqual(surface.normals,reference.get(piece).normals,`${label}: one normal surface shared across poses`);
      }
      checked++;
    }
  }
  assert.equal(checked,Object.values(CITIZEN_MODEL_FRAMES).reduce((sum,indices)=>sum+indices.length,0)*pieces.length);
  assert.ok(all.length>=291);
});

test('raising hands far above the head cannot change any hat anchor or shape',async()=>{
  const data=(await frames())[0].data,positions=data.positions.slice();
  for(const first of [82,205])for(let i=first*9;i<(first+12)*9;i+=3){positions[i]+=10;positions[i+1]+=20;positions[i+2]-=30;}
  for(const piece of pieces){
    const before=headwearSurface(data,piece),after=headwearSurface({...data,positions},piece);
    assert.deepEqual(after.anchor,before.anchor,piece);
    assert.deepEqual(after.positions,before.positions,piece);
    assert.deepEqual(after.normals,before.normals,piece);
  }
});

test('the actual crowns of all ten hats contain the skull through every pose and the full body-weight range',async()=>{
  const all=await frames(),idle=all[0].data,bind=citizenHairFrame(idle),samples=[];
  const headFaces=[...Array.from({length:24},(_,i)=>i+11),121,...Array.from({length:24},(_,i)=>i+134),244];
  const axes=['right','up','forward'],sizes=['x','y','z'];let checked=0;
  for(const {key,data}of all){
    const morph=createPoseWeightMorph(data),frame=citizenHairFrame(data,morph);
    for(const fat of [-.42,0,1.2,1.8]){
      const posed=hairFrameAtWeight(frame,fat),seen=new Set(),points=[];
      for(const face of headFaces)for(let i=face*9;i<face*9+9;i+=3){
        const original=Array.from(data.positions.subarray(i,i+3)),id=original.join(',');if(seen.has(id))continue;seen.add(id);
        const delta=morph(original),relative=original.map((value,j)=>value+fat*delta[j]-values(posed.position)[j]);
        const components=axes.map((axis,j)=>relative.reduce((sum,value,k)=>sum+value*values(posed[axis])[k],0)*bind.scale[sizes[j]]/posed.scale[sizes[j]]);
        const local=[0,0,0];for(let axis=0;axis<3;axis++)for(let j=0;j<3;j++)local[j]+=values(bind[axes[axis]])[j]*components[axis];
        points.push(local);
      }
      samples.push({key,fat,points});
    }
  }
  for(const piece of HEADWEAR_TYPES){
    const surface=headwearSurface(idle,piece),top=bounds(surface.positions).max[1],crown=[];let openingY=Infinity;
    for(let i=0;i<surface.positions.length;i+=9){
      const lowest=Math.min(surface.positions[i+1],surface.positions[i+4],surface.positions[i+7]);
      const steepSide=Math.abs(surface.normals[i+1])<.5;
      if(steepSide)openingY=Math.min(openingY,lowest);
      // Tilted brims must not hide a skull corner that pierces the crown.
      if(piece==='boné'||steepSide||lowest>top-1e-6)crown.push(...surface.positions.subarray(i,i+9));
    }
    assert.ok(Number.isFinite(openingY),`${piece}: the crown has a fitted opening`);
    for(const {key,fat,points}of samples){
      for(const local of points){
        if(local[1]<=openingY+1e-6)continue;
        const {back,front}=surfaceDepthAt(crown,local[0],local[1]),label=`${piece}, ${key}, fat ${fat}, skull ${local.join(',')}`;
        assert.ok(Number.isFinite(back)&&Number.isFinite(front),`${label}: the crown covers the skull's full width and height`);
        assert.ok(local[2]>back+.0005-3e-6&&local[2]<front-.0005+3e-6,`${label}: skull must clear the actual crown by .0005 (${back}…${front})`);
        checked++;
      }
    }
  }
  assert.ok(checked>all.length*4*HEADWEAR_TYPES.size,'containment checks include upper-skull corners, not just the crown anchor');
});

test('hat geometry follows complete head twist and body transforms, including the independently morphed crown',async()=>{
  const all=await frames(),idle=all[0].data,bind=citizenHairFrame(idle),body=matrix();
  body.elements.set([0,1.1,0,0,0,0,-1.3,0,-.9,0,0,0,4,-2,3,1]);
  const rotate=([x,y,z])=>[-z,x,-y],translation=[.7,-.3,.5];
  const positions=new Float32Array(idle.positions.length);
  for(let i=0;i<positions.length;i+=3){const p=rotate(Array.from(idle.positions.subarray(i,i+3)));for(let axis=0;axis<3;axis++)positions[i+axis]=p[axis]+translation[axis];}
  const rigid={...idle,positions},posed=citizenHairFrame(rigid);
  for(const piece of pieces){
    const surface=headwearSurface(idle,piece),world=headwearWorldMatrix(matrix(),body,posed,bind,surface.anchor);
    const original=headwearWorldMatrix(matrix(),matrix(),bind,bind,surface.anchor);
    for(let i=0;i<surface.positions.length;i+=3){
      const local=Array.from(surface.positions.subarray(i,i+3)),originalPoint=point(original,local),rotated=rotate(originalPoint).map((value,axis)=>value+translation[axis]);
      closePoint(point(world,local),point(body,rotated),`${piece}, rigid vertex ${i/3}`);
    }
  }
  for(const {key,data}of all){
    const morph=createPoseWeightMorph(data),frame=citizenHairFrame(data,morph),fat=1.2;
    const morphed=new Float32Array(data.positions.length);
    for(let i=0;i<morphed.length;i+=3){const p=Array.from(data.positions.subarray(i,i+3)),delta=morph(p);for(let axis=0;axis<3;axis++)morphed[i+axis]=p[axis]+fat*delta[axis];}
    const independentlyPosed=citizenHairFrame({...data,positions:morphed}),actual=hairFrameAtWeight(frame,fat);
    for(const piece of pieces){
      const anchor=headwearSurface(idle,piece).anchor;
      const world=headwearWorldMatrix(matrix(),body,actual,bind,anchor),expected=headwearWorldMatrix(matrix(),body,independentlyPosed,bind,anchor);
      closePoint(point(world,[0,0,0]),point(body,values(citizenHeadAttachment({...data,positions:morphed}).position)),`${key}, ${piece}, morphed crown`);
      for(const local of [[.04,0,.05],[-.03,.04,-.02]])closePoint(point(world,local),point(expected,local),`${key}, ${piece}, morphed fit`);
    }
  }
});
