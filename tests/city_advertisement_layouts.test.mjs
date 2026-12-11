import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVERTISEMENT_COMPOSITIONS,ADVERTISEMENT_LAYOUTS,advertisementLayoutFor,advertisementThemeFor,drawAdvertisement,NOTICE_POSTER_LAYOUTS,noticePosterLayoutFor,drawNoticePoster} from '../js/city_advertisement_identity.js';

const fontSize=font=>Number(String(font).match(/([\d.]+)px/u)?.[1]||0);
const cartazFamily=/"Suburban Cartaz"/u,priceFamily=/"Suburban Preco"/u;

function approximateMetrics(text,font,align='left') {
  const size=fontSize(font),value=String(text),width=Array.from(value).reduce((sum,char)=>sum+(/[I1.,:;!']/u.test(char)?.26:/[MW]/u.test(char)?.85:/\s/u.test(char)?.30:.58)*size,0),
    anchor=align==='center'?width/2:align==='right'?width:0;
  return {width,actualBoundingBoxLeft:anchor-size*.025,actualBoundingBoxRight:width-anchor-size*.035,
    actualBoundingBoxAscent:size*(/[ÀÁÂÃÄÉÊÍÓÔÕÚÜ]/u.test(value)?.96:.73),
    actualBoundingBoxDescent:size*(/[Çç]/u.test(value)?.24:/[,;]/u.test(value)?.13:.035)};
}

function recordingContext() {
  const operations=[],stack=[],stateKeys=['fillStyle','strokeStyle','font','textAlign','textBaseline','lineWidth','lineJoin'];
  const ctx={canvas:{width:512,height:256},fillStyle:'#fff',strokeStyle:'#000',font:'12px sans-serif',textAlign:'left',textBaseline:'alphabetic',lineWidth:1,lineJoin:'miter',
    save(){stack.push(Object.fromEntries(stateKeys.map(key=>[key,this[key]])));operations.push(['save']);},
    restore(){Object.assign(this,stack.pop()||{});operations.push(['restore']);},
    beginPath(){},rect(x,y,w,h){operations.push(['rect',x,y,w,h]);},clip(){operations.push(['clip']);},closePath(){},moveTo(){},lineTo(){},fill(){operations.push(['fill',this.fillStyle]);},stroke(){},ellipse(){},arc(){},quadraticCurveTo(){},
    fillRect(x,y,width,height){operations.push(['fillRect',x,y,width,height,this.fillStyle]);},
    strokeRect(x,y,width,height){operations.push(['strokeRect',x,y,width,height,this.strokeStyle]);},
    fillText(text,x,y,maxWidth){operations.push(['fillText',String(text),x,y,maxWidth,this.textAlign,this.fillStyle,this.font,this.textBaseline]);},
    strokeText(text,x,y,maxWidth){operations.push(['strokeText',String(text),x,y,maxWidth,this.strokeStyle,this.font]);},
    measureText(text){return approximateMetrics(text,this.font,this.textAlign);}};
  return {ctx,operations};
}

const themes=[
  ['feira','greengrocer','Banana prata por R$ 2,50.'],
  ['acougue','market','Carne bovina por R$ 25,75.'],
  ['peixaria','market','Filé de peixe por R$ 18,90.'],
  ['padaria','bakery','Pão por R$ 5,00.'],
  ['cozinha','restaurant','Marmita por R$ 18,00.'],
  ['mercearia','market','Óleo por R$ 9,50.'],
  ['moda','clothing_store','Calçados por R$ 50,00.'],
  ['oficina','toolmaker','Ferramentas por R$ 22,00.'],
  ['mobilidade','cycle_shop','Bicicleta por R$ 120,00.'],
  ['saude','pharmacy','Remédio por R$ 16,50.'],
  ['servicos','laundromat','Lavagem completa para suas roupas.'],
  ['cultura','publisher','Conheça nossos livros e panfletos.'],
  ['geral','unknown_business','Conheça nosso atendimento.'],
];

function advertisement(id,theme=themes[0]) {
  const [,companyType,message]=theme;
  return {id,companyId:12,companyType,companyName:'Mercado da Praça',sellerName:'Bia',companyLogo:{background:'#c16a31',foreground:'#fff2c8'},message};
}

const textOps=operations=>operations.filter(op=>op[0]==='fillText');
function headlineOps(operations,item) {
  const merchant=item.companyName.toLocaleUpperCase('pt-BR'),theme=advertisementThemeFor(item).label;
  return textOps(operations).filter(op=>cartazFamily.test(op[7])&&![merchant,theme,'R$'].includes(op[1]));
}
const priceOps=operations=>textOps(operations).filter(op=>priceFamily.test(op[7])||op[1]==='R$');
const joined=operations=>operations.map(op=>op[1]).join(' ');
function inkBounds(op) {
  const metrics=approximateMetrics(op[1],op[7],op[5]);
  assert.equal(op[8],'alphabetic','the recorder measures alphabetic baselines');
  return {left:op[2]-metrics.actualBoundingBoxLeft,right:op[2]+metrics.actualBoundingBoxRight,
    top:op[3]-metrics.actualBoundingBoxAscent,bottom:op[3]+metrics.actualBoundingBoxDescent};
}
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;

// The recorder checks layout invariants. Actual glyph contours and small-scale
// readability are additionally inspected in the browser preview.
test('advertising theme and layout combinations stay distinct and stable per installation',()=>{
  assert.equal(ADVERTISEMENT_COMPOSITIONS.length,12);
  assert.equal(ADVERTISEMENT_LAYOUTS.length,themes.length*ADVERTISEMENT_COMPOSITIONS.length);
  const rendered=[];
  for(const [themeId,companyType,message] of themes){
    const layouts=new Set();
    for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
      const item=advertisement(id,[themeId,companyType,message]),{ctx,operations}=recordingContext();
      assert.equal(advertisementThemeFor(item).id,themeId);
      const layout=advertisementLayoutFor(item);layouts.add(layout);
      assert.equal(drawAdvertisement(ctx,item,0,0,512,256),true);
      assert(textOps(operations).some(op=>op[1]==='MERCADO DA PRAÇA'),'the advertiser name stays visible');
      assert(!textOps(operations).some(op=>op[1].includes('Vendedor: Bia')),'seller identity stays in the record');
      assert(textOps(operations).some(op=>op[1]==='R$')||!message.includes('R$'));
      rendered.push(JSON.stringify(operations));
      assert.equal(advertisementLayoutFor(item),layout,'redraws keep the selected layout');
    }
    assert.equal(layouts.size,ADVERTISEMENT_COMPOSITIONS.length,`${themeId} exposes every arrangement`);
  }
  assert.equal(new Set(rendered).size,ADVERTISEMENT_LAYOUTS.length,'every theme and arrangement has a distinct composition');
});

test('the original six layout identities are preserved while new arrangements add variety',()=>{
  const original=['price-seal','market-strip','product-column','big-price','handbill','double-board'];
  assert.deepEqual(ADVERTISEMENT_COMPOSITIONS.slice(0,original.length),original);
  for(let id=0;id<original.length;id++)assert.equal(advertisementLayoutFor(advertisement(id)),`feira-${original[id]}`);
  const records=[];
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item={...advertisement(id),message:'Lavagem completa para suas roupas.'},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    records.push(JSON.stringify(operations));
  }
  assert.equal(new Set(records).size,ADVERTISEMENT_COMPOSITIONS.length,'service advertisements also use distinct visual arrangements');
});

test('cartaz de hortifruti highlights the exact price without changing ad copy',()=>{
  const item=advertisement(3),before=structuredClone(item),{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  assert.deepEqual(item,before);
  assert(textOps(operations).some(op=>op[1]==='2'));
  assert(textOps(operations).some(op=>op[1]===',50'));
  assert(textOps(operations).some(op=>op[1]==='R$'));
  assert.equal(joined(headlineOps(operations,item)),'BANANA PRATA');
});

test('a price is separated from its merchandise without a dangling preposition or invented slogan',()=>{
  const item={...advertisement(3),message:'Banana por R$ 2,50.'},{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  assert.equal(joined(headlineOps(operations,item)),'BANANA');
});

test('service openings survive the company dash while legacy company and branch prefixes remain hidden',()=>{
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++)for(const message of [
    'Barbearia do Zé — Seu cabelo tá pedindo tesoura? Pergunte pelos horários.',
    'Barbearia do Zé: Barbearia. Seu cabelo tá pedindo tesoura? Pergunte pelos horários.',
  ]){
    const item={...advertisement(id),companyName:'Barbearia do Zé',companyType:'barber',message},
      before=structuredClone(item),{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    assert.equal(joined(headlineOps(operations,item)),'SEU CABELO TÁ PEDINDO TESOURA?');
    assert(textOps(operations).some(op=>op[1]==='BARBEARIA DO ZÉ'),'the business still identifies the poster');
    assert.equal(priceOps(operations).length,0,'a service invitation does not acquire a price');
    assert.deepEqual(item,before,'shortening the poster preserves its full saved text');
  }
});

test('a short complete callout follows the real price as secondary lettering',()=>{
  const callout='A conversa começa no café.';
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item={...advertisement(id),message:`Café por R$ 12,90. ${callout}`},
      before=structuredClone(item),{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    const detail=textOps(operations).find(op=>op[1]===callout.toLocaleUpperCase('pt-BR')),
      product=textOps(operations).find(op=>op[1]==='CAFÉ');
    assert(detail&&product,`product and complete callout remain visible in composition ${id}`);
    assert(fontSize(detail[7])<fontSize(product[7]),'the callout remains secondary to the product');
    assert.equal(priceOps(operations).filter(op=>op[1]!=='R$').map(op=>op[1]).join(''),'12,90');
    assert(priceOps(operations).every(op=>!overlaps(inkBounds(detail),inkBounds(op))),'the callout leaves the exact price clear');
    assert(!overlaps(inkBounds(detail),inkBounds(product)),'the callout leaves the product clear');
    assert.deepEqual(item,before);
  }
});

test('short supporting copy retains thousands, abbreviations and complete sentences',()=>{
  for(const callout of ['Pacote de 1.000 g.','Entrega na Av. Brasil.','Primeiro o café. Depois a conversa.']){
    const item={...advertisement(3),message:`Produto por R$ 4,99. ${callout} Localização: (2, 4).`},
      {ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    assert(textOps(operations).some(op=>op[1]===callout.toLocaleUpperCase('pt-BR')),callout);
    assert(!joined(textOps(operations)).includes('LOCALIZAÇÃO'));
    assert.equal(priceOps(operations).filter(op=>op[1]!=='R$').map(op=>op[1]).join(''),'4,99');
  }
});

test('explicit price units and quantities take precedence over a supplied callout',()=>{
  const callout='Não esqueça de levar.';
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++)for(const [offer,detail]of [
    ['Banana prata (unidade) por R$ 2,50.','UNIDADE'],
    ['Banana prata por R$ 2,50/kg.','/KG'],
    ['Café por R$ 12,90 o pacote de 500g.','O PACOTE DE 500G'],
  ]){
    const item={...advertisement(id),message:`${offer} ${callout}`},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    assert(textOps(operations).some(op=>op[1]===detail),`${detail} retains its place in composition ${id}`);
    assert(!joined(textOps(operations)).includes(callout.toLocaleUpperCase('pt-BR')),'a slogan never displaces the unit or quantity');
  }
});

test('a long callout is omitted from the small detail line without truncating its sentence',()=>{
  const callout='A hora do almoço chegou e ninguém quer passar o resto do dia discutindo quem vai lavar a louça da cozinha.';
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item={...advertisement(id),message:`Marmita por R$ 18,00. ${callout}`},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    const visible=joined(textOps(operations));
    assert(textOps(operations).some(op=>op[1]==='MARMITA'));
    assert.equal(priceOps(operations).filter(op=>op[1]!=='R$').map(op=>op[1]).join(''),'18,00');
    assert(!visible.includes('A HORA')&&!visible.includes('…'),'the callout is not printed as a truncated fragment');
    assert(item.message.endsWith(callout),'the full sentence remains in the saved advertisement');
  }
});

test('price units and product quantities remain visible as secondary details',()=>{
  for(const [message,required] of [
    ['Banana prata (unidade) por R$ 2,50.',['UNIDADE']],
    ['Banana prata por R$ 2,50/kg.',['/KG']],
    ['Açúcar cristal (pacote de 500g) por R$ 4,99.',['PACOTE DE 500G']],
    ['Café por R$ 12,90 o pacote de 500g.',['O PACOTE DE 500G']],
  ])for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item={...advertisement(id),message},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    for(const expected of required){
      const detail=textOps(operations).find(op=>op[1].includes(expected));
      assert(detail,`${expected} stays visible in composition ${id}`);
      assert(fontSize(detail[7])<Math.max(...priceOps(operations).map(op=>fontSize(op[7]))),'units stay secondary to the price');
      const detailBounds=inkBounds(detail);
      assert(priceOps(operations).every(op=>!overlaps(detailBounds,inkBounds(op))),'the unit label has clear space');
    }
    assert.equal(item.message,message,'rendering never changes the saved product quantities');
  }
});

test('a price at the start keeps its product and services retain their actual claim',()=>{
  for(const [message,expected]of [
    ['R$ 2,50 o quilo da banana.','O QUILO DA BANANA'],
    ['Lavagem de roupas delicadas, secagem e entrega gratuitas no bairro.','LAVAGEM DE ROUPAS DELICADAS, SECAGEM E ENTREGA GRATUITAS NO BAIRRO.'],
  ]){
    const item={...advertisement(2),message},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    assert.equal(joined(headlineOps(operations,item)),expected);
    if(!message.includes('R$')){
      const copy=headlineOps(operations,item).map(inkBounds);
      const rules=operations.filter(op=>op[0]==='fillRect'&&op[3]<4&&op[4]>40)
        .map(op=>({left:op[1],right:op[1]+op[3],top:op[2],bottom:op[2]+op[4]}));
      assert(rules.every(rule=>copy.every(line=>!overlaps(rule,line))),'vertical rules never cross service lettering');
    }
  }
});

test('short poster copy preserves local slogans and concrete financial claims',()=>{
  const farm={...advertisement(6,['feira','farm','Quer Tamarindo? Fazenda Oncina. Localização: (2, 4).']),companyName:'Fazenda Oncina'},
    {ctx:farmCtx,operations:farmOps}=recordingContext();
  drawAdvertisement(farmCtx,farm,0,0,512,256);
  assert.equal(joined(headlineOps(farmOps,farm)),'QUER TAMARINDO?');
  assert(!textOps(farmOps).some(op=>op[1].includes('LOCALIZAÇÃO')));

  const bank={...advertisement(7,['bank','bank','Banco Master 150% CDI']),companyName:'Banco Master'},
    {ctx:bankCtx,operations:bankOps}=recordingContext();
  drawAdvertisement(bankCtx,bank,0,0,512,256);
  assert.equal(joined(headlineOps(bankOps,bank)),'150% CDI');
  assert(textOps(bankOps).some(op=>op[1]==='BANCO MASTER'));
  assert.equal(priceOps(bankOps).length,0,'a financial claim is not converted into a retail price');
});

test('price numerals stay large and dominate the product in every composition',()=>{
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item=advertisement(id),{ctx,operations}=recordingContext();drawAdvertisement(ctx,item,0,0,512,256);
    const reais=priceOps(operations).find(op=>op[1]==='2'),cents=priceOps(operations).find(op=>op[1]===',50'),currency=priceOps(operations).find(op=>op[1]==='R$');
    assert(reais&&fontSize(reais[7])>=40,`price remains large in composition ${id}`);
    assert(fontSize(reais[7])>Math.max(...headlineOps(operations,item).map(op=>fontSize(op[7]))),`price dominates composition ${id}`);
    assert(fontSize(cents[7])<fontSize(reais[7]),'centavos remain secondary');
    assert(inkBounds(cents).bottom<inkBounds(reais).bottom,'centavos are raised');
    assert(fontSize(currency[7])>=12,'currency remains readable');
    assert.equal(reais[6],cents[6],'reais and centavos share their price ink');
    assert(!operations.some(op=>op[0]==='strokeText'),'price and product ink stay clear of heavy outlines');
  }
});

