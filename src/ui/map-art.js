import { createRng } from '../core/math.js';

/** Where each level sits, in percent of the map. The trail climbs from the plains to Everest. */
export const LAYOUTS = {
  wide: [
    [31, 77],
    [16, 81],
    [9, 61],
    [21, 52],
    [39, 58],
    [28, 31],
    [50, 45],
    [63, 57],
    [75, 40],
    [87, 22],
  ],
  tall: [
    [27, 92],
    [72, 87.5],
    [26, 79.5],
    [72, 72],
    [28, 63.5],
    [73, 54.5],
    [27, 46],
    [72, 37],
    [30, 28],
    [62, 15],
  ],
};

const ridge = (w, h, base, height, count, rng) => {
  const points = [`M0 ${h}`, `L0 ${base}`];
  for (let i = 0; i <= count; i++) {
    const x = (i / count) * w;
    points.push(
      `L${(x - (w / count) * 0.5).toFixed(1)} ${(base - height * rng.range(0.55, 1)).toFixed(1)}`,
      `L${x.toFixed(1)} ${(base - height * rng.range(0, 0.25)).toFixed(1)}`,
    );
  }
  return `${points.join('')}L${w} ${h}z`;
};
const hill = (w, h, y, swell, phase) => {
  let d = `M0 ${h}V${y}`;
  for (let i = 0; i <= 24; i++)
    d += `L${((i / 24) * w).toFixed(1)} ${(y + Math.sin(i * 0.5 + phase) * swell + Math.sin(i * 0.21 + phase * 2) * swell).toFixed(1)}`;
  return `${d}V${h}z`;
};
/** A smooth line through all points. */
export const trail = (points) =>
  points.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = points[i - 1];
    const [p, q] = points[i - 2] ?? points[i - 1];
    const [r, s] = points[i + 1] ?? points[i];
    return `${d}C${a + (x - p) / 6} ${b + (y - q) / 6} ${x - (r - a) / 6} ${y - (s - b) / 6} ${x} ${y}`;
  }, '');

/** Every page of ten levels has its own sky. */
const SKIES = [
  ['#2f7fd8', '#ffe2b8'],
  ['#4a55b8', '#ff9f7c'],
  ['#101445', '#7a5fc0'],
  ['#168f9c', '#ffd98a'],
  ['#8a3f9e', '#ffb27a'],
];

