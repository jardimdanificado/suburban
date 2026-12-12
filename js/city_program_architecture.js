/**
 * Program-first floor plans for public, commercial and productive buildings.
 * These are functional game layouts, not historical reconstructions.
 * Coordinates are local grid cells so old building IDs and save formats stay
 * independent of the presentation chosen for newly constructed buildings.
 */

const OPEN_AIR_TYPES = new Set(['quarry', 'park', 'bike_rack']);
const PUBLIC_TYPES = new Set(['townhall', 'council_chamber', 'bank', 'courthouse']);
const MARKET_TYPES = new Set(['market', 'greengrocer']);
const STORAGE_TYPES = new Set(['warehouse', 'depot', 'storehouse', 'lumberyard', 'marine_lumberyard']);
const FARM_TOWER_TYPES = new Set(['farm_tower']);

function normalizeSide(building) {
  const door = building?.door, entity = building?.entity;
  if (!door || !entity) return 'front';
  const rotation = (building.rotation || 0) % 2;
  const width = rotation ? building.depth : building.width;
  const depth = rotation ? building.width : building.depth;
  const distances = [
    ['left', Math.abs(door.x - entity.x)],
    ['right', Math.abs(door.x - (entity.x + width))],
    ['back', Math.abs(door.y - entity.y)],
    ['front', Math.abs(door.y - (entity.y + depth))],
  ];
  distances.sort((a, b) => a[1] - b[1]);
  const world = distances[0][0];
  const worldIndex = { front: 0, right: 1, back: 2, left: 3 }[world];
  return ['front', 'right', 'back', 'left'][(worldIndex - (building.rotation || 0) + 8) % 4];
}

function planIdFor(building) {
  const explicit = String(building?.programPlan || building?.architecturePlan || '');
  if (['courthouse', 'townhall', 'council_chamber', 'bank', 'market_hall', 'workshop', 'warehouse', 'industrial_shed', 'vertical_farm'].includes(explicit)) return explicit;
  return programPlanIdFor(building?.architecture, building?.type);
}

/** Resolve a building's use and (where relevant) style into a structural plan. */
export function programPlanIdFor(architecture, type) {
  const style = String(architecture || ''), use = String(type || '');
  if (use === 'courthouse' || style === 'courthouse_neoclassical') return 'courthouse';
  if (use === 'townhall' || use === 'council_chamber' || use === 'bank') return use;
  if (MARKET_TYPES.has(use)) return 'market_hall';
  if (FARM_TOWER_TYPES.has(use)) return 'vertical_farm';
  if (STORAGE_TYPES.has(use) || /warehouse|storehouse|depot/.test(use)) return 'warehouse';
  if (use === 'shipyard' || /factory|foundry|works$|smelter|refinery|industrial/.test(use)) return 'industrial_shed';
  if (/workshop|repair|artisan|bakery|mill|pottery|shoemaker|jeweler|tailor|publisher/.test(use)) return 'workshop';
  return null;
}

const key = ({ x, y }) => `${x},${y}`;
const cell = (point, z, kind = 'room') => ({ x: point.x, y: point.y, z, kind });

function orientedGrid(width, depth, side) {
  const along = side === 'front' || side === 'back' ? width : depth;
  const inward = side === 'front' || side === 'back' ? depth : width;
  const toLocal = (u, v) => {
    if (side === 'front') return { x: u, y: depth - 1 - v };
    if (side === 'back') return { x: u, y: v };
    if (side === 'left') return { x: v, y: u };
    return { x: width - 1 - v, y: u };
  };
  return { along, inward, toLocal };
}

