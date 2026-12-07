// Títulos curtos combinam imagens de uma mesma família. Gênero explícito evita
// que a escolha de uma qualidade altere a concordância do núcleo.
import {imagensDoCatalogo} from './lexico_titulos.js';
const imagem = (texto, genero) => ({texto, genero});
const qualidade = (m, f = m) => ({m, f});

const FAMILIAS = [
  {
    imagens: [
      imagem('Maré', 'f'), imagem('Correnteza', 'f'), imagem('Remanso', 'm'), imagem('Canoa', 'f'),
      imagem('Cais', 'm'), imagem('Travessia', 'f'), imagem('Rio', 'm'), imagem('Riacho', 'm'),
      imagem('Margem', 'f'), imagem('Jangada', 'f'), imagem('Várzea', 'f'), imagem('Barco', 'm'),
      imagem('Rastro', 'm'), imagem('Vela', 'f'), imagem('Horizonte', 'm'), imagem('Enseada', 'f'),
      imagem('Mar', 'm'), imagem('Água', 'f'), imagem('Areia', 'f'), imagem('Farol', 'm'),
      imagem('Sereia', 'f'), imagem('Boiúna', 'f'), imagem('Caribe', 'm'), imagem('Caminho', 'm'),
    ],
    qualidades: [
      qualidade('sereno', 'serena'), qualidade('distante'), qualidade('antigo', 'antiga'),
      qualidade('esquecido', 'esquecida'), qualidade('quieto', 'quieta'), qualidade('aberto', 'aberta'),
    ],
    complementos: ['ao amanhecer', 'sob a neblina', 'depois da chuva', 'na luz da tarde', 'entre céu e água', 'ao vento sul'],
  },
  {
    imagens: [
      imagem('Janela', 'f'), imagem('Muro', 'm'), imagem('Esquina', 'f'), imagem('Quintal', 'm'),
      imagem('Telhado', 'm'), imagem('Rua', 'f'), imagem('Varanda', 'f'), imagem('Calçada', 'f'),
      imagem('Porta', 'f'), imagem('Praça', 'f'), imagem('Beco', 'm'), imagem('Fresta', 'f'),
      imagem('Ponte', 'f'), imagem('Casa', 'f'), imagem('Bairro', 'm'), imagem('Pátio', 'm'),
      imagem('Passagem', 'f'),
    ],
    qualidades: [
      qualidade('aberto', 'aberta'), qualidade('antigo', 'antiga'), qualidade('esquecido', 'esquecida'),
      qualidade('silencioso', 'silenciosa'), qualidade('colorido', 'colorida'), qualidade('vazio', 'vazia'),
    ],
    complementos: ['ao entardecer', 'sob a chuva', 'entre sombras', 'depois da feira', 'sem endereço', 'na hora azul'],
  },
  {
    imagens: [
      imagem('Flor', 'f'), imagem('Raiz', 'f'), imagem('Semente', 'f'), imagem('Folha', 'f'),
      imagem('Cajueiro', 'm'), imagem('Aroeira', 'f'), imagem('Dendê', 'm'), imagem('Mangue', 'm'),
      imagem('Palmeiral', 'm'), imagem('Mandacaru', 'm'), imagem('Girassol', 'm'), imagem('Bromélia', 'f'),
      imagem('Coqueiro', 'm'), imagem('Pitanga', 'f'), imagem('Caju', 'm'), imagem('Broto', 'm'),
      imagem('Árvore', 'f'), imagem('Terra', 'f'), imagem('Calango', 'm'), imagem('Aratu', 'm'),
    ],
    qualidades: [
      qualidade('novo', 'nova'), qualidade('solitário', 'solitária'), qualidade('silencioso', 'silenciosa'),
      qualidade('esquecido', 'esquecida'), qualidade('vivo', 'viva'), qualidade('pequeno', 'pequena'),
    ],
    complementos: ['depois da chuva', 'ao sol', 'à beira do rio', 'no quintal', 'antes da estiagem', 'ao vento'],
  },
  {
    imagens: [
      imagem('Argila', 'f'), imagem('Barro', 'm'), imagem('Madeira', 'f'), imagem('Ferro', 'm'),
      imagem('Pedra', 'f'), imagem('Fio', 'm'), imagem('Renda', 'f'), imagem('Bordado', 'm'),
      imagem('Cestaria', 'f'), imagem('Costura', 'f'), imagem('Azulejo', 'm'), imagem('Cerâmica', 'f'),
      imagem('Trama', 'f'), imagem('Entalhe', 'm'), imagem('Olaria', 'f'), imagem('Ferrugem', 'f'),
      imagem('Linha', 'f'), imagem('Espelho', 'm'),
    ],
    qualidades: [
      qualidade('bruto', 'bruta'), qualidade('antigo', 'antiga'), qualidade('inacabado', 'inacabada'),
      qualidade('delicado', 'delicada'), qualidade('esquecido', 'esquecida'), qualidade('vivo', 'viva'),
    ],
    complementos: ['entre as mãos', 'na bancada', 'ao fim do trabalho', 'sob a poeira', 'nas marcas do tempo', 'à espera de forma'],
  },
  {
    imagens: [
      imagem('Rosto', 'm'), imagem('Gesto', 'm'), imagem('Abraço', 'm'), imagem('Roda', 'f'),
      imagem('Conversa', 'f'), imagem('Retrato', 'm'), imagem('Reencontro', 'm'), imagem('Visita', 'f'),
      imagem('Companhia', 'f'), imagem('Partilha', 'f'), imagem('Despedida', 'f'), imagem('Espera', 'f'),
      imagem('Presença', 'f'), imagem('Afeto', 'm'), imagem('Riso', 'm'), imagem('Cuidado', 'm'),
      imagem('Encontro', 'm'), imagem('Desejo', 'm'),
    ],
    qualidades: [
      qualidade('quieto', 'quieta'), qualidade('breve'), qualidade('distante'),
      qualidade('inesperado', 'inesperada'), qualidade('antigo', 'antiga'), qualidade('cotidiano', 'cotidiana'),
    ],
    complementos: ['na varanda', 'ao cair da tarde', 'entre vizinhos', 'à mesa', 'antes da partida', 'na porta de casa'],
  },
  {
    imagens: [
      imagem('Memória', 'f'), imagem('Lembrança', 'f'), imagem('Silêncio', 'm'), imagem('Ausência', 'f'),
      imagem('Saudade', 'f'), imagem('Vestígio', 'm'), imagem('Eco', 'm'), imagem('Infância', 'f'),
      imagem('História', 'f'), imagem('Cantiga', 'f'), imagem('Nome', 'm'), imagem('Segredo', 'm'),
      imagem('Promessa', 'f'), imagem('Sonho', 'm'), imagem('Relato', 'm'), imagem('Distância', 'f'),
      imagem('Tempo', 'm'),
    ],
    qualidades: [
      qualidade('antigo', 'antiga'), qualidade('partido', 'partida'), qualidade('perdido', 'perdida'),
      qualidade('repetido', 'repetida'), qualidade('guardado', 'guardada'), qualidade('esquecido', 'esquecida'),
    ],
    complementos: ['sem data', 'de outros dias', 'à porta de casa', 'ao entardecer', 'no fundo da gaveta', 'entre cartas'],
  },
  {
    imagens: [
      imagem('Amanhecer', 'm'), imagem('Entardecer', 'm'), imagem('Aurora', 'f'), imagem('Crepúsculo', 'm'),
      imagem('Claridade', 'f'), imagem('Luz', 'f'), imagem('Sombra', 'f'), imagem('Manhã', 'f'),
      imagem('Noite', 'f'), imagem('Chuva', 'f'), imagem('Vento', 'm'), imagem('Bruma', 'f'),
      imagem('Orvalho', 'm'), imagem('Mormaço', 'm'), imagem('Poeira', 'f'), imagem('Céu', 'm'),
      imagem('Cor', 'f'), imagem('Fogo', 'm'), imagem('Pôr do sol', 'm'), imagem('Vento sul', 'm'),
    ],
    qualidades: [
      qualidade('tênue'), qualidade('quieto', 'quieta'), qualidade('distante'),
      qualidade('passageiro', 'passageira'), qualidade('lento', 'lenta'), qualidade('dourado', 'dourada'),
    ],
    complementos: ['entre telhados', 'sobre o rio', 'na janela', 'de verão', 'por um instante', 'sobre a terra'],
  },
  {
    imagens: [
      imagem('Batuque', 'm'), imagem('Ritmo', 'm'), imagem('Passo', 'm'), imagem('Dança', 'f'),
      imagem('Fandango', 'm'), imagem('Festa', 'f'), imagem('Tambor', 'm'), imagem('Cantoria', 'f'),
      imagem('Melodia', 'f'), imagem('Compasso', 'm'), imagem('Balanço', 'm'), imagem('Cortejo', 'm'),
      imagem('Assobio', 'm'), imagem('Sussurro', 'm'), imagem('Voz', 'f'), imagem('Celebração', 'f'),
      imagem('Ruído', 'm'),
    ],
    qualidades: [
      qualidade('distante'), qualidade('livre'), qualidade('noturno', 'noturna'),
      qualidade('lento', 'lenta'), qualidade('vivo', 'viva'), qualidade('solitário', 'solitária'),
    ],
    complementos: ['pela rua', 'na roda', 'sob o céu', 'ao longe', 'entre corpos', 'na madrugada'],
  },
  {
    imagens: [
      imagem('Cocada', 'f'), imagem('Pão', 'm'), imagem('Café', 'm'), imagem('Feira', 'f'),
      imagem('Banquete', 'm'), imagem('Mesa', 'f'), imagem('Pote', 'm'), imagem('Tigela', 'f'),
      imagem('Tempero', 'm'), imagem('Farinha', 'f'), imagem('Cesta', 'f'), imagem('Fruta', 'f'),
      imagem('Moenda', 'f'), imagem('Colheita', 'f'), imagem('Receita', 'f'), imagem('Doçura', 'f'),
    ],
    qualidades: [
      qualidade('partilhado', 'partilhada'), qualidade('caseiro', 'caseira'), qualidade('inesquecível'),
      qualidade('cotidiano', 'cotidiana'), qualidade('simples'), qualidade('ancestral'),
    ],
    complementos: ['na memória', 'entre aromas', 'em dia de festa', 'ao meio-dia', 'na cozinha', 'em família'],
  },
];

