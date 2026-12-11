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
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {lines.push(line);line = word;}
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

const COMPOSITIONS = Object.freeze(['price-seal','market-strip','product-column','big-price','handbill','double-board']);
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
  return match?{value:match[1],source:match[0]}:null;
}

function drawLabel(ctx,text,x,y,width,height,{color='#493d32',size=24,weight='bold',align='left',unit=1,family='sans-serif'}={}) {
  let fontSize=Math.max(1,size*unit);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  do{ctx.font=`${weight} ${fontSize}px ${family}`;if(ctx.measureText(String(text||'')).width<=width||fontSize<=8*unit)break;fontSize-=unit;}while(fontSize>0);
  const anchor=align==='center'?x+width/2:align==='right'?x+width:x;ctx.fillText(String(text||''),anchor,y+height/2,width);
}

const pendingPosterFonts=new Map();
function requestPosterFont(family,text,onReady) {
  const match=family.match(/"([^"]+)"/u),fonts=globalThis.document?.fonts;
  if(!match||!fonts?.check||!fonts?.load||typeof onReady!=='function')return;
  const name=match[1],spec=`400 32px "${name}"`;
  if(fonts.check(spec,text))return;
  let pending=pendingPosterFonts.get(name);
  if(!pending){
    pending={callbacks:new Set()};pendingPosterFonts.set(name,pending);
    Promise.resolve(fonts.load(spec,text)).then(loaded=>{
      pendingPosterFonts.delete(name);if(loaded.length)for(const callback of pending.callbacks)callback();
    },()=>pendingPosterFonts.delete(name));
  }
  pending.callbacks.add(onReady);
}

function drawPaint(ctx,text,x,y,width,height,{color,size=38,outline=null,align='center',unit=1,weight='900',family='"Permanent Marker", Impact, "Arial Narrow", sans-serif'}={}) {
  const value=String(text||'').toLocaleUpperCase('pt-BR');let fontSize=size*unit,lines=[];
  do{ctx.font=`${weight} ${fontSize}px ${family}`;lines=wrap(ctx,value,width);if(lines.length*fontSize*1.06<=height||fontSize<=8*unit)break;fontSize-=unit;}while(fontSize>0);
  const lineHeight=Math.min(fontSize*1.06,height/Math.max(1,lines.length));ctx.textAlign=align;ctx.textBaseline='middle';
  const anchor=align==='center'?x+width/2:align==='right'?x+width:x;
  lines.forEach((line,index)=>{const lineY=y+lineHeight*(index+.5);if(outline&&ctx.strokeText){ctx.lineWidth=Math.max(2*unit,fontSize*.09);ctx.lineJoin='round';ctx.strokeStyle=outline;ctx.strokeText(line,anchor,lineY,width);}ctx.fillStyle=color;ctx.fillText(line,anchor,lineY,width);});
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
  ctx.save();ctx.fillStyle=theme.marker;ctx.strokeStyle=theme.accent;ctx.lineWidth=Math.max(2,3*unit);
  if(circle){ctx.beginPath();ctx.arc(cx,cy,radius*.96,0,Math.PI*2);ctx.fill();ctx.stroke();}
  else{ctx.fillRect(x,y,width,height);ctx.strokeRect(x+unit,y+unit,width-2*unit,height-2*unit);}
  ctx.restore();
  const inset=circle?radius*.17:pad,boxX=cx-(circle?radius:width/2)+inset,boxWidth=(circle?radius*2:width)-inset*2,
    currencySize=Math.max(12*unit,Math.min(22*unit,height*.18)),digitsTop=y+height*.25,digitsHeight=height*.72,
    centsWidth=Math.min(boxWidth*.31,Math.max(22*unit,height*.38)),digitsWidth=Math.max(1,boxWidth-centsWidth-pad),fontFamily='"Bangers", "Black Ops One", Impact, "Arial Narrow", sans-serif';
  drawLabel(ctx,'R$',boxX,y+height*.035,Math.min(boxWidth*.28,38*unit),currencySize,{color:theme.ink,size:currencySize,unit:1,align:'left',family:'"JetBrains Mono", monospace'});
  let fontSize=Math.max(8*unit,digitsHeight*.96);ctx.save();ctx.textAlign='right';ctx.textBaseline='middle';
  do{ctx.font=`400 ${fontSize}px ${fontFamily}`;if(ctx.measureText(reais).width<=digitsWidth||fontSize<=8*unit)break;fontSize=Math.max(8*unit,fontSize-unit);}while(fontSize>0);
  const digitsX=boxX+boxWidth-centsWidth-pad,baseline=digitsTop+digitsHeight*.63;
  ctx.lineJoin='round';ctx.lineWidth=Math.max(2*unit,fontSize*.09);ctx.strokeStyle='#fff7df';ctx.strokeText?.(reais,digitsX,baseline);
  ctx.fillStyle=theme.accent;ctx.fillText(reais,digitsX,baseline);
  const centsSize=Math.max(9*unit,Math.min(fontSize*.38,height*.31));ctx.font=`400 ${centsSize}px ${fontFamily}`;ctx.textAlign='left';
  const centsX=digitsX+pad*.45,centsY=y+height*.28;ctx.strokeStyle='#fff7df';ctx.lineWidth=Math.max(1.5*unit,centsSize*.08);ctx.strokeText?.(`,${cents}`,centsX,centsY,centsWidth);
  ctx.fillStyle=theme.accent;ctx.fillText(`,${cents}`,centsX,centsY,centsWidth);ctx.restore();
}

