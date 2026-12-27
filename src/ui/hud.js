import { COLD_TEMPERATURE, KMH, MOMOS_PER_BOX } from '../config/constants.js';
import { clamp, mix, smooth } from '../core/math.js';
import { clock, icons } from './icons.js';

const LABELS = [
  [75, 'Toasty'],
  [62, 'Hot'],
  [50, 'Warm'],
  [COLD_TEMPERATURE, 'Cooling!'],
  [-Infinity, 'Cold'],
];
const tubeY = (t) => 230 - (t - 28) * 3.06;
const COLOURS = [
  [42, [47, 155, 232]],
  [65, [255, 148, 25]],
  [80, [227, 32, 47]],
];
const heatColour = (t) => {
  const i = t < COLOURS[1][0] ? 0 : 1;
  const [[a, from], [b, to]] = [COLOURS[i], COLOURS[i + 1]];
  const k = clamp((t - a) / (b - a), 0, 1);
  return `rgb(${from.map((v, j) => Math.round(mix(v, to[j], k))).join(' ')})`;
};

/** Everything shown over the ride: thermometer, route, box, power-ups, messages and touch buttons. */
export class Hud {
  constructor(root, { input, onPause, onRestart }) {
    this.root = root;
    this.input = input;
    this.shown = {};
    root.innerHTML = `
      <div id="frost"></div>
      <div id="thermo" role="img" aria-label="Momo thermometer"><b data-hud="degrees"></b>
        <svg viewBox="0 0 80 280"><rect x="22" y="6" width="28" height="226" rx="14" fill="#fff" stroke="#4a0d1f" stroke-width="4"/><circle cx="36" cy="246" r="28" fill="#fff" stroke="#4a0d1f" stroke-width="4"/>
          <circle data-hud="bulb" cx="36" cy="246" r="21"/><rect data-hud="mercury" x="29" y="6" width="14" height="240" rx="7"/><circle cx="29" cy="238" r="5" fill="#fff" opacity=".6"/>
          <g stroke="#4a0d1f" stroke-width="3" stroke-linecap="round">${[90, 80, 70, 60, 50].map((t) => `<path d="M${t % 20 ? 48 : 43} ${tubeY(t)}h${t % 20 ? 4 : 9}"/>`).join('')}</g>
          <path d="M18 ${tubeY(40)}h36" stroke="#1c5fc4" stroke-width="4" stroke-dasharray="6 4"/><text x="57" y="${tubeY(40) + 5}" font-size="14" font-weight="800" fill="#1c5fc4">40</text></svg>
        <span data-hud="feel"></span></div>
      <div id="route"><svg preserveAspectRatio="none" viewBox="0 0 400 46"></svg><div><span data-hud="place"></span><span data-hud="altitude"></span></div></div>
      <div id="tools"><button data-act="hud-restart" aria-label="Restart" title="Restart (R)">${icons.restart}</button><button data-act="hud-pause" aria-label="Pause" title="Pause (P)">${icons.pause}</button></div>
      <div id="toast"><b></b><span></span></div>
      <div id="combo"></div>
      <div id="powers"><i data-power="shield">${icons.shield}</i><i data-power="lid">${icons.lid}<b></b></i><i data-power="magnet">${icons.magnet}</i></div>
      <div id="box"><div id="momos">${icons.momo.repeat(MOMOS_PER_BOX)}</div><div class="row"><span>${icons.coin}<b data-hud="coins"></b></span><span data-hud="speed"></span><span data-hud="clock"></span></div></div>
      <div id="touch"><div><button data-control="left" aria-label="Steer left">${icons.left}</button><button data-control="right" aria-label="Steer right">${icons.right}</button></div>
        <div><button data-control="horn" aria-label="Horn">${icons.horn}</button><button data-control="brake" aria-label="Brake">${icons.down}</button><button data-control="gas" aria-label="Speed up">${icons.up}</button></div></div>`;
    this.parts = Object.fromEntries(
      [...root.querySelectorAll('[data-hud]')].map((el) => [el.dataset.hud, el]),
    );
    this.powers = Object.fromEntries(
      [...root.querySelectorAll('[data-power]')].map((el) => [el.dataset.power, el]),
    );
    this.find = (id) => root.querySelector(id);
    this.toastBox = this.find('#toast');
    this.comboBox = this.find('#combo');
    this.momos = [...this.find('#momos').children];
    input.bindButtons(this.find('#touch'));
    this.find('[data-act=hud-pause]').onclick = onPause;
    this.find('[data-act=hud-restart]').onclick = onRestart;
    addEventListener('touchstart', () => root.classList.add('touch'), { once: true, passive: true });
    root.classList.toggle('touch', input.touch);
  }

