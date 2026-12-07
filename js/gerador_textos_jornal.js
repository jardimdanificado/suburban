import {assuntosDoVocabulario} from './assuntos_do_vocabulario.js';

// Editorial notes ask questions and offer reading criteria. They do not report
// simulated events; event headlines always retain the supplied account.
const pauta = (artigo, assunto, acoes, aspectos) => ({artigo, assunto, acoes, aspectos});
const PAUTAS = {
  politica: [
    pauta('o', 'orçamento municipal',
      ['acompanhar os gastos públicos', 'comparar as prioridades do orçamento'],
      ['as receitas previstas e as despesas autorizadas', 'os custos dos serviços municipais', 'as prioridades apresentadas pelos representantes', 'os registros de votação e prestação de contas']),
    pauta('a', 'Câmara Municipal',
      ['acompanhar as decisões dos vereadores', 'entender a votação de um projeto'],
      ['a autoria e o conteúdo das propostas', 'os votos registrados em cada decisão', 'os argumentos apresentados no debate', 'as atribuições dos representantes eleitos']),
    pauta('a', 'campanha eleitoral',
      ['avaliar as propostas de uma candidatura', 'comparar compromissos de campanha'],
      ['as metas e os meios apresentados', 'os prazos propostos para cada compromisso', 'a relação entre propostas e atribuições do cargo', 'as diferenças entre promessa e realização']),
    pauta('a', 'pesquisa eleitoral',
      ['interpretar um levantamento de opinião', 'ler os resultados de uma pesquisa eleitoral'],
      ['o período e o local das entrevistas', 'as perguntas apresentadas aos participantes', 'o número de pessoas entrevistadas', 'a presença de respostas indecisas']),
    pauta('a', 'fiscalização do governo',
      ['acompanhar a prestação de contas', 'examinar uma cobrança ao poder público'],
      ['as fontes dos dados apresentados', 'a diferença entre suspeita e comprovação', 'os documentos disponíveis para consulta', 'as responsabilidades de cada instituição']),
    pauta('os', 'serviços municipais',
      ['discutir as prioridades da prefeitura', 'comparar propostas de atendimento à população'],
      ['as necessidades relatadas pelos moradores', 'a equipe e os materiais necessários', 'os recursos previstos no orçamento', 'as condições de acesso ao atendimento']),
  ],
  cotidiano: [
    pauta('o', 'aluguel de moradia',
      ['planejar uma mudança de casa', 'avaliar as condições de uma moradia'],
      ['o valor do aluguel e a renda disponível', 'a localização em relação ao trabalho', 'as condições de conservação do imóvel', 'os acordos de convivência entre moradores']),
    pauta('a', 'convivência entre vizinhos',
      ['conversar sobre o uso dos espaços comuns', 'combinar os cuidados da vizinhança'],
      ['os limites entre os espaços de cada morador', 'os acordos feitos em conversa', 'as necessidades de descanso e circulação', 'as responsabilidades de quem compartilha o espaço']),
    pauta('a', 'limpeza do bairro',
      ['organizar os cuidados com a higiene do entorno', 'acompanhar os serviços de limpeza'],
      ['as condições dos banheiros e das calçadas', 'os locais destinados ao descarte de lixo', 'as tarefas dos moradores e das equipes de limpeza', 'os materiais e o trabalho necessários']),
    pauta('os', 'deslocamentos pela cidade',
      ['planejar o caminho até o trabalho', 'escolher como chegar a um compromisso'],
      ['a distância e as condições do trajeto', 'as opções de caminhada e bicicleta', 'os acessos às travessias de barco', 'o tempo disponível para a viagem']),
    pauta('os', 'cuidados com a família',
      ['dividir as tarefas da casa', 'organizar os cuidados do dia a dia'],
      ['as necessidades de alimentação e descanso', 'o tempo de cada pessoa para ajudar', 'os acordos entre familiares', 'as condições de quem precisa de cuidado']),
    pauta('a', 'rotina de descanso',
      ['organizar uma pausa durante o dia', 'conciliar os compromissos e o descanso'],
      ['o cansaço e as necessidades do corpo', 'os horários de trabalho e alimentação', 'as condições do lugar de descanso', 'o tempo reservado à convivência e ao lazer']),
  ],
  fofocas: [
    pauta('a', 'circulação de boatos',
      ['ouvir uma história com cuidado', 'avaliar uma versão antes de repassá-la'],
      ['a origem da versão apresentada', 'a diferença entre observação e suposição', 'as mudanças entre as versões da história', 'a possibilidade de ouvir as pessoas envolvidas']),
    pauta('as', 'amizades do dia a dia',
      ['conversar sobre uma amizade', 'entender um desentendimento entre conhecidos'],
      ['as palavras e as atitudes de cada pessoa', 'os limites colocados na convivência', 'as versões de quem participou da conversa', 'o contexto dos encontros anteriores']),
    pauta('a', 'vida amorosa',
      ['conversar sobre um relacionamento', 'entender os limites de uma história pessoal'],
      ['os compromissos assumidos pelas pessoas envolvidas', 'a diferença entre intimidade e comentário público', 'os limites de quem conta e de quem escuta', 'as informações que vieram das próprias pessoas']),
    pauta('os', 'pedidos de desculpa',
      ['avaliar uma tentativa de reconciliação', 'conversar depois de uma discussão'],
      ['o reconhecimento do que causou o conflito', 'as mudanças de atitude na convivência', 'o tempo de quem recebeu a ofensa', 'os limites colocados para uma nova aproximação']),
    pauta('a', 'confiança nos relatos',
      ['comparar versões de um acontecimento', 'separar uma lembrança de um comentário'],
      ['a proximidade de cada pessoa com o acontecimento', 'as fontes citadas na conversa', 'as diferenças entre relato direto e relato ouvido', 'as dúvidas que continuam sem resposta']),
    pauta('as', 'conversas sobre pessoas ausentes',
      ['pensar antes de repetir um comentário', 'conversar sem expor a intimidade de outra pessoa'],
      ['os limites do que cada um sabe', 'a possibilidade de corrigir uma informação', 'o efeito das palavras na convivência', 'a distinção entre opinião e acusação']),
  ],
  alimentacao: [
    pauta('a', 'lista de compras',
      ['planejar as compras de alimentos', 'organizar os ingredientes da semana'],
      ['os alimentos que já estão na despensa', 'as quantidades necessárias para as refeições', 'os preços e as porções de cada produto', 'a variedade dos ingredientes escolhidos']),
    pauta('as', 'refeições do dia',
      ['escolher a próxima refeição', 'organizar o horário de comer'],
      ['a fome e o tamanho das porções', 'os ingredientes usados no preparo', 'o custo da refeição no orçamento', 'as preferências de quem vai comer']),
    pauta('o', 'cultivo da horta',
      ['planejar um novo plantio', 'organizar os cuidados com um canteiro'],
      ['as sementes e o espaço para cultivar', 'a água e o adubo necessários', 'o tempo de crescimento de cada cultivo', 'os cuidados entre o plantio e a colheita']),
    pauta('o', 'armazenamento dos alimentos',
      ['organizar a despensa da casa', 'acompanhar os alimentos guardados'],
      ['as quantidades de cada ingrediente', 'o espaço reservado para os alimentos', 'o uso previsto nas próximas refeições', 'os cuidados com a limpeza do local']),
    pauta('a', 'origem da comida',
      ['conhecer o caminho de um alimento', 'comparar opções para a mesa'],
      ['a origem dos ingredientes', 'as etapas entre o cultivo e o preparo', 'o trabalho de agricultores e cozinheiros', 'os custos de produção e transporte']),
    pauta('a', 'partilha de refeições',
      ['combinar uma refeição em companhia', 'organizar a comida de um encontro'],
      ['o número de pessoas à mesa', 'as preferências dos participantes', 'a divisão das tarefas de preparo', 'as porções e os ingredientes necessários']),
  ],
  moda: [
    pauta('a', 'escolha de roupas',
      ['compor um visual para o dia', 'escolher o que vestir em um encontro'],
      ['o conforto e o estado das peças', 'a ocasião e as preferências de quem veste', 'as cores e os estilos do vestuário', 'as combinações com as roupas do guarda-roupa']),
    pauta('a', 'conservação do vestuário',
      ['cuidar das roupas do dia a dia', 'organizar a lavagem das peças'],
      ['a sujeira acumulada no uso', 'as condições de conservação das roupas', 'a rotina de lavagem e cuidado', 'o uso das peças em cada atividade']),
    pauta('as', 'compras em brechó',
      ['avaliar uma peça de segunda mão', 'renovar o guarda-roupa com roupas usadas'],
      ['o estado e o preço de cada peça', 'os sinais de uso no tecido', 'o estilo e as combinações possíveis', 'a história de circulação das roupas']),
    pauta('os', 'tecidos e as estampas',
      ['comparar estilos de vestuário', 'escolher cores para uma combinação'],
      ['as cores e os desenhos do tecido', 'as combinações entre peças lisas e estampadas', 'o tipo de material das roupas', 'as preferências de quem vai usar a peça']),
    pauta('a', 'confecção de peças',
      ['conhecer a produção de uma roupa', 'acompanhar o trabalho de uma confecção'],
      ['o tecido usado em cada peça', 'os modelos e os estilos produzidos', 'a marca e a origem do vestuário', 'o trabalho entre o corte e a costura']),
    pauta('os', 'cortes de cabelo',
      ['planejar uma mudança no cabelo', 'escolher um corte ou uma tintura'],
      ['o estilo escolhido por cada pessoa', 'as opções de corte e cor', 'as condições de atendimento do salão', 'o cuidado com a aparência no dia a dia']),
  ],
  economia: [
    pauta('os', 'preços e o orçamento pessoal',
      ['comparar os custos de uma compra', 'planejar as despesas da casa'],
      ['a renda disponível e as despesas previstas', 'a unidade e a quantidade de cada produto', 'os preços informados pelos estabelecimentos', 'as prioridades de consumo da família']),
    pauta('o', 'trabalho remunerado',
      ['avaliar uma oportunidade de trabalho', 'conversar sobre as condições de emprego'],
      ['o salário e o tempo de trabalho', 'as tarefas e as habilidades necessárias', 'o local de trabalho e os deslocamentos', 'os compromissos entre empregador e trabalhador']),
    pauta('o', 'frete de mercadorias',
      ['planejar o transporte de produtos', 'comparar os custos de uma entrega'],
      ['a quantidade e o destino da carga', 'a distância entre os estabelecimentos', 'o valor cobrado pelo transporte', 'a capacidade de quem vai levar os produtos']),
    pauta('o', 'financiamento de negócios',
      ['avaliar uma proposta de crédito', 'planejar a abertura de uma empresa'],
      ['o capital necessário para começar', 'os juros e as condições de pagamento', 'os custos de materiais e trabalho', 'as receitas esperadas e os riscos do negócio']),
    pauta('a', 'cadeia de produção',
      ['entender os custos de um produto', 'acompanhar as etapas de uma atividade produtiva'],
      ['os insumos usados na fabricação', 'o trabalho e o transporte necessários', 'as quantidades produzidas e guardadas', 'a relação entre fornecedores e compradores']),
    pauta('os', 'depósitos e os empréstimos',
      ['organizar as decisões financeiras', 'entender as condições de um serviço bancário'],
      ['os valores disponíveis e os compromissos assumidos', 'os juros e os prazos de pagamento', 'as condições para depósito e saque', 'a diferença entre poupança e dívida']),
  ],
  cultura: [
    pauta('as', 'publicações da cidade',
      ['escolher uma leitura', 'acompanhar a circulação de um texto'],
      ['a autoria e a data da publicação', 'as fontes citadas no relato', 'as diferenças entre notícia e propaganda', 'o assunto e o formato de cada publicação']),
    pauta('a', 'arte urbana',
      ['observar uma obra no espaço público', 'conversar sobre uma mensagem artística'],
      ['os materiais e as imagens da obra', 'a mensagem e o lugar escolhido', 'a autoria e o patrocínio informados', 'as interpretações de quem observa']),
    pauta('a', 'memória da cidade',
      ['preservar uma lembrança em palavras', 'comparar relatos sobre o passado'],
      ['os registros e as lembranças disponíveis', 'as pessoas que participaram do acontecimento', 'a data e a origem de cada relato', 'as diferenças entre memória e invenção']),
    pauta('a', 'música e o teatro',
      ['planejar um passeio cultural', 'escolher uma apresentação para conhecer'],
      ['a programação informada pelo espaço cultural', 'os estilos e as formas de apresentação', 'o local e as condições de acesso', 'as preferências de quem vai acompanhar']),
    pauta('a', 'leitura na biblioteca',
      ['conhecer o acervo de livros', 'reservar um tempo para ler'],
      ['os assuntos das obras do acervo', 'os autores e os estilos de escrita', 'as condições de acesso aos livros', 'o tempo e os interesses de quem lê']),
    pauta('os', 'ofícios manuais',
      ['conhecer o trabalho de um artesão', 'observar a criação de uma peça'],
      ['as ferramentas e os materiais usados', 'as etapas de preparação e acabamento', 'as habilidades aprendidas com a prática', 'a relação entre uso e forma do objeto']),
  ],
  esportes: [
    pauta('a', 'atividade física',
      ['organizar uma rotina de exercícios', 'escolher uma prática esportiva'],
      ['o preparo e os limites de cada pessoa', 'o tempo reservado à prática e ao descanso', 'as condições do espaço de atividade', 'as preferências e os objetivos dos participantes']),
    pauta('os', 'passeios de bicicleta',
      ['planejar uma volta de bicicleta', 'escolher um caminho para pedalar'],
      ['as condições do trajeto', 'o estado da bicicleta e dos equipamentos', 'a distância e o tempo do passeio', 'os cuidados com quem compartilha o caminho']),
    pauta('a', 'prática de patins',
      ['organizar um passeio de patins', 'escolher um espaço para praticar'],
      ['as condições do piso', 'o estado das rodas e dos rolamentos', 'os equipamentos de proteção', 'o espaço para circular e manter o equilíbrio']),
    pauta('os', 'passeios de skate',
      ['planejar uma volta de skate', 'conhecer os cuidados com um skate'],
      ['a conservação da plataforma e das rodas', 'as condições do caminho escolhido', 'os equipamentos de proteção', 'os limites e a experiência de quem pratica']),
    pauta('a', 'convivência nos esportes',
      ['combinar uma atividade em grupo', 'compartilhar um espaço de lazer'],
      ['os acordos entre os participantes', 'o espaço de quem pratica e de quem passa', 'os limites e as necessidades de cada pessoa', 'o respeito durante os encontros']),
    pauta('a', 'manutenção dos equipamentos esportivos',
      ['avaliar as condições de um equipamento', 'planejar os cuidados antes do próximo passeio'],
      ['os sinais de desgaste das peças', 'a conservação das rodas e dos apoios', 'os reparos indicados para o equipamento', 'as condições de uso e proteção']),
  ],
};
const ROTULOS = {politica:'Política local', cotidiano:'Vida cotidiana', fofocas:'Conversa e convivência', alimentacao:'Alimentação', moda:'Vestuário e aparência', economia:'Economia local', cultura:'Cultura e memória', esportes:'Esportes e lazer'};
const TEMAS = {politica:'politica', cotidiano:'cotidiano', fofocas:'familia', alimentacao:'alimentacao', moda:'moda', economia:['economia','trabalho'], cultura:'educacao_cultura', esportes:'esportes_lazer'};
const normalizar = valor => String(valor ?? '').trim().toLocaleLowerCase('pt-BR')
  .normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
