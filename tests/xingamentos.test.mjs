import test from 'node:test';
import assert from 'node:assert/strict';
import {
  XINGAMENTOS,
  INTENSIFICADORES,
  MODELOS,
  MODELOS_PRECONCEITO,
  CATEGORIAS_DE_ODIO,
  gerarXingamento,
  gerarXingamentoDetalhado,
  gerarOfensaPreconceito,
  gerarOfensaPreconceitoDetalhado,
  limitarXingamento,
  crimeDeOdio,
} from '../js/xingamentos.js';
import {
  OFENSAS_POR_PRECONCEITO,
  registrarOfensaPreconceito,
  removerOfensaPreconceito,
} from '../js/xingamentos_preconceito.js';
import {graffitiContent, graffitiMessage, graffitiDeOdio} from '../js/city_graffiti_text.js';

const zero = () => 0;
const sorteioDaEntrada = (id, tipo) => {
  const entradas = XINGAMENTOS.filter(item => item.tipos.includes(tipo));
  const indice = entradas.findIndex(item => item.id === id);
  assert(indice >= 0, id);
  return (indice + 0.5) / entradas.length;
};
// Os testes não dependem de o usuário já ter cadastrado termos: a categoria é
// esvaziada só no processo de teste e restaurada no finally.
const comCategoriaVazia = (tipo, fn) => {
  const lista = OFENSAS_POR_PRECONCEITO[tipo], salvas = lista.splice(0, lista.length);
  try { return fn(lista); } finally { lista.push(...salvas); }
};

test('xingamento is deterministic and respects the requested model', () => {
  const opcoes = {alvo: 'Fulano', tipo: 'conduta', modelo: 'e', intensidade: 0, random: zero};
  assert.equal(gerarXingamento(opcoes), 'Fulano é um ladrão');
  assert.equal(gerarXingamento(opcoes), gerarXingamento(opcoes));
});

test('feminine targets use the feminine form and article', () => {
  assert.equal(gerarXingamento({alvo: 'Fulana', genero: 'f', tipo: 'conduta', modelo: 'e', intensidade: 0, random: zero}), 'Fulana é uma ladra');
  assert.equal(gerarXingamento({alvo: 'Fulano', genero: 'm', tipo: 'conduta', modelo: 'e', intensidade: 0, random: zero}), 'Fulano é um ladrão');
});

test('fixed-gender nouns keep their own article', () => {
  assert.equal(gerarXingamento({alvo: 'Fulana', genero: 'f', tipo: 'desprezo', modelo: 'e', intensidade: 0, random: () => sorteioDaEntrada('lixo', 'desprezo')}), 'Fulana é um lixo');
});

test('intensity adds a curated modifier', () => {
  const texto = gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo: 'e', intensidade: 1, random: zero});
  assert.equal(texto, 'Fulano é um ladrão do caralho');
  assert(INTENSIFICADORES.includes('do caralho'));
});

test('pixação uppercases the text and keeps the graffiti limit', () => {
  const texto = gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo: 'e', intensidade: 0, random: zero, pixacao: true});
  assert.equal(texto, 'FULANO É UM LADRÃO');
  assert(limitarXingamento('palavra '.repeat(40)).length <= 180);
});

test('tipo restricts the repertoire and unknown values fail', () => {
  assert.equal(gerarXingamento({alvo: 'Fulano', tipo: 'desprezo', modelo: 'seco', intensidade: 0, random: () => sorteioDaEntrada('lixo', 'desprezo')}), 'Fulano lixo');
  assert.throws(() => gerarXingamento({tipo: 'inexistente'}), RangeError);
  assert.throws(() => gerarXingamento({modelo: 'inexistente'}), RangeError);
});

test('the detailed form exposes the choices without changing the text', () => {
  const detalhado = gerarXingamentoDetalhado({alvo: 'Fulana', genero: 'f', tipo: 'politica', modelo: 'e', intensidade: 1, random: zero});
  assert.equal(detalhado.texto, 'Fulana é uma ladra do caralho');
  assert.equal(detalhado.alvo, 'Fulana');
  assert.equal(detalhado.genero, 'f');
  assert.equal(detalhado.modelo, 'e');
  assert.equal(detalhado.intensificador, 'do caralho');
});

