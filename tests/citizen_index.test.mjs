import test from 'node:test';
import assert from 'node:assert/strict';
import {citizenDrawIndex, citizenDrawGeometry} from '../js/city_citizen_index.js';

class BufferAttribute {
  constructor(array, itemSize) { Object.assign(this, {array, itemSize}); }
}
const THREE = {BufferAttribute};
const attribute = (values, size = 3) => new BufferAttribute(new Float32Array(values), size);

test('compact draw geometry shares immutable inputs without changing source surfaces', () => {
  class BufferGeometry {
    constructor() { this.attributes = {}; }
    setAttribute(name, a) { this.attributes[name] = a; }
    setIndex(index) { this.index = index; }
  }
  const source = {attributes: {position: attribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0])}, userData: {citizenCombinedSurface: true}, boundingSphere: {radius: 2}};
  const draw = citizenDrawGeometry({...THREE, BufferGeometry}, source);
  assert.equal(draw, citizenDrawGeometry({...THREE, BufferGeometry}, source));
  assert.deepEqual([...draw.index.array], [0, 1, 2, 0, 2, 1]);
  assert.equal(draw.attributes.position.array.length, 9);
  assert.equal(source.attributes.position.array.length, 18);
  assert.equal(source.index, undefined);
  assert.equal(draw.boundingSphere, source.boundingSphere);
  assert.deepEqual(draw.userData, source.userData);
  assert.notEqual(draw.userData, source.userData);
});

test('citizen draw indices preserve every shader input and triangle in order', () => {
  const source = {attributes: {
    position: attribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0]),
    normal: attribute(Array(6).fill([0, 0, 1]).flat()),
    weightNormalLinear: attribute(Array(18).fill(0)),
    uv: attribute([0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0], 2)
  }};
  const index = citizenDrawIndex(THREE, source);
  assert.deepEqual([...index.array], [0, 1, 2, 0, 2, 1]);
  assert.equal(citizenDrawIndex(THREE, source), index);
  assert.equal(source.index, undefined);
  for (const a of Object.values(source.attributes)) {
    const bits = new Uint32Array(a.array.buffer);
    for (let i = 0; i < index.array.length; i++) for (let j = 0; j < a.itemSize; j++) {
      assert.equal(bits[i * a.itemSize + j], bits[index.array[i] * a.itemSize + j]);
    }
  }
});

test('UV, morph, normal and signed-zero differences prevent vertex reuse', () => {
  for (const name of ['normal', 'uv', 'weightMorph', 'skirtNormalQuadratic', 'citizenBodyPos', 'citizenSurfaceType']) {
    const source = {attributes: {position: attribute(Array(9).fill(0)), [name]: attribute([0, 1, 0], 1)}};
    assert.deepEqual([...citizenDrawIndex(THREE, source).array], [0, 1, 0], name);
  }
  const source = {attributes: {position: attribute([0, 0, 0, -0, 0, 0, 0, 0, 0])}};
  assert.deepEqual([...citizenDrawIndex(THREE, source).array], [0, 1, 0]);
});

test('citizen indexing leaves unique, indexed and unsupported geometry unchanged', () => {
  assert.equal(citizenDrawIndex(THREE, {attributes: {position: attribute([0, 0, 0, 1, 0, 0, 0, 1, 0])}}), null);
  const index = new BufferAttribute(new Uint16Array([0, 1, 2]), 1);
  assert.equal(citizenDrawIndex(THREE, {index}), index);
  assert.equal(citizenDrawIndex(THREE, {attributes: {position: attribute([])}}), null);
  const source = {attributes: {position: attribute(Array(9).fill(0)), instanceFat: {...attribute([0, 0, 0], 1), isInstancedBufferAttribute: true}}};
  assert.equal(citizenDrawIndex(THREE, source), null);
});

test('large vertex offsets use 32-bit indices without wrapping', () => {
  const array = new Float32Array(65538 * 3);
  for (let i = 0; i < 65537; i++) array[i * 3] = i;
  array[65537 * 3] = 65536;
  const index = citizenDrawIndex(THREE, {attributes: {position: new BufferAttribute(array, 3)}});
  assert(index.array instanceof Uint32Array);
  assert.equal(index.array[65537], 65536);
});
