import {companyLogo} from './city_company_identity.js';
import {drawPartyFlag} from './city_party_flags.js';

/** Preserve the advertised company and seller independently of the installation site. */
export function advertisementIdentity(city, company, seller = null) {
  if (!company) return {};
  if (Number.isInteger(seller)) seller = city.society.citizen(seller);
  seller ??= city.society.citizen(company.ownerId);
  return {
    companyId: company.id,
    companyType: company.type ?? null,
    companyName: company.entity.properties.name,
    companyLogo: companyLogo(city, company),
    sellerId: seller?.id ?? null,
    sellerName: seller?.entity.properties.name ?? null,
  };
}

function wrap(ctx, text, width) {
  const lines = [];let line = '';
  for (const word of String(text || '').split(/\s+/u).filter(Boolean)) {
    if(ctx.measureText(word).width>width){
      if(line){lines.push(line);line='';}
      let part='';
      for(const character of Array.from(word)){
        if(part&&ctx.measureText(part+character).width>width){lines.push(part);part=character;}
        else part+=character;
      }
      line=part;
      continue;
    }
    const next=line?`${line} ${word}`:word;
    if(line&&ctx.measureText(next).width>width){lines.push(line);line=word;}
    else line=next;
  }
  if (line) lines.push(line);
  return lines;
}

const COMPOSITIONS = Object.freeze(['price-seal','market-strip','product-column','big-price','handbill','double-board']);
const LETTERING = Object.freeze([
  {family:'"Caveat Brush", "Permanent Marker", cursive',weight:'400'},
  {family:'"Kalam", "Caveat Brush", cursive',weight:'700'},
  {family:'"Permanent Marker", "Caveat Brush", cursive',weight:'400'},
  {family:'"Caveat Brush", "Permanent Marker", cursive',weight:'400'},
  {family:'"Kalam", "Permanent Marker", cursive',weight:'700'},
  {family:'"Permanent Marker", "Caveat Brush", cursive',weight:'400'},
]);
const THEMES = Object.freeze([
  {id:'feira',label:'FEIRA',paper:'#fff29a',accent:'#c92d3a',secondary:'#23834e',ink:'#202719',marker:'#2855ae',motif:'produce',types:['greengrocer','farm']},
  {id:'acougue',label:'AÇOUGUE',paper:'#fff0df',accent:'#b51f32',secondary:'#27252a',ink:'#261b1d',marker:'#e1b83c',motif:'meat',types:['butcher']},
  {id:'peixaria',label:'PEIXARIA',paper:'#e5f7ef',accent:'#087d83',secondary:'#e24c44',ink:'#17333a',marker:'#f0c74a',motif:'fish',types:['fishmonger','fishery']},
  {id:'padaria',label:'PADARIA',paper:'#fff0c9',accent:'#b92b28',secondary:'#e0a523',ink:'#3b281b',marker:'#285ca1',motif:'bakery',types:['bakery']},
  {id:'cozinha',label:'NA MESA',paper:'#fff0c9',accent:'#c82f35',secondary:'#26764b',ink:'#34251b',marker:'#e5b52e',motif:'bakery',types:['restaurant','kitchen','juice_bar','petiscaria']},
  {id:'mercearia',label:'MERCADO',paper:'#fff18a',accent:'#d22e36',secondary:'#171a21',ink:'#171a21',marker:'#2855ae',motif:'market',types:['market']},
  {id:'moda',label:'VITRINE',paper:'#fff0e7',accent:'#bf2850',secondary:'#315d9c',ink:'#2a2030',marker:'#e0ac2c',motif:'fashion',types:['tailor','clothing_store','thrift_store']},
  {id:'oficina',label:'MATERIAIS',paper:'#f8edcf',accent:'#c43b2e',secondary:'#244d78',ink:'#242b2c',marker:'#e0ad2f',motif:'tools',types:['toolmaker','brickworks','furniture','sawmill','glassworks']},
  {id:'mobilidade',label:'MOBILIDADE',paper:'#edf4de',accent:'#cf3937',secondary:'#255f91',ink:'#202b2c',marker:'#e0b432',motif:'tools',types:['cycle_shop','cycle_assembler','bicycle_rental','boat_shop','shipyard','skate_workshop','sports_shop']},
  {id:'saude',label:'SAÚDE',paper:'#f2f5ed',accent:'#c3323b',secondary:'#287560',ink:'#20292a',marker:'#e2b536',motif:'service',types:['pharmacy','clinic','hospital','herb_farm']},
  {id:'servicos',label:'SERVIÇOS',paper:'#f5f2e9',accent:'#c93437',secondary:'#254f82',ink:'#20252c',marker:'#e4b631',motif:'service',types:['laundromat','barber','vehicle_wash','cycle_workshop','boat_workshop','repair_shop','cleaner','bank','legal_office','hotel','casino','gym','sports_center','builder','carrier','road_paving','road_maintenance']},
  {id:'cultura',label:'CULTURA',paper:'#f7e8c8',accent:'#9e2939',secondary:'#275a88',ink:'#2d2630',marker:'#d6a53a',motif:'culture',types:['publisher','newsroom','library','theater','show_house']},
  {id:'geral',label:'NO BAIRRO',paper:'#fff2d8',accent:'#bd3037',secondary:'#2a5987',ink:'#2c2927',marker:'#e4b633',motif:'general',types:[]},
]);

