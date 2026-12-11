import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarSloganPartidario} from '../js/gerador_slogans_politicos.js';
import {gerarSloganPartidario as gerarPelaApi} from '../js/gerador_frases.js';
import {gerarSloganPartidario as gerarPeloCatalogo} from '../js/vocabulario.js';

const seeded = seed => {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
};
const TEMAS = [
  'politica', 'cidade', 'trabalho', 'economia', 'moradia', 'familia',
  'alimentacao', 'saude', 'mobilidade', 'educacao_cultura',
  'seguranca_justica', 'meio_ambiente', 'substancias', 'moda',
  'esportes_lazer', 'cotidiano',
];

test('generated campaign slogans stay deterministic through both public entry points', () => {
  for (let seed = 0; seed < 30; seed++) {
    const expected = gerarSloganPartidario({random: seeded(seed)});
    assert.equal(gerarSloganPartidario({random: seeded(seed)}), expected);
    assert.equal(gerarPelaApi({random: seeded(seed)}), expected);
    assert.equal(gerarPeloCatalogo({random: seeded(seed)}), expected);
  }
  assert.throws(() => gerarSloganPartidario({random: false}), TypeError);
  assert.throws(() => gerarSloganPartidario({tema: 'inexistente'}), RangeError);
  for (const value of [0, 1, -1, 2]) {
    const texto = gerarSloganPartidario({random: () => value});
    assert.equal(gerarSloganPartidario({random: () => value}), texto);
    assert(!texto.includes('undefined'), texto);
  }
});

test('slogans combine enough language to exceed the former fixed repertoire', () => {
  const slogans = Array.from({length: 5000}, (_, seed) => gerarSloganPartidario({random: seeded(seed)}));
  assert(new Set(slogans).size > 2500);
  assert(slogans.some(texto => /^É hora de /u.test(texto)));
  assert(slogans.some(texto => /^Com .+, vamos /u.test(texto)));
  assert(slogans.some(texto => /^Em defesa /u.test(texto)));
  assert(slogans.some(texto => / como prioridade\.$/u.test(texto)));
  for (const texto of slogans) {
    assert(texto.length <= 90, texto);
    assert.match(texto, /^[\p{Lu}].+\.$/u);
    assert.doesNotMatch(texto, /\s{2}|undefined|null|\b([\p{L}]+)\s+\1\b/iu);
    assert.doesNotMatch(texto, /cumprid[oa]|inaugurad[oa]|entregamos|realizamos|concluímos/iu);
  }
});

test('each theme preserves its meaning instead of crossing unrelated campaigns', () => {
  const amostras = tema => Array.from({length: 700}, (_, seed) => gerarSloganPartidario({tema, random: seeded(seed)}));
  for (const texto of amostras('meio_ambiente')) {
    assert.match(texto, /(?<![\p{L}])(?:rio|água|natureza)(?![\p{L}])/iu);
    assert.doesNotMatch(texto, /salário|crédito|costura|tratamento/iu);
  }
  for (const texto of amostras('moradia')) {
    assert.match(texto, /moradia|habitação|casa/iu);
    assert.doesNotMatch(texto, /bibliotecas|artistas|trabalhadores|rio limpo/iu);
  }
  for (const texto of amostras('alimentacao')) {
    assert((texto.match(/abastecimento/giu) || []).length <= 1, texto);
  }
  for (const texto of amostras('saude')) {
    assert.match(texto, /saúde|atendimento|cuidado/iu);
    assert.doesNotMatch(texto, /produção local|costura|salário|crédito/iu);
  }
  assert.equal(gerarSloganPartidario({tema: 'ARTE', random: seeded(20)}), gerarSloganPartidario({tema: 'educacao_cultura', random: seeded(20)}));
});

test('campaign goals keep gender, contractions and action agreement', () => {
  assert.equal(gerarSloganPartidario({random: () => 0}), 'Defender a gestão participativa para quem vive aqui.');
  const usados = new Set();
  for (const tema of TEMAS) for (let seed = 0; seed < 600; seed++) {
    const texto = gerarSloganPartidario({tema, random: seeded(seed)});
    usados.add(texto);
    assert.doesNotMatch(texto, /\b(?:por|de|em) (?:o|a|os|as)\b/u);
    assert.doesNotMatch(texto, /\b(?:a|da|pela) (?:governo|orçamento|trabalho|salário|rio)\b/iu);
    assert.doesNotMatch(texto, /\b(?:o|do|pelo) (?:gestão|saúde|água|moradia|calçada)\b/iu);
    assert.doesNotMatch(texto, /(?<![\p{L}])(?:água|moradia|calçada|gestão|saúde) (?:limpo|preservado|seguro|digno|participativo|público)\b/iu);
    assert.doesNotMatch(texto, /\b(?:governo|orçamento|trabalho|salário|rio) (?:limpa|preservada|segura|digna|participativa|pública)\b/iu);
    assert.doesNotMatch(texto, /cuidar (?:o|a|pelo|pela)\b|trabalhar (?:o|a|do|da)\b|valorizar .+ valorizad|cuidar .+ cuidad/iu);
    assert.doesNotMatch(texto, /eletric|elétric|semáforo|fiação|tomada|ônibus/iu);
  }
  assert([...usados].some(texto => /cuidar d[ao] /u.test(texto)));
  assert([...usados].some(texto => /trabalhar pel[ao] /u.test(texto)));
});

