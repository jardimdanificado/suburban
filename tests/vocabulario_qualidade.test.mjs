import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gerarFrase,
  gerarDialogoTematico,
  gerarTituloTematico,
  conjugarVerbo,
  classificarPalavraCompleta,
  palavraNormalizadaNoCatalogo,
  TEMAS_DO_JOGO,
} from '../js/vocabulario.js';
import { SUBSTANTIVOS, VERBOS_TRANSITIVOS } from '../js/lexico_sinonimos.js';
import { CENAS } from '../js/gerador_textos.js';
import {gerarNomeLugar} from '../js/gerador_nomes_lugares.js';
import {gerarFalaCampanha} from '../js/gerador_falas_campanha.js';
import {anuncioDoEstabelecimento} from '../js/city_commercial_text.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('place names, campaign speech and service invitations use catalogued vocabulary', () => {
  const missing = new Set(), random = seeded(19383);
  const check = text => {
    for (const [word] of text.toLocaleLowerCase('pt-BR').matchAll(/\p{L}+(?:-\p{L}+)*/gu)) {
      if (!palavraNormalizadaNoCatalogo(word)) missing.add(word);
    }
  };
  for (const rotulo of ['Banco', 'Padaria', 'Fazenda', 'Marcenaria', 'Confecção',
    'Oficina de mobilidade', 'Oficina de barcos', 'Papelaria e encadernação',
    'Clínica', 'Água e saneamento', 'Pedreira', 'Residencial']) {
    for (let i = 0; i < 600; i++) check(gerarNomeLugar({rotulo, random}));
  }
  for (let i = 0; i < 1000; i++) {
    check(gerarNomeLugar({rotulo: i % 2 ? 'Vila' : 'Porto', municipio: true, random}));
    const dialogue = gerarFalaCampanha({tema: 'moradia e aluguel', proposta: 'ampliar as moradias populares', random});
    check(`${dialogue.question} ${dialogue.answer}`);
  }
  for (const type of ['laundromat', 'tailor', 'thrift_store', 'cycle_shop', 'cycle_workshop',
    'bicycle_rental', 'skate_workshop', 'boat_shop', 'boat_workshop', 'barber', 'bank',
    'legal_office', 'hotel', 'show_house', 'gym', 'publisher', 'newsroom', 'library',
    'research_institute', 'repair_shop', 'cleaner', 'carrier', 'desconhecido']) {
    const city = {buildingTypes: {[type]: {label: 'Serviço'}}, random};
    const building = {type, active: true, entity: {properties: {name: 'Casa'}}};
    for (let i = 0; i < 120; i++) check(anuncioDoEstabelecimento(city, building));
  }
  assert.deepEqual([...missing].sort(), []);
});

const FORMAS_INVENTADAS = /\b(?:sube|ofereca|oferecam|busce|buscem|preferam|pracat\w*|casamat\w*|monarquiar\w*|sindicatariam|nutrifica\w*|arteso\w*|artemet\w*|mobralense)\b/iu;
const PREPOSICAO_SEM_CONTRACAO = /(?<![\p{L}])(?:por|de|em) (?:o|a|os|as)(?=\s)/iu;

test('curated generator keeps grammatical forms across every theme and level', () => {
  for (const tema of TEMAS_DO_JOGO) {
    for (const complexidade of ['simples', 'variada', 'complexa']) {
      for (let seed = 0; seed < 60; seed++) {
        const frase = gerarFrase({ tema, random: seeded(seed * 31 + 7), complexidade });
        assert.match(frase, /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]/u, `${tema}: ${frase}`);
        assert.match(frase, /\.$/u, `${tema}: ${frase}`);
        assert.doesNotMatch(frase, FORMAS_INVENTADAS, `${tema}: ${frase}`);
        assert.doesNotMatch(frase, PREPOSICAO_SEM_CONTRACAO, `${tema}: ${frase}`);
        if (complexidade === 'simples') assert(frase.length <= 180, `${tema}: ${frase}`);
      }
    }
  }
});

test('dialogue quotes whole sentences and never truncates a clause', () => {
  for (let seed = 0; seed < 20; seed++) {
    const dialogue = gerarDialogoTematico('politica', { random: seeded(seed + 11) });
    assert.match(dialogue.question, /\?$/u, dialogue.question);
    assert.match(dialogue.answer, /[.!]$/u, dialogue.answer);
    assert.equal(dialogue.generated.length, 2);
    for (const sentence of dialogue.generated) assert.match(sentence, /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ].*[^.!?]$/u, sentence);
    assert.doesNotMatch(dialogue.question, /…|\.\.\./u, dialogue.question);
  }
});

