import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPartyFlag} from '../js/city_party_flags.js';

test('clothing can fit visible symbols while flag defaults and explicit crops retain their source area',()=>{
 const oldDocument=globalThis.document,images=[];let reads=0;
 globalThis.document={createElement(){
  const canvas={width:0,height:0};
  const context={fillRect(){},drawImage(){},getImageData(){
   reads++;const data=new Uint8ClampedArray(canvas.width*canvas.height*4);
   // Padding around a tall visible glyph, including one antialiased edge pixel.
   for(let y=1;y<=6;y++)for(let x=2;x<=5;x++)data[(y*canvas.width+x)*4+3]=x===2&&y===1?1:255;
   return {data};
  }};
  canvas.getContext=()=>context;return canvas;
 }};
 const ctx={save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(){},strokeRect(){},drawImage(...args){images.push(args);}};
 const emblem={skin:'favorite-glyph:42',x:0,y:0,w:1,h:1,color:'#ecb357',detailMode:'detailed'};
 const flag={background:'#243d50',foreground:'#ecb357',colors:['#243d50','#ecb357'],backgroundStyle:'solid',texts:[],emblems:[emblem]};
 try{
  drawPartyFlag(ctx,flag,0,0,60,60,null,{border:false});
  assert.deepEqual(images.at(-1).slice(1),[0,0,8,8,0,0,60,60]);
  assert.equal(reads,0,'legacy flag drawing does not scan alpha');

  drawPartyFlag(ctx,flag,0,0,60,60,null,{border:false,fitSymbols:true});
  const image=images.at(-1)[0];
  assert.deepEqual(images.at(-1).slice(1),[2,1,4,6,10,0,40,60]);
  assert.equal(reads,1,'first fitted placement scans its tinted canvas');

  drawPartyFlag(ctx,flag,0,0,120,60,null,{border:false,fitSymbols:true});
  assert.equal(images.at(-1)[0],image,'subsequent placements share the tinted canvas');
  assert.deepEqual(images.at(-1).slice(1),[2,1,4,6,40,0,40,60]);
  assert.equal(reads,1,'visible bounds are reused across placements');

  const cropped={...flag,emblems:[{...emblem,crop:{x:.25,y:.5,w:.5,h:.25}}]};
  drawPartyFlag(ctx,cropped,0,0,60,60,null,{border:false,fitSymbols:true});
  assert.deepEqual(images.at(-1).slice(1),[2,4,4,2,0,15,60,30]);
  assert.equal(reads,1,'authored crops take precedence over alpha fitting');

  drawPartyFlag(ctx,flag,0,0,60,60,null,{border:false});
  assert.deepEqual(images.at(-1).slice(1),[0,0,8,8,0,0,60,60],'fitted bounds never alter ordinary flag drawing');
 }finally{globalThis.document=oldDocument;}
});
