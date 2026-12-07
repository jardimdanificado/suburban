import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFlagText,layoutFlagText} from '../js/city_flag_text.js';
import {flagContrast} from '../js/city_party_flags.js';

const flag={background:'#152a40',foreground:'#ffffff',colors:['#152a40','#ffffff','#e6ba50','#b64a32']};
const fontSize=font=>Number.parseFloat(/([\d.]+)px/.exec(font)?.[1]||'10');
const identity=()=>({a:1,b:0,c:0,d:1,e:0,f:0});
const point=(t,x,y)=>({x:t.a*x+t.c*y+t.e,y:t.b*x+t.d*y+t.f});
const multiply=(a,b)=>({a:a.a*b.a+a.c*b.b,b:a.b*b.a+a.d*b.b,c:a.a*b.c+a.c*b.d,d:a.b*b.c+a.d*b.d,e:a.a*b.e+a.c*b.f+a.e,f:a.b*b.e+a.d*b.f+a.f});
const stateKeys=['font','fillStyle','strokeStyle','textAlign','textBaseline','direction','imageSmoothingEnabled','transform'];
const snapshot=ctx=>Object.fromEntries(stateKeys.map(key=>[key,key==='transform'?{...ctx[key]}:ctx[key]]));

function harness(field=()=>flag.background,width=240,height=160){
 const reads=[],backings=[],events=[],surfaces=[];
 const surface=(canvas,root=false)=>{
  const ctx={canvas,font:'bold 11px monospace',fillStyle:'#abcdef',strokeStyle:'#123456',textAlign:'left',textBaseline:'top',direction:'ltr',imageSmoothingEnabled:true,transform:identity(),stack:[],labels:[],draws:[],
   save(){this.stack.push(snapshot(this));},
   restore(){assert(this.stack.length);Object.assign(this,this.stack.pop());},
   measureText(value){return{width:String(value).length*fontSize(this.font)*.6};},
   beginPath(){},rect(...args){if(root)events.push(['rect',...args]);},clip(){},
   translate(x,y){this.transform=multiply(this.transform,{...identity(),e:x,f:y});},
   rotate(angle){const c=Math.cos(angle),s=Math.sin(angle);this.transform=multiply(this.transform,{a:c,b:s,c:-s,d:c,e:0,f:0});},
   scale(x,y){this.transform=multiply(this.transform,{a:x,b:0,c:0,d:y,e:0,f:0});},
   getTransform(){return{...this.transform};},
   getImageData(x,y,w,h){
    if(!root)return{data:new Uint8ClampedArray([255,255,255,255])};
    reads.push({x,y,w,h});const data=new Uint8ClampedArray(w*h*4);
    for(let row=0;row<h;row++)for(let col=0;col<w;col++){
     const color=field(x+col,y+row),rgb=[1,3,5].map(index=>parseInt(color.slice(index,index+2),16));data.set([...rgb,255],(row*w+col)*4);
    }
    return{data};
   },
   putImageData(){},
   fillText(value,x,y,maxWidth){this.labels.push({value,x,y,maxWidth,align:this.textAlign,font:this.font});},
   fillRect(...args){if(root)backings.push({args,color:this.fillStyle,transform:{...this.transform}});},
   drawImage(image,...args){this.draws.push({image,args,color:this.fillStyle,transform:{...this.transform}});}
  };
  canvas.surface=ctx;canvas.getContext=()=>ctx;surfaces.push(ctx);return ctx;
 };
 const ctx=surface({width,height},true),document={createElement(){return surface({width:1,height:1}).canvas;}};
 const labels=()=>{
  const all=[];
  const visit=(ctx,transform)=>{
   for(const label of ctx.labels)all.push({...label,...point(transform,label.x,label.y),transform});
   for(const draw of ctx.draws){const placed=multiply(multiply(transform,draw.transform),{...identity(),e:draw.args[0],f:draw.args[1]});visit(draw.image.surface,placed);}
  };
  visit(ctx,identity());return all;
 };
 return{ctx,document,reads,backings,events,surfaces,labels};
}

function withHarness(h,callback){const previous=globalThis.document;globalThis.document=h.document;try{return callback();}finally{globalThis.document=previous;}}
function near(actual,expected,message){assert(Math.abs(actual-expected)<1e-6,`${message}: ${actual} != ${expected}`);}
function bounds({args:[x,y,w,h],transform}){
 const points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([px,py])=>point(transform,px,py));
 return{x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y)),w:Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)),h:Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y))};
}

test('balanced wrapping keeps complete phrases and avoids a tiny orphan without shrinking the font',()=>{
 const {ctx}=harness(),before=snapshot(ctx),wording='Uma cidade mais justa para todos nós';
 const layout=layoutFlagText(ctx,wording,50,18);
 assert.equal(layout.fontSize,5,'the largest fitting font remains unchanged');
 assert.deepEqual(layout.lines,['Uma cidade','mais justa','para todos nós'],'the final word shares its complete phrase');
 assert.equal(layout.lines.join(' '),wording);
 assert.equal(layout.lineHeight*layout.lines.length,18);
 const conjunction=layoutFlagText(ctx,'Todos por uma cidade justa e solidária',90,36);
 assert.equal(conjunction.fontSize,10);
 assert.equal(conjunction.lines.at(-1),'e solidária','a conjunction stays attached to the following phrase');
 assert(!conjunction.lines.slice(0,-1).some(line=>line.endsWith(' e')));
 assert.deepEqual(snapshot(ctx),before,'word measuring restores every caller setting');
 for(const wording of ['ÁGUAS de São João','UP','42'])assert.equal(layoutFlagText(ctx,wording,100,40).lines.join(' '),wording,'case, accents, and numbers remain authored');
});

