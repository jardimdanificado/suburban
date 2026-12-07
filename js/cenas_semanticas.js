// Quadros de ação com participantes e objetos compatíveis. As frases continuam
// sendo realizadas pelo motor: estes dados delimitam o sentido de cada escolha,
// sem guardar orações prontas ou trocar palavras fora do seu contexto.

const acao = (verbos, objetos, complementos = ['']) => ({verbos, objetos, complementos});
const quadro = (contexto, sujeitos, acoes) => ({contexto, sujeitos, acoes});

const QUADROS = {
  politica: [
    quadro('vida_partidaria', ['Os filiados', 'A direção partidária', 'Os organizadores do partido'], [
      acao(['examinar', 'discutir'], ['as propostas dos filiados', 'as regras da convenção', 'as prioridades do partido']),
      acao(['organizar', 'preparar'], ['as assembleias partidárias', 'as reuniões de filiação', 'os encontros de campanha'], ['', 'na sede partidária']),
      acao(['registrar', 'conferir'], ['as inscrições dos candidatos', 'as atas da convenção', 'as contribuições dos filiados']),
      acao(['distribuir', 'recolher'], ['os panfletos', 'as bandeiras de campanha', 'as faixas do partido']),
    ]),
    quadro('audiencia_publica', ['Os participantes da audiência', 'Os representantes locais', 'Os moradores inscritos'], [
      acao(['apresentar', 'explicar'], ['as demandas da vizinhança', 'os pedidos de melhoria', 'as dificuldades de acesso']),
      acao(['examinar', 'comparar'], ['as alternativas de atendimento', 'as propostas de orçamento', 'as prioridades apresentadas'], ['', 'durante a audiência']),
      acao(['formular', 'registrar'], ['as perguntas', 'as sugestões de mudança', 'os pedidos de informação']),
      acao(['discutir', 'avaliar'], ['o destino dos recursos', 'a distribuição das obras', 'os critérios de prioridade']),
    ]),
    quadro('atividade_legislativa', ['Os vereadores', 'A comissão legislativa', 'Os assessores da câmara'], [
      acao(['examinar', 'revisar'], ['os projetos de lei', 'as emendas ao orçamento', 'os pareceres das comissões']),
      acao(['preparar', 'organizar'], ['as pautas de votação', 'os registros da sessão', 'os relatórios de fiscalização'], ['', 'na câmara municipal']),
      acao(['discutir', 'avaliar'], ['as despesas propostas', 'as regras de contratação', 'os critérios de tributação']),
      acao(['publicar', 'divulgar'], ['os resultados das votações', 'os textos aprovados', 'as datas das sessões']),
    ]),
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
    quadro('coleta_urbana', ['Os coletores', 'A equipe de recolhimento', 'Os trabalhadores da coleta'], [
      acao(['recolher', 'transportar'], ['os sacos de resíduos', 'as caixas descartadas', 'os materiais separados']),
      acao(['conferir', 'registrar'], ['os pontos de coleta', 'as cargas recolhidas', 'os percursos de recolhimento'], ['', 'durante o serviço']),
      acao(['lavar', 'higienizar'], ['os recipientes de coleta', 'os carrinhos de transporte', 'as ferramentas de recolhimento']),
      acao(['organizar', 'planejar'], ['as viagens de coleta', 'a separação das cargas', 'os horários de recolhimento']),
    ]),
    quadro('passagens_elevadas', ['Os construtores', 'A equipe de manutenção', 'Os técnicos de obras'], [
      acao(['inspecionar', 'verificar'], ['os apoios das passarelas', 'os corrimãos das escadas', 'as ligações entre edifícios']),
      acao(['reparar', 'reforçar'], ['os pisos das passagens', 'os guarda-corpos', 'os degraus de acesso'], ['', 'nas passarelas']),
      acao(['examinar', 'medir'], ['a largura das travessias', 'a altura dos apoios', 'a distância entre os acessos']),
      acao(['organizar', 'sinalizar'], ['os caminhos de pedestres', 'as áreas de reparo', 'os acessos provisórios']),
    ]),
    quadro('espacos_internos', ['Os responsáveis pelo prédio', 'A equipe de conservação', 'Os funcionários do edifício'], [
      acao(['inspecionar', 'verificar'], ['as portas de acesso', 'as escadas internas', 'os corredores de circulação']),
      acao(['limpar', 'lavar'], ['os pisos dos corredores', 'os patamares das escadas', 'as áreas de entrada'], ['', 'no edifício']),
      acao(['organizar', 'conferir'], ['as placas dos cômodos', 'os avisos aos visitantes', 'os mapas dos andares']),
      acao(['reparar', 'ajustar'], ['os trincos das portas', 'as dobradiças das janelas', 'os rodapés dos corredores']),
    ]),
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
    quadro('montagem_veiculos', ['Os montadores', 'A equipe de montagem', 'Os operários da fábrica'], [
      acao(['separar', 'conferir'], ['os quadros de bicicleta', 'os conjuntos de rodas', 'as peças do lote']),
      acao(['montar', 'ajustar'], ['os guidões', 'os eixos das rodas', 'os conjuntos de direção'], ['', 'na fábrica']),
      acao(['inspecionar', 'testar'], ['os freios das bicicletas', 'as fixações dos selins', 'os mecanismos de transmissão']),
      acao(['registrar', 'identificar'], ['os lotes de montagem', 'as peças utilizadas', 'os fabricantes dos componentes']),
    ]),
    quadro('ferraria', ['Os ferreiros', 'Os auxiliares da ferraria', 'A equipe metalúrgica'], [
      acao(['aquecer', 'forjar'], ['as barras de ferro', 'as ferragens', 'as ferramentas de corte']),
      acao(['moldar', 'preparar'], ['as peças de metal', 'os suportes de ferro', 'os encaixes metálicos'], ['', 'na ferraria']),
      acao(['examinar', 'verificar'], ['os moldes', 'as dimensões das peças', 'as junções de metal']),
      acao(['separar', 'reaproveitar'], ['as sobras de ferro', 'as aparas metálicas', 'os fragmentos de metal']),
    ]),
    quadro('rotina_profissional', ['Os funcionários', 'Os trabalhadores contratados', 'Os responsáveis pela equipe'], [
      acao(['conferir', 'registrar'], ['as horas trabalhadas', 'os pagamentos de salário', 'os turnos cumpridos']),
      acao(['examinar', 'discutir'], ['as escalas de trabalho', 'os pedidos de folga', 'as mudanças de turno'], ['', 'na empresa']),
      acao(['organizar', 'planejar'], ['as pausas da equipe', 'os horários de entrada', 'a divisão das tarefas']),
      acao(['comparar', 'avaliar'], ['as propostas de emprego', 'as condições de contratação', 'as remunerações oferecidas']),
    ]),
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
    quadro('cunhagem', ['Os trabalhadores da casa da moeda', 'Os responsáveis pela cunhagem', 'A equipe da casa da moeda'], [
      acao(['conferir', 'pesar'], ['os discos de metal', 'as reservas de matéria-prima', 'os lotes de moedas']),
      acao(['preparar', 'inspecionar'], ['os moldes de cunhagem', 'as matrizes', 'os instrumentos de pesagem'], ['', 'na casa da moeda']),
      acao(['registrar', 'contabilizar'], ['as moedas produzidas', 'as remessas ao tesouro', 'as quantidades de metal']),
      acao(['examinar', 'comparar'], ['as marcas das moedas', 'os registros de emissão', 'os pesos dos lotes']),
    ]),
    quadro('comercio_portuario', ['Os agentes do porto', 'Os comerciantes do cais', 'Os responsáveis pelas encomendas'], [
      acao(['conferir', 'registrar'], ['as mercadorias importadas', 'os carregamentos de saída', 'as encomendas externas']),
      acao(['comparar', 'avaliar'], ['as cotações de compra', 'os custos de transporte', 'as condições de fornecimento'], ['', 'no porto']),
      acao(['organizar', 'preparar'], ['as remessas de produtos', 'os documentos de embarque', 'os lotes de exportação']),
      acao(['examinar', 'revisar'], ['os pedidos dos compradores', 'as quantidades encomendadas', 'os prazos de entrega']),
    ]),
    quadro('contabilidade_empresarial', ['Os contadores', 'Os responsáveis pelo negócio', 'Os administradores da empresa'], [
      acao(['registrar', 'contabilizar'], ['os salários pagos', 'os aluguéis do estabelecimento', 'as compras de insumos']),
      acao(['calcular', 'comparar'], ['as margens de venda', 'os custos de cada lote', 'as receitas do período'], ['', 'no escritório']),
      acao(['examinar', 'revisar'], ['os registros de estoque', 'os pagamentos pendentes', 'os comprovantes de despesa']),
      acao(['organizar', 'preparar'], ['os balanços da empresa', 'os relatórios de produção', 'os demonstrativos de despesas']),
    ]),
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
    quadro('hospedagem', ['Os funcionários da hospedaria', 'A equipe de hospedagem', 'Os responsáveis pela pousada'], [
      acao(['preparar', 'organizar'], ['os quartos de hóspedes', 'as camas', 'os espaços de descanso']),
      acao(['lavar', 'trocar'], ['os lençóis', 'as fronhas', 'as toalhas de banho'], ['', 'na hospedaria']),
      acao(['conferir', 'registrar'], ['as reservas de quartos', 'as entradas dos hóspedes', 'os pagamentos das diárias']),
      acao(['apresentar', 'explicar'], ['as regras da hospedagem', 'os horários de entrada', 'as condições de permanência']),
    ]),
    quadro('moradia_compartilhada', ['Os companheiros de moradia', 'Os moradores da casa', 'As pessoas da residência'], [
      acao(['discutir', 'combinar'], ['a divisão do aluguel', 'os horários de descanso', 'o uso da cozinha']),
      acao(['organizar', 'planejar'], ['a limpeza dos cômodos', 'as compras da casa', 'a distribuição dos móveis'], ['', 'em casa']),
      acao(['conferir', 'comparar'], ['as contas da residência', 'as despesas compartilhadas', 'os valores do aluguel']),
      acao(['revisar', 'ajustar'], ['os acordos de convivência', 'as escalas de limpeza', 'os planos de mudança']),
    ]),
    quadro('mobilia_domestica', ['Os moradores', 'As famílias', 'Os responsáveis pela casa'], [
      acao(['escolher', 'comparar'], ['as mesas', 'os armários', 'as camas de madeira']),
      acao(['medir', 'verificar'], ['as dimensões dos cômodos', 'a largura das portas', 'a altura das prateleiras'], ['', 'na residência']),
      acao(['organizar', 'rearrumar'], ['as cadeiras', 'os bancos', 'os móveis do quarto']),
      acao(['limpar', 'conservar'], ['os tampos de madeira', 'as superfícies dos móveis', 'os estofados']),
    ]),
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
    quadro('chegada_crianca', ['Os responsáveis pelo bebê', 'Os familiares', 'Os pais da criança'], [
      acao(['preparar', 'organizar'], ['as roupas do bebê', 'o espaço de descanso', 'os horários de cuidado']),
      acao(['lavar', 'separar'], ['as mantas', 'os panos de cuidado', 'as peças de roupa'], ['', 'em casa']),
      acao(['acompanhar', 'observar'], ['o crescimento da criança', 'os primeiros passos', 'as mudanças na rotina']),
      acao(['dividir', 'combinar'], ['as tarefas de cuidado', 'os turnos de descanso', 'as visitas dos parentes']),
    ]),
    quadro('apoio_no_luto', ['Os familiares', 'Os amigos próximos', 'As pessoas da família'], [
      acao(['compartilhar', 'relembrar'], ['as histórias da pessoa falecida', 'os momentos de convivência', 'as lembranças do convívio']),
      acao(['preparar', 'organizar'], ['a homenagem', 'o encontro de despedida', 'a visita aos parentes'], ['', 'durante o luto']),
      acao(['oferecer', 'combinar'], ['a ajuda com as refeições', 'o acompanhamento dos parentes', 'o apoio nas tarefas da casa']),
      acao(['guardar', 'preservar'], ['as cartas da família', 'os objetos de lembrança', 'os retratos da pessoa falecida']),
    ]),
    quadro('cuidado_compartilhado', ['Os responsáveis pelas crianças', 'Os parentes', 'Os cuidadores da família'], [
      acao(['planejar', 'combinar'], ['os horários de acompanhamento', 'as refeições das crianças', 'as atividades em família']),
      acao(['preparar', 'organizar'], ['as roupas para o passeio', 'os materiais de estudo', 'os objetos de uso diário'], ['', 'na residência']),
      acao(['observar', 'acompanhar'], ['as brincadeiras', 'a aprendizagem das crianças', 'os hábitos de descanso']),
      acao(['discutir', 'revisar'], ['as necessidades dos dependentes', 'a divisão dos cuidados', 'as despesas de alimentação']),
    ]),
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
    quadro('preparo_pescado', ['Os cozinheiros', 'Os auxiliares da cozinha', 'Os preparadores de pescado'], [
      acao(['limpar', 'temperar'], ['os filés de peixe', 'as postas', 'o pescado']),
      acao(['separar', 'pesar'], ['as porções de peixe', 'os ingredientes do caldo', 'os acompanhamentos'], ['', 'na cozinha']),
      acao(['preparar', 'servir'], ['a moqueca', 'o peixe assado', 'o ensopado de peixe']),
      acao(['lavar', 'higienizar'], ['as facas de preparo', 'as tábuas da cozinha', 'os recipientes do pescado']),
    ]),
    quadro('moagem', ['Os moleiros', 'Os trabalhadores do moinho', 'A equipe de moagem'], [
      acao(['separar', 'pesar'], ['os grãos de trigo', 'as sacas de milho', 'os lotes de grãos']),
      acao(['peneirar', 'ensacar'], ['a farinha de trigo', 'a farinha de milho', 'o farelo'], ['', 'no moinho']),
      acao(['examinar', 'inspecionar'], ['as mós', 'as peneiras', 'os recipientes de moagem']),
      acao(['conferir', 'registrar'], ['as quantidades moídas', 'as sacas de farinha', 'os lotes destinados à padaria']),
    ]),
    quadro('refeitorio_popular', ['As cozinheiras do refeitório', 'A equipe do refeitório popular', 'Os auxiliares do refeitório'], [
      acao(['preparar', 'servir'], ['o arroz', 'o feijão', 'os legumes cozidos']),
      acao(['organizar', 'distribuir'], ['as porções do almoço', 'os pratos', 'as marmitas'], ['', 'no refeitório']),
      acao(['conferir', 'registrar'], ['os ingredientes disponíveis', 'as refeições servidas', 'as quantidades de alimento']),
      acao(['limpar', 'higienizar'], ['as mesas do refeitório', 'os utensílios de servir', 'as bancadas de preparo']),
    ]),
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
    quadro('acolhimento_hospitalar', ['Os enfermeiros', 'A equipe do hospital', 'Os profissionais de saúde'], [
      acao(['receber', 'acompanhar'], ['os pacientes', 'os acompanhantes', 'os moradores em atendimento']),
      acao(['examinar', 'verificar'], ['os ferimentos', 'as condições de saúde', 'os sinais de recuperação'], ['', 'no hospital']),
      acao(['preparar', 'organizar'], ['os materiais de curativo', 'as salas de atendimento', 'os instrumentos de cuidado']),
      acao(['registrar', 'revisar'], ['as observações do atendimento', 'os horários dos cuidados', 'os pedidos de acompanhamento']),
    ]),
    quadro('higiene_pessoal', ['Os moradores', 'As famílias', 'Os responsáveis pelo cuidado'], [
      acao(['lavar', 'higienizar'], ['as mãos', 'os utensílios de uso pessoal', 'os recipientes de água']),
      acao(['separar', 'guardar'], ['as toalhas limpas', 'os panos de banho', 'as roupas de uso pessoal'], ['', 'em casa']),
      acao(['organizar', 'planejar'], ['os horários de banho', 'a lavagem das roupas', 'a limpeza dos recipientes']),
      acao(['verificar', 'repor'], ['a água para higiene', 'o sabão', 'os materiais de limpeza pessoal']),
    ]),
    quadro('preparo_medicinal', ['Os farmacêuticos', 'A equipe da farmácia', 'Os preparadores de remédios'], [
      acao(['separar', 'conferir'], ['as ervas medicinais', 'os frascos de preparo', 'as matérias-primas dos remédios']),
      acao(['lavar', 'higienizar'], ['os pilões', 'os recipientes de mistura', 'as bancadas da farmácia'], ['', 'na farmácia']),
      acao(['pesar', 'registrar'], ['as quantidades de ervas', 'as porções preparadas', 'os lotes de remédio']),
      acao(['examinar', 'verificar'], ['as instruções de uso', 'as datas de preparo', 'as condições de armazenamento']),
    ]),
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
    quadro('frete_local', ['Os carregadores', 'A equipe de fretes', 'Os transportadores'], [
      acao(['separar', 'conferir'], ['as encomendas do bairro', 'os volumes de carga', 'os endereços de entrega']),
      acao(['carregar', 'descarregar'], ['os carrinhos de carga', 'as bicicletas de carga', 'as caixas de mercadorias'], ['', 'no depósito']),
      acao(['organizar', 'planejar'], ['as rotas de entrega', 'a sequência de visitas', 'os percursos de transporte']),
      acao(['registrar', 'confirmar'], ['as entregas concluídas', 'os volumes recebidos', 'os pedidos de transporte']),
    ]),
    quadro('aluguel_bicicletas', ['Os atendentes do aluguel', 'A equipe da bicicletaria', 'Os responsáveis pelas bicicletas'], [
      acao(['conferir', 'registrar'], ['as retiradas de bicicletas', 'as devoluções', 'os horários de aluguel']),
      acao(['verificar', 'inspecionar'], ['os pneus', 'os freios', 'os ajustes dos selins'], ['', 'na bicicletaria']),
      acao(['explicar', 'apresentar'], ['as regras do aluguel', 'os cuidados com a bicicleta', 'as condições de devolução']),
      acao(['organizar', 'limpar'], ['as bicicletas devolvidas', 'os suportes de estacionamento', 'as áreas de retirada']),
    ]),
    quadro('construcao_naval', ['Os carpinteiros navais', 'Os trabalhadores do estaleiro', 'A equipe de construção naval'], [
      acao(['montar', 'ajustar'], ['os cascos', 'os mastros', 'as estruturas de madeira']),
      acao(['preparar', 'inspecionar'], ['as velas', 'as cordas de amarração', 'as ferragens navais'], ['', 'no estaleiro']),
      acao(['examinar', 'verificar'], ['as junções do casco', 'as fixações dos mastros', 'as bordas da embarcação']),
      acao(['separar', 'registrar'], ['as tábuas utilizadas', 'as peças de reposição', 'os componentes do barco']),
    ]),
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
    quadro('encadernacao', ['Os encadernadores', 'A equipe da editora', 'Os artesãos do papel'], [
      acao(['dobrar', 'recortar'], ['as folhas de papel', 'as capas', 'os cadernos de impressão']),
      acao(['costurar', 'prensar'], ['as lombadas', 'os conjuntos de páginas', 'os cadernos do livro'], ['', 'na editora']),
      acao(['examinar', 'conferir'], ['a ordem das páginas', 'as margens do texto', 'os títulos impressos']),
      acao(['separar', 'organizar'], ['os exemplares', 'as edições', 'os lotes de publicação']),
    ]),
    quadro('criacao_literaria', ['Os escritores', 'Os autores locais', 'Os participantes da oficina de escrita'], [
      acao(['escrever', 'revisar'], ['os contos', 'as crônicas', 'os poemas']),
      acao(['descrever', 'imaginar'], ['os encontros da história', 'as paisagens do bairro', 'os personagens da narrativa'], ['', 'durante a oficina']),
      acao(['comparar', 'discutir'], ['os estilos de escrita', 'os títulos dos textos', 'as escolhas de palavras']),
      acao(['organizar', 'apresentar'], ['as leituras dos textos', 'as rodas de poesia', 'os encontros com leitores']),
    ]),
    quadro('bastidores_teatro', ['Os atores', 'A equipe do teatro', 'Os participantes do grupo teatral'], [
      acao(['ensaiar', 'revisar'], ['as falas', 'as entradas em cena', 'os movimentos do espetáculo']),
      acao(['preparar', 'organizar'], ['os figurinos', 'os adereços', 'os objetos de cena'], ['', 'no teatro']),
      acao(['examinar', 'ajustar'], ['as cortinas', 'os suportes do cenário', 'as marcações do palco']),
      acao(['discutir', 'planejar'], ['a sequência dos atos', 'os intervalos da apresentação', 'as leituras do roteiro']),
    ]),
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
    quadro('audiencia_judicial', ['Os advogados', 'Os representantes das partes', 'A equipe jurídica'], [
      acao(['examinar', 'comparar'], ['os depoimentos', 'as provas apresentadas', 'os registros da investigação']),
      acao(['preparar', 'organizar'], ['os argumentos da defesa', 'as perguntas às testemunhas', 'os documentos do processo'], ['', 'no tribunal']),
      acao(['apresentar', 'discutir'], ['os pedidos das partes', 'as contestações', 'os termos da decisão']),
      acao(['conferir', 'registrar'], ['as datas das audiências', 'as notificações do processo', 'os pedidos de recurso']),
    ]),
    quadro('restituicao_bens', ['Os agentes responsáveis', 'Os funcionários da delegacia', 'A equipe de restituição'], [
      acao(['examinar', 'conferir'], ['os registros de propriedade', 'os comprovantes de compra', 'os documentos dos bens']),
      acao(['identificar', 'registrar'], ['as bicicletas recuperadas', 'os objetos apreendidos', 'os pertences dos moradores'], ['', 'na delegacia']),
      acao(['preparar', 'organizar'], ['as devoluções aos proprietários', 'os termos de recebimento', 'as entregas de bens']),
      acao(['explicar', 'apresentar'], ['as etapas da devolução', 'os critérios de identificação', 'as condições de retirada']),
    ]),
    quadro('cuidados_custodia', ['Os funcionários da cadeia', 'Os responsáveis pela custódia', 'A equipe de atendimento da cadeia'], [
      acao(['preparar', 'distribuir'], ['as refeições', 'a água potável', 'os materiais de higiene']),
      acao(['inspecionar', 'limpar'], ['os espaços de permanência', 'os recipientes de água', 'as áreas de banho'], ['', 'na cadeia']),
      acao(['conferir', 'registrar'], ['os atendimentos de saúde', 'as necessidades dos presos', 'as entregas de alimentação']),
      acao(['organizar', 'acompanhar'], ['os deslocamentos internos', 'as rotinas de cuidado', 'os horários de descanso']),
    ]),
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
    quadro('triagem_residuos', ['Os trabalhadores da reciclagem', 'A equipe de triagem', 'Os separadores de materiais'], [
      acao(['separar', 'classificar'], ['os cacos de vidro', 'as aparas de papel', 'os fragmentos de metal']),
      acao(['pesar', 'registrar'], ['as cargas de resíduos', 'os lotes reaproveitáveis', 'as quantidades de material'], ['', 'no pátio de triagem']),
      acao(['lavar', 'higienizar'], ['os recipientes reutilizáveis', 'os utensílios de separação', 'as caixas de armazenamento']),
      acao(['organizar', 'preparar'], ['as remessas de vidro', 'os fardos de papel', 'os lotes de metal']),
    ]),
    quadro('abastecimento_agua', ['Os trabalhadores do abastecimento', 'A equipe da rede de água', 'Os técnicos de saneamento'], [
      acao(['inspecionar', 'verificar'], ['as tubulações de água', 'os recipientes de distribuição', 'as válvulas da rede']),
      acao(['limpar', 'lavar'], ['os reservatórios de água', 'os filtros', 'os recipientes de coleta'], ['', 'na estação de abastecimento']),
      acao(['conferir', 'registrar'], ['os volumes distribuídos', 'os níveis de armazenamento', 'as interrupções do fornecimento']),
      acao(['reparar', 'substituir'], ['as conexões danificadas', 'as torneiras', 'os trechos de tubulação']),
    ]),
    quadro('manejo_arvores', ['Os trabalhadores da jardinagem', 'A equipe de manejo', 'Os cuidadores das áreas verdes'], [
      acao(['examinar', 'inspecionar'], ['os galhos das árvores', 'as copas', 'os pontos de poda']),
      acao(['recolher', 'transportar'], ['os troncos cortados', 'as folhas da poda', 'as aparas de vegetação'], ['', 'no parque']),
      acao(['organizar', 'preparar'], ['o replantio das mudas', 'a proteção dos canteiros', 'os cuidados com o solo']),
      acao(['verificar', 'acompanhar'], ['o crescimento das árvores', 'a umidade da terra', 'a recuperação da vegetação']),
    ]),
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
    quadro('producao_bebidas', ['Os produtores de bebidas', 'Os trabalhadores da cervejaria', 'A equipe de produção de bebidas'], [
      acao(['separar', 'pesar'], ['os grãos de cevada', 'as porções de lúpulo', 'os ingredientes do lote']),
      acao(['lavar', 'higienizar'], ['os tonéis', 'os recipientes de preparo', 'as garrafas'], ['', 'na cervejaria']),
      acao(['examinar', 'acompanhar'], ['a fermentação', 'os lotes em preparo', 'as condições dos recipientes']),
      acao(['conferir', 'registrar'], ['as datas de produção', 'as quantidades engarrafadas', 'os lotes de bebida']),
    ]),
    quadro('cultivo_tabaco', ['Os cultivadores de tabaco', 'Os trabalhadores da lavoura', 'A equipe de cultivo'], [
      acao(['selecionar', 'separar'], ['as folhas de tabaco', 'as sementes', 'as mudas']),
      acao(['preparar', 'organizar'], ['os canteiros de tabaco', 'as áreas de secagem', 'os lotes colhidos'], ['', 'na propriedade rural']),
      acao(['examinar', 'acompanhar'], ['o crescimento das mudas', 'as condições da lavoura', 'a secagem das folhas']),
      acao(['conferir', 'registrar'], ['as quantidades colhidas', 'as datas de plantio', 'as remessas de folhas']),
    ]),
    quadro('comercio_regulado', ['Os comerciantes de bebidas', 'Os responsáveis pelo estabelecimento', 'Os atendentes do comércio'], [
      acao(['examinar', 'conferir'], ['as licenças de venda', 'as regras do comércio', 'as condições de armazenamento']),
      acao(['organizar', 'identificar'], ['os lotes de bebidas', 'as embalagens de tabaco', 'os produtos expostos'], ['', 'no estabelecimento']),
      acao(['explicar', 'apresentar'], ['as restrições de venda', 'as informações dos rótulos', 'as regras de atendimento']),
      acao(['registrar', 'contabilizar'], ['as compras de mercadoria', 'as vendas do período', 'as quantidades em estoque']),
    ]),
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
    quadro('barbearia', ['Os barbeiros', 'A equipe da barbearia', 'Os profissionais do salão'], [
      acao(['preparar', 'higienizar'], ['as tesouras', 'os pentes', 'os instrumentos de corte']),
      acao(['examinar', 'comparar'], ['os estilos de cabelo', 'os formatos de corte', 'as referências do cliente'], ['', 'na barbearia']),
      acao(['aparar', 'pentear'], ['os cabelos', 'as franjas', 'os fios da barba']),
      acao(['organizar', 'conferir'], ['os horários de atendimento', 'os pedidos dos clientes', 'os materiais de cuidado']),
    ]),
    quadro('joalheria_artesanal', ['Os artesãos de joias', 'As joalheiras', 'A equipe do ateliê'], [
      acao(['desenhar', 'modelar'], ['os anéis', 'os pingentes', 'os braceletes']),
      acao(['polir', 'lustrar'], ['as peças de metal', 'os adornos', 'as superfícies das joias'], ['', 'no ateliê']),
      acao(['examinar', 'ajustar'], ['os fechos', 'as argolas', 'os encaixes dos adornos']),
      acao(['separar', 'organizar'], ['os fios metálicos', 'as pequenas ferramentas', 'os materiais de acabamento']),
    ]),
    quadro('reparo_vestuario', ['As costureiras', 'Os alfaiates', 'Os responsáveis pelos consertos'], [
      acao(['examinar', 'conferir'], ['as costuras soltas', 'os rasgos', 'as bainhas']),
      acao(['costurar', 'reforçar'], ['os remendos', 'os bolsos', 'as barras das calças'], ['', 'na oficina de costura']),
      acao(['trocar', 'substituir'], ['os botões', 'os forros', 'as tiras de tecido']),
      acao(['medir', 'ajustar'], ['o comprimento das mangas', 'a largura dos punhos', 'a largura das roupas']),
    ]),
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
    quadro('recreacao_parque', ['Os visitantes do parque', 'Os grupos de amigos', 'As famílias do bairro'], [
      acao(['organizar', 'planejar'], ['as brincadeiras ao ar livre', 'os jogos em grupo', 'os passeios pelo parque']),
      acao(['escolher', 'preparar'], ['os lugares de descanso', 'os espaços do piquenique', 'os pontos de encontro'], ['', 'no parque']),
      acao(['observar', 'admirar'], ['as árvores', 'as paisagens', 'os jardins']),
      acao(['compartilhar', 'trocar'], ['as histórias do passeio', 'as ideias de brincadeira', 'as sugestões de lazer']),
    ]),
    quadro('rodas_e_equilibrio', ['Os praticantes', 'Os frequentadores do centro esportivo', 'Os grupos de treino'], [
      acao(['praticar', 'repetir'], ['as manobras de skate', 'os movimentos de patins', 'os exercícios de equilíbrio']),
      acao(['examinar', 'inspecionar'], ['as rodas dos patins', 'as plataformas dos skates', 'os capacetes'], ['', 'no centro esportivo']),
      acao(['organizar', 'planejar'], ['as sequências de treino', 'os circuitos de prática', 'os intervalos de descanso']),
      acao(['demonstrar', 'ensinar'], ['as técnicas de frenagem', 'as posições de equilíbrio', 'os movimentos de curva']),
    ]),
    quadro('jogos_de_mesa', ['Os jogadores', 'Os frequentadores do centro de lazer', 'Os participantes da roda de jogos'], [
      acao(['organizar', 'preparar'], ['as partidas de xadrez', 'as rodadas de dominó', 'os jogos de tabuleiro']),
      acao(['conferir', 'separar'], ['as peças de xadrez', 'as pedras de dominó', 'os tabuleiros'], ['', 'no centro de lazer']),
      acao(['examinar', 'discutir'], ['as jogadas', 'as regras da partida', 'as estratégias dos jogadores']),
      acao(['registrar', 'comparar'], ['os resultados dos jogos', 'as pontuações da rodada', 'os tempos das partidas']),
    ]),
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
    quadro('coleta_domestica_agua', ['Os moradores', 'Os responsáveis pela casa', 'As famílias da vizinhança'], [
      acao(['preparar', 'lavar'], ['os baldes', 'as jarras', 'os recipientes de água']),
      acao(['recolher', 'transportar'], ['a água para consumo', 'a água para higiene', 'a água para a casa'], ['', 'na margem do lago']),
      acao(['conferir', 'organizar'], ['as reservas de água', 'os recipientes cheios', 'os lugares de armazenamento']),
      acao(['planejar', 'discutir'], ['os horários de coleta', 'a divisão do transporte', 'os cuidados com os recipientes']),
    ]),
    quadro('banheiros_publicos', ['Os responsáveis pelos banheiros', 'A equipe de limpeza', 'Os funcionários da manutenção'], [
      acao(['lavar', 'higienizar'], ['os pisos', 'os assentos', 'os lavatórios']),
      acao(['conferir', 'repor'], ['a água dos recipientes', 'o sabão', 'os materiais de higiene'], ['', 'no banheiro público']),
      acao(['recolher', 'transportar'], ['os resíduos do banheiro', 'os recipientes de descarte', 'os materiais usados']),
      acao(['verificar', 'inspecionar'], ['as portas dos sanitários', 'as travas', 'os recipientes de lavagem']),
    ]),
    quadro('visitas_entre_amigos', ['Os amigos', 'Os vizinhos', 'Os parentes em visita'], [
      acao(['combinar', 'planejar'], ['os horários das visitas', 'os encontros da semana', 'os passeios em companhia']),
      acao(['compartilhar', 'trocar'], ['as notícias da família', 'as lembranças dos encontros', 'as ideias para o almoço'], ['', 'durante a visita']),
      acao(['preparar', 'organizar'], ['a mesa do café', 'os lugares para sentar', 'os lanches da tarde']),
      acao(['relembrar', 'comentar'], ['as histórias do bairro', 'os momentos de amizade', 'os encontros antigos']),
    ]),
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