function drawCartaz(ctx,ad,x,y,width,height,theme,compositionIndex,unit,onReady) {
  const pad=13*unit,price=textPrice(ad.text??ad.message),text=String(ad.text??ad.message??''),withoutPrice=price?text.replace(price.source,' ').replace(/\s+(?:por|a|de)\s*(?=[,.;!?]|$)/iu,' ').replace(/\s+([,.;:!?])/gu,'$1').replace(/\s{2,}/gu,' ').trim():text,
    footer=ad.sellerName?27*unit:pad,logoW=66*unit,logoH=logoW*76/120;
  ctx.fillStyle=theme.paper;ctx.fillRect(x,y,width,height);ctx.strokeStyle=theme.ink;ctx.lineWidth=Math.max(1,2.5*unit);ctx.strokeRect(x+2*unit,y+2*unit,width-4*unit,height-4*unit);
  drawMotif(ctx,theme,x,y,width,height,compositionIndex,unit);
  const logoReady=()=>{drawCartaz(ctx,ad,x,y,width,height,theme,compositionIndex,unit);onReady?.();};
  requestPosterFont('"Permanent Marker", cursive',withoutPrice,logoReady);
  if(price)requestPosterFont('"Bangers", "Black Ops One", sans-serif',price.value,logoReady);
  if(compositionIndex===0){
    ctx.fillStyle=theme.accent;ctx.fillRect(x,y,width,43*unit);
    drawLabel(ctx,theme.label,x+pad,y,width-logoW-pad*3,43*unit,{color:theme.paper,size:23,unit,family:'Impact, "Arial Narrow", sans-serif'});
    drawLogo(ctx,ad,x+width-logoW-pad,y+5*unit,logoW,logoH,logoReady);
    drawLabel(ctx,ad.companyName,x+pad,y+44*unit,width*.62,17*unit,{color:theme.ink,size:13,unit});
    drawPaint(ctx,withoutPrice,x+pad,y+65*unit,width*.62,height-65*unit-footer-pad,{color:theme.ink,outline:theme.paper,size:34,unit,align:'left'});
    drawPrice(ctx,price,x+width*.66,y+60*unit,width*.32,height-60*unit-footer,theme,unit);
  }else if(compositionIndex===1){
    drawLogo(ctx,ad,x+pad,y+pad,logoW,logoH,logoReady);drawLabel(ctx,ad.companyName,x+pad+logoW+8*unit,y+pad,width-logoW-pad*3,logoH,{color:theme.ink,size:21,unit});
    ctx.fillStyle=theme.secondary;ctx.fillRect(x,y+58*unit,width,29*unit);drawLabel(ctx,theme.label,x+pad,y+58*unit,width-pad*2,29*unit,{color:theme.paper,size:19,unit,align:'center'});
    drawPaint(ctx,withoutPrice,x+pad*1.5,y+93*unit,width-pad*3,height-93*unit-footer-(price?82*unit:pad),{color:theme.accent,outline:theme.paper,size:34,unit});
    if(price)drawPrice(ctx,price,x+width*.2,y+height-footer-84*unit,width*.6,78*unit,theme,unit,{circle:false});
  }else if(compositionIndex===2){
    const sidebar=width*.29;ctx.fillStyle=theme.secondary;ctx.fillRect(x,y,sidebar,height);
    drawLogo(ctx,ad,x+(sidebar-logoW*.78)/2,y+pad,logoW*.78,logoH*.78,logoReady);drawLabel(ctx,theme.label,x+pad*.55,y+pad+logoH*.8,sidebar-pad*1.1,54*unit,{color:theme.paper,size:17,unit,align:'center'});
    drawLabel(ctx,ad.companyName,x+pad*.5,y+height*.52,sidebar-pad,height*.2,{color:theme.paper,size:15,unit,align:'center',family:'Impact, "Arial Narrow", sans-serif'});
    drawPaint(ctx,withoutPrice,x+sidebar+pad,y+pad,width-sidebar-pad*2,height-footer-pad*2-(price?94*unit:0),{color:theme.ink,outline:theme.paper,size:32,unit,align:'left'});
    if(price)drawPrice(ctx,price,x+sidebar+pad,y+height-footer-94*unit,width-sidebar-pad*2,88*unit,theme,unit,{circle:false,align:'left'});
  }else if(compositionIndex===3){
    drawLogo(ctx,ad,x+pad,y+pad,logoW,logoH,logoReady);drawLabel(ctx,ad.companyName,x+pad+logoW+8*unit,y+pad,width-logoW-pad*3,logoH,{color:theme.ink,size:22,unit});
    if(price){drawPaint(ctx,withoutPrice,x+pad,y+57*unit,width*.53,height-57*unit-footer-pad,{color:theme.ink,outline:theme.paper,size:32,unit,align:'left'});drawPrice(ctx,price,x+width*.58,y+52*unit,width*.39,height-52*unit-footer,theme,unit,{circle:false});}
    else drawPaint(ctx,withoutPrice,x+pad,y+55*unit,width-pad*2,height-55*unit-footer-pad,{color:theme.accent,outline:theme.paper,size:34,unit});
  }else if(compositionIndex===4){
    ctx.fillStyle=theme.secondary;ctx.fillRect(x+7*unit,y+7*unit,width-14*unit,height-14*unit);ctx.fillStyle=theme.paper;ctx.fillRect(x+13*unit,y+13*unit,width-26*unit,height-26*unit);
    ctx.fillStyle=theme.accent;ctx.fillRect(x+pad,y+pad,width-pad*2,38*unit);drawLabel(ctx,theme.label,x+pad,y+pad,width-pad*2,38*unit,{color:theme.paper,size:20,unit,align:'center'});
    drawLogo(ctx,ad,x+width-pad-logoW,y+pad+43*unit,logoW,logoH,logoReady);drawLabel(ctx,ad.companyName,x+pad,y+pad+43*unit,width-logoW-pad*3,logoH,{color:theme.ink,size:18,unit});
    drawPaint(ctx,withoutPrice,x+pad*1.5,y+pad+84*unit,width-pad*3,height-footer-pad*2-84*unit-(price?76*unit:0),{color:theme.accent,outline:theme.marker,size:34,unit});
    if(price)drawPrice(ctx,price,x+width*.2,y+height-footer-78*unit,width*.6,72*unit,theme,unit,{circle:false});
  }else{
    const badge=width*.34;ctx.fillStyle=theme.accent;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+badge,y);ctx.lineTo(x+badge*.7,y+38*unit);ctx.lineTo(x,y+38*unit);ctx.closePath();ctx.fill();
    drawLabel(ctx,theme.label,x+6*unit,y,badge-12*unit,38*unit,{color:theme.paper,size:17,unit,align:'center'});
    drawLogo(ctx,ad,x+width-logoW-pad,y+pad,logoW,logoH,logoReady);drawLabel(ctx,ad.companyName,x+pad,y+44*unit,width-pad*2,26*unit,{color:theme.ink,size:20,unit,align:'center'});
    if(price){drawPaint(ctx,withoutPrice,x+pad,y+72*unit,width*.57,height-72*unit-footer-pad,{color:theme.ink,outline:theme.paper,size:30,unit});drawPrice(ctx,price,x+width*.6,y+72*unit,width*.36,height-72*unit-footer,theme,unit);}
    else drawPaint(ctx,withoutPrice,x+pad*1.5,y+73*unit,width-pad*3,height-73*unit-footer-pad,{color:theme.accent,outline:theme.paper,size:35,unit});
  }
  if(ad.sellerName){ctx.fillStyle=theme.ink;ctx.fillRect(x+pad,y+height-footer-2*unit,width-pad*2,1.5*unit);drawLabel(ctx,`Vendedor: ${ad.sellerName}`,x+pad,y+height-footer,width-pad*2,footer,{color:theme.ink,size:14,unit,align:compositionIndex%2?'right':'left'});}
  if(compositionIndex===0||compositionIndex===4){ctx.fillStyle=theme.marker;ctx.fillRect(x+width*.08,y+height-8*unit,width*.84,2*unit);}
}

/** Seventy-eight stable cartazismo compositions share the installed and preview render path. */
export function drawAdvertisement(ctx,advertisement,x,y,width,height,onReady=null) {
  if(!advertisement?.companyLogo)return false;
  const unit=Math.min(width/512,height/256),theme=advertisementThemeFor(advertisement),layout=advertisementLayoutFor(advertisement),index=COMPOSITIONS.findIndex(name=>layout===`${theme.id}-${name}`),redraw=()=>{drawAdvertisement(ctx,advertisement,x,y,width,height);onReady?.();};
  ctx.save();drawCartaz(ctx,advertisement,x,y,width,height,theme,Math.max(0,index),unit,redraw);ctx.restore();return true;
}
