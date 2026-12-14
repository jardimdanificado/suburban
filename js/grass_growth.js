import { dirtRoadGround } from './dirt_road_visuals.js';
import {
  baseTerrainTile,
  TILE_FLOOR,
  TILE_HILL,
  TILE_ROAD_GRASS_STONE,
  TILE_ROAD_HILL_STONE,
  TILE_ROAD_SAND_STONE,
  TILE_WATER,
} from './world_gen.js';
import { ROAD_TILES } from './city_terrain.js';

export const GRASS_MAX_HEIGHT = 1.40;
export const GRASS_WAIST_HEIGHT = 0.55;
export const GRASS_LEGACY_HEIGHT = 0.22;
export const GRASS_MOWED_HEIGHT = 0.16;

const PAVED_ROADS = new Set([TILE_ROAD_GRASS_STONE, TILE_ROAD_SAND_STONE, TILE_ROAD_HILL_STONE]);

export const GRASS_TYPE_URBAN = 0;
export const GRASS_TYPE_PASTURE = 1;
export const GRASS_TYPE_TALL = 2;
export const GRASS_TYPE_HILL = 3;
export const GRASS_TYPE_MARSH = 4;

const DAY_MINUTES = 1440;

export const GRASS_TYPES = Object.freeze([
  Object.freeze({
    id: GRASS_TYPE_URBAN,
    key: 'urban',
    label: 'Grama urbana',
    fastRate: 0.45 / DAY_MINUTES,
    slowRate: 0.08 / DAY_MINUTES,
    minHeight: 0.12,
    maxHeight: 0.34,
    penaltyMax: 0.06,
  }),
  Object.freeze({
    id: GRASS_TYPE_PASTURE,
    key: 'pasture',
    label: 'Capim-de-pasto',
    fastRate: 0.58 / DAY_MINUTES,
    slowRate: 0.15 / DAY_MINUTES,
    minHeight: 0.14,
    maxHeight: 0.88,
    penaltyMax: 0.26,
  }),
  Object.freeze({
    id: GRASS_TYPE_TALL,
    key: 'tall',
    label: 'Capinzal alto',
    fastRate: 0.72 / DAY_MINUTES,
    slowRate: 0.18 / DAY_MINUTES,
    minHeight: 0.15,
    maxHeight: 1.32,
    penaltyMax: 0.40,
  }),
  Object.freeze({
    id: GRASS_TYPE_HILL,
    key: 'hill',
    label: 'Capim sapé',
    fastRate: 0.44 / DAY_MINUTES,
    slowRate: 0.11 / DAY_MINUTES,
    minHeight: 0.14,
    maxHeight: 0.82,
    penaltyMax: 0.28,
  }),
  Object.freeze({
    id: GRASS_TYPE_MARSH,
    key: 'marsh',
    label: 'Taboa de margem',
    fastRate: 0.74 / DAY_MINUTES,
    slowRate: 0.19 / DAY_MINUTES,
    minHeight: 0.18,
    maxHeight: 1.36,
    penaltyMax: 0.42,
  }),
]);

function valueNoise(x, y, seed = 0) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

function smoothPatch(x, y, scale, seed) {
  const gx = x / scale, gy = y / scale;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = valueNoise(ix, iy, seed), b = valueNoise(ix + 1, iy, seed);
  const c = valueNoise(ix, iy + 1, seed), d = valueNoise(ix + 1, iy + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

export function heightToByte(height) {
  return Math.max(0, Math.min(255, Math.round((height / GRASS_MAX_HEIGHT) * 255)));
}

export function byteToHeight(byte) {
  return (byte / 255) * GRASS_MAX_HEIGHT;
}

function unitsToU16(height) {
  return Math.max(0, Math.min(65535, Math.round((height / GRASS_MAX_HEIGHT) * 65535)));
}

function u16ToUnits(val) {
  return (val / 65535) * GRASS_MAX_HEIGHT;
}

function isNearWater(world, x, y, radius = 2) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius + 1) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
      const tile = world.getTile ? world.getTile(nx, ny) : world.map?.[ny * world.width + nx];
      if (tile === TILE_WATER) return true;
    }
  }
  return false;
}