const familia = (masculinos, femininos, qualidades, complementos) => ({
  imagens: [...masculinos.split('|').map(item => imagem(item, 'm')), ...femininos.split('|').map(item => imagem(item, 'f'))],
  qualidades, complementos: complementos.split('|'),
});
FAMILIAS.push(
  familia('Canteiro|Sulco|Pomar|Arado|Plantio|Semeio|Terreiro|Ramo|Grão|Broto',
    'Horta|Safra|Roça|Colheita|Enxada|Sementeira|Seiva|Lavoura|Palha|Espiga',
    [qualidade('novo', 'nova'), qualidade('fecundo', 'fecunda'), qualidade('paciente'), qualidade('maduro', 'madura'), qualidade('silencioso', 'silenciosa'), qualidade('antigo', 'antiga')],
    'antes da colheita|sob a terra|depois do plantio|no começo das chuvas|entre raízes|ao pé da serra'),
  familia('Alicerce|Andaime|Tijolo|Pilar|Prumo|Ladrilho|Reboco|Seixo|Chão|Patamar',
    'Viga|Coluna|Laje|Argamassa|Obra|Escada|Fachada|Soleira|Parede|Telha',
    [qualidade('inacabado', 'inacabada'), qualidade('antigo', 'antiga'), qualidade('novo', 'nova'), qualidade('exposto', 'exposta'), qualidade('irregular'), qualidade('partilhado', 'partilhada')],
    'entre poeira e barro|antes da morada|ao fim da obra|sob o céu aberto|nas marcas das mãos|à espera de abrigo'),
  familia('Retalho|Novelo|Linho|Ponto|Avesso|Vinco|Laço|Botão|Pano|Vestido',
    'Agulha|Bainha|Fita|Estampa|Dobra|Manga|Barra|Costura|Renda|Trama',
    [qualidade('colorido', 'colorida'), qualidade('gasto', 'gasta'), qualidade('delicado', 'delicada'), qualidade('guardado', 'guardada'), qualidade('solto', 'solta'), qualidade('inacabado', 'inacabada')],
    'do lado de dentro|entre fios|na caixa de costura|depois da festa|à luz da janela|entre as mãos'),
  familia('Caderno|Livro|Verso|Conto|Poema|Rascunho|Manuscrito|Registro|Bilhete|Enredo',
    'Página|Letra|Prosa|Crônica|Fábula|Leitura|Escrita|Margem|Tinta|Palavra',
    [qualidade('inédito', 'inédita'), qualidade('incompleto', 'incompleta'), qualidade('guardado', 'guardada'), qualidade('livre'), qualidade('anônimo', 'anônima'), qualidade('rasurado', 'rasurada')],
    'à margem do relato|entre folhas|no canto da página|antes do ponto final|na gaveta|em voz baixa'),
  familia('Amparo|Apoio|Zelo|Alento|Repouso|Acolhimento|Abraço|Cuidado|Leito|Gesto',
    'Escuta|Presença|Espera|Vigília|Convalescença|Mão|Companhia|Pausa|Partilha|Visita',
    [qualidade('próximo', 'próxima'), qualidade('silencioso', 'silenciosa'), qualidade('atento', 'atenta'), qualidade('cotidiano', 'cotidiana'), qualidade('demorado', 'demorada'), qualidade('delicado', 'delicada')],
    'junto ao leito|entre dois silêncios|à porta de casa|durante a espera|ao alcance das mãos|depois da partida'),
  familia('Pedal|Giro|Trajeto|Percurso|Passeio|Rastro|Passo|Guidão|Selim|Desvio',
    'Bicicleta|Roda|Trilha|Estrada|Rota|Volta|Jornada|Passagem|Travessia|Encruzilhada',
    [qualidade('livre'), qualidade('lento', 'lenta'), qualidade('distante'), qualidade('interrompido', 'interrompida'), qualidade('cotidiano', 'cotidiana'), qualidade('inesperado', 'inesperada')],
    'na volta para casa|antes da curva|no fim da rua|entre ida e volta|ao nascer do dia|sem pressa'),
  familia('Luto|Lenço|Vestígio|Nome|Retrato|Adeus|Silêncio|Cortejo|Vazio|Rito',
    'Ausência|Despedida|Saudade|Flor|Vigília|Lembrança|Carta|Lágrima|Prece|Permanência',
    [qualidade('guardado', 'guardada'), qualidade('demorado', 'demorada'), qualidade('quieto', 'quieta'), qualidade('íntimo', 'íntima'), qualidade('antigo', 'antiga'), qualidade('compartilhado', 'compartilhada')],
    'depois do adeus|entre flores|na cadeira vazia|junto ao retrato|em voz baixa|ao cair da tarde'),
  familia('Voto|Acordo|Conselho|Debate|Pacto|Direito|Mandato|Mutirão|Encontro|Testemunho',
    'Assembleia|Urna|Faixa|Palavra|Escuta|Praça|Escolha|Partilha|Proposta|Reunião',
    [qualidade('coletivo', 'coletiva'), qualidade('aberto', 'aberta'), qualidade('público', 'pública'), qualidade('inacabado', 'inacabada'), qualidade('plural'), qualidade('comum')],
    'na roda da praça|entre tantas vozes|ao alcance de todos|antes da escolha|no centro da conversa|em dia de reunião'),
  familia('Jogo|Campo|Pátio|Lance|Salto|Passeio|Compasso|Riso|Intervalo|Movimento',
    'Bola|Roda|Brincadeira|Corrida|Dança|Pausa|Disputa|Torcida|Festa|Partida',
    [qualidade('livre'), qualidade('leve'), qualidade('improvisado', 'improvisada'), qualidade('breve'), qualidade('compartilhado', 'compartilhada'), qualidade('inesperado', 'inesperada')],
    'no fim da tarde|depois do trabalho|em dia de descanso|entre amigos|no pátio|antes da chuva'),
);

