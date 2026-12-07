// Canvas text is normally drawn with partially transparent edge pixels. Turn
// its glyph mask into opaque pixels so text stays crisp on pixel-art surfaces.
export function drawPixelText(ctx,text,x,y,maxWidth,colorForPixel=null,outline=null,alphaThreshold=144){
  const value=String(text),fontSize=Number.parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1]||'16'),width=Math.max(1,Math.ceil(Math.min(maxWidth??ctx.measureText(value).width+4,ctx.canvas.width))),height=Math.max(1,Math.ceil(fontSize*1.8+6)),canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const mask=canvas.getContext('2d');mask.font=ctx.font;mask.textAlign=ctx.textAlign;mask.textBaseline=ctx.textBaseline;mask.direction=ctx.direction;mask.fillStyle='#fff';
  const align=ctx.textAlign==='center'?width/2:['right','end'].includes(ctx.textAlign)?width-2:2,baseline=ctx.textBaseline==='middle'?height/2:['top','hanging'].includes(ctx.textBaseline)?2:ctx.textBaseline==='bottom'||ctx.textBaseline==='ideographic'?height-2:Math.min(height-2,fontSize+2);
  if(maxWidth==null)mask.fillText(value,align,baseline);else mask.fillText(value,align,baseline,maxWidth);
  const pixels=mask.getImageData(0,0,canvas.width,canvas.height),data=pixels.data,threshold=Number.isFinite(alphaThreshold)?Math.max(1,Math.min(255,alphaThreshold)):144;
  for(let i=0;i<data.length;i+=4){if(data[i+3]>=threshold){data[i]=data[i+1]=data[i+2]=255;data[i+3]=255;}else data[i+3]=0;}
  const left=ctx.textAlign==='center'?x-width/2:['right','end'].includes(ctx.textAlign)?x-width+2:x-2;
  const outlineWidth=typeof outline?.color==='string'?Math.min(6,Math.max(0,Math.round(Number(outline.width)||0))):0;
  let outlineCanvas;
  if(outlineWidth){
    // Expand only opaque glyph pixels; the surrounding field stays visible.
    outlineCanvas=document.createElement('canvas');outlineCanvas.width=width+outlineWidth*2;outlineCanvas.height=height+outlineWidth*2;
    const outlineMask=outlineCanvas.getContext('2d'),outlinePixels=outlineMask.createImageData(outlineCanvas.width,outlineCanvas.height);
    for(let i=0;i<data.length;i+=4)if(data[i+3]){
      const px=(i/4)%width+outlineWidth,py=Math.floor(i/4/width)+outlineWidth;
      for(let dy=-outlineWidth;dy<=outlineWidth;dy++)for(let dx=-outlineWidth;dx<=outlineWidth;dx++){
        const offset=((py+dy)*outlineCanvas.width+px+dx)*4;outlinePixels.data[offset]=outlinePixels.data[offset+1]=outlinePixels.data[offset+2]=outlinePixels.data[offset+3]=255;
      }
    }
    outlineMask.putImageData(outlinePixels,0,0);outlineMask.globalCompositeOperation='source-in';outlineMask.fillStyle=outline.color;outlineMask.fillRect(0,0,outlineCanvas.width,outlineCanvas.height);
  }
  if(colorForPixel){
    for(let i=0;i<data.length;i+=4)if(data[i+3]){const color=colorForPixel(left+(i/4)%width+.5,y-baseline+Math.floor(i/4/width)+.5);data[i]=color[0];data[i+1]=color[1];data[i+2]=color[2];}
    mask.putImageData(pixels,0,0);
  }else{mask.putImageData(pixels,0,0);mask.globalCompositeOperation='source-in';mask.fillStyle=ctx.fillStyle;mask.fillRect(0,0,canvas.width,canvas.height);}
  ctx.save();ctx.imageSmoothingEnabled=false;if(outlineCanvas)ctx.drawImage(outlineCanvas,left-outlineWidth,y-baseline-outlineWidth);ctx.drawImage(canvas,left,y-baseline);ctx.restore();
}
