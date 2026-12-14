import { ANIMAL_SPECIES, ANIMAL_SPECIES_IDS } from './animal_catalog.js?v=fauna-scale-2';
import { grassSpeedMultiplier } from './grass_growth.js';
import { NATURAL_PLANTS } from './plant_catalog.js';
import { BOTANICAL_TREE_MODELS } from './botanical_trees.js?v=tree-canopy-8';
import { CITY_FLOOR_HEIGHT } from './city_building_geometry.js?v=banner-placement-2';
import { buildingLeisureSpaces } from './city_balconies.js?v=sertanejo-house-styles-1';
import { tileAt, ROAD_TILES, surfaceElevation } from './city_terrain.js?v=minimal-settlement-1';
import { TILE_WATER } from './world_gen.js?v=terrain-generation-reset-2-map-default-128';
import { fishHabitat, fishingWaters } from './city_fishing.js';
import { skybridgeLinks } from './city_skybridges.js?v=seeded-business-visual-v1';
import { HOUSE_STYLES, architectureFor } from './city_culture.js?v=architecture-silhouette-1';

export const FAUNA_RULES = Object.freeze({
  maxWildAnimals: 220,
  maxWildAquatic: 240,
  spawnPerSpeciesMin: 2,
  grazeRestore: 22,
  feedRestore: 45,
  hungerPerMinute: 0.35,
  fleeRadius: 4.5,
  predatorSightRadius: 6.5,
  ranchRadius: 6,
  huntDamage: 45,
  minViableRatio: 0.4,
  reproduceInterval: 25,
});
const PISCIVORE_SPECIES = new Set(['garca', 'martim_pescador', 'colhereiro', 'guara', 'jacare']);

export const RANCH_ANIMALS = Object.freeze({});

function hasAdjacentTile(world, x, y, targetTile) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (tileAt(world, x + dx, y + dy) === targetTile) return true;
    }
  }
  return false;
}

/** Bounded wild & domesticated animal simulation sharing habitats with NATURAL_PLANTS. */
const faunaTreeCache=new WeakMap();
const faunaCitizenCache=new WeakMap();
function getFaunaCitizenGrid(city){
  const citizens=city.citizens||[];
  let cached=faunaCitizenCache.get(city);
  if(cached&&cached.minute===city.minute&&cached.count===citizens.length)return cached.buckets;
  const buckets=new Map();
  for(let i=0;i<citizens.length;i++){
    const c=citizens[i];if(c.dead||!c.entity||c.entity.destroyed)continue;
    const bx=Math.floor(c.entity.x/12),by=Math.floor(c.entity.y/12),key=((bx&0xFFFF)<<16)|(by&0xFFFF);
    let list=buckets.get(key);if(!list){list=[];buckets.set(key,list);}
    list.push(c);
  }
  faunaCitizenCache.set(city,{minute:city.minute,count:citizens.length,buckets});
  return buckets;
}
function getFaunaTreeGrid(city){
  const plants=city.nature?.plants;if(!plants)return null;
  const rev=`${plants.size}:${city.world?.revision||0}:${city.nature?.revision||0}`;
  let cached=faunaTreeCache.get(city);
  if(cached&&cached.rev===rev)return cached.buckets;
  const buckets=new Map();
  for(const plant of plants.values()){
    if(plant.entity?.destroyed||plant.stage!=='mature')continue;
    const spec=NATURAL_PLANTS[plant.species];if(!spec||!(spec.wood>0))continue;
    const bx=Math.floor(plant.x/12),by=Math.floor(plant.y/12),key=((bx&0xFFFF)<<16)|(by&0xFFFF);
    let list=buckets.get(key);if(!list){list=[];buckets.set(key,list);}
    list.push(plant);
  }
  faunaTreeCache.set(city,{rev,buckets});
  return buckets;
}

export class CityFauna {
  constructor(city) {
    this.city = city;
    this.animals = new Map();
    this.nests = new Map();
    this.grazedTiles = new Map();
    this.grazeRevision = 0;
    this.nextAnimalId = 1;
    this.nextNestId = 1;
  }

