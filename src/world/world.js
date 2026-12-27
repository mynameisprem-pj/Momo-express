import * as THREE from 'three';
import { max } from '../core/math.js';
import { Builder, paint } from '../models/builder.js';
import { createCustomer } from '../models/customers.js';
import { fitText, sign } from '../models/signs.js';
import { MOODS } from './moods.js';
import { createRoute } from './route.js';
import { Scenery } from './scenery.js';
import { createTerrain } from './terrain.js';

const GATE_COLOURS = {
  city: '#d9202e',
  jungle: '#168a50',
  lake: '#1c74c9',
  terrace: '#168a50',
  desert: '#c4532a',
  alpine: '#1c5fc4',
  glacier: '#ff7a1a',
  ridge: '#7a2fb0',
};

/** A painted welcome arch over the road, as found at the edge of most Nepali towns. */
function gate(colour, title, note) {
  const b = new Builder();
  for (const x of [-8, 8]) {
    b.box('#fff6de', 1.3, 13, 1.3, x, 3, 0)
      .box(colour, 1.5, 0.8, 1.5, x, 2, 0)
      .box(colour, 1.5, 0.8, 1.5, x, 5, 0)
      .ball('#ffcf2e', 0.8, x, 12.2, 0);
  }
  b.box(colour, 18.6, 0.5, 2, 0, 11.2, 0).roof('#ffc428', 9, 2, 3, 0, 11.4, 0);
  const frame = new THREE.Mesh(b.geo(), paint);
  frame.castShadow = true;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(14.6, 3, 0.5),
    sign(1024, 210, (c, w, h) => {
      c.fillStyle = colour;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 12;
      c.strokeRect(12, 12, w - 24, h - 24);
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      fitText(c, title, 800, 92, w - 90);
      c.fillText(title, w / 2, 110);
      c.fillStyle = '#ffe58a';
      fitText(c, note, 700, 54, w - 90);
      c.fillText(note, w / 2, 172);
    }),
  );
  board.position.y = 9.4;
  const group = new THREE.Group();
  group.add(frame, board);
  group.userData.dispose = () => {
    frame.geometry.dispose();
    board.geometry.dispose();
    board.material.dispose();
  };
  return group;
}

/** Everything that belongs to one map. Build it, ride it, dispose of it. */
export class World {
  constructor(level) {
    this.level = level;
    this.route = createRoute(level);
    this.mood = MOODS[level.mood ?? 'day'];
    this.group = new THREE.Group();
    this.terrain = createTerrain(this.route);
    this.scenery = new Scenery(this.route, { dark: !!this.mood.dark });
    this.customer = createCustomer(level.customer.kind);
    this.gates = [];
    this.group.add(this.terrain, this.scenery.group, this.customer.group);
    this.placeGates();
  }

  placeGates() {
    const { route, level } = this;
    const metres = (n) => `${Math.round(n).toLocaleString('en-US')} m`;
    const place = (object, s, u = 0) => {
      object.position.set(route.x(s) + u, route.y(s), -s);
      object.rotation.y = route.yaw(s);
    };
    const add = (s, colour, title, note) => {
      const arch = gate(colour, title, note);
      place(arch, s);
      this.gates.push(arch);
      this.group.add(arch);
    };
    for (const segment of route.segments.slice(1))
      add(segment.start + 4, GATE_COLOURS[segment.biome], segment.name, metres(segment.altitude));
    const end = route.length;
    // On Everest the sky is the finish arch.
    if (!route.ridgeEnd) add(end + 13, '#d9202e', level.place, metres(level.altitude[1]));
    place(this.customer.group, end + 7, -1.6);
    this.customer.group.rotation.y += 0.15;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.7, 0.25),
      sign(640, 250, (c, w, h) => {
        c.fillStyle = '#1c5fc4';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.fillStyle = '#fff';
        fitText(c, level.customer.name, 800, 100, w - 50);
        c.fillText(level.customer.name, w / 2, 112);
        c.fillStyle = '#ffd23f';
        fitText(c, metres(level.altitude[1]), 800, 90, w - 50);
        c.fillText(metres(level.altitude[1]), w / 2, 210);
      }),
    );
    const posts = new THREE.Mesh(
      new Builder()
        .cyl('#8c5a2b', 0.1, 0.12, 3.4, -1.6, 0, 0)
        .cyl('#8c5a2b', 0.1, 0.12, 3.4, 1.6, 0, 0)
        .geo(),
      paint,
    );
    posts.position.set(0, -1, -0.2);
    board.add(posts);
    board.castShadow = posts.castShadow = true;
    place(board, end + 7, 3.4);
    board.position.y += 2.3;
    board.userData.dispose = () => {
      board.geometry.dispose();
      posts.geometry.dispose();
      board.material.dispose();
    };
    this.gates.push(board);
    this.group.add(board);
  }

  /** How thick the weather is at this point: snow only falls up high on mixed maps. */
  weatherCover(s) {
    if (this.level.weather !== 'snow') return this.level.weather ? 1 : 0;
    const { route } = this;
    const alpine = route.blend(s, (g) => (g.biome === 'alpine' && g.cold ? 0.4 : 0));
    return max(alpine, route.biomeWeight(s, 'ridge'), route.biomeWeight(s, 'glacier') * 0.65);
  }

  dispose() {
    this.group.removeFromParent();
    this.terrain.traverse((o) => o.geometry?.dispose());
    this.scenery.dispose();
    this.customer.dispose();
    for (const item of this.gates) item.userData.dispose();
  }
}
