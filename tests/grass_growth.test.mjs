import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGrassFixtures,
  clampGrassCircle,
  clampGrassRectPerimeter,
  GRASS_LEGACY_HEIGHT,
  GRASS_MAX_HEIGHT,
  GRASS_MOWED_HEIGHT,
  GRASS_TYPES,
  GRASS_TYPE_HILL,
  GRASS_TYPE_MARSH,
  GRASS_TYPE_PASTURE,
  GRASS_TYPE_TALL,
  GRASS_TYPE_URBAN,
  GRASS_WAIST_HEIGHT,
  byteToHeight,
  createGrassField,
  grassDirtMultiplier,
  grassHeightAt,
  grassSpeedMultiplier,
  grassTypeAt,
  grazeGrassAt,
  growGrassHeight,
  heightToByte,
  packGrassFieldTextureData,
  stepGrassField,
  trampleGrassAt,
  trimGrassArea,
} from '../js/grass_growth.js';
import { World } from '../js/world.js';
import { TILE_FLOOR, TILE_HILL, TILE_ROAD_GRASS, TILE_ROAD_GRASS_STONE, TILE_WATER } from '../js/world_gen.js';
import { CitySimulation } from '../js/city_simulation.js';
import { CityStateGraph, bindCityState } from '../js/city_state.js';
import { NATURAL_PLANTS } from '../js/plant_catalog.js';
import { PLANT_SPECIES } from '../js/city_nature.js';
import { FARM_CROPS } from '../js/farm_crop_catalog.js';
import { createFarmPlantGeometry, farmPlantSurface } from '../js/farm_plant_geometry.js';
import { groundDirtAt } from '../js/city_environment_dirt.js';
import { mowPoint } from '../js/city_gardens.js';
import {
  batchGrassBlades,
  createVolumetricGrassMaterial,
  createVolumetricGrassMesh,
  grassBladeSurface,
  grassRoots,
} from '../js/volumetric_grass.js';
import {
  createTallMeadowDetailsMesh,
  tallMeadowDetailInstances,
  tallMeadowDetailSurface,
} from '../js/grass_details.js';

function flatWorld(size = 128, tile = TILE_FLOOR) {
  const world = new World(0, 42, size);
  world.map.fill(tile);
  world.sidewalkTiles?.clear();
  world.sidewalkTreeTiles?.clear();
  return world;
}

test('two-phase grass curve grows fast to waist (~0.55) then takes ~7 days to exceed citizen height (1.05+)', () => {
  // Fast phase: mowed (0.16) to waist (0.55) in <= 0.7 days.
  const afterHalfDay = growGrassHeight(GRASS_MOWED_HEIGHT, GRASS_TYPE_TALL, 0.55 * 1440);
  assert.ok(afterHalfDay >= GRASS_WAIST_HEIGHT - 0.02, `expected fast rise near waist after 0.55d, got ${afterHalfDay}`);

  // Slow phase: waist (0.55) -> > 1.05 in ~7 days (not 40-60 days).
  let hHourByHour = GRASS_WAIST_HEIGHT;
  for (let hr = 0; hr < 7 * 24; hr++) {
    hHourByHour = growGrassHeight(hHourByHour, GRASS_TYPE_TALL, 60);
  }
  assert.ok(hHourByHour > 1.08 && hHourByHour < 1.28, `expected tall grass above citizen (1.05) after +7d from waist, got ${hHourByHour}`);

  // Confirm strong deceleration above waist compared to below waist.
  const rateBelowWaist = growGrassHeight(0.20, GRASS_TYPE_TALL, 60) - 0.20;
  const rateAboveWaist = growGrassHeight(0.85, GRASS_TYPE_TALL, 60) - 0.85;
  assert.ok(rateAboveWaist > 0 && rateAboveWaist < rateBelowWaist * 0.25, `expected >=4x slowdown above waist: ${rateAboveWaist} vs ${rateBelowWaist}`);

  // Urban lawn stays trimmed well below waist.
  const urbanAged = growGrassHeight(GRASS_MOWED_HEIGHT, GRASS_TYPE_URBAN, 20 * 1440);
  assert.ok(urbanAged <= 0.35, `urban grass exceeded cap: ${urbanAged}`);

  // Diverse biome caps ordered properly.
  assert.ok(GRASS_TYPES[GRASS_TYPE_URBAN].maxHeight < GRASS_TYPES[GRASS_TYPE_HILL].maxHeight);
  assert.ok(GRASS_TYPES[GRASS_TYPE_HILL].maxHeight < GRASS_TYPES[GRASS_TYPE_TALL].maxHeight);
  assert.ok(GRASS_TYPES[GRASS_TYPE_TALL].maxHeight <= GRASS_TYPES[GRASS_TYPE_MARSH].maxHeight);
});

