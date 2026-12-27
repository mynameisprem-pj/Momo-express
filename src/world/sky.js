import * as THREE from 'three';
import { PI, abs, clamp, cos, createRng, floor, hash, mix, sin, smooth } from '../core/math.js';
import { Builder } from '../models/builder.js';
import { skyColour } from './moods.js';

const uniforms = {
  top: { value: new THREE.Color() },
  horizon: { value: new THREE.Color() },
  sun: { value: new THREE.Vector3(-0.5, 0.35, -0.8).normalize() },
  night: { value: 0 },
  disc: { value: 1 },
};
const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms,
  vertexShader:
    'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform vec3 top, horizon, sun; uniform float night, disc; varying vec3 d;
    float rand(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    void main(){
      vec3 n = normalize(d);
      vec3 c = mix(horizon, top, smoothstep(-.02, .5, n.y));
      float s = max(dot(n, sun), 0.);
      c += mix(vec3(1., .85, .55), vec3(.55, .65, 1.), night) * (pow(s, 14.) * .22 + smoothstep(.9984, .9988, s)) * disc;
      vec3 cell = floor(n * 130.), local = fract(n * 130.) - .5;
      float star = step(.985, rand(cell)) * smoothstep(.32, .05, length(local));
      c += star * night * smoothstep(.05, .35, n.y);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});

