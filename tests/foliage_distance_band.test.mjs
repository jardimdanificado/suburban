import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terrainZoomDetail } from '../js/terrain_zoom_detail.js';
import { grassRoots, createVolumetricGrassMaterial } from '../js/volumetric_grass.js';
import { grassDetailInstances } from '../js/grass_details.js';
import { botanicalTreeSurface, createBotanicalTreeGeometry, addBotanicalTreeWind } from '../js/botanical_trees.js';
import { floweringShrubLeavesGeometry, floweringShrubFlowersGeometry } from '../js/flowering_shrub_surface.js';
import { createFarmPlantGeometry } from '../js/farm_plant_geometry.js';

const tile = (x = 0, z = 0) => [x, 0, z, x, 0, z + 1, x + 1, 0, z + 1, x, 0, z, x + 1, 0, z + 1, x + 1, 0, z];

class MockAttribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; }
}
class MockGeometry {
  constructor(radius = 1) { this.attributes = {}; this.radius = radius; }
  setAttribute(name, attr) { this.attributes[name] = attr; return this; }
  getAttribute(name) { return this.attributes[name]; }
  scale() { return this; }
  translate() { return this; }
  computeBoundingBox() { this.boundingBox = { min: { y: 0 }, max: { y: 1 } }; }
  computeVertexNormals() {}
  computeBoundingSphere() {}
  dispose() {}
}
const MockTHREE = {
  BufferGeometry: MockGeometry,
  Float32BufferAttribute: MockAttribute,
  DodecahedronGeometry: class extends MockGeometry {
    constructor(radius = 1) {
      super(radius);
      this.setAttribute('position', new MockAttribute(new Float32Array([0, 0, 0, radius, 0, 0, 0, radius, 0]), 3));
      this.setAttribute('uv', new MockAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
    }
  },
  MeshLambertMaterial: class { constructor(o) { Object.assign(this, o); } },
  DoubleSide: 2,
};

test('desktop MID and OVERVIEW keep meadow flowers enabled while mobile and FAR keep them off', () => {
  const close = terrainZoomDetail(1.2, false, false, 30);
  const mid = terrainZoomDetail(0.7, false, false, 16);
  const overview = terrainZoomDetail(0.7, false, false, 8);
  const far = terrainZoomDetail(0.3, false, false, 8);
  const mobileClose = terrainZoomDetail(1.2, false, true, 30);
  const mobileMid = terrainZoomDetail(0.7, false, true, 16);

  assert.equal(close.smallDetails, true);
  assert.equal(mid.smallDetails, true);
  assert.equal(overview.smallDetails, true);
  assert.ok(overview.detailDensityBoost > 1);
  assert.equal(far.smallDetails, false);
  assert.equal(mobileClose.smallDetails, false);
  assert.equal(mobileMid.smallDetails, false);
});

test('boosted overview meadow details retain sparser flowers concentrated on lush patches', () => {
  const surface = [];
  for (let z = 0; z < 24; z++) for (let x = 0; x < 24; x++) surface.push(...tile(x, z));
  const closeGrass = grassRoots(surface, undefined, undefined, { bladesPerAxis: 24 });
  const overviewGrass = grassRoots(surface, undefined, undefined, { bladesPerAxis: 4 });
  const closeDetails = grassDetailInstances(closeGrass.roots, closeGrass.shades);
  const overviewDefault = grassDetailInstances(overviewGrass.roots, overviewGrass.shades);
  const overview = terrainZoomDetail(0.7, false, false, 8);
  const overviewBoosted = grassDetailInstances(overviewGrass.roots, overviewGrass.shades, { densityBoost: overview.detailDensityBoost });

  const closeCount = closeDetails.roots.length / 3;
  const boostedCount = overviewBoosted.roots.length / 3;
  const defaultCount = overviewDefault.roots.length / 3;
  assert.ok(boostedCount > defaultCount && boostedCount < closeCount, `${boostedCount} overview vs ${closeCount} close`);

  let colorful = 0;
  for (let i = 0; i < boostedCount; i++) if (overviewBoosted.shapes[i * 4 + 2] > 0.04) colorful++;
  assert.ok(colorful / boostedCount > 0.7, 'distant meadow accents favor colorful flowers');
});

test('volumetric grass and detail shaders wire distance band uniforms and scaling safely', () => {
  const band = { pixelsPerTile: { value: 10 }, zoom: { value: 0.7 }, perspective: { value: 0 } };
  for (const details of [false, true]) {
    const mat = createVolumetricGrassMaterial(MockTHREE, null, { value: 5 }, null, { details, distanceBand: band });
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <uv_vertex>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>\n#include <normal_fragment_begin>',
    };
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uGrassPixelsPerTile, band.pixelsPerTile);
    assert.equal(shader.uniforms.uGrassZoom, band.zoom);
    assert.equal(shader.uniforms.uGrassPerspective, band.perspective);
    assert.ok(shader.vertexShader.includes('bandFade'));
    assert.ok(shader.vertexShader.includes('widthScale'));
    assert.ok(shader.vertexShader.includes('heightScale'));
    assert.ok(!shader.fragmentShader.includes('cameraPosition'));
    if (details) {
      assert.ok(shader.vertexShader.includes('bool isFlower = grassShape.z > 0.04;'));
      assert.ok(shader.fragmentShader.includes('vBandT'));
    }
  }
});

