import test from 'node:test';
import assert from 'node:assert/strict';
import {blockLetterGlyph,blockLetterProfile,blockLetterVolume} from '../js/city_graffiti_block_letters.js';
import {layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';

test('block hands have a complete original repertoire with closed faces and explicit eyes',()=>{
 const families=new Set();
 for(let seed=0;seed<12;seed++){
  families.add(blockLetterProfile(seed).familyName);
  for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'){
   const g=blockLetterGlyph(char,seed);assert(g?.face&&g.width>0);
   assert(g.paths.every(p=>p.startsWith('M')&&p.endsWith(' Z')));
   if('ABDOPQR04689&'.includes(char))assert(g.paths.length>=2,`${char} needs an actual counter`);
   assert(g.paths.flatMap(p=>p.match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)/g)).map(Number).every(Number.isFinite));
  }
 }
 assert.equal(families.size,2);assert.equal(blockLetterGlyph('漢'),null);
});

test('volume constructs a common projection with side planes and inner counter walls before fitting',()=>{
 for(const writerSeed of [0,1,2,3]){
  const plan=layoutGraffitiLettering('BLOCO 3D',{style:'3d',writerSeed,width:768,height:256});
  const depth=plan.writer.depth,requested=blockLetterProfile(writerSeed,true).depth;
  assert(Math.hypot(depth.x,depth.y)>0&&Math.hypot(depth.x,depth.y)<=Math.hypot(requested.x,requested.y));
  assert(Math.abs(depth.x*requested.y-depth.y*requested.x)<1e-10,'fitting keeps the writer projection direction');
  for(const glyph of plan.glyphs.filter(g=>g.facePathCount)){
   assert(glyph.facets.length>0&&glyph.backPaths.length===glyph.facePathCount);
   for(const f of glyph.facets){
    const a=f.path[0],b=f.path[1],back=f.path[2];
    assert(Math.abs((back.x-b.x)/plan.fontSize-depth.x)<1e-8);
    assert(Math.abs((back.y-b.y)/plan.fontSize-depth.y)<1e-8);
    assert(f.path.every(p=>p.x>=plan.bounds.minX&&p.x<=plan.bounds.maxX&&p.y>=plan.bounds.minY&&p.y<=plan.bounds.maxY));
    assert(f.tone>0&&f.tone<1);
   }
   if(glyph.facePathCount>1)assert(glyph.facets.some(f=>f.inner),'an eye needs internal planes as well as exterior sides');
  }
  const flat=layoutGraffitiLettering('BLOCO 3D',{style:'block',writerSeed,width:768,height:256});
  assert(flat.glyphs.every(g=>!g.facets?.length));
  const frontYs=plan.glyphs.flatMap(g=>g.paths.flatMap(p=>p.map(c=>c.y)));
  assert(plan.bounds.maxY>Math.max(...frontYs),'fitting must reserve the side planes below the front faces');
 }
});

test('fine counterforms ask the whole inscription for shallower, consistent depth',()=>{
 for(const writerSeed of [0,1,2,3]){
  const options={style:'3d',writerSeed,width:768,height:256};
  const open=layoutGraffitiLettering('LUX',{...options}),fine=layoutGraffitiLettering('LUX & UNIÃO',options);
  assert(Math.hypot(fine.writer.depth.x,fine.writer.depth.y)<Math.hypot(open.writer.depth.x,open.writer.depth.y));
  for(const glyph of fine.glyphs.filter(g=>g.facets?.length))for(const facet of glyph.facets){
   assert(Math.abs((facet.path[2].x-facet.path[1].x)/fine.fontSize-fine.writer.depth.x)<1e-8);
   assert(Math.abs((facet.path[2].y-facet.path[1].y)/fine.fontSize-fine.writer.depth.y)<1e-8);
  }
 }
});

test('occluded edge directions do not generate front-facing side planes',()=>{
 const square=[[{op:'M',x:0,y:0},{op:'L',x:1,y:0},{op:'L',x:1,y:1},{op:'L',x:0,y:1},{op:'L',x:0,y:0}]];
 const faces=blockLetterVolume(square,{x:.1,y:.2});
 assert.equal(faces.length,2);
 assert(faces.every(f=>f.path[0].x===1||f.path[0].y===1));
 assert.equal(new Set(faces.map(f=>f.tone)).size,2,'right and lower planes receive distinct light values');
 assert.equal(blockLetterVolume(square,{x:0,y:0}).length,0);
});
