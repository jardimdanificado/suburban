import {strokeLetterProfile,strokeLetterGlyph} from './city_graffiti_stroke_letters.js';
import {massLetterProfile,massLetterGlyph,massPairAdjustment} from './city_graffiti_mass_letters.js';
import {drawGraffitiMaterial,graffitiMaterialMetrics} from './city_graffiti_material.js';
import {stencilLetterProfile,stencilLetterGlyph} from './city_graffiti_stencil_letters.js';
import {blockLetterProfile,blockLetterGlyph,blockLetterDepth,blockLetterVolume} from './city_graffiti_block_letters.js';
import {calligraphyLetterProfile,calligraphyLetterGlyph} from './city_graffiti_calligraphy_letters.js';
import {blackletterProfile,blackletterGlyph} from './city_graffiti_blackletter.js';
import {isVectorGraffitiStyle} from './city_graffiti_styles.js';

// Original vector lettering for Suburban. No font files,
// traced signatures or photographs are embedded. Coordinates describe the gesture;
// the tool is painted afterwards, with isotropic widths in final canvas pixels.
const MARKS=new Set(['\u0300','\u0301','\u0302','\u0303','\u0308','\u0327']);
const P=(width,...paths)=>({width,paths});

const PUNCT={
 '.':P(.18,'M.5 .96 L.51 .96'),',':P(.22,'M.65 .93 Q.65 1.08 .12 1.2'),
 '·':P(.18,'M.5 .49 L.51 .49'),'•':P(.22,'M.45 .49 L.55 .49'),
 '…':P(.65,'M.04 .96 L.05 .96','M.49 .96 L.5 .96','M.94 .96 L.95 .96'),
 ':':P(.18,'M.5 .3 L.51 .3','M.5 .93 L.51 .93'),';':P(.22,'M.5 .3 L.51 .3','M.65 .93 Q.65 1.08 .12 1.2'),
 '!':P(.2,'M.5 0 L.5 .68','M.5 .96 L.51 .96'),'?':P(.56,'M0 .18 Q.5 -.14 .94 .15 Q1.15 .4 .52 .56 L.5 .7','M.5 .96 L.51 .96'),
 '-':P(.42,'M0 .52 L1 .48'),'−':P(.55,'M0 .5 L1 .5'),'–':P(.7,'M0 .52 L1 .48'),'—':P(.98,'M0 .52 L1 .48'),
 '_':P(.63,'M0 1 L1 1'),'/':P(.52,'M0 1 L1 0'),'\\':P(.52,'M0 0 L1 1'),
 "'":P(.16,'M.7 -.02 L.3 .18'),'’':P(.16,'M.7 -.02 L.3 .18'),'‘':P(.16,'M.7 .15 L.3 -.02'),
 '"':P(.34,'M.2 -.02 L0 .18','M1 -.02 L.8 .18'),'“':P(.34,'M.2 .15 L0 -.02','M1 .15 L.8 -.02'),'”':P(.34,'M.2 -.02 L0 .18','M1 -.02 L.8 .18'),
 '(':P(.31,'M1 -.07 Q-.6 .48 1 1.1'),')':P(.31,'M0 -.07 Q1.6 .48 0 1.1'),
 '[':P(.3,'M1 -.06 L0 -.06 L0 1.07 L1 1.07'),']':P(.3,'M0 -.06 L1 -.06 L1 1.07 L0 1.07'),
 '{':P(.4,'M1 -.07 Q.1 -.11 .6 .32 Q.7 .5 0 .5 Q.7 .5 .6 .68 Q.1 1.11 1 1.07'),
 '}':P(.4,'M0 -.07 Q.9 -.11 .4 .32 Q.3 .5 1 .5 Q.3 .5 .4 .68 Q.9 1.11 0 1.07'),
 '+':P(.57,'M0 .5 L1 .5','M.5 .2 L.5 .8'),'=':P(.57,'M0 .34 L1 .34','M0 .67 L1 .67'),
 '#':P(.65,'M.34 .04 L.16 .98','M.85 .03 L.67 .97','M0 .37 L1 .3','M0 .7 L1 .63'),
 '&':P(.78,'M1 .91 Q.4 .3 .33 .19 Q.23 -.09 .63 .03 Q1 .19 .36 .49 Q-.2 .77 .17 .97 Q.59 1.18 .99 .48'),
 '@':P(.96,'M.68 .32 Q.29 .18 .27 .61 Q.26 .93 .67 .61 L.74 .28 L.63 .7 Q.77 .95 .98 .55 Q1.12 .02 .51 -.03 Q-.13 -.07 .01 .73 Q.13 1.22 .92 1.04'),
 '%':P(.78,'M0 1 L1 0','M.22 .02 Q-.15 .03 .02 .32 Q.29 .46 .36 .17 Q.4 .02 .22 .02','M.85 .67 Q.48 .68 .65 .97 Q.92 1.11 .99 .82 Q1.03 .67 .85 .67'),
 '$':P(.65,'M.96 .15 Q.23 -.1 .08 .24 Q-.08 .48 .55 .52 Q1.18 .61 .94 .84 Q.67 1.11 .01 .86','M.56 -.12 L.4 1.12'),
 '*':P(.48,'M.5 .2 L.5 .76','M0 .34 L1 .64','M0 .64 L1 .34'),
 '°':P(.32,'M.5 0 Q-.1 0 .02 .25 Q.1 .47 .6 .38 Q1.12 .29 .94 .09 Q.8 -.04 .5 0'),
 'º':P(.28,'M.5 0 Q-.1 0 .02 .25 Q.1 .43 .6 .36 Q1.1 .28 .94 .09 Q.8 -.04 .5 0','M.05 .48 L.93 .48'),
 'ª':P(.3,'M.87 .37 L.86 .02 Q-.08 -.06 .01 .24 Q.05 .48 .86 .12','M.05 .48 L.93 .48'),
 '|':P(.16,'M.5 -.03 L.5 1.06'),'<':P(.5,'M1 .14 L0 .5 L1 .9'),'>':P(.5,'M0 .14 L1 .5 L0 .9'),
};

