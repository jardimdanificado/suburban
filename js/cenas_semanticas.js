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
      acao(['receber', 'registrar'], ['as reclamações', 'os elogios', 'as solicitações'], ['', 'durante a reunião']),
      acao(['analisar', 'encaminhar'], ['as demandas', 'as manifestações dos cidadãos', 'os pedidos de esclarecimento']),
      acao(['publicar', 'divulgar'], ['os canais de atendimento', 'os prazos de resposta', 'as orientações ao cidadão']),
    ]),
    quadro('eleicoes', ['A comissão eleitoral', 'Os servidores eleitorais', 'A equipe eleitoral'], [
      acao(['cadastrar', 'registrar'], ['os eleitores', 'os candidatos', 'os voluntários']),
      acao(['verificar', 'checar'], ['as assinaturas', 'os documentos eleitorais', 'os dados do cadastro'], ['', 'na prefeitura']),
      acao(['divulgar', 'publicar'], ['os prazos de inscrição', 'os locais de votação', 'as instruções da eleição']),
    ]),
    quadro('transparencia', ['Os auditores', 'A comissão de fiscalização', 'A controladoria municipal'], [
      acao(['fiscalizar', 'examinar'], ['as licitações', 'os contratos públicos', 'os repasses'], ['', 'durante a auditoria']),
      acao(['identificar', 'apontar'], ['as irregularidades', 'as falhas do contrato', 'os erros na prestação de contas']),
      acao(['divulgar', 'publicar'], ['os pareceres', 'as auditorias', 'os balanços']),
    ]),
    quadro('planejamento_territorial', ['A prefeitura', 'A secretaria de desenvolvimento urbano', 'Os vereadores'], [
      acao(['mapear', 'delimitar'], ['os terrenos residenciais', 'as áreas de produção', 'os perímetros urbanos']),
      acao(['analisar', 'revisar'], ['o plano urbano', 'as normas de ocupação', 'as diretrizes de expansão'], ['', 'durante a reunião']),
      acao(['apresentar', 'discutir'], ['os mapas de ocupação', 'as propostas de expansão', 'os limites de construção']),
    ]),
  ],
  cidade: [
    quadro('manutencao', ['A prefeitura', 'A equipe de manutenção', 'Os trabalhadores'], [
      acao(['reformar', 'recuperar'], ['a praça', 'a calçada', 'as ruas'], ['', 'no bairro']),
      acao(['consertar'], ['os bancos', 'as lamparinas'], ['', 'na praça']),
      acao(['podar'], ['as árvores', 'os arbustos', 'as cercas vivas'], ['', 'nos jardins públicos']),
      acao(['recolher', 'transportar'], ['os galhos', 'as folhas secas', 'as aparas']),
      acao(['examinar', 'avaliar'], ['as copas', 'as raízes', 'os troncos']),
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
    quadro('drenagem', ['Os operários', 'A equipe de drenagem', 'Os técnicos da prefeitura'], [
      acao(['desobstruir', 'limpar'], ['os bueiros', 'as sarjetas', 'as galerias pluviais'], ['', 'nas ruas']),
      acao(['instalar', 'substituir'], ['as tubulações', 'as grelhas', 'os drenos']),
      acao(['inspecionar', 'verificar'], ['as valetas', 'os canais de escoamento', 'as bocas de lobo']),
    ]),
    quadro('acessibilidade', ['A equipe de urbanismo', 'Os engenheiros', 'A secretaria de obras'], [
      acao(['construir', 'adaptar'], ['as rampas', 'os acessos', 'as passarelas']),
      acao(['instalar', 'substituir'], ['os corrimãos', 'os pisos táteis', 'as placas de orientação'], ['', 'nos espaços públicos']),
      acao(['avaliar', 'inspecionar'], ['a inclinação das rampas', 'a largura das passagens', 'a altura dos degraus']),
    ]),
    quadro('iluminacao_publica', ['Os trabalhadores', 'A equipe de iluminação', 'A empresa de abastecimento'], [
      acao(['instalar', 'substituir'], ['as lamparinas', 'os suportes', 'os postes'], ['', 'nas avenidas']),
      acao(['transportar', 'armazenar'], ['o óleo de girassol', 'os recipientes de óleo', 'as reservas de combustível']),
      acao(['programar', 'coordenar'], ['as vistorias noturnas', 'os reparos dos postes', 'as entregas de óleo']),
    ]),
  ],
  trabalho: [
    quadro('equipe', ['Os trabalhadores', 'A equipe', 'Os funcionários'], [
      acao(['organizar'], ['as tarefas', 'o trabalho', 'os horários']),
      acao(['revisar'], ['o planejamento', 'as metas', 'os prazos']),
      acao(['concluir'], ['o serviço', 'a tarefa', 'o trabalho']),
      acao(['inspecionar', 'verificar'], ['os capacetes', 'os cintos de ancoragem', 'as luvas de proteção']),
      acao(['sinalizar', 'identificar'], ['as zonas de risco', 'as rotas de fuga', 'as áreas interditadas'], ['', 'no local de trabalho']),
      acao(['demonstrar', 'ensinar'], ['os procedimentos de evacuação', 'as técnicas de primeiros socorros', 'o uso dos extintores']),
    ]),
    quadro('qualificacao', ['Os trabalhadores', 'A empresa', 'O sindicato'], [
      acao(['oferecer'], ['o curso', 'a oficina', 'o treinamento'], ['', 'para os trabalhadores']),
      acao(['organizar'], ['a formação', 'o curso', 'a oficina']),
      acao(['divulgar'], ['as vagas', 'o calendário de cursos']),
    ]),
    quadro('direitos', ['O sindicato', 'Os trabalhadores', 'Os representantes da equipe'], [
      acao(['discutir'], ['os salários', 'as condições de trabalho', 'a jornada']),
      acao(['negociar'], ['o reajuste', 'os horários', 'o acordo']),
      acao(['avaliar'], ['a proposta', 'as mudanças', 'o contrato']),
    ]),
    quadro('oficina', ['Os mecânicos', 'A equipe da oficina', 'Os aprendizes'], [
      acao(['reparar', 'consertar'], ['as rodas', 'as máquinas', 'as ferramentas'], ['', 'na oficina']),
      acao(['montar', 'desmontar'], ['as engrenagens', 'os suportes', 'os equipamentos de trabalho']),
      acao(['testar', 'verificar'], ['os freios', 'as correntes', 'as peças de reposição']),
    ]),
    quadro('contratacao', ['Os recrutadores', 'A equipe de pessoal', 'Os gestores da empresa'], [
      acao(['examinar', 'avaliar'], ['os currículos', 'as candidaturas', 'as experiências profissionais']),
      acao(['agendar', 'organizar'], ['as entrevistas', 'os testes de seleção', 'as reuniões de contratação'], ['', 'na empresa']),
      acao(['explicar', 'apresentar'], ['os benefícios', 'as responsabilidades do cargo', 'as etapas da seleção']),
    ]),
    quadro('marcenaria', ['Os marceneiros', 'Os carpinteiros', 'A equipe da marcenaria'], [
      acao(['cortar', 'serrar'], ['as tábuas', 'as ripas', 'as chapas de madeira'], ['', 'na marcenaria']),
      acao(['lixar', 'envernizar'], ['os tampos', 'os painéis de madeira', 'as portas']),
      acao(['montar', 'ajustar'], ['as gavetas', 'as prateleiras', 'as estruturas dos móveis']),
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
    quadro('financas', ['Os contadores', 'A equipe financeira', 'Os administradores'], [
      acao(['calcular', 'checar'], ['os juros', 'as parcelas', 'os rendimentos']),
      acao(['registrar', 'contabilizar'], ['os pagamentos', 'os recebimentos', 'as transferências'], ['', 'no escritório']),
      acao(['examinar', 'comparar'], ['os extratos', 'as faturas', 'os comprovantes']),
    ]),
    quadro('abastecimento', ['Os fornecedores', 'A equipe do armazém', 'Os distribuidores'], [
      acao(['receber', 'despachar'], ['as encomendas', 'os carregamentos', 'os lotes de mercadorias'], ['', 'no armazém']),
      acao(['armazenar', 'transportar'], ['as sacas de grãos', 'os fardos', 'as caixas de mantimentos']),
      acao(['checar', 'registrar'], ['os volumes', 'as quantidades', 'as notas fiscais']),
    ]),
    quadro('prestacao_servicos', ['Os prestadores de serviços', 'Os empreendedores', 'A equipe comercial'], [
      acao(['elaborar', 'preparar'], ['as propostas comerciais', 'os orçamentos de serviços', 'os cronogramas de atendimento'], ['', 'no escritório comercial']),
      acao(['negociar', 'avaliar'], ['os prazos de execução', 'as condições de pagamento', 'os contratos de prestação']),
      acao(['emitir', 'registrar'], ['os recibos', 'as notas de serviço', 'as faturas']),
    ]),
    quadro('credito_bancario', ['Os funcionários do banco', 'A equipe financeira', 'Os administradores do banco'], [
      acao(['analisar', 'avaliar'], ['os pedidos de financiamento', 'as garantias', 'os planos de investimento']),
      acao(['calcular', 'simular'], ['as parcelas do empréstimo', 'as taxas de juros', 'os custos do financiamento'], ['', 'durante o atendimento']),
      acao(['explicar', 'apresentar'], ['as modalidades de crédito', 'as regras de concessão', 'as condições de renegociação']),
    ]),
  ],
  moradia: [
    quadro('reforma', ['Os moradores', 'A equipe de obras', 'Os pedreiros'], [
      acao(['reformar'], ['a casa', 'o telhado', 'a cozinha']),
      acao(['consertar'], ['o portão', 'as janelas', 'o encanamento']),
      acao(['pintar'], ['as paredes', 'a fachada', 'os quartos']),
      acao(['aplicar'], ['as mantas asfálticas', 'as argamassas impermeáveis', 'os selantes'], ['', 'durante a reforma']),
      acao(['inspecionar', 'examinar'], ['as fissuras', 'as infiltrações', 'as juntas de dilatação']),
      acao(['vedar', 'reparar'], ['as rachaduras', 'as frestas', 'as juntas de construção']),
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
    quadro('condominio', ['O síndico', 'Os conselheiros do condomínio', 'A administração do edifício'], [
      acao(['organizar', 'programar'], ['a manutenção do telhado', 'a limpeza das escadas', 'a pintura dos corredores']),
      acao(['checar', 'registrar'], ['as taxas do condomínio', 'os pagamentos dos moradores', 'as despesas do edifício']),
      acao(['discutir', 'revisar'], ['o regulamento', 'as regras de convivência', 'o uso dos espaços comuns'], ['', 'na assembleia']),
    ]),
    quadro('construcao', ['Os mestres de obras', 'Os construtores', 'A equipe do canteiro'], [
      acao(['construir', 'reforçar'], ['as fundações', 'os pilares', 'as vigas'], ['', 'no canteiro de obras']),
      acao(['aplicar', 'espalhar'], ['a argamassa', 'o reboco', 'o concreto']),
      acao(['verificar', 'inspecionar'], ['o alinhamento das paredes', 'a estrutura do telhado', 'o encanamento']),
    ]),
    quadro('mudanca', ['Os moradores', 'Os carregadores', 'A equipe de transporte'], [
      acao(['embalar', 'proteger'], ['as louças', 'os móveis', 'os utensílios domésticos']),
      acao(['carregar', 'transportar'], ['as caixas', 'as cadeiras', 'os colchões'], ['', 'durante a mudança']),
      acao(['organizar', 'planejar'], ['o transporte da mobília', 'a sequência de descarregamento', 'a distribuição dos móveis']),
    ]),
  ],
  familia: [
    quadro('rotina', ['A família', 'Os pais', 'Os responsáveis'], [
      acao(['organizar'], ['a rotina', 'os horários', 'as tarefas da casa']),
      acao(['preparar'], ['o almoço', 'o jantar', 'o café da manhã']),
      acao(['planejar'], ['o passeio', 'as férias', 'o encontro de família']),
    ]),
    quadro('cuidado', ['Os pais', 'Os avós', 'Os responsáveis'], [
      acao(['acompanhar'], ['as crianças', 'os filhos', 'os pequenos'], ['', 'na biblioteca']),
      acao(['preparar'], ['o lanche', 'a refeição', 'as roupas das crianças']),
      acao(['organizar'], ['as brincadeiras', 'os brinquedos', 'os horários de estudo']),
    ]),
    quadro('encontro', ['A família', 'Os parentes', 'Os irmãos'], [
      acao(['organizar'], ['o almoço', 'a visita', 'o encontro']),
      acao(['compartilhar'], ['as histórias', 'as lembranças', 'as novidades']),
      acao(['celebrar'], ['o aniversário', 'a chegada do bebê', 'a reunião da família']),
      acao(['organizar', 'catalogar'], ['os retratos', 'os álbuns', 'as cartas antigas']),
      acao(['narrar', 'compartilhar'], ['as lembranças da infância', 'as histórias dos antepassados', 'os costumes da família'], ['', 'durante o encontro']),
      acao(['restaurar', 'preservar'], ['as fotografias', 'os documentos de nascimento', 'os registros de casamento']),
    ]),
    quadro('apoio', ['Os familiares', 'Os cuidadores', 'Os responsáveis pela casa'], [
      acao(['acompanhar', 'auxiliar'], ['os idosos', 'os parentes doentes', 'os avós']),
      acao(['organizar', 'programar'], ['as visitas aos parentes', 'os horários de descanso', 'os turnos de cuidado']),
      acao(['dividir', 'compartilhar'], ['as responsabilidades', 'as despesas da casa', 'as tarefas de cuidado'], ['', 'em família']),
    ]),
    quadro('celebracoes', ['Os primos', 'As tias', 'Os padrinhos'], [
      acao(['preparar', 'decorar'], ['a mesa da festa', 'o salão', 'o bolo de aniversário'], ['', 'antes da festa']),
      acao(['separar', 'distribuir'], ['os convites', 'as lembrancinhas', 'os presentes']),
      acao(['registrar', 'fotografar'], ['a comemoração', 'o reencontro', 'a cerimônia']),
    ]),
    quadro('primeira_infancia', ['Os pais', 'Os cuidadores', 'Os responsáveis pelo bebê'], [
      acao(['esterilizar', 'higienizar'], ['as mamadeiras', 'as chupetas', 'os utensílios do bebê']),
      acao(['preparar', 'organizar'], ['o enxoval', 'o berço', 'a mala da maternidade'], ['', 'em casa']),
      acao(['acompanhar', 'registrar'], ['os primeiros passos', 'as descobertas do bebê', 'os avanços da linguagem']),
    ]),
  ],
  alimentacao: [
    quadro('cozinha', ['Os cozinheiros', 'A equipe de alimentação', 'A família'], [
      acao(['preparar'], ['o almoço', 'a sopa', 'a refeição'], ['', 'na cozinha']),
      acao(['lavar'], ['as verduras', 'os legumes', 'as frutas']),
      acao(['organizar'], ['os ingredientes', 'a despensa', 'os utensílios']),
      acao(['preparar', 'cozinhar'], ['a feijoada', 'a moqueca', 'o ensopado'], ['', 'na cozinha comunitária']),
      acao(['temperar', 'misturar'], ['a farofa', 'o vinagrete', 'o pirão']),
      acao(['servir', 'distribuir'], ['os acarajés', 'as tapiocas', 'o cuscuz']),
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
    quadro('padaria', ['Os padeiros', 'As confeiteiras', 'A equipe da padaria'], [
      acao(['preparar', 'assar'], ['os pães', 'as broas', 'os biscoitos'], ['', 'na padaria']),
      acao(['misturar', 'pesar'], ['a farinha', 'o fermento', 'o açúcar']),
      acao(['embalar', 'vender'], ['as tortas', 'os bolos', 'as rosquinhas']),
    ]),
    quadro('conservacao', ['Os auxiliares da cozinha', 'A equipe do refeitório', 'Os cozinheiros'], [
      acao(['higienizar', 'lavar'], ['os recipientes', 'as tábuas de corte', 'as panelas'], ['', 'na cozinha']),
      acao(['resfriar', 'guardar'], ['o caldo', 'a sobremesa', 'as porções de carne']),
      acao(['verificar', 'registrar'], ['a temperatura dos alimentos', 'a validade das conservas', 'as datas de preparo']),
      acao(['descascar', 'cortar'], ['as mangas', 'os abacaxis', 'as goiabas']),
      acao(['triturar', 'processar'], ['as polpas de frutas', 'os pedaços de manga', 'as rodelas de abacaxi']),
      acao(['envasar', 'embalar'], ['os sucos', 'as geleias', 'as compotas'], ['', 'na cozinha']),
    ]),
  ],
  saude: [
    quadro('atendimento', ['A equipe de saúde', 'Os médicos', 'Os enfermeiros'], [
      acao(['atender'], ['os pacientes', 'as famílias', 'os moradores'], ['', 'no posto de saúde']),
      acao(['avaliar'], ['os sintomas', 'os exames', 'as condições dos pacientes']),
      acao(['acompanhar'], ['o tratamento', 'a recuperação', 'os pacientes']),
      acao(['examinar', 'avaliar'], ['as gengivas', 'os dentes', 'a higiene bucal'], ['', 'durante o atendimento']),
      acao(['esterilizar', 'higienizar'], ['as sondas', 'as pinças', 'os instrumentos de atendimento']),
      acao(['explicar', 'demonstrar'], ['as técnicas de escovação', 'os cuidados com o fio dental', 'as etapas da higiene bucal']),
      acao(['coletar', 'examinar'], ['as amostras de sangue', 'as amostras de saliva', 'o material biológico'], ['', 'na clínica']),
      acao(['higienizar', 'desinfetar'], ['as bancadas', 'os instrumentos', 'os frascos']),
      acao(['registrar', 'checar'], ['os laudos', 'os resultados dos exames', 'as fichas dos pacientes']),
      acao(['avaliar', 'acompanhar'], ['a mobilidade dos pacientes', 'a recuperação dos movimentos', 'o equilíbrio corporal']),
      acao(['ensinar', 'demonstrar'], ['os alongamentos', 'as técnicas de respiração', 'os exercícios de equilíbrio'], ['', 'durante o atendimento']),
      acao(['planejar', 'adaptar'], ['as sessões de acompanhamento', 'as atividades de recuperação', 'os exercícios de fortalecimento']),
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
    quadro('farmacia', ['Os farmacêuticos', 'Os auxiliares da farmácia', 'A equipe da farmácia'], [
      acao(['armazenar', 'organizar'], ['os medicamentos', 'as cartelas de comprimidos', 'os frascos de xarope'], ['', 'na farmácia']),
      acao(['checar', 'verificar'], ['as dosagens', 'as receitas médicas', 'os prazos de validade']),
      acao(['registrar', 'documentar'], ['as dispensações', 'as receitas controladas', 'as movimentações do estoque']),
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
      acao(['instalar'], ['a sinalização', 'os corrimãos', 'as placas']),
      acao(['melhorar'], ['a iluminação', 'o acesso', 'as condições da via']),
    ]),
    quadro('navegacao', ['Os barqueiros', 'A tripulação', 'Os marinheiros'], [
      acao(['transportar', 'levar'], ['os passageiros', 'as encomendas', 'as cargas'], ['', 'pelo rio']),
      acao(['vistoriar', 'inspecionar'], ['os cascos', 'os coletes', 'as amarras']),
      acao(['checar', 'verificar'], ['as marés', 'as rotas', 'as condições do cais']),
      acao(['verificar', 'avaliar'], ['as condições de embarque', 'os acessos ao cais', 'as áreas de desembarque'], ['', 'antes do embarque']),
      acao(['orientar', 'auxiliar'], ['os viajantes', 'os passageiros', 'os turistas']),
      acao(['organizar', 'sinalizar'], ['as filas', 'os acessos às embarcações', 'os pontos de desembarque']),
    ]),
    quadro('oficina_bicicletas', ['Os mecânicos', 'Os reparadores', 'A equipe da bicicletaria'], [
      acao(['lubrificar', 'lavar'], ['as correntes', 'as engrenagens', 'os rolamentos'], ['', 'na bicicletaria']),
      acao(['regular', 'ajustar'], ['os freios', 'as marchas', 'os selins']),
      acao(['testar', 'inspecionar'], ['as rodas', 'os pedais', 'os guidões']),
      acao(['inspecionar', 'vistoriar'], ['os dispositivos de frenagem', 'os cabos dos freios', 'as travas de segurança'], ['', 'na bicicletaria']),
      acao(['testar', 'verificar'], ['os freios', 'os pedais', 'os dispositivos de sinalização']),
      acao(['substituir', 'reparar'], ['as peças das bicicletas', 'os cabos', 'as travas']),
    ]),
  ],
  educacao_cultura: [
    quadro('leitura', ['Os estudantes', 'Os leitores', 'Os moradores'], [
      acao(['escolher'], ['os livros', 'as histórias', 'os textos'], ['', 'na biblioteca']),
      acao(['ler'], ['o livro', 'as histórias', 'os poemas']),
      acao(['compartilhar'], ['as leituras', 'as histórias', 'as descobertas']),
      acao(['catalogar', 'organizar'], ['as fotografias antigas', 'os manuscritos', 'os mapas históricos'], ['', 'na biblioteca']),
      acao(['preservar', 'recuperar'], ['os retratos', 'as gravuras', 'os documentos históricos']),
      acao(['descrever', 'identificar'], ['as peças do acervo', 'os objetos antigos', 'as ferramentas tradicionais']),
      acao(['organizar'], ['as leituras coletivas', 'as atividades de leitura', 'as oficinas de alfabetização']),
      acao(['preparar'], ['o material', 'a apresentação', 'os exercícios de leitura']),
      acao(['acompanhar'], ['o aprendizado', 'a leitura das crianças', 'o estudo dos textos']),
    ]),
    quadro('arte', ['Os artistas', 'O grupo cultural', 'A comunidade'], [
      acao(['organizar'], ['a exposição', 'o espetáculo', 'a apresentação'], ['', 'no centro cultural']),
      acao(['preparar'], ['o cenário', 'a apresentação', 'a mostra']),
      acao(['divulgar'], ['a programação', 'o evento', 'as oficinas']),
      acao(['ensaiar', 'apresentar'], ['as cenas', 'os diálogos', 'os espetáculos'], ['', 'pela manhã']),
      acao(['editar', 'revisar'], ['os roteiros', 'os textos da apresentação', 'as sequências do espetáculo']),
      acao(['preparar', 'organizar'], ['os cenários', 'as cenas externas', 'os materiais da apresentação']),
    ]),
    quadro('musica', ['Os músicos', 'O conjunto musical', 'A orquestra'], [
      acao(['ensaiar', 'tocar'], ['os arranjos', 'as melodias', 'as canções'], ['', 'no auditório']),
      acao(['afinar', 'regular'], ['os instrumentos', 'os violinos', 'os tambores']),
      acao(['organizar', 'preparar'], ['os concertos', 'os recitais', 'os ensaios']),
    ]),
    quadro('pesquisa', ['Os pesquisadores', 'Os entrevistadores', 'A equipe do instituto'], [
      acao(['registrar', 'documentar'], ['as respostas', 'as entrevistas', 'as observações']),
      acao(['analisar', 'comparar'], ['os dados da pesquisa', 'os resultados das entrevistas', 'as opiniões dos eleitores'], ['', 'no instituto']),
      acao(['verificar', 'revisar'], ['os questionários', 'as perguntas', 'os registros da pesquisa']),
    ]),
  ],
  seguranca_justica: [
    quadro('prevencao', ['A guarda municipal', 'Os agentes', 'A equipe de segurança'], [
      acao(['orientar'], ['os moradores', 'os comerciantes', 'os visitantes']),
      acao(['acompanhar'], ['a movimentação', 'os eventos', 'a entrada da biblioteca']),
      acao(['reforçar'], ['a ronda', 'a presença', 'o patrulhamento'], ['', 'no bairro']),
      acao(['inspecionar', 'verificar'], ['os acessos', 'as saídas', 'as rotas de evacuação'], ['', 'durante a vistoria']),
      acao(['demonstrar', 'explicar'], ['os procedimentos de evacuação', 'as técnicas de proteção', 'os cuidados de emergência']),
      acao(['avaliar', 'revisar'], ['os procedimentos de segurança', 'as medidas de proteção', 'os planos de emergência']),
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
      acao(['mapear', 'identificar'], ['as áreas de risco', 'as encostas instáveis', 'as estruturas danificadas'], ['', 'no bairro']),
      acao(['inspecionar', 'avaliar'], ['as passagens seguras', 'as rotas de evacuação', 'os acessos às moradias']),
      acao(['organizar', 'coordenar'], ['os simulados', 'as ações de prevenção', 'as reuniões de emergência']),
    ]),
    quadro('pericia', ['Os peritos', 'Os investigadores', 'A equipe de perícia'], [
      acao(['fotografar', 'documentar'], ['os vestígios', 'as marcas', 'as impressões digitais'], ['', 'no local da ocorrência']),
      acao(['recolher', 'coletar'], ['as amostras', 'os fragmentos', 'as fibras']),
      acao(['analisar', 'examinar'], ['os laudos', 'os registros', 'as evidências']),
    ]),
    quadro('mediacao', ['Os mediadores', 'Os defensores', 'A equipe de conciliação'], [
      acao(['escutar', 'ouvir'], ['as partes', 'as testemunhas', 'os participantes'], ['', 'durante a audiência']),
      acao(['registrar', 'documentar'], ['os compromissos', 'as decisões', 'os termos do acordo']),
      acao(['propor', 'apresentar'], ['as soluções', 'as alternativas', 'os acordos de convivência']),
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
      acao(['observar', 'acompanhar'], ['as mudanças do clima', 'as chuvas', 'os ventos'], ['', 'no parque']),
      acao(['analisar', 'comparar'], ['as condições do tempo', 'a temperatura ambiente', 'a umidade do solo']),
      acao(['divulgar', 'compartilhar'], ['as previsões de chuva', 'os alertas de tempestade', 'os cuidados nos períodos secos']),
    ]),
    quadro('fauna', ['Os biólogos', 'Os guardas florestais', 'Os ambientalistas'], [
      acao(['observar', 'monitorar'], ['as aves', 'os ninhos', 'os animais silvestres'], ['', 'na reserva']),
      acao(['identificar', 'catalogar'], ['as espécies', 'os rastros', 'os abrigos naturais']),
      acao(['proteger', 'preservar'], ['os habitats', 'os corredores ecológicos', 'as áreas de reprodução']),
    ]),
    quadro('saneamento', ['A equipe de saneamento', 'Os técnicos', 'Os trabalhadores da estação'], [
      acao(['lavar', 'desobstruir'], ['os bueiros', 'as tubulações', 'as galerias', 'as conexões das tubulações']),
      acao(['vistoriar', 'inspecionar'], ['os reservatórios', 'as bombas', 'os filtros'], ['', 'na estação de tratamento']),
      acao(['medir', 'verificar'], ['os níveis dos reservatórios', 'a vazão dos canais', 'a pressão da rede']),
    ]),
    quadro('compostagem', ['Os agentes ambientais', 'Os responsáveis pela composteira', 'A equipe de compostagem'], [
      acao(['separar', 'recolher'], ['as cascas de frutas', 'as folhas secas', 'os restos vegetais'], ['', 'no pátio']),
      acao(['misturar', 'revolver'], ['o composto', 'a matéria orgânica', 'o material da composteira']),
      acao(['produzir', 'armazenar'], ['o adubo', 'o húmus', 'o fertilizante orgânico']),
    ]),
  ],
  substancias: [
    quadro('orientacao', ['A equipe de saúde', 'Os agentes de saúde', 'O posto de saúde'], [
      acao(['orientar'], ['os jovens', 'as famílias', 'os moradores']),
      acao(['organizar'], ['a conversa', 'a oficina', 'a campanha de prevenção']),
      acao(['divulgar'], ['as orientações', 'os serviços de apoio', 'os riscos do álcool']),
      acao(['explicar', 'apresentar'], ['os efeitos da nicotina', 'os riscos do tabagismo', 'as consequências do fumo']),
      acao(['organizar', 'coordenar'], ['as rodas de conversa', 'as campanhas educativas', 'os encontros de prevenção'], ['', 'na unidade de saúde']),
      acao(['divulgar', 'publicar'], ['as opções de acompanhamento', 'os contatos dos serviços de apoio', 'as orientações de prevenção']),
    ]),
    quadro('acolhimento', ['A equipe de saúde', 'Os profissionais', 'O serviço de apoio'], [
      acao(['acolher'], ['os pacientes', 'as famílias', 'os moradores']),
      acao(['acompanhar'], ['o tratamento', 'a recuperação', 'os pacientes']),
      acao(['oferecer'], ['o atendimento', 'o apoio', 'a orientação']),
      acao(['organizar', 'coordenar'], ['os encontros de acompanhamento', 'os grupos de escuta', 'as atividades de acolhimento']),
      acao(['escutar', 'ouvir'], ['os relatos', 'as preocupações', 'as expectativas']),
      acao(['planejar', 'preparar'], ['os encaminhamentos', 'as visitas domiciliares', 'os encontros de apoio'], ['', 'com a equipe de saúde']),
    ]),
    quadro('prevencao', ['Os moradores', 'As famílias', 'Os jovens'], [
      acao(['discutir'], ['os riscos do álcool', 'a prevenção', 'o consumo de substâncias']),
      acao(['procurar'], ['o apoio', 'a orientação', 'o atendimento']),
      acao(['compartilhar'], ['as dúvidas', 'as experiências', 'as informações']),
    ]),
    quadro('fiscalizacao', ['Os fiscais', 'A vigilância sanitária', 'A equipe de fiscalização'], [
      acao(['checar', 'verificar'], ['os rótulos', 'as licenças', 'os prazos de validade'], ['', 'durante a fiscalização']),
      acao(['inspecionar', 'vistoriar'], ['os depósitos de bebidas', 'os pontos de venda', 'os estoques de tabaco']),
      acao(['registrar', 'documentar'], ['as irregularidades', 'as apreensões', 'as notificações']),
      acao(['inspecionar', 'verificar'], ['os recipientes de descarte', 'os contentores', 'as caixas de recolhimento'], ['', 'durante a fiscalização']),
      acao(['identificar', 'etiquetar'], ['as embalagens recolhidas', 'os produtos apreendidos', 'os recipientes de armazenamento']),
      acao(['registrar', 'documentar'], ['os volumes recolhidos', 'os encaminhamentos dos resíduos', 'as datas do recolhimento']),
    ]),
  ],
  moda: [
    quadro('costura', ['As costureiras', 'Os artesãos', 'A equipe da oficina'], [
      acao(['cortar'], ['o tecido', 'os moldes', 'as peças']),
      acao(['costurar'], ['as roupas', 'as peças', 'os vestidos']),
      acao(['ajustar'], ['as roupas', 'as medidas', 'os vestidos']),
      acao(['desenhar', 'criar'], ['as estampas florais', 'os ornamentos', 'os padrões geométricos'], ['', 'na oficina']),
      acao(['aplicar', 'reproduzir'], ['as estampas', 'os desenhos', 'os logotipos']),
      acao(['preparar', 'misturar'], ['as tintas', 'os pigmentos', 'os corantes']),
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
    quadro('tecelagem', ['Os tecelões', 'As artesãs', 'A equipe de tecelagem'], [
      acao(['selecionar', 'separar'], ['os fios de algodão', 'os novelos', 'as lãs']),
      acao(['tecer', 'produzir'], ['as mantas', 'os tapetes', 'os cachecóis'], ['', 'na oficina']),
      acao(['combinar', 'escolher'], ['as cores', 'as estampas', 'as texturas']),
    ]),
    quadro('uniformes', ['Os alfaiates', 'As costureiras', 'A equipe da confecção'], [
      acao(['medir', 'checar'], ['as mangas', 'as cinturas', 'os comprimentos']),
      acao(['bordar', 'costurar'], ['os emblemas', 'os brasões', 'as etiquetas']),
      acao(['embalar', 'despachar'], ['os jalecos', 'os aventais', 'os uniformes'], ['', 'na confecção']),
    ]),
    quadro('sapataria', ['Os sapateiros', 'As artesãs do couro', 'A equipe da sapataria'], [
      acao(['cortar', 'recortar'], ['as solas', 'as palmilhas', 'as tiras de couro'], ['', 'na sapataria']),
      acao(['costurar', 'colar'], ['as sandálias', 'as botas', 'os sapatos']),
      acao(['engraxar', 'lustrar'], ['os mocassins', 'os coturnos', 'os calçados de couro']),
    ]),
  ],
  esportes_lazer: [
    quadro('treino', ['Os atletas', 'Os jogadores', 'A equipe'], [
      acao(['organizar'], ['o treino', 'a partida', 'os exercícios']),
      acao(['preparar'], ['os equipamentos', 'a quadra', 'o campo']),
      acao(['praticar'], ['o esporte', 'os exercícios', 'as jogadas']),
      acao(['analisar', 'estudar'], ['as jogadas', 'as estratégias', 'as posições dos jogadores'], ['', 'durante o treino']),
      acao(['organizar', 'preparar'], ['os equipamentos de jogo', 'os circuitos de treino', 'as áreas de jogo']),
      acao(['registrar', 'anotar'], ['as pontuações', 'os resultados', 'os movimentos']),
      acao(['praticar', 'treinar'], ['as largadas', 'as passadas', 'os saltos'], ['', 'durante o treino']),
      acao(['medir', 'registrar'], ['os tempos', 'as distâncias', 'os intervalos']),
      acao(['organizar', 'planejar'], ['as séries de corrida', 'as sessões de aquecimento', 'os circuitos de treinamento']),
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
    quadro('natacao', ['Os moradores', 'As famílias', 'Os amigos'], [
      acao(['praticar', 'demonstrar'], ['as braçadas', 'os movimentos de nado', 'as técnicas de respiração']),
      acao(['inspecionar', 'verificar'], ['as boias', 'os coletes', 'os equipamentos de flutuação']),
      acao(['organizar', 'planejar'], ['os banhos coletivos', 'as sessões de alongamento', 'as atividades aquáticas'], ['', 'no rio']),
    ]),
    quadro('trilhas', ['Os guias', 'Os monitores ambientais', 'Os líderes das caminhadas'], [
      acao(['planejar', 'definir'], ['as rotas', 'os caminhos', 'os pontos de descanso']),
      acao(['verificar', 'checar'], ['as mochilas', 'os cantis', 'os mapas da trilha']),
      acao(['orientar', 'acompanhar'], ['os caminhantes', 'os excursionistas', 'os grupos de visitantes'], ['', 'durante a caminhada']),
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
      acao(['separar', 'classificar'], ['as cartas', 'os envelopes', 'as encomendas'], ['', 'no bairro']),
      acao(['checar', 'verificar'], ['os endereços', 'os destinatários', 'os comprovantes de entrega']),
      acao(['encaminhar', 'distribuir'], ['os pacotes', 'os avisos', 'as correspondências']),
    ]),
    quadro('compras', ['Os moradores', 'As famílias', 'Os vizinhos'], [
      acao(['planejar'], ['as compras', 'as refeições', 'os gastos']),
      acao(['comparar'], ['os preços', 'as ofertas', 'os produtos']),
      acao(['organizar'], ['a lista de compras', 'a despensa', 'os alimentos']),
    ]),
    quadro('pequenos_reparos', ['Os vizinhos', 'Os moradores', 'Os reparadores'], [
      acao(['apertar', 'ajustar'], ['os parafusos', 'as dobradiças', 'as porcas']),
      acao(['trocar', 'substituir'], ['os pavios', 'os trincos', 'as torneiras']),
      acao(['consertar', 'reparar'], ['as gavetas', 'as prateleiras', 'os armários'], ['', 'em casa']),
    ]),
    quadro('lavanderia', ['As lavadeiras', 'Os auxiliares da lavanderia', 'A equipe da lavanderia'], [
      acao(['lavar', 'ensaboar'], ['os lençóis', 'as toalhas', 'as cortinas'], ['', 'na lavanderia']),
      acao(['dobrar', 'empilhar'], ['os cobertores', 'as fronhas', 'os panos']),
      acao(['separar', 'classificar'], ['as roupas claras', 'as peças delicadas', 'os tecidos escuros']),
    ]),
    quadro('animais_domesticos', ['Os tutores', 'Os cuidadores de animais', 'Os responsáveis pelos animais'], [
      acao(['higienizar', 'lavar'], ['os comedouros', 'os bebedouros', 'as caixas de transporte'], ['', 'em casa']),
      acao(['escovar', 'lavar'], ['os cavalos', 'as cabras', 'os filhotes']),
      acao(['organizar', 'planejar'], ['os passeios dos animais', 'os horários de alimentação', 'os cantinhos de descanso']),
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
