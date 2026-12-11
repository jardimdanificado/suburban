// Slogans são realizados a partir de objetivos, ações e meios compatíveis.
// Os dados guardam sintagmas e flexões; nenhuma entrada é um slogan completo.
import {imagensDoCatalogo} from './lexico_titulos.js';
const objetivo = (nome, genero, qualidades) => ({nome, genero, qualidades});
const acao = (verbo, preposicao = '') => ({verbo, preposicao});
const qualidade = (masculino, feminino = masculino) => ({m: masculino, f: feminino});
const justo = qualidade('justo', 'justa');
const digno = qualidade('digno', 'digna');
const seguro = qualidade('seguro', 'segura');
const acessivel = qualidade('acessível');
const humano = qualidade('humano', 'humana');
const publico = qualidade('público', 'pública');
const valorizado = qualidade('valorizado', 'valorizada');
const responsavel = qualidade('responsável');
const participativo = qualidade('participativo', 'participativa');
const transparente = qualidade('transparente');
const vivo = qualidade('vivo', 'viva');

const CONTEXTOS = {
  politica: {
    objetivos: [objetivo('gestão', 'f', [participativo, transparente, responsavel]), objetivo('governo', 'm', [participativo, transparente, responsavel]), objetivo('orçamento', 'm', [justo, transparente, responsavel])],
    acoes: [acao('defender'), acao('exigir'), acao('trabalhar', 'por')],
    meios: ['diálogo', 'fiscalização', 'prestação de contas', 'decisão coletiva'],
    destinatarios: ['quem vive aqui', 'toda a cidade', 'cada comunidade'],
  },
  cidade: {
    objetivos: [objetivo('bairro', 'm', [seguro, qualidade('acolhedor', 'acolhedora'), acessivel]), objetivo('praça', 'f', [vivo, qualidade('preservado', 'preservada'), acessivel]), objetivo('rua', 'f', [seguro, qualidade('limpo', 'limpa'), acessivel])],
    acoes: [acao('defender'), acao('cuidar', 'de'), acao('trabalhar', 'por')],
    meios: ['manutenção constante', 'planejamento', 'participação dos moradores', 'trabalho em conjunto'],
    destinatarios: ['quem vive aqui', 'todos os moradores', 'cada família'],
  },
  trabalho: {
    objetivos: [objetivo('trabalho', 'm', [digno, seguro, justo]), objetivo('emprego', 'm', [digno, seguro, qualidade('estável')]), objetivo('salário', 'm', [justo, digno, qualidade('decente')])],
    acoes: [acao('defender'), acao('garantir'), acao('lutar', 'por')],
    meios: ['qualificação', 'organização dos trabalhadores', 'diálogo', 'respeito a quem produz'],
    destinatarios: ['quem trabalha', 'cada trabalhador', 'as famílias do bairro'],
  },
  economia: {
    objetivos: [objetivo('comércio', 'm', [justo, qualidade('local'), responsavel]), objetivo('crédito', 'm', [justo, acessivel, responsavel]), objetivo('mercado', 'm', [justo, qualidade('local'), acessivel])],
    acoes: [acao('defender'), acao('fortalecer'), acao('trabalhar', 'por')],
    meios: ['planejamento', 'cooperação', 'incentivo à produção local', 'circulação de renda'],
    destinatarios: ['quem produz', 'quem empreende', 'toda a comunidade'],
  },
  moradia: {
    objetivos: [objetivo('moradia', 'f', [digno, seguro, acessivel]), objetivo('habitação', 'f', [digno, seguro, acessivel]), objetivo('casa', 'f', [digno, seguro, acessivel])],
    acoes: [acao('defender'), acao('garantir'), acao('lutar', 'por')],
    meios: ['planejamento urbano', 'regularização', 'construção responsável', 'participação dos moradores'],
    destinatarios: ['quem precisa', 'cada família', 'quem vive aqui'],
  },
  familia: {
    objetivos: [objetivo('infância', 'f', [seguro, valorizado, digno]), objetivo('convivência', 'f', [humano, seguro, digno]), objetivo('acolhimento', 'm', [humano, digno, responsavel])],
    acoes: [acao('defender'), acao('apoiar'), acao('trabalhar', 'por')],
    meios: ['escuta', 'apoio às famílias', 'respeito entre gerações', 'solidariedade'],
    destinatarios: ['cada família', 'quem vive aqui', 'quem precisa de apoio'],
  },
  alimentacao: {
    objetivos: [objetivo('alimentação', 'f', [digno, acessivel, qualidade('saudável')]), objetivo('comida', 'f', [acessivel, qualidade('saudável'), qualidade('fresco', 'fresca')]), objetivo('abastecimento', 'm', [acessivel, responsavel, qualidade('regular')])],
    acoes: [acao('defender'), acao('garantir'), acao('trabalhar', 'por')],
    meios: ['produção local', 'apoio a quem planta', 'combate ao desperdício', 'abastecimento regular'],
    destinatarios: ['cada família', 'todos os moradores', 'quem precisa'],
  },
  saude: {
    objetivos: [objetivo('saúde', 'f', [publico, acessivel, qualidade('integral')]), objetivo('atendimento', 'm', [humano, digno, acessivel]), objetivo('cuidado', 'm', [humano, responsavel, acessivel])],
    acoes: [acao('defender'), acao('garantir'), acao('trabalhar', 'por')],
    meios: ['prevenção', 'escuta', 'equipes preparadas', 'planejamento'],
    destinatarios: ['quem precisa', 'toda a população', 'cada família'],
  },
  mobilidade: {
    objetivos: [objetivo('caminho', 'm', [seguro, acessivel, qualidade('bem sinalizado', 'bem sinalizada')]), objetivo('calçada', 'f', [seguro, acessivel, qualidade('bem conservado', 'bem conservada')]), objetivo('travessia', 'f', [seguro, acessivel, qualidade('bem sinalizado', 'bem sinalizada')])],
    acoes: [acao('defender'), acao('garantir'), acao('cuidar', 'de')],
    meios: ['planejamento urbano', 'manutenção constante', 'atenção a quem caminha', 'respeito aos pedestres'],
    destinatarios: ['quem circula pela cidade', 'cada morador', 'todas as idades'],
  },
  educacao_cultura: {
    objetivos: [objetivo('cultura', 'f', [vivo, acessivel, valorizado]), objetivo('arte', 'f', [vivo, publico, valorizado]), objetivo('leitura', 'f', [acessivel, valorizado, qualidade('compartilhado', 'compartilhada')])],
    acoes: [acao('defender'), acao('apoiar'), acao('promover')],
    meios: ['apoio aos artistas', 'bibliotecas abertas', 'encontros no bairro', 'troca de conhecimentos'],
    destinatarios: ['todas as gerações', 'cada comunidade', 'quem vive aqui'],
  },
  seguranca_justica: {
    objetivos: [objetivo('justiça', 'f', [acessivel, humano, responsavel]), objetivo('segurança', 'f', [publico, responsavel, humano]), objetivo('proteção', 'f', [digno, responsavel, acessivel])],
    acoes: [acao('defender'), acao('garantir'), acao('trabalhar', 'por')],
    meios: ['respeito aos direitos', 'prevenção', 'escuta da comunidade', 'diálogo'],
    destinatarios: ['cada morador', 'toda a população', 'quem precisa'],
  },
  meio_ambiente: {
    objetivos: [objetivo('rio', 'm', [vivo, qualidade('preservado', 'preservada'), qualidade('limpo', 'limpa')]), objetivo('água', 'f', [qualidade('limpo', 'limpa'), qualidade('preservado', 'preservada'), qualidade('protegido', 'protegida')]), objetivo('natureza', 'f', [vivo, qualidade('preservado', 'preservada'), qualidade('protegido', 'protegida')])],
    acoes: [acao('defender'), acao('proteger'), acao('cuidar', 'de')],
    meios: ['preservação', 'saneamento', 'responsabilidade coletiva', 'ações no bairro'],
    destinatarios: ['as próximas gerações', 'toda a comunidade', 'quem vive aqui'],
  },
  substancias: {
    objetivos: [objetivo('acolhimento', 'm', [humano, digno, acessivel]), objetivo('orientação', 'f', [responsavel, acessivel, humano]), objetivo('tratamento', 'm', [humano, digno, acessivel])],
    acoes: [acao('defender'), acao('garantir'), acao('promover')],
    meios: ['escuta', 'apoio às famílias', 'informação', 'respeito às pessoas'],
    destinatarios: ['quem precisa', 'cada família', 'toda a comunidade'],
  },
  moda: {
    objetivos: [objetivo('costura', 'f', [valorizado, qualidade('local'), qualidade('artesanal')]), objetivo('moda', 'f', [acessivel, responsavel, qualidade('local')]), objetivo('produção de roupas', 'f', [responsavel, valorizado, qualidade('local')])],
    acoes: [acao('defender'), acao('apoiar'), acao('fortalecer')],
    meios: ['apoio às oficinas', 'qualificação', 'incentivo ao talento do bairro', 'cooperação'],
    destinatarios: ['quem trabalha', 'nossa comunidade', 'quem produz aqui'],
  },
  esportes_lazer: {
    objetivos: [objetivo('esporte', 'm', [acessivel, valorizado, seguro]), objetivo('lazer', 'm', [acessivel, seguro, valorizado]), objetivo('recreação', 'f', [seguro, acessivel, valorizado])],
    acoes: [acao('defender'), acao('promover'), acao('garantir')],
    meios: ['espaços bem cuidados', 'participação da comunidade', 'encontros no bairro', 'apoio às equipes'],
    destinatarios: ['todas as idades', 'cada família', 'todos os moradores'],
  },
  cotidiano: {
    objetivos: [objetivo('convivência', 'f', [seguro, humano, digno]), objetivo('vizinhança', 'f', [participativo, vivo, qualidade('solidário', 'solidária')]), objetivo('vida em comunidade', 'f', [digno, seguro, participativo])],
    acoes: [acao('defender'), acao('apoiar'), acao('trabalhar', 'por')],
    meios: ['solidariedade', 'diálogo', 'participação dos moradores', 'respeito às diferenças'],
    destinatarios: ['quem vive aqui', 'cada família', 'todas as gerações'],
  },
};

