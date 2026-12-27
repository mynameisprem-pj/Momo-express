import * as THREE from 'three';
import { PI, abs, sin } from '../core/math.js';
import { HAZARDS } from '../config/biomes.js';
import { models } from '../models/index.js';

const VEHICLES = new Set(['taxi', 'tempo', 'bus', 'truck', 'jeep']);
const FLAT = new Set(['ice', 'puddle', 'ramp']);
const STILL = new Set(['boulder', 'serac']);
const BIG = new Set(['cow', 'yak', 'buffalo', 'horse', 'goat', 'deer']);
const LIMITS = { coin: 160 };
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const euler = new THREE.Euler();
const size = new THREE.Vector3();

/** Draws hazards, pickups and flying momos with one instanced mesh per kind. */
export class TrafficView {
  constructor(scene) {
    this.meshes = {};
    for (const kind of [
      ...Object.keys(HAZARDS),
      'tea',
      'chilli',
      'shield',
      'magnet',
      'coin',
      'ramp',
      'momo',
    ]) {
      const { geometry, material, cast } = models[kind];
      const mesh = new THREE.InstancedMesh(geometry, material, LIMITS[kind] ?? 40);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      scene.add(mesh);
      this.meshes[kind] = mesh;
    }
  }

  begin() {
    for (const kind in this.meshes) this.meshes[kind].count = 0;
  }

  put(kind, x, y, z, rx, ry, rz, scale) {
    const mesh = this.meshes[kind];
    if (mesh.count >= mesh.instanceMatrix.count) return;
    matrix.compose(
      position.set(x, y, z),
      rotation.setFromEuler(euler.set(rx, ry, rz, 'YXZ')),
      size.setScalar(scale),
    );
    mesh.setMatrixAt(mesh.count++, matrix);
  }

  end() {
    for (const kind in this.meshes) this.meshes[kind].instanceMatrix.needsUpdate = true;
  }

  draw(run, now) {
    const { route } = run;
    for (let i = run.first; i < run.items.length; i++) {
      const item = run.items[i];
      const ahead = item.s - run.s;
      if (ahead > 620) break;
      if (item.gone || ahead < -25 || ahead > (item.kind === 'coin' ? 230 : 560)) continue;
      const { kind, phase } = item;
      const x = route.x(item.s) + item.u;
      const y = route.y(item.s);
      const z = -item.s;
      const yaw = route.yaw(item.s);
      const pitch = route.pitch(item.s);
      if (kind === 'coin') this.put(kind, x, y + 1 + item.lift, z, 0, now * 3 + item.s * 0.1, 0, 1.1);
      else if (kind === 'ramp') this.put(kind, x, y, z, pitch, yaw, 0, 1);
      else if (item.pickup)
        this.put(kind, x, y + 1.5 + sin(now * 3 + phase) * 0.2, z, 0, now * 2 + phase, 0, 1.35);
      else if (kind === 'snowball') this.put(kind, x, y + 1.4, z, item.s * 0.7, yaw, 0, 1);
      else if (VEHICLES.has(kind))
        this.put(
          kind,
          x,
          y + 0.05 + abs(sin(now * 9 + phase)) * 0.03,
          z,
          item.vs < 0 ? -pitch : pitch,
          yaw + (item.vs < 0 ? PI : 0),
          0,
          1,
        );
      else if (FLAT.has(kind)) this.put(kind, x, y, z, pitch, yaw, 0, 1);
      else if (STILL.has(kind)) this.put(kind, x, y, z, 0, yaw + phase, 0, 1);
      else {
        const walking = item.vu || item.vs;
        const pace = item.fleeing ? 13 : 5;
        const heading = walking ? -Math.atan2(item.vu, item.vs) : phase > 4 ? PI : 0;
        this.put(
          kind,
          x,
          y + (walking ? abs(sin(now * pace + phase)) * (item.fleeing ? 0.22 : 0.06) : 0),
          z,
          pitch,
          yaw + heading,
          sin(now * pace + phase) * 0.04,
          BIG.has(kind) ? 1.15 : 1.05,
        );
      }
    }
  }
}
