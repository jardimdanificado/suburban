// Nomes próprios compostos por palavras relacionadas. Não descrevem estoque,
// qualidade de atendimento nem características comprovadas de um lugar.
const imagem = (nome, genero) => ({nome, genero});
const imagens = (masculinas, femininas) => [
  ...masculinas.split('|').map(nome => imagem(nome, 'm')),
  ...femininas.split('|').map(nome => imagem(nome, 'f')),
];
const qualidades = (...pares) => pares.map(([m, f = m]) => ({m, f}));

const FAMILIAS = {
  encontro: {
    imagens: imagens('Elo|Laço|Encontro|Abraço|Pátio|Quintal|Recanto|Caminho', 'Roda|Esquina|Praça|Varanda|Partilha|Aliança|Travessia|Morada'),
    qualidades: qualidades(['Comum'], ['Sereno', 'Serena'], ['Aberto', 'Aberta'], ['Amigo', 'Amiga'], ['Novo', 'Nova']),
    complementos: ['da Vila', 'do Bairro', 'da Praça', 'dos Vizinhos', 'do Encontro', 'da Travessia'],
  },
  mesa: {
    imagens: imagens('Trigo|Grão|Forno|Tempero|Cereal|Aroma|Sabor|Pão', 'Mesa|Broa|Farinha|Massa|Receita|Colheita|Espiga|Quitanda'),
    qualidades: qualidades(['Dourado', 'Dourada'], ['da Terra'], ['da Casa'], ['do Campo']),
    complementos: ['da Vila', 'do Quintal', 'da Roça', 'da Colheita', 'da Esquina', 'do Canteiro'],
  },
  cultivo: {
    imagens: imagens('Broto|Canteiro|Pomar|Ramo|Semeio|Grão|Cultivo|Campo', 'Semente|Folha|Raiz|Terra|Horta|Seiva|Safra|Colheita'),
    qualidades: qualidades(['Verde'], ['Novo', 'Nova'], ['Nativo', 'Nativa'], ['da Terra']),
    complementos: ['do Campo', 'da Várzea', 'do Vale', 'do Quintal', 'da Roça', 'da Primavera'],
  },
  oficio: {
    imagens: imagens('Entalhe|Encaixe|Traço|Molde|Ofício|Cinzel|Talho|Arco', 'Forma|Obra|Bancada|Lavra|Fibra|Tábua|Trama|Oficina'),
    qualidades: qualidades(['Novo', 'Nova'], ['Criativo', 'Criativa'], ['Livre'], ['da Terra']),
    complementos: ['da Vila', 'dos Artesãos', 'da Oficina', 'do Bairro', 'das Mãos', 'do Ateliê'],
  },
  tecido: {
    imagens: imagens('Fio|Ponto|Retalho|Laço|Bordado|Tecido|Novelo|Linho', 'Trama|Linha|Costura|Agulha|Renda|Fibra|Estampa|Fita'),
    qualidades: qualidades(['Colorido', 'Colorida'], ['Novo', 'Nova'], ['Livre'], ['Singular']),
    complementos: ['da Vila', 'do Ateliê', 'das Cores', 'da Rua', 'da Estação', 'das Mãos'],
  },
  percurso: {
    imagens: imagens('Passo|Giro|Rumo|Caminho|Pedal|Passeio|Rastro|Trajeto', 'Roda|Volta|Trilha|Rota|Travessia|Passagem|Estrada|Jornada'),
    qualidades: qualidades(['Livre'], ['Novo', 'Nova'], ['Aberto', 'Aberta'], ['Urbano', 'Urbana']),
    complementos: ['da Vila', 'do Bairro', 'da Estrada', 'do Vale', 'da Colina', 'da Travessia'],
  },
  margem: {
    imagens: imagens('Remo|Vento|Porto|Cais|Rio|Riacho|Anzol|Veleiro', 'Vela|Maré|Margem|Correnteza|Canoa|Enseada|Baía|Nascente'),
    qualidades: qualidades(['Sereno', 'Serena'], ['Livre'], ['Azul'], ['Dourado', 'Dourada']),
    complementos: ['do Rio', 'da Margem', 'da Enseada', 'da Barra', 'das Águas', 'do Porto'],
  },
  leitura: {
    imagens: imagens('Verso|Conto|Relato|Caderno|Rascunho|Registro|Poema|Livro', 'Página|Letra|Prosa|Voz|Memória|Crônica|Palavra|Leitura'),
    qualidades: qualidades(['Livre'], ['Aberto', 'Aberta'], ['Plural'], ['Novo', 'Nova']),
    complementos: ['da Vila', 'do Bairro', 'da Praça', 'dos Moradores', 'da Memória', 'do Cotidiano'],
  },
  cuidado: {
    imagens: imagens('Amparo|Apoio|Zelo|Cuidado|Acolhimento|Encontro|Laço|Abraço', 'Vida|Escuta|Presença|Partilha|Morada|Aliança|Roda|Esperança'),
    qualidades: qualidades(['Próximo', 'Próxima'], ['Amigo', 'Amiga'], ['Comum'], ['Sereno', 'Serena']),
    complementos: ['da Vila', 'do Bairro', 'da Praça', 'dos Vizinhos', 'da Comunidade', 'da Vida'],
  },
  agua: {
    imagens: imagens('Riacho|Regato|Córrego|Manancial|Ribeirão|Poço|Rio|Olho d’Água', 'Fonte|Nascente|Bica|Gota|Correnteza|Água|Cisterna|Várzea'),
    qualidades: qualidades(['Claro', 'Clara'], ['Sereno', 'Serena'], ['Azul'], ['da Terra']),
    complementos: ['do Vale', 'da Serra', 'do Campo', 'da Várzea', 'do Bosque', 'da Colina'],
  },
  pedra: {
    imagens: imagens('Barro|Seixo|Rochedo|Granito|Pilar|Esteio|Alicerce|Traço', 'Pedra|Argila|Base|Laje|Viga|Coluna|Obra|Forma'),
    qualidades: qualidades(['Novo', 'Nova'], ['Dourado', 'Dourada'], ['Claro', 'Clara'], ['da Terra']),
    complementos: ['do Vale', 'da Serra', 'do Campo', 'da Colina', 'da Vila', 'da Encosta'],
  },
  paisagem: {
    imagens: imagens('Cedro|Ipê|Angico|Coqueiro|Jacarandá|Bambu|Jatobá|Jequitibá', 'Aroeira|Pitanga|Acácia|Gameleira|Mangueira|Sibipiruna|Palmeira|Embaúba'),
    qualidades: qualidades(['Dourado', 'Dourada'], ['Novo', 'Nova'], ['Nativo', 'Nativa'], ['Verde']),
    complementos: ['do Vale', 'da Serra', 'do Campo', 'da Colina', 'da Várzea', 'do Bosque'],
  },
};

