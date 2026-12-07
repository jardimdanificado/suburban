import test from 'node:test';
import assert from 'node:assert/strict';
import {FLAG_COMPOSITIONS,FLAG_COMPOSITION_LAYOUTS,flagCompositionFamilies} from '../js/city_flag_compositions.js';
import {PARTY_FLAG_LAYOUTS,drawPartyFlag,flagContrast,makePartyFlag,makeMunicipalFlag,makeMergedPartyFlag,mutateMunicipalFlag} from '../js/city_party_flags.js';

const colors=['#153052','#f2d580','#bf5037','#4d946c'];
const identity={name:'Nova Aurora',slogan:'Cuidar das pessoas e preservar o nosso futuro'};
const party={name:'União Popular',short:'UP',number:17,slogan:identity.slogan};
const cityRng=(seed=1337)=>({random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}});
const overlaps=(a,b)=>a.x<b.x+b.w-1e-9&&a.x+a.w>b.x+1e-9&&a.y<b.y+b.h-1e-9&&a.y+a.h>b.y+1e-9;
const assertBox=box=>{for(const key of ['x','y','w','h'])assert(Number.isFinite(box[key]));assert(box.x>=0&&box.y>=0&&box.w>0&&box.h>0&&box.x+box.w<=1+1e-9&&box.y+box.h<=1+1e-9);};
function assertLayout(layout){
 for(const slot of layout.slots)assertBox(slot);
 for(const [index,box]of layout.textBoxes.entries()){
  assertBox(box);assert(box.x>=.035&&box.y>=.035&&box.x+box.w<=.965&&box.y+box.h<=.965);
  for(const other of layout.textBoxes.slice(index+1))assert(!overlaps(box,other),`${layout.id}: labels overlap`);
  for(const slot of layout.slots)assert(!overlaps(box,slot),`${layout.id}: label overlaps symbol`);
 }
}

test('integrated compositions reserve nonoverlapping symbol and text areas and retain old IDs',()=>{
 assert.equal(FLAG_COMPOSITIONS.length,16);
 assert.equal(new Set(PARTY_FLAG_LAYOUTS.map(layout=>layout.id)).size,PARTY_FLAG_LAYOUTS.length);
 assert(PARTY_FLAG_LAYOUTS.some(layout=>layout.id==='1-centro-somente-nome'),'legacy saved layout IDs remain available');
 for(const layout of FLAG_COMPOSITION_LAYOUTS){
  assert(PARTY_FLAG_LAYOUTS.includes(layout));assert.equal(layout.count,layout.slots.length);assert(layout.textBoxes.length<=2);assertLayout(layout);
 }
 const number=FLAG_COMPOSITION_LAYOUTS.find(layout=>layout.compositionId==='emblema-e-numero');
 assert.deepEqual(number.textBoxes.map(box=>box.kind),['name','number']);
 assert(number.textBoxes[1].h>number.textBoxes[0].h,'the number has its own visual hierarchy');
});

test('seeded generation reaches integrated recipes, follows field families, and keeps complete identity wording',()=>{
 const city=cityRng(517),seen=new Set(),expected={name:party.short,number:'17',slogan:party.slogan};
 for(let index=0;index<1800;index++){
  const flag=makePartyFlag(city,index,[],party);if(!flag.compositionId)continue;
  seen.add(flag.compositionId);const layout=PARTY_FLAG_LAYOUTS.find(layout=>layout.id===flag.layoutId);assertLayout(layout);
  if(layout.count>0)assert(layout.families.some(family=>flagCompositionFamilies(flag.backgroundStyle).includes(family)),'generated recipe belongs to the field geometry');
  assert.equal(flag.emblems.length,layout.count);
  for(const text of flag.texts)assert.equal(text.value,expected[text.source]);
  for(const group of new Set(layout.slots.map(slot=>slot.repeatGroup).filter(Boolean))){
   const skins=flag.emblems.filter((_,index)=>layout.slots[index].repeatGroup===group).map(emblem=>emblem.skin);
   assert.equal(new Set(skins).size,1,'symmetric decorative motifs share a symbol');
  }
  assert.deepEqual(JSON.parse(JSON.stringify(flag)),JSON.parse(JSON.stringify(structuredClone(flag))));
 }
 assert.deepEqual(seen,new Set(FLAG_COMPOSITIONS.map(composition=>composition.id)));
 assert.deepEqual(makePartyFlag(cityRng(17),0,[],party),makePartyFlag(cityRng(17),0,[],party));
 for(let index=0;index<150;index++){
  const flag=makeMunicipalFlag(city,identity);assert(flag.emblems.length);
  for(const text of flag.texts){assert.notEqual(text.source,'number');assert.equal(text.value,text.source==='name'?identity.name:identity.slogan);}
 }
});

