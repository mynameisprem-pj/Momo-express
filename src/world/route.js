import { abs, clamp, floor, hypot, max, min, mix, noise, sin, smooth } from '../core/math.js';
import { BIOMES } from '../config/biomes.js';
import { levelLength } from '../config/levels.js';

export const STEP = 5;
export const MARGIN_BEFORE = 150;
export const MARGIN_AFTER = 350;
const BLEND = 70;

/** Height of the land beside the road, per biome. e = metres past the verge. */
const SHAPES = {
  city: (u, a, e, n) => smooth(65, 210, a) * (50 + 60 * n),
  jungle: (u, a, e, n, n2) => n * 6 * smooth(4, 30, e) + n2 * 2 * smooth(0, 10, e) + smooth(90, 210, a) * 28,
  lake: (u, a, e, n) => (u < 0 ? -4.5 * smooth(1, 12, e) : e * 0.3 + n * 16 * smooth(0, 35, e)),
  terrace: (u, a, e, n) =>
    u > 0 ? e * 0.52 + n * 10 * smooth(0, 30, e) : -e * 0.42 + n * 9 * smooth(0, 30, e),
  desert: (u, a, e, n, n2) =>
    u > 0
      ? smooth(6, 34, e) * (24 + n * 34) + smooth(60, 130, a) * 50 + n2 * 4 * smooth(0, 12, e)
      : -smooth(4, 60, e) * 22 + smooth(85, 170, a) * (75 + n * 60) + n2 * 4 * smooth(0, 12, e),
  alpine: (u, a, e, n, n2) =>
    u < 0
      ? e * 0.75 + n * 30 * smooth(0, 40, e) + n2 * 7 * smooth(0, 15, e)
      : -62 * smooth(0, 85, e) + n2 * 7 * smooth(0, 15, e) + 130 * smooth(105, 210, a),
  glacier: (u, a, e, n, n2) =>
    e * 0.16 + n * 12 * smooth(0, 20, e) + n2 * 7 * smooth(0, 10, e) + smooth(50, 200, a) * 110,
  ridge: (u, a, e, n, n2) =>
    -e * 0.85 - e * e * 0.002 + n * 26 * smooth(0, 40, e) + n2 * 8 * smooth(0, 14, e),
};

/**
 * The road as plain numbers. Everything in the game is placed by `s`, the distance
 * along the road, and `u`, the offset from its centre. No Three.js in here.
 */
export function createRoute(level) {
  const length = levelLength(level);
  const bend = level.bend ?? 1;
  const from = -MARGIN_BEFORE;
  const to = length + MARGIN_AFTER;
  let cursor = 0;
  const count = level.segments.length;
  const segments = level.segments.map((segment, i) => {
    const start = cursor;
    cursor += segment.length;
    const altitude = segment.altitude ?? mix(level.altitude[0], level.altitude[1], start / length);
    return { ...segment, index: i, start, end: cursor, altitude, config: BIOMES[segment.biome] };
  });
  const gaps = (level.bridges ?? []).map((b) => ({
    a: b.at,
    b: b.at + b.length,
    depth: b.depth,
    type: b.type,
  }));
  const ridgeEnd = segments[count - 1].biome === 'ridge';

  const weight = (s, i) =>
    (i ? smooth(segments[i].start - BLEND, segments[i].start + BLEND, s) : 1) *
    (i < count - 1 ? 1 - smooth(segments[i].end - BLEND, segments[i].end + BLEND, s) : 1);
  const segmentAt = (s) => {
    let i = count - 1;
    while (i && s < segments[i].start) i--;
    return segments[i];
  };
  /** Blend a per-segment number across the soft borders between segments. */
  const blend = (s, value) => {
    let sum = 0;
    for (const segment of segments) sum += weight(s, segment.index) * value(segment);
    return sum;
  };
  const biomeWeight = (s, biome) => blend(s, (segment) => (segment.biome === biome ? 1 : 0));

  const heights = [];
  let height = 0;
  for (let s = from; s <= to + STEP; s += STEP) {
    heights.push(height);
    const active = smooth(20, 260, s) * (1 - smooth(length - 70, length - 10, s));
    const hilly = blend(s, (g) => (g.biome === 'city' || g.biome === 'jungle' ? 0.1 : 1));
    height += STEP * active * (blend(s, (g) => g.config.slope) + 0.045 * sin(s / 57) * hilly);
  }
  const y = (s) => {
    const f = clamp((s - from) / STEP, 0, heights.length - 1.001);
    const i = floor(f);
    return mix(heights[i], heights[i + 1], f - i);
  };
  const phase = (level.seed ?? level.id.length) * 0.7;
  const wave = (s) => 40 * sin(s / 170 + phase) + 20 * sin(s / 73 + 1 + phase);
  const x = (s) => {
    const k = smooth(60, 700, s) * (1 - 0.75 * smooth(length - 200, length - 20, s));
    return k * bend * (wave(s) - wave(0));
  };
  const slopeX = (s) => (x(s + 1) - x(s - 1)) / 2;
  const gapDepth = (s) => {
    let depth = 0;
    for (const g of gaps) {
      const edge = (g.b - g.a) * 0.3;
      depth = max(depth, g.depth * smooth(g.a, g.a + edge, s) * (1 - smooth(g.b - edge, g.b, s)));
    }
    return depth;
  };
  const altitude = (s) => {
    const g = segmentAt(s);
    const next = segments[g.index + 1]?.altitude ?? level.altitude[1];
    return mix(g.altitude, next, clamp((s - g.start) / g.length, 0, 1));
  };
  const ground = (s, u) => {
    const a = abs(u);
    const e = max(0, a - 9.5);
    const n = noise(s / 38 + 9, u / 38 + 50) - 0.35;
    const n2 = noise(s / 13, u / 13 + 20) - 0.5;
    let h = 0;
    for (const g of segments) {
      const w = weight(s, g.index);
      if (w) h += w * SHAPES[g.biome](u, a, e, n, n2);
    }
    if (h > 0) h *= 1 - smooth(135, 228, a) * 0.96;
    if (ridgeEnd) {
      if (s > length + 15) h -= (s - length - 15) * 0.8;
    } else {
      // A hill behind the customer closes the view at the end of the road.
      h += smooth(length + 26, length + 170, s) * (46 + n * 30) * (1 - smooth(length + 200, length + 340, s));
    }
    return y(s) - 0.12 + h - gapDepth(s);
  };

  return {
    level,
    length,
    from,
    to,
    segments,
    gaps,
    ridgeEnd,
    x,
    y,
    ground,
    gapDepth,
    altitude,
    weight,
    blend,
    biomeWeight,
    segmentAt,
    yaw: (s) => -Math.atan(slopeX(s)),
    pitch: (s) => Math.atan((y(s + 6) - y(s - 6)) / 12),
    stretch: (s) => hypot(1, slopeX(s)),
    curve: (s) => (x(s + 3) - 2 * x(s) + x(s - 3)) / 9,
    gapNear: (s) => gaps.find((g) => s > g.a - 2 && s < g.b + 2),
    climb: (s) => min(1, max(0, s / length)),
  };
}
