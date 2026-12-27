import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BIOMES, HAZARDS } from '../src/config/biomes.js';
import { LEVELS } from '../src/config/levels.js';
import { VEHICLES } from '../src/config/vehicles.js';
import { createRng } from '../src/core/math.js';
import { createCourse } from '../src/game/course.js';
import { models } from '../src/models/index.js';
import { createRoute } from '../src/world/route.js';

test('there are ten maps with unique ids, and later maps pay more', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, 10);
  LEVELS.slice(1).forEach((level, i) => assert.ok(level.pay > LEVELS[i].pay, level.id));
});

test('every hazard has a size and a model', () => {
  for (const biome of Object.values(BIOMES)) {
    for (const kind of [...(biome.traffic ?? []), ...biome.hazards]) {
      assert.ok(HAZARDS[kind], kind);
      assert.ok(models[kind], kind);
    }
  }
});

test('models contain only finite numbers', () => {
  for (const [name, { geometry }] of Object.entries(models)) {
    const { array } = geometry.attributes.position;
    assert.ok(array.length > 0 && array.every(Number.isFinite), name);
  }
});

test('later vehicles cost more and the first is free', () => {
  assert.equal(VEHICLES[0].price, 0);
  VEHICLES.slice(1).forEach((v, i) => assert.ok(v.price > VEHICLES[i].price));
});

for (const level of LEVELS) {
  test(`${level.id}: the road is smooth, climbs and stays on the ground`, () => {
    const route = createRoute(level);
    assert.ok(
      route.altitude(0) === level.altitude[0] &&
        Math.abs(route.altitude(route.length) - level.altitude[1]) < 1,
    );
    for (let s = 0; s < route.length; s += 10) {
      assert.ok(Math.abs(route.pitch(s)) < 0.45, `steep at ${s}`);
      assert.ok(Math.abs(route.yaw(s)) < 0.75, `sharp at ${s}`);
      for (const u of [-6, 0, 6]) assert.ok(route.ground(s, u) < route.y(s), `land covers the road at ${s}`);
    }
    for (const gap of route.gaps) assert.ok(gap.b < route.length - 100);
  });

  test(`${level.id}: courses start clear, end clear and hold no hazards on bridges`, () => {
    const route = createRoute(level);
    for (let seed = 1; seed < 6; seed++) {
      const items = createCourse(route, createRng(seed));
      const hazards = items.filter((i) => !i.pickup);
      assert.ok(hazards.length > 15 && items.some((i) => i.kind === 'tea'));
      for (const h of hazards) {
        assert.ok(h.s > 100 && h.s < route.length - 20);
        assert.ok(!route.gapNear(h.s), `${h.kind} on a bridge`);
      }
    }
  });
}
