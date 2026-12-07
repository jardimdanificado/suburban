// Compatibilidade entre qualidades do recurso lexical e núcleos concretos.
// Todas as formas elegíveis participam; gênero, número e posição vêm dos
// dados gramaticais, sem aplicar um adjetivo a substantivos aleatórios.
import {ADJETIVOS_FREQUENTES} from './adjetivos_frequentes.js';

const m = (singular, plural) => ({genero: 'm', singular, plural});
const f = (singular, plural) => ({genero: 'f', singular, plural});
const grupo = (tema, formas, nucleos, opcoes = {}) => ({
  tema, formas: formas.split('|'), nucleos,
  sujeitos: ['Os moradores', 'A comunidade'], verbos: ['avaliar', 'discutir'],
  ...opcoes,
});
const saude = {sujeitos: ['A equipe de saúde', 'Os profissionais de saúde'], verbos: ['avaliar', 'acompanhar']};
const leitura = {sujeitos: ['Os leitores', 'A comunidade'], verbos: ['ler', 'examinar']};
const planejamento = {verbos: ['organizar', 'planejar']};

const GRUPOS = [
  grupo('politica', 'eleitoral|partidário|partidária|popular|social|sociais',
    [m('movimento', 'movimentos'), f('organização', 'organizações')]),
  grupo('politica', 'administrativo|fiscal|formal|oficiais|novo|nova|novos|novas|antigos',
    [m('relatório', 'relatórios'), f('mensagem', 'mensagens')], leitura),
  grupo('politica', 'ordinária', [f('reunião', 'reuniões'), f('sessão', 'sessões')], planejamento),
  grupo('politica', 'diretora', [f('comissão', 'comissões'), f('mesa', 'mesas')], {verbos: ['eleger', 'consultar']}),
  grupo('cidade', 'coletivo|comunitário|público|pública|públicos|públicas',
    [m('serviço', 'serviços'), f('atividade', 'atividades')], planejamento),
  grupo('cidade', 'cheio|vazios', [m('recipiente', 'recipientes'), m('saco', 'sacos')],
    {sujeitos: ['Os trabalhadores da coleta', 'A equipe de limpeza'], verbos: ['examinar', 'transportar']}),
  grupo('cidade', 'pequenos', [m('reparo', 'reparos'), m('conserto', 'consertos')], planejamento),
  grupo('trabalho', 'noturno|noturnos', [m('encontro', 'encontros'), m('turno', 'turnos')], planejamento),
  grupo('trabalho', 'salarial', [m('reajuste', 'reajustes'), f('negociação', 'negociações')]),
  grupo('economia', 'mínimo', [m('salário', 'salários'), m('valor', 'valores')]),
  grupo('economia', 'alta|média|maior', [f('renda', 'rendas'), f('despesa', 'despesas'), m('orçamento', 'orçamentos')]),
  grupo('economia', 'baixos', [m('preço', 'preços'), m('salário', 'salários')]),
  grupo('economia', 'responsável', [m('consumo', 'consumos'), f('compra', 'compras')]),
  grupo('moradia', 'habitacional|imobiliário', [m('projeto', 'projetos'), f('proposta', 'propostas')]),
  grupo('moradia', 'vazios', [m('imóvel', 'imóveis'), m('edifício', 'edifícios')]),
  grupo('familia', 'familiar|infantil', [m('cuidado', 'cuidados'), f('rotina', 'rotinas')],
    {sujeitos: ['Os familiares', 'A família'], verbos: ['organizar', 'acompanhar']}),
  grupo('familia', 'forte', [m('vínculo', 'vínculos'), f('amizade', 'amizades')], {verbos: ['preservar', 'cultivar']}),
  grupo('familia', 'real', [m('desejo', 'desejos'), f('necessidade', 'necessidades')],
    {sujeitos: ['Os familiares', 'A família'], verbos: ['compreender', 'discutir']}),
  grupo('familia', 'pobres', [m('morador', 'moradores'), f('família', 'famílias')],
    {sujeitos: ['A comunidade', 'A associação de moradores'], verbos: ['acolher', 'apoiar']}),
  grupo('alimentacao', 'fresco|fresca|frescos|orgânico|saudável|açucaradas',
    [m('alimento', 'alimentos'), f('fruta', 'frutas'), f('bebida', 'bebidas')],
    {sujeitos: ['Os cozinheiros', 'A equipe da cozinha'], verbos: ['separar', 'oferecer']}),
  grupo('saude', 'médica|médicas|integral|básico|gratuito',
    [m('atendimento', 'atendimentos'), f('consulta', 'consultas'), f('orientação', 'orientações')],
    {...saude, verbos: ['organizar', 'oferecer']}),
  grupo('saude', 'idoso|dependente|doentes', [m('morador', 'moradores'), f('pessoa', 'pessoas')],
    {...saude, verbos: ['acolher', 'acompanhar']}),
  grupo('saude', 'graves', [m('ferimento', 'ferimentos'), f('doença', 'doenças')], saude),
  grupo('saude', 'extremo', [m('cansaço', 'cansaços'), m('esforço', 'esforços')], saude),
  grupo('mobilidade', 'norte|sul|central|principal', [m('acesso', 'acessos'), f('entrada', 'entradas')],
    {verbos: ['inspecionar', 'sinalizar']}),
  grupo('mobilidade', 'vicinal', [m('caminho', 'caminhos'), f('estrada', 'estradas')],
    {verbos: ['inspecionar', 'recuperar']}),
  grupo('mobilidade', 'livre', [m('acesso', 'acessos'), f('circulação', 'circulações')],
    {verbos: ['defender', 'garantir']}),
  grupo('educacao_cultura', 'escolar|estudantil|educativo|letivo|cultural',
    [m('programa', 'programas'), f('atividade', 'atividades')],
    {sujeitos: ['Os professores', 'A equipe de ensino'], verbos: ['organizar', 'avaliar']}),
  grupo('educacao_cultura', 'local|municipal|nacional|nacionais|estadual|rural',
    [m('mapa', 'mapas'), f('história', 'histórias')],
    {sujeitos: ['Os estudantes', 'Os professores'], verbos: ['estudar', 'comparar']}),
  grupo('educacao_cultura', 'primos', [m('número', 'números')],
    {sujeitos: ['Os estudantes', 'Os professores'], verbos: ['estudar', 'comparar']}),
  grupo('educacao_cultura', 'técnico|simples', [m('relato', 'relatos'), f('orientação', 'orientações')], leitura),
  grupo('seguranca_justica', 'criminal|jurídico|civil', [m('processo', 'processos'), f('demanda', 'demandas')], leitura),
  grupo('seguranca_justica', 'penitenciário|prisional', [m('estabelecimento', 'estabelecimentos'), f('unidade', 'unidades')],
    {sujeitos: ['Os responsáveis pela guarda', 'A equipe de fiscalização'], verbos: ['inspecionar', 'avaliar']}),
  grupo('seguranca_justica', 'policial|ostensivo', [m('patrulhamento', 'patrulhamentos'), f('vigilância', 'vigilâncias')], planejamento),
  grupo('seguranca_justica', 'humanos', [m('direito', 'direitos')], {verbos: ['defender', 'discutir']}),
  grupo('meio_ambiente', 'ambiental|botânico', [m('estudo', 'estudos'), f('orientação', 'orientações')], leitura),
  grupo('meio_ambiente', 'solar', [m('calor', 'calores'), f('luz', 'luzes')], {verbos: ['avaliar', 'observar']}),
  grupo('meio_ambiente', 'corrente|limpa', [f('água', 'águas')], {verbos: ['examinar', 'preservar']}),
  grupo('meio_ambiente', 'reciclável', [m('material', 'materiais'), f('embalagem', 'embalagens')],
    {sujeitos: ['Os trabalhadores da coleta', 'A equipe de limpeza'], verbos: ['separar', 'recolher']}),
  grupo('meio_ambiente', 'nativas|ribeirinhas|raras', [f('planta', 'plantas'), f('flor', 'flores')],
    {verbos: ['examinar', 'preservar']}),
  grupo('meio_ambiente', 'verdes', [m('espaço', 'espaços'), f('área', 'áreas')], {verbos: ['preservar', 'recuperar']}),
  grupo('moda', 'azul|verde|escuro|claras', [m('tecido', 'tecidos'), f('tinta', 'tintas'), f('camisa', 'camisas')],
    {sujeitos: ['Os artesãos', 'A equipe da oficina'], verbos: ['escolher', 'comparar']}),
  grupo('moda', 'elástica', [f('fita', 'fitas'), f('faixa', 'faixas')],
    {sujeitos: ['Os artesãos', 'A equipe da oficina'], verbos: ['separar', 'escolher']}),
  grupo('moda', 'baratas', [f('roupa', 'roupas'), f('peça', 'peças')], {verbos: ['comparar', 'escolher']}),
  grupo('moda', 'têxtil', [m('trabalho', 'trabalhos'), f('produção', 'produções')], {verbos: ['avaliar', 'acompanhar']}),
  grupo('cotidiano', 'primeiro|segundo|quarto|primeira|quinta|próximo|mesmo',
    [m('encontro', 'encontros'), f('reunião', 'reuniões')], {...planejamento, antes: true}),
  grupo('cotidiano', 'passado', [m('encontro', 'encontros'), m('ano', 'anos')], {verbos: ['recordar', 'avaliar']}),
];

