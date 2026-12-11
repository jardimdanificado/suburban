import {drawPartyFlag} from './city_party_flags.js';
import {campaignCanvasAspect,campaignFormatId,campaignIdentity,campaignPromiseLines,campaignTicketLines,readableCampaignInk} from './city_campaign_identity.js';

const MIN_FONT=8;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function wrapCampaignText(ctx,value,width){
  const words=String(value??'').trim().split(/\s+/).filter(Boolean),lines=[];
  if(!words.length)return lines;
  let line='';
  const addLongWord=word=>{
    let chunk='';
    for(const character of [...word]){
      const next=chunk+character;
      if(chunk&&ctx.measureText(next).width>width){lines.push(chunk);chunk=character;}
      else chunk=next;
    }
    return chunk;
  };
  for(const word of words){
    const next=line?`${line} ${word}`:word;
    if(ctx.measureText(next).width<=width){line=next;continue;}
    if(line){lines.push(line);line='';}
    if(ctx.measureText(word).width<=width)line=word;
    else line=addLongWord(word);
  }
  if(line)lines.push(line);
  return lines;
}

/** Choose type size from measured Canvas glyphs and wrap without clipping or horizontal scaling. */
export function fitCampaignText(ctx,value,box,{maxSize=48,minSize=MIN_FONT,weight='700',family='Arial, Helvetica, sans-serif',lineFactor=1.12,align='left',color='#172334',singleLine=false}={}){
  const text=String(value??'').trim(),x=Number(box?.x)||0,y=Number(box?.y)||0,width=Math.max(1,Number(box?.w)||1),height=Math.max(1,Number(box?.h)||1);
  if(!text)return {lines:[],fontSize:0,drawn:false};
  let chosen=null;
  for(let size=Math.floor(Math.max(minSize,maxSize));size>=minSize;size--){
    ctx.font=`${weight} ${size}px ${family}`;
    const lines=singleLine?[text]:wrapCampaignText(ctx,text,width);
    if(lines.length*size*lineFactor<=height&&lines.every(line=>ctx.measureText(line).width<=width+.01)){chosen={size,lines};break;}
  }
  if(!chosen){
    for(let size=minSize-1;size>=1;size--){
      ctx.font=`${weight} ${size}px ${family}`;
      const lines=singleLine?[text]:wrapCampaignText(ctx,text,width);
      if(lines.length*size*lineFactor<=height&&lines.every(line=>ctx.measureText(line).width<=width+.01)){chosen={size,lines};break;}
    }
    chosen??={size:1,lines:[]};
  }
  const lineHeight=chosen.size*lineFactor,top=y+(height-chosen.lines.length*lineHeight)/2;
  ctx.font=`${weight} ${chosen.size}px ${family}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  const anchor=align==='center'?x+width/2:align==='right'?x+width:x;
  chosen.lines.forEach((line,index)=>ctx.fillText(line,anchor,top+lineHeight*(index+.5)));
  return {lines:chosen.lines,fontSize:chosen.size,drawn:chosen.lines.length>0};
}

function roundRect(ctx,x,y,w,h,r){
  const radius=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+radius,y);ctx.lineTo(x+w-radius,y);ctx.quadraticCurveTo(x+w,y,x+w,y+radius);
  ctx.lineTo(x+w,y+h-radius);ctx.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);ctx.lineTo(x+radius,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-radius);
  ctx.lineTo(x,y+radius);ctx.quadraticCurveTo(x,y,x+radius,y);ctx.closePath();
}

function drawMotif(ctx,identity,w,h){
  const accent=identity.signature;
  ctx.save();ctx.globalAlpha=.14;ctx.fillStyle=accent;
  if(identity.family===0){ctx.beginPath();ctx.arc(w*.94,h*.08,Math.min(w,h)*.34,0,Math.PI*2);ctx.fill();}
  else if(identity.family===1){ctx.beginPath();ctx.moveTo(w*.65,0);ctx.lineTo(w,0);ctx.lineTo(w,h*.55);ctx.closePath();ctx.fill();}
  else if(identity.family===2){ctx.fillRect(0,0,w*.035,h);ctx.fillRect(w*.965,0,w*.035,h);}
  else{for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(w*(.79+i*.07),h*.1,Math.max(2,h*.012),0,Math.PI*2);ctx.fill();}}
  ctx.restore();
}

function drawBase(ctx,data,identity,w,h){
  ctx.fillStyle=identity.paper;ctx.fillRect(0,0,w,h);drawMotif(ctx,identity,w,h);
  const band=Math.max(8,Math.min(h*.085,w*.09));ctx.fillStyle=identity.background;ctx.fillRect(0,0,w,band);
  ctx.fillStyle=identity.signature;ctx.fillRect(0,h-band*.65,w,band*.65);
  ctx.strokeStyle='rgba(23,35,52,.12)';ctx.lineWidth=Math.max(1,Math.min(w,h)*.006);ctx.strokeRect(ctx.lineWidth/2,ctx.lineWidth/2,w-ctx.lineWidth,h-ctx.lineWidth);
}

function drawPartyMark(ctx,data,identity,w,h,onReady){
  if(!data.flag)return;
  const fw=Math.min(w*.2,h*.16),fh=fw*.62,x=w*.06,y=h*.045;
  ctx.save();ctx.fillStyle='#ffffff';roundRect(ctx,x-2,y-2,fw+4,fh+4,Math.min(fw,fh)*.12);ctx.fill();ctx.clip();
  drawPartyFlag(ctx,data.flag,x,y,fw,fh,onReady,{border:false});ctx.restore();
}

function drawRole(ctx,data,identity,x,y,w,h,{color=identity.muted}={}){
  const role=String(data.candidateRole||data.officeLabel||data.roleLabel||'PREFEITO').trim().toLocaleUpperCase('pt-BR');
  fitCampaignText(ctx,role,{x,y,w,h},{maxSize:clamp(h*.62,10,24),minSize:9,weight:'700',family:identity.readingFont,color});
}

function drawNumber(ctx,data,identity,x,y,w,h,{size=null,ink=null}={}){
  const number=String(data.candidateNumber??data.partyNumber??'').trim();
  if(!number)return;
  const padding=Math.min(w,h)*.08;ctx.fillStyle=identity.background;roundRect(ctx,x,y,w,h,Math.min(12,h*.14));ctx.fill();
  fitCampaignText(ctx,number,{x:x+padding,y:y+padding*.4,w:w-padding*2,h:h-padding*.8},{maxSize:size||h*.83,minSize:8,weight:'900',family:identity.numberFont,color:ink||readableCampaignInk(identity.background),align:'center',lineFactor:1.05,singleLine:true});
}

function drawPortrait(ctx,portrait,x,y,w,h,{circle=false,onReady=null}={}){
  ctx.save();ctx.fillStyle='#ffffff';
  if(circle){ctx.beginPath();ctx.arc(x+w/2,y+h/2,Math.min(w,h)/2,0,Math.PI*2);ctx.fill();ctx.clip();}
  else{roundRect(ctx,x,y,w,h,Math.min(w,h)*.055);ctx.fill();ctx.clip();}
  if(portrait){
    const sourceW=Number(portrait.width)||132,sourceH=Number(portrait.height)||174,scale=Math.min(w/sourceW,h/sourceH),drawW=sourceW*scale,drawH=sourceH*scale;
    ctx.drawImage(portrait,x+(w-drawW)/2,y+(h-drawH)/2,drawW,drawH);
  }
  else{ctx.fillStyle='rgba(38,54,74,.12)';ctx.fillRect(x,y,w,h);}
  ctx.restore();
}

function drawName(ctx,data,identity,x,y,w,h,{maxSize=null,align='left',color=identity.paperInk}={}){
  const name=String(data.candidateName||'CANDIDATO').trim();
  return fitCampaignText(ctx,name,{x,y,w,h},{maxSize:maxSize||Math.min(h*.7,w*.13),minSize:9,weight:'900',family:identity.displayFont,color,align,lineFactor:1.05});
}

function drawSlogan(ctx,data,identity,x,y,w,h,{align='left',color=identity.muted}={}){
  const slogan=String(data.slogan||'').trim();if(!slogan)return false;
  fitCampaignText(ctx,slogan,{x,y,w,h},{maxSize:Math.min(h*.66,w*.075),minSize:8,weight:'700',family:identity.readingFont,color,align,lineFactor:1.1});return true;
}

function drawTicket(ctx,data,identity,x,y,w,h,{compact=false}={}){
  const ticket=campaignTicketLines(data),padding=Math.max(4,h*.06);
  if(!ticket.length)return false;
  const rowH=(h-padding*(ticket.length+1))/ticket.length;
  ticket.forEach((row,index)=>{
    const top=y+padding+index*(rowH+padding),title=[row.role,row.name].filter(Boolean).join(' · ');
    fitCampaignText(ctx,title,{x:x+padding,y:top,w:w*.66-padding,h:rowH},{maxSize:compact?rowH*.42:rowH*.5,minSize:8,weight:'700',family:identity.readingFont,color:identity.paperInk});
    if(row.number)fitCampaignText(ctx,row.number,{x:x+w*.7,y:top,w:w*.3-padding,h:rowH},{maxSize:rowH*.64,minSize:8,weight:'900',family:identity.numberFont,color:identity.background,align:'right',singleLine:true});
  });
  return true;
}

function drawPromises(ctx,data,identity,x,y,w,h,{limit=5}={}){
  const promises=campaignPromiseLines(data,limit);if(!promises.length)return false;
  const rowH=h/promises.length;
  promises.forEach((promise,index)=>{
    const cy=y+index*rowH,bullet=Math.max(2,Math.min(5,rowH*.12));ctx.fillStyle=identity.signature;ctx.beginPath();ctx.arc(x+bullet,cy+rowH*.5,bullet,0,Math.PI*2);ctx.fill();
    fitCampaignText(ctx,promise,{x:x+bullet*3,y:cy,w:w-bullet*3,h:rowH},{maxSize:rowH*.56,minSize:8,weight:'600',family:identity.readingFont,color:identity.paperInk,lineFactor:1.06});
  });return true;
}

function drawVerticalFront(ctx,data,identity,w,h,portrait,onReady,{santao=false,folder=false}={}){
  drawBase(ctx,data,identity,w,h);drawPartyMark(ctx,data,identity,w,h,onReady);
  const margin=w*.075,roleX=margin+w*.22,roleW=w-margin-roleX;
  drawRole(ctx,data,identity,roleX,h*.065,roleW,h*.05);
  const nameBox={x:margin,y:h*.18,w:w-margin*2,h:h*(santao?.13:.15)};drawName(ctx,data,identity,nameBox.x,nameBox.y,nameBox.w,nameBox.h,{align:'center',maxSize:h*.095});
  const portraitY=h*(santao?.33:folder?.35:.37),portraitH=h*(santao?.27:folder?.34:.36),portraitW=Math.min(w*.48,portraitH*.76),
    split=!santao&&!folder&&[1,2].includes(identity.family),portraitX=split?(identity.family===1?margin:w-portraitW-margin):(w-portraitW)/2;
  ctx.fillStyle=identity.signature;
  if(identity.family===0){ctx.beginPath();ctx.arc(w/2,portraitY+portraitH*.52,Math.min(w*.34,portraitH*.65),0,Math.PI*2);ctx.fill();}
  else if(identity.family===3){ctx.fillRect(margin,portraitY+portraitH*.13,w-margin*2,portraitH*.74);}
  drawPortrait(ctx,portrait,portraitX,portraitY,portraitW,portraitH,{onReady});
  if(santao)drawPromises(ctx,data,identity,margin,h*.62,w-margin*2,h*.14,{limit:3});
  const numberW=split?w*.36:identity.family===3?w*.72:w*.48,numberH=split?h*.16:h*.12,
    numberX=split?(identity.family===1?w*.565:margin):(w-numberW)/2,numberY=split?h*.47:h*(santao?.78:.76);
  drawNumber(ctx,data,identity,numberX,numberY,numberW,numberH,{size:numberH*.85});
  drawSlogan(ctx,data,identity,margin,h*(split?.8:.9),w-margin*2,h*(split?.12:.06),{align:'center'});
}

function drawLandscapeFront(ctx,data,identity,w,h,portrait,onReady,{ribbon=false}={}){
  drawBase(ctx,data,identity,w,h);drawPartyMark(ctx,data,identity,w,h,onReady);
  const margin=w*.06,imageW=Math.min(w*.28,h*.68),imageX=w-imageW-margin,imageY=(h-imageW*1.318)/2;
  drawPortrait(ctx,portrait,imageX,imageY,imageW,imageW*1.318,{onReady});
  const contentW=imageX-margin*1.3;
  drawRole(ctx,data,identity,margin,h*.2,contentW,h*.09);
  drawName(ctx,data,identity,margin,h*.3,contentW,h*.24,{maxSize:h*.2});
  drawNumber(ctx,data,identity,margin,h*.59,contentW*.65,h*.26,{size:h*.24});
  if(ribbon){ctx.fillStyle=identity.signature;ctx.fillRect(margin,h*.88,contentW,h*.035);}
  drawSlogan(ctx,data,identity,margin,h*.89,contentW,h*.08);
}

function drawBack(ctx,data,identity,w,h,{folder=false,colinha=false}={}){
  drawBase(ctx,data,identity,w,h);drawPartyMark(ctx,data,identity,w,h);
  const margin=w*.08,top=h*.14;
  if(colinha){
    fitCampaignText(ctx,'ANOTE O SEU VOTO',{x:margin,y:top,w:w-margin*2,h:h*.1},{maxSize:h*.075,minSize:9,weight:'800',family:identity.displayFont,color:identity.paperInk});
    const main={role:String(data.candidateRole||data.officeLabel||'PREFEITO').toLocaleUpperCase('pt-BR'),name:data.candidateName||'',number:String(data.candidateNumber??data.partyNumber??'')},
      slate=campaignTicketLines(data),ticket=[main,...slate.filter(row=>/prefeito|vice/iu.test(row.role)),...slate].filter((row,index,rows)=>rows.findIndex(prior=>prior.name===row.name&&String(prior.number)===String(row.number))===index),visible=ticket.slice(0,4);
    drawTicket(ctx,{ticket:visible},identity,margin,h*.29,w-margin*2,h*.43,{compact:false});
    if(ticket.length>visible.length)fitCampaignText(ctx,`+ ${ticket.length-visible.length} candidaturas na chapa`,{x:margin,y:h*.725,w:w-margin*2,h:h*.05},{maxSize:h*.025,minSize:8,weight:'600',family:identity.readingFont,color:identity.muted});
    const promises=campaignPromiseLines(data,4);
    if(promises.length)drawPromises(ctx,{promises},identity,margin,h*.79,w-margin*2,h*.13,{limit:2});
    else drawSlogan(ctx,data,identity,margin,h*.78,w-margin*2,h*.12);
    return;
  }
  if(folder){
    fitCampaignText(ctx,'CONHEÇA AS PROPOSTAS',{x:margin,y:top,w:w-margin*2,h:h*.12},{maxSize:h*.08,minSize:9,weight:'800',family:identity.displayFont,color:identity.paperInk});
    drawPromises(ctx,data,identity,margin,h*.3,w-margin*2,h*.48,{limit:5});
    const ticket=campaignTicketLines(data).filter(row=>/vice/iu.test(row.role));if(ticket.length)drawTicket(ctx,{ticket},identity,margin,h*.78,w-margin*2,h*.14,{compact:true});
    return;
  }
  const promises=campaignPromiseLines(data,5),ticket=campaignTicketLines(data).filter(row=>/vice/iu.test(row.role));
  if(promises.length){fitCampaignText(ctx,'PROPOSTAS',{x:margin,y:top,w:w-margin*2,h:h*.08},{maxSize:h*.065,minSize:9,weight:'800',family:identity.displayFont,color:identity.paperInk});drawPromises(ctx,{promises},identity,margin,h*.25,w-margin*2,h*.48,{limit:5});}
  if(ticket.length)drawTicket(ctx,{ticket},identity,margin,h*.73,w-margin*2,h*.11,{compact:true});
  if(!promises.length&&!ticket.length)drawSlogan(ctx,data,identity,margin,h*.35,w-margin*2,h*.2,{align:'center'});
  drawName(ctx,data,identity,margin,h*.865,w*.53,h*.075,{maxSize:h*.06});
  drawNumber(ctx,data,identity,w*.65,h*.865,w*.27,h*.075,{size:h*.063});
}

function drawFolder(ctx,data,identity,w,h,portrait,onReady,{inside=false}={}){
  const half=w/2;
  if(!inside){
    ctx.save();drawBack(ctx,data,identity,half,h,{folder:true});ctx.restore();
    ctx.save();ctx.translate(half,0);drawVerticalFront(ctx,data,identity,half,h,portrait,onReady,{folder:true});ctx.restore();
  }else{
    drawBase(ctx,data,identity,w,h);drawPartyMark(ctx,data,identity,w,h,onReady);
    fitCampaignText(ctx,'NOSSO PROGRAMA',{x:w*.08,y:h*.17,w:w*.84,h:h*.1},{maxSize:h*.075,minSize:9,weight:'900',family:identity.displayFont,color:identity.paperInk});
    const proposals=campaignPromiseLines(data,6),split=Math.ceil(proposals.length/2);
    drawPromises(ctx,{promises:proposals.slice(0,split)},identity,w*.07,h*.33,w*.37,h*.42,{limit:3});
    drawPromises(ctx,{promises:proposals.slice(split)},identity,w*.56,h*.33,w*.37,h*.42,{limit:3});
    drawName(ctx,data,identity,w*.07,h*.82,w*.5,h*.09,{maxSize:h*.075});
    drawNumber(ctx,data,identity,w*.65,h*.81,w*.28,h*.11,{size:h*.09});
  }
  ctx.save();ctx.strokeStyle='rgba(23,35,52,.14)';ctx.lineWidth=Math.max(1,w*.002);ctx.beginPath();ctx.moveTo(half,h*.05);ctx.lineTo(half,h*.95);ctx.stroke();ctx.restore();
}

function drawCircular(ctx,data,identity,w,h,portrait,onReady){
  const size=Math.min(w,h),x=(w-size)/2,y=(h-size)/2,r=size*.47;
  ctx.save();ctx.beginPath();ctx.arc(w/2,h/2,r,0,Math.PI*2);ctx.fillStyle=identity.paper;ctx.fill();ctx.clip();
  ctx.fillStyle=identity.background;ctx.fillRect(x,y,size*.2,size);ctx.fillStyle=identity.signature;ctx.fillRect(x+size*.8,y,size*.2,size);
  drawPortrait(ctx,portrait,w*.32,h*.12,w*.36,h*.45,{circle:true,onReady});
  drawRole(ctx,data,identity,w*.15,h*.6,w*.7,h*.06);
  drawName(ctx,data,identity,w*.17,h*.65,w*.66,h*.13,{align:'center',maxSize:size*.085});
  drawNumber(ctx,data,identity,w*.3,h*.8,w*.4,h*.1,{size:size*.085});
  ctx.strokeStyle=identity.background;ctx.lineWidth=size*.035;ctx.beginPath();ctx.arc(w/2,h/2,r-size*.03,0,Math.PI*2);ctx.stroke();ctx.restore();
}

function drawFooter(ctx,data,identity,w,h,{dark=false,circular=false}={}){
  if(circular)return;
  const content=[data.partyName,data.printRun?`Tiragem ${data.printRun}`:'',data.printerName?`Impressão ${data.printerName}`:''].filter(Boolean).join(' · ');
  if(!content)return;
  fitCampaignText(ctx,content,{x:w*.06,y:h*.965,w:w*.88,h:h*.025},{maxSize:Math.min(w*.022,h*.022),minSize:4,weight:'600',family:identity.readingFont,color:dark?identity.brandInk:identity.paperInk,align:'center',singleLine:true});
}

function drawFlagOrBanner(ctx,data,identity,w,h,portrait,onReady,{flag=false}={}){
  ctx.fillStyle=identity.background;ctx.fillRect(0,0,w,h);drawMotif(ctx,identity,w,h);
  const portraitW=flag?h*.53:h*.62,portraitX=flag?w*.06:w*.035;
  drawPortrait(ctx,portrait,portraitX,(h-portraitW*1.318)/2,portraitW,portraitW*1.318,{onReady});
  const x=portraitX+portraitW+w*.045,available=w-x-w*.06;
  drawRole(ctx,data,identity,x,h*.15,available,h*.1,{color:identity.brandInk});
  drawName(ctx,data,identity,x,h*.27,available,h*.25,{maxSize:h*.21,color:identity.brandInk});
  drawNumber(ctx,data,identity,x,h*.57,available,h*.28,{size:h*.24});
  drawSlogan(ctx,data,identity,x,h*.87,available,h*.08,{color:identity.brandInk});
  drawPartyMark(ctx,data,identity,w,h,onReady);
}

/** Draw one campaign asset side into an existing Canvas 2D context. */
export function drawCampaignMaterial(ctx,data={},options={}){
  if(!ctx?.canvas||!Number(options.width??ctx.canvas.width)||!Number(options.height??ctx.canvas.height))return false;
  const w=Number(options.width??ctx.canvas.width),h=Number(options.height??ctx.canvas.height),format=campaignFormatId(data,options.format),side=options.side||'front',portrait=options.portrait||null,onReady=options.onReady,
    identity=campaignIdentity(data),kind=data.kind;
  ctx.save();ctx.translate(Number(options.x)||0,Number(options.y)||0);ctx.imageSmoothingEnabled=true;
  if(['praguinha','adesivo'].includes(format)&&((format==='praguinha')||data.shape==='circle'))drawCircular(ctx,data,identity,w,h,portrait,onReady);
  else if(['bandeira','faixa'].includes(format)||kind==='flag'||kind==='banner')drawFlagOrBanner(ctx,data,identity,w,h,portrait,onReady,{flag:format==='bandeira'||kind==='flag'});
  else if(format==='folder')drawFolder(ctx,data,identity,w,h,portrait,onReady,{inside:side==='back'||side==='verso'});
  else if(side==='back'||side==='verso')drawBack(ctx,data,identity,w,h,{colinha:format==='colinha'});
  else if(['santinho','colinha','santao','praguinha'].includes(format))drawVerticalFront(ctx,data,identity,w,h,portrait,onReady,{santao:format==='santao'});
  else if(format==='cartazete'){
    if(w>=h*1.2)drawLandscapeFront(ctx,data,identity,w,h,portrait,onReady,{ribbon:true});
    else drawVerticalFront(ctx,data,identity,w,h,portrait,onReady,{santao:true});
  }else if(w>=h*1.2)drawLandscapeFront(ctx,data,identity,w,h,portrait,onReady);
  else drawVerticalFront(ctx,data,identity,w,h,portrait,onReady);
  drawFooter(ctx,data,identity,w,h,{dark:['bandeira','faixa'].includes(format),circular:format==='praguinha'||data.shape==='circle'});
  ctx.restore();return true;
}

/** Allocate a texture canvas that matches its physical support's aspect ratio. */
export function createCampaignCanvas(data={},options={}){
  const format=options.format??data.campaignFormat??data.format,aspect=campaignCanvasAspect(data,format),base=options.longEdge||512,
    width=Math.round(aspect>=1?base:base*aspect),height=Math.round(aspect>=1?base/aspect:base),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,width);canvas.height=Math.max(1,height);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  drawCampaignMaterial(ctx,data,{...options,format});return canvas;
}