test('left and right lettering sample their actual field and use the same physical anchor as their glyphs',()=>{
 const testFlag={background:'#000000',foreground:'#ffffff',colors:['#000000','#ffffff']};
 for(const align of ['left','center','right','invalid']){
  const h=harness(x=>x<80?'#000000':'#ffffff',260,100),before=snapshot(h.ctx),text={value:'UP',color:'#ffffff',align};
  withHarness(h,()=>drawFlagText(h.ctx,text,testFlag,20,20,200,30));
  const label=h.labels()[0],expectedAlign=align==='invalid'?'center':align;
  assert.equal(label.align,expectedAlign);
  near(label.x,expectedAlign==='left'?21:expectedAlign==='right'?219:120,'glyph anchor matches the label alignment');
  assert.equal(h.backings.length,0,'a uniform label footprint needs no automatic panel');
  assert.equal(h.ctx.draws[0].color,align==='left'?'#ffffff':'#000000','ink follows the field beneath the aligned glyphs');
  const sample=h.reads[0];
  if(align==='left')assert(sample.x<30&&sample.x+sample.w<80,'left alignment samples the dark side');
  if(align==='right')assert(sample.x>170,'right alignment samples the light side');
  assert.deepEqual(snapshot(h.ctx),before);assert.equal(h.ctx.stack.length,0);
 }
});

test('rotated offscreen lettering preserves left and right anchors and canvas state',()=>{
 for(const rotation of [-Math.PI/2,Math.PI/2])for(const align of ['left','right']){
  const h=harness(()=>flag.background,80,160),before=snapshot(h.ctx);
  withHarness(h,()=>drawFlagText(h.ctx,{value:'Nova Aurora',color:'#ffffff',rotation,align},flag,20,20,22,120));
  const labels=h.labels();assert(labels.length,'a rotated line wider than the canvas remains drawable');
  for(const label of labels){
   assert.equal(label.align,align);
   near(label.y,80+(rotation>0?1:-1)*(align==='left'?-59:59),'alignment rotates with the label');
  }
  assert.deepEqual(h.events[0],['rect',20,20,22,120]);
  assert.deepEqual(snapshot(h.ctx),before);assert.equal(h.ctx.stack.length,0);
 }
});

test('small canonical previews preserve full wording, alignment, and original clipping',()=>{
 const value='Uma cidade melhor e mais justa para todos nós';
 for(const align of ['left','right']){
  const h=harness(()=>flag.background,60,38),before=snapshot(h.ctx);
  withHarness(h,()=>drawFlagText(h.ctx,{value,color:'#ffffff',w:.88,h:.16,align},flag,3.6,1.52,52.8,6.08));
  const labels=h.labels();assert.equal(labels.map(label=>label.value).join(' '),value);
  for(const label of labels){assert.equal(label.align,align);near(label.x,align==='left'?4.1:55.9,'canonical scale preserves the physical alignment');near(label.transform.a,.5,'canonical text remains uniformly scaled');near(label.transform.d,.5,'canonical text remains uniformly scaled');}
  assert.deepEqual(h.events[0],['rect',3.6,1.52,52.8,6.08]);
  assert.deepEqual(snapshot(h.ctx),before);assert.equal(h.ctx.stack.length,0);
 }
});

test('intentional bands fill only their label and keep one contrasting palette ink at every orientation',()=>{
 for(const geometry of [
  {box:[20,30,160,40],text:{}},
  {box:[20,20,22,120],text:{rotation:Math.PI/2,align:'right'}},
  {box:[3.6,1.52,52.8,6.08],text:{value:'Uma cidade melhor e mais justa para todos nós',w:.88,h:.16,align:'left'}}
 ]){
  const h=harness(()=>flag.background),before=snapshot(h.ctx),text={value:'Nova Aurora',color:'#ffffff',panel:'band',...geometry.text};
  withHarness(h,()=>drawFlagText(h.ctx,text,flag,...geometry.box));
  assert.equal(h.backings.length,1,'the band is intentional even on a uniform field');
  const backing=h.backings[0],physical=bounds(backing);
  for(const [index,key]of ['x','y','w','h'].entries())near(physical[key],geometry.box[index],`the panel stays within its ${key} boundary`);
  assert(flag.colors.includes(backing.color),'the solid band uses a saved palette color');
  const ink=h.ctx.draws[0].color;assert(flagContrast(backing.color,ink)>=4.5);
  assert(h.ctx.draws.every(draw=>draw.color===ink),'one consistent ink covers the entire label');
  assert.deepEqual(snapshot(h.ctx),before);assert.equal(h.ctx.stack.length,0);
 }
});
