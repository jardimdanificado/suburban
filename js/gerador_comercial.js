// Cada frase precisa fazer sentido sozinha. Não costure fragmentos sorteados.
// Preços seguem a economia do jogo: valores inteiros em centavos.
const repertorio = (chamadas, slogans) => ({chamadas: chamadas.split('|'), slogans: slogans.split('|')});
const CONTEXTOS = {
  alimentacao: repertorio(
    'Faltou alguma coisa pro almoço?|Antes de acender o fogão, confere a despensa.|Passa aqui antes de ir pra cozinha.|Já olhou a lista do mercado?',
    'Panela vazia não faz almoço.|Receita de família também precisa de compra.|O almoço começa antes do fogão.|Pra quem cozinha no dia a dia.'),
  refeicoes: repertorio(
    'Tá na hora de comer.|Bateu a fome? Vem escolher sua refeição.|A pausa pro almoço tá fazendo falta?|Primeiro a comida, depois a correria.',
    'Conversa de barriga vazia não rende.|O almoço também merece uma pausa.|Pra comer sem pular a refeição.|A fome não espera a reunião acabar.'),
  bebidas: repertorio(
    'Qual bebida vai acompanhar a conversa?|Já escolheu o que vai beber?|A conversa tá boa. E a bebida?|Passa aqui e escolhe sua bebida.',
    'Pra pôr a conversa em dia.|O encontro já tem assunto. Falta escolher a bebida.|Conversa comprida também tem pausa.|Cada um escolhe o que vai beber.'),
  moda: repertorio(
    'Vai sair e tá sem saber o que vestir?|Já sabe o que vai vestir?|Vem escolher seu próximo visual.|Qual roupa vai combinar com seu dia?',
    'A roupa de sair também sai do guarda-roupa.|O espelho opina. Quem escolhe é você.|Pra vestir do seu jeito.|Pra sair sem brigar com o guarda-roupa.'),
  limpeza: repertorio(
    'Dia de limpeza por aí?|A louça tá acumulando?|Faltou material pra faxina?|Confere a lista antes de começar a limpeza.',
    'A sujeira não tira folga.|Casa não se limpa no pensamento.|Pra encarar a limpeza do dia a dia.|Faxina adiada continua sendo faxina.'),
  casa: repertorio(
    'Tem um cantinho da casa pedindo atenção?|Já mediu o espaço em casa?|Vem olhar o que cabe na sua casa.|Vai mexer na casa? Começa pela medida.',
    'A casa é sua. O palpite vem de todo mundo.|Pra deixar a casa com a sua cara.|Mudar a casa começa num canto.|Casa arrumada também tem história.'),
  construcao: repertorio(
    'Vai começar a obra?|Faltou material pra reforma?|Confere a medida antes de levar.|A lista da obra tá completa?',
    'A obra não anda só no palpite.|Pra quem põe a mão na obra.|Medir duas vezes também é trabalho.|Reforma no papel não levanta parede.'),
  ferramentas: repertorio(
    'Tem conserto esperando por aí?|Já conferiu o que falta na oficina?|Antes de começar o reparo, olha a ferramenta.|Vai pôr a mão no conserto?',
    'O reparo não se faz sozinho.|Pra quem resolve as coisas na oficina.|Tem parafuso que não sai no grito.|Tem trabalho esperando na bancada.'),
  mobilidade: repertorio(
    'Bora dar uma volta?|Já escolheu como vai circular pelo bairro?|Seu passeio começa por aqui.|Qual vai ser o caminho de hoje?',
    'O caminho de sempre também dá passeio.|Pra ir, voltar e dar mais uma volta.|Tem vida entre a saída e a chegada.|O passeio não acontece parado.'),
  cultura: repertorio(
    'Já escolheu o que vai ler?|Leva uma leitura pra depois.|Uma página antes de dormir?|Vem procurar sua próxima leitura.',
    'Só mais uma página. A gente conhece essa história.|Pra quem gosta de uma boa leitura.|Tem história que a gente leva pra casa.|A conversa continua depois da leitura.'),
  agricultura: repertorio(
    'Vai mexer na horta?|Já conferiu o que falta pro plantio?|Antes de plantar, prepara a terra.|Seu canteiro tá nos planos?',
    'Horta não cresce só de vontade.|Pra quem tem terra pra cuidar.|Canteiro bonito dá trabalho. Quem cuida sabe.|Quem planta também faz lista de compras.'),
  industria: repertorio(
    'Faltou material na produção?|Confere a lista antes de começar o lote.|O que tá faltando na oficina?|Vai produzir? Começa pelos materiais.',
    'Produção parada não termina encomenda.|Pra quem trabalha na produção.|Faltou um material, parou o serviço.|O lote não fica pronto no papel.'),
  saude: repertorio(
    'Dúvida sobre o uso? Pergunte antes de comprar.|Antes de levar, confira as orientações de uso.|Leia as instruções e tire suas dúvidas.|Na dúvida sobre o uso, peça orientação.',
    'Cuidado começa com informação.|Pra cuidar da saúde sem adivinhar.|Saúde não é lugar pra palpite.|Leia as orientações antes de usar.'),
  generico: repertorio(
    'Vem dar uma olhada.|Tá procurando? Pergunta aqui.|Confere antes de levar.|É disso que você tá precisando?',
    'Olha com calma. A escolha é sua.|Se tiver dúvida, pergunta.|Pra levar sem comprar no escuro.|A compra começa com uma olhada.'),
};

