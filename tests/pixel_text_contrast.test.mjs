import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPixelText} from '../js/pixel_text.js';

test('pixel text adapts opaque glyph pixels to the local field without filling transparent pixels',()=>{
 const previous=globalThis.document;
 const pixels={data:new Uint8ClampedArray([255,255,255,255,255,255,255,0,255,255,255,200,255,255,255,100])};
 let result,draws=0;
 const mask={fillText(){},getImageData(){return pixels;},putImageData(value){result=value;}};
 globalThis.document={createElement(){return {getContext(){return mask;}};}};
 const ctx={font:'10px monospace',canvas:{width:20},textAlign:'center',textBaseline:'middle',save(){},restore(){},drawImage(){draws++;}};
 try{
  const points=[];
  drawPixelText(ctx,'AB',0,0,4,(x,y)=>{points.push([x,y]);return x<0?[255,255,255]:[17,17,17];});
  assert.equal(points.length,2);
  assert.deepEqual(Array.from(result.data.filter((_,i)=>i%4===3)),[255,0,255,0]);
  assert.deepEqual(Array.from(result.data.slice(0,3)),[255,255,255]);
  assert.deepEqual(Array.from(result.data.slice(8,11)),[17,17,17]);
  assert.equal(draws,1);
 }finally{globalThis.document=previous;}
});

test('pixel outlines follow the selected glyph threshold, leave the field transparent, and preserve ink and placement',()=>{
 const previous=globalThis.document,draws=[],stack=[];
 globalThis.document={createElement(){
  const canvas={},mask={
   fillText(){},
   createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)};},
   getImageData(x,y,w,h){
    const pixels=this.createImageData(w,h);pixels.data.set([255,255,255,200],(4*w+3)*4);pixels.data.set([255,255,255,100],(10*w+6)*4);pixels.data.set([255,255,255,50],(12*w+1)*4);return pixels;
   },
   putImageData(pixels){this.pixels=pixels;},
   fillRect(){
    const rgb=this.fillStyle.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    for(let i=0;i<this.pixels.data.length;i+=4)if(this.pixels.data[i+3])this.pixels.data.set(rgb,i);
   }
  };canvas.getContext=()=>mask;canvas.mask=mask;return canvas;
 }};
 const ctx={font:'4px monospace',fillStyle:'#112233',canvas:{width:30},textAlign:'left',textBaseline:'top',imageSmoothingEnabled:true,
  save(){stack.push(this.imageSmoothingEnabled);},restore(){this.imageSmoothingEnabled=stack.pop();},
  drawImage(canvas,x,y){draws.push({canvas,x,y});}
 };
 try{
  for(const alphaThreshold of [undefined,96]){
  draws.length=0;
  drawPixelText(ctx,'Á',10,20,8,null,{color:'#f5e9bf',width:1},alphaThreshold);
  assert.equal(draws.length,2,'the glyph overlays its separate outline');
  const [outline,ink]=draws;
  assert.equal(outline.x,ink.x-1);assert.equal(outline.y,ink.y-1);
  assert.equal(ink.x,8);assert.equal(ink.y,18,'existing glyph anchoring remains unchanged');
  const outlined=outline.canvas.mask.pixels.data,inked=ink.canvas.mask.pixels.data;
  assert.equal(Array.from(outlined).filter((value,index)=>index%4===3&&value===255).length,alphaThreshold===96?18:9,'only surviving glyph pixels expand to their immediate neighbors');
  for(let y=4;y<=6;y++)for(let x=3;x<=5;x++)assert.deepEqual(Array.from(outlined.slice((y*10+x)*4,(y*10+x)*4+4)),[245,233,191,255]);
  assert.equal(outlined[(11*10+7)*4+3],alphaThreshold===96?255:0,'the outline follows the same threshold as its glyph');
  assert.equal(outlined[(13*10+2)*4+3],0,'low-alpha antialiasing cannot create stray outlines');
  assert.equal(outlined[3],0,'distant background remains transparent');
  assert.deepEqual(Array.from(inked.slice((4*8+3)*4,(4*8+3)*4+4)),[17,34,51,255],'ink remains intact over its outline');
  assert.equal(inked[(10*8+6)*4+3],alphaThreshold===96?255:0,'the lower threshold preserves a thin glyph that the default removes');
  assert.equal(inked[(12*8+1)*4+3],0,'lower-alpha pixels remain transparent at both thresholds');
  assert.equal(ctx.imageSmoothingEnabled,true);assert.equal(ctx.fillStyle,'#112233');assert.equal(stack.length,0);
  }
 }finally{globalThis.document=previous;}
});
