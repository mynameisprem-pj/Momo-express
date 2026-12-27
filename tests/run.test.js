import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from '../src/config/levels.js';
import { rideStats } from '../src/config/upgrades.js';
import { VEHICLES, vehicleById } from '../src/config/vehicles.js';
import { createRng } from '../src/core/math.js';
import { Run } from '../src/game/run.js';
import { createRoute } from '../src/world/route.js';
import { ride } from './bot.js';

const scooter = rideStats(VEHICLES[0]);
const start = (extra = {}) => {
  const events = [];
  const run = new Run({
    route: createRoute(LEVELS[1]),
    stats: { ...scooter, ...extra },
    rng: createRng(3),
    emit: (type) => events.push(type),
  });
  run.items = [];
  return { run, events };
};
const place = (run, kind, extra = {}) =>
  run.items.push({ kind, s: run.s + 2, u: run.u, vs: 0, vu: 0, lift: 0, phase: 0, ...extra });
const go = (run, frames, controls = { gas: true }) => {
  for (let i = 0; i < frames; i++) run.update(1 / 60, controls);
};

test('waiting too long lets the momos go cold', () => {
  const result = ride(LEVELS[0], scooter, { idle: true });
  assert.deepEqual([result.won, result.reason], [false, 'cold']);
});

test('steering, speeding up and braking work', () => {
  const { run } = start();
  go(run, 120);
  assert.ok(run.speed > 20);
  const { u } = run;
  go(run, 30, { gas: true, right: 1 });
  assert.ok(run.u > u + 1);
  go(run, 120, { brake: true });
  assert.equal(run.speed, 0);
});

test('a crash costs one momo, unless the scarf or lid takes it', () => {
  const plain = start();
  place(plain.run, 'cow');
  go(plain.run, 90);
  assert.equal(plain.run.momos, 9);
  assert.ok(plain.events.includes('crash'));
  const scarf = start();
  scarf.run.shield = true;
  place(scarf.run, 'cow');
  go(scarf.run, 90);
  assert.deepEqual([scarf.run.momos, scarf.run.shield], [10, false]);
  const lid = start({ armour: 1 });
  place(lid.run, 'cow');
  go(lid.run, 90);
  assert.deepEqual([lid.run.momos, lid.run.armour], [10, 0]);
});

test('losing every momo ends the ride', () => {
  const { run } = start();
  run.momos = 1;
  place(run, 'cow');
  go(run, 90);
  assert.deepEqual([run.status, run.reason], ['lost', 'empty']);
});

test('tea warms the momos and the horn moves animals', () => {
  const { run } = start();
  run.temperature = 60;
  place(run, 'tea', { pickup: true });
  go(run, 60);
  assert.ok(run.temperature > 64);
  place(run, 'cow', { s: run.s + 40 });
  run.update(1 / 60, { horn: true });
  assert.equal(run.shooed, 1);
  assert.ok(run.items.at(-1).fleeing);
});

test('a ramp carries the rider over a cow', () => {
  const { run } = start();
  run.speed = 34;
  place(run, 'ramp', { pickup: true, s: run.s + 4 });
  place(run, 'cow', { s: run.s + 21 });
  go(run, 60);
  assert.deepEqual([run.jumps, run.momos], [1, 10]);
});

for (const index of [0, 1, 2, 3]) {
  test(`${LEVELS[index].id}: a steady rider can deliver on the first scooter`, () => {
    const won = [1, 2, 3].filter((seed) => ride(LEVELS[index], scooter, { seed }).won).length;
    assert.ok(won >= 2, `${won} of 3`);
  });
}
for (const index of [5, 8, 9]) {
  test(`${LEVELS[index].id}: a better vehicle with upgrades gets there`, () => {
    const kit = rideStats(vehicleById('snow'), { engine: 3, tyres: 3, hotbox: 3, lid: 3 });
    assert.ok(ride(LEVELS[index], kit, { seed: 2 }).won);
  });
}