const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(0.999999999, random())) * lista.length)];
const minuscula = valor => valor.charAt(0).toLocaleLowerCase('pt-BR') + valor.slice(1);

/** Gera uma imagem poética, compartilhada pelo editor e pelas obras espontâneas. */
export function gerarTituloArte({random = Math.random, tema = null} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const familia = escolher(FAMILIAS, random);
  const principal = escolher(familia.imagens, random);
  let formato = random();
  // O dicionário inteiro volta a fornecer os núcleos. As famílias autorais
  // continuam nas construções com atributos e cenas, sem fechar o repertório.
  if (formato < .68) {
    const imagens = tema == null ? imagensDoCatalogo() : imagensDoCatalogo(tema);
    const imagem = escolher(imagens, random);
    if (imagem) {
      if (formato < .272) return imagem.texto;
      const assunto = escolher(imagem.temas, random);
      const outras = imagensDoCatalogo(assunto).filter(item => item.texto !== imagem.texto
        && !item.texto.startsWith(`${imagem.texto} `) && !imagem.texto.startsWith(`${item.texto} `)
        && item.texto.length + imagem.texto.length <= 61);
      const outra = escolher(outras, random);
      return outra ? `${imagem.texto} · ${minuscula(outra.texto)}` : imagem.texto;
    }
    return principal.texto;
  }
  // O ramo autoral conserva todos os formatos, com suas proporções internas.
  formato = (formato - .68) / .32;
  if (formato < .18) return principal.texto;
  if (formato < .48) {
    const atributo = escolher(familia.qualidades, random)[principal.genero];
    return `${principal.texto} ${atributo}`;
  }
  if (formato < .78) return `${principal.texto} ${escolher(familia.complementos, random)}`;
  if (formato < .90) {
    const outra = escolher(familia.imagens.filter(item => item !== principal
      && !item.texto.startsWith(`${principal.texto} `) && !principal.texto.startsWith(`${item.texto} `)), random);
    return `${principal.texto} · ${outra.texto}`;
  }
  if (formato >= .96) {
    const outra = escolher(familia.imagens.filter(item => item !== principal
      && !item.texto.startsWith(`${principal.texto} `) && !principal.texto.startsWith(`${item.texto} `)), random);
    if (formato < .98) return `Entre ${principal.genero === 'f' ? 'a' : 'o'} ${minuscula(principal.texto)} e ${outra.genero === 'f' ? 'a' : 'o'} ${minuscula(outra.texto)}`;
    return `${principal.texto}: ${minuscula(outra.texto)} ${escolher(familia.qualidades, random)[outra.genero]}`;
  }
  const atributo = escolher(familia.qualidades, random)[principal.genero];
  return `${principal.texto} ${atributo} ${escolher(familia.complementos, random)}`;
}
