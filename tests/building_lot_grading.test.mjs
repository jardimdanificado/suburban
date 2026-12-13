import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { CitySimulation } from '../js/city_simulation.js';
import { CityStateGraph, bindCityState } from '../js/city_state.js';
import {
  buildingEntranceThresholdElevation,
  buildingGround,
  inspectBuildingSite,
  surfaceElevation,
  syncBuildingTerrain,
  tileEdgeMaxElevation,
} from '../js/city_terrain.js';
import {
  buildingLotCorners,
  buildingLotHeight,
  lotRetainingFaces,
  roadRetainingFaces,
} from '../js/road_terrain_geometry.js';
import {
  citizenBuildingSurfaceHeight,
  citizenStairSurfaceHeight,
} from '../js/city_building_geometry.js';
import { completePlayerDemolition } from '../js/city_player_property.js';
import { syncCityBuildings } from '../js/city_renderer_3d.js';
import { TILE_FLOOR, TILE_HILL, TILE_ROAD_HILL_STONE } from '../js/world_gen.js';

function flatWorld(width = 32, height = 32) {
  const world = new World(0, 42, 128);
  world.width = width;
  world.height = height;
  world.map = new Uint8Array(width * height).fill(TILE_FLOOR);
  world.spawnCenter = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  world.sidewalkTiles = new Set();
  world.sidewalkTreeTiles = new Set();
  world.buildingLotTiles = new Map();
  return world;
}

function cityOn(world, seed = 42) {
  let id = 0;
  return new CitySimulation({
    world,
    seed,
    createEntity: data => ({ id: ++id, destroyed: false, ...data }),
  });
}

function near(actual, expected, eps = 1e-9) {
  assert(Math.abs(actual - expected) <= eps, `${actual} != ${expected}`);
}

