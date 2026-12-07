// Additional flag designs share the existing field, pattern, text, and symbol swatches.
export const FLAG_PATTERN_COLLECTIONS=Object.freeze([
 {id:'faixas',label:'Tricolores e faixas',patterns:[
  ['tricolor-horizontal','Tricolor horizontal'],['tricolor-vertical','Tricolor vertical'],['tricolor-diagonal','Tricolor diagonal'],
  ['triband-horizontal','Faixa larga horizontal'],['triband-vertical','Faixa larga vertical'],
  ['stripes-horizontal-fimbriated','Listras horizontais debruadas'],['stripes-vertical-fimbriated','Listras verticais debruadas'],['stripes-canton','Listras com cantão']
 ]},
 {id:'heraldicos',label:'Heráldicos',patterns:[
  ['cross-tricolor','Cruz tricolor'],['nordic-cross-tricolor','Cruz nórdica debruada'],['saltire-fimbriated','Aspa debruada'],['pall-tricolor','Cruz em Y debruada'],
  ['chevron-tricolor','Divisa tricolor'],['tierced-pall','Três campos em Y'],['tierced-pall-inverted','Três campos em Y invertido'],['quartered-tricolor','Quartéis tricolores']
 ]},
 {id:'geometricos',label:'Geométricos',patterns:[
  ['diamond-disc','Losango com disco'],['concentric-diamonds','Losangos concêntricos'],['concentric-rectangles','Molduras concêntricas'],['radiating-tricolor','Raios tricolores'],
  ['stepped-diagonal','Diagonal em degraus'],['stepped-chevron','Divisa em degraus'],['zigzag-horizontal','Zigue-zague horizontal'],['zigzag-vertical','Zigue-zague vertical']
 ]},
 {id:'paisagens',label:'Astros e paisagens',patterns:[
  ['stars-circle','Círculo de estrelas'],['stars-arc','Arco de estrelas'],['southern-cross','Cruzeiro'],['constellation','Constelação'],
  ['rising-sun','Sol nascente com raios'],['waves-sun','Sol sobre ondas'],['mountain-range','Cordilheira'],['mountain-snow','Montanhas nevadas']
 ]}
].map(collection=>Object.freeze({...collection,patterns:Object.freeze(collection.patterns.map(([id,label])=>Object.freeze({id,label})))})));

export const ADDITIONAL_FLAG_BACKGROUNDS=Object.freeze(FLAG_PATTERN_COLLECTIONS.flatMap(collection=>collection.patterns.map(pattern=>pattern.id)));
const additionalPatterns=new Set(ADDITIONAL_FLAG_BACKGROUNDS);