test('every curated entry has both forms and a known model', () => {
  for (const item of XINGAMENTOS) {
    assert(item.id && item.m && item.f, item.id);
    assert(Array.isArray(item.tipos) && item.tipos.length > 0, item.id);
  }
  for (const modelo of MODELOS) {
    assert(typeof modelo === 'string' && modelo.length > 0, modelo);
  }
});

test('every model produces text with the target and no placeholder', () => {
  for (const modelo of MODELOS) {
    const texto = gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo, intensidade: 0, random: zero});
    assert(texto.includes('Fulano'), `${modelo}: ${texto}`);
    assert(!texto.includes('undefined'), `${modelo}: ${texto}`);
    assert(texto.length <= 180, `${modelo}: ${texto}`);
  }
});

test('triple and interrogative models keep agreement and punctuation', () => {
  assert.equal(gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo: 'triplo', intensidade: 0, random: zero}), 'Fulano, ladrão, corrupto e bandido');
  assert.equal(gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo: 'interrogacao', intensidade: 0, random: zero}), 'Fulano, ladrão?');
  assert.equal(gerarXingamento({alvo: 'Fulano', tipo: 'conduta', modelo: 'sigla', intensidade: 0, random: zero}), 'Fulano = ladrão');
});

test('prejudice registry has a list for every category', () => {
  assert.deepEqual(Object.keys(OFENSAS_POR_PRECONCEITO).sort(), [...CATEGORIAS_DE_ODIO].sort());
  for (const tipo of CATEGORIAS_DE_ODIO) assert(Array.isArray(OFENSAS_POR_PRECONCEITO[tipo]), tipo);
  assert(!MODELOS_PRECONCEITO.includes('predicado'));
});

test('category without entries fails instead of inventing text', () => {
  comCategoriaVazia('racismo', () => {
    assert.throws(() => gerarOfensaPreconceito({tipo: 'racismo'}), /sem ofensas cadastradas/);
  });
});

test('entries added directly to the list are normalized', () => {
  comCategoriaVazia('racismo', lista => {
    lista.push({m: 'direto'});
    try {
      assert.equal(gerarOfensaPreconceito({tipo: 'racismo', alvo: 'Fulano', modelo: 'seco', intensidade: 0, random: zero}), 'Fulano direto');
      assert.equal(gerarOfensaPreconceito({tipo: 'racismo', alvo: 'Fulana', genero: 'f', modelo: 'seco', intensidade: 0, random: zero}), 'Fulana direto');
    } finally {
      lista.pop();
    }
  });
});

test('manual prejudice entries generate deterministic text and can be removed', () => {
  comCategoriaVazia('racismo', () => {
    const entrada = registrarOfensaPreconceito('racismo', {id: 'teste-preconceito', m: 'enganador', f: 'enganadora'});
    try {
      assert.equal(gerarOfensaPreconceito({tipo: 'racismo', alvo: 'Fulano', modelo: 'e', intensidade: 0, random: zero}), 'Fulano é um enganador');
      assert.equal(gerarOfensaPreconceito({tipo: 'racismo', alvo: 'Fulana', genero: 'f', modelo: 'e', intensidade: 0, random: zero}), 'Fulana é uma enganadora');
      assert.equal(gerarOfensaPreconceito({tipo: 'racismo', alvo: 'Fulano', modelo: 'seco', intensidade: 1, random: zero}), 'Fulano enganador do caralho');
      assert.equal(gerarOfensaPreconceitoDetalhado({tipo: 'racismo', alvo: 'Fulano', modelo: 'seco', intensidade: 0, random: zero}).categoria, 'racismo');
      assert.throws(() => gerarOfensaPreconceito({tipo: 'racismo', modelo: 'predicado'}), RangeError);
      assert.equal(graffitiDeOdio({prejudiceType: 'racismo', alvo: 'Fulano', modelo: 'seco', intensidade: 0, random: zero}).message, 'Fulano enganador');
    } finally {
      assert(removerOfensaPreconceito('racismo', entrada.id));
    }
    assert.equal(OFENSAS_POR_PRECONCEITO.racismo.length, 0);
    assert.throws(() => gerarOfensaPreconceito({tipo: 'racismo'}), /sem ofensas cadastradas/);
  });
});

