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

export const ADVERTISEMENT_COMPOSITIONS=Object.freeze([
  'price-seal','market-strip','product-column','big-price','handbill','double-board',
  'price-left','price-first','corner-price','price-circle','open-frame','high-price',
]);
const COMPOSITIONS=ADVERTISEMENT_COMPOSITIONS;
// Original flat-nib lettering and a heavier hand for the numerals; both CC0.
const CARTAZ_FONT='"Suburban Cartaz", sans-serif';
const PRICE_FONT='"Suburban Preco", sans-serif';
const PRICE_INK='#d71920';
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

/** Choose an arrangement in a theme, stable across redraws and saved identities. */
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
  const company=String(ad.companyName||'').trim();let hadBranchPrefix=false;
  if(company){const escaped=company.replace(/[.*+?^${}()|[\]\\]/gu,'\\$&'),prefix=new RegExp(`^\\s*${escaped}\\s*(?:[—–:·-]\\s*)?`,'iu');hadBranchPrefix=new RegExp(`^\\s*${escaped}\\s*:`,'iu').test(text);text=text.replace(prefix,'').trim();}
  if(price){
    const priceOffset=text.indexOf(price.source),headline=text.slice(0,priceOffset<0?price.index:priceOffset)
      .replace(/^\s*(?:(?:na sua próxima compra|uma opção na sua lista|conheça esta opção|para conferir|anote na sua lista|confira)\s*:\s*)/iu,'')
      .replace(/^\s*[:—–·-]\s*/u,'').replace(/\s*(?:por|a|de)\s*$/iu,'').trim();
    const fallback=text.slice((priceOffset<0?price.index:priceOffset)+price.source.length).replace(/^\s*[:—–·-]\s*/u,'').match(/^[^.!?]+/u)?.[0]||'';
    return limitPosterCopy((headline||fallback).replace(/\s*([,.;:!?])\s*/gu,'$1').trim());
  }
  text=text.replace(/^\s*[:—–·-]\s*/u,'').trim();
  // Older generated copy starts with "Company: Branch.". A dash introduces
  // the actual message, whose opening sentence belongs on the poster.
  if(hadBranchPrefix){
    const first=text.match(/^[^.?!]{1,35}[.!?]\s*/u)?.[0];
    if(first&&!/[\d%]/u.test(first)&&text.slice(first.length).trim())text=text.slice(first.length).trim();
  }
  const question=text.match(/^[^.!?]*\?/u)?.[0];
  if(question)return limitPosterCopy(question.trim());
  const opening=limitPosterCopy((text.match(/^[^.!?]+[.!?]?/u)?.[0]||text).trim());
  return opening;
}

function posterCopy(ad,price) {
  // Product qualifiers and the basis of the price remain visible in smaller ink.
  const headline=compactPosterCopy(ad,price);
  if(!price)return {headline,detail:''};
  const original=String(ad.text??ad.message??''),before=original.slice(0,price.index),
    qualifiers=[...before.matchAll(/\(([^)]+)\)/gu)].map(match=>match[1]),
    after=original.slice(price.index+price.source.length).replace(/^\s*[.,;]\s*/u,'').trim(),
    suffix=before.trim()?after.match(/^[^.!?]+/u)?.[0]?.trim()||'':'';
  // A new sentence such as "Consulte a loja" is not part of the unit/conditions.
  const detail=limitPosterCopy([...qualifiers,...(original.slice(price.index+price.source.length).trim().startsWith('.')?[]:[suffix])].filter(Boolean).join(' · '));
  // Keep the whole supporting copy if it fits, so dots in quantities or
  // abbreviations never get mistaken for the end of a sentence.
  const tail=original.slice(price.index+price.source.length).replace(/\bLocaliza(?:ç|c)ão:\s*\([^)]*\)\.?/giu,'').trim(),
    callout=tail.startsWith('.')?tail.slice(1).trim():'',
    shortCallout=/[.!?]$/u.test(callout)&&callout.length<=72&&callout.split(/\s+/u).length<=10?callout:'';
  return {headline:headline.replace(/\s*\([^)]*\)/gu,'').trim(),detail:detail||shortCallout};
}

function limitPosterCopy(text) {
  const cleaned=String(text||'').trim(),words=cleaned.split(/\s+/u).filter(Boolean);
  if(words.length>10)return `${words.slice(0,10).join(' ')}…`;
  const characters=Array.from(cleaned);
  return characters.length>100?`${characters.slice(0,99).join('').replace(/\s+\S*$/u,'')}…`:cleaned;
}

