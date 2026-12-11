// Paint execution for the original lettering paths. The skeleton belongs to
// city_graffiti_lettering; colour fields, contact, coverage and light vary here.
// See docs/pixo/esenho.md: distance-based deposition, local seeds and a
// distinction between the instrument and the writer, rather than noisy letters.
import {resolveGraffitiPaint,graffitiFill,graffitiFillPattern} from './city_graffiti_paint.js';
import {drawGraffitiNib} from './city_graffiti_nib.js';
const TAU=Math.PI*2;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
let scratch=null,detailScratch=null;

function hash(value){
 const text=String(value??0);let h=2166136261;
 for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;
 return h>>>0;
}
function random(seed){let h=hash(seed)||1;return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return(h>>>0)/4294967296;};}
function noise(seed,t){
 const cell=Math.floor(t),f=t-cell,s=f*f*(3-2*f);
 return mix(hash(`${seed}:${cell}`)/4294967296,hash(`${seed}:${cell+1}`)/4294967296,s);
}
function arcNoise(seed){
 let last=null,a=0,b=0;
 return t=>{
  const cell=Math.floor(t),f=t-cell;
  if(cell!==last){last=cell;a=hash(`${seed}:${cell}`)/4294967296;b=hash(`${seed}:${cell+1}`)/4294967296;}
  return mix(a,b,f*f*(3-2*f));
 };
}
function cellHash(seed,x,y){
 let h=seed^Math.imul(x,374761393)^Math.imul(y,668265263);
 h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;
}

/** Normalized paint envelope, in units of the lettering cap height. All
 * width profiles reduce this maximum; effects never enlarge the skeleton. */
export function graffitiMaterialMetrics(style,tool='spray'){
 tool=tool==='roller'||tool==='rolo'?'roller':'spray';
 const filled=['bomb','bubble','stencil','block','3d','throwup'].includes(style),mass=['bomb','bubble','throwup'].includes(style);
 const stroke=mass?(style==='bubble'?.205:.174):filled?.09:style==='calligraffiti'?(tool==='roller'?.17:.145):style==='tag'?(tool==='roller'?.110:.087):(tool==='roller'?.070:.044);
 const outline=mass?.035:style==='block'||style==='3d'?.018:0;
 return{stroke,outline,radius:filled?stroke/2+outline:style==='calligraffiti'?stroke/2:tool==='roller'?stroke*Math.SQRT2/2:stroke*.8,
  shadowX:mass?.028:0,shadowY:mass?.037:0,filled};
}

/** Pixel margins to add to the exact path bounds before fitting. Positive
 * shadow offsets extend the right/bottom edge by the indicated amount. */
export function graffitiMaterialEnvelope(plan){
 const filled=plan.material?.filled??['bomb','bubble'].includes(plan.style),w=plan.strokeWidth||0,o=plan.outlineWidth||0;
 return{radius:filled?w/2+o:plan.style==='calligraffiti'?w/2:plan.tool==='roller'||plan.tool==='rolo'?w*Math.SQRT2/2:w*.8,
  shadowX:filled?(plan.material?.shadowX??(plan.fontSize||0)*.028):0,
  shadowY:filled?(plan.material?.shadowY??(plan.fontSize||0)*.037):0};
}

