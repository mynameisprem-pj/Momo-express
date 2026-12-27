import {
  COIN_VALUE,
  COLD_TEMPERATURE,
  MAX_TEMPERATURE,
  MOMOS_PER_BOX,
  PAR_SPEED,
  ROAD_HALF_WIDTH as W,
  START_DISTANCE,
  START_TEMPERATURE,
  TEA_WARMTH,
} from '../config/constants.js';
import { HAZARDS } from '../config/biomes.js';
import { abs, clamp, ease, max, min, mix, sin } from '../core/math.js';
import { createCourse } from './course.js';

const GRAVITY = 22;
const HORN_COOLDOWN = 2.5;

/**
 * One delivery: all rules and movement, with no drawing, sound or DOM.
 * `update` takes the time step and controls; `emit` tells the outside what happened.
 */
export class Run {
  constructor({ route, stats, rng, emit = () => {} }) {
    Object.assign(this, { route, stats, emit, level: route.level });
    this.items = createCourse(route, rng);
    this.first = 0;
    this.coolRate = this.level.chill / (route.length / PAR_SPEED);
    this.status = 'riding';
    Object.assign(this, {
      s: START_DISTANCE,
      u: -2.8,
      speed: 0,
      drift: 0,
      lean: 0,
      height: 0,
      rise: 0,
      temperature: START_TEMPERATURE,
      momos: MOMOS_PER_BOX,
      armour: stats.armour,
      shield: false,
      time: 0,
      hurt: 0,
      boost: 0,
      slide: 0,
      magnet: 0,
      horn: 0,
      gust: 0,
      coins: 0,
      crashes: 0,
      teas: 0,
      jumps: 0,
      shooed: 0,
      nearMisses: 0,
      combo: 0,
      comboTime: 0,
      bonus: 0,
      segment: 0,
      hint: 0,
    });
  }

  get airborne() {
    return this.height > 0.02;
  }

  update(dt, controls) {
    if (this.status !== 'riding') return;
    this.time += dt;
    for (const timer of ['hurt', 'boost', 'slide', 'magnet', 'horn']) this[timer] = max(0, this[timer] - dt);
    if (this.comboTime > 0 && (this.comboTime -= dt) <= 0) this.combo = 0;
    if (controls.horn && !this.horn) this.honk();
    this.move(dt, controls);
    this.temperature -= this.coolRate * this.stats.warmth * mix(0.85, 1.15, this.route.climb(this.s)) * dt;
    this.announce();
    this.touchItems(dt);
    if (this.status !== 'riding') return;
    if (this.temperature <= COLD_TEMPERATURE) {
      this.temperature = COLD_TEMPERATURE - 1;
      this.end('cold');
    } else if (this.s >= this.route.length) {
      this.s = this.route.length;
      this.end('won');
    }
  }

  move(dt, { left, right, gas, brake }) {
    const { route, stats } = this;
    const bridge = route.gapNear(this.s);
    const offroad = abs(this.u) > W + 0.2 && !bridge && !this.airborne;
    let top = this.boost ? stats.speed * 1.35 : stats.speed;
    if (offroad) top *= stats.offroad;
    if (brake) this.speed -= 44 * dt;
    else if (this.speed > top) this.speed -= (offroad ? 34 : 14) * dt;
    else if (gas || this.boost) {
      this.speed = min(
        top,
        this.speed + (this.boost ? 40 : stats.accel * (1 - (0.55 * this.speed) / top)) * dt,
      );
    } else this.speed -= 5 * dt;
    this.speed = max(0, this.speed);
    this.offroad = offroad;

    const wind = this.level.wind ?? 0;
    this.gust = wind
      ? wind * sin(this.time * 0.55) * max(0, sin(this.time * 1.3 + 1)) * min(1, this.speed / 20)
      : 0;
    const steer = clamp((right || 0) - (left || 0), -1, 1);
    const target = steer * 14.5 * stats.grip ** 0.5 * min(1, this.speed / 14);
    const grip = this.airborne ? 2 : this.slide ? 1.3 : 8.5 * stats.grip;
    this.drift += (target - this.drift) * ease(grip, dt);
    const pull = -route.curve(this.s) * min(this.speed, 44) ** 2 * 0.32;
    this.u += (this.drift + this.gust + (this.airborne ? 0 : pull)) * dt;
    const limit = bridge ? W - 0.6 : W + 3;
    if (abs(this.u) > limit) {
      this.u = Math.sign(this.u) * limit;
      this.drift = 0;
    }
    this.lean = mix(this.lean, this.drift / 15, ease(10, dt));
    this.s += (this.speed * dt) / route.stretch(this.s);

    if (this.airborne || this.rise > 0) {
      this.rise -= GRAVITY * dt;
      this.height += this.rise * dt;
      if (this.height <= 0) {
        this.height = this.rise = 0;
        this.emit('land', {});
      }
    }
  }

  announce() {
    const segment = this.route.segmentAt(this.s);
    if (segment.index !== this.segment) {
      this.segment = segment.index;
      this.emit('segment', { segment });
    }
    const hint = this.level.hints?.[this.hint];
    if (hint && this.s >= hint.at) {
      this.hint++;
      this.emit('hint', hint);
    }
  }

