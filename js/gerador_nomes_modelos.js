const FAMILIAS = {
  bicicleta: ['Pedal', 'Roda', 'Caminho', 'Vereda', 'Passeio', 'Rota', 'Volta', 'Trilha', 'Travessa', 'Alameda', 'Horizonte', 'Encontro', 'Jornada', 'Circuito', 'Viela', 'Passagem'],
  bicicleta_carga: ['Feira', 'Mercado', 'Ofício', 'Oficina', 'Mutirão', 'Colheita', 'Abastecimento', 'Lavoura', 'Entrega', 'Circuito', 'Caminho', 'Rota', 'Armazém', 'Celeiro', 'Quitanda', 'Caravana'],
  carrinho: ['Oficina', 'Obra', 'Horta', 'Lavoura', 'Colheita', 'Mutirão', 'Feira', 'Armazém', 'Canteiro', 'Ofício', 'Pedreira', 'Celeiro', 'Terreiro', 'Pomar', 'Jardim', 'Semente'],
  patinete: ['Passeio', 'Esquina', 'Volta', 'Rota', 'Caminho', 'Alameda', 'Praça', 'Encontro', 'Jornada', 'Circuito', 'Horizonte', 'Viela', 'Passagem', 'Travessa', 'Brisa', 'Avenida'],
  patins: ['Giro', 'Passo', 'Curva', 'Ritmo', 'Dança', 'Encontro', 'Passeio', 'Volta', 'Roda', 'Pista', 'Horizonte', 'Brisa', 'Aurora', 'Jornada', 'Circuito', 'Compasso'],
  skate: ['Manobra', 'Giro', 'Curva', 'Pista', 'Ritmo', 'Praça', 'Esquina', 'Passagem', 'Encontro', 'Volta', 'Circuito', 'Horizonte', 'Jornada', 'Traço', 'Desenho', 'Compasso'],
  canoe: ['Remo', 'Margem', 'Riacho', 'Lagoa', 'Enseada', 'Travessia', 'Cais', 'Porto', 'Maré', 'Correnteza', 'Baía', 'Ilha', 'Estuário', 'Ribeira', 'Brisa', 'Horizonte'],
  launch: ['Vela', 'Vento', 'Brisa', 'Maré', 'Costa', 'Enseada', 'Ilha', 'Travessia', 'Porto', 'Cais', 'Estuário', 'Horizonte', 'Aurora', 'Ribeira', 'Baía', 'Restinga'],
  ferry: ['Travessia', 'Encontro', 'Margem', 'Porto', 'Cais', 'Ilha', 'Ribeira', 'Baía', 'Estuário', 'Costa', 'Enseada', 'Maré', 'Horizonte', 'Caravana', 'Passagem', 'Restinga'],
  cargo: ['Porto', 'Armazém', 'Cais', 'Rota', 'Travessia', 'Costa', 'Enseada', 'Ilha', 'Estuário', 'Horizonte', 'Maré', 'Caravana', 'Baía', 'Ribeira', 'Passagem', 'Vela'],
};
const TERRA = ['do Bairro', 'da Vila', 'da Praça', 'da Colina', 'do Jardim', 'do Campo', 'da Lagoa', 'do Vale', 'da Serra', 'da Várzea', 'do Bosque', 'da Vereda', 'do Pomar', 'da Fonte', 'da Campina', 'do Terreiro'];
const AGUA = ['da Ilha', 'da Baía', 'do Estuário', 'da Enseada', 'do Porto', 'da Ribeira', 'da Lagoa', 'da Restinga', 'do Cais', 'da Costa', 'da Barra', 'da Margem', 'do Canal', 'da Foz', 'do Arquipélago', 'do Horizonte'];

/** Names identify a design; they never advertise unmeasured vehicle performance. */
export function gerarNomeModeloVeiculo({tipo, rotulo, codigo, assinatura} = {}) {
  const familia = FAMILIAS[tipo];
  if (!familia) throw new RangeError(`Tipo de veículo desconhecido: ${tipo}`);
  if (typeof rotulo !== 'string' || !rotulo.trim()) throw new TypeError('rotulo precisa ser um texto');
  if (codigo == null || !String(codigo).trim()) throw new TypeError('codigo precisa identificar o modelo');
  let state = 2166136261;
  for (const char of `${tipo}:${assinatura ?? codigo}`) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  const escolher = words => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return words[Math.floor(state / 4294967296 * words.length)];
  };
  const nome=escolher(familia),lugares=(['canoe', 'launch', 'ferry', 'cargo'].includes(tipo) ? AGUA : TERRA).filter(lugar=>!lugar.endsWith(' '+nome));
  return `${rotulo.trim()} ${nome} ${escolher(lugares)} ${codigo}`;
}
