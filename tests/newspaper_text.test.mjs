import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarInformativoJornal,gerarMancheteJornal} from '../js/gerador_textos_jornal.js';
import {NEWS_GENRES,printNewspaper} from '../js/city_newspapers.js';
import {renderPublications} from '../js/city_publications_ui.js';
import {assuntosDoVocabulario} from '../js/assuntos_do_vocabulario.js';

const seeded = initial => {
  let state = initial >>> 0;
  return () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
};
const domains = {
  política: /orçamento municipal|Câmara Municipal|campanha eleitoral|pesquisa eleitoral|fiscalização do governo|serviços municipais/u,
  cotidiano: /aluguel de moradia|convivência entre vizinhos|limpeza do bairro|deslocamentos pela cidade|cuidados com a família|rotina de descanso/u,
  fofocas: /circulação de boatos|amizades do dia a dia|vida amorosa|pedidos de desculpa|confiança nos relatos|conversas sobre pessoas ausentes/u,
  alimentação: /lista de compras|refeições do dia|cultivo da horta|armazenamento dos alimentos|origem da comida|partilha de refeições/u,
  moda: /escolha de roupas|conservação do vestuário|compras em brechó|tecidos e as estampas|confecção de peças|cortes de cabelo/u,
  economia: /preços e o orçamento pessoal|trabalho remunerado|frete de mercadorias|financiamento de negócios|cadeia de produção|depósitos e os empréstimos/u,
  cultura: /publicações da cidade|arte urbana|memória da cidade|música e o teatro|leitura na biblioteca|ofícios manuais/u,
  esportes: /atividade física|passeios de bicicleta|prática de patins|passeios de skate|convivência nos esportes|manutenção dos equipamentos esportivos/u,
};
const themes = {política:'politica', cotidiano:'cotidiano', fofocas:'familia', alimentação:'alimentacao', moda:'moda', economia:['economia','trabalho'], cultura:'educacao_cultura', esportes:'esportes_lazer'};

test('every newspaper genre composes diverse practical notes without reporting invented events', () => {
  for (const genero of NEWS_GENRES) {
    const random = seeded(1984), texts = new Set(), headlines = new Set();
    const assuntos = assuntosDoVocabulario(themes[genero]);
    for (let i = 0; i < 1000; i++) {
      const {text,headline} = gerarInformativoJornal({genero,random});
      assert(domains[genero].test(text) || assuntos.some(item => text.includes(item.assunto)), text);
      assert.match(text, /^(?:Como|O que|Por onde|Que informações).+\?/u);
      assert.match(text, /[.?]$/u);
      assert.match(headline, /^[\p{Lu}]/u);
      assert.doesNotMatch(text + headline, /undefined|null|\s{2}|elétric|eletric/iu);
      assert.doesNotMatch(text, /inaugurou|roubou|foi eleito|comprovad[oa]|testemunhou|aconteceu|denunciou/iu);
      assert(text.length < 600, text);
      texts.add(text);headlines.add(headline);
    }
    assert(texts.size > 800, `${genero}: ${texts.size} texts`);
    assert(headlines.size > 45, `${genero}: ${headlines.size} headlines`);
    assert.deepEqual(gerarInformativoJornal({genero,random:seeded(89)}), gerarInformativoJornal({genero,random:seeded(89)}));
  }
  assert.deepEqual(gerarInformativoJornal({genero:' POLITICA ',random:seeded(9)}),
    gerarInformativoJornal({genero:'política',random:seeded(9)}));
  assert.throws(() => gerarInformativoJornal({genero:'inexistente'}), RangeError);
  assert.throws(() => gerarInformativoJornal({random:false}), TypeError);
});

test('editorial subjects reach the shared thematic lexicon beyond the six curated agendas', () => {
  for (const genero of NEWS_GENRES) {
    const assuntos = assuntosDoVocabulario(themes[genero]);
    assert(assuntos.length > 40, `${genero}: ${assuntos.length} subjects`);
    const headlines = new Set();
    for (let index = 0; index < assuntos.length; index++) {
      let draws = 0;
      const random = () => ++draws === 2 ? (index + .5) / assuntos.length : 0;
      const note = gerarInformativoJornal({genero, random});
      assert(note.text.includes(assuntos[index].assunto), `${genero}: ${assuntos[index].assunto}`);
      headlines.add(note.headline);
    }
    assert(headlines.size > assuntos.length * .95, `${genero}: ${headlines.size} headlines`);
  }
});

test('headlines preserve the supplied account and shorten only at word boundaries', () => {
  const texto = 'Ana da Silva contestou um boato sobre a prefeitura.';
  const variants = new Set();
  for (const value of [0,.3,.6,.9,1,-1]) {
    const headline = gerarMancheteJornal({genero:'política',texto,random:()=>value});
    assert(headline.includes(texto.slice(0,-1)), headline);
    assert.doesNotMatch(headline, /comprovado|culpado|condenado|verdadeiro/iu);
    variants.add(headline);
  }
  assert.equal(variants.size,4);
  const longo = 'A prefeitura registrou uma proposta para melhorar o transporte de materiais entre os estabelecimentos e reduzir o tempo de deslocamento dos trabalhadores da cidade.';
  const headline = gerarMancheteJornal({genero:'cotidiano',texto:longo,random:()=>0});
  const resumo = headline.split(': ')[1].replace(/…$/u,'');
  assert(headline.endsWith('…'), headline);
  assert(longo.startsWith(resumo + ' '), headline);
  assert(resumo.length <= 112);
  assert.throws(() => gerarMancheteJornal({texto:''}), TypeError);
});

