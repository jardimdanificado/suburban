import test from 'node:test';
import assert from 'node:assert/strict';
import {drawGraffitiMaterial,graffitiMaterialMetrics,graffitiMaterialEnvelope} from '../js/city_graffiti_material.js';
import {GRAFFITI_PAINT_TREATMENTS} from '../js/city_graffiti_paint.js';

function context(){
 const ctx={canvas:{width:240,height:90},globalAlpha:.61,globalCompositeOperation:'source-over',lineWidth:1,records:[],stack:[],path:[]};
 ctx.save=()=>ctx.stack.push({globalAlpha:ctx.globalAlpha,globalCompositeOperation:ctx.globalCompositeOperation,lineWidth:ctx.lineWidth,lineJoin:ctx.lineJoin,lineCap:ctx.lineCap,fillStyle:ctx.fillStyle,strokeStyle:ctx.strokeStyle});
 ctx.restore=()=>Object.assign(ctx,ctx.stack.pop());
 ctx.beginPath=()=>{ctx.path=[];};
 for(const op of ['moveTo','lineTo','quadraticCurveTo','bezierCurveTo','arc','closePath'])ctx[op]=(...args)=>{assert(args.every(Number.isFinite));ctx.path.push({op,args});};
 for(const op of ['fill','stroke','fillRect','clearRect','drawImage'])ctx[op]=(...args)=>ctx.records.push({op,args:args.map(a=>typeof a==='object'?'canvas':a),path:structuredClone(ctx.path),alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation,width:ctx.lineWidth,color:ctx.fillStyle});
 ctx.clip=ctx.fillText=()=>assert.fail('material does not use text or crop paint');
 return ctx;
}
function plan(tool='spray',style='pixo'){
 const path=[{op:'M',x:30,y:40},{op:'L',x:200,y:40}];
 const glyph={kind:'letter',paths:[path],pathWeights:[1],facePathCount:0,bounds:{minX:20,minY:30,maxX:210,maxY:50,width:190,height:20}};
 return{style,tool,seed:17,fontSize:100,strokeWidth:20,outlineWidth:0,material:{filled:false},lines:[{glyphs:[glyph],connectors:[]}]};
}
function allPoints(ctx){
 return ctx.records.flatMap(record=>record.path.flatMap(c=>{
  if(c.op==='moveTo'||c.op==='lineTo')return[{x:c.args[0],y:c.args[1]}];
  if(c.op==='arc'){const[x,y,r]=c.args;return[{x:x-r,y:y-r},{x:x+r,y:y+r}];}
  return[];
 }));
}

test('material execution is deterministic, retains paths and does not consume global random state',()=>{
 const p=plan(),original=structuredClone(p),a=context(),b=context(),random=Math.random;
 Math.random=()=>assert.fail('paint needs a local seed');
 try{assert.equal(drawGraffitiMaterial(a,p),p);drawGraffitiMaterial(b,p);}finally{Math.random=random;}
 assert.deepEqual(a.records,b.records);assert.deepEqual(p,original);
 const c=context();drawGraffitiMaterial(c,{...p,seed:88});assert.notDeepEqual(a.records,c.records,'a new execution should change deposition');
});

test('both tools stay within their declared maximum instrument envelope',()=>{
 for(const tool of ['spray','roller']){
  const p=plan(tool),ctx=context(),{radius}=graffitiMaterialEnvelope(p);drawGraffitiMaterial(ctx,p);
  for(const point of allPoints(ctx)){
   assert.ok(point.x>=30-radius-1e-8&&point.x<=200+radius+1e-8,`${tool}: horizontal paint extent`);
   assert.ok(point.y>=40-radius-1e-8&&point.y<=40+radius+1e-8,`${tool}: vertical paint extent`);
  }
 }
 assert.ok(graffitiMaterialMetrics('pixo','roller').stroke>graffitiMaterialMetrics('pixo','spray').stroke*1.5);
 assert.equal(graffitiMaterialMetrics('pixo','rolo').stroke,graffitiMaterialMetrics('pixo','roller').stroke);
});

test('ink profiles can reduce contact without moving any source path',()=>{
 const full=plan(),dry=structuredClone(full);dry.lines[0].glyphs[0].widthProfile=[.35,.45,.35];
 const a=context(),b=context();drawGraffitiMaterial(a,full);drawGraffitiMaterial(b,dry);
 const spread=ctx=>Math.max(...allPoints(ctx).map(p=>Math.abs(p.y-40)));
 assert.ok(spread(b)<spread(a)*.6);assert.deepEqual(full.lines[0].glyphs[0].paths,dry.lines[0].glyphs[0].paths);
});

