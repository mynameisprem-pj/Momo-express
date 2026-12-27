import * as THREE from 'three';
import { min } from './math.js';

const PRESETS = {
  high: { ratio: 2, shadows: 2048 },
  medium: { ratio: 1.25, shadows: 1024 },
  low: { ratio: 0.8, shadows: 0 },
};
const ORDER = ['high', 'medium', 'low'];

/** Owns the renderer: size, pixel ratio, shadows, and automatic quality on slow devices. */
export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.listeners = new Set();
    this.frames = this.spent = 0;
    addEventListener('resize', () => this.resize());
    this.setQuality('auto');
  }

  setQuality(choice, sun = this.sun) {
    this.choice = choice;
    this.sun = sun;
    this.apply(choice === 'auto' ? 'high' : choice);
  }

  apply(level) {
    this.level = level;
    const { ratio, shadows } = PRESETS[level];
    this.renderer.setPixelRatio(min(devicePixelRatio || 1, ratio));
    if (this.sun) {
      this.sun.castShadow = shadows > 0;
      if (shadows && this.sun.shadow.mapSize.x !== shadows) {
        this.sun.shadow.mapSize.set(shadows, shadows);
        this.sun.shadow.map?.dispose();
        this.sun.shadow.map = null;
      }
    }
    this.frames = this.spent = 0;
    this.resize();
  }

  resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    this.renderer.setSize(this.width, this.height, false);
    for (const listener of this.listeners) listener(this.width, this.height);
  }

  onResize(listener) {
    this.listeners.add(listener);
    listener(this.width, this.height);
  }

  /** In auto mode, step down one preset when 90 frames average under about 38 fps. */
  measure(seconds) {
    if (this.choice !== 'auto' || seconds > 0.3) return;
    this.spent += seconds;
    if (++this.frames < 90) return;
    const slow = this.spent / this.frames > 0.026;
    this.frames = this.spent = 0;
    const next = ORDER[ORDER.indexOf(this.level) + 1];
    if (slow && next) this.apply(next);
  }
}
