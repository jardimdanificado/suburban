import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFlagText,layoutFlagText} from '../js/city_flag_text.js';
import {compactPartySlogan,drawPartyFlag,flagContrast,makePartyFlag,makeMunicipalFlag,mutateMunicipalFlag} from '../js/city_party_flags.js';
import {CITY_SYMBOLS} from '../js/city_symbols.js';

const normalize=value=>String(value??'').replace(/\s+/g,' ').trim();
const palette=['#152a40','#ffffff','#e6ba50','#b64a32'];
const flag={background:palette[0],foreground:palette[1],colors:palette};
const fontSize=ctx=>Number.parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1]||'10');

function textHarness(field=()=>flag.background,width=240,height=160){
 const masks=[],events=[],backings=[],draws=[],reads=[];
 const ctx={
  canvas:{width,height},font:'bold 11px monospace',fillStyle:'#abcdef',strokeStyle:'#123456',textAlign:'left',textBaseline:'top',direction:'ltr',imageSmoothingEnabled:true,
  transform:{a:1,b:0,c:0,d:1,e:0,f:0},stack:[],
  measureText(value){return{width:String(value).length*fontSize(this)*.6};},
  save(){this.stack.push(Object.fromEntries(['font','fillStyle','strokeStyle','textAlign','textBaseline','direction','imageSmoothingEnabled','transform'].map(key=>[key,key==='transform'?{...this[key]}:this[key]])));events.push(['save']);},
  restore(){assert(this.stack.length);Object.assign(this,this.stack.pop());events.push(['restore']);},
  beginPath(){events.push(['beginPath']);},rect(...args){events.push(['rect',...args]);},clip(){events.push(['clip']);},
  translate(x,y){const t=this.transform;t.e+=t.a*x+t.c*y;t.f+=t.b*x+t.d*y;events.push(['translate',x,y]);},
  rotate(angle){const t=this.transform,c=Math.cos(angle),s=Math.sin(angle),{a,b,c:oldC,d}=t;t.a=a*c+oldC*s;t.b=b*c+d*s;t.c=oldC*c-a*s;t.d=d*c-b*s;events.push(['rotate',angle]);},
  scale(x,y){const t=this.transform;t.a*=x;t.b*=x;t.c*=y;t.d*=y;events.push(['scale',x,y]);},
  getTransform(){return{...this.transform};},
  getImageData(x,y,w,h){
   reads.push({x,y,w,h});const data=new Uint8ClampedArray(w*h*4);
   for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const color=field(x+col,y+row),rgb=[1,3,5].map(index=>parseInt(color.slice(index,index+2),16));data.set([...rgb,255],(row*w+col)*4);
   }
   return{data};
  },
  fillRect(...args){backings.push({args,color:this.fillStyle,transform:{...this.transform}});},
  drawImage(image,...args){draws.push({image,args,color:this.fillStyle,transform:{...this.transform}});}
 };
 const document={createElement(){
  const canvas={width:1,height:1},mask={font:'10px monospace',fills:[],labels:[],pixels:null,
   fillText(value,...args){this.labels.push({value,args,font:this.font});},
   getImageData(){return{data:new Uint8ClampedArray([255,255,255,255,255,255,255,200,255,255,255,0,255,255,255,100])};},
   putImageData(pixels){this.pixels=new Uint8ClampedArray(pixels.data);},
   fillRect(...args){this.fills.push({args,color:this.fillStyle,mode:this.globalCompositeOperation});},
   measureText(value){return{width:String(value).length*fontSize(this)*.6};},
   save(){},restore(){},drawImage(){}
  };mask.canvas=canvas;canvas.getContext=()=>mask;canvas.mask=mask;masks.push(mask);return canvas;
 }};
 return{ctx,document,masks,events,backings,draws,reads};
}

function withHarness(harness,callback){const previous=globalThis.document;globalThis.document=harness.document;try{return callback(harness);}finally{globalThis.document=previous;}}

