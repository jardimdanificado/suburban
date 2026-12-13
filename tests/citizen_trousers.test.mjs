import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {CITIZEN_MODEL_FRAMES,parseCitizenOBJ} from '../js/city_citizen_models.js';
import {createPoseWeightMorph,createCarryWeightMorph,fitCarryPose} from '../js/city_citizen_weight_morph.js';
import {fittedTrouserSurface,TROUSER_PIECES} from '../js/city_citizen_trousers.js';

const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pointKey=point=>Array.from(point,v=>Math.round(v*1e7)).join(',');
const fixtures=Promise.all(Object.entries(CITIZEN_MODEL_FRAMES).flatMap(([clip,frames])=>frames.map(async frame=>({
  key:`${clip}:${frame}`,clip,data:parseCitizenOBJ(await fs.readFile(new URL(`../data/animals/humano/${clip}/${frame}.obj`,import.meta.url),'utf8'))
})))).then(entries=>{
  const idle=entries.find(entry=>entry.key==='idle:0').data.bounds;
  const origin=[(idle.min[0]+idle.max[0])/2,Math.min(...entries.map(entry=>entry.data.bounds.min[1])),(idle.min[2]+idle.max[2])/2],scale=1.05/(idle.max[1]-idle.min[1]);
  for(const {data,clip} of entries){
    for(let i=0;i<data.positions.length;i++)data.positions[i]=(data.positions[i]-origin[i%3])*scale;
    if(clip==='carregar'||clip==='carregar_parado')fitCarryPose(data);
  }
  return entries.map(entry=>{
    const morph=entry.clip==='carregar'||entry.clip==='carregar_parado'?createCarryWeightMorph(entry.data):createPoseWeightMorph(entry.data);
    return {...entry,morph,surfaces:[...TROUSER_PIECES].map(piece=>({piece,surface:fittedTrouserSurface(entry.data,piece,morph)}))};
  });
});

test('trousers form a connected cloth surface with two open legs and a waist across all animation frames',async()=>{
  let count;
  for(const {key,surfaces} of await fixtures)for(const {piece,surface} of surfaces){
    count??=surface.positions.length;assert.equal(surface.positions.length,count,`${key} ${piece}: stable pose topology`);
    const edges=new Map(),neighbors=new Map();
    for(let i=0;i<surface.positions.length;i+=9){
      const ids=[0,3,6].map(c=>pointKey(surface.positions.subarray(i+c,i+c+3)));
      for(let j=0;j<3;j++){
        const a=ids[j],b=ids[(j+1)%3],id=[a,b].sort().join('|'),edge=edges.get(id)||{count:0,balance:0};
        edge.count++;edge.balance+=a<b?1:-1;edges.set(id,edge);
        if(!neighbors.has(a))neighbors.set(a,new Set());if(!neighbors.has(b))neighbors.set(b,new Set());
        neighbors.get(a).add(b);neighbors.get(b).add(a);
      }
    }
    const visited=new Set(),queue=[neighbors.keys().next().value];
    for(let i=0;i<queue.length;i++){const id=queue[i];if(visited.has(id))continue;visited.add(id);for(const next of neighbors.get(id))if(!visited.has(next))queue.push(next);}
    assert.equal(visited.size,neighbors.size,`${key} ${piece}: connected crotch and legs`);
    const boundary=new Map();
    for(const [id,edge] of edges){
      assert(edge.count<=2,`${key} ${piece}: overlapping cloth panel`);
      if(edge.count===2)assert.equal(edge.balance,0,`${key} ${piece}: consistent panel winding`);
      if(edge.count===1){const [a,b]=id.split('|');for(const [v,n] of [[a,b],[b,a]]){if(!boundary.has(v))boundary.set(v,new Set());boundary.get(v).add(n);}}
    }
    assert([...boundary.values()].every(set=>set.size===2),`${key} ${piece}: finished opening loops`);
    const remaining=new Set(boundary.keys());let loops=0;
    while(remaining.size){loops++;const queue=[remaining.values().next().value];for(let i=0;i<queue.length;i++){const id=queue[i];if(!remaining.delete(id))continue;for(const next of boundary.get(id))if(remaining.has(next))queue.push(next);}}
    assert.equal(loops,3,`${key} ${piece}: one waistband and two uncapped hems`);
    for(const face of [1,48,54,124,171,177])assert.equal(surface.bodyMask[face],1,`${key}: pelvis and legs covered`);
    for(const face of [0,9,13,82,123,132,136,205])assert.equal(surface.bodyMask[face],0,`${key}: upper body, hands and feet exposed`);
  }
});

