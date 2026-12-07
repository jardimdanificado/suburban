// Imagens e assuntos nominais vindos do catálogo inteiro, sem top-N ou lista
// fechada de palavras. Os radicais delimitam assuntos, não repertórios: uma
// entrada nova do dicionário participa automaticamente da seleção.
import {vocabulario, classificarPalavraCompleta, converterParaSingular} from './vocabulario.js';
import {GENEROS_FREQUENTES} from './generos_frequentes.js';

const RADICAIS = {
  politica: /^(?:(?:anti|neo|ultra|pos|pre)?(?:politic|govern|prefeit|vereador|eleitor|eleic|partid|campanh|debat|democra|republic|impost|tribut|legisl|soberan|liberdad|autoridad|corrup|cidadan|protest|sindicat|social|comun|capital|liberal|conservador|marx|anarqu|fasc|monarqu|federal|libert|proletar|ideolog|nacional))/u,
  cidade: /^(?:cidade|bairro|rua|avenida|praca|calcad|estrad|infraestrutur|obra|municip|urban|rural|comunidad|vizinh)/u,
  trabalho: /^(?:trabalh|empreg|salari|renda|profiss|oficio|ocupac|carreir|operari|patrao|funcionari|sindicat|aposent|produc|empresa)/u,
  economia: /^(?:econom|comerci|negoci|mercad|preco|dinheir|moed|inflac|banc|credit|financ|impost|tribut|capital|lucr|divid|invest|orcament|empresa)/u,
  moradia: /^(?:morad|habitac|alug|imovel|imovei|residenc|casa$|casario|casebr|teto$|construc|inquilin|proprietari)/u,
  familia: /^(?:famili|parent|filh|mae$|pai$|casal|casament|nasc|crianc|irmao|irma$|avo$|amizad|romanc|relacion)/u,
  alimentacao: /^(?:alimenta|comida|comest|cozinh|almoc|jantar|pao$|arroz|feijao|frut|verdur|legum|carn|leit|queij|fome|colheit|plant|agricultur|fazend|lavour|trigo(?:$|-)|milh|mandioc|cafe|cervej|vinh|bebid)/u,
  saude: /^(?:saude|medic|hospital|clinic|doenc|tratament|remedi|farmac|enferm|higien|nutri|vacin|terap|sintom)/u,
  mobilidade: /^(?:transport|transit|rua|estrad|biciclet|veicul|carr(?:o|uagem|oc|ec)|caminh|entreg|mobilidad|roda|calcad|ponte)/u,
  educacao_cultura: /^(?:educa|escola(?:$|-|r)|ensin|professor|alun[oa](?:$|-)|estud|livr|leitur|leitor|bibli|cultur|music|art(?:e(?:$|san)|ist)|teatr|pint|escult|poe(?:s|t)|jornal|imprens|publicac|cien|orquestr|dramatur|coreograf|versific|gravur|xilograv|aquarel|ceramic|fotograf|desenh|cinem|sinfoni|sonat|melodi)/u,
  seguranca_justica: /^(?:seguranc|policia|crime|justic|prisao|julg|tribunal|direit|liberdad|violenc|guarda$|defes|fiscalizac|investigac)/u,
  meio_ambiente: /^(?:ambient|ecolog|naturez|florest|arvor|plant|animal|biodivers|climat|agua|rio$|mar$|ocean|lixo|reciclag|residu|saneament|poluic|conservac|agroecolog)/u,
  substancias: /^(?:alcool|cervej|vinh|tequil|tabac|nicotin|cannabi|canham|maconh|cocain|coca$|refinament|drog|bebid|cafein|fumo|fumav)/u,
  moda: /^(?:moda$|roup|vestuari|tecid|costur|camis|calca$|calcad|vestid|sapat|bota$|chapeu|luva(?:$|-|ria)|confecc|estil)/u,
  esportes_lazer: /^(?:(?:esport|desport)(?:e|ista|iv|ism)|jogo$|lazer|descans|praia|ferias|brinc(?:ad|alh|anc|ao)|recreac|passei|danc|futebol|natac|nadador|biciclet)/u,
  cotidiano: /^(?:cotidian|rotin|vizinh|convers|notici|famili|amizad|passei)/u,
};

const normalizar = value => value.normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
const FORA_DO_JOGO = /eletric|eletro|voltagem|voltimet|amperimet|semafor|fiacao|tomada$|onibus|ferrovi|geladeir|(?:^|-)radio(?:$|-)|televis|computador|computac|telefon/u;
let indice = null;
const selecoes = new Map();

function construirIndice() {
  const grupos = Object.fromEntries(Object.keys(RADICAIS).map(tema => [tema, new Map()]));
  for (const palavra of vocabulario.palavras) {
    if (!/^[\p{Ll}]{3,24}(?:[-'][\p{Ll}]+)*$/u.test(palavra)
      || converterParaSingular(palavra.split('-')[0]) !== palavra.split('-')[0]) continue;
    const chave = normalizar(palavra);
    if (FORA_DO_JOGO.test(chave)) continue;
    const temas = Object.keys(RADICAIS).filter(tema => RADICAIS[tema].test(chave));
    if (!temas.length) continue;
    const info = classificarPalavraCompleta(palavra);
    if (!info.classes.some(classe => classe === 'substantivo' || classe === 'substantivo provável')
      || info.classes.includes('verbo') || info.classes.includes('particípio')) continue;
    const genero = GENEROS_FREQUENTES[palavra]
      || (info.genero === 'feminino' ? 'f' : info.genero === 'masculino' ? 'm' : null);
    const item = Object.freeze({texto: palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1), genero, temas: Object.freeze(temas)});
    for (const tema of temas) grupos[tema].set(palavra, item);
  }
  return Object.fromEntries(Object.entries(grupos).map(([tema, itens]) => [tema, Object.freeze([...itens.values()])]));
}

// Preguiçoso: vocabulario.js importa os geradores durante sua inicialização.
// O índice é compartilhado entre arte e slogans e só lê o catálogo uma vez.
export function imagensDoCatalogo(temas = Object.keys(RADICAIS)) {
  indice ||= construirIndice();
  const chaves = Array.isArray(temas) ? temas : [temas];
  const chave = chaves.join('|');
  if (!selecoes.has(chave)) selecoes.set(chave, Object.freeze([...new Map(chaves.flatMap(tema => indice[tema] || []).map(item => [item.texto, item])).values()]));
  return selecoes.get(chave);
}