test('grass field detects biomes, preserves fractional hourly growth in Uint8 arrays, and responds to trampling, grazing and mowing', () => {
  const size = 128;
  const world = flatWorld(size, TILE_FLOOR);
  world.setTile(10, 10, TILE_WATER);
  world.setTile(20, 20, TILE_HILL);
  world.setTile(5, 5, TILE_ROAD_GRASS);
  world.setSidewalk(6, 5);
  const city = { buildings: [{ entity: { x: 2, y: 2, destroyed: false }, width: 2, depth: 2, type: 'house' }], spawn: { x: 3, y: 3 } };

  const field = createGrassField(world, city, { seedInitial: false });
  assert.ok(field.heights instanceof Uint8Array);
  assert.ok(field.subHeights instanceof Uint8Array);
  assert.ok(field.types instanceof Uint8Array);

  assert.equal(field.types[3 * size + 3], GRASS_TYPE_URBAN);
  assert.equal(field.types[20 * size + 20], GRASS_TYPE_HILL);

  // Set tall patch to waist height and verify 7 days of 1-hour ticks reliably cross 1.05+ via subHeights carry-over.
  const idxTall = 15 * size + 15;
  field.types[idxTall] = GRASS_TYPE_TALL;
  field.heights[idxTall] = heightToByte(GRASS_WAIST_HEIGHT);
  field.subHeights[idxTall] = 0;

  const hRoadBefore = field.heights[5 * size + 5];
  const hSidewalkBefore = field.heights[5 * size + 6];
  for (let hr = 0; hr < 7 * 24; hr++) {
    stepGrassField(field, world, 60, hr % 6 === 0 ? 0.5 : 0);
  }
  assert.ok(grassHeightAt(field, 15.5, 15.5) > 1.08, `hourly steps should grow past citizen height via subHeights, got ${grassHeightAt(field, 15.5, 15.5)}`);
  assert.equal(field.heights[5 * size + 5], hRoadBefore);
  assert.equal(field.heights[5 * size + 6], hSidewalkBefore);

  // Trample and graze reduce height and advance revision.
  const beforeTrample = grassHeightAt(field, 15.5, 15.5);
  const revBefore = field.revision;
  assert.equal(trampleGrassAt(field, 15.5, 15.5, 0.12), true);
  assert.ok(field.revision > revBefore);
  const afterTrample = grassHeightAt(field, 15.5, 15.5);
  assert.ok(afterTrample < beforeTrample - 0.08);

  assert.equal(grazeGrassAt(field, 15.5, 15.5, 0.25), true);
  assert.ok(grassHeightAt(field, 15.5, 15.5) < afterTrample);

  // Trim with convertUrban converts tall/pasture to urban but leaves marsh/hill types intact.
  field.types[10 * size + 11] = GRASS_TYPE_MARSH;
  field.heights[10 * size + 11] = heightToByte(1.2);
  assert.equal(trimGrassArea(field, 15.5, 15.5, 1.5, { convertUrban: true }), true);
  assert.equal(grassTypeAt(field, 15.5, 15.5), GRASS_TYPE_URBAN);
  assert.ok(grassHeightAt(field, 15.5, 15.5) <= GRASS_MOWED_HEIGHT + 0.02);

  trimGrassArea(field, 11.5, 10.5, 1.5, { convertUrban: true });
  assert.equal(grassTypeAt(field, 11.5, 10.5), GRASS_TYPE_MARSH);

  // Texture packer encodes normalized height in R and discrete typeId in G.
  const rgba = packGrassFieldTextureData(field);
  assert.equal(rgba.length, size * size * 4);
  const sampleOff = (11 * size + 11) * 4;
  assert.equal(rgba[sampleOff + 1], grassTypeAt(field, 11.5, 11.5));
  assert.ok(Math.abs(byteToHeight(rgba[sampleOff]) - grassHeightAt(field, 11.5, 11.5)) < 0.01);
});

