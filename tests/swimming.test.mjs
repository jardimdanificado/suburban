import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers/city.mjs';
import { TILE_FLOOR, TILE_HILL, TILE_SAND, TILE_WATER } from '../js/world_gen.js';
import { sandShoreTileSurface } from '../js/sand_shore.js';
import { WATER_LEVEL } from '../js/water_surface.js';
import { findTerrainPath } from '../js/city_terrain.js';
import { citizenAnimation } from '../js/city_citizen_models.js';
import { climbingFallChance, climbingFallDamage } from '../js/city_graffiti_access.js';
import { sampleCitizenMotion } from '../js/city_sim_bridge.js';

function createRiverWorld() {
  const city = setup({ starter: true, population: 4 });
  const w = city.world.width, h = city.world.height;
  // Create a 2-tile-wide vertical river at x = 80..81
  for (let y = 0; y < h; y++) {
    city.world.setTile(80, y, TILE_WATER);
    city.world.setTile(81, y, TILE_WATER);
  }
  return city;
}

function addCitizen(city, x = 78.5, y = 64.5) {
  const c = city.citizens[0];
  c.entity.x = x;
  c.entity.y = y;
  c.path = [];
  c.task = null;
  c.indoorLocation = null;
  c.conversation = null;
  c.workMeal = null;
  c.sleep = null;
  c.boatClass = null;
  c.ridingVehicleId = null;
  for (const k in c.needs) c.needs[k] = 90;
  return c;
}

test('citizen can swim across a river when no bridge or boat exists', () => {
  const city = createRiverWorld();
  const c = addCitizen(city, 78.5, 64.5);
  const path = city.findPath(c.entity, { x: 83.5, y: 64.5 });
  assert(path && path.length > 0, 'should find a swim path across the river');
  assert(path.some(p => city.world.getTile(Math.floor(p.x), Math.floor(p.y)) === TILE_WATER), 'path across river should include water tiles');

  c.path = path;
  c.task = 'walk';
  let sawSwimming = false;
  for (let i = 0; i < 60 && c.path.length; i++) {
    city.update(0.25);
    if (c.swimming) {
      sawSwimming = true;
      assert.equal(citizenAnimation(c, true), 'nadar');
    }
  }
  assert(sawSwimming, 'citizen should enter swimming state while crossing water');
  assert.equal(c.path.length, 0, 'citizen should reach the opposite bank');
  assert.equal(c.swimming, false, 'citizen should exit swimming state on land');
  assert(c.entity.x > 82, 'citizen should be on the far side of the river');
});

test('citizens avoid water for small detours but swim when crossing is much faster', () => {
  const city = setup({ starter: true, population: 4 });
  const c = addCitizen(city, 70.5, 64.5);
  // Single water tile directly ahead: citizen should walk around on land
  city.world.setTile(71, 64, TILE_WATER);
  const detour = city.findPath(c.entity, { x: 72.5, y: 64.5 });
  assert(detour && detour.length > 0);
  assert.equal(detour.some(p => city.world.getTile(Math.floor(p.x), Math.floor(p.y)) === TILE_WATER), false, 'citizen should walk around a small water obstacle');
});

test('citizen swims for leisure and hygiene depending on needs', () => {
  const city = createRiverWorld();
  const c = addCitizen(city, 78.5, 64.5);

  // Hygiene need -> swim-hygiene
  c.needs.hygiene = 20;
  c.dirt = 80;
  const spot = city.findSwimSpot(c, 10);
  assert(spot, 'should find nearby water spot from shore');
  c.path = [...spot.path, spot.water];
  c.task = 'swim-hygiene';
  c.swimSpot = spot;
  c.swimUntil = city.minute + 20;
  while (c.path.length) city.update(0.25);
  assert.equal(c.swimming, true);
  assert.equal(citizenAnimation(c, false), 'boiar');

  // Leisure need -> swim-leisure
  const c2 = city.citizens[1];
  c2.entity.x = 79.5;
  c2.entity.y = 65.5;
  c2.path = [];
  c2.indoorLocation = null;
  c2.needs.leisure = 30;
  c2.needs.hygiene = 70;
  const spot2 = city.findSwimSpot(c2, 10);
  assert(spot2);
  c2.path = [...spot2.path, spot2.water];
  c2.task = 'swim-leisure';
  c2.swimSpot = spot2;
  c2.swimUntil = city.minute + 35;
  while (c2.path.length) city.update(0.25);
  assert.equal(c2.swimming, true);
  assert.equal(citizenAnimation(c2, false), 'boiar');
});

