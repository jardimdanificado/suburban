import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVERTISEMENT_LAYOUTS,advertisementLayoutFor,advertisementThemeFor,drawAdvertisement} from '../js/city_advertisement_identity.js';

function recordingContext() {
  const operations=[];
  const ctx={canvas:{width:512,height:256},fillStyle:'#fff',strokeStyle:'#000',font:'12px sans-serif',textAlign:'left',textBaseline:'alphabetic',lineWidth:1,
    save(){operations.push(['save']);},restore(){operations.push(['restore']);},beginPath(){},rect(){},clip(){},closePath(){},moveTo(){},lineTo(){},fill(){},stroke(){},ellipse(){},arc(){},quadraticCurveTo(){},
    fillRect(x,y,width,height){operations.push(['fillRect',x,y,width,height,this.fillStyle]);},
    strokeRect(x,y,width,height){operations.push(['strokeRect',x,y,width,height,this.strokeStyle]);},
    fillText(text,x,y,maxWidth){operations.push(['fillText',String(text),x,y,maxWidth,this.textAlign,this.fillStyle,this.font]);},
    strokeText(text,x,y,maxWidth){operations.push(['strokeText',String(text),x,y,maxWidth,this.strokeStyle,this.font]);},
    measureText(text){const size=parseFloat(this.font.match(/[\d.]+px/u)?.[0]||'12px');return {width:String(text).length*size*.52};}};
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

function advertisement(id,theme) {
  const [,companyType,message]=theme;
  return {id,companyId:12,companyType,companyName:'Mercado da Praça',sellerName:'Bia',companyLogo:{background:'#c16a31',foreground:'#fff2c8'},message};
}

test('advertising has 78 theme and layout combinations with stable choice per installation',()=>{
  assert.equal(ADVERTISEMENT_LAYOUTS.length,78);
  const rendered=[];
  for(const [themeId,companyType,message] of themes){
    const layouts=new Set();
    for(let id=0;id<6;id++){
      const item=advertisement(id,[themeId,companyType,message]),{ctx,operations}=recordingContext();
      assert.equal(advertisementThemeFor(item).id,themeId);
      const layout=advertisementLayoutFor(item);layouts.add(layout);
      assert.equal(drawAdvertisement(ctx,item,0,0,512,256),true);
      assert(operations.some(op=>op[0]==='fillText'&&op[1]==='Mercado da Praça'));
      assert(operations.some(op=>op[0]==='fillText'&&op[1].includes('Vendedor: Bia')));
      assert(operations.some(op=>op[0]==='fillText'&&op[1].includes('R$'))||!message.includes('R$'));
      rendered.push(JSON.stringify(operations));
      assert.equal(advertisementLayoutFor(item),layout,'redraws keep the selected layout');
    }
    assert.equal(layouts.size,6,`${themeId} has six layouts`);
  }
  assert.equal(new Set(rendered).size,78,'every theme and arrangement has a distinct composition');
});

test('cartaz de hortifruti highlights the exact price without changing ad copy',()=>{
  const item=advertisement(3,themes[0]),{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  assert.equal(item.message,'Banana prata por R$ 2,50.');
  assert(operations.some(op=>op[0]==='fillText'&&op[1]==='2'));
  assert(operations.some(op=>op[0]==='fillText'&&op[1]===',50'));
  assert(operations.some(op=>op[0]==='fillText'&&op[1]==='R$'));
  const copy=operations.filter(op=>op[0]==='fillText'&&String(op[7]).includes('Permanent Marker')).map(op=>op[1]).join(' ');
  assert(copy.includes('BANANA PRATA'));
  assert(!copy.includes('2,50'));
});

test('a market price is separated from its merchandise copy without leaving a dangling preposition',()=>{
  const item={...advertisement(3,themes[0]),message:'Banana por R$ 2,50. Consulte a loja.'},{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  const copy=operations.filter(op=>op[0]==='fillText'&&String(op[7]).includes('Permanent Marker')).map(op=>op[1]).join(' ');
  assert.equal(copy,'BANANA. CONSULTE A LOJA.');
});

test('price numerals stay large in every composition and merchant-specific themes win',()=>{
  for(let id=0;id<6;id++){
    const {ctx,operations}=recordingContext();drawAdvertisement(ctx,advertisement(id,themes[0]),0,0,512,256);
    const sizes=operations.filter(op=>op[0]==='fillText'&&String(op[7]).includes('"Bangers"')).map(op=>parseFloat(op[7]));
    assert(sizes.some(size=>size>=40),`price font remains large in composition ${id}`);
  }
  assert.equal(advertisementThemeFor(advertisement(1,['peixaria','fishery','Oferta da semana.'])).id,'peixaria');
  assert.equal(advertisementThemeFor(advertisement(1,['cozinha','market','Coxinha de frango por R$ 8,00.'])).id,'cozinha');
});

test('large retail prices keep readable numerals in every composition and follow the advertised crop',()=>{
  for(let id=0;id<6;id++){
    const item={...advertisement(id,themes[0]),companyType:'market',message:'Arroz especial por R$ 1.234,56.'},{ctx,operations}=recordingContext();
    drawAdvertisement(ctx,item,0,0,512,256);
    const numerals=operations.filter(op=>op[0]==='fillText'&&op[1]==='1.234'&&String(op[7]).includes('"Bangers"'));
    assert(numerals.some(op=>parseFloat(op[7])>=40),`thousands remain readable in composition ${id}`);
    assert.equal(advertisementThemeFor(item).id,'mercearia');
  }
  assert.equal(advertisementThemeFor(advertisement(1,['feira','farm','Arroz (unidade) por R$ 1.234,56.'])).id,'mercearia');
  assert.equal(advertisementThemeFor(advertisement(1,['feira','farm','Banana prata (unidade) por R$ 2,50.'])).id,'feira');
});

test('split layout keeps long merchandise copy above the seller footer',()=>{
  const item={...advertisement(2,themes[0]),message:'Produto especial '.repeat(45)},{ctx,operations}=recordingContext();
  drawAdvertisement(ctx,item,0,0,512,256);
  const copyLines=operations.filter(op=>op[0]==='fillText'&&op[1].startsWith('PRODUTO')).map(op=>op[3]),
    sellerLine=operations.find(op=>op[0]==='fillText'&&op[1].startsWith('Vendedor:'));
  assert(copyLines.length>1,'the merchandise copy should wrap');
  assert(sellerLine,'the seller remains identified');
  assert(Math.max(...copyLines)<sellerLine[3],'the last copy line stays above the seller footer');
});