const normalizar = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLocaleLowerCase('pt-BR').trim();
const ALIASES = {arte: 'educacao_cultura', cultura: 'educacao_cultura', educacao: 'educacao_cultura', natureza: 'meio_ambiente', ambiente: 'meio_ambiente', esporte: 'esportes_lazer', lazer: 'esportes_lazer', justica: 'seguranca_justica', seguranca: 'seguranca_justica', transporte: 'mobilidade'};
const TEMAS = Object.keys(CONTEXTOS);
const capitalizar = value => value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1);

// O programa informa a pauta, sem converter uma meta em realização. Métricas
// compartilhadas por instrumentos diferentes mantêm um compromisso amplo;
// o título original pode preservar a proposta concreta em outra composição.
const PAUTAS = [
  [['housed'], 'moradia', 'acesso à moradia', 'ampliar o acesso à moradia'],
  [['publicHomes'], 'moradia', 'moradia pública', 'ampliar a moradia pública'],
  [['rentVouchers'], 'moradia', 'apoio ao aluguel', 'ampliar o apoio ao aluguel'],
  [['employed'], 'trabalho', 'trabalho e renda', 'ampliar as oportunidades de trabalho'],
  [['wage'], 'trabalho', 'valorização do trabalho', 'valorizar o trabalho'],
  [['publicJobs'], 'trabalho', 'trabalho no serviço público', 'ampliar o trabalho no serviço público'],
  [['smallFirms', 'developmentStartups'], 'economia', 'negócios locais', 'apoiar os negócios locais'],
  [['stateFirms', 'stateEquityLoans'], 'economia', 'empresas públicas', 'fortalecer as empresas públicas'],
  [['marketRecoveries'], 'economia', 'recuperação dos mercados', 'apoiar a recuperação dos mercados'],
  [['companyProductivity'], 'economia', 'produção e trabalho', 'fortalecer a produção e o trabalho'],
  [['treasuryHealth', 'operatingHealth'], 'politica', 'contas públicas', 'cuidar das contas públicas'],
  [['serviceHealth'], 'politica', 'continuidade dos serviços', 'manter os serviços essenciais'],
  [['tax'], 'economia', 'imposto sobre salários', 'rever o imposto sobre salários'],
  [['inflation'], 'economia', 'estabilidade dos preços', 'conter a inflação'],
  [['banks', 'savers', 'paidLoans'], 'economia', 'vida financeira', 'cuidar da vida financeira'],
  [['fed', 'kitchens', 'publicMeals'], 'alimentacao', 'alimentação na cidade', 'ampliar o acesso à alimentação'],
  [['foodReserve'], 'alimentacao', 'reserva alimentar', 'formar uma reserva alimentar'],
  [['foodVariety'], 'alimentacao', 'diversidade de alimentos', 'diversificar a produção de alimentos'],
  [['health', 'clinics'], 'saude', 'saúde no bairro', 'ampliar o cuidado com a saúde'],
  [['water', 'waterWorks'], 'cidade', 'abastecimento de água', 'ampliar o abastecimento de água'],
  [['rest', 'parks'], 'esportes_lazer', 'descanso e convivência', 'cuidar dos espaços de convivência'],
  [['hygiene', 'clean', 'cleaners'], 'cidade', 'limpeza da cidade', 'cuidar da limpeza da cidade'],
  [['waste'], 'meio_ambiente', 'coleta de lixo', 'melhorar a coleta de lixo'],
  [['recycling'], 'meio_ambiente', 'reciclagem', 'ampliar a reciclagem'],
  [['cultivatedTrees'], 'meio_ambiente', 'cultivo de árvores', 'ampliar o cultivo de árvores'],
  [['connected'], 'mobilidade', 'ligação entre bairros', 'ligar as ruas da cidade'],
  [['lamps', 'oilReserve', 'oilMills', 'sunflowerFarms'], 'cidade', 'iluminação das ruas', 'cuidar da iluminação das ruas'],
  [['deliveries', 'carriers'], 'economia', 'abastecimento local', 'melhorar o abastecimento local'],
  [['preservation', 'builders'], 'cidade', 'conservação dos imóveis', 'cuidar dos imóveis da cidade'],
  [['artisans', 'equipped', 'woodStock'], 'trabalho', 'oficinas e artesanato', 'apoiar as oficinas e o artesanato'],
  [['literacy', 'readers', 'publishedTexts', 'paperStock'], 'educacao_cultura', 'leitura e conhecimento', 'ampliar o acesso à leitura'],
  [['happiness'], 'cotidiano', 'vida em comunidade', 'cuidar da vida em comunidade'],
  [['development_agriculture'], 'alimentacao', 'produção do campo', 'fortalecer a produção do campo'],
  [['development_industry'], 'economia', 'indústria local', 'fortalecer a indústria local'],
  [['development_commerce'], 'economia', 'comércio local', 'fortalecer o comércio local'],
  [['development_services'], 'cidade', 'serviços de bairro', 'fortalecer os serviços de bairro'],
  [['development_culture'], 'educacao_cultura', 'cultura e lazer', 'fortalecer a cultura e o lazer'],
];
const PAUTA_POR_METRICA = new Map(PAUTAS.flatMap(([metricas, tema, nome, acao]) => metricas.map(metrica => [metrica, {tema, nome, acao}])));
const textoSimples = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').replace(/\s+/gu, ' ').trim().replace(/[.!?]+$/gu, '') : '';

