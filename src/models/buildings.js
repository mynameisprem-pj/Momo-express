import * as THREE from 'three';
import { PI, abs, cos, createRng, max, sin } from '../core/math.js';
import { Builder, FLAG_COLOURS, define, flagMaterial, flags, glow } from './builder.js';

const { pick } = createRng(7);

/** Houses face +Z. Each also gets a set of lit windows for the night maps. */
function house(c, trim, fl, w, o = {}) {
  const b = new Builder(),
    lit = new Builder(),
    h = fl * 2.7,
    d = 7;
  b.box(c, w, h + 4, d, 0, h / 2 - 2, 0);
  for (let f = 0; f < fl; f++) {
    const y = f * 2.7;
    if (f) b.box(trim, w + 0.3, 0.2, d + 0.3, 0, y, 0);
    if (!f) {
      b.box('#6b3a20', 1.4, 2.1, 0.1, -w * 0.26, 1.05, d / 2 + 0.02)
        .box('#2f5d7a', w * 0.42, 1.5, 0.1, w * 0.2, 1.2, d / 2 + 0.02)
        .add(
          new THREE.BoxGeometry(w * 0.5, 0.12, 1.5),
          o.awn || '#e02433',
          w * 0.2,
          2.35,
          d / 2 + 0.65,
          0.35,
        );
    } else
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * w * 0.48;
        b.box(trim, 1.35, 1.6, 0.16, x, y + 1.45, d / 2)
          .box('#34566e', 1, 1.25, 0.2, x, y + 1.45, d / 2 + 0.02)
          .box(trim, 0.1, 1.3, 0.24, x, y + 1.45, d / 2 + 0.02)
          .box(pick(['#ff5fa2', '#ffc428', '#e02433']), 1.2, 0.22, 0.3, x, y + 0.62, d / 2 + 0.15);
      }
    for (const z of [-1.7, 1.5]) if (f) b.box('#34566e', w + 0.06, 1.2, 1, 0, y + 1.45, z);
  }
  if (o.pitch) b.roof(o.pitch, w + 1.6, 2.2, d + 1.6, 0, h, 0);
  else {
    b.box(trim, w + 0.3, 0.6, d + 0.3, 0, h + 0.3, 0)
      .cyl('#22252b', 0.6, 0.6, 1.1, -w * 0.25, h + 1.1, -1.4)
      .box(c, 1.9, 1.9, 2, w * 0.2, h + 1.4, -1.5);
    if (o.wash)
      for (let i = 0; i < 4; i++) b.box(FLAG_COLOURS[i], 0.6, 0.8, 0.05, -w * 0.4 + i * 0.8, h + 1.5, 2);
  }
  if (o.lit !== false) {
    for (let f = 0; f < fl; f++) {
      const y = f * 2.7;
      if (!f) lit.box('#ffd27a', w * 0.4, 1.3, 0.06, w * 0.2, 1.2, d / 2 + 0.09);
      else
        for (let i = 0; i < 2; i++)
          if ((f + i + w * 10) % 3 > 1)
            lit.box(i ? '#ffcf6e' : '#ffb74d', 0.96, 1.2, 0.06, (i - 0.5) * w * 0.48, y + 1.45, d / 2 + 0.13);
      for (let i = 0; i < 7; i++)
        lit.ball(
          ['#ff5f6e', '#ffe066', '#6be38c', '#6bb7ff'][(i + f) % 4],
          0.1,
          -w / 2 + (i * w) / 6,
          y + 2.62 - (i % 2) * 0.16,
          d / 2 + 0.3,
          1,
          1,
          1,
          5,
        );
    }
  }
  b.lit = lit;
  return b;
}
const defineHouse = (name, b) => {
  define(name, b);
  define(name + '-lit', b.lit, { mat: glow, cast: false, lit: true });
};
defineHouse('h0', house('#c4523a', '#f3dcb4', 4, 7, { wash: 1 }));
defineHouse('h1', house('#f6b73c', '#8e2f22', 3, 7.4, { awn: '#1c62d1' }));
defineHouse('h2', house('#38a9c4', '#fff6de', 4, 6.6, { awn: '#ffc428' }));
defineHouse('h3', house('#ef7f9a', '#fff6de', 3, 7.2, { pitch: '#9c3b2b', awn: '#17a05a' }));
defineHouse('h4', house('#a8432e', '#5e2a18', 5, 6.8, { pitch: '#7e2f22' }));
defineHouse('h5', house('#8bc34a', '#fff6de', 3, 7, { wash: 1, awn: '#ff8a1c' }));
defineHouse('farm', house('#e07b35', '#fff3dc', 2, 8, { pitch: '#c79a4a', awn: '#8c5a2b' }));
defineHouse('lodge', house('#e9e2d6', '#1c74c9', 2, 9, { pitch: '#1f8f6a', awn: '#1c74c9' }));
defineHouse('lodge2', house('#d8cfc2', '#d9202e', 2, 8, { pitch: '#2166b8', awn: '#ffc428' }));
{
  const b = new Builder();
  for (let i = 0; i < 4; i++)
    b.box(i % 2 ? '#b5563c' : '#c96a4a', 14 - i * 2.2, 1.1, 14 - i * 2.2, 0, 0.5 + i * 1.1 - 0.3, 0);
  let y = 4.2,
    w = 6;
  for (let i = 0; i < 3; i++) {
    b.box('#a33a28', w, 2.6, w, 0, y + 1.3, 0).box('#ffc428', 1.2, 1.9, w + 0.1, 0, y + 1, 0);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) b.box('#5e2a18', 0.3, 2.6, 0.3, x * w * 0.62, y + 1.3, z * w * 0.62);
    b.roof('#7b2b20', w * 2, 2.3, w * 2, 0, y + 2.5, 0).box(
      '#ffc428',
      w * 2.02,
      0.16,
      w * 2.02,
      0,
      y + 2.5,
      0,
    );
    y += 3.6;
    w *= 0.72;
  }
  b.cone('#ffcf2e', 0.6, 2.6, 0, y + 1.6, 0).ball('#ffcf2e', 0.5, 0, y + 0.7, 0);
  define('pagoda', b);
}
{
  const b = new Builder();
  for (let i = 0; i < 3; i++)
    b.box(i % 2 ? '#fff' : '#f7ead2', 38 - i * 6, 1.6, 38 - i * 6, 0, 0.6 + i * 1.6, 0);
  b.add(new THREE.SphereGeometry(12, 28, 12, 0, PI * 2, 0, PI / 2), '#ffffff', 0, 4.8, 0, 0, 0, 0, 1, 0.86, 1)
    .tor('#ffb81f', 11.6, 0.35, 0, 6.6, 0, PI / 2)
    .box('#ffc428', 6, 4.6, 6, 0, 17.2, 0)
    .box('#d9202e', 6.8, 0.5, 6.8, 0, 19.6, 0);
  for (let i = 0; i < 4; i++) {
    const g = new Builder(),
      a = (i * PI) / 2;
    const put = (c, x, y, sx, sy, z) =>
      b.add(
        new THREE.SphereGeometry(1, 14, 8),
        c,
        sin(a) * z + cos(a) * x,
        y,
        cos(a) * z - sin(a) * x,
        0,
        a,
        0,
        sx,
        sy,
        0.12,
      );
    for (const x of [-1.4, 1.4]) {
      put('#fff', x, 17.6, 1.05, 0.5, 3);
      put('#1c62d1', x, 17.6, 0.45, 0.45, 3.06);
      put('#101020', x, 17.6, 0.22, 0.22, 3.12);
      put('#d9202e', x, 18.4, 1.2, 0.16, 3);
    }
    put('#d9202e', 0, 16.4, 0.22, 0.7, 3);
    put('#d9202e', 0.25, 15.8, 0.4, 0.16, 3);
  }
  for (let i = 0; i < 11; i++)
    b.box(i % 2 ? '#ffb81f' : '#ffd95a', 5 - i * 0.4, 0.62, 5 - i * 0.4, 0, 20.1 + i * 0.62, 0);
  b.cyl('#ffcf2e', 1.6, 1.9, 0.4, 0, 27.2, 0).cone('#ffcf2e', 0.7, 2.4, 0, 28.6, 0);
  define('stupa', b);
  const f = new Builder();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.4;
    flags(f, [0, 27.4, 0], [cos(a) * 21, 3, sin(a) * 21], 3, 26, 1);
  }
  define('stupaflags', f, { mat: flagMaterial });
}
define(
  'chorten',
  new Builder()
    .box('#fff', 3, 1.4, 3, 0, 0.4, 0)
    .box('#f3e3c2', 2.3, 0.8, 2.3, 0, 1.5, 0)
    .ball('#fff', 1.05, 0, 2.5, 0)
    .box('#ffc428', 0.9, 0.7, 0.9, 0, 3.6, 0)
    .cone('#ffb81f', 0.45, 1.7, 0, 4.8, 0),
);
{
  const p = new Builder(),
    f = new Builder();
  for (const x of [-9, 9]) p.cyl('#e02433', 0.1, 0.14, 12, x, 3, 0).ball('#ffcf2e', 0.24, x, 9.1, 0);
  define('fpole', p);
  flags(f, [-9, 9, 0], [9, 9, 0], 2, 20);
  define('fline', f, { mat: flagMaterial });
  const q = new Builder();
  for (let i = 0; i < 3; i++) flags(q, [0, 8, 0], [(i - 1) * 9, 0.6, 8 - abs(i - 1) * 3], 1, 12, 0.6);
  q.cyl('#eee', 0.07, 0.1, 8.4, 0, 4, 0);
  define('fmast', q, { mat: flagMaterial });
}
define(
  'stall',
  new Builder()
    .box('#8c5a2b', 3, 0.9, 1.4, 0, 0.45, 0)
    .box('#e02433', 3.4, 0.12, 2.2, 0, 2.4, 0, 0.15)
    .box('#fff', 0.7, 0.14, 2.22, -0.7, 2.41, 0, 0.15)
    .box('#fff', 0.7, 0.14, 2.22, 0.7, 2.41, 0, 0.15)
    .cyl('#6b3a20', 0.05, 0.05, 2.4, -1.5, 1.2, -0.8)
    .cyl('#6b3a20', 0.05, 0.05, 2.4, 1.5, 1.2, -0.8)
    .cyl('#6b3a20', 0.05, 0.05, 2.4, -1.5, 1.2, 0.8)
    .cyl('#6b3a20', 0.05, 0.05, 2.4, 1.5, 1.2, 0.8)
    .ball('#ff8a1c', 0.28, -1, 1.05, 0)
    .ball('#ff8a1c', 0.28, -0.5, 1.05, 0.2)
    .ball('#ffd23f', 0.28, 0, 1.05, 0)
    .ball('#e02433', 0.26, 0.5, 1.05, 0.1)
    .ball('#5cb835', 0.3, 1, 1.05, 0),
);
define(
  'pole',
  new Builder()
    .cyl('#77706a', 0.12, 0.17, 8, 0, 4, 0)
    .box('#77706a', 2.2, 0.14, 0.14, 0, 7.2, 0)
    .box('#4c5866', 0.5, 0.8, 0.5, 0.3, 5.9, 0)
    .ball('#f0f0f0', 0.12, -0.9, 7.4, 0)
    .ball('#f0f0f0', 0.12, 0.9, 7.4, 0),
);
