import { COLD_TEMPERATURE, MOMOS_PER_BOX, STAR_GOALS } from '../config/constants.js';
import { levelAt } from '../config/endless.js';
import { VEHICLES, PAINT_PRICE, vehicleById } from '../config/vehicles.js';
import { UPGRADES, upgradeCost } from '../config/upgrades.js';
import { BADGES } from '../config/badges.js';

export const STAR_BONUS = 150;
/** Stars are stored as bits, so different stars can be won on different rides. */
export const starBits = (run) =>
  run.won
    ? 1 |
      (run.momos >= STAR_GOALS.momos ? 2 : 0) |
      (Math.round(run.temperature) >= STAR_GOALS.temperature ? 4 : 0)
    : 0;
export const countStars = (bits = 0) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const totalStars = (save) =>
  Object.values(save.levels).reduce((n, { stars }) => n + countStars(stars), 0);

/** null when open, otherwise the reason it is still closed. */
export function levelLock(save, index) {
  const level = levelAt(index);
  const previous = index > 0 && levelAt(index - 1);
  if (previous && !save.levels[previous.id]?.stars) return `Deliver level ${index}, ${previous.place}, first`;
  const missing = (level.starsNeeded ?? 0) - totalStars(save);
  return missing > 0 ? `Win ${missing} more star${missing > 1 ? 's' : ''}` : null;
}

const round5 = (n) => Math.round(n / 5) * 5;

/** Pay for a finished ride. Returns the lines shown on the results screen. */
export function settle(save, level, run) {
  const before = save.levels[level.id] ?? { stars: 0, best: 0 };
  const bits = starBits(run);
  const newStars = countStars(bits & ~before.stars);
  const lines = [];
  if (run.won) {
    lines.push(['Delivery', round5(level.pay * (0.4 + (0.6 * run.momos) / MOMOS_PER_BOX))]);
    lines.push(['Heat tip', round5((level.pay * Math.max(0, run.temperature - COLD_TEMPERATURE)) / 100)]);
  }
  lines.push(['Coins', run.coinMoney], ['Near misses', run.bonus]);
  if (newStars) lines.push([`New star${newStars > 1 ? 's' : ''}`, newStars * STAR_BONUS]);
  const total = lines.reduce((sum, [, amount]) => sum + amount, 0);

  save.money += total;
  save.totals.coins += run.coins;
  save.totals.jumps += run.jumps;
  save.totals.shooed += run.shooed;
  if (run.won) save.totals.deliveries++;
  if (run.reason === 'cold') save.totals.cold++;
  const best = run.won && total > before.best;
  save.levels[level.id] = {
    stars: before.stars | bits,
    best: run.won ? Math.max(before.best, total) : before.best,
  };
  if (!save.levels[level.id].stars) delete save.levels[level.id];
  return {
    bits,
    newStars,
    lines: lines.filter(([, amount]) => amount > 0),
    total,
    best,
    badges: awardBadges(save, run),
  };
}

export function awardBadges(save, run = null) {
  const won = BADGES.filter((badge) => !save.badges.includes(badge.id) && badge.test(save, run));
  for (const badge of won) {
    save.badges.push(badge.id);
    save.money += badge.reward;
  }
  return won;
}

const spend = (save, price) => {
  if (save.money < price) return false;
  save.money -= price;
  return true;
};

export function buyVehicle(save, id) {
  const vehicle = VEHICLES.find((v) => v.id === id);
  if (!vehicle || save.vehicles.includes(id) || !spend(save, vehicle.price)) return false;
  save.vehicles.push(id);
  save.vehicle = id;
  return true;
}
export function buyUpgrade(save, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  const price = upgrade && upgradeCost(upgrade, save.upgrades[id] ?? 0);
  if (!price || !spend(save, price)) return false;
  save.upgrades[id] = (save.upgrades[id] ?? 0) + 1;
  return true;
}
/** Paint is bought once and then free to use on any vehicle. */
export function paintVehicle(save, id, colour) {
  const free = save.paints.includes(colour) || vehicleById(id).paint === colour;
  if (!free) {
    if (!spend(save, PAINT_PRICE)) return false;
    save.paints.push(colour);
  }
  save.paint[id] = colour;
  return true;
}