function cityRng(seed=1337){let state=seed>>>0;return{random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}};}
const overlaps=(a,b)=>a.x<b.x+b.w-1e-9&&a.x+a.w>b.x+1e-9&&a.y<b.y+b.h-1e-9&&a.y+a.h>b.y+1e-9;
const visibleEmblem=emblem=>{
 if(!emblem.clip)return emblem;
 const x=Math.max(emblem.x,emblem.clip.x),y=Math.max(emblem.y,emblem.clip.y);
 return{x,y,w:Math.max(0,Math.min(emblem.x+emblem.w,emblem.clip.x+emblem.clip.w)-x),h:Math.max(0,Math.min(emblem.y+emblem.h,emblem.clip.y+emblem.clip.h)-y)};
};
function assertComposition(flag){
 for(const [index,text]of flag.texts.entries()){
  assert(text.x>=.035&&text.y>=.035&&text.x+text.w<=.965&&text.y+text.h<=.965,'lettering keeps a clear flag margin');
  for(const other of flag.texts.slice(index+1))assert(!overlaps(text,other),'text boxes must not overlap');
  for(const emblem of flag.emblems)assert(!overlaps(text,visibleEmblem(emblem)),`${flag.layoutId}: lettering must not overlap visible symbols`);
 }
}

test('text layout preserves complete wording and fits measured line width and total height',()=>{
 const ctx=textHarness().ctx,originalFont=ctx.font;
 for(const value of ['  União   por uma cidade\nmais justa para todas as pessoas  ','Partido das Águas','42'])for(const [width,height]of [[104,40],[64,32],[120,13]]){
  const layout=layoutFlagText(ctx,value,width,height);
  assert(layout.lines.length>=1&&layout.lines.length<=3);
  assert.equal(layout.lines.join(' '),normalize(value),'layout preserves all words in order');
  assert(layout.fontSize>=3);
  assert(layout.lineHeight*layout.lines.length<=height+1e-9);
  ctx.font=`bold ${layout.fontSize}px monospace`;
  for(const line of layout.lines)assert(ctx.measureText(line).width<=width+1e-9);
  ctx.font=originalFont;
 }
 assert.equal(ctx.font,originalFont,'measuring must restore the caller font');
 for(const [value,width,height]of [['',100,20],['Word',0,20],['Word',100,2],['unbreakableword',4,30],['Word',NaN,30]])assert.deepEqual(layoutFlagText(ctx,value,width,height).lines,[]);
});

test('uniform fields retain readable preferred ink without a backing or per-pixel recoloring',()=>{
 const harness=textHarness();
 withHarness(harness,()=>drawFlagText(harness.ctx,{value:'União por todos',color:'#ffffff'},flag,20,30,160,40));
 assert.equal(harness.backings.length,0,'a readable field needs no panel');
 assert(harness.masks.length&&harness.draws.length);
 for(const mask of harness.masks){
  assert.deepEqual(mask.fills.map(fill=>[fill.color,fill.mode]),[['#ffffff','source-in']],'the entire glyph mask uses one selected ink');
  assert.deepEqual(Array.from(mask.pixels.slice(0,8)),[255,255,255,255,255,255,255,255],'opaque glyph pixels remain a uniform mask before tinting');
 }
 assert(harness.draws.every(draw=>draw.color==='#ffffff'));
 assert(flagContrast('#ffffff',flag.background)>=4.5);
});

test('a contrasting split field gets one compact palette backing and a consistent readable ink',()=>{
 const harness=textHarness(x=>x<120?'#000000':'#ffffff');
 withHarness(harness,()=>drawFlagText(harness.ctx,{value:'Uma cidade para todos',color:palette[2]},flag,40,45,160,55));
 assert.equal(harness.backings.length,1,'one ink cannot meet 4.5 contrast across black and white');
 const backing=harness.backings[0],ink=harness.draws[0].color;
 assert(palette.includes(backing.color),'backing uses an existing palette field');
 assert(flagContrast(backing.color,ink)>=4.5);
 assert(harness.draws.every(draw=>draw.color===ink));
 assert(backing.args[2]<=160&&backing.args[3]<=55,'backing stays within its own label');
 assert(backing.args[2]*backing.args[3]<160*55,'backing follows the text footprint');
 assert(harness.reads[0].w>50&&harness.reads[0].h>5,'contrast samples cover a footprint, not a single point');
});

