import * as THREE from 'three';
import { PI, cos, sin } from '../core/math.js';
import { Builder, define } from './builder.js';

define(
  'boulder',
  new Builder()
    .rock('#7e7484', 1.25, 0, 0.8, 0, 1.1, 0.95, 1)
    .rock('#978c9c', 0.6, 0.9, 0.35, 0.7)
    .rock('#6b6272', 0.5, -1, 0.3, 0.5),
);
define(
  'snowball',
  new Builder().rock('#ffffff', 1.45, 0, 0, 0).rock('#d3e6ff', 1.38, 0, 0, 0, 1.02, 1, 1.02, 1.1),
);
define(
  'serac',
  new Builder()
    .add(new THREE.CylinderGeometry(0.6, 1.3, 3.2, 5), '#8fd4f5', 0, 1.4, 0, 0.08, 0.3, 0.06)
    .add(new THREE.CylinderGeometry(0.35, 0.8, 2, 5), '#c3ecff', 0.95, 0.8, 0.4, 0, 1, -0.15)
    .add(new THREE.CylinderGeometry(0.62, 0.7, 0.4, 5), '#ffffff', -0.2, 3, 0.13, 0.08, 0.3, 0.06),
);
define(
  'ice',
  new Builder()
    .add(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 11), '#7fd6ff', 0, 0.12, 0, 0, 0, 0, 1, 1, 1.6)
    .add(new THREE.CylinderGeometry(1.4, 1.4, 0.06, 9), '#c4f0ff', 0.2, 0.14, 0.3, 0, 0, 0, 1, 1, 1.6),
  { cast: false },
);
define(
  'tea',
  new Builder()
    .cyl('#fff8e6', 0.55, 0.4, 0.85, 0, 0, 0, 0, 0, 0, 14)
    .cyl('#e02433', 0.56, 0.53, 0.16, 0, 0.2, 0, 0, 0, 0, 14)
    .cyl('#a85a1e', 0.48, 0.48, 0.03, 0, 0.43, 0, 0, 0, 0, 14)
    .tor('#fff8e6', 0.25, 0.08, 0.62, 0, 0),
);
define(
  'chilli',
  new Builder()
    .cone('#e8121f', 0.3, 1.3, 0, -0.15, 0, 9, PI, 0, -0.35)
    .ball('#e8121f', 0.3, -0.22, 0.5, 0)
    .cone('#1f9a3e', 0.24, 0.26, -0.27, 0.72, 0, 7)
    .cyl('#1f9a3e', 0.05, 0.05, 0.4, -0.36, 0.95, 0, 0, 0, 0.4),
);
const momoB = (b, x = 0, y = 0, z = 0, k = 1) => {
  b.ball('#fff2d8', 0.3 * k, x, y, z, 1, 0.75, 1, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    b.ball('#f6dfb6', 0.09 * k, x + cos(a) * 0.15 * k, y + 0.16 * k, z + sin(a) * 0.15 * k, 1, 1.2, 1, 6);
  }
  return b.ball('#fbe9c8', 0.09 * k, x, y + 0.24 * k, z, 1, 1, 1, 6);
};
define('momo', momoB(new Builder()));

define(
  'puddle',
  new Builder()
    .add(new THREE.CylinderGeometry(2, 2, 0.06, 12), '#6b4526', 0, 0.1, 0, 0, 0, 0, 1, 1, 1.4)
    .add(new THREE.CylinderGeometry(1.5, 1.5, 0.06, 10), '#8fb7cf', 0.1, 0.12, 0.2, 0, 0, 0, 1, 1, 1.4),
  { cast: false },
);
define(
  'coin',
  new Builder()
    .cyl('#ffc21c', 0.42, 0.42, 0.1, 0, 0, 0, PI / 2, 0, 0, 16)
    .cyl('#ffe680', 0.29, 0.29, 0.13, 0, 0, 0, PI / 2, 0, 0, 12)
    .box('#e09a00', 0.08, 0.34, 0.16, 0, 0, 0),
  { mat: undefined },
);
define(
  'ramp',
  new Builder()
    .box('#c98a4b', 3.6, 0.16, 3.6, 0, 0.62, 0, 0.36)
    .box('#fff6de', 3.62, 0.17, 0.4, 0, 0.98, -0.95, 0.36)
    .box('#d9202e', 3.62, 0.17, 0.4, 0, 0.62, 0, 0.36)
    .box('#fff6de', 3.62, 0.17, 0.4, 0, 0.26, 0.95, 0.36)
    .box('#8c5a2b', 0.2, 1.2, 0.2, -1.6, 0.5, -1.6)
    .box('#8c5a2b', 0.2, 1.2, 0.2, 1.6, 0.5, -1.6),
);
define(
  'shield',
  new Builder()
    .tor('#ffffff', 0.55, 0.13, 0, 0, 0)
    .tor('#ffe7a0', 0.55, 0.06, 0, 0, 0.12)
    .box('#ffffff', 0.26, 0.8, 0.08, -0.2, -0.8, 0, 0, 0, -0.15)
    .box('#ffffff', 0.26, 0.8, 0.08, 0.2, -0.8, 0, 0, 0, 0.15)
    .box('#ffc428', 0.27, 0.12, 0.1, -0.25, -1.1, 0)
    .box('#ffc428', 0.27, 0.12, 0.1, 0.25, -1.1, 0),
);
define(
  'magnet',
  new Builder()
    .add(new THREE.TorusGeometry(0.48, 0.17, 8, 14, PI), '#d9202e', 0, 0.05, 0)
    .box('#d9202e', 0.34, 0.35, 0.34, -0.48, -0.1, 0)
    .box('#d9202e', 0.34, 0.35, 0.34, 0.48, -0.1, 0)
    .box('#eef2f7', 0.35, 0.25, 0.35, -0.48, -0.38, 0)
    .box('#eef2f7', 0.35, 0.25, 0.35, 0.48, -0.38, 0),
);
