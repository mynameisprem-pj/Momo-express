import * as THREE from 'three';
import { PI, abs, createRng, floor, max, min } from '../core/math.js';
import { models } from '../models/index.js';
import { CHUNK } from './terrain.js';

const AHEAD = 7;
const HOUSES = ['h0', 'h1', 'h2', 'h3', 'h4', 'h5'];
const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler();
const spot = new THREE.Vector3();
const size = new THREE.Vector3();

/**
 * What stands beside the road in each biome. `at` has the placing helpers,
 * `a` and `b` are the start and end of the segment.
 */
const PLANTERS = {
  city({ put, front, flags, rng, dark }, a, b) {
    const { range, pick, chance, side } = rng;
    for (const sd of [-1, 1]) {
      for (let s = a - 60; s < b - 10; s += 8.2) {
        front(pick(HOUSES), s, sd * range(14.6, 15.6));
        front(pick(HOUSES), s + 3, sd * range(26, 28), { k: 1.1, ky: range(1, 1.3) });
        if (chance(0.6)) front(pick(HOUSES), s, sd * range(42, 50), { k: 1.15, ky: range(0.9, 1.4) });
      }
      for (let s = a - 60; s < b; s += 22) put('tree', s, sd * range(64, 130), { k: range(1, 1.8) });
      for (let s = a + 10; s < b - 10; s += 26) {
        if (!dark) break;
        put('lamp', s + sd * 6, sd * 8.6, { r: (sd * -PI) / 2 });
        put('lamp-lit', s + sd * 6, sd * 8.6, { r: (sd * -PI) / 2 });
        put('diyas', s + 13, sd * 7.4, { r: PI / 2 });
      }
    }
    for (let s = a - 30; s < b - 10; s += range(9, 17))
      put(pick(['man', 'woman', 'kid', 'man', 'woman']), s, side() * range(7.6, 9.6), { r: range(0, 6) });
    for (let s = a + 16; s < b - 20; s += range(26, 44)) {
      const sd = side();
      front('stall', s, sd * 9.6);
      put('bush', s + 3, sd * 9.4);
    }
    if (!dark) for (let s = a; s < b; s += 38) put('pole', s, (s / 38) % 2 < 1 ? 8 : -8);
    for (let s = a + 45; s < b; s += 95) flags(s);
  },
  jungle({ put, front, rng }, a, b) {
    const { range, pick, chance, side } = rng;
    for (let s = a - 60; s < b + 200; s += 5) {
      for (const sd of [-1, 1]) {
        if (chance(0.55))
          put(pick(['sal', 'sal', 'tree', 'palm']), s, sd * range(11.5, 24), {
            k: range(0.8, 1.25),
            r: range(0, 6),
          });
        if (chance(0.9))
          put(pick(['sal', 'tree', 'sal']), s, sd * range(24, 95), { k: range(0.9, 1.6), r: range(0, 6) });
        if (chance(0.7)) put('grass', s, sd * range(9, 18), { k: range(0.7, 1.4), r: range(0, 6) });
      }
      if (chance(0.06)) put('termite', s, side() * range(9.5, 14), { k: range(0.7, 1.2) });
    }
    for (let s = a + 60; s < b; s += 95)
      put(pick(['elephant', 'rhino', 'deer', 'deer']), s, side() * range(13, 22), { r: range(0, 6) });
    for (let s = a + 30; s < a + 200; s += 26) front('farm', s, side() * 18, { k: 0.85 });
  },
  lake({ put, front, flags, rng }, a, b) {
    const { range, pick, chance } = rng;
    for (let s = a; s < b; s += 7) {
      if (chance(0.45)) front(pick([...HOUSES, 'lodge']), s, range(15, 17), { k: 0.95 });
      if (chance(0.5))
        put(pick(['tree', 'palm', 'rhodo']), s, range(24, 60), { k: range(0.9, 1.5), r: range(0, 6) });
      if (chance(0.3)) put('palm', s, -range(9, 11), { k: range(0.8, 1.1), r: range(0, 6) });
      if (chance(0.3)) put(pick(['bush', 'man', 'woman', 'kid']), s, -range(7.6, 9.4), { r: range(0, 6) });
    }
    for (let s = a + 20; s < b; s += 13)
      put('boat', s, -range(18, 70), { r: range(0, 6), k: range(0.9, 1.2) });
    for (let s = a + 60; s < b; s += 140) flags(s);
  },
  terrace({ put, front, flags, rng }, a, b) {
    const { range, pick, chance, side } = rng;
    for (let s = a - 30; s < b; s += 7) {
      for (const sd of [-1, 1]) {
        if (chance(0.55))
          put(pick(['tree', 'rhodo', 'rhodo', 'tree', 'bush']), s, sd * range(10.5, 24), {
            k: range(0.7, 1.15),
            r: range(0, 6),
          });
        if (chance(0.75))
          put(pick(['tree', 'rhodo', 'bush']), s, sd * range(26, 100), {
            k: range(0.8, 1.5),
            r: range(0, 6),
          });
      }
      if (chance(0.17)) front('farm', s, side() * range(17, 22), { k: 0.9 });
      if (chance(0.12)) front('farm', s, side() * range(36, 60), { k: 0.9 });
      if (chance(0.2)) put(pick(['man', 'woman', 'porter']), s, side() * range(8, 9.5), { r: range(0, 6) });
    }
    for (let s = a + 100; s < b; s += 190) {
      flags(s);
      put('chorten', s + 14, 10.5, { k: 0.9 });
    }
    for (let s = a + 50; s < b; s += 70) put('buffalo', s, side() * range(13, 30), { r: range(0, 6) });
  },
  desert({ put, front, flags, rng }, a, b) {
    const { range, pick, chance, side } = rng;
    for (let s = a - 30; s < b + 200; s += 8) {
      for (const sd of [-1, 1]) {
        if (chance(0.3))
          put(pick(['dune-bush', 'rockA', 'dune-bush']), s, sd * range(9.5, 20), {
            k: range(0.5, 1),
            r: range(0, 6),
          });
        if (chance(0.22)) put('spire', s, sd * range(20, 70), { k: range(0.7, 1.7), r: range(0, 6) });
      }
      if (chance(0.09)) put('cairn', s, side() * range(8.6, 11), { r: range(0, 6) });
    }
    for (const [from, to] of [
      [a + 330, a + 520],
      [b - 320, b + 10],
    ]) {
      for (let s = from; s < to; s += 10)
        for (const sd of [-1, 1])
          if (chance(0.85)) front('mud-house', s, sd * range(14.5, 16), { ky: range(0.85, 1.15) });
      for (let s = from; s < to; s += 16)
        put(pick(['man', 'woman', 'kid', 'porter']), s, side() * range(7.6, 9), { r: range(0, 6) });
    }
    for (let s = a + 90; s < b; s += 170) {
      flags(s);
      put('chorten', s + 12, side() * 10.4, { k: 1.2 });
    }
    for (let s = a + 60; s < b; s += 110)
      put(pick(['horse', 'goat', 'goat']), s, side() * range(11, 16), { r: range(0, 6) });
  },
  alpine({ put, front, flags, rng, route }, a, b, { village, cold }) {
    const { range, pick, chance, side } = rng;
    const pine = cold ? 'snowpine' : 'pine';
    for (let s = a - 30; s < b + 20; s += 5) {
      for (const sd of [-1, 1]) {
        if (chance(0.6)) put(pine, s, sd * range(11, 26), { k: range(0.7, 1.3) });
        if (chance(0.8)) put(pine, s, sd * range(24, sd < 0 ? 100 : 56), { k: range(0.9, 1.6) });
      }
      if (chance(0.18)) put('rockA', s, side() * range(9.5, 16), { k: range(0.5, 1.1), r: range(0, 6) });
      if (!cold && chance(0.12)) put('rhodo', s, -range(10.5, 16), { r: range(0, 6) });
    }
    const towns = village
      ? [
          [a + 60, a + 420],
          [b - 330, b - 20],
        ]
      : [];
    for (const [from, to] of towns) {
      for (let s = from; s < to; s += 13)
        front(pick(['lodge', 'lodge2']), s, -range(17, 19), { k: 0.95, clear: 9 });
      for (let s = from + 12; s < to; s += 26) front(pick(['lodge', 'lodge2']), s, -range(33, 37));
      for (let s = from + 20; s < to; s += 48) front('lodge2', s, 16, { k: 0.85 });
      for (let s = from; s < to; s += 24)
        put(pick(['trekker', 'woman', 'porter', 'kid']), s, side() * range(8, 9.4), { r: range(0, 6) });
    }
    for (let s = a + 40; s < b; s += 130) if (!route.gapNear(s)) flags(s);
    for (let s = a + 110; s < b; s += 170) put('chorten', s, 10.4, { k: 1.1 });
  },
  glacier({ put, flags, rng, route }, a, b, { camp }) {
    const { range, pick, chance, side } = rng;
    const campEnd = camp ? a + 380 : a;
    for (let s = a - 10; s < b + 200; s += 6) {
      for (const sd of [-1, 1]) {
        if (chance(0.55))
          put(pick(['rockA', 'rockS', 'rockS']), s, sd * range(10.5, 30), {
            k: range(0.4, 1.1),
            r: range(0, 6),
          });
        if (s > campEnd && s < b - 90 && chance(0.55))
          put('iceT', s, sd * range(14, 60), { k: range(0.6, 1.7), r: range(0, 6) });
      }
    }
    for (const [from, to] of [camp && [a + 40, campEnd], [b - 90, b + 40]].filter(Boolean)) {
      for (let s = from; s < to; s += 6) {
        for (const sd of [-1, 1])
          if (chance(0.75))
            put(pick(['tentY', 'tentR', 'tentB', 'tentY']), s, sd * range(11, 34), {
              r: range(-1, 1) - (sd * PI) / 2,
              k: range(0.9, 1.4),
            });
      }
      for (let s = from; s < to; s += 30) put('climber', s, side() * range(8, 9.4), { r: range(0, 6) });
      put('fmast', from + 35, -15, { r: PI / 2 });
    }
    for (let s = a + 50; s < b; s += 180) if (!route.gapNear(s)) flags(s);
  },
  ridge({ put, flags, rng }, a, b) {
    const { range, chance } = rng;
    for (let s = a; s < b - 40; s += 8) {
      for (const sd of [-1, 1]) {
        if (chance(0.4)) put('rockS', s, sd * range(10.5, 26), { k: range(0.5, 1.3), r: range(0, 6) });
        if (chance(0.16)) put('iceT', s, sd * range(13, 24), { k: range(0.4, 0.8), r: range(0, 6) });
      }
    }
    for (let s = a + 100; s < b - 60; s += 240) flags(s);
  },
};
const LANDMARK_SIZE = { stupa: 46, pagoda: 15 };