test('manual registry rejects unknown categories, empty forms and duplicates', () => {
  assert.throws(() => registrarOfensaPreconceito('inventado', {m: 'x'}), RangeError);
  comCategoriaVazia('racismo', () => {
    assert.throws(() => registrarOfensaPreconceito('racismo', {id: 'vazio'}), TypeError);
    const entrada = registrarOfensaPreconceito('racismo', {id: 'curta', m: 'curta'});
    try {
      assert.throws(() => registrarOfensaPreconceito('racismo', {id: 'curta', m: 'outra'}), RangeError);
    } finally {
      removerOfensaPreconceito('racismo', 'curta');
    }
    assert.equal(entrada.f, 'curta');
  });
});

test('hate crime mapping only accepts known prejudice categories', () => {
  assert.equal(crimeDeOdio('racismo'), 'Discriminação racial');
  assert.equal(crimeDeOdio('homofobia'), 'Discriminação por orientação sexual');
  assert.equal(crimeDeOdio('inventado'), null);
  assert(CATEGORIAS_DE_ODIO.includes('racismo'));
});

test('graffiti insult mode uses the generator and keeps the target', () => {
  const city = {random: zero};
  const c = {entity: {properties: {name: 'Fulano'}}};
  assert.equal(graffitiMessage(city, c, {xingamento: true, tipo: 'conduta', modelo: 'e', intensidade: 0}), 'Fulano é um ladrão');
  assert.equal(graffitiMessage(city, c, {xingamento: true, targetName: 'Fulana', genero: 'f', tipo: 'conduta', modelo: 'e', intensidade: 0}), 'Fulana é uma ladra');
});

test('large walls add curated predicates to the insult without changing the target', () => {
  const city = {random: zero};
  const c = {entity: {properties: {name: 'Fulano'}}};
  const support = {kind: 'street-graffiti', surface: 'ground', width: .86 * 7, height: .86 * 9, tileX: 0, tileY: 0, tileWidth: 7, tileHeight: 9};
  const message = graffitiContent(city, c, {xingamento: true, tipo: 'conduta', modelo: 'e', intensidade: 0, support}).message;
  assert(message.startsWith('Fulano é um ladrão'), message);
  assert(message.includes('; '), message);
  const small = graffitiContent(city, c, {xingamento: true, tipo: 'conduta', modelo: 'e', intensidade: 0}).message;
  assert(!small.includes('; '), 'single tile keeps the short insult');
});

test('hate graffiti requires a known category and a caller-supplied text', () => {
  assert.throws(() => graffitiDeOdio({message: 'texto', prejudiceType: 'inventado'}), RangeError);
  comCategoriaVazia('racismo', () => {
    assert.throws(() => graffitiDeOdio({message: '', prejudiceType: 'racismo'}), Error);
    assert.throws(() => graffitiContent({random: zero}, {}, {prejudiceType: 'racismo'}), Error);
  });
  assert.deepEqual(graffitiDeOdio({message: 'texto', prejudiceType: 'racismo'}), {
    message: 'texto',
    prejudiceType: 'racismo',
    crimeLabel: 'Discriminação racial',
  });
});

const comEntradaEscolhida = (id, opcoes = {}, valorRestante = 0) => {
  const entradas = opcoes.tipo ? XINGAMENTOS.filter(item => item.tipos.includes(opcoes.tipo)) : XINGAMENTOS;
  const indice = entradas.findIndex(item => item.id === id);
  assert(indice >= 0, id);
  let primeiro = true;
  return gerarXingamentoDetalhado({
    alvo: 'Fulano', modelo: 'e', intensidade: 0, ...opcoes,
    random: () => {
      if (!primeiro) return valorRestante;
      primeiro = false;
      return (indice + .5) / entradas.length;
    },
  });
};

test('nominal modifiers never leave fragments or repeat the final insult', () => {
  for (const item of XINGAMENTOS) {
    for (let i = 0; i < 24; i++) {
      for (const modelo of ['e', 'triplo']) {
        const resultado = comEntradaEscolhida(item.id, {intensidade: 1, modelo}, (i + .5) / 24);
        assert(!/ (?:no cu|do cu|de cu|que pariu|pra caralho)(?:$|[.!?])/u.test(resultado.texto), resultado.texto);
        assert(!/(?:bosta|merda) de (?:bosta|merda)/u.test(resultado.texto), resultado.texto);
      }
    }
  }
});

