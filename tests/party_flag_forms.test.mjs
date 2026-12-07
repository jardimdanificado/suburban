import test from 'node:test';
import assert from 'node:assert/strict';
import {FLAG_PATTERN_COLLECTIONS} from '../js/city_flag_patterns.js';
import {PARTY_FLAG_BACKGROUNDS,drawPartyFlag} from '../js/city_party_flags.js';

const collections=FLAG_PATTERN_COLLECTIONS.filter(collection=>['selos','paineis','territorios'].includes(collection.id));
const patterns=collections.flatMap(collection=>collection.patterns);
const colors=['#153052','#f2d580','#bf5037','#4d946c'];
const flag={background:colors[0],foreground:colors[1],colors,emblems:[],texts:[]};
const inPolygon=(x,y,points)=>{
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [xi,yi]=points[i],[xj,yj]=points[j];
  if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
 }
 return inside;
};
const distanceToSegment=(x,y,a,b)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length)):0;
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
};

function context(){
 const calls=[],draws=[],stack=[];
 let path=[],state={fillStyle:'#abcdef',strokeStyle:'#334455',lineWidth:1.5,lineJoin:'round',clip:null};
 const record=(name,args)=>{for(const value of args)if(typeof value==='number')assert(Number.isFinite(value),`${name} has finite coordinates`);calls.push([name,...args]);};
 const ctx={calls,draws,
  save(){stack.push({...state});record('save',[]);},
  restore(){assert(stack.length,'restore has a matching save');state=stack.pop();record('restore',[]);},
  beginPath(){path=[];record('beginPath',[]);},closePath(){record('closePath',[]);},
  moveTo(...args){path.push(args);record('moveTo',args);},lineTo(...args){path.push(args);record('lineTo',args);},
  arc(...args){assert(args[2]>0,'circle has positive radius');path=[{circle:args.slice(0,3)}];record('arc',args);},
  rect(...args){path=[{rectangle:args}];record('rect',args);},
  clip(){assert(path[0]?.rectangle);state.clip=path[0].rectangle;record('clip',[]);},
  fill(){draws.push({path:structuredClone(path),ink:state.fillStyle,clip:state.clip});record('fill',[]);},
  stroke(){assert(state.lineWidth>0);draws.push({path:structuredClone(path),ink:state.strokeStyle,stroke:state.lineWidth,clip:state.clip});record('stroke',[]);},
  fillRect(...args){assert(args[2]>=0&&args[3]>=0);draws.push({path:[{rectangle:args}],ink:state.fillStyle,clip:state.clip});record('fillRect',args);},
  strokeRect(...args){record('strokeRect',args);},
  assertRestored(){assert.equal(stack.length,0);assert.deepEqual(state,{fillStyle:'#abcdef',strokeStyle:'#334455',lineWidth:1.5,lineJoin:'round',clip:null});},
  colorAt(x,y){
   let ink=null;
   const inRect=([left,top,width,height])=>x>=left&&x<=left+width&&y>=top&&y<=top+height;
   for(const draw of draws){
    if(draw.clip&&!inRect(draw.clip))continue;
    const shape=draw.path[0];
    const hit=shape.rectangle?inRect(shape.rectangle):shape.circle?Math.hypot(x-shape.circle[0],y-shape.circle[1])<=shape.circle[2]:draw.stroke?draw.path.slice(1).some((point,index)=>distanceToSegment(x,y,draw.path[index],point)<=draw.stroke/2):inPolygon(x,y,draw.path);
    if(hit)ink=draw.ink;
   }
   return ink;
  }
 };
 for(const key of ['fillStyle','strokeStyle','lineWidth','lineJoin'])Object.defineProperty(ctx,key,{get:()=>state[key],set:value=>{state[key]=value;}});
 return ctx;
}