function fakeThree() {
  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  }
  class Quaternion { constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; } setFromAxisAngle() { return this; } }
  class Euler { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; } }
  class Matrix4 {
    constructor() { this.elements = new Float64Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
    makeTranslation(x, y, z) { this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
    makeScale(x, y, z) { this.elements[0] = x; this.elements[5] = y; this.elements[10] = z; return this; }
    makeRotationY() { return this; }
    setPosition(x, y, z) { this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
    scale(v) { this.elements[0] *= v.x; this.elements[5] *= v.y; this.elements[10] *= v.z; return this; }
    compose(p, _q, s) { this.makeScale(s.x, s.y, s.z); return this.setPosition(p.x, p.y, p.z); }
    clone() { const m = new Matrix4(); m.elements.set(this.elements); return m; }
    invert() { return this; }
    multiply() { return this; }
    premultiply() { return this; }
    multiplyMatrices() { return this; }
    decompose() {}
  }
  class Color {
    constructor(hex = 0xffffff) { this.setHex(hex); }
    setHex(hex) { this.r = ((hex >> 16) & 255) / 255; this.g = ((hex >> 8) & 255) / 255; this.b = (hex & 255) / 255; return this; }
    getHex() { return 0; }
    setScalar() { return this; }
  }
  class Attribute {
    constructor(array = [], itemSize = 3) { this.array = array; this.itemSize = itemSize; this.count = Math.floor(array.length / itemSize); }
    getX(i) { return this.array[i * this.itemSize] ?? 0; }
    getY(i) { return this.array[i * this.itemSize + 1] ?? 0; }
    getZ(i) { return this.array[i * this.itemSize + 2] ?? 0; }
    setXYZ(i, x, y, z) { this.array[i * this.itemSize] = x; this.array[i * this.itemSize + 1] = y; this.array[i * this.itemSize + 2] = z; return this; }
  }
  class Geometry {
    constructor(count = 3) {
      this.attributes = {
        position: new Attribute(new Float32Array(count * 3), 3),
        normal: new Attribute(new Float32Array(count * 3), 3),
        uv: new Attribute(new Float32Array(count * 2), 2),
      };
      this.userData = {};
      this.index = null;
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    getAttribute(name) { return this.attributes[name]; }
    setIndex(value) { this.index = value; }
    getIndex() { return this.index; }
    translate() { return this; }
    rotateX() { return this; }
    rotateY() { return this; }
    rotateZ() { return this; }
    scale() { return this; }
    applyMatrix4() { return this; }
    computeVertexNormals() {
      if (this.attributes.position && !this.attributes.normal) {
        this.attributes.normal = new Attribute(new Float32Array(this.attributes.position.array.length), 3);
      }
    }
    computeBoundingSphere() {}
    computeBoundingBox() {}
    clone() {
      const g = new Geometry(0);
      g.attributes = {};
      for (const [k, attr] of Object.entries(this.attributes)) {
        g.attributes[k] = new Attribute(attr.array.slice(), attr.itemSize);
      }
      g.index = this.index ? new Attribute(this.index.array.slice(), this.index.itemSize) : null;
      g.userData = { ...this.userData };
      return g;
    }
    toNonIndexed() {
      const g = this.clone();
      g.index = null;
      return g;
    }
    dispose() {}
  }
  class Material {
    constructor(params = {}) { Object.assign(this, params); this.color = new Color(params.color ?? 0xffffff); this.emissive = new Color(params.emissive ?? 0); }
    customProgramCacheKey() { return ''; }
    dispose() {}
  }
  class MeshLambertMaterial extends Material {
    constructor(params = {}) { super(params); this.isMeshLambertMaterial = true; }
  }
  class MeshBasicMaterial extends Material {
    constructor(params = {}) { super(params); this.isMeshBasicMaterial = true; }
  }
  class Object3D {
    constructor() {
      this.parent = null;
      this.children = [];
      this.position = new Vector3();
      this.rotation = new Euler();
      this.scale = new Vector3(1, 1, 1);
      this.quaternion = new Quaternion();
      this.matrix = new Matrix4();
      this.matrixWorld = new Matrix4();
      this.userData = {};
      this.visible = true;
    }
    add(...items) { for (const item of items) if (item) { item.parent = this; this.children.push(item); } }
    remove(item) { const i = this.children.indexOf(item); if (i >= 0) { this.children.splice(i, 1); item.parent = null; } }
    removeFromParent() { this.parent?.remove(this); return this; }
    traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
    updateMatrix() { this.matrix.compose(this.position, this.quaternion, this.scale); }
    updateMatrixWorld() { this.updateMatrix(); this.matrixWorld = this.matrix.clone(); for (const c of this.children) c.updateMatrixWorld?.(); }
  }
  class Mesh extends Object3D {
    constructor(geometry = new Geometry(), material = new Material()) {
      super();
      this.isMesh = true;
      this.geometry = geometry;
      this.material = material;
    }
  }
  class InstancedMesh extends Mesh {
    constructor(geometry, material, count) {
      super(geometry, material);
      this.isInstancedMesh = true;
      this.count = count;
      this.instanceMatrix = { needsUpdate: false, setUsage() {} };
      this.matrices = Array.from({ length: count }, () => new Matrix4());
    }
    setMatrixAt(i, m) { this.matrices[i] = m.clone(); }
    getMatrixAt(i, out) { out.elements.set(this.matrices[i].elements); }
    setColorAt() {}
  }
  class CanvasTexture {
    constructor() { this.needsUpdate = false; }
    dispose() {}
  }
  return {
    FrontSide: 0, DoubleSide: 2, NearestFilter: 1, LinearMipmapLinearFilter: 2, SRGBColorSpace: 'srgb', DynamicDrawUsage: 0,
    Vector2: class { constructor(x, y) { this.x = x; this.y = y; } },
    Vector3, Quaternion, Euler, Matrix4, Color,
    BufferGeometry: Geometry, BoxGeometry: Geometry, CylinderGeometry: Geometry,
    ConeGeometry: Geometry, SphereGeometry: Geometry, TorusGeometry: Geometry,
    PlaneGeometry: Geometry, ExtrudeGeometry: Geometry, Shape: class { moveTo() {} lineTo() {} closePath() {} },
    BufferAttribute: Attribute, Float32BufferAttribute: Attribute,
    MeshLambertMaterial, MeshBasicMaterial, MeshStandardMaterial: Material,
    Group: Object3D, Mesh, InstancedMesh, CanvasTexture,
  };
}

test('flat site building sits flush on natural ground with zero retaining walls and zero entrance stairs', () => {
  const world = flatWorld();
  const city = cityOn(world);
  const b = city.addBuilding('residential', 10, 10, { width: 4, depth: 3, floors: 1, free: true, rotation: 0 });
  assert(b);
  near(b.terrain.base, 1.1);
  near(surfaceElevation(world, b.door.x, b.door.y), 1.1);
  for (let y = 10; y < 13; y++) {
    for (let x = 10; x < 14; x++) {
      near(buildingLotHeight(world, x, y), 1.1);
      near(surfaceElevation(world, x + .5, y + .5), 1.1);
      assert.deepEqual(lotRetainingFaces(world, x, y), []);
    }
  }

  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      width: 64, height: 64,
      getContext: () => ({ fillStyle: '', fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {}, save() {}, restore() {}, translate() {}, scale() {} }),
    }),
  };
  try {
    const THREE = fakeThree();
    const renderer = {
      scene: new THREE.Group(),
      getSurfaceElevation: (_map, x, y) => surfaceElevation(world, x, y),
    };
    syncCityBuildings(renderer, THREE, [b.entity], world);
    const group = renderer.cityMeshes.get(b.entity.id);
    assert(group);
    assert.equal(group.position.y, b.terrain.base);
    assert.equal(group.userData.stairs.count, 0, 'graded building needs no exterior stairs');
    assert.equal(group.userData.supports.count, 0, 'graded building needs no support pillars');
  } finally {
    globalThis.document = origDoc;
  }
});

