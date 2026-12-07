// Títulos curtos combinam imagens de uma mesma família. Gênero explícito evita
// que a escolha de uma qualidade altere a concordância do núcleo.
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

const escolher = (lista, random) => lista[Math.floor(Math.max(0, Math.min(0.999999999, random())) * lista.length)];

/** Gera uma imagem poética, compartilhada pelo editor e pelas obras espontâneas. */
export function gerarTituloArte({random = Math.random} = {}) {
  if (typeof random !== 'function') throw new TypeError('random precisa ser uma função');
  const familia = escolher(FAMILIAS, random);
  const principal = escolher(familia.imagens, random);
  const formato = random();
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
  const atributo = escolher(familia.qualidades, random)[principal.genero];
  return `${principal.texto} ${atributo} ${escolher(familia.complementos, random)}`;
}