const indiceAleatorio = (quantidade, random) => Math.floor(Math.max(0, Math.min(.999999999, random())) * quantidade);
const escolher = (lista, random) => lista[indiceAleatorio(lista.length, random)];
const capitalizar = valor => valor.charAt(0).toLocaleUpperCase('pt-BR') + valor.slice(1);
const semArtigo = valor => valor.replace(/^(?:o|a|os|as) /u, '');
function preparar(genero, random) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const chave = normalizar(genero);
  if (!Object.hasOwn(PAUTAS, chave)) throw new RangeError(`Gênero de jornal desconhecido: ${genero}`);
  return chave;
}

/** A general reading note; it never creates a person, event or allegation. */
export function gerarInformativoJornal({genero = 'cotidiano', random = Math.random} = {}) {
  const chave = preparar(genero, random);
  const assuntos = assuntosDoVocabulario(TEMAS[chave]);
  if (assuntos.length && random() < .7) return informativoDoVocabulario(chave, assuntos, random);
  const quadro = escolher(PAUTAS[chave], random);
  const assunto = `${quadro.artigo} ${quadro.assunto}`, acao = escolher(quadro.acoes, random);
  const aspecto = escolher(quadro.aspectos, random);
  const outro = escolher(quadro.aspectos.filter(item => item !== aspecto), random);
  const pergunta = escolher([
    () => `Como ${acao}?`,
    () => `O que observar ao ${acao}?`,
    () => `Por onde começar para ${acao}?`,
    () => `Que informações ajudam a ${acao}?`,
  ], random)();
  const orientacao = escolher([
    () => `Ao conversar sobre ${assunto}, considere ${aspecto}.`,
    () => `Uma leitura sobre ${assunto} pode começar com ${aspecto}.`,
    () => `Para discutir ${assunto}, vale observar ${aspecto}.`,
    () => `Antes de tirar conclusões sobre ${assunto}, confira ${aspecto}.`,
  ], random)();
  const complemento = escolher([
    () => `Também vale levar em conta ${outro}.`,
    () => `Outra questão para a conversa: ${outro}.`,
    () => `A reflexão pode incluir ${outro}.`,
  ], random)();
  const headline = escolher([
    () => `${capitalizar(quadro.assunto)}: ${semArtigo(aspecto)}`,
    () => `${capitalizar(quadro.assunto)} em pauta: perguntas para o dia a dia`,
    () => `Um olhar sobre ${assunto}: ${semArtigo(aspecto)}`,
    () => `Para conversar sobre ${assunto}`,
  ], random)();
  return {headline, text: `${pergunta} ${orientacao} ${complemento}`};
}