function isNearUrbanFootprint(world, city, x, y) {
  if (world.hasSidewalk?.(x, y)) return true;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (world.hasSidewalk?.(x + dx, y + dy)) return true;
    }
  }
  if (!city?.buildings?.length) return false;
  for (const b of city.buildings) {
    if (!b?.entity || b.entity.destroyed) continue;
    const bx = b.entity.x, by = b.entity.y;
    const bw = b.width || 1, bd = b.depth || 1;
    const margin = b.type === 'park' ? 0 : 2;
    if (x >= bx - margin && x < bx + bw + margin && y >= by - margin && y < by + bd + margin) {
      return true;
    }
  }
  return false;
}

export function naturalGrassTypeAt(world, x, y, city = null, seed = 1337) {
  const raw = world.getTile ? world.getTile(x, y) : world.map?.[y * world.width + x];
  const ground = dirtRoadGround(raw);
  const base = baseTerrainTile(ground);
  if (base === TILE_HILL) return GRASS_TYPE_HILL;
  if (base !== TILE_FLOOR) return GRASS_TYPE_PASTURE;

  if (isNearUrbanFootprint(world, city, x, y)) return GRASS_TYPE_URBAN;

  const macro = smoothPatch(x, y, 18, (seed % 997) + 11);
  const detail = smoothPatch(x, y, 6, (seed % 991) + 43);
  const patch = macro * 0.68 + detail * 0.32;

  if (isNearWater(world, x, y, 2) && patch > 0.36) return GRASS_TYPE_MARSH;
  if (patch > 0.54) return GRASS_TYPE_TALL;
  return GRASS_TYPE_PASTURE;
}

/**
 * Two-phase growth curve: fast from cut height up to citizen waist (~0.55),
 * then sharply decelerating so crossing waist -> above citizen (~1.18) takes ~+7 days.
 */
export function growGrassHeight(height, typeId, minutes, wetness = 0) {
  const spec = GRASS_TYPES[typeId] ?? GRASS_TYPES[GRASS_TYPE_PASTURE];
  if (!(minutes > 0) || !Number.isFinite(height)) return Math.max(spec.minHeight, Math.min(spec.maxHeight, height || spec.minHeight));
  let h = Math.max(spec.minHeight, Math.min(spec.maxHeight, height));
  if (h >= spec.maxHeight) return spec.maxHeight;

  const rainBoost = 1 + Math.max(0, Math.min(1, wetness)) * 0.65;
  let remaining = minutes;

  if (spec.maxHeight <= GRASS_WAIST_HEIGHT) {
    const k = (spec.fastRate * rainBoost) / Math.max(0.05, spec.maxHeight - spec.minHeight);
    return Math.min(spec.maxHeight, spec.maxHeight - (spec.maxHeight - h) * Math.exp(-k * remaining));
  }

  if (h < GRASS_WAIST_HEIGHT) {
    const r1 = spec.fastRate * rainBoost;
    const timeToWaist = (GRASS_WAIST_HEIGHT - h) / r1;
    if (remaining <= timeToWaist) return h + r1 * remaining;
    h = GRASS_WAIST_HEIGHT;
    remaining -= timeToWaist;
  }

  const span = Math.max(0.02, spec.maxHeight - GRASS_WAIST_HEIGHT);
  const k2 = (spec.slowRate * rainBoost) / span;
  return Math.min(spec.maxHeight, spec.maxHeight - (spec.maxHeight - h) * Math.exp(-k2 * remaining));
}

