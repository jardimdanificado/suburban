import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers/city.mjs';
import { queueService } from '../js/city_service_queue.js';

test('outdoor queue forms a single-file line instead of piling everyone on the door tile', () => {
  const city = setup({ starter: true, population: 24 });
  const b = city.buildings.find((building) => building.door);
  assert(b);
  b.constructionKind = 'open-air';
  b.serviceQueue = [];
  if (city.furniture) city.furniture.benches = [];

  const people = city.citizens.slice(0, 6);
  for (const c of people) {
    c.indoorLocation = null;
    c.path = [];
    c.task = 'supplies';
    c.targetId = b.id;
    c.entity.x = b.door.x;
    c.entity.y = b.door.y;
    assert.equal(queueService(city, c, b, 'supplies', 'dining', false), false);
  }

  const goals = people.map((c) => (c.path.length ? c.path.at(-1) : { x: c.entity.x, y: c.entity.y }));
  for (let i = 1; i < goals.length; i++) {
    const distFromPrev = Math.hypot(goals[i].x - goals[i - 1].x, goals[i].y - goals[i - 1].y);
    assert(distFromPrev >= 0.35 && distFromPrev <= 0.65, `expected single-file spacing, got ${distFromPrev}`);
  }
  assert.deepEqual(b.serviceQueue.map((q) => q.slot), [0, 1, 2, 3, 4, 5]);

  // Serve the first citizen and verify followers advance once they finish their current step
  assert.equal(queueService(city, people[0], b, 'supplies', 'dining', true), true);
  people[1].path = [];
  assert.equal(queueService(city, people[1], b, 'supplies', 'dining', false), false);
  assert.equal(b.serviceQueue.find((q) => q.citizenId === people[1].id).slot, 0);
});

test('a farm employee reaches the outdoor bathroom without returning to the service entrance', () => {
  const city = setup({ population: 24 });
  const farm = city.economy.businesses.find((building) => building.type === 'farm');
  const person = city.citizens.find((citizen) => city.society.isAdult(citizen) && !city.politics.officeHolder(citizen) && !citizen.businessIds.length);
  assert(farm && person);
  const facility = [...city.sanitation.facilities.values()].find((entry) => entry.buildingId === farm.id);
  const room = city.units.get(facility?.unitId);
  assert(room);
  const destination = { x: farm.entity.x + room.x + .5, y: farm.entity.y + room.y + .5 };
  assert(Math.hypot(destination.x - farm.door.x, destination.y - farm.door.y) > 3);

  city.economy.leaveJob(person);
  person.jobId = farm.id;
  farm.workers.push(person.id);
  Object.assign(person, { task: 'toilet', targetId: farm.id, toiletTargetId: facility.id, path: [], indoorLocation: null, conversation: null, deliveryId: null, cleaningJobId: null, informalJobId: null, workMeal: null, mobilityTrip: null, ridingVehicleId: null });
  for (const key in person.needs) person.needs[key] = 95;
  person.needs.toilet = 5;
  person.entity.x = farm.door.x;
  person.entity.y = farm.door.y;
  const start = city.minute, uses = facility.uses;

  while (city.minute < start + 120 && facility.uses === uses) city.update(.125);

  assert.equal(facility.uses, uses + 1, 'admission must survive the walk from the entrance to the bathroom');
  assert(Math.hypot(person.entity.x - destination.x, person.entity.y - destination.y) < .15, 'service begins at the bathroom cell');
  assert(person.needs.toilet > 5);
});
