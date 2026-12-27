import * as THREE from 'three';
import { ROAD_HALF_WIDTH as W } from '../config/constants.js';
import { abs, hash, max, min, noise, smooth } from '../core/math.js';
import { STEP } from './route.js';

export const CHUNK = 100;

const palette = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, new THREE.Color(v)]));
const K = palette({
  dust: '#dcb27e',
  dust2: '#c99a68',
  hill: '#79b64b',
  soil: '#a8744a',
  grass: '#6fae4c',
  grass2: '#92c45a',
  rock: '#8b8398',
  river: '#2fb4dd',
  grey: '#a49db4',
  grey2: '#8a84a0',
  snow: '#ffffff',
  blue: '#bcd8fa',
  ice: '#9ad7f5',
  jungle: '#5f9a3a',
  jungle2: '#86ad45',
  straw: '#c9b45a',
  water: '#2a9fd0',
  water2: '#4fc0e0',
  sand: '#e6c391',
  ochre: '#d39055',
  yellow: '#ffd23f',
  plank: '#b0713a',
  plank2: '#8f5728',
  metal: '#9fb0c4',
});
const tmp = new THREE.Color();

/** Ground colour per biome. Each returns the shared `tmp` colour. */
const COLOURS = {
  city: ({ a, r, u, s }) =>
    tmp
      .copy(K.dust)
      .lerp(K.dust2, r * 0.6)
      .lerp(K.hill, smooth(50, 75, a))
      .lerp(K.grass, noise(s / 9, u / 9) * smooth(70, 90, a) * 0.5),
  jungle: ({ a, r, n }) =>
    tmp
      .copy(K.jungle)
      .lerp(K.jungle2, n)
      .lerp(K.straw, smooth(0.6, 0.8, n) * 0.7)
      .lerp(K.soil, (1 - smooth(7, 13, a)) * (0.4 + r * 0.3)),
  lake: ({ u, a, r, n }) =>
    u < -13
      ? tmp.copy(K.water).lerp(K.water2, r * 0.35 + n * 0.3)
      : tmp
          .copy(K.grass)
          .lerp(K.grass2, n)
          .lerp(K.sand, (1 - smooth(8, 12.5, a)) * 0.75),
  terrace: ({ r }) => tmp.copy(K.grass2).lerp(K.soil, 0.35 + r * 0.3),
  desert: ({ r, n, steep }) => tmp.copy(K.sand).lerp(K.ochre, min(1, n * 0.5 + steep * 0.7 + r * 0.12)),
  alpine: ({ u, r, n, steep, rise, cold }) => {
    tmp
      .copy(K.grass)
      .lerp(K.grass2, n)
      .lerp(K.rock, smooth(0.95, 1.25, steep + r * 0.25) * 0.9);
    if (cold) tmp.lerp(K.snow, smooth(0.45, 0.7, n) * 0.85);
    return u > 62 && u < 104 && rise < -52 ? tmp.copy(K.river) : tmp;
  },
  glacier: ({ a, r, n }) =>
    tmp
      .copy(K.grey)
      .lerp(K.grey2, r * 0.7)
      .lerp(K.snow, max(smooth(0.45, 0.6, n), smooth(45, 90, a))),
  ridge: ({ a, r, n }) =>
    tmp
      .copy(K.snow)
      .lerp(K.blue, r * 0.55)
      .lerp(K.rock, smooth(0.72, 0.8, n) * smooth(14, 20, a) * 0.8),
};

