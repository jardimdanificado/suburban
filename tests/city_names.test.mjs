import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_NAME_NOUNS,makeCityName,makeBuildingName} from '../js/city_names.js';
import {setup} from './helpers/city.mjs';
import {gerarNomeLugar} from '../js/gerador_nomes_lugares.js';
import {vocabulario} from '../js/vocabulario.js';

function seeded(seed) {
 let state=seed>>>0;
 return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

test('place names draw from the full dictionary across business labels',()=>{
 for(const rotulo of ['Padaria','Confecção','Oficina de barcos','Oficina de mobilidade','Papelaria e encadernação','Banco','']){
  const random=seeded(419),nomes=new Set();
  for(let i=0;i<10000;i++){
   const nome=gerarNomeLugar({rotulo,random});
   if(rotulo)assert.ok(nome.startsWith(`${rotulo} `),nome);
   assert.equal(nome.trim(),nome);
   assert.doesNotMatch(nome,/\b(?:undefined|null|NaN)\b|\s{2}|\d|elétric|eletric/iu,nome);
   nomes.add(nome);
  }
  assert.ok(nomes.size>9500,`${rotulo}: ${nomes.size} distinct names of 10000`);
 }
});

test('place names can reach distant dictionary words and original prefix and suffix combinations',()=>{
 for(const word of ['abacate','jabuticaba','ornitorrinco','xilogravura','zoologia']){
  const index=vocabulario.palavras.indexOf(word);assert.ok(index>=0,word);
  for(const rotulo of ['Padaria','Banco','Vila','']){
   const draws=[(index+.5)/vocabulario.palavras.length,.9];
   const name=gerarNomeLugar({rotulo,municipio:rotulo==='Vila',random:()=>draws.shift()??.9});
   assert.equal(name,`${rotulo?rotulo+' ':''}${word[0].toLocaleUpperCase('pt-BR')}${word.slice(1)}`);
  }
 }
 const wordIndex=vocabulario.palavras.indexOf('jabuticaba');
 for(const [catalogue,affix,prefix,expected] of [[vocabulario.prefixos,'super',true,'Superajabuticaba'],[vocabulario.sufixos,'ismo',false,'Jabuticabismo']]){
  const index=catalogue.indexOf(affix);assert.ok(index>=0,affix);
  const draws=[(wordIndex+.5)/vocabulario.palavras.length,0,prefix?0:.9,(index+.5)/catalogue.length];
  assert.equal(gerarNomeLugar({rotulo:'Padaria',random:()=>draws.shift()??.9}),`Padaria ${expected}`);
 }
});

test('dictionary names skip explicit electrical terms and duplicate labels while keeping unrelated words',()=>{
 const draw=word=>{
  const index=vocabulario.palavras.indexOf(word);assert.ok(index>=0,word);
  return (index+.5)/vocabulario.palavras.length;
 };
 for(const word of ['eletricidade','eletromotor','dínamo','voltímetro','amperímetro','transístor','capacitor','galvanômetro','eletrão']){
  const draws=[draw(word),draw('jabuticaba'),.9];
  assert.equal(gerarNomeLugar({rotulo:'Banco',random:()=>draws.shift()??.9}),'Banco Jabuticaba');
 }
 for(const word of ['volta','amparo']){
  const draws=[draw(word),.9];
  assert.equal(gerarNomeLugar({rotulo:'Banco',random:()=>draws.shift()??.9}),`Banco ${word[0].toLocaleUpperCase('pt-BR')}${word.slice(1)}`);
 }
 const draws=[draw('fonte'),draw('jabuticaba'),.9];
 assert.equal(gerarNomeLugar({rotulo:'Fonte',random:()=>draws.shift()??.9}),'Fonte Jabuticaba');
});

test('municipal and brand names retain broad diversity without repeating their label',()=>{
 const random=seeded(331);
 const names=new Set();
 for(let i=0;i<2000;i++){
  const nome=gerarNomeLugar({rotulo:i%2?'Fonte':'Pedra',municipio:true,random});
  assert.doesNotMatch(nome,/^(Fonte Fonte|Pedra Pedra)$/u,nome);
  assert.ok(nome.length<=48,nome);
  names.add(nome);
 }
 assert.ok(names.size>1900,`Only ${names.size} municipal names of 2000`);
 assert.equal(gerarNomeLugar({rotulo:'Padaria',random:seeded(11)}),gerarNomeLugar({rotulo:'Padaria',random:seeded(11)}));
});

test('new business names remain unique without numbered copies',()=>{
 const city={random:seeded(17)},used=new Set();
 const nomes=Array.from({length:1000},()=>makeBuildingName(city,used,'Padaria'));
 assert.equal(new Set(nomes).size,nomes.length);
 assert.ok(nomes.every(nome=>nome.startsWith('Padaria ')));
 assert.ok(nomes.every(nome=>!/[0-9]/u.test(nome)),'Dictionary names must not exhaust and require numbered copies');
 const brands=Array.from({length:200},()=>makeBuildingName(city,new Set(),''));
 assert.ok(brands.every(nome=>nome.trim()===nome&&!/^\s|\s$/u.test(nome)));
});

test('city names sample every place noun equally instead of fixing Vila',()=>{
 const prefixes=new Set();
 for(let i=0;i<CITY_NAME_NOUNS.length;i++){
  let calls=0;const city={random:()=>calls++===0?(i+.5)/CITY_NAME_NOUNS.length:.6};
  const name=makeCityName(city,new Set());assert.ok(name.startsWith(`${CITY_NAME_NOUNS[i]} `));assert.ok(name.length<=48);prefixes.add(name.split(' ')[0]);
 }
 assert.equal(prefixes.size,CITY_NAME_NOUNS.length);assert.ok(prefixes.size>=30);
});
test('city names remain unique with a constant random source; building labels stay unchanged',()=>{
 const city={random:()=>.5},used=new Set();const first=makeCityName(city,used),second=makeCityName(city,used);
 assert.notEqual(first,second);assert.equal(used.size,2);assert.ok(makeBuildingName(city,new Set(),'Padaria').startsWith('Padaria '));
});
test('lexical retries preserve simulation randomness across the previous naming branches',()=>{
 const cases=[
  [makeBuildingName,[0,.9]],
  [makeBuildingName,[0,0,.4]],
  [makeCityName,[0,.1,.4]],
  [makeCityName,[0,.9,.4,.4,.4]],
  [makeCityName,[0,.9,.4,.4,.9,.4]],
 ];
 for(const [generate,values]of cases){
  const next=.73123445,draws=[...values,next];
  const city={random:()=>{assert.ok(draws.length,'Name generation exhausted the simulation draw budget');return draws.shift();}};
  assert.ok(generate(city,new Set(),'Banco').length>0);
  assert.equal(city.random(),next,`${generate.name}: ${JSON.stringify(values)}`);
 }
});
test('existing municipal names survive identity normalization',()=>{
 const city=setup({starter:true,population:8});
 city.municipalIdentity.name='Vila Antiga';city.life.cityName=()=>{throw Error('Must preserve existing name');};
 assert.equal(city.politics.ensureMunicipalIdentity().name,'Vila Antiga');
});

test('founding banks keep their vocabulary-generated registered names',()=>{
 const city=setup({starter:true,population:64});
 const banks=city.economy.businesses.filter(b=>b.foundingPrivateBank);
 assert.equal(banks.length,2);
 for(const bank of banks){
  assert.ok(city.life.usedBuildingNames.has(bank.entity.properties.name));
  assert.ok(bank.entity.properties.name.startsWith('Banco '));
 }
 assert.equal(new Set(banks.map(b=>b.entity.properties.name)).size,2);
});
test('foreign brands use stable vocabulary names for each good',async()=>{
 const {fictionalForeignBrand}=await import('../js/city_external_trade.js');
 const goods=['aco','borracha','rolamentos','madeira','papel'];
 const names=goods.map(fictionalForeignBrand);
 assert.ok(names.every(name=>/^[\p{L} ]+$/u.test(name)));
 assert.ok(new Set(names).size>1);
 assert.deepEqual(goods.map(fictionalForeignBrand),names);
});
test('exhausted random sampling falls back to vocabulary with unique serials',()=>{
 const city={random:()=>0},used=new Set();
 const names=Array.from({length:3},()=>makeBuildingName(city,used,'Banco'));
 assert.equal(new Set(names).size,3);
 assert.ok(names.every(name=>!name.includes('Horizonte')&&!name.includes('Pioneiro')));
});

test('newspapers without events generate thematic editorial text',async()=>{
 const {printNewspaper,NEWS_GENRES}=await import('../js/city_newspapers.js');
 for(const genre of NEWS_GENRES){
  const building={id:1,accountId:'paper',entity:{properties:{name:'Jornal Teste'}},newsGenre:genre};
  const city={day:1,minute:0,events:[],history:{entries:[],record:()=>({id:1})},politics:{},random:()=>.5,
   publications:{stock:()=>({id:1,entries:[]}),capacity:()=>10,nextEntryId:1,eventIndex:new Map()}};
  printNewspaper(city,building,1,{id:1,entity:{properties:{name:'Editor'}}});
  assert.ok(building.newsArticles[0].headline);
  assert.match(building.newsArticles[0].text,/^(?:Como|O que|Por onde|Que informações).+\?/u);
  assert.equal(building.newsArticles[0].sourceEventId,undefined);
  assert.equal(building.newsArticles[0].truth,null);
 }
});