const PRODUTOS_POR_CATEGORIA = {
  alimentacao: 'arroz feijao milho mandioca maca banana laranja tomate cebola alface coentro cenoura batata abobora trigo cevada uva leite queijo ovos farinha massa conserva oleo carne_bovina carne_suina carne_ovina carne_caprina carne_ave file_peixe peixe',
  refeicoes: 'pao marmita marmita_simples marmita_rustica marmita_peixe petisco refeicao',
  bebidas: 'cafe suco bebida alcool cerveja vinho tequila',
  moda: 'roupas calcados joias_artesanais',
  limpeza: 'sabao',
  casa: 'moveis ceramica',
  construcao: 'pedra madeira tabuas tijolos areia vidro tinta',
  ferramentas: 'ferramentas faca cesta carrinho',
  mobilidade: 'bicicleta bicicleta_carga patinete patins skate capacete canoe launch ferry cargo',
  cultura: 'livros jornais panfletos',
  agricultura: 'sementes adubo fezes',
  industria: 'carvao minerio ferro argila fibras tecido papel bauxita aluminio aco resina borracha rolamentos quadro plataforma rodas corrente selim pecas botas cordas casco_naval mastros velas ferragens_navais couro la canhamo grao_cafe cana folha_tabaco flor_cannabis lupulo agave',
  saude: 'ervas remedio',
};
const categoriaPorId = new Map(Object.entries(PRODUTOS_POR_CATEGORIA)
  .flatMap(([categoria, ids]) => ids.split(' ').map(id => [id, categoria])));