export function createGrassField(world, city = null, { seedInitial = true } = {}) {
  const width = world?.width || 128;
  const height = world?.height || 128;
  const total = width * height;
  const heights = new Uint8Array(total);
  const subHeights = new Uint8Array(total);
  const types = new Uint8Array(total);
  const seed = world?.seed ?? city?.initialSeed ?? 1337;
  const center = city?.spawn ?? world?.spawnCenter ?? { x: width * 0.5, y: height * 0.5 };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const typeId = naturalGrassTypeAt(world, x, y, city, seed);
      types[idx] = typeId;
      const spec = GRASS_TYPES[typeId];
      const jitter = valueNoise(x, y, seed + 17);
      const patch = smoothPatch(x, y, 10, seed + 71);
      let initial;
      if (typeId === GRASS_TYPE_URBAN) {
        initial = spec.minHeight + 0.04 + (patch * 0.6 + jitter * 0.4) * (spec.maxHeight - spec.minHeight - 0.06);
      } else if (seedInitial) {
        const dist = Math.hypot(x - center.x, y - center.y);
        const wildFactor = Math.max(0, Math.min(1, (dist - 10) / 30));
        const raw = 0.24 + wildFactor * (0.48 + patch * 0.46) + (jitter - 0.5) * 0.14;
        initial = Math.max(spec.minHeight, Math.min(spec.maxHeight * 0.94, raw));
      } else {
        const raw = 0.24 + patch * 0.28 + jitter * 0.08;
        initial = Math.max(spec.minHeight, Math.min(spec.maxHeight * 0.85, raw));
      }
      const q = unitsToU16(initial);
      heights[idx] = q >> 8;
      subHeights[idx] = q & 255;
    }
  }

  const field = {
    width,
    height,
    heights,
    subHeights,
    types,
    revision: 1,
    lastGrowthMinute: city?.minute || 0,
  };
  if (city || world?.sidewalkTiles?.size) applyGrassFixtures(field, city, world, { bumpRevision: false });
  return field;
}

export function stepGrassField(field, world, minutes, wetness = 0, city = null) {
  if (!field?.heights?.length || !(minutes > 0)) return false;
  if (!field.subHeights || field.subHeights.length !== field.heights.length) {
    field.subHeights = new Uint8Array(field.heights.length);
  }
  const { heights, subHeights, types, width, height } = field;
  let visibleChanged = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const raw = world?.getTile ? world.getTile(x, y) : world?.map?.[idx];
      const base = raw == null ? TILE_FLOOR : baseTerrainTile(dirtRoadGround(raw));
      if (base !== TILE_FLOOR && base !== TILE_HILL) continue;
      if (ROAD_TILES.has(raw) || world?.hasSidewalk?.(x, y)) continue;
      const typeId = types[idx];
      const current = u16ToUnits((heights[idx] << 8) | subHeights[idx]);
      const next = growGrassHeight(current, typeId, minutes, wetness);
      const q = unitsToU16(next);
      const nextHi = q >> 8;
      if (nextHi !== heights[idx]) visibleChanged = true;
      heights[idx] = nextHi;
      subHeights[idx] = q & 255;
    }
  }
  if ((city || world?.sidewalkTiles?.size) && applyGrassFixtures(field, city, world, { bumpRevision: false })) {
    visibleChanged = true;
  }
  if (visibleChanged) field.revision = (field.revision || 0) + 1;
  return visibleChanged;
}

export function grassHeightAt(field, x, y) {
  if (!field?.heights?.length) return 0.24;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= field.width || ty >= field.height) return 0.24;
  return byteToHeight(field.heights[ty * field.width + tx]);
}

export function grassTypeAt(field, x, y) {
  if (!field?.types?.length) return GRASS_TYPE_PASTURE;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= field.width || ty >= field.height) return GRASS_TYPE_PASTURE;
  return field.types[ty * field.width + tx] ?? GRASS_TYPE_PASTURE;
}

