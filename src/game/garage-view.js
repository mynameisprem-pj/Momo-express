import * as THREE from 'three';
import { max, sin } from '../core/math.js';
import { Builder, flagMaterial, flags, paint, wind } from '../models/builder.js';
import { createRide } from '../models/rides.js';

/** The showroom: one vehicle on a turntable, framed inside whatever space the panel leaves free. */
export class GarageView {
  constructor(stage) {
    this.stage = stage;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1d8f8a');
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const sun = new THREE.DirectionalLight('#fff2d8', 2.8);
    sun.position.set(-4, 8, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    sun.shadow.normalBias = 0.03;
    this.table = new THREE.Group();
    const room = new Builder()
      .cyl('#ffc42e', 2.6, 2.75, 0.3, 0, -0.16, 0, 0, 0, 0, 48)
      .cyl('#d9202e', 2.76, 2.9, 0.16, 0, -0.32, 0, 0, 0, 0, 48)
      .cyl('#fff6de', 2.3, 2.3, 0.31, 0, -0.15, 0, 0, 0, 0, 48)
      .cyl('#157a76', 40, 40, 0.1, 0, -0.45, 0, 0, 0, 0, 40);
    const floor = new THREE.Mesh(room.geo(), paint);
    floor.receiveShadow = true;
    const bunting = new Builder();
    flags(bunting, [-14, 5.4, -5], [14, 5.4, -5], 1.6, 34, 0.7);
    flags(bunting, [-14, 7.4, -7], [14, 7.4, -7], 1.6, 34, 0.7);
    this.scene.add(
      new THREE.HemisphereLight('#ffffff', '#ffd9a0', 1.9),
      sun,
      floor,
      new THREE.Mesh(bunting.geo(), flagMaterial),
      this.table,
    );
    this.time = 0;
  }

  show(id, colour) {
    if (this.ride?.id === id && this.ride.colour === colour) return;
    if (this.ride) {
      this.ride.group.removeFromParent();
      this.ride.dispose();
      if (this.ride.id !== id) this.time = 0;
    }
    this.ride = createRide(id, colour);
    this.table.add(this.ride.group);
  }

  /** `slot` is the on-screen rectangle the vehicle should sit in. */
  update(dt, slot) {
    this.time += dt;
    wind.value = this.time * 0.6;
    this.table.rotation.y = 0.75 + sin(this.time * 0.45) * 0.9;
    const { width, height, renderer } = this.stage;
    const { camera } = this;
    camera.aspect = width / height;
    // Fit about 5.6 x 4.2 metres inside the slot.
    const perPixel = max(5.8 / max(80, slot.width), 4.3 / max(80, slot.height - 48));
    const distance = (perPixel * height) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 1.25 + distance * 0.2, distance * 0.98);
    camera.lookAt(0, 1.2, 0);
    camera.setViewOffset(
      width,
      height,
      width / 2 - (slot.left + slot.width / 2),
      height / 2 - (slot.top + slot.height / 2 + 24),
      width,
      height,
    );
    renderer.render(this.scene, camera);
  }
}
