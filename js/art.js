// SVG-illustrationer för varje uppdragstyp (agenttema).
import { rng } from './missions.js';

const OBJ = {
  riddle: (c) => `
    <g transform="translate(160 84)">
      <circle r="46" fill="${c}" opacity=".18"/><circle r="34" fill="${c}" opacity=".25"/>
      <text y="26" text-anchor="middle" font-size="78" font-weight="900" fill="#fff" font-family="Georgia,serif" stroke="${c}" stroke-width="3">?</text>
      <text x="-70" y="-10" font-size="26" fill="${c}" opacity=".8" transform="rotate(-18)">?</text>
      <text x="58" y="-18" font-size="20" fill="#fff" opacity=".7" transform="rotate(14)">?</text>
      <text x="62" y="34" font-size="28" fill="${c}" opacity=".7" transform="rotate(10)">?</text>
    </g>`,
  emoji: (c) => `
    <g transform="translate(160 84)">
      <rect x="-80" y="-38" width="160" height="76" rx="10" fill="#111827" stroke="${c}" stroke-width="3"/>
      ${[-70, -50, -30, -10, 10, 30, 50, 70].map((x) => `<rect x="${x - 5}" y="-34" width="10" height="8" rx="2" fill="${c}" opacity=".7"/><rect x="${x - 5}" y="26" width="10" height="8" rx="2" fill="${c}" opacity=".7"/>`).join('')}
      <text x="-44" y="12" font-size="30" text-anchor="middle">🍿</text><text x="0" y="12" font-size="30" text-anchor="middle">🎬</text><text x="44" y="12" font-size="30" text-anchor="middle">⭐</text>
    </g>`,
  quiz: (c) => `
    <g transform="translate(160 86)">
      <circle r="40" fill="${c}" opacity=".25"/>
      <path d="M-22 10 a28 28 0 1 1 44 0 c-6 8 -8 12 -8 20 h-28 c0 -8 -2 -12 -8 -20z" fill="#fde68a" stroke="#fff" stroke-width="3"/>
      <rect x="-12" y="32" width="24" height="10" rx="3" fill="#cbd5e1"/>
      ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="0" y1="-48" x2="0" y2="-58" stroke="#fde68a" stroke-width="4" stroke-linecap="round" transform="rotate(${a}) translate(0 -2)"/>`).join('')}
    </g>`,
  web: (c) => `
    <g transform="translate(150 80)">
      <circle r="40" fill="#1e3a8a" stroke="${c}" stroke-width="3"/>
      <ellipse rx="16" ry="40" fill="none" stroke="${c}" stroke-width="2"/><line x1="-40" x2="40" stroke="${c}" stroke-width="2"/>
      <path d="M-36 -18 h72 M-36 18 h72" stroke="${c}" stroke-width="2"/>
      <g transform="translate(34 30) rotate(-40)"><circle r="22" fill="#ffffff22" stroke="#fff" stroke-width="6"/><rect x="-5" y="22" width="10" height="34" rx="4" fill="#f59e0b"/></g>
    </g>`,
  cipher: (c) => `
    <g transform="translate(160 86)">
      <rect x="-50" y="-16" width="100" height="62" rx="12" fill="${c}"/>
      <path d="M-30 -16 v-14 a30 30 0 0 1 60 0 v14" fill="none" stroke="#e5e7eb" stroke-width="10"/>
      <circle cy="10" r="10" fill="#111827"/><rect x="-4" y="12" width="8" height="18" rx="3" fill="#111827"/>
      <text x="-100" y="-30" font-size="14" fill="#fff" opacity=".6" font-family="monospace">01101</text>
      <text x="64" y="40" font-size="14" fill="#fff" opacity=".6" font-family="monospace">ÅÄÖ?</text>
    </g>`,
  logic: (c) => {
    const gear = (x, y, r, n, col, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">${Array.from({ length: n }, (_, i) => `<rect x="-5" y="${-r - 9}" width="10" height="14" rx="2" fill="${col}" transform="rotate(${(360 / n) * i})"/>`).join('')}<circle r="${r}" fill="${col}"/><circle r="${r * 0.35}" fill="#0b1026"/></g>`;
    return gear(130, 80, 30, 10, c, 0) + gear(184, 104, 20, 8, '#e5e7eb', 12) + gear(190, 50, 14, 7, '#94a3b8', 5);
  },
  photo: (c) => `
    <g transform="translate(160 88)">
      <rect x="-56" y="-32" width="112" height="72" rx="14" fill="#1f2937" stroke="${c}" stroke-width="3"/>
      <rect x="-22" y="-44" width="44" height="16" rx="5" fill="#1f2937" stroke="${c}" stroke-width="3"/>
      <circle cy="4" r="24" fill="#0b1026" stroke="#e5e7eb" stroke-width="5"/><circle cy="4" r="10" fill="${c}"/><circle cx="-6" cy="-2" r="4" fill="#fff"/>
      <circle cx="40" cy="-18" r="5" fill="#facc15"/>
      <g stroke="#fde68a" stroke-width="3" stroke-linecap="round" opacity=".8"><line x1="60" y1="-50" x2="74" y2="-62"/><line x1="66" y1="-36" x2="84" y2="-40"/><line x1="52" y1="-58" x2="56" y2="-74"/></g>
    </g>`,
  draw: (c) => `
    <g transform="translate(160 84)">
      <rect x="-60" y="-44" width="120" height="88" rx="6" fill="#f8fafc" transform="rotate(-4)"/>
      <path d="M-40 10 q20 -40 40 0 t40 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-20" cy="-18" r="10" fill="none" stroke="#3b82f6" stroke-width="4"/>
      <g transform="translate(46 -6) rotate(40)"><rect x="-6" y="-46" width="12" height="70" fill="#facc15"/><path d="M-6 24 l6 14 l6 -14z" fill="#fcd34d"/><path d="M-2 33 l2 5 l2 -5z" fill="#111"/><rect x="-6" y="-54" width="12" height="9" fill="#f472b6"/></g>
    </g>`,
  gps: (c) => `
    <g transform="translate(160 84)">
      <path d="M-90 -30 l50 -14 l50 14 l50 -14 v74 l-50 14 l-50 -14 l-50 14z" fill="#065f46" stroke="${c}" stroke-width="2"/>
      <path d="M-40 -44 v74 M10 -30 v74" stroke="${c}" stroke-width="1.5" opacity=".6"/>
      <path d="M-70 30 C -40 0, -10 40, 20 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 6"/>
      <g transform="translate(26 -10)"><path d="M0 18 C -18 -2 -16 -26 0 -26 C 16 -26 18 -2 0 18z" fill="#ef4444" stroke="#fff" stroke-width="3"/><circle cy="-10" r="6" fill="#fff"/></g>
      <text x="-74" y="40" font-size="16">❌</text>
    </g>`,
  game: (c) => `
    <g transform="translate(160 88)">
      <path d="M-62 -18 h124 a26 26 0 0 1 22 40 l-12 18 a16 16 0 0 1 -26 0 l-12 -14 h-52 l-12 14 a16 16 0 0 1 -26 0 l-12 -18 a26 26 0 0 1 22 -40z" fill="#1f2937" stroke="${c}" stroke-width="3"/>
      <rect x="-50" y="-4" width="28" height="9" rx="3" fill="#e5e7eb"/><rect x="-40" y="-14" width="9" height="28" rx="3" fill="#e5e7eb"/>
      <circle cx="34" cy="-6" r="7" fill="#ef4444"/><circle cx="50" cy="6" r="7" fill="#22c55e"/><circle cx="20" cy="8" r="7" fill="#3b82f6"/><circle cx="36" cy="20" r="7" fill="#facc15"/>
    </g>`,
  motion: (c) => `
    <g transform="translate(160 84)">
      <g transform="rotate(-14)"><rect x="-24" y="-44" width="48" height="88" rx="10" fill="#1f2937" stroke="${c}" stroke-width="3"/><rect x="-18" y="-34" width="36" height="62" rx="4" fill="${c}" opacity=".5"/><circle cy="36" r="4" fill="#e5e7eb"/></g>
      <g stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"><path d="M-50 -20 q-10 20 0 40"/><path d="M-64 -30 q-14 30 0 60"/><path d="M50 -20 q10 20 0 40"/><path d="M64 -30 q14 30 0 60"/></g>
    </g>`,
  hunt: (c) => `
    <g transform="translate(160 86)">
      <path d="M-60 -10 h120 l-12 56 h-96z" fill="#b45309" stroke="${c}" stroke-width="3"/>
      <path d="M-40 -10 a40 40 0 0 1 80 0" fill="none" stroke="#92400e" stroke-width="7"/>
      <path d="M-56 6 h112 M-52 24 h104" stroke="#78350f" stroke-width="3"/>
      <rect x="-50" y="-40" width="34" height="28" rx="4" fill="#fff" transform="rotate(-14 -33 -26)"/><rect x="-46" y="-36" width="26" height="18" fill="#60a5fa" transform="rotate(-14 -33 -26)"/>
      <rect x="-12" y="-48" width="34" height="28" rx="4" fill="#fff" transform="rotate(6 5 -34)"/><rect x="-8" y="-44" width="26" height="18" fill="#4ade80" transform="rotate(6 5 -34)"/>
      <rect x="22" y="-40" width="34" height="28" rx="4" fill="#fff" transform="rotate(16 39 -26)"/><rect x="26" y="-36" width="26" height="18" fill="#f472b6" transform="rotate(16 39 -26)"/>
    </g>`,
  sort: (c) => `
    <g transform="translate(160 92)">
      ${[0, 1, 2, 3].map((i) => `<rect x="${-70 + i * 38}" y="${30 - (i + 1) * 18}" width="28" height="${(i + 1) * 18}" rx="5" fill="${c}" opacity="${0.45 + i * 0.18}"/><text x="${-56 + i * 38}" y="${24 - (i + 1) * 18}" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">${i + 1}</text>`).join('')}
      <path d="M-74 44 h150" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M-70 -62 q70 -20 140 0" fill="none" stroke="#facc15" stroke-width="3" stroke-dasharray="5 5"/><path d="M70 -62 l-10 -6 m10 6 l-8 8" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
    </g>`,
  blitz: (c) => `
    <g transform="translate(160 84)">
      <circle cx="-48" r="30" fill="#22c55e"/><path d="M-62 0 l10 10 l20 -22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="48" r="30" fill="#ef4444"/><path d="M36 -12 l24 24 M60 -12 l-24 24" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <path d="M6 -50 l-22 46 h16 l-10 44 l30 -54 h-16 l12 -36z" fill="#facc15" stroke="#fff" stroke-width="2"/>
    </g>`,
  chain: (c) => `
    <g transform="translate(160 84)">
      ${[-64, -22, 20, 62].map((x, i) => `<rect x="${x - 22}" y="-14" width="44" height="28" rx="14" fill="none" stroke="${i % 2 ? '#e5e7eb' : c}" stroke-width="8" transform="rotate(${i % 2 ? 0 : 0})"/>`).join('')}
      <circle cx="-64" cy="-44" r="10" fill="#facc15"/><text x="-64" y="-39" text-anchor="middle" font-size="13" font-weight="900" fill="#111">1</text>
      <circle cx="0" cy="-44" r="10" fill="#facc15"/><text x="0" y="-39" text-anchor="middle" font-size="13" font-weight="900" fill="#111">2</text>
      <circle cx="64" cy="-44" r="10" fill="#facc15"/><text x="64" y="-39" text-anchor="middle" font-size="13" font-weight="900" fill="#111">3</text>
    </g>`,
  listen: (c) => `
    <g transform="translate(160 86)">
      <path d="M-46 30 V-6 A46 46 0 0 1 46 -6 V30" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>
      <rect x="-60" y="4" width="26" height="42" rx="10" fill="#e5e7eb"/><rect x="34" y="4" width="26" height="42" rx="10" fill="#e5e7eb"/>
      <path d="M78 0 q12 20 0 40 M92 -8 q20 28 0 56" fill="none" stroke="${c}" stroke-width="4" opacity=".8"/>
      <path d="M-78 0 q-12 20 0 40 M-92 -8 q-20 28 0 56" fill="none" stroke="${c}" stroke-width="4" opacity=".8"/>
      <text x="0" y="-36" text-anchor="middle" font-size="22" fill="#fff">♪ ♫</text>
    </g>`,
  estimate: (c) => `
    <g transform="translate(160 90)">
      <rect x="-110" y="-14" width="220" height="30" rx="6" fill="${c}"/>
      ${Array.from({ length: 23 }, (_, i) => `<line x1="${-104 + i * 9.4}" y1="-14" x2="${-104 + i * 9.4}" y2="${i % 5 ? -4 : 4}" stroke="#1f2937" stroke-width="2"/>`).join('')}
      <circle cx="30" cy="-44" r="16" fill="#fff"/><text x="30" y="-37" text-anchor="middle" font-size="20" font-weight="900" fill="#111">?</text>
      <path d="M30 -28 L30 -16" stroke="#fff" stroke-width="3"/>
    </g>`,
  recall: (c) => `
    <g transform="translate(160 88)">
      <path d="M0 -40 C-30 -52 -70 -48 -84 -40 V40 C-70 32 -30 30 0 42 Z" fill="#e5e7eb"/><path d="M0 -40 C30 -52 70 -48 84 -40 V40 C70 32 30 30 0 42 Z" fill="#f8fafc"/>
      ${[-26, -12, 2, 16].map((y) => `<line x1="-70" y1="${y}" x2="-14" y2="${y - 2}" stroke="${c}" stroke-width="3"/><line x1="14" y1="${y - 2}" x2="70" y2="${y}" stroke="${c}" stroke-width="3"/>`).join('')}
      <circle cx="0" cy="-56" r="13" fill="#facc15"/><text x="0" y="-51" text-anchor="middle" font-size="14">🧠</text>
    </g>`,
  pic: (c) => `
    <g transform="translate(160 86)">
      <rect x="-98" y="-44" width="86" height="80" rx="8" fill="#0f172a" stroke="${c}" stroke-width="4"/><rect x="12" y="-44" width="86" height="80" rx="8" fill="#0f172a" stroke="${c}" stroke-width="4"/>
      <circle cx="-70" cy="-16" r="12" fill="#facc15"/><circle cx="40" cy="-16" r="12" fill="#facc15"/>
      <path d="M-94 30 L-64 0 L-40 22 L-24 8 L-16 30 Z" fill="${c}"/><path d="M16 30 L46 0 L70 22 L86 6 L94 30 Z" fill="${c}"/>
      <circle cx="86" cy="6" r="14" fill="none" stroke="#ef4444" stroke-width="4"/>
    </g>`,
  count: (c) => `
    <g transform="translate(160 88)">
      <rect x="-72" y="-46" width="144" height="92" rx="10" fill="#7c2d12" stroke="${c}" stroke-width="4"/>
      ${[-26, -2, 22].map((y, r) => `<line x1="-60" y1="${y}" x2="60" y2="${y}" stroke="#e5e7eb" stroke-width="2"/>${Array.from({ length: 5 }, (_, i) => `<circle cx="${(i < 2 + r ? -50 : -10) + i * 13}" cy="${y}" r="7" fill="${['#ef4444', '#facc15', '#4ade80'][r]}"/>`).join('')}`).join('')}
    </g>`,
  bonus: (c) => `
    <g transform="translate(160 86)">
      <rect x="-60" y="-36" width="120" height="76" rx="8" fill="#fef3c7" stroke="${c}" stroke-width="3"/>
      <path d="M-60 -36 L0 10 L60 -36" fill="#fde68a" stroke="${c}" stroke-width="3"/>
      <circle cy="8" r="14" fill="#dc2626"/><text y="14" text-anchor="middle" font-size="16" fill="#fff" font-weight="900">★</text>
    </g>`,
};

export function art(type, seed = 'x', color = '#facc15') {
  const r = rng(seed + type);
  const stars = Array.from({ length: 26 }, () => `<circle cx="${(r() * 320).toFixed(1)}" cy="${(r() * 170).toFixed(1)}" r="${(r() * 1.6 + 0.3).toFixed(1)}" fill="#fff" opacity="${(r() * 0.7 + 0.2).toFixed(2)}"/>`).join('');
  const hue = Math.floor(r() * 60) + 210;
  const id = 'g' + Math.floor(r() * 1e9);
  const blobs = Array.from({ length: 3 }, () => `<circle cx="${r() * 320}" cy="${r() * 170}" r="${40 + r() * 60}" fill="${color}" opacity=".07"/>`).join('');
  return `<svg class="art" viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 18%)"/><stop offset="1" stop-color="hsl(${hue + 40} 55% 10%)"/></linearGradient></defs>
    <rect width="320" height="170" fill="url(#${id})"/>${blobs}${stars}
    <ellipse cx="160" cy="150" rx="120" ry="10" fill="#000" opacity=".25"/>
    <g class="art-obj">${(OBJ[type] || OBJ.riddle)(color)}</g>
  </svg>`;
}

export const LOGO = `<svg viewBox="0 0 120 120" class="logo" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#facc15"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>
  <circle cx="60" cy="60" r="56" fill="#0b1026" stroke="url(#lg)" stroke-width="6"/>
  <path d="M28 52 q32 -26 64 0 l-6 6 h-52z" fill="#1f2937"/><rect x="22" y="56" width="76" height="8" rx="4" fill="#111827"/>
  <path d="M34 72 h20 l4 6 h4 l4 -6 h20 v6 a10 10 0 0 1 -10 10 h-6 a8 8 0 0 1 -8 -6 a8 8 0 0 1 -8 6 h-6 a10 10 0 0 1 -10 -10z" fill="url(#lg)"/>
  <path d="M46 96 q14 8 28 0" stroke="#facc15" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;