function setGrassCellHeight(field, idx, nextHeight) {
  const spec = GRASS_TYPES[field.types[idx]] ?? GRASS_TYPES[GRASS_TYPE_PASTURE];
  const clamped = Math.max(spec.minHeight, Math.min(spec.maxHeight, nextHeight));
  const q = unitsToU16(clamped);
  const nextHi = q >> 8;
  const changed = nextHi !== field.heights[idx];
  field.heights[idx] = nextHi;
  if (field.subHeights) field.subHeights[idx] = q & 255;
  return changed;
}

export function trampleGrassAt(field, x, y, amount = 0.015) {
  if (!field?.heights?.length || !(amount > 0)) return false;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= field.width || ty >= field.height) return false;
  const idx = ty * field.width + tx;
  const spec = GRASS_TYPES[field.types[idx]] ?? GRASS_TYPES[GRASS_TYPE_PASTURE];
  const current = u16ToUnits(((field.heights[idx] << 8) | (field.subHeights?.[idx] || 0)));
  if (current <= spec.minHeight + 0.002) return false;
  const changed = setGrassCellHeight(field, idx, current - amount);
  if (changed) field.revision = (field.revision || 0) + 1;
  return changed;
}

export function grazeGrassAt(field, x, y, amount = 0.28) {
  return trampleGrassAt(field, x, y, amount);
}

function capCellHeightAndType(field, idx, maxHeight, convertUrban = false) {
  let changed = false;
  if (convertUrban && field.types[idx] !== GRASS_TYPE_HILL && field.types[idx] !== GRASS_TYPE_MARSH) {
    if (field.types[idx] !== GRASS_TYPE_URBAN) {
      field.types[idx] = GRASS_TYPE_URBAN;
      changed = true;
    }
  }
  const current = u16ToUnits(((field.heights[idx] << 8) | (field.subHeights?.[idx] || 0)));
  if (current > maxHeight) {
    if (setGrassCellHeight(field, idx, maxHeight)) changed = true;
  }
  return changed;
}

function clampCircleCells(field, cx, cy, radius, maxHeight, convertUrban) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return false;
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(field.width - 1, Math.floor(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(field.height - 1, Math.floor(cy + radius));
  const r2 = radius * radius;
  let changed = false;
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const dx = tx + 0.5 - cx, dy = ty + 0.5 - cy;
      if (dx * dx + dy * dy > r2) continue;
      if (capCellHeightAndType(field, ty * field.width + tx, maxHeight, convertUrban)) changed = true;
    }
  }
  return changed;
}

function clampRectCells(field, rx, ry, rw, rd, { margin = 1, includeInterior = false, maxHeight = GRASS_LEGACY_HEIGHT, convertUrban = true } = {}) {
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) return false;
  const ix0 = Math.floor(rx), iy0 = Math.floor(ry);
  const ix1 = Math.ceil(rx + Math.max(1, rw || 1)) - 1;
  const iy1 = Math.ceil(ry + Math.max(1, rd || 1)) - 1;
  const minX = Math.max(0, ix0 - margin), maxX = Math.min(field.width - 1, ix1 + margin);
  const minY = Math.max(0, iy0 - margin), maxY = Math.min(field.height - 1, iy1 + margin);
  let changed = false;
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!includeInterior && tx > ix0 && tx < ix1 && ty > iy0 && ty < iy1) continue;
      if (capCellHeightAndType(field, ty * field.width + tx, maxHeight, convertUrban)) changed = true;
    }
  }
  return changed;
}

export function trimGrassArea(field, cx, cy, radius = 2.6, { targetHeight = GRASS_MOWED_HEIGHT, convertUrban = false } = {}) {
  if (!field?.heights?.length) return false;
  const changed = clampCircleCells(field, cx, cy, radius, targetHeight, convertUrban);
  if (changed) field.revision = (field.revision || 0) + 1;
  return changed;
}

