import * as THREE from 'three';
import { PI, abs, cos, sin } from '../core/math.js';
import { Builder, define, glow } from './builder.js';

define(
  'tree',
  new Builder()
    .cyl('#7a4a2a', 0.22, 0.32, 2.8, 0, 1, 0)
    .ball('#3f9d3b', 1.7, 0, 3.5, 0, 1, 0.9, 1, 8)
    .ball('#5fbb45', 1.25, 0.8, 4.3, 0.3, 1, 0.85, 1, 8)
    .ball('#358a37', 1.2, -0.9, 3.9, -0.4, 1, 0.9, 1, 8),
);
{
  const b = new Builder()
    .cyl('#6b4028', 0.2, 0.3, 2.4, 0, 0.9, 0)
    .ball('#2f7d3a', 1.7, 0, 3.1, 0, 1.1, 0.85, 1.1, 8);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      y = 2.7 + (i % 5) * 0.42,
      r = 1.75 - abs(y - 3) * 0.55;
    b.ball(i % 3 ? '#e8203f' : '#ff5f8f', 0.34, cos(a) * r, y, sin(a) * r, 1, 1, 1, 6);
  }
  define('rhodo', b);
}
{
  const b = new Builder().cyl('#5b3a26', 0.2, 0.3, 2.4, 0, 0.8, 0, 0, 0, 0, 6),
    g = ['#1f6f4a', '#278257', '#319666'];
  for (let i = 0; i < 3; i++) b.cone(g[i], 1.9 - i * 0.45, 2.6, 0, 2.5 + i * 1.5, 0, 7);
  define('pine', b);
  const c = new Builder().cyl('#5b3a26', 0.2, 0.3, 2.4, 0, 0.8, 0, 0, 0, 0, 6);
  for (let i = 0; i < 3; i++)
    c.cone(g[i], 1.9 - i * 0.45, 2.6, 0, 2.5 + i * 1.5, 0, 7).cone(
      '#fff',
      1.15 - i * 0.27,
      1.5,
      0,
      3.12 + i * 1.5,
      0,
      7,
    );
  define('snowpine', c);
}
define(
  'rockA',
  new Builder().rock('#8d8595', 1.6, 0, 0.6, 0, 1.2, 0.9, 1).rock('#a59dad', 0.9, 1.4, 0.3, 0.8),
);
define(
  'rockS',
  new Builder().rock('#6f7088', 2, 0, 0.7, 0, 1.2, 1.1, 1).rock('#fff', 1.6, 0.1, 1.6, 0, 1.25, 0.7, 1.05),
);
define(
  'iceT',
  new Builder()
    .add(new THREE.CylinderGeometry(1, 3, 9, 5), '#86cdf2', 0, 3, 0, 0.05, 0, 0.08)
    .add(new THREE.CylinderGeometry(0.6, 2, 6, 5), '#b9e7fc', 2.4, 2, 1, 0, 1, -0.12)
    .add(new THREE.CylinderGeometry(1.05, 1.3, 0.8, 5), '#fff', -0.35, 7.3, 0.2, 0.05, 0, 0.08),
);
const tent = (c) =>
  new Builder()
    .add(new THREE.SphereGeometry(1.7, 10, 6, 0, PI * 2, 0, PI / 2), c, 0, 0, 0, 0, 0, 0, 1, 0.85, 1.2)
    .add(new THREE.CircleGeometry(0.75, 12), '#40262e', 0, 0.55, 2.02, -0.35)
    .tor('#fff', 1.72, 0.05, 0, 0.02, 0, 0, 0, 0);
define('tentY', tent('#ffc21c'));
define('tentR', tent('#f0502c'));
define('tentB', tent('#2387e0'));
define(
  'bush',
  new Builder()
    .ball('#ffb11f', 0.5, 0, 0.4, 0, 1, 0.8, 1, 7)
    .ball('#ff8a1c', 0.4, 0.5, 0.35, 0.2, 1, 0.8, 1, 7)
    .ball('#4fa83d', 0.55, -0.4, 0.2, 0.1, 1, 0.7, 1, 7),
);
define(
  'rail',
  new Builder()
    .bar('#c7ccd6', 0.05, [0, 1.5, -2.5], [0, 1.5, 2.5])
    .bar('#c7ccd6', 0.05, [0, 0.8, -2.5], [0, 0.8, 2.5])
    .cyl('#8c5a2b', 0.08, 0.08, 1.7, 0, 0.75, 0),
);
define(
  'rung',
  new Builder()
    .box('#d5dce6', 12.6, 0.16, 0.5, 0, 0.05, 0)
    .box('#eef3f8', 0.25, 0.3, 2.6, -6, 0.05, 0)
    .box('#eef3f8', 0.25, 0.3, 2.6, 6, 0.05, 0),
);
define(
  'tower',
  new Builder()
    .box('#d9202e', 1, 14, 1, -7, 4, 0)
    .box('#d9202e', 1, 14, 1, 7, 4, 0)
    .box('#ffc428', 15.4, 0.9, 1.1, 0, 10.6, 0)
    .ball('#ffc428', 0.8, -7, 11.6, 0)
    .ball('#ffc428', 0.8, 7, 11.6, 0),
);

