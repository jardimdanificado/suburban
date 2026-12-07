import {drawPixelText} from './pixel_text.js?v=pixel-text-3';

// The same faces used by the game's interface and street lettering.
export const FLAG_TEXT_FONTS=Object.freeze([
 {id:'monospace',label:'Monoespaçada',family:'monospace',weight:700},
 {id:'jetbrains-mono',label:'JetBrains Mono',family:'"JetBrains Mono", monospace',weight:700,web:true},
 {id:'black-ops-one',label:'Black Ops One',family:'"Black Ops One", Impact, fantasy',weight:400,web:true},
 {id:'permanent-marker',label:'Permanent Marker',family:'"Permanent Marker", cursive',weight:400,web:true},
 {id:'press-start-2p',label:'Press Start 2P',family:'"Press Start 2P", monospace',weight:400,web:true},
 {id:'rubik-bubbles',label:'Rubik Bubbles',family:'"Rubik Bubbles", fantasy',weight:400,web:true},
 {id:'sedgwick-ave-display',label:'Sedgwick Ave Display',family:'"Sedgwick Ave Display", cursive',weight:400,web:true},
 {id:'vt323',label:'VT323',family:'"VT323", monospace',weight:400,web:true},
 {id:'georgia',label:'Georgia',family:'Georgia, serif',weight:700},
 {id:'tahoma',label:'Tahoma',family:'Tahoma, Verdana, sans-serif',weight:700},
 {id:'impact',label:'Impact',family:'Impact, sans-serif',weight:400}
].map(Object.freeze));
const fontFace=id=>FLAG_TEXT_FONTS.find(font=>font.id===id)||FLAG_TEXT_FONTS[0];
const fontSpec=(size,id)=>{const font=fontFace(id);return `${font.weight} ${size}px ${font.family}`;};
const pendingFonts=new Map();
function requestFlagFont(id,value,onReady){
 const font=fontFace(id),fonts=globalThis.document?.fonts;
 if(!font.web||!fonts?.check||!fonts?.load)return;
 const spec=fontSpec(16,id);if(fonts.check(spec,value))return;
 const key=`${id}:${value}`;let request=pendingFonts.get(key);
 if(!request){
  request={callbacks:new Set()};pendingFonts.set(key,request);
  Promise.resolve(fonts.load(spec,value)).then(loaded=>{
   pendingFonts.delete(key);if(loaded.length)for(const callback of request.callbacks)callback();
  },()=>pendingFonts.delete(key));
 }
 if(typeof onReady==='function')request.callbacks.add(onReady);
}