export function clampGrassCircle(field, cx, cy, radius = 1.25, { maxHeight = GRASS_LEGACY_HEIGHT, convertUrban = true } = {}) {
  if (!field?.heights?.length) return false;
  const changed = clampCircleCells(field, cx, cy, radius, maxHeight, convertUrban);
  if (changed) field.revision = (field.revision || 0) + 1;
  return changed;
}

export function clampGrassRectPerimeter(field, rx, ry, rw, rd, options = {}) {
  if (!field?.heights?.length) return false;
  const changed = clampRectCells(field, rx, ry, rw, rd, options);
  if (changed) field.revision = (field.revision || 0) + 1;
  return changed;
}

/**
 * Keep grass at its compact legacy height around benches, fences, street lamps,
 * market stalls, construction perimeters, public art, and tended urban fixtures.
 */
export function applyGrassFixtures(field, city = null, world = city?.world ?? null, { maxHeight = GRASS_LEGACY_HEIGHT, bumpRevision = true } = {}) {
  if (!field?.heights?.length) return false;
  let changed = false;
  const { width, height } = field;

  if (world?.sidewalkTiles?.size) {
    for (const key of world.sidewalkTiles) {
      const sx = key % width, sy = Math.floor(key / width);
      if (clampCircleCells(field, sx + 0.5, sy + 0.5, 1.05, maxHeight, true)) changed = true;
    }
  }

  if (world?.map?.length) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const raw = world.map[y * width + x];
        if (!PAVED_ROADS.has(raw)) continue;
        const roadBase = baseTerrainTile(dirtRoadGround(raw));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const nTile = world.map[ny * width + nx];
          const nBase = baseTerrainTile(dirtRoadGround(nTile));
          if (nBase !== roadBase && (nBase === TILE_FLOOR || nBase === TILE_HILL)) {
            if (clampCircleCells(field, nx + 0.5, ny + 0.5, 1.05, maxHeight, true)) changed = true;
          }
        }
      }
    }
  }

  for (const b of city?.buildings || []) {
    if (!b?.entity || b.entity.destroyed || b.officeTenantOf) continue;
    const isPark = b.type === 'park';
    const isOpenProps = isPark || (b.constructionKind === 'open-air' && !['farm', 'quarry', 'iron_mine', 'bauxite_mine'].includes(b.type));
    if (clampRectCells(field, b.entity.x, b.entity.y, b.width, b.depth, { margin: 1, includeInterior: isOpenProps, maxHeight, convertUrban: true })) {
      changed = true;
    }
    if (b.door && clampCircleCells(field, b.door.x, b.door.y, 1.8, maxHeight, true)) changed = true;
    for (const p of b.accessPath || []) {
      if (clampCircleCells(field, p.x, p.y, 1.05, maxHeight, true)) changed = true;
    }
  }

  for (const bench of city?.furniture?.benches || []) {
    if (clampCircleCells(field, bench.x, bench.y, 1.25, maxHeight, true)) changed = true;
  }

  const lampSites = city?.lighting?.sites?.values ? city.lighting.sites.values() : (city?.lighting?.sites || []);
  for (const site of lampSites) {
    if (!site || site.status === 'cancelled') continue;
    if (clampCircleCells(field, site.x, site.y, 1.05, maxHeight, true)) changed = true;
  }

  const plots = city?.development?.plots ? new Map(city.development.plots.map(p => [p.id, p])) : null;
  for (const project of city?.development?.projects || []) {
    if (!project || project.cancelled || project.status === 'completed') continue;
    const plot = plots?.get(project.plotId);
    if (project.service === 'building' && plot) {
      const pw = Math.min(plot.width || 1, project.width || plot.width || 1);
      const pd = Math.min(plot.depth || 1, project.depth || plot.depth || 1);
      if (clampRectCells(field, plot.x, plot.y, pw, pd, { margin: 1, includeInterior: true, maxHeight, convertUrban: false })) changed = true;
    }
    const route = project.path || project.route;
    if (route) for (const pt of route) if (clampCircleCells(field, pt.x, pt.y, 1.05, maxHeight, false)) changed = true;
    if (project.door && clampCircleCells(field, project.door.x, project.door.y, 1.15, maxHeight, false)) changed = true;
  }

  for (const piece of city?.justice?.art || []) {
    if (!piece || piece.entity?.destroyed || piece.buildingId != null) continue;
    if (piece.support && !['street-graffiti', 'notice-stand', 'ground'].includes(piece.support.kind)) continue;
    if (clampCircleCells(field, piece.x ?? piece.entity?.x, piece.y ?? piece.entity?.y, 1.15, maxHeight, false)) changed = true;
  }

  for (const dec of city?.politics?.campaigns?.materials?.decorations || []) {
    if (!dec || dec.entity?.destroyed || ['roof_flag', 'window_flag', 'facade_banner', 'paint'].includes(dec.kind)) continue;
    if (clampCircleCells(field, dec.entity?.x, dec.entity?.y, 1.05, maxHeight, false)) changed = true;
  }

  for (const market of city?.economy?.streetMarkets || []) {
    for (const vendor of market?.vendors || []) {
      if (vendor?.position && clampCircleCells(field, vendor.position.x, vendor.position.y, 1.15, maxHeight, false)) changed = true;
    }
  }

  const shelters = city?.cardboardShelters?.values ? city.cardboardShelters.values() : (city?.cardboardShelters || []);
  for (const shelter of shelters) {
    if (shelter && clampCircleCells(field, shelter.x + 0.5, shelter.y + 0.5, 1.15, maxHeight, false)) changed = true;
  }

  if (changed && bumpRevision) field.revision = (field.revision || 0) + 1;
  return changed;
}

