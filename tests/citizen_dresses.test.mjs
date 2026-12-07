import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ} from '../js/city_citizen_models.js';
import {createPoseWeightMorph} from '../js/city_citizen_weight_morph.js';
import {fittedDressSurface,fittedSkirtSurface} from '../js/city_citizen_skirts.js';

const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sample=(point,fat)=>point.p.map((v,i)=>v+fat*point.d[i]);
const pointKey=point=>Array.from(new Float32Array(point)).join(',');
const edgeKey=(a,b)=>[a,b].sort().join('|');
const fixtures=Promise.all(Object.entries(CITIZEN_MODEL_FRAMES).flatMap(([clip,frames])=>frames.map(async frame=>({
  key:`${clip}:${frame}`,
  data:parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'))
})))).then(entries=>{
  const idle=entries.find(entry=>entry.key==='idle:0').data.bounds;
  const origin=[(idle.min[0]+idle.max[0])/2,Math.min(...entries.map(entry=>entry.data.bounds.min[1])),(idle.min[2]+idle.max[2])/2];
  const scale=1.05/(idle.max[1]-idle.min[1]);
  for(const {data} of entries)for(let i=0;i<data.positions.length;i++)data.positions[i]=(data.positions[i]-origin[i%3])*scale;
  return entries.map(entry=>{
    const morph=createPoseWeightMorph(entry.data);
    const dresses=['vestido','vestido estampado','vestido solto'].map(piece=>({piece,surface:fittedDressSurface(entry.data,piece,morph)}));
    const skirts=['saia solta','saia longa solta'].map(piece=>({piece,surface:fittedSkirtSurface(entry.data,piece,morph)}));
    return {...entry,morph,dresses,skirts};
  });
});

test('dress shells connect bodice to hem through matching waist segments in every supplied animation frame',async()=>{
  for(const {key,dresses} of await fixtures)for(const {piece,surface} of dresses){
    const edges=new Map(),neighbors=new Map(),deltas=new Map();
    for(let triangle=0;triangle<surface.shellTriangleCount;triangle++){
      const ids=[0,3,6].map(corner=>{
        const offset=triangle*9+corner,id=pointKey(surface.positions.subarray(offset,offset+3));
        const delta=Array.from(surface.morphDeltas.subarray(offset,offset+3));
        if(deltas.has(id))assert.deepEqual(delta,deltas.get(id),`${key} ${piece}: shared shell vertex must deform together`);
        deltas.set(id,delta);return id;
      });
      for(let corner=0;corner<3;corner++){
        const a=ids[corner],b=ids[(corner+1)%3],id=edgeKey(a,b),edge=edges.get(id)||{count:0,balance:0};
        edge.count++;edge.balance+=a<b?1:-1;edges.set(id,edge);
        if(!neighbors.has(a))neighbors.set(a,new Set());
        if(!neighbors.has(b))neighbors.set(b,new Set());
        neighbors.get(a).add(b);neighbors.get(b).add(a);
      }
    }
    const visited=new Set(),queue=[neighbors.keys().next().value];
    for(let i=0;i<queue.length;i++){
      const id=queue[i];if(visited.has(id))continue;visited.add(id);
      for(const next of neighbors.get(id))if(!visited.has(next))queue.push(next);
    }
    assert.equal(visited.size,neighbors.size,`${key} ${piece}: bodice and hem must share one connected shell`);
    for(const edge of edges.values()){
      assert(edge.count<=2,`${key} ${piece}: overlapping shell edge`);
      if(edge.count===2)assert.equal(edge.balance,0,`${key} ${piece}: neighboring cloth triangles must face consistently`);
    }
    for(let i=0;i<surface.waist.length;i++){
      const corner=surface.waist[i],next=surface.waist[(i+1)%surface.waist.length];
      assert(neighbors.has(pointKey(corner.p)),`${key} ${piece}: original waist corner must remain in the shell`);
      const samples=surface.waistInner.filter(point=>point.edge===i).sort((a,b)=>a.t-b.t);
      const arc=[...new Set([corner,...samples,next].map(point=>pointKey(point.p)))];
      for(let segment=0;segment<arc.length-1;segment++){
        assert.equal(edges.get(edgeKey(arc[segment],arc[segment+1]))?.count,2,`${key} ${piece}: waist must have no opening or split edge junction`);
      }
    }
  }
});

