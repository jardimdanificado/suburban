import test from 'node:test';
import assert from 'node:assert/strict';

import { setup, ensureBusiness, totalMoney } from './helpers/city.mjs';
import {
  INDUSTRIAL_BUSINESSES,
  officeFloors,
  rentOffice,
  createMunicipalOffice,
  isWholesaleDepot,
} from '../js/city_offices.js';
import {
  updateMarket,
  streetVendorReady,
  createResaleConsignmentGig,
  postResaleConsignmentGigs,
  advanceResaleGig,
} from '../js/city_markets.js';
import { collectUnifiedGigs } from '../js/city_gigs_ui.js';
import { syncStreetMarketStalls } from '../js/city_street_market_renderer.js';
import { marketFixtures } from '../js/city_market_model.js';

function createThreeMock() {
  let nextUuid = 1;

  class Color {
    constructor(v = 0xffffff, g, b) {
      this.r = 1;
      this.g = 1;
      this.b = 1;
      if (g !== undefined && b !== undefined) {
        this.r = v;
        this.g = g;
        this.b = b;
      } else if (v !== undefined) {
        this.set(v);
      }
    }
    set(v) {
      if (v instanceof Color) {
        this.r = v.r;
        this.g = v.g;
        this.b = v.b;
      } else if (typeof v === 'number') {
        this.r = ((v >> 16) & 255) / 255;
        this.g = ((v >> 8) & 255) / 255;
        this.b = (v & 255) / 255;
      }
      return this;
    }
    setHex(h) {
      return this.set(h);
    }
    setRGB(r, g, b) {
      this.r = r;
      this.g = g;
      this.b = b;
      return this;
    }
    clone() {
      return new Color(this.r, this.g, this.b);
    }
  }

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
    set(x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    copy(v) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    }
    clone() {
      return new Vector3(this.x, this.y, this.z);
    }
    applyMatrix4(m) {
      const e = m.elements;
      const x = this.x, y = this.y, z = this.z;
      const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15] || 1);
      this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
      this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
      this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
      return this;
    }
  }

  class Euler {
    constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
      this.x = x;
      this.y = y;
      this.z = z;
      this.order = order;
    }
    set(x, y, z, order = 'XYZ') {
      this.x = x;
      this.y = y;
      this.z = z;
      this.order = order;
      return this;
    }
    copy(e) {
      this.x = e.x;
      this.y = e.y;
      this.z = e.z;
      this.order = e.order;
      return this;
    }
  }

  class Quaternion {
    constructor(x = 0, y = 0, z = 0, w = 1) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.w = w;
    }
    setFromEuler(euler) {
      const { x, y, z } = euler;
      const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
      const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
      this.x = s1 * c2 * c3 + c1 * s2 * s3;
      this.y = c1 * s2 * c3 - s1 * c2 * s3;
      this.z = c1 * c2 * s3 + s1 * s2 * c3;
      this.w = c1 * c2 * c3 - s1 * s2 * s3;
      return this;
    }
    setFromAxisAngle(axis, angle) {
      const half = angle / 2, s = Math.sin(half);
      this.x = axis.x * s;
      this.y = axis.y * s;
      this.z = axis.z * s;
      this.w = Math.cos(half);
      return this;
    }
    copy(q) {
      this.x = q.x;
      this.y = q.y;
      this.z = q.z;
      this.w = q.w;
      return this;
    }
  }

  class Matrix4 {
    constructor() {
      this.elements = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]);
    }
    identity() {
      this.elements.set([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]);
      return this;
    }
    clone() {
      const m = new Matrix4();
      m.elements.set(this.elements);
      return m;
    }
    copy(m) {
      this.elements.set(m.elements);
      return this;
    }
    compose(pos, q, scale) {
      const te = this.elements;
      const x = q.x, y = q.y, z = q.z, w = q.w;
      const x2 = x + x, y2 = y + y, z2 = z + z;
      const xx = x * x2, xy = x * y2, xz = x * z2;
      const yy = y * y2, yz = y * z2, zz = z * z2;
      const wx = w * x2, wy = w * y2, wz = w * z2;
      const sx = scale.x, sy = scale.y, sz = scale.z;
      te[0] = (1 - (yy + zz)) * sx;
      te[1] = (xy + wz) * sx;
      te[2] = (xz - wy) * sx;
      te[3] = 0;
      te[4] = (xy - wz) * sy;
      te[5] = (1 - (xx + zz)) * sy;
      te[6] = (yz + wx) * sy;
      te[7] = 0;
      te[8] = (xz + wy) * sz;
      te[9] = (yz - wx) * sz;
      te[10] = (1 - (xx + yy)) * sz;
      te[11] = 0;
      te[12] = pos.x;
      te[13] = pos.y;
      te[14] = pos.z;
      te[15] = 1;
      return this;
    }
    multiply(m) {
      return this.multiplyMatrices(this, m);
    }
    multiplyMatrices(a, b) {
      const ae = a.elements, be = b.elements, te = this.elements;
      const out = new Float32Array(16);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          out[c * 4 + r] =
            ae[r] * be[c * 4] +
            ae[4 + r] * be[c * 4 + 1] +
            ae[8 + r] * be[c * 4 + 2] +
            ae[12 + r] * be[c * 4 + 3];
        }
      }
      te.set(out);
      return this;
    }
    makeTranslation(x, y, z) {
      this.identity();
      this.elements[12] = x;
      this.elements[13] = y;
      this.elements[14] = z;
      return this;
    }
    makeRotationY(theta) {
      this.identity();
      const c = Math.cos(theta), s = Math.sin(theta);
      this.elements[0] = c;
      this.elements[2] = -s;
      this.elements[8] = s;
      this.elements[10] = c;
      return this;
    }
    invert() {
      return this;
    }
  }

  class BufferAttribute {
    constructor(array, itemSize) {
      this.array = array;
      this.itemSize = itemSize;
      this.count = Math.floor(array.length / itemSize);
    }
    getX(i) { return this.array[i * this.itemSize]; }
    getY(i) { return this.array[i * this.itemSize + 1]; }
    getZ(i) { return this.array[i * this.itemSize + 2]; }
    setXYZ(i, x, y, z) {
      const o = i * this.itemSize;
      this.array[o] = x;
      this.array[o + 1] = y;
      this.array[o + 2] = z;
    }
    setXY(i,x,y){const o=i*this.itemSize;this.array[o]=x;this.array[o+1]=y;}
    clone() {
      return new BufferAttribute(new Float32Array(this.array), this.itemSize);
    }
  }

  class BufferGeometry {
    constructor() {
      this.attributes = {};
      this.index = null;
      this.disposed = false;
    }
    setAttribute(name, attr) {
      this.attributes[name] = attr;
      return this;
    }
    getAttribute(name) {
      return this.attributes[name] || null;
    }
    clone() {
      const g = new BufferGeometry();
      for (const [k, v] of Object.entries(this.attributes)) {
        g.attributes[k] = v.clone();
      }
      if (this.index) g.index = this.index.clone();
      return g;
    }
    toNonIndexed() {
      return this.clone();
    }
    applyMatrix4(m) {
      const pos = this.attributes.position;
      if (pos) {
        const v = new Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(m);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
      }
      return this;
    }
    translate(x, y, z) {
      return this.applyMatrix4(new Matrix4().makeTranslation(x, y, z));
    }
    rotateY(a) {
      return this.applyMatrix4(new Matrix4().makeRotationY(a));
    }
    computeVertexNormals() { return this; }
    computeBoundingSphere() { return this; }
    dispose() { this.disposed = true; }
  }

  function makeBoxGeom(w = 1, h = 1, d = 1) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const pts = [
      -hw, -hh, -hd,
       hw, -hh, -hd,
       hw,  hh, -hd,
      -hw,  hh, -hd,
      -hw, -hh,  hd,
       hw, -hh,  hd,
       hw,  hh,  hd,
      -hw,  hh,  hd,
    ];
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(pts.length).fill(1), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(8 * 2), 2));
    return g;
  }

  class BoxGeometry extends BufferGeometry {
    constructor(w = 1, h = 1, d = 1) {
      super();
      const b = makeBoxGeom(w, h, d);
      this.attributes = b.attributes;
    }
  }
  class CylinderGeometry extends BufferGeometry {
    constructor(rt = 1, rb = 1, h = 1) {
      super();
      const r = Math.max(rt, rb) * 2;
      this.attributes = makeBoxGeom(r, h, r).attributes;
    }
  }
  class ConeGeometry extends BufferGeometry {
    constructor(r = 1, h = 1) {
      super();
      this.attributes = makeBoxGeom(r * 2, h, r * 2).attributes;
    }
  }
  class SphereGeometry extends BufferGeometry {
    constructor(r = 1) {
      super();
      this.attributes = makeBoxGeom(r * 2, r * 2, r * 2).attributes;
    }
  }
  class DodecahedronGeometry extends BufferGeometry {
    constructor(r = 1) {
      super();
      this.attributes = makeBoxGeom(r * 2, r * 2, r * 2).attributes;
    }
  }
  class PlaneGeometry extends BufferGeometry {
    constructor(w = 1, h = 1) {
      super();
      const hw = w / 2, hh = h / 2;
      const pts = [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0];
      this.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    }
  }

  class Material {
    constructor(opts = {}) {
      this.uuid = `mat-${nextUuid++}`;
      this.color = new Color(opts.color ?? 0xffffff);
      this.side = opts.side ?? 0;
      this.flatShading = !!opts.flatShading;
      this.vertexColors = !!opts.vertexColors;
      this.map = opts.map ?? null;
      this.normalMap = opts.normalMap ?? null;
      this.roughness = opts.roughness;
      this.metalness = opts.metalness;
      this.transparent = !!opts.transparent;
      this.alphaTest = opts.alphaTest ?? 0;
      this.disposed = false;
    }
    dispose() { this.disposed = true; }
  }
  class MeshLambertMaterial extends Material {}
  class MeshStandardMaterial extends Material {}
  class MeshBasicMaterial extends Material {}

  class CanvasTexture {
    constructor(canvas) {
      this.uuid = `tex-${nextUuid++}`;
      this.image = canvas;
      this.wrapS = 0;
      this.wrapT = 0;
      this.repeat = { set() {} };
      this.colorSpace = '';
      this.needsUpdate = true;
      this.disposed = false;
    }
    dispose() { this.disposed = true; }
  }
  class DataTexture extends CanvasTexture {
    constructor(data,width,height){super({data,width,height});}
  }

  class Object3D {
    constructor() {
      this.children = [];
      this.parent = null;
      this.position = new Vector3();
      this.rotation = new Euler();
      this.scale = new Vector3(1, 1, 1);
      this.matrix = new Matrix4();
      this.matrixWorld = new Matrix4();
      this.userData = {};
      this.visible = true;
      this.castShadow = false;
      this.receiveShadow = false;
    }
    add(...objs) {
      for (const o of objs) {
        if (!o) continue;
        if (o.parent) o.removeFromParent();
        o.parent = this;
        this.children.push(o);
      }
      return this;
    }
    remove(obj) {
      const idx = this.children.indexOf(obj);
      if (idx >= 0) {
        this.children.splice(idx, 1);
        obj.parent = null;
      }
      return this;
    }
    removeFromParent() {
      if (this.parent) this.parent.remove(this);
      return this;
    }
    updateMatrix() {
      const q = new Quaternion().setFromEuler(this.rotation);
      this.matrix.compose(this.position, q, this.scale);
    }
    updateMatrixWorld() {
      this.updateMatrix();
      if (this.parent) {
        this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      } else {
        this.matrixWorld.copy(this.matrix);
      }
      for (const c of this.children) c.updateMatrixWorld();
    }
    traverse(fn) {
      fn(this);
      for (const c of this.children) c.traverse(fn);
    }
  }

  class Group extends Object3D {
    constructor() {
      super();
      this.isGroup = true;
    }
  }

  class Mesh extends Object3D {
    constructor(geometry = new BufferGeometry(), material = new Material()) {
      super();
      this.isMesh = true;
      this.geometry = geometry;
      this.material = material;
    }
  }

  class InstancedMesh extends Mesh {
    constructor(geometry, material, count = 0) {
      super(geometry, material);
      this.isInstancedMesh = true;
      this.count = count;
      this.matrices = Array.from({ length: count }, () => new Matrix4());
      this.colors = Array.from({ length: count }, () => new Color());
      this.instanceMatrix = { needsUpdate: false };
      this.instanceColor = { needsUpdate: false };
    }
    setMatrixAt(i, m) { this.matrices[i] = m.clone(); }
    setColorAt(i, c) { this.colors[i] = c.clone(); }
    computeBoundingSphere() {}
  }

  return {
    Color,
    Vector2: Vector3,
    Vector3,
    Euler,
    Quaternion,
    Matrix4,
    BufferAttribute,
    BufferGeometry,
    BoxGeometry,
    CylinderGeometry,
    ConeGeometry,
    SphereGeometry,
    DodecahedronGeometry,
    PlaneGeometry,
    MeshLambertMaterial,
    MeshStandardMaterial,
    MeshBasicMaterial,
    CanvasTexture,
    DataTexture,
    Object3D,
    Group,
    Mesh,
    InstancedMesh,
    DoubleSide: 2,
    FrontSide: 0,
    RepeatWrapping: 1000,
    SRGBColorSpace: 'srgb',
  };
}