test('a tag taper remains finite when final arc-length division rounds above one',()=>{
 const p=plan('spray','tag'),ctx=context();
 p.lines[0].glyphs[0].paths[0][0].x=0;p.lines[0].glyphs[0].paths[0][1].x=30.001999933337775;
 drawGraffitiMaterial(ctx,p);
 assert.ok(ctx.records.length>0);
});

test('painting respects caller alpha, restores state and keeps filled counters evenodd',()=>{
 const ctx=context(),p=plan('spray','bomb'),before={alpha:ctx.globalAlpha,lineWidth:ctx.lineWidth,composite:ctx.globalCompositeOperation};
 p.outlineWidth=3;p.material={filled:true,shadowX:2.8,shadowY:3.7};p.lines[0].glyphs[0].facePathCount=1;
 drawGraffitiMaterial(ctx,p,{opacity:.4,color:0xaabbcc});
 assert.ok(ctx.records.filter(r=>r.op==='fill').every(r=>r.args[0]==='evenodd'));
 assert.ok(ctx.records.every(r=>r.alpha<=before.alpha*.4+1e-9));
 assert.equal(ctx.globalAlpha,before.alpha);assert.equal(ctx.lineWidth,before.lineWidth);assert.equal(ctx.globalCompositeOperation,before.composite);
});

test('small counters reduce their own lining and keep the shadow opening over the original eye',()=>{
 const p=plan('spray','bomb'),ctx=context(),rectangle=(x,y,w,h)=>[
  {op:'M',x,y},{op:'L',x:x+w,y},{op:'L',x:x+w,y:y+h},{op:'L',x,y:y+h},{op:'L',x,y},
 ];
 p.outlineWidth=3;p.material={filled:true,shadowX:2.8,shadowY:3.7};
 p.lines[0].glyphs[0].paths=[rectangle(10,10,70,70),rectangle(40,40,4,5)];p.lines[0].glyphs[0].facePathCount=2;
 const original=structuredClone(p);drawGraffitiMaterial(ctx,p);
 const shadow=ctx.records.find(r=>r.op==='fill'),starts=shadow.path.filter(c=>c.op==='moveTo').map(c=>c.args);
 assert.deepEqual(starts,[[12.8,13.7],[40,40]],'cast shadow should move outside while a tiny eye remains registered to its original hole');
 assert.ok(ctx.records.some(r=>r.op==='stroke'&&Math.abs(r.width-.96)<1e-8),'a four-pixel eye needs a thinner ring than the six-pixel external outline');
 assert.deepEqual(p,original,'small-scale paint treatment must not enlarge or redraw the counter geometry');
});

test('particle and sampling budgets remain bounded for an exceptionally long path',()=>{
 const p=plan(),ctx=context();p.lines[0].glyphs[0].paths[0][1].x=1e7;drawGraffitiMaterial(ctx,p);
 assert.ok(ctx.records.length<270,'spray edge deposition has a fixed per-path ceiling');
 assert.ok(ctx.records.every(r=>r.path.length<1320),'curve and ribbon sampling has a fixed per-path ceiling');
});

test('a long thin triangular eye uses its internal clearance and remains reserved in the cast shadow',()=>{
 for(const scale of [1,3]){
  const p=plan('spray','bomb'),ctx=context(),map=points=>points.map(([x,y],i)=>({op:i?'L':'M',x:x*scale,y:y*scale}));
  p.fontSize=100*scale;p.strokeWidth=20*scale;p.outlineWidth=3*scale;
  p.material={filled:true,shadowX:2.8*scale,shadowY:3.7*scale};
  const outer=map([[10,10],[85,10],[85,85],[10,85],[10,10]]),eye=map([[40,20],[54,50],[52,50],[40,20]]);
  Object.assign(p.lines[0].glyphs[0],{paths:[outer,eye],facePathCount:2});
  drawGraffitiMaterial(ctx,p,{paintMode:'mono'});
  const shadow=ctx.records.find(r=>r.op==='fill');
  assert.deepEqual(shadow.path.filter(c=>c.op==='moveTo').at(-1).args,[40*scale,20*scale],'shadow keeps the original opening registered');
  const rings=ctx.records.filter(r=>r.op==='stroke'&&r.path[0].args[0]===40*scale);
  const inradius=60/(Math.hypot(14,30)+2+Math.hypot(12,30))*scale;
  assert(rings.length&&rings.every(r=>r.width/2<inradius*.5),'a diagonal negative needs a narrower lining than its bounding box suggests');
 }
});

