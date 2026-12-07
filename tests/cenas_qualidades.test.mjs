import test from 'node:test';
import assert from 'node:assert/strict';
import {ADJETIVOS_FREQUENTES} from '../js/adjetivos_frequentes.js';
import {construirCenasQualidades} from '../js/cenas_qualidades.js';
import {CENAS, gerarFraseTematica} from '../js/gerador_textos.js';

const banco = construirCenasQualidades();
const cenas = Object.values(banco).flat();
const perfilPorForma = new Map(Object.entries(ADJETIVOS_FREQUENTES).flatMap(([perfil, formas]) => formas.map(forma => [forma, perfil])));
const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

test('all adjective forms recover compatible scenes, excluding explicit electricity', () => {
  const esperadas = Object.values(ADJETIVOS_FREQUENTES).flat().filter(forma => forma !== 'eletrônico');
  assert.deepEqual([...new Set(cenas.map(cena => cena.qualidade))].sort(), [...new Set(esperadas)].sort());
  assert(cenas.length > 600);
  assert(new Set(cenas.map(cena => cena.o.n)).size > 150);
  for (const cena of cenas) {
    assert.doesNotMatch(`${cena.s} ${cena.o.n}`, /eletrônic|elétric|eletric|a palavra|o adjetivo/iu);
    if (cena.classeQualidade === 'adjetivo') assert(cena.o.n.includes(cena.qualidade));
  }
  const parentes = cenas.filter(cena => cena.qualidade === 'avós');
  assert(parentes.every(cena => cena.classeQualidade === 'substantivo' && /^Os (avós|netos)$/u.test(cena.s)));
  assert(parentes.some(cena => cena.s === 'Os avós'));
});

test('qualified objects retain source gender, number and ordinal position', () => {
  for (const cena of cenas) {
    if (cena.classeQualidade !== 'adjetivo') continue;
    const perfil = perfilPorForma.get(cena.qualidade);
    assert.equal(cena.plural, perfil[1] === 'p');
    if (perfil[0] !== 'x') assert.equal(cena.o.g, perfil[0]);
    assert.equal(cena.o.d, cena.o.g === 'f' ? (cena.plural ? 'as' : 'a') : (cena.plural ? 'os' : 'o'));
    assert([`${cena.nucleo} ${cena.qualidade}`, `${cena.qualidade} ${cena.nucleo}`].includes(cena.o.n));
  }
  const objetos = new Set(cenas.map(cena => cena.o.n));
  for (const esperado of ['alimentos frescos', 'produção têxtil', 'relatório formal', 'atendimento integral', 'encontro noturno',
    'caminho vicinal', 'programa estudantil', 'primeiro encontro', 'quinta reunião', 'números primos', 'luz solar']) {
    assert(objetos.has(esperado), esperado);
  }
  for (const cena of cenas.filter(cena => ['primeiro', 'segundo', 'quarto', 'primeira', 'quinta', 'mesmo', 'próximo'].includes(cena.qualidade))) {
    assert(cena.o.n.startsWith(`${cena.qualidade} `), cena.o.n);
  }
  assert(![...objetos].some(objeto => /roupa têxtil|relato idoso|salário fresc|encontro primeiro/u.test(objeto)));
});

test('quality contexts support coherent continuations and real engine generation', () => {
  const grupos = new Map();
  for (const cena of cenas) {
    if (!grupos.has(cena.contexto)) grupos.set(cena.contexto, []);
    grupos.get(cena.contexto).push(cena);
  }
  for (const grupo of grupos.values()) {
    assert(new Set(grupo.map(cena => cena.s)).size >= 2);
    assert(new Set(grupo.map(cena => cena.v)).size >= 2);
    assert.equal(new Set(grupo.map(cena => cena.o.n)).size, 1);
  }
  for (const [tema, qualificadas] of Object.entries(banco)) {
    assert(qualificadas.every(cena => CENAS[tema].some(real => real.contexto === cena.contexto && real.s === cena.s && real.v === cena.v && real.o.n === cena.o.n)), tema);
    const originais = CENAS[tema].splice(0);
    CENAS[tema].push(...qualificadas);
    try {
      const random = seeded(281);
      const frases = Array.from({length: 100}, () => gerarFraseTematica(tema, {random, complexidade: 'complexa'}));
      assert(new Set(frases).size > 70, tema);
      for (const frase of frases) assert.doesNotMatch(frase, /undefined|null|\s{2}|a palavra|eletrônic|elétric/iu);
    } finally {
      CENAS[tema].splice(0, CENAS[tema].length, ...originais);
    }
  }
});