test('details explain the selected conduct instead of inventing political accusations', () => {
  const covarde = comEntradaEscolhida('covarde', {detalhe: 3});
  assert.equal(covarde.texto, 'Fulano é um covarde; se esconde quando a coisa aperta, some na hora de assumir e joga a culpa nos outros.');
  const arrogante = comEntradaEscolhida('arrogante', {modelo: 'predicado', detalhe: 3});
  assert.equal(arrogante.texto, 'Fulano se acha melhor que todo mundo; não deixa ninguém falar, só sabe dar lição nos outros e acha que tem sempre razão.');
  const porco = comEntradaEscolhida('porco', {detalhe: 3});
  assert(porco.texto.includes('deixa sujeira por onde passa'), porco.texto);
  for (const texto of [covarde.texto, arrogante.texto, porco.texto]) {
    assert(!/verba|mandato|eleição|merenda|campanha/u.test(texto), texto);
  }
});

test('coordinated insults stay in the same semantic family', () => {
  const covarde = comEntradaEscolhida('covarde', {modelo: 'triplo'});
  assert.equal(covarde.texto, 'Fulano, covarde, frango e frouxo');
  for (const id of ['comunista', 'fascista', 'neoliberal', 'reacionario']) {
    const resultado = comEntradaEscolhida(id, {modelo: 'triplo'});
    assert.equal(resultado.modelo, 'e');
    assert.equal(resultado.texto, `Fulano é um ${resultado.insulto}`);
  }
});

test('colloquial models keep fixed gender and separate follow-up sentences', () => {
  assert.equal(comEntradaEscolhida('lixo', {alvo: 'Fulana', genero: 'f', modelo: 'vocativo'}).texto, 'Fulana, seu lixo, vê se toma jeito!');
  const resultado = comEntradaEscolhida('covarde', {alvo: 'Fulana', genero: 'f', modelo: 'reacao', detalhe: 1});
  assert.equal(resultado.texto, 'Fulana, que covarde! Fulana se esconde quando a coisa aperta.');
  assert(!MODELOS_PRECONCEITO.includes('vocativo'));
  assert(!MODELOS_PRECONCEITO.includes('reacao'));
});

test('seeded conversations remain deterministic across models and detail levels', () => {
  const randomDaSeed = seed => () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const vistos = new Set();
  for (let seed = 1; seed <= 160; seed++) {
    const opcoes = {alvo: 'Ana Silva', genero: 'f', detalhe: seed % 4, intensidade: .65, limite: 220};
    const primeiro = gerarXingamentoDetalhado({...opcoes, random: randomDaSeed(Math.imul(seed, 0x9e3779b1) >>> 0)});
    const segundo = gerarXingamentoDetalhado({...opcoes, random: randomDaSeed(Math.imul(seed, 0x9e3779b1) >>> 0)});
    assert.deepEqual(primeiro, segundo);
    assert(primeiro.texto.includes('Ana Silva'), primeiro.texto);
    assert(!/undefined|null/u.test(primeiro.texto), primeiro.texto);
    assert(primeiro.texto.length <= 220, primeiro.texto);
    vistos.add(primeiro.modelo);
  }
  assert(vistos.size >= 6, [...vistos].join(', '));
});

test('short supports keep complete contextual clauses instead of clipping a detail', () => {
  const resultado = comEntradaEscolhida('covarde', {detalhe: 3, limite: 65});
  assert.equal(resultado.texto, 'Fulano é um covarde; se esconde quando a coisa aperta.');
  const curto = comEntradaEscolhida('covarde', {detalhe: 3, limite: 30});
  assert.equal(curto.texto, 'Fulano é um covarde');
});


test('metaphorical nouns retain their grammatical gender in every address model', () => {
  assert.equal(comEntradaEscolhida('marionete', {genero: 'm'}).texto, 'Fulano é uma marionete');
  assert.equal(comEntradaEscolhida('fantoche', {alvo: 'Fulana', genero: 'f'}).texto, 'Fulana é um fantoche');
  assert.equal(comEntradaEscolhida('chupim', {alvo: 'Fulana', genero: 'f', modelo: 'possessivo'}).texto, 'Fulana, seu chupim');
});

const randomDePixo = seed => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