const mountain = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
function peak(radius, height, x, z, seed, rock, snowLine) {
  const geometry = new THREE.ConeGeometry(radius, height, 11, 9, true).toNonIndexed();
  const p = geometry.attributes.position;
  const colours = [];
  const [stone, snow, shade, haze] = [rock, '#ffffff', '#c4d8f6', '#cfe3f4'].map((c) => new THREE.Color(c));
  for (let i = 0; i < p.count; i++) {
    const [X, Y, Z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const t = Y / height + 0.5;
    const k = 1 + (hash(floor(X * 3) + seed, floor(Y * 3) + floor(Z * 3)) - 0.5) * 0.5 * (1 - t * 0.6);
    if (t < 0.98)
      p.setXYZ(i, X * k, Y + (hash(floor(X * 2) + seed, floor(Z * 2)) - 0.5) * height * 0.07, Z * k);
  }
  for (let i = 0; i < p.count; i += 3) {
    const t = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / height + 0.5;
    const r = hash(i, seed);
    const c = stone
      .clone()
      .lerp(r > 0.5 ? snow : shade, t + r * 0.25 > snowLine ? 0.95 : 0.15)
      .lerp(haze, (1 - t) * 0.75);
    for (let j = 0; j < 3; j++) colours.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, mountain);
  mesh.position.set(x, height / 2 - 140, z);
  return mesh;
}

/** Sky, sun, far mountains and clouds. Shared by every map and re-tinted per mood. */
export class Sky {
  constructor(scene) {
    const { range } = createRng(11);
    this.scene = scene;
    scene.fog = new THREE.Fog('#ffffff', 160, 760);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3500, 24, 16), skyMaterial);
    this.dome.renderOrder = -2;
    this.hemisphere = new THREE.HemisphereLight('#dff1ff', '#c9a07a', 1.9);
    this.sun = new THREE.DirectionalLight('#fff0d0', 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 75, bottom: -45, near: 10, far: 260 });

    this.far = new THREE.Group();
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * PI * 2 + 0.1;
      const d = range(1900, 2500);
      const h = range(420, 760) * (abs(sin(a / 2 - PI / 4)) < 0.12 ? 0.75 : 1);
      this.far.add(peak(range(420, 620), h, sin(a) * d, -cos(a) * d, i, '#7f8fc0', 0.42));
    }
    this.everest = new THREE.Group();
    this.everest.add(
      peak(760, 1080, 0, 0, 99, '#5d679f', 0.6),
      peak(480, 740, -560, 120, 55, '#6f7cb0', 0.5),
      peak(500, 790, 590, 60, 77, '#6f7cb0', 0.5),
    );
    this.far.add(this.everest);

    const puff = new Builder();
    for (const [x, y, z, r] of [
      [0, 0, 0, 1.5],
      [1.6, -0.2, 0.2, 1.1],
      [-1.7, -0.25, 0, 1.2],
      [0.6, 0.6, -0.3, 1.1],
      [-0.7, 0.5, 0.3, 1],
      [2.7, -0.45, 0, 0.7],
      [-2.8, -0.45, 0.2, 0.7],
    ])
      puff.ball('#ffffff', r, x, y, z, 1, 0.8, 1, 9);
    this.cloudMaterial = new THREE.MeshLambertMaterial({ emissive: '#b9cbee', fog: false });
    const geometry = puff.geo();
    this.clouds = new THREE.InstancedMesh(geometry, this.cloudMaterial, 26);
    this.sea = new THREE.InstancedMesh(geometry, this.cloudMaterial, 130);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 26; i++) {
      const a = range(0, PI * 2),
        d = range(700, 1500),
        k = range(26, 60);
      this.clouds.setMatrixAt(
        i,
        m.makeScale(k * 1.4, k * 0.7, k).setPosition(sin(a) * d, range(260, 560), cos(a) * d),
      );
    }
    for (let i = 0; i < 130; i++) {
      const a = i * 2.4,
        d = 330 + i * 11,
        k = range(45, 80);
      this.sea.setMatrixAt(
        i,
        m.makeScale(k * 1.5, k * 0.55, k).setPosition(sin(a) * d, range(-20, 6), cos(a) * d),
      );
    }
    this.clouds.frustumCulled = this.sea.frustumCulled = false;
    scene.add(this.dome, this.hemisphere, this.sun, this.sun.target, this.far, this.clouds, this.sea);
  }

  setMood(mood) {
    this.mood = mood;
    const { fog } = this.scene;
    [fog.near, fog.far] = mood.fog;
    this.sun.intensity = mood.sun;
    this.hemisphere.intensity = mood.ambient;
    this.hemisphere.color.set(mood.dark ? '#7f8fdc' : '#dff1ff');
    uniforms.night.value = mood.dark ? 1 : 0;
    uniforms.disc.value = mood.flat ? 0 : 1;
    this.cloudMaterial.color.set(mood.dark ? '#5a63a8' : mood.flat ? '#a9bac2' : '#ffffff');
    this.cloudMaterial.emissiveIntensity = mood.dark ? 0.12 : mood.flat ? 0.3 : 0.62;
  }

  update(route, s, position, camera, time) {
    const { mood } = this;
    skyColour(route, mood, s, 0, uniforms.top.value);
    skyColour(route, mood, s, 1, uniforms.horizon.value);
    this.scene.fog.color.copy(uniforms.horizon.value);
    skyColour(route, mood, s, 2, this.sun.color);
    skyColour(route, mood, s, 3, this.hemisphere.groundColor);

    const c = camera.position;
    const altitude = route.altitude(s);
    const high = smooth(5600, 8849, altitude);
    this.dome.position.copy(c);
    // The far peaks sink as you climb above them, and a sea of clouds rolls in.
    this.far.position.set(c.x * 0.96, c.y - 20 - 420 * high, c.z);
    const near = mix(1750, 1050, clamp((altitude - 1400) / 4500, 0, 1));
    this.everest.position.set(170, -60 - 1300 * smooth(6600, 7700, altitude), -near);
    this.clouds.position.set(c.x, c.y - smooth(5400, 8000, altitude) * 330, c.z);
    this.clouds.rotation.y = time * 0.004;
    const cover = smooth(6700, 7900, altitude);
    this.sea.visible = cover > 0;
    this.sea.position.set(c.x, c.y - 330 + cover * 200, c.z);
    this.sun.position.set(position.x - 34, position.y + 82, position.z + (s > route.length - 160 ? 30 : -12));
    this.sun.target.position.set(position.x, position.y, position.z - 22);
  }
}