  begin(run, { autoGas }) {
    this.root.hidden = false;
    this.root.classList.toggle('auto-gas', autoGas);
    this.shown = {};
    this.toastTime = this.comboTime = 0;
    this.toastBox.className = this.comboBox.className = '';
    this.drawProfile(run.route);
  }
  hide() {
    this.root.hidden = true;
  }

  drawProfile(route) {
    this.route = route;
    const heights = Array.from({ length: 41 }, (_, i) => route.altitude((i / 40) * route.length * 0.9999));
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    this.profileY = (a) => 44 - ((a - low) / Math.max(1, high - low)) * 38;
    const line = heights.map((a, i) => `${i ? 'L' : 'M'}${i * 10} ${this.profileY(a).toFixed(1)}`).join('');
    this.heights = heights;
    this.find('#route svg').innerHTML = `<path d="${line}V46H0z" fill="#8fd0f2"/>${route.segments
      .slice(1)
      .map(
        (g) =>
          `<path d="M${(g.start / route.length) * 400} 46V${this.profileY(g.altitude)}" stroke="#fff6de" stroke-width="2"/>`,
      )
      .join(
        '',
      )}<path data-hud="done" fill="#d9202e"/><path d="${line}" fill="none" stroke="#4a0d1f" stroke-width="3" vector-effect="non-scaling-stroke"/><path data-hud="dot" stroke="#4a0d1f" stroke-width="17" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path data-hud="dot2" stroke="#ffc42e" stroke-width="11" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    for (const name of ['done', 'dot', 'dot2']) this.parts[name] = this.find(`[data-hud=${name}]`);
  }

  /** Only touch the page when a value has changed. */
  text(name, value) {
    if (this.shown[name] === value) return;
    this.shown[name] = value;
    this.parts[name].textContent = value;
  }

  update(run, dt) {
    if ((this.toastTime -= dt) <= 0) this.toastBox.className = '';
    if ((this.comboTime -= dt) <= 0) this.comboBox.className = '';
    const t = run.temperature;
    this.text('degrees', `${Math.round(t)}°`);
    this.text('feel', LABELS.find(([limit]) => t > limit)[1]);
    this.text('altitude', `${Math.round(run.route.altitude(run.s)).toLocaleString('en-US')} m`);
    this.text('place', run.route.segmentAt(run.s).name);
    this.text('speed', `${Math.round(run.speed * KMH)} km/h`);
    this.text('clock', clock(run.time));
    this.text('coins', String(run.coins));
    const y = Math.round(tubeY(clamp(t, 28, 95)) * 2) / 2;
    if (this.shown.y !== y) {
      this.shown.y = y;
      this.parts.mercury.style.transform = `translateY(${y - 6}px) scaleY(${(246 - y) / 240})`;
      this.parts.mercury.style.fill = this.parts.bulb.style.fill = heatColour(t);
      this.find('#frost').style.opacity = 1 - smooth(COLD_TEMPERATURE, 56, t);
      this.find('#thermo').classList.toggle('low', t < 50);
    }
    const x = Math.round(run.route.climb(run.s) * 400);
    if (this.shown.x !== x) {
      this.shown.x = x;
      const dot = `M${x} ${this.profileY(run.route.altitude(run.s))}h.01`;
      this.parts.dot.setAttribute('d', dot);
      this.parts.dot2.setAttribute('d', dot);
      const past = this.heights
        .slice(0, Math.floor(x / 10) + 1)
        .map((a, i) => `L${i * 10} ${this.profileY(a)}`);
      this.parts.done.setAttribute(
        'd',
        `M0 46${past.join('')}L${x} ${this.profileY(run.route.altitude(run.s))}V46z`,
      );
    }
    const power = `${run.shield}${run.armour}${run.magnet > 0}${run.momos}`;
    if (this.shown.power !== power) {
      this.shown.power = power;
      this.powers.shield.hidden = !run.shield;
      this.powers.magnet.hidden = !run.magnet;
      this.powers.lid.hidden = !run.armour;
      this.powers.lid.querySelector('b').textContent = run.armour;
      this.momos.forEach((momo, i) => momo.classList.toggle('gone', i >= run.momos));
    }
  }

  toast(title, note = '', seconds = 2) {
    this.toastBox.children[0].textContent = title;
    this.toastBox.children[1].textContent = note;
    this.toastBox.className = 'on';
    this.toastTime = seconds;
  }
  combo(count, bonus) {
    this.comboBox.textContent = count > 1 ? `Near miss x${count}  +${bonus}` : `Near miss  +${bonus}`;
    this.comboBox.className = '';
    void this.comboBox.offsetWidth;
    this.comboBox.className = 'on';
    this.comboTime = 1.2;
  }
}