export const ADVERTISEMENT_LAYOUTS = Object.freeze(THEMES.flatMap(theme=>COMPOSITIONS.map(composition=>`${theme.id}-${composition}`)));
const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/gu,'').toLocaleLowerCase('pt-BR');
const themeForType=type=>THEMES.find(theme=>theme.types.includes(type));

export function advertisementThemeFor(advertisement) {
  const type=String(advertisement?.companyType||''),text=fold(advertisement?.text??advertisement?.message),has=(...words)=>words.some(word=>text.includes(word));
  const businessTheme=themeForType(type);
  // Broad markets advertise many kinds of goods; specialist shops keep their
  // own identity even when their copy happens to mention another product.
  if(businessTheme&&type!=='market'&&type!=='farm')return businessTheme;
  if(has('marmita','coxinha','pastel','esfiha','pizza','petisco','suco','hamburguer','hot dog','refeicao'))return THEMES[4];
  if(has('peixe','pescado','tilapia','pacu','robalo','cavala'))return THEMES[2];
  if(has('carne','frango','bovina','suina','ovina','caprina','bisteca','contra-file','costela'))return THEMES[1];
  if(has('pao','padaria','bolo','biscoito','rosca'))return THEMES[3];
  if(has('banana','maca','laranja','uva','maracuja','caju','goiaba','manga','abacaxi','acerola','coco','tomate','cebola','alface','coentro','cenoura','couve','pepino','pimentao','hortalica','fruta','mandioca'))return THEMES[0];
  if(has('arroz','feijao','milho','trigo','farinha','macarrao','massa','cana','acucar','sal','cafe','oleo','cereal','grao','graos','girassol'))return THEMES[5];
  if(has('remedio','medicamento','ervas medicinais'))return THEMES[9];
  if(has('ferramenta','tijolo','madeira','cimento','pedra','parafuso','tinta'))return THEMES[7];
  if(has('bicicleta','patinete','patins','skate','canoa','lancha','balsa','barco','embarcacao'))return THEMES[8];
  if(has('livro','jornal','panfleto','teatro','leitura'))return THEMES[11];
  if(businessTheme)return businessTheme;
  return THEMES[12];
}

/** Choose one of six arrangements in a theme, stable for a saved installation. */
export function advertisementLayoutFor(advertisement) {
  const theme=advertisementThemeFor(advertisement),id=Number.isSafeInteger(advertisement?.id)?advertisement.id:Number.isSafeInteger(advertisement?.companyId)?advertisement.companyId:0;
  return `${theme.id}-${COMPOSITIONS[((id%COMPOSITIONS.length)+COMPOSITIONS.length)%COMPOSITIONS.length]}`;
}

function textPrice(text) {
  const match=String(text||'').match(/R\$\s*((?:\d{1,3}(?:\.\d{3})*|\d+),\d{2})/u);
  return match?{value:match[1],source:match[0],index:match.index}:null;
}

