import * as THREE from 'three';
import { PI, cos, max, sin } from '../core/math.js';
import { Builder, paint } from './builder.js';
import { person } from './people.js';

const waving = (sleeve, hand, length = 0.62) =>
  new Builder()
    .bar(sleeve, 0.11, [0, 0, 0], [0, length, 0])
    .ball(hand, 0.12, 0, length + 0.06, 0)
    .geo();

function human({ shirt, skin = '#c98a5b', ...look }, extras) {
  const b = person(new Builder(), { shirt, skin, ...look });
  // Customers face the rider (+Z), so they get a proper face on that side.
  b.ball('#241a1a', 0.035, -0.075, 1.75, 0.185)
    .ball('#241a1a', 0.035, 0.075, 1.75, 0.185)
    .ball('#b04a3a', 0.06, 0, 1.65, 0.18, 1.2, 0.45, 0.5);
  extras?.(b);
  return { body: b.geo(), arm: waving(shirt, skin), shoulder: [0.32, 1.42, 0], scale: 1.75 };
}

function yeti() {
  const b = new Builder();
  const F = '#f7fbff';
  const G = '#d5e4fa';
  const S = '#7cc4ee';
  b.ball(F, 1, 0, 1.75, 0, 1, 1.15, 0.85, 14)
    .ball(F, 0.72, 0, 3.2, 0.05, 1, 0.95, 0.95, 14)
    .ball(S, 0.5, 0, 3.13, 0.34, 1, 0.85, 0.75, 12);
  for (const x of [-1, 1]) {
    b.ball('#fff', 0.15, x * 0.19, 3.3, 0.68)
      .ball('#16202e', 0.08, x * 0.19, 3.3, 0.8)
      .cyl(F, 0.36, 0.42, 1, x * 0.45, 0.5, 0);
    b.ball(S, 0.4, x * 0.45, 0.1, 0.2, 1, 0.45, 1.4).cone(
      '#f2d7a0',
      0.12,
      0.45,
      x * 0.45,
      3.9,
      0,
      7,
      0,
      0,
      -x * 0.4,
    );
  }
  b.ball('#16202e', 0.2, 0, 2.93, 0.68, 1.3, 0.6, 0.4)
    .box('#fff', 0.09, 0.1, 0.05, -0.09, 3, 0.78)
    .box('#fff', 0.09, 0.1, 0.05, 0.09, 3, 0.78);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const y = 0.9 + (i % 6) * 0.33;
    const r = 0.98 * Math.sqrt(max(0.1, 1 - ((y - 1.75) / 1.2) ** 2));
    b.cone(i % 2 ? F : G, 0.2, 0.55, sin(a) * r, y, cos(a) * r * 0.85, 5, PI, 0, 0);
  }
  b.tor('#e3202f', 0.55, 0.16, 0, 2.55, 0.05, PI / 2)
    .box('#e3202f', 0.3, 0.9, 0.12, 0.35, 2.1, 0.82)
    .box('#ffc428', 0.32, 0.12, 0.14, 0.35, 1.8, 0.83);
  b.cyl(F, 0.26, 0.3, 1.3, -1.05, 1.8, 0.1, 0, 0, -0.45).ball(S, 0.28, -1.32, 1.15, 0.1);
  return {
    body: b.geo(),
    arm: new Builder().cyl(F, 0.3, 0.26, 1.4, 0, 0.7, 0).ball(S, 0.32, 0, 1.5, 0).geo(),
    shoulder: [0.85, 2.3, 0],
    scale: 1.25,
  };
}

