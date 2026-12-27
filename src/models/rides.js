import * as THREE from 'three';
import { PI } from '../core/math.js';
import { Builder, paint } from './builder.js';
import { font, sign } from './signs.js';

let boxMaterial;
const momoSign = () =>
  (boxMaterial ??= sign(512, 420, (c, w, h) => {
    c.fillStyle = '#ffc42e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9202e';
    c.fillRect(0, h - 100, w, 100);
    c.fillStyle = '#fff6de';
    c.textAlign = 'center';
    c.font = font(800, 66);
    c.fillText('EXPRESS', w / 2, h - 28);
    c.fillStyle = '#4a0d1f';
    c.font = font(800, 150);
    c.fillText('MOMO', w / 2, 140);
    c.lineWidth = 9;
    c.strokeStyle = '#4a0d1f';
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(146, 292);
    c.bezierCurveTo(120, 220, 215, 190, 256, 172);
    c.bezierCurveTo(297, 190, 392, 220, 366, 292);
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 6;
    for (const x of [-60, -24, 24, 60]) {
      c.beginPath();
      c.moveTo(256 + x * 0.25, 190);
      c.quadraticCurveTo(256 + x, 215, 256 + x * 1.2, 258);
      c.stroke();
    }
  }));

const CREAM = '#fff3d6';
const STEEL = '#c9ced8';

/** The rider. `seat` moves the body, `hands` is the grip height and reach, `spread` the knees. */
function rider(
  b,
  { y = 0, z = 0, hands = [0.48, 1.53, -0.7], feet = [0.22, 0.56, -0.34], spread = 0.24 } = {},
) {
  for (const x of [-1, 1]) {
    const knee = [x * spread, 1.12 + y, -0.22 + z];
    const elbow = [x * 0.45, 1.62 + y, -0.22 + z];
    const hand = [x * hands[0], hands[1], hands[2]];
    b.bar('#24407f', 0.13, [x * 0.16, 1.22 + y, 0.35 + z], knee).bar('#24407f', 0.11, knee, [
      x * feet[0],
      feet[1],
      feet[2],
    ]);
    b.box('#fff', 0.18, 0.13, 0.36, x * feet[0], feet[1] - 0.02, feet[2] - 0.06);
    b.bar('#ff9d1e', 0.1, [x * 0.28, 1.86 + y, 0.2 + z], elbow)
      .bar('#ff9d1e', 0.085, elbow, hand)
      .ball('#c98a5b', 0.09, ...hand);
  }
  b.box('#ff9d1e', 0.6, 0.78, 0.38, 0, 1.6 + y, 0.27 + z, -0.08).box(
    '#1c5fc4',
    0.62,
    0.14,
    0.4,
    0,
    1.52 + y,
    0.27 + z,
    -0.08,
  );
  b.ball('#c98a5b', 0.2, 0, 2.17 + y, 0.16 + z).ball(
    '#ffd22e',
    0.29,
    0,
    2.27 + y,
    0.17 + z,
    1,
    0.95,
    1.08,
    14,
  );
  b.ball('#e3202f', 0.3, 0, 2.275 + y, 0.17 + z, 0.24, 0.97, 1.08, 14).ball(
    '#23303f',
    0.23,
    0,
    2.22 + y,
    0.02 + z,
    1,
    0.55,
    0.8,
  );
  return b.tor('#17a05a', 0.2, 0.075, 0, 2 + y, 0.18 + z, PI / 2);
}
const handlebar = (b, y, z, w = 0.48) =>
  b
    .bar(STEEL, 0.035, [-w, y, z], [w, y, z])
    .cyl('#222', 0.055, 0.055, 0.2, -w, y, z, 0, 0, PI / 2)
    .cyl('#222', 0.055, 0.055, 0.2, w, y, z, 0, 0, PI / 2);
const mirrors = (b, y, z) => {
  for (const x of [-1, 1])
    b.bar(STEEL, 0.02, [x * 0.4, y, z], [x * 0.56, y + 0.36, z - 0.05]).ball(
      '#dff3ff',
      0.13,
      x * 0.58,
      y + 0.42,
      z - 0.05,
      1,
      0.85,
      0.3,
    );
  return b;
};

