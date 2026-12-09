import test from 'node:test';
import assert from 'node:assert/strict';
import {interiorLayout,interiorRoute} from '../js/city_interior_layout.js';

const building=()=>({id:'b',entity:{x:10,y:20},width:1,depth:4,floors:3,layoutRevision:1,units:[],circulation:[]});
const from={x:10.125,y:20.125,z:0},to={x:10.625,y:23.625,z:3.6,room:'destination'};

test('immutable route geometry survives FIFO route eviction with independent traveler queues',()=>{
 const b=building(),first=interiorRoute(b,from,to),saved=structuredClone(first),layout=interiorLayout(b),key=layout.walkRoutes.keys().next().value;
 const nodes=[...layout.walkNodes.values()];
 for(const start of nodes.slice(0,8))for(const target of nodes)interiorRoute(b,start,target);
 assert.ok(!layout.walkRoutes.has(key),'the first route was evicted by real searches');
 assert.ok(layout.walkRoutes.size<=512);assert.ok(layout.routes.size<=512);
 const second=interiorRoute(b,from,to);
 assert.deepEqual(second,saved);assert.notEqual(first,second);
 for(let i=0;i<first.length-1;i++)assert.equal(second[i],first[i],'eviction reuses layout geometry');
 assert.notEqual(second.at(-1),first.at(-1));assert.deepEqual(second.at(-1),to);
 assert.ok(second.every(Object.isFrozen));assert.ok(!Object.isFrozen(to));
 first.shift();assert.deepEqual(second,saved);
});

test('ascending and descending routes share frozen stair coordinates in opposite order',()=>{
 const b=building(),up=interiorRoute(b,from,to),down=interiorRoute(b,to,from);
 const isStep=p=>p.z>0&&p.z<3.6&&p.z!==1.8;
 const ascent=up.filter(isStep),descent=down.filter(isStep);
 assert.equal(ascent.length,20);assert.deepEqual(descent,[...ascent].reverse());
 for(let i=0;i<ascent.length;i++)assert.equal(descent[i],ascent.at(-1-i));
 assert.ok(ascent.every(Object.isFrozen));
});

test('layout revisions and moved buildings discard earlier shared route geometry',()=>{
 const b=building(),first=interiorRoute(b,from,to),layout=interiorLayout(b);
 b.layoutRevision++;const second=interiorRoute(b,from,to);
 assert.notEqual(interiorLayout(b),layout);assert.deepEqual(second,first);
 assert.ok(second.every(point=>!first.includes(point)));
 b.entity.x+=2;
 const moved=interiorRoute(b,{...from,x:from.x+2},{...to,x:to.x+2});
 assert.deepEqual(moved,second.map(point=>({...point,x:point.x+2})));
 assert.ok(moved.every(point=>!second.includes(point)));
});