/** Fit the actual ink, including accents and descenders, without squeezing glyphs. */
function inkMetrics(ctx,text,size) {
  const metrics=ctx.measureText(text);
  return {width:Math.max(metrics.width,(metrics.actualBoundingBoxLeft||0)+(metrics.actualBoundingBoxRight||0)),
    ascent:metrics.actualBoundingBoxAscent??size*.78,descent:metrics.actualBoundingBoxDescent??size*.16};
}

function drawLettering(ctx,text,box,{color='#161512',family=CARTAZ_FONT,maxSize=72,maxLines=3,align='center'}={}) {
  const value=String(text||'').normalize('NFC').toLocaleUpperCase('pt-BR');
  if(!value||box.w<=0||box.h<=0)return;
  let size=Math.min(maxSize,box.h),lines,metrics,total;
  const minimum=Math.max(.5,Math.min(size,maxSize*.30));
  for(;;){
    ctx.font=`400 ${size}px ${family}`;
    // Shrink to fit an intact word before considering letter-by-letter breaks.
    // Otherwise a name such as BANANA can become BANAN / A in a tall column.
    lines=wrap(ctx,value,box.w);metrics=lines.map(line=>inkMetrics(ctx,line,size));
    total=metrics.reduce((sum,m)=>sum+m.ascent+m.descent,0)+Math.max(0,lines.length-1)*size*.12;
    const wordsFit=value.split(/\s+/u).every(word=>ctx.measureText(word).width<=box.w);
    if((wordsFit&&lines.length<=maxLines&&total<=box.h&&metrics.every(m=>m.width<=box.w))||size<=minimum)break;
    size=Math.max(minimum,size-1);
  }
  // Long merchant names and unusually small supports still respect the region.
  if(lines.length>maxLines||total>box.h){
    const tallest=Math.max(...metrics.map(m=>m.ascent+m.descent),size*.7),
      count=Math.max(1,Math.min(maxLines,Math.floor((box.h+size*.12)/(tallest+size*.12))));
    lines=lines.slice(0,count);
    let last=lines.at(-1);
    while(last&&inkMetrics(ctx,`${last}…`,size).width>box.w)last=Array.from(last).slice(0,-1).join('');
    lines[count-1]=`${last}…`;
    metrics=lines.map(line=>inkMetrics(ctx,line,size));
    total=metrics.reduce((sum,m)=>sum+m.ascent+m.descent,0)+Math.max(0,lines.length-1)*size*.12;
  }
  ctx.fillStyle=color;ctx.textBaseline='alphabetic';ctx.textAlign=align;
  let top=box.y+(box.h-total)/2;
  for(let i=0;i<lines.length;i++){
    const anchor=align==='left'?box.x:align==='right'?box.x+box.w:box.x+box.w/2;
    ctx.fillText(lines[i],anchor,top+metrics[i].ascent);
    top+=metrics[i].ascent+metrics[i].descent+size*.12;
  }
}

const pendingPosterFonts=new Map();
function requestPosterFont(family,text,onReady) {
  const fonts=globalThis.document?.fonts,spec=`400 32px ${family}`;
  if(!fonts?.check||!fonts?.load||fonts.check(spec,text))return;
  let pending=pendingPosterFonts.get(family);
  if(!pending){
    pending={callbacks:new Set()};pendingPosterFonts.set(family,pending);
    Promise.resolve(fonts.load(spec,text)).then(loaded=>{
      pendingPosterFonts.delete(family);
      if(loaded.length)for(const callback of pending.callbacks)callback();
    },()=>pendingPosterFonts.delete(family));
  }
  pending.callbacks.add(onReady);
}

/** Reais, comma and raised cents are measured together as one price. */
function drawPrice(ctx,price,box) {
  const [reais,cents='00']=price.value.split(',');
  let size=box.h*1.30,parts,totalWidth,totalHeight;
  for(;;){
    const centsSize=size*.40,currencySize=size*.20,gap=size*.025;
    const measure=(text,fontSize,family)=>{
      ctx.font=`400 ${fontSize}px ${family}`;
      return {text,size:fontSize,family,...inkMetrics(ctx,text,fontSize)};
    };
    const main=measure(reais,size,PRICE_FONT),fraction=measure(`,${cents}`,centsSize,PRICE_FONT),currency=measure('R$',currencySize,CARTAZ_FONT);
    totalWidth=currency.width+main.width+fraction.width+gap*2;
    totalHeight=Math.max(main.ascent+main.descent,fraction.ascent+fraction.descent,currency.ascent+currency.descent);
    parts={main,fraction,currency,gap};
    if((totalWidth<=box.w&&totalHeight<=box.h)||size<=1)break;
    size=Math.max(1,size-1);
  }
  const {main,fraction,currency,gap}=parts,left=box.x+(box.w-totalWidth)/2,top=box.y+(box.h-totalHeight)/2;
  ctx.fillStyle=PRICE_INK;ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const paint=(part,x,baseline)=>{ctx.font=`400 ${part.size}px ${part.family}`;ctx.fillText(part.text,x,baseline);};
  paint(currency,left,top+main.ascent);
  paint(main,left+currency.width+gap,top+main.ascent);
  paint(fraction,left+currency.width+gap+main.width+gap,top+fraction.ascent);
}