/** Each entry draws a body and says where the wheels, legs and momo box go. */
const BODIES = {
  scooter(b, c) {
    b.box(c, 0.62, 0.16, 1.2, 0, 0.42, -0.1)
      .ball(c, 0.48, 0, 0.72, 0.62, 0.78, 0.82, 1.35, 14)
      .box(CREAM, 0.5, 0.1, 1.1, 0, 0.51, -0.15);
    b.box('#5a2c1c', 0.52, 0.16, 1, 0, 1.12, 0.5).ball('#5a2c1c', 0.26, 0, 1.12, 0, 1, 0.35, 0.7);
    b.box(c, 0.72, 0.95, 0.1, 0, 0.85, -0.72, -0.22).box(CREAM, 0.5, 0.6, 0.12, 0, 0.9, -0.74, -0.22);
    b.cyl(CREAM, 0.07, 0.07, 0.9, 0, 1.05, -0.84, -0.25)
      .ball(c, 0.24, 0, 1.42, -0.95, 1.1, 0.95, 1)
      .ball('#fff8c9', 0.15, 0, 1.44, -1.13, 1, 1, 0.6);
    mirrors(handlebar(b, 1.5, -0.78), 1.5, -0.8);
    b.ball(c, 0.3, 0, 0.5, -1.1, 0.55, 0.7, 1.1)
      .box('#ff4a3a', 0.34, 0.13, 0.06, 0, 0.86, 1.25)
      .box('#fff', 0.36, 0.2, 0.04, 0, 0.58, 1.24);
    b.cyl(STEEL, 0.07, 0.09, 0.7, 0.4, 0.33, 0.95, PI / 2).box(STEEL, 0.5, 0.05, 0.6, 0, 1.02, 1.12);
    rider(b);
    return {
      wheels: [
        [0, 0.36, -1.1, 0.36],
        [0, 0.36, 0.85, 0.36],
      ],
      box: [0, 1.48, 1.08],
    };
  },
  trail(b, c) {
    b.box('#2b2b35', 0.4, 0.45, 0.75, 0, 0.75, -0.05)
      .ball(c, 0.32, 0, 1.15, -0.35, 0.85, 0.7, 1.4)
      .box('#1d1d26', 0.34, 0.12, 1.2, 0, 1.16, 0.55, 0.05);
    b.box(c, 0.3, 0.07, 0.9, 0, 1.02, -1.2, -0.12)
      .box(c, 0.28, 0.07, 0.7, 0, 1.12, 1.25, 0.2)
      .box('#fff', 0.42, 0.36, 0.06, 0, 1.45, -0.92, -0.25)
      .ball('#fff8c9', 0.13, 0, 1.45, -0.98, 1, 1, 0.5);
    for (const x of [-0.13, 0.13])
      b.bar(STEEL, 0.045, [x, 1.5, -0.78], [x, 0.45, -1.18]).bar(
        '#2b2b35',
        0.05,
        [x, 0.7, 0.2],
        [x, 0.45, 0.98],
      );
    b.bar(STEEL, 0.07, [0.28, 0.6, 0], [0.34, 1, 1.15]).box('#ff4a3a', 0.24, 0.09, 0.05, 0, 1.16, 1.58);
    handlebar(b, 1.56, -0.74, 0.54).box(STEEL, 0.5, 0.05, 0.55, 0, 1.22, 1.05);
    rider(b, { y: 0.1, hands: [0.54, 1.58, -0.68], feet: [0.27, 0.62, -0.1], spread: 0.3 });
    return {
      wheels: [
        [0, 0.45, -1.22, 0.45],
        [0, 0.45, 1, 0.45],
      ],
      box: [0, 1.66, 1.06],
      knobbly: true,
    };
  },
  tempo(b, c) {
    b.box(c, 1.4, 0.5, 2.1, 0, 0.72, 0.45)
      .box('#ffd23f', 1.42, 0.14, 2.12, 0, 0.86, 0.45)
      .cone(c, 0.62, 1.2, 0, 0.8, -1.05, 8);
    b.box(c, 1.44, 0.12, 2.5, 0, 2.62, 0.15).box('#fff', 1.46, 0.08, 2.52, 0, 2.52, 0.15);
    for (const x of [-0.66, 0.66])
      for (const z of [-0.85, 1.35]) b.cyl('#fff', 0.045, 0.045, 1.7, x, 1.75, z);
    b.box('#dff3ff', 1.25, 0.1, 0.06, 0, 1.45, -0.92)
      .ball('#fff8c9', 0.17, 0, 0.98, -1.55)
      .ball('#fff8c9', 0.1, -0.5, 0.8, -1)
      .ball('#fff8c9', 0.1, 0.5, 0.8, -1);
    b.box('#5a2c1c', 1, 0.14, 0.5, 0, 1.12, 0.25);
    for (let i = 0; i < 5; i++)
      b.ball(['#ff5f6e', '#ffe066', '#6be38c', '#6bb7ff', '#ff8a1c'][i], 0.08, -0.56 + i * 0.28, 2.44, -1.08);
    b.box('#ff4a3a', 0.24, 0.13, 0.06, -0.55, 0.7, 1.52).box('#ff4a3a', 0.24, 0.13, 0.06, 0.55, 0.7, 1.52);
    handlebar(b, 1.42, -0.62, 0.38);
    rider(b, { hands: [0.38, 1.45, -0.58], feet: [0.24, 0.98, -0.5] });
    return {
      wheels: [
        [0, 0.32, -1.3, 0.32],
        [-0.66, 0.32, 0.95, 0.32],
        [0.66, 0.32, 0.95, 0.32],
      ],
      box: [0, 1.55, 1.06],
      boxSize: 1.18,
    };
  },
  yak(b, c) {
    const fur = '#4b2e22';
    b.ball(fur, 0.72, 0, 1.12, 0.1, 0.95, 0.85, 1.65, 14).ball(fur, 0.55, 0, 1.45, -0.5, 1, 0.8, 1);
    b.ball(fur, 0.38, 0, 1.3, -1.35, 0.85, 0.95, 1.2)
      .ball('#d8b9a0', 0.21, 0, 1.18, -1.76, 1, 0.8, 0.8)
      .ball('#111', 0.05, -0.25, 1.42, -1.62)
      .ball('#111', 0.05, 0.25, 1.42, -1.62);
    for (const x of [-1, 1])
      b.bar('#f3ead5', 0.07, [x * 0.25, 1.6, -1.25], [x * 0.68, 1.72, -1.3]).cone(
        '#f3ead5',
        0.07,
        0.42,
        x * 0.7,
        1.92,
        -1.3,
        6,
      );
    for (let i = 0; i < 9; i++)
      for (const x of [-0.62, 0.62]) b.cone('#38211a', 0.2, 0.75, x, 0.68, -0.85 + i * 0.23, 5, PI, 0, 0);
    b.box(c, 1.36, 0.1, 1.5, 0, 1.74, 0.35)
      .box('#ffc428', 1.38, 0.12, 0.18, 0, 1.75, -0.35)
      .box('#ffc428', 1.38, 0.12, 0.18, 0, 1.75, 1.05);
    b.ball('#ff4fa0', 0.13, 0, 1.75, -1.4)
      .tor('#ffc428', 0.4, 0.07, 0, 1.2, -1.05, 0.4)
      .ball('#ffc428', 0.13, 0, 0.8, -1.25)
      .cone('#38211a', 0.15, 0.9, 0, 0.95, 1.35, 6, PI);
    b.bar('#d9202e', 0.03, [-0.3, 1.95, -0.45], [-0.2, 1.4, -1.6]).bar(
      '#d9202e',
      0.03,
      [0.3, 1.95, -0.45],
      [0.2, 1.4, -1.6],
    );
    rider(b, { y: 0.66, z: -0.05, hands: [0.3, 1.98, -0.5], feet: [0.66, 1.05, -0.25], spread: 0.6 });
    return {
      legs: [
        [-0.34, 0.75, -0.7],
        [0.34, 0.75, -0.7],
        [-0.34, 0.75, 0.8],
        [0.34, 0.75, 0.8],
      ],
      box: [0, 2.2, 0.95],
    };
  },
  snow(b, c) {
    b.ball(c, 0.55, 0, 0.72, -0.7, 0.95, 0.65, 1.7, 14)
      .box(c, 0.8, 0.35, 1.5, 0, 0.62, 0.35)
      .box('#1d1d26', 0.5, 0.22, 1.35, 0, 0.98, 0.5)
      .box('#fff', 0.84, 0.1, 1.52, 0, 0.62, 0.35);
    b.box('#23232b', 0.58, 0.36, 2, 0, 0.24, 0.6)
      .cyl('#23232b', 0.18, 0.18, 0.58, 0, 0.24, 1.6, 0, 0, PI / 2)
      .cyl('#23232b', 0.18, 0.18, 0.58, 0, 0.24, -0.4, 0, 0, PI / 2);
    b.box('#cfeaff', 0.62, 0.45, 0.04, 0, 1.25, -0.85, 0.5)
      .ball('#fff8c9', 0.14, -0.22, 0.88, -1.5)
      .ball('#fff8c9', 0.14, 0.22, 0.88, -1.5);
    for (const x of [-0.55, 0.55])
      b.box('#fff', 0.2, 0.07, 1.4, x, 0.06, -1.15)
        .box('#fff', 0.2, 0.07, 0.35, x, 0.16, -1.95, 0.6)
        .bar(STEEL, 0.045, [x * 0.6, 0.6, -0.9], [x, 0.1, -1.1]);
    b.box('#ff4a3a', 0.5, 0.1, 0.05, 0, 0.82, 1.12);
    handlebar(b, 1.35, -0.5, 0.42);
    rider(b, { y: -0.08, hands: [0.42, 1.38, -0.46], feet: [0.4, 0.5, -0.35], spread: 0.36 });
    return { box: [0, 1.45, 1.05] };
  },
  rocket(b, c) {
    const made = BODIES.scooter(b, c);
    for (const x of [-0.56, 0.56]) {
      b.cyl('#e9edf3', 0.2, 0.2, 1.1, x, 0.62, 0.85, PI / 2)
        .cone(c, 0.2, 0.45, x, 0.62, 0.08, 10, -PI / 2)
        .cyl('#ffb52e', 0.2, 0.26, 0.22, x, 0.62, 1.48, -PI / 2);
      b.box('#ffc42e', 0.4, 0.05, 0.5, x * 1.3, 0.62, 1.05).ball('#ff6a1e', 0.17, x, 0.62, 1.56, 1, 1, 0.6);
    }
    b.box('#ffc42e', 0.08, 0.5, 0.5, 0, 0.75, -1.1, -0.5);
    return made;
  },
};

