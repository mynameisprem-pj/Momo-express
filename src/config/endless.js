import { createRng, mix } from '../core/math.js';
import { LEVELS } from './levels.js';

export const PAGE_SIZE = LEVELS.length;

/** Real places and their heights in metres. A route climbs through them to its customer. */
const PLACES = {
  jungle: [
    ['Koshi Tappu', 80],
    ['Bardiya', 150],
    ['Sauraha', 180],
    ['Meghauli', 200],
  ],
  lake: [
    ['Rupa Lake', 600],
    ['Begnas Lake', 650],
    ['Phewa Lake', 742],
  ],
  terrace: [
    ['Bandipur', 1030],
    ['Gorkha', 1135],
    ['Landruk', 1565],
    ['Dhampus', 1650],
    ['Sikles', 1980],
  ],
  city: [
    ['Patan', 1350],
    ['Bhaktapur', 1400],
    ['Boudha', 1405],
    ['Kirtipur', 1420],
  ],
  desert: [
    ['Marpha', 2670],
    ['Jomsom', 2740],
    ['Kagbeni', 2800],
    ['Tsarang', 3560],
    ['Muktinath', 3710],
  ],
  alpine: [
    ['Phakding', 2610],
    ['Manang', 3540],
    ['Khumjung', 3790],
    ['Thame', 3820],
    ['Tengboche', 3867],
  ],
  glacier: [
    ['Annapurna Base Camp', 4130],
    ['Lobuche', 4940],
    ['Gorak Shep', 5164],
  ],
  ridge: [
    ['Lhotse', 8516],
    ['Makalu', 8485],
    ['Kangchenjunga', 8586],
    ['Cho Oyu', 8188],
    ['Dhaulagiri', 8167],
    ['Manaslu', 8163],
    ['Annapurna', 8091],
    ['Mount Everest', 8849],
  ],
};
const BIOME_ORDER = ['jungle', 'lake', 'terrace', 'city', 'desert', 'alpine', 'glacier'];

/** Where each of the ten stops on a map page ends, matching the painted map. */
const STOPS = [
  'city',
  'jungle',
  'lake',
  'terrace',
  'city',
  'desert',
  'alpine',
  'glacier',
  'glacier',
  'ridge',
];

const CUSTOMERS = {
  low: [
    ['grandma', 'Grandma'],
    ['farmer', 'Farmer'],
    ['dancer', 'Dancer'],
    ['pilot', 'Pilot'],
    ['ranger', 'Ranger'],
  ],
  high: [
    ['sherpa', 'Guide'],
    ['monk', 'Lama'],
    ['climber', 'Climber'],
  ],
};
const NAMES = [
  'Asha',
  'Bishnu',
  'Dawa',
  'Gita',
  'Kiran',
  'Laxmi',
  'Mingma',
  'Nima',
  'Pema',
  'Rajan',
  'Sarita',
  'Sunil',
  'Tara',
  'Yangji',
];
const YETIS = ['The yeti', "The yeti's sister", "The yeti's uncle", 'The hungry yeti', 'The yeti twins'];

/** Every delivery has a special order that changes how it rides. */
const ORDERS = [
  { name: 'Rush order', about: 'The momos cool faster, and the pay is better.', chill: 1.12, pay: 1.3 },
  { name: 'Busy road', about: 'More traffic, more trouble, more money.', density: 0.88, pay: 1.25 },
  { name: 'Long haul', about: 'It is a long way, and worth every rupee.', length: 1.3, pay: 1.35 },
  { name: 'Night shift', about: 'Everyone else is asleep. Lights on.', dark: true, pay: 1.15 },
  { name: 'Storm run', about: 'Wild weather and a wind that pushes you around.', storm: true, pay: 1.3 },
  { name: 'Twisty road', about: 'Bend after bend after bend.', bend: 1.25, pay: 1.15 },
  { name: 'Family feast', about: 'A big party is waiting, and big parties tip well.', pay: 1.2 },
];

const HIGH = new Set(['desert', 'alpine', 'glacier', 'ridge']);
const artFor = (biome, dark) =>
  ({
    city: dark ? 'festival' : 'old-town',
    jungle: 'jungle',
    lake: 'lakeside',
    terrace: 'terrace',
    desert: 'mustang',
    alpine: 'namche',
    glacier: dark ? 'icefall' : 'base-camp',
    ridge: 'summit',
  })[biome];