const EXCLUIDOS = /eletr[oô]nic|elétric|eletric/u;

/** Devolve bancos por tema, no mesmo formato das cenas do motor de frases. */
export function construirCenasQualidades() {
  const banco = {};
  for (const [perfil, formas] of Object.entries(ADJETIVOS_FREQUENTES)) for (const forma of formas) {
    if (EXCLUIDOS.test(forma)) continue;
    if (forma === 'avós') {
      // Esta entrada do recurso é substantivo: preserva-se sua função real.
      banco.familia ||= [];
      for (const s of ['Os avós', 'Os netos']) for (const v of ['acompanhar', 'recordar']) banco.familia.push({
        s, v, o: {d: 'a', n: 'história da família', g: 'f'}, c: '',
        contexto: 'familia:qualidade:avos', falante: true, qualidade: forma, classeQualidade: 'substantivo',
      });
      continue;
    }
    const plural = perfil[1] === 'p';
    let quantidade = 0;
    for (const grupo of GRUPOS) {
      if (!grupo.formas.includes(forma)) continue;
      for (const nucleo of grupo.nucleos) {
        if (perfil[0] !== 'x' && nucleo.genero !== perfil[0]) continue;
        const nome = plural ? nucleo.plural : nucleo.singular;
        const qualificado = grupo.antes ? `${forma} ${nome}` : `${nome} ${forma}`;
        const d = nucleo.genero === 'f' ? (plural ? 'as' : 'a') : (plural ? 'os' : 'o');
        banco[grupo.tema] ||= [];
        for (const s of grupo.sujeitos) for (const v of grupo.verbos) {
          banco[grupo.tema].push({s, v, o: {d, n: qualificado, g: nucleo.genero}, c: '',
            contexto: `${grupo.tema}:qualidade:${forma}:${nome}`, falante: true,
            qualidade: forma, nucleo: nome, plural, classeQualidade: 'adjetivo',
          });
          quantidade++;
        }
      }
    }
    if (!quantidade) throw new RangeError(`Qualidade sem núcleo compatível: ${forma} (${perfil})`);
  }
  return banco;
}