function fixture(genre = 'política', entries = []) {
  let eventId = 100, documentId = 0, draws = 0;
  const records = [], documents = new Map(), payments = [];
  const building = {id:5,accountId:'paper',entity:{properties:{name:'Jornal da Vila'}},newsGenre:genre};
  const editor = {id:7,entity:{properties:{name:'Editora Ana'}}};
  const city = {initialSeed:43,day:1,minute:500,events:[],random:()=>{draws++;return .5;},
    history:{entries,record:(category,message,accounts,details)=>{
      const record={id:eventId++,category,message,accounts,...details};records.push(record);return record;
    }},politics:{},citizens:[],accountName:id=>id,
    transfer:(from,to,amount,label,details)=>{payments.push({from,to,amount,label,details});return true;},
    currency:{price:value=>value},
    publications:{documents,eventIndex:new Map(),nextEntryId:1,
      stock:(b,good,pages)=>{const doc={id:++documentId,good,pages,ownerAccountId:b.accountId,entries:[]};documents.set(doc.id,doc);return doc;},
      capacity:doc=>doc.pages*2}};
  return {city,building,editor,records,payments,draws:()=>draws};
}

test('printed event headlines preserve source, truth, capacity, authorship and daily editions', () => {
  const original = Object.freeze({id:17,minute:480,message:'Uma denúncia de corrupção foi registrada na prefeitura.',truth:false,targetId:3,corruptionCaseId:9,kind:'government'});
  const {city,building,editor,records,draws} = fixture('política',[original]);
  const first = printNewspaper(city,building,1,editor), article = first.entries.find(row=>row.sourceEventId===original.id);
  assert(article);assert.equal(article.text,original.message);assert.equal(article.truth,false);
  assert.equal(article.sourceMinute,480);assert.equal(article.targetId,3);assert.equal(article.corruptionCaseId,9);
  assert.equal(article.authorId,editor.id);assert.equal(article.authorName,'Editora Ana');
  assert(article.headline.includes(original.message.slice(0,-1)));
  assert(Object.isFrozen(article));assert(first.entries.length <= city.publications.capacity(first));
  assert.equal(draws(),0,'headlines must not consume the simulation random stream');
  const edition = building.newsArticles, second = printNewspaper(city,building,1,editor);
  assert.equal(building.newsArticles,edition);assert.equal(second.entries[0].headline,article.headline);
  const published = records.find(record=>record.publicationId===first.id);
  assert.equal(published.message,original.message);assert.equal(published.originalEventId,original.id);assert.equal(published.truth,false);
});

test('fallback editions have informational headlines without acquiring sources or verified truth', () => {
  const {city,building,editor,draws} = fixture('fofocas');
  const first = printNewspaper(city,building,1,editor), original = structuredClone(first.entries[0]);
  assert.equal(first.entries[0].type,'information');assert.equal(first.entries[0].truth,null);
  assert.equal(first.entries[0].sourceEventId,undefined);
  assert(first.entries[0].headline);assert.equal(draws(),0);
  city.day++;city.minute+=1440;
  const second = printNewspaper(city,building,1,editor);
  assert.notEqual(second.entries[0].text,first.entries[0].text);
  assert.deepEqual(first.entries[0],original);
});

test('paid newspaper advertisements retain fees, labels, targets and independent truth', () => {
  const {city,building,editor,payments,draws} = fixture();
  const candidates = [{citizenId:1,name:'Bia',partyId:10,promises:[]},{citizenId:2,name:'Caio',partyId:11,promises:[]}];
  city.society={citizen:id=>({id,traits:{honesty:0}})};
  city.politics={active:{id:20,status:'campaign',candidates},party:id=>({id,number:id}),partyAccount:party=>({accountId:`party:${party.id}`})};
  const doc = printNewspaper(city,building,2,editor), sponsored = doc.entries.filter(entry=>entry.sponsorAccountId);
  assert.equal(payments.length,2);assert.equal(draws(),2);
  for (const entry of sponsored) {
    assert.equal(entry.type,'lie');assert.equal(entry.truth,false);assert.equal(entry.paidAmount,1600);
    assert.equal(entry.electionId,20);assert.notEqual(entry.targetId,entry.candidateId);
    assert.match(entry.text,/^Publicidade paga de /u);
    assert.equal(entry.headline,undefined);
  }
});

test('publication reading displays a headline separately and keeps old entries readable', () => {
  const {city,building,editor} = fixture(), doc = printNewspaper(city,building,1,editor), notes=[];
  const panel={heading(){},kv(){},links(){},button(){},note:text=>notes.push(text)};
  renderPublications({city,selectedPublicationId:doc.id,publicationTab:'read'},panel);
  assert(notes.includes(doc.entries[0].headline));assert(notes.includes(doc.entries[0].text));
  doc.entries=[{...doc.entries[0],headline:undefined}];notes.length=0;
  renderPublications({city,selectedPublicationId:doc.id,publicationTab:'read'},panel);
  assert(notes.includes(doc.entries[0].text));assert(!notes.includes(undefined));
});