function measureObjectBoundsY(root) {
  root.updateMatrixWorld(true);
  let minY = Infinity;
  let maxY = -Infinity;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    const pos = obj.geometry.attributes.position;
    const e = obj.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
      if (wy < minY) minY = wy;
      if (wy > maxY) maxY = wy;
    }
  });
  return { minY, maxY };
}

function placeIndustrialTower(city, owner, { floors = 3, municipal = false } = {}) {
  let tower = null;
  for (const s of city.economy.locateBuilding('industrial_tower')) {
    tower = city.addBuilding('industrial_tower', s.x, s.y, { ...s, width: 4, depth: 4, floors, free: true });
    if (tower) break;
  }
  assert.ok(tower, 'should locate and place industrial_tower');
  city.economy.activateBusiness(tower, owner);
  if (municipal) {
    tower.municipal = true;
    tower.municipalOwned = true;
    tower.acceptsSharedBusiness = true;
  }
  return tower;
}

function stepPickupStops(city, job, worker) {
  for (let i = 0; i < 8 && job.consignment?.phase === 'pickup'; i++) {
    const sup = worker.targetId ? city.building(worker.targetId) : null;
    if (sup?.door) {
      worker.entity.x = sup.door.x;
      worker.entity.y = sup.door.y;
    } else {
      const site = city.economy.streetMarkets?.find((s) => s.id === job.consignment.marketId);
      if (site) {
        worker.entity.x = site.x;
        worker.entity.y = site.y;
      }
    }
    worker.path = [];
    advanceResaleGig(city.gigs, job, worker);
  }
}

