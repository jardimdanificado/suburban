import test from 'node:test';
import assert from 'node:assert/strict';
import {drawStyledStreetGraffiti,drawArtworkPreview} from '../js/city_renderer_3d.js';
import {graffitiCanvasSize} from '../js/city_graffiti_size.js';
import {VECTOR_GRAFFITI_STYLES,GRAFFITI_STYLES} from '../js/city_graffiti_styles.js';

function context(width=512,height=256){
  const calls={paths:0,pixels:0,fonts:0};
  const ctx={canvas:{width,height},globalAlpha:1,save(){},restore(){},beginPath(){calls.paths++;},
    moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},closePath(){},stroke(){},fill(){},arc(){},
    fillRect(){},clearRect(){},translate(){},rotate(){},scale(){},drawImage(){},
    fillText(){calls.fonts++;},measureText(text){return{width:String(text).length*10};},
    getImageData(){return{data:new Uint8ClampedArray(width*height*4)};},putImageData(){calls.pixels++;}};
  return{ctx,calls};
}
const wall={kind:'street-graffiti',surface:'wall',width:1.72,height:1.64};
const piece=(extra={})=>({id:10,kind:'graffiti',creatorId:42,graffitiStyle:'pixo',message:'AÇÃO NA RUA 2026!',layers:[],support:wall,...extra});

test('the installed street renderer draws every vector repertoire without font paint calls',()=>{
  for(const style of VECTOR_GRAFFITI_STYLES){
    const art=piece({graffitiStyle:style}),{ctx,calls}=context(),plan=drawStyledStreetGraffiti(ctx,art,art,0x983e32);
    assert.equal(plan.style,style);assert.equal(plan.writerSeed,42);
    assert.equal(plan.glyphs.map(g=>g.char).join(''),art.message);
    assert.ok(calls.paths>20);assert.equal(calls.fonts,0);
  }
});

test('repeated inscriptions retain the visible author profile across piece ids and layers',()=>{
  const a=piece({id:10}),b=piece({id:999}),layer={id:2,creatorId:87,graffitiStyle:'pixo',message:a.message};
  const first=drawStyledStreetGraffiti(context().ctx,a,a,0x222128),second=drawStyledStreetGraffiti(context().ctx,b,b,0x222128);
  assert.deepEqual(first.writer,second.writer);
  assert.deepEqual(first.glyphs.map(g=>g.paths),second.glyphs.map(g=>g.paths));
  const overlaid=drawStyledStreetGraffiti(context().ctx,a,layer,0x222128);
  assert.equal(overlaid.writerSeed,87);assert.notDeepEqual(overlaid.writer,first.writer);
});

test('cleaning and footprints are still applied after vector lettering',()=>{
  const art=piece({groundSmudges:[{u:.5,v:.5,dx:1,dz:0,kind:1}]}),{ctx,calls}=context();
  const plan=drawStyledStreetGraffiti(ctx,art,art,0x222128,.4);
  assert.equal(plan.style,'pixo');assert.equal(calls.fonts,0);assert.equal(calls.pixels,2);
});