/** Places thousands of props, but only draws the ones in the chunks around the rider. */
export class Scenery {
  constructor(route, { dark }) {
    this.route = route;
    this.group = new THREE.Group();
    this.window = -1;
    this.chunks = [];
    for (let s = route.from; s < route.to; s += CHUNK) this.chunks.push([]);
    this.plant(dark);
    this.createInstances();
  }

  plant(dark) {
    const { route } = this;
    const { level } = route;
    const landmarks = level.landmarks ?? [];
    const blocked = (s, u) =>
      landmarks.some((m) => u * m.u > 0 && abs(u) < 60 && abs(s - m.at) < LANDMARK_SIZE[m.model]);
    const add = (name, s, u, o = {}) => {
      const chunk = this.chunks[floor((s - route.from) / CHUNK)];
      if (!chunk) return;
      const k = o.k ?? 1;
      const base = o.road ? route.y(s) : route.ground(s, u);
      quaternion.setFromEuler(euler.set(o.rx ?? 0, route.yaw(s) + (o.r ?? 0), 0, 'YXZ'));
      chunk.push([
        name,
        new THREE.Matrix4().compose(
          spot.set(route.x(s) + u, base + (o.y ?? 0), -s),
          quaternion,
          size.set(k, (o.ky ?? 1) * k, k),
        ),
      ]);
    };
    const put = (name, s, u, o) => {
      // Keep the finish plaza, landmarks and gorges clear.
      if (route.gapNear(s) || blocked(s, u) || (abs(s - route.length - 8) < 22 && abs(u) < 13)) return;
      add(name, s, u, o);
    };
    const front = (name, s, u, o = {}) => {
      if (route.gapNear(s - 5) || route.gapNear(s + 5)) return;
      const options = { ...o, r: u > 0 ? -PI / 2 : PI / 2 };
      put(name, s, u, options);
      if (dark && models[`${name}-lit`]) put(`${name}-lit`, s, u, options);
    };
    const flags = (s) => {
      add('fpole', s, 0, { road: true });
      add('fline', s, 0, { road: true });
    };
    const rng = createRng(level.seed ?? level.id.charCodeAt(0) * 31 + level.id.length);
    const tools = { put, front, flags, rng, dark, route };
    for (const segment of route.segments) {
      const last = segment.index === route.segments.length - 1;
      PLANTERS[segment.biome](
        tools,
        segment.start,
        segment.end + (last && segment.biome !== 'ridge' ? 60 : 0),
        segment,
      );
    }
    for (const m of landmarks) {
      add(m.model, m.at, m.u, { r: m.u > 0 ? -PI / 2 : PI / 2, y: 0.2 });
      if (m.model === 'stupa') {
        add('stupaflags', m.at, m.u, { y: 0.2 });
        for (let s = m.at - 40; s < m.at + 40; s += 9)
          add(rng.pick(['bush', 'woman', 'man']), s, Math.sign(m.u) * rng.range(10, 14), {
            r: rng.range(0, 6),
          });
      }
    }
    for (const gap of route.gaps) {
      if (gap.type === 'bridge') {
        for (const s of [gap.a - 3, gap.b + 3]) add('tower', s, 0, { road: true });
        for (let s = gap.a; s < gap.b + 2; s += 5)
          for (const u of [-6.2, 6.2]) add('rail', s, u, { road: true, rx: route.pitch(s) });
        for (let s = gap.a + 28; s < gap.b - 15; s += 28) flags(s);
      } else for (let s = gap.a; s < gap.b + 2; s += 1.6) add('rung', s, 0, { road: true });
    }
    if (route.ridgeEnd) {
      for (const [u, z, name] of [
        [-11, 9, 'fmast'],
        [12, 10, 'fmast'],
        [0, 16, 'fmast'],
        [-4, 13, 'tentY'],
        [5, 12, 'tentR'],
      ])
        add(name, route.length + z, u, { road: true, r: PI });
    }
  }

