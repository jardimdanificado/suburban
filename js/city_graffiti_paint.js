// A piece is a painted composition, not a font with a single fill colour.
// Palettes and finishes are local deterministic choices; paths remain owned by
// the writer. No raster assets, font files, network or per-piece bitmap cache.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function graffitiPaintHash(value){
 let h=2166136261;for(const c of String(value??0)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>16;return h>>>0;
}
const SCHEMES=Object.freeze([
 ['manga',['#fff07b','#ffad24','#f4563c','#ed2588'],'#2dcbd1'],
 ['maré',['#b7fff2','#38dcd1','#168ac9','#4241b5'],'#ffae39'],
 ['pitanga',['#ffd6e6','#f862ae','#d1267c','#672966'],'#a4f453'],
 ['lima',['#efff8c','#afed3d','#31bb72','#146c75'],'#fa6cc3'],
 ['crepúsculo',['#fbd286','#ed7d70','#b54faf','#513d96'],'#58e1d1'],
 ['elétrico',['#b6f7ff','#58b9ff','#7355dc','#d034a8'],'#f9e756'],
 ['barro',['#ffe3a3','#e6a75b','#c96638','#7d3048'],'#72d1ce'],
 ['caju',['#fff49b','#ffc14a','#ff783e','#d72e5f'],'#8958cf'],
 ['violeta',['#f1dcff','#c892f4','#8652d3','#48318d'],'#55e3bf'],
 ['oceano',['#c2f1ff','#5bc8e5','#2675b6','#253c7d'],'#ff8b65'],
 ['floresta',['#e8ffb4','#89d87c','#32937a','#1f555e'],'#f6acdc'],
 ['festa',['#ffe6ad','#ff9ac4','#ed5286','#9a3d9d'],'#42dbe3'],
]);
export const GRAFFITI_PALETTES=Object.freeze(SCHEMES.map(([id,stops,accent])=>Object.freeze({id,stops:Object.freeze(stops),accent})));
export const GRAFFITI_PAINT_TREATMENTS=Object.freeze(['fade','split','chrome','bands','spots','rays']);
const FILLED=new Set(['bomb','bubble','block','3d','throwup','blackletter']);
function css(value,fallback){return typeof value==='number'?`#${(value>>>0&0xffffff).toString(16).padStart(6,'0')}`:typeof value==='string'&&value?value:fallback;}
function rgb(value){
 const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);if(!m)return null;
 const hex=m[1].length===3?[...m[1]].map(c=>c+c).join(''):m[1],v=parseInt(hex,16);return[v>>>16,(v>>>8)&255,v&255];
}
function blend(a,b,t){const aa=rgb(a),bb=rgb(b);return aa&&bb?'#'+aa.map((v,i)=>Math.round(v*(1-t)+bb[i]*t).toString(16).padStart(2,'0')).join(''):a;}

/** Stable author palette + execution finish. `mono` also preserves non-paint
 * materials such as feces. A requested outline colour remains authoritative. */
export function resolveGraffitiPaint(plan,options={}){
 const ink=css(options.color??options.inkColor,'#18171b'),seed=graffitiPaintHash(`${plan.writerSeed??plan.seed}:${plan.style}:palette`);
 const choice=typeof options.paintPalette==='string'?GRAFFITI_PALETTES.find(p=>p.id===options.paintPalette):null;
 const palette=choice||GRAFFITI_PALETTES[seed%GRAFFITI_PALETTES.length];
 const filled=FILLED.has(plan.style),mode=options.paintMode||'auto';
 // Economical pixo and a cut stencil remain one-ink processes. Their pigment
 // is chosen by the simulation. A mural treatment can be requested explicitly.
 const colorful=mode==='color'||mode!=='mono'&&(filled||plan.style==='calligraffiti'||plan.style==='blackletter');
 const treatment=GRAFFITI_PAINT_TREATMENTS.includes(options.paintTreatment)?options.paintTreatment:
  GRAFFITI_PAINT_TREATMENTS[graffitiPaintHash(`${plan.writerSeed}:${plan.seed}:finish`)%GRAFFITI_PAINT_TREATMENTS.length];
 // Saturated purchased pigment contributes to the composition; grayscale ink
 // lets the writer's palette speak instead of washing every mural to grey.
 const channel=rgb(ink),saturation=channel?(Math.max(...channel)-Math.min(...channel))/255:0;
 const stops=palette.stops.map(c=>saturation>.22?blend(c,ink,.21):c);
 const outline=css(options.outlineColor,colorful?'#171727':'#17161b');
 return{colorful,filled,hollow:plan.style==='throwup',paletteId:palette.id,treatment:colorful?treatment:'solid',seed,
  ink,outline,shadow:css(options.shadowColor,colorful?'#241b3e':'#151319'),
  stops:colorful?stops:[ink,ink,ink,ink],accent:colorful?palette.accent:ink,
  highlight:colorful?'#fff8e0':ink,keyline:colorful?blend(palette.accent,'#ffffff',.28):outline,
  side:colorful?blend(stops[3],palette.accent,.22):ink};
}

/** One colour field across the whole inscription, including line breaks.
 * Internal pattern masks use this same coordinate space, never reset per glyph. */
