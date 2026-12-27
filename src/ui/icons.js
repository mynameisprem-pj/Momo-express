const INK = '#4a0d1f';
const svg = (box, body, cls = '') =>
  `<svg viewBox="0 0 ${box}" class="${cls}" aria-hidden="true">${body}</svg>`;
const line = (d, w = 3) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const icons = {
  momo: svg(
    '34 28',
    `<path d="M3 20Q2 11 12 7 15 5 17 2 19 5 22 7 32 11 31 20 30 26 17 26 4 26 3 20z" fill="#fff6de" stroke="${INK}" stroke-width="2"/><path d="M17 7v7M13 8q-3 3-4 8M21 8q3 3 4 8" stroke="#c98f4a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  ),
  coin: svg(
    '24 24',
    `<circle cx="12" cy="12" r="10" fill="#ffc21c" stroke="${INK}" stroke-width="2.4"/><circle cx="12" cy="12" r="5.600" fill="#ffe680"/>`,
    'coin',
  ),
  star: svg(
    '24 24',
    `<path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700l-6.300 3.400 1.300-7L1.800 9.200l7.100-.9z" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    'star',
  ),
  lock: svg(
    '24 24',
    `<rect x="4" y="10" width="16" height="12" rx="3" fill="${INK}"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="${INK}" stroke-width="3"/>`,
  ),
  back: svg('24 24', line('M20 12H5M11 5l-7 7 7 7', 3.4)),
  gear: svg(
    '24 24',
    `<circle cx="12" cy="12" r="6.400" fill="none" stroke="${INK}" stroke-width="4"/>${line('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', 3.4)}`,
  ),
  badge: svg(
    '24 24',
    `<path d="M7 13l-2.500 9L9 20l3 2.500 3-2.500 4.500 2L17 13z" fill="#d9202e" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="9" r="7" fill="#ffc42e" stroke="${INK}" stroke-width="2.400"/>`,
  ),
  restart: svg('24 24', line('M20 12a8 8 0 1 1-2.500-5.800L20 8.500M20 3v5.500h-5.500', 3.2)),
  pause: svg(
    '24 24',
    `<rect x="5" y="4" width="5" height="16" rx="1.500" fill="${INK}"/><rect x="14" y="4" width="5" height="16" rx="1.500" fill="${INK}"/>`,
  ),
  left: svg('24 24', `<path d="M4 12l13-9v18z" fill="${INK}"/>`),
  right: svg('24 24', `<path d="M20 12L7 3v18z" fill="${INK}"/>`),
  up: svg('24 24', `<path d="M12 4l9 13H3z" fill="${INK}"/>`),
  down: svg('24 24', `<path d="M12 20L3 7h18z" fill="${INK}"/>`),
  horn: svg('24 24', `<path d="M2 9h5l9-6v18l-9-6H2z" fill="${INK}"/>${line('M19.500 8q2.500 4 0 8', 2.6)}`),
  shield: svg(
    '24 24',
    `<path d="M12 2l9 3v7q0 7-9 10-9-3-9-10V5z" fill="#fff" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/>`,
  ),
  magnet: svg(
    '24 24',
    `<path d="M4 3v9a8 8 0 0 0 16 0V3h-5v9a3 3 0 0 1-6 0V3z" fill="#d9202e" stroke="${INK}" stroke-width="2"/><path d="M4 3h5v4H4zM15 3h5v4h-5z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  ),
  lid: svg(
    '24 24',
    `<rect x="3" y="9" width="18" height="12" rx="2" fill="#ffc42e" stroke="${INK}" stroke-width="2.400"/><rect x="1.500" y="5" width="21" height="5" rx="2" fill="#d9202e" stroke="${INK}" stroke-width="2.400"/>`,
  ),
  tick: svg('24 24', line('M4 13l5 5L20 6', 4)),
};

/** Small round pictures for the map, one per level. */
const ART = {
  'old-town': `<rect width="64" height="64" fill="#ffd0a0"/><path d="M14 46a18 16 0 0 1 36 0z" fill="#fff"/><rect x="25" y="20" width="14" height="12" fill="#ffc42e"/><path d="M28 20l4-13 4 13z" fill="#ff9d1e"/><circle cx="29" cy="26" r="2" fill="#1c62d1"/><circle cx="35" cy="26" r="2" fill="#1c62d1"/><rect y="45" width="64" height="19" fill="#c4523a"/>`,
  jungle: `<rect width="64" height="64" fill="#d9efb0"/><circle cx="12" cy="18" r="15" fill="#3a8433"/><circle cx="54" cy="16" r="16" fill="#4fa03a"/><path d="M18 50V38q0-13 15-13 14 0 14 13v12h-6V41H25v9zM19 30q-9-1-9 9v9" fill="#8a8797" stroke="#8a8797" stroke-width="4"/><circle cx="23" cy="32" r="1.800" fill="#111"/><rect y="49" width="64" height="15" fill="#86ad45"/>`,
  lakeside: `<rect width="64" height="64" fill="#ffab73"/><circle cx="44" cy="20" r="8" fill="#fff3c4"/><path d="M0 40l18-17 12 11 12-8 22 14z" fill="#4a55b8"/><rect y="38" width="64" height="26" fill="#2a9fd0"/><path d="M14 47h32l-6 8H20z" fill="#e8442e"/>`,
  monsoon: `<rect width="64" height="64" fill="#8fb0b8"/><path d="M0 34q30-14 64 2v28H0z" fill="#4fae4a"/><path d="M0 43q30-14 64 2v19H0z" fill="#a8dc48"/><path d="M0 53q30-14 64 2v9H0z" fill="#3f9d3b"/><path d="M12 6l-4 12M28 4l-4 12M44 8l-4 12M58 4l-4 12M20 18l-3 9M50 20l-3 8" stroke="#e8f6ff" stroke-width="2.500" stroke-linecap="round"/>`,
  festival: `<rect width="64" height="64" fill="#2a2468"/><circle cx="48" cy="13" r="6" fill="#dfe6ff"/><path d="M12 30l20-10 20 10zM17 41l15-8 15 8z" fill="#a33a28"/><rect x="22" y="40" width="20" height="14" fill="#7b2b20"/><g fill="#ffcf4a"><circle cx="10" cy="54" r="3.500"/><circle cx="21" cy="56" r="3.500"/><circle cx="32" cy="57" r="3.500"/><circle cx="43" cy="56" r="3.500"/><circle cx="54" cy="54" r="3.500"/><rect x="28" y="43" width="8" height="7"/></g>`,
  mustang: `<rect width="64" height="64" fill="#7fc0ee"/><path d="M0 64V34l8-14 9 16 8-26 10 24 8-12 10 14 11-8v36z" fill="#d98d55"/><path d="M0 44h64v7H0z" fill="#a8482a"/><path d="M0 56h64v8H0z" fill="#e6c391"/>`,
  namche: `<rect width="64" height="64" fill="#a9dcf5"/><path d="M0 50L22 14l14 22 8-10 20 24z" fill="#fff"/><path d="M0 50q32-14 64 0v14H0z" fill="#6fae4c"/><rect x="22" y="38" width="22" height="14" fill="#fff6de"/><path d="M18 39l15-10 15 10z" fill="#1c74c9"/><rect x="30" y="43" width="6" height="9" fill="#d9202e"/>`,
  'base-camp': `<rect width="64" height="64" fill="#8cc6ee"/><path d="M4 48L32 6l28 42z" fill="#8f97c4"/><path d="M20 24L32 6l12 18-7-3-5 5-5-5z" fill="#fff"/><rect y="45" width="64" height="19" fill="#eef4ff"/><path d="M8 55q10-22 22 0z" fill="#ffc21c"/><path d="M33 57q10-22 23 0z" fill="#f0502c"/>`,
  icefall: `<rect width="64" height="64" fill="#14205c"/><circle cx="46" cy="15" r="8" fill="#e8efff"/><path d="M4 64l6-34 9 4 5 30zM24 64l5-44 11 6 4 38zM44 64l5-28 9 3 4 25z" fill="#86cdf2"/><path d="M10 30l9 4-1 5-9-3zM29 20l11 6-1 6-11-5zM49 36l9 3-1 5-9-3z" fill="#fff"/>`,
  summit: `<rect width="64" height="64" fill="#ff9f7c"/><path d="M-4 64L32 10l36 54z" fill="#6f7cb0"/><path d="M18 31L32 10l14 21-8-4-6 7-6-6z" fill="#fff"/><path d="M32 11V1" stroke="${INK}" stroke-width="2"/><path d="M32 1h12l-3 3.500 3 3.500H32z" fill="#d9202e"/><path d="M0 56q10-8 20 0 12-8 24 0 10-7 20 0v8H0z" fill="#fff"/>`,
};
// The rice terraces without the rain.
ART.terrace = ART.monsoon.replace(/<path d="M12 6l[^>]*>/, '');
export const levelArt = (id) => svg('64 64', ART[id], 'art');
export const stars = (bits, size = '') =>
  `<span class="stars ${size}" role="img" aria-label="${[1, 2, 4].filter((b) => bits & b).length} of 3 stars">${[1, 2, 4].map((b) => `<i class="${bits & b ? 'on' : ''}">${icons.star}</i>`).join('')}</span>`;
export const money = (n) => `Rs ${Math.round(n).toLocaleString('en-US')}`;
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