function append(ctx,path,dx=0,dy=0){
 for(const c of path){
  if(c.op==='M')ctx.moveTo(c.x+dx,c.y+dy);
  else if(c.op==='L')ctx.lineTo(c.x+dx,c.y+dy);
  else if(c.op==='Q')ctx.quadraticCurveTo(c.x1+dx,c.y1+dy,c.x+dx,c.y+dy);
  else if(c.op==='C')ctx.bezierCurveTo(c.x1+dx,c.y1+dy,c.x2+dx,c.y2+dy,c.x+dx,c.y+dy);
 }
}
function point(c,p,t){
 const u=1-t;
 if(c.op==='L')return{x:mix(p.x,c.x,t),y:mix(p.y,c.y,t)};
 if(c.op==='Q')return{x:u*u*p.x+2*u*t*c.x1+t*t*c.x,y:u*u*p.y+2*u*t*c.y1+t*t*c.y};
 return{x:u*u*u*p.x+3*u*u*t*c.x1+3*u*t*t*c.x2+t*t*t*c.x,y:u*u*u*p.y+3*u*u*t*c.y1+3*u*t*t*c.y2+t*t*t*c.y};
}
function length(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function counterContact(path,outline){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,previous=null;const polygon=[];
 const add=p=>{polygon.push(p);minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);};
 for(const c of path){
  if(c.op==='M'||!previous)add(c);
  else for(let i=0;i<=16;i++)add(point(c,previous,i/16));
  previous=c;
 }
 const span=Math.max(0,Math.min(maxX-minX,maxY-minY));
 // A triangular eye can have a large bounding box and almost no room for
 // lining. Estimate its internal clearance, as well as its overall span.
 let clearance=0;
 for(let iy=1;iy<10;iy++)for(let ix=1;ix<10;ix++){
  const x=minX+(maxX-minX)*ix/10,y=minY+(maxY-minY)*iy/10;let inside=false,distance=Infinity;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
   const a=polygon[j],b=polygon[i],dx=b.x-a.x,dy=b.y-a.y;
   if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
   const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
   distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
  }
  if(inside)clearance=Math.max(clearance,distance);
 }
 const lining=Math.min(span*.12,clearance*.35);
 // Reserve the original negative in the cast shadow. Displacing a narrow
 // triangular opening by a full shadow vector can paint it entirely solid.
 return{outlineRatio:outline>0?Math.min(1,lining/outline):1,shadowScale:0};
}

// First approximate the curves, then place samples by travelled distance.
// Geometry/control-point count does not decide where pigment is deposited.
function samplePaths(path,width){
 const runs=[];let poly=[],previous=null;
 const flush=()=>{if(poly.length)runs.push(poly);poly=[];};
 for(const c of path){
  if(c.op==='M'){flush();poly.push({x:c.x,y:c.y});previous=c;continue;}
  if(!previous){previous=c;continue;}
  const estimate=c.op==='L'?length(previous,c):c.op==='Q'?length(previous,{x:c.x1,y:c.y1})+length({x:c.x1,y:c.y1},c):length(previous,{x:c.x1,y:c.y1})+length({x:c.x1,y:c.y1},{x:c.x2,y:c.y2})+length({x:c.x2,y:c.y2},c);
  const steps=c.op==='L'?1:clamp(Math.ceil(estimate/Math.max(.8,width*.35)),3,64);
  for(let i=1;i<=steps;i++)poly.push(point(c,previous,i/steps));
  previous=c;
 }
 flush();
 return runs.map(points=>{
  const distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+length(points[i-1],points[i]));
  const total=distances.at(-1),count=clamp(Math.ceil(total/Math.max(.65,width*.37)),1,640),out=[];
  let segment=1;
  for(let i=0;i<=count;i++){
   const d=total*i/count;
   while(segment<distances.length-1&&distances[segment]<d)segment++;
   const a=points[Math.max(0,segment-1)],b=points[Math.min(segment,points.length-1)],span=(distances[segment]??0)-(distances[segment-1]??0);
   out.push({x:mix(a.x,b.x,span?(d-distances[segment-1])/span:0),y:mix(a.y,b.y,span?(d-distances[segment-1])/span:0),d});
  }
  for(let i=0;i<out.length;i++){
   const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)],len=length(a,b)||1;
   out[i].tx=(b.x-a.x)/len;out[i].ty=(b.y-a.y)/len;
  }
  return{points:out,length:total};
 });
}
function profileAt(profile,t){
 if(Number.isFinite(profile))return clamp(profile,.35,1);
 if(!Array.isArray(profile)||!profile.length)return 1;
 const f=clamp(t,0,1)*(profile.length-1),i=Math.floor(f),a=profile[i],b=profile[Math.min(i+1,profile.length-1)];
 return clamp(mix(Number.isFinite(a)?a:1,Number.isFinite(b)?b:1,f-i),.35,1);
}
function prepare(plan){
 const entries=[],faces=[];let index=0;
 for(const line of plan.lines||[]){
  for(const glyph of line.glyphs||[]){
   const faceCount=glyph.facePathCount||0;
   if(faceCount){
    const paths=glyph.paths.slice(0,faceCount);
    faces.push({paths,outlineLimit:plan.outlineWidth*2,counters:paths.slice(1).map(path=>counterContact(path,plan.outlineWidth)),details:glyph.details||[],
     facets:glyph.facets||[],backPaths:glyph.backPaths||[],bounds:glyph.bounds,index:index++});
   }
   for(let i=faceCount;i<(glyph.paths||[]).length;i++){
    const weight=clamp(glyph.pathWeights?.[i]??1,.1,1),width=plan.strokeWidth*weight;
    const profile=glyph.widthProfile??line.widthProfile;
    for(const run of samplePaths(glyph.paths[i],width))entries.push({...run,width,weight,profile,index:index++});
   }
  }
  for(const path of line.connectors||[])for(const run of samplePaths(path,plan.strokeWidth*.74))entries.push({...run,width:plan.strokeWidth*.74,weight:.74,profile:line.widthProfile,index:index++});
  for(const flourish of line.flourishes||[]){
   const weight=clamp(flourish.weight??.74,.1,1),width=plan.strokeWidth*weight;
   for(const run of samplePaths(flourish.path||[],width))entries.push({...run,width,weight,profile:flourish.widthProfile??line.widthProfile,index:index++});
  }
 }
 for(const entry of entries)entry.widths=widths(entry,plan);
 return{entries,faces};
}