function profile(style,seed){
 if(style==='pixo'||style==='tag')return strokeLetterProfile(style,seed);
 if(style==='calligraffiti')return calligraphyLetterProfile(seed);
 if(style==='blackletter')return blackletterProfile(seed);
 if(style==='stencil')return stencilLetterProfile(seed);
 if(style==='block'||style==='3d')return blockLetterProfile(seed,style==='3d');
 const mass=massLetterProfile(style==='throwup'?'bomb':style,seed);
 return{...mass,width:1,slant:0,archetype:mass.family,rise:0,arch:style==='bomb'||style==='throwup'?.018:.03,flourish:0};
}
function commands(source){
 const tokens=source.match(/[MLQCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi)||[];
 const result=[];let i=0,start=null;
 while(i<tokens.length){
  const op=tokens[i++].toUpperCase();
  if(op==='Z'){if(start)result.push({op:'L',x:start.x,y:start.y});continue;}
  const n=op==='C'?6:op==='Q'?4:2,vals=tokens.slice(i,i+n).map(Number);i+=n;
  const item={op,x:vals[n-2],y:vals[n-1]};
  if(op==='Q'||op==='C'){item.x1=vals[0];item.y1=vals[1];}
  if(op==='C'){item.x2=vals[2];item.y2=vals[3];}
  if(op==='M')start=item;result.push(item);
 }
 return result;
}
function mapPath(path,fn){return path.map(cmd=>{
 const out={op:cmd.op,...fn(cmd.x,cmd.y)};
 if(cmd.x1!=null){const p=fn(cmd.x1,cmd.y1);out.x1=p.x;out.y1=p.y;}
 if(cmd.x2!=null){const p=fn(cmd.x2,cmd.y2);out.x2=p.x;out.y2=p.y;}
 return out;
});}
function bounds(minX,minY,maxX,maxY){return{x:minX,y:minY,width:maxX-minX,height:maxY-minY,minX,minY,maxX,maxY};}
function union(a,b){if(!a)return b?{...b}:null;if(!b)return{...a};return bounds(Math.min(a.minX,b.minX),Math.min(a.minY,b.minY),Math.max(a.maxX,b.maxX),Math.max(a.maxY,b.maxY));}
function expand(a,n){return a?bounds(a.minX-n,a.minY-n,a.maxX+n,a.maxY+n):null;}
function roots(a,b,c){
 if(Math.abs(a)<1e-10)return Math.abs(b)<1e-10?[]:[-c/b];
 const d=b*b-4*a*c;if(d<0)return[];const s=Math.sqrt(d);return[(-b+s)/(2*a),(-b-s)/(2*a)];
}
function curvePoint(op,p0,p1,p2,p3,t){
 const u=1-t;return op==='Q'?u*u*p0+2*u*t*p1+t*t*p2:u*u*u*p0+3*u*u*t*p1+3*u*t*t*p2+t*t*t*p3;
}
// Tight analytic curve bounds, subsequently expanded by the actual isotropic ink.
function pathBounds(path){
 let out=null,prev=null;
 const add=(x,y)=>{out=union(out,bounds(x,y,x,y));};
 for(const c of path){
  add(c.x,c.y);
  if(prev&&(c.op==='Q'||c.op==='C')){
   const ts=[];
   for(const axis of['x','y']){
    const p0=prev[axis],p1=c[`${axis}1`],p2=c.op==='Q'?c[axis]:c[`${axis}2`],p3=c[axis];
    if(c.op==='Q'){const d=p0-2*p1+p2;if(Math.abs(d)>1e-10)ts.push((p0-p1)/d);}
    else ts.push(...roots(-p0+3*p1-3*p2+p3,2*(p0-2*p1+p2),p1-p0));
   }
   for(const t of ts)if(t>0&&t<1)add(curvePoint(c.op,prev.x,c.x1,c.op==='Q'?c.x:c.x2,c.x,t),curvePoint(c.op,prev.y,c.y1,c.op==='Q'?c.y:c.y2,c.y,t));
  }
  prev=c;
 }
 return out;
}
function allBounds(paths){return paths.reduce((b,path)=>union(b,pathBounds(path)),null);}
function graphemes(text){
 const out=[];
 for(const ch of Array.from(text)){
  if(/[\u0300-\u036f\ufe00-\ufe0f]/u.test(ch)&&out.length)out[out.length-1]+=ch;
  else if(ch==='\n'&&out.at(-1)==='\r')out[out.length-1]+='\n';
  else out.push(ch);
 }
 return out;
}
function accentPaths(mark,w){
 const cx=w*.5;
 if(mark==='\u0301')return[[{op:'M',x:cx-.06,y:-.1},{op:'L',x:cx+.09,y:-.25}]];
 if(mark==='\u0300')return[[{op:'M',x:cx+.06,y:-.1},{op:'L',x:cx-.09,y:-.25}]];
 if(mark==='\u0302')return[[{op:'M',x:cx-.13,y:-.1},{op:'L',x:cx,y:-.25},{op:'L',x:cx+.13,y:-.1}]];
 if(mark==='\u0303')return[[{op:'M',x:cx-.17,y:-.13},{op:'Q',x1:cx-.1,y1:-.3,x:cx+.01,y:-.18},{op:'Q',x1:cx+.12,y1:-.05,x:cx+.18,y:-.23}]];
 if(mark==='\u0308')return[[{op:'M',x:cx-.11,y:-.17},{op:'L',x:cx-.109,y:-.17}],[{op:'M',x:cx+.11,y:-.17},{op:'L',x:cx+.111,y:-.17}]];
 if(mark==='\u0327')return[[{op:'M',x:cx+.02,y:1.04},{op:'L',x:cx-.06,y:1.14},{op:'Q',x1:cx+.2,y1:1.17,x:cx-.06,y:1.28}]];
 return[];
}
function atom(char,style,writer,writerSeed,context={}){
 if(char==='\n'||char==='\r'||char==='\r\n')return{char,base:null,kind:'newline',width:0,advance:0,paths:[],bounds:null};
 if(/^\s+$/u.test(char))return{char,base:null,kind:'space',width:char==='\t'?1.2:.33,advance:char==='\t'?1.2:.33,paths:[],bounds:null};
 const decomposed=Array.from(char.normalize('NFD')),base=decomposed[0]?.toUpperCase(),marks=decomposed.slice(1);
 const letter=style==='pixo'||style==='tag'?strokeLetterGlyph(base,style,writer,context):
  style==='calligraffiti'?calligraphyLetterGlyph(base,writerSeed):style==='blackletter'?blackletterGlyph(base,writerSeed):style==='stencil'?stencilLetterGlyph(base,writerSeed):
  style==='block'||style==='3d'?blockLetterGlyph(base,writerSeed):massLetterGlyph(base,style==='throwup'?'bomb':style,writerSeed);
 const data=letter||PUNCT[base],kind=letter?'letter':'punctuation';
 if(base?.length!==1||!data||marks.some(m=>!MARKS.has(m))){
  return{char,base:null,kind:'unsupported',width:0,advance:0,paths:[],bounds:null};
 }
 const w=data.width*writer.width,transform=(x,y)=>({x:x*w+writer.slant*(1-y),y});
 const paths=data.paths.map(path=>mapPath(commands(path),transform));
 const facePathCount=data.face?paths.length:0;
 const bodyPathCount=paths.length,entry=paths[0]?.[0],exit=paths.at(-1)?.at(-1);
 const filled=graffitiMaterialMetrics(style).filled;
 const pathWeights=paths.map(()=>kind==='punctuation'&&filled?.52:1);
 for(const mark of marks){
  const extras=accentPaths(mark,w).map(path=>mapPath(path,(x,y)=>({x:x+writer.slant*(1-y),y})));
  paths.push(...extras);pathWeights.push(...extras.map(()=>filled?.4:.85));
 }
 const details=(data.details||[]).map(d=>({...d,path:mapPath(commands(d.path),transform)}));
 return{char,base,marks,kind,facePathCount,bodyPathCount,entry,exit,width:w,advance:w+writer.tracking,paths,pathWeights,details,
  widthProfile:writer.pressure,bounds:allBounds(paths),edges:edgeProfile(paths.slice(0,facePathCount||paths.length))};
}

// Compare the actual silhouettes at shared heights. A diagonal pair can close
// its triangular void without moving two upright stems into each other.
function edgeProfile(paths){
 const rows=Array.from({length:18},()=>({left:Infinity,right:-Infinity}));
 const add=(x,y)=>{if(y<.08||y>.94)return;const row=rows[Math.min(17,Math.max(0,Math.floor((y-.08)/.86*18)))];row.left=Math.min(row.left,x);row.right=Math.max(row.right,x);};
 for(const path of paths){let prev=null;for(const c of path){
  if(c.op==='M'){prev=c;add(c.x,c.y);continue;}
  if(!prev){prev=c;continue;}
  for(let i=0;i<=24;i++){const t=i/24;
   add(c.op==='L'?prev.x+(c.x-prev.x)*t:curvePoint(c.op,prev.x,c.x1,c.op==='Q'?c.x:c.x2,c.x,t),
    c.op==='L'?prev.y+(c.y-prev.y)*t:curvePoint(c.op,prev.y,c.y1,c.op==='Q'?c.y:c.y2,c.y,t));
  }prev=c;
 }}
 return rows;
}
function pairAdjustment(a,b,style,writer,writerSeed){
 if(a.kind!=='letter'||b.kind!=='letter')return 0;
 const gaps=[];
 for(let i=0;i<18;i++)if(Number.isFinite(a.edges[i].right)&&Number.isFinite(b.edges[i].left))gaps.push(a.advance+b.edges[i].left-a.edges[i].right);
 if(!gaps.length)return 0;
 gaps.sort((a,b)=>a-b);
 const target=style==='pixo'?.066:style==='tag'?-.025:style==='bomb'||style==='throwup'?-.075:style==='bubble'?-.045:style==='stencil'?.09:style==='calligraffiti'?.1:.045;
 const optical=target-gaps[Math.floor(gaps.length*.35)];
 const structural=style==='bomb'||style==='bubble'||style==='throwup'?massPairAdjustment(a.base,b.base,style==='throwup'?'bomb':style,writerSeed):0;
 const limit=style==='pixo'?.09:style==='tag'?.12:.055;
 return Math.max(-limit,Math.min(limit,optical*.65+structural));
}
function tangent(path,atEnd=false){
 if(!path||path.length<2)return{x:1,y:0};
 const a=atEnd?path.at(-2):path[0],b=atEnd?path.at(-1):path[1];
 const x=atEnd?b.x-(b.x2??b.x1??a.x):(b.x1??b.x)-a.x;
 const y=atEnd?b.y-(b.y2??b.y1??a.y):(b.y1??b.y)-a.y,len=Math.hypot(x,y)||1;
 return{x:x/len,y:y/len};
}
function wrap(atoms,maxWidth,allowWordBreaks=true){
 const lines=[];let current=[];
 function flush(){lines.push(current);current=[];}
 for(const item of atoms){
  if(item.kind==='newline'){flush();continue;}
  current.push(item);
  let width=current.reduce((n,a)=>n+a.advance,0);
  while(width>maxWidth&&current.length>1){
   // Keep spaces in the plan, including the space where a word wraps.
   let cut=-1;
   for(let i=current.length-2;i>=0;i--)if(current[i].kind==='space'){cut=i+1;break;}
   if(cut<1){if(!allowWordBreaks)break;cut=current.length-1;}
   lines.push(current.slice(0,cut));current=current.slice(cut);
   width=current.reduce((n,a)=>n+a.advance,0);
  }
 }
 if(current.length||!lines.length||atoms.at(-1)?.kind==='newline')flush();
 return lines;
}
function lineMeasures(items,metrics,style,writer,writerSeed,allowFlourish){
 let cursor=0,shape=null;const positions=[],drawings=[];
 for(let i=0;i<items.length;i++){
  const a=items[i];if(i)cursor+=pairAdjustment(items[i-1],a,style,writer,writerSeed);
  positions.push(cursor);cursor+=a.advance;
 }
 // The entire word follows one smooth course. Letters keep their own axes;
 // there is no independent random rotation, shear or baseline jitter.
 const span=Math.max(.1,cursor),transform=(x,y)=>{
  const u=Math.max(0,Math.min(1,x/span));
  return{x,y:y+writer.rise*(u-.5)+writer.arch*(4*(u-.5)**2-1)};
 };
 for(let i=0;i<items.length;i++){
  const a=items[i],at=positions[i],fn=(x,y)=>transform(x+at,y);
  const paths=a.paths.map(p=>mapPath(p,fn)),details=(a.details||[]).map(d=>({...d,path:mapPath(d.path,fn)}));
  const facets=(a.facets||[]).map(f=>({...f,path:mapPath(f.path,fn)})),backPaths=(a.backPaths||[]).map(p=>mapPath(p,fn));
  const drawing={paths,details,facets,backPaths,entry:a.entry?fn(a.entry.x,a.entry.y):null,exit:a.exit?fn(a.exit.x,a.exit.y):null};
  drawings.push(drawing);shape=union(shape,allBounds([...paths,...facets.map(f=>f.path),...backPaths]));
 }
 const connectors=[];
 if(style==='tag')for(let i=1;i<drawings.length;i++){
  const before=drawings[i-1],after=drawings[i],a=before.exit,b=after.entry;
  if(items[i-1].kind!=='letter'||items[i].kind!=='letter'||!a||!b)continue;
  const outgoing=tangent(before.paths[items[i-1].bodyPathCount-1],true),incoming=tangent(after.paths[0]);
  const reach=Math.hypot(b.x-a.x,b.y-a.y)*.35;
  if(a.y<.7||b.y<.7||b.x-a.x<-.12||reach>.15||outgoing.x<-.15||incoming.x<-.15)continue;
  const path=[{op:'M',...a},{op:'C',x1:a.x+outgoing.x*reach,y1:a.y+outgoing.y*reach,
   x2:b.x-incoming.x*reach,y2:b.y-incoming.y*reach,...b}];
  connectors.push(path);shape=union(shape,pathBounds(path));
 }
 const flourishes=[],letters=items.filter(a=>a.kind==='letter');
 // A final return starts at the last real low exit and belongs to the whole
 // signature. Long phrases and multiline copy do not acquire repeated swashes.
 if(allowFlourish&&style==='tag'&&letters.length>=3&&letters.length<=14&&items.every(a=>a.kind==='letter')&&writer.flourish){
  const last=drawings.at(-1),end=last.exit;
  if(end&&end.y>.68&&shape){
   const right=shape.maxX+.14,bottom=shape.maxY+.17;
   const path=writer.flourish===1?[
    {op:'M',...end},{op:'Q',x1:right+.08,y1:bottom+.1,x:right-.16,y:bottom+.12},
    {op:'Q',x1:span*.47,y1:bottom+.25,x:Math.max(shape.minX,span*.11),y:bottom+.08},
   ]:[{op:'M',...end},{op:'Q',x1:right+.23,y1:end.y-.29,x:right+.04,y:end.y-.32},
    {op:'Q',x1:right-.1,y1:end.y-.32,x:right-.23,y:end.y-.13}];
   flourishes.push({path,weight:.72,widthProfile:[.76,1,.65,.2],role:'return'});shape=union(shape,pathBounds(path));
  }
 }
 const ink=expand(shape,metrics.radius);
 const out=ink?bounds(ink.minX,ink.minY,ink.maxX+metrics.shadowX,ink.maxY+metrics.shadowY):bounds(0,0,Math.max(0,cursor),1);
 return{items,positions,drawings,connectors,flourishes,advance:cursor,bounds:out};
}
function compose(atoms,style,tool,capHeight,availableWidth,allowWordBreaks,writer,writerSeed,cache,signatureMode){
 const metrics=graffitiMaterialMetrics(style,tool),reserve=metrics.radius*2+Math.abs(metrics.shadowX)+.27;
 const rows=wrap(atoms,Math.max(.01,availableWidth/capHeight-reserve),allowWordBreaks);
 return measureRows(rows,style,metrics,capHeight,writer,writerSeed,cache,signatureMode);
}
function measureRows(rows,style,metrics,capHeight,writer,writerSeed,cache,signatureMode){
 const allowFlourish=signatureMode&&rows.length===1;
 const lines=rows.map(items=>{
  const key=(items.length?`${items[0].index}:${items.at(-1).index}`:'empty')+':'+allowFlourish;
  if(!cache.has(key))cache.set(key,lineMeasures(items,metrics,style,writer,writerSeed,allowFlourish));
  return{...cache.get(key)};
 });
 let y=0,maxWidth=0;
 const gap=style==='tag'?.13:style==='pixo'?.13:.1;
 for(const line of lines){line.top=y;maxWidth=Math.max(maxWidth,line.bounds.width);y+=line.bounds.height+gap;}
 return{lines,width:maxWidth*capHeight,height:Math.max(0,y-gap)*capHeight,metrics};
}

// Choose the line breaks before choosing the letter size. Maximizing cap height
// alone rewards a tower of short fragments, even on a wide wall. Whole words
// share balanced rows; a row penalty favors a continuous horizontal
// reading over the small size gain of adding another row.
function composeHorizontal(atoms,style,tool,availableWidth,availableHeight,writer,writerSeed,cache,signatureMode){
 const paragraphs=[[]];let items=[],advance=0,visible=0;
 const flush=()=>{if(items.length){paragraphs.at(-1).push({items,advance,width:visible});items=[];advance=0;visible=0;}};
 for(const a of atoms){
  if(a.kind==='newline'){flush();paragraphs.push([]);continue;}
  if(a.kind!=='space'&&items.at(-1)?.kind==='space'&&visible>0)flush();
  items.push(a);advance+=a.advance;
  if(a.kind!=='space')visible=advance;
 }
 flush();
 const maxRows=paragraphs.reduce((n,p)=>n+Math.max(1,p.length),0),metrics=graffitiMaterialMetrics(style,tool);
 const minimum=Math.max(0,...paragraphs.flat().map(g=>g.width)),
  maximum=Math.max(minimum,...paragraphs.map(p=>p.reduce((n,g)=>n+g.advance,0)));
 function partition(limit,collect=false){
  let count=0;const rows=[];
  for(const paragraph of paragraphs){
   let row=[],cursor=0,occupied=false;
   for(const group of paragraph){
    if(occupied&&cursor+group.width>limit){count++;if(collect)rows.push(row);row=[];cursor=0;occupied=false;}
    if(collect)row.push(...group.items);
    cursor+=group.advance;occupied=true;
   }
   count++;if(collect)rows.push(row);
  }
  return collect?rows:count;
 }
 let best=null,lastKey='';
 for(let count=paragraphs.length;count<=maxRows;count++){
  let low=minimum,high=maximum;
  for(let i=0;i<24;i++){
   const middle=(low+high)/2;
   if(partition(middle)<=count)high=middle;else low=middle;
  }
  const rows=partition(high+1e-7,true),key=rows.map(row=>row.at(-1)?.index??'empty').join(':');
  if(key===lastKey)continue;lastKey=key;
  const layout=measureRows(rows,style,metrics,1,writer,writerSeed,cache,signatureMode),
   size=Math.min(availableWidth/Math.max(.0001,layout.width),availableHeight/Math.max(.0001,layout.height));
  const rowExponent=style==='blackletter'?.86:.61,
   score=size/rows.length**rowExponent;
  if(!best||score>best.score+1e-8)best={size,score,layout:{...layout,width:layout.width*size,height:layout.height*size}};
  // Even a zero-height path has this much paint around it. Later candidates
  // cannot beat the current reading size once their minimum height is too tall.
  const next=count+1,gap=style==='tag'||style==='pixo'?.13:.1,
   minimumHeight=next*(metrics.radius*2+metrics.shadowY+gap)-gap;
  if(best&&availableHeight/minimumHeight/next**.61<=best.score)break;
 }
 return best;
}

// Upright letters descend along a common spine. One or two balanced columns
// are compared before choosing a cap height; no rotated word or syllabic wrap.
// Real accents, returns and paint envelopes determine the vertical intervals.
function composeColumns(atoms,style,tool,writer,availableWidth,availableHeight){
 const metrics=graffitiMaterialMetrics(style,tool);let best=null;
 for(let count=1;count<=Math.min(2,Math.floor(atoms.length/3));count++){
  const lines=[];let start=0,left=0,maxHeight=0;
  for(let column=0;column<count;column++){
   const length=Math.ceil((atoms.length-start)/(count-column)),items=atoms.slice(start,start+length);
   const positions=[],drawings=[];let cursor=0,shape=null;
   for(let i=0;i<items.length;i++){
    const a=items[i],u=items.length>1?i/(items.length-1):.5;
    const spine=writer.rise*(u-.5)+(i%2?.018:-.018);
    const at=spine-(a.bounds.minX+a.bounds.maxX)/2,top=cursor-a.bounds.minY;
    const fn=(px,py)=>({x:px+at,y:py+top});
    const paths=a.paths.map(p=>mapPath(p,fn));positions.push(at);
    drawings.push({paths,top,details:a.details.map(d=>({...d,path:mapPath(d.path,fn)})),
     entry:a.entry?fn(a.entry.x,a.entry.y):null,exit:a.exit?fn(a.exit.x,a.exit.y):null});
    shape=union(shape,allBounds(paths));
    cursor=top+a.bounds.maxY+metrics.radius*2+.055;
   }
   const ink=expand(shape,metrics.radius),b=bounds(ink.minX,ink.minY,ink.maxX+metrics.shadowX,ink.maxY+metrics.shadowY);
   const top=column*.075;
   lines.push({items,positions,drawings,connectors:[],flourishes:[],advance:cursor,bounds:b,top,left});
   left+=b.width+.16;maxHeight=Math.max(maxHeight,top+b.height);start+=length;
  }
  const unitWidth=left-.16,size=Math.min(availableWidth/unitWidth,availableHeight/maxHeight);
  // A second column must deliver a useful increase in reading size.
  const score=size*(count===1?1:.9);
  if(!best||score>best.score)best={score,size,layout:{lines,width:unitWidth*size,height:maxHeight*size,metrics,columns:count}};
 }
 return best;
}

/** Lay out every supplied grapheme. `glyphs.map(g=>g.char).join('')` preserves
 * the exact input, including combining accents, whitespace and line endings.
 * Bounds include all paint, outline, soft spray and shadow; paths are in pixels.
 */
export function layoutGraffitiLettering(text,options={}){
 const style=options.style||'pixo';if(!isVectorGraffitiStyle(style))return null;
 const width=Number(options.width??512),height=Number(options.height??256);
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 text=String(text??'');
 const seed=options.seed??0,writerSeed=options.writerSeed??seed,writer=profile(style,writerSeed);
 const tool=options.tool==='roller'||options.tool==='rolo'?'roller':'spray';
 const x=Number.isFinite(options.x)?options.x:0,y=Number.isFinite(options.y)?options.y:0;
 const padding=Math.max(0,Math.min(Number.isFinite(options.padding)?options.padding:Math.min(width,height)*.045,Math.min(width,height)*.45));
 const availableWidth=width-padding*2,availableHeight=height-padding*2,templates=new Map(),characters=graphemes(text);
 const nameChar=char=>char!=null&&/^[\p{L}\p{M}\p{N}]+$/u.test(char);
 const atoms=characters.map((char,index)=>{
  const context={initial:!nameChar(characters[index-1]),final:!nameChar(characters[index+1])};
  const key=style==='tag'?`${char}:${context.initial}:${context.final}`:char;
  if(!templates.has(key))templates.set(key,atom(char,style,writer,writerSeed,context));
  return{...templates.get(key),index,context};
 }),measureCache=new Map();
 // Keep unsupported text intact: the caller can draw the complete message with
 // its usual font fallback. A diagnostic code point is never product lettering.
 if(atoms.some(a=>a.kind==='unsupported'))return null;
 if(style==='3d'){
  writer.depth=blockLetterDepth([...templates.values()],writer.depth);
  for(const a of atoms){
   const face=a.paths.slice(0,a.facePathCount);
   a.facets=blockLetterVolume(face,writer.depth);
   a.backPaths=face.map(path=>mapPath(path,(px,py)=>({x:px+writer.depth.x,y:py+writer.depth.y})));
   a.bounds=allBounds([...a.paths,...a.facets.map(f=>f.path),...a.backPaths]);
  }
 }
 const singleName=atoms.length>=3&&atoms.length<=12&&atoms.every(a=>a.kind==='letter');
 const signatureMode=atoms.length>=3&&atoms.length<=14&&atoms.every(a=>a.kind==='letter');
 // A normal wall tile is already almost twice as tall as it is wide. Reserve
 // automatic upright columns for actual pillars, or an explicit composition.
 const vertical=style==='pixo'&&singleName&&options.orientation!=='horizontal'&&(options.orientation==='vertical'||height/width>=3);
 function fit(allowWordBreaks){
  let lo=0,hi=Math.max(width,height)*2,best=compose(atoms,style,tool,.0001,availableWidth,allowWordBreaks,writer,writerSeed,measureCache,signatureMode);
  for(let i=0;i<36;i++){
   const size=(lo+hi)/2,candidate=compose(atoms,style,tool,size,availableWidth,allowWordBreaks,writer,writerSeed,measureCache,signatureMode);
   if(candidate.width<=availableWidth&&candidate.height<=availableHeight){lo=size;best=candidate;}else hi=size;
  }
  return{size:lo,layout:best};
 }
 // Ordinary words and names remain intact. Only exceptionally long unspaced
 // strings may fall back to fragments when the intact drawing loses most of
 // its reading size. Deliberate upright pixo columns are handled separately.
 let chosen;
 if(vertical)chosen=composeColumns(atoms,style,tool,writer,availableWidth,availableHeight);
 else{
  chosen=composeHorizontal(atoms,style,tool,availableWidth,availableHeight,writer,writerSeed,measureCache,signatureMode);
  if(/\S{25}/u.test(text)){
   const split=fit(true);
   if(chosen.size<split.size*.58&&split.size/split.layout.lines.length**.75>chosen.score)chosen=split;
  }
 }
 const best=chosen.layout,lo=chosen.size;
 const fontSize=lo,metrics=best.metrics,lines=[],glyphs=[],byAtom=new Map();let totalBounds=null;
 const top=y+(height-best.height)/2;
 for(const measured of best.lines){
  const left=vertical?x+(width-best.width)/2+(measured.left-measured.bounds.minX)*fontSize:
   x+(width-measured.bounds.width*fontSize)/2-measured.bounds.minX*fontSize;
  const baselineTop=top+(measured.top-measured.bounds.minY)*fontSize;
  const lineGlyphs=[];let lineBounds=null;
  for(let i=0;i<measured.items.length;i++){
   const a=measured.items[i],drawing=measured.drawings[i],offset=left+measured.positions[i]*fontSize;
   const toPixels=(px,py)=>({x:left+px*fontSize,y:baselineTop+py*fontSize});
   const paths=drawing.paths.map(path=>mapPath(path,toPixels));
   const details=drawing.details.map(d=>({...d,path:mapPath(d.path,toPixels)}));
   const facets=(drawing.facets||[]).map(f=>({...f,path:mapPath(f.path,toPixels)})),backPaths=(drawing.backPaths||[]).map(p=>mapPath(p,toPixels));
   let b=expand(allBounds([...paths,...facets.map(f=>f.path),...backPaths]),metrics.radius*fontSize);
   if(b)b=bounds(b.minX,b.minY,b.maxX+metrics.shadowX*fontSize,b.maxY+metrics.shadowY*fontSize);
   const glyph={char:a.char,base:a.base,kind:a.kind,facePathCount:a.facePathCount||0,bodyPathCount:a.bodyPathCount||0,
    entry:drawing.entry?toPixels(drawing.entry.x,drawing.entry.y):null,exit:drawing.exit?toPixels(drawing.exit.x,drawing.exit.y):null,
    marks:a.marks||[],paths,pathWeights:a.pathWeights||[],details,facets,backPaths,widthProfile:a.widthProfile,bounds:b,
    advance:a.advance*fontSize,x:offset,y:baselineTop+(drawing.top??0)*fontSize,width:a.width*fontSize};
   lineGlyphs.push(glyph);byAtom.set(a,glyph);lineBounds=union(lineBounds,b);
  }
  const connectors=measured.connectors.map(path=>mapPath(path,(px,py)=>({x:left+px*fontSize,y:baselineTop+py*fontSize})));
  for(const path of connectors)lineBounds=union(lineBounds,expand(pathBounds(path),metrics.radius*fontSize));
  const flourishes=measured.flourishes.map(f=>({...f,path:mapPath(f.path,(px,py)=>({x:left+px*fontSize,y:baselineTop+py*fontSize}))}));
  for(const f of flourishes)lineBounds=union(lineBounds,expand(pathBounds(f.path),metrics.radius*fontSize));
  lines.push({text:measured.items.map(a=>a.char).join(''),glyphs:lineGlyphs,connectors,flourishes,bounds:lineBounds});totalBounds=union(totalBounds,lineBounds);
 }
 for(const a of atoms)glyphs.push(byAtom.get(a)||{char:a.char,base:null,kind:a.kind,paths:[],pathWeights:[],bounds:null,advance:0});
 return{text,style,width,height,x,y,padding,fontSize,strokeWidth:metrics.stroke*fontSize,outlineWidth:metrics.outline*fontSize,tool,seed,writerSeed,writer,
  composition:vertical?(best.columns===1?'column':'columns'):best.lines.length>1?'lines':'signature',
  orientation:vertical?'vertical':'horizontal',columnCount:vertical?best.columns:0,
  material:{halo:tool==='spray'?1.6:1,shadowX:metrics.shadowX*fontSize,shadowY:metrics.shadowY*fontSize,filled:metrics.filled},
  lines,glyphs,bounds:totalBounds||bounds(x+width/2,y+height/2,x+width/2,y+height/2)};
}
/** Rasterize the measured plan with the selected physical paint treatment. */
export function drawGraffitiLettering(ctx,text,options={}){
 const plan=layoutGraffitiLettering(text,options);
 if(plan&&ctx)drawGraffitiMaterial(ctx,plan,options);
 return plan;
}
