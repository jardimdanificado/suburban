import test from 'node:test';
import assert from 'node:assert/strict';
import {CitySimulation} from '../js/city_simulation.js';
import {CityStateGraph} from '../js/city_state.js';
import {TILE_FLOOR,TILE_WATER} from '../js/world_gen.js';

function fixture() {
  return Object.assign(Object.create(CitySimulation.prototype), {
    world: {width: 8, height: 6},
    occupied: new Set(['1,1', '-1,0', '8,0', '0,6']),
    nature: {plants: new Map([
      [1, {x: 2, y: 2, entity: {destroyed: false, properties: {tree: true}}}],
      [2, {x: 3, y: 2, entity: {destroyed: true, properties: {tree: true}}}],
      [3, {x: 4, y: 2, entity: {destroyed: false, properties: {tree: false}}}],
    ])},
    furniture: {benches: [{x: 5.8, y: 2.1}]},
  });
}

test('blocked grid retains occupied cells, living trees and floored bench positions', () => {
  const city = fixture(), grid = city._ensureBlockedGrid();
  assert.equal(grid.length, 48);
  const blocked = [...grid].flatMap((value, index) => value ? [index] : []);
  assert.deepEqual(blocked, [9, 18, 21]);
  for (let i = 0; i < 100; i++) assert.equal(city._ensureBlockedGrid(), grid);
});

test('a sampled walking tile still checks current obstacles without rereading terrain', () => {
  const city=fixture();
  let reads=0;
  city.world.getTile=()=>{reads++;return TILE_FLOOR;};
  assert.equal(city.walkable(3,1),true);
  assert.equal(city.walkable(3,1,TILE_FLOOR),true);
  assert.equal(city.walkable(3,1,TILE_WATER),false);
  city.occupied.add('3,1');
  assert.equal(city.walkable(3,1,TILE_FLOOR),false);
  assert.equal(city.walkable(-1,1,TILE_FLOOR),false);
  assert.equal(reads,1);
});

test('each collision-cache input invalidates the grid independently', () => {
  for (const change of [
    city => city.world.width++,
    city => city.world.height++,
    city => { city.obstacleRevision = 1; },
    city => city.occupied.add('6,1'),
    city => city.occupied.delete('1,1'),
    city => city.nature.plants.set(4, {x: 6, y: 3, entity: {destroyed: false, properties: {tree: true}}}),
    city => city.nature.plants.delete(1),
    city => city.furniture.benches.push({x: 6, y: 4}),
    city => city.furniture.benches.pop(),
  ]) {
    const city = fixture(), previous = city._ensureBlockedGrid();
    change(city);
    const current = city._ensureBlockedGrid();
    assert.notEqual(current, previous);
    assert.equal(current.length, city.world.width * city.world.height);
    assert.equal(city._ensureBlockedGrid(), current);
  }
});

test('obstacle revisions refresh same-size occupied, tree and bench changes', () => {
  const city = fixture();
  city._ensureBlockedGrid();
  city.occupied.delete('1,1'); city.occupied.add('3,1');
  city.nature.plants.get(1).entity.destroyed = true;
  city.furniture.benches[0].x = 6.8;
  city.obstacleRevision = 1;
  const grid = city._ensureBlockedGrid();
  assert.equal(grid[9], 0);
  assert.equal(grid[11], 1);
  assert.equal(grid[18], 0);
  assert.equal(grid[21], 0);
  assert.equal(grid[22], 1);
});

test('missing optional systems and a discarded grid rebuild safely', () => {
  const city = fixture();
  delete city.nature; delete city.furniture;
  const grid = city._ensureBlockedGrid();
  assert.equal(grid[9], 1);
  assert.equal(grid[18], 0);
  city._pathBlockedGrid = null;
  const rebuilt = city._ensureBlockedGrid();
  assert.notEqual(rebuilt, grid);
  assert.deepEqual(rebuilt, grid);
  city._pathBlockedRevision = 'legacy-revision';
  assert.notEqual(city._ensureBlockedGrid(), rebuilt);
});

test('collision grids and their revision metadata stay out of worker snapshots', () => {
  const city = fixture(), grid = city._ensureBlockedGrid();
  const source = new CityStateGraph(), mirror = new CityStateGraph();
  const copy = mirror.apply(structuredClone(source.encode({city}))).city;
  assert.equal(Object.hasOwn(copy, '_pathBlockedGrid'), false);
  assert.equal(Object.hasOwn(copy, '_pathBlockedRevision'), false);
  assert.deepEqual(copy._ensureBlockedGrid(), grid);
});