test('dress coverage and GPU morph normals remain valid across every pose and body weight',async()=>{
  for(const {key,dresses,skirts} of await fixtures)for(const {piece,surface} of [...dresses,...skirts]){
    for(const face of [0,13,82,123,136,205])assert.equal(surface.bodyMask[face],0,`${key} ${piece}: feet, head and hands stay exposed`);
    for(const face of [1,48,124,171])assert.equal(surface.bodyMask[face],1,`${key} ${piece}: pelvis and thighs stay covered`);
    for(const buffer of [surface.positions,surface.normals,surface.morphDeltas,surface.normalLinear,surface.normalQuadratic]){
      assert.equal(buffer.length,surface.positions.length);
      assert(buffer.every(Number.isFinite),`${key} ${piece}: finite cloth geometry`);
    }
    const {positions:p,morphDeltas:d,normals:n,normalLinear:linear,normalQuadratic:quadratic}=surface;
    for(const fat of [-.42,0,.7,1.8])for(let i=0;i<p.length;i+=9){
      const points=[0,3,6].map(corner=>[0,1,2].map(axis=>p[i+corner+axis]+fat*d[i+corner+axis]));
      const actual=cross(sub(points[1],points[0]),sub(points[2],points[0]));
      const shader=[0,1,2].map(axis=>n[i+axis]+fat*linear[i+axis]+fat*fat*quadratic[i+axis]);
      const area=Math.hypot(...actual),shaderLength=Math.hypot(...shader);
      assert(area>1e-10,`${key} ${piece} fat=${fat}: collapsed cloth triangle ${i/9}`);
      assert(shaderLength>1e-8);
      assert(dot(actual,shader)/(area*shaderLength)>.9999,`${key} ${piece} fat=${fat}: shader normal must match the deformed cloth`);
    }
  }
});

test('loose cuts flare away from posed legs while keeping the fitted waist and body morph',async()=>{
  for(const {key,data,morph,dresses,skirts} of await fixtures){
    const pairs=[
      [dresses[0].surface,dresses[2].surface],
      [fittedSkirtSurface(data,'saia',morph),skirts[0].surface],
      [fittedSkirtSurface(data,'saia longa',morph),skirts[1].surface]
    ];
    for(const [fitted,loose] of pairs){
      assert.deepEqual(loose.bodyMask,fitted.bodyMask,`${key}: ease must not expose covered skin`);
      assert.deepEqual(loose.waist,fitted.waist,`${key}: loose cut must retain the anatomical attachment`);
      assert.deepEqual(loose.rings[0].vertices,fitted.rings[0].vertices,`${key}: waistband must not float outward`);
      const fittedHem=fitted.rings.at(-1),looseHem=loose.rings.at(-1);
      assert(looseHem.clearance-fittedHem.clearance>=.089,`${key}: loose hem must visibly flare`);
      for(const fat of [-.42,0,.7,1.8])for(const ring of loose.rings){
        const projected=ring.vertices.map(vertex=>{const p=sample(vertex,fat);return [dot(p,ring.frame.right),dot(p,ring.frame.forward)];});
        for(const anchor of ring.anchors){
          const p=sample(anchor,fat),x=dot(p,ring.frame.right),y=dot(p,ring.frame.forward);
          for(let i=0;i<projected.length;i++){
            const a=projected[i],b=projected[(i+1)%projected.length];
            const distance=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]);
            assert(distance>=ring.clearance-1e-6,`${key} fat=${fat}: loose cloth must remain outside its posed body anchors`);
          }
        }
      }
    }
  }
});

test('continuous fitted and loose dresses follow a rotated seated body',async()=>{
  const {data}=(await fixtures).find(entry=>entry.key==='sentado_no_banco:0');
  const rotate=([x,y,z])=>[z,-x,-y],offset=[2.3,-1.7,4.1],positions=new Float32Array(data.positions.length);
  for(let i=0;i<positions.length;i+=3){const p=rotate(data.positions.subarray(i,i+3));for(let axis=0;axis<3;axis++)positions[i+axis]=p[axis]+offset[axis];}
  for(const piece of ['vestido','vestido solto']){
    const original=fittedDressSurface(data,piece),transformed=fittedDressSurface({positions},piece);
    assert.equal(transformed.positions.length,original.positions.length);
    for(let i=0;i<original.positions.length;i+=3){
      const expected=rotate(original.positions.subarray(i,i+3));
      for(let axis=0;axis<3;axis++)assert(Math.abs(transformed.positions[i+axis]-expected[axis]-offset[axis])<2e-6,`${piece}: rotated seated attachment`);
    }
    assert.deepEqual(transformed.bodyMask,original.bodyMask);
  }
});
