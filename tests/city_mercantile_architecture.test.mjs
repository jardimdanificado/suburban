import test from 'node:test';
import assert from 'node:assert/strict';
import {mercantilePlanFor, mercantilePlanIdFor} from '../js/city_mercantile_architecture.js';
import {architecturePlanFor, architecturePlanIdFor} from '../js/city_architecture_plans.js';

function building(extra = {}) {
  return {width: 6, depth: 5, floors: 3, rotation: 0,
    entity: {x: 10, y: 12}, door: {x: 13.5, y: 17.5}, type: 'residential', ...extra};
}

test('mercantile sobrado separates shopfront, stock and stair from upper program', () => {
  const plan = mercantilePlanFor(building());
  assert.equal(plan.kind, 'mercantile_sobrado');
  assert.equal(plan.storefront.length, 5);
  assert(plan.shopWindows.length >= 3);
  assert(plan.stock.length > plan.storefront.length);
  assert.notDeepEqual(plan.stairCell, plan.entranceCell);
  assert(plan.storefront.every(front => plan.cellsForFloor(0).some(cell => cell.x === front.x && cell.y === front.y && cell.kind === 'service')));
  assert(plan.circulationForFloor(1).some(cell => cell.kind === 'stair'));
  assert.deepEqual(plan.roofSections, [{x: 0, y: 0, width: 6, depth: 5, kind: 'gable', axis: 'x'}]);
});

test('mercantile plan rotates the street program with the actual entrance', () => {
  const rotated = mercantilePlanFor(building({rotation: 1, door: {x: 16.5, y: 14.5}}));
  assert.equal(rotated.entrySide, 'front');
  assert(rotated.storefront.every(({x, y}) => y === 4));
  assert(rotated.circulationForFloor(0).some(cell => cell.kind === 'stair'));
});

test('style IDs opt into the save-safe mercantile plan only for mercantile buildings', () => {
  const style = 'portuguese_colonial_mercantil_cal';
  assert.equal(mercantilePlanIdFor(style), 'mercantile_sobrado');
  assert.equal(architecturePlanIdFor(style, 'bank'), 'mercantile_sobrado');
  assert.equal(architecturePlanIdFor(style, 'residential'), 'mercantile_sobrado');
  assert.equal(architecturePlanIdFor(style, 'market'), 'market_hall');
  const b = building({architecturePlan: 'mercantile_sobrado'});
  assert.equal(architecturePlanFor(b).kind, 'mercantile_sobrado');
});