test('merchant-specific themes win while broad markets and farms follow their advertised crop',()=>{
  assert.equal(advertisementThemeFor(advertisement(1,['peixaria','fishery','Oferta da semana.'])).id,'peixaria');
  assert.equal(advertisementThemeFor(advertisement(1,['cozinha','market','Coxinha de frango por R$ 8,00.'])).id,'cozinha');
  assert.equal(advertisementThemeFor(advertisement(1,['feira','farm','Arroz (unidade) por R$ 1.234,56.'])).id,'mercearia');
  assert.equal(advertisementThemeFor(advertisement(1,['feira','farm','Banana prata (unidade) por R$ 2,50.'])).id,'feira');
});

test('large retail prices retain the exact thousands and readable numerals in every composition',()=>{
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item={...advertisement(id),companyType:'market',message:'Arroz especial por R$ 1.234,56.'},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    const numerals=priceOps(operations).find(op=>op[1]==='1.234');
    assert(numerals&&fontSize(numerals[7])>=40,`thousands remain readable in composition ${id}`);
    assert(priceOps(operations).some(op=>op[1]===',56'));
    assert.equal(advertisementThemeFor(item).id,'mercearia');
  }
});

test('short merchandise names use the original lettering without splitting ordinary words',()=>{
  for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++){
    const item=advertisement(id),{ctx,operations}=recordingContext();drawAdvertisement(ctx,item,0,0,512,256);
    const title=headlineOps(operations,item);
    assert(title.some(op=>op[1].includes('BANANA')&&fontSize(op[7])>=28),`short title stays prominent in composition ${id}`);
    assert.equal(joined(title),'BANANA PRATA','normal product words remain intact');
    assert(title.every(op=>cartazFamily.test(op[7])));
    assert(priceOps(operations).filter(op=>op[1]!=='R$').every(op=>priceFamily.test(op[7])));
    assert(textOps(operations).every(op=>op[4]===undefined),'lettering is painted at its measured width without horizontal compression');
  }
});

