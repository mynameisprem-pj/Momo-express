import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEndless, levelAt } from '../src/config/endless.js';
import { LEVELS } from '../src/config/levels.js';
import { rideStats } from '../src/config/upgrades.js';
import { vehicleById } from '../src/config/vehicles.js';
import { createRng } from '../src/core/math.js';
import { createCourse } from '../src/game/course.js';
import { createRoute } from '../src/world/route.js';
import { ride } from './bot.js';

const SAMPLE = [...Array.from({ length: 120 }, (_, i) => i + 1), 500, 5000, 99999];

test('levels carry on after the ten hand-made maps', () => {
  assert.equal(levelAt(9), LEVELS[9]);
  assert.equal(levelAt(10).id, 'endless-1');
  assert.equal(levelAt(10), levelAt(10));
  assert.deepEqual(createEndless(37), createEndless(37));
});

test('neighbouring levels differ in place or order', () => {
  for (let n = 1; n < 120; n++) {
    const [a, b] = [createEndless(n), createEndless(n + 1)];
    assert.ok(a.name !== b.name, `${n}`);
    assert.ok(a.place !== b.place, `${n}`);
  }
});

test('generated roads are smooth, climb, and have safe bridges and courses', () => {
  for (const n of SAMPLE) {
    const level = createEndless(n);
    const route = createRoute(level);
    let height = -1;
    for (let s = 0; s < route.length; s += 10) {
      assert.ok(Math.abs(route.pitch(s)) < 0.45, `${n}: steep at ${s}`);
      assert.ok(Math.abs(route.yaw(s)) < 0.75, `${n}: sharp at ${s}`);
      for (const u of [-6, 0, 6])
        assert.ok(route.ground(s, u) < route.y(s), `${n}: land covers the road at ${s}`);
      assert.ok(route.altitude(s) >= height, `${n}: goes down at ${s}`);
      height = route.altitude(s);
    }
    for (const gap of route.gaps) {
      assert.ok(gap.b < route.length - 100, `${n}: bridge at the finish`);
      for (const g of route.segments)
        assert.ok(gap.b < g.start || gap.a > g.start + 60, `${n}: bridge at a gate`);
    }
    for (const h of createCourse(route, createRng(n)))
      if (!h.pickup) assert.ok(!route.gapNear(h.s), `${n}: ${h.kind} on a bridge`);
  }
});

test('waiting always goes cold, and a fully upgraded vehicle can always win', () => {
  const full = { engine: 5, tyres: 5, hotbox: 5, lid: 5 };
  for (const n of SAMPLE.filter((x) => x % 9 === 0 || x > 120)) {
    const level = createEndless(n);
    assert.equal(ride(level, rideStats(vehicleById('rocket'), full), { idle: true }).reason, 'cold');
    assert.ok(
      [1, 2, 3].some((seed) => ride(level, rideStats(vehicleById('rocket'), full), { seed }).won),
      `level ${n + 10}`,
    );
  }
});