const perfil = (categoria, ids, chamadas, slogans) => ({categoria, ids: ids.split(' '), ...repertorio(chamadas, slogans)});
const PERFIS = [
  perfil('alimentacao', 'arroz feijao milho mandioca batata abobora trigo cevada farinha massa',
    'Já sabe o que vai pra panela?|Faltou ingrediente pro almoço?|Confere a despensa antes de cozinhar.|Vai fazer aquela receita de família?',
    'Panela vazia não faz almoço.|Receita de cabeça também precisa de ingrediente.|Pra quem cozinha todo dia.|Quem vai cozinhar também passa no mercado.'),
  perfil('alimentacao', 'maca banana laranja uva maracuja caju goiaba manga abacaxi acerola coco',
    'Vai uma fruta?|A fruteira tá vazia?|Já escolheu a fruta do lanche?|Passa aqui antes de fazer a salada de frutas.',
    'A fruteira não se enche sozinha.|Pra levar fruta pro dia a dia.|O lanche também pode vir da fruteira.|Fruta na mesa, conversa na cozinha.'),
  perfil('alimentacao', 'tomate cebola alface coentro cenoura couve pepino pimentao',
    'Já escolheu os ingredientes da receita?|Vai de salada ou refogado?|O que tá faltando no tempero?|Confere a receita antes de ir pra cozinha.',
    'A salada não se monta sozinha.|Tempero de casa também vai na lista.|Pra quem gosta de cozinhar em casa.|Receita sem ingrediente fica só na vontade.'),
  perfil('alimentacao', 'tilapia pacu robalo cavala file_peixe peixe',
    'Vai fazer peixe pro almoço?|Já separou a panela pro peixe?|Qual receita de peixe vai sair daí?|O que vai acompanhar o peixe?',
    'Peixe na lista, receita na cabeça.|Pra mudar o cardápio com peixe.|A conversa começa na cozinha e termina na mesa.|Tem receita de peixe esperando sua panela.'),
  perfil('refeicoes', 'marmita marmita_simples marmita_rustica marmita_peixe petisco refeicao',
    'Bateu a fome? Vem escolher sua refeição.|Tá na hora de comer.|Hoje o almoço ficou pra depois de novo?|Faz uma pausa pra comer.',
    'A fome não espera a reunião acabar.|Conversa de barriga vazia não rende.|Primeiro o almoço. O resto a gente conversa.|Quem trabalha também precisa almoçar.'),
  perfil('refeicoes', 'pao',
    'Passa aqui antes do café.|Faltou pão pro café?|Já sabe o que vai no pão?|Vai levar pão pra casa?',
    'Café sem pão fica só na conversa.|Pão na mesa, assunto não falta.|O café da tarde também tem vez.|Pra acompanhar o café de todo dia.'),
  perfil('bebidas', 'cafe',
    'Vai passar um café?|A conversa tá pedindo café?|Já conferiu se tem café em casa?|Vai um café antes de continuar?',
    'Antes do café, até o bom-dia demora.|Café e conversa: cada um tem seu jeito.|Pra quem não pula a hora do café.|A conversa pode esperar o café ficar pronto.'),
  perfil('bebidas', 'suco',
    'Qual suco vai acompanhar o almoço?|Já escolheu o suco do lanche?|Vai de suco na próxima refeição?|Passa aqui e escolhe seu suco.',
    'Suco na mesa também entra na conversa.|Pra acompanhar o lanche com suco.|O almoço já tá decidido. E o suco?|A pausa também pode ter suco.'),
  perfil('moda', 'calcados',
    'Já sabe o que vai calçar?|Seu calçado já tá gasto?|Qual calçado vai com você?|Vem escolher o que vai nos seus pés.',
    'O pé também participa do visual.|Sapateira vazia não combina com passeio.|Pra calçar do seu jeito.|O visual começa antes do primeiro passo.'),
  perfil('moda', 'joias_artesanais',
    'Qual acessório vai completar o visual?|Já escolheu o detalhe da roupa?|Vai combinar com qual roupa?|Seu visual tá pedindo um detalhe?',
    'Um detalhe também muda o visual.|Pra combinar com seu jeito de vestir.|O espelho opina. O acessório é você que escolhe.|Seu estilo também mora nos detalhes.'),
  perfil('ferramentas', 'cesta carrinho',
    'A compra cresceu. Como vai levar?|Já pensou no transporte das compras?|Tem material pra carregar?|Braço tem limite. Já viu como vai levar as compras?',
    'Pra levar as compras sem contar só com os braços.|Transporte de material também precisa de plano.|A compra termina. O caminho com a carga continua.|Carga na mão merece atenção.'),
  perfil('mobilidade', 'bicicleta patinete patins skate',
    'Bora dar uma volta?|Qual vai ser o caminho do passeio?|Já escolheu como vai circular pelo bairro?|Vai sair pra passear?',
    'Seu caminho de sempre também dá passeio.|Pra ir, voltar e dar mais uma volta.|O passeio começa antes de sair de casa.|Tem vida entre a saída e a chegada.'),
  perfil('mobilidade', 'bicicleta_carga',
    'Tem carga pra levar pelo bairro?|A compra cresceu. Como vai levar?|Já pensou no caminho com as compras?|O transporte da carga tá resolvido?',
    'Pra quem leva mais que a própria mochila.|Carga tem destino. Falta escolher como levar.|A compra acaba. O transporte ainda não.|O caminho com as compras também conta.'),
  perfil('mobilidade', 'canoe launch ferry cargo',
    'Vai fazer a travessia pela água?|Já escolheu a embarcação?|O caminho de hoje passa pela água?|Tem viagem pela água nos planos?',
    'Pra quem tem caminho pela água.|A travessia começa antes de sair da margem.|Cada viagem pede uma embarcação.|Navegar também começa com uma escolha.'),
  perfil('mobilidade', 'capacete',
    'Já conferiu o equipamento antes de sair?|O capacete entrou na lista?|Antes do passeio, lembra da proteção.|Vai circular? Confere a proteção.',
    'A cabeça também vai no passeio.|Pra lembrar da proteção antes da saída.|O passeio começa pelo equipamento.|Tem coisa que se confere antes de ganhar a rua.'),
  perfil('industria', 'rolamentos quadro plataforma rodas corrente selim pecas botas',
    'Faltou peça pra montagem?|A lista de peças tá completa?|Confere os componentes antes de montar.|Qual peça tá faltando no projeto?',
    'Montagem parada não termina projeto.|A última peça também faz falta.|Peça na lista, projeto na bancada.|Peça esquecida vira trabalho dobrado.'),
  perfil('industria', 'cordas casco_naval mastros velas ferragens_navais',
    'O que tá faltando no estaleiro?|Já conferiu os materiais do barco?|A montagem da embarcação tá na lista?|Confere as peças antes de montar o barco.',
    'O barco começa na bancada do estaleiro.|Pra quem põe embarcação na água.|Peça por peça, o barco toma forma.|Montagem naval não se resolve só no desenho.'),
  perfil('industria', 'fibras tecido couro la canhamo',
    'Faltou material pro trabalho com fibras?|Já conferiu o material da oficina?|Vai cortar? Confere a medida do material.|Tem trabalho com fibras esperando por aí?',
    'Material cortado não volta pra medida.|Pra quem trabalha com fibras e tecidos.|Tesoura não aceita arrependimento.|Medida no papel, material na bancada.'),
  perfil('industria', 'ferro minerio bauxita aluminio aco',
    'Tem metal na lista da produção?|Já conferiu a matéria-prima?|O próximo lote tá com os materiais na conta?|Faltou insumo pra produção?',
    'Produção parada não termina encomenda.|Matéria-prima também entra na conta.|Quem trabalha com metal sabe o peso da conta.|Pra quem trabalha com metal na produção.'),
  perfil('industria', 'carvao',
    'O combustível do forno tá na lista?|Já conferiu o que vai pro forno?|Vai começar outra fornada?|Tem combustível pro aquecimento?',
    'Forno não acende só com vontade.|Fogo de conversa não esquenta forno.|Combustível na conta, forno no trabalho.|Pra quem precisa alimentar o forno.'),
  perfil('industria', 'grao_cafe cana folha_tabaco flor_cannabis lupulo agave folha_coca',
    'O próximo lote já tem matéria-prima?|Faltou insumo pro processamento?|Vai começar o beneficiamento?|Já conferiu os insumos do lote?',
    'A conta do processamento começa na matéria-prima.|Lote parado não termina produção.|Pra quem trabalha no beneficiamento.|Sem insumo, o lote fica só na conversa.'),
  perfil('cultura', 'jornais',
    'Já leu as notícias?|O que tá acontecendo na cidade?|Vai levar uma leitura pro caminho?|Tem assunto pra conversa no jornal.',
    'O jornal acaba. A conversa continua.|Pra ler antes de dar palpite.|Notícia também vai na sacola.|Uma página antes de sair por aí.'),
  perfil('cultura', 'panfletos',
    'Tem recado pra pôr no papel?|Vai fazer uma publicação?|Seu texto vai circular por onde?|Já pensou no texto do panfleto?',
    'Recado no papel não depende da memória.|Pra quem tem texto pra compartilhar.|Ideia na cabeça também vira publicação.|O recado começa antes da primeira página.'),
  perfil('industria', 'papel',
    'Tem texto esperando papel?|Já conferiu o material da gráfica?|Vai imprimir? Confere o papel.|O papel da próxima publicação tá na conta?',
    'Texto na cabeça ainda não é página.|Pra quem põe as ideias no papel.|O primeiro rascunho ninguém precisa ver.|Papel na bancada, texto no caminho.'),
  perfil('agricultura', 'fezes',
    'Vai preparar outro lote de adubo?|Tem compostagem nos planos?|Já conferiu os resíduos pro reaproveitamento?|O próximo lote de adubo começa por aqui.',
    'Resíduo também entra na conta do adubo.|Pra quem trabalha com compostagem.|O assunto é fezes. O destino é adubo.|Compostagem não acontece só na conversa.'),
];
const perfilPorId = new Map(PERFIS.flatMap(item => item.ids.map(id => [id, item])));
for (const item of PERFIS) for (const id of item.ids) categoriaPorId.set(id, item.categoria);
export const CATEGORIAS_COMERCIAIS = Object.freeze(Object.keys(CONTEXTOS));
const normalizar = value => String(value ?? '').trim().toLocaleLowerCase('pt-BR')
  .normalize('NFD').replace(/[\u0300-\u036f]/gu, '').replace(/\s+/gu, '_');