test('art titles avoid sentence punctuation and stay varied', () => {
  const random = seeded(71);
  const titles = Array.from({ length: 40 }, () => gerarTituloTematico('arte', { random }));
  assert(titles.every(title => title.length > 0 && !/[.!?;,]|\.\./u.test(title)));
  assert(new Set(titles).size > 20);
});

const primeiraPalavra = texto => texto.split(' ')[0];
const PLURAIS_INVARIAVEIS = new Set(['sem-teto']);
const pluralAparente = palavra => PLURAIS_INVARIAVEIS.has(palavra) || (/s$/u.test(palavra)
  && !['ônibus', 'vírus', 'país', 'gás', 'pires', 'atlas', 'cais', 'lápis'].includes(palavra));

test('verbs in -air and -uir keep the hiatus in every tense', () => {
  const formas = {
    atrair: ['atrai', 'atraem', 'atraiu', 'atraíram', 'atraía', 'atraíam', 'atraia', 'atraiam', 'atraído'],
    distribuir: ['distribui', 'distribuem', 'distribuiu', 'distribuíram', 'distribuía', 'distribuíam', 'distribua', 'distribuam', 'distribuído'],
    instruir: ['instrui', 'instruem', 'instruiu', 'instruíram', 'instruía', 'instruíam', 'instrua', 'instruam', 'instruído'],
  };
  for (const [verbo, esperadas] of Object.entries(formas)) {
    const produzidas = [
      conjugarVerbo(verbo, { tempo: 'presente', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'presente', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-perfeito', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-perfeito', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-imperfeito', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-imperfeito', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'subjuntivo-presente', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'subjuntivo-presente', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'participio', pessoa: 3 }),
    ];
    assert.deepEqual(produzidas, esperadas, verbo);
  }
});