function makeCity(world, seed = 77) {
  let nextId = 1;
  const createEntity = (cfg = {}) => ({
    id: nextId++,
    destroyed: false,
    x: cfg.x ?? 0,
    y: cfg.y ?? 0,
    properties: cfg.properties ? { ...cfg.properties } : {},
  });
  return new CitySimulation({ world, createEntity, seed, population: 16 });
}

test('tall grass slows ground movement, scales soil dirt accumulation, and integrates with CitySimulation, gigs, fauna, and save snapshots', () => {
  const size = 128;
  const world = flatWorld(size, TILE_FLOOR);
  const city = makeCity(world, 77);
  city.nature.ensureGrassField({ seedInitial: false });
  const field = city.nature.grass;

  const tallIdx = 18 * size + 18;
  field.types[tallIdx] = GRASS_TYPE_TALL;
  field.heights[tallIdx] = heightToByte(1.25);

  const shortIdx = 4 * size + 4;
  field.types[shortIdx] = GRASS_TYPE_URBAN;
  field.heights[shortIdx] = heightToByte(0.18);

  const speedTall = grassSpeedMultiplier(field, world, 18.5, 18.5, 1.05);
  const speedShort = grassSpeedMultiplier(field, world, 4.5, 4.5, 1.05);
  const speedSmallFauna = grassSpeedMultiplier(field, world, 18.5, 18.5, 0.50);
  assert.equal(speedShort, 1);
  assert.ok(speedTall < 0.72 && speedTall >= 0.55, `citizen speed factor ${speedTall}`);
  assert.ok(speedSmallFauna <= speedTall && speedSmallFauna >= 0.55);

  const tallDirt = groundDirtAt(city, 18.5, 18.5);
  const shortDirt = groundDirtAt(city, 4.5, 4.5);
  assert.ok(tallDirt.amount > shortDirt.amount * 1.4 && tallDirt.amount <= 0.22);
  assert.ok(grassDirtMultiplier(field, world, 18.5, 18.5) > 1.5);
  assert.equal(grassDirtMultiplier(field, world, 4.5, 4.5), 1);

  // Overgrown house border or park produces a mowOnly gardening point.
  const b = city.buildings[0];
  if (b) {
    const bx = Math.floor(b.entity.x) - 1, by = Math.floor(b.entity.y);
    if (city.walkable(bx, by)) {
      const bIdx = by * world.width + bx;
      field.types[bIdx] = GRASS_TYPE_PASTURE;
      field.heights[bIdx] = heightToByte(0.95);
      const pt = mowPoint(city, b, city.gigs.jobs);
      assert.ok(pt?.mowOnly, 'overgrown yard should yield a mowPoint');
    }
  }

  // Citizens walking off-road trample grass; grazing animals lower cell height; cleanup & gardening gigs trim grass.
  const walkX = 24, walkY = 24;
  field.types[walkY * size + walkX] = GRASS_TYPE_TALL;
  field.heights[walkY * size + walkX] = heightToByte(1.2);
  field.subHeights[walkY * size + walkX] = 0;
  const walker = city.citizens[0];
  if (walker) {
    walker.entity.destroyed = false;
    walker.custody = null;
    walker.sleep = { active: false };
    walker.indoorLocation = null;
    walker.mobilityTrip = null;
    walker.entity.x = walkX + 0.15;
    walker.entity.y = walkY + 0.5;
    walker.path = [{ x: walkX + 0.9, y: walkY + 0.5 }];
    const beforeH = grassHeightAt(field, walkX + 0.5, walkY + 0.5);
    city.move(walker, 0.45);
    const afterH = grassHeightAt(field, walkX + 0.5, walkY + 0.5);
    assert.ok(afterH < beforeH, `walker movement should trample grass: ${afterH} vs ${beforeH}`);
  }

  // Fauna grazing trims grass field directly.
  field.types[26 * size + 26] = GRASS_TYPE_TALL;
  field.heights[26 * size + 26] = heightToByte(1.2);
  field.subHeights[26 * size + 26] = 0;
  city.fauna.grazeCell(26, 26, 60);
  assert.ok(grassHeightAt(field, 26.5, 26.5) < 1.15);

  // Frontage cleaning & mowing trim grass around a building.
  if (b) {
    const dx = Math.floor(b.door.x), dy = Math.floor(b.door.y);
    field.types[dy * size + dx] = GRASS_TYPE_TALL;
    field.heights[dy * size + dx] = heightToByte(1.1);
    field.subHeights[dy * size + dx] = 0;
    city.gigs.clean({ scope: 'frontage' }, b);
    assert.equal(grassTypeAt(field, dx + 0.5, dy + 0.5), GRASS_TYPE_URBAN);
    assert.ok(grassHeightAt(field, dx + 0.5, dy + 0.5) <= GRASS_MOWED_HEIGHT + 0.02);
  }

  // CityStateGraph snapshot round-trip retains grass Uint8Arrays and backfills new plant goods.
  const writer = new CityStateGraph();
  const packet = writer.encode({ city });
  const reader = new CityStateGraph();
  const restored = reader.apply(packet).city;
  delete restored.economy.goods.muda_girassol_mexicano;
  restored.economy.goodsCatalogSchemaVersion = 3;
  bindCityState(restored);

  assert.ok(restored.nature.grass.heights instanceof Uint8Array);
  assert.ok(restored.nature.grass.subHeights instanceof Uint8Array);
  assert.ok(restored.nature.grass.types instanceof Uint8Array);
  assert.equal(grassTypeAt(restored.nature.grass, 18.5, 18.5), GRASS_TYPE_TALL);
  assert.ok(grassHeightAt(restored.nature.grass, 18.5, 18.5) > 1.2);
  assert.ok(restored.economy.goods.muda_girassol_mexicano, 'new species cutting goods backfilled into loaded city');
});

