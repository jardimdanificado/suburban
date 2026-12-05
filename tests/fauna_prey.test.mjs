import test from 'node:test';
import assert from 'node:assert/strict';
import {CityFauna} from '../js/city_fauna.js';

function fixture() {
  const fauna = new CityFauna({world: {width: 128, height: 128, revision: 1}});
  // Six habitat slots leave a breeding reserve of two animals per species.
  fauna.speciesCapacity = () => 6;
  function add(species, x, y = 0, extra = {}) {
    const animal = {id: fauna.animals.size + 1, species, x, y, category: 'wild', entity: {destroyed: false}, ...extra};
    fauna.animals.set(animal.id, animal);
    return animal;
  }
  function group(species, x, y = 0) {
    return [add(species, x, y), add(species, 100, 100), add(species, 110, 110)];
  }
  return {fauna, add, group};
}

test('hunting keeps nearest prey, insertion-order ties and strict sight boundaries', () => {
  const {fauna, group} = fixture(), predator = {species: 'onca', x: 0, y: 0};
  const [first] = group('coelho', 3, 4);
  const [second] = group('veado', -3, -4);
  assert.deepEqual(fauna.findPrey(predator), {animal: first, dist: 5});
  second.x = 0; second.y = 4;
  assert.deepEqual(fauna.findPrey(predator), {animal: second, dist: 4});
  first.x = 14; first.y = 0; second.x = 0; second.y = 14;
  assert.equal(fauna.findPrey(predator), null);
  first.x = 13.999;
  assert.equal(fauna.findPrey(predator).animal, first);
});

test('land, piscivore and aquatic predators keep their diet and size restrictions', () => {
  const {fauna, group} = fixture();
  group('onca', 0.1);
  const [rabbit] = group('coelho', 1);
  const [pacu] = group('pacu', 2);
  const [tilapia] = group('tilapia', 3);
  assert.equal(fauna.findPrey({species: 'onca', x: 0, y: 0}).animal, rabbit);
  assert.equal(fauna.findPrey({species: 'garca', x: 0, y: 0}).animal, pacu);
  assert.equal(fauna.findPrey({species: 'robalo', x: 0, y: 0}).animal, tilapia);
  assert.equal(fauna.findPrey({species: 'tilapia', x: 0, y: 0}), null);
  pacu.x = 10; tilapia.x = 10;
  assert.equal(fauna.findPrey({species: 'garca', x: 0, y: 0}), null);
});

test('breeding reserves observe deaths, destruction and category changes on every search', () => {
  const {fauna, group, add} = fixture(), predator = {species: 'onca', x: 0, y: 0};
  const [near, distant, other] = group('coelho', 1);
  assert.equal(fauna.findPrey(predator).animal, near);
  distant.dead = true;
  assert.equal(fauna.findPrey(predator), null);
  distant.dead = false; distant.entity.destroyed = true;
  assert.equal(fauna.findPrey(predator), null);
  distant.entity.destroyed = false; distant.category = 'tamed';
  assert.equal(fauna.findPrey(predator), null);
  distant.category = 'wild';
  assert.equal(fauna.findPrey(predator).animal, near);
  fauna.animals.delete(other.id);
  assert.equal(fauna.findPrey(predator), null);
  add('coelho', 120, 120);
  assert.equal(fauna.findPrey(predator).animal, near);
  fauna.speciesCapacity = () => 10;
  assert.equal(fauna.findPrey(predator), null);
});

test('protected nearby species do not hide eligible prey farther away', () => {
  const {fauna, group, add} = fixture(), predator = {species: 'onca', x: 0, y: 0};
  add('coelho', 1); add('coelho', 2);
  const [deer] = group('veado', 8);
  assert.equal(fauna.findPrey(predator).animal, deer);
  deer.dead = true;
  assert.equal(fauna.findPrey(predator), null);
});
