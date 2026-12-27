import { Color } from 'three';

/**
 * Lighting presets. `sky` is top / horizon / sunlight / ground bounce; when it is
 * missing the colours come from the biome, so daytime maps change as you ride.
 */
export const MOODS = {
  day: { sun: 2.6, ambient: 1.9, fog: [160, 760] },
  dawn: { sky: ['#3f92e0', '#ffd0a0', '#ffdca8', '#c99a78'], sun: 2.7, ambient: 1.8, fog: [160, 760] },
  sunset: { sky: ['#4a55b8', '#ffab73', '#ffb27a', '#b07a92'], sun: 2.7, ambient: 1.75, fog: [150, 720] },
  rain: {
    sky: ['#5f8197', '#bccfd0', '#dcebe6', '#7d9a72'],
    sun: 1.25,
    ambient: 2.2,
    fog: [60, 480],
    flat: true,
  },
  night: {
    sky: ['#101445', '#43347e', '#93a4ff', '#4a3a78'],
    sun: 0.75,
    ambient: 1.25,
    fog: [110, 620],
    dark: true,
  },
  moon: {
    sky: ['#0b1440', '#3a5a9c', '#bcd2ff', '#4a669c'],
    sun: 1.35,
    ambient: 1.3,
    fog: [130, 680],
    dark: true,
  },
};

const colours = new Map();
export const colour = (hex) => {
  if (!colours.has(hex)) colours.set(hex, new Color(hex));
  return colours.get(hex);
};

/** Blend one sky channel for this point of the road into `out`. */
export function skyColour(route, mood, s, channel, out) {
  if (mood.sky) return out.copy(colour(mood.sky[channel]));
  out.setRGB(0, 0, 0);
  for (const segment of route.segments) {
    const w = route.weight(s, segment.index);
    if (!w) continue;
    const c = colour(segment.config.sky[channel]);
    out.r += c.r * w;
    out.g += c.g * w;
    out.b += c.b * w;
  }
  return out;
}