function makeMockThree() {
  class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } }
  class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } clone() { return new Vector3(this.x, this.y, this.z); } add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; } addScalar(s) { this.x += s; this.y += s; this.z += s; return this; } }
  class Sphere {}
  class Box3 { constructor() { this.min = new Vector3(); this.max = new Vector3(); } clone() { const c = new Box3(); c.min = this.min.clone(); c.max = this.max.clone(); return c; } getBoundingSphere(t = new Sphere()) { return t; } }
  class Float32BufferAttribute { constructor(arr, itemSize) { this.array = arr instanceof Float32Array ? arr : new Float32Array(arr); this.itemSize = itemSize; this.count = this.array.length / itemSize; } }
  class InstancedBufferAttribute extends Float32BufferAttribute { constructor(arr, size) { super(arr, size); this.isInstancedBufferAttribute = true; } }
  class BufferGeometry {
    constructor() { this.attributes = {}; this.index = null; this.boundingBox = null; this.boundingSphere = null; this.userData = {}; }
    setAttribute(k, v) { this.attributes[k] = v; return this; }
    getAttribute(k) { return this.attributes[k]; }
    setIndex(idx) { this.index = idx; }
    computeVertexNormals() {}
    computeBoundingSphere() { this.computeBoundingBox(); }
    computeBoundingBox() {
      const pos = this.attributes.position; if (!pos) return;
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < pos.array.length; i += 3) {
        const x = pos.array[i], y = pos.array[i + 1], z = pos.array[i + 2];
        if (x < minX) minX = x; if (y < minY) minY = y; if (z < minZ) minZ = z;
        if (x > maxX) maxX = x; if (y > maxY) maxY = y; if (z > maxZ) maxZ = z;
      }
      this.boundingBox = new Box3(); this.boundingBox.min = new Vector3(minX, minY, minZ); this.boundingBox.max = new Vector3(maxX, maxY, maxZ);
    }
    dispose() {}
  }
  class InstancedBufferGeometry extends BufferGeometry { constructor() { super(); this.isInstancedBufferGeometry = true; this.instanceCount = 0; } }
  class Mesh { constructor(geometry, material) { this.geometry = geometry; this.material = material; this.userData = {}; } }
  class MeshLambertMaterial { constructor(opts) { Object.assign(this, opts); } }
  return { Vector2, Vector3, Sphere, Box3, Float32BufferAttribute, BufferAttribute: Float32BufferAttribute, InstancedBufferAttribute, BufferGeometry, InstancedBufferGeometry, Mesh, MeshLambertMaterial, DoubleSide: 2 };
}