function sloganDaProposta(proposta, cityName, random) {
  if (!proposta || typeof proposta !== 'object') return null;
  const titulo = textoSimples(proposta.title);
  const pauta = PAUTA_POR_METRICA.get(proposta.metric) || (String(proposta.metric).startsWith('salesTax_') ? {tema: 'economia', nome: 'tributação local', acao: 'rever os impostos locais'} : null);
  // Uma proposta nova pode usar o próprio título: não inventar uma pauta para
  // uma métrica ainda desconhecida, nem cortar o título no meio de uma ideia.
  if (!pauta) return titulo && titulo.length <= 76 ? `Proposta: ${titulo}.` : null;
  const local = textoSimples(cityName) || 'nossa cidade';
  const meio = escolher(CONTEXTOS[pauta.tema].meios, random);
  const composicoes = [
    `${pauta.nome} no centro das decisões`,
    `${pauta.acao} é a nossa proposta`,
    `por ${pauta.nome}, com ${meio}`,
    `${local}: vamos ${pauta.acao}`,
    `planejar, ouvir e ${pauta.acao}`,
    `${pauta.nome}: compromisso com ${local}`,
    `${pauta.nome} para o dia a dia`,
    `com ${meio}, vamos ${pauta.acao}`,
    ...(titulo && titulo.length <= 76 ? [`proposta: ${titulo}`] : []),
  ].filter(texto => texto.length <= 89);
  return `${capitalizar(escolher(composicoes, random))}.`;
}

