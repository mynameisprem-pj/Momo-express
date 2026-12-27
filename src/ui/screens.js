import { STAR_GOALS } from '../config/constants.js';
import { BADGES } from '../config/badges.js';
import { PAGE_SIZE, levelAt } from '../config/endless.js';
import { LEVELS, levelLength } from '../config/levels.js';
import { UPGRADES, UPGRADE_LEVELS, rideStats, upgradeCost } from '../config/upgrades.js';
import { PAINTS, PAINT_PRICE, VEHICLES, vehicleById } from '../config/vehicles.js';
import { levelLock, totalStars } from '../game/economy.js';
import { clock, icons, levelArt, money, stars } from './icons.js';

/** Screens are plain functions from the saved game to HTML. Clicks are handled by `data-act`. */
const starCount = (save) => {
  const total = totalStars(save);
  // Past Everest there is no last star, so there is no total to show.
  return save.levels[LEVELS.at(-1).id] ? total : `${total}/${LEVELS.length * 3}`;
};
const wallet = (save) => `<span class="wallet">${icons.coin}${money(save.money)}</span>`;
const bar = (save, title, back = 'home') => `
  <header class="bar"><button class="icon" data-act="${back}" aria-label="Back">${icons.back}</button><h2>${title}</h2>
  <span class="wallet stars-total"><i class="on">${icons.star}</i>${starCount(save)}</span>${wallet(save)}</header>`;

export const home = ({ save, touch }) => {
  const started = Object.keys(save.levels).length > 0;
  return `<section class="home">
    <header><h1>Momo<br>Express</h1><p>Ten hot momos. Ten hungry customers. One yeti at the top of Mount Everest.</p>
      <button class="big" data-act="map" data-focus>${started ? 'Keep delivering' : 'Start riding'}</button></header>
    <nav><button data-act="garage"><b>Garage</b><span>${vehicleById(save.vehicle).name}</span></button>
      <button data-act="badges"><b>Badges</b><span>${save.badges.length} of ${BADGES.length}</span></button>
      <button data-act="settings"><b>Settings</b><span>${touch ? 'Sound and controls' : 'Sound and graphics'}</span></button>
      <div>${wallet(save)}<span class="wallet"><i class="on">${icons.star}</i>${starCount(save)}</span></div></nav></section>`;
};

export const map = ({ save, page }) => `<section class="map">${bar(save, 'Delivery map')}
  <div class="map-scroll"><div class="map-sheet"><div class="map-art"></div>
  ${Array.from({ length: PAGE_SIZE }, (_, slot) => {
    const i = page * PAGE_SIZE + slot;
    const level = levelAt(i);
    const lock = levelLock(save, i);
    const bits = save.levels[level.id]?.stars ?? 0;
    return `<button class="node ${lock ? 'locked' : ''} ${!lock && !bits ? 'next' : ''}" data-act="${lock ? 'locked' : 'brief'}" data-level="${i}" ${lock ? `data-why="${lock.replaceAll('"', '&quot;')}"` : ''}>
      <span class="pin">${levelArt(level.art ?? level.id)}${lock ? `<em>${icons.lock}</em>` : ''}</span><b>${i + 1}. ${level.place}</b>${lock ? '' : stars(bits)}</button>`;
  }).join('')}</div></div>
  <nav class="pages"><button class="icon" data-act="page" data-step="-1" aria-label="Earlier levels" ${page ? '' : 'disabled'}>${icons.left}</button>
    <p><b>Levels ${page * PAGE_SIZE + 1} to ${(page + 1) * PAGE_SIZE}</b><span>${page ? 'New maps, without end' : 'More maps wait beyond Everest'}</span></p>
    <button class="icon" data-act="page" data-step="1" aria-label="Later levels">${icons.right}</button></nav></section>`;

export const brief = ({ save, level, index, touch }) => {
  const record = save.levels[level.id];
  const bits = record?.stars ?? 0;
  const goal = (bit, text) => `<li class="${bits & bit ? 'on' : ''}">${icons.star}${text}</li>`;
  const km = (levelLength(level) / 1000).toFixed(1);
  return `<section class="side">${bar(save, `${index + 1}. ${level.name}`, 'map')}
    <div class="panel"><p class="lead">${level.blurb}</p>
      <dl><div><dt>Customer</dt><dd>${level.customer.name}</dd></div><div><dt>Distance</dt><dd>${km} km</dd></div><div><dt>Pays up to</dt><dd>${money(level.pay * 1.5)}</dd></div>${record?.best ? `<div><dt>Best pay</dt><dd>${money(record.best)}</dd></div>` : ''}</dl>
      <ul class="goals">${goal(1, 'Deliver the box')}${goal(2, `Arrive with ${STAR_GOALS.momos} momos or more`)}${goal(4, `Arrive at ${STAR_GOALS.temperature}° or hotter`)}</ul>
      <div class="actions"><button class="big" data-act="ride" data-focus>Ride</button><button class="plain" data-act="garage" data-from="brief">Riding: ${vehicleById(save.vehicle).name}</button></div>
      <p class="keys">${touch ? 'Steer with the left thumb. Horn and brake are on the right.' : 'Arrow keys ride and steer. Space sounds the horn. P pauses.'}</p></div></section>`;
};