test('graffiti register keeps grammatical wording independently of uppercase', () => {
  const opcoes = {alvo: 'Ana Silva', genero: 'f', registro: 'pixo', intensidade: 1};
  const modelos = new Set();
  for (let seed = 1; seed <= 240; seed++) {
    const inicial = Math.imul(seed, 0x9e3779b1) >>> 0;
    const resultado = gerarXingamentoDetalhado({...opcoes, random: randomDePixo(inicial)});
    const texto = resultado.texto;
    modelos.add(resultado.modelo);
    assert.equal(gerarXingamento({...opcoes, pixacao: true, random: randomDePixo(inicial)}), texto.toLocaleUpperCase('pt-BR'));
    assert.equal(gerarXingamento({...opcoes, random: randomDePixo(inicial)}), texto);
    assert(texto.includes('Ana Silva'), texto);
    assert(!/ (?:pra caralho|no cu|do cu|de cu|que pariu)(?:$|[.!?;])/u.test(texto), texto);
    assert(!/(?:bosta|merda) de (?:bosta|merda)/u.test(texto), texto);
    assert(!/undefined|null|\s{2}|[;,]\s*$/u.test(texto), texto);
    assert(texto.length <= 180, texto);
  }
  assert.deepEqual(modelos, new Set(MODELOS));
});

test('every general insult is reachable in graffiti with both genders and explicit types', () => {
  const vistos = new Set();
  for (const item of XINGAMENTOS) {
    for (const genero of ['m', 'f']) {
      for (const tipo of [null, ...item.tipos]) {
        const resultado = comEntradaEscolhida(item.id, {registro: 'pixo', genero, tipo});
        const insulto = genero === 'f' ? item.f : item.m;
        const artigo = (item.generoFixo || genero) === 'f' ? 'uma' : 'um';
        assert.equal(resultado.insulto, insulto, `${item.id} / ${tipo}`);
        assert.equal(resultado.texto, `Fulano é ${artigo} ${insulto}`, item.id);
        vistos.add(item.id);
      }
    }
  }
  assert.equal(vistos.size, XINGAMENTOS.length);
});

test('restored graffiti words work in all models without fabricated explanations', () => {
  for (const item of XINGAMENTOS) {
    for (const modelo of MODELOS) {
      const resultado = comEntradaEscolhida(item.id, {registro: 'pixo', modelo, detalhe: 3, intensidade: 1});
      assert(resultado.texto.includes('Fulano'), `${item.id}: ${resultado.texto}`);
      assert(!/undefined|null/u.test(resultado.texto), `${item.id}: ${resultado.texto}`);
      assert(resultado.texto.length <= 180, resultado.texto);
    }
  }
  for (const id of ['comunista', 'fascista', 'neoliberal', 'reacionario', 'burocrata', 'tecnocrata', 'corno', 'broxa', 'punheteiro']) {
    const resultado = comEntradaEscolhida(id, {registro: 'pixo', modelo: 'predicado', detalhe: 3});
    assert.equal(resultado.texto, `Fulano: ${resultado.insulto}`);
  }
  assert.equal(comEntradaEscolhida('ladrao', {registro: 'pixo', intensidade: 1}).texto, 'Fulano é um ladrão do caralho');
});

test('graffiti corruption vocabulary and follow-ups describe the same accusation', () => {
  const vistos = new Set(), modelos = new Set(), textos = new Set();
  for (let seed = 1; seed <= 800; seed++) {
    const resultado = gerarXingamentoDetalhado({
      alvo: 'Fulano', registro: 'pixo', contexto: 'corrupcao', detalhe: 1,
      random: randomDePixo(Math.imul(seed, 0x9e3779b1) >>> 0),
    });
    if (resultado.modelo === 'interrogacao') assert(!/[;!]/u.test(resultado.texto), resultado.texto);
    else assert(/dinheiro do povo|enche o bolso|dinheiro público/u.test(resultado.texto), resultado.texto);
    assert(!/eleição|confusão|sujeira|covarde|preguiçoso|comunista|fascista|assassino|pistoleiro|contrabandista|chantagista/u.test(resultado.texto), resultado.texto);
    vistos.add(resultado.insulto); modelos.add(resultado.modelo); textos.add(resultado.texto);
  }
  assert(vistos.size >= 24, [...vistos].join(', '));
  for (const insulto of ['vigarista', 'fantoche', 'oportunista', 'embusteiro', 'explorador']) assert(vistos.has(insulto), insulto);
  assert(modelos.size >= 5, [...modelos].join(', '));
  assert(textos.size >= 120, textos.size);
});

