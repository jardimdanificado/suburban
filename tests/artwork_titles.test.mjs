import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarTituloTematico} from '../js/vocabulario.js';
import {gerarTituloArte} from '../js/gerador_titulos_arte.js';
import {CityGigs} from '../js/city_gigs.js';
import {setup} from './helpers/city.mjs';

const seeded = initial => {
 let seed=initial;
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
};
const sequence = values => {
 let index=0;
 return ()=>values[index++]??0;
};
// Separa o sorteio do formato autoral do ramo que consulta o catálogo.
const authorialSequence = values => sequence(values.map((value,index)=>index===2?.68+value*.32:value));

test('art titles are compact vocabulary words rather than generated sentence frames',()=>{
 let seed=71;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},titles=Array.from({length:40},()=>gerarTituloTematico('arte',{random}));
 assert(titles.every(title=>title.length>0&&!/[.!?;,]/u.test(title)));
 assert(new Set(titles).size>20);
});

test('expanded art imagery stays compact, varied and deterministic through the public API',()=>{
 const random=seeded(71),titles=Array.from({length:5000},()=>gerarTituloTematico('arte',{random}));
 assert(new Set(titles).size>2000);
 assert(titles.every(title=>title.length>0&&title.length<=64&&!/[.!?;,]|undefined|\s{2}/u.test(title)));
 assert(titles.some(title=>title.includes(' · ')));
 assert(titles.some(title=>title.includes('à beira do rio')));
 assert(titles.some(title=>title.includes('entre as mãos')));
 assert(titles.some(title=>title.includes('entre vizinhos')));
 const publicRandom=seeded(98),sharedRandom=seeded(98);
 for(let i=0;i<100;i++)assert.equal(gerarTituloTematico('arte',{random:publicRandom}),gerarTituloArte({random:sharedRandom}));
 assert.throws(()=>gerarTituloArte({random:4}),TypeError);
});