function escolher(lista, random) {
  const bruto = Math.floor(Math.max(0, Math.min(.999999999, random())) * 4294967296) >>> 0;
  let misturado = Math.imul(bruto ^ (bruto >>> 16), 2246822507) >>> 0;
  misturado = Math.imul(misturado ^ (misturado >>> 13), 3266489909) >>> 0;
  misturado = (misturado ^ (misturado >>> 16)) >>> 0;
  return lista[Math.floor((misturado / 4294967296) * lista.length)];
}

function objetoDaAcao(acaoEscolhida, alvo, qualificacao) {
  const artigo = alvo.genero === 'f' ? 'a' : 'o';
  const preposicao = acaoEscolhida.preposicao;
  const inicio = preposicao === 'de' ? `d${artigo}` : preposicao === 'por' ? (artigo === 'a' ? 'pela' : 'pelo') : artigo;
  return `${inicio} ${alvo.nome} ${qualificacao}`;
}

function sloganTematico(random, tema) {
  const chave = tema == null ? escolher(TEMAS, random) : normalizar(tema);
  const temaResolvido = ALIASES[chave] || chave;
  const grupo = CONTEXTOS[temaResolvido];
  if (!grupo) throw new RangeError(`Tema desconhecido: ${tema}`);
  const alvo = escolher(grupo.objetivos, random);
  const qualificacao = escolher(alvo.qualidades, random)[alvo.genero];
  const objetivoQualificado = `${alvo.nome} ${qualificacao}`;
  const acaoEscolhida = escolher(grupo.acoes, random);
  const acaoRealizada = `${acaoEscolhida.verbo} ${objetoDaAcao(acaoEscolhida, alvo, qualificacao)}`;
  // Uma mesma ideia não ocupa o objetivo e o meio, como abastecimento regular.
  const palavrasDoObjetivo = new Set(normalizar(objetivoQualificado).split(/\s+/u).filter(palavra => palavra.length > 4));
  const meios = grupo.meios.filter(meio => !normalizar(meio).split(/\s+/u).some(palavra => palavrasDoObjetivo.has(palavra)));
  const meio = escolher(meios, random);
  const destinatario = escolher(grupo.destinatarios, random);
  const estrutura = escolher([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], random);
  if (estrutura >= 7) {
    // Um assunto do dicionário participa como pauta de discussão. Não recebe
    // uma qualidade ou ação de outro núcleo ("doença digna", por exemplo),
    // nem é apresentado como promessa cumprida ou acontecimento da cidade.
    const topicos = imagensDoCatalogo(temaResolvido).filter(item => !palavrasDoObjetivo.has(normalizar(item.texto)));
    const topico = escolher(topicos, random)?.texto.toLocaleLowerCase('pt-BR');
    if (topico) {
      const abertos = [
        `${objetivoQualificado}: mais diálogo sobre ${topico}`,
        `${objetivoQualificado}: ${topico} em debate`,
        `por ${objetivoQualificado}, vamos falar sobre ${topico}`,
        `${objetivoQualificado} exige escuta sobre ${topico}`,
      ];
      return `${capitalizar(abertos[estrutura - 7])}.`;
    }
  }
  let texto;
  switch (estrutura) {
    case 0: texto = `${acaoRealizada} para ${destinatario}`; break;
    case 1: texto = `em defesa ${objetoDaAcao({preposicao: 'de'}, alvo, qualificacao)}, com ${meio}`; break;
    case 2: texto = `${objetivoQualificado} como prioridade`; break;
    case 3: texto = `é hora de ${acaoRealizada}`; break;
    case 4: texto = `com ${meio}, vamos ${acaoRealizada}`; break;
    case 5: texto = `${objetivoQualificado} para ${destinatario}`; break;
    default: texto = `${meio} para ${acaoRealizada}`;
  }
  return `${capitalizar(texto)}.`;
}

/** Compõe o lema sem deslocar os sorteios que governam a simulação. */
export function gerarSloganPartidario({random = Math.random, tema = null, proposta = null, cityName = null} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  if (!proposta || typeof proposta !== 'object') return sloganTematico(random, tema);
  // Realiza os mesmos 7/8 sorteios do caminho antigo. A composição contextual
  // usa uma sequência própria derivada deles, sem consumir sorteios extras
  // nem mudar o estado que chegará às decisões de campanha e ao eleitorado.
  let state = 2166136261;
  const tematico = sloganTematico(() => {
    const value = random();
    state = Math.imul(state ^ (Math.floor(Number(value) * 4294967296) >>> 0), 16777619) >>> 0;
    return value;
  }, tema);
  const localRandom = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  return sloganDaProposta(proposta, cityName, localRandom) || tematico;
}
