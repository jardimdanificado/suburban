import {getClothingPrintLayout} from './city_clothing_layouts.js';

const imageSources=new Map();
// Images stay in the renderer; the simulation stores only the captured PNG.
export function clothingPhotoImage(photo,onReady=null){
  if(!photo?.dataURL||typeof Image==='undefined')return null;
  let entry=imageSources.get(photo.dataURL);
  if(!entry){
    const image=new Image();entry={image,callbacks:new Set()};imageSources.set(photo.dataURL,entry);
    image.onload=()=>{for(const callback of entry.callbacks)callback();entry.callbacks.clear();};
    image.onerror=()=>entry.callbacks.clear();image.src=photo.dataURL;
    if(imageSources.size>48)imageSources.delete(imageSources.keys().next().value);
  }
  if(entry.image.complete&&entry.image.naturalWidth)return entry.image;
  if(onReady)entry.callbacks.add(onReady);return null;
}

function picture(ctx,image,box,fit){
  const sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height;
  if(!(sw>0&&sh>0))return;
  const scale=fit==='contain'?Math.min(box.w/sw,box.h/sh):Math.max(box.w/sw,box.h/sh);
  const dw=sw*scale,dh=sh*scale;
  ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();ctx.imageSmoothingEnabled=false;
  if(fit==='contain')ctx.drawImage(image,0,0,sw,sh,box.x+(box.w-dw)/2,box.y+(box.h-dh)/2,dw,dh);
  else{const cw=box.w/scale,ch=box.h/scale;ctx.drawImage(image,(sw-cw)/2,(sh-ch)/2,cw,ch,box.x,box.y,box.w,box.h);}
  ctx.restore();
}
function caption(ctx,value,x,y,w,h,color){
  if(!value||h<1)return;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
  let size=Math.max(1,Math.floor(h*.64));
  ctx.font=`bold ${size}px sans-serif`;
  while(size>1&&ctx.measureText(value).width>w*.94){size--;ctx.font=`bold ${size}px sans-serif`;}
  ctx.fillText(value,x+w/2,y+h/2,w*.94);
  ctx.restore();
}

/** Compose a saved photograph onto one garment panel. Photographs keep their
 * aspect ratio and identity; unprinted panels remain plain fabric. */
export function drawClothingPhotoPanel(ctx,artPrint,surface,x,y,w,h,pictureCanvas){
  const background=artPrint.background||artPrint.partyFlag?.background||'#f3eee3';
  ctx.fillStyle=background;ctx.fillRect(x,y,w,h);
  const layout=getClothingPrintLayout(artPrint.layoutId);
  const images=Array.isArray(pictureCanvas)?pictureCanvas:[pictureCanvas];
  const campaign=artPrint.picture?.kind==='candidate',data=artPrint.picture?.data||{},photo=artPrint.picture?.photo;
  for(const [index,slot]of (layout?.imageSlots||[]).entries()){
    if(slot.surface!==surface)continue;
    const image=images[index%images.length];if(!image)continue;
    const box={x:x+slot.x*w,y:y+slot.y*h,w:slot.w*w,h:slot.h*h},band=box.h*(campaign?.24:.15),ink='#23312d';
    ctx.fillStyle='#f5efdf';ctx.fillRect(box.x,box.y,box.w,box.h);
    // Campaign layouts must preserve the face in wide or shallow frames too.
    picture(ctx,image,{...box,h:box.h-band},campaign?'contain':slot.fit);
    if(campaign){
      caption(ctx,String(data.candidateName||artPrint.candidateName||''),box.x,box.y+box.h-band,box.w,band*.5,ink);
      const number=data.candidateNumber??artPrint.candidateNumber??data.partyNumber??'';
      caption(ctx,String(number),box.x,box.y+box.h-band*.5,box.w,band*.5,ink);
    }else{
      const minute=photo?.capturedAt,title=photo?.title||photo?.place?.label||artPrint.message||'';
      const moment=Number.isFinite(minute)?`D${Math.floor(minute/1440)+1} ${String(Math.floor(minute%1440/60)).padStart(2,'0')}:${String(Math.floor(minute%60)).padStart(2,'0')}`:'';
      caption(ctx,[title,moment].filter(Boolean).join(' · '),box.x,box.y+box.h-band,box.w,band,ink);
    }
  }
}