export function drawAdditionalFlagBackground(ctx,flag,x,y,w,h){
 const style=flag.backgroundStyle;if(!additionalPatterns.has(style))return false;
 const colors=flag.colors||[],field=flag.background,pattern=colors[1]||flag.foreground,third=colors[2]||field,fourth=colors[3]||pattern;
 const polygon=(points,color=pattern)=>{ctx.fillStyle=color;ctx.beginPath();points.forEach(([px,py],i)=>i?ctx.lineTo(x+px*w,y+py*h):ctx.moveTo(x+px*w,y+py*h));ctx.closePath();ctx.fill();};
 const rect=(px,py,pw,ph,color=pattern)=>{ctx.fillStyle=color;ctx.fillRect(x+px*w,y+py*h,pw*w,ph*h);};
 const circle=(px,py,r,color=pattern)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+px*w,y+py*h,Math.min(w,h)*r,0,Math.PI*2);ctx.fill();};
 const star=(px,py,r,color=pattern)=>{ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,radius=Math.min(w,h)*r*(i%2?.44:1),sx=x+px*w+Math.cos(a)*radius,sy=y+py*h+Math.sin(a)*radius;if(i)ctx.lineTo(sx,sy);else ctx.moveTo(sx,sy);}ctx.closePath();ctx.fill();};
 const line=(points,width,color)=>{ctx.save();ctx.strokeStyle=color;ctx.lineWidth=Math.min(w,h)*width;ctx.lineJoin='miter';ctx.beginPath();points.forEach(([px,py],i)=>i?ctx.lineTo(x+px*w,y+py*h):ctx.moveTo(x+px*w,y+py*h));ctx.stroke();ctx.restore();};
 if(style==='tricolor-horizontal'||style==='tricolor-vertical'){
  if(style.endsWith('horizontal')){rect(0,1/3,1,1/3);rect(0,2/3,1,1/3,third);}else{rect(1/3,0,1/3,1);rect(2/3,0,1/3,1,third);}return true;
 }
 if(style==='tricolor-diagonal'){
  polygon([[.35,1],[1,.35],[1,1]],third);polygon([[0,.65],[.65,0],[1,0],[1,.35],[.35,1],[0,1]]);return true;
 }
 if(style==='triband-horizontal'||style==='triband-vertical'){
  if(style.endsWith('horizontal')){rect(0,.21,1,.58,third);rect(0,.25,1,.5);}else{rect(.21,0,.58,1,third);rect(.25,0,.5,1);}return true;
 }
 if(style==='stripes-horizontal-fimbriated'||style==='stripes-vertical-fimbriated'){
  const horizontal=style.includes('horizontal');for(const start of [.2,.6]){if(horizontal){rect(0,start-.025,1,.25,third);rect(0,start,1,.2);}else{rect(start-.025,0,.25,1,third);rect(start,0,.2,1);}}return true;
 }
 if(style==='stripes-canton'){
  for(let i=1;i<7;i+=2)rect(0,i/7,1,1/7);rect(0,0,.46,.57,third);star(.23,.285,.16,fourth);return true;
 }
 if(style==='cross-tricolor'||style==='nordic-cross-tricolor'){
  const cx=style==='cross-tricolor'?.5:.35;rect(cx-.105,0,.21,1,third);rect(0,.35,1,.3,third);rect(cx-.06,0,.12,1);rect(0,.42,1,.16);return true;
 }
 if(style==='saltire-fimbriated'){
  for(const [width,color]of [[.22,third],[.1,pattern]]){line([[0,0],[1,1]],width,color);line([[0,1],[1,0]],width,color);}return true;
 }
 if(style==='pall-tricolor'){
  for(const [width,color]of [[.24,third],[.11,pattern]]){line([[0,0],[.44,.5],[0,1]],width,color);line([[.44,.5],[1,.5]],width,color);}return true;
 }
 if(style==='chevron-tricolor'){
  polygon([[0,0],[.18,0],[.68,.5],[.18,1],[0,1],[.5,.5]],third);polygon([[0,0],[.09,0],[.59,.5],[.09,1],[0,1],[.5,.5]]);return true;
 }
 if(style==='tierced-pall'||style==='tierced-pall-inverted'){
  if(style.endsWith('inverted')){polygon([[0,0],[.5,.5],[.5,1],[0,1]]);polygon([[1,0],[.5,.5],[.5,1],[1,1]],third);}else{polygon([[0,0],[.5,0],[.5,.5],[0,1]]);polygon([[.5,0],[1,0],[1,1],[.5,.5]],third);}return true;
 }
 if(style==='quartered-tricolor'){
  rect(0,0,.5,.5);rect(.5,.5,.5,.5);rect(.46,0,.08,1,third);rect(0,.44,1,.12,third);return true;
 }
 if(style==='diamond-disc'||style==='concentric-diamonds'){
  polygon([[.5,.06],[.94,.5],[.5,.94],[.06,.5]]);if(style==='diamond-disc')circle(.5,.5,.27,third);else{polygon([[.5,.2],[.8,.5],[.5,.8],[.2,.5]],third);polygon([[.5,.34],[.66,.5],[.5,.66],[.34,.5]],fourth);}return true;
 }
 if(style==='concentric-rectangles'){
  rect(.06,.08,.88,.84);rect(.14,.2,.72,.6,third);rect(.23,.33,.54,.34,field);return true;
 }
 if(style==='radiating-tricolor'){
  const cx=x+w*.24,cy=y+h*.5,r=Math.hypot(w,h)*2;for(let i=0;i<12;i++){const a=-Math.PI+i*Math.PI/6,b=a+Math.PI/6;ctx.fillStyle=[field,pattern,third][i%3];ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(b)*r,cy+Math.sin(b)*r);ctx.closePath();ctx.fill();}circle(.24,.5,.16,fourth);return true;
 }
 if(style==='stepped-diagonal'){
  for(let i=0;i<6;i++){const top=1-(i+1)/6;rect(i/6,top,1/6,1-top);rect(i/6,top,1/6,.065,third);}return true;
 }
 if(style==='stepped-chevron'){
  for(let i=0;i<5;i++){const start=.12+i*.075;rect(start,i*.1,.15,.1,third);rect(start,.9-i*.1,.15,.1,third);rect(start+.035,i*.1,.08,.1);rect(start+.035,.9-i*.1,.08,.1);}return true;
 }
 if(style==='zigzag-horizontal'||style==='zigzag-vertical'){
  const vertical=style.endsWith('vertical');for(const [base,color]of [[.22,pattern],[.58,third]]){const points=[];for(let i=0;i<=12;i++)points.push([i/12,base+(i%2?.1:0)]);for(let i=12;i>=0;i--)points.push([i/12,base+.18+(i%2?.1:0)]);polygon(vertical?points.map(([px,py])=>[py,px]):points,color);}return true;
 }
 if(style==='stars-circle'||style==='stars-arc'){
  const arc=style==='stars-arc',count=arc?7:12;for(let i=0;i<count;i++){const a=arc?Math.PI+i*Math.PI/(count-1):-Math.PI/2+i*Math.PI*2/count;star(.5+Math.cos(a)*.34,.5+Math.sin(a)*.35,.065,i%3===0?third:pattern);}if(arc)rect(.18,.72,.64,.1,third);return true;
 }
 if(style==='southern-cross'||style==='constellation'){
  const positions=style==='southern-cross'?[[.5,.16,.09],[.28,.43,.08],[.72,.4,.08],[.5,.82,.11],[.63,.6,.055]]:[[.18,.24,.07],[.4,.18,.09],[.68,.32,.065],[.8,.7,.1],[.5,.79,.075],[.28,.55,.06]];
  if(style==='constellation')line(positions.map(([px,py])=>[px,py]),.018,third);positions.forEach(([px,py,r],i)=>star(px,py,r,i===positions.length-1?third:pattern));return true;
 }
 if(style==='rising-sun'||style==='waves-sun'){
  const horizon=style==='rising-sun'?.7:.65;if(style==='rising-sun'){for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/9,b=a+Math.PI/18;polygon([[.5,horizon],[.5+Math.cos(a)*1.5,horizon+Math.sin(a)*1.5],[.5+Math.cos(b)*1.5,horizon+Math.sin(b)*1.5]],third);}}
  circle(.5,horizon,.28);rect(0,horizon,1,1-horizon,third);
  if(style==='waves-sun'){for(const base of [.72,.87]){const points=[];for(let i=0;i<=32;i++)points.push([i/32,base+Math.sin(i/32*Math.PI*4)*.035]);for(let i=32;i>=0;i--)points.push([i/32,base+.055+Math.sin(i/32*Math.PI*4)*.035]);polygon(points,fourth);}}else rect(0,.85,1,.055,fourth);return true;
 }
 if(style==='mountain-range'||style==='mountain-snow'){
  const peaks=[[.04,.76],[.27,.25],[.5,.76],[.72,.16],[.98,.76]];polygon([[0,1],[0,.76],...peaks,[1,.76],[1,1]]);
  if(style==='mountain-snow'){polygon([[.27,.25],[.15,.52],[.24,.47],[.29,.55],[.33,.48],[.39,.52]],third);polygon([[.72,.16],[.59,.5],[.69,.43],[.75,.51],[.79,.43],[.86,.5]],third);}else circle(.82,.22,.12,third);
  polygon([[0,.86],[.2,.74],[.44,.9],[.65,.72],[1,.86],[1,1],[0,1]],fourth);return true;
 }
 return false;
}
