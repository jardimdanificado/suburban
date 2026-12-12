/**
 * Programmatic plan for the Portuguese mercantile sobrado.
 *
 * This is deliberately a plan rather than a facade ornament: the street edge
 * is a shopfront, the back of the ground floor is a service/stock zone, and
 * an independent stair/landing connects it to upper dwelling or office rooms.
 * Coordinates are local footprint cells and are safe to persist in a save.
 */
function entrySide(building) {
  const door = building?.door, entity = building?.entity;
  if (!door || !entity) return 'front';
  const rotated = (building.rotation || 0) % 2;
  const width = rotated ? building.depth : building.width;
  const depth = rotated ? building.width : building.depth;
  const distances = [
    ['left', Math.abs(door.x - entity.x)],
    ['right', Math.abs(door.x - (entity.x + width))],
    ['back', Math.abs(door.y - entity.y)],
    ['front', Math.abs(door.y - (entity.y + depth))],
  ];
  distances.sort((a, b) => a[1] - b[1]);
  const world = distances[0][0];
  const index = { front: 0, right: 1, back: 2, left: 3 }[world];
  return ['front', 'right', 'back', 'left'][(index - (building.rotation || 0) + 8) % 4];
}

function cell(x, y, z, kind = 'room') { return { x, y, z, kind }; }

function rowFor(side, width, depth) {
  if (side === 'front') return Array.from({ length: width }, (_, x) => ({ x, y: depth - 1 }));
  if (side === 'back') return Array.from({ length: width }, (_, x) => ({ x, y: 0 }));
  if (side === 'left') return Array.from({ length: depth }, (_, y) => ({ x: 0, y }));
  return Array.from({ length: depth }, (_, y) => ({ x: width - 1, y }));
}

/** Return null for footprints too small to contain the separated program. */
export function mercantilePlanFor(building) {
  if (!building || !(building.width >= 4 && building.depth >= 3 && building.floors >= 2)) return null;
  const width = building.width, depth = building.depth, side = entrySide(building);
  const street = rowFor(side, width, depth);
  const entrance = street[Math.floor(street.length / 2)];
  // Keep the stair beside the shop passage, never in the shop's front door.
  const stair = side === 'front' ? { x: width - 1, y: depth - 2 }
    : side === 'back' ? { x: 0, y: 1 }
      : side === 'left' ? { x: 1, y: depth - 1 }
        : { x: width - 2, y: 0 };
  const landing = side === 'front' ? { x: width - 2, y: depth - 2 }
    : side === 'back' ? { x: 1, y: 1 }
      : side === 'left' ? { x: 1, y: depth - 2 }
        : { x: width - 2, y: 1 };
  const circulationKey = point => `${point.x},${point.y}`;
  const circulationPoints = [entrance, landing, stair]
    .filter((point, index, points) => points.findIndex(other => circulationKey(other) === circulationKey(point)) === index);
  const streetKeys = new Set(street.map(circulationKey));
  const excluded = new Set(circulationPoints.map(circulationKey));
  const storefront = street.filter(point => !excluded.has(circulationKey(point)));
  const stock = [];
  for (let y = 0; y < depth; y++) for (let x = 0; x < width; x++) {
    const key = `${x},${y}`;
    if (streetKeys.has(key) || excluded.has(key)) continue;
    stock.push({ x, y });
  }
  const roomTypeForCell = (z, x, y, type = building.type) => {
    if (z === 0 && storefront.some(point => point.x === x && point.y === y)) return 'service';
    if (z === 0) return 'workspace';
    return ['residential', 'luxury_housing', 'popular_luxury_housing'].includes(type) ? 'bedroom' : 'office';
  };
  return {
    kind: 'mercantile_sobrado',
    entrySide: side,
    streetSide: side,
    entranceCell: entrance,
    stairCell: stair,
    landingCell: landing,
    storefront,
    shopWindows: storefront,
    stock,
    // A single gable over the deep parcel keeps the shopfront and upper
    // dwelling under one urban roof, with no artificial roof over the stair.
    roofSections: [{ x: 0, y: 0, width, depth, kind: 'gable', axis: 'x' }],
    cellsForFloor(z) {
      const rooms = [];
      for (let y = 0; y < depth; y++) for (let x = 0; x < width; x++) {
        if (excluded.has(`${x},${y}`)) continue;
        rooms.push(cell(x, y, z, roomTypeForCell(z, x, y)));
      }
      return rooms;
    },
    circulationForFloor(z) {
      const points = z === 0 ? circulationPoints : [landing, stair];
      return points.map(point => cell(point.x, point.y, z, point === stair ? 'stair' : 'gallery'));
    },
    roomTypeForCell,
    walkCellsForFloor(z) {
      return [...this.cellsForFloor(z), ...this.circulationForFloor(z)].map(({ x, y }) => ({ x, y }));
    },
  };
}

export function mercantilePlanIdFor(architecture) {
  return String(architecture || '').startsWith('portuguese_colonial_mercantil_') ? 'mercantile_sobrado' : null;
}