test('new tall meadow plant species produce tall 3D silhouettes and bloom details', () => {
  const THREE = makeMockThree();
  const tallSpecies = ['capim_coloniao', 'taboa', 'girassol_mexicano', 'cosmos_gigante', 'capim_dourado'];
  for (const species of tallSpecies) {
    assert.ok(NATURAL_PLANTS[species], `${species} in NATURAL_PLANTS`);
    assert.ok(PLANT_SPECIES[species], `${species} in PLANT_SPECIES`);
    const good = `muda_${species}`;
    assert.ok(FARM_CROPS[good], `${good} in FARM_CROPS`);
    const surf = farmPlantSurface(species);
    assert.ok(surf && surf.positions.length > 0, `farmPlantSurface fallback works for ${species}`);

    const geom = createFarmPlantGeometry(THREE, good);
    assert.ok(geom);
    geom.computeBoundingBox();
    assert.ok(geom.boundingBox.max.y >= 1.05 && geom.boundingBox.max.y <= 1.5, `${species} height=${geom.boundingBox.max.y}`);
  }

  // Multi-segment grass blade and batch guard.
  const single = grassBladeSurface();
  assert.equal(single.positions.length, 9);
  const curved = grassBladeSurface(3);
  assert.equal(curved.positions.length, 21);
  assert.equal(curved.indices.length, 15);

  const plane = new THREE.BufferGeometry();
  plane.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 4, 4, 0, 4, 0, 0, 0, 4, 0, 4, 4, 0, 0], 3));
  const mat = createVolumetricGrassMaterial(THREE, null, { value: 0 }, null, {
    grassField: { map: { value: null }, worldSize: { value: new THREE.Vector2(32, 32) }, enabled: { value: 1 }, maxHeight: { value: GRASS_MAX_HEIGHT } },
  });
  const tallMat = createVolumetricGrassMaterial(THREE, null, { value: 0 }, null, {
    details: true,
    tallMeadow: true,
    grassField: { map: { value: null }, worldSize: { value: new THREE.Vector2(32, 32) }, enabled: { value: 1 }, maxHeight: { value: GRASS_MAX_HEIGHT } },
  });
  const compiled = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
  tallMat.onBeforeCompile(compiled);
  assert.ok(compiled.vertexShader.includes('uGrassFieldMap'));
  assert.ok(compiled.vertexShader.includes('tallBloomActive'));
  assert.ok(!compiled.vertexShader.includes('grassLayer'));

  const roots = grassRoots(plane.getAttribute('position').array, undefined, new Set(), { bladesPerAxis: 12 });
  const multiMesh = createVolumetricGrassMesh(THREE, plane, mat, { rootData: roots, segments: 3 });
  assert.equal(batchGrassBlades(THREE, multiMesh), false);
  assert.ok(multiMesh.geometry.boundingBox.max.y >= 1.7);

  const tallDetails = tallMeadowDetailInstances(roots.roots, roots.shades, { densityBoost: 2 });
  assert.ok(tallDetails.roots.length > 0);
  for (let i = 0; i < tallDetails.shapes.length; i += 4) {
    assert.ok(tallDetails.shapes[i + 1] >= 0.90, `tall flower height=${tallDetails.shapes[i + 1]}`);
    assert.ok(tallDetails.shapes[i + 2] >= 0.06, `tall flower width=${tallDetails.shapes[i + 2]}`);
  }
  assert.ok(tallMeadowDetailSurface().length >= 9 * 12);
  const tallMesh = createTallMeadowDetailsMesh(THREE, multiMesh, tallMat, tallDetails);
  assert.ok(tallMesh && tallMesh.userData.terrainMaterialKey === 'tallGrassDetails');
  assert.equal(tallMesh.geometry.attributes.detailPart.count,tallMesh.geometry.attributes.position.count);
});

