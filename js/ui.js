// UI-hjälpare
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, kind = '') {
  const t = h('div', { class: `toast ${kind}` }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 2800);
}

export function modal(content, { onClose, wide } = {}) {
  const box = h('div', { class: `modal-box ${wide ? 'wide' : ''}` });
  const close = () => { wrap.remove(); onClose && onClose(); };
  const wrap = h('div', { class: 'modal', onclick: (e) => { if (e.target === wrap && !wrap.classList.contains('locked')) close(); } }, box);
  box.append(h('button', { class: 'modal-x', onclick: close, 'aria-label': 'Stäng' }, '✕'), content);
  document.body.append(wrap);
  close.el = wrap;
  return close;
}

// ---- Ljud & vibration
let ac;
function beep(freqs, dur = 0.12, type = 'sine', vol = 0.15) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    let t = ac.currentTime;
    for (const f of freqs) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur); t += dur * 0.9;
    }
  } catch { /* tyst */ }
}
export const sfx = {
  ok: () => { beep([523, 659, 784, 1047], 0.11, 'triangle'); navigator.vibrate?.([60, 40, 120]); },
  bad: () => { beep([300, 200], 0.18, 'sawtooth', 0.08); navigator.vibrate?.(300); },
  tick: () => beep([880], 0.05, 'square', 0.04),
  bonus: () => { beep([784, 988, 1175, 1568], 0.09, 'triangle'); navigator.vibrate?.([40, 30, 40, 30, 120]); },
  tap: () => beep([660], 0.04, 'triangle', 0.06),
};

// Spela en tonföljd: notes = [{ f: Hz (0 = tyst), d: ms, g: paus ms, l: etikett }]
export function playNotes(notes, onNote) {
  const timers = [];
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + 0.15; let t = t0;
    notes.forEach((n, i) => {
      if (n.f) {
        const o = ac.createOscillator(), g = ac.createGain(), d = n.d / 1000;
        o.type = n.w || 'sine'; o.frequency.value = n.f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.012);
        g.gain.setValueAtTime(0.3, t + Math.max(0.02, d - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
      }
      if (onNote) timers.push(setTimeout(() => onNote(i, n), (t - ac.currentTime) * 1000));
      t += (n.d + (n.g || 0)) / 1000;
    });
    const total = (t - ac.currentTime) * 1000 + 200;
    return { done: new Promise((r) => timers.push(setTimeout(r, total))), stop: () => timers.forEach(clearTimeout) };
  } catch { return { done: Promise.resolve(), stop: () => {} }; }
}

// ---- Konfetti
export function confetti(n = 120) {
  const c = h('canvas', { class: 'confetti' });
  document.body.append(c);
  const ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#facc15', '#f472b6', '#60a5fa', '#4ade80', '#fb923c', '#a78bfa'];
  const ps = Array.from({ length: n }, () => ({ x: c.width / 2, y: c.height / 3, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6 }));
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.a += 0.2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); ctx.restore(); }
    if (f++ < 150) requestAnimationFrame(loop); else c.remove();
  })();
}

// ---- QR
export function qrSvg(text, size = 240) {
  const q = window.qrcode(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount(), s = size / (n + 8);
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${(c + 4) * s},${(r + 4) * s}h${s}v${s}h-${s}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b1026"/></svg>`;
}

export async function share(url, title) {
  if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* avbrutet */ } }
  try { await navigator.clipboard.writeText(url); toast('Länken är kopierad! 📋'); }
  catch { prompt('Kopiera länken:', url); }
}

// ---- Svarskontroll
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
export function norm(s) {
  return strip(String(s).toLowerCase().trim())
    .replace(/[.,!?"'´`:;()\-–_/]/g, ' ')
    .replace(/^(en|ett|den|det|de|the|a) /, '')
    .replace(/\s+/g, ' ').trim();
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
export function checkText(input, chk) {
  const raw = String(input || '').trim();
  if (!raw) return false;
  if (chk.num != null) {
    const n = parseFloat(raw.replace(/\s/g, '').replace(',', '.').replace(/[^\d.\-]/g, ''));
    if (!Number.isNaN(n) && Math.abs(n - chk.num) <= (chk.tol || 0) + 1e-9) return true;
  }
  const a = norm(raw);
  if (chk.kw && chk.kw.length) return chk.kw.every((k) => a.includes(norm(k)));
  return (chk.accept || []).some((x) => {
    const b = norm(x);
    if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
    if (/^\d+$/.test(b)) return false;
    const tol = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
    return tol > 0 && lev(a, b) <= tol;
  });
}

// ---- Bild: komprimera till liten JPEG (dataURL)
export function compressImage(fileOrCanvas, max = 640, q = 0.6) {
  return new Promise((res, rej) => {
    const draw = (img, w, hgt) => {
      const k = Math.min(1, max / Math.max(w, hgt));
      const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hgt * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', q));
    };
    if (fileOrCanvas instanceof HTMLCanvasElement) return draw(fileOrCanvas, fileOrCanvas.width, fileOrCanvas.height);
    const img = new Image();
    img.onload = () => { draw(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
    img.onerror = rej;
    img.src = URL.createObjectURL(fileOrCanvas);
  });
}

export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const AVATARS = ['🦊', '🐼', '🐯', '🦁', '🐸', '🐵', '🦉', '🐙', '🦄', '🐲', '🐧', '🐻', '🐰', '🦖', '🐝', '🦋'];
export const TEAM_LOOKS = [
  ['🦅', '#ef4444'], ['🐺', '#3b82f6'], ['🦈', '#06b6d4'], ['🐉', '#22c55e'], ['🦂', '#f59e0b'], ['🐆', '#a855f7'],
  ['🦉', '#ec4899'], ['🐍', '#84cc16'], ['🦁', '#f97316'], ['🐻‍❄️', '#64748b'],
];
