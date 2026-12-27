import * as THREE from 'three';
import { PI, max, min, mix } from '../core/math.js';

/** Merges coloured primitives into one geometry, so each model is a single draw call. */
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _c = new THREE.Color(),
  _n = new THREE.Matrix3();
export class Builder {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  add(g, col, x = 0, y = 0, z = 0, rX = 0, rY = 0, rZ = 0, sx = 1, sy = 1, sz = 1) {
    g = g.index ? g.toNonIndexed() : g;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rX, rY, rZ)), _s.set(sx, sy, sz));
    _n.getNormalMatrix(_m);
    const P = g.attributes.position,
      N = g.attributes.normal,
      v = new THREE.Vector3();
    _c.set(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(_m);
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize();
      this.n.push(v.x, v.y, v.z);
      this.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  box(c, w, h, d, x, y, z, a, b, e) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, a, b, e);
  }
  cyl(c, r1, r2, h, x, y, z, a, b, e, n = 10) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z, a, b, e);
  }
  cone(c, r, h, x, y, z, n = 8, a, b, e) {
    return this.add(new THREE.ConeGeometry(r, h, n), c, x, y, z, a, b, e);
  }
  ball(c, r, x, y, z, sx = 1, sy = 1, sz = 1, n = 10) {
    return this.add(new THREE.SphereGeometry(r, n, max(6, n - 3)), c, x, y, z, 0, 0, 0, sx, sy, sz);
  }
  rock(c, r, x, y, z, sx = 1, sy = 1, sz = 1, a = 0.4) {
    return this.add(new THREE.DodecahedronGeometry(r), c, x, y, z, a, a * 2, 0, sx, sy, sz);
  }
  tor(c, r, t, x, y, z, a, b, e) {
    return this.add(new THREE.TorusGeometry(r, t, 8, 18), c, x, y, z, a, b, e);
  }
  bar(c, r, a, b) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length();
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    _e.setFromQuaternion(_q);
    return this.add(
      new THREE.CylinderGeometry(r, r, l, 6),
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      _e.x,
      _e.y,
      _e.z,
    );
  }
  roof(c, w, h, d, x, y, z) {
    const g = new THREE.ConeGeometry(0.7071, 1, 4).toNonIndexed();
    g.rotateY(PI / 4);
    g.scale(w, h, d);
    g.computeVertexNormals();
    return this.add(g, c, x, y + h / 2, z);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Unlit colours, for lamps and lit windows. */
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
export const wind = { value: 0 };
export const flagMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
flagMaterial.onBeforeCompile = (s) => {
  s.uniforms.tm = wind;
  s.vertexShader =
    'uniform float tm;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.z+=sin(tm*7.+position.x*1.7+position.y*2.)*.16;transformed.y+=sin(tm*5.+position.x*1.3)*.05;',
    );
};
export const FLAG_COLOURS = ['#1c62d1', '#ffffff', '#e02433', '#17a05a', '#ffc928'],
  quad = new THREE.PlaneGeometry(1, 1);

/** A sagging string of prayer flags between two points. */
export function flags(b, a, c, sag, n, sz = 0.8) {
  const f = (t, k) => mix(a[k], c[k], t) - (k === 1 ? sag * 4 * t * (1 - t) : 0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    b.add(
      quad,
      FLAG_COLOURS[i % 5],
      f(t, 0),
      f(t, 1) - sz * 0.5,
      f(t, 2),
      0,
      -Math.atan2(c[2] - a[2], c[0] - a[0]),
      0,
      sz * 0.85,
      sz,
      1,
    );
    if (i % 2 === 0) {
      const q = t + 2 / n;
      b.bar(
        '#f5ead0',
        0.03,
        [f(t, 0), f(t, 1), f(t, 2)],
        [f(min(1, q), 0), f(min(1, q), 1), f(min(1, q), 2)],
      );
    }
  }
  return b;
}

/** Every model in the game, by name. */
export const models = {};
/** Register a model by name. `lit` marks things that only appear after dark. */
export function define(name, builder, options = {}) {
  models[name] = {
    geometry: builder.geo(),
    material: options.mat ?? paint,
    cast: options.cast !== false,
    lit: !!options.lit,
  };
}