/** Bands (rice terraces, desert strata) are painted per pixel so their edges stay crisp. */
function landMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 band;varying vec3 vBand;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand=band;');
    shader.fragmentShader =
      'varying vec3 vBand;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (vBand.y > .01) {
          float b = vBand.x / 2.1, f = fract(b), k = mod(floor(b), 5.);
          vec3 c = k < .5 ? vec3(.2,.58,.05) : k < 1.5 ? vec3(.4,.72,.07) : k < 2.5 ? vec3(.08,.42,.07) : k < 3.5 ? vec3(.85,.66,.07) : vec3(.13,.52,.1);
          c = mix(c * .82, c * 1.12, f);
          c = mix(c, vec3(.3,.13,.05), smoothstep(.72, .76, f));
          c = mix(c, vec3(.62,.85,.25), smoothstep(.95, .97, f));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, vBand.y);
        }
        if (vBand.z > .01) {
          float b = vBand.x / 5.2, k = mod(floor(b), 4.);
          vec3 c = k < .5 ? vec3(.72,.27,.11) : k < 1.5 ? vec3(.86,.5,.24) : k < 2.5 ? vec3(.55,.17,.08) : vec3(.9,.66,.38);
          diffuseColor.rgb = mix(diffuseColor.rgb, c * (.88 + .2 * fract(b * 3.)), vBand.z * .85);
        }`,
      );
  };
  return material;
}
const land = landMaterial();
const tarmac = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

const OFFSETS = (() => {
  const right = [0, 5, W + 0.4, 8, 9.5];
  for (let u = 12; u <= 60; u += 2.4) right.push(u);
  right.push(66, 74, 84, 96, 112, 132, 158, 190, 230);
  return [
    ...right
      .slice(1)
      .reverse()
      .map((u) => -u),
    ...right,
  ];
})();

const mesh = (geometry, attributes, material) => {
  for (const [name, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(geometry, material);
  object.receiveShadow = true;
  return object;
};

function landChunk(route, from) {
  const { x, y, ground } = route;
  const n = OFFSETS.length;
  const rows = CHUNK / STEP;
  const position = [];
  const colours = [];
  const band = [];
  const index = [];
  const out = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const s = from + j * STEP;
    const gap = route.gapDepth(s);
    const active = route.segments.filter((g) => route.weight(s, g.index) > 0);
    const rice = route.biomeWeight(s, 'terrace');
    const strata = route.biomeWeight(s, 'desert');
    for (const u of OFFSETS) {
      const a = abs(u);
      const h = ground(s, u);
      const steep = min(1.3, abs(ground(s, u + 1.2) - ground(s, u - 1.2)) / 2.4);
      const rise = h - y(s);
      position.push(x(s) + u, h, -s);
      band.push(rise + 210, rice * smooth(9.4, 12, a), strata * smooth(0.45, 0.8, steep) * smooth(11, 15, a));
      out.setRGB(0, 0, 0);
      const sample = { s, u, a, steep, rise, r: hash(s, u), n: noise(s / 22, u / 22) };
      for (const segment of active) {
        const w = route.weight(s, segment.index);
        const c = COLOURS[segment.biome]({ ...sample, cold: segment.cold });
        out.r += c.r * w;
        out.g += c.g * w;
        out.b += c.b * w;
      }
      if (gap > 3)
        out.lerp(
          route.biomeWeight(s, 'glacier') > 0.5
            ? K.ice
            : route.biomeWeight(s, 'jungle') > 0.5
              ? K.river
              : K.rock,
          smooth(3, 12, gap) * 0.75,
        );
      colours.push(out.r, out.g, out.b);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      const b = a + n;
      if ((i + j) % 2) index.push(a, a + 1, b, a + 1, b + 1, b);
      else index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  return mesh(geometry, { position: [position, 3], color: [colours, 3], band: [band, 3] }, land);
}

function roadChunk(route, from) {
  const { x, y } = route;
  const position = [];
  const colours = [];
  const strip = (s, e, u0, u1, lift, c) => {
    const x0 = x(s),
      x1 = x(e),
      y0 = y(s) + lift,
      y1 = y(e) + lift;
    position.push(
      x0 + u0,
      y0,
      -s,
      x0 + u1,
      y0,
      -s,
      x1 + u0,
      y1,
      -e,
      x0 + u1,
      y0,
      -s,
      x1 + u1,
      y1,
      -e,
      x1 + u0,
      y1,
      -e,
    );
    for (let i = 0; i < 6; i++) colours.push(c.r, c.g, c.b);
  };
  const last = route.ridgeEnd ? route.length + 15 : route.length + 24;
  for (let s = from; s < from + CHUNK && s < last; s += STEP) {
    const bridge = route.gapNear(s + 2.5);
    const { biome, config } = route.segmentAt(s + hash(s, 1) * 30 - 15);
    if (bridge?.type === 'bridge') {
      for (let d = 0; d < STEP; d++) strip(s + d, s + d + 0.86, -W, W, 0.04, d % 2 ? K.plank2 : K.plank);
      continue;
    }
    if (bridge) {
      strip(s, s + STEP, -W, W, 0.02, K.metal);
      continue;
    }
    const v = abs(Math.round(s / STEP)) & 1;
    const main = tmp.set(config.road[v]).clone();
    const other = tmp.set(config.road[1 - v]).clone();
    strip(s, s + STEP, -W, W, 0.04, main);
    if (biome === 'city' || biome === 'lake') {
      strip(s, s + STEP, -W, -W + 0.3, 0.06, K.snow);
      strip(s, s + STEP, W - 0.3, W, 0.06, K.snow);
      if (v) strip(s, s + 4, -0.13, 0.13, 0.06, K.yellow);
    } else if (biome === 'ridge') {
      strip(s, s + STEP, -3.2, -2.6, 0.055, K.blue);
      strip(s, s + STEP, 2.6, 3.2, 0.055, K.blue);
    } else {
      strip(s, s + STEP, -W, -W + 0.7, 0.06, other);
      strip(s, s + STEP, W - 0.7, W, 0.06, other);
      strip(s, s + STEP, -3.3, -2.3, 0.055, other);
      strip(s, s + STEP, 2.3, 3.3, 0.055, other);
    }
  }
  // Checkered finish line
  const f = route.length;
  if (f >= from && f < from + CHUNK) {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++)
        strip(f + j, f + j + 1, i - 6, i - 5, 0.075, (i + j) % 2 ? K.snow : tmp.set('#2b2030').clone());
  }
  return position.length
    ? mesh(new THREE.BufferGeometry(), { position: [position, 3], color: [colours, 3] }, tarmac)
    : null;
}

export function createTerrain(route) {
  const group = new THREE.Group();
  for (let from = route.from; from < route.to; from += CHUNK) {
    group.add(landChunk(route, from));
    const road = roadChunk(route, from);
    if (road) group.add(road);
  }
  return group;
}