test('generic graffiti dishonesty never implies misuse of public money', () => {
  const esperados = new Set(['ladrão', 'corrupto', 'desonesto', 'trambiqueiro']);
  const vistos = new Set();
  for (let indice = 0; indice < 400; indice++) {
    let primeiro = true;
    const resultado = gerarXingamentoDetalhado({
      alvo: 'Dono do prédio', registro: 'pixo', modelo: 'e', detalhe: 3, intensidade: 0,
      random: () => { if (!primeiro) return 0; primeiro = false; return (indice + .5) / 400; },
    });
    if (!esperados.has(resultado.insulto)) continue;
    vistos.add(resultado.insulto);
    assert(resultado.texto.includes('; '), resultado.texto);
    assert(!/dinheiro público|dinheiro do povo|enche o bolso|abandona o bairro/u.test(resultado.texto), resultado.texto);
    assert(/passa os outros para trás|engana quem confia|levar vantagem/u.test(resultado.texto), resultado.texto);
  }
  assert.deepEqual(vistos, esperados);
});

test('graffiti hostility does not invent crimes or political positions', () => {
  const palavras = new Set();
  for (let seed = 1; seed <= 800; seed++) {
    const resultado = gerarXingamentoDetalhado({
      alvo: 'Ana', genero: 'f', registro: 'pixo', contexto: 'hostilidade', detalhe: 1,
      random: randomDePixo(Math.imul(seed, 0x85ebca6b) >>> 0),
    });
    assert(!/ladr|corrupt|dinheiro público|dinheiro do povo|milician|assassin|criminos|vigarist|eleição|comunista|fascista/u.test(resultado.texto), resultado.texto);
    palavras.add(resultado.insulto);
    if (['lixo', 'verme', 'filha da puta'].includes(resultado.insulto)) {
      assert.equal(resultado.intensificador, null, resultado.texto);
      assert(!/lixo e|verme e|escória e/u.test(resultado.texto), resultado.texto);
    }
  }
  assert(palavras.size >= 85, [...palavras].join(', '));
});

test('graffiti explicit models preserve gender and interrogative uncertainty', () => {
  assert.equal(gerarXingamento({
    alvo: 'Ana', genero: 'f', registro: 'pixo', contexto: 'corrupcao', modelo: 'e', intensidade: 0, random: zero,
  }), 'Ana é uma ladra');
  const rumor = gerarXingamento({
    alvo: 'Ana', genero: 'f', registro: 'pixo', contexto: 'corrupcao', modelo: 'interrogacao', detalhe: 3, intensidade: 0, random: zero,
  });
  assert.equal(rumor, 'Ana, ladra?');
  for (const modelo of MODELOS) {
    const resultado = gerarXingamentoDetalhado({
      alvo: 'Ana', genero: 'f', registro: 'pixo', contexto: 'corrupcao', modelo, intensidade: 0, random: zero,
    });
    assert.equal(resultado.modelo, modelo);
    assert(resultado.texto.includes('Ana'), resultado.texto);
    assert(!/ladrão|corrupto|desonesto|trambiqueiro/u.test(resultado.texto), resultado.texto);
  }
});

test('graffiti register rejects unknown context and honors explicit repertoire filters', () => {
  assert.throws(() => gerarXingamento({registro: 'outro'}), /registro de xingamento desconhecido/u);
  assert.throws(() => gerarXingamento({registro: 'pixo', contexto: 'outro'}), /contexto de xingamento desconhecido/u);
  assert.throws(() => gerarXingamento({registro: 'pixo', contexto: 'corrupcao', tipo: 'covardia'}), /sem entradas no contexto/u);
  for (const tipo of new Set(XINGAMENTOS.flatMap(item => item.tipos))) {
    const resultado = gerarXingamentoDetalhado({registro: 'pixo', tipo, modelo: 'e', intensidade: 0, random: zero});
    assert(XINGAMENTOS.some(item => item.tipos.includes(tipo) && item.m === resultado.insulto), `${tipo}: ${resultado.texto}`);
  }
  const legado = gerarXingamento({alvo: 'Fulano', registro: 'conversa', pixacao: true, tipo: 'conduta', modelo: 'e', intensidade: 1, random: zero});
  assert.equal(legado, 'FULANO É UM LADRÃO DO CARALHO');
});
