import test from 'node:test';
import assert from 'node:assert/strict';
import {CityStateGraph} from '../js/city_state.js';

function fixture(subject) {
  const root = {city: {world: {map: new Uint8Array(4), revision: 0}, citizens: [], events: [], ledger: []}, subject};
  const source = new CityStateGraph(), mirror = new CityStateGraph();
  const initial = source.encode(root), copy = mirror.apply(structuredClone(initial));
  return {root, source, mirror, initial, copy, sync() {
    const packet = source.encode(root, {fieldTailPatches: true});
    mirror.apply(structuredClone(packet));
    return packet;
  }};
}

test('object fields preserve scalar wire values, numeric edge cases and callbacks', () => {
  const subject = {text: 'plain', escaped: '@literal', empty: '', number: NaN, negativeZero: -0,
    positiveInfinity: Infinity, negativeInfinity: -Infinity, missing: undefined, nil: null,
    truth: true, falsehood: false, large: 123n, callback() {}};
  const p = fixture(subject), id = p.source.ids.get(subject);
  assert.deepEqual(p.initial.nodes.find(node => node.id === id).data,
    Object.entries(subject).filter(([, value]) => typeof value !== 'function')
      .flatMap(([key, value]) => [key, typeof value === 'string' && value.startsWith('@') ? `@s${value}` : value]));
  const {callback, ...expected} = subject;
  assert.deepEqual(p.copy.subject, expected);
  assert.equal(p.sync().nodes.some(node => node.id === id), false);
  subject.number = -0; subject.negativeZero = 0; subject.nil = false;
  p.sync();
  assert(Object.is(p.copy.subject.number, -0));
  assert(Object.is(p.copy.subject.negativeZero, 0));
  assert.equal(p.copy.subject.nil, false);
  assert.equal(subject.callback, callback);
});

test('restored fauna keeps cyclic entity links across motion and field patches', () => {
  const subject = {id: 1, animalId: 'animal:1', entity: {x: 1}, species: 'coelho', x: 1, y: 2, angle: 0, state: 'idle'};
  subject.entity.owner = subject;
  const p = fixture(subject), restored = p.copy.subject;
  assert.deepEqual(restored, subject);
  for (let i = 2; i <= 4; i++) {
    subject.entity.x = subject.x = i;
    if (i === 3) subject.targetX = 7;
    p.sync();
    assert.equal(p.copy.subject, restored);
    assert.equal(restored.entity.owner, restored);
    assert.deepEqual(restored, subject);
  }
});

test('scalar updates escape literal strings resembling previous wire tokens', () => {
  const p = fixture({value: '@literal', a: 1, b: 2, c: 3, d: 4, e: 5, f: 6});
  const id = p.source.ids.get(p.root.subject);
  for (const value of ['@s@literal', '@1', '@s@1', '@', '@@', 'plain', '', '@literal']) {
    p.root.subject.value = value;
    const node = p.sync().nodes.find(entry => entry.id === id);
    assert.equal(node.patch, true);
    assert.deepEqual(node.data, [0, value.startsWith('@') ? `@s${value}` : value]);
    assert.equal(p.copy.subject.value, value);
  }
});

test('a literal matching the previous reference token replaces the child and survives policy collisions', () => {
  // These keys collide with "cache" and "price" in the initial/length filter.
  const child = {quantity: 1};
  const p = fixture({cargo: child, piece: 3, '': true, cache: {local: true}});
  const token = '@' + p.source.ids.get(child);
  assert.deepEqual(p.copy.subject, {cargo: {quantity: 1}, piece: 3, '': true});
  p.root.subject.cargo = token;
  p.sync();
  assert.deepEqual(p.copy.subject, {cargo: token, piece: 3, '': true});
});

test('mixed scalar and reference fields keep child visits, identity and schema changes', () => {
  const child = {value: 1}, subject = {label: 'stable', value: 42, child};
  subject.self = subject; child.parent = subject;
  const p = fixture(subject), childId = p.source.ids.get(child);
  for (let i = 0; i < 8; i++) {
    child.value++;
    const packet = p.sync();
    assert(packet.nodes.some(node => node.id === childId));
    assert(!packet.removed.includes(childId));
    assert.equal(p.copy.subject.child.value, child.value);
    assert.equal(p.copy.subject.child.parent, p.copy.subject);
    assert.equal(p.copy.subject.self, p.copy.subject);
  }
  for (const value of [child, 7, undefined, null, '@1', {label: '@new'}]) {
    subject.value = value;
    subject.appended = false;
    p.sync();
    assert.deepEqual(p.copy.subject, subject);
  }
  delete subject.label; subject.label = '@reordered';
  const packet = p.sync(), node = packet.nodes.find(entry => entry.id === p.source.ids.get(subject));
  assert.deepEqual(node.data.filter((_, index) => index % 2 === 0), Object.keys(subject));
  assert.deepEqual(p.copy.subject, subject);
});

test('field selection skips local caches and computed accessors while retaining stored values', () => {
  let reads = 0;
  const subject = {balance: 12, wage: 3, callback() {}};
  Object.defineProperties(subject, {
    pathCache: {enumerable: true, get() {throw Error('local cache must not be read');}},
    price: {enumerable: true, configurable: true, get() {throw Error('computed price must not be read');}},
    note: {enumerable: true, get() {reads++; return '@ordinary getter';}},
  });
  const p = fixture(subject);
  assert.deepEqual(p.copy.subject, {balance: 12, wage: 3, note: '@ordinary getter'});
  assert.equal(reads, 1);
  Object.defineProperty(subject, 'price', {enumerable: true, configurable: true, value: 7});
  Object.defineProperty(subject, 'balance', {enumerable: true, configurable: true, get() {throw Error('computed balance must not be read');}});
  p.sync();
  assert.deepEqual(p.copy.subject, {wage: 3, note: '@ordinary getter', price: 7});
  assert.equal(reads, 2);
});
