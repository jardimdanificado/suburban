import test from 'node:test';
import assert from 'node:assert/strict';
import {CityFauna} from '../js/city_fauna.js';
import {ANIMAL_SPECIES} from '../js/animal_catalog.js?v=fauna-scale-2';

// Baseline movement is the oracle: preserve exact arithmetic, retry order,
// collision arguments, arrival thresholds and failed-target cleanup.
function originalMove(animal, tx, ty, speedScale = 1, dt = 0.016) {
  const spec = ANIMAL_SPECIES[animal.species];
  const dx = tx - animal.x, dy = ty - animal.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.12) return true;
  const step = Math.min(dist, (spec?.speed || 1) * 3.0 * speedScale * dt);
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

function animal(extra = {}) {
  return {species: 'coelho', x: 10.5, y: 12.5, entity: {x: 10.5, y: 12.5}, targetX: 20.5, targetY: 22.5, ...extra};
}

function compare(input, target, rejected = 0, speedScale, dt) {
  const before = structuredClone(input), after = structuredClone(input), calls = [[], []];
  const contexts = calls.map(log => {
    const fauna = new CityFauna({});
    fauna.canOccupy = (...args) => { log.push(args); return log.length > rejected; };
    return fauna;
  });
  const expected = originalMove.call(contexts[0], before, ...target, speedScale, dt);
  const actual = contexts[1].moveTowards(after, ...target, speedScale, dt);
  assert.equal(actual, expected);
  assert.deepEqual(after, before);
  assert.deepEqual(calls[1], calls[0]);
  return {after, arrived: actual, calls: calls[1]};
}

test('all species retain exact movement and collision retry order', () => {
  for (const species of [...Object.keys(ANIMAL_SPECIES), 'unknown']) {
    for (let rejected = 0; rejected <= 7; rejected++) {
      const input = animal({species, buildingId: 9, altitude: 2.5, targetCarcassId: 'body:3'});
      compare(input, [20.5, 22.5], rejected);
      compare(input, [2.25, -3.75], rejected, 1.75, 0.25);
    }
  }
});

test('arrival thresholds, zero distance and signed coordinates remain exact', () => {
  for (const distance of [0, 0.119999, 0.12, 0.120001, 0.139999, 0.14, 0.140001, 1]) {
    for (const dt of [0, 0.016, 0.25]) compare(animal({x: 0, y: -0}), [distance, 0], 0, 1, dt);
  }
  const near = compare(animal(), [10.5, 12.5]);
  assert.equal(near.arrived, true);
  assert.equal(near.calls.length, 0);
  const blocked = compare(animal(), [20.5, 22.5], 7);
  assert.equal(blocked.after.targetX, null);
  assert.equal(blocked.after.targetY, null);
  assert.equal(blocked.after.entity.x, 10.5);
  assert.equal(blocked.after.entity.y, 12.5);
});

test('movement observes current coordinates and real obstacle changes on each call', () => {
  const world = {width: 32, height: 32, getTile: () => 0, hasSidewalk: () => false};
  const cities = [0, 1].map(() => ({world, occupied: new Set(), development: {plots: []}}));
  const contexts = cities.map(city => new CityFauna(city));
  const subjects = [animal(), animal()];
  for (let i = 0; i < 60; i++) {
    for (const city of cities) {
      city.occupied.clear();
      if (i % 3 === 0) city.occupied.add('10,12');
      city.development.plots = i % 4 === 0 ? [{x: 10, y: 12, width: 2, depth: 2}] : [];
    }
    if (i === 30) for (const subject of subjects) { subject.x = 15; subject.y = 15; }
    const expected = originalMove.call(contexts[0], subjects[0], 20.5, 22.5);
    assert.equal(contexts[1].moveTowards(subjects[1], 20.5, 22.5), expected);
    assert.deepEqual(subjects[1], subjects[0]);
  }
});