test('dry contact removes only the new temporary ink, preserving the wall and caller alpha',async()=>{
 const {drawGraffitiMaterial:drawIsolated}=await import('../js/city_graffiti_material.js?isolated-scratch-test');
 const wall=context(),layer=context();layer.canvas.getContext=()=>layer;
 wall.canvas.ownerDocument={createElement:()=>layer.canvas};
 drawIsolated(wall,plan('roller'),{opacity:.4});
 assert.ok(layer.records.some(r=>r.composite==='destination-out'),'the temporary pigment must have real coverage defects');
 assert.ok(wall.records.every(r=>r.composite==='source-over'),'old wall pixels must never be erased');
 assert.equal(wall.records.filter(r=>r.op==='drawImage').length,1);
 assert.equal(wall.records.at(-1).alpha,.61*.4);assert.equal(wall.globalAlpha,.61);
});

test('temporary pigment receives the caller transform and is composited once in bitmap coordinates',async()=>{
 const {drawGraffitiMaterial:drawIsolated}=await import('../js/city_graffiti_material.js?isolated-transform-test');
 const identity={a:1,b:0,c:0,d:1,e:0,f:0},wall=context(),paint=context(),mask=context();
 for(const ctx of [wall,paint,mask]){
  let matrix={...identity};const matrices=[],save=ctx.save,restore=ctx.restore;
  ctx.getTransform=()=>({...matrix});
  ctx.setTransform=(...args)=>{matrix=typeof args[0]==='object'?{...args[0]}:Object.fromEntries(['a','b','c','d','e','f'].map((k,i)=>[k,args[i]]));};
  ctx.save=()=>{matrices.push({...matrix});save();};ctx.restore=()=>{restore();matrix=matrices.pop();};
  for(const op of ['fill','stroke','drawImage']){const record=ctx[op];ctx[op]=(...args)=>{record(...args);ctx.records.at(-1).transform={...matrix};};}
  ctx.canvas.getContext=()=>ctx;
 }
 let created=0;wall.canvas.ownerDocument={createElement:()=>[paint,mask][Math.min(created++,1)].canvas};
 const p=plan('roller','bomb'),glyph=p.lines[0].glyphs[0];p.outlineWidth=3;p.material.filled=true;glyph.facePathCount=1;
 glyph.details=[{path:[{op:'M',x:30,y:40},{op:'L',x:200,y:40}],weight:.17,role:'crease'}];
 // Translation, nonuniform scale and rotation/shear must all reach the new
 // pigment and its cropped face-detail mask; none may be applied a second time.
 for(const matrix of [{a:1,b:0,c:0,d:1,e:-1000,f:-500},{a:2,b:0,c:0,d:.5,e:7,f:11},{a:.8,b:.6,c:-.6,d:.8,e:80,f:-20}]){
  wall.records=[];paint.records=[];mask.records=[];wall.setTransform(matrix);
  drawIsolated(wall,p,{opacity:.4});
  assert.ok(paint.records.some(r=>r.op==='fill'));
  assert.ok(paint.records.filter(r=>['fill','stroke','drawImage'].includes(r.op)).every(r=>JSON.stringify(r.transform)===JSON.stringify(matrix)));
  assert.ok(mask.records.filter(r=>['fill','stroke'].includes(r.op)).every(r=>JSON.stringify(r.transform)===JSON.stringify(identity)));
  const composites=wall.records.filter(r=>r.op==='drawImage');assert.equal(composites.length,1);
  assert.deepEqual(composites[0].transform,identity);assert.equal(composites[0].alpha,.61*.4);
  assert.deepEqual(wall.getTransform(),matrix);assert.equal(wall.globalAlpha,.61);
  assert.ok(wall.records.every(r=>r.composite==='source-over'));
 }
});