function stepReturnStops(city, job, worker) {
  for (let i = 0; i < 8 && job.status === 'working'; i++) {
    const sup = worker.targetId ? city.building(worker.targetId) : null;
    if (sup?.door) {
      worker.entity.x = sup.door.x;
      worker.entity.y = sup.door.y;
    }
    worker.path = [];
    advanceResaleGig(city.gigs, job, worker);
  }
}

test('industrial towers host wholesale market and greengrocer depots with expanded storage and trade', () => {
  const city = setup({ starter: true, funded: true, population: 64 });
  assert.ok(INDUSTRIAL_BUSINESSES.has('market'));
  assert.ok(INDUSTRIAL_BUSINESSES.has('greengrocer'));

  const founder = city.citizens.find((c) => city.society.isAdult(c) && !city.politics?.officeHolder?.(c));
  assert.ok(founder);
  const indTower = placeIndustrialTower(city, founder, { floors: 3 });
  const emptyFloors = officeFloors(city, indTower);
  assert.ok(emptyFloors.length >= 2);

  const market = rentOffice(city, indTower.id, emptyFloors[0].floor, 'market', founder.id);
  assert.ok(market, `should lease market depot inside industrial_tower: ${city.lastError}`);
  assert.equal(market.wholesaleDepot, true);
  assert.equal(isWholesaleDepot(city, market), true);
  assert.ok(market.inventoryCapacity >= Math.max(320, market.width * market.depth * 32));
  assert.ok(market.jobs >= 3);

  const secondMarket = rentOffice(city, indTower.id, emptyFloors[1].floor, 'market', founder.id);
  assert.ok(secondMarket, city.lastError);

  const marketAssortment = city.economy.retailAssortment(market);
  assert.ok(marketAssortment.length >= 6 && marketAssortment.length <= 9, `got ${marketAssortment.length}`);
  assert.ok(city.economy.depotStockTarget(market, marketAssortment.length) >= 24);
  assert.equal(city.economy.depotStockTarget({ type: 'bakery', wholesaleDepot: false }, 4), 12);

  // Municipal industrial tower supports greengrocer shared floor
  const munTower = placeIndustrialTower(city, founder, { floors: 2, municipal: true });
  const gg = createMunicipalOffice(city, munTower, 1, 'greengrocer');
  assert.ok(gg, city.lastError);
  assert.equal(gg.wholesaleDepot, true);
  assert.ok(city.economy.retailAssortment(gg).length >= 5);

  // Wholesale trade supplies downstream kitchens without depot-to-depot loops
  const kitchen = ensureBusiness(city, 'kitchen');
  kitchen.inventory.arroz = 0;
  kitchen.inventory.feijao = 0;
  market.inventory.arroz = 20;
  market.inventory.feijao = 20;
  secondMarket.inventory.arroz = 0;
  secondMarket.inventory.feijao = 0;

  city.economy.trade();
  const kitchenOrderedArroz = (kitchen.inventory.arroz || 0) + (kitchen.incoming?.arroz || 0);
  const secondDepotArroz = (secondMarket.inventory.arroz || 0) + (secondMarket.incoming?.arroz || 0);
  const secondDepotFeijao = (secondMarket.inventory.feijao || 0) + (secondMarket.incoming?.feijao || 0);
  assert.ok(kitchenOrderedArroz > 0, 'kitchen should source wholesale rice from industrial depot');
  assert.equal(secondDepotArroz, 0, 'second depot must not buy rice wholesale from another depot');
  assert.equal(secondDepotFeijao, 0, 'second depot must not buy beans wholesale from another depot');

  // Industrial depot mealScore carries wholesale penalty vs normal shop/street fair
  const officeTower = city.buildings.find((b) => b.type === 'office_tower');
  assert.ok(officeTower);
  const offFloor = officeFloors(city, officeTower).find((f) => !f.tenantId);
  assert.ok(offFloor);
  city.economy.activateBusiness(officeTower, founder);
  const officeMarket = rentOffice(city, officeTower.id, offFloor.floor, 'market', founder.id);
  assert.ok(officeMarket);
  assert.equal(isWholesaleDepot(city, officeMarket), false);

  const openStallBaker = ensureBusiness(city, 'bakery');
  openStallBaker.inventory.pao = 8;
  city.minute = 9 * 60;
  city.economy.streetMarketsDay = null;
  updateMarket(city.economy);
  assert.ok(city.economy.streetMarketVendors().length > 0, 'open street fair vendor triggers depot penalty');

  market.inventory.pao = 12;
  officeMarket.inventory.pao = 12;
  const diner = city.citizens.find((c) => city.society.isAdult(c) && c !== founder);
  diner.needs.food = 30;
  diner.entity.x = market.door.x;
  diner.entity.y = market.door.y;

  const depotScore = city.economy.mealScore(diner, market);
  diner.entity.x = officeMarket.door.x;
  diner.entity.y = officeMarket.door.y;
  const regularScore = city.economy.mealScore(diner, officeMarket);
  assert.ok(
    Number.isFinite(depotScore) && Number.isFinite(regularScore) && regularScore < depotScore,
    `lower-cost non-depot store (${regularScore}) should be preferred over equal-distance wholesale depot (${depotScore})`
  );
});