function informativoDoVocabulario(chave, assuntos, random) {
  const indice = indiceAleatorio(assuntos.length, random), item = assuntos[indice], assunto = item.assunto;
  const outroIndice = assuntos.length > 1 ? indiceAleatorio(assuntos.length - 1, random) : 0;
  const outro = assuntos.length > 1 ? assuntos[outroIndice >= indice ? outroIndice + 1 : outroIndice].assunto : assunto;
  const acao = item.acoes.length ? escolher(item.acoes, random) : null;
  const pergunta = escolher([
    () => `Como conversar sobre ${assunto}?`,
    () => `O que observar ao discutir ${assunto}?`,
    () => `Por onde começar uma leitura sobre ${assunto}?`,
    () => acao ? `Que informações ajudam a ${acao}?` : `Que informações ajudam a compreender ${assunto}?`,
  ], random)();
  const orientacao = escolher([
    () => `Para discutir ${assunto}, vale comparar as fontes e os pontos de vista.`,
    () => `Uma reflexão sobre ${assunto} pode considerar as necessidades e as experiências de cada pessoa.`,
    () => `Ao conversar sobre ${assunto}, vale distinguir observação, opinião e suposição.`,
    () => `Antes de tirar conclusões sobre ${assunto}, vale procurar informações e esclarecer as dúvidas.`,
  ], random)();
  const complemento = escolher([
    () => `Que relações vale discutir entre ${assunto} e ${outro}?`,
    () => `A conversa pode incluir ${outro}, sem perder de vista as diferenças entre os assuntos.`,
    () => `Outra pergunta para a leitura: onde buscar informações sobre ${outro}?`,
  ], random)();
  const headline = escolher([
    () => `${capitalizar(semArtigo(assunto))} em pauta: perguntas para o dia a dia`,
    () => `${ROTULOS[chave]}: um olhar sobre ${assunto}`,
    () => `Para conversar sobre ${assunto}`,
    () => `${capitalizar(semArtigo(assunto))}: leituras e interpretações`,
  ], random)();
  return {headline, text: `${pergunta} ${orientacao} ${complemento}`};
}

function resumo(texto, limite = 112) {
  const limpo = String(texto ?? '').replace(/\s+/gu, ' ').trim().replace(/[.!?;]+$/u, '');
  if (!limpo) throw new TypeError('Informe o texto do registro');
  if (limpo.length <= limite) return limpo;
  const palavras = limpo.split(' '), usadas = [];
  for (const palavra of palavras) {
    if (usadas.length && `${usadas.join(' ')} ${palavra}`.length > limite) break;
    usadas.push(palavra);
  }
  return `${usadas.join(' ')}…`;
}

/** Headlines label a supplied account without presenting it as proven. */
export function gerarMancheteJornal({genero = 'cotidiano', texto, random = Math.random} = {}) {
  const chave = preparar(genero, random), registro = resumo(texto), rotulo = ROTULOS[chave];
  return escolher([
    () => `${rotulo}: ${registro}`,
    () => `Nos registros — ${registro}`,
    () => `Em pauta — ${registro}`,
    () => `${registro} — ${rotulo.toLocaleLowerCase('pt-BR')}`,
  ], random)();
}
