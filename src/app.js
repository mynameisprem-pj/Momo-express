import { PAGE_SIZE, levelAt } from './config/endless.js';
import { VEHICLES, vehicleById } from './config/vehicles.js';
import { rideStats } from './config/upgrades.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { createRng } from './core/math.js';
import { createSave, loadSave, storeSave } from './core/save.js';
import { Stage } from './core/stage.js';
import { awardBadges, buyUpgrade, buyVehicle, levelLock, paintVehicle, settle } from './game/economy.js';
import { GarageView } from './game/garage-view.js';
import { RideView } from './game/ride-view.js';
import { Run } from './game/run.js';
import { Hud } from './ui/hud.js';
import { icons, money } from './ui/icons.js';
import { LAYOUTS, drawMap } from './ui/map-art.js';
import * as screens from './ui/screens.js';

const $ = (selector) => document.querySelector(selector);
const nextFrame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

/** Ties saves, rules, drawing and screens together, and runs the main loop. */
export class App {
  constructor() {
    this.save = loadSave();
    this.stage = new Stage($('#view'));
    this.audio = new Audio();
    this.input = new Input();
    this.view = new RideView(this.stage);
    this.garage = new GarageView(this.stage);
    this.stage.setQuality(this.save.settings.quality, this.view.sky.sun);
    this.audio.settings = this.save.settings;
    this.hud = new Hud($('#hud'), {
      input: this.input,
      onPause: () => this.pause(),
      onRestart: () => this.act.ride(),
    });
    this.root = $('#screen');
    this.screen = null;
    this.level = this.firstOpenLevel();
    this.page = 0;
    this.viewing = this.save.vehicle;
    this.tab = 'ride';
    this.back = 'home';
    this.bind();
  }