function compactPosterCopy(ad,price) {
  let text=String(ad.text??ad.message??'').replace(/\bLocaliza(?:ç|c)ão:\s*\([^)]*\)\.?/giu,' ').replace(/\s{2,}/gu,' ').trim();
  const company=String(ad.companyName||'').trim();let hadCompanyPrefix=false;
  if(company){const escaped=company.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&'),prefix=new RegExp(`^\\s*${escaped}\\s*(?:[—–:·-]\\s*)?`,'iu');hadCompanyPrefix=prefix.test(text);text=text.replace(prefix,'').trim();}
  if(price){
    const priceOffset=text.indexOf(price.source),headline=text.slice(0,priceOffset<0?price.index:priceOffset)
      .replace(/^\s*(?:(?:na sua próxima compra|uma opção na sua lista|conheça esta opção|para conferir|anote na sua lista|confira)\s*:\s*)/iu,'')
      .replace(/^\s*[:—–·-]\s*/u,'').replace(/\s*(?:por|a|de)\s*$/iu,'').trim();
    return limitPosterCopy(headline.replace(/\s*([,.;:!?])\s*/gu,'$1').trim());
  }
  text=text.replace(/^\s*[:—–·-]\s*/u,'').trim();
  if(hadCompanyPrefix){
    const first=text.match(/^[^.?!]{1,35}[.!?]\s*/u)?.[0];
    if(first&&!/[\d%]/u.test(first)&&text.slice(first.length).trim())text=text.slice(first.length).trim();
  }
  const question=text.match(/^[^.!?]*\?/u)?.[0];
  if(question)return limitPosterCopy(question.trim());
  if(text.length>60)return posterCallout(ad);
  const opening=limitPosterCopy((text.match(/^[^.!?]+[.!?]?/u)?.[0]||text).trim());
  return opening.split(/\s+/u).length<=5?opening:posterCallout(ad);
}

const PRICE_CALLOUTS=Object.freeze(['VENHA CONHECER','PASSE E CONFIRA','AQUI TEM','CONHEÇA HOJE']);
const posterCallout=ad=>PRICE_CALLOUTS[(Number.isSafeInteger(ad?.id)?Math.abs(ad.id):0)%PRICE_CALLOUTS.length];
function posterHeadline(ad,price) {
  const headline=compactPosterCopy(ad,price),words=headline.split(/\s+/u).filter(Boolean),id=Number.isSafeInteger(ad?.id)?Math.abs(ad.id):0;
  if(!price||/[!?]/u.test(headline)||words.length>3)return headline;
  return [()=>`QUER ${headline}?`,()=>headline,()=>`OLHA SÓ: ${headline}`,()=>`TEM ${headline}!`,()=>headline,()=>`PRA LEVAR: ${headline}`][id%6]();
}

function limitPosterCopy(text) {
  const cleaned=String(text||'').replace(/\s*\(unidade\)/iu,'').trim(),words=cleaned.split(/\s+/u).filter(Boolean);
  if(words.length>5)return `${words.slice(0,5).join(' ')}…`;
  const characters=Array.from(cleaned);
  return characters.length>42?`${characters.slice(0,41).join('').replace(/\s+\S*$/u,'')}…`:cleaned;
}

function drawLabel(ctx,text,x,y,width,height,{color='#493d32',size=24,weight='bold',align='left',unit=1,family='sans-serif',maxLines=1}={}) {
  const value=String(text||''),minimum=8*unit;let fontSize=Math.max(minimum,size*unit),lines=[];
  do{
    ctx.font=`${weight} ${fontSize}px ${family}`;lines=wrap(ctx,value,width);
    if((lines.length<=maxLines&&lines.length*fontSize*1.05<=height)||fontSize<=minimum)break;
    fontSize=Math.max(minimum,fontSize-unit);
  }while(fontSize>0);
  if(lines.length>maxLines){
    lines=lines.slice(0,maxLines);let last=lines[maxLines-1],ellipsis='…';
    while(last&&ctx.measureText(last+ellipsis).width>width)last=Array.from(last).slice(0,-1).join('');
    lines[maxLines-1]=last+ellipsis;
  }
  const lineHeight=Math.min(fontSize*1.05,height/Math.max(1,lines.length)),anchor=align==='center'?x+width/2:align==='right'?x+width:x;
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  lines.forEach((line,index)=>ctx.fillText(line,anchor,y+height/2+(index-(lines.length-1)/2)*lineHeight));
}

