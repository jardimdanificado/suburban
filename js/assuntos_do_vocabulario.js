import {CENAS} from './gerador_textos.js';

const bancos = new Map();
const minusculaInicial = texto => texto.charAt(0).toLocaleLowerCase('pt-BR') + texto.slice(1);

// Reuse the nominal phrases of the shared vocabulary, without turning a
// generated scene into a claim about something that happened in the city.
// Build lazily: vocabulario.js and the text engine import one another.
export function assuntosDoVocabulario(temas) {
  const chaves = Array.isArray(temas) ? temas : [temas];
  const chave = chaves.join('|');
  if (bancos.has(chave)) return bancos.get(chave);
  const assuntos = new Map();
  const incluir = (texto, acao = null) => {
    if (typeof texto !== 'string' || !/^(?:o|a|os|as|um|uma|uns|umas) /iu.test(texto)) return;
    const assunto = minusculaInicial(texto.trim());
    if (!assunto || assunto.length > 150 || /eletric|elétric/iu.test(assunto)) return;
    let item = assuntos.get(assunto);
    if (!item) assuntos.set(assunto, item = {assunto, acoes: []});
    if (acao && !item.acoes.includes(acao)) item.acoes.push(acao);
  };
  for (const tema of chaves) for (const cena of CENAS[tema] || []) {
    incluir(cena.s);
    if (cena.o?.d && cena.o?.n) {
      const objeto = `${cena.o.d} ${cena.o.n}`;
      // Only concrete action frames supply actions. Generic lexical scenes
      // still contribute subjects and objects as discussion topics.
      const acao = cena.contexto && !cena.lexical && typeof cena.v === 'string'
        ? `${cena.v} ${objeto}${cena.c ? ` ${cena.c}` : ''}` : null;
      incluir(objeto, acao && !/eletric|elétric/iu.test(acao) ? acao : null);
    }
  }
  const lista = [...assuntos.values()].map(item => Object.freeze({...item, acoes: Object.freeze(item.acoes)}));
  bancos.set(chave, Object.freeze(lista));
  return bancos.get(chave);
}
