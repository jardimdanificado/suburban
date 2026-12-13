import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ} from '../js/city_citizen_models.js';
import {createPoseWeightMorph,createCarryWeightMorph,fitCarryPose} from '../js/city_citizen_weight_morph.js';
import {TOP_PIECES,fittedTopSurface} from '../js/city_citizen_tops.js';

const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
const key=point=>Array.from(point).join(',');
const sample=(surface,at,fat)=>[0,1,2].map(axis=>surface.positions[at+axis]+fat*surface.morphDeltas[at+axis]);
const fixtures=Promise.all(Object.entries(CITIZEN_MODEL_FRAMES).flatMap(([clip,frames])=>frames.map(async frame=>({
  key:`${clip}:${frame}`,data:parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'))
})))).then(entries=>{
  const idle=entries.find(entry=>entry.key==='idle:0').data.bounds,scale=1.05/(idle.max[1]-idle.min[1]);
  const origin=[(idle.min[0]+idle.max[0])/2,Math.min(...entries.map(entry=>entry.data.bounds.min[1])),(idle.min[2]+idle.max[2])/2];
  return entries.map(entry=>{
    const {data}=entry;for(let i=0;i<data.positions.length;i++)data.positions[i]=(data.positions[i]-origin[i%3])*scale;
    const carrying=entry.key.startsWith('carregar:')||entry.key.startsWith('carregar_parado:');
    if(carrying)fitCarryPose(data);
    return {...entry,morph:carrying?createCarryWeightMorph(data):createPoseWeightMorph(data)};
  });
});

function shellEdges(surface){
  const edges=new Map(),neighbors=new Map();
  for(let at=0;at<surface.shellTriangleCount*9;at+=9){
    const points=[0,3,6].map(corner=>key(surface.positions.subarray(at+corner,at+corner+3)));
    for(let i=0;i<3;i++){
      const a=points[i],b=points[(i+1)%3],id=[a,b].sort().join('|'),edge=edges.get(id)||{a,b,count:0,balance:0};
      edge.count++;edge.balance+=a<b?1:-1;edges.set(id,edge);
      if(!neighbors.has(a))neighbors.set(a,new Set());
      if(!neighbors.has(b))neighbors.set(b,new Set());
      neighbors.get(a).add(b);neighbors.get(b).add(a);
    }
  }
  return {edges,neighbors};
}

test('top shells stay connected with consistent seams and stable topology in every supplied animation pose',async()=>{
  const sizes=new Map();
  for(const {key:pose,data,morph}of await fixtures)for(const piece of ['camiseta','camisa','regata']){
    const surface=fittedTopSurface(data,piece,morph),{edges,neighbors}=shellEdges(surface);
    if(!sizes.has(piece))sizes.set(piece,surface.positions.length);
    assert.equal(surface.positions.length,sizes.get(piece),`${pose} ${piece}: canonical cloth topology`);
    const queue=[neighbors.keys().next().value],visited=new Set();
    for(let i=0;i<queue.length;i++){const point=queue[i];if(visited.has(point))continue;visited.add(point);for(const next of neighbors.get(point))if(!visited.has(next))queue.push(next);}
    assert.equal(visited.size,neighbors.size,`${pose} ${piece}: one continuous cloth shell`);
    for(const edge of edges.values()){
      assert(edge.count<=2,`${pose} ${piece}: no overlapping seam`);
      if(edge.count===2)assert.equal(edge.balance,0,`${pose} ${piece}: cloth panels face consistently`);
    }
    for(const face of [0,1,13,54,82,123,124,136,177,205])assert.equal(surface.bodyMask[face],0,`${pose} ${piece}: exposed head, hands, legs and feet`);
    for(const face of [9,10,48,53,105,132,133,171,176,228])assert.equal(surface.bodyMask[face],1,`${pose} ${piece}: torso remains covered`);
  }
});

test('cloth morphs remain finite and their GPU normals match deformed triangles across all poses and body weights',async()=>{
  for(const {key:pose,data,morph}of await fixtures)for(const piece of ['camiseta','camisa','regata']){
    const surface=fittedTopSurface(data,piece,morph);
    for(const values of [surface.positions,surface.normals,surface.morphDeltas,surface.normalLinear,surface.normalQuadratic]){
      assert.equal(values.length,surface.positions.length);assert(values.every(Number.isFinite),`${pose} ${piece}: finite garment`);
    }
    for(const fat of [-.42,0,.7,1.8])for(let at=0;at<surface.positions.length;at+=9){
      const [a,b,c]=[0,3,6].map(corner=>sample(surface,at+corner,fat)),actual=cross(sub(b,a),sub(c,a));
      const normal=[0,1,2].map(axis=>surface.normals[at+axis]+fat*surface.normalLinear[at+axis]+fat*fat*surface.normalQuadratic[at+axis]);
      const area=Math.hypot(...actual),normalLength=Math.hypot(...normal);
      assert(area>1e-10,`${pose} ${piece} fat=${fat}: noncollapsed cloth triangle ${at/9}`);
      assert(dot(actual,normal)/(area*normalLength)>.9999,`${pose} ${piece} fat=${fat}: deformed normal`);
    }
  }
});