test('benches, fences, lamps, parks, stalls, statues, and curbs stay at compact legacy grass height', () => {
  const size = 128;
  const world = flatWorld(size, TILE_FLOOR);
  // Hill bench tile tests that even hill grass under a fixture stays capped.
  world.setTile(10, 10, TILE_HILL);
  // Paved road next to hill tile triggers retaining edge clearance.
  world.setTile(90, 90, TILE_ROAD_GRASS_STONE);
  world.setTile(91, 90, TILE_HILL);

  const city = makeCity(world, 99);
  city.nature.ensureGrassField({ seedInitial: false });
  const field = city.nature.grass;

  // Fill wide test zones with overgrown tall grass before adding fixtures.
  for (let y = 8; y <= 95; y++) {
    for (let x = 8; x <= 95; x++) {
      const idx = y * size + x;
      if (world.getTile(x, y) === TILE_FLOOR) field.types[idx] = GRASS_TYPE_TALL;
      field.heights[idx] = heightToByte(1.25);
      field.subHeights[idx] = 0;
    }
  }

  // 1. Street bench on hill/tall grass clears seat tile + immediate cardinal perimeter.
  city.furniture.benches.push({ id: 9001, x: 10.5, y: 10.5, angle: 0, kind: 'bench', seats: [null, null] });
  // 2. Fenced farm clears 1-tile perimeter outside fence without erasing unrelated meadow beyond it.
  city.buildings.push({ id: 9002, type: 'farm', constructionKind: 'open-air', active: true, width: 4, depth: 4, door: { x: 22.5, y: 24.5 }, entity: { id: 9002, x: 20, y: 20, destroyed: false }, units: [] });
  // 3. Fenced park with interior benches/pavilion keeps interior + outer fence border at legacy height.
  city.buildings.push({ id: 9003, type: 'park', constructionKind: 'open-air', active: true, width: 4, depth: 4, door: { x: 35.5, y: 39.5 }, entity: { id: 9003, x: 34, y: 35, destroyed: false }, units: [] });
  // 4. Lamp post, outdoor sculpture, market stall, and cardboard shelter clear their bases.
  city.lighting.sites.set('lamp-1', { id: 'lamp-1', x: 50.5, y: 50.5, built: true, status: 'completed' });
  city.justice.art.push({ id: 9004, kind: 'statue', x: 60.5, y: 60.5, buildingId: null, layers: [], entity: { id: 9004, x: 60.5, y: 60.5, destroyed: false } });
  city.economy.streetMarkets = [{ id: 'mkt-1', x: 70.5, y: 70.5, vendors: [{ businessId: 1, position: { x: 71.5, y: 71.5 } }] }];
  city.cardboardShelters.set('80,80', { x: 80, y: 80, citizenId: 1 });

  assert.equal(city.nature.syncGrassFixtures({ force: true }), true);

  // Bench + adjacent cardinal tiles stay <= legacy height (0.22), while distance 3 stays tall.
  assert.ok(grassHeightAt(field, 10.5, 10.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 11.5, 10.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 10.5, 9.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 14.5, 10.5) > 1.15, 'open tall meadow beyond fixture clearance remains tall');

  // Farm fence outer border (x=19, y=20) & park interior/border stay <= legacy height.
  assert.ok(grassHeightAt(field, 19.5, 20.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 24.5, 22.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 33.5, 36.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 36.5, 37.5) <= GRASS_LEGACY_HEIGHT + 0.01);

  // Lamps, statues, market stalls, cardboard shelters, and paved retaining curb edges stay <= legacy height.
  assert.ok(grassHeightAt(field, 50.5, 50.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 60.5, 60.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 71.5, 71.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 80.5, 80.5) <= GRASS_LEGACY_HEIGHT + 0.01);
  assert.ok(grassHeightAt(field, 91.5, 90.5) <= GRASS_LEGACY_HEIGHT + 0.01);

  // Direct helpers clamp cleanly too.
  field.heights[88 * size + 88] = heightToByte(1.1);
  assert.equal(clampGrassCircle(field, 88.5, 88.5, 1.1), true);
  assert.ok(grassHeightAt(field, 88.5, 88.5) <= GRASS_LEGACY_HEIGHT + 0.01);

  field.heights[85 * size + 84] = heightToByte(1.1);
  assert.equal(clampGrassRectPerimeter(field, 85, 85, 3, 3, { margin: 1, includeInterior: false }), true);
  assert.ok(grassHeightAt(field, 84.5, 85.5) <= GRASS_LEGACY_HEIGHT + 0.01);

  // Hourly simulation keeps bench/lamp/fence cells capped even after a full day of growth.
  for (let hr = 0; hr < 24; hr++) {
    city.minute += 60;
    city.nature.updateGrassHourly();
  }
  assert.ok(grassHeightAt(field, 10.5, 10.5) <= GRASS_LEGACY_HEIGHT + 0.01, 'hill tile under bench stays legacy height after 24h');
  assert.ok(grassHeightAt(field, 19.5, 20.5) <= GRASS_LEGACY_HEIGHT + 0.01, 'farm fence border stays legacy height after 24h');

  // If a temporary market stall leaves, the meadow can regrow there again.
  city.economy.streetMarkets = [];
  for (let d = 0; d < 2; d++) {
    city.minute += 1440;
    stepGrassField(field, world, 1440, 0, city);
  }
  assert.ok(grassHeightAt(field, 71.5, 71.5) > GRASS_WAIST_HEIGHT, `removed stall plot regrows, got ${grassHeightAt(field, 71.5, 71.5)}`);
});