const pendingPosterFonts=new Map();
function requestPosterFont(family,text,onReady,weight='400') {
  const match=family.match(/"([^"]+)"/u),fonts=globalThis.document?.fonts;
  if(!match||!fonts?.check||!fonts?.load||typeof onReady!=='function')return;
  const name=match[1],spec=`${weight} 32px "${name}"`;
  if(fonts.check(spec,text))return;
  const key=`${name}:${weight}`;let pending=pendingPosterFonts.get(key);
  if(!pending){
    pending={callbacks:new Set()};pendingPosterFonts.set(key,pending);
    Promise.resolve(fonts.load(spec,text)).then(loaded=>{
      pendingPosterFonts.delete(key);if(loaded.length)for(const callback of pending.callbacks)callback();
    },()=>pendingPosterFonts.delete(key));
  }
  pending.callbacks.add(onReady);
}

function drawPaint(ctx,text,x,y,width,height,{color,size=54,outline=null,align='center',unit=1,weight='400',family='"Permanent Marker", Impact, "Arial Narrow", sans-serif'}={}) {
  const value=String(text||'').toLocaleUpperCase('pt-BR').replace(/\s+([,.;:!?])/gu,'$1');let fontSize=Math.max(8*unit,Math.min(size*unit,height*.82)),lines=[];
  do{ctx.font=`${weight} ${fontSize}px ${family}`;lines=wrap(ctx,value,width);if(lines.length*fontSize*1.06<=height||fontSize<=8*unit)break;fontSize=Math.max(8*unit,fontSize-unit);}while(fontSize>0);
  const lineHeight=Math.min(fontSize*1.06,height/Math.max(1,lines.length));ctx.textAlign=align;ctx.textBaseline='middle';
  const anchor=align==='center'?x+width/2:align==='right'?x+width:x;
  lines.forEach((line,index)=>{const lineY=y+lineHeight*(index+.5);if(outline&&ctx.strokeText){ctx.lineWidth=Math.max(2*unit,fontSize*.09);ctx.lineJoin='round';ctx.strokeStyle=outline;ctx.strokeText(line,anchor,lineY);}ctx.fillStyle=color;ctx.fillText(line,anchor,lineY);});
  return lines;
}

function drawLogo(ctx,ad,x,y,w,h,onReady){drawPartyFlag(ctx,ad.companyLogo,x,y,w,h,onReady);}

function drawMotif(ctx,theme,x,y,width,height,variant,unit) {
  const side=variant%2? 'left':'right',cx=x+(side==='right'?width*.94:width*.06),cy=y+height*.18;
  ctx.save();ctx.strokeStyle=theme.marker;ctx.fillStyle=theme.marker;ctx.lineWidth=2*unit;
  if(theme.motif==='produce'||theme.motif==='market'||theme.motif==='bakery'){
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*8*unit,cy+Math.sin(a)*8*unit);ctx.lineTo(cx+Math.cos(a)*19*unit,cy+Math.sin(a)*19*unit);ctx.stroke();}
  }else if(theme.motif==='meat'){
    ctx.beginPath();ctx.moveTo(cx-10*unit,cy-10*unit);ctx.lineTo(cx+10*unit,cy+10*unit);ctx.moveTo(cx+10*unit,cy-10*unit);ctx.lineTo(cx-10*unit,cy+10*unit);ctx.stroke();
  }else if(theme.motif==='fish'){
    ctx.beginPath();ctx.ellipse(cx,cy,12*unit,7*unit,0,0,Math.PI*2);ctx.moveTo(cx-12*unit,cy);ctx.lineTo(cx-21*unit,cy-7*unit);ctx.lineTo(cx-21*unit,cy+7*unit);ctx.closePath();ctx.stroke();
  }else if(theme.motif==='tools'){
    ctx.beginPath();ctx.moveTo(cx-12*unit,cy+10*unit);ctx.lineTo(cx+9*unit,cy-11*unit);ctx.moveTo(cx+5*unit,cy-14*unit);ctx.lineTo(cx+14*unit,cy-5*unit);ctx.stroke();
  }else if(theme.motif==='fashion'||theme.motif==='culture'){
    ctx.beginPath();ctx.arc(cx,cy,11*unit,Math.PI*.15,Math.PI*1.8);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,4*unit,0,Math.PI*2);ctx.fill();
  }else{
    ctx.beginPath();ctx.moveTo(cx-15*unit,cy);ctx.quadraticCurveTo(cx,cy-12*unit,cx+15*unit,cy);ctx.stroke();
  }
  ctx.restore();
}