const normalize=value=>String(value??'').replace(/\s+/g,' ').trim();
const emptyLayout=()=>({lines:[],fontSize:0,lineHeight:0});
const validColor=color=>typeof color==='string'&&/^#[\da-f]{6}$/i.test(color);
const uniqueColors=colors=>[...new Set(colors.filter(validColor).map(color=>color.toLowerCase()))];
const luminance=color=>{
 const rgb=[1,3,5].map(index=>parseInt(color.slice(index,index+2),16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
};
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const attachedWords=new Set(['a','à','as','às','o','os','e','ou','de','da','das','do','dos','em','na','nas','no','nos','com','sem','por','para','pelo','pelos','pela','pelas','um','uma','uns','umas','ao','aos']);

function balancedLines(ctx,words,width,count){
 if(count<2)return [words.join(' ')];
 const states=Array.from({length:count+1},()=>Array(words.length+1).fill(null));states[0][0]={score:0,lines:[]};
 for(let line=1;line<=count;line++)for(let end=line;end<=words.length;end++)for(let start=end-1;start>=line-1;start--){
  const measured=ctx.measureText(words.slice(start,end).join(' ')).width;if(measured>width+1e-6)break;
  const previous=states[line-1][start];if(!previous)continue;
  const ratio=measured/width,last=line===count&&end===words.length,attached=attachedWords.has(words[end-1].toLocaleLowerCase('pt-BR').replace(/[.,;:!?]+$/,''));
  // Balance line lengths without leaving a linking word detached from its phrase.
  const score=previous.score+(1-ratio)**2+(!last&&attached?.4:0)+(last&&ratio<.3?1:0);
  if(!states[line][end]||score<states[line][end].score-1e-9)states[line][end]={score,lines:[...previous.lines,words.slice(start,end).join(' ')]};
 }
 return states[count][words.length]?.lines;
}

/** Fit the complete wording with word breaks, at most three lines, and no horizontal scaling. */
export function layoutFlagText(ctx,value,width,height,font){
 const normalized=normalize(value);
 if(!normalized||![width,height].every(Number.isFinite)||width<=0||height<3.6)return emptyLayout();
 const words=normalized.split(' ');
 const fit=size=>{
  const lineHeight=size*1.2;
  if(lineHeight>height)return null;
  ctx.font=fontSpec(size,font);
  const lines=[];let current='';
  for(const word of words){
   if(ctx.measureText(word).width>width)return null;
   const next=current?`${current} ${word}`:word;
   if(ctx.measureText(next).width<=width)current=next;
   else{lines.push(current);current=word;if(lines.length>=3)return null;}
  }
  if(current)lines.push(current);
  return lines.length*lineHeight<=height?{lines,fontSize:size,lineHeight}:null;
 };
 ctx.save();
 try{
  let low=3,high=Math.floor(height/1.2),best=null;
  while(low<=high){const size=Math.floor((low+high)/2),layout=fit(size);if(layout){best=layout;low=size+1;}else high=size-1;}
  if(!best)return emptyLayout();
  ctx.font=fontSpec(best.fontSize,font);
  return {...best,lines:balancedLines(ctx,words,width,best.lines.length)||best.lines};
 }finally{ctx.restore();}
}

function sampleField(ctx,lines,lineWidths,lineLefts,lineHeight,field){
 if(typeof ctx.getTransform!=='function'||typeof ctx.getImageData!=='function')return[field];
 const transform=ctx.getTransform(),point=(x,y)=>typeof transform.transformPoint==='function'?transform.transformPoint({x,y}):{x:transform.a*x+transform.c*y+transform.e,y:transform.b*x+transform.d*y+transform.f};
 const leftEdge=Math.min(...lineLefts),rightEdge=Math.max(...lineLefts.map((left,index)=>left+lineWidths[index])),height=lines.length*lineHeight,corners=[[leftEdge,-height/2],[rightEdge,-height/2],[leftEdge,height/2],[rightEdge,height/2]].map(([x,y])=>point(x,y));
 const left=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.x)))),top=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.y)))),right=Math.min(ctx.canvas.width,Math.ceil(Math.max(...corners.map(p=>p.x)))),bottom=Math.min(ctx.canvas.height,Math.ceil(Math.max(...corners.map(p=>p.y))));
 if(!(right>left&&bottom>top))return[field];
 let pixels;try{pixels=ctx.getImageData(left,top,right-left,bottom-top).data;}catch{return[field];}
 const counts=new Map();let total=0;
 for(let line=0;line<lines.length;line++){
  const columns=Math.max(2,Math.min(64,Math.ceil(lineWidths[line]))),rows=Math.max(2,Math.min(16,Math.ceil(lineHeight)));
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
   const p=point(lineLefts[line]+(column+.5)*lineWidths[line]/columns,-height/2+line*lineHeight+(row+.5)*lineHeight/rows),px=Math.floor(p.x)-left,py=Math.floor(p.y)-top;
   if(px<0||py<0||px>=right-left||py>=bottom-top)continue;
   const index=(py*(right-left)+px)*4;if(pixels[index+3]<128)continue;
   const color='#'+[pixels[index],pixels[index+1],pixels[index+2]].map(value=>value.toString(16).padStart(2,'0')).join('');
   counts.set(color,(counts.get(color)||0)+1);total++;
  }
 }
 const significant=[...counts].filter(([,count])=>count>=Math.max(1,total*.015)).map(([color])=>color);
 return significant.length?significant:[field];
}