  honk() {
    this.horn = HORN_COOLDOWN;
    let count = 0;
    for (const item of this.items) {
      const ahead = item.s - this.s;
      if (item.gone || !HAZARDS[item.kind]?.living || item.fleeing || ahead < 0 || ahead > 60) continue;
      item.fleeing = true;
      item.vs = 1;
      item.vu = (item.u >= this.u ? 1 : -1) * 7;
      if (abs(item.u + Math.sign(item.vu) * 3) > 9) item.vu *= 0.5;
      count++;
    }
    this.shooed += count;
    this.emit('horn', { count });
  }

  touchItems(dt) {
    // Items are sorted by where they start, and nothing far behind ever catches up.
    while (this.first < this.items.length && this.items[this.first].s < this.s - 60) this.first++;
    for (let i = this.first; i < this.items.length; i++) {
      const item = this.items[i];
      const ahead = item.s - this.s;
      if (item.gone) continue;
      if (ahead > 420) break;
      if (ahead > 300 || ahead < -40) continue;
      if (item.vs || item.vu) {
        item.s += item.vs * dt;
        item.u += item.vu * dt;
        if (item.fleeing) {
          if (abs(item.u) > 8.4) item.vu = item.vs = 0;
        } else if (item.vu && abs(item.u) > 5.2) item.vu = -Math.sign(item.u) * abs(item.vu);
      }
      const gap = item.s - this.s;
      const side = abs(item.u - this.u);
      if (item.pickup) this.touchPickup(item, gap, side, dt);
      else this.touchHazard(item, gap, side);
      if (this.status !== 'riding') return;
    }
  }

  touchPickup(item, gap, side, dt) {
    if (item.kind === 'ramp') {
      if (abs(gap) < 1.6 && side < 1.9 && !this.airborne && this.speed > 14) {
        this.rise = 6.4 + this.speed * 0.07;
        this.height = 0.05;
        this.jumps++;
        this.emit('jump', {});
      }
      return;
    }
    if (item.kind === 'coin' && this.magnet && gap > -2 && gap < 26) {
      item.u += (this.u - item.u) * ease(9, dt);
      item.lift = mix(item.lift, this.height, ease(6, dt));
      side = abs(item.u - this.u);
    }
    const reach = item.kind === 'coin' ? 1.3 : 1.7;
    if (abs(gap) > 1.9 || side > reach || abs(item.lift - this.height) > 1.9) return;
    item.gone = true;
    if (item.kind === 'coin') this.coins++;
    else if (item.kind === 'tea') {
      this.temperature = min(MAX_TEMPERATURE, this.temperature + TEA_WARMTH);
      this.teas++;
    } else if (item.kind === 'chilli') this.boost = 3;
    else if (item.kind === 'shield') this.shield = true;
    else if (item.kind === 'magnet') this.magnet = 9;
    this.emit('pickup', { item });
  }

  touchHazard(item, gap, side) {
    const shape = HAZARDS[item.kind];
    const reach = shape.half + this.stats.half;
    if (abs(gap) < shape.length + 0.9 && side < reach && this.height < shape.tall * 0.75) {
      if (shape.slick) {
        if (!this.stats.sure && !this.airborne) {
          if (!this.slide) this.emit('slide', { item });
          this.slide = 0.55;
        }
      } else if (!this.hurt) this.crash(item);
      item.passed = true;
    } else if (gap < 0 && !item.passed) {
      item.passed = true;
      if (!shape.slick && !item.fleeing && side < reach + 1.25 && this.speed > 15 && !this.hurt) {
        this.nearMisses++;
        this.combo++;
        this.comboTime = 7;
        const bonus = 5 * min(this.combo, 8);
        this.bonus += bonus;
        this.emit('near', { bonus, combo: this.combo });
      }
    }
  }

  crash(item) {
    this.hurt = 1.7;
    this.combo = 0;
    if (this.shield) {
      this.shield = false;
      this.emit('blocked', { item, by: 'shield' });
      return;
    }
    this.crashes++;
    this.boost = 0;
    this.drift = (Math.sign(this.u - item.u) || 1) * 9;
    this.speed *= 0.32;
    if (this.armour > 0) {
      this.armour--;
      this.emit('blocked', { item, by: 'lid' });
      return;
    }
    this.momos--;
    this.temperature -= 1.5;
    this.emit('crash', { item });
    if (this.momos <= 0) this.end('empty');
  }

  end(reason) {
    this.status = reason === 'won' ? 'won' : 'lost';
    this.reason = reason;
    this.emit('end', { reason });
  }

  summary() {
    const { momos, temperature, crashes, nearMisses, coins, jumps, shooed, bonus, time, s, reason, teas } =
      this;
    return {
      won: this.status === 'won',
      reason,
      momos,
      temperature,
      crashes,
      nearMisses,
      jumps,
      shooed,
      bonus,
      time,
      teas,
      coins,
      coinMoney: coins * COIN_VALUE,
      distance: s,
      progress: s / this.route.length,
    };
  }
}
