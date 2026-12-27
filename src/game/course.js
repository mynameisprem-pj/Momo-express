import { START_DISTANCE } from '../config/constants.js';
import { sin } from '../core/math.js';

const LANES = [-4.4, -0.2, 4.4];
const WALKERS = new Set(['yak', 'trekker', 'climber', 'porter', 'goat', 'horse', 'deer', 'elephant']);

/** Lay out hazards, pickups, ramps and coins for one ride. */
export function createCourse(route, rng) {
  const { level, length } = route;
  const items = [];
  const add = (kind, s, u, extra = {}) => {
    items.push({ kind, s, u, vs: 0, vu: 0, lift: 0, phase: rng.range(0, 6), ...extra });
  };
  const coins = (s, u, count = 5, arc = false) => {
    const sway = rng.range(-1, 1);
    for (let i = 0; i < count; i++) {
      const lift = arc ? sin(((i + 1) / (count + 1)) * Math.PI) * 2.2 : 0;
      add('coin', s + i * 3.4, u + (arc ? 0 : sin(i * 0.7) * sway), { pickup: true, lift });
    }
  };
  const nearGap = (s) => [-10, 0, 10, 30].some((d) => route.gapNear(s + d));

  let row = 0;
  let sinceRamp = 0;
  for (let s = START_DISTANCE + 100; s < length - 70; row++) {
    const { biome, config } = route.segmentAt(s);
    const progress = s / length;
    const double = rng.chance(0.14 + progress * 0.22);
    const lanes = [...LANES].sort(() => rng.next() - 0.5);
    let free = lanes[2];

    if (nearGap(s)) {
      coins(s, rng.range(-3, 3), 6);
    } else if (++sinceRamp > 7 && row > 5 && s < length - 200) {
      // Set piece: a ramp, coins in the air and something to fly over.
      sinceRamp = 0;
      const u = rng.pick([-2.8, 0, 2.8]);
      add('ramp', s, u, { pickup: true });
      coins(s + 5, u, 7, true);
      const low =
        { city: 'cow', jungle: 'deer', lake: 'cow', terrace: 'buffalo', desert: 'goat' }[biome] ?? 'boulder';
      add(low, s + 17, u + rng.range(-0.5, 0.5));
      s += 22;
    } else if (config.traffic && rng.chance(0.66)) {
      add(rng.pick(config.traffic), s, 2.8, { vs: -rng.range(8, 12) });
      if (double) add(rng.pick(config.traffic), s + rng.range(10, 16), -2.8, { vs: rng.range(11, 15) });
      free = double ? 0 : -2.8;
    } else {
      const spots = config.traffic ? [rng.pick([-5, 0, 5])] : [lanes[0] + rng.range(-0.7, 0.7)];
      if (double) spots.push(config.traffic ? (spots[0] > 1 ? -5 : 5) : lanes[1] + rng.range(-0.7, 0.7));
      for (const u of spots) {
        const kind = rng.pick(config.hazards);
        const motion =
          kind === 'snowball'
            ? { vs: -rng.range(11, 17) }
            : WALKERS.has(kind)
              ? { vs: rng.range(-1, 2), vu: rng.range(-0.8, 0.8) }
              : {};
        add(kind, s + rng.range(0, 3), u, motion);
      }
      free = LANES.find((lane) => spots.every((u) => Math.abs(u - lane) > 2.6)) ?? 0;
    }

    if (row % 7 === 4) add('tea', s + level.density * 0.45, rng.range(-4.5, 4.5), { pickup: true });
    else if (row % 13 === 8) add('chilli', s + level.density * 0.45, rng.range(-4.5, 4.5), { pickup: true });
    else if (row % 17 === 11) add('shield', s + level.density * 0.45, rng.range(-4.5, 4.5), { pickup: true });
    else if (row % 19 === 6) add('magnet', s + level.density * 0.45, rng.range(-4.5, 4.5), { pickup: true });
    else if (row % 2 === 0) coins(s + level.density * 0.3, free, 5);

    s += rng.range(0.85, 1.15) * level.density * (1.08 - progress * 0.16);
  }
  return items.sort((a, b) => a.s - b.s);
}