test('campaign slogans draw discussion topics from the full thematic vocabulary', () => {
  const random = seeded(2819);
  const slogans = Array.from({length: 7000}, () => gerarPelaApi({tema: 'arte', random}));
  const topics = new Set(slogans.flatMap(texto => {
    const match = texto.match(/sobre (.+)\.$/u) || texto.match(/: (.+) em debate\.$/u);
    return match ? [match[1]] : [];
  }));
  assert(topics.size > 250, `${topics.size} lexical campaign topics`);
  assert(slogans.some(texto => /xilogravura|bibliografia|dramaturgia/iu.test(texto)));
  for (const texto of slogans) {
    assert.match(texto, /arte|leitura|cultura/iu);
    assert(texto.length <= 90, texto);
    assert.doesNotMatch(texto, /eletric|elétric|eletro|voltagem|semáforo|ônibus/iu);
  }
});

test('campaign identity slogans follow the actual program instead of unrelated dictionary topics', () => {
  const casos = [
    [{metric:'publicHomes',title:'Construção de moradia pública perto do emprego'}, /moradia pública/iu],
    [{metric:'clinics',title:'Clínicas de bairro com custeio garantido'}, /saúde|clínicas/iu],
    [{metric:'recycling',title:'Incentivo à reciclagem e compra de material recuperado'}, /reciclagem/iu],
    [{metric:'treasuryHealth',title:'Auditoria de contratos e equilíbrio do caixa público'}, /contas públicas|auditoria/iu],
  ];
  for(const [proposta,pauta] of casos)for(let seed=0;seed<100;seed++){
    const options={proposta,cityName:'Vila das Águas',random:seeded(seed)};
    const text=gerarSloganPartidario(options);
    assert.equal(text,gerarPelaApi({...options,random:seeded(seed)}));
    assert.equal(text,gerarPeloCatalogo({...options,random:seeded(seed)}));
    assert.match(text,pauta);assert(text.length<=90,text);
    assert.doesNotMatch(text,/cumprid[oa]|inaugurad[oa]|entregamos|realizamos|concluímos|vote|venceu/iu);
    assert.doesNotMatch(text,/\s{2}|undefined|null/iu);
  }
  const options={proposta:casos[0][0],cityName:'Vila das Águas'};
  const texts=Array.from({length:150},(_,seed)=>gerarSloganPartidario({...options,random:seeded(seed)}));
  assert(texts.some(text=>text.includes('Vila das Águas')),'local identity participates in short compositions');
  assert(texts.includes('Proposta: Construção de moradia pública perto do emprego.'),'a concrete initiative can keep its original title');
  assert(new Set(texts).size>=12,'program-bound slogans retain rhetorical and verbal variety');
});

test('unknown proposals keep their factual title and long inputs preserve complete ideas',()=>{
  assert.equal(gerarSloganPartidario({proposta:{metric:'futureMetric',title:'Ponte de madeira sobre o riacho'},random:()=>0}),'Proposta: Ponte de madeira sobre o riacho.');
  const proposta={metric:'publicHomes',title:'Uma proposta longa '.repeat(20)};
  const cityName='Uma cidade com um nome muito longo '.repeat(10);
  for(let seed=0;seed<80;seed++){
    const text=gerarSloganPartidario({proposta,cityName,random:seeded(seed)});
    assert(text.length<=90,text);assert.match(text,/moradia pública/iu);
    assert.doesNotMatch(text,/…|\.\.\.|Uma cidade com um nome/u);
  }
  assert.equal(gerarSloganPartidario({proposta:null,random:()=>0}),'Defender a gestão participativa para quem vive aqui.');
});

test('program context preserves the legacy random draw budget and all subsequent simulation draws',()=>{
  for(let seed=0;seed<250;seed++){
    const former=seeded(seed*977),contextual=seeded(seed*977);
    let oldDraws=0,newDraws=0;
    gerarSloganPartidario({random:()=>{oldDraws++;return former();}});
    gerarSloganPartidario({random:()=>{newDraws++;return contextual();},proposta:{metric:'publicHomes',title:'Moradia pública'},cityName:'Vila das Águas'});
    assert.equal(newDraws,oldDraws,'the slogan must not shift the shared city RNG');
    for(let draw=0;draw<5;draw++)assert.equal(contextual(),former());
  }
});