  /** One instanced mesh per model, sized for its busiest window of chunks. */
  createInstances() {
    const capacity = {};
    this.chunks.forEach((_, c) => {
      const count = {};
      for (const [name] of this.visible(c)) count[name] = (count[name] ?? 0) + 1;
      for (const name in count) capacity[name] = max(capacity[name] ?? 0, count[name]);
    });
    this.meshes = {};
    for (const name in capacity) {
      const { geometry, material, cast } = models[name];
      const mesh = new THREE.InstancedMesh(geometry, material, capacity[name]);
      mesh.frustumCulled = false;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      this.meshes[name] = mesh;
      this.group.add(mesh);
    }
  }

  *visible(c) {
    for (let i = max(0, c - 1); i <= min(this.chunks.length - 1, c + AHEAD); i++) yield* this.chunks[i];
  }

  update(s) {
    const c = min(this.chunks.length - 1, max(0, floor((s - this.route.from) / CHUNK)));
    if (c === this.window) return;
    this.window = c;
    for (const name in this.meshes) this.meshes[name].count = 0;
    for (const [name, m] of this.visible(c))
      this.meshes[name].setMatrixAt(this.meshes[name].count++, matrix.copy(m));
    for (const name in this.meshes) this.meshes[name].instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const name in this.meshes) this.meshes[name].dispose();
  }
}
