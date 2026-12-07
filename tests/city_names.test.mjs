import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_NAME_NOUNS,makeCityName,makeBuildingName} from '../js/city_names.js';
import {setup} from './helpers/city.mjs';
import {gerarNomeLugar} from '../js/gerador_nomes_lugares.js';

function seeded(seed) {
 let state=seed>>>0;
 return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

test('place names compose related words for real business labels',()=>{
 const casos=[
  ['Padaria',/Trigo|Grão|Forno|Tempero|Cereal|Aroma|Sabor|Pão|Mesa|Broa|Farinha|Massa|Receita|Colheita|Espiga|Quitanda/u],
  ['Confecção',/Fio|Ponto|Retalho|Laço|Bordado|Tecido|Novelo|Linho|Trama|Linha|Costura|Agulha|Renda|Fibra|Estampa|Fita/u],
  ['Oficina de barcos',/Remo|Vento|Porto|Cais|Rio|Riacho|Anzol|Veleiro|Vela|Maré|Margem|Correnteza|Canoa|Enseada|Baía|Nascente/u],
  ['Oficina de mobilidade',/Passo|Giro|Rumo|Caminho|Pedal|Passeio|Rastro|Trajeto|Roda|Volta|Trilha|Rota|Travessia|Passagem|Estrada|Jornada/u],
  ['Papelaria e encadernação',/Verso|Conto|Relato|Caderno|Rascunho|Registro|Poema|Livro|Página|Letra|Prosa|Voz|Memória|Crônica|Palavra|Leitura/u],
 ];
 for(const [rotulo,assunto] of casos){
  const random=seeded(419),nomes=new Set();
  for(let i=0;i<400;i++){
   const nome=gerarNomeLugar({rotulo,random});
   assert.ok(nome.startsWith(`${rotulo} `),nome);
   assert.match(nome.slice(rotulo.length+1),assunto,nome);
   assert.doesNotMatch(nome,/undefined|\s{2}|\d|elétric|eletric/iu,nome);
   nomes.add(nome);
  }
  assert.ok(nomes.size>140,`${rotulo}: ${nomes.size}`);
 }
});

test('municipal and brand nuclei preserve agreement without repeated words',()=>{
 const casos=[['Vila', 'Serena'],['Porto','Sereno'],['Ilha','Dourada'],['Vale','Dourado']];
 for(const [rotulo,qualidade] of casos){
  const indice=/Dourad/u.test(qualidade)?2:0;
  let call=0;
  const random=()=>call++===0?0:(indice+.1)/8;
  assert.equal(gerarNomeLugar({rotulo,municipio:true,random}),`${rotulo} ${qualidade}`);
 }
 const random=seeded(331);
 for(let i=0;i<2000;i++){
  const nome=gerarNomeLugar({rotulo:i%2?'Fonte':'Pedra',municipio:true,random});
  assert.doesNotMatch(nome,/Fonte (?:da )?Fonte|Pedra (?:da )?Pedra|Fonte Claro|Pedra Novo|(?:Fonte|Pedra) Água Claro|Nascente Sereno/u,nome);
  assert.ok(nome.length<=48,nome);
 }
 assert.equal(gerarNomeLugar({rotulo:'Padaria',random:seeded(11)}),gerarNomeLugar({rotulo:'Padaria',random:seeded(11)}));
});

test('new business names remain unique when a large family exhausts short forms',()=>{
 const city={random:seeded(17)},used=new Set();
 const nomes=Array.from({length:700},()=>makeBuildingName(city,used,'Padaria'));
 assert.equal(new Set(nomes).size,nomes.length);
 assert.ok(nomes.every(nome=>nome.startsWith('Padaria ')));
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