function widths(run,plan){
 const roller=plan.tool==='roller'||plan.tool==='rolo',flowNoise=arcNoise(`${plan.seed}:width:${run.index}`);
 return run.points.map(p=>{
  const t=run.length?clamp(p.d/run.length,0,1):0,flow=flowNoise(p.d/Math.max(3,run.width*5));
  const contact=plan.style==='tag'?.72+.22*Math.max(0,p.ty):.91;
  const endpoint=plan.style==='tag'&&!roller?.86+.14*Math.sin(Math.PI*t)**.35:1;
  return run.width*profileAt(run.profile,t)*(roller?.93+.07*flow:contact+.065*flow)*endpoint;
 });
}
function ribbon(ctx,run,widths,multiplier=1,square=false,dx=0,dy=0){
 const points=run.points;if(!points.length)return;
 const left=[],right=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],r=widths[i]*multiplier/2;
  const extend=square?(i===0?-r:i===points.length-1?r:0):0;
  const x=p.x+p.tx*extend+dx,y=p.y+p.ty*extend+dy;
  left.push({x:x-p.ty*r,y:y+p.tx*r});right.push({x:x+p.ty*r,y:y-p.tx*r});
 }
 ctx.beginPath();ctx.moveTo(left[0].x,left[0].y);
 for(let i=1;i<left.length;i++)ctx.lineTo(left[i].x,left[i].y);
 const cap=(p,r,start)=>{
  const angle=Math.atan2(p.ty,p.tx)+(start?-Math.PI/2:Math.PI/2);
  for(let i=1;i<=8;i++){const a=angle-Math.PI*i/8;ctx.lineTo(p.x+dx+Math.cos(a)*r,p.y+dy+Math.sin(a)*r);}
 };
 if(!square)cap(points.at(-1),widths.at(-1)*multiplier/2,false);
 for(let i=right.length-1;i>=0;i--)ctx.lineTo(right[i].x,right[i].y);
 if(!square)cap(points[0],widths[0]*multiplier/2,true);
 ctx.closePath?.();ctx.fill();
}
function inkStrokes(ctx,entries,plan,ink,outline,shadow,alpha){
 const roller=plan.tool==='roller'||plan.tool==='rolo',filled=plan.material?.filled??['bomb','bubble'].includes(plan.style);
 for(const entry of entries){
  const ws=entry.widths,f=noise(`${plan.seed}:flow`,entry.index*.73);
  if(filled){
   const border=ws.map(w=>w+plan.outlineWidth*2*entry.weight),envelope=graffitiMaterialEnvelope(plan);
   ctx.fillStyle=shadow;ctx.globalAlpha=alpha*.32;ribbon(ctx,entry,border,1,false,envelope.shadowX,envelope.shadowY);
   ctx.fillStyle=outline;ctx.globalAlpha=alpha;ribbon(ctx,entry,border);
  }
  ctx.fillStyle=ink;
  if(!roller){
   ctx.globalAlpha=alpha*.045;ribbon(ctx,entry,ws,1.6);
   ctx.globalAlpha=alpha*.12;ribbon(ctx,entry,ws,1.28);
  }
  ctx.globalAlpha=alpha*(roller?.74+.11*f:.78+.1*f);ribbon(ctx,entry,ws,1,roller);
  // An unevenly loaded core is darker than the shoulders; the profile is
  // spatially continuous, never a separate random width at every vertex.
  ctx.globalAlpha=alpha*(roller?.26:.35);ribbon(ctx,entry,ws,roller?.54:.63,roller);
 }
}
function facePass(ctx,face,fill,alpha,outline,width,dx=0,dy=0,shadowCounters=false){
 const offset=index=>shadowCounters&&index>0?face.counters[index-1].shadowScale:1;
 ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.beginPath();
 for(let i=0;i<face.paths.length;i++){const shift=offset(i);append(ctx,face.paths[i],dx*shift,dy*shift);}ctx.fill('evenodd');
 if(width>0){
  ctx.strokeStyle=outline;ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=0;i<face.paths.length;i++){
   // The cast shadow belongs to the outer mass. A second, full-width ring on
   // the inside would paint a small eye solid even when the face has a hole.
   if(shadowCounters&&i>0)continue;
   const shift=offset(i),lining=width*(i?face.counters[i-1].outlineRatio:1);if(lining<=0)continue;ctx.lineWidth=lining;
   ctx.beginPath();append(ctx,face.paths[i],dx*shift,dy*shift);ctx.stroke();
  }
 }
}
function inkFaces(ctx,faces,plan,ink,outline,shadow,alpha,finish){
 const envelope=graffitiMaterialEnvelope(plan),roller=plan.tool==='roller'||plan.tool==='rolo';
 const fill=graffitiFill(ctx,plan,finish);
 if(plan.style==='3d'){
  // Canvas resolves named, short-hex and rgb colours to its canonical form.
  // A recording context may retain the source string; keep that ink rather
  // than substituting an unrelated colour when no RGB triplet is available.
  ctx.fillStyle=finish.colorful?finish.side:ink;const resolved=ctx.fillStyle;
  const shade=t=>{
   let hex=resolved.replace('#','');if(/^[0-9a-f]{3}$/i.test(hex))hex=[...hex].map(c=>c+c).join('');
   if(!/^[0-9a-f]{6}$/i.test(hex))return resolved;
   const v=parseInt(hex,16);
   const c=s=>Math.round(((v>>>s)&255)*t).toString(16).padStart(2,'0');return '#'+c(16)+c(8)+c(0);
  };
  for(const face of faces){
   ctx.globalAlpha=alpha;ctx.fillStyle=shade(.4);ctx.strokeStyle=outline;ctx.lineWidth=plan.outlineWidth;
   ctx.beginPath();for(const path of face.backPaths)append(ctx,path);ctx.fill('evenodd');ctx.stroke();
   for(const facet of face.facets){
    ctx.fillStyle=shade(facet.tone);ctx.beginPath();append(ctx,facet.path);ctx.fill();ctx.stroke();
    if(finish.colorful&&plan.fontSize>=24){
     // Thin reflected light follows a real plane boundary; it is not a
     // repeated gloss pasted in the centre of each letter.
     const path=facet.path;ctx.globalAlpha=alpha*.45;ctx.strokeStyle=finish.accent;ctx.lineWidth=Math.max(.4,plan.fontSize*.008);
     ctx.beginPath();ctx.moveTo(path[1].x,path[1].y);ctx.lineTo(path[2].x,path[2].y);ctx.stroke();
     ctx.globalAlpha=alpha;ctx.strokeStyle=outline;ctx.lineWidth=plan.outlineWidth;
    }
   }
  }
 }
 if(!finish.hollow&&(envelope.shadowX||envelope.shadowY))for(const face of faces)facePass(ctx,face,shadow,alpha*.32,shadow,plan.outlineWidth*2,envelope.shadowX,envelope.shadowY,true);
 for(const face of faces){
  if(finish.hollow){
   // A throw-up leaves the wall and earlier writing visible throughout its
   // body. Outline the contours directly; never erase an already painted fill.
   faceContour(ctx,face,finish.colorful?finish.keyline:outline,alpha,plan.outlineWidth*3.6);
   faceContour(ctx,face,outline,alpha,plan.outlineWidth*2.15);
   faceContour(ctx,face,finish.colorful?fill:ink,alpha,plan.outlineWidth*.82);
   continue;
  }
  // Aerosol sits immediately beside the filled boundary, including counters.
  // Its extent is smaller than the normalized paint envelope above.
  if(!roller)facePass(ctx,face,ink,alpha*.06,ink,plan.outlineWidth*3);
  if(finish.colorful&&plan.outlineWidth>0)faceContour(ctx,face,finish.keyline,alpha,plan.outlineWidth*4.3);
  facePass(ctx,face,outline,alpha,outline,plan.outlineWidth*2);
  facePass(ctx,face,fill,alpha*(roller?.88:.97),ink,0);
  faceEmbellishment(ctx,face,plan,finish,alpha);
  faceDetails(ctx,[face],plan,outline,alpha);
 }
}
function faceContour(ctx,face,color,alpha,width){
 ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineCap='round';
 for(let i=0;i<face.paths.length;i++){
  // A wide external keyline must not become a wider internal ring. The
  // contact ratio was measured for the standard two-outline-width lining.
  const lining=i?Math.min(width,face.outlineLimit)*face.counters[i-1].outlineRatio:width;if(lining<=0)continue;ctx.lineWidth=lining;
  ctx.beginPath();append(ctx,face.paths[i]);ctx.stroke();
 }
}