test('rotated labels clip their own box before rotation and restore caller canvas state',()=>{
 for(const rotation of [-Math.PI/2,Math.PI/2]){
  const harness=textHarness(()=>flag.background,80,160),{ctx}=harness,initial={font:ctx.font,fillStyle:ctx.fillStyle,textAlign:ctx.textAlign,textBaseline:ctx.textBaseline,imageSmoothingEnabled:ctx.imageSmoothingEnabled,transform:{...ctx.transform}};
  withHarness(harness,()=>drawFlagText(ctx,{value:'Nova Aurora',rotation,color:'#ffffff'},flag,12,15,22,120));
  assert.deepEqual(harness.events.find(event=>event[0]==='rect'),['rect',12,15,22,120]);
  const clipIndex=harness.events.findIndex(event=>event[0]==='clip'),translateIndex=harness.events.findIndex(event=>event[0]==='translate'),rotateIndex=harness.events.findIndex(event=>event[0]==='rotate');
  assert(clipIndex>=0&&clipIndex<translateIndex&&translateIndex<rotateIndex,'clipping precedes translation and rotation');
  assert.equal(harness.events[rotateIndex][1],rotation);
  assert(harness.draws.length,'a tall rotated label remains drawable even beyond the canvas width');
  assert.deepEqual(Object.fromEntries(Object.keys(initial).map(key=>[key,ctx[key]])),initial);
  assert.equal(ctx.stack.length,0);
 }
 const harness=textHarness();
 withHarness(harness,()=>{for(const text of [{value:''},{value:'text'}])drawFlagText(harness.ctx,text,flag,0,0,0,2);});
 assert.equal(harness.draws.length,0);assert.equal(harness.backings.length,0);
});

test('seeded flags use actual identity wording once, preserve full slogans, and reserve text space',()=>{
 const party={name:'União das Águas',short:'UDA',number:42,slogan:'Uma cidade mais justa com saúde educação e futuro para todas as pessoas'},city=cityRng(719);
 const expected={name:party.short,number:String(party.number),slogan:party.slogan};let textOnly=0,slogans=0;
 for(let index=0;index<240;index++){
  const generated=makePartyFlag(city,index,[],party),seen=new Set();assertComposition(generated);
  for(const text of generated.texts){
   assert.equal(text.value,expected[text.source],'generated text uses its declared complete identity source');
   assert(text.value.trim());assert(!seen.has(text.value.toLocaleUpperCase('pt-BR')),'the same wording cannot repeat');seen.add(text.value.toLocaleUpperCase('pt-BR'));
   if(text.source==='slogan')slogans++;
  }
  if(!generated.emblems.length){
   textOnly++;assert(generated.texts.length,'a flag without symbols must retain readable text');
   for(const text of generated.texts)assert(text.w>=.8&&text.h>=.25&&text.y>=.1&&text.y+text.h<=.9,'text-only flags use large central boxes');
  }
 }
 assert(textOnly>0&&slogans>0,'the sample exercises text-only flags and complete slogans');
 assert.equal(compactPartySlogan(`  ${party.slogan.replaceAll(' ','  ')}  `),party.slogan,'long slogans only normalize whitespace');
 for(const slogan of ['',party.slogan])for(let index=0;index<80;index++){
  const municipal=makeMunicipalFlag(city,{name:'Nova Aurora',slogan});assertComposition(municipal);
  for(const text of municipal.texts){assert.notEqual(text.source,'number');assert.equal(text.value,text.source==='slogan'?slogan:'Nova Aurora');if(!slogan)assert.equal(text.source,'name');}
 }
});

test('small previews retain complete canonical slogans within the original physical label clip',()=>{
 const value='Uma cidade melhor e mais justa para todos nós';assert.equal(value.length,45);
 const harness=textHarness(()=>flag.background,60,38),{ctx}=harness,originalTransform={...ctx.transform},originalFont=ctx.font,text={value,color:'#ffffff',w:.88,h:.16};
 assert.deepEqual(layoutFlagText(ctx,value,52.8,6.08).lines,[],'this label needs the canonical fallback at preview size');
 withHarness(harness,()=>drawFlagText(ctx,text,flag,3.6,1.52,52.8,6.08));
 assert.equal(harness.masks.flatMap(mask=>mask.labels.map(label=>label.value)).join(' '),value,'all original words reach the glyph masks');
 assert.deepEqual(harness.events.find(event=>event[0]==='rect'),['rect',3.6,1.52,52.8,6.08],'the physical clip remains the exact original box');
 assert.deepEqual(harness.events.find(event=>event[0]==='scale'),['scale',.5,.5]);
 assert(harness.draws.length>0);
 for(const draw of harness.draws){
  assert.equal(draw.transform.a,.5);assert.equal(draw.transform.d,.5);
  assert(draw.image.width*.5<=52.8,'canonical line surfaces fit the physical label width');
 }
 const labels=harness.masks.flatMap(mask=>mask.labels),renderedFont=Number.parseFloat(/([\d.]+)px/.exec(labels[0].font)[1]);
 assert(labels.length*renderedFont*1.2*.5<=6.08,'all physical text lines fit the label height');
 assert.deepEqual(ctx.transform,originalTransform);assert.equal(ctx.font,originalFont);assert.equal(ctx.fillStyle,'#abcdef');assert.equal(ctx.stack.length,0);
 for(const invalid of [{...text,w:undefined},{...text,w:2},{...text,h:0}]){
  const tiny=textHarness(()=>flag.background,60,38);withHarness(tiny,()=>drawFlagText(tiny.ctx,invalid,flag,3.6,1.52,52.8,6.08));assert.equal(tiny.draws.length,0,'invalid normalized box dimensions cannot invent a canonical scale');
 }
});