test('uphill slope behind building levels the lot to the entrance threshold and emits sunken retaining walls', () => {
  const world = flatWorld();
  for (let y = 0; y <= 10; y++) for (let x = 0; x < world.width; x++) world.setTile(x, y, TILE_HILL);
  // Building at (10, 10) size 4x3 (y=10..12), rotation 0 => door at y=13.5 on flat TILE_FLOOR.
  const city = cityOn(world);
  const site = inspectBuildingSite(city, 10, 10, 4, 3, { type: 'residential', rotation: 0 });
  assert.equal(site.error, undefined);
  assert(site.variation > 0.5);
  near(site.base, 1.1);

  const b = city.addBuilding('residential', 10, 10, { width: 4, depth: 3, floors: 1, free: true, rotation: 0 });
  assert(b);
  near(b.terrain.base, 1.1);
  near(surfaceElevation(world, 10.5, 10.5), 1.1);
  // North wall (y=10) borders uphill tiles where edge height is > 1.1; retaining panels seal it.
  const northFaces = lotRetainingFaces(world, 10, 10).filter(f => f.side === 0);
  assert.equal(northFaces.length, 1);
  near(northFaces[0].lowA, 1.1);
  assert(northFaces[0].highA > 1.6);
  assert.equal(northFaces[0].sunkenDx, 0);
  assert.equal(northFaces[0].sunkenDz, -1);
  // Buried ground-floor north facade detects outside elevation above window sill.
  assert(tileEdgeMaxElevation(world, 10, 10, 1) > b.terrain.base + .48);
  // Front door edge at (12, 12) has zero retaining wall against the street/entrance tile.
  assert.equal(lotRetainingFaces(world, 12, 12).filter(f => f.side === 2).length, 0);

  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      width: 64, height: 64,
      getContext: () => ({ fillStyle: '', fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {}, save() {}, restore() {}, translate() {}, scale() {} }),
    }),
  };
  try {
    const THREE = fakeThree();
    const renderer = {
      scene: new THREE.Group(),
      getSurfaceElevation: (_map, x, y) => surfaceElevation(world, x, y),
    };
    syncCityBuildings(renderer, THREE, [b.entity], world);
    const group = renderer.cityMeshes.get(b.entity.id);
    assert(group);
    assert(group.userData.sunkenWindowKey.includes('1'), 'buried north ground-floor windows must be tracked and suppressed');
    assert.equal(group.userData.stairs.count, 0);
    assert.equal(group.userData.supports.count, 0);
  } finally {
    globalThis.document = origDoc;
  }
});