function drawCartaz(ctx,ad,x,y,width,height,theme,index,onReady) {
  const price=textPrice(ad.text??ad.message),{headline,detail}=posterCopy(ad,price),u=Math.min(width/512,height/256),
    rect=(rx,ry,rw,rh)=>({x:x+width*rx,y:y+height*ry,w:width*rw,h:height*rh}),
    paper=[1,7,10].includes(index)?'#fffdf4':index===4?'#fff4b8':index===3?'#ffed22':'#ffeb36',ink='#171713',
    text=(value,box,options={})=>drawLettering(ctx,value,box,{maxSize:72*u,...options}),
    rule=(rx,ry,rw,rh,color)=>{ctx.fillStyle=color;ctx.fillRect(x+rx*width,y+ry*height,rw*width,rh*height);};
  ctx.fillStyle=paper;ctx.fillRect(x,y,width,height);
  // Thin rules and one header treatment provide variation without crowding the ink.
  if(index===0){
    rule(.035,.055,.36,.10,PRICE_INK);text(theme.label,rect(.045,.06,.34,.085),{color:paper,maxSize:22*u,maxLines:1});
    rule(.035,.175,.93,.006,PRICE_INK);
  }else if(index===1){
    text(theme.label,rect(.06,.035,.88,.07),{color:PRICE_INK,maxSize:19*u,maxLines:1});
    rule(.20,.12,.60,.006,PRICE_INK);
  }else if(index===2){
    rule(.035,.045,.012,.79,PRICE_INK);
    text(theme.label,rect(.07,.045,.85,.09),{color:PRICE_INK,maxSize:22*u,maxLines:1});
    if(price)rule(.47,.19,.004,.59,PRICE_INK);
  }else if(index===3){
    rule(.035,.035,.93,.008,PRICE_INK);
  }else if(index===4){
    ctx.strokeStyle=PRICE_INK;ctx.lineWidth=2*u;ctx.strokeRect(x+width*.025,y+height*.035,width*.95,height*.93);
    text(theme.label,rect(.08,.06,.84,.085),{color:PRICE_INK,maxSize:20*u,maxLines:1});
  }else if(index===5){
    rule(.52,.06,.44,.10,PRICE_INK);
    text(theme.label,rect(.535,.065,.41,.085),{color:paper,maxSize:21*u,maxLines:1});
  }else if(index===6){
    rule(.60,.065,.34,.09,PRICE_INK);
    text(theme.label,rect(.61,.07,.32,.075),{color:paper,maxSize:20*u,maxLines:1});
    if(price)rule(.57,.22,.004,.51,PRICE_INK);
  }else if(index===7){
    text(theme.label,rect(.05,.045,.90,.07),{color:PRICE_INK,maxSize:18*u,maxLines:1});
    if(price)rule(.20,.53,.60,.006,PRICE_INK);
  }else if(index===8){
    text(theme.label,rect(.66,.06,.29,.085),{color:PRICE_INK,maxSize:20*u,maxLines:1});
    if(price)rule(.065,.43,.24,.008,PRICE_INK);
  }else if(index===9){
    text(theme.label,rect(.055,.065,.43,.085),{color:PRICE_INK,maxSize:20*u,maxLines:1});
    if(price){
      ctx.strokeStyle=PRICE_INK;ctx.lineWidth=2*u;ctx.beginPath();
      ctx.ellipse(x+width*.75,y+height*.465,width*.215,height*.31,0,0,Math.PI*2);ctx.stroke();
    }
  }else if(index===10){
    // Four open corners are a single frame treatment, leaving the words clear.
    for(const [rx,ry]of [[.035,.06],[.825,.06],[.035,.83],[.825,.83]])rule(rx,ry,.14,.008,PRICE_INK);
    for(const rx of [.035,.963])for(const ry of [.06,.71])rule(rx,ry,.004,.12,PRICE_INK);
  }else{
    text(theme.label,rect(.055,.09,.39,.10),{color:PRICE_INK,maxSize:23*u,maxLines:1});
    rule(.06,.25,.30,.008,PRICE_INK);
  }
  const products=[
    rect(.055,.23,.40,.49),rect(.07,.17,.86,.24),rect(.07,.20,.37,.56),
    rect(.06,.095,.88,.24),rect(.07,.19,.86,.22),rect(.055,.14,.40,.58),
    rect(.61,.24,.33,.48),rect(.07,.57,.86,.18),rect(.06,.14,.54,.24),
    rect(.055,.23,.43,.46),rect(.07,.14,.86,.20),rect(.06,.39,.39,.34),
  ],prices=[
    rect(.48,.23,.47,.55),rect(.14,.445,.72,.40),rect(.51,.22,.44,.56),
    rect(.10,.38,.81,.45),rect(.13,.45,.74,.38),rect(.49,.25,.46,.55),
    rect(.055,.20,.49,.56),rect(.15,.135,.70,.36),rect(.34,.46,.60,.30),
    rect(.57,.27,.36,.40),rect(.12,.41,.76,.35),rect(.49,.16,.46,.53),
  ];
  if(price){
    text(headline,products[index],{color:ink,maxSize:([1,3,4,7,8,10].includes(index)?54:68)*u});
    if(detail){
      const detailBox=rect(.07,.795,.86,.055);
      prices[index].h=Math.min(prices[index].h,detailBox.y-prices[index].y-height*.025);
    }
    drawPrice(ctx,price,prices[index]);
    if(detail)text(detail,rect(.07,.795,.86,.055),{maxSize:14*u,maxLines:1});
  }else{
    // Service advertisements keep the actual short claim, with no fabricated price.
    const top=[3,10].includes(index)?.15:[6,8,11].includes(index)?.30:.23;
    text(headline,rect(.07,top,.86,.78-top),{color:ink,maxSize:88*u});
  }
  // The merchant identifies the seller; it is intentionally smaller than the offer.
  rule(.055,.865,.89,.004,ink);
  const logo=rect(.89,.89,.055,.07);
  drawPartyFlag(ctx,ad.companyLogo,logo.x,logo.y,logo.w,logo.h,onReady);
  text(ad.companyName,rect(.055,.89,.81,.065),{maxSize:14*u,maxLines:1});
}