{
  const sal = new Builder().cyl('#6e4a30', 0.28, 0.42, 9, 0, 3.5, 0);
  for (const [x, y, z, r] of [
    [0, 9.4, 0, 2.3],
    [1.3, 8.4, 0.4, 1.6],
    [-1.3, 8.7, -0.5, 1.7],
    [0.2, 10.7, 0.2, 1.5],
  ])
    sal.ball(y > 9 ? '#4fa03a' : '#3a8433', r, x, y, z, 1, 0.75, 1, 8);
  define('sal', sal);
  const palm = new Builder().bar('#8a6a48', 0.2, [0, -0.5, 0], [0.5, 5.6, 0]);
  for (let i = 0; i < 8; i++)
    palm.add(
      new THREE.ConeGeometry(0.45, 3.2, 4),
      i % 2 ? '#5cb13f' : '#429a37',
      0.5 + cos(i * 0.785) * 1.4,
      5.4,
      sin(i * 0.785) * 1.4,
      sin(i * 0.785) * 1.95,
      0,
      -cos(i * 0.785) * 1.95,
      1,
      1,
      0.35,
    );
  define('palm', palm);
  const grass = new Builder();
  for (let i = 0; i < 11; i++)
    grass.cone(
      ['#b9b04a', '#8fae3f', '#d6c25a'][i % 3],
      0.16,
      1.9 + (i % 4) * 0.3,
      cos(i * 2.4) * 0.12 * i,
      0.8,
      sin(i * 2.4) * 0.12 * i,
      4,
      sin(i) * 0.25,
      0,
      cos(i) * 0.25,
    );
  define('grass', grass);
}
define(
  'termite',
  new Builder().cone('#a8683c', 0.9, 2.4, 0, 0.9, 0, 7).cone('#b97a4a', 0.55, 1.6, 0.6, 0.5, 0.3, 6),
);
define(
  'boat',
  new Builder()
    .add(
      new THREE.SphereGeometry(1, 12, 6, 0, PI * 2, PI / 2, PI / 2),
      '#e8442e',
      0,
      0.55,
      0,
      0,
      0,
      0,
      0.75,
      0.7,
      2.6,
    )
    .box('#ffd23f', 1.35, 0.1, 4.6, 0, 0.55, 0)
    .box('#1c74c9', 1.1, 0.12, 0.4, 0, 0.75, 0.8)
    .box('#1c74c9', 1.1, 0.12, 0.4, 0, 0.75, -0.8)
    .bar('#8c5a2b', 0.05, [0.4, 0.8, 0.2], [2.3, 0.1, 0.8]),
);
define(
  'cairn',
  new Builder()
    .rock('#b0764a', 0.9, 0, 0.35, 0, 1.2, 0.6, 1)
    .rock('#c98f60', 0.65, 0.05, 1, 0, 1.1, 0.6, 1)
    .rock('#a8693f', 0.45, 0, 1.5, 0, 1.1, 0.6, 1)
    .rock('#d6a272', 0.28, 0, 1.85, 0),
);
define(
  'spire',
  new Builder()
    .add(new THREE.CylinderGeometry(0.9, 2.6, 11, 7), '#d98d55', 0, 4, 0, 0.04)
    .add(new THREE.CylinderGeometry(0.6, 1.9, 8, 6), '#c4703f', 2.4, 2.6, 0.8, 0, 1, -0.06)
    .add(new THREE.CylinderGeometry(1.35, 1, 1, 7), '#8c4a2c', 0.1, 9.6, 0.2),
);
define(
  'dune-bush',
  new Builder()
    .ball('#8f8a4a', 0.55, 0, 0.3, 0, 1.2, 0.7, 1, 6)
    .ball('#a8a058', 0.35, 0.6, 0.2, 0.2, 1, 0.8, 1, 6),
);
define(
  'mud-house',
  new Builder()
    .box('#f6efe2', 8, 7, 7, 0, 1.6, 0)
    .box('#a8402c', 8.2, 0.7, 7.2, 0, 5, 0)
    .box('#6e4a30', 8.3, 0.25, 7.3, 0, 5.45, 0)
    .box('#4a2a1c', 1.4, 2.2, 0.12, -1.8, 1.1, 3.52)
    .box('#4a2a1c', 1.2, 1.2, 0.12, 1.6, 2.8, 3.52)
    .box('#a8402c', 1.5, 0.2, 0.2, 1.6, 3.5, 3.55)
    .box('#4a2a1c', 0.12, 1.2, 1.2, 4.02, 2.8, 0)
    .box('#4a2a1c', 0.12, 1.2, 1.2, -4.02, 2.8, 0)
    .cyl('#d9202e', 0.05, 0.05, 2.6, 3.4, 6.5, 2.9)
    .box('#1c62d1', 0.05, 1.6, 0.6, 3.4, 6.9, 2.6),
);
define(
  'lamp',
  new Builder().cyl('#5a4a5a', 0.09, 0.13, 5.4, 0, 2.6, 0).box('#5a4a5a', 0.1, 0.1, 1.5, 0, 5.2, 0.7),
);
define('lamp-lit', new Builder().ball('#ffe9a8', 0.34, 0, 5, 1.35, 1, 0.8, 1, 8), {
  mat: glow,
  cast: false,
  lit: true,
});
{
  const diyas = new Builder();
  for (let i = 0; i < 6; i++)
    diyas
      .cone('#ffb52e', 0.1, 0.34, (i - 2.5) * 0.8, 0.3, 0, 5)
      .ball('#d96a2e', 0.17, (i - 2.5) * 0.8, 0.1, 0, 1, 0.5, 1, 6);
  define('diyas', diyas, { mat: glow, cast: false, lit: true });
}