test('credentialed store employees deploy multiple street stalls during fair hours', () => {
  const city = setup({ starter: true, funded: true, population: 64 });
  const founder = city.citizens.find((c) => city.society.isAdult(c) && !city.politics?.officeHolder?.(c));
  const indTower = placeIndustrialTower(city, founder, { floors: 2 });
  const floor = officeFloors(city, indTower)[0].floor;
  const market = rentOffice(city, indTower.id, floor, 'market', founder.id);
  assert.ok(market, city.lastError);

  market.inventory.pao = 12;
  market.inventory.banana = 10;
  market.inventory.queijo = 8;

  const workers = city.citizens
    .filter((c) => city.society.isAdult(c) && c !== founder && !c.jobId)
    .slice(0, 3);
  assert.equal(workers.length, 3);
  for (const w of workers) {
    w.jobId = market.id;
    w.targetId = market.id;
    w.task = null;
    w.informalJobId = null;
    w.marketStall = null;
  }
  market.workers = workers.map((w) => w.id);

  city.minute = 9 * 60;
  city.economy.streetMarketsDay = null;
  updateMarket(city.economy);

  const marketStalls = (city.economy.streetMarkets || [])
    .flatMap((site) => site.vendors || [])
    .filter((v) => v.businessId === market.id && v.credentialed);
  assert.ok(marketStalls.length >= 2, `expected store staff to run >= 2 stalls, got ${marketStalls.length}`);

  const totalStalledBread = marketStalls.reduce((s, v) => s + (v.stock?.pao || 0), 0);
  assert.ok(totalStalledBread > 0 && totalStalledBread <= 12);

  // Worker assigned stall reference stays valid and ready when credentialed
  const assignedCount = workers.filter((w) => w.marketStall && w.marketStall.businessId === market.id).length;
  assert.ok(assignedCount >= 2, `expected >= 2 workers linked to store stalls, got ${assignedCount}`);
  assert.equal(streetVendorReady(city.economy, marketStalls[0]), true);
});

