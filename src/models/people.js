import { PI } from '../core/math.js';
import { Builder, define } from './builder.js';

export function person(b, o) {
  const { shirt = '#e23b3b', leg = '#2b3f7a', skin = '#c98a5b', hat = '#333', big = 1 } = o;
  const f = big;
  b.box(leg, 0.2 * f, 0.8, 0.24 * f, -0.15, 0.4, 0.12)
    .box(leg, 0.2 * f, 0.8, 0.24 * f, 0.15, 0.4, -0.12)
    .box(shirt, 0.56 * f, 0.72, 0.34 * f, 0, 1.14, 0)
    .ball(skin, 0.2, 0, 1.72, 0)
    .ball(hat, 0.215, 0, 1.79, 0.02, 1, 0.75, 1);
  b.box(shirt, 0.16 * f, 0.62, 0.2 * f, -0.37 * f, 1.14, 0.08, 0.3).box(
    shirt,
    0.16 * f,
    0.62,
    0.2 * f,
    0.37 * f,
    1.14,
    -0.08,
    -0.3,
  );
  return b;
}
define('man', person(new Builder(), { shirt: '#f08a1d' }));
define('woman', person(new Builder(), { shirt: '#d11f6b', leg: '#8e1550', hat: '#2a1a12' }));
define('kid', person(new Builder(), { shirt: '#21a7c9', leg: '#d9b13b', hat: '#d9202e' }));
define(
  'trekker',
  person(new Builder(), { shirt: '#e8442e', leg: '#40464f', hat: '#ffd23f' })
    .box('#1f8f6a', 0.5, 0.75, 0.32, 0, 1.25, 0.34)
    .cyl('#ffb52e', 0.12, 0.12, 0.6, 0, 1.72, 0.34, 0, 0, PI / 2)
    .bar('#ddd', 0.025, [0.5, 0, -0.4], [0.42, 1.05, -0.1]),
);
define(
  'porter',
  person(new Builder(), { shirt: '#7a56c2', leg: '#5b4632', hat: '#c23b3b' })
    .cone('#b98545', 0.55, 1.1, 0, 1.45, 0.5, 8, PI, 0, 0)
    .box('#d64545', 0.7, 0.5, 0.55, 0, 2.2, 0.5)
    .box('#2f7fd1', 0.6, 0.35, 0.5, 0.03, 2.6, 0.5),
);
define(
  'climber',
  person(new Builder(), { shirt: '#ff7a1a', leg: '#ffcf24', hat: '#ff7a1a', big: 1.35 })
    .box('#2446a8', 0.55, 0.7, 0.32, 0, 1.25, 0.4)
    .cyl('#f4d03a', 0.11, 0.11, 0.7, 0.16, 1.4, 0.6)
    .ball('#111', 0.13, 0, 1.74, -0.13, 1.2, 0.6, 0.6)
    .bar('#889', 0.03, [0.55, 0, -0.35], [0.5, 1.1, -0.1]),
);
