import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGraffitiPaint,GRAFFITI_PALETTES,GRAFFITI_PAINT_TREATMENTS,graffitiFill} from '../js/city_graffiti_paint.js';
import {layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';

test('writer palette survives different words and executions without using global randomness',()=>{
 const random=Math.random;Math.random=()=>assert.fail('paint must use local deterministic choices');
 try{
  const paints=['SUBURBAN','AÇÃO & UNIÃO','SERENO'].map((text,i)=>resolveGraffitiPaint(layoutGraffitiLettering(text,{style:'bomb',writerSeed:42,seed:i*19})));
  assert(paints.every(p=>p.colorful));
  for(const p of paints){assert.equal(p.paletteId,paints[0].paletteId);assert.deepEqual(p.stops,paints[0].stops);}
  assert.deepEqual(resolveGraffitiPaint({style:'bomb',writerSeed:'autor',seed:87}),resolveGraffitiPaint({style:'bomb',writerSeed:'autor',seed:87}));
 }finally{Math.random=random;}
});

test('autonomous paint choices reach every palette and finish across authors and executions',()=>{
 const palettes=new Set(),finishes=new Set();
 for(let writerSeed=0;writerSeed<100;writerSeed++)for(let seed=0;seed<12;seed++){
  const paint=resolveGraffitiPaint({style:'bubble',writerSeed,seed});palettes.add(paint.paletteId);finishes.add(paint.treatment);
  for(const color of [...paint.stops,paint.accent,paint.side])assert.match(color,/^#[0-9a-f]{6}$/i);
 }
 assert.deepEqual([...palettes].sort(),GRAFFITI_PALETTES.map(p=>p.id).sort());
 assert.deepEqual([...finishes].sort(),[...GRAFFITI_PAINT_TREATMENTS].sort());
});

test('one-ink processes and non-paint materials retain the requested pigment',()=>{
 for(const style of ['pixo','tag','stencil'])assert.equal(resolveGraffitiPaint({style,writerSeed:42}).colorful,false);
 for(const style of ['bomb','bubble','block','3d','calligraffiti','throwup']){
  const p=resolveGraffitiPaint({style,writerSeed:42},{paintMode:'mono',inkColor:0x67432f});
  assert.equal(p.colorful,false);assert(p.stops.every(c=>c==='#67432f'));assert.equal(p.treatment,'solid');
 }
 assert.equal(resolveGraffitiPaint({style:'pixo'},{paintMode:'color'}).colorful,true);
 assert.equal(resolveGraffitiPaint({style:'throwup'}).hollow,true);
});

test('colour fields use the full composition coordinates across letters, with a continuous chrome horizon',()=>{
 const plan={style:'3d',writerSeed:42,seed:17,bounds:{minX:101,minY:32,width:780,height:130}},calls=[];
 const ctx={createLinearGradient(...args){calls.push({args,stops:[]});return{addColorStop(t,color){calls.at(-1).stops.push([t,color]);}};}};
 const paint=resolveGraffitiPaint(plan,{paintTreatment:'chrome',paintPalette:'maré',outlineColor:'#371a29'});
 graffitiFill(ctx,plan,paint);
 assert.deepEqual(calls[0].args,[101,32,101,162]);assert.equal(paint.outline,'#371a29');
 const horizon=calls[0].stops.filter(([t])=>t>=.49&&t<=.51);assert.equal(horizon.length,2);assert.notEqual(horizon[0][1],horizon[1][1]);
 assert.equal(graffitiFill({},plan,resolveGraffitiPaint(plan,{paintMode:'mono',color:'rebeccapurple'})),'rebeccapurple');
});