test('multi-company consignment reseller borrows, sells with escrow payout, and returns unsold stock without loss', () => {
  const city = setup({ starter: true, funded: true, population: 64 });
  const initialMoney = totalMoney(city);
  const founder = city.citizens.find((c) => city.society.isAdult(c) && !city.politics?.officeHolder?.(c));
  const indTower = placeIndustrialTower(city, founder, { floors: 2 });
  const floor = officeFloors(city, indTower)[0].floor;
  const market = rentOffice(city, indTower.id, floor, 'market', founder.id);
  assert.ok(market, city.lastError);

  const bakery = ensureBusiness(city, 'bakery', { worker: false });
  const tailor = ensureBusiness(city, 'tailor', { worker: false });

  market.inventory.pao = 6;
  bakery.inventory.bolo = 4;
  tailor.garments = [
    { id: 'garment-test-1', price: 24, cost: 12, label: 'Camisa', slot: 'torso', style: 'casual' },
    { id: 'garment-test-2', price: 26, cost: 12, label: 'Calca', slot: 'legs', style: 'casual' },
  ];
  tailor.inventory.roupas = 2;

  const expectedBread = city.goodsStock('pao');
  const expectedCake = city.goodsStock('bolo');
  const expectedClothes = city.goodsStock('roupas');

  const reseller = city.citizens.find((c) => city.society.isAdult(c) && c !== founder && !c.jobId);
  assert.ok(reseller);
  const workerStartBal = reseller.balance;

  city.minute = 9 * 60;
  city.economy.streetMarketsDay = null;
  updateMarket(city.economy);

  postResaleConsignmentGigs(city);
  const boardResale = collectUnifiedGigs(city).filter((g) => g.category === 'resale');
  assert.ok(boardResale.length >= 1, 'should post street-resale gig to gig board');

  const job = createResaleConsignmentGig(city, reseller, {
    suppliers: [market, bakery, tailor],
  });
  assert.ok(job);
  assert.equal(job.kind, 'street-resale');
  assert.equal(job.consignment.phase, 'pickup');
  assert.equal(reseller.informalJobId, job.id);
  assert.equal(reseller.task, 'resale-pickup');
  assert.equal(reseller.balance, workerStartBal, 'consignment reseller pays 0 upfront');

  stepPickupStops(city, job, reseller);
  assert.equal(job.consignment.phase, 'vending');

  const site = city.economy.streetMarkets.find((s) => s.id === job.consignment.marketId);
  assert.ok(site);
  const entry = city.economy.streetMarketVendors(site).find((e) => e.vendor.id === job.consignment.vendorId);
  assert.ok(entry && entry.vendor);
  const { vendor } = entry;

  assert.equal(vendor.multiSource, true);
  assert.ok((vendor.lots || []).length >= 2, 'reseller carries borrowed lots from >= 2 suppliers');
  assert.ok(vendor.lots.some((l) => l.businessId === tailor.id && l.good === 'roupas' && l.remaining > 0));

  // Physical stock and money conserved while items sit on stall
  assert.equal(city.goodsStock('pao'), expectedBread);
  assert.equal(city.goodsStock('bolo'), expectedCake);
  assert.equal(city.goodsStock('roupas'), expectedClothes);
  assert.equal(totalMoney(city), initialMoney);

  // Worker tends stall -> sell one meal portion (pao) and one garment (roupas)
  reseller.entity.x = vendor.position.x;
  reseller.entity.y = vendor.position.y;
  reseller.path = [];
  assert.equal(streetVendorReady(city.economy, vendor), true);

  const buyer = city.citizens.find((c) => city.society.isAdult(c) && c !== reseller && c !== founder);
  assert.ok(buyer);
  buyer.entity.x = vendor.position.x;
  buyer.entity.y = vendor.position.y;
  buyer.path = [];
  buyer.wardrobe = buyer.wardrobe || [];

  const mealOffer = city.economy.streetMarketMealOffer(buyer, vendor);
  assert.ok(mealOffer);
  const ate = city.economy.consumeStreetMarketMeal(buyer, entry);
  assert.equal(ate, true);
  assert.equal(totalMoney(city), initialMoney, 'money conserved after street meal sale');

  const consumerOffer = city.economy.streetMarketConsumerOffer(buyer, vendor);
  assert.ok(consumerOffer && consumerOffer.good === 'roupas');
  const boughtCloth = city.economy.buyConsumerGood(buyer, entry.business, vendor);
  assert.equal(boughtCloth, true);
  assert.equal(totalMoney(city), initialMoney, 'money conserved after multi-company garment sale');

  assert.ok(job.consignment.totalSold >= 2);
  const escrowBal = city.accounts.get(job.accountId)?.balance || 0;
  assert.ok(escrowBal > 0, 'commission accumulated in daily escrow account');

  // Closing at 17:00 transitions gig to returning and hands unsold goods back
  city.minute = 17 * 60 + 5;
  advanceResaleGig(city.gigs, job, reseller);
  assert.equal(job.consignment.phase, 'returning');
  assert.equal(reseller.task, 'resale-return');

  const bakeryCakeBeforeReturn = bakery.inventory.bolo || 0;
  const remainingCakeOnStall = vendor.lots
    .filter((l) => l.businessId === bakery.id && l.good === 'bolo')
    .reduce((s, l) => s + l.remaining, 0);

  stepReturnStops(city, job, reseller);
  assert.equal(job.status, 'completed');
  assert.equal(job.consignment.phase, 'completed');
  assert.equal(reseller.informalJobId, null);
  assert.equal(bakery.inventory.bolo || 0, bakeryCakeBeforeReturn + remainingCakeOnStall);
  assert.equal(tailor.garments.length, 1, 'remaining unsold garment physically returned to tailor');
  assert.equal(tailor.inventory.roupas, 1);
  assert.equal(city.goodsStock('bolo'), expectedCake);
  assert.equal(city.goodsStock('roupas'), expectedClothes - 1);
  assert.equal(city.accounts.get(job.accountId)?.balance || 0, 0, 'escrow released at completion');
  assert.ok(reseller.balance > workerStartBal, 'reseller earned daily consignment commission');
  assert.equal(totalMoney(city), initialMoney);
});

