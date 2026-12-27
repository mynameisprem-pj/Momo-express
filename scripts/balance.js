// Prints how automatic riders do on every map, or on one: node scripts/balance.js [level number]
import { levelAt } from '../src/config/endless.js';
import { LEVELS } from '../src/config/levels.js';
import { VEHICLES } from '../src/config/vehicles.js';
import { rideStats } from '../src/config/upgrades.js';
import { starBits, countStars, settle } from '../src/game/economy.js';
import { createSave } from '../src/core/save.js';
import { ride } from '../tests/bot.js';

const show = (label, runs) => {
  const mean = (f) => (runs.reduce((n, r) => n + f(r), 0) / runs.length).toFixed(1);
  console.log(
    `  ${label.padEnd(22)} won ${runs.filter((r) => r.won).length}/${runs.length}  temp ${mean((r) => r.temperature)}  momos ${mean((r) => r.momos)}  stars ${mean((r) => countStars(starBits(r)))}  time ${mean((r) => r.time)}s  crashes ${mean((r) => r.crashes)}  near ${mean((r) => r.nearMisses)}  pay ${mean((r) => settle(createSave(), r.level, r).total)}`,
  );
};
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
const only = Number(process.argv[2]);
for (const i of only ? [only - 1] : LEVELS.keys()) {
  const level = levelAt(i);
  console.log(`${i + 1}. ${level.name}`);
  const go = (stats, opts) => seeds.map((seed) => ({ ...ride(level, stats, { seed, ...opts }), level }));
  const step = Math.min(5, Math.floor(i / 2));
  const kit = { engine: step, tyres: step, hotbox: step, lid: step };
  show('idle', go(rideStats(VEHICLES[0]), { idle: true }).slice(0, 1));
  show('scooter, clumsy', go(rideStats(VEHICLES[0]), { look: 32, react: 24 }));
  show('scooter, steady', go(rideStats(VEHICLES[0]), {}));
  show(
    `${VEHICLES[Math.min(5, step + 1)].id} +${step}, clumsy`,
    go(rideStats(VEHICLES[Math.min(5, step + 1)], kit), { look: 32, react: 24 }),
  );
}
