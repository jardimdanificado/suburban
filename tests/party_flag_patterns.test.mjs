import test from 'node:test';
import assert from 'node:assert/strict';
import {FLAG_PATTERN_COLLECTIONS,drawAdditionalFlagBackground} from '../js/city_flag_patterns.js';
import {PARTY_FLAG_BACKGROUNDS,PARTY_FLAG_LAYOUTS,drawPartyFlag,makePartyFlag,makeMunicipalFlag,mutateMunicipalFlag} from '../js/city_party_flags.js';
import {CITY_SYMBOLS} from '../js/city_symbols.js';
import {renderFlagBackgroundPicker} from '../js/city_municipal_identity_ui.js';

const patterns=FLAG_PATTERN_COLLECTIONS.flatMap(collection=>collection.patterns);
const newArrangements=new Set(['medalhao-pequeno','cantao-compacto','principal-e-cantao','chefe-e-ponta','central-com-satelites','arco-superior','cruz-aberta','escudo-e-tres']);
const colors=['#153052','#f2d580','#bf5037','#4d946c'];
const bareFlag={background:colors[0],foreground:colors[1],colors,emblems:[],texts:[]};

function cityRng(seed=1337){
 let state=seed>>>0;
 return {random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}};
}

function recordingContext(){
 const calls=[],inks=new Set(),stack=[];
 let ink='#000000',stroke='#000000',lineWidth=1,lineJoin='miter';
 const record=(name,args)=>{
  for(const value of args)if(typeof value==='number')assert(Number.isFinite(value),`${name} receives finite coordinates`);
  calls.push([name,...args]);
 };
 const ctx={
  calls,inks,
  get fillStyle(){return ink;},
  set fillStyle(value){assert.match(value,/^#[\da-f]{6}$/i,'fill ink must be a valid color');ink=value;},
  get strokeStyle(){return stroke;},
  set strokeStyle(value){assert.match(value,/^#[\da-f]{6}$/i,'stroke ink must be a valid color');stroke=value;},
  get lineWidth(){return lineWidth;},
  set lineWidth(value){assert(Number.isFinite(value)&&value>0,'stroke width must be positive and finite');lineWidth=value;},
  get lineJoin(){return lineJoin;},
  set lineJoin(value){assert(['miter','round','bevel'].includes(value),'stroke joins must be valid');lineJoin=value;},
  save(){stack.push([ink,stroke,lineWidth,lineJoin]);record('save',[]);},
  restore(){assert(stack.length,'restore must have a matching save');[ink,stroke,lineWidth,lineJoin]=stack.pop();record('restore',[]);},
  fill(...args){inks.add(ink);record('fill',args);},
  stroke(...args){inks.add(stroke);record('stroke',args);},
  fillRect(...args){assert(args[2]>=0&&args[3]>=0,'rectangles must have nonnegative dimensions');inks.add(ink);record('fillRect',args);},
  strokeRect(...args){inks.add(stroke);record('strokeRect',[...args,lineWidth,lineJoin]);},
  arc(...args){assert(args[2]>=0,'circle radius must be nonnegative');record('arc',args);},
  assertBalanced(){assert.equal(stack.length,0,'drawing must restore canvas state');}
 };
 for(const name of ['beginPath','closePath','moveTo','lineTo','rect','clip','translate','rotate','scale','quadraticCurveTo','bezierCurveTo'])ctx[name]=(...args)=>record(name,args);
 return ctx;
}

function assertBox(box,label){
 for(const property of ['x','y','w','h'])assert(Number.isFinite(box[property]),`${label}.${property} must be finite`);
 assert(box.w>0&&box.h>0,`${label} must have a visible area`);
 assert(box.x>=0&&box.y>=0&&box.x+box.w<=1+1e-9&&box.y+box.h<=1+1e-9,`${label} stays within its flag`);
}

test('new collections are available to generation and municipal background edits',()=>{
 const ids=patterns.map(pattern=>pattern.id);
 assert.equal(new Set(ids).size,ids.length,'new pattern identifiers must be unique');
 assert.equal(new Set(PARTY_FLAG_BACKGROUNDS).size,PARTY_FLAG_BACKGROUNDS.length,'the shared catalog must not duplicate backgrounds');
 const source={...bareFlag,backgroundStyle:'solid',emblems:[{skin:CITY_SYMBOLS[0],x:.3,y:.2,w:.4,h:.6}],texts:[{value:'Cidade',x:.1,y:.01,w:.8,h:.1}]};
 for(const {id,label}of patterns){
  assert(label.trim(),`${id} needs a readable label`);
  assert(PARTY_FLAG_BACKGROUNDS.includes(id),`${id} must be selectable by the shared generator`);
  const changed=mutateMunicipalFlag(cityRng(),source,{type:'background',value:id});
  assert.equal(changed.backgroundStyle,id);
  assert.equal(changed.emblems,source.emblems,'changing only the field preserves symbols');
  assert.equal(changed.texts,source.texts,'changing only the field preserves lettering');
  assert.equal(changed.colors,source.colors,'changing only the field preserves the palette');
  assert.equal(source.backgroundStyle,'solid','editing must not mutate the saved original');
 }
 assert.equal(mutateMunicipalFlag(cityRng(),source,{type:'background',value:'unknown-pattern'}),source);
});

test('background picker changes collections without proposing a flag and submits each selected pattern',()=>{
 const ui={},choices=[];
 let links=[],buttons=[],currentLabel;
 const panel={kv(label,value){currentLabel=value;},links(items){links=items;},buttons(items){buttons=items;}};
 const render=flag=>renderFlagBackgroundPicker(ui,panel,flag,id=>choices.push(id));
 render({...bareFlag,backgroundStyle:'solid'});
 assert.equal(links.find(link=>link.selected).label,'CLÁSSICOS');
 assert(buttons.some(button=>button.label==='PROPOR CHAPADO'&&button.selected),'familiar patterns remain accessible');
 for(const collection of FLAG_PATTERN_COLLECTIONS){
  const before=choices.length;
  links.find(link=>link.label===collection.label.toUpperCase()).click();
  assert.equal(choices.length,before,'browsing a family must not submit a municipal change');
  render({...bareFlag,backgroundStyle:collection.patterns[0].id});
  assert.equal(links.find(link=>link.selected).label,collection.label.toUpperCase());
  assert.equal(currentLabel,collection.patterns[0].label,'current pattern uses its readable label');
  assert.equal(buttons.length,collection.patterns.length);
  assert.equal(buttons.filter(button=>button.selected).length,1);
  for(const pattern of collection.patterns){
   const button=buttons.find(button=>button.label===`PROPOR ${pattern.label.toUpperCase()}`);
   assert(button,`${pattern.id} must have a direct choice`);button.click();
   assert.equal(choices.at(-1),pattern.id,'a choice submits the exact background identifier');
  }
 }
 ui.flagBackgroundCollection='missing-saved-collection';
 render({...bareFlag,backgroundStyle:'solid'});
 assert.equal(links.find(link=>link.selected).label,'CLÁSSICOS','unknown local UI state falls back to classic choices');
});

test('all new backgrounds render through the shared flag renderer at several sizes',()=>{
 for(const {id}of patterns)for(const [width,height]of [[30,19],[120,76],[240,152],[80,120]]){
  const ctx=recordingContext();
  drawPartyFlag(ctx,{...bareFlag,backgroundStyle:id},13,17,width,height,null,{border:false});
  ctx.assertBalanced();
  const drawingCalls=ctx.calls.filter(([name])=>['fill','stroke','fillRect'].includes(name));
  assert(drawingCalls.length>1,`${id} draws a pattern beyond the plain field`);
  assert(ctx.inks.has(colors[1]),`${id} uses its pattern ink`);
  assert(ctx.inks.has(colors[2]),`${id} uses the third palette color`);
 }
 const ctx=recordingContext();
 assert.equal(drawAdditionalFlagBackground(ctx,{...bareFlag,backgroundStyle:'not-in-the-catalog'},0,0,120,76),false);
 assert.deepEqual(ctx.calls,[],'unknown styles leave legacy rendering in control');
});

test('new patterns tolerate old two-color flags and survive JSON save roundtrips',()=>{
 for(const {id}of patterns)for(const palette of [colors.slice(0,2),undefined]){
  const flag={...bareFlag,backgroundStyle:id,colors:palette};
  const before=recordingContext(),after=recordingContext();
  drawPartyFlag(before,flag,0,0,120,76);
  drawPartyFlag(after,JSON.parse(JSON.stringify(flag)),0,0,120,76);
  before.assertBalanced();after.assertBalanced();
  assert.deepEqual(after.calls,before.calls,`${id} must render identically after save/load`);
  assert.deepEqual(after.inks,before.inks);
  assert(before.inks.size>=2,`${id} stays visible with only two saved colors`);
 }
});

test('new background strokes preserve the caller border width and canvas state',()=>{
 for(const {id}of patterns){
  const ctx=recordingContext();
  ctx.fillStyle='#aabbcc';ctx.strokeStyle='#334455';ctx.lineWidth=1.5;ctx.lineJoin='round';
  drawPartyFlag(ctx,{...bareFlag,backgroundStyle:id},13,17,120,76);
  ctx.assertBalanced();
  assert.deepEqual(ctx.calls.filter(([name])=>name==='strokeRect'),[['strokeRect',13,17,120,76,1.5,'round']],`${id} retains the caller's border stroke settings`);
  assert.deepEqual([ctx.fillStyle,ctx.strokeStyle,ctx.lineWidth,ctx.lineJoin],['#aabbcc','#334455',1.5,'round'],`${id} restores the caller's canvas state`);
 }
});

test('legacy plain fields, stripes, and numeric patterns retain their drawing paths',()=>{
 const rectangles=flag=>{
  const ctx=recordingContext();drawPartyFlag(ctx,flag,5,7,120,75,null,{border:false});ctx.assertBalanced();
  return ctx.calls.filter(([name])=>name==='fillRect');
 };
 assert.deepEqual(rectangles({...bareFlag,backgroundStyle:'solid'}),[['fillRect',5,7,120,75]]);
 assert.deepEqual(rectangles({...bareFlag,pattern:1}),[['fillRect',5,7,120,75],['fillRect',5,38.5,120,12]]);
 assert.deepEqual(rectangles({...bareFlag,backgroundStyle:'stripes-horizontal-3'}),[['fillRect',5,7,120,75],['fillRect',5,7,120,25.5],['fillRect',5,57,120,25.5]]);
});

test('seeded party and municipal generation produces new families and valid symbol compositions',()=>{
 const seenArrangements=new Set();
 for(const kind of ['party','municipal']){
  const city=cityRng(301),families=new Set();
  for(let index=0;index<480;index++){
   const flag=kind==='party'?makePartyFlag(city,index,[],{name:'União',short:'UNI',number:17,slogan:'Cidade para todos'}):makeMunicipalFlag(city,{name:'Nova Aurora',slogan:'Cidade para todos'});
   const family=FLAG_PATTERN_COLLECTIONS.find(collection=>collection.patterns.some(pattern=>pattern.id===flag.backgroundStyle));
   if(family)families.add(family.id);
   if(newArrangements.has(flag.layoutName))seenArrangements.add(flag.layoutName);
   assert(PARTY_FLAG_BACKGROUNDS.includes(flag.backgroundStyle));
   for(const [index,emblem]of flag.emblems.entries()){
    assert(CITY_SYMBOLS.includes(emblem.skin),'every generated symbol must exist in the shared catalog');
    assertBox(emblem,`${kind} symbol ${index}`);
   }
   for(const [index,text]of flag.texts.entries())assertBox(text,`${kind} text ${index}`);
   if(kind==='municipal')assert(flag.emblems.length&&flag.backgroundStyle!=='solid','municipal defaults keep a symbol and patterned field');
  }
  assert.deepEqual(families,new Set(FLAG_PATTERN_COLLECTIONS.map(collection=>collection.id)),`${kind} generation reaches every new family`);
 }
 assert.deepEqual(seenArrangements,newArrangements,'automatic generation reaches every new symbol arrangement');
 for(const layout of PARTY_FLAG_LAYOUTS.filter(layout=>newArrangements.has(layout.arrangement)))for(const slot of layout.slots)assertBox(slot,layout.id);
 assert.deepEqual(makePartyFlag(cityRng(42),0),makePartyFlag(cityRng(42),0),'identical seeds reproduce flags');
});