test('multi-company reseller gig returns 100% stock on zero sales and on cancellation without loss', () => {
  const city = setup({ starter: true, funded: true, population: 64 });
  const initialMoney = totalMoney(city);
  const baker = ensureBusiness(city, 'bakery', { worker: false });
  const tailor = ensureBusiness(city, 'tailor', { worker: false });
  baker.inventory.pao = 5;
  tailor.garments = [{ id: 'g-cancel-1', price: 20, cost: 10, label: 'Jaqueta', slot: 'torso', style: 'casual' }];
  tailor.inventory.roupas = 1;

  const expectedBread = city.goodsStock('pao');
  const expectedClothes = city.goodsStock('roupas');

  const w = city.citizens.find((c) => city.society.isAdult(c) && !c.jobId);
  assert.ok(w);
  const startWorkerBal = w.balance;

  city.minute = 10 * 60;
  city.economy.streetMarketsDay = null;
  updateMarket(city.economy);

  const job = createResaleConsignmentGig(city, w, { suppliers: [baker, tailor] });
  stepPickupStops(city, job, w);
  assert.equal(job.consignment.phase, 'vending');
  assert.ok(baker.inventory.pao < 5);

  const site = city.economy.streetMarkets.find((s) => s.id === job.consignment.marketId);
  const vendor = site.vendors.find((v) => v.id === job.consignment.vendorId);

  // Cancel via CityGigs before any sale happens
  city.gigs.cancel(job, 'cancelled-by-test');
  assert.equal(baker.inventory.pao, 5, 'bread returned to supplier upon cancellation');
  assert.equal(tailor.garments.length, 1, 'garment returned to tailor upon cancellation');
  assert.equal(tailor.inventory.roupas, 1);
  assert.equal(w.balance, startWorkerBal, 'zero-sale reseller suffers zero financial loss');
  assert.equal(w.informalJobId, null);
  assert.equal(vendor.lots.every((l) => l.remaining === 0), true);
  assert.equal(city.goodsStock('pao'), expectedBread);
  assert.equal(city.goodsStock('roupas'), expectedClothes);
  assert.equal(totalMoney(city), initialMoney);

  // Repeat at 17:00 natural zero-sale closing
  const job2 = createResaleConsignmentGig(city, w, { suppliers: [baker, tailor] });
  stepPickupStops(city, job2, w);
  assert.equal(job2.consignment.phase, 'vending');

  city.minute = 17 * 60 + 10;
  advanceResaleGig(city.gigs, job2, w);
  stepReturnStops(city, job2, w);

  assert.equal(job2.status, 'completed');
  assert.equal(baker.inventory.pao, 5);
  assert.equal(tailor.garments.length, 1);
  assert.equal(w.balance, startWorkerBal, 'zero-sale closing yields zero loss');
  assert.equal(totalMoney(city), initialMoney);
});

