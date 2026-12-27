import * as THREE from 'three';
import { PI, abs, clamp, cos, ease, floor, max, min, mix, sin } from '../core/math.js';
import { ROAD_HALF_WIDTH, START_DISTANCE } from '../config/constants.js';
import { wind } from '../models/builder.js';
import { createRide } from '../models/rides.js';
import { Particles } from '../world/particles.js';
import { Sky } from '../world/sky.js';
import { Weather } from '../world/weather.js';
import { World } from '../world/world.js';
import { TrafficView } from './traffic-view.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CONFETTI = ['#1c62d1', '#ffffff', '#e02433', '#17a05a', '#ffc928'];
const DUST = {
  city: '#d8c6ad',
  lake: '#d8c6ad',
  jungle: '#c79a6a',
  terrace: '#d6a878',
  desert: '#e8c391',
  alpine: '#d8c6ad',
};
const spread = (a, b) => a + Math.random() * (b - a);
const any = (list) => list[floor(Math.random() * list.length)];

/** Draws a Run: world, vehicle, camera and effects. It never changes the rules. */
export class RideView {
  constructor(stage) {
    this.stage = stage;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 4200);
    this.sky = new Sky(this.scene);
    this.weather = new Weather(this.scene);
    this.traffic = new TrafficView(this.scene);
    this.steam = new Particles(this.scene, 150, true);
    this.bits = new Particles(this.scene, 220, false);
    this.headlight = new THREE.SpotLight('#ffe9b8', 0, 75, 0.5, 0.65, 1.1);
    this.scene.add(this.headlight, this.headlight.target);
    this.scarf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.9, 1, 8),
      new THREE.MeshLambertMaterial({ color: '#17a05a', side: THREE.DoubleSide }),
    );
    this.scarf.geometry.rotateX(PI / 2).translate(0, 0, 0.45);
    this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.eyeGoal = new THREE.Vector3();
    this.lookGoal = new THREE.Vector3();
    this.flying = [];
    this.mode = 'menu';
    this.shake = this.time = this.steamDue = this.dustDue = this.gallop = 0;
    this.idle = {
      s: START_DISTANCE,
      u: -2.8,
      speed: 0,
      lean: 0,
      height: 0,
      temperature: 85,
      hurt: 0,
      boost: 0,
      gust: 0,
      momos: 10,
    };
    stage.onResize((w, h) => {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    });
  }

  load(level) {
    if (this.world?.level === level) return;
    this.world?.dispose();
    this.world = new World(level);
    this.scene.add(this.world.group);
    this.sky.setMood(this.world.mood);
    this.weather.set(level.weather);
    this.run = null;
    this.setMode('menu');
  }

  setRide(id, colour) {
    if (this.ride?.id === id && this.ride.colour === colour) return;
    if (this.ride) {
      this.ride.group.removeFromParent();
      this.ride.dispose();
    }
    this.ride = createRide(id, colour);
    this.scarf.position.set(0.2, id === 'yak' ? 2.6 : 2, 0.35);
    this.ride.tilt.add(this.scarf);
    this.scene.add(this.ride.group);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'menu') this.run = null;
    if (mode === 'menu' || mode === 'ride') this.cut = true;
  }

  start(run) {
    this.run = run;
    this.flying = [];
    this.shake = 0;
    this.steam.clear();
    this.bits.clear();
    this.setMode('ride');
  }

  /** React to something the rules reported. */
  handle(type, data) {
    const { run } = this;
    const { route } = this.world;
    const at = [route.x(run.s) + run.u, route.y(run.s) + run.height, -run.s];
    const burst = (count, colours, lift = 1.5) => {
      for (let i = 0; i < count; i++)
        this.bits.emit({
          at: [at[0], at[1] + lift, at[2] - 1.5],
          v: [spread(-5, 5), spread(1, 7), -run.speed * 0.8 + spread(-4, 4)],
          life: 0.7,
          size: spread(0.08, 0.17),
          gravity: 13,
          colour: any(colours),
        });
    };
    if (type === 'crash' || type === 'blocked') {
      this.shake = calm ? 0 : 1;
      burst(16, ['#ffc42e', '#fff', '#d9202e', '#8c5a2b'], 1);
      if (type === 'crash')
        this.flying.push({
          p: new THREE.Vector3(at[0], at[1] + 2, at[2]),
          v: new THREE.Vector3(spread(-4, 4), 8, -spread(4, 9)),
          life: 2.2,
          spin: 0,
        });
    } else if (type === 'pickup') {
      const colours = {
        coin: ['#ffc21c', '#ffe680'],
        tea: ['#ffc42e', '#fff'],
        chilli: ['#ff3a20', '#ff9d1e'],
        shield: ['#fff', '#ffe7a0'],
        magnet: ['#d9202e', '#eef2f7'],
      };
      burst(data.item.kind === 'coin' ? 4 : 18, colours[data.item.kind]);
    } else if (type === 'land') burst(8, ['#d8c6ad', '#fff'], 0.3);
    else if (type === 'end') this.setMode(data.reason === 'won' ? 'won' : 'lost');
  }

  /** What to draw when nobody is riding, or after the ride has ended. */
  coast(dt) {
    const { run } = this;
    run.speed = max(0, run.speed - (run.speed * 3 + 8) * dt);
    run.lean *= 1 - min(1, 5 * dt);
    run.hurt = 0;
    run.height = max(0, run.height - 6 * dt);
    const { route } = this.world;
    if (this.mode === 'won') {
      run.speed = min(run.speed, 12);
      run.s = min(route.length + 2, run.s + run.speed * dt * 0.15);
      run.u = mix(run.u, 0.8, ease(2, dt));
      if (Math.random() < dt * 50)
        this.bits.emit({
          at: [
            route.x(route.length) + spread(-7, 7),
            route.y(route.length) + spread(6, 10),
            -route.length - spread(-3, 9),
          ],
          v: [spread(-1, 1), -1, spread(-1, 1)],
          life: 2.2,
          size: spread(0.07, 0.14),
          gravity: 1.5,
          colour: any(CONFETTI),
        });
    } else run.s += run.speed * dt;
  }

  update(dt) {
    this.time += dt;
    wind.value = this.time;
    if (this.run && (this.mode === 'won' || this.mode === 'lost')) this.coast(dt);
    this.effects(dt, this.run ?? this.idle);
    this.draw(dt, this.run ?? this.idle);
  }

  effects(dt, r) {
    const { route } = this.world;
    this.shake = max(0, this.shake - dt * 2.4);
    if (r.offroad && r.speed > 6 && !calm) this.shake = max(this.shake, 0.16);
    const x = route.x(r.s) + r.u;
    const y = route.y(r.s) + r.height;
    const [sx, sy, sz] = this.ride.steam;
    this.steamDue += (dt * max(0, r.temperature - 34)) / 2.6;
    while (this.steamDue > 1) {
      this.steamDue--;
      this.steam.emit({
        at: [x + sx + spread(-0.3, 0.3), y + sy + 0.05, -r.s + sz],
        v: [spread(-0.3, 0.3), spread(1.4, 2.4), -r.speed * 0.9],
        life: spread(0.45, 0.8),
        size: spread(0.13, 0.2),
        gravity: -0.6,
        grow: 1.1,
      });
    }
    const { biome } = route.segmentAt(r.s);
    this.dustDue += dt * r.speed * 0.6;
    if (r.speed > 5 && this.dustDue > 1 && r.height < 0.1) {
      this.dustDue = 0;
      const rain = this.weather.kind === 'rain';
      this.steam.emit({
        at: [x + spread(-0.2, 0.2), y + 0.2, -r.s + 1],
        v: [spread(-1, 1), spread(0.6, 1.4), -r.speed * 0.6],
        life: 0.42,
        size: rain ? 0.26 : 0.18,
        grow: 1,
        colour: rain ? '#d8ecf5' : (DUST[biome] ?? '#ffffff'),
      });
    }
    if (r.boost > 0 || (this.ride.id === 'rocket' && r.speed > 30)) {
      for (const side of this.ride.id === 'rocket' ? [-0.56, 0.56] : [0.35])
        this.bits.emit({
          at: [x + side, y + 0.55, -r.s + 1.5],
          v: [spread(-1, 1), spread(0, 1), -r.speed * 0.5],
          life: 0.3,
          size: spread(0.1, 0.2),
          colour: any(['#ff3a20', '#ffb01e', '#ffe14a']),
        });
    }
    for (const f of this.flying) {
      f.life -= dt;
      f.spin += dt * 9;
      f.v.y -= 18 * dt;
      f.p.addScaledVector(f.v, dt);
      const floorY = route.y(-f.p.z) + 0.25;
      if (f.p.y < floorY && !route.gapNear(-f.p.z)) {
        f.p.y = floorY;
        f.v.set(f.v.x * 0.6, f.v.y * -0.5, f.v.z * 0.6);
      }
    }
    this.flying = this.flying.filter((f) => f.life > 0);
    this.weather.update(dt, this.camera, this.world.weatherCover(r.s), r.gust);
  }

  draw(dt, r) {
    const { world, time, ride, camera } = this;
    const { route } = world;
    const at = { x: route.x(r.s) + r.u, y: route.y(r.s) + r.height, z: -r.s };
    const { group, tilt, wheels, legs } = ride;
    world.scenery.update(r.s);

    group.position.set(at.x, at.y + (r.speed > 2 && r.height < 0.1 ? sin(time * 31) * 0.012 : 0), at.z);
    group.rotation.set(
      route.pitch(r.s) + (r.height > 0.05 ? clamp((r.rise ?? 0) * 0.035, -0.25, 0.3) : 0),
      route.yaw(r.s) - r.lean * 0.22,
      0,
      'YXZ',
    );
    tilt.rotation.z =
      -r.lean * (ride.id === 'yak' || ride.id === 'tempo' ? 0.2 : 0.42) +
      (r.hurt > 1.2 && !calm ? sin(r.hurt * 26) * 0.25 : 0);
    group.visible = !(r.hurt > 0 && r.hurt < 1.3 && floor(r.hurt * 11) % 2);
    for (const w of wheels) w.rotation.x -= (r.speed * dt) / w.userData.radius;
    this.gallop += dt * min(16, r.speed * 0.6);
    const stride = min(1, r.speed / 15);
    for (const leg of legs) leg.rotation.x = sin(this.gallop + leg.userData.phase) * 0.85 * stride;
    if (legs.length) {
      tilt.position.y = abs(sin(this.gallop)) * 0.16 * stride;
      tilt.rotation.x = sin(this.gallop) * 0.05 * stride;
    }
    this.waveScarf(r.speed);

    this.headlight.intensity = world.mood.dark ? 260 : 0;
    this.headlight.position.set(at.x, at.y + 2.2, at.z - 1);
    this.headlight.target.position.set(route.x(r.s + 24), route.y(r.s + 24), at.z - 24);

    this.traffic.begin();
    if (this.run) this.traffic.draw(this.run, time);
    for (const f of this.flying) this.traffic.put('momo', f.p.x, f.p.y, f.p.z, f.spin, f.spin, 0, 1.5);
    this.greet(r);
    this.traffic.end();

    this.moveCamera(dt, r, at);
    this.sky.update(route, r.s, at, camera, time);
    this.steam.update(dt, camera);
    this.bits.update(dt, camera);
    this.stage.renderer.render(this.scene, camera);
  }

  waveScarf(speed) {
    const p = this.scarf.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const q = p.getZ(i);
      p.setX(i, (i % 2 ? 0.1 : -0.1) + sin(this.time * 11 - q * 6) * 0.13 * q);
      p.setY(i, -q * (0.75 - min(0.7, speed / 40)) + sin(this.time * 13 - q * 7) * 0.12 * q);
    }
    p.needsUpdate = true;
  }

  greet(r) {
    const { customer, route } = this.world;
    const happy = this.mode === 'won';
    const s = route.length + 7;
    customer.group.position.y = route.y(s) + (happy ? abs(sin(this.time * 6)) * 0.8 : 0);
    customer.arm.rotation.z = -0.7 + sin(this.time * (happy ? 14 : 6)) * 0.45;
    if (!happy) return;
    for (let i = 0; i < r.momos; i++) {
      const a = this.time * 1.6 + (i * PI * 2) / r.momos;
      this.traffic.put(
        'momo',
        route.x(s) - 1.6 + cos(a) * 1.9,
        route.y(s) + customer.height + 1.5 + sin(this.time * 3 + i) * 0.2,
        -s + sin(a) * 1.2,
        0,
        this.time + i,
        0,
        1.3,
      );
    }
  }

  moveCamera(dt, r, at) {
    const { eye, look, eyeGoal, lookGoal, camera, mode, time } = this;
    const { route } = this.world;
    const wide = camera.aspect > 1.05;
    let fov = 60;
    if (mode === 'menu') {
      const a = calm ? 0.2 : 0.2 + sin(time * 0.22) * 0.1;
      if (wide) {
        eyeGoal.set(at.x + sin(a) * 9.5, at.y + 2.3 + sin(time * 0.3) * 0.2, at.z + cos(a) * 8.6);
        lookGoal.set(at.x - 3.6 + a * 3, at.y + 4.3, at.z - 14);
      } else {
        eyeGoal.set(at.x + 2.6, at.y + 2.8, at.z + 10.5);
        lookGoal.set(at.x + 1.1, at.y + 2.4, at.z - 14);
      }
      fov = wide ? 56 : 68;
    } else if (mode === 'won') {
      const a = 0.35 + sin(time * 0.35) * 0.4;
      const end = route.length;
      eyeGoal.set(route.x(end) + sin(a) * 10, route.y(end) + 3.4, -end + cos(a) * 9.5);
      lookGoal.set(route.x(end) + 0.3, route.y(end) + 2.9, -end - 5);
      if (!wide) fov = 74;
    } else {
      const back = r.s - 7.6;
      const front = r.s + 12;
      const u = clamp(r.u, -ROAD_HALF_WIDTH - 2, ROAD_HALF_WIDTH + 2);
      eyeGoal.set(
        route.x(back) + u * 0.88,
        max(route.y(back), at.y - r.height - 3.2) + 3.85 + r.height * 0.6,
        -back,
      );
      lookGoal.set(route.x(front) + u * 0.72, route.y(front) + 1.5 + r.height * 0.45, -front);
      fov = 60 + min(r.speed, 60) * 0.14 + (r.boost ? 7 : 0) + (wide ? 0 : 9);
    }
    const follow = mode === 'ride';
    const k = this.cut ? 1 : ease(follow ? 13 : 2.6, dt);
    eye.lerp(eyeGoal, k);
    look.lerp(lookGoal, k);
    if (follow) {
      // Never lag along the road, only sideways and in height.
      eye.z = eyeGoal.z;
      look.z = lookGoal.z;
    }
    camera.position.copy(eye);
    if (this.shake) {
      camera.position.x += (Math.random() - 0.5) * this.shake * 0.7;
      camera.position.y += (Math.random() - 0.5) * this.shake * 0.7;
    }
    camera.lookAt(look);
    if (follow && !calm) camera.rotation.z -= r.lean * 0.035;
    camera.fov = this.cut ? fov : mix(camera.fov, fov, min(1, 5 * dt));
    camera.updateProjectionMatrix();
    this.cut = false;
  }
}
