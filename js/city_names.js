import { vocabulario, classificarPalavra, converterParaSingular } from './vocabulario.js';
import {gerarNomeLugar} from './gerador_nomes_lugares.js';

// The catalogue is module data: it never enters the city's worker snapshots.
// Sampling is bounded; no filtering/sorting of the full dictionary during simulation.
const filialTerms = new Set(['filho','filha','neto','neta','junior','sobrinho','sobrinha','de','da','do','dos','das']);
const capitalize = value => value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1).toLocaleLowerCase('pt-BR');
const pick = (city, words) => words[Math.floor(city.random() * words.length)];
function word(city, { names = false, gender = '' } = {}) {
  const source = names ? vocabulario.nomes : vocabulario.palavras;
  for (let attempt = 0; attempt < 80; attempt++) {
    const raw = pick(city, source);
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().normalize('NFC');
    if (!/^[\p{L}]{3,16}$/u.test(clean) || filialTerms.has(clean.toLocaleLowerCase('pt-BR'))) continue;
    const category = classificarPalavra(clean);
    if (gender && category !== 'neutro' && category !== gender) continue;
    // Given names are proper nouns; singularization would damage names such as Carlos.
    const result = names ? clean : converterParaSingular(clean.toLocaleLowerCase('pt-BR'));
    if (result.length >= 3) return capitalize(result);
  }
  // Deterministic vocabulary scan keeps bounded random sampling from inventing a fixed fallback.
  for (const raw of source) {
    const clean = raw.trim().normalize('NFC');
    if (!/^[\p{L}]{3,16}$/u.test(clean) || filialTerms.has(clean.toLocaleLowerCase('pt-BR'))) continue;
    const category = classificarPalavra(clean);
    if (gender && category !== 'neutro' && category !== gender) continue;
    const result = names ? clean : converterParaSingular(clean.toLocaleLowerCase('pt-BR'));
    if (result.length >= 3) return capitalize(result);
  }
  throw new RangeError('Vocabulário sem palavras válidas para gerar nome');
}
function combinedName(city, first, gender = '') {
  const second = word(city, { names: true, gender });
  try {
    const combined = capitalize(vocabulario.combinar(first, second, 'eufonia', gender, 'singular'));
    if (/^[\p{L}]{3,24}$/u.test(combined)) return combined;
  } catch { /* A grammatical restriction may reject a combination; keep both names. */ }
  return `${first} ${second}`;
}
export function makeIdentity(city, used, index, options = {}) {
  const parents = (options.parentIds || []).map(id => city.accounts.get(`citizen:${id}`)).filter(Boolean);
  const inherited = parents.map(p => p.surnames?.at(-1) || p.entity.properties.name.split(' ').at(-1));
  const surnames = inherited.length ? inherited : [word(city), word(city)];
  if (surnames.length === 1) surnames.unshift(parents[0]?.surnames?.[0] || word(city));
  const gender = ['feminino','masculino'].includes(options.nameGender) ? options.nameGender : '';
  for (let attempt = 0; attempt < 128; attempt++) {
    const first = word(city, {names:true,gender});
    const givenNames = attempt ? combinedName(city, first, gender) : city.random() < .25 ? `${first} ${word(city,{names:true,gender})}` : first;
    const name = `${givenNames} ${surnames.join(' ')}`;
    if (!used.has(name)) {used.add(name);return {name,givenNames,surnames:[...surnames]};}
  }
  // Guaranteed progress even with a constant random source or an exhausted vocabulary.
  const stem = combinedName(city, word(city,{names:true,gender}), gender);
  for (let serial = Math.max(1,index+1); ; serial++) {
    const givenNames = `${stem} ${serial}`,name = `${givenNames} ${surnames.join(' ')}`;
    if (!used.has(name)) {used.add(name);return {name,givenNames,surnames:[...surnames]};}
  }
}
export function makeBuildingName(city, used, label) {
  return makePlaceName(city, used, label, false);
}
function placeNameRandom(city, municipio) {
  // Keep the former naming draw cadence per attempt. Lexical retries use a
  // private stream, so dictionary acceptance does not advance simulation RNG.
  let state = 2166136261;
  const draw = () => {
    const value = city.random();
    state = Math.imul(state ^ Math.floor(value * 4294967296), 16777619) >>> 0;
    return value;
  };
  if (municipio) {
    if (draw() < .35) draw();
    else {
      draw();draw();
      if (draw() >= .5) draw();
    }
  } else {
    draw();
    if (draw() < .75) draw();
  }
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function makePlaceName(city, used, label, municipio) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const name = gerarNomeLugar({rotulo:label,random:placeNameRandom(city,municipio)});
    if (!used.has(name)) {used.add(name);return name;}
  }
  const stem = gerarNomeLugar({rotulo:label,random:placeNameRandom(city,municipio)});
  for (let serial = 1; ; serial++) {
    const name = `${stem} ${serial}`;
    if (!used.has(name)) {used.add(name);return name;}
  }
}

// Equally weighted place nouns keep one settlement type from dominating new cities.
export const CITY_NAME_NOUNS=Object.freeze([
  'Vila','Porto','Serra','Vale','Ilha','Ponta','Enseada','Costa','Campo','Jardim',
  'Recanto','Refúgio','Monte','Morro','Pedra','Barra','Praia','Arroio','Riacho',
  'Vereda','Mirante','Colina','Cachoeira','Várzea','Bosque','Travessia','Lagoa',
  'Ribeirão','Baía','Cabo','Chapada','Campina','Prado','Restinga','Rochedo','Fonte', 
  'Comunidade','Centro','Vilarejo', 
]);
export function makeCityName(city,used){
  return makePlaceName(city,used,pick(city,CITY_NAME_NOUNS),true);
}
