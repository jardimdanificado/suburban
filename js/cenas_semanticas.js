// Quadros de ação com participantes e objetos compatíveis. As frases continuam
// sendo realizadas pelo motor: estes dados delimitam o sentido de cada escolha,
// sem guardar orações prontas ou trocar palavras fora do seu contexto.

const acao = (verbos, objetos, complementos = ['']) => ({verbos, objetos, complementos});
const quadro = (contexto, sujeitos, acoes) => ({contexto, sujeitos, acoes});

const QUADROS = {
  politica: [
    quadro('debate', ['O conselho municipal', 'Os vereadores', 'Os representantes do bairro'], [
      acao(['discutir', 'analisar'], ['o orçamento', 'a proposta', 'o projeto'], ['', 'durante a reunião']),
      acao(['revisar'], ['as prioridades', 'as regras', 'as contas'], ['', 'com a comunidade']),
    ]),
    quadro('participacao', ['Os moradores', 'A associação de moradores', 'A comunidade'], [
      acao(['apresentar'], ['as sugestões', 'as reivindicações', 'as propostas']),
      acao(['discutir'], ['as prioridades', 'as necessidades do bairro'], ['', 'na assembleia']),
      acao(['organizar'], ['a reunião', 'o encontro'], ['', 'no bairro']),
    ]),
    quadro('gestao', ['A prefeitura', 'A administração municipal', 'O governo local'], [
      acao(['divulgar', 'publicar'], ['o orçamento', 'o relatório', 'as despesas']),
      acao(['avaliar'], ['os projetos', 'as necessidades do bairro', 'as propostas da comunidade']),
      acao(['revisar'], ['o calendário de obras', 'o plano de governo']),
    ]),
  ],
  cidade: [
    quadro('manutencao', ['A prefeitura', 'A equipe de manutenção', 'Os trabalhadores'], [
      acao(['reformar', 'recuperar'], ['a praça', 'a calçada', 'as ruas'], ['', 'no bairro']),
      acao(['consertar'], ['os bancos', 'as luminárias'], ['', 'na praça']),
    ]),
    quadro('limpeza', ['A equipe de limpeza', 'Os trabalhadores', 'A prefeitura'], [
      acao(['recolher'], ['o lixo', 'os resíduos'], ['', 'no bairro']),
      acao(['limpar'], ['as ruas', 'a praça', 'as calçadas']),
      acao(['organizar'], ['a coleta', 'o serviço de limpeza']),
    ]),
    quadro('convivencia', ['Os moradores', 'A comunidade', 'A associação de moradores'], [
      acao(['organizar'], ['a festa', 'o encontro', 'a reunião'], ['', 'na praça']),
      acao(['cuidar'], null, ['da praça', 'do jardim', 'dos espaços comuns']),
      acao(['discutir'], ['a iluminação', 'a conservação da praça', 'a limpeza das ruas']),
    ]),
  ],
  trabalho: [
    quadro('equipe', ['Os trabalhadores', 'A equipe', 'Os funcionários'], [
      acao(['organizar'], ['as tarefas', 'o trabalho', 'os horários']),
      acao(['revisar'], ['o planejamento', 'as metas', 'os prazos']),
      acao(['concluir'], ['o serviço', 'a tarefa', 'o trabalho']),
    ]),
    quadro('qualificacao', ['A escola técnica', 'A empresa', 'O sindicato'], [
      acao(['oferecer'], ['o curso', 'a oficina', 'o treinamento'], ['', 'para os trabalhadores']),
      acao(['organizar'], ['a formação', 'o curso', 'a oficina']),
      acao(['divulgar'], ['as vagas', 'o calendário de cursos']),
    ]),
    quadro('direitos', ['O sindicato', 'Os trabalhadores', 'Os representantes da equipe'], [
      acao(['discutir'], ['os salários', 'as condições de trabalho', 'a jornada']),
      acao(['negociar'], ['o reajuste', 'os horários', 'o acordo']),
      acao(['avaliar'], ['a proposta', 'as mudanças', 'o contrato']),
    ]),
  ],
  economia: [
    quadro('comercio', ['Os comerciantes', 'A cooperativa', 'O mercado do bairro'], [
      acao(['revisar'], ['os preços', 'os custos', 'os pedidos']),
      acao(['organizar'], ['o estoque', 'as entregas', 'as compras']),
      acao(['divulgar'], ['as ofertas', 'os produtos', 'as promoções']),
    ]),
    quadro('orcamento', ['As famílias', 'Os moradores', 'Os consumidores'], [
      acao(['comparar'], ['os preços', 'as ofertas', 'os custos']),
      acao(['planejar'], ['as compras', 'os gastos', 'o orçamento']),
      acao(['reduzir'], ['as despesas', 'os gastos', 'o desperdício']),
    ]),
    quadro('producao', ['A cooperativa', 'Os produtores', 'As empresas locais'], [
      acao(['organizar'], ['a produção', 'as entregas', 'o estoque']),
      acao(['avaliar'], ['os custos', 'a demanda', 'os resultados']),
      acao(['ampliar'], ['a produção', 'as vendas', 'a distribuição']),
    ]),
  ],
  moradia: [
    quadro('reforma', ['Os moradores', 'A equipe de obras', 'Os pedreiros'], [
      acao(['reformar'], ['a casa', 'o telhado', 'a cozinha']),
      acao(['consertar'], ['o portão', 'as janelas', 'o encanamento']),
      acao(['pintar'], ['as paredes', 'a fachada', 'os quartos']),
    ]),
    quadro('aluguel', ['Os moradores', 'As famílias', 'Os inquilinos'], [
      acao(['avaliar'], ['o contrato', 'as condições do imóvel', 'o valor do aluguel']),
      acao(['negociar'], ['o aluguel', 'o contrato', 'o reajuste']),
      acao(['planejar'], ['a mudança', 'a reforma', 'as despesas']),
    ]),
    quadro('habitacao', ['A prefeitura', 'A associação de moradores', 'A equipe de habitação'], [
      acao(['avaliar'], ['as condições das casas', 'as necessidades das famílias', 'os pedidos de moradia']),
      acao(['acompanhar'], ['a construção', 'as obras', 'o cadastro das famílias']),
      acao(['discutir'], ['a regularização', 'o projeto de moradia', 'o saneamento']),
    ]),
  ],
  familia: [
    quadro('rotina', ['A família', 'Os pais', 'Os responsáveis'], [
      acao(['organizar'], ['a rotina', 'os horários', 'as tarefas da casa']),
      acao(['preparar'], ['o almoço', 'o jantar', 'o café da manhã']),
      acao(['planejar'], ['o passeio', 'as férias', 'o encontro de família']),
    ]),
    quadro('cuidado', ['Os pais', 'Os avós', 'Os responsáveis'], [
      acao(['acompanhar'], ['as crianças', 'os filhos', 'os pequenos'], ['', 'na escola']),
      acao(['preparar'], ['o lanche', 'a refeição', 'as roupas das crianças']),
      acao(['organizar'], ['as brincadeiras', 'os brinquedos', 'os horários de estudo']),
    ]),
    quadro('encontro', ['A família', 'Os parentes', 'Os irmãos'], [
      acao(['organizar'], ['o almoço', 'a visita', 'o encontro']),
      acao(['compartilhar'], ['as histórias', 'as lembranças', 'as novidades']),
      acao(['celebrar'], ['o aniversário', 'a chegada do bebê', 'a reunião da família']),
    ]),
  ],
  alimentacao: [
    quadro('cozinha', ['Os cozinheiros', 'A equipe da cozinha', 'A família'], [
      acao(['preparar'], ['o almoço', 'a sopa', 'a refeição'], ['', 'na cozinha']),
      acao(['lavar'], ['as verduras', 'os legumes', 'as frutas']),
      acao(['organizar'], ['os ingredientes', 'a despensa', 'os utensílios']),
    ]),
    quadro('feira', ['Os feirantes', 'Os produtores', 'A cooperativa'], [
      acao(['vender'], ['as frutas', 'os legumes', 'as verduras'], ['', 'na feira']),
      acao(['organizar'], ['as bancas', 'as entregas', 'os produtos']),
      acao(['separar'], ['os alimentos', 'os pedidos', 'as caixas de frutas']),
    ]),
    quadro('horta', ['Os moradores', 'Os agricultores', 'A comunidade'], [
      acao(['cultivar'], ['as hortaliças', 'as verduras', 'os legumes'], ['', 'na horta']),
      acao(['regar'], ['as plantas', 'os canteiros', 'as mudas']),
      acao(['colher'], ['as verduras', 'os tomates', 'as hortaliças']),
    ]),
  ],
  saude: [
    quadro('atendimento', ['A equipe de saúde', 'Os médicos', 'Os enfermeiros'], [
      acao(['atender'], ['os pacientes', 'as famílias', 'os moradores'], ['', 'no posto de saúde']),
      acao(['avaliar'], ['os sintomas', 'os exames', 'as condições dos pacientes']),
      acao(['acompanhar'], ['o tratamento', 'a recuperação', 'os pacientes']),
    ]),
    quadro('prevencao', ['A equipe de saúde', 'Os agentes de saúde', 'O posto de saúde'], [
      acao(['organizar'], ['a campanha', 'a vacinação', 'as visitas'], ['', 'no bairro']),
      acao(['divulgar'], ['as orientações', 'o calendário de vacinação', 'os horários de atendimento']),
      acao(['orientar'], ['as famílias', 'os moradores', 'os pacientes']),
    ]),
    quadro('cuidados', ['Os moradores', 'As famílias', 'Os pacientes'], [
      acao(['agendar'], ['a consulta', 'os exames', 'o retorno']),
      acao(['seguir'], ['as orientações', 'o tratamento', 'as recomendações médicas']),
      acao(['procurar'], ['o atendimento', 'o posto de saúde', 'a equipe de saúde']),
    ]),
  ],
  mobilidade: [
    quadro('transporte', ['A prefeitura', 'A empresa de transporte', 'A equipe de transporte'], [
      acao(['revisar'], ['os horários', 'as linhas', 'os itinerários']),
      acao(['ampliar'], ['a frota', 'o atendimento', 'as linhas de ônibus']),
      acao(['divulgar'], ['os horários', 'as mudanças', 'os novos itinerários']),
    ]),
    quadro('trajeto', ['Os passageiros', 'Os moradores', 'Os trabalhadores'], [
      acao(['consultar'], ['os horários', 'o mapa', 'os itinerários']),
      acao(['planejar'], ['o trajeto', 'a viagem', 'o percurso']),
      acao(['utilizar'], ['o ônibus', 'a ciclovia', 'o transporte coletivo']),
    ]),
    quadro('vias', ['A equipe de obras', 'A prefeitura', 'Os trabalhadores'], [
      acao(['reformar'], ['a calçada', 'a ciclovia', 'a passagem de pedestres']),
      acao(['instalar'], ['a sinalização', 'os semáforos', 'as placas']),
      acao(['melhorar'], ['a iluminação', 'o acesso', 'as condições da via']),
    ]),
  ],
  educacao_cultura: [
    quadro('escola', ['Os professores', 'A escola', 'A equipe pedagógica'], [
      acao(['organizar'], ['as aulas', 'as atividades', 'a oficina']),
      acao(['preparar'], ['o material', 'a apresentação', 'os exercícios']),
      acao(['acompanhar'], ['os alunos', 'as turmas', 'o aprendizado']),
    ]),
    quadro('leitura', ['Os estudantes', 'Os leitores', 'Os moradores'], [
      acao(['escolher'], ['os livros', 'as histórias', 'os textos'], ['', 'na biblioteca']),
      acao(['ler'], ['o livro', 'as histórias', 'os poemas']),
      acao(['compartilhar'], ['as leituras', 'as histórias', 'as descobertas']),
    ]),
    quadro('arte', ['Os artistas', 'O grupo cultural', 'A comunidade'], [
      acao(['organizar'], ['a exposição', 'o espetáculo', 'a apresentação'], ['', 'no centro cultural']),
      acao(['preparar'], ['o cenário', 'a apresentação', 'a mostra']),
      acao(['divulgar'], ['a programação', 'o evento', 'as oficinas']),
    ]),
  ],
  seguranca_justica: [
    quadro('prevencao', ['A guarda municipal', 'Os agentes', 'A equipe de segurança'], [
      acao(['orientar'], ['os moradores', 'os comerciantes', 'os visitantes']),
      acao(['acompanhar'], ['a movimentação', 'os eventos', 'a entrada da escola']),
      acao(['reforçar'], ['a ronda', 'a presença', 'o patrulhamento'], ['', 'no bairro']),
    ]),
    quadro('justica', ['O conselho', 'A equipe jurídica', 'Os representantes da comunidade'], [
      acao(['analisar'], ['o caso', 'a denúncia', 'os documentos']),
      acao(['avaliar'], ['as provas', 'o pedido', 'os depoimentos']),
      acao(['discutir'], ['o acordo', 'os direitos', 'a solução']),
    ]),
    quadro('comunidade', ['Os moradores', 'A associação de moradores', 'Os comerciantes'], [
      acao(['comunicar'], ['a ocorrência', 'o problema', 'a situação'], ['', 'às autoridades']),
      acao(['solicitar'], ['a iluminação', 'o atendimento', 'a ronda']),
      acao(['organizar'], ['a reunião', 'o encontro', 'a conversa'], ['', 'com a guarda municipal']),
    ]),
  ],
  meio_ambiente: [
    quadro('plantio', ['Os moradores', 'A equipe de jardinagem', 'Os voluntários'], [
      acao(['plantar'], ['as árvores', 'as mudas', 'as flores'], ['', 'no bairro']),
      acao(['regar'], ['as mudas', 'os canteiros', 'as plantas']),
      acao(['recuperar'], ['o jardim', 'a área verde', 'os canteiros']),
    ]),
    quadro('reciclagem', ['Os moradores', 'A cooperativa', 'A equipe de coleta'], [
      acao(['separar'], ['o papel', 'o vidro', 'os materiais recicláveis']),
      acao(['recolher'], ['os resíduos', 'o material reciclável', 'as embalagens']),
      acao(['organizar'], ['a coleta', 'a separação dos resíduos', 'o armazenamento']),
    ]),
    quadro('preservacao', ['A comunidade', 'Os voluntários', 'A equipe ambiental'], [
      acao(['limpar'], ['a margem do rio', 'o parque', 'a praia']),
      acao(['proteger'], ['as nascentes', 'as árvores', 'a vegetação']),
      acao(['acompanhar'], ['a qualidade da água', 'a recuperação do rio', 'o plantio']),
    ]),
  ],
  substancias: [
    quadro('orientacao', ['A equipe de saúde', 'Os agentes de saúde', 'O posto de saúde'], [
      acao(['orientar'], ['os jovens', 'as famílias', 'os moradores']),
      acao(['organizar'], ['a conversa', 'a oficina', 'a campanha de prevenção']),
      acao(['divulgar'], ['as orientações', 'os serviços de apoio', 'os riscos do álcool']),
    ]),
    quadro('acolhimento', ['A equipe de saúde', 'Os profissionais', 'O serviço de apoio'], [
      acao(['acolher'], ['os pacientes', 'as famílias', 'os moradores']),
      acao(['acompanhar'], ['o tratamento', 'a recuperação', 'os pacientes']),
      acao(['oferecer'], ['o atendimento', 'o apoio', 'a orientação']),
    ]),
    quadro('prevencao', ['Os moradores', 'As famílias', 'Os jovens'], [
      acao(['discutir'], ['os riscos do álcool', 'a prevenção', 'o consumo de substâncias']),
      acao(['procurar'], ['o apoio', 'a orientação', 'o atendimento']),
      acao(['compartilhar'], ['as dúvidas', 'as experiências', 'as informações']),
    ]),
  ],
  moda: [
    quadro('costura', ['As costureiras', 'Os artesãos', 'A equipe da oficina'], [
      acao(['cortar'], ['o tecido', 'os moldes', 'as peças']),
      acao(['costurar'], ['as roupas', 'as peças', 'os vestidos']),
      acao(['ajustar'], ['as roupas', 'as medidas', 'os vestidos']),
    ]),
    quadro('loja', ['Os comerciantes', 'A loja do bairro', 'A cooperativa'], [
      acao(['organizar'], ['o estoque', 'a vitrine', 'as peças']),
      acao(['divulgar'], ['a coleção', 'as ofertas', 'os produtos']),
      acao(['vender'], ['as roupas', 'os acessórios', 'os calçados']),
    ]),
    quadro('reuso', ['Os moradores', 'As famílias', 'Os voluntários'], [
      acao(['separar'], ['as roupas', 'os calçados', 'os acessórios']),
      acao(['organizar'], ['a troca de roupas', 'o bazar', 'as doações']),
      acao(['doar'], ['as roupas', 'os casacos', 'os calçados']),
    ]),
  ],
  esportes_lazer: [
    quadro('treino', ['Os atletas', 'Os jogadores', 'A equipe'], [
      acao(['organizar'], ['o treino', 'a partida', 'os exercícios']),
      acao(['preparar'], ['os equipamentos', 'a quadra', 'o campo']),
      acao(['praticar'], ['o esporte', 'os exercícios', 'as jogadas']),
    ]),
    quadro('campeonato', ['O clube', 'A associação esportiva', 'A equipe de organização'], [
      acao(['organizar'], ['o campeonato', 'a partida', 'o torneio']),
      acao(['divulgar'], ['o calendário', 'os resultados', 'as inscrições']),
      acao(['preparar'], ['o campo', 'a quadra', 'os equipamentos']),
    ]),
    quadro('passeio', ['Os moradores', 'As famílias', 'Os amigos'], [
      acao(['planejar'], ['o passeio', 'a caminhada', 'o encontro']),
      acao(['visitar'], ['o parque', 'a praça', 'a praia']),
      acao(['organizar'], ['a brincadeira', 'o piquenique', 'o passeio']),
    ]),
  ],
  cotidiano: [
    quadro('casa', ['Os moradores', 'A família', 'Os irmãos'], [
      acao(['organizar'], ['a casa', 'os armários', 'as tarefas']),
      acao(['preparar'], ['o café', 'o almoço', 'o jantar']),
      acao(['limpar'], ['a cozinha', 'os quartos', 'o quintal']),
    ]),
    quadro('vizinhanca', ['Os vizinhos', 'Os moradores', 'A comunidade'], [
      acao(['organizar'], ['o encontro', 'a reunião', 'a festa'], ['', 'no bairro']),
      acao(['compartilhar'], ['as novidades', 'as ferramentas', 'as receitas']),
      acao(['cuidar'], null, ['do jardim', 'da praça', 'dos espaços comuns']),
    ]),
    quadro('compras', ['Os moradores', 'As famílias', 'Os vizinhos'], [
      acao(['planejar'], ['as compras', 'as refeições', 'os gastos']),
      acao(['comparar'], ['os preços', 'as ofertas', 'os produtos']),
      acao(['organizar'], ['a lista de compras', 'a despensa', 'os alimentos']),
    ]),
  ],
};

function objetoDe(texto) {
  if (texto === null) return null;
  const partes = /^(a|o|as|os) (.+)$/u.exec(texto);
  if (!partes) throw new TypeError(`Objeto sem artigo definido: ${texto}`);
  return {d: partes[1], n: partes[2], g: partes[1].startsWith('a') ? 'f' : 'm'};
}

export function construirCenasSemanticas() {
  return Object.fromEntries(Object.entries(QUADROS).map(([tema, quadros]) => {
    const cenas = [];
    for (const {contexto, sujeitos, acoes} of quadros) {
      for (const s of sujeitos) {
        for (const {verbos, objetos, complementos} of acoes) {
          for (const v of verbos) {
            for (const objeto of objetos || [null]) {
              for (const c of complementos) {
                cenas.push({s, v, o: objetoDe(objeto), c, contexto: `${tema}:${contexto}`, falante: true});
              }
            }
          }
        }
      }
    }
    return [tema, cenas];
  }));
}