  placeNest({ x, y, z = 1.8, surface = 'tree', buildingId = null, plantId = null, lampId = null, skybridgeId = null, species = 'sabia', ownerId = null, eggs = 2 } = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!['tree', 'balcony', 'fence', 'roof', 'lamp', 'balcony_rail', 'balcony_roof', 'skybridge'].includes(surface)) return null;
    const spec = ANIMAL_SPECIES[species] || {};
    const id = `nest:${this.nextNestId++}`;
    const entity = this.city.createEntity({
      x,
      y,
      properties: {
        name: `Ninho de ${(spec.label || species).toLowerCase()}`,
        species,
        render: { size: 0.45 },
      },
    });
    const nest = {
      id,
      entityId: entity.id,
      entity,
      x,
      y,
      z,
      surface,
      buildingId,
      plantId,
      lampId,
      skybridgeId,
      species,
      ownerId,
      eggs,
      createdAt: this.city.minute,
    };
    entity.properties.cityNest = nest;
    this.nests.set(nest.id, nest);
    return nest;
  }

  removeNest(nest) {
    if (!nest) return;
    this.nests.delete(nest.id);
    if (nest.entity) nest.entity.destroyed = true;
    if (nest.ownerId != null) {
      const owner = this.animals.get(nest.ownerId);
      if (owner && owner.nestId === nest.id) owner.nestId = null;
    }
  }

  pruneOrphanedNests() {
    for (const nest of this.nests.values()) {
      if (nest.entity?.destroyed) {
        this.removeNest(nest);
        continue;
      }
      if (nest.plantId != null) {
        const plant = this.city.nature?.plants?.get?.(nest.plantId);
        if (!plant || plant.entity?.destroyed) {
          this.removeNest(nest);
          continue;
        }
        const seed = nest.entityId || nest.ownerId || plant.id || 1;
        const dx = nest.x - (plant.x + 0.5), dy = nest.y - (plant.y + 0.5);
        const nearTrunk = Math.abs(dx) < 0.22 && Math.abs(dy) < 0.22 && Math.hypot(dx, dy) < 0.22;
        const spot = this.treePerchSpot(plant, seed, nearTrunk ? undefined : nest.z || 0);
        if (spot && (nearTrunk || (nest.z || 0) < spot.z * 0.75)) {
          nest.x = spot.x;
          nest.y = spot.y;
          nest.z = spot.z;
          if (nest.entity) {
            nest.entity.x = spot.x;
            nest.entity.y = spot.y;
          }
        }
      }
      if (nest.buildingId != null && this.city.building) {
        const b = this.city.building(nest.buildingId);
        if (!b || b.entity?.destroyed) {
          this.removeNest(nest);
          continue;
        }
      }
      if (nest.lampId != null) {
        const post = (this.city.world?.cityLampPosts || []).find(p => p.id === nest.lampId);
        if (!post || !post.built) {
          this.removeNest(nest);
        }
      }
    }
  }

  treePerchSpot(plant, seed = plant?.id || 1, currentNestHeight) {
    if (!plant || plant.entity?.destroyed) return { x: 0, y: 0, z: 0, surface: 'tree', plantId: null };
    const species = plant.species || plant.entity?.properties?.species || '';
    const model = BOTANICAL_TREE_MODELS[species];
    const renderSize = plant.entity?.properties?.render?.size || 1;
    const savedVisual = plant.visualScale ?? plant.entity?.properties?.cityPlant?.visualScale;
    const visualScale = Number.isFinite(savedVisual)
      ? savedVisual
      : (0.76 + (Math.abs(Math.sin(plant.x * 12.9898 + plant.y * 78.233 + species.length * 0.31) * 43758.5453) % 1) * 0.52);
    const totalScale = renderSize * visualScale;
    const isPalm = model?.kind === 'pinnate' || model?.kind === 'fan' || model?.kind === 'papaya' || species.includes('palm');
    const baseHeight = model?.height || (species === 'coconut_palm' ? 3.2 : species === 'traveller_palm' ? 2.8 : 3.15);
    const H = baseHeight * totalScale;
    const z = isPalm ? Math.max(1.4, H * 0.90) : Math.max(1.2, H * 0.72);
    // A nest clear of the trunk only needs a new branch if the canopy outgrew it.
    if (currentNestHeight !== undefined && currentNestHeight >= z * 0.75) return null;
    const offsetR = isPalm
      ? Math.max(0.28, Math.min(0.55, (model?.length || 1.3) * totalScale * 0.30))
      : Math.max(0.32, Math.min(0.95, (model?.radius || 1.2) * totalScale * 0.48));
    const angle = ((Number(seed) || 1) * 2.399963 + plant.x * 0.73 + plant.y * 1.17) % (Math.PI * 2);
    return {
      x: plant.x + 0.5 + Math.cos(angle) * offsetR,
      y: plant.y + 0.5 + Math.sin(angle) * offsetR,
      z,
      surface: 'tree',
      plantId: plant.id,
    };
  }

  treeCanopyAltitude(plant) {
    return this.treePerchSpot(plant).z;
  }

  findTreeSpot(x, y, maxDist = 10) {
    const buckets=getFaunaTreeGrid(this.city);if(!buckets)return null;
    const r=Math.ceil(maxDist/12),cx=Math.floor(x/12),cy=Math.floor(y/12);
    let best = null, bestDist2 = maxDist*maxDist;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const list=buckets.get((((cx+dx)&0xFFFF)<<16)|((cy+dy)&0xFFFF));if(!list)continue;
      for(let i=0;i<list.length;i++){
        const plant=list[i];if(plant.entity?.destroyed||plant.stage!=='mature')continue;
        const model=BOTANICAL_TREE_MODELS[plant.species];
        if(model&&model.height<1.8)continue;
        const px=plant.x+0.5-x,py=plant.y+0.5-y,d2=px*px+py*py;
        if(d2<bestDist2){bestDist2=d2;best=plant;}
      }
    }
    return best;
  }

  urbanPenalty(x, y) {
    let penalty = 0;
    for (const b of this.city.buildings || []) {
      if (b.entity?.destroyed) continue;
      const cx = b.entity.x + (b.width || 3) * 0.5, cy = b.entity.y + (b.depth || 3) * 0.5;
      if (Math.abs(cx - x) >= 12 || Math.abs(cy - y) >= 12) continue;
      const d = Math.hypot(cx - x, cy - y);
      if (d < 12) penalty += (12 - d);
    }
    const buckets=getFaunaCitizenGrid(this.city),bx=Math.floor(x/12),by=Math.floor(y/12);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const list=buckets.get((((bx+dx)&0xFFFF)<<16)|((by+dy)&0xFFFF));if(!list)continue;
      for(let i=0;i<list.length;i++){
        const c=list[i];if(c.dead||!c.entity||c.entity.destroyed)continue;
        const cx=c.entity.x-x,cy=c.entity.y-y;if(Math.abs(cx)>=8||Math.abs(cy)>=8)continue;
        const d=Math.hypot(cx,cy);if(d<8)penalty+=(8-d)*1.5;
      }
    }
    return penalty;
  }

  surfacePerchCandidates(bx, by, maxDist = 16) {
    const candidates = [];
    const tree = this.findTreeSpot(bx, by, maxDist);
    if (tree) candidates.push(this.treePerchSpot(tree, Math.floor(bx * 7 + by * 13) || tree.id));
    for (const b of this.city.buildings || []) {
      if (b.entity?.destroyed || !b.entity) continue;
      const cx = b.entity.x + (b.width || 3) * 0.5, cy = b.entity.y + (b.depth || 3) * 0.5;
      if (Math.hypot(cx - bx, cy - by) > maxDist) continue;
      if (['farm', 'park'].includes(b.type)) {
        // Exact fence post cap position (skipping gate area around b.door)
        const px = b.entity.x + 0.04, py = b.entity.y + 0.04;
        if (!b.door || Math.hypot(px - b.door.x, py - b.door.y) >= 1.4) {
          candidates.push({ x: px, y: py, z: 0.8, surface: 'fence', buildingId: b.id });
        }
      } else if (b.constructionKind !== 'open-air') {
        const balconies = b.units?.length ? buildingLeisureSpaces(b).filter(s => s.kind === 'balcony') : [];
        const style = HOUSE_STYLES[architectureFor(b.type, b.id, this.city.world?.seed ?? 0)] || HOUSE_STYLES.modern;
        for (const bal of balconies) {
          const rot = (b.rotation || 0) % 4;
          const baseNormals = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] };
          const [bnx, bny] = baseNormals[bal.side] || [0, 1];
          const [nx, ny] = rot === 1 ? [bny, -bnx] : rot === 2 ? [-bnx, -bny] : rot === 3 ? [-bny, bnx] : [bnx, bny];
          const railDist = (bal.depth || 0.68) * 0.5 + 0.04;
          const railZ = bal.floor * CITY_FLOOR_HEIGHT + (bal.balconyStyle === 'stone' ? 0.69 : 0.74);
          candidates.push({ x: bal.position.x + nx * railDist, y: bal.position.y + ny * railDist, z: railZ, surface: 'balcony_rail', buildingId: b.id });
          const hasBalconyRoof = bal.balconyStyle === 'wood' || style?.dutchForm === 'gallery' || style?.dutchForm === 'shed_gallery';
          if (hasBalconyRoof) {
            candidates.push({ x: bal.position.x, y: bal.position.y, z: bal.floor * CITY_FLOOR_HEIGHT + 1.50, surface: 'balcony_roof', buildingId: b.id });
          }
          candidates.push({ x: bal.position.x, y: bal.position.y, z: bal.position.z + 0.02, surface: 'balcony', buildingId: b.id });
        }
        // Roof eave/edge at exact CITY_FLOOR_HEIGHT so it sits on the roof, never inside a gable or floating
        candidates.push({ x: b.entity.x + 0.35, y: b.entity.y + 0.35, z: (b.floors || 1) * CITY_FLOOR_HEIGHT + 0.12, surface: 'roof', buildingId: b.id });
      }
    }
    for (const post of this.city.world?.cityLampPosts || []) {
      if (!post.built) continue;
      if (Math.hypot(post.x - bx, post.y - by) > maxDist) continue;
      let lampHash = 0;
      for (const ch of String(post.id)) lampHash = Math.imul(lampHash ^ ch.charCodeAt(0), 16777619);
      const variant = (lampHash >>> 0) % 3;
      const lanternX = variant === 1 ? 0 : 0.34;
      const lampTopY = (variant === 1 ? 2.2 : 2.14) + 0.31;
      const nx = post.x + lanternX, ny = post.y;
      const slopeDelta = this.city.world ? (surfaceElevation(this.city.world, post.x, post.y) - surfaceElevation(this.city.world, nx, ny)) : 0;
      candidates.push({ x: nx, y: ny, z: (post.height || 0) + lampTopY + slopeDelta, surface: 'lamp', lampId: post.id });
    }
    if (this.city.buildings?.length && this.city.world) {
      for (const link of skybridgeLinks(this.city.buildings, this.city.world)) {
        const midX = (link.start.x + link.end.x) * 0.5, midY = (link.start.y + link.end.y) * 0.5;
        if (Math.hypot(midX - bx, midY - by) > maxDist) continue;
        const horizontal = link.axis === 'x', side = ((link.aId + link.bId) % 2 ? 1 : -1) * 0.32;
        const sx = midX + (horizontal ? 0 : side), sy = midY + (horizontal ? side : 0);
        candidates.push({ x: sx, y: sy, z: link.height + 0.67, surface: 'skybridge', buildingId: link.aId, skybridgeId: link.id });
      }
    }
    return candidates;
  }

  tryBuildNest(bird) {
    if (!bird || bird.nestId && this.nests.has(bird.nestId)) return this.nests.get(bird.nestId);
    const candidates = this.surfacePerchCandidates(bird.x, bird.y, 16);
    if (!candidates.length) return null;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const nest = this.placeNest({ ...pick, species: bird.species, ownerId: bird.id, eggs: 1 + Math.floor(Math.random() * 3) });
    if (nest) bird.nestId = nest.id;
    return nest;
  }

  grazeCell(tx, ty, duration = 90, exactX = tx + 0.5, exactZ = ty + 0.5, radius = 0.38) {
    this.city.nature?.grazeGrass?.(exactX, exactZ, 0.28);
    const key = `${tx},${ty}`;
    const due = this.city.minute + duration;
    const patch = { x: exactX, z: exactZ, r2: radius * radius, due };
    if (!this.grazedTiles.has(key)) {
      this.grazedTiles.set(key, patch);
      this.grazeRevision++;
    } else {
      this.grazedTiles.set(key, patch);
    }
  }

  canOccupy(x, y, species, buildingId = null, altitude = 0, allowUrban = false) {
    const spec = ANIMAL_SPECIES[species];
    if (!spec) return false;
    const city = this.city, world = city.world;
    const ix = Math.floor(x), iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= world.width || iy >= world.height) return false;
    if (spec.canFly && altitude > 0.5) return true;
    const tile = tileAt(world, ix, iy);
    if (allowUrban && tile !== TILE_WATER) {
      const key = `${ix},${iy}`;
      return !city.occupied?.has(key);
    }
    if (!spec.terrain.includes(tile)) return false;
    if (ROAD_TILES.has(tile) || world.hasSidewalk?.(ix, iy)) return false;
    const key = `${ix},${iy}`;
    if (city.occupied?.has(key)) return false;
    const development = city.development;
    const plots = development?.plotCandidatesAt ? development.plotCandidatesAt(ix, iy) : development?.plots;
    if (plots) for (const plot of plots) {
      if (buildingId != null && plot.buildingId === buildingId) continue;
      if (ix >= plot.x && ix < plot.x + plot.width && iy >= plot.y && iy < plot.y + plot.depth) return false;
    }
    return true;
  }

  speciesCapacity(species) {
    const spec = ANIMAL_SPECIES[species];
    if (!spec) return 0;
    const world = this.city.world;
    const rev = `${world?.revision || 0}:${world?.width || 0}x${world?.height || 0}`;
    if (this._speciesCapacityRev !== rev) {
      this._speciesCapacityRev = rev;
      this._speciesCapacityCache = new Map();
    }
    const cached = this._speciesCapacityCache.get(species);
    if (cached !== undefined) return cached;
    let cap;
    if (spec.aquatic) {
      const waters = fishingWaters(world);
      let cells = 0;
      for (const body of waters.bodies) {
        if (!spec.salinity || body.salinity === spec.salinity) cells += body.cells.length;
      }
      cap = cells ? Math.max(4, Math.min(spec.maxWild || 40, Math.round(cells / 24))) : 0;
    } else {
      const areaScale = ((world?.width || 64) * (world?.height || 64)) / 4096;
      cap = Math.min(spec.maxWild || 4, Math.max(FAUNA_RULES.spawnPerSpeciesMin, Math.round(areaScale * (spec.maxWild || 3))));
    }
    this._speciesCapacityCache.set(species, cap);
    return cap;
  }

  minViableCount(species) {
    return Math.max(2, Math.floor(this.speciesCapacity(species) * FAUNA_RULES.minViableRatio));
  }

  matchesHabitat(x, y, species) {
    const spec = ANIMAL_SPECIES[species];
    if (!this.canOccupy(x, y, species)) return false;
    const ix = Math.floor(x), iy = Math.floor(y);
    if (spec.aquatic) {
      const hab = fishHabitat(this.city.world, ix, iy);
      if (!hab || (spec.salinity && hab.salinity !== spec.salinity)) return false;
      return true;
    }
    if (spec.nearWater && tileAt(this.city.world, ix, iy) !== TILE_WATER && !hasAdjacentTile(this.city.world, ix, iy, TILE_WATER)) {
      return false;
    }
    if (spec.nearTree && this.city.nature?.plants?.size) {
      let nearTree = false;
      for (const plant of this.city.nature.plants.values()) {
        if (!plant.entity?.destroyed && plant.entity?.properties?.tree && Math.hypot(plant.x - ix, plant.y - iy) <= 5) {
          nearTree = true;
          break;
        }
      }
      if (!nearTree) return false;
    }
    if (spec.nearBuilding) {
      const radius = spec.nearBuildingRadius || 4;
      const nearBuilding = (this.city.buildings || []).some(building => {
        if (!building.entity || building.entity.destroyed) return false;
        const bx = building.entity.x + (building.width || 3) * 0.5;
        const by = building.entity.y + (building.depth || 3) * 0.5;
        return Math.hypot(bx - (ix + 0.5), by - (iy + 0.5)) <= radius;
      });
      if (!nearBuilding) return false;
    }
    return true;
  }

  spawn(x, y, species, options = {}) {
    const spec = ANIMAL_SPECIES[species];
    if (!spec) return null;
    if (!options.force && !this.canOccupy(x, y, species, options.buildingId ?? null)) return null;
    if (!options.livestock) {
      const cap = spec.aquatic ? FAUNA_RULES.maxWildAquatic : FAUNA_RULES.maxWildAnimals;
      if (this.wildCount(null, !!spec.aquatic) >= cap) return null;
    }

    let variantSeed = this.nextAnimalId | 0;
    for (const char of species) variantSeed = Math.imul(variantSeed ^ char.charCodeAt(0), 16777619);
    const visualVariant = options.visualVariant || (spec.visualVariants?.length
      ? spec.visualVariants[(variantSeed >>> 0) % spec.visualVariants.length]
      : 'default');
    const visualScale = options.visualScale ?? spec.variantScales?.[visualVariant] ?? 1;

    const city = this.city;
    const entity = city.createEntity({
      x: Math.floor(x) + 0.5,
      y: Math.floor(y) + 0.5,
      properties: {
        name: spec.label,
        species,
        animal: true,
        brain: { animal: true },
        render: { color: spec.color, size: spec.size },
      },
    });
    const animal = {
      id: entity.id,
      animalId: `animal:${this.nextAnimalId++}`,
      entity,
      species,
      visualVariant,
      visualScale,
      sex: visualVariant === 'male' || visualVariant === 'female' ? visualVariant : null,
      lifeStage: visualVariant === 'juvenile' || visualVariant === 'adult' ? visualVariant : null,
      category: options.livestock ? 'livestock' : 'wild',
      buildingId: options.buildingId ?? null,
      tamed: !!options.tamed,
      ownerId: options.ownerId ?? null,
      accountId: options.accountId ?? null,
      role: spec.role || 'companion',
      riderId: null,
      x: entity.x,
      y: entity.y,
      altitude: spec.aquatic ? -0.36 : 0,
      targetAltitude: spec.aquatic ? -0.36 : 0,
      inTreePlantId: null,
      nestId: null,
      clinging: false,
      clingingBuildingId: null,
      angle: Math.random() * Math.PI * 2,
      state: 'idle', // idle | walk | eat | sleep | flee
      stateUntil: city.minute + 3,
      targetX: null,
      targetY: null,
      hunger: options.hunger ?? (45 + Math.floor(Math.random() * 35)),
      health: 100,
      provokedUntil: 0,
      dead: false,
      deadAt: null,
      bornAt: city.minute,
    };
    entity.properties.cityAnimal = animal;
    this.animals.set(animal.id, animal);
    return animal;
  }

  wildCount(species = null, aquaticOnly = null) {
    let count = 0;
    for (const a of this.animals.values()) {
      if (a.dead || a.entity?.destroyed || a.category !== 'wild') continue;
      if (aquaticOnly !== null && !!ANIMAL_SPECIES[a.species]?.aquatic !== aquaticOnly) continue;
      if (!species || a.species === species) count++;
    }
    return count;
  }

  initialize() {
    if (this.animals.size > 0) return;
    const world = this.city.world;
    if (!world?.width || !world?.height) return;

    const waters = fishingWaters(world);
    const waterCells = [];
    for (const body of waters.bodies) {
      for (const cell of body.cells) {
        waterCells.push({ x: cell % world.width, y: Math.floor(cell / world.width), salinity: body.salinity, zone: waters.distance[cell] < 0 || waters.distance[cell] >= 3 ? 'middle' : 'shore' });
      }
    }
    for (const species of ANIMAL_SPECIES_IDS) {
      const spec = ANIMAL_SPECIES[species];
      const target = this.speciesCapacity(species);
      let spawned = 0;
      if (spec.aquatic) {
        const pool = waterCells.filter(c => !spec.salinity || c.salinity === spec.salinity);
        const preferred = spec.zone ? pool.filter(c => c.zone === spec.zone) : pool;
        const candidates = preferred.length ? preferred : pool;
        for (let attempt = 0; attempt < Math.max(target * 6, candidates.length) && spawned < target && this.wildCount(null, true) < FAUNA_RULES.maxWildAquatic; attempt++) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          if (!pick) break;
          if (this.spawn(pick.x, pick.y, species)) spawned++;
        }
        continue;
      }
      for (let attempt = 0; attempt < target * 40 && spawned < target && this.wildCount(null, false) < FAUNA_RULES.maxWildAnimals; attempt++) {
        const x = Math.floor(Math.random() * world.width);
        const y = Math.floor(Math.random() * world.height);
        if (!this.matchesHabitat(x, y, species)) continue;
        if (!spec.canFly && !spec.nearBuilding && this.urbanPenalty(x + 0.5, y + 0.5) > 6 && attempt < target * 25) continue;
        if (this.spawn(x, y, species)) spawned++;
      }
    }
  }

  findGrazeSpot(animal) {
    const spec = ANIMAL_SPECIES[animal.species];
    if (!spec?.grazesGrass) return null;
    const ranch = animal.buildingId != null ? this.city.building?.(animal.buildingId) : null;
    const cx = Math.floor(animal.x), cy = Math.floor(animal.y);
    for (let attempt = 0; attempt < 12; attempt++) {
      const tx = ranch
        ? Math.floor(ranch.entity.x + 0.5 + Math.random() * Math.max(1, ranch.width - 1))
        : cx + Math.floor(Math.random() * 7) - 3;
      const ty = ranch
        ? Math.floor(ranch.entity.y + 0.5 + Math.random() * Math.max(1, ranch.depth - 1))
        : cy + Math.floor(Math.random() * 7) - 3;
      const tile = tileAt(this.city.world, tx, ty);
      if ((tile === 0 || tile === 9) && !this.grazedTiles.has(`${tx},${ty}`) && this.canOccupy(tx, ty, animal.species, animal.buildingId)) {
        return { x: tx + 0.5, y: ty + 0.5 };
      }
    }
    return null;
  }

  nearbyThreat(animal) {
    const spec = ANIMAL_SPECIES[animal.species];
    const radius = spec.temperament === 'predator' ? FAUNA_RULES.predatorSightRadius : FAUNA_RULES.fleeRadius;
    const buckets=getFaunaCitizenGrid(this.city),r=Math.ceil(radius/12),bx=Math.floor(animal.x/12),by=Math.floor(animal.y/12);
    let closest = null, bestDist2 = radius * radius;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const list=buckets.get((((bx+dx)&0xFFFF)<<16)|((by+dy)&0xFFFF));if(!list)continue;
      for(let i=0;i<list.length;i++){
        const c=list[i];if(c.dead||!c.entity||c.entity.destroyed)continue;
        const cx=c.entity.x-animal.x,cy=c.entity.y-animal.y,d2=cx*cx+cy*cy;
        if(d2<bestDist2){bestDist2=d2;closest={x:c.entity.x,y:c.entity.y,kind:'citizen',citizen:c,dist:Math.sqrt(d2)};}
      }
    }
    return closest;
  }

  moveTowards(animal, tx, ty, speedScale = 1, dt = 0.016) {
    const spec = ANIMAL_SPECIES[animal.species];
    const dx = tx - animal.x, dy = ty - animal.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.12) return true;
    const grassFactor = (!spec?.canFly && !spec?.aquatic && (animal.altitude || 0) <= 0.12)
      ? grassSpeedMultiplier(this.city.nature?.grass, this.city.world, animal.x, animal.y, Math.max(0.45, (spec?.size || 0.7) * 0.95))
      : 1;
    const step = Math.min(dist, (spec?.speed || 1) * 3.0 * speedScale * grassFactor * dt);
    const baseAngle = Math.atan2(dx, dy);
    for (const offset of [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65]) {
      const a = baseAngle + offset;
      const nx = animal.x + Math.sin(a) * step;
      const ny = animal.y + Math.cos(a) * step;
      if (this.canOccupy(nx, ny, animal.species, animal.buildingId, animal.altitude || 0, animal.targetCarcassId != null)) {
        animal.x = nx;
        animal.y = ny;
        animal.entity.x = nx;
        animal.entity.y = ny;
        animal.angle = a;
        return dist - step < 0.14 && offset === 0;
      }
    }
    animal.targetX = null;
    animal.targetY = null;
    return true;
  }

  findRoamTarget(animal) {
    const spec = ANIMAL_SPECIES[animal.species];
    const ranch = animal.buildingId != null ? this.city.building?.(animal.buildingId) : null;
    const avoidUrban = !animal.tamed && animal.category === 'wild' && !spec.canFly;
    let best = null, bestPenalty = Infinity;
    for (let attempt = 0; attempt < 12; attempt++) {
      const tx = ranch
        ? ranch.entity.x + 0.6 + Math.random() * Math.max(1, ranch.width - 1.2)
        : Math.floor(animal.x) + Math.floor(Math.random() * 19) - 9 + 0.5;
      const ty = ranch
        ? ranch.entity.y + 0.6 + Math.random() * Math.max(1, ranch.depth - 1.2)
        : Math.floor(animal.y) + Math.floor(Math.random() * 19) - 9 + 0.5;
      if (Math.hypot(tx - animal.x, ty - animal.y) < 1.2) continue;
      const ok = spec.nearWater ? this.matchesHabitat(Math.floor(tx), Math.floor(ty), animal.species) : this.canOccupy(tx, ty, animal.species, animal.buildingId);
      if (!ok) continue;
      if (!avoidUrban) return { x: tx, y: ty };
      const p = this.urbanPenalty(tx, ty);
      if (p < bestPenalty) { bestPenalty = p; best = { x: tx, y: ty }; if (p === 0) break; }
    }
    return best;
  }

  markDead(animal, action = 'Abatido', minute = this.city.minute) {
    if (!animal) return;
    const spec = ANIMAL_SPECIES[animal.species] || {};
    const food = Math.max(25, Math.round((spec.size || 0.8) * 100));
    animal.dead = true;
    animal.deadAt = animal.deadAt ?? minute;
    animal.altitude = 0;
    animal.targetAltitude = 0;
    animal.inTreePlantId = null;
    animal.targetX = null;
    animal.targetY = null;
    animal.state = 'sleep';
    animal.action = action;
    if (animal.carcassFood == null) {
      animal.carcassFood = food;
      animal.carcassMaxFood = food;
    }
  }

  // Every extracted part and scavenger bite spends the same finite carcass.
  carcassPartAvailable(animal,part){
    if(!animal?.dead||animal.entity?.destroyed||!(animal.carcassFood>0))return 0;
    const spec=ANIMAL_SPECIES[animal.species]||{},size=spec.size||.5;
    const maximum=Math.max(1,Math.round(size*(part==='fat'?3:part==='hide'?2:5)));
    const cost=(animal.carcassMaxFood||100)/Math.max(1,Math.round(size*10));
    return Math.max(0,Math.min(maximum-(animal.extractedParts?.[part]||0),Math.floor((animal.carcassFood+1e-9)/cost)));
  }
  takeCarcassPart(animal,part,quantity){
    if(!Number.isSafeInteger(quantity)||quantity<1)return 0;
    const q=Math.min(quantity,this.carcassPartAvailable(animal,part));if(!q)return 0;
    const size=ANIMAL_SPECIES[animal.species]?.size||.5,cost=(animal.carcassMaxFood||100)/Math.max(1,Math.round(size*10));
    animal.extractedParts??={};animal.extractedParts[part]=(animal.extractedParts[part]||0)+q;animal.carcassFood=Math.max(0,animal.carcassFood-q*cost);return q;
  }

  findCarcass(eater, maxDist = 24) {
    let closest = null, bestDist = maxDist, isHuman = false;
    for (const a of this.animals.values()) {
      if (a === eater || !a.dead || a.entity?.destroyed || (a.carcassFood ?? 0) <= 0) continue;
      const d = Math.hypot(a.x - eater.x, a.y - eater.y);
      if (d < bestDist) { bestDist = d; closest = a; isHuman = false; }
    }
    for (const body of this.city.justice?.bodies || []) {
      if (body.status === 'cremated' || body.currentVehicleId || body.locationBuildingId != null || body.currentInterior || body.pickedUp || body.entity?.destroyed || (body.carcassFood ?? 0) <= 0) continue;
      const bx = body.entity?.x ?? body.position?.x, by = body.entity?.y ?? body.position?.y;
      if (!Number.isFinite(bx) || !Number.isFinite(by)) continue;
      const d = Math.hypot(bx - eater.x, by - eater.y);
      if (d < bestDist) { bestDist = d; closest = body; isHuman = true; }
    }
    if (!closest) return null;
    const x = isHuman ? (closest.entity?.x ?? closest.position?.x) : closest.x;
    const y = isHuman ? (closest.entity?.y ?? closest.position?.y) : closest.y;
    return { animal: closest, x, y, dist: bestDist, isHuman, targetId: isHuman ? `body:${closest.id}` : closest.id };
  }

  getCarcassByTarget(targetId) {
    if (targetId == null) return null;
    if (typeof targetId === 'string' && targetId.startsWith('body:')) {
      const id = Number(targetId.slice(5));
      return this.city.justice?.bodies?.find(b => b.id === id) || null;
    }
    return this.animals.get(targetId) || null;
  }

  feedOnCarcass(eater, carcass) {
    if (!eater || !carcass || carcass.entity?.destroyed || (carcass.carcassFood ?? 0) <= 0) return false;
    const isHuman = carcass.citizenId != null;
    if (!isHuman && !carcass.dead) return false;
    if (isHuman && carcass.status === 'cremated') return false;
    const bite = Math.min(carcass.carcassFood, 25);
    carcass.carcassFood -= bite;
    eater.hunger = Math.min(100, eater.hunger + bite * 1.4);
    eater.state = 'eat';
    eater.action = isHuman
      ? `Devorando cadáver de ${carcass.name || 'morador'}`
      : `Comendo carcaça de ${ANIMAL_SPECIES[carcass.species]?.label?.toLowerCase() || 'animal'}`;
    eater.targetX = null;
    eater.targetY = null;
    eater.targetCarcassId = null;
    eater.stateTimer = 2.5;
    const cx = isHuman ? (carcass.entity?.x ?? carcass.position?.x) : carcass.x;
    const cy = isHuman ? (carcass.entity?.y ?? carcass.position?.y) : carcass.y;
    this.city.sanitation?.emitCombatBlood?.(cx, cy, 0.22);
    if (carcass.carcassFood <= 0) {
      if (carcass.entity) carcass.entity.destroyed = true;
      if (isHuman) {
        carcass.status = 'cremated';
        carcass.consumedByFauna = true;
        carcass.action = 'Corpo devorado por animais';
        if (this.city.justice) this.city.justice.corpseRevision = (this.city.justice.corpseRevision || 0) + 1;
        this.city.log?.(`O cadáver de ${carcass.name || 'um morador'} foi devorado por animais.`, 'justice', [carcass.citizenId].filter(Boolean), { kind: 'corpse-devoured', bodyId: carcass.id });
      } else {
        this.animals.delete(carcass.id);
      }
    }
    return true;
  }

  findPrey(predator) {
    const predSpec = ANIMAL_SPECIES[predator.species];
    const isAquatic = !!predSpec?.aquatic;
    const isPiscivore = PISCIVORE_SPECIES.has(predator.species);
    let closest = null, bestDist = isPiscivore ? 10 : 14;
    let counts = null;
    const huntable = new Map();
    for (const a of this.animals.values()) {
      if (a === predator || a.dead || a.entity?.destroyed || a.category !== 'wild') continue;
      const sp = ANIMAL_SPECIES[a.species];
      if (!sp) continue;
      if (isAquatic) {
        if (!sp.aquatic || sp.size >= (predSpec.size || 0.4)) continue;
      } else if (isPiscivore) {
        if (!sp.aquatic) continue;
      } else {
        if (sp.aquatic || sp.temperament === 'predator') continue;
      }
      const d = Math.hypot(a.x - predator.x, a.y - predator.y);
      if (!(d < bestDist)) continue;
      // Count only when prey is in reach. Within this synchronous search the
      // breeding reserve is identical for every candidate of the same species.
      // Preserve breeding reserve so predators never cause species extinction.
      if (!counts) {
        counts = new Map();
        for (const animal of this.animals.values()) {
          if (animal.dead || animal.entity?.destroyed || animal.category !== 'wild') continue;
          counts.set(animal.species, (counts.get(animal.species) || 0) + 1);
        }
      }
      let allowed = huntable.get(a.species);
      if (allowed === undefined) {
        allowed = !((counts.get(a.species) || 0) <= this.minViableCount(a.species));
        huntable.set(a.species, allowed);
      }
      if (!allowed) continue;
      bestDist = d; closest = a;
    }
    return closest ? { animal: closest, dist: bestDist } : null;
  }

  decideBehavior(animal, isNight) {
    const spec = ANIMAL_SPECIES[animal.species];
    if (!spec) return;
    const minute = this.city.minute;

    if (animal.riderId != null) return;

    // 0. Tamed companion follows owner
    if (animal.tamed && animal.role === 'companion' && animal.ownerId != null) {
      const owner = this.city.society?.citizen?.(animal.ownerId) || this.city.citizens?.find(c => c.id === animal.ownerId);
      if (owner && !owner.dead && owner.entity && !owner.entity.destroyed) {
        const dist = Math.hypot(owner.entity.x - animal.x, owner.entity.y - animal.y);
        if (dist > 3.0) {
          animal.state = 'walk';
          animal.action = 'Acompanhando tutor';
          animal.targetX = owner.entity.x;
          animal.targetY = owner.entity.y;
          animal.stateTimer = 2.5;
          return;
        }
      }
    }

    // 1. Immediate threat / predator reaction (wild/untamed only)
    const threat = animal.tamed ? null : this.nearbyThreat(animal);
    if (threat && (spec.temperament === 'shy' || (spec.temperament === 'docile' && threat.dist < 2.5))) {
      const dx = animal.x - threat.x, dy = animal.y - threat.y;
      const len = Math.hypot(dx, dy) || 1;
      animal.state = 'flee';
      animal.action = 'Fugindo de morador';
      animal.targetX = animal.x + (dx / len) * 6;
      animal.targetY = animal.y + (dy / len) * 6;
      animal.stateTimer = 2.5;
      return;
    }

    if (threat && (animal.provokedUntil > minute || (spec.temperament === 'predator' && animal.hunger < 35))) {
      animal.state = 'walk';
      animal.action = 'Atacando ameaça';
      animal.targetX = threat.x;
      animal.targetY = threat.y;
      animal.stateTimer = 2.0;
      if (threat.dist < 1.3 && threat.citizen && !threat.citizen.dead) {
        threat.citizen.needs.health = Math.max(0, (threat.citizen.needs.health ?? 100) - 8);
        this.city.sanitation?.emitCombatBlood?.(threat.citizen.entity.x, threat.citizen.entity.y, 0.7);
        this.city.sanitation?.soilCitizen?.(threat.citizen, 'sangue', 10, null, 'legs');
        animal.hunger = Math.min(100, animal.hunger + 15);
      }
      return;
    }

    // 1.9 Scavenge carcasses (carnivores and omnivores, including human corpses)
    if ((spec.diet === 'carnivore' || spec.diet === 'omnivore') && animal.hunger < 85 && animal.stateTimer <= 0) {
      const carcass = this.findCarcass(animal, 28);
      if (carcass) {
        if (carcass.dist < 1.2) {
          this.feedOnCarcass(animal, carcass.animal);
          return;
        }
        animal.inTreePlantId = null;
        animal.state = 'walk';
        animal.action = carcass.isHuman ? 'Atraído por cadáver' : 'Indo comer carcaça';
        animal.targetX = carcass.x;
        animal.targetY = carcass.y;
        animal.targetCarcassId = carcass.targetId;
        animal.stateTimer = 3.0;
        return;
      }
    }

    // 2. Predator and piscivore hunting wild prey (guarded by minViableCount)
    if ((spec.temperament === 'predator' || (PISCIVORE_SPECIES.has(animal.species) && animal.hunger < 65) || (spec.aquatic && spec.diet === 'carnivore' && animal.hunger < 55)) && animal.hunger < 65) {
      const prey = this.findPrey(animal);
      if (prey) {
        const catchRange = PISCIVORE_SPECIES.has(animal.species) ? 1.65 : 1.2;
        if (prey.dist < catchRange) {
          this.markDead(prey.animal, 'Abatido');
          this.feedOnCarcass(animal, prey.animal);
          animal.action = `Devora ${ANIMAL_SPECIES[prey.animal.species]?.label?.toLowerCase() || 'presa'}`;
          return;
        }
        if (!PISCIVORE_SPECIES.has(animal.species) || this.canOccupy(prey.animal.x, prey.animal.y, animal.species, animal.buildingId)) {
          animal.state = 'walk';
          animal.action = `Caçando ${ANIMAL_SPECIES[prey.animal.species]?.label?.toLowerCase() || 'presa'}`;
          animal.targetX = prey.animal.x;
          animal.targetY = prey.animal.y;
          animal.stateTimer = 2.0;
          return;
        }
      }
    }

    // 2.5 Arboreal animals climb mature timber trees to eat and sleep
    if (spec.nearBuilding && animal.stateTimer <= 0 && this.city.buildings?.length) {
      const building = this.city.buildings.reduce((best, candidate) => {
        if (!candidate.entity || candidate.entity.destroyed) return best;
        const x = candidate.entity.x + (candidate.width || 3) * 0.5;
        const y = candidate.entity.y + (candidate.depth || 3) * 0.5;
        const distance = Math.hypot(x - animal.x, y - animal.y);
        return distance <= 6 && (!best || distance < best.distance) ? { candidate, distance } : best;
      }, null)?.candidate;
      if (building) {
        const side = (animal.id || 0) % 4;
        const left = building.entity.x - 0.10;
        const right = building.entity.x + (building.width || 3) + 0.10;
        const front = building.entity.y - 0.10;
        const back = building.entity.y + (building.depth || 3) + 0.10;
        const wallPoints = [
          { x: left, y: building.entity.y + (building.depth || 3) * 0.5, nx: -1, ny: 0 },
          { x: right, y: building.entity.y + (building.depth || 3) * 0.5, nx: 1, ny: 0 },
          { x: building.entity.x + (building.width || 3) * 0.5, y: front, nx: 0, ny: -1 },
          { x: building.entity.x + (building.width || 3) * 0.5, y: back, nx: 0, ny: 1 },
        ];
        const wall = wallPoints[side];
        animal.x = wall.x;
        animal.y = wall.y;
        animal.entity.x = wall.x;
        animal.entity.y = wall.y;
        animal.angle = Math.atan2(wall.nx, wall.ny);
        animal.altitude = 1.25;
        animal.targetAltitude = 1.25;
        animal.clinging = true;
        animal.clingingBuildingId = building.id;
        animal.targetX = null;
        animal.targetY = null;
        if (isNight) {
          animal.state = 'eat';
          animal.action = 'Caçando insetos na parede';
          animal.stateTimer = 3.5 + Math.random() * 2.5;
        } else {
          animal.state = 'sleep';
          animal.action = 'Repousando na parede';
          animal.stateTimer = 6 + Math.random() * 5;
        }
        return;
      }
    }

    if (spec.arboreal && animal.stateTimer <= 0) {
      const tree = this.findTreeSpot(animal.x, animal.y, 12);
      if (tree) {
        const tx = tree.x + 0.5, ty = tree.y + 0.5;
        const dist = Math.hypot(tx - animal.x, ty - animal.y);
        if (dist <= 0.9) {
          animal.inTreePlantId = tree.id;
          animal.targetAltitude = this.treeCanopyAltitude(tree);
          animal.altitude = animal.targetAltitude;
          animal.targetX = null;
          animal.targetY = null;
          const restingPeriod = spec.activity === 'nocturnal' ? !isNight : isNight;
          if (restingPeriod && animal.hunger < 78) {
            animal.state = 'sleep';
            animal.action = 'Dormindo na árvore';
            animal.stateTimer = 5 + Math.random() * 5;
          } else {
            animal.state = 'eat';
            animal.action = spec.foragingMode === 'ants' ? 'Forrageando formigas na árvore' : 'Alimentando-se na copa';
            animal.stateTimer = 3.5 + Math.random() * 2.5;
          }
          return;
        }
        animal.altitude = 0;
        animal.targetAltitude = 0;
        animal.inTreePlantId = null;
        animal.state = 'walk';
        animal.action = 'Indo para árvore';
        animal.targetX = tx;
        animal.targetY = ty;
        animal.targetTreeId = tree.id;
        animal.stateTimer = 5.0;
        return;
      }
      animal.altitude = 0;
      animal.targetAltitude = 0;
      animal.inTreePlantId = null;
    }

    // 2.6 Flying birds build nests, fly, and perch
    if (spec.canFly && animal.stateTimer <= 0) {
      if (!animal.nestId && Math.random() < 0.25) this.tryBuildNest(animal);
      const nest = animal.nestId ? this.nests.get(animal.nestId) : null;
      if (isNight && nest) {
        const d = Math.hypot(nest.x - animal.x, nest.y - animal.y);
        if (d <= 0.8) {
          animal.altitude = nest.z;
          animal.state = 'sleep';
          animal.action = 'No ninho';
          animal.targetX = null;
          animal.targetY = null;
          animal.stateTimer = 6 + Math.random() * 6;
          return;
        }
        animal.state = 'walk';
        animal.action = 'Voando para o ninho';
        animal.targetX = nest.x;
        animal.targetY = nest.y;
        animal.targetAltitude = Math.max(2.2, nest.z);
        animal.stateTimer = 4.0;
        return;
      }
      if (!isNight && Math.random() < 0.7) {
        const perches = this.surfacePerchCandidates(animal.x, animal.y, 18);
        if (perches.length && Math.random() < 0.78) {
          const perch = perches[Math.floor(Math.random() * perches.length)];
          animal.state = 'walk';
          animal.action = 'Voando para poleiro';
          animal.targetX = perch.x;
          animal.targetY = perch.y;
          animal.perchAltitude = perch.z;
          animal.targetAltitude = Math.max(2.2, perch.z + 0.8);
          animal.stateTimer = 4.5;
          return;
        }
        for (let attempt = 0; attempt < 10; attempt++) {
          const fx = Math.max(1, Math.min(this.city.world.width - 2, Math.floor(animal.x) + Math.floor(Math.random() * 25) - 12 + 0.5));
          const fy = Math.max(1, Math.min(this.city.world.height - 2, Math.floor(animal.y) + Math.floor(Math.random() * 25) - 12 + 0.5));
          if (!this.canOccupy(fx, fy, animal.species, animal.buildingId, 0)) continue;
          animal.state = 'walk';
          animal.action = 'Voando';
          animal.targetX = fx;
          animal.targetY = fy;
          animal.perchAltitude = 0;
          animal.targetAltitude = 2.2 + Math.random() * 1.4;
          animal.stateTimer = 4.5;
          return;
        }
      }
    }

    if (animal.stateTimer > 0) return;

    // 3. Rest outside the species' activity window.
    const timeOfDay = minute % 1440;
    const atDawn = timeOfDay >= 270 && timeOfDay < 420;
    const restingPeriod = spec.activity === 'dawn' ? !atDawn : spec.activity === 'nocturnal' ? !isNight : isNight;
    const restChance = spec.activity === 'dawn' || (spec.activity === 'nocturnal' && !isNight) ? 1 : 0.45;
    if (restingPeriod && spec.temperament !== 'predator' && Math.random() < restChance) {
      animal.state = 'sleep';
      animal.action = 'Dormindo';
      animal.targetX = null;
      animal.targetY = null;
      animal.stateTimer = 8 + Math.random() * 8;
      return;
    }

    // 4. Graze grass or forage for non-predators
    if (spec.temperament !== 'predator' && animal.hunger < 82) {
      const tx = Math.floor(animal.x), ty = Math.floor(animal.y), tile = tileAt(this.city.world, tx, ty);
      if (spec.grazesGrass) {
        if ((tile === 0 || tile === 9) && !this.grazedTiles.has(`${tx},${ty}`) && Math.random() < 0.65) {
          this.grazeCell(tx, ty, 90, animal.x, animal.y);
          animal.state = 'eat';
          animal.action = 'Pastando grama';
          animal.targetX = null;
          animal.targetY = null;
          animal.stateTimer = 3.0 + Math.random() * 2.0;
          return;
        }
        const spot = this.findGrazeSpot(animal);
        if (spot) {
          animal.state = 'walk';
          animal.action = 'Procurando pasto';
          animal.targetX = spot.x;
          animal.targetY = spot.y;
          animal.stateTimer = 4.0;
          return;
        }
      } else if (Math.random() < 0.55) {
        animal.state = 'eat';
        animal.action = spec.foragingMode === 'ants'
          ? 'Forrageando formigas'
          : spec.diet === 'insectivore' ? 'Caçando insetos' : 'Forrageando';
        animal.targetX = null;
        animal.targetY = null;
        animal.stateTimer = 2.5 + Math.random() * 2.0;
        return;
      }
    }

    // 5. Roam or brief rest
    if (Math.random() < 0.78) {
      const target = this.findRoamTarget(animal);
      if (target) {
        animal.state = 'walk';
        animal.action = animal.buildingId != null ? 'Circulando no pasto' : 'Explorando o habitat';
        animal.targetX = target.x;
        animal.targetY = target.y;
        animal.stateTimer = 4.5;
        return;
      }
    }
    animal.state = 'idle';
    animal.action = 'Observando';
    animal.targetX = null;
    animal.targetY = null;
    animal.stateTimer = 1.2 + Math.random() * 1.8;
  }

  advanceHerdedAnimal(animal,dt){
    if(animal.herdedById==null||animal.dead)return false;
    const worker=this.city.society?.citizen(animal.herdedById);if(!worker||worker.entity.destroyed||worker.resourceJob?.sourceId!==animal.id){animal.herdedById=null;return false;}
    const dx=worker.entity.x-animal.x,dy=worker.entity.y-animal.y,distance=Math.hypot(dx,dy);animal.action='Acompanhando trabalhador até o criadouro';animal.state='walk';animal.targetX=null;animal.targetY=null;
    if(distance>.8){const speed=Math.max(1.6,ANIMAL_SPECIES[animal.species]?.speed||1),step=Math.min(distance-.8,speed*dt),x=animal.x+dx/distance*step,y=animal.y+dy/distance*step;if(!this.city.walkable||this.city.walkable(Math.floor(x),Math.floor(y))){animal.x=x;animal.y=y;animal.entity.x=x;animal.entity.y=y;animal.angle=Math.atan2(dx,dy);}}
    return true;
  }

  update(dt = 0.016) {
    if (!dt || dt <= 0) return;
    const stepDt = Math.min(0.25, dt);
    const hour = Math.floor((this.city.minute % 1440) / 60);
    const isNight = hour >= 22 || hour < 5;
    this.pruneOrphanedNests();

    for (const animal of this.animals.values()) {
      if (animal.dead || animal.entity?.destroyed) {
        animal.altitude = 0;
        animal.targetAltitude = 0;
        animal.inTreePlantId = null;
        continue;
      }
      const spec = ANIMAL_SPECIES[animal.species];
      if(this.advanceHerdedAnimal(animal,stepDt))continue;
      if (animal.riderId != null) {
        const rider = this.city.society?.citizen?.(animal.riderId) || this.city.citizens?.find(c => c.id === animal.riderId);
        if (!rider || rider.dead || rider.entity?.destroyed || rider.ridingAnimalId !== animal.id) {
          animal.riderId = null;
          animal.state = 'idle';
        } else {
          const dx = rider.entity.x - animal.x, dy = rider.entity.y - animal.y;
          const moved = Math.hypot(dx, dy) > 0.002;
          if (moved) animal.angle = Math.atan2(dx, dy);
          animal.x = rider.entity.x;
          animal.y = rider.entity.y;
          animal.entity.x = rider.entity.x;
          animal.entity.y = rider.entity.y;
          animal.altitude = 0;
          animal.targetAltitude = 0;
          animal.inTreePlantId = null;
          animal.state = moved ? 'walk' : 'idle';
          animal.action = 'Servindo de montaria';
          continue;
        }
      }
      if (animal.inTreePlantId != null) {
        const hostTree = this.city.nature?.plants?.get?.(animal.inTreePlantId);
        const onTree = hostTree && !hostTree.entity?.destroyed && Math.hypot(hostTree.x + 0.5 - animal.x, hostTree.y + 0.5 - animal.y) <= 1.2 && (animal.state === 'eat' || animal.state === 'sleep');
        if (!onTree) {
          animal.inTreePlantId = null;
          animal.altitude = 0;
          animal.targetAltitude = 0;
          if (!hostTree || hostTree.entity?.destroyed) animal.state = 'idle';
        }
      }
      if (animal.clinging) {
        const wallBuilding = this.city.buildings?.find(b => b.id === animal.clingingBuildingId && b.entity && !b.entity.destroyed);
        if (!wallBuilding) {
          animal.clinging = false;
          animal.clingingBuildingId = null;
          animal.altitude = 0;
          animal.targetAltitude = 0;
        }
      }
      animal.stateTimer = Math.max(0, (animal.stateTimer ?? 0) - stepDt);
      animal.thinkTimer = (animal.thinkTimer ?? 0) - stepDt;

      if (animal.thinkTimer <= 0) {
        animal.thinkTimer = 0.4 + Math.random() * 0.5;
        this.decideBehavior(animal, isNight);
      }

      if (!spec?.canFly && !spec?.aquatic && animal.inTreePlantId == null && !animal.clinging) {
        animal.altitude = 0;
        animal.targetAltitude = 0;
      } else if (spec?.aquatic) {
        animal.altitude = -0.36;
        animal.targetAltitude = -0.36;
      }

      if (animal.state === 'eat') {
        animal.hunger = Math.min(100, animal.hunger + 8 * stepDt);
      } else if (animal.category === 'wild') {
        animal.hunger = Math.max(0, (animal.hunger ?? 70) - FAUNA_RULES.hungerPerMinute * 0.12 * stepDt);
        if (animal.hunger <= 0) {
          animal.health = Math.max(0, (animal.health ?? 100) - 0.8 * stepDt);
          if (animal.health <= 0) {
            this.markDead(animal, 'Inanição');
            continue;
          }
        }
      }

      // Smoothly ascend or descend toward targetAltitude
      const targetAlt = animal.targetAltitude ?? animal.altitude ?? 0;
      if (Math.abs((animal.altitude || 0) - targetAlt) > 0.01) {
        const diff = targetAlt - (animal.altitude || 0);
        const step = Math.min(Math.abs(diff), 2.2 * stepDt);
        animal.altitude = (animal.altitude || 0) + Math.sign(diff) * step;
      }

      if (animal.targetX != null && (animal.state === 'walk' || animal.state === 'flee')) {
        const spec = ANIMAL_SPECIES[animal.species];
        if (spec?.canFly) {
          const distLeft = Math.hypot(animal.targetX - animal.x, animal.targetY - animal.y);
          const destAlt = animal.action === 'Voando para poleiro' ? (animal.perchAltitude ?? 1.5) : animal.action === 'Voando para o ninho' ? (this.nests.get(animal.nestId)?.z ?? 1.8) : 0.25;
          animal.targetAltitude = distLeft < 1.8 ? destAlt : Math.max(animal.targetAltitude || 0, destAlt + 0.6, 2.2);
        }
        const speedMult = animal.state === 'flee' ? 1.75 : spec?.aquatic ? 0.45 : 1.0;
        const arrived = this.moveTowards(animal, animal.targetX, animal.targetY, speedMult, stepDt);
        if (arrived) {
          animal.targetX = null;
          animal.targetY = null;
          if (animal.action === 'Voando para poleiro') {
            animal.targetAltitude = animal.perchAltitude ?? 1.5;
            animal.state = 'idle';
            animal.action = 'Empoleirado';
            animal.stateTimer = 3.0 + Math.random() * 4.0;
            animal.thinkTimer = 0.5;
          } else if ((animal.action === 'Indo comer carcaça' || animal.action === 'Atraído por cadáver') && animal.targetCarcassId != null) {
            const carcass = this.getCarcassByTarget(animal.targetCarcassId);
            if (!this.feedOnCarcass(animal, carcass)) {
              animal.targetCarcassId = null;
              animal.state = 'idle';
              animal.action = 'Observando';
              animal.stateTimer = 1.0;
            }
            animal.targetAltitude = 0;
            animal.thinkTimer = 0.5;
          } else if (animal.action === 'Indo para árvore' && spec?.arboreal) {
            const tree = animal.targetTreeId != null ? this.city.nature?.plants?.get?.(animal.targetTreeId) : this.findTreeSpot(animal.x, animal.y, 2);
            animal.inTreePlantId = tree?.id ?? null;
            animal.targetAltitude = tree ? this.treeCanopyAltitude(tree) : 0;
            animal.altitude = animal.targetAltitude;
            animal.state = tree ? 'eat' : 'idle';
            animal.action = tree ? 'Alimentando-se na copa' : 'Observando';
            animal.stateTimer = 3.5 + Math.random() * 2.5;
            animal.thinkTimer = 0.5;
          } else if (animal.action === 'Voando para o ninho' && animal.nestId && this.nests.has(animal.nestId)) {
            const nest = this.nests.get(animal.nestId);
            animal.targetAltitude = nest.z;
            animal.state = 'sleep';
            animal.action = 'No ninho';
            animal.stateTimer = 6.0;
            animal.thinkTimer = 0.5;
          } else if (animal.action === 'Procurando pasto') {
            this.grazeCell(Math.floor(animal.x), Math.floor(animal.y), 90, animal.x, animal.y);
            animal.targetAltitude = 0;
            animal.state = 'eat';
            animal.action = 'Pastando grama';
            animal.stateTimer = 3.0 + Math.random() * 2.0;
            animal.thinkTimer = 0.5;
          } else {
            const overWater = tileAt(this.city.world, Math.floor(animal.x), Math.floor(animal.y)) === TILE_WATER;
            if (spec?.canFly && overWater) {
              animal.targetAltitude = 2.4;
              animal.thinkTimer = 0.1;
            } else {
              animal.targetAltitude = spec?.aquatic ? -0.36 : 0;
              animal.state = 'idle';
              animal.action = 'Observando';
              animal.stateTimer = 0.8 + Math.random() * 1.2;
              animal.thinkTimer = 0.3;
            }
          }
        }
      }
    }

    this.reproduceTimer = (this.reproduceTimer ?? 0) + stepDt;
    if (this.reproduceTimer >= FAUNA_RULES.reproduceInterval) {
      this.reproduceTimer = 0;
      this.sustainEcosystem();
    }
  }

  sustainEcosystem() {
    const world = this.city.world;
    if (!world?.width || !world?.height) return;
    const bySpecies = new Map();
    let totalLand = 0, totalAquatic = 0;
    for (const a of this.animals.values()) {
      if (a.dead || a.entity?.destroyed || a.category !== 'wild') continue;
      if (ANIMAL_SPECIES[a.species]?.aquatic) totalAquatic++;
      else totalLand++;
      let list = bySpecies.get(a.species);
      if (!list) { list = []; bySpecies.set(a.species, list); }
      list.push(a);
    }
    for (const species of ANIMAL_SPECIES_IDS) {
      const isAquatic = !!ANIMAL_SPECIES[species]?.aquatic;
      if (isAquatic ? totalAquatic >= FAUNA_RULES.maxWildAquatic : totalLand >= FAUNA_RULES.maxWildAnimals) continue;
      const cap = this.speciesCapacity(species);
      const list = bySpecies.get(species) || [];
      if (list.length >= cap) continue;
      const healthy = list.filter(a => (a.hunger ?? 70) >= 50 && (a.health ?? 100) >= 65);
      if (list.length >= 2 && healthy.length >= 1) {
        const parent = healthy[Math.floor(Math.random() * healthy.length)];
        for (let attempt = 0; attempt < 8; attempt++) {
          const sx = Math.floor(parent.x) + Math.floor(Math.random() * 5) - 2;
          const sy = Math.floor(parent.y) + Math.floor(Math.random() * 5) - 2;
          if (!this.matchesHabitat(sx, sy, species)) continue;
          const baby = this.spawn(sx, sy, species, { hunger: 75 });
          if (baby) {
            parent.hunger = Math.max(25, parent.hunger - 20);
            if (isAquatic) totalAquatic++; else totalLand++;
            break;
          }
        }
      } else if (list.length < Math.min(2, cap)) {
        // Gentle immigration fallback prevents permanent local extinction.
        for (let attempt = 0; attempt < 16; attempt++) {
          const sx = Math.floor(Math.random() * world.width);
          const sy = Math.floor(Math.random() * world.height);
          if (!this.matchesHabitat(sx, sy, species)) continue;
          if (this.spawn(sx, sy, species, { hunger: 75 })) {
            if (isAquatic) totalAquatic++; else totalLand++;
            break;
          }
        }
      }
    }
  }

  syncRanches() {
    for (const b of this.city.buildings || []) {
      if (!b.active || b.entity?.destroyed) continue;
      const speciesList = RANCH_ANIMALS[b.type];
      if (!speciesList) continue;
      let count = 0;
      for (const a of this.animals.values()) {
        if (!a.dead && !a.entity?.destroyed && a.buildingId === b.id) count++;
      }
      const target = Math.min(6, Math.max(2, Math.floor(((b.width || 4) * (b.depth || 4)) / 8)));
      const bx = b.entity.x, by = b.entity.y, bw = Math.max(2, b.width || 4), bd = Math.max(2, b.depth || 4);
      for (let attempt = 0; attempt < 20 && count < target; attempt++) {
        const species = speciesList[count % speciesList.length];
        const x = Math.floor(bx + 0.5 + Math.random() * (bw - 1));
        const y = Math.floor(by + 0.5 + Math.random() * (bd - 1));
        if (this.spawn(x, y, species, { livestock: true, buildingId: b.id })) count++;
      }
    }
  }

  feedLivestock(building, feedGood = 'racao_bovina') {
    if (!building?.inventory || !(building.inventory[feedGood] > 0)) return 0;
    let fed = 0;
    for (const a of this.animals.values()) {
      if (a.dead || a.entity?.destroyed || a.buildingId !== building.id || a.hunger >= 85) continue;
      if (!(building.inventory[feedGood] > 0)) break;
      building.inventory[feedGood]--;
      a.hunger = Math.min(100, a.hunger + FAUNA_RULES.feedRestore);
      a.state = 'eat';
      a.stateUntil = this.city.minute + 2;
      fed++;
    }
    return fed;
  }

  huntNearest(hunter, { species = null, maxDist = 14, lodge = null } = {}) {
    if (!hunter?.entity || hunter.entity.destroyed) return null;
    let target = null, bestDist = maxDist;
    for (const a of this.animals.values()) {
      if (a.dead || a.entity?.destroyed || a.category !== 'wild') continue;
      if (species && a.species !== species) continue;
      const d = Math.hypot(a.x - hunter.entity.x, a.y - hunter.entity.y);
      if (d < bestDist) { bestDist = d; target = a; }
    }
    if (!target) return null;
    if (bestDist > 1.8) {
      return { status: 'tracking', animal: target, dist: bestDist };
    }
    const weaponBoost = (hunter.inventory?.arco_caca > 0 || lodge?.inventory?.arco_caca > 0) ? 2 : 1;
    target.health -= FAUNA_RULES.huntDamage * weaponBoost;
    target.provokedUntil = this.city.minute + 10;
    this.city.sanitation?.emitCombatBlood?.(target.x, target.y, target.health <= 0 ? 1.0 : 0.45);
    this.city.sanitation?.soilCitizen?.(hunter, 'sangue', target.health <= 0 ? 6 : 2, null, 'arms');
    if (target.health <= 0) {
      this.markDead(target, 'Abatido', this.city.minute);
      const spec = ANIMAL_SPECIES[target.species];
      // The kill leaves a carcass. Products require physical butchery/carrying;
      // milk, eggs and wool are recurring live-animal products, never death loot.
      return { status: 'carcass', animal: target, products: Object.fromEntries(Object.entries(spec?.products||{}).filter(([good])=>!['leite','ovos','la'].includes(good))) };
    }
    return { status: 'wounded', animal: target, health: target.health };
  }

  tameAnimal(citizen, animal) {
    if (!citizen || !animal || animal.dead || animal.entity?.destroyed) return false;
    const spec = ANIMAL_SPECIES[animal.species];
    if (!spec?.tameable) return false;
    animal.tamed = true;
    animal.category = 'tamed';
    animal.ownerId = citizen.id;
    animal.accountId = citizen.accountId || null;
    animal.role = spec.role || 'companion';
    animal.state = 'idle';
    animal.action = animal.role === 'mount' ? 'Montaria domesticada' : 'Companhia';
    animal.targetX = null;
    animal.targetY = null;
    citizen.animalIds ??= [];
    if (!citizen.animalIds.includes(animal.id)) citizen.animalIds.push(animal.id);
    return true;
  }

  mountAnimal(citizen, animal) {
    if (!citizen || !animal || animal.dead || animal.entity?.destroyed) return false;
    if (!animal.tamed || animal.role !== 'mount') return false;
    if (animal.riderId != null && animal.riderId !== citizen.id) return false;
    if (citizen.ridingAnimalId != null && citizen.ridingAnimalId !== animal.id) this.dismountAnimal(citizen);
    animal.riderId = citizen.id;
    animal.state = 'idle';
    animal.action = 'Servindo de montaria';
    animal.targetX = null;
    animal.targetY = null;
    citizen.ridingAnimalId = animal.id;
    return true;
  }

  dismountAnimal(citizen) {
    if (!citizen || citizen.ridingAnimalId == null) return false;
    const animal = this.animals.get(citizen.ridingAnimalId);
    if (animal && animal.riderId === citizen.id) {
      animal.riderId = null;
      animal.state = 'idle';
      animal.action = 'Montaria em repouso';
    }
    citizen.ridingAnimalId = null;
    return true;
  }

  mountSpeedFor(citizen) {
    if (citizen?.ridingAnimalId == null) return 1;
    const animal = this.animals.get(citizen.ridingAnimalId);
    if (!animal || animal.dead || animal.riderId !== citizen.id) return 1;
    return ANIMAL_SPECIES[animal.species]?.mountSpeed || 1.5;
  }

  tradeAnimal(seller, buyer, animal, price = null) {
    if (!buyer || !animal || animal.dead || animal.entity?.destroyed) return false;
    const spec = ANIMAL_SPECIES[animal.species];
    const amount = price ?? spec?.marketPrice ?? 4000;
    const buyerAcc = buyer.accountId;
    const sellerAcc = seller?.accountId || animal.accountId || 'treasury';
    if (!buyerAcc || !this.city.transfer?.(buyerAcc, sellerAcc, amount, `Compra de ${spec?.label || animal.species}`)) {
      return false;
    }
    if (animal.riderId != null) {
      const prevRider = this.city.society?.citizen?.(animal.riderId) || this.city.citizens?.find(c => c.id === animal.riderId);
      if (prevRider) this.dismountAnimal(prevRider);
    }
    if (seller?.animalIds) seller.animalIds = seller.animalIds.filter(id => id !== animal.id);
    animal.tamed = true;
    animal.category = 'tamed';
    animal.ownerId = buyer.id;
    animal.accountId = buyerAcc;
    animal.role = spec?.role || 'companion';
    buyer.animalIds ??= [];
    if (!buyer.animalIds.includes(animal.id)) buyer.animalIds.push(animal.id);
    return true;
  }

  updateMinute() {
    const minute = this.city.minute;
    if (minute % 15 === 0) this.syncRanches();
    for (const [key, patch] of this.grazedTiles) {
      const due = patch?.due ?? patch;
      if (minute >= due) {
        this.grazedTiles.delete(key);
        this.grazeRevision++;
      }
    }
    const hour = Math.floor((minute % 1440) / 60);
    const isNight = hour >= 22 || hour < 5;

    for (const [id, animal] of this.animals) {
      if (animal.entity?.destroyed) { this.animals.delete(id); continue; }
      if (animal.dead) {
        if ((animal.carcassFood != null && animal.carcassFood <= 0) || (animal.deadAt != null && minute - animal.deadAt >= 120)) {
          animal.entity.destroyed = true;
          this.animals.delete(id);
        }
        continue;
      }
      if (animal.state === 'eat') {
        animal.hunger = Math.min(100, animal.hunger + 8);
      } else {
        animal.hunger = Math.max(0, animal.hunger - FAUNA_RULES.hungerPerMinute);
      }
      if (animal.hunger <= 0) {
        animal.health = Math.max(0, (animal.health ?? 100) - 2.5);
        if (animal.health <= 0) {
          this.markDead(animal, 'Morto por inanição', minute);
          continue;
        }
      } else if (animal.hunger > 50 && animal.health < 100) {
        animal.health = Math.min(100, animal.health + 0.5);
      }
      if(animal.herdedById!=null&&this.advanceHerdedAnimal(animal,0))continue;
      if (animal.stateTimer <= 0 || animal.thinkTimer == null) {
        this.decideBehavior(animal, isNight);
      }
    }
  }
}