test('twenty-four distinct forms join three readable shared collections',()=>{
 assert.equal(collections.length,3);assert.equal(patterns.length,24);
 const ids=patterns.map(pattern=>pattern.id);assert.equal(new Set(ids).size,24);
 for(const collection of collections){assert.equal(collection.patterns.length,8);assert(collection.label.trim());}
 for(const {id,label}of patterns){assert(label.trim());assert(PARTY_FLAG_BACKGROUNDS.includes(id));}
});

test('forms draw finite geometry, preserve canvas state, and remain clipped at varied dimensions',()=>{
 for(const {id}of patterns)for(const [width,height]of [[30,19],[120,76],[240,152],[80,120]]){
  const ctx=context();drawPartyFlag(ctx,{...flag,backgroundStyle:id},13,17,width,height,null,{border:false});ctx.assertRestored();
  const inks=new Set(ctx.draws.map(draw=>draw.ink));assert(inks.has(colors[1]),`${id} keeps the pattern swatch`);assert(inks.has(colors[2]),`${id} keeps the third swatch`);
  for(const [x,y]of [[12,18],[14,16],[14,18+height],[14+width,18]])assert.equal(ctx.colorAt(x,y),null,`${id} cannot paint outside the flag`);
 }
});

test('each form has a distinct visible silhouette and three visible swatches at design scale',()=>{
 const signatures=new Set();
 for(const {id}of patterns){
  const ctx=context();drawPartyFlag(ctx,{...flag,backgroundStyle:id},0,0,120,76,null,{border:false});
  const pixels=[];for(let y=1;y<76;y+=2)for(let x=1;x<120;x+=2)pixels.push(ctx.colorAt(x,y));
  const inks=new Set(pixels);for(const color of colors.slice(0,3))assert(inks.has(color),`${id} visibly retains ${color}`);
  const signature=pixels.join('');assert(!signatures.has(signature),`${id} has distinct visible geometry`);signatures.add(signature);
 }
});

test('medallions and side bands reserve uniform interiors for identity and symbols',()=>{
 for(const {id}of collections.find(collection=>collection.id==='selos').patterns){
  const ctx=context();drawPartyFlag(ctx,{...flag,backgroundStyle:id},0,0,120,76,null,{border:false});
  for(const x of [.28,.39,.5,.61,.72])for(const y of [.24,.37,.5,.63,.76])assert.equal(ctx.colorAt(x*120,y*76),colors[2],`${id} keeps the center uninterrupted`);
 }
 const bands=[['chief-fimbriated',[.05,.05,.9,.18]],['base-fimbriated',[.05,.76,.9,.18]],['hoist-fimbriated',[.04,.05,.24,.9]],['fly-fimbriated',[.72,.05,.24,.9]],['hoist-chevron-panel',[.04,.05,.24,.9]],['fly-chevron-panel',[.72,.05,.24,.9]]];
 for(const [id,[x,y,w,h]]of bands){
  const ctx=context();drawPartyFlag(ctx,{...flag,backgroundStyle:id},0,0,120,76,null,{border:false});
  for(const a of [0,.5,1])for(const b of [0,.5,1])assert.equal(ctx.colorAt((x+w*a)*120,(y+h*b)*76),colors[1],`${id} keeps its label band uniform`);
 }
});

test('new forms retain old two-color flags and deterministic JSON rendering',()=>{
 for(const {id}of patterns)for(const palette of [colors.slice(0,2),undefined]){
  const before=context(),after=context(),source={...flag,backgroundStyle:id,colors:palette};
  drawPartyFlag(before,source,0,0,120,76,null,{border:false});drawPartyFlag(after,JSON.parse(JSON.stringify(source)),0,0,120,76,null,{border:false});
  before.assertRestored();after.assertRestored();assert.deepEqual(after.calls,before.calls);assert.deepEqual(after.draws,before.draws);
  const inks=new Set();for(let y=2;y<76;y+=4)for(let x=2;x<120;x+=4)inks.add(before.colorAt(x,y));
  assert(inks.has(colors[0])&&inks.has(colors[1]),`${id} stays visible with two inherited colors`);
 }
});
