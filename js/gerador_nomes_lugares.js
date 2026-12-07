import {vocabulario, converterParaSingular} from './vocabulario.js';

// Nomes próprios formados pelo catálogo completo. Não descrevem estoque,
// qualidade de atendimento nem características comprovadas de um lugar.
// A marca pode usar todo o catálogo: o ramo já está identificado no rótulo.
const termosFiliais = new Set(['filho', 'filha', 'neto', 'neta', 'junior', 'sobrinho', 'sobrinha', 'de', 'da', 'do', 'dos', 'das']);
const capitalizar = value => value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1).toLocaleLowerCase('pt-BR');
const normalizar = value => value.normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLocaleLowerCase('pt-BR');
const escolher = (lista, random) => {
  const value = Number(random());
  return lista[Number.isFinite(value) ? Math.max(0, Math.min(lista.length - 1, Math.floor(value * lista.length))) : 0];
};
const eletricidade = value => /eletr|electr|voltag|voltaic|voltimet|amperimet|amperagem|watt|ohm|^dinamos?$|transistor|capacitor|galvanomet/u.test(normalizar(value));

function prepararPalavra(raw, rotulo) {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().normalize('NFC').toLocaleLowerCase('pt-BR');
  if (!/^[\p{L}]{3,16}$/u.test(clean) || termosFiliais.has(clean) || eletricidade(clean)) return null;
  const word = converterParaSingular(clean);
  if (word.length < 3 || normalizar(word) === normalizar(rotulo)) return null;
  return capitalizar(word);
}

function palavraDoCatalogo(random, rotulo) {
  // Sampling is bounded; no filtering/sorting of the full dictionary during simulation.
  for (let attempt = 0; attempt < 80; attempt++) {
    const word = prepararPalavra(escolher(vocabulario.palavras, random), rotulo);
    if (word) return word;
  }
  // A deterministic scan handles constant random sources without a fixed shortlist.
  for (const raw of vocabulario.palavras) {
    const word = prepararPalavra(raw, rotulo);
    if (word) return word;
  }
  throw new RangeError('Vocabulário sem palavras válidas para gerar nome');
}

/** Compõe um nome de marca ou topônimo, preservando o rótulo do chamador. */
export function gerarNomeLugar({rotulo = '', random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const label = String(rotulo).trim();
  for (let attempt = 0; attempt < 80; attempt++) {
    let nome = palavraDoCatalogo(random, label);
    if (random() < .2) {
      // Use the original prefix/suffix catalogue for coined establishment names.
      const prefixo = random() < .5;
      const first = prefixo ? escolher(vocabulario.prefixos, random) : nome;
      const second = prefixo ? nome : escolher(vocabulario.sufixos, random);
      try { nome = capitalizar(vocabulario.combinar(first, second, 'eufonia', '', 'singular')); }
      catch { continue; }
    }
    if (!/^[\p{L}]{3,24}$/u.test(nome) || eletricidade(nome) || normalizar(nome) === normalizar(label)) continue;
    return label ? `${label} ${nome}` : nome;
  }
  const nome = palavraDoCatalogo(random, label);
  return label ? `${label} ${nome}` : nome;
}
