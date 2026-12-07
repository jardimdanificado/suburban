import test from 'node:test';
import assert from 'node:assert/strict';
import {CENAS, gerarFrase} from '../js/gerador_textos.js';
import {conjugarVerbo} from '../js/vocabulario.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function comCenas(cenas, executar) {
  const banco = CENAS.cidade;
  const originais = banco.splice(0);
  banco.push(...cenas);
  try {
    executar();
  } finally {
    banco.splice(0, banco.length, ...originais);
  }
}

const cena = (s, v, c, contexto) => ({s, v, c, contexto, o: null, falante: true});

test('continuations keep the same subject matter without inventing causal links', () => {
  comCenas([
    cena('Os moradores', 'caminhar', 'no parque', 'cidade:lazer'),
    cena('Os moradores', 'descansar', 'na praça', 'cidade:lazer'),
    cena('Os cozinheiros', 'trabalhar', 'na cozinha', 'cidade:cozinha'),
    cena('Os cozinheiros', 'conversar', 'com a equipe', 'cidade:cozinha'),
  ], () => {
    for (let seed = 0; seed < 80; seed++) {
      const frase = gerarFrase({tema: 'cidade', complexidade: 'complexa', estilo: 'popular', random: seeded(seed)});
      assert.notEqual(/parque|praça/u.test(frase), /cozinha|equipe/u.test(frase), frase);
      assert.doesNotMatch(frase, /porque|por isso|embora|caso|mas /u, frase);
    }
  });
});

test('coordinated actions share their tense and never repeat a predicate', () => {
  const tempos = ['presente', 'pretérito-perfeito', 'pretérito-imperfeito', 'futuro', 'condicional'];
  const formas = new Map();
  for (const verbo of ['caminhar', 'descansar']) {
    for (const tempo of tempos) {
      formas.set(conjugarVerbo(verbo, {tempo, pessoa: 6}), {verbo, tempo});
    }
  }
  comCenas([
    cena('Os moradores', 'caminhar', 'no parque', 'cidade:lazer'),
    cena('Os moradores', 'descansar', 'na praça', 'cidade:lazer'),
  ], () => {
    for (let seed = 0; seed < 80; seed++) {
      const frase = gerarFrase({tema: 'cidade', complexidade: 'complexa', estilo: 'popular', random: seeded(seed)});
      const acoes = [...frase.toLocaleLowerCase('pt-BR').matchAll(/\p{L}+/gu)]
        .map(([palavra]) => formas.get(palavra)).filter(Boolean);
      assert.equal(acoes.length, 2, frase);
      assert.equal(new Set(acoes.map(acao => acao.verbo)).size, 2, frase);
      assert.equal(new Set(acoes.map(acao => acao.tempo)).size, 1, frase);
      assert.match(frase, / e |; |\. Além disso, |\. Ao mesmo tempo, /u, frase);
    }
  });
});

test('named targets keep their spelling through introductions and continuations', () => {
  const cenas = [
    cena('Os moradores', 'caminhar', 'no parque', 'cidade:lazer'),
    cena('Os moradores', 'descansar', 'na praça', 'cidade:lazer'),
  ];
  comCenas(cenas, () => {
    for (let seed = 0; seed < 80; seed++) {
      const frase = gerarFrase({tema: 'cidade', alvo: 'Ana Silva', complexidade: 'complexa', random: seeded(seed)});
      assert.match(frase, /Ana Silva/u, frase);
      assert.doesNotMatch(frase, /ana Silva|moradores/u, frase);
    }
  });
});

test('synonyms do not make different scene actions repeat the same realized predicate', () => {
  comCenas(['organizar', 'preparar'].map(v => ({
    s: 'Os técnicos', v, o: {d: 'os', n: 'acessos provisórios', g: 'm'},
    c: '', contexto: 'cidade:reparos', falante: true,
  })), () => {
    for (let seed = 0; seed < 100; seed++) {
      const frase = gerarFrase({tema: 'cidade', complexidade: 'complexa', estilo: 'popular', random: seeded(seed)});
      const predicados = [...frase.matchAll(/(\p{L}+) os acessos provisórios/gu)].map(match => match[1]);
      assert(predicados.length >= 2, frase);
      assert.equal(predicados.length, new Set(predicados).size, frase);
      assert.match(frase, / e |; |\. Além disso, |\. Ao mesmo tempo, /u, frase);
    }
  });
});

test('named targets survive passive constructions in every style and complexity', () => {
  for (const estilo of ['auto', 'popular', 'jornal', 'oficial']) {
    for (const complexidade of ['simples', 'variada', 'complexa']) {
      for (let seed = 0; seed < 180; seed++) {
        const frase = gerarFrase({tema: 'cidade', alvo: 'Ana Silva', complexidade, estilo, random: seeded(seed)});
        assert.match(frase, /Ana Silva/u, frase);
        assert.doesNotMatch(frase, /ana Silva/u, frase);
      }
    }
  }
});