/** Keep one ink, using a thin outline or a backing when the field requires it. */
export function drawFlagText(ctx,text,flag,x,y,w,h,onReady=null){
 const value=normalize(text?.value);
 if(!value||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return;
 requestFlagFont(text.font,value,onReady);
 const rotation=Number.isFinite(text.rotation)?text.rotation:0,vertical=Math.abs(Math.sin(rotation))>.5;
 const direct=text.panel==='none',padding=(size,limit)=>Math.min(limit,size*(direct?.06:.025));
 let width=vertical?h:w,height=vertical?w:h,scale=1,paddingX=padding(width,direct?3:1),paddingY=padding(height,direct?2:.6),contentWidth=width-paddingX*2,contentHeight=height-paddingY*2,layout=layoutFlagText(ctx,value,contentWidth,contentHeight,text.font);
 if(!layout.lines.length){
  if(![text.w,text.h].every(value=>Number.isFinite(value)&&value>0&&value<=1))return;
  scale=Math.max(1,120*text.w/w,76*text.h/h);if(!Number.isFinite(scale)||scale<=1)return;
  // Small flag previews retain the complete label using the canonical design scale.
  width*=scale;height*=scale;paddingX=padding(width,direct?3:1);paddingY=padding(height,direct?2:.6);contentWidth=width-paddingX*2;contentHeight=height-paddingY*2;
  layout=layoutFlagText(ctx,value,contentWidth,contentHeight,text.font);if(!layout.lines.length)return;
 }
 ctx.save();
 try{
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.translate(x+w/2,y+h/2);if(rotation)ctx.rotate(rotation);if(scale>1)ctx.scale(1/scale,1/scale);
  const align=['left','right'].includes(text.align)?text.align:'center',anchor=align==='left'?-contentWidth/2:align==='right'?contentWidth/2:0;
  ctx.font=fontSpec(layout.fontSize,text.font);ctx.textAlign=align;ctx.textBaseline='middle';ctx.imageSmoothingEnabled=false;
  const palette=uniqueColors([flag?.background,...(flag?.colors||[])]),field=validColor(flag?.background)?flag.background.toLowerCase():palette[0]||'#000000',candidates=uniqueColors([text.color,...(flag?.colors||[]),flag?.foreground,'#ffffff','#000000']),lineWidths=layout.lines.map(line=>ctx.measureText(line).width),lineLefts=lineWidths.map(width=>align==='left'?anchor:align==='right'?anchor-width:-width/2),band=text.panel==='band',sampled=band?[field]:sampleField(ctx,layout.lines,lineWidths,lineLefts,layout.lineHeight,field);
  let ink=band?null:candidates.find(color=>sampled.every(background=>contrast(color,background)>=4.5)),outline;
  if(!ink){
   let best={score:0,background:field,ink:'#ffffff'};
   for(const background of palette.length?palette:[field])for(const color of candidates){const score=contrast(color,background);if(score>best.score)best={score,background,ink:color};}
   ink=best.ink;
   if(text.panel==='none')outline={color:best.background,width:Math.max(1,Math.min(3,Math.round(layout.fontSize*.07)))};
   else{
    ctx.fillStyle=best.background;
    const backingWidth=band?width:Math.min(width,Math.max(...lineWidths)+paddingX*2),backingHeight=band?height:Math.min(height,layout.lines.length*layout.lineHeight+paddingY*2),backingLeft=align==='left'?-width/2:align==='right'?width/2-backingWidth:-backingWidth/2;
    ctx.fillRect(backingLeft,-backingHeight/2,backingWidth,backingHeight);
   }
  }
  ctx.fillStyle=ink;
  const totalHeight=layout.lines.length*layout.lineHeight;
  for(let index=0;index<layout.lines.length;index++){
   const lineY=-totalHeight/2+(index+.5)*layout.lineHeight;
   // A rotated box can be longer than the destination canvas is wide.
   // Give the pixel mask its own surface in that case so no wording is clipped.
   if(contentWidth>ctx.canvas.width){
    const margin=outline?.width||0,canvas=document.createElement('canvas');canvas.width=Math.ceil(contentWidth)+margin*2;canvas.height=Math.ceil(layout.lineHeight)+margin*2;
    const target=canvas.getContext('2d');target.font=ctx.font;target.textAlign=align;target.textBaseline='middle';target.fillStyle=ink;
    drawPixelText(target,layout.lines[index],align==='left'?margin:align==='right'?canvas.width-margin:canvas.width/2,canvas.height/2,contentWidth,null,outline,96);
    ctx.drawImage(canvas,align==='left'?anchor-margin:align==='right'?anchor-canvas.width+margin:-canvas.width/2,lineY-canvas.height/2);
   }else drawPixelText(ctx,layout.lines[index],anchor,lineY,contentWidth,null,outline,96);
  }
 }finally{ctx.restore();}
}