test('street stall 3D renderer and industrial depot fixtures build upgraded human-scale models and clean up', () => {
  const THREE = createThreeMock();
  const canvasTexts = [];
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      if (tag !== 'canvas') return {};
      const canvas = {
        width: 256,
        height: 128,
        getContext() {
          return {
            canvas,
            fillStyle: '#000',
            strokeStyle: '#000',
            lineWidth: 1,
            font: '12px sans-serif',
            textAlign: 'center',
            textBaseline: 'middle',
            direction: 'ltr',
            globalCompositeOperation: 'source-over',
            imageSmoothingEnabled: true,
            clearRect() {},
            fillRect() {},
            strokeRect() {},
            beginPath() {},
            moveTo() {},
            lineTo() {},
            closePath() {},
            fill() {},
            stroke() {},
            rect() {},
            roundRect() {},
            arc() {},
            ellipse() {},
            quadraticCurveTo() {},
            save() {},
            restore() {},
            translate() {},
            scale() {},
            rotate() {},
            drawImage() {},
            setLineDash() {},
            measureText(txt) {
              return { width: String(txt).length * 8 };
            },
            getImageData(x, y, w, h) {
              return { data: new Uint8ClampedArray(w * h * 4).fill(255), width: w, height: h };
            },
            createImageData(w, h) {
              return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
            },
            putImageData() {},
            fillText(txt) {
              canvasTexts.push(String(txt));
            },
          };
        },
      };
      return canvas;
    },
  };

  try {
    const city = setup({ starter: true, funded: true, population: 24 });
    const gg = ensureBusiness(city, 'greengrocer');
    gg.inventory.tomate = 6;
    city.minute = 9 * 60;
    city.economy.streetMarketsDay = null;
    updateMarket(city.economy);
    const site = (city.economy.streetMarkets || [])[0];
    assert.ok(site);

    site.vendors = [
      {
        id: 'stall-cred-1',
        type: 'greengrocer',
        marketId: site.id,
        name: 'Feira Verde',
        ownerId: 1,
        position: { x: site.x, y: site.y },
        stock: { tomate: 4, banana: 5, laranja: 3 },
        open: true,
        credentialed: true,
        stockRevision: 1,
      },
      {
        id: 'resale:gig-99',
        type: 'market',
        marketId: site.id,
        name: 'Revendedor Joao',
        ownerId: 2,
        position: { x: site.x + 2, y: site.y },
        stock: { pao: 3, vinho: 2, roupas: 1, maca: 4 },
        lots: [
          { businessId: 10, good: 'pao', borrowed: 3, remaining: 3 },
          { businessId: 11, good: 'roupas', borrowed: 1, remaining: 1 },
        ],
        open: true,
        consignment: true,
        multiSource: true,
        stockRevision: 1,
      },
    ];

    const scene = new THREE.Group();
    const renderer = {
      cityDevelopment: { city },
      scene,
    };
    const world = {
      width: 128,
      height: 128,
      getTile: () => 0,
    };

    syncStreetMarketStalls(renderer, THREE, world);
    const meshes = renderer.streetMarketStallMeshes;
    assert.ok(meshes && meshes.size >= 2, 'should render upgraded meshes for active vendors');
    assert.ok(scene.children.length >= 2);

    for (const stall of scene.children) {
      const { minY, maxY } = measureObjectBoundsY(stall);
      const localMin = minY - stall.position.y;
      const localHeight = maxY - stall.position.y;
      assert.ok(
        localMin >= -0.05 && localHeight > 0.8 && localHeight <= 1.65,
        `local stall height (${localMin.toFixed(2)}..${localHeight.toFixed(2)}) should match ~1.05u human scale`
      );
    }
    assert.ok(
      canvasTexts.includes('REVENDEDOR') && canvasTexts.includes('CONSIGNADO'),
      `multi-source reseller stall should draw badge text, saw: ${canvasTexts.join(' | ')}`
    );

    const resaleStall=meshes.get('resale:gig-99'),merchandise=resaleStall.userData.produceGroup;
    assert.equal(merchandise.children.length,10,'available units populate the display crates');
    const firstItemGeometry=merchandise.children[0].geometry;
    const structure=resaleStall.children.filter(child=>child.isMesh&&!child.userData.skipStaticMerge);
    assert.ok(structure.length<=3,'textured structure stays batched');
    let vertexCount=0;
    resaleStall.traverse(child=>{if(child.isMesh)vertexCount+=child.geometry.attributes.position.count;});
    assert.ok(vertexCount<=784,'texture detail preserves the original model vertex budget');
    const atlas=merchandise.children[0].material.map,normalAtlas=merchandise.children[0].material.normalMap;
    assert.ok(atlas&&normalAtlas,'merchandise uses painted color and normal detail');
    assert.ok(structure.some(mesh=>mesh.material.map===atlas&&mesh.material.normalMap===normalAtlas),'stock and structure share the same texture atlas');

    // Updating stockRevision refreshes visible merchandise without throwing
    site.vendors[1].stock.pao = 1;
    site.vendors[1].stockRevision = 2;
    syncStreetMarketStalls(renderer, THREE, world);
    assert.ok(renderer.streetMarketStallMeshes.size >= 2);
    assert.equal(meshes.get('resale:gig-99'),resaleStall,'selling goods preserves the existing stall');
    assert.equal(merchandise.children.length,8,'merchandise follows the remaining stock');
    assert.equal(firstItemGeometry.disposed,true,'old merchandise geometry is released');
    assert.equal(atlas.disposed,false,'selling goods preserves the shared atlas');
    for(const mesh of structure)assert.ok(resaleStall.children.includes(mesh),'stock updates preserve the batched structure');

    site.vendors[1].stock={};site.vendors[1].stockRevision++;
    syncStreetMarketStalls(renderer, THREE, world);
    assert.equal(merchandise.children.length,0,'empty stock leaves empty crates');
    assert.equal(merchandise.visible,false);

    // Closing stalls cleans up cleanly via disposeStallMesh
    site.vendors = [];
    syncStreetMarketStalls(renderer, THREE, world);
    assert.equal(renderer.streetMarketStallMeshes.size, 0);
    assert.equal(scene.children.length, 0);
    for(const mesh of structure)assert.equal(mesh.geometry.disposed,true,'closing releases the detailed structure');
    assert.equal(atlas.disposed,false,'closing one stall preserves the shared atlas');

    // Verify wholesale depot interiors have richer rack/pallet geometry than small retail
    const baseBuilding = {
      id: 99,
      type: 'market',
      x: 10,
      z: 10,
      width: 3,
      depth: 3,
      height: 2,
      units: [
        { roomType: 'workspace', x: 0, y: 0, z: 0 },
        { roomType: 'workspace', x: 1, y: 0, z: 0 },
      ],
    };
    const retailMesh = marketFixtures(THREE, { ...baseBuilding, wholesaleDepot: false });
    const depotMesh = marketFixtures(THREE, { ...baseBuilding, wholesaleDepot: true });
    assert.ok(retailMesh.isInstancedMesh && depotMesh.isInstancedMesh);
    const retailParts = retailMesh.userData.parts || [];
    const depotParts = depotMesh.userData.parts || [];
    assert.ok(Array.isArray(retailParts) && Array.isArray(depotParts));
    assert.ok(depotParts.length > 0 && retailParts.length > 0);
    assert.notEqual(
      depotParts.length,
      retailParts.length,
      `depot fixture parts (${depotParts.length}) should differ from retail parts (${retailParts.length})`
    );
  } finally {
    globalThis.document = prevDoc;
  }
});
