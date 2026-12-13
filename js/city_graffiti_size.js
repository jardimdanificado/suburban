// Medidas compartilhadas entre a geração do texto e o desenho da pichação.
// O texto não pode prometer mais palavras do que a superfície consegue mostrar,
// e o canvas precisa crescer junto com a peça multi-tile.
export const GRAFFITI_TILE_WIDTH = .86;
export const GRAFFITI_WALL_TILE_HEIGHT = 1.64;

const GROUND_REFERENCE_AREA = GRAFFITI_TILE_WIDTH * GRAFFITI_TILE_WIDTH;
const WALL_REFERENCE_AREA = GRAFFITI_TILE_WIDTH * GRAFFITI_WALL_TILE_HEIGHT;

const paintDimensions = support => support?.paint || support?.paper || support;
const larguraDe = support => Math.max(.1, Number(paintDimensions(support)?.width ?? support?.width) || GRAFFITI_TILE_WIDTH);
const alturaDe = support => Math.max(.1, Number(paintDimensions(support)?.height ?? support?.height) || (support?.surface === 'wall' ? GRAFFITI_WALL_TILE_HEIGHT : GRAFFITI_TILE_WIDTH));

export function graffitiTileSpan(support) {
  const width = larguraDe(support);
  const height = alturaDe(support);
  const wall = support?.surface === 'wall';
  const customPaint = !!(support?.paint || support?.paper);
  return {
    width,
    height,
    tilesX: Math.max(1, (!customPaint && Math.round(Number(support?.tileWidth))) || Math.round(width / GRAFFITI_TILE_WIDTH)),
    tilesY: Math.max(1, (!customPaint && Math.round(Number(support?.tileHeight))) || Math.round(height / (wall ? GRAFFITI_WALL_TILE_HEIGHT : GRAFFITI_TILE_WIDTH))),
  };
}

// Quantidade de caracteres que o desenho consegue distribuir sem encolher a
// fonte até ficar ilegível. Cresce com a área física, não com o número bruto de
// tiles, para que uma parede alta e estreita não receba texto de mural.
export function graffitiTextCapacity(support) {
  if (!support) return 34;
  const { width, height } = graffitiTileSpan(support);
  const reference = support.surface === 'wall' ? WALL_REFERENCE_AREA : GROUND_REFERENCE_AREA;
  const area = Math.max(reference, width * height);
  return Math.max(34, Math.min(300, Math.round(34 * Math.sqrt(area / reference))));
}

// Limite persistido da mensagem. A folga cobre o alvo e a pontuação sem
// permitir que uma peça enorme guarde um texto que nunca será desenhado.
export function graffitiTextLimit(support) {
  if (!support) return 180;
  return Math.max(180, Math.min(640, Math.round(graffitiTextCapacity(support) * 1.8)));
}

// Resolução padrão: 128 px por tile, piso de 256 px por eixo e teto de 2048.
// preserveAspect acompanha a proporção física para o lettering não esticar;
// nesse modo o eixo menor pode ficar abaixo de 256 px para respeitar o teto.
export function graffitiCanvasSize(support, { preserveAspect = false } = {}) {
  if (!support) return { width: 256, height: 256 };
  const { width, height, tilesX, tilesY } = graffitiTileSpan(support);
  const axis = tiles => Math.max(256, Math.min(2048, Math.round(128 * tiles)));
  if (preserveAspect) {
    // The texture is stretched onto the physical support. Its pixel ratio must
    // match that support so a circular spray mark stays circular on the wall.
    const density = Math.min(2048 / Math.max(width, height), Math.max(axis(tilesX) / width, axis(tilesY) / height));
    return { width: Math.max(1, Math.round(width * density)), height: Math.max(1, Math.round(height * density)) };
  }
  return { width: axis(tilesX), height: axis(tilesY) };
}