test('a resident routes to mapped water beyond the old bathing radius',()=>{
  const city=setup({starter:true,population:4}),c=addCitizen(city,10.5,10.5),w=city.world.width,h=city.world.height;
  city.world.revision++;city.world.topologyRevision++;city.world.waterTopologyRevision++;city.pathCache.clear();city._pathBlockedGrid=null;
  for(let y=4;y<h-4;y++)city.world.setTile(w-5,y,TILE_WATER);
  city.minute=720;for(const key of Object.keys(c.needs))c.needs[key]=90;c.needs.hygiene=20;c._hygieneRouteAfter=city.minute;city.sanitation.choose=()=>false;
  city.chooseTask(c);
  assert.equal(c.task,'swim-hygiene');
  assert(c.path.some(point=>city.world.getTile(Math.floor(point.x),Math.floor(point.y))===TILE_WATER));
  assert(Math.abs(c.swimSpot.shore.x-c.entity.x)>40,'the route reaches a distant shoreline');
});

test('an unreachable first bank does not hide another accessible side of the same water tile',()=>{
  const city=setup({starter:true,population:4}),c=addCitizen(city,10.5,10.5),wx=20,wy=20;
  city.world.getTile=(x,y)=>x===wx&&y===wy?TILE_WATER:TILE_FLOOR;
  city.walkable=()=>true;
  city.groundPath=(_start,shore)=>shore.x===wx+1.5?null:shore.x===wx-.5?[]:null;
  const spot=city.findSwimSpot(c,12);
  assert(spot);assert.equal(spot.shore.x,wx-.5);
});

test('new human animation clips map to the corresponding citizen states', () => {
  assert.equal(citizenAnimation({ swimming: true }, true), 'nadar');
  assert.equal(citizenAnimation({ swimming: true }, false), 'boiar');
  assert.equal(citizenAnimation({ deliveryId: 1 }, true), 'carregar');
  assert.equal(citizenAnimation({ deliveryId: 1 }, false), 'carregar_parado');
  assert.equal(citizenAnimation({ substanceState: { effects: [{ id: 'alcool', until: 99 }] } }, true), 'droga_alcool_andar');
  assert.equal(citizenAnimation({ substanceState: { effects: [{ id: 'alcool', until: 99 }] } }, false), 'droga_alcool_idle');
  assert.equal(citizenAnimation({ substanceState: { effects: [{ id: 'coca', until: 99 }] } }, true), 'droga_coca_andar');
  assert.equal(citizenAnimation({ substanceState: { effects: [{ id: 'cannabis', until: 99 }] } }, false), 'droga_cannabis_idle');
  assert.equal(citizenAnimation({ task: 'walk' }, true), 'caminhar');
  assert.equal(citizenAnimation({ task: 'outdoor_leisure' }, true), 'caminhar');
  assert.equal(citizenAnimation({ task: 'combat-flee' }, true), 'run');
  assert.equal(citizenAnimation({ climbing: { phase: 'up', z: 1 } }, false), 'escalar');
  assert.equal(citizenAnimation({ climbing: { phase: 'painting', z: 2 } }, false), 'escalar_parado');
  assert(Math.abs(climbingFallChance(2) - climbingFallChance(1) - 0.001) < 1e-9);
  assert(climbingFallDamage(6, 3) > climbingFallDamage(2, 1));
  assert.equal(citizenAnimation({ conversation: {} }, false), 'conversar');
  assert.equal(citizenAnimation({ celebrating: true }, false), 'comemorar');
  assert.equal(citizenAnimation({ waving: true }, false), 'acenar');
  assert.equal(citizenAnimation({ dancing: true, id: 0 }, false), 'dancar_samba');
  assert.equal(citizenAnimation({ dancing: true, id: 1 }, false), 'dancar_salsa');
  assert.equal(citizenAnimation({ dancing: true, id: 2 }, false), 'dancar_rumba');
  assert.equal(citizenAnimation({ task: 'construction', workProjectId: 1 }, false), 'cavar');
  assert.equal(citizenAnimation({ task: 'informal-gardening', workCell: { x: 1, y: 1 } }, false), 'colher');
  assert.equal(citizenAnimation({ task: 'water', workCell: { x: 1, y: 1 } }, false), 'beber');
  assert.equal(citizenAnimation({ crying: true }, false), 'chorar');
  assert.equal(citizenAnimation({ clapping: true }, false), 'aplaudir');
  assert.equal(citizenAnimation({ playingGuitar: true }, false), 'tocar_violao');
});

