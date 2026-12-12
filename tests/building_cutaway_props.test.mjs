import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_FLOOR_HEIGHT,
  isCityBuildingMeshVisible,
  isSkybridgeMeshVisible,
} from '../js/city_building_geometry.js';
import { syncCityBuildings, syncUrbanArt } from '../js/city_renderer_3d.js';
import { syncCampaignDecorations } from '../js/city_campaign_renderer.js';
import { syncBirdNests } from '../js/city_bird_nests.js';
import { wallPosterSupport } from '../js/city_wall_posters.js';
import { nearbyGraffitiSurfaces } from '../js/city_graffiti_surfaces.js';

class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
}
class Quaternion {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
}
class Euler {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
}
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
  decompose() {}
}
class Color {
  constructor(hex = 0xffffff) { this.setHex(hex); }
  setHex(hex) { this.r = ((hex >> 16) & 255) / 255; this.g = ((hex >> 8) & 255) / 255; this.b = (hex & 255) / 255; return this; }
  getHex() { return 0; }
  setScalar(value) { this.scalar = value; return this; }
}
class Attribute {
  constructor(array = [], itemSize = 3) {
    this.array = array;
    this.itemSize = itemSize;
    this.count = Math.floor(array.length / itemSize);
  }
  getX(i) { return this.array[i * this.itemSize] ?? 0; }
  getY(i) { return this.array[i * this.itemSize + 1] ?? 0; }
  getZ(i) { return this.array[i * this.itemSize + 2] ?? 0; }
}
class Geometry {
  constructor(...args) { this.args = args; this.attributes = {}; this.userData = {}; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  setIndex(value) { this.index = value; }
  translate() { return this; }
  rotateX() { return this; }
  rotateY() { return this; }
  rotateZ() { return this; }
  computeVertexNormals() {
    if (this.attributes.position && !this.attributes.normal) {
      this.attributes.normal = new Attribute(new Float32Array(this.attributes.position.array.length), 3);
    }
  }
  computeBoundingSphere() {}
  clone() { return new Geometry(); }
  dispose() {}
}
class PlaneGeometry extends Geometry {
  constructor(width = 1, height = 1, segW = 1, segH = 1) {
    super(width, height, segW, segH);
    this.parameters = { width, height, widthSegments: segW, heightSegments: segH };
    const count = (segW + 1) * (segH + 1);
    this.attributes.position = new Attribute(new Float32Array(count * 3), 3);
    this.attributes.normal = new Attribute(new Float32Array(count * 3), 3);
  }
}
class Shape {
  moveTo() {}
  lineTo() {}
  closePath() {}
}
class Material {
  constructor(options = {}) {
    Object.assign(this, options);
    this.options = options;
    this.color = new Color(options.color ?? 0xffffff);
    this.emissive = new Color(options.emissive ?? 0);
  }
  dispose() {}
}
class Group {
  constructor() {
    this.children = [];
    this.userData = {};
    this.position = new Vector3();
    this.rotation = new Euler();
    this.scale = new Vector3(1, 1, 1);
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.visible = true;
    this.parent = null;
  }
  add(...items) {
    for (const item of items) {
      if (!item) continue;
      item.parent = this;
      this.children.push(item);
    }
    return this;
  }
  remove(item) {
    this.children = this.children.filter(c => c !== item);
    if (item && item.parent === this) item.parent = null;
  }
  removeFromParent() { this.parent?.remove(this); }
  updateMatrix() {}
  updateMatrixWorld() {}
  traverse(fn) { fn(this); for (const child of this.children) child.traverse?.(fn); }
}
class Mesh extends Group {
  constructor(geometry, material) {
    super();
    this.geometry = geometry;
    this.material = material;
    this.isMesh = true;
  }
}
class InstancedMesh extends Mesh {
  constructor(geometry, material, count = 0) {
    super(geometry, material);
    this.isInstancedMesh = true;
    this.count = count;
    this.matrices = [];
    this.instanceMatrix = { count, needsUpdate: false, setUsage() {} };
  }
  setMatrixAt(i, m) { this.matrices[i] = new Float64Array(m.elements); }
  getMatrixAt(i, m) { if (this.matrices[i]) m.elements.set(this.matrices[i]); }
  setColorAt() {}
}
class Texture {
  constructor(image) { this.image = image; }
  dispose() {}
}

const THREE = {
  Group,
  Mesh,
  InstancedMesh,
  BufferGeometry: Geometry,
  BoxGeometry: Geometry,
  PlaneGeometry,
  CylinderGeometry: Geometry,
  SphereGeometry: Geometry,
  ConeGeometry: Geometry,
  TorusGeometry: Geometry,
  DodecahedronGeometry: Geometry,
  ExtrudeGeometry: Geometry,
  ShapeGeometry: Geometry,
  Shape,
  MeshLambertMaterial: Material,
  MeshStandardMaterial: Material,
  MeshBasicMaterial: Material,
  BufferAttribute: Attribute,
  Float32BufferAttribute: Attribute,
  CanvasTexture: Texture,
  Matrix4,
  Vector3,
  Quaternion,
  Euler,
  Color,
  DoubleSide: 2,
  FrontSide: 0,
  NearestFilter: 1,
  SRGBColorSpace: 'srgb',
};

function fakeCanvas() {
  const canvas = { width: 512, height: 256 };
  const ctx = new Proxy({
    canvas,
    font: '12px sans-serif',
    textAlign: 'center',
    textBaseline: 'middle',
    direction: 'ltr',
    fillStyle: '#fff',
    strokeStyle: '#000',
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    fillText() {},
    measureText: text => ({ width: String(text).length * 10 }),
    getTransform: () => ({ transformPoint: p => p }),
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
  }, {
    get(target, key) { return key in target ? target[key] : () => {}; },
  });
  canvas.getContext = () => ctx;
  return canvas;
}

function settle(fn, renderer) {
  for (let i = 0; i < 20; i++) {
    fn();
    if (!renderer._urbanArtPending?.size) return;
  }
  assert.fail('pending urban art rebuild queue did not drain');
}

function makeBuilding({ id, x, y, width = 4, depth = 4, floors = 6, type = 'residential', constructionKind = 'building', base = 1.1 }) {
  const units = [];
  let unitId = id * 1000;
  for (let z = 0; z < floors; z++) {
    for (let uy = 0; uy < depth; uy++) {
      for (let ux = 0; ux < width; ux++) {
        units.push({
          id: unitId++,
          buildingId: id,
          x: ux,
          y: uy,
          z,
          roomType: 'workspace',
          hasWindow: false,
        });
      }
    }
  }
  const entity = {
    id,
    x,
    y,
    destroyed: false,
    properties: { name: `Prédio ${id}` },
  };
  const b = {
    id,
    entity,
    type,
    constructionKind,
    width,
    depth,
    floors,
    rotation: 0,
    terrain: { base },
    door: { x: x + 2.5, y: y + depth + 0.5 },
    units,
    circulation: [],
    architecture: 'modern',
  };
  entity.properties.cityBuilding = b;
  return b;
}

test('campaign facade paint changes exterior wall colors in 3D and removal restores the original building', () => {
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => fakeCanvas() };
  try {
    const world = { width: 64, height: 64, revision: 0, topologyRevision: 0, getTile: () => 8, hasSidewalk: () => true, clock: { day: 1, hour: 12, minute: 0 } };
    const building = makeBuilding({ id: 5, x: 20, y: 20, width: 2, depth: 2, floors: 1 });
    const city = { world, minute: 100, initialSeed: 42, structureRevision: 1, buildings: [building], citizens: [], units: new Map(building.units.map(u => [u.id, u])), building: id => id === building.id ? building : null, walkable: () => true, society: { citizen: () => null }, water: { boats: [], routes: [] }, justice: { art: [], artRevision: 1, bodies: [] } };
    const renderer = { scene: new Group(), entityGroup: new Group(), cityDevelopment: { city, plots: [], projects: [] }, getSurfaceElevation: () => 1.1, isPerspectiveActive: () => false };
    const sync = () => syncCityBuildings(renderer, THREE, [building.entity], world);
    const colors = () => renderer.cityMeshes.get(building.id).userData.cellMeshes[0].geometry.attributes.color.array;
    sync();
    const originalMesh = renderer.cityMeshes.get(building.id), originalColors = [...colors()];
    building.campaignPaint = { id: 77, color: '#23564a' };
    sync();
    assert.notEqual(renderer.cityMeshes.get(building.id), originalMesh);
    assert.deepEqual([...colors().slice(0, 3)], [...new Float32Array([0x23 / 255, 0x56 / 255, 0x4a / 255])], 'outer facade uses the installed paint');
    assert.deepEqual([...colors().slice(18, 21)], originalColors.slice(18, 21), 'the inside of the facade retains its original color');
    const paintedMesh = renderer.cityMeshes.get(building.id);
    sync();
    assert.equal(renderer.cityMeshes.get(building.id), paintedMesh, 'unchanged paint reuses the mesh');
    building.campaignPaint = null;
    sync();
    assert.notEqual(renderer.cityMeshes.get(building.id), paintedMesh);
    assert.deepEqual([...colors()], originalColors, 'expired or removed paint restores the original wall colors');
  } finally {
    globalThis.document = originalDocument;
  }
});

