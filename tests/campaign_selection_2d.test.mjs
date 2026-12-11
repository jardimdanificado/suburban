import test from 'node:test';
import assert from 'node:assert/strict';
import {Tactical2DRenderer} from '../js/tactical_2d_renderer.js';

function fixture(){
  const fills=[],strokes=[],ctx={save(){},restore(){},setTransform(){},drawImage(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},
    fillRect(x,y,w,h){fills.push({x,y,w,h,color:this.fillStyle});},
    strokeRect(x,y,w,h){strokes.push({x,y,w,h,color:this.strokeStyle});}};
  const renderer=Object.assign(Object.create(Tactical2DRenderer.prototype),{cssWidth:800,cssHeight:600,camX:10,camY:10,zoom:2,dpr:1,ctx,
    domElement:{getBoundingClientRect:()=>({left:40,top:30,width:800,height:600})},_ensureTerrainCanvas:()=>({})});
  const building={id:1,type:'residential',entity:{id:1,x:10,y:10,properties:{name:'Imóvel'}},width:6,depth:6};building.entity.properties.cityBuilding=building;
  const city={buildings:[building],citizens:[],hour:12};renderer.cityDevelopment={city};
  const world={width:32,height:32};
  const decoration=(kind,id=2)=>{
    const d={id,kind,candidateName:'Candidata preservada',candidateNumber:42,flag:{background:'#113399',foreground:'#eeeeaa'}};
    d.entity={id,x:11,y:11,properties:{campaignDecoration:d,render:{size:1}}};return d;
  };
  const click=(x,y,entities)=>renderer.selectAt(x+40,y+30,entities,world);
  return {renderer,building,decoration,city,world,fills,strokes,click};
}

for(const kind of ['banner','poster','flag','window_flag','roof_flag'])test(`2D ${kind} selects its visible panel over the building, with no ground proxy`,()=>{
  const f=fixture(),d=f.decoration(kind),entities=[f.building.entity,d.entity];
  f.renderer.render(f.world,entities);
  const panel=f.fills.find(r=>r.color===d.flag.background);
  assert(panel,`${kind} must have a visible map panel`);
  assert.equal(f.click(panel.x+panel.w*.9,panel.y+panel.h*.2,entities),d.entity.id);
  f.renderer.render(f.world,entities);
  assert(f.strokes.some(r=>r.color==='#ffe56b'&&r.x<=panel.x&&r.y<=panel.y&&r.x+r.w>=panel.x+panel.w),'the selected panel must be outlined');
  assert.equal(f.click(panel.x+panel.w+5,panel.y+panel.h/2,entities),f.building.id,'outside the panel the building is still accessible');
  const anchor=f.renderer.projectWorldToScreen(d.entity.x,d.entity.y);
  assert.equal(f.click(anchor.x,anchor.y+7,entities),f.building.id,'there must be no invisible generic entity radius below the panel');
  d.entity.destroyed=true;
  assert.equal(f.click(panel.x+panel.w/2,panel.y+panel.h/2,entities),f.building.id,'removed panels cannot be selected');
});

test('2D campaign painting selects the colored building edge and preserves the building center',()=>{
  const f=fixture(),d=f.decoration('paint');f.building.campaignPaint=d;d.buildingId=f.building.id;d.color='#113399';
  const entities=[f.building.entity,d.entity];f.renderer.render(f.world,entities);
  const painted=f.fills.find(r=>r.color===d.color);
  assert(painted,'the painted building must use its installed campaign color');
  assert.equal(f.click(painted.x+1,painted.y+painted.h/2,entities),d.entity.id);
  assert.equal(f.click(painted.x+painted.w/2,painted.y+painted.h/2,entities),f.building.id);
  f.building.campaignPaint=null;
  assert.equal(f.click(painted.x+1,painted.y+painted.h/2,entities),f.building.id,'an old paint entity cannot replace the current facade');
});

test('overlapping campaign panels select the last visible piece and remain independent of nearby citizens',()=>{
  const f=fixture(),first=f.decoration('banner',2),last=f.decoration('banner',3),citizen={id:4,x:11,y:11,properties:{citizen:{}}},entities=[f.building.entity,first.entity,last.entity,citizen];
  f.renderer.render(f.world,entities);
  const panel=f.fills.find(r=>r.color===last.flag.background);
  assert(panel);
  assert.equal(f.click(panel.x+3,panel.y+3,entities),last.entity.id);
  last.entity.destroyed=true;
  assert.equal(f.click(panel.x+3,panel.y+3,entities),first.entity.id);
});

test('a campaign panel crossing the viewport edge remains drawn wherever it can be clicked at minimum zoom',()=>{
  const f=fixture(),d=f.decoration('banner');
  f.world.width=f.world.height=1024;f.renderer.setCamera(300+1/9+.0001,300,.2);
  d.entity.x=186.9;d.entity.y=300;
  f.renderer.render(f.world,[d.entity]);
  const panel=f.fills.find(r=>r.color===d.flag.background);
  assert(panel,'the visible sliver must not be culled by the offscreen anchor');
  assert(panel.x<0&&panel.x+panel.w>1);
  assert.equal(f.click(1,panel.y+panel.h/2,[d.entity]),d.entity.id);
});