test('art titles recover lexical reach beyond the closed image families',()=>{
 const random=seeded(71),titles=Array.from({length:20000},()=>gerarTituloArte({random}));
 const nuclei=new Set(titles.filter(title=>/^[\p{L}]+(?:[-'][\p{L}]+)*$/u.test(title)));
 assert(nuclei.size>1000,`${nuclei.size} independent vocabulary nuclei`);
 assert(titles.every(title=>title.length<=64&&!/eletric|elétric|eletro|voltagem|semáforo/iu.test(title)));
 for(const [tema,palavra] of [['arte','Xilogravura'],['moradia','Habitáculo'],['saude','Farmacologia']]){
  const thematicRandom=seeded(219);
  const themed=Array.from({length:7000},()=>gerarTituloTematico(tema,{random:thematicRandom}));
  assert(themed.some(title=>title.toLocaleLowerCase('pt-BR').includes(palavra.toLocaleLowerCase('pt-BR'))),`${tema}: ${palavra}`);
 }
});

test('art qualities agree with their image and pairs never repeat the same image',()=>{
 for(const [values,expected] of [
  [[0,3/24,.3,0],'Canoa serena'],
  [[0,6/24,.3,0],'Rio sereno'],
  [[1/18,0,.3,0],'Janela aberta'],
  [[1/18,1/17,.3,0],'Muro aberto'],
  [[5/18,0,.3,4/6],'Memória guardada'],
  [[5/18,11/17,.3,4/6],'Segredo guardado'],
 ])assert.equal(gerarTituloArte({random:authorialSequence(values)}),expected);
 for(const value of [0,.3,.5,.85,.99,1]){
  const title=gerarTituloArte({random:()=>value});
  assert(title.length>0&&!title.includes('undefined'),title);
  if(title.includes(' · ')){
   const [first,second]=title.split(' · ');
   assert.notEqual(first,second,title);
  }
 }
});

test('new art families cover work, reading, care, mobility, mourning, civic life and leisure',()=>{
 const random=seeded(2149),titles=Array.from({length:12000},()=>gerarTituloArte({random}));
 for(const motif of ['Canteiro','Andaime','Retalho','Manuscrito','Convalescença','Bicicleta','Luto','Assembleia','Brincadeira']){
  assert(titles.some(title=>title.toLocaleLowerCase('pt-BR').includes(motif.toLocaleLowerCase('pt-BR'))),motif);
 }
 assert(new Set(titles).size>5500);
 assert(titles.some(title=>title.startsWith('Entre ')));
 assert(titles.some(title=>title.includes(': ')));
 assert(titles.every(title=>title.length<=64&&!/undefined|\s{2}|elétric|eletric/iu.test(title)));
 assert.equal(gerarTituloArte({random:authorialSequence([12/18,0,.97,0])}),'Entre o caderno e o livro');
});

test('relational and subtitle pairs exclude the same nucleus in either direction',()=>{
 for(const principal of [10/20,19/20]){
  const expected=principal===10/20?'Vento':'Vento sul';
  const between=gerarTituloArte({random:authorialSequence([6/18,principal,.97,.999])});
  const subtitle=gerarTituloArte({random:authorialSequence([6/18,principal,.99,.999,0])});
  assert.equal(between,`Entre o ${expected.toLocaleLowerCase('pt-BR')} e o pôr do sol`);
  assert.equal(subtitle,`${expected}: pôr do sol tênue`);
 }
 assert.equal(gerarTituloArte({random:authorialSequence([.97,.97,.97,.97])}),'Entre a partida e a festa');
 assert.equal(gerarTituloArte({random:authorialSequence([.99,.99,.99,.99,.99])}),'Partida: festa inesperada');
});

test('spontaneous art uses the same expanded generator as the editor',()=>{
 const artist={id:1,entity:{properties:{name:'Artista'}},skills:{artistic:100},needs:{energy:100,health:100}};
 const titleRandom=seeded(214);let ranking=true,created=null;
 const city={minute:120,hour:10,citizens:[artist],random:()=>ranking?(ranking=false,.01):titleRandom(),
  history:{entries:[]},society:{isAdult:()=>true},urgentNeed:()=>false,log:()=>{},
  justice:{art:[],labelArt:()=> 'Obra',createArtwork:options=>(created={...options,entity:{destroyed:false}})},
 };
 const gigs=new CityGigs(city);gigs.sidewalkArtworkPoint=()=>({x:8,y:8});
 const piece=gigs.postSpontaneousArtwork();
 assert(piece&&created);
 assert.equal(piece.message,gerarTituloTematico('arte',{random:seeded(214)}));
 assert.equal(piece.creatorId,artist.id);
});

test('legacy spontaneous flag slogans are replaced while authored artwork stays intact',()=>{
 const city=setup({starter:true,population:24}),creator=city.citizens[0];
 const legacy=city.justice.createArtwork({kind:'banner',message:'Nossa janela, nossa voz · CCC',creatorId:creator.id,sponsorId:creator.id,purpose:'expression',x:8,y:8});
 legacy.kind='flags'; // Saved artwork from before pennants were removed.
 const spontaneous=city.justice.createArtwork({kind:'painting',message:'A arte tropical celebra o encontro da vila.',creatorId:creator.id,sponsorId:creator.id,purpose:'expression',x:7,y:8});city.log('A moradora criou uma pintura sem patrocínio.','justice',[creator.id],{kind:'spontaneous-artwork',artId:spontaneous.id});
 const authored=city.justice.createArtwork({kind:'painting',message:'Nossa janela, nossa voz',creatorId:creator.id,purpose:'commissioned',x:9,y:8});
 city.gigs.migrateLegacyArtworkTitles();
 assert.notEqual(legacy.message,'Nossa janela, nossa voz · CCC');
 assert.notEqual(spontaneous.message,'A arte tropical celebra o encontro da vila.');
 assert(!/[.!?;,]/u.test(legacy.message));
 assert.equal(authored.message,'Nossa janela, nossa voz');
});

test('pennants cannot be created or ordered, and saved works become banners without losing their history',()=>{
 const city=setup({starter:true,population:8}),creator=city.citizens[0];
 assert.equal(city.justice.createArtwork({kind:'flags',message:'Bandeirinhas',x:8,y:8}),null);
 const building=city.buildings.find(b=>b.active&&b.constructionKind!=='open-air');
 assert.equal(city.gigs.createArtworkOrder('treasury',building.id,{kind:'flags',message:'Bandeirinhas'}),false);
 const legacy=city.justice.createArtwork({kind:'banner',message:'Mensagem preservada',creatorId:creator.id,x:8,y:8});
 legacy.kind='flags';legacy.layers.push({id:1,message:'Pixo preservado'});
 const campaign={kind:'flags',campaignDecorationId:123};city.justice.art.push(campaign);
 const revision=city.justice.artRevision;
 city.justice.migratePennantArtwork();
 assert.equal(legacy.kind,'banner');assert.equal(legacy.creatorId,creator.id);
 assert.equal(legacy.message,'Mensagem preservada');assert.equal(legacy.layers[0].message,'Pixo preservado');
 assert.equal(campaign.kind,'flags');assert.equal(city.justice.artRevision,revision+1);
 city.justice.migratePennantArtwork();assert.equal(city.justice.artRevision,revision+1);
});