// A ordem separa, por exemplo, oficina de barcos de oficinas terrestres.
const RAMOS = [
  [/pesca|pescador|peixaria|barco|naval|estaleiro|veleria|mastros/u, 'margem'],
  [/padaria|marmit|cozinha|refeitorio|restaurante|moinho de farinha|massas|conservas|petiscaria|sucos/u, 'mesa'],
  [/fazenda|agricola|hort|cultivo|silvicultura|seringal|adubo|hortifruti/u, 'cultivo'],
  [/roupas|confeccao|tecelagem|brecho|sapataria|lavanderia|bandeiras/u, 'tecido'],
  [/mobilidade|biciclet|patinet|skates|transportadora|comercio interno|comercio exterior|estradas/u, 'percurso'],
  [/jornal|grafica|papelaria|encadernacao|pesquisa|escola|biblioteca|shows|teatro/u, 'leitura'],
  [/clinica|farmacia|medic|advocacia|defensoria|acolhimento|cuidado|barbearia|salao/u, 'cuidado'],
  [/agua|saneamento|faxina|lixo|recicl|banheiro|saboaria/u, 'agua'],
  [/construtora|pedreira|mina|barreiro|areeiro|olaria|asfaltamento/u, 'pedra'],
  [/oficina|artesao|marcenaria|serraria|ferramentaria|fundicao|fabrica|ateli|siderurgica|refinaria|cordaria|carpintaria|montadora|vidraria/u, 'oficio'],
  [/moradia|residencial|hotel|pousada|lazer|academia|esportes/u, 'paisagem'],
];
const normalizar = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLocaleLowerCase('pt-BR');
const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(0.999999999, random())) * lista.length)];
const diferentes = (primeira, segunda) => normalizar(primeira) !== normalizar(segunda);

function compor(familia, random, rotulo) {
  const candidatas = familia.imagens.filter(item => diferentes(item.nome, rotulo));
  const item = escolher(candidatas.length ? candidatas : familia.imagens, random);
  const modelo = escolher(['qualidade', 'complemento', 'par', 'simples'], random);
  if (modelo === 'qualidade') return `${item.nome} ${escolher(familia.qualidades, random)[item.genero]}`;
  if (modelo === 'complemento') {
    const complementos = familia.complementos.filter(complemento => !normalizar(complemento).endsWith(` ${normalizar(item.nome)}`));
    return `${item.nome} ${escolher(complementos, random)}`;
  }
  if (modelo === 'par') {
    const pares = familia.imagens.filter(outro => outro !== item && diferentes(outro.nome, rotulo));
    return `${item.nome} e ${escolher(pares, random).nome}`;
  }
  return item.nome;
}

const LUGARES_FEMININOS = new Set(['Vila', 'Ilha', 'Ponta', 'Enseada', 'Costa', 'Pedra', 'Barra', 'Praia', 'Vereda', 'Colina', 'Cachoeira', 'Várzea', 'Travessia', 'Lagoa', 'Baía', 'Chapada', 'Campina', 'Restinga', 'Fonte', 'Comunidade']);
const QUALIDADES_LUGARES = qualidades(['Sereno', 'Serena'], ['Novo', 'Nova'], ['Dourado', 'Dourada'], ['Claro', 'Clara'], ['Formoso', 'Formosa'], ['Antigo', 'Antiga'], ['Verde'], ['Azul']);

/** Compõe um nome de marca ou topônimo, preservando o rótulo do chamador. */
export function gerarNomeLugar({rotulo = '', municipio = false, random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const label = String(rotulo).trim();
  let nome;
  if (municipio) {
    if (random() < .35) {
      const genero = LUGARES_FEMININOS.has(label) ? 'f' : 'm';
      nome = escolher(QUALIDADES_LUGARES, random)[genero];
    } else {
      const familia = escolher([FAMILIAS.paisagem, FAMILIAS.agua, FAMILIAS.pedra], random);
      const item = escolher(familia.imagens.filter(item => diferentes(item.nome, label)), random);
      nome = random() < .5
        ? `${item.genero === 'f' ? 'da' : 'do'} ${item.nome}`
        : `${item.nome} ${escolher(familia.qualidades, random)[item.genero]}`;
    }
  } else {
    const chave = RAMOS.find(([padrao]) => padrao.test(normalizar(label)))?.[1] || 'encontro';
    nome = compor(FAMILIAS[chave], random, label);
  }
  return label ? `${label} ${nome}` : nome;
}