function buildProgramPlan(building, kind) {
  if (!building || !Number.isInteger(building.width) || !Number.isInteger(building.depth) || building.width < 2 || building.depth < 2) return null;
  if (OPEN_AIR_TYPES.has(building.type) || building.constructionKind === 'open-air') return null;
  const width = building.width, depth = building.depth;
  const floors = Math.max(1, Math.floor(building.floors || 1));
  const entrySide = normalizeSide(building);
  const { along, inward, toLocal } = orientedGrid(width, depth, entrySide);
  const center = Math.floor(along / 2);
  const stair = toLocal(center, inward - 1);
  const entry = toLocal(center, 0);
  const corridor = new Map();
  const rooms = [];
  const roofSections = [];
  const zones = new Map();

  const setZone = (point, zone) => zones.set(key(point), zone);
  const addCorridor = (point, kindName = 'gallery') => corridor.set(key(point), { ...point, kind: kindName });
  const addRoom = (point, zone) => { setZone(point, zone); rooms.push(point); };

  if (['courthouse', 'townhall', 'council_chamber', 'bank'].includes(kind)) {
    // A clear public spine links the actual street entrance, public counters
    // or hearing room, the back offices, and the vertical circulation.
    for (let v = 0; v < inward; v++) addCorridor(toLocal(center, v), v === inward - 1 ? 'stair' : 'gallery');
    for (let v = 0; v < inward; v++) for (let u = 0; u < along; u++) {
      const point = toLocal(u, v);
      if (corridor.has(key(point))) continue;
      let zone;
      if (kind === 'courthouse') zone = v < Math.ceil(inward / 2) ? (v === 0 ? 'waiting' : 'plenary') : 'office';
      else if (kind === 'council_chamber') zone = v < Math.ceil(inward / 2) ? 'plenary' : 'office';
      else if (kind === 'bank') zone = v < Math.ceil(inward / 2) ? (v === 0 ? 'service' : 'waiting') : 'office';
      else zone = v === 0 ? 'service' : v < Math.ceil(inward / 2) ? 'waiting' : 'office';
      addRoom(point, zone);
    }
    roofSections.push({ x: 0, y: 0, width, depth, kind: 'hip', axis: width >= depth ? 'x' : 'z' });
  } else if (kind === 'market_hall') {
    // A continuous public aisle is flanked by sales bays; stock and staff
    // work remain at the rear rather than being mixed into the customer lane.
    const aisle = Math.max(1, Math.min(2, Math.floor(along / 5)));
    const aisleStart = Math.max(0, Math.min(along - aisle, center - Math.floor(aisle / 2)));
    for (let v = 0; v < inward; v++) for (let u = 0; u < along; u++) {
      const point = toLocal(u, v);
      if (u >= aisleStart && u < aisleStart + aisle) { addCorridor(point, v === inward - 1 && u === center ? 'stair' : 'gallery'); continue; }
      const zone = v === inward - 1 ? 'workspace' : v === 0 ? 'service' : 'waiting';
      addRoom(point, zone);
    }
    const roofAxis = along >= inward ? (entrySide === 'front' || entrySide === 'back' ? 'x' : 'z') : (entrySide === 'front' || entrySide === 'back' ? 'z' : 'x');
    roofSections.push({ x: 0, y: 0, width, depth, kind: 'gable', axis: roofAxis });
  } else if (kind === 'warehouse') {
    // A loading/dispatch edge feeds one uninterrupted storage hall. A small
    // staff/service strip remains beside the entrance and aisle.
    for (let v = 0; v < inward; v++) for (let u = 0; u < along; u++) {
      const point = toLocal(u, v);
      if (u === center || u === center - 1 && along >= 5) addCorridor(point, v === inward - 1 && u === center ? 'stair' : 'gallery');
      else addRoom(point, v === 0 ? 'service' : 'workspace');
    }
    roofSections.push({ x: 0, y: 0, width, depth, kind: 'gable', axis: width >= depth ? 'x' : 'z' });
  } else if (kind === 'vertical_farm') {
    // Existing crop systems own planting semantics; this descriptor keeps a
    // central service lane and repeating cultivation bays available to a
    // renderer or room-layout consumer without inventing crop behavior.
    for (let v = 0; v < inward; v++) for (let u = 0; u < along; u++) {
      const point = toLocal(u, v);
      if (u === center) addCorridor(point, v === inward - 1 ? 'stair' : 'gallery');
      else addRoom(point, 'workspace');
    }
    roofSections.push({ x: 0, y: 0, width, depth, kind: 'flat' });
  } else {
    // Small production shops use a clear work aisle with benches/work bays on
    // the sides and service/receiving near the door.
    for (let v = 0; v < inward; v++) for (let u = 0; u < along; u++) {
      const point = toLocal(u, v);
      if (u === center) addCorridor(point, v === inward - 1 ? 'stair' : 'gallery');
      else addRoom(point, v === 0 ? 'service' : 'workspace');
    }
    roofSections.push({ x: 0, y: 0, width, depth, kind: 'shed', axis: width >= depth ? 'x' : 'z', pitch: .28 });
  }

  // Narrow buildings can collapse aisle/zone divisions onto the same tile.
  // The map owns each cell exactly once so room geometry and navigation agree.
  if (!corridor.has(key(stair))) addCorridor(stair, 'stair');
  for (const pointKey of corridor.keys()) {
    const index = rooms.findIndex(point => key(point) === pointKey);
    if (index >= 0) rooms.splice(index, 1);
  }
  const corridorPoints = [...corridor.values()];

  const roomTypeForCell = (_z, x, y) => zones.get(`${x},${y}`) || (kind === 'vertical_farm' ? 'workspace' : 'workspace');
  return {
    kind,
    entrySide,
    entranceCell: entry,
    stairCell: stair,
    roofSections,
    zones,
    roomTypeForCell,
    cellsForFloor(z) { return rooms.map(point => cell(point, z, roomTypeForCell(z, point.x, point.y))); },
    circulationForFloor(z) { return corridorPoints.map(point => cell(point, z, point.kind)); },
    walkCellsForFloor(z) { return [...rooms.map(point => ({ ...point })), ...corridorPoints.map(({ x, y }) => ({ x, y }))]; },
  };
}