function drawPrice(ctx,price,x,y,width,height,theme,unit,{circle=true,align='center'}={}) {
  if(!price)return;
  const [reais,cents='00']=price.value.split(','),pad=Math.max(2*unit,width*.025),
    cx=x+width/2,cy=y+height/2,radius=Math.min(width*.49,height*.48);
  const inset=circle?radius*.17:pad,boxX=cx-(circle?radius:width/2)+inset,boxWidth=(circle?radius*2:width)-inset*2,
    currencySize=Math.max(12*unit,Math.min(22*unit,height*.18)),digitsTop=y+height*.25,digitsHeight=height*.84,
    fontFamily='"Anton", "Oswald", "Black Ops One", Impact, "Arial Narrow", sans-serif';
  const currencyFamily='"Oswald", Impact, "Arial Narrow", sans-serif';
  ctx.save();ctx.font=`700 ${currencySize}px ${currencyFamily}`;
  const currencyWidth=ctx.measureText('R$').width;ctx.restore();
  let fontSize=Math.max(8*unit,digitsHeight*.96),centsSize,measuredReais,measuredCents,gap;ctx.save();ctx.textAlign='right';ctx.textBaseline='middle';
  do{
    ctx.font=`400 ${fontSize}px ${fontFamily}`;measuredReais=ctx.measureText(reais).width;
    centsSize=Math.max(9*unit,Math.min(fontSize*.34,height*.29));gap=Math.max(2*unit,fontSize*.045);
    ctx.font=`400 ${centsSize}px ${fontFamily}`;measuredCents=ctx.measureText(`,${cents}`).width;
    if(measuredReais+gap+measuredCents<=boxWidth||fontSize<=8*unit)break;
    fontSize=Math.max(8*unit,fontSize-unit);
  }while(fontSize>0);
  const rowWidth=measuredReais+gap+measuredCents,badgeWidth=circle?width:Math.min(width,Math.max(rowWidth,currencyWidth)+pad*2),
    badgeX=align==='left'?x:align==='right'?x+width-badgeWidth:x+(width-badgeWidth)/2,
    contentX=circle?boxX:badgeX+pad,contentWidth=circle?boxWidth:badgeWidth-pad*2,
    rowX=align==='left'?contentX:align==='right'?contentX+contentWidth-rowWidth:contentX+(contentWidth-rowWidth)/2,
    digitsX=rowX+measuredReais,baseline=digitsTop+digitsHeight*.57;
  ctx.save();ctx.fillStyle=theme.marker;ctx.strokeStyle=theme.accent;ctx.lineWidth=Math.max(2,3*unit);
  if(circle){ctx.beginPath();ctx.arc(cx,cy,radius*.96,0,Math.PI*2);ctx.fill();ctx.stroke();}
  else{ctx.fillRect(badgeX,y,badgeWidth,height);ctx.strokeRect(badgeX+unit,y+unit,badgeWidth-2*unit,height-2*unit);}
  ctx.restore();
  const currencyDrawWidth=Math.min(contentWidth,38*unit);
  ctx.save();ctx.font=`700 ${currencySize}px ${currencyFamily}`;
  const currencyScale=Math.min(1,currencyDrawWidth/Math.max(1,currencyWidth));
  ctx.font=`700 ${currencySize*currencyScale}px ${currencyFamily}`;ctx.fillStyle=theme.ink;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText('R$',contentX,y+height*.035+currencySize/2);ctx.restore();
  ctx.font=`400 ${fontSize}px ${fontFamily}`;
  ctx.lineJoin='round';ctx.lineWidth=Math.max(2*unit,fontSize*.09);ctx.strokeStyle='#fff7df';ctx.strokeText?.(reais,digitsX,baseline);
  ctx.fillStyle=theme.accent;ctx.fillText(reais,digitsX,baseline);
  ctx.font=`400 ${centsSize}px ${fontFamily}`;ctx.textAlign='left';
  const centsX=digitsX+gap,centsY=y+height*.28;ctx.strokeStyle='#fff7df';ctx.lineWidth=Math.max(1.5*unit,centsSize*.08);ctx.strokeText?.(`,${cents}`,centsX,centsY);
  ctx.fillStyle=theme.accent;ctx.fillText(`,${cents}`,centsX,centsY);ctx.restore();
}