const METERS = [
  ['Speed', (s) => (s.speed - 30) / 32],
  ['Pull', (s) => (s.accel - 10) / 33],
  ['Steering', (s) => (s.grip - 0.6) / 1.15],
  ['Warmth', (s) => (1.15 - s.warmth) / 0.68],
  ['Toughness', (s) => 0.08 + s.armour / 6.5],
];
export const garage = ({ save, viewing, tab, back }) => {
  const vehicle = vehicleById(viewing);
  const owned = save.vehicles.includes(viewing);
  const now = rideStats(vehicle, save.upgrades);
  const mine = rideStats(vehicleById(save.vehicle), save.upgrades);
  const index = VEHICLES.indexOf(vehicle);
  const width = (v) => `${Math.round(Math.min(1, Math.max(0.05, v)) * 100)}%`;
  const colour = save.paint[viewing] ?? vehicle.paint;
  const tabs = [
    ['ride', 'Vehicles'],
    ['upgrades', 'Upgrades'],
    ['paint', 'Paint'],
  ];
  const body = {
    ride: () => `<p class="lead">${vehicle.about}</p>
      <div class="meters">${METERS.map(([name, f]) => `<div><span>${name}</span><i><u style="width:${width(f(now))}"></u>${owned ? '' : `<s style="left:${width(f(mine))}"></s>`}</i></div>`).join('')}</div>
      ${owned ? '' : `<p class="keys">The dark mark shows your ${vehicleById(save.vehicle).name.toLowerCase()}.${vehicle.sure ? ' Never slides on ice or mud.' : ''}</p>`}
      <div class="actions">${
        !owned
          ? `<button class="big" data-act="buy" data-id="${viewing}" ${save.money < vehicle.price ? 'data-short' : ''}>Buy for ${money(vehicle.price)}</button>${save.money < vehicle.price ? `<span class="short">You need ${money(vehicle.price - save.money)} more</span>` : ''}`
          : save.vehicle === viewing
            ? `<span class="chosen">${icons.tick}You are riding this</span>`
            : `<button class="big" data-act="choose" data-id="${viewing}">Ride this one</button>`
      }</div>`,
    upgrades: () =>
      `<p class="lead">Upgrades fit every vehicle you own.</p><ul class="shop">${UPGRADES.map((u) => {
        const level = save.upgrades[u.id] ?? 0;
        const price = upgradeCost(u, level);
        return `<li><div><b>${u.name}</b><span>${u.about}</span><em>${Array.from({ length: UPGRADE_LEVELS }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</em></div>${price ? `<button class="small" data-act="upgrade" data-id="${u.id}" ${save.money < price ? 'data-short' : ''}>${money(price)}</button>` : `<span class="full">Full</span>`}</li>`;
      }).join('')}</ul>`,
    paint: () =>
      owned
        ? `<p class="lead">Buy a colour once for ${money(PAINT_PRICE)}, then use it on anything.</p><div class="paints">${PAINTS.map((p) => `<button data-act="paint" data-colour="${p}" class="${p === colour ? 'on' : ''}" style="--c:${p}" aria-label="Paint ${p}">${save.paints.includes(p) || p === vehicle.paint ? '' : icons.coin}</button>`).join('')}</div>`
        : `<p class="lead">Buy the ${vehicle.name.toLowerCase()} first, then paint it.</p>`,
  };
  return `<section class="side garage">${bar(save, 'Garage', back)}
    <div class="slot"><button class="icon" data-act="previous" aria-label="Previous vehicle">${icons.left}</button><h3>${vehicle.name}<small>${index + 1} of ${VEHICLES.length}${owned ? '' : `, ${money(vehicle.price)}`}</small></h3><button class="icon" data-act="next-vehicle" aria-label="Next vehicle">${icons.right}</button></div>
    <div class="panel"><div class="tabs" role="tablist">${tabs.map(([id, name]) => `<button role="tab" aria-selected="${id === tab}" data-act="tab" data-tab="${id}">${name}</button>`).join('')}</div>${body[tab]()}</div></section>`;
};

export const badges = ({ save }) => `<section class="page">${bar(save, 'Badges')}
  <ul class="badges">${BADGES.map((b) => `<li class="${save.badges.includes(b.id) ? 'on' : ''}">${icons.badge}<div><b>${b.name}</b><span>${b.about}</span></div><em>${save.badges.includes(b.id) ? 'Won' : money(b.reward)}</em></li>`).join('')}</ul></section>`;

export const settings = ({ save, autoGas }) => {
  const s = save.settings;
  const toggle = (id, name, on, note = '') =>
    `<li><div><b>${name}</b>${note && `<span>${note}</span>`}</div><button class="switch" role="switch" aria-checked="${on}" aria-label="${name}" data-act="toggle" data-id="${id}"><i></i></button></li>`;
  return `<section class="page">${bar(save, 'Settings')}
    <ul class="options">${toggle('sound', 'Sound effects', s.sound)}${toggle('music', 'Music', s.music)}${toggle('autoGas', 'Automatic speed', autoGas, 'You only steer, brake and honk')}
      <li><div><b>Graphics</b><span>Auto lowers the detail if the game runs slowly</span></div><div class="pick">${['auto', 'high', 'medium', 'low'].map((q) => `<button data-act="quality" data-id="${q}" aria-pressed="${s.quality === q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div></li>
      <li><div><b>Start over</b><span>Clears money, stars, vehicles and badges on this device</span></div><button class="small red" data-act="wipe">Erase</button></li></ul></section>`;
};

const card = (body, cls = '') => `<section class="cover"><div class="card ${cls}">${body}</div></section>`;
export const wipe = () =>
  card(
    `<h2>Erase everything?</h2><p>Your money, stars, vehicles and badges will be gone for good.</p><div class="actions"><button class="big" data-act="settings" data-focus>Keep them</button><button class="plain" data-act="wipe-now">Erase</button></div>`,
  );
export const paused = ({ save }) =>
  card(
    `<h2>Tea break</h2><p>The clock is stopped. Your momos are safe.</p><div class="actions column"><button class="big" data-act="resume" data-focus>Keep riding</button><button class="plain" data-act="ride">Start again</button><button class="plain" data-act="map">Back to the map</button><button class="plain" data-act="mute">${save.settings.sound || save.settings.music ? 'Turn sound off' : 'Turn sound on'}</button></div>`,
  );

const LOST = {
  cold: [
    'The momos went cold',
    'Nobody wants a cold momo. Grab more tea, and look at the hot box upgrade in the garage.',
  ],
  empty: ['The box is empty', 'Every momo fell out on the way. A stronger lid takes a few knocks.'],
};
export const results = ({ save, run, pay, level, index }) => {
  const next = levelAt(index + 1);
  const open = !levelLock(save, index + 1);
  const [title, note] = run.won
    ? [
        run.temperature > STAR_GOALS.temperature ? 'Delivered hot!' : 'Delivered!',
        run.momos === 10
          ? `${level.customer.name} got all ten momos.`
          : `${level.customer.name} got ${run.momos} of 10 momos.`,
      ]
    : LOST[run.reason];
  const facts = run.won
    ? [
        ['Momos', `${run.momos}/10`],
        ['Heat', `${Math.round(run.temperature)}°`],
        ['Time', clock(run.time)],
      ]
    : [
        ['Of the way', `${Math.floor(run.progress * 100)}%`],
        ['Momos', `${run.momos}/10`],
        ['Time', clock(run.time)],
      ];
  const why = run.won && !open && levelLock(save, index + 1);
  return card(
    `${run.won ? stars(pay.bits, 'huge') : ''}<h2>${title}</h2><p>${note}</p>
    <dl>${facts.map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('')}</dl>
    <ul class="pay">${pay.lines.map(([k, v]) => `<li><span>${k}</span><b>${money(v)}</b></li>`).join('')}<li class="total"><span>You earned</span><b>${money(pay.total)}</b></li></ul>
    ${pay.badges.length ? `<ul class="won-badges">${pay.badges.map((b) => `<li>${icons.badge}<span>${b.name}</span><b>+${money(b.reward)}</b></li>`).join('')}</ul>` : ''}
    ${why ? `<p class="keys">${why} to open ${next.place}.</p>` : ''}
    <div class="actions">${run.won && open ? `<button class="big" data-act="brief" data-level="${index + 1}" data-focus>Next delivery</button><button class="plain" data-act="ride">Ride again</button>` : `<button class="big" data-act="ride" data-focus>${run.won ? 'Ride again' : 'Try again'}</button>`}<button class="plain" data-act="garage" data-from="brief">Garage</button><button class="plain" data-act="map">Map</button></div>`,
    run.won ? 'won' : 'cold',
  );
};