const KINDS = {
  grandma: () =>
    human({ shirt: '#d11f6b', leg: '#8e1550', hat: '#e9e6ee' }, (b) =>
      b
        .ball('#e9e6ee', 0.12, 0, 1.95, -0.12)
        .cone('#8e1550', 0.42, 0.95, 0, 0.45, 0, 10)
        .box('#ffc428', 0.2, 0.75, 0.38, -0.12, 1.12, 0, 0, 0, 0.35),
    ),
  ranger: () =>
    human({ shirt: '#6b7a34', leg: '#4d5527', hat: '#7a6a34' }, (b) =>
      b
        .cyl('#7a6a34', 0.38, 0.38, 0.04, 0, 1.84, 0, 0, 0, 0, 14)
        .box('#4a3420', 0.58, 0.08, 0.36, 0, 0.82, 0),
    ),
  pilot: () =>
    human({ shirt: '#1c74c9', leg: '#22223a', hat: '#ffffff' }, (b) => {
      const wing = ['#ff5f6e', '#ffc42e', '#ff8a1c', '#ffc42e', '#ff5f6e'];
      wing.forEach((c, i) =>
        b.box(c, 1.15, 0.12, 1.2, (i - 2) * 1.08, 4.4 - (i - 2) ** 2 * 0.17, -1, 0, 0, -(i - 2) * 0.16),
      );
      for (const x of [-1.9, -0.8, 0.8, 1.9])
        b.bar('#fff', 0.012, [x, 4.1, -1], [Math.sign(x) * 0.25, 1.45, -0.1]);
      b.box('#d9202e', 0.42, 0.5, 0.24, 0, 1.2, -0.3);
    }),
  farmer: () =>
    human({ shirt: '#e8dcc0', leg: '#5b4632', hat: '#d9b45a' }, (b) =>
      b
        .cone('#d9b45a', 0.52, 0.28, 0, 1.95, 0, 14)
        .bar('#8c5a2b', 0.03, [-0.55, 0, 0.1], [-0.5, 1.7, 0.1])
        .box('#9aa3b0', 0.05, 0.12, 0.4, -0.5, 1.7, 0.25),
    ),
  dancer: () =>
    human({ shirt: '#ff4fa0', leg: '#d9202e', hat: '#2a1a12' }, (b) =>
      b
        .cone('#d9202e', 0.6, 1, 0, 0.48, 0, 14)
        .tor('#ffc428', 0.52, 0.05, 0, 0.12, 0, PI / 2)
        .tor('#ffae1e', 0.24, 0.07, 0, 1.45, 0.05, PI / 2 - 0.3)
        .cone('#ffd23f', 0.22, 0.35, 0, 2.05, 0, 8),
    ),
  monk: () =>
    human({ shirt: '#8e1f2c', leg: '#8e1f2c', hat: '#b98560' }, (b) =>
      b.cone('#8e1f2c', 0.45, 1, 0, 0.48, 0, 12).box('#ffae1e', 0.22, 0.85, 0.38, 0.1, 1.12, 0, 0, 0, -0.4),
    ),
  sherpa: () =>
    human({ shirt: '#168a50', leg: '#3a3a4c', hat: '#d9202e' }, (b) =>
      b
        .ball('#fff', 0.08, 0, 2.02, 0.02)
        .box('#fff', 0.44, 0.07, 0.42, 0, 1.79, 0)
        .box('#ffc428', 0.6, 0.12, 0.38, 0, 1.15, 0),
    ),
  climber: () =>
    human({ shirt: '#ff7a1a', leg: '#ffcf24', hat: '#ff7a1a', big: 1.3 }, (b) =>
      b
        .box('#2446a8', 0.5, 0.65, 0.3, 0, 1.2, -0.35)
        .bar('#8890a0', 0.03, [-0.6, 0, 0.2], [-0.55, 1.2, 0.2])
        .box('#8890a0', 0.04, 0.06, 0.45, -0.55, 1.2, 0.2),
    ),
  yeti,
};

/** The person (or creature) who ordered. `arm` waves. */
export function createCustomer(kind) {
  const { body, arm: armGeometry, shoulder, scale } = KINDS[kind]();
  const group = new THREE.Group();
  const arm = new THREE.Mesh(armGeometry, paint);
  arm.position.set(...shoulder);
  const torso = new THREE.Mesh(body, paint);
  torso.castShadow = arm.castShadow = true;
  group.add(torso, arm);
  group.scale.setScalar(scale);
  return {
    group,
    arm,
    height: kind === 'yeti' ? 4.9 : 3.7,
    dispose() {
      body.dispose();
      armGeometry.dispose();
    },
  };
}
