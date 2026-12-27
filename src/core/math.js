export const { PI, sin, cos, abs, min, max, floor, hypot } = Math;
export const clamp = (x, a, b) => min(b, max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing factor. */
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export const hash = (x, y) => {
  const n = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - floor(n);
};
export const noise = (x, y) => {
  const i = floor(x);
  const j = floor(y);
  const f = smooth(0, 1, x - i);
  const g = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};

/** Small seeded random generator, so every map looks the same each time. */
export function createRng(seed = 1) {
  let state = (seed * 48271) % 2147483647 || 1;
  const next = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    pick: (list) => list[floor(next() * list.length)],
    chance: (p) => next() < p,
    side: () => (next() < 0.5 ? -1 : 1),
  };
}
