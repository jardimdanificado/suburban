import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {grassRoots,grassRootSteps} from '../js/volumetric_grass.js';

const tile=(x,z,s=1)=>[x,x*.01,z,x,x*.01,z+s,x+s,(x+s)*.01,z+s,x,x*.01,z,x+s,(x+s)*.01,z+s,x+s,(x+s)*.01,z];

test('local grazing candidates preserve the full-circle geometry at close and overview densities',()=>{
  const positions=Float32Array.from([...tile(-1.0000001,-2.0000001),...tile(0,0,16),...tile(32,32),...tile(64,64,.0001)]);
  const colors=Float32Array.from(positions,(_,i)=>.5+i%5*.01);
  const circles=[{x:.5,z:.5,r2:.3},{x:8,z:7,r2:3},{x:32.05,z:32.05,r2:.1},...Array.from({length:66},(_,i)=>({x:100+i,z:-100-i,r2:.1444}))];
  // Recorded from the original implementation that tested every global circle.
  const expected=[
    [1,248,'1797346b0e8dc6bcca34c4743687154c381efb6d6aa0bc4999f98178d1a5b9e9'],
    [4,3957,'da988d77d453a43c62d2f7f23633940066991f6eb2d1baf74e35272d4c812251'],
    [10,24756,'623e299c6ea4b32d88d8a44c57b4661842d11e4f4dff9844a8f7d5f00e0191f1'],
    [24,142595,'6c2b50c593e8a4aa7f3135f4aa23afddffbc2709ef279885c0a854c4f60f4d18'],
  ];
  for(const [axis,count,fingerprint] of expected){
    const data=grassRoots(positions,colors,new Set(['-2,-3']),{bladesPerAxis:axis,excludedCircles:circles}),hash=createHash('sha256');
    for(const key of ['roots','shapes','shades'])hash.update(Buffer.from(data[key].buffer));
    assert.equal(data.roots.length/3,count);assert.equal(hash.digest('hex'),fingerprint);
  }
});

test('non-finite grazing circles retain the original numeric comparison behavior',()=>{
  const positions=tile(0,0),all=grassRoots(positions);
  for(const circle of [{x:NaN,z:0,r2:1},{x:0,z:Infinity,r2:1},{x:0,z:0,r2:NaN},{x:0,z:0,r2:-1}]){
    assert.deepEqual(grassRoots(positions,null,new Set(),{excludedCircles:[circle]}),all);
  }
  assert.equal(grassRoots(positions,null,new Set(),{excludedCircles:[{x:Infinity,z:0,r2:Infinity}]}).roots.length,0);
});

test('incremental generation sees circle changes between triangle steps',()=>{
  const positions=[...tile(0,0),...tile(10,10)],circles=[{x:100,z:100,r2:.1}];
  const steps=grassRootSteps(positions,null,new Set(),{excludedCircles:circles});
  assert.equal(steps.next().done,false);
  circles[0].x=10.5;circles[0].z=10.5;
  circles.push({x:10,z:10,r2:.1});
  let next;do{next=steps.next();}while(!next.done);
  assert.deepEqual(next.value,grassRoots(positions,null,new Set(),{excludedCircles:circles}));
});

test('root callbacks retain their per-candidate circle mutations',()=>{
  const circles=[{x:100,z:100,r2:100}];
  const data=grassRoots(tile(0,0),null,new Set(),{excludedCircles:circles,acceptRoot(){circles[0].x=0;circles[0].z=0;return true;}});
  assert.equal(data.roots.length,0);
});