function drawCartaz(ctx,ad,x,y,width,height,theme,compositionIndex,unit,onReady) {
  const pad=13*unit,price=textPrice(ad.text??ad.message),headline=posterHeadline(ad,price),callout=posterCallout(ad),logoW=66*unit,logoH=logoW*76/120;
  const lettering=LETTERING[compositionIndex]||LETTERING[0],paint=(value,px,py,w,h,options)=>drawPaint(ctx,value,px,py,w,h,{...lettering,...options});
  ctx.fillStyle=theme.paper;ctx.fillRect(x,y,width,height);ctx.strokeStyle=theme.ink;ctx.lineWidth=Math.max(1,2.5*unit);ctx.strokeRect(x+2*unit,y+2*unit,width-4*unit,height-4*unit);
  drawMotif(ctx,theme,x,y,width,height,compositionIndex,unit);
  const logoReady=()=>{drawCartaz(ctx,ad,x,y,width,height,theme,compositionIndex,unit);onReady?.();};
  requestPosterFont(lettering.family,headline,logoReady,lettering.weight);requestPosterFont('"Oswald", Impact, sans-serif',ad.companyName,logoReady,'600');
  if(price){requestPosterFont('"Anton", Impact, sans-serif',price.value,logoReady);requestPosterFont('"Oswald", Impact, sans-serif','R$',logoReady,'700');}
  if(compositionIndex===0){
    ctx.fillStyle=theme.accent;ctx.fillRect(x,y,width,43*unit);
    drawLabel(ctx,theme.label,x+pad,y,width-logoW-pad*3,43*unit,{color:theme.paper,size:23,unit,family:'"Oswald", Impact, "Arial Narrow", sans-serif'});
    drawLogo(ctx,ad,x+width-logoW-pad,y+5*unit,logoW,logoH,logoReady);
    drawLabel(ctx,ad.companyName,x+pad,y+44*unit,width*.56,17*unit,{color:theme.ink,size:15,unit,weight:'600',family:'"Oswald", Impact, sans-serif'});
    paint(headline,x+pad,y+65*unit,width*.56,height-70*unit-pad,{color:theme.ink,outline:theme.paper,size:82,unit,align:'left'});
    drawPrice(ctx,price,x+width*.59,y+54*unit,width*.4,height-60*unit,theme,unit);
  }else if(compositionIndex===1){
    drawLogo(ctx,ad,x+pad,y+pad,logoW,logoH,logoReady);drawLabel(ctx,ad.companyName,x+pad+logoW+8*unit,y+pad,width-logoW-pad*3,logoH,{color:theme.ink,size:24,unit,weight:'600',family:'"Oswald", Impact, sans-serif',maxLines:2});
    ctx.fillStyle=theme.secondary;ctx.fillRect(x,y+58*unit,width,29*unit);drawLabel(ctx,callout,x+pad,y+58*unit,width-pad*2,29*unit,{color:theme.paper,size:20,unit,align:'center',family:'"Oswald", Impact, sans-serif'});
    paint(headline,x+pad*1.5,y+91*unit,width-pad*3,height-91*unit-(price?80*unit:pad),{color:theme.accent,outline:theme.paper,size:78,unit});
    if(price)drawPrice(ctx,price,x+width*.12,y+height-80*unit,width*.76,74*unit,theme,unit,{circle:false});
  }else if(compositionIndex===2){
    const sidebar=width*.29;ctx.fillStyle=theme.secondary;ctx.fillRect(x,y,sidebar,height);
    drawLogo(ctx,ad,x+(sidebar-logoW*.78)/2,y+pad,logoW*.78,logoH*.78,logoReady);drawLabel(ctx,theme.label,x+pad*.55,y+pad+logoH*.8,sidebar-pad*1.1,54*unit,{color:theme.paper,size:19,unit,align:'center',family:'"Oswald", Impact, sans-serif'});
    drawLabel(ctx,ad.companyName,x+pad*.5,y+height*.48,sidebar-pad,height*.3,{color:theme.paper,size:21,unit,align:'center',family:'"Oswald", Impact, "Arial Narrow", sans-serif',maxLines:3});
    paint(headline,x+sidebar+pad,y+pad,width-sidebar-pad*2,height-pad*2-(price?94*unit:0),{color:theme.ink,outline:theme.paper,size:72,unit,align:'left'});
    if(price)drawPrice(ctx,price,x+sidebar+pad,y+height-94*unit,width-sidebar-pad*2,88*unit,theme,unit,{circle:false,align:'left'});
  }else if(compositionIndex===3){
    drawLogo(ctx,ad,x+pad,y+pad,logoW*.76,logoH*.76,logoReady);drawLabel(ctx,ad.companyName,x+pad+logoW*.76+8*unit,y+pad,width*.36,height*.2,{color:theme.ink,size:25,unit,weight:'700',family:'"Oswald", Impact, sans-serif',maxLines:2});
    if(price){paint(headline,x+pad,y+height*.29,width*.46,height*.62,{color:theme.ink,outline:theme.paper,size:66,unit,align:'left'});drawPrice(ctx,price,x+width*.5,y+height*.12,width*.48,height*.82,theme,unit,{circle:false});}
    else paint(headline,x+pad,y+height*.3,width-pad*2,height*.6,{color:theme.accent,outline:theme.paper,size:78,unit});
  }else if(compositionIndex===4){
    ctx.fillStyle=theme.secondary;ctx.fillRect(x+7*unit,y+7*unit,width-14*unit,height-14*unit);ctx.fillStyle=theme.paper;ctx.fillRect(x+13*unit,y+13*unit,width-26*unit,height-26*unit);
    ctx.fillStyle=theme.accent;ctx.fillRect(x+pad,y+pad,width-pad*2,38*unit);drawLabel(ctx,callout,x+pad,y+pad,width-pad*2,38*unit,{color:theme.paper,size:22,unit,align:'center',family:'"Oswald", Impact, sans-serif'});
    drawLogo(ctx,ad,x+width-pad-logoW*.68,y+pad+43*unit,logoW*.68,logoH*.68,logoReady);drawLabel(ctx,ad.companyName,x+pad,y+pad+43*unit,width-logoW-pad*3,logoH,{color:theme.ink,size:22,unit,weight:'700',family:'"Oswald", Impact, sans-serif',maxLines:2});
    paint(headline,x+pad*1.5,y+pad+80*unit,width-pad*3,height-pad*2-80*unit-(price?72*unit:0),{color:theme.accent,outline:theme.marker,size:74,unit});
    if(price)drawPrice(ctx,price,x+width*.2,y+height-76*unit,width*.6,70*unit,theme,unit,{circle:false});
  }else{
    const badge=width*.34;ctx.fillStyle=theme.accent;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+badge,y);ctx.lineTo(x+badge*.7,y+38*unit);ctx.lineTo(x,y+38*unit);ctx.closePath();ctx.fill();
    drawLabel(ctx,theme.label,x+6*unit,y,badge-12*unit,38*unit,{color:theme.paper,size:19,unit,align:'center',family:'"Oswald", Impact, sans-serif'});
    drawLogo(ctx,ad,x+width-logoW-pad,y+pad,logoW*.76,logoH*.76,logoReady);drawLabel(ctx,ad.companyName,x+pad,y+44*unit,width-pad*2,26*unit,{color:theme.ink,size:24,unit,align:'center',weight:'700',family:'"Oswald", Impact, sans-serif',maxLines:2});
    if(price){paint(headline,x+pad,y+75*unit,width*.49,height-80*unit,{color:theme.ink,outline:theme.paper,size:68,unit,align:'left'});drawPrice(ctx,price,x+width*.52,y+65*unit,width*.46,height-72*unit,theme,unit,{circle:false});}
    else paint(headline,x+pad*1.5,y+75*unit,width-pad*3,height-82*unit,{color:theme.accent,outline:theme.paper,size:72,unit});
  }
  if(compositionIndex===0||compositionIndex===4){ctx.fillStyle=theme.marker;ctx.fillRect(x+width*.08,y+height-8*unit,width*.84,2*unit);}
}

/** Seventy-eight stable cartazismo compositions share the installed and preview render path. */
export function drawAdvertisement(ctx,advertisement,x,y,width,height,onReady=null) {
  if(!advertisement?.companyLogo)return false;
  const unit=Math.min(width/512,height/256),theme=advertisementThemeFor(advertisement),layout=advertisementLayoutFor(advertisement),index=COMPOSITIONS.findIndex(name=>layout===`${theme.id}-${name}`),redraw=()=>{drawAdvertisement(ctx,advertisement,x,y,width,height);onReady?.();};
  ctx.save();drawCartaz(ctx,advertisement,x,y,width,height,theme,Math.max(0,index),unit,redraw);ctx.restore();return true;
}