/** The painted background, drawn to fit whatever size the screen gives it. */
export function drawMap(w, h, layout, reached, page = 0) {
  const [skyTop, skyLow] = SKIES[page % SKIES.length];
  const rng = createRng(5);
  const at = LAYOUTS[layout].map(([x, y]) => [(x / 100) * w, (y / 100) * h]);
  const [ex, ey] = at[9];
  const tall = layout === 'tall';
  const top = ey - h * (tall ? 0.055 : 0.1);
  const base = tall ? h * 0.4 : h * 0.62;
  const spread = tall ? w * 0.75 : w * 0.24;
  const everest = `M${ex - spread} ${base}L${ex - spread * 0.42} ${ey + (base - ey) * 0.34}L${ex - spread * 0.3} ${ey + (base - ey) * 0.38}L${ex} ${top}L${ex + spread * 0.22} ${ey + (base - ey) * 0.18}L${ex + spread * 0.4} ${ey + (base - ey) * 0.26}L${ex + spread} ${base}z`;
  const snow = `M${ex - spread * 0.36} ${ey + (base - ey) * 0.36}L${ex} ${top}L${ex + spread * 0.22} ${ey + (base - ey) * 0.18}L${ex + spread * 0.4} ${ey + (base - ey) * 0.26}l${-spread * 0.12} ${h * 0.012}l${-spread * 0.1} ${-h * 0.02}l${-spread * 0.1} ${h * 0.05}l${-spread * 0.12} ${-h * 0.035}l${-spread * 0.12} ${h * 0.05}z`;
  const tree = (x, y, k) =>
    `<path d="M${x} ${y - 26 * k}l${9 * k} ${18 * k}h${-18 * k}zM${x} ${y - 17 * k}l${11 * k} ${19 * k}h${-22 * k}z" fill="#1f6f4a"/>`;
  const round = (x, y, k) =>
    `<path d="M${x} ${y}v${-12 * k}" stroke="#6e4a30" stroke-width="${3 * k}"/><circle cx="${x}" cy="${y - 17 * k}" r="${10 * k}" fill="#2f8a3c"/><circle cx="${x - 3 * k}" cy="${y - 20 * k}" r="${5 * k}" fill="#4fae4a"/>`;
  const scatter = (count, [x0, x1], [y0, y1], draw) =>
    Array.from({ length: count }, () => [rng.range(x0, x1) * w, rng.range(y0, y1) * h])
      .filter(([x, y]) => at.every(([a, b]) => Math.hypot(a - x, (b - y) * 0.8) > 62))
      .sort((a, b) => a[1] - b[1])
      .map(([x, y]) => draw(x, y, rng.range(0.7, 1.2)))
      .join('');
  const cloud = (x, y, k) =>
    `<path d="M${x} ${y}q${4 * k} ${-16 * k} ${20 * k} ${-13 * k} ${8 * k} ${-15 * k} ${24 * k} ${-6 * k} ${16 * k} ${-6 * k} ${20 * k} ${8 * k} ${14 * k} 0 ${13 * k} ${11 * k}z" fill="#fff" opacity=".9"/>`;
  const lake = at[2];
  const line = trail(at);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <defs>
      <linearGradient id="ms" x2="0" y2="1"><stop stop-color="${skyTop}"/><stop offset="1" stop-color="${skyLow}"/></linearGradient>
      <linearGradient id="mr" x2="0" y2="1"><stop stop-color="#5d679f"/><stop offset="1" stop-color="#a9b6de"/></linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#ms)"/>
    <path d="${ridge(w, h, base * 0.86, h * (tall ? 0.16 : 0.34), tall ? 5 : 9, rng)}" fill="#b9cdf0"/>
    <path d="${ridge(w, h, base * 0.98, h * (tall ? 0.12 : 0.24), tall ? 6 : 12, rng)}" fill="#dce7fb"/>
    <path d="${everest}" fill="url(#mr)"/><path d="${snow}" fill="#fff"/>
    ${cloud(ex - spread * 0.95, ey + h * 0.05, tall ? 1.1 : 1.3)}${cloud(ex + spread * 0.25, ey + h * (tall ? 0.09 : 0.2), 1)}${cloud(w * 0.05, h * (tall ? 0.09 : 0.14), 1.2)}
    <path d="${hill(w, h, base * (tall ? 1 : 0.94), h * 0.018, 1)}" fill="#c9d6ee"/>
    <path d="${hill(w, h, h * (tall ? 0.5 : 0.6), h * 0.02, 2.4)}" fill="${tall ? '#dda066' : '#7fb65a'}"/>
    ${tall ? '' : `<path d="M0 ${h * 0.6}V${h * 0.4}q${w * 0.05} ${-h * 0.05} ${w * 0.1} ${-h * 0.01}t${w * 0.1} 0 ${w * 0.11} ${-h * 0.03} ${w * 0.1} ${h * 0.08}L${w * 0.45} ${h * 0.6}z" fill="#dda066"/><path d="M0 ${h * 0.47}h${w * 0.415}l${w * 0.012} ${h * 0.035}H0z" fill="#b8562f"/><path d="M0 ${h * 0.53}h${w * 0.435}l${w * 0.01} ${h * 0.03}H0z" fill="#e6c391"/>`}
    <path d="${hill(w, h, h * (tall ? 0.6 : 0.66), h * 0.016, 0.6)}" fill="#8fcf4d"/>
    <path d="${hill(w, h, h * (tall ? 0.645 : 0.705), h * 0.016, 0.7)}" fill="#6bb845"/>
    <path d="${hill(w, h, h * (tall ? 0.69 : 0.75), h * 0.016, 0.8)}" fill="#a8dc48"/>
    <path d="${hill(w, h, h * (tall ? 0.745 : 0.8), h * 0.016, 0.9)}" fill="#5aa83f"/>
    <ellipse cx="${lake[0]}" cy="${lake[1] + 34}" rx="${tall ? w * 0.3 : w * 0.085}" ry="${tall ? 34 : h * 0.055}" fill="#2a9fd0"/>
    <path d="${hill(w, h, h * (tall ? 0.85 : 0.88), h * 0.012, 2)}" fill="#3f8f3a"/>
    ${scatter(tall ? 16 : 26, tall ? [0.03, 0.97] : [0.5, 0.98], tall ? [0.4, 0.52] : [0.6, 0.74], tree)}
    ${scatter(tall ? 26 : 46, [0.02, 0.98], tall ? [0.7, 0.99] : [0.78, 0.99], round)}
    <path d="${line}" fill="none" stroke="#4a0d1f" stroke-width="15" stroke-linecap="round"/>
    <path d="${line}" fill="none" stroke="#fff6de" stroke-width="9" stroke-linecap="round"/>
    <path d="${line}" pathLength="9" fill="none" stroke="#d9202e" stroke-width="9" stroke-linecap="round" stroke-dasharray="${reached} 20"/>
  </svg>`;
}