test('raised terrace building (higher road at door than rear) seals downhill edges with outward retaining walls', () => {
  const world = flatWorld();
  for (let y = 13; y < world.height; y++) for (let x = 0; x < world.width; x++) world.setTile(x, y, TILE_HILL);
  for (let x = 8; x < 18; x++) world.setTile(x, 13, TILE_ROAD_HILL_STONE);
  // Road along y=13 sits on TILE_HILL (2.3); building at (10,10..12) sits on lower plain (1.1).
  const city = cityOn(world);
  const threshold = buildingEntranceThresholdElevation(world, 10, 10, 4, 3, { x: 12.5, y: 13.5 });
  near(threshold, 2.3);
  const b = city.addBuilding('residential', 10, 10, { width: 4, depth: 3, floors: 1, free: true, rotation: 0 });
  assert(b);
  near(b.terrain.base, 2.3);
  near(surfaceElevation(world, 10.5, 10.5), 2.3);
  // North edge drops from 2.3 down to natural ground; retaining wall faces outward (sunkenDz=0).
  const northFaces = lotRetainingFaces(world, 10, 10).filter(f => f.side === 0);
  assert.equal(northFaces.length, 1);
  near(northFaces[0].highA, 2.3);
  near(northFaces[0].lowA, 1.1);
  assert.equal(northFaces[0].sunkenDx, 0);
  assert.equal(northFaces[0].sunkenDz, 0);
  // Shared boundary ownership prevents duplicate retaining panels between lot and road.
  const ownsFromRoad = (nx, ny) => ny * world.width + nx >= 13 * world.width + 10;
  const ownsFromLot = (nx, ny) => ny * world.width + nx >= 12 * world.width + 10;
  const fromRoad = roadRetainingFaces(world, 10, 13, ownsFromRoad).filter(f => f.side === 0);
  const fromLot = lotRetainingFaces(world, 10, 12, ownsFromLot).filter(f => f.side === 2);
  assert.equal(fromRoad.length + fromLot.length, 0, 'road and lot at matching 2.3 elevation need no shared wall');
});

test('sidewalks cannot overwrite graded lots, demolition restores ground, and state graph syncs lot tiles', () => {
  const world = flatWorld();
  for (let y = 0; y <= 10; y++) for (let x = 0; x < world.width; x++) world.setTile(x, y, TILE_HILL);
  const city = cityOn(world);
  const b = city.addBuilding('market', 10, 10, { width: 4, depth: 3, floors: 1, free: true, rotation: 0 });
  assert(b);
  assert.equal(world.setSidewalk(12, 12), false, 'graded lot tile cannot turn into a sidewalk');
  assert.equal(buildingLotCorners(world, 10, 10).length, 4);

  // Worker graph encodes buildingLotTiles and bindCityState migrates legacy saves lacking it.
  const graph = new CityStateGraph();
  const packet = graph.encode({ city, entities: [b.entity] });
  const receiver = new CityStateGraph();
  const decoded = receiver.apply(packet);
  assert.equal(decoded.city.world.buildingLotTiles.get(10 * world.width + 10), b.terrain.base);

  delete decoded.city.world.buildingLotTiles;
  bindCityState(decoded.city);
  near(decoded.city.world.buildingLotTiles.get(10 * world.width + 10), b.terrain.base);

  // Demolition clears lot grading and restores natural slope elevation.
  const owner = city.society.citizens?.[0] || { id: 999, accountId: 'citizen:999', businessIds: [b.id] };
  city.accounts.set(owner.accountId, { name: 'Owner', balance: 0 });
  const lot = city.development.plots.find(p => p.id === b.plotId) || city.development.createPlot(10, 10, 4, 3, { ownerId: owner.accountId });
  lot.ownerId = owner.accountId;
  lot.buildingId = b.id;
  b.plotId = lot.id;
  b.ownerId = owner.id;
  b.units.forEach(u => { u.ownerId = owner.accountId; });
  const origCitizen = city.society.citizen;
  city.society.citizen = id => (id === owner.id ? owner : origCitizen.call(city.society, id));
  const demolished = completePlayerDemolition(city, { id: 'p1', ownerId: owner.id, buildingId: b.id });
  assert(demolished);
  assert.equal(buildingLotHeight(world, 10, 10), null);
  assert(surfaceElevation(world, 10.5, 10.5) > 1.5);
});

test('graded buildings keep citizens at exact ground height without stair ramp interpolation', () => {
  const building = { entity: { x: 10, y: 10 }, width: 4, depth: 3, door: { x: 12.5, y: 13.5 }, terrain: { base: 1.7 } };
  near(citizenStairSurfaceHeight(building, { x: 12.5, y: 13.1 }, 1.4, 1.7, true), 1.4);
  near(citizenBuildingSurfaceHeight(building, { unitId: 1, exiting: true, path: [{}] }, { x: 12.5, y: 13.1 }, 1.4, 1.7, true), 1.4);
  near(citizenBuildingSurfaceHeight(building, { unitId: 1, path: [] }, { x: 12.5, y: 11.5 }, 1.4, 1.7, true), 1.7);
});