test('orthographic changes survive the subjunctive and first person', () => {
  const formas = {
    forçar: ['force', 'forcem', 'forcei'],
    alcançar: ['alcance', 'alcancem', 'alcancei'],
    pagar: ['pague', 'paguem', 'paguei'],
    ficar: ['fique', 'fiquem', 'fiquei'],
    vencer: ['vença', 'vençam', 'venci'],
    eleger: ['eleja', 'elejam', 'elegi'],
    dirigir: ['dirija', 'dirijam', 'dirigi'],
    seguir: ['siga', 'sigam', 'segui'],
    conseguir: ['consiga', 'consigam', 'consegui'],
    passear: ['passeie', 'passeiem', 'passeei'],
  };
  for (const [verbo, esperadas] of Object.entries(formas)) {
    const produzidas = [
      conjugarVerbo(verbo, { tempo: 'subjuntivo-presente', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'subjuntivo-presente', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-perfeito', pessoa: 1 }),
    ];
    assert.deepEqual(produzidas, esperadas, verbo);
  }
});

test('new craft and writing verbs preserve irregular stems and participles', () => {
  const expected = {
    conferir: ['confiro', 'confere', 'conferem', 'confira', 'confiram', 'conferido'],
    repetir: ['repito', 'repete', 'repetem', 'repita', 'repitam', 'repetido'],
    polir: ['pulo', 'pule', 'pulem', 'pula', 'pulam', 'polido'],
    escrever: ['escrevo', 'escreve', 'escrevem', 'escreva', 'escrevam', 'escrito'],
  };
  for (const [verb, forms] of Object.entries(expected)) {
    assert.deepEqual([
      conjugarVerbo(verb, {pessoa: 1}),
      conjugarVerbo(verb, {pessoa: 3}),
      conjugarVerbo(verb, {pessoa: 6}),
      conjugarVerbo(verb, {tempo: 'subjuntivo-presente', pessoa: 3}),
      conjugarVerbo(verb, {tempo: 'subjuntivo-presente', pessoa: 6}),
      conjugarVerbo(verb, {tempo: 'participio'}),
    ], forms, verb);
  }
  const replacement = classificarPalavraCompleta('repor');
  assert.equal(replacement.lema, 'repor');
  assert(replacement.classes.includes('verbo'));
});

test('compound verbs follow their irregular base', () => {
  const formas = {
    conter: ['contém', 'contêm', 'conteve', 'continha', 'contenha', 'contido'],
    manter: ['mantém', 'mantêm', 'manteve', 'mantinha', 'mantenha', 'mantido'],
    obter: ['obtém', 'obtêm', 'obteve', 'obtinha', 'obtenha', 'obtido'],
    convir: ['convém', 'convêm', 'conveio', 'convinha', 'convenha', 'convindo'],
    prever: ['prevê', 'preveem', 'previu', 'previa', 'preveja', 'previsto'],
    desfazer: ['desfaz', 'desfazem', 'desfez', 'desfazia', 'desfaça', 'desfeito'],
    reunir: ['reúne', 'reúnem', 'reuniu', 'reunia', 'reúna', 'reunido'],
  };
  for (const [verbo, esperadas] of Object.entries(formas)) {
    const produzidas = [
      conjugarVerbo(verbo, { tempo: 'presente', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'presente', pessoa: 6 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-perfeito', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'pretérito-imperfeito', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'subjuntivo-presente', pessoa: 3 }),
      conjugarVerbo(verbo, { tempo: 'participio', pessoa: 3 }),
    ];
    assert.deepEqual(produzidas, esperadas, verbo);
  }
});

test('requerer keeps its irregular present', () => {
  const casos = [
    ['presente', 1, 'requeiro'],
    ['presente', 3, 'requer'],
    ['presente', 4, 'requeremos'],
    ['presente', 6, 'requerem'],
    ['subjuntivo-presente', 1, 'requeira'],
    ['subjuntivo-presente', 6, 'requeiram'],
    ['pretérito-perfeito', 1, 'requeri'],
    ['pretérito-perfeito', 3, 'requereu'],
    ['pretérito-perfeito', 6, 'requereram'],
  ];
  for (const [tempo, pessoa, esperada] of casos) {
    assert.equal(conjugarVerbo('requerer', { tempo, pessoa }), esperada, `${tempo} ${pessoa}`);
  }
});

test('stem-changing -ir verbs keep the change', () => {
  const casos = [
    ['servir', 'presente', 1, 'sirvo'],
    ['servir', 'presente', 6, 'servem'],
    ['servir', 'subjuntivo-presente', 3, 'sirva'],
    ['preferir', 'presente', 1, 'prefiro'],
    ['preferir', 'presente', 6, 'preferem'],
    ['preferir', 'subjuntivo-presente', 3, 'prefira'],
    ['medir', 'presente', 1, 'meço'],
    ['medir', 'subjuntivo-presente', 3, 'meça'],
    ['impedir', 'subjuntivo-presente', 3, 'impeça'],
    ['vestir', 'presente', 1, 'visto'],
    ['vestir', 'subjuntivo-presente', 3, 'vista'],
    ['aderir', 'presente', 3, 'adere'],
    ['aderir', 'subjuntivo-presente', 6, 'adiram'],
    ['prevenir', 'presente', 3, 'previne'],
    ['prevenir', 'presente', 6, 'previnem'],
    ['prevenir', 'subjuntivo-presente', 3, 'previna'],
  ];
  for (const [verbo, tempo, pessoa, esperada] of casos) {
    assert.equal(conjugarVerbo(verbo, { tempo, pessoa }), esperada, `${verbo} ${tempo} ${pessoa}`);
  }
});

test('lexicon substitutions keep number and conjugate every tense', () => {
  for (const [chave, variantes] of Object.entries(SUBSTANTIVOS)) {
    const pluralChave = pluralAparente(classificarPalavraCompleta(chave).lema) || pluralAparente(chave);
    for (const variante of variantes) {
      const cabeca = primeiraPalavra(variante);
      const pluralVariante = pluralAparente(classificarPalavraCompleta(cabeca).lema) || pluralAparente(cabeca);
      assert.equal(pluralVariante, pluralChave, `${chave} -> ${variante}`);
    }
  }
  for (const [verbo, variantes] of Object.entries(VERBOS_TRANSITIVOS)) {
    for (const variante of variantes) {
      for (const tempo of ['presente', 'pretérito-perfeito', 'pretérito-imperfeito', 'futuro', 'condicional', 'subjuntivo-presente', 'participio']) {
        for (const pessoa of tempo === 'participio' ? [3] : [3, 6]) {
          const forma = conjugarVerbo(variante, { tempo, pessoa });
          assert.match(forma ?? '', /^\p{L}+$/u, `${verbo} -> ${variante} (${tempo}, ${pessoa})`);
        }
      }
    }
  }
});

test('semantic scenes keep simple sentences varied for a low seed range', () => {
  const frases = Array.from({ length: 50 }, (_, seed) =>
    gerarFrase({ tema: 'cidade', random: seeded(seed), complexidade: 'simples' }));
  assert(new Set(frases).size >= 30, `apenas ${new Set(frases).size} frases únicas`);
});

test('discourse engine reaches every advanced construction', () => {
  const frases = [];
  for (const tema of TEMAS_DO_JOGO) {
    for (let seed = 0; seed < 40; seed++) {
      frases.push(gerarFrase({ tema, random: seeded(seed * 53 + 17), complexidade: 'complexa' }));
    }
  }
  // Formas conjugadas dos verbos presentes nas cenas. A elipse de sujeito é
  // reconhecida quando a oração depois de "e" começa por uma delas, sem artigo.
  const formasElipse = new Set();
  for (const verbo of new Set(Object.values(CENAS).flat().map(cena => cena.v))) {
    for (const tempo of ['presente', 'pretérito-perfeito', 'pretérito-imperfeito', 'futuro', 'condicional', 'subjuntivo-presente']) {
      for (const numero of ['singular', 'plural']) {
        const forma = conjugarVerbo(verbo, { tempo, pessoa: 3, numero });
        if (forma) formasElipse.add(forma);
      }
    }
  }
  const padroes = {
    clivada: /^(?:Foi|Foram) .+ que /u,
    passivaSintetica: /(?:^|[;,])\s*\p{L}+-se (?:a|o|as|os)\b/iu,
    atribuicao: /\b(?:anunciou|informou|afirmou|confirmou|prometeu|anunciaram|informaram|afirmaram|confirmaram|prometeram) que (?:vai|vão)\b/u,
    adjuntoFronteado: /^(?:No|Na|Nos|Nas|Em|Com|Sem|Sob|Entre|Durante|Desde|Após|Antes|Até) [^,]+,/u,
    elipseDeSujeito: frase => {
      for (const achado of frase.matchAll(/(?:^|\s)e\s+(\p{L}+)/gu)) {
        if (formasElipse.has(achado[1])) return true;
      }
      return false;
    },
  };
  for (const [nome, padrao] of Object.entries(padroes)) {
    const achou = frases.some(frase => (typeof padrao === 'function' ? padrao(frase) : padrao.test(frase)));
    assert(achou, `construção ausente: ${nome}`);
  }
});

test('style changes the voice without losing determinism', () => {
  const gerar = (estilo, seed) => gerarFrase({
    tema: 'cidade', random: seeded(seed), complexidade: 'complexa', estilo,
  });
  for (const estilo of ['auto', 'popular', 'jornal', 'oficial']) {
    assert.equal(gerar(estilo, 31), gerar(estilo, 31), `estilo ${estilo} não determinístico`);
  }
  assert.throws(() => gerarFrase({ tema: 'cidade', random: seeded(1), estilo: 'telegráfico' }), RangeError);

  const colher = estilo => Array.from({ length: 80 }, (_, seed) => gerar(estilo, seed * 7 + 1));
  const popular = colher('popular');
  const jornal = colher('jornal');
  assert.notDeepEqual(popular, jornal);
  const avancado = /^(?:Foi|Foram) .+ que |\p{L}+-se (?:a|o|as|os)\b|\b(?:anunciou|informou|afirmou) que vai\b/iu;
  const contar = lista => lista.filter(frase => avancado.test(frase)).length;
  assert(contar(jornal) > contar(popular), 'o registro jornalístico deveria usar mais vozes marcadas');
});

const minuscula = palavra => palavra.toLocaleLowerCase('pt-BR');
const cenasDoGerador = Object.values(CENAS).flat();
const artigosFemininos = new Set(['a', 'as', 'uma', 'umas']);
const artigosMasculinos = new Set(['o', 'os', 'um', 'uns']);

function generoDasCenas() {
  const mapa = new Map();
  const conflitos = new Set();
  const registrar = (palavra, genero) => {
    const chave = minuscula(palavra);
    if (!chave) return;
    if (mapa.has(chave) && mapa.get(chave) !== genero) conflitos.add(chave);
    else mapa.set(chave, genero);
  };
  for (const cena of cenasDoGerador) {
    const partes = cena.s.split(' ');
    if (artigosFemininos.has(minuscula(partes[0]))) registrar(partes[1], 'f');
    else if (artigosMasculinos.has(minuscula(partes[0]))) registrar(partes[1], 'm');
    if (cena.o) {
      const artigo = minuscula(cena.o.d);
      const palavra = cena.o.n.split(' ')[0];
      if (artigosFemininos.has(artigo)) registrar(palavra, 'f');
      else if (artigosMasculinos.has(artigo)) registrar(palavra, 'm');
    }
  }
  return { mapa, conflitos };
}

test('every theme has coherent contexts with actors and compatible continuations', () => {
  for (const tema of TEMAS_DO_JOGO) {
    const contextos = new Map();
    for (const cena of CENAS[tema]) {
      assert(cena.contexto.startsWith(`${tema}:`), `contexto fora do tema: ${cena.contexto}`);
      assert.equal(typeof cena.falante, 'boolean', cena.s);
      const grupo = contextos.get(cena.contexto) || [];
      grupo.push(cena);
      contextos.set(cena.contexto, grupo);
    }
    assert(contextos.size >= 3, `poucos contextos em ${tema}: ${contextos.size}`);
    for (const [contexto, cenas] of contextos) {
      assert(new Set(cenas.map(cena => cena.s)).size >= 2, `ator único em ${contexto}`);
      assert(new Set(cenas.map(cena => cena.v)).size >= 2, `ação única em ${contexto}`);
      const porAtor = new Map();
      for (const cena of cenas) {
        const predicados = porAtor.get(cena.s) || new Set();
        predicados.add(`${cena.v} ${cena.o?.n || ''} ${cena.c}`);
        porAtor.set(cena.s, predicados);
      }
      assert([...porAtor.values()].some(predicados => predicados.size >= 2), `sem par para elipse em ${contexto}`);
    }
  }
});

test('scene content belongs to the vocabulary and keeps explicit argument structure', () => {
  const regencias = {
    participar: /^(?:de|do|da|dos|das)\s/u,
    cuidar: /^(?:de|do|da|dos|das)\s/u,
    depender: /^(?:de|do|da|dos|das)\s/u,
    conversar: /^com\s/u,
  };
  for (const cena of cenasDoGerador) {
    const texto = `${cena.s} ${cena.v} ${cena.o?.d || ''} ${cena.o?.n || ''} ${cena.c}`;
    for (const palavra of texto.match(/[\p{L}-]+/gu) || []) {
      assert(palavraNormalizadaNoCatalogo(minuscula(palavra.normalize('NFC'))), `palavra fora do catálogo: ${palavra} (${cena.contexto})`);
    }
    assert.match(cena.v, /^\p{L}*(?:ar|er|ir|or|ôr)$/u, cena.v);
    if (cena.o) {
      assert(['m', 'f'].includes(cena.o.g), `gênero inválido em ${texto}`);
      const artigo = minuscula(cena.o.d);
      assert((cena.o.g === 'f' ? artigosFemininos : artigosMasculinos).has(artigo), `artigo incompatível em ${texto}`);
      assert(cena.o.n.length > 0, `objeto vazio em ${texto}`);
    }
    if (regencias[cena.v]) {
      assert.equal(cena.o, null, `objeto direto indevido com ${cena.v}`);
      assert.match(cena.c, regencias[cena.v], `regência indevida em ${texto}`);
    }
    assert.doesNotMatch(texto, PREPOSICAO_SEM_CONTRACAO, texto);
  }
});

test('noun variants keep the gender the scene article expects', () => {
  const { mapa, conflitos } = generoDasCenas();
  for (const [chave, variantes] of Object.entries(SUBSTANTIVOS)) {
    const generoChave = mapa.get(chave);
    if (!generoChave || conflitos.has(chave)) continue;
    for (const variante of variantes) {
      const palavra = minuscula(variante.split(' ')[0]);
      if (conflitos.has(palavra)) continue;
      const generoVariante = mapa.get(palavra);
      if (generoVariante && generoVariante !== generoChave) {
        assert.fail(`${chave} (${generoChave}) -> ${variante} (${generoVariante})`);
      }
    }
  }
});

test('generated text keeps words and contractions clean across many seeds', () => {
  const repeticoes = /(?<![\p{L}])(\p{L}+) \1(?![\p{L}])/iu;
  const contracao = /(?<![\p{L}])(?:por|de|em) (?:o|a|os|as)(?=\s)/iu;
  const espacos = /  | [.,;:!?]/u;
  for (const tema of TEMAS_DO_JOGO) {
    for (let seed = 0; seed < 120; seed++) {
      const frase = gerarFrase({ tema, random: seeded(seed * 61 + 11), complexidade: 'complexa' });
      assert.doesNotMatch(frase, repeticoes, frase);
      assert.doesNotMatch(frase, contracao, frase);
      assert.doesNotMatch(frase, espacos, frase);
    }
  }
});