export function graffitiFill(ctx,plan,paint){
 if(!paint.colorful||typeof ctx.createLinearGradient!=='function')return paint.colorful?paint.stops[1]:paint.ink;
 const b=plan.bounds,h=Math.max(1,b.height),w=Math.max(1,b.width),diagonal=paint.treatment==='rays';
 const g=ctx.createLinearGradient(b.minX,b.minY,diagonal?b.minX+w*.6:b.minX,b.minY+h);
 const s=paint.stops;
 if(paint.treatment==='chrome'){
  for(const [t,c]of [[0,'#f9fcff'],[.19,'#d7e6ec'],[.43,'#718a9b'],[.49,'#ecfbff'],[.51,s[3]],[.68,s[1]],[.9,'#eafaff'],[1,s[2]]])g.addColorStop(t,c);
 }else if(paint.treatment==='split'){
  for(const [t,c]of [[0,s[0]],[.43,s[1]],[.435,s[3]],[.73,s[2]],[1,s[3]]])g.addColorStop(t,c);
 }else{
  s.forEach((c,i)=>g.addColorStop(i/(s.length-1),c));
 }
 return g;
}

// Called inside a true evenodd face clip. Details are paint masks, so they can
// never fill an eye or escape the measured outer contour. Density is bounded.
export function graffitiFillPattern(ctx,plan,paint,alpha=1,region=null){
 if(!paint.colorful||!plan.bounds||plan.fontSize<12)return;
 const b=plan.bounds,f=plan.fontSize,seed=paint.seed;
 const visible=region||b;
 const n=(i,k=0)=>graffitiPaintHash(`${seed}:${i}:${k}`)/4294967296;
 ctx.lineCap='round';ctx.lineJoin='round';
 if(paint.treatment==='spots'){
  const pitch=Math.max(5,f*.21),cols=Math.min(100,Math.ceil(b.width/pitch)),rows=Math.min(80,Math.ceil(b.height/pitch));
  const x0=Math.max(0,Math.floor((visible.minX-b.minX)/pitch)-1),x1=Math.min(cols,Math.ceil((visible.maxX-b.minX)/pitch)+1);
  const y0=Math.max(0,Math.floor((visible.minY-b.minY)/pitch)-1),y1=Math.min(rows,Math.ceil((visible.maxY-b.minY)/pitch)+1);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*cols+x;if(n(i)>.63)continue;
   const px=b.minX+(x+.25+n(i,1)*.5)*pitch,py=b.minY+(y+.25+n(i,2)*.5)*pitch;
   ctx.fillStyle=n(i,3)>.6?paint.accent:paint.stops[3];ctx.globalAlpha=alpha*(.23+n(i,4)*.25);
   ctx.beginPath();ctx.ellipse?.(px,py,pitch*(.12+n(i,5)*.16),pitch*(.1+n(i,6)*.12),n(i,7)*2,0,Math.PI*2);
   if(!ctx.ellipse)ctx.arc(px,py,pitch*.17,0,Math.PI*2);ctx.fill();
  }
 }else if(paint.treatment==='rays'){
  const ox=b.minX+b.width*.18,oy=b.maxY+f*.32;
  ctx.fillStyle=paint.accent;ctx.globalAlpha=alpha*.24;
  for(let i=0;i<14;i++){
   const angle=-Math.PI+(i/14)*Math.PI,r=Math.max(b.width,b.height)*2;
   ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+Math.cos(angle)*r,oy+Math.sin(angle)*r);
   ctx.lineTo(ox+Math.cos(angle+.035+n(i)*.04)*r,oy+Math.sin(angle+.035+n(i)*.04)*r);ctx.fill();
  }
 }else if(paint.treatment==='bands'){
  ctx.strokeStyle=paint.accent;ctx.globalAlpha=alpha*.45;ctx.lineWidth=Math.max(.7,f*.035);
  const first=Math.max(0,Math.floor((visible.minY-b.minY)/(f*.14))-3),last=Math.min(60,Math.ceil(b.height/(f*.14)),Math.ceil((visible.maxY-b.minY)/(f*.14))+3);
  for(let i=first;i<last;i++){
   const y=b.minY+(i+.5)*f*.14;ctx.beginPath();ctx.moveTo(b.minX,y);
   ctx.bezierCurveTo(b.minX+b.width*.28,y-f*.18,b.minX+b.width*.63,y+f*.16,b.maxX,y-f*.1);ctx.stroke();
  }
 }else if(paint.treatment==='fade'||paint.treatment==='split'){
  // Sparse cut-in spray stripes keep a large smooth fill from looking printed.
  ctx.strokeStyle=paint.accent;ctx.globalAlpha=alpha*.38;ctx.lineWidth=Math.max(.65,f*.025);
  const first=Math.max(0,Math.floor((visible.minX-b.minX)/(f*.55))-1),last=Math.min(24,Math.ceil(b.width/(f*.55)),Math.ceil((visible.maxX-b.minX)/(f*.55))+1);
  for(let i=first;i<last;i++){
   const x=b.minX+(i+.2+n(i)*.3)*f*.55,y=b.minY+b.height*(.38+n(i,1)*.23);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+f*(.12+n(i,2)*.15),y-f*.09);ctx.stroke();
  }
 }
 ctx.globalAlpha=alpha;
}
