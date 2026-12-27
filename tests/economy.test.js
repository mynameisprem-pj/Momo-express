import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelAt } from '../src/config/endless.js';
import { LEVELS } from '../src/config/levels.js';
import { UPGRADE_LEVELS, UPGRADES, rideStats, upgradeCost } from '../src/config/upgrades.js';
import { VEHICLES } from '../src/config/vehicles.js';
import { createSave, parseSave } from '../src/core/save.js';
import {
  buyUpgrade,
  buyVehicle,
  countStars,
  levelLock,
  paintVehicle,
  settle,
  starBits,
  totalStars,
} from '../src/game/economy.js';

const ride = (extra = {}) => ({
  won: true,
  reason: 'won',
  momos: 10,
  temperature: 70,
  crashes: 0,
  nearMisses: 0,
  jumps: 0,
  shooed: 0,
  bonus: 0,
  time: 60,
  teas: 1,
  coins: 20,
  coinMoney: 100,
  distance: 1700,
  progress: 1,
  ...extra,
});

test('stars reward delivery, momos and heat separately', () => {
  assert.equal(countStars(starBits(ride())), 3);
  assert.equal(countStars(starBits(ride({ momos: 7 }))), 2);
  assert.equal(countStars(starBits(ride({ momos: 7, temperature: 50 }))), 1);
  assert.equal(starBits(ride({ won: false })), 0);
});

test('stars won on different rides add up and are only paid once', () => {
  const save = createSave();
  const [level] = LEVELS;
  settle(save, level, ride({ momos: 5 }));
  const second = settle(save, level, ride({ temperature: 50 }));
  assert.equal(second.newStars, 1);
  assert.equal(totalStars(save), 3);
  assert.equal(settle(save, level, ride()).newStars, 0);
});

test('a lost ride still pays for coins but opens nothing', () => {
  const save = createSave();
  const pay = settle(save, LEVELS[0], ride({ won: false, reason: 'cold', temperature: 39 }));
  assert.equal(pay.total, 100);
  assert.ok(levelLock(save, 1));
  assert.deepEqual(
    pay.badges.map((b) => b.id),
    ['cold'],
  );
});

test('maps open one after another, and Everest also needs stars', () => {
  const save = createSave();
  assert.equal(levelLock(save, 0), null);
  for (const level of LEVELS.slice(0, 9)) save.levels[level.id] = { stars: 1, best: 0 };
  assert.match(levelLock(save, 9), /6 more stars/);
  for (const level of LEVELS.slice(0, 6)) save.levels[level.id].stars = 3;
  assert.equal(levelLock(save, 9), null);
});

test('Everest opens level 11, and every delivery after that opens another', () => {
  const save = createSave();
  for (const level of LEVELS) save.levels[level.id] = { stars: 1, best: 0 };
  assert.equal(levelLock(save, 10), null);
  for (let index = 10; index < 60; index++) {
    assert.ok(levelLock(save, index + 1));
    settle(save, levelAt(index), ride());
    assert.equal(levelLock(save, index + 1), null);
  }
  const loaded = parseSave(JSON.stringify(save));
  assert.deepEqual([loaded.levels, loaded.money], [save.levels, save.money]);
  assert.ok(save.badges.includes('level-50') && !save.badges.includes('stars'));
});

test('buying needs enough money and never goes negative', () => {
  const save = createSave();
  save.money = 2499;
  assert.equal(buyVehicle(save, 'trail'), false);
  save.money = 2500;
  assert.equal(buyVehicle(save, 'trail'), true);
  assert.equal(buyVehicle(save, 'trail'), false);
  assert.deepEqual([save.money, save.vehicle], [0, 'trail']);
  assert.equal(paintVehicle(save, 'trail', '#ff7a1a'), false);
  save.money = 400;
  assert.ok(paintVehicle(save, 'trail', '#ff7a1a') && paintVehicle(save, 'scooter', '#ff7a1a'));
  assert.equal(save.money, 0);
});

test('upgrades stop at the top level and always help', () => {
  const save = createSave();
  save.money = 1e6;
  for (const { id } of UPGRADES) while (buyUpgrade(save, id));
  for (const u of UPGRADES)
    assert.deepEqual([save.upgrades[u.id], upgradeCost(u, UPGRADE_LEVELS)], [UPGRADE_LEVELS, null]);
  const [plain, full] = [rideStats(VEHICLES[0]), rideStats(VEHICLES[0], save.upgrades)];
  assert.ok(full.speed > plain.speed && full.warmth < plain.warmth && full.armour > plain.armour);
});

test('damaged or edited saves load safely', () => {
  for (const text of [null, '', '{', '5', 'null', '{"money":"x","vehicles":3,"levels":[],"badges":{}}'])
    assert.deepEqual(parseSave(text).vehicles, ['scooter']);
  const save = parseSave(
    '{"money":-5,"vehicle":"rocket","upgrades":{"engine":99},"paint":{"scooter":"red;<b>"},"badges":["nope","first"]}',
  );
  assert.deepEqual(
    [save.money, save.vehicle, save.upgrades.engine, save.paint.scooter, save.badges],
    [0, 'scooter', 5, undefined, ['first']],
  );
  const good = { ...createSave(), money: 900, vehicles: ['scooter', 'yak'], vehicle: 'yak' };
  assert.equal(parseSave(JSON.stringify(good)).vehicle, 'yak');
});