test('manual wording and identity sources survive text and symbol composition remaps',()=>{
 const city=cityRng(12),identity={name:'Nova Aurora',slogan:'Cidade para todos'},original={...flag,backgroundStyle:'solid',textLayout:'somente-nome',emblems:[{skin:CITY_SYMBOLS[0],x:.3,y:.3,w:.3,h:.4}],texts:[{value:identity.name,kind:'name',source:'name',color:palette[2],x:.06,y:.04,w:.88,h:.16}]};
 let changed=mutateMunicipalFlag(city,original,{type:'add-text',value:'Lema escrito à mão'},identity);
 assert.equal(changed.texts.length,2);assert.deepEqual(changed.texts.map(text=>[text.value,text.source]),[[identity.name,'name'],['Lema escrito à mão',null]]);assertComposition(changed);
 changed=mutateMunicipalFlag(city,changed,{type:'add-symbol'},identity);
 assert.equal(changed.emblems.length,2);assert.equal(changed.texts[1].value,'Lema escrito à mão');assert.equal(changed.texts[0].source,'name');assert.equal(changed.texts[1].source,null);assertComposition(changed);
 changed=mutateMunicipalFlag(city,changed,{type:'remove-symbol',index:0},identity);assertComposition(changed);
 changed=mutateMunicipalFlag(city,changed,{type:'remove-text'},identity);
 assert.equal(changed.texts.length,1);assert.equal(changed.texts[0].value,identity.name);assert.equal(changed.texts[0].source,'name');assertComposition(changed);
 changed=mutateMunicipalFlag(city,changed,{type:'edit-text',index:0,value:'  Nome\n escrito por mim  '},identity);
 assert.equal(changed.texts[0].value,'Nome escrito por mim');assert.equal(changed.texts[0].source,null);assert.equal(changed.texts[0].kind,'custom');assert.equal(original.texts[0].source,'name');
});

test('flag rendering suppresses duplicate generated labels while preserving authored repeats and stored sources',()=>{
 const box={x:.08,y:.14,w:.84,h:.3,color:'#ffffff'},makeFlag=texts=>Object.freeze({...flag,backgroundStyle:'solid',emblems:[],texts:Object.freeze(texts.map(text=>Object.freeze(text)))});
 const generated=makeFlag([
  {...box,value:'Nova Aurora',kind:'name',source:'name'},
  {...box,y:.57,h:.25,value:'  NOVA   AURORA ',kind:'phrase',source:'slogan'},
  {...box,value:'  ',kind:'number',source:'number'}
 ]),snapshot=structuredClone(generated),harness=textHarness();
 withHarness(harness,()=>drawPartyFlag(harness.ctx,generated,0,0,120,76,null,{border:false}));
 assert.deepEqual(harness.masks.flatMap(mask=>mask.labels.map(label=>label.value)),['Nova Aurora'],'only the first nonempty generated wording reaches a glyph mask');
 assert.deepEqual(generated,snapshot,'rendering keeps hidden linked rows and their sources intact');
 for(const authored of [{kind:'custom',source:null},{kind:'custom'},{kind:'phrase',source:null}]){
  const repeated=makeFlag([{...box,...authored,value:'Nova Aurora'},{...box,...authored,y:.57,h:.25,value:'Nova Aurora'}]),before=structuredClone(repeated),customHarness=textHarness();
  withHarness(customHarness,()=>drawPartyFlag(customHarness.ctx,repeated,0,0,120,76,null,{border:false}));
  assert.deepEqual(customHarness.masks.flatMap(mask=>mask.labels.map(label=>label.value)),['Nova Aurora','Nova Aurora'],'explicitly authored repetitions remain visible');
  assert.deepEqual(repeated,before,'authored source metadata remains unchanged');
 }
});