const wheelGeometry = new Map();
function wheel(radius, knobbly) {
  const key = `${radius}${knobbly}`;
  if (!wheelGeometry.has(key)) {
    const k = radius / 0.36;
    const b = new Builder()
      .tor('#23232b', 0.27 * k, 0.1 * (knobbly ? 1.15 : 1), 0, 0, 0, 0, PI / 2)
      .cyl('#e8ebf0', 0.17 * k, 0.17 * k, 0.12, 0, 0, 0, 0, 0, PI / 2);
    wheelGeometry.set(key, b.box('#8d96a5', 0.14, 0.3 * k, 0.05, 0, 0, 0).geo());
  }
  return new THREE.Mesh(wheelGeometry.get(key), paint);
}
const legGeometry = new Builder().cyl('#38211a', 0.16, 0.12, 0.75, 0, -0.36, 0).geo();

/**
 * Build a vehicle with its rider and momo box.
 * `tilt` leans into corners, `wheels` spin, `legs` gallop, `steam` is the top of the box.
 */
export function createRide(id, colour) {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  group.add(tilt);
  const b = new Builder();
  const spec = BODIES[id](b, colour);
  const [bx, by, bz] = spec.box;
  const k = spec.boxSize ?? 1;
  b.box('#d9202e', 1.02 * k, 0.12, 0.87 * k, bx, by + 0.44 * k, bz).box(
    '#4a0d1f',
    0.3,
    0.06,
    0.1,
    bx,
    by + 0.52 * k,
    bz,
  );
  const body = new THREE.Mesh(b.geo(), paint);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.95 * k, 0.78 * k, 0.8 * k), momoSign());
  box.position.set(bx, by, bz);
  tilt.add(body, box);
  const wheels = (spec.wheels ?? []).map(([x, y, z, r]) => {
    const w = wheel(r, spec.knobbly);
    w.position.set(x, y, z);
    w.userData.radius = r;
    tilt.add(w);
    return w;
  });
  const legs = (spec.legs ?? []).map(([x, y, z], i) => {
    const leg = new THREE.Mesh(legGeometry, paint);
    leg.position.set(x, y, z);
    leg.userData.phase = i === 0 || i === 3 ? 0 : PI;
    tilt.add(leg);
    return leg;
  });
  group.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  const dispose = () => {
    body.geometry.dispose();
    box.geometry.dispose();
  };
  return { id, colour, group, tilt, wheels, legs, steam: [bx, by + 0.55 * k, bz], dispose };
}