test('botanical tree anchors keep wood intact, group whole flowers, and separate broad fronds', () => {
  for (const species of ['oak', 'yellow_ipe', 'cherry_blossom', 'banana', 'licuala_palm', 'monstera']) {
    const surface = botanicalTreeSurface(species);
    const vertices = surface.positions.length / 3;
    assert.equal(surface.anchors.length, vertices * 4, species);
    assert.ok(surface.anchors.every(Number.isFinite), species);

    let anchoredLeaves = 0, anchoredFlowers = 0, negativeFronds = 0;
    for (let i = 0; i < vertices; i++) {
      const wood = surface.woodMask[i];
      const part = surface.parts[i];
      const w = surface.anchors[i * 4 + 3];
      if (wood === 1 || part === 1) assert.equal(w, 0, `${species} wood/fruit stays unanchored`);
      if (part === 2) {
        assert.ok(w > 0, `${species} flowers have positive anchor weight`);
        anchoredFlowers++;
      } else if (wood === 0 && part === 0 && w !== 0) {
        anchoredLeaves++;
        if (w < 0) negativeFronds++;
      }
    }
    assert.ok(anchoredLeaves > 0, `${species} leaves are anchored`);
    if (['yellow_ipe', 'cherry_blossom'].includes(species)) assert.ok(anchoredFlowers > 0, species);
    if (['banana', 'licuala_palm', 'monstera'].includes(species)) assert.ok(negativeFronds > 0, species);

    const geom = createBotanicalTreeGeometry(MockTHREE, species);
    assert.equal(geom.getAttribute('treeAnchor').itemSize, 4);
  }
  const compactOak = botanicalTreeSurface('oak', null, true);
  let compactMaxWeight = 0;
  for (let i = 3; i < compactOak.anchors.length; i += 4) compactMaxWeight = Math.max(compactMaxWeight, compactOak.anchors[i]);
  assert.ok(compactMaxWeight <= 0.60, `compact trees retain enough surviving leaves (max weight ${compactMaxWeight})`);
});

test('botanical tree and farm crop shaders attach distance band uniforms and treeAnchor defaults', () => {
  const band = { pixelsPerTile: { value: 8 }, zoom: { value: 0.6 }, perspective: { value: 1 } };
  const mat = { userData: {}, customProgramCacheKey: () => 'base' };
  addBotanicalTreeWind(mat, band);
  assert.deepEqual(mat.defaultAttributeValues.treeAnchor, [0, 0, 0, 0]);
  const shader = { uniforms: {}, vertexShader: '#include <beginnormal_vertex>\n#include <begin_vertex>' };
  mat.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uFoliagePixelsPerTile, band.pixelsPerTile);
  assert.equal(shader.uniforms.uFoliageZoom, band.zoom);
  assert.equal(shader.uniforms.uFoliagePerspective, band.perspective);
  assert.ok(shader.vertexShader.includes('attribute vec4 treeAnchor;'));
  assert.ok(shader.vertexShader.includes('treeAliveWind'));
  assert.ok(shader.vertexShader.includes('objectNormal=normalize(mix(objectNormal'));

  for (const crop of ['girassol', 'alface', 'tomate']) {
    const geom = createFarmPlantGeometry(MockTHREE, crop);
    assert.equal(geom.getAttribute('treeAnchor').itemSize, 4, crop);
  }
});

