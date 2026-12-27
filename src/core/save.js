import { VEHICLES } from '../config/vehicles.js';
import { UPGRADES, UPGRADE_LEVELS } from '../config/upgrades.js';
import { levelAt } from '../config/endless.js';
import { LEVELS } from '../config/levels.js';
import { BADGES } from '../config/badges.js';

const KEY = 'momo-express-save';

export const createSave = () => ({
  version: 1,
  money: 0,
  vehicle: 'scooter',
  vehicles: ['scooter'],
  upgrades: {},
  paint: {},
  paints: [],
  levels: {},
  badges: [],
  totals: { deliveries: 0, cold: 0, coins: 0, jumps: 0, shooed: 0 },
  settings: { sound: true, music: true, quality: 'auto', autoGas: null },
});

const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
const colour = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

/** Read whatever is stored into a valid save; anything damaged falls back to a default. */
export function parseSave(text) {
  const save = createSave();
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return save;
  }
  if (!raw || typeof raw !== 'object') return save;
  save.money = count(raw.money);
  for (const v of VEHICLES)
    if (raw.vehicles?.includes?.(v.id) && !save.vehicles.includes(v.id)) save.vehicles.push(v.id);
  if (save.vehicles.includes(raw.vehicle)) save.vehicle = raw.vehicle;
  for (const u of UPGRADES) save.upgrades[u.id] = Math.min(UPGRADE_LEVELS, count(raw.upgrades?.[u.id]));
  for (const v of VEHICLES) if (colour(raw.paint?.[v.id])) save.paint[v.id] = raw.paint[v.id];
  if (Array.isArray(raw.paints)) save.paints = raw.paints.filter(colour);
  // Levels open in order, so generated ones are read until the first that was never delivered.
  for (let i = 0; ; i++) {
    const { id } = levelAt(i);
    const stars = count(raw.levels?.[id]?.stars) & 7;
    if (stars) save.levels[id] = { stars, best: count(raw.levels[id].best) };
    else if (i >= LEVELS.length) break;
  }
  if (Array.isArray(raw.badges))
    save.badges = BADGES.map((b) => b.id).filter((id) => raw.badges.includes(id));
  for (const key in save.totals) save.totals[key] = count(raw.totals?.[key]);
  for (const key in save.settings)
    if (typeof raw.settings?.[key] === typeof save.settings[key]) save.settings[key] = raw.settings[key];
  if (typeof raw.settings?.autoGas === 'boolean') save.settings.autoGas = raw.settings.autoGas;
  return save;
}

export function loadSave() {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return createSave();
  }
}
export function storeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private browsing or a full disk: the game still works, it just forgets.
  }
}
