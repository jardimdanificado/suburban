import {assuntosDoVocabulario} from './assuntos_do_vocabulario.js';

const FRENTES = [
  {
    perguntas: ['qual é a principal prioridade', 'que necessidade deve vir primeiro', 'como pretende definir as prioridades', 'que problema precisa de atenção inicial'],
    recortes: ['na sua proposta', 'no programa apresentado', 'na atuação municipal', 'na agenda da prefeitura'],
    sujeitos: ['A definição das prioridades', 'A escolha das primeiras medidas', 'A organização da agenda'],
    verbos: ['deve considerar', 'precisa levar em conta', 'deve ter como referência'],
    complementos: ['as necessidades dos moradores', 'o alcance das ações', 'as atribuições do município', 'as condições de execução'],
  },
  {
    perguntas: ['como pretende executar sua proposta', 'que etapas pretende seguir', 'como vai transformar a proposta em ações', 'como pretende coordenar a execução'],
    recortes: ['com as equipes municipais', 'dentro das atribuições da prefeitura', 'junto aos serviços públicos', 'com acompanhamento dos moradores'],
    sujeitos: ['A execução', 'O andamento do plano', 'A organização das etapas'],
    verbos: ['deve respeitar', 'precisa levar em conta', 'deve considerar'],
    complementos: ['as atribuições municipais', 'a capacidade das equipes', 'as regras dos serviços públicos', 'as condições de cada ação'],
  },
  {
    perguntas: ['como pretende medir os resultados', 'que indicadores pretende acompanhar', 'como pretende comparar as metas e os resultados', 'como os moradores poderão acompanhar o andamento'],
    recortes: ['ao longo da execução', 'de forma pública', 'durante a gestão', 'com transparência'],
    sujeitos: ['A avaliação', 'O acompanhamento das ações', 'A prestação de contas'],
    verbos: ['deve permitir', 'precisa assegurar', 'deve facilitar'],
    complementos: ['a comparação entre metas e resultados', 'a consulta aos resultados', 'a conferência dos indicadores', 'a cobrança pelos moradores'],
  },
  {
    perguntas: ['como pretende calcular os custos', 'como pretende identificar as fontes de recursos', 'como vai apresentar as despesas previstas', 'como pretende avaliar a viabilidade financeira'],
    recortes: ['da proposta', 'das medidas defendidas', 'do plano apresentado', 'das ações propostas'],
    sujeitos: ['O planejamento financeiro', 'A apresentação do plano', 'O detalhamento da proposta'],
    verbos: ['precisa explicitar', 'deve tornar claros', 'deve apresentar de forma pública'],
    complementos: ['os custos previstos', 'os recursos necessários', 'os limites do orçamento', 'os meios de financiamento'],
  },
];

function escolher(items, random) {
  const roll = Number(random());
  const index = Number.isFinite(roll) ? Math.max(0, Math.min(items.length - 1, Math.floor(roll * items.length))) : 0;
  return items[index];
}

function temasDaCampanha(tema) {
  const chave = tema.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
  const pares = [
    [/empreg|renda|trabalh/u, 'trabalho'], [/habita|aluguel|moradia/u, 'moradia'],
    [/impost|receita|negocio|mercado|econom/u, 'economia'], [/saude/u, 'saude'],
    [/alimenta|comida/u, 'alimentacao'], [/ruas|transporte|ilumina|mobilidade/u, 'mobilidade'],
    [/educa|cultura/u, 'educacao_cultura'], [/seguran|liberdade|justica/u, 'seguranca_justica'],
    [/cannabis|coca|tabaco|alcool|cafe|substancia/u, 'substancias'],
    [/ambiente|natureza/u, 'meio_ambiente'], [/familia/u, 'familia'],
    [/esport|lazer/u, 'esportes_lazer'],
  ];
  const temas = pares.filter(([padrao]) => padrao.test(chave)).map(([, tema]) => tema);
  return temas.length ? temas : ['politica'];
}

function sorteioPrivado(valor) {
  let estado = (Math.floor((Number.isFinite(valor) ? valor : 0) * 4294967296) ^ 0x9e3779b9) >>> 0;
  return () => ((estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Compose a question and its framing without replacing the candidate's real proposal. */
export function gerarFalaCampanha({tema, proposta, random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  if (typeof tema !== 'string' || !tema.trim()) throw new TypeError('tema precisa ser um texto');
  if (typeof proposta !== 'string' || !proposta.trim()) throw new TypeError('proposta precisa ser um texto');
  const assunto = tema.trim(), plano = proposta.trim(), frente = escolher(FRENTES, random);
  // Reuse an existing draw to give the broader lexical selection its own
  // stream; dialogue variation must not change campaign simulation draws.
  const valorAbertura = Number(random()), lexicalRandom = sorteioPrivado(valorAbertura);
  const abertura = escolher([`Sobre ${assunto}`, `No debate sobre ${assunto}`, `Pensando em ${assunto}`, `Quanto ao tema “${assunto}”`], () => valorAbertura);
  const itens = assuntosDoVocabulario(temasDaCampanha(assunto));
  const recorte = itens.length ? escolher(itens, lexicalRandom).assunto : null;
  const ampliar = recorte && lexicalRandom() < .8;
  const question = `${abertura}, ${escolher(frente.perguntas, random)} ${escolher(frente.recortes, random)}${ampliar ? `, levando em conta ${recorte}` : ''}?`;
  const criterio = `${escolher(frente.sujeitos, random)} ${escolher(frente.verbos, random)} ${escolher(frente.complementos, random)}.${ampliar ? ` A discussão sobre ${recorte} também precisa fazer parte do debate.` : ''}`;
  const apresentacao = escolher(['Minha proposta', 'O compromisso que defendo', 'A orientação que proponho', 'O plano que apresento'], random);
  const compromisso = `${apresentacao}: ${plano}${/[.!?]$/u.test(plano) ? '' : '.'}`;
  return {question, answer: escolher([`${compromisso} ${criterio}`, `${criterio} ${compromisso}`], random)};
}