test('flowering shrub geometries emit aligned per-lobe and per-flower foliageAnchor attributes', () => {
  const leaves = floweringShrubLeavesGeometry(MockTHREE);
  const leafPos = leaves.getAttribute('position').array;
  const leafAnchors = leaves.getAttribute('foliageAnchor').array;
  assert.equal(leafAnchors.length, (leafPos.length / 3) * 4);
  const leafSeeds = new Set();
  for (let i = 3; i < leafAnchors.length; i += 4) {
    assert.ok(leafAnchors[i] < 0);
    leafSeeds.add(leafAnchors[i]);
  }
  assert.equal(leafSeeds.size, 5);

  const flowers = floweringShrubFlowersGeometry(MockTHREE);
  const flowerPos = flowers.getAttribute('position').array;
  const flowerAnchors = flowers.getAttribute('foliageAnchor').array;
  assert.equal(flowerAnchors.length, (flowerPos.length / 3) * 4);
  const flowerSeeds = new Set();
  for (let i = 3; i < flowerAnchors.length; i += 4) {
    assert.ok(flowerAnchors[i] > 0);
    flowerSeeds.add(flowerAnchors[i]);
  }
  assert.equal(flowerSeeds.size, 5);
});

test('renderer_3d hooks distance band uniforms, keeps beach shells on close band, and chains wind cleanly', async () => {
  const source = readFileSync(new URL('../js/renderer_3d.js', import.meta.url), 'utf8');
  assert.ok(source.includes('this.foliageDistanceBandUniforms'));
  assert.ok(source.includes('addBotanicalTreeWind(dict.botanicalTree, this.foliageDistanceBandUniforms)'));
  assert.ok(source.includes('applyFoliageAnchorDistanceBand(dict.roseFlowers, this.foliageDistanceBandUniforms, { isFlower: true })'));
  assert.ok(source.includes('applyFoliageAnchorDistanceBand(dict.tropicalFlora, this.foliageDistanceBandUniforms, { isFlower: true })'));
  assert.ok(source.includes('zoomDetail.band===2&&(matKey===String(TILE_SAND)||matKey===\'sandClean\')'));
  assert.ok(source.includes('distanceBand:this.foliageDistanceBandUniforms'));

  const { foliageDistanceBandGLSL, bindFoliageDistanceUniforms } = await import('../js/botanical_trees.js');
  const start = source.indexOf('export function applyWindFoliageShader(');
  const end = source.indexOf('\nfunction applyPalmWindShader(', start);
  const fnBody = source.slice(start, end).replaceAll('export function ', 'function ');
  const [applyWind, applyBand] = new Function(
    'foliageDistanceBandGLSL',
    'bindFoliageDistanceUniforms',
    `${fnBody}; return [applyWindFoliageShader, applyFoliageAnchorDistanceBand];`
  )(foliageDistanceBandGLSL, bindFoliageDistanceUniforms);

  const band = { pixelsPerTile: { value: 9 }, zoom: { value: 0.6 }, perspective: { value: 0 } };
  const mat = { userData: {}, customProgramCacheKey: () => 'rose' };
  applyBand(mat, band, { isFlower: true });
  applyWind(mat, 0.035);
  assert.deepEqual(mat.defaultAttributeValues.foliageAnchor, [0, 0, 0, 0]);
  assert.equal(mat.userData.hasFoliageAnchorBand, true);

  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>\n#include <project_vertex>',
  };
  mat.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uFoliagePixelsPerTile, band.pixelsPerTile);
  assert.equal(shader.uniforms.uFoliageZoom, band.zoom);
  assert.equal(shader.uniforms.uFoliagePerspective, band.perspective);
  assert.ok(shader.vertexShader.includes('vec3 morphedPos = transformed;'));
  assert.ok(shader.vertexShader.includes('* foliageBandWindScale'));
  assert.ok(shader.vertexShader.includes('objectNormal = normalize(mix(objectNormal'));
});