test('trouser panels retain volume and exact GPU normals in every pose and body weight',async()=>{
  for(const {key,surfaces} of await fixtures)for(const {piece,surface} of surfaces){
    const {positions:p,morphDeltas:d,normals:n,normalLinear:linear,normalQuadratic:quadratic}=surface;
    for(const array of [p,d,n,linear,quadratic]){assert.equal(array.length,p.length);assert(array.every(Number.isFinite));}
    for(const fat of [-.42,0,.7,1.8])for(let i=0;i<p.length;i+=9){
      const points=[0,3,6].map(c=>[0,1,2].map(a=>p[i+c+a]+fat*d[i+c+a]));
      const actual=cross(sub(points[1],points[0]),sub(points[2],points[0])),area=Math.hypot(...actual);
      const shader=[0,1,2].map(a=>n[i+a]+fat*linear[i+a]+fat*fat*quadratic[i+a]),normalLength=Math.hypot(...shader);
      assert(area>1e-10,`${key} ${piece} fat=${fat}: noncollapsed cloth panel ${i/9}`);
      assert(normalLength>1e-8);assert(dot(actual,shader)/(area*normalLength)>.9999,`${key} ${piece}: deformed lighting follows panel`);
    }
  }
});

test('trousers visibly clear the posed ankles and keep their own silhouette at every body weight',async()=>{
  for(const {key,data,morph,surfaces} of await fixtures)for(const {piece,surface} of surfaces){
    const bodyPoints=new Map();
    for(let i=0;i<data.positions.length;i+=3){const p=Array.from(data.positions.subarray(i,i+3));bodyPoints.set(pointKey(p),{p,d:morph(p)});}
    // Every hem rim joins an inner anatomical point to the free cloth shell.
    // This checks a meaningful visible gap rather than asserting a generator constant.
    for(const fat of [-.42,0,1.8]){
      let hemGap=0;
      for(let i=surface.shellTriangleCount*9;i<surface.positions.length;i+=27){
        const outer=[0,1,2].map(a=>surface.positions[i+a]+fat*surface.morphDeltas[i+a]);
        const inner=[0,1,2].map(a=>surface.positions[i+3+a]+fat*surface.morphDeltas[i+3+a]);
        const anchor=bodyPoints.get(pointKey(surface.positions.subarray(i+3,i+6)));
        assert(anchor,`${key} ${piece}: opening stays attached to the body`);
        const expected=anchor.p.map((v,a)=>v+fat*anchor.d[a]);
        assert(Math.hypot(...sub(inner,expected))<1e-6,`${key} ${piece}: opening tracks the body weight`);
        const gap=Math.hypot(...sub(outer,inner));assert(gap>.003,`${key} ${piece}: independent cloth seam`);
        hemGap=Math.max(hemGap,gap);
      }
      assert(hemGap>.012,`${key} ${piece} fat=${fat}: cloth has independent visible ease`);
    }
  }
});

test('trouser fitting follows a rotated and translated seated body',async()=>{
  const {data,morph}=(await fixtures).find(entry=>entry.key==='sentado_no_banco:0');
  const rotate=([x,y,z])=>[z,-x,-y],offset=[2.3,-1.7,4.1],positions=new Float32Array(data.positions.length),deltas=new Map();
  for(let i=0;i<positions.length;i+=3){
    const original=Array.from(data.positions.subarray(i,i+3)),p=rotate(original);
    for(let axis=0;axis<3;axis++)positions[i+axis]=p[axis]+offset[axis];
    deltas.set(Array.from(positions.subarray(i,i+3)).join(','),rotate(morph(original)));
  }
  for(const piece of TROUSER_PIECES){
    const original=fittedTrouserSurface(data,piece,morph),transformed=fittedTrouserSurface({positions},piece,p=>deltas.get(p.join(',')));
    assert.equal(transformed.positions.length,original.positions.length);
    for(let i=0;i<original.positions.length;i+=3){
      const expected=rotate(original.positions.subarray(i,i+3)),delta=rotate(original.morphDeltas.subarray(i,i+3));
      for(let axis=0;axis<3;axis++){assert(Math.abs(transformed.positions[i+axis]-expected[axis]-offset[axis])<3e-6);assert(Math.abs(transformed.morphDeltas[i+axis]-delta[axis])<3e-6);}
    }
  }
});