function faceEmbellishment(ctx,face,plan,finish,alpha){
 if(!finish.colorful||typeof ctx.createLinearGradient!=='function'||!face.bounds||plan.fontSize<12)return;
 const b=face.bounds,left=Math.floor(b.minX),top=Math.floor(b.minY);
 const mask=temporaryContext(ctx,true,{width:Math.max(1,Math.ceil(b.maxX)-left),height:Math.max(1,Math.ceil(b.maxY)-top)});if(!mask)return;
 mask.save();
 try{
  mask.translate(-left,-top);graffitiFillPattern(mask,plan,finish,1,b);
  // Broken light on the upper/left-facing outer contour. The exact front mask
  // keeps every highlight on paint and keeps all internal eyes transparent.
  mask.strokeStyle=finish.highlight;mask.globalAlpha=.78;mask.lineCap='round';mask.lineJoin='round';
  mask.lineWidth=Math.max(.5,plan.fontSize*.024);
  let previous=null,index=0;
  for(const c of face.paths[0]){
   if(c.op==='M'){previous=c;continue;}
   const steps=c.op==='L'?2:10;
   for(let i=1;i<=steps;i++){
    const a=point(c,previous,(i-1)/steps),p=point(c,previous,i/steps),dx=p.x-a.x,dy=p.y-a.y;
    // Outer paths in the mass/block alphabets are clockwise. Counterclockwise
    // forms still retain a directional glint; this never changes silhouette.
    if(dx-dy>Math.hypot(dx,dy)*.24&&(index+++face.index)%7<5){
     mask.beginPath();mask.moveTo(a.x,a.y);mask.lineTo(p.x,p.y);mask.stroke();
    }
   }
   previous=c;
  }
  mask.globalAlpha=1;mask.globalCompositeOperation='destination-in';mask.fillStyle='#000';mask.beginPath();
  for(const path of face.paths)append(mask,path);mask.fill('evenodd');
  ctx.globalAlpha=alpha;ctx.drawImage(mask.canvas,left,top);
 }finally{mask.restore();}
}
function circle(ctx,x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
function edgeAccents(ctx,faces,plan,finish,alpha){
 if(!finish.colorful||!plan.outlineWidth||plan.fontSize<18||typeof ctx.createLinearGradient!=='function')return;
 const cap=plan.fontSize,budget=Math.min(32,faces.length);
 for(let i=0;i<budget;i++){
  const face=faces[i],r=random(`${plan.seed}:accents:${face.index}`);
  const runs=samplePaths(face.paths[0],Math.max(2,plan.strokeWidth));
  const points=runs.flatMap(run=>run.points);if(points.length<3)continue;
  let area=0;for(let j=1;j<points.length;j++)area+=points[j-1].x*points[j].y-points[j].x*points[j-1].y;
  const sign=area>=0?1:-1;
  const low=points.filter(p=>-p.tx*sign>.78);
  if(low.length&&r()<.38){
   const p=low[Math.floor(r()*low.length)],drop=cap*(.024+r()*.027);
   ctx.strokeStyle=finish.stops[3];ctx.fillStyle=finish.stops[3];ctx.globalAlpha=alpha*.86;ctx.lineCap='round';ctx.lineWidth=cap*(.009+r()*.007);
   ctx.beginPath();ctx.moveTo(p.x,p.y-cap*.008);ctx.lineTo(p.x,p.y+drop);ctx.stroke();circle(ctx,p.x,p.y+drop,ctx.lineWidth*.64);
  }
  if(r()<.48){
   const p=points[Math.floor(r()*points.length)],nx=p.ty*sign,ny=-p.tx*sign;
   ctx.fillStyle=finish.accent;
   for(let j=0;j<3;j++){
    const offset=cap*(.027+r()*.017),radius=cap*(.003+r()*.005);
    ctx.globalAlpha=alpha*(.26+r()*.4);circle(ctx,p.x+nx*offset+p.tx*(r()-.5)*cap*.018,p.y+ny*offset+p.ty*(r()-.5)*cap*.018,radius);
   }
  }
 }
}
function borderPigment(ctx,entries,plan,ink,alpha){
 if(plan.tool==='roller'||plan.tool==='rolo')return;
 ctx.fillStyle=ink;
 for(const entry of entries){
  const r=random(`${plan.seed}:edge:${entry.index}`),step=Math.max(1.1,entry.width*.95,entry.length/256);
  const ws=entry.widths;
  for(let d=step*.5;d<entry.length;d+=step){
   const index=Math.min(entry.points.length-1,Math.round(d/(entry.length||1)*(entry.points.length-1))),p=entry.points[index],width=ws[index];
   const side=r()<.5?-1:1,offset=width*(.46+r()*.19),radius=Math.min(.72,width*.07)*(.5+r()*.5);
   ctx.globalAlpha=alpha*(.12+r()*.16);circle(ctx,p.x-p.ty*offset*side,p.y+p.tx*offset*side,radius);
  }
 }
}
function dryContact(ctx,entries,faces,plan){
 const roller=plan.tool==='roller'||plan.tool==='rolo';
 ctx.globalCompositeOperation='destination-out';ctx.strokeStyle='#000';ctx.fillStyle='#000';ctx.lineCap='round';
 for(const entry of entries){
  const r=random(`${plan.seed}:dry:${entry.index}`),stride=Math.max(2,entry.width*(roller?2.7:5.8),entry.length/160);
  const ws=entry.widths;
  for(let d=stride*(.15+r()*.5);d<entry.length;d+=stride*(.75+r()*.6)){
   const i=Math.min(entry.points.length-1,Math.round(d/(entry.length||1)*(entry.points.length-1))),p=entry.points[i];
   const width=ws[i],edge=r()<.5?-1:1,offset=width*(roller?edge*(.19+r()*.25):(r()-.5)*.5),run=width*(roller?.45+r()*1.45:.18+r()*.55);
   const x=p.x-p.ty*offset,y=p.y+p.tx*offset;
   ctx.globalAlpha=roller?.32+r()*.5:.13+r()*.24;
   ctx.lineWidth=Math.max(.18,width*(roller?.08+r()*.17:.055+r()*.08));
   ctx.beginPath();ctx.moveTo(x-p.tx*run*.5,y-p.ty*run*.5);ctx.lineTo(x+p.tx*run*.5,y+p.ty*run*.5);ctx.stroke();
  }
 }
 // Pores are anchored in surface coordinates, not cloned for each letter.
 // Restrict their number to keep the once-per-texture pass inexpensive.
 let budget=1800;
 const pitch=Math.max(2.3,plan.fontSize*.042),seed=hash(`${plan.seed}:surface`);
 for(const face of faces){
  const b=face.bounds;if(!b)continue;
  for(let y=Math.ceil(b.minY/pitch)*pitch;y<b.maxY&&budget>0;y+=pitch){
   for(let x=Math.ceil(b.minX/pitch)*pitch;x<b.maxX&&budget>0;x+=pitch){
    const gridX=Math.round(x/pitch),gridY=Math.round(y/pitch),h=cellHash(seed,gridX,gridY)/4294967296;
    if(h>.2)continue;budget--;
    const radius=Math.min(roller?1.6:.9,pitch*(roller?.24:.14))*(.5+h*2);
    const jitterX=(cellHash(seed^0x7feb352d,gridX,gridY)/4294967296-.5)*pitch*.7,jitterY=(cellHash(seed^0x846ca68b,gridX,gridY)/4294967296-.5)*pitch*.7;
    ctx.globalAlpha=roller?.42+h*2:.2+h;
    if(roller){ctx.lineWidth=Math.max(.2,radius*.9);ctx.beginPath();ctx.moveTo(x+jitterX,y+jitterY-radius*1.8);ctx.lineTo(x+jitterX+radius*.2,y+jitterY+radius*1.8);ctx.stroke();}
    else circle(ctx,x+jitterX,y+jitterY,radius);
   }
  }
  if(roller){
   // Low-amplitude cross-roller load bands are broader than individual pores.
   // Destination-out changes coverage; it does not invent another paint color.
   const r=random(`${plan.seed}:load:${face.index}`),step=Math.max(5,plan.fontSize*.12);
   for(let y=b.minY+step*r();y<b.maxY;y+=step*(.75+r()*.5)){
    ctx.globalAlpha=.035+r()*.075;ctx.fillRect(b.minX,y,b.width,step*(.15+r()*.2));
   }
  }
 }
 ctx.globalCompositeOperation='source-over';
}

function temporaryContext(ctx,detail=false,size=null){
 const canvas=ctx.canvas,w=size?.width??canvas?.width,h=size?.height??canvas?.height;if(!w||!h||typeof ctx.drawImage!=='function')return null;
 try{
  let surface=detail?detailScratch:scratch;
  if(!surface){
   if(canvas.ownerDocument?.createElement)surface=canvas.ownerDocument.createElement('canvas');
   else if(typeof OffscreenCanvas!=='undefined')surface=new OffscreenCanvas(w,h);
   else return null;
   if(detail)detailScratch=surface;else scratch=surface;
  }
  if(surface.width!==w)surface.width=w;if(surface.height!==h)surface.height=h;
  const paint=surface.getContext('2d');if(!paint||paint===ctx)return null;
  paint.setTransform?.(1,0,0,1,0,0);paint.globalAlpha=1;paint.globalCompositeOperation='source-over';paint.clearRect(0,0,w,h);
  return paint;
 }catch{return null;}
}

function faceDetails(ctx,faces,plan,outline,alpha){
 for(const face of faces){
  if(!face.details.length)continue;
  const b=face.bounds,left=b?Math.floor(b.minX):0,top=b?Math.floor(b.minY):0;
  const size=b?{width:Math.max(1,Math.ceil(b.maxX)-left),height:Math.max(1,Math.ceil(b.maxY)-top)}:null;
  const mask=temporaryContext(ctx,true,size);if(!mask)continue;
  mask.save();
  try{
   mask.lineCap='round';mask.lineJoin='round';mask.strokeStyle=outline;mask.globalAlpha=.72;
   for(const detail of face.details){
    mask.lineWidth=plan.strokeWidth*clamp(detail.weight??.16,.03,1);mask.beginPath();append(mask,detail.path||[],-left,-top);mask.stroke();
   }
   // Keep the crease inside the actual front silhouette, including its holes.
   // This is a material mask, never a way of cropping an incorrectly fitted word.
   mask.globalAlpha=1;mask.globalCompositeOperation='destination-in';mask.fillStyle='#000';mask.beginPath();
   for(const path of face.paths)append(mask,path,-left,-top);mask.fill('evenodd');
   ctx.globalAlpha=alpha;ctx.drawImage(mask.canvas,left,top);
  }finally{mask.restore();}
 }
}

/** Paints an existing vector plan without changing paths, dimensions or author.
 * Browser canvases use a reusable transparent layer so dry contact removes
 * new pigment only, never the wall or older inscriptions. Without an available
 * canvas factory the geometric deposition still renders in a recording context.
 * Two scratch surfaces (the second for masked fill patterns and face details) are shared,
 * synchronous and bounded by the target texture;
 * no per-artwork bitmap cache or font/DOM dependency is retained. */
export function drawGraffitiMaterial(ctx,plan,options={}){
 if(!ctx||!plan)return plan;
 const opacity=Number.isFinite(options.opacity)?clamp(options.opacity,0,1):1;
 if(opacity===0||!plan.strokeWidth)return plan;
 const previousAlpha=Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1;
 const finish=resolveGraffitiPaint(plan,options),{ink,outline,shadow}=finish;
 const {entries,faces}=prepare(plan),layer=temporaryContext(ctx),paint=layer||ctx,alpha=layer?1:previousAlpha*opacity;
 ctx.save();if(layer)paint.save();
 try{
  // Deposit in target bitmap coordinates. Painting with an identity matrix
  // first could clip a locally distant path that the caller translates back
  // into view; transforming the finished bitmap would also resample the ink.
  const transform=layer&&typeof ctx.getTransform==='function'?ctx.getTransform():null;
  if(transform)paint.setTransform(transform);
  paint.lineJoin='round';paint.lineCap='round';
  inkFaces(paint,faces,plan,ink,outline,shadow,alpha,finish);
  if(plan.style==='calligraffiti'){
   if(finish.colorful){
    // Two swept rectangular contacts keep a thin dark edge even where the
    // front becomes silver/white. Both stay inside the original nib envelope.
    drawGraffitiNib(paint,entries,plan,outline,alpha);
    const core=entries.map(entry=>({...entry,widths:entry.widths.map(w=>w*.83)}));
    drawGraffitiNib(paint,core,plan,graffitiFill(paint,plan,finish),alpha);
   }else drawGraffitiNib(paint,entries,plan,ink,alpha);
  }
  else inkStrokes(paint,entries,plan,finish.colorful?graffitiFill(paint,plan,finish):ink,outline,shadow,alpha);
  if(layer&&finish.colorful&&(!faces.length||finish.hollow)){
   // Thin gestures and hollow contours have no front face to use as a mask.
   // Source-atop confines the pattern to this new pigment layer, preserving
   // both its alpha and the wall visible through the unpainted body.
   paint.save();
   try{paint.globalCompositeOperation='source-atop';graffitiFillPattern(paint,plan,finish,1);}finally{paint.restore();}
  }
  if(plan.style!=='calligraffiti')borderPigment(paint,entries,plan,ink,alpha);
  edgeAccents(paint,faces,plan,finish,alpha);
  if(layer){
   dryContact(paint,entries,faces,plan);
   if(transform)ctx.setTransform(1,0,0,1,0,0);
   ctx.globalAlpha=previousAlpha*opacity;ctx.drawImage(layer.canvas,0,0);
  }
 }finally{if(layer)paint.restore();ctx.restore();}
 return plan;
}