export function grassSpeedMultiplier(field, world, x, y, subjectHeight = 1.05, sampledTile) {
  if (!field?.heights?.length || !world) return 1;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= field.width || ty >= field.height) return 1;
  const tile = sampledTile ?? (world.getTile ? world.getTile(tx, ty) : world.map?.[ty * world.width + tx]);
  if (tile == null || ROAD_TILES.has(tile) || world.hasSidewalk?.(tx, ty)) return 1;
  const base = baseTerrainTile(dirtRoadGround(tile));
  if (base !== TILE_FLOOR && base !== TILE_HILL) return 1;

  const idx = ty * field.width + tx;
  const h = byteToHeight(field.heights[idx]);
  const spec = GRASS_TYPES[field.types[idx]] ?? GRASS_TYPES[GRASS_TYPE_PASTURE];
  const heightRatio = h / Math.max(0.38, subjectHeight);
  if (heightRatio <= 0.24) return 1;

  const t = Math.max(0, Math.min(1, (heightRatio - 0.24) / 0.90));
  const curve = t * t * (3 - 2 * t);
  return Math.max(0.55, 1 - curve * spec.penaltyMax);
}

export function grassDirtMultiplier(field, world, x, y, sampledTile) {
  if (!field?.heights?.length || !world) return 1;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= field.width || ty >= field.height) return 1;
  const tile = sampledTile ?? (world.getTile ? world.getTile(tx, ty) : world.map?.[ty * world.width + tx]);
  if (tile == null || ROAD_TILES.has(tile) || world.hasSidewalk?.(tx, ty)) return 1;
  const h = byteToHeight(field.heights[ty * field.width + tx]);
  if (h <= 0.32) return 1;
  return 1 + Math.min(0.85, (h - 0.32) * 0.95);
}

export function packGrassFieldTextureData(field, out = null) {
  if (!field?.heights?.length) return null;
  const total = field.width * field.height;
  const data = out && out.length === total * 4 ? out : new Uint8Array(total * 4);
  const { heights, types } = field;
  for (let i = 0; i < total; i++) {
    const j = i * 4;
    data[j] = heights[i];
    data[j + 1] = types[i];
    data[j + 2] = 255;
    data[j + 3] = 255;
  }
  return data;
}