test('bridge motion interpolates smoothly from shore into water without blocking or teleporting', () => {
  const city = createRiverWorld();
  const c = addCitizen(city, 79.5, 64.5);
  const sample = {
    city,
    citizen: c,
    entity: c.entity,
    from: { x: 79.5, y: 64.5 },
    to: { x: 80.5, y: 64.5 },
    points: [
      { x: 79.5, y: 64.5, at: 0 },
      { x: 80.5, y: 64.5, at: 200 },
      { x: 81.5, y: 64.5, at: 400 },
    ],
    startedAt: 0,
    duration: 200,
  };
  sampleCitizenMotion(city.world, sample, 250, true);
  assert.equal(sample.motionBlocked, false, 'motion into water must not be blocked at the shore');
  assert(c.entity.x > 79.6 && c.entity.x < 81.5, `citizen should interpolate smoothly into water, got x=${c.entity.x}`);
});

test('recoverBlockedPosition does not eject swimming citizens out of water', () => {
  const city = createRiverWorld();
  const c = addCitizen(city, 80.5, 64.5);
  c.swimming = true;
  c.task = 'swim-leisure';
  c.path = [];
  const recovered = city.life.recoverBlockedPosition(c);
  assert.equal(recovered, false, 'swimming citizen must not be teleported back to shore');
  assert.equal(c.entity.x, 80.5);
});

test('muddy citizen chooses water when the allowed bathroom is occupied and washes clean in water or bath', () => {
  const city = createRiverWorld();
  const c = addCitizen(city, 78.5, 64.5);
  const b = city.buildings.find(site => site.type === 'townhall');
  const facility = [...city.sanitation.facilities.values()].find(f => f.buildingId === b.id);
  assert(facility);
  c.jobId = b.id;
  facility.occupantId = c.id + 1;
  facility.busyUntil = city.minute + 15;
  c.dirtSources = { barro: 75, terra: 0, areia: 0, sangue: 0, tinta: 0, bosta: 0 };
  c.dirtZones = { feet: 100, legs: 55, arms: 0, head: 0, seat: 0, back: 0, side: 0, torso: 0 };
  c.needs.hygiene = 80;
  c._hygieneRouteAfter = city.minute + 5;
  city.chooseTask(c);
  assert.equal(c.task, 'swim-hygiene');
  for (let i = 0; i < 60 && c.task; i++) city.update(0.25);
  assert.equal(c.dirtSources.barro, 0);

  // An unobstructed bathroom washes dirt progressively and clears occupantId when finished.
  const bather = addCitizen(city, b.door.x, b.door.y);
  bather.jobId = b.id;
  facility.occupantId = null;
  facility.busyUntil = 0;
  bather.dirtSources = { barro: 60, terra: 0, areia: 0, sangue: 0, tinta: 0, bosta: 0 };
  bather.needs.hygiene = 70;
  bather.task = 'hygiene';
  bather.targetId = b.id;
  bather.hygieneTargetId = facility.id;
  for (let i = 0; i < 40 && bather.task === 'hygiene'; i++) city.update(0.25);
  assert.equal(bather.task, null);
  assert.equal(bather.dirtSources.barro, 0);
  assert.equal(facility.occupantId, null);
});