const texto = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
const moeda = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(0.999999999, random())) * lista.length)];

function preparar({produto, categoria, random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const dados = typeof produto === 'string' ? {nome: produto} : produto;
  if (!dados || typeof dados !== 'object' || !texto(dados.nome)) throw new TypeError('Informe o nome do produto');
  const categoriaInformada = categoria ?? dados.categoria;
  const grupo = categoriaInformada == null
    ? categoriaPorId.get(normalizar(dados.id ?? dados.nome)) || 'generico'
    : normalizar(categoriaInformada);
  if (!Object.hasOwn(CONTEXTOS, grupo)) throw new RangeError(`Categoria comercial desconhecida: ${categoriaInformada}`);
  const especifico = perfilPorId.get(normalizar(dados.id ?? dados.nome));
  return {nome: texto(dados.nome), frases: especifico?.categoria === grupo ? especifico : CONTEXTOS[grupo], random};
}

/** Marcas arbitrárias não recebem artigo ou concordância inventada. */
export function gerarChamadaComercial(opcoes = {}) {
  const {nome, frases, random} = preparar(opcoes);
  return `${nome}. ${escolher(frases.chamadas, random)}`;
}

export function gerarSloganComercial(opcoes = {}) {
  const {nome, frases, random} = preparar(opcoes);
  return `${nome}. ${escolher(frases.slogans, random)}`;
}

/** Produto e preço vêm primeiro, inclusive na versão compacta dos cartazes. */
export function gerarAnuncioComercial(opcoes = {}) {
  const {preco, estabelecimento} = opcoes;
  if (!Number.isSafeInteger(preco) || preco < 0) throw new RangeError('preco precisa ser um inteiro não negativo em centavos');
  const {nome, frases, random} = preparar(opcoes);
  const valor = moeda.format(preco / 100).replace(/\u00a0/gu, ' '), loja = texto(estabelecimento);
  const frase = escolher([...frases.chamadas, ...frases.slogans], random);
  return `${loja ? `${loja} — ` : ''}${nome} por ${valor}. ${frase}`;
}