test('shirts have one hip hem, short sleeve openings and visible independent volume',async()=>{
  const {data,morph}=(await fixtures).find(entry=>entry.key==='idle:0');
  const surface=fittedTopSurface(data,'camiseta',morph),{edges}=shellEdges(surface),boundary=new Map();
  for(const {a,b,count}of edges.values())if(count===1){
    if(!boundary.has(a))boundary.set(a,[]);if(!boundary.has(b))boundary.set(b,[]);
    boundary.get(a).push(b);boundary.get(b).push(a);
  }
  const loops=[],visited=new Set();
  for(const start of boundary.keys()){
    if(visited.has(start))continue;const loop=[],queue=[start];
    for(let i=0;i<queue.length;i++){const point=queue[i];if(visited.has(point))continue;visited.add(point);loop.push(point.split(',').map(Number));assert.equal(boundary.get(point).length,2,'every opening has one closed boundary');for(const next of boundary.get(point))if(!visited.has(next))queue.push(next);}
    loops.push(loop);
  }
  assert.equal(loops.length,4,'neck, two sleeves and one hem');
  const lower=loops.reduce((a,b)=>a.reduce((sum,p)=>sum+p[1],0)/a.length<b.reduce((sum,p)=>sum+p[1],0)/b.length?a:b);
  assert(Math.min(...lower.map(p=>p[0]))<-.10&&Math.max(...lower.map(p=>p[0]))>.10,'one hem surrounds both hips');
  const bodyPoints=new Set();for(let i=0;i<data.positions.length;i+=3)bodyPoints.add(key(data.positions.subarray(i,i+3)));
  for(let i=0;i<surface.shellTriangleCount*9;i+=3)assert(!bodyPoints.has(key(surface.positions.subarray(i,i+3))),'cloth shell is distinct from the skin');
  const chest=data.positions.subarray(113*9,113*9+9),front=Math.max(chest[2],chest[5],chest[8]);
  assert(Math.max(...surface.positions.filter((_,i)=>i%3===2))>front+.012,'shirt has visible front ease');
  assert.deepEqual(fittedTopSurface(data,'camisa',morph),fittedTopSurface(data,'camisa estampada',morph),'fabric print preserves the cut');
  assert.equal(TOP_PIECES.size,5);
});

test('tucked tops close at the waist and follow rotated seated bodies without global-axis assumptions',async()=>{
  const {data}=(await fixtures).find(entry=>entry.key==='sentado_no_banco:0'),tuckedMask=new Uint8Array(246);
  for(const offset of [0,123])for(const face of [48,49,50,51,52,53,62,63,64,65])tuckedMask[face+offset]=1;
  const rotate=([x,y,z])=>[z,-x,-y],offset=[2.3,-1.7,4.1],positions=new Float32Array(data.positions.length);
  for(let i=0;i<positions.length;i+=3){const p=rotate(data.positions.subarray(i,i+3));for(let axis=0;axis<3;axis++)positions[i+axis]=p[axis]+offset[axis];}
  for(const piece of ['camiseta','camisa','regata']){
    const original=fittedTopSurface(data,piece,undefined,{tuckedMask}),transformed=fittedTopSurface({positions},piece,undefined,{tuckedMask}),untucked=fittedTopSurface(data,piece);
    assert(original.positions.length<untucked.positions.length,'tucked shirt has no overlapping hip hem');
    for(let face=0;face<246;face++)if(tuckedMask[face])assert.equal(original.bodyMask[face],0,'lower garment owns the covered pelvis');
    assert.equal(transformed.positions.length,original.positions.length);
    for(let i=0;i<original.positions.length;i+=3){const expected=rotate(original.positions.subarray(i,i+3));for(let axis=0;axis<3;axis++)assert(Math.abs(transformed.positions[i+axis]-expected[axis]-offset[axis])<2e-6,`${piece}: local pose binding`);}
  }
});