test('flourishes receive paint and face details are masked by the exact evenodd silhouette',async()=>{
 const {drawGraffitiMaterial:drawIsolated}=await import('../js/city_graffiti_material.js?isolated-detail-test');
 const wall=context(),paint=context(),mask=context(),document={createElement:()=>[paint,mask].shift()?.canvas};
 let created=0;document.createElement=()=>[paint,mask][Math.min(created++,1)].canvas;
 for(const ctx of [wall,paint,mask]){ctx.canvas.ownerDocument=document;ctx.canvas.getContext=()=>ctx;}
 const p=plan('spray','bomb'),glyph=p.lines[0].glyphs[0];p.outlineWidth=3;p.material.filled=true;glyph.facePathCount=1;
 glyph.details=[{path:[{op:'M',x:30,y:40},{op:'L',x:200,y:40}],weight:.17,role:'crease'}];
 p.lines[0].flourishes=[{path:[{op:'M',x:40,y:70},{op:'Q',x1:100,y1:85,x:190,y:70}],weight:.55,widthProfile:[.4,1,.35]}];
 drawIsolated(wall,p);
 assert.ok(mask.records.some(r=>r.op==='stroke'&&Math.abs(r.width-p.strokeWidth*.17)<1e-9));
 assert.ok(mask.records.some(r=>r.op==='fill'&&r.composite==='destination-in'&&r.args[0]==='evenodd'));
 assert.ok(paint.records.some(r=>r.op==='drawImage'),'the contained crease should reach the new pigment layer');
 assert.ok(paint.records.some(r=>r.op==='fill'&&r.path.some(c=>c.args[1]>60)),'line flourish should receive material');
 assert.ok(wall.records.every(r=>r.composite==='source-over'));
});

test('colorful murals keep a dark outer contour without a light keyline cutout fringe',()=>{
 for(const style of ['bomb','bubble','3d','throwup']){
  const p=plan('spray',style),ctx=context(),glyph=p.lines[0].glyphs[0];
  p.outlineWidth=3;p.material={filled:style!=='throwup',shadowX:2.8,shadowY:3.7};glyph.facePathCount=1;
  drawGraffitiMaterial(ctx,p,{outlineColor:'#181623',paintPalette:'barro',color:0xc96638});
  const strokes=ctx.records.filter(r=>r.op==='stroke');
  const outerRim=strokes.find(r=>r.width>p.outlineWidth*3&&r.color!=='#181623'&&r.color!=='#241b3e');
  assert.equal(outerRim,undefined,`${style} must not paint a bright keyline border outside the dark outline`);
 }
});

test('ordinary wall paint has no white edge glint while chrome retains reflected light',async()=>{
 const {drawGraffitiMaterial:drawIsolated}=await import('../js/city_graffiti_material.js?matte-edge-test');
 const wall=context(),paint=context(),mask=context();let created=0;
 const document={createElement:()=>[paint,mask][Math.min(created++,1)].canvas};
 for(const ctx of [wall,paint,mask]){
  ctx.canvas.ownerDocument=document;ctx.canvas.getContext=()=>ctx;
  ctx.translate=()=>{};ctx.createLinearGradient=()=>({addColorStop(){}});
  const stroke=ctx.stroke;ctx.stroke=(...args)=>{stroke(...args);ctx.records.at(-1).color=ctx.strokeStyle;};
 }
 for(const style of ['bomb','bubble','block','3d'])for(const paintTreatment of GRAFFITI_PAINT_TREATMENTS){
  wall.records=[];paint.records=[];mask.records=[];
  const p=plan('spray',style),glyph=p.lines[0].glyphs[0];
  p.outlineWidth=3;p.material.filled=true;p.bounds={...glyph.bounds};glyph.facePathCount=1;
  glyph.paths=[[{op:'M',x:30,y:30},{op:'L',x:200,y:30},{op:'L',x:200,y:50},{op:'L',x:30,y:50},{op:'L',x:30,y:30}]];
  drawIsolated(wall,p,{paintTreatment,paintPalette:'violeta'});
  const glints=mask.records.filter(r=>r.op==='stroke'&&r.color==='#fff8e0');
  assert.equal(glints.length>0,paintTreatment==='chrome',style+' · '+paintTreatment);
  assert.ok(mask.records.some(r=>r.op==='fill'&&r.composite==='destination-in'),'fill patterns remain inside the letters');
  assert.ok(wall.records.every(r=>r.composite==='source-over'),'the wall stays intact');
 }
});