/** Build generated level `n` (1 is the first after Everest). The same number is the same map for everyone. */
export function createEndless(n) {
  const rng = createRng(n * 7919 + 17);
  const stop = (n - 1) % PAGE_SIZE;
  const page = Math.floor((n - 1) / PAGE_SIZE);
  // Harder with every level, levelling off so a well upgraded vehicle can always make it.
  const hard = 1 - 1 / (1 + n / 50);
  // Neighbouring levels never share an order: walk through the list in steps.
  const order = ORDERS[(n * 3 + page) % ORDERS.length];

  const last = STOPS[stop];
  const target = last === 'ridge' ? PLACES.ridge[page % PLACES.ridge.length] : rng.pick(PLACES[last]);
  const lower = BIOME_ORDER.flatMap((biome) =>
    PLACES[biome].filter((p) => p[1] < target[1] - 40).map(([name, altitude]) => ({ biome, name, altitude })),
  );
  const wanted = last === 'ridge' ? 4 : 1 + (rng.chance(0.65) ? 1 : 0) + (order.length ? 1 : 0);
  const visits = [];
  while (visits.length < wanted && lower.length) {
    const visit = lower.splice(Math.floor(rng.next() * lower.length), 1)[0];
    if (!visits.some((v) => v.biome === visit.biome)) visits.push(visit);
  }
  visits.sort((a, b) => a.altitude - b.altitude);

  const total =
    (last === 'ridge' ? 5200 : 2500 + rng.range(0, 700)) * (order.length ?? 1) * (1 + hard * 0.25);
  const share = total / (visits.length + 1);
  const before = visits.at(-1)?.altitude ?? target[1] * 0.7;
  const segments = [
    ...visits,
    {
      biome: last,
      name: last === 'ridge' ? 'Summit ridge' : target[0],
      altitude: Math.round(mix(before, target[1], 0.6)),
    },
  ].map((segment) => ({
    ...segment,
    length: Math.round((share * rng.range(0.88, 1.12)) / 10) * 10,
    ...(segment.biome === 'alpine' && {
      village: rng.chance(0.6),
      cold: last === 'glacier' || last === 'ridge',
    }),
    ...(segment.biome === 'glacier' && { camp: rng.chance(0.6) }),
  }));

  const bridges = [];
  const landmarks = [];
  let start = 0;
  for (const { biome, length } of segments) {
    if (['jungle', 'terrace', 'desert', 'alpine'].includes(biome) && rng.chance(0.7)) {
      const depth = { jungle: 16, terrace: 45, desert: 60, alpine: 75 }[biome];
      bridges.push({
        at: Math.round(start + length * rng.range(0.3, 0.6)),
        length: rng.pick([90, 105, 115]),
        depth,
        type: 'bridge',
      });
    } else if (biome === 'glacier') {
      for (const at of [0.3, 0.65])
        if (rng.chance(0.8))
          bridges.push({ at: Math.round(start + length * at), length: 32, depth: 32, type: 'ladder' });
    } else if (biome === 'city') {
      landmarks.push({
        model: rng.pick(['pagoda', 'stupa']),
        at: Math.round(start + length * 0.4),
        side: rng.side(),
      });
      landmarks.push({ model: 'pagoda', at: Math.round(start + length * 0.7), side: rng.side() });
    }
    start += length;
  }

  const snowy = last === 'glacier' || last === 'ridge';
  const wet = !HIGH.has(last) && (order.storm || (!order.dark && rng.chance(0.25)));
  const dark = !!order.dark || (!wet && !order.storm && rng.chance(0.15));
  const mood = dark
    ? HIGH.has(last)
      ? 'moon'
      : 'night'
    : wet
      ? 'rain'
      : rng.pick([null, null, 'dawn', 'sunset']);
  const weather = snowy ? 'snow' : wet ? 'rain' : last === 'desert' ? 'dust' : null;
  const [kind, title] = rng.pick(HIGH.has(last) ? CUSTOMERS.high : CUSTOMERS.low);
  const customer =
    last === 'ridge'
      ? { kind: 'yeti', name: YETIS[page % YETIS.length] }
      : { kind, name: `${title} ${rng.pick(NAMES)}` };
  const km = start / 1000;

  return {
    id: `endless-${n}`,
    seed: n + 100,
    art: artFor(last, dark),
    name: order.name,
    place: target[0],
    blurb: `${customer.name} is hungry in ${target[0]}. ${order.about}`,
    customer,
    mood,
    weather,
    wind: order.storm ? 7 : last === 'desert' ? 5 : 0,
    altitude: [segments[0].altitude, target[1]],
    segments,
    bridges,
    landmarks: landmarks.map(({ side, ...m }) => ({ ...m, u: side * (m.model === 'stupa' ? 38 : 27) })),
    chill: Math.round(km * mix(27, 62, hard) * (order.chill ?? 1)),
    density: Math.round(mix(38, 30, hard) * (order.density ?? 1)),
    bend: Math.min(1.15, rng.range(0.85, 1) * (order.bend ?? 1)),
    pay: Math.round((km * mix(480, 800, hard) * order.pay) / 10) * 10,
    hints: order.storm
      ? [{ at: 40, title: 'Strong wind', keys: 'Steer against the gusts', touch: 'Steer against the gusts' }]
      : undefined,
  };
}

const made = new Map();
/** Any level by position: the ten hand-made ones first, then generated ones without end. */
export function levelAt(index) {
  if (index < LEVELS.length) return LEVELS[index];
  if (!made.has(index)) made.set(index, createEndless(index - LEVELS.length + 1));
  return made.get(index);
}