/** Return a structural/use plan for the requested building, or null. */
export function programPlanFor(building) {
  const kind = planIdFor(building);
  return kind ? buildProgramPlan(building, kind) : null;
}

/**
 * Draws restrained structural cues for a program plan. These are render-only
 * objects and do not add simulated rooms or make a historical-authenticity
 * claim. Coordinates use the building's local x/y/z convention.
 */
export function addProgramStructuralDetails(THREE, parent, building, style = {}, plan = null) {
  const b = building, kind = plan?.kind;
  if (!THREE?.BoxGeometry || !THREE?.MeshLambertMaterial || !THREE?.Mesh || !parent?.add || !b || !kind) return [];
  const width = Number(b.width), depth = Number(b.depth), floors = Math.max(1, Number(b.floors) || 1), floorHeight = 1.8;
  if (!(width > 0 && depth > 0 && Number.isFinite(width) && Number.isFinite(depth))) return [];
  const entry = plan.entrySide || 'front', height = floors * floorHeight;
  const colors = {
    frame: style.trim ?? style.accent ?? 0x79634b,
    accent: style.accent ?? style.trim ?? 0x8f7655,
    dark: style.roof ?? 0x514840,
    green: 0x6f9a78,
  };
  const materials = new Map(), added = [];
  const material = color => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
    return materials.get(color);
  };
  const box = (w, h, d, x, y, z, color) => {
    if (![w,h,d,x,y,z].every(Number.isFinite) || w <= 0 || h <= 0 || d <= 0) return null;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material(color));
    mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); added.push(mesh); return mesh;
  };
  const faceBar = (side, along, y, span, thickness, color) => {
    if (side === 'front' || side === 'back') {
      const z = side === 'front' ? depth - thickness / 2 : thickness / 2;
      return box(span,.08,thickness,along,y,z,color);
    }
    const x = side === 'left' ? thickness / 2 : width - thickness / 2;
    return box(thickness,.08,span,x,y,along,color);
  };
  const post = (side, along, y, h, color) => {
    const thickness = .12;
    if (side === 'front' || side === 'back') {
      const z = side === 'front' ? depth - thickness / 2 : thickness / 2;
      return box(thickness,h,thickness,along,y,z,color);
    }
    const x = side === 'left' ? thickness / 2 : width - thickness / 2;
    return box(thickness,h,thickness,x,y,along,color);
  };
  const sideLength = entry === 'front' || entry === 'back' ? width : depth;
  const sideCenter = sideLength / 2;

  if (kind === 'market_hall') {
    // A repeated open frame traces the customer aisle through the hall.
    const stations = Math.max(2, Math.floor((entry === 'front' || entry === 'back' ? depth : width) / 2) + 1);
    const aisleHalf = Math.min(.9, Math.max(.48, sideLength * .16));
    for (let station = 0; station < stations; station++) {
      const t = stations === 1 ? .5 : station / (stations - 1);
      const alongLength = entry === 'front' || entry === 'back' ? depth : width;
      const inward = .28 + t * Math.max(0, alongLength - .56);
      const a = entry === 'front' ? { x: sideCenter - aisleHalf, z: depth - inward }
        : entry === 'back' ? { x: sideCenter - aisleHalf, z: inward }
          : entry === 'left' ? { x: inward, z: sideCenter - aisleHalf }
            : { x: width - inward, z: sideCenter - aisleHalf };
      const c = entry === 'front' ? { x: sideCenter + aisleHalf, z: depth - inward }
        : entry === 'back' ? { x: sideCenter + aisleHalf, z: inward }
          : entry === 'left' ? { x: inward, z: sideCenter + aisleHalf }
            : { x: width - inward, z: sideCenter + aisleHalf };
      const y = Math.max(.72, height - .28);
      const span = Math.max(.1, Math.abs(c.x - a.x) || Math.abs(c.z - a.z));
      if (entry === 'front' || entry === 'back') {
        box(span,.07,.1,sideCenter,y,(a.z+c.z)/2,colors.frame);
      } else box(.1,.07,span,(a.x+c.x)/2,y,sideCenter,colors.frame);
      // Eave posts stay just to either side of the central public aisle.
      const postY = Math.min(height - .12, y / 2);
      if (entry === 'front' || entry === 'back') {
        box(.1,postY,.1,a.x,postY/2,a.z,colors.accent); box(.1,postY,.1,c.x,postY/2,c.z,colors.accent);
      } else {
        box(.1,postY,.1,a.x,postY/2,a.z,colors.accent); box(.1,postY,.1,c.x,postY/2,c.z,colors.accent);
      }
    }
  } else if (['courthouse','townhall','council_chamber','bank'].includes(kind)) {
    // A shallow portico clarifies the public threshold, with a clear door bay.
    const count = Math.max(2, Math.min(5, Math.floor(sideLength / 1.25)));
    const doorAlong = Math.max(.55, Math.min(sideLength - .55, sideCenter));
    const y = Math.min(1.48, height - .18);
    for (let i = 0; i < count; i++) {
      const along = .28 + i * (sideLength - .56) / Math.max(1, count - 1);
      if (Math.abs(along - doorAlong) < .34) continue;
      post(entry, along, y / 2, y, colors.frame);
    }
    faceBar(entry, sideCenter, y, Math.min(sideLength - .2, Math.max(1.2, sideLength * .86)), .1, colors.accent);
    // A beam over the entry remains within the wall line and leaves a readable opening.
    if (entry === 'front' || entry === 'back') box(Math.min(sideLength - .2, 1.8),.12,.16,doorAlong,1.58,entry === 'front' ? depth - .08 : .08,colors.accent);
    else box(.16,.12,Math.min(sideLength - .2,1.8),entry === 'left' ? .08 : width - .08,1.58,doorAlong,colors.accent);
  } else if (kind === 'warehouse') {
    // A framed loading opening at the real entry side reads larger than a
    // domestic door while leaving a usable threshold at grade.
    const openingWidth = Math.max(.8, Math.min(2.2, sideLength - .5));
    const openingHeight = Math.max(.9, Math.min(1.58, height - .16));
    const center = sideCenter;
    for (const along of [center - openingWidth / 2, center + openingWidth / 2]) post(entry, along, openingHeight / 2, openingHeight, colors.frame);
    if (entry === 'front' || entry === 'back') {
      const z = entry === 'front' ? depth - .06 : .06;
      box(openingWidth + .12,.14,.14,center,openingHeight,z,colors.accent);
      box(openingWidth,.045,.035,center,.1,z,colors.frame);
    } else {
      const x = entry === 'left' ? .06 : width - .06;
      box(.14,.14,openingWidth + .12,x,openingHeight,center,colors.accent);
      box(.035,.045,openingWidth,x,.1,center,colors.frame);
    }
    // Short repeated shutter ribs mark the loading door without filling it.
    for (let y = .28; y < openingHeight - .16; y += .27) {
      if (entry === 'front' || entry === 'back') box(openingWidth - .12,.025,.04,center,y,entry === 'front' ? depth - .03 : .03,colors.dark);
      else box(.04,.025,openingWidth - .12,entry === 'left' ? .03 : width - .03,y,center,colors.dark);
    }
  } else if (kind === 'workshop' || kind === 'industrial_shed') {
    // High-level louver panels ventilate the work bays; louver width and
    // placement track the actual orientation and remain below the roof edge.
    const panelY = Math.max(.55, height - .48),panelHeight = .32;
    for (const side of ['left','right']) {
      const length = depth, count = Math.max(1, Math.floor(length / 1.7));
      for (let index = 0; index < count; index++) {
        const along = (index + .5) * length / count;
        faceBar(side,along,panelY,.72,.08,colors.dark);
        if (side === 'left' || side === 'right') {
          const x = side === 'left' ? .12 : width - .12;
          for (let slat = 0; slat < 3; slat++) box(.06,.035,.55,x,panelY - .1 + slat * .09,along,colors.frame);
        }
      }
    }
  } else if (kind === 'vertical_farm') {
    // Thin floor bands make the stacked cultivation decks legible at a glance.
    const band = .08;
    for (let floor = 0; floor <= floors; floor++) {
      const y = floor === 0 ? .08 : Math.min(height - .04, floor * floorHeight);
      for (const side of ['front','back']) {
        const z = side === 'front' ? depth - band / 2 : band / 2;
        box(Math.max(.1,width - .08),band,band,width/2,y,z,colors.green);
      }
      for (const side of ['left','right']) {
        const x = side === 'left' ? band / 2 : width - band / 2;
        box(band,band,Math.max(.1,depth - .08),x,y,depth/2,colors.green);
      }
    }
  }
  return added;
}