test('composition remaps preserve authored text and drop obsolete alignment, mounts, and panels',()=>{
 const city=cityRng(31);let original;
 for(let index=0;index<300;index++){const flag=makeMunicipalFlag(city,identity);if(flag.compositionId==='cantao-e-identidade'){original=flag;break;}}
 assert(original,'sample exercises a side identity panel');
 const value='Um lema escrito por moradores para cuidar das pessoas e do nosso futuro';
 let changed=mutateMunicipalFlag(city,original,{type:'edit-text',index:0,value},identity);
 assert.equal(changed.texts[0].value,value);assert.equal(changed.texts[0].kind,'custom');assert.equal(changed.texts[0].source,null);
 assert.equal(changed.colors,original.colors);assert.deepEqual(changed.emblems.map(emblem=>emblem.skin),original.emblems.map(emblem=>emblem.skin));
 changed=mutateMunicipalFlag(city,changed,{type:'add-symbol'},identity);
 const layout=PARTY_FLAG_LAYOUTS.find(layout=>layout.id===changed.layoutId);assertLayout(layout);
 for(const [index,text]of changed.texts.entries()){
  const box=layout.textBoxes[index];for(const key of ['x','y','w','h','align'])assert.equal(text[key],box[key],`${key} follows the new geometry`);
  assert.equal(text.panel,original.texts[index].panel==='none'?'none':box.panel,'direct lettering stays direct; bands follow the new geometry');
 }
 for(const [index,emblem]of changed.emblems.entries())assert.equal(emblem.mount,layout.slots[index].mount);
 assert.equal(changed.texts[0].value,value);
 assert.equal(original.texts[0].value,identity.name,'editing never mutates the original');
});

test('merged flags retain symbols from both parents in integrated or legacy layouts',()=>{
 const city=cityRng(61),withSymbols=()=>{for(let index=0;index<100;index++){const flag=makePartyFlag(city,index,[],party);if(flag.emblems.length)return flag;}throw Error('sample has no symbol flag');},source=withSymbols(),destination=withSymbols();let integrated=0;
 for(let index=0;index<60;index++){
  const merged=makeMergedPartyFlag(city,index,party,source,destination);
  assert(merged.emblems.some(emblem=>source.emblems.some(parent=>parent.skin===emblem.skin)));
  assert(merged.emblems.some(emblem=>destination.emblems.some(parent=>parent.skin===emblem.skin)));
  for(const text of merged.texts)assert.equal(text.value,text.source==='name'?party.short:text.source==='number'?'17':party.slogan);
  if(merged.compositionId){integrated++;assertLayout(PARTY_FLAG_LAYOUTS.find(layout=>layout.id===merged.layoutId));}
 }
 assert(integrated>0);
});

test('symbol mounts use contrasting palette ink, keep the symbol inside, and survive JSON saves',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement(){const canvas={width:8,height:8},ctx={fillRect(){canvas.ink=this.fillStyle;},drawImage(image){canvas.ink=image.ink;}};canvas.getContext=()=>ctx;return canvas;}};
 try{
  for(const mount of ['disc','shield','lozenge','hexagon']){
   const flag={background:colors[0],foreground:colors[1],colors,backgroundStyle:'solid',texts:[],emblems:[{skin:'favorite-glyph:42',x:.3,y:.2,w:.4,h:.6,color:colors[1],mount}]};
   const paint=value=>{
    const fills=[],images=[],calls=[],stack=[];const ctx={fillStyle:'#123456',save(){stack.push(this.fillStyle);},restore(){this.fillStyle=stack.pop();},beginPath(){},closePath(){},rect(){},clip(){},strokeRect(){},fillRect(){},moveTo(...args){calls.push(['moveTo',...args]);},lineTo(...args){calls.push(['lineTo',...args]);},arc(...args){calls.push(['arc',...args]);},fill(){fills.push(this.fillStyle);},drawImage(image,...args){images.push({ink:image.ink,args});}};
    drawPartyFlag(ctx,value,0,0,120,76,null,{border:false});assert.equal(stack.length,0);assert.equal(ctx.fillStyle,'#123456');return{fills,images,calls};
   };
   const drawn=paint(flag);assert.deepEqual(paint(JSON.parse(JSON.stringify(flag))),drawn);
   assert.equal(drawn.fills.length,2,'a mount draws an outer rim and uniform interior');assert.equal(drawn.images.length,1);
   const image=drawn.images[0],background=drawn.fills[1];assert(colors.includes(background));assert(flagContrast(image.ink,background)>=4.5);
   const [, , , ,dx,dy,dw,dh]=image.args;assert(dx>=36&&dy>=15.2&&dx+dw<=84+1e-9&&dy+dh<=60.8+1e-9);
  }
 }finally{globalThis.document=previous;}
});

test('background edits invalidate old seal color hints without losing or hiding the emblem',()=>{
 const original={background:'#000000',foreground:'#ffffff',colors:['#000000','#ffffff','#ffffff','#000000'],backgroundStyle:'shield-field',texts:[],emblems:[{skin:'favorite-glyph:42',x:.35,y:.28,w:.3,h:.42,color:'#000000',fieldIndex:2}]},previous=globalThis.document;
 globalThis.document={createElement(){const canvas={},ctx={fillRect(){canvas.ink=this.fillStyle;},drawImage(image){canvas.ink=image.ink;}};canvas.getContext=()=>ctx;return canvas;}};
 try{
  for(const style of ['solid','tricolor-horizontal']){
   const changed=mutateMunicipalFlag(cityRng(),original,{type:'background',value:style}),images=[],fills=[];
   const ctx={save(){},restore(){},beginPath(){},closePath(){},rect(){},clip(){},fillRect(){},moveTo(){},lineTo(){},arc(){},fill(){fills.push(this.fillStyle);},drawImage(image){images.push(image);}};
   drawPartyFlag(ctx,changed,0,0,120,76,null,{border:false});assert.equal(changed.emblems,original.emblems,'a background edit preserves saved symbol data');assert.equal(images.length,1);
   const field=style==='solid'?changed.background:fills.at(-1);assert(flagContrast(images[0].ink,field)>=4.5,'contrast follows the new field or its protective mount');
   if(style==='tricolor-horizontal')assert.equal(fills.length,2,'a mixed field uses a uniform mount when the former quiet region is gone');
  }
 }finally{globalThis.document=previous;}
});