/** All arrangements use the same renderer in previews and installed artwork. */
export function drawAdvertisement(ctx,advertisement,x,y,width,height,onReady=null) {
  if(!advertisement?.companyLogo||!(width>0&&height>0))return false;
  const theme=advertisementThemeFor(advertisement),layout=advertisementLayoutFor(advertisement),
    index=COMPOSITIONS.findIndex(name=>layout===`${theme.id}-${name}`),
    redraw=()=>{drawAdvertisement(ctx,advertisement,x,y,width,height);onReady?.();};
  requestPosterFont(CARTAZ_FONT,`${advertisement.companyName} ${advertisement.text??advertisement.message}`,redraw);
  if(textPrice(advertisement.text??advertisement.message))requestPosterFont(PRICE_FONT,'0123456789,.',redraw);
  ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
  drawCartaz(ctx,advertisement,x,y,width,height,theme,Math.max(0,index),redraw);
  ctx.restore();return true;
}

const NOTICE_COMPOSITIONS=Object.freeze(['header-band','type-sheet','side-callout','bottom-callout','corner-frame','value-column']);
export const NOTICE_POSTER_LAYOUTS=Object.freeze(['job','rent'].flatMap(kind=>NOTICE_COMPOSITIONS.map(name=>`${kind}-${name}`)));

export function noticePosterLayoutFor(notice) {
  if(!['job','rent'].includes(notice?.kind))return null;
  const id=Number.isSafeInteger(notice.id)?notice.id:0;
  return `${notice.kind}-${NOTICE_COMPOSITIONS[((id%NOTICE_COMPOSITIONS.length)+NOTICE_COMPOSITIONS.length)%NOTICE_COMPOSITIONS.length]}`;
}

function noticePrice(notice) {
  if(!Number.isSafeInteger(notice.amount)||notice.amount<0||!String(notice.period||'').trim())return null;
  return {value:`${Math.floor(notice.amount/100).toLocaleString('pt-BR')},${String(notice.amount%100).padStart(2,'0')}`};
}