  async start() {
    await this.loadWorld();
    this.show('home');
    $('#loading').hidden = true;
    this.last = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  /** The furthest map the player can ride. */
  firstOpenLevel() {
    let index = 0;
    while (!levelLock(this.save, index + 1)) index++;
    return index;
  }

  async loadWorld() {
    this.view.setRide(this.save.vehicle, this.paintOf(this.save.vehicle));
    if (this.view.world?.level === levelAt(this.level)) return;
    $('#loading-text').textContent = `Riding to ${levelAt(this.level).place}`;
    $('#loading').hidden = false;
    await nextFrame();
    this.view.load(levelAt(this.level));
    $('#loading').hidden = true;
  }

  paintOf(id) {
    return this.save.paint[id] ?? vehicleById(id).paint;
  }
  get autoGas() {
    return this.save.settings.autoGas ?? this.input.touch;
  }

  show(name, extra = {}) {
    const { save, level: index, page, viewing, tab, back, autoGas } = this;
    this.screen = name;
    document.body.dataset.screen = name ?? 'ride';
    this.input.active = !name;
    this.input.release();
    if (name !== 'paused') this.hud.root.classList.toggle('under', name === 'results');
    this.root.innerHTML = name
      ? screens[name]({
          save,
          level: levelAt(index),
          index,
          page,
          viewing,
          tab,
          back,
          autoGas,
          touch: this.input.touch,
          ...extra,
        })
      : '';
    if (name === 'map') this.layMap();
    if (name === 'garage') this.garage.show(viewing, this.paintOf(viewing));
    if (name !== 'map')
      (this.root.querySelector('[data-focus]') ?? this.root.querySelector('button'))?.focus({
        preventScroll: true,
      });
  }

  /** Redraw the garage without losing keyboard focus. */
  refreshGarage(selector) {
    const scroll = this.root.querySelector('.panel')?.scrollTop ?? 0;
    this.show('garage');
    this.root.querySelector('.panel').scrollTop = scroll;
    this.root.querySelector(selector)?.focus({ preventScroll: true });
  }

  layMap() {
    const sheet = this.root.querySelector('.map-sheet');
    const box = this.root.querySelector('.map-scroll');
    if (!sheet) return;
    const { clientWidth: w, clientHeight: h } = box;
    const layout = w < 720 && w < h * 1.25 ? 'tall' : 'wide';
    const height = Math.max(h, layout === 'tall' ? 1180 : 560);
    sheet.style.height = `${height}px`;
    sheet.dataset.layout = layout;
    this.root.querySelector('.map-art').innerHTML = drawMap(
      w,
      height,
      layout,
      Math.min(PAGE_SIZE - 1, Math.max(0, this.firstOpenLevel() - this.page * PAGE_SIZE)),
      this.page,
    );
    // Start from the next delivery, or the first stop on pages that are still ahead.
    const next = Math.min(PAGE_SIZE - 1, Math.max(0, this.firstOpenLevel() - this.page * PAGE_SIZE));
    const nodes = [...this.root.querySelectorAll('.node')];
    nodes.forEach((node, i) => {
      node.style.left = `${LAYOUTS[layout][i][0]}%`;
      node.style.top = `${LAYOUTS[layout][i][1]}%`;
    });
    box.scrollTop = (LAYOUTS[layout][next][1] / 100) * height - h / 2;
    nodes[next].focus({ preventScroll: true });
  }

  notice(text, icon = '') {
    const item = document.createElement('p');
    item.innerHTML = icon;
    item.append(text);
    $('#notices').append(item);
    setTimeout(() => item.remove(), 4200);
  }
  celebrate(badges) {
    for (const badge of badges) this.notice(`${badge.name}: +${money(badge.reward)}`, icons.badge);
  }
  store() {
    storeSave(this.save);
  }

  async ride() {
    this.audio.unlock();
    this.show(null);
    await this.loadWorld();
    const { route } = this.view.world;
    const stats = rideStats(vehicleById(this.save.vehicle), this.save.upgrades);
    this.run = new Run({
      route,
      stats,
      rng: createRng(1 + Math.floor(Math.random() * 1e9)),
      emit: (type, data) => this.happened(type, data),
    });
    this.view.start(this.run);
    this.hud.begin(this.run, { autoGas: this.autoGas });
    this.audio.setTune(this.level);
    this.audio.effect('start');
    this.playing = true;
    const { name, segments, hints } = levelAt(this.level);
    if (!hints || hints[0].at > 30) this.hud.toast(name, segments[0].name, 2.4);
  }

  /** Something happened in the rules: show it and sound it. */
  happened(type, data) {
    const { hud, audio, run } = this;
    this.view.handle(type, data);
    if (type === 'pickup') {
      const { kind } = data.item;
      audio.effect(kind === 'shield' || kind === 'magnet' ? 'power' : kind);
      if (kind === 'tea') hud.toast('Hot tea!', 'Momos +6°', 1.1);
      if (kind === 'chilli') hud.toast('Chilli power!', '', 1.1);
      if (kind === 'shield') hud.toast('Lucky scarf!', 'It blocks one crash', 1.4);
      if (kind === 'magnet') hud.toast('Coin magnet!', '', 1.1);
    } else if (type === 'crash') {
      audio.effect('crash');
      hud.toast('Ouch!', run.momos ? `${run.momos} momo${run.momos > 1 ? 's' : ''} left` : '', 1.1);
    } else if (type === 'blocked') {
      audio.effect('block');
      hud.toast('Phew!', data.by === 'shield' ? 'The lucky scarf saved you' : 'The lid held', 1.1);
    } else if (type === 'near') {
      audio.effect('near', Math.min(data.combo, 8));
      hud.combo(data.combo, data.bonus);
    } else if (type === 'horn') audio.effect(this.save.vehicle === 'yak' ? 'moo' : 'horn');
    else if (type === 'segment') {
      audio.effect('place');
      hud.toast(data.segment.name, '', 2.2);
    } else if (type === 'hint') hud.toast(data.title, this.input.touch ? data.touch : data.keys, 3);
    else if (type === 'slide' || type === 'jump') audio.effect(type);
    else if (type === 'end') this.finish();
  }

  finish() {
    const run = this.run.summary();
    const level = levelAt(this.level);
    this.input.active = false;
    this.input.release();
    this.audio.effect(run.won ? 'win' : 'lose');
    this.hud.toast(run.won ? 'Momos!' : 'Oh no!', run.won ? `${level.customer.name} is delighted` : '', 2.6);
    const pay = settle(this.save, level, run);
    this.store();
    const ride = this.run;
    setTimeout(
      () => {
        if (this.run !== ride || this.screen) return;
        this.playing = false;
        this.hud.hide();
        this.show('results', { run, pay });
        if (run.won)
          [1, 2, 4].forEach(
            (bit, i) => pay.bits & bit && setTimeout(() => this.audio.effect('star', i), 250 + i * 280),
          );
      },
      run.won ? 3000 : 1300,
    );
  }

  pause() {
    if (this.playing && !this.screen && this.run.status === 'riding') this.show('paused');
  }
  resume() {
    if (this.screen !== 'paused') return;
    this.audio.unlock();
    this.show(null);
  }
  leaveRide() {
    if (!this.playing && !this.run) return;
    this.playing = false;
    this.run = null;
    this.hud.hide();
    this.view.setMode('menu');
  }

  bind() {
    this.act = {
      home: () => (this.leaveRide(), this.show('home')),
      map: () => {
        this.leaveRide();
        this.page = Math.floor(this.firstOpenLevel() / PAGE_SIZE);
        this.show('map');
      },
      page: ({ step }) => {
        this.page = Math.max(0, this.page + Number(step));
        this.show('map');
        const button = this.root.querySelector(`[data-step="${step}"]`);
        (button.disabled ? button.closest('nav').querySelector('[data-step="1"]') : button).focus();
      },
      badges: () => this.show('badges'),
      settings: () => this.show('settings'),
      locked: ({ why }) => (this.audio.effect('deny'), this.notice(why, icons.lock)),
      brief: async ({ level }) => {
        if (level !== undefined) this.level = Number(level);
        this.leaveRide();
        await this.loadWorld();
        this.show('brief');
      },
      ride: () => this.ride(),
      resume: () => this.resume(),
      garage: ({ from }) => {
        this.leaveRide();
        this.back = from ?? 'home';
        this.viewing = this.save.vehicle;
        this.show('garage');
      },
      tab: ({ tab }) => ((this.tab = tab), this.refreshGarage(`[data-tab=${tab}]`)),
      previous: () => this.browse(-1),
      'next-vehicle': () => this.browse(1),
      buy: ({ id }) =>
        this.purchase(buyVehicle(this.save, id), '.chosen', () => this.view.setRide(id, this.paintOf(id))),
      choose: ({ id }) => {
        this.save.vehicle = id;
        this.view.setRide(id, this.paintOf(id));
        this.store();
        this.refreshGarage('[data-act=next-vehicle]');
      },
      upgrade: ({ id }) => this.purchase(buyUpgrade(this.save, id), `[data-id=${id}]`),
      paint: ({ colour }) =>
        this.purchase(paintVehicle(this.save, this.viewing, colour), `[data-colour="${colour}"]`, () =>
          this.view.setRide(this.save.vehicle, this.paintOf(this.save.vehicle)),
        ),
      toggle: ({ id }) => {
        const { settings } = this.save;
        settings[id] = id === 'autoGas' ? !this.autoGas : !settings[id];
        this.audio.apply(settings);
        this.store();
        this.show('settings');
        this.root.querySelector(`[data-id=${id}]`).focus();
      },
      mute: () => {
        const { settings } = this.save;
        settings.sound = settings.music = !(settings.sound || settings.music);
        this.audio.apply(settings);
        this.store();
        this.show('paused');
      },
      quality: ({ id }) => {
        this.save.settings.quality = id;
        this.stage.setQuality(id);
        this.store();
        this.show('settings');
        this.root.querySelector(`[data-id=${id}]`).focus();
      },
      wipe: () => this.show('wipe'),
      'wipe-now': async () => {
        this.save = createSave();
        this.level = 0;
        this.viewing = this.save.vehicle;
        this.audio.apply(this.save.settings);
        this.stage.setQuality('auto');
        this.store();
        await this.loadWorld();
        this.show('home');
      },
    };
    this.root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-act]');
      if (!button) return;
      this.audio.unlock();
      if (!['buy', 'upgrade', 'paint', 'locked', 'ride'].includes(button.dataset.act))
        this.audio.effect('click');
      this.act[button.dataset.act]?.(button.dataset);
    });
    const { commands } = this.input;
    commands.KeyP = () => (this.screen === 'paused' ? this.resume() : this.pause());
    commands.KeyR = () => {
      if (this.playing && (!this.screen || this.screen === 'paused')) this.ride();
    };
    commands.Escape = () => {
      if (!this.screen) this.pause();
      else if (this.screen === 'paused') this.resume();
      else this.root.querySelector('.bar [data-act]')?.click();
    };
    // Arrow keys move between buttons in menus.
    const step = (direction) => (event) => {
      if (!this.screen) return;
      const buttons = [...this.root.querySelectorAll('button')].filter((b) => b.offsetParent);
      const at = buttons.indexOf(document.activeElement);
      buttons[(at + direction + buttons.length) % buttons.length]?.focus();
      event.preventDefault();
    };
    commands.ArrowRight = commands.ArrowDown = step(1);
    commands.ArrowLeft = commands.ArrowUp = step(-1);
    addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return this.audio.context && this.audio.unlock();
      this.pause();
      this.audio.suspend();
    });
    addEventListener('resize', () => this.screen === 'map' && this.layMap());
  }

  browse(direction) {
    const at = VEHICLES.findIndex((v) => v.id === this.viewing);
    this.viewing = VEHICLES[(at + direction + VEHICLES.length) % VEHICLES.length].id;
    this.tab = 'ride';
    this.refreshGarage(direction > 0 ? '[data-act=next-vehicle]' : '[data-act=previous]');
  }

  purchase(done, focus, then) {
    this.audio.effect(done ? 'buy' : 'deny');
    if (!done) return this.notice('Not enough rupees yet. Go and deliver some momos.', icons.coin);
    then?.();
    this.celebrate(awardBadges(this.save));
    this.store();
    this.refreshGarage(focus);
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const raw = (now - this.last) / 1000;
    this.last = now;
    this.tick(Math.min(0.05, Math.max(0, raw)));
    this.stage.measure(raw);
  }

  tick(dt) {
    const { run, view, audio } = this;
    const still = this.screen === 'paused' || this.screen === 'wipe';
    const riding = !!run && !this.screen && run.status === 'riding';
    if (this.screen === 'garage') {
      const slot = this.root.querySelector('.slot').getBoundingClientRect();
      this.garage.update(dt, slot);
    } else if (this.screen !== 'map' && !still) {
      if (riding) run.update(dt, this.input.read(this.autoGas));
      if (this.playing) this.hud.update(run, dt);
      view.update(dt);
    }
    audio.update({
      riding,
      speed: run?.speed,
      yak: this.save.vehicle === 'yak',
      weather: levelAt(this.level).weather,
      gust: run?.gust,
    });
  }
}