test('the artwork inspector uses the visible layer and the same vector drawing as the installed wall',()=>{
  const art=piece(),layer={id:2,creatorId:81,graffitiStyle:'tag',message:'MEMÓRIA DA RUA',color:0x4488aa};
  art.layers.push(layer);
  const originalDocument=globalThis.document,size=graffitiCanvasSize(art.support,{preserveAspect:true}),offscreen=context(size.width,size.height),{ctx,calls}=context();
  globalThis.document={createElement:()=>{offscreen.ctx.canvas.getContext=()=>offscreen.ctx;return offscreen.ctx.canvas;}};
  let imageArgs;ctx.drawImage=(...args)=>{imageArgs=args;};
  try{
    const preview=drawArtworkPreview(ctx,art),installed=drawStyledStreetGraffiti(context(size.width,size.height).ctx,art,layer,layer.color);
    assert.equal(calls.fonts,0);assert.ok(offscreen.calls.paths>0);
    assert.equal(preview.text,layer.message);assert.equal(preview.writerSeed,81);
    assert.deepEqual(preview,installed,'inspector must preserve the wall texture layout, including line breaks and bounds');
    const [,sx,sy,sw,sh,x,y,w,h]=imageArgs,b=preview.bounds;
    assert.ok(x>=0&&y>=0&&x+w<=ctx.canvas.width&&y+h<=ctx.canvas.height);
    assert.ok(sx>=0&&sy>=0&&sx+sw<=size.width&&sy+sh<=size.height);
    assert.ok(sx<=b.minX&&sy<=b.minY&&sx+sw>=b.maxX&&sy+sh>=b.maxY,'framing must retain the complete paint envelope');
    assert.ok(Math.abs(w/h-sw/sh)<1e-9,'inspector must preserve the installed lettering proportions');
  }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('the artwork inspector frames horizontal lettering inside a tall single-tile wall',()=>{
  const art=piece({graffitiStyle:'bomb',message:'LINDONALDO DOS INFERNOS?',support:{...wall,width:.86,height:1.64}});
  const originalDocument=globalThis.document,size=graffitiCanvasSize(art.support,{preserveAspect:true}),offscreen=context(size.width,size.height),{ctx}=context();
  globalThis.document={createElement:()=>{offscreen.ctx.canvas.getContext=()=>offscreen.ctx;return offscreen.ctx.canvas;}};
  let imageArgs;ctx.drawImage=(...args)=>{imageArgs=args;};
  try{
    const preview=drawArtworkPreview(ctx,art),installed=drawStyledStreetGraffiti(context(size.width,size.height).ctx,art,art,0x222128),b=preview.bounds;
    assert.deepEqual(preview,installed,'framing must never recompose or stretch the installed artwork');
    assert.equal(imageArgs.length,9);
    const [,sx,sy,sw,sh,x,y,w,h]=imageArgs;
    assert.ok(sx<=b.minX&&sy<=b.minY&&sx+sw>=b.maxX&&sy+sh>=b.maxY,'all letter paint remains inside the source crop');
    assert.ok(sh<size.height*.8,'the unused height of the single-tile wall should not shrink the inscription in the inspector');
    assert.ok(w>ctx.canvas.height*size.width/size.height*1.2,'framing should increase the displayed horizontal extent');
    assert.ok(Math.abs(w/sw-h/sh)<1e-9,'one uniform scale preserves letter anatomy');
    assert.ok(x>=0&&y>=0&&x+w<=ctx.canvas.width&&y+h<=ctx.canvas.height);
  }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('the artwork inspector retains full-surface framing without vector paint bounds',()=>{
  const art=piece({graffitiStyle:'spray'}),originalDocument=globalThis.document,size=graffitiCanvasSize(art.support),offscreen=context(size.width,size.height),{ctx}=context();
  let first=true;
  globalThis.document={createElement:()=>{const made=first?offscreen:context();first=false;made.ctx.canvas.getContext=()=>made.ctx;return made.ctx.canvas;}};
  let imageArgs;ctx.drawImage=(...args)=>{imageArgs=args;};
  try{
    assert.equal(drawArtworkPreview(ctx,art),undefined);
    assert.deepEqual(imageArgs.slice(1,5),[0,0,size.width,size.height]);
    assert.ok(Math.abs(imageArgs[7]/imageArgs[8]-size.width/size.height)<1e-9);
  }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('unknown graphemes and legacy styles retain the existing visible text fallback',()=>{
  const originalDocument=globalThis.document;
  let fontCalls=0;
  globalThis.document={createElement:()=>{const {ctx}=context();ctx.fillText=()=>fontCalls++;ctx.canvas.getContext=()=>ctx;return ctx.canvas;}};
  try{
    for(const art of [piece({message:'SALVE 漢'}),piece({graffitiStyle:'spray'})]){
      fontCalls=0;drawStyledStreetGraffiti(context().ctx,art,art,0x222128);
      assert.ok(fontCalls>0);
    }
  }finally{if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});

test('simulation messages keep vector lettering after the existing wall-text condensation',()=>{
  const examples=[['A RUA É NOSSA · UNIÃO 26','A RUA É NOSSA'],['VOTE Nº 12 · MEMÓRIA','VOTE Nº 12'],['MORADIA JÁ…','MORADIA JÁ…']];
  for(const style of VECTOR_GRAFFITI_STYLES)for(const [message,visible] of examples){
    const art=piece({graffitiStyle:style,message}),{ctx,calls}=context(),plan=drawStyledStreetGraffiti(ctx,art,art,0x983e32);
    assert.equal(plan?.style,style);assert.equal(plan.glyphs.map(g=>g.char).join(''),visible);
    assert.equal(calls.fonts,0,'the simulation’s separator and ordinal must not trigger a system-font fallback');
  }
});

test('low horizontal wall strips use their full area-based text capacity',()=>{
 const message='MORADIA PARA TODA A GENTE QUE VIVE NA CIDADE',support={kind:'street-graffiti',surface:'wall',width:3.44,height:.86,tileWidth:4,tileHeight:1};
 const {ctx}=context(),art=piece({graffitiStyle:'bomb',message,support}),plan=drawStyledStreetGraffiti(ctx,art,art,0x983e32);
 assert.equal(plan.text,message,'a short wide band should use its physical area without an extra width penalty');
 assert.ok(plan.lines.length<=3,'a four-tile run should compose a long phrase in a few broad lines');
 assert.ok(plan.bounds.width>=ctx.canvas.width*.9,'lettering should use nearly all available horizontal space');
 assert.ok(plan.bounds.width/plan.bounds.height>=2,'the resulting mural should read wider than it is tall');
});

test('vector texture dimensions match the physical surface and stay within the existing resource ceiling',()=>{
  for(const [width,height] of [[.86,1.64],[1.72,.42],[.86,.86],[6.02,14.76],[20,.4],[.1,200]]){
    const size=graffitiCanvasSize({...wall,width,height},{preserveAspect:true});
    assert.ok(size.width>=1&&size.height>=1&&size.width<=2048&&size.height<=2048);
    assert.ok(Math.abs(size.width*height-size.height*width)<=(width+height)*.51,'ratio error must be limited to rounding each pixel axis');
  }
  assert.deepEqual(graffitiCanvasSize(wall),{width:256,height:256},'legacy texture sizing keeps its established contract');
});