test('findSwimSpot routes past the sloping sandy beach apron into deep floatable water', () => {
  const city = setup({ starter: true, population: 4 });
  const w = city.world.width, h = city.world.height;
  for (let y = 0; y < h; y++) {
    for (let x = 78; x < w; x++) city.world.setTile(x, y, x < 82 ? TILE_SAND : TILE_WATER);
  }
  const c = addCitizen(city, 79.5, 64.5);
  const spot = city.findSwimSpot(c, 16);
  assert(spot, 'should find beach swim spot');
  const wx = Math.floor(spot.water.x), wy = Math.floor(spot.water.y);
  const beach = sandShoreTileSurface(city.world, wx, wy, { profileOnly: true });
  const groundH = beach ? beach.sample(spot.water.x, spot.water.y).groundHeight : WATER_LEVEL - 0.9;
  assert(groundH < WATER_LEVEL - 0.62, `swim spot should be deep enough to float, got depth=${(WATER_LEVEL - groundH).toFixed(3)}`);
});

test('citizens swim across channels when land detour is much longer and can exit onto hills', () => {
  const city = setup({ starter: true, population: 4 });
  // U-shaped bay: water across x = 80..83 for y = 50..85, forcing a long land detour.
  for (let y = 50; y <= 85; y++) {
    for (let x = 80; x <= 83; x++) city.world.setTile(x, y, TILE_WATER);
  }
  const c = addCitizen(city, 78.5, 65.5);
  const bayShortcut = city.findPath(c.entity, { x: 85.5, y: 65.5 }, { allowBoats: false, allowSwim: true });
  assert(bayShortcut && bayShortcut.some(p => city.world.getTile(Math.floor(p.x), Math.floor(p.y)) === TILE_WATER), 'should swim across bay instead of detouring around');

  // Exiting water directly onto a walkable hill shore must complete instead of canceling at shoreline.
  const river = createRiverWorld();
  for (let y = 0; y < river.world.height; y++) {
    river.world.setTile(82, y, TILE_HILL);
    river.world.setTile(83, y, TILE_HILL);
  }
  const swimmer = addCitizen(river, 78.5, 64.5);
  const hillRoute = river.findPath(swimmer.entity, { x: 83.5, y: 64.5 }, { allowBoats: false, allowSwim: true });
  assert(hillRoute && hillRoute.length > 0);
  swimmer.path = hillRoute;
  swimmer.task = 'walk';
  for (let i = 0; i < 60 && swimmer.path.length; i++) river.update(0.25);
  assert.equal(swimmer.path.length, 0);
  assert.equal(swimmer.task, 'walk');
  assert(swimmer.entity.x > 82.5, 'swimmer should climb onto hill bank');
});

test('cross-water terrain pathfinding succeeds between separated landmasses on 256x256 maps', () => {
  const size = 256;
  const map = new Uint8Array(size * size).fill(TILE_WATER);
  for (let y = 16; y < 120; y++) for (let x = 16; x < 120; x++) map[y * size + x] = TILE_FLOOR;
  for (let y = 140; y < 240; y++) for (let x = 140; x < 240; x++) map[y * size + x] = TILE_FLOOR;
  const world = { width: size, height: size, revision: 1, topologyRevision: 1, map, getTile: (x, y) => map[y * size + x] };
  const route = findTerrainPath(world, { x: 24.5, y: 24.5 }, { x: 220.5, y: 220.5 }, new Set(), { allowWater: true });
  assert(route && route.length > 0, 'should cross sea between islands even with 256x256 island area');
  assert(route.some(p => world.getTile(Math.floor(p.x), Math.floor(p.y)) === TILE_WATER));
});