test('exceptionally long merchandise words wrap without canvas horizontal compression',()=>{
  const item={...advertisement(2),message:`${'Supermercado'.repeat(10)} por R$ 2,50.`},{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  const lines=headlineOps(operations,item);
  assert(lines.length>1,'an oversized word breaks into readable lines');
  assert(lines.every(op=>op[4]===undefined),'lettering is drawn at its measured width');
  assert(joined(lines).replace(/\s/gu,'').startsWith('SUPERMERCADO'),'the product is still identifiable');
});

test('poster shortens generic paragraphs while preserving their actual content and seller identity',()=>{
  const item={...advertisement(2),message:'Produto especial '.repeat(45)},{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  const copyLines=headlineOps(operations,item);
  const copy=joined(copyLines);
  assert(copy.startsWith('PRODUTO ESPECIAL'),'the poster preserves the advertised content');
  assert(copy.endsWith('…')&&copy.length<=100,'the paragraph is explicitly shortened');
  assert(copy.split(/\s/u).length<=10,'only a compact claim is printed');
  assert(copyLines.every(op=>fontSize(op[7])>=20),'the shortened claim stays readable');
  assert(!textOps(operations).some(op=>op[1].startsWith('Vendedor:')));
});

test('prices fit at offsets and different scales without invading the product or merchant',()=>{
  for(const [x,y,width,height] of [[0,0,512,256],[73,29,256,128],[-41,17,1024,512],[19,101,320,180]]){
    for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++)for(const value of ['2,50','1.234,56','123.456.789,00']){
      const item={...advertisement(id),message:`Açúcar especial por R$ ${value}.`},{ctx,operations}=recordingContext();
      drawAdvertisement(ctx,item,x,y,width,height);
      const title=headlineOps(operations,item).map(inkBounds),price=priceOps(operations).map(inkBounds),merchant=textOps(operations).find(op=>op[1]==='MERCADO DA PRAÇA');
      assert(price.length===3&&title.length>0);
      for(const op of textOps(operations)){
        const bounds=inkBounds(op);
        assert(bounds.left>=x-1e-6&&bounds.right<=x+width+1e-6&&bounds.top>=y-1e-6&&bounds.bottom<=y+height+1e-6,`${op[1]} stays within ${width}x${height} composition ${id}`);
      }
      for(const part of price){
        assert(title.every(product=>!overlaps(part,product)),`price ${value} leaves product clear in composition ${id}`);
        assert(!overlaps(part,inkBounds(merchant)),'the merchant stays outside the price');
      }
      const money=priceOps(operations).filter(op=>op[1]!=='R$');
      assert.equal(money.map(op=>op[1]).join(''),value,'fitting never changes the price');
      assert(textOps(operations).every(op=>op[4]===undefined),'large values fit by font size rather than distortion');
    }
  }
});

test('drawing restores the surrounding canvas state and rejects missing identity or empty sizes',()=>{
  const {ctx,operations}=recordingContext();
  ctx.font='700 23px serif';ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle='#123456';
  const state={font:ctx.font,textAlign:ctx.textAlign,textBaseline:ctx.textBaseline,fillStyle:ctx.fillStyle};
  assert.equal(drawAdvertisement(ctx,advertisement(0),0,0,512,256),true);
  assert.deepEqual(Object.fromEntries(Object.keys(state).map(key=>[key,ctx[key]])),state);
  const count=operations.length;
  assert.equal(drawAdvertisement(ctx,{...advertisement(0),companyLogo:null},0,0,512,256),false);
  assert.equal(drawAdvertisement(ctx,advertisement(0),0,0,0,256),false);
  assert.equal(operations.length,count);
});

const noticeCompositionCount=NOTICE_POSTER_LAYOUTS.length/2;
const notice=(kind,id=0,overrides={})=>({kind,id,title:kind==='job'?'Atendente de padaria':'Apartamento com dois quartos',
  details:kind==='job'?'2 vagas · Turno da manhã':'3 unidades disponíveis',amount:kind==='job'?1850:85000,
  period:kind==='job'?'BASE / HORA':'/ DIA',issuer:kind==='job'?'Padaria São José':'Residencial da Praça',...overrides});

test('job and rent notices each expose six distinct stable arrangements without a company logo',()=>{
  assert.equal(NOTICE_POSTER_LAYOUTS.length,12);
  for(const kind of ['job','rent']){
    const layouts=new Set(),rendered=new Set();
    for(let id=0;id<noticeCompositionCount;id++){
      const item=notice(kind,id),before=structuredClone(item),{ctx,operations}=recordingContext();
      assert.equal(drawNoticePoster(ctx,item,0,0,512,256),true);
      const layout=noticePosterLayoutFor(item);layouts.add(layout);rendered.add(JSON.stringify(operations));
      assert(NOTICE_POSTER_LAYOUTS.includes(layout));
      assert.equal(noticePosterLayoutFor(item),layout,'a notice keeps its arrangement on redraw');
      assert.equal(noticePosterLayoutFor(JSON.parse(JSON.stringify(item))),layout,'saved notice data keeps its arrangement');
      const copy=joined(textOps(operations));
      assert(copy.includes(kind==='job'?'CONTRATA-SE':'ALUGA-SE'));
      assert(copy.includes(item.title.toLocaleUpperCase('pt-BR')),'the actual role or property remains identifiable');
      assert(copy.includes(item.details.toLocaleUpperCase('pt-BR')),'availability remains visible');
      assert(copy.includes(item.issuer.toLocaleUpperCase('pt-BR')),'the issuer remains identifiable');
      assert.deepEqual(item,before,'drawing never mutates a notice');
    }
    assert.equal(layouts.size,noticeCompositionCount);assert.equal(rendered.size,noticeCompositionCount,`${kind} has six genuinely different drawings`);
  }
});

test('notice amounts retain exact centavos and their explicit wage or rent period',()=>{
  for(const kind of ['job','rent'])for(let id=0;id<noticeCompositionCount;id++){
    const item=notice(kind,id),{ctx,operations}=recordingContext();
    drawNoticePoster(ctx,item,0,0,512,256);
    const money=priceOps(operations),expected=kind==='job'?'18,50':'850,00';
    assert.equal(money.filter(op=>op[1]!=='R$').map(op=>op[1]).join(''),expected);
    const period=textOps(operations).find(op=>op[1]===item.period.toLocaleUpperCase('pt-BR'));
    assert(period,'the exact period is printed alongside every amount');
    for(const part of money)assert(!overlaps(inkBounds(part),inkBounds(period)),'the period remains separate from the amount');
  }
});

test('notice posters never invent an amount or an unspecified price period',()=>{
  for(const kind of ['job','rent'])for(const overrides of [{amount:null},{amount:-1},{amount:1.5},{amount:1850,period:''},{amount:1850,period:null}]){
    const item=notice(kind,2,overrides),{ctx,operations}=recordingContext();
    assert.equal(drawNoticePoster(ctx,item,0,0,512,256),true);
    assert.equal(priceOps(operations).length,0,'an amount needs explicit data and a period');
    assert(joined(textOps(operations)).includes(item.title.toLocaleUpperCase('pt-BR')));
  }
});

test('notice lettering fits small and offset supports without crossing price or issuer',()=>{
  for(const [x,y,width,height]of [[0,0,512,256],[17,23,256,128],[0,0,320,180],[11,9,1024,512],[8,9,128,64]]){
    for(const kind of ['job','rent'])for(let id=0;id<noticeCompositionCount;id++)for(const amount of [0,1850,12345678900]){
      const item=notice(kind,id,{amount}),{ctx,operations}=recordingContext();
      drawNoticePoster(ctx,item,x,y,width,height);
      const all=textOps(operations),money=priceOps(operations);
      assert.equal(money.length,3,'a valid amount includes reais, centavos and currency');
      for(const op of all){
        const b=inkBounds(op);
        assert(b.left>=x-1e-6&&b.right<=x+width+1e-6&&b.top>=y-1e-6&&b.bottom<=y+height+1e-6,`${kind} ${op[1]} fits ${width}x${height} layout ${id}`);
      }
      for(const part of money)for(const other of all.filter(op=>!money.includes(op))){
        assert(!overlaps(inkBounds(part),inkBounds(other)),`${kind} price does not overlap ${other[1]} in layout ${id}`);
      }
      assert(all.every(op=>op[4]===undefined),'notice letters are never horizontally distorted');
    }
  }
});

test('notice drawing restores Canvas state and ignores unsupported kinds or empty supports',()=>{
  const {ctx,operations}=recordingContext();ctx.font='700 23px serif';ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle='#123456';
  const state={font:ctx.font,textAlign:ctx.textAlign,textBaseline:ctx.textBaseline,fillStyle:ctx.fillStyle};
  assert.equal(drawNoticePoster(ctx,notice('job'),0,0,512,256),true);
  assert.deepEqual(Object.fromEntries(Object.keys(state).map(key=>[key,ctx[key]])),state);
  const count=operations.length;
  for(const [item,w,h]of [[notice('other'),512,256],[notice('job'),0,256],[notice('rent'),512,0]])assert.equal(drawNoticePoster(ctx,item,0,0,w,h),false);
  assert.equal(operations.length,count);
});

const flushPromises=()=>new Promise(resolve=>setImmediate(resolve));
test('font loading is shared and redraws pending canvases once fonts become available',async()=>{
  const previous=globalThis.document,loaded=new Set(),requests=[];
  globalThis.document={fonts:{check:spec=>loaded.has(spec),load:spec=>new Promise(resolve=>requests.push({spec,resolve}))}};
  try{
    let firstReady=0,secondReady=0,noticeReady=0;
    const first=recordingContext(),second=recordingContext(),third=recordingContext();
    drawAdvertisement(first.ctx,advertisement(0),0,0,512,256,()=>firstReady++);
    drawAdvertisement(second.ctx,advertisement(1),0,0,512,256,()=>secondReady++);
    drawNoticePoster(third.ctx,notice('job'),0,0,512,256,()=>noticeReady++);
    assert.equal(requests.length,2,'only one request per original font');
    const beforeFirst=first.operations.length,beforeSecond=second.operations.length;
    for(const request of requests)loaded.add(request.spec);
    for(const request of requests)request.resolve([{}]);
    await flushPromises();
    assert(firstReady>0&&secondReady>0&&noticeReady>0,'commercial and notice canvases are notified');
    assert(first.operations.length>beforeFirst&&second.operations.length>beforeSecond,'both canvases repaint with the available fonts');
    assert.equal(requests.length,2,'a completed load does not start a redraw/load loop');
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('empty or rejected font loads leave the fallback drawing without a redraw loop',async()=>{
  const previous=globalThis.document,requests=[];
  globalThis.document={fonts:{check:()=>false,load:spec=>new Promise((resolve,reject)=>requests.push({spec,resolve,reject}))}};
  try{
    const {ctx,operations}=recordingContext();let ready=0;
    drawAdvertisement(ctx,advertisement(0),0,0,512,256,()=>ready++);
    assert.equal(requests.length,2);
    const before=operations.length;
    requests[0].resolve([]);requests[1].reject(new Error('offline font'));
    await flushPromises();
    assert.equal(ready,0);
    assert.equal(operations.length,before,'the fallback remains visible after a failed load');
    assert.equal(requests.length,2,'failed requests do not recursively load or redraw');
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
