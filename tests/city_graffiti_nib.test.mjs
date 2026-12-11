import test from 'node:test';
import assert from 'node:assert/strict';
import {graffitiNibPolygons,drawGraffitiNib} from '../js/city_graffiti_nib.js';

const run=(points,width=20)=>({points:points.map(([x,y])=>({x,y})),widths:points.map(()=>width),width});
const extent=polygons=>{
 const points=polygons.flat(2),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 return{x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
};

test('broad contact makes a hairline along its edge and a full stroke across it without changing pressure',()=>{
 const plan={strokeWidth:20,writer:{nibAngle:0,nibAspect:.07}},horizontal=graffitiNibPolygons([run([[0,0],[60,0]])],plan),vertical=graffitiNibPolygons([run([[0,0],[0,60]])],plan);
 const h=extent(horizontal),v=extent(vertical);
 assert(v.width>19&&h.height<1.5);
 assert(v.width/h.height>13,'contrast follows the angle between travel and nib, not a changed isotropic width');
 const rotated=graffitiNibPolygons([run([[0,0],[60,0]])],{...plan,writer:{...plan.writer,nibAngle:Math.PI/2}});
 assert(extent(rotated).height>19,'turning the nib turns the broad contact');
});

test('swept contacts stay inside the declared radius through turns, variable pressure and both nib angles',()=>{
 const points=[[30,40],[53,57],[60,80],[91,62],[130,40]],entry=run(points);entry.widths=[6,14,20,11,4];
 for(const nibAngle of [0,.52,.8,Math.PI/2]){
  const polygons=graffitiNibPolygons([entry],{strokeWidth:20,writer:{nibAngle,nibAspect:.08}});
  for(const p of polygons.flat(2))assert(p.x>=20&&p.x<=140&&p.y>=30&&p.y<=90,'no oriented tip or swept corner exceeds stroke/2');
  assert(polygons.flat(2).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
 }
});

test('one nonzero fill per gesture avoids overlapping sample seams and restores caller state',()=>{
 const ctx={globalAlpha:.43,fillStyle:'#old',records:[],save(){this.old={globalAlpha:this.globalAlpha,fillStyle:this.fillStyle};},restore(){Object.assign(this,this.old);},
  beginPath(){this.path=[];},moveTo(x,y){this.path.push([x,y]);},lineTo(x,y){this.path.push([x,y]);},closePath(){},
  fill(){this.records.push({path:this.path,alpha:this.globalAlpha,color:this.fillStyle});}};
 const entries=[run([[0,0],[1,0],[2,0],[3,0]])],copy=structuredClone(entries),plan={strokeWidth:20,writer:{nibAngle:.5}};
 assert.equal(drawGraffitiNib(ctx,entries,plan,'#abcdef',.3),plan);
 assert.equal(ctx.records.length,1);assert.equal(ctx.records[0].alpha,.3);assert.equal(ctx.records[0].color,'#abcdef');
 assert.equal(ctx.globalAlpha,.43);assert.equal(ctx.fillStyle,'#old');assert.deepEqual(entries,copy);
});
