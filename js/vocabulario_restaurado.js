// Os recursos lexicais são fontes de palavras do jogo, inclusive quando o
// dicionário original omite uma flexão comum. Integrá-los evita cortar de novo
// variantes legítimas só porque ainda não constavam da lista principal.
import {SUBSTANTIVOS, VERBOS_TRANSITIVOS} from './lexico_sinonimos.js';
import {PALAVRAS_FREQUENTES, VERBOS_FREQUENTES} from './vocabulario_frequente.js';

export function integrarLexicoRestaurado(palavras) {
  const existentes = new Set(palavras);
  const incluir = texto => {
    for (const palavra of texto.match(/\p{L}+(?:[-']\p{L}+)*/gu) || []) {
      if (!existentes.has(palavra)) {
        palavras.push(palavra);
        existentes.add(palavra);
      }
    }
  };
  for (const palavra of PALAVRAS_FREQUENTES) incluir(palavra);
  for (const [chave, variantes] of Object.entries(SUBSTANTIVOS)) {
    incluir(chave);
    for (const variante of variantes) incluir(variante);
  }
  const verbos = new Set([...VERBOS_FREQUENTES, ...Object.keys(VERBOS_TRANSITIVOS),
    ...Object.values(VERBOS_TRANSITIVOS).flat()]);
  for (const verbo of verbos) incluir(verbo);
  // Forma explícita usada no enquadramento das falas de campanha. Conjugações
  // inferidas não viram entradas: o conjugador não é um corretor ortográfico.
  incluir('levando');
}
