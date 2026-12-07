// Keep the eight stored interest indices stable for existing citizens and saves.
export const INTERESSES_SOCIAIS = Object.freeze(['bairro', 'trabalho', 'futuro', 'familia', 'cidade', 'musica', 'comida', 'cotidiano']);
const ASSUNTOS = [
  [
    ['as praças', ['os encontros', 'os bancos', 'a limpeza', 'a vegetação']],
    ['as árvores da rua', ['a sombra', 'a poda', 'o plantio', 'as folhas']],
    ['as calçadas', ['os passeios', 'o acesso', 'os reparos', 'a conservação']],
    ['as feiras do bairro', ['os produtos locais', 'as bancas', 'os vendedores', 'os preços']],
    ['as fachadas', ['as cores', 'os letreiros', 'as pinturas', 'os reparos']],
    ['os vizinhos', ['os encontros', 'a convivência', 'a ajuda mútua', 'as amizades']],
    ['os caminhos do bairro', ['as esquinas', 'as passagens', 'as travessas', 'os passeios']],
    ['os jardins', ['as flores', 'os canteiros', 'as sementes', 'a rega']],
    ['os pequenos comércios', ['as vitrines', 'o atendimento', 'as compras', 'os produtos']],
    ['os espaços de encontro', ['os bancos da praça', 'as conversas', 'a sombra', 'os passeios']],
    ['as casas do bairro', ['os quintais', 'as janelas', 'as fachadas', 'os moradores']],
    ['os cuidados com a rua', ['a coleta de lixo', 'a varrição', 'a conservação', 'as calçadas']],
  ],
  [
    ['os ofícios', ['a prática', 'as ferramentas', 'a aprendizagem', 'a experiência']],
    ['as oportunidades de trabalho', ['as vagas', 'a formação', 'as habilidades', 'a procura de emprego']],
    ['as oficinas', ['as ferramentas', 'os reparos', 'as encomendas', 'os artesãos']],
    ['o trabalho no campo', ['as sementes', 'a colheita', 'o cultivo', 'os alimentos']],
    ['as obras', ['os materiais', 'os canteiros', 'a manutenção', 'as equipes']],
    ['as entregas', ['os caminhos', 'as encomendas', 'as bicicletas de carga', 'os destinatários']],
    ['o atendimento ao público', ['a escuta', 'a organização', 'as filas', 'os serviços']],
    ['a rotina das padarias', ['a farinha', 'os pães', 'o preparo', 'as fornadas']],
    ['o trabalho de limpeza', ['a coleta', 'os utensílios', 'a higiene', 'as equipes']],
    ['as cooperativas', ['a participação', 'a organização', 'o trabalho em conjunto', 'os associados']],
    ['a aprendizagem de um ofício', ['a prática', 'os conhecimentos', 'a orientação', 'as ferramentas']],
    ['as relações de trabalho', ['os colegas', 'os horários', 'a cooperação', 'o reconhecimento']],
  ],
  [
    ['os planos de estudo', ['a leitura', 'a aprendizagem', 'os livros', 'os conhecimentos']],
    ['os projetos de moradia', ['o aluguel', 'a poupança', 'os espaços da casa', 'a vizinhança']],
    ['as ideias para um negócio', ['os produtos', 'os clientes', 'as despesas', 'o planejamento']],
    ['os planos para a família', ['a convivência', 'os cuidados', 'o apoio', 'os encontros']],
    ['as próximas colheitas', ['as sementes', 'os canteiros', 'os alimentos', 'o cultivo']],
    ['os projetos de arte', ['os materiais', 'as cores', 'as formas', 'a inspiração']],
    ['os planos de trabalho', ['as habilidades', 'a formação', 'as oportunidades', 'os ofícios']],
    ['os passeios imaginados', ['os caminhos', 'os encontros', 'as paisagens', 'o tempo livre']],
    ['os cuidados para o futuro', ['a saúde', 'a alimentação', 'a moradia', 'a poupança']],
    ['as ideias para a cidade', ['as ruas', 'os serviços', 'as praças', 'a participação']],
    ['os planos de leitura', ['os autores', 'as histórias', 'os assuntos', 'os livros']],
    ['as novas amizades', ['os encontros', 'as conversas', 'a confiança', 'a convivência']],
  ],
  [
    ['a convivência em família', ['os encontros', 'as conversas', 'o respeito', 'os cuidados']],
    ['os cuidados com as crianças', ['a alimentação', 'o descanso', 'a atenção', 'as brincadeiras']],
    ['as histórias de família', ['as lembranças', 'os reencontros', 'os parentes', 'as gerações']],
    ['as refeições em casa', ['os ingredientes', 'a mesa', 'o preparo', 'as conversas']],
    ['os encontros com parentes', ['as visitas', 'as lembranças', 'a amizade', 'a saudade']],
    ['a organização da casa', ['os espaços', 'a limpeza', 'os utensílios', 'os cuidados']],
    ['a ajuda entre parentes', ['a confiança', 'o apoio', 'a escuta', 'a cooperação']],
    ['as amizades antigas', ['as lembranças', 'os reencontros', 'a confiança', 'a saudade']],
    ['os cuidados com os idosos', ['a companhia', 'a saúde', 'a atenção', 'o descanso']],
    ['as relações entre gerações', ['as histórias', 'os conhecimentos', 'o respeito', 'a convivência']],
    ['os casamentos', ['a parceria', 'a confiança', 'a convivência', 'os planos em comum']],
    ['os quintais de casa', ['as plantas', 'a sombra', 'os cuidados', 'os momentos de descanso']],
  ],
  [
    ['os serviços municipais', ['o atendimento', 'o acesso', 'a organização', 'os moradores']],
    ['as eleições', ['as propostas', 'as candidaturas', 'os debates', 'a participação']],
    ['os jornais locais', ['as notícias', 'os relatos', 'a leitura', 'as publicações']],
    ['as moradias', ['os aluguéis', 'os espaços', 'a conservação', 'os moradores']],
    ['a água da cidade', ['o abastecimento', 'os cuidados', 'o acesso', 'os serviços']],
    ['a limpeza urbana', ['a coleta de lixo', 'a varrição', 'a higiene', 'a conservação']],
    ['as bibliotecas e os livros', ['a leitura', 'os assuntos', 'os autores', 'os conhecimentos']],
    ['o comércio da cidade', ['os mercados', 'as feiras', 'os produtos', 'os preços']],
    ['os caminhos pela cidade', ['as ruas', 'as calçadas', 'as pontes', 'as travessias']],
    ['a vida junto à água', ['as margens', 'as embarcações', 'os portos', 'as paisagens']],
    ['a arte nos espaços públicos', ['as pinturas', 'as esculturas', 'as inscrições', 'os artistas']],
    ['os cuidados com a saúde', ['as clínicas', 'o atendimento', 'a prevenção', 'a alimentação']],
  ],
  [
    ['as canções', ['as melodias', 'os versos', 'os ritmos', 'as lembranças']],
    ['o canto', ['as vozes', 'a afinação', 'a respiração', 'as melodias']],
    ['os instrumentos musicais', ['os timbres', 'as cordas', 'os sons', 'a prática']],
    ['as apresentações musicais', ['os músicos', 'o repertório', 'o público', 'os ensaios']],
    ['as rodas de música', ['os encontros', 'as canções', 'os músicos', 'os ritmos']],
    ['as letras de canções', ['as histórias', 'os versos', 'as rimas', 'as imagens']],
    ['os ensaios', ['a prática', 'o repertório', 'o compasso', 'a escuta']],
    ['as danças', ['os passos', 'os ritmos', 'os encontros', 'o movimento']],
    ['as músicas de infância', ['as lembranças', 'as vozes', 'os versos', 'as brincadeiras']],
    ['a criação de canções', ['a inspiração', 'as melodias', 'as palavras', 'as rimas']],
    ['a escuta musical', ['os timbres', 'as vozes', 'as pausas', 'o compasso']],
    ['os sons da cidade', ['os encontros', 'os passos', 'as vozes', 'as apresentações']],
  ],
  [
    ['as receitas', ['os ingredientes', 'os temperos', 'o preparo', 'os sabores']],
    ['os pães', ['as fornadas', 'a farinha', 'o preparo', 'os aromas']],
    ['as frutas da feira', ['os sabores', 'as cores', 'a colheita', 'os preços']],
    ['as refeições', ['os ingredientes', 'a variedade', 'o preparo', 'os horários']],
    ['os alimentos da horta', ['os canteiros', 'as sementes', 'o cultivo', 'a colheita']],
    ['as cozinhas do bairro', ['as receitas', 'as refeições', 'os utensílios', 'os cozinheiros']],
    ['os temperos', ['as ervas', 'os aromas', 'as misturas', 'os sabores']],
    ['o café', ['o preparo', 'os aromas', 'as xícaras', 'as conversas']],
    ['as compras de alimentos', ['a despensa', 'a variedade', 'os preços', 'os mercados']],
    ['as refeições em companhia', ['a mesa', 'as conversas', 'os encontros', 'os sabores']],
    ['as bebidas de plantas', ['as folhas', 'o preparo', 'os aromas', 'as ervas']],
    ['a conservação dos alimentos', ['o armazenamento', 'a despensa', 'o aproveitamento', 'os cuidados']],
  ],
  [
    ['os passeios', ['os caminhos', 'as paisagens', 'a sombra', 'o tempo livre']],
    ['a leitura', ['os livros', 'as histórias', 'os assuntos', 'os autores']],
    ['o descanso', ['os horários', 'a tranquilidade', 'a sombra', 'os cuidados']],
    ['as plantas de casa', ['as folhas', 'as flores', 'a rega', 'as sementes']],
    ['as roupas', ['os tecidos', 'as cores', 'os consertos', 'os cuidados']],
    ['as bicicletas', ['os passeios', 'as rodas', 'os reparos', 'os caminhos']],
    ['as brincadeiras', ['os encontros', 'os jogos', 'as risadas', 'a imaginação']],
    ['as conversas na praça', ['as amizades', 'a escuta', 'as histórias', 'o tempo livre']],
    ['os pequenos reparos', ['as ferramentas', 'a conservação', 'os utensílios', 'os materiais']],
    ['as paisagens', ['as árvores', 'as margens', 'as colinas', 'as flores']],
    ['os cuidados pessoais', ['a higiene', 'o cabelo', 'as roupas', 'o bem-estar']],
    ['a rotina do dia', ['os horários', 'as tarefas', 'o descanso', 'os encontros']],
  ],
];
const indice = value => Number.isInteger(value) ? ((value % INTERESSES_SOCIAIS.length) + INTERESSES_SOCIAIS.length) % INTERESSES_SOCIAIS.length : 0;
function escolher(values, random) {
  const roll = Number(random());
  return values[Number.isFinite(roll) ? Math.max(0, Math.min(values.length - 1, Math.floor(roll * values.length))) : 0];
}
const comAtencao = value => value.replace(/^os /u, 'aos ').replace(/^as /u, 'às ').replace(/^o /u, 'ao ').replace(/^a /u, 'à ');

/** Select a subject to discuss, without asserting anything happened to either speaker. */
export function gerarAssuntoSocial({interesse = 0, outroInteresse = interesse, contexto = null, random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const proprio = indice(interesse), outro = indice(outroInteresse), comum = INTERESSES_SOCIAIS.indexOf(contexto);
  const familia = escolher([proprio, proprio, outro, comum < 0 ? outro : comum], random);
  const [assunto, aspectos] = escolher(ASSUNTOS[familia], random), aspecto = escolher(aspectos, random);
  return escolher([assunto, `${assunto} e ${aspecto}`, `${assunto}, com atenção ${comAtencao(aspecto)}`], random);
}