test('building mesh visibility helper handles normal, tenant, cutaway floor/roof, and skybridge states', () => {
  const host = { id: 10, entity: { id: 10, destroyed: false } };
  const tenant = { id: 11, officeTenantOf: 10, entity: { id: 11, destroyed: false } };
  const city = { building: id => (id === 10 ? host : id === 11 ? tenant : null) };
  const mesh = {
    visible: true,
    userData: {
      roof: { visible: true },
      facade: { visible: true },
      floorGroups: [{ visible: true }, { visible: true }, { visible: false }],
    },
  };
  const renderer = {
    cityMeshes: new Map([[10, mesh]]),
    skybridgeGroup: { children: [{ userData: { id: 'bridge-1' }, visible: true }] },
  };

  assert.equal(isCityBuildingMeshVisible(renderer, city, null), true);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 10, { floor: 0 }), true);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 11, { floor: 1 }), true);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 11, { floor: 2 }), false);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 10, { floor: 1, floorSpan: 2 }), false);

  mesh.userData.roof.visible = false;
  assert.equal(isCityBuildingMeshVisible(renderer, city, 10, { roof: true }), false);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 10, { floor: 0 }), true);

  mesh.visible = false;
  assert.equal(isCityBuildingMeshVisible(renderer, city, 10, { floor: 0 }), false);
  assert.equal(isCityBuildingMeshVisible(renderer, city, 11, { floor: 0 }), false);

  assert.equal(isSkybridgeMeshVisible(renderer, 'bridge-1'), true);
  renderer.skybridgeGroup.children[0].visible = false;
  assert.equal(isSkybridgeMeshVisible(renderer, 'bridge-1'), false);
});

