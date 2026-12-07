import test from 'node:test';
import assert from 'node:assert/strict';
import {CENAS, gerarFrase, gerarTituloTematico} from '../js/gerador_textos.js';
import {VERBOS_FREQUENTES} from '../js/vocabulario_frequente.js';
import {palavraNoCatalogo} from '../js/vocabulario.js';

const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const cenas = Object.values(CENAS).flat();

test('sentence vocabulary recovers lexical breadth rather than only scene combinations', () => {
  const sujeitos = new Set(cenas.map(cena => cena.s));
  const palavras = new Set(cenas.flatMap(cena =>
    `${cena.s} ${cena.v} ${cena.o?.n || ''} ${cena.c}`.toLocaleLowerCase('pt-BR').match(/\p{L}+/gu) || []));
  // Before the regression there were over 3,000 subjects and 5,000 words.
  assert(sujeitos.size > 3500, `only ${sujeitos.size} subjects`);
  assert(palavras.size > 5500, `only ${palavras.size} words`);
  const infinitivos = new Set(cenas.map(cena => /^possibilidade de (.+)$/u.exec(cena.o?.n || '')?.[1]));
  assert(VERBOS_FREQUENTES.filter(verbo => infinitivos.has(verbo)).length > 900);
});

test('normal sentence calls actually reach the restored lexical subjects', () => {
  const random = seeded(374119), palavras = new Set();
  for (let i = 0; i < 6000; i++) {
    const frase = gerarFrase({tema: 'cotidiano', complexidade: 'simples', random});
    for (const palavra of frase.toLocaleLowerCase('pt-BR').match(/\p{L}+/gu) || []) palavras.add(palavra);
  }
  assert(palavras.size > 2500, `only ${palavras.size} words reached through the public API`);
});

test('restored resources are catalogued without adding invented conjugations', () => {
  for (const palavra of ['legisladores', 'bibliotecários', 'denúncias', 'levando']) assert(palavraNoCatalogo(palavra), palavra);
  for (const palavra of ['abrido', 'cobrido', 'descobrido']) assert(!palavraNoCatalogo(palavra), palavra);
});

test('lexical contexts preserve agreement and exclude explicit electrical devices', () => {
  const sujeitos = new Set(cenas.map(cena => cena.s));
  for (const esperado of ['O mural', 'O painel', 'A creche', 'A mamãe', 'Os artesãos']) {
    assert(sujeitos.has(esperado), esperado);
  }
  assert(!sujeitos.has('A mural'));
  assert(!sujeitos.has('Os lápis'));
  assert(sujeitos.has('O capital') && sujeitos.has('A capital'));
  for (const cena of cenas) {
    const texto = `${cena.s} ${cena.o?.n || ''} ${cena.c}`;
    assert.doesNotMatch(texto, /elétric|eletric|geladeira|televisão|computador|telefone|\brádio\b/iu);
  }
});

test('generic artwork titles can depict subjects from across the game', () => {
  const random = seeded(141587), palavras = new Set();
  for (let i = 0; i < 6000; i++) {
    for (const palavra of gerarTituloTematico('arte', {random}).toLocaleLowerCase('pt-BR').match(/\p{L}+/gu) || []) palavras.add(palavra);
  }
  assert(palavras.size > 1500, `only ${palavras.size} title words`);
});
