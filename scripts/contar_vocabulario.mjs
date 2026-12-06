// Conta o vocabulário realmente disponível para o gerador de textos.
//
// Uso: node scripts/contar_vocabulario.mjs
//
// Os totais do banco contam apenas palavras presentes nas cenas alcançáveis.
// As formas verbais incluem as conjugações que o motor pode produzir; o léxico
// de sinônimos é informado à parte e não infla o vocabulário disponível.
import { CENAS } from '../js/gerador_textos.js';
import { SUBSTANTIVOS, VERBOS_TRANSITIVOS } from '../js/lexico_sinonimos.js';
import { conjugarVerbo } from '../js/vocabulario.js';

const minuscula = palavra => palavra.toLocaleLowerCase('pt-BR');
const nucleo = frase => minuscula(frase.split(' ')[0]);

const cenas = Object.values(CENAS).flat();
const sujeitos = new Set();
const objetos = new Set();
const verbosDeCena = new Set();
const substantivosDeCena = new Set();
const palavrasDeCena = new Set();
const contextos = new Set();

for (const cena of cenas) {
  const sujeito = cena.s.replace(/^(?:A|O|As|Os|Um|Uma|Uns|Umas)\s+/u, '');
  if (sujeito) {
    sujeitos.add(sujeito);
    substantivosDeCena.add(nucleo(sujeito));
  }
  verbosDeCena.add(cena.v);
  if (cena.contexto) contextos.add(cena.contexto);
  if (cena.o) {
    objetos.add(cena.o.n);
    substantivosDeCena.add(nucleo(cena.o.n));
  }
  for (const texto of [cena.s, cena.v, cena.o?.d ?? '', cena.o?.n ?? '', cena.c]) {
    for (const palavra of texto.match(/[\p{L}-]+/gu) ?? []) {
      palavrasDeCena.add(minuscula(palavra));
    }
  }
}

const variantesSubstantivo = Object.values(SUBSTANTIVOS).flat();
const variantesVerbo = Object.values(VERBOS_TRANSITIVOS).flat();

const formasVerbo = new Set([...verbosDeCena]);
for (const verbo of verbosDeCena) {
  if (verbo.includes(' ')) continue;
  for (const tempo of ['presente', 'pretérito-perfeito', 'pretérito-imperfeito', 'futuro', 'condicional', 'subjuntivo-presente']) {
    for (const pessoa of [3, 6]) {
      const forma = conjugarVerbo(verbo, { tempo, pessoa });
      if (forma) formasVerbo.add(forma);
    }
  }
  for (const tempo of ['gerundio', 'participio']) {
    const forma = conjugarVerbo(verbo, { tempo, pessoa: 3 });
    if (forma) formasVerbo.add(forma);
  }
}

console.log(`cenas ${cenas.length} | contextos ${contextos.size}`);
console.log(`sujeitos ${sujeitos.size} | objetos ${objetos.size} | verbos de cena ${verbosDeCena.size}`);
console.log(`palavras distintas nas cenas ${palavrasDeCena.size}`);
console.log(`núcleos de sujeito e objeto ${substantivosDeCena.size} formas presentes`);
console.log(`verbos disponíveis ${verbosDeCena.size} lemas, ${formasVerbo.size} formas`);
console.log(`catálogo de sinônimos (separado do banco): substantivos ${Object.keys(SUBSTANTIVOS).length} chaves, ${variantesSubstantivo.length} variantes`);
console.log(`catálogo de sinônimos (separado do banco): verbos ${Object.keys(VERBOS_TRANSITIVOS).length} chaves, ${variantesVerbo.length} variantes`);