test('zooming in and cutting a tall building in syncCityBuildings hides its posters, graffiti, banners, and flags on the same frame', () => {
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => fakeCanvas() };
  try {
    const world = {
      width: 64,
      height: 64,
      revision: 0,
      topologyRevision: 0,
      getTile: () => 8,
      hasSidewalk: () => true,
      clock: { day: 1, hour: 12, minute: 0 },
    };
    const tall = makeBuilding({ id: 5, x: 20, y: 20, width: 4, depth: 4, floors: 6 });
    const city = {
      world,
      minute: 100,
      initialSeed: 42,
      structureRevision: 1,
      buildings: [tall],
      citizens: [],
      units: new Map(tall.units.map(u => [u.id, u])),
      building: id => (id === tall.id ? tall : null),
      walkable: () => true,
      society: { citizen: () => null },
      water: { boats: [], routes: [] },
      justice: { art: [], artRevision: 1, bodies: [] },
    };

    const wallSupport = nearbyGraffitiSurfaces(city, { entity: { x: 22, y: 19.5 } }, 4, { surface: 'wall', buildingId: tall.id })
      .find(s => s.surface === 'wall' && s.side === 0);
    assert(wallSupport, 'expected north wall graffiti support');
    const posterSupport = wallPosterSupport({
      ...wallSupport,
      key: 'wall:5:0:poster',
      position: { x: 21.5, y: 19.975, z: 2.0 },
      approach: { x: 21.5, y: 19.5 },
    }, 7);
    const groundSupport = {
      kind: 'street-graffiti',
      surface: 'ground',
      key: 'ground:21,18',
      position: { x: 21.5, y: 18.5, z: 1.1 },
      tileX: 21,
      tileY: 18,
      tileWidth: 1,
      tileHeight: 1,
      width: 0.86,
      height: 0.86,
    };
    const facadeBannerSupport = {
      kind: 'facade-banner',
      buildingId: tall.id,
      side: 'north',
      floor: 2,
      unitIds: [tall.units.find(u => u.z === 2 && u.y === 0).id],
      position: { x: 22, y: 19.975, z: 1.1 + 2 * CITY_FLOOR_HEIGHT + 1.59 },
      rotation: Math.PI,
    };
    const roofArtSupport = { kind: 'roof-terrace', buildingId: tall.id, floor: 5, position: { z: 6 * CITY_FLOOR_HEIGHT + 0.23 } };

    const wallGraffiti = {
      id: 101,
      kind: 'graffiti',
      message: 'SEM CORTE',
      color: 0x222128,
      entity: { x: wallSupport.position.x, y: wallSupport.position.y, destroyed: false },
      layers: [],
      buildingId: tall.id,
      support: wallSupport,
    };
    const wallPoster = {
      id: 102,
      kind: 'banner',
      message: 'CARTAZ',
      color: 0x334455,
      entity: { x: posterSupport.position.x, y: posterSupport.position.y, destroyed: false },
      layers: [],
      buildingId: tall.id,
      support: posterSupport,
    };
    const facadeBanner = {
      id: 103,
      kind: 'banner',
      message: 'FAIXA',
      color: 0x446633,
      entity: { x: facadeBannerSupport.position.x, y: facadeBannerSupport.position.y, destroyed: false },
      layers: [],
      buildingId: tall.id,
      support: facadeBannerSupport,
    };
    const roofSculpture = {
      id: 104,
      kind: 'statue',
      message: 'TOPO',
      color: 0x888078,
      entity: { x: 22, y: 22, destroyed: false },
      layers: [],
      buildingId: tall.id,
      support: roofArtSupport,
    };
    const streetGraffiti = {
      id: 105,
      kind: 'graffiti',
      message: 'RUA',
      color: 0x222128,
      entity: { x: groundSupport.position.x, y: groundSupport.position.y, destroyed: false },
      layers: [],
      support: groundSupport,
    };
    city.justice.art.push(wallGraffiti, wallPoster, facadeBanner, roofSculpture, streetGraffiti);

    const flag = { background: '#265448', foreground: '#fff4cf' };
    const campaignPoster = {
      id: 201,
      x: 21,
      y: 19.5,
      destroyed: false,
      properties: {
        campaignDecoration: {
          id: 1,
          kind: 'poster',
          buildingId: tall.id,
          candidateId: 1,
          candidateName: 'Ana Silva',
          partyNumber: 23,
          flag,
          support: wallPosterSupport({
            kind: 'street-graffiti',
            surface: 'wall',
            buildingId: tall.id,
            side: 0,
            rotation: Math.PI,
            position: { x: 21, y: 19.975, z: 2.0 },
            approach: { x: 21, y: 19.5 },
            width: 0.86,
            height: 1.64,
          }, 3),
        },
      },
    };
    const campaignRoofFlag = {
      id: 202,
      x: 21,
      y: 21,
      destroyed: false,
      properties: {
        campaignDecoration: {
          id: 2,
          kind: 'roof_flag',
          buildingId: tall.id,
          candidateId: 1,
          candidateName: 'Ana Silva',
          partyNumber: 23,
          flag,
          height: 6 * CITY_FLOOR_HEIGHT,
        },
      },
    };
    const campaignRoadFlag = {
      id: 203,
      x: 21,
      y: 18.5,
      destroyed: false,
      properties: {
        campaignDecoration: {
          id: 3,
          kind: 'flag',
          candidateId: 1,
          candidateName: 'Ana Silva',
          partyNumber: 23,
          flag,
          height: 0,
        },
      },
    };

    const roofNest = {
      id: 301,
      x: 20.35,
      y: 20.35,
      z: 6 * CITY_FLOOR_HEIGHT + 0.12,
      surface: 'roof',
      buildingId: tall.id,
      eggs: 2,
      entity: { destroyed: false },
    };
    const treeNest = {
      id: 302,
      x: 19,
      y: 18,
      z: 2.0,
      surface: 'tree',
      plantId: 77,
      eggs: 1,
      entity: { destroyed: false },
    };
    city.fauna = { nests: new Map([[301, roofNest], [302, treeNest]]) };
    city.nature = { plants: new Map([[77, { id: 77, entity: { destroyed: false } }]]) };

    const entities = [tall.entity, campaignPoster, campaignRoofFlag, campaignRoadFlag];
    const renderer = {
      scene: new Group(),
      entityGroup: new Group(),
      cityDevelopment: { city, plots: [], projects: [] },
      getSurfaceElevation: () => 1.1,
      renderedMinTx: 18,
      renderedMaxTx: 24,
      renderedMinTy: 16,
      renderedMaxTy: 22,
      isPerspectiveActive: () => false,
    };
    const nestCups = () => renderer.entityGroup.children.find(g => g.name === 'bird-nests')?.children[0];

    // Starting already zoomed in: building is never built yet, so building props and roof nest must stay hidden.
    settle(() => {
      syncCityBuildings(renderer, THREE, entities, world);
      syncBirdNests(THREE, renderer, city.fauna, world.map);
    }, renderer);
    assert.equal(renderer.cityMeshes.get(tall.id), undefined);
    for (const id of [101, 102, 103, 104]) {
      assert.equal(renderer.urbanArtMeshes.get(id)?.visible ?? false, false, `initial zoomed art ${id} must stay hidden`);
    }
    assert.equal(renderer.urbanArtMeshes.get(105).visible, true);
    for (const id of [201, 202]) {
      assert.equal(renderer.campaignMeshes.get(id)?.visible ?? false, false, `initial zoomed campaign ${id} must stay hidden`);
    }
    assert.equal(renderer.campaignMeshes.get(203).visible, true);
    assert.equal(nestCups().count, 1, 'only tree nest visible while tall building is cut on first frame');

    // Zoom out: building, posters, graffiti, flags, and roof nest all appear.
    renderer.renderedMinTx = 12;
    renderer.renderedMaxTx = 30;
    renderer.renderedMinTy = 12;
    renderer.renderedMaxTy = 30;
    settle(() => {
      syncCityBuildings(renderer, THREE, entities, world);
      syncBirdNests(THREE, renderer, city.fauna, world.map);
    }, renderer);
    assert.equal(renderer.cityMeshes.get(tall.id).visible, true);
    for (const id of [101, 102, 103, 104, 105]) {
      assert.equal(renderer.urbanArtMeshes.get(id).visible, true, `art ${id} should be visible when building is visible`);
    }
    for (const id of [201, 202, 203]) {
      assert.equal(renderer.campaignMeshes.get(id).visible, true, `campaign ${id} should be visible when building is visible`);
    }
    assert.equal(nestCups().count, 2, 'roof nest and tree nest visible when building is visible');

    // Zoom in on the north facade so the building's south base crosses outside renderedMaxTy+1,
    // causing syncCityBuildings to cut/hide the tall building.
    renderer.renderedMinTx = 18;
    renderer.renderedMaxTx = 24;
    renderer.renderedMinTy = 16;
    renderer.renderedMaxTy = 22;
    syncCityBuildings(renderer, THREE, entities, world);
    syncBirdNests(THREE, renderer, city.fauna, world.map);

    assert.equal(renderer.cityMeshes.get(tall.id).visible, false, 'tall building must be cut by zoom bounds');
    assert.equal(renderer.urbanArtMeshes.get(101).visible, false, 'wall graffiti on cut building must disappear');
    assert.equal(renderer.urbanArtMeshes.get(102).visible, false, 'wall poster on cut building must disappear');
    assert.equal(renderer.urbanArtMeshes.get(103).visible, false, 'facade banner on cut building must disappear');
    assert.equal(renderer.urbanArtMeshes.get(104).visible, false, 'rooftop art on cut building must disappear');
    assert.equal(renderer.urbanArtMeshes.get(105).visible, true, 'ground graffiti in viewport must stay visible');
    assert.equal(renderer.campaignMeshes.get(201).visible, false, 'campaign poster on cut building must disappear');
    assert.equal(renderer.campaignMeshes.get(202).visible, false, 'campaign roof flag on cut building must disappear');
    assert.equal(renderer.campaignMeshes.get(203).visible, true, 'roadside campaign flag in viewport must stay visible');
    assert.equal(nestCups().count, 1, 'roof nest on cut building must disappear while tree nest stays');

    // Zooming back out restores the building and all its attached props and nests.
    renderer.renderedMinTx = 12;
    renderer.renderedMaxTx = 30;
    renderer.renderedMinTy = 12;
    renderer.renderedMaxTy = 30;
    syncCityBuildings(renderer, THREE, entities, world);
    syncBirdNests(THREE, renderer, city.fauna, world.map);

    assert.equal(renderer.cityMeshes.get(tall.id).visible, true);
    for (const id of [101, 102, 103, 104, 105]) {
      assert.equal(renderer.urbanArtMeshes.get(id).visible, true, `art ${id} should reappear with building`);
    }
    for (const id of [201, 202, 203]) {
      assert.equal(renderer.campaignMeshes.get(id).visible, true, `campaign ${id} should reappear with building`);
    }
    assert.equal(nestCups().count, 2, 'roof nest should reappear with building');
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

test('bird nests on cut buildings, upper cutaway floors, and cut roofs disappear while tree and visible skybridge nests remain', () => {
  const tower = { id: 10, floors: 4, terrain: { base: 1 }, entity: { id: 10, destroyed: false } };
  const tenant = { id: 11, officeTenantOf: 10, floors: 4, terrain: { base: 1 }, entity: { id: 11, destroyed: false } };
  const city = {
    building: id => (id === 10 ? tower : id === 11 ? tenant : null),
    nature: { plants: new Map([[99, { id: 99, entity: { destroyed: false } }]]) },
  };
  const buildingMesh = {
    visible: true,
    userData: {
      roof: { visible: true },
      floorGroups: [{ visible: true }, { visible: true }, { visible: true }, { visible: true }],
    },
  };
  const skybridgeMesh = { userData: { id: 'skybridge:x:10:12:20' }, visible: true };
  const renderer = {
    entityGroup: new Group(),
    cityDevelopment: { city },
    cityMeshes: new Map([[10, buildingMesh]]),
    skybridgeGroup: { children: [skybridgeMesh] },
    getSurfaceElevation: () => 0,
  };
  const nests = new Map([
    [1, { id: 1, x: 20.3, y: 20.3, z: 4 * CITY_FLOOR_HEIGHT + 0.12, surface: 'roof', buildingId: 10, eggs: 2, entity: { destroyed: false } }],
    [2, { id: 2, x: 21, y: 20, z: 2 * CITY_FLOOR_HEIGHT + 0.74, surface: 'balcony_rail', buildingId: 11, eggs: 1, entity: { destroyed: false } }],
    [3, { id: 3, x: 21, y: 20, z: 0.74, surface: 'balcony', buildingId: 10, eggs: 1, entity: { destroyed: false } }],
    [4, { id: 4, x: 10, y: 10, z: 2.0, surface: 'tree', plantId: 99, eggs: 2, entity: { destroyed: false } }],
    [5, { id: 5, x: 25, y: 21, z: CITY_FLOOR_HEIGHT + 0.67, surface: 'skybridge', buildingId: 10, skybridgeId: 'skybridge:x:10:12:20', eggs: 1, entity: { destroyed: false } }],
  ]);
  const fauna = { nests };
  const nestState = () => renderer.entityGroup.children.find(g => g.name === 'bird-nests');

  syncBirdNests(THREE, renderer, fauna, {});
  assert.equal(nestState().children[0].count, 5, 'all 5 nests visible initially');
  assert.equal(nestState().children[1].count, 7, 'all 7 eggs visible initially');

  // Cutting floor 2 and roof hides the roof nest and floor-2 balcony nest, keeping floor-0 balcony, tree, and skybridge.
  buildingMesh.userData.roof.visible = false;
  buildingMesh.userData.floorGroups[2].visible = false;
  syncBirdNests(THREE, renderer, fauna, {});
  assert.equal(nestState().children[0].count, 3);
  assert.equal(nestState().children[1].count, 4);

  // Cutting the whole building hides all building nests while tree and skybridge nests stay.
  buildingMesh.visible = false;
  syncBirdNests(THREE, renderer, fauna, {});
  assert.equal(nestState().children[0].count, 2);
  assert.equal(nestState().children[1].count, 3);

  // Hiding the skybridge removes the skybridge nest, leaving only the tree nest.
  skybridgeMesh.visible = false;
  syncBirdNests(THREE, renderer, fauna, {});
  assert.equal(nestState().children[0].count, 1);
  assert.equal(nestState().children[1].count, 2);

  // Restoring building & skybridge visibility restores all nests.
  buildingMesh.visible = true;
  buildingMesh.userData.roof.visible = true;
  buildingMesh.userData.floorGroups[2].visible = true;
  skybridgeMesh.visible = true;
  syncBirdNests(THREE, renderer, fauna, {});
  assert.equal(nestState().children[0].count, 5);
  assert.equal(nestState().children[1].count, 7);
});

test('syncUrbanArt preserves ground debris and street signs while hiding cleaned wall ghosts and window/upper-floor art on cut buildings', () => {
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => fakeCanvas() };
  try {
    const world = { width: 32, height: 32, revision: 0, topologyRevision: 0, getTile: () => 0 };
    const building = {
      id: 3,
      width: 4,
      depth: 4,
      floors: 4,
      terrain: { base: 1 },
      entity: { id: 3, x: 10, y: 10, destroyed: false },
      units: [{ id: 30, x: 1, y: 0, z: 2 }],
    };
    const city = {
      world,
      minute: 100,
      initialSeed: 1,
      structureRevision: 1,
      buildings: [building],
      units: new Map([[30, building.units[0]]]),
      building: id => (id === 3 ? building : null),
      walkable: () => true,
      justice: { art: [], artRevision: 1 },
    };
    const buildingMesh = {
      visible: true,
      userData: {
        roof: { visible: true },
        facade: { visible: true },
        floorGroups: [{ visible: true }, { visible: true }, { visible: true }, { visible: true }],
      },
    };
    const renderer = {
      scene: new Group(),
      cityDevelopment: { city },
      cityMeshes: new Map([[3, buildingMesh]]),
      renderedMinTx: 0,
      renderedMaxTx: 31,
      renderedMinTy: 0,
      renderedMaxTy: 31,
    };

    const windowArt = {
      id: 1,
      kind: 'banner',
      message: 'JANELA',
      color: 0x334455,
      entity: { x: 11.5, y: 9.985, destroyed: false },
      layers: [],
      buildingId: 3,
      support: { kind: 'window', buildingId: 3, unitId: 30, side: 'north', floor: 2, rotation: Math.PI },
    };
    const cleanedWallGhost = {
      id: 2,
      kind: 'graffiti',
      message: 'FANTASMA',
      color: 0x222128,
      entity: { x: 11.5, y: 9.975, destroyed: true },
      cleanedAt: 50,
      layers: [],
      removedLayers: [{ id: 1, message: 'FANTASMA', color: 0x222128 }],
      buildingId: 3,
      support: { kind: 'street-graffiti', surface: 'wall', buildingId: 3, side: 0, floor: 2, position: { x: 11.5, y: 9.975, z: 5 }, rotation: Math.PI, width: 0.86, height: 1.64 },
    };
    const groundDebris = {
      id: 3,
      kind: 'banner',
      message: 'ESCOMBRO',
      color: 0x445566,
      entity: { x: 11.5, y: 9.5, destroyed: true },
      debris: { x: 11.5, y: 9.5 },
      layers: [],
      buildingId: 3,
      support: { kind: 'facade-banner', buildingId: 3, position: { x: 11.5, y: 9.975, z: 2.59 }, rotation: Math.PI },
    };
    const streetSign = {
      id: 4,
      kind: 'banner',
      message: 'PLACA',
      color: 0x123456,
      companyId: 9,
      companyLogo: { background: '#123456', foreground: '#ffffff', pattern: 0, emblems: [] },
      commercial: true,
      entity: { x: 11.5, y: 8.5, destroyed: false },
      layers: [],
      buildingId: 3,
      support: { kind: 'street-graffiti', surface: 'sign', buildingId: 3, position: { x: 11.5, y: 8.5, z: 2.25 }, rotation: Math.PI, width: 1.2, height: 0.65 },
    };
    city.justice.art.push(windowArt, cleanedWallGhost, groundDebris, streetSign);

    settle(() => syncUrbanArt(renderer, THREE, city, world), renderer);
    for (const id of [1, 2, 3, 4]) assert.equal(renderer.urbanArtMeshes.get(id).visible, true);

    // Cut floor 2 only (without changing renderedMinTx!): hostVisHash must trigger syncUrbanArt.
    buildingMesh.userData.floorGroups[2].visible = false;
    syncUrbanArt(renderer, THREE, city, world);
    assert.equal(renderer.urbanArtMeshes.get(1).visible, false, 'window art on cut floor must hide');
    assert.equal(renderer.urbanArtMeshes.get(2).visible, false, 'cleaned ghost on cut floor wall must hide');
    assert.equal(renderer.urbanArtMeshes.get(3).visible, true, 'ground debris must remain visible');
    assert.equal(renderer.urbanArtMeshes.get(4).visible, true, 'standalone sidewalk sign must remain visible');

    // Cut the entire building.
    buildingMesh.userData.floorGroups[2].visible = true;
    buildingMesh.visible = false;
    syncUrbanArt(renderer, THREE, city, world);
    assert.equal(renderer.urbanArtMeshes.get(1).visible, false);
    assert.equal(renderer.urbanArtMeshes.get(2).visible, false);
    assert.equal(renderer.urbanArtMeshes.get(3).visible, true);
    assert.equal(renderer.urbanArtMeshes.get(4).visible, true);
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});
