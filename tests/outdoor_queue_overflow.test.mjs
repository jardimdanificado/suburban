import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers/city.mjs';
import { queueService } from '../js/city_service_queue.js';

test('an outdoor service queue keeps overflow citizens on distinct reachable tiles', () => {
  const city = setup({ starter: true, population: 128 });
  const b = city.buildings.find(building => building.door);
  assert(b);
  b.constructionKind = 'open-air';
  b.serviceQueue = [];
  b.nextServiceTicket = 0;
  if (city.furniture) city.furniture.benches = [];

  const people = city.citizens.slice(0, 128);
  for (const c of people) {
    c.indoorLocation = null;
    c.path = [];
    c.task = 'supplies';
    c.targetId = b.id;
    c.entity.x = b.door.x;
    c.entity.y = b.door.y;
    assert.equal(queueService(city, c, b, 'supplies', 'dining', false), false);
  }

  const goals = people.map(c => c.path.at(-1) || { x: c.entity.x, y: c.entity.y });
  const keys = new Set(goals.map(goal => `${goal.x.toFixed(3)},${goal.y.toFixed(3)}`));
  assert.equal(keys.size, people.length, 'overflow must not collapse onto the last queue tile');
  assert.equal(new Set(b.serviceQueue.map(ticket => ticket.slot)).size, people.length);
});

test('outdoor tenants sharing an entrance receive different places in the shared line', () => {
  const city = setup({ starter: true, population: 24 });
  const entrance = city.buildings.find(building => building.door);
  assert(entrance);
  entrance.constructionKind = 'open-air';
  entrance.serviceQueue = [];
  entrance.nextServiceTicket = 0;
  if (city.furniture) city.furniture.benches = [];
  const tenant = { ...entrance, id: entrance.id + 100000, officeTenantOf: entrance.id };
  const [first, second] = city.citizens;

  for (const [person, building] of [[first, entrance], [second, tenant]]) {
    person.indoorLocation = null;
    person.path = [];
    person.task = 'supplies';
    person.targetId = building.id;
    person.entity.x = entrance.door.x;
    person.entity.y = entrance.door.y;
    queueService(city, person, building, 'supplies', 'dining', false);
  }

  assert.equal(entrance.serviceQueue[0].slot, 0);
  assert.equal(entrance.serviceQueue[1].slot, 1);
  assert.notDeepEqual(first.path.at(-1), second.path.at(-1));
});