function drawNotice(ctx,notice,x,y,width,height,index) {
  const price=noticePrice(notice),callout=notice.kind==='job'?'CONTRATA-SE':'ALUGA-SE',
    paper=[1,3].includes(index)?'#fffdf4':index===4?'#fff4b8':'#ffeb36',ink='#171713',u=Math.min(width/512,height/256),
    rect=(rx,ry,rw,rh)=>({x:x+width*rx,y:y+height*ry,w:width*rw,h:height*rh}),
    text=(value,box,options={})=>drawLettering(ctx,value,box,{color:ink,maxSize:56*u,...options}),
    rule=(rx,ry,rw,rh,color=PRICE_INK)=>{ctx.fillStyle=color;ctx.fillRect(x+width*rx,y+height*ry,width*rw,height*rh);};
  ctx.fillStyle=paper;ctx.fillRect(x,y,width,height);
  const headers=[rect(.055,.06,.89,.13),rect(.06,.06,.88,.17),rect(.045,.15,.30,.42),rect(.055,.70,.89,.12),rect(.08,.08,.84,.14),rect(.09,.06,.85,.14)],
    titles=[rect(.06,.29,.42,.33),rect(.07,.28,.86,.18),rect(.42,.10,.52,.22),rect(.06,.09,.41,.33),rect(.08,.29,.84,.18),rect(.06,.28,.42,.32)],
    amounts=[rect(.53,.29,.41,.32),rect(.18,.50,.64,.25),rect(.43,.39,.49,.27),rect(.52,.09,.42,.35),rect(.17,.51,.66,.25),rect(.56,.29,.38,.31)],
    periods=[rect(.53,.65,.41,.065),rect(.16,.77,.68,.055),rect(.43,.70,.49,.06),rect(.52,.48,.42,.065),rect(.17,.78,.66,.055),rect(.56,.65,.38,.06)],
    details=[rect(.06,.77,.88,.07),rect(.07,.85,.86,.05),rect(.42,.79,.52,.065),rect(.06,.58,.88,.07),rect(.08,.85,.84,.05),rect(.06,.77,.88,.07)];
  if(index===0||index===3){
    const band=headers[index];ctx.fillStyle=PRICE_INK;ctx.fillRect(band.x-width*.015,band.y-height*.015,band.w+width*.03,band.h+height*.03);
  }else if(index===2){
    rule(.37,.09,.004,.74);
  }else if(index===4){
    for(const rx of [.035,.963])for(const ry of [.045,.77])rule(rx,ry,.004,.15);
    for(const rx of [.035,.825])for(const ry of [.045,.92])rule(rx,ry,.14,.008);
  }else if(index===5){
    rule(.05,.055,.015,.16);if(price)rule(.52,.28,.004,.43);
  }else{
    rule(.16,.245,.68,.006);
  }
  text(callout,headers[index],{color:index===0||index===3?paper:PRICE_INK,maxSize:48*u,maxLines:index===2?2:1});
  if(price){
    text(notice.title,titles[index],{maxSize:50*u});
    drawPrice(ctx,price,amounts[index]);
    // The charging period is part of the offer, never inferred from the amount.
    text(notice.period,periods[index],{maxSize:18*u,maxLines:1});
  }else{
    const area=index===2?rect(.42,.12,.52,.60):index===3?rect(.06,.09,.88,.42):rect(.07,.29,.86,.42);
    text(notice.title,area,{maxSize:70*u});
  }
  text(notice.details,details[index],{maxSize:18*u,maxLines:1});
  if(notice.issuer){
    if(index!==4)rule(.06,.91,.88,.004,ink);
    text(notice.issuer,rect(.06,.935,.88,.045),{maxSize:12*u,maxLines:1});
  }
}

/** Employment and rental offers share the original lettering without a merchant logo. */
export function drawNoticePoster(ctx,notice,x,y,width,height,onReady=null) {
  const layout=noticePosterLayoutFor(notice);
  if(!layout||!(width>0&&height>0))return false;
  const index=NOTICE_COMPOSITIONS.findIndex(name=>layout===`${notice.kind}-${name}`),
    redraw=()=>{drawNoticePoster(ctx,notice,x,y,width,height);onReady?.();};
  requestPosterFont(CARTAZ_FONT,`${notice.title} ${notice.details} ${notice.issuer}`,redraw);
  if(noticePrice(notice))requestPosterFont(PRICE_FONT,'0123456789,.',redraw);
  ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
  drawNotice(ctx,notice,x,y,width,height,index);ctx.restore();return true;
}
