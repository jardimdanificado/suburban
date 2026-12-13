import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ROCK_SURFACES, rockSurfaceTextures} from '../js/rock_surface_textures.js';

const expectedAssets = {rock:'rock_06', mountain:'dark_rock_02', peak:'rock_boulder_dry'};
const assetDirectory = new URL('../data/textures/rocks/', import.meta.url);
const suffixes = ['diff', 'nor_gl', 'arm'];

function webpDimensions(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const kind = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4), at = offset + 8;
    assert.ok(at + length <= bytes.length, 'WebP chunk is complete');
    if (kind === 'VP8X') return [bytes.readUIntLE(at + 4, 3) + 1, bytes.readUIntLE(at + 7, 3) + 1];
    if (kind === 'VP8L') {
      assert.equal(bytes[at], 0x2f);
      const bits = bytes.readUInt32LE(at + 1);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    if (kind === 'VP8 ') {
      assert.equal(bytes.toString('hex', at + 3, at + 6), '9d012a');
      return [bytes.readUInt16LE(at + 6) & 0x3fff, bytes.readUInt16LE(at + 8) & 0x3fff];
    }
    offset = at + length + (length & 1);
  }
  assert.fail('WebP image dimensions are present');
}

function textureRuntime() {
  const requests = [];
  const THREE = {
    RepeatWrapping: 1000, LinearFilter: 1006, LinearMipmapLinearFilter: 1008,
    SRGBColorSpace: 'srgb', NoColorSpace: '',
    TextureLoader: class {
      load(url, onLoad, onProgress, onError) {
        const texture = {colorSpace:'', image:undefined};
        requests.push({url, texture, onLoad, onError});
        return texture;
      }
    },
  };
  const complete = request => {
    request.texture.image = {width:2048, height:2048};
    request.onLoad(request.texture);
  };
  return {THREE, requests, complete};
}

test('photographic rock assets are local 2K WebP maps with recorded CC0 sources', async () => {
  assert.deepEqual(Object.fromEntries(Object.entries(ROCK_SURFACES).map(([style, asset]) => [style, asset.id])), expectedAssets);
  const metadata = JSON.parse(await readFile(new URL('sources.json', assetDirectory), 'utf8'));
  assert.ok(Array.isArray(metadata.sources), 'source records are distributed with the texture files');
  for (const id of Object.values(expectedAssets)) {
    const source = metadata.sources.find(entry => entry.id === id);
    assert.ok(source, id + ' has a source record');
    assert.equal(source.license ?? metadata.license, 'CC0-1.0');
    for (const suffix of suffixes) {
      const filename = `${id}_${suffix}_2k.webp`;
      const bytes = await readFile(new URL(filename, assetDirectory));
      assert.deepEqual(webpDimensions(bytes), [2048, 2048], filename);
    }
  }
});

test('rock loading exposes configured maps immediately and becomes ready after every image loads', async () => {
  const {THREE, requests, complete} = textureRuntime();
  const surface = rockSurfaceTextures(THREE);
  assert.equal(surface.asset, ROCK_SURFACES.rock);
  assert.ok(surface.ready instanceof Promise);
  assert.equal(requests.length, 3);
  const bySuffix = suffix => requests.find(request => new URL(request.url).pathname.endsWith(`rock_06_${suffix}_2k.webp`));
  for (const suffix of suffixes) assert.ok(bySuffix(suffix), suffix + ' image is loaded from the downloaded asset');
  assert.equal(surface.map, bySuffix('diff').texture);
  assert.equal(surface.normalMap, bySuffix('nor_gl').texture);
  assert.equal(surface.aoMap, bySuffix('arm').texture);
  assert.equal(surface.surfaceMap, surface.aoMap);
  assert.equal(surface.roughnessMap, surface.aoMap);
  assert.equal(surface.map.colorSpace, THREE.SRGBColorSpace);
  assert.equal(surface.normalMap.colorSpace, THREE.NoColorSpace);
  assert.equal(surface.surfaceMap.colorSpace, THREE.NoColorSpace);
  for (const request of requests) {
    assert.equal(request.texture.flipY, true, 'OpenGL normals share the photographed maps orientation');
    assert.equal(request.texture.wrapS, THREE.RepeatWrapping);
    assert.equal(request.texture.wrapT, THREE.RepeatWrapping);
    assert.equal(request.texture.magFilter, THREE.LinearFilter);
    assert.equal(request.texture.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(request.texture.generateMipmaps, true);
    assert.ok(request.texture.anisotropy >= 4);
  }
  let ready = false;
  surface.ready.then(() => {ready = true;});
  complete(requests[0]); complete(requests[1]);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(ready, false, 'a decoded albedo alone cannot produce a complete surface');
  complete(requests[2]);
  await surface.ready;
  assert.equal(ready, true);
  assert.equal(surface.map, bySuffix('diff').texture, 'loading preserves material texture identity');
});

test('all tile variants and view materials share one asset load per Three runtime', async () => {
  const runtime = textureRuntime(), other = textureRuntime();
  const rock = rockSurfaceTextures(runtime.THREE, 'rock', 0);
  for (const variant of [1, 2, 3, 19]) assert.equal(rockSurfaceTextures(runtime.THREE, 'rock', variant), rock);
  const mountain = rockSurfaceTextures(runtime.THREE, 'mountain');
  const peak = rockSurfaceTextures(runtime.THREE, 'peak');
  assert.notEqual(mountain, rock); assert.notEqual(peak, mountain);
  assert.equal(mountain.asset.id, 'dark_rock_02'); assert.equal(peak.asset.id, 'rock_boulder_dry');
  assert.equal(runtime.requests.length, 9);
  const otherRock = rockSurfaceTextures(other.THREE);
  assert.notEqual(otherRock.map, rock.map, 'independent Three runtimes own separate textures');
  assert.equal(other.requests.length, 3);
  runtime.requests.forEach(runtime.complete); other.requests.forEach(other.complete);
  await Promise.all([rock.ready, mountain.ready, peak.ready, otherRock.ready]);
});

test('an image load failure rejects surface readiness instead of reporting a complete surface', async () => {
  const {THREE, requests, complete} = textureRuntime();
  const surface = rockSurfaceTextures(THREE, 'mountain');
  const rejected = assert.rejects(surface.ready);
  assert.equal(typeof requests[1].onError, 'function');
  requests[1].onError(new Error('CC0 normal map could not be decoded'));
  complete(requests[0]); complete(requests[2]);
  await rejected;
});
