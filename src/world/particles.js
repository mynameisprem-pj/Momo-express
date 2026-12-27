import * as THREE from 'three';
import { max, min } from '../core/math.js';

const colour = new THREE.Color();
const matrix = new THREE.Matrix4();
const scale = new THREE.Vector3();
const still = new THREE.Quaternion();

function softTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  const gradient = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** A fixed ring of particles: `soft` ones are puffs of steam, the rest solid confetti. */
export class Particles {
  constructor(scene, count, soft) {
    this.soft = soft;
    this.next = 0;
    this.list = Array.from({ length: count }, () => ({
      life: 0,
      span: 1,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      size: 0,
      gravity: 0,
      grow: 0,
    }));
    this.mesh = new THREE.InstancedMesh(
      soft ? new THREE.PlaneGeometry(2, 2) : new THREE.IcosahedronGeometry(1, 1),
      soft
        ? new THREE.MeshBasicMaterial({
            map: softTexture(),
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
          })
        : new THREE.MeshLambertMaterial(),
      count,
    );
    this.mesh.setColorAt(0, colour.set('#fff'));
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  emit({ at, v, life, size, gravity = 0, colour: hex = '#ffffff', grow = 0 }) {
    const o = this.list[this.next];
    o.life = o.span = life;
    o.p.set(...at);
    o.v.set(...v);
    Object.assign(o, { size, gravity, grow });
    this.mesh.setColorAt(this.next, colour.set(hex));
    this.mesh.instanceColor.needsUpdate = true;
    this.next = (this.next + 1) % this.list.length;
  }

  update(dt, camera) {
    this.list.forEach((o, i) => {
      o.life -= dt;
      let size = 0;
      if (o.life > 0) {
        o.v.y -= o.gravity * dt;
        o.p.addScaledVector(o.v, dt);
        const t = 1 - o.life / o.span;
        size = o.size * (o.grow ? (1 + t * o.grow) * min(1, (1 - t) * 2.5) : 1 - t * t);
      }
      this.mesh.setMatrixAt(
        i,
        matrix.compose(o.p, this.soft ? camera.quaternion : still, scale.setScalar(max(size, 1e-5))),
      );
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    for (const o of this.list) o.life = 0;
  }
}
