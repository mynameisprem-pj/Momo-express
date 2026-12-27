import * as THREE from 'three';
import { floor } from '../core/math.js';

const COUNT = 1100;
const BOX = 60;
const wrap = (value, centre) => {
  const q = value - centre + BOX / 2;
  return value - floor(q / BOX) * BOX;
};

/** Snow, rain or dust in a box that follows the camera. */
export class Weather {
  constructor(scene) {
    this.kind = null;
    this.points = new Float32Array(COUNT * 3).map(() => Math.random() * BOX);
    const flakes = new THREE.BufferGeometry();
    flakes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.flakes = new THREE.Points(
      flakes,
      new THREE.PointsMaterial({ transparent: true, depthWrite: false, fog: false }),
    );
    const drops = new THREE.BufferGeometry();
    drops.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 6), 3));
    this.drops = new THREE.LineSegments(
      drops,
      new THREE.LineBasicMaterial({
        color: '#e2f4ff',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        fog: false,
      }),
    );
    this.flakes.frustumCulled = this.drops.frustumCulled = false;
    scene.add(this.flakes, this.drops);
  }

  set(kind) {
    this.kind = kind ?? null;
    this.flakes.material.color.set(kind === 'dust' ? '#f3cf9a' : '#ffffff');
    this.flakes.material.size = kind === 'dust' ? 0.13 : 0.22;
  }

  /** `cover` is 0 to 1; `gust` is the sideways wind the rider feels. */
  update(dt, camera, cover, gust = 0) {
    const rain = this.kind === 'rain';
    this.flakes.visible = !!this.kind && !rain && cover > 0.02;
    this.drops.visible = rain && cover > 0.02;
    if (!this.flakes.visible && !this.drops.visible) return;
    this.flakes.material.opacity = cover * 0.95;
    const c = camera.position;
    const p = this.points;
    const across = (rain ? 3 : this.kind === 'dust' ? 5 : 8) + gust * 3.5;
    const fall = rain ? 46 : this.kind === 'dust' ? 0.8 : 5;
    const { array } = (rain ? this.drops : this.flakes).geometry.attributes.position;
    for (let i = 0; i < COUNT; i++) {
      const o = i * 3;
      p[o] = wrap(p[o] + across * dt, c.x);
      p[o + 1] = wrap(p[o + 1] - (fall + (i % 4)) * dt, c.y);
      p[o + 2] = wrap(p[o + 2] + 2 * dt, c.z);
      if (rain) {
        const k = i * 6;
        array[k] = p[o];
        array[k + 1] = p[o + 1];
        array[k + 2] = p[o + 2];
        array[k + 3] = p[o] - 0.07;
        array[k + 4] = p[o + 1] + 1.1;
        array[k + 5] = p[o + 2];
      } else array.set([p[o], p[o + 1], p[o + 2]], o);
    }
    (rain ? this.drops : this.flakes).geometry.attributes.position.needsUpdate = true;
  }
}
