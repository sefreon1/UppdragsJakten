// Renderar ett uppdrag (huvud- eller bonusuppdrag).
import { h, toast, checkText, compressImage, sfx } from './ui.js';
import { TYPES, MORSE } from './missions.js';
import { art } from './art.js';
import { gpsMission } from './geo.js';
import { gameMission, motionMission } from './games.js';
import { MAX_TRIES } from './engine.js';

export function renderMission(m, ctx, { wrong = 0, tries = MAX_TRIES, number, total, pending = false } = {}) {
  const t = TYPES[m.type] || TYPES.riddle;
  const card = h('div', { class: 'mission', style: { '--accent': t.color } });
  card.append(h('div', { class: 'art-wrap', html: art(m.bonus ? 'bonus' : m.type, m.uid, t.color) },
    h('div', { class: 'badge' }, `${t.emoji} ${m.bonus ? 'Bonus' : t.label}`),
    number ? h('div', { class: 'badge right' }, `Uppdrag ${number}/${total}`) : null));
  const body = h('div', { class: 'mission-body' });
  card.append(body);
  body.append(h('h2', {}, m.title));
  if (m.prompt) body.append(h('p', { class: 'prompt' }, m.prompt));
  if (m.big) body.append(h('div', { class: `big-q ${m.data?.method === 'morse' ? 'mono' : ''}` }, m.big));
  if (m.lines) body.append(h('div', { class: 'lines' }, m.lines.map((l) => h('div', {}, l))));
  if (m.data?.method === 'morse') body.append(morseTable());
  if (m.data?.method === 'caesar' || m.data?.method === 'atbash' || m.data?.method === 'number') body.append(alphabetStrip(m.data.method));

  if (tries > 1 && !['gps', 'photo', 'draw'].includes(m.check.kind)) {
    body.append(h('div', { class: 'tries' }, 'Försök: ', ...Array.from({ length: tries }, (_, i) => h('span', { class: `dot ${i < wrong ? 'used' : ''}` }))));
  }
  if (wrong > 0 && m.hint) body.append(h('div', { class: 'hint' }, `💡 Ledtråd: ${m.hint}`));

  if (pending) {
    body.append(h('div', { class: 'pending' }, h('div', { class: 'spinner' }), h('p', {}, 'Högkvarteret granskar ert bidrag…'), h('small', {}, 'Tiden räknas fram till när ni skickade in.')));
    return card;
  }

  let inner;
  const k = m.check.kind;
  if (k === 'text') inner = textInput(m, ctx);
  else if (k === 'choice') inner = choiceInput(m, ctx);
  else if (k === 'photo') inner = photoInput(m, ctx);
  else if (k === 'draw') inner = drawInput(m, ctx);
  else if (k === 'gps') inner = gpsMission(m, ctx);
  else if (k === 'game') inner = gameMission(m, ctx);
  else if (k === 'motion') inner = motionMission(m, ctx);
  body.append(inner);
  card.destroy = () => inner && inner.destroy && inner.destroy();
  return card;
}

function textInput(m, ctx) {
  const inp = h('input', { class: 'answer', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Skriv ert svar…', enterkeyhint: 'send', inputmode: m.check.num != null ? 'decimal' : 'text' });
  let busy = false;
  const go = () => {
    if (busy || !inp.value.trim()) return;
    busy = true;
    if (checkText(inp.value, m.check)) ctx.correct(); else ctx.wrong();
    setTimeout(() => (busy = false), 600);
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }, 50);
  return h('div', { class: 'answer-box' }, inp, h('button', { class: 'btn big', onclick: go }, 'Skicka svar ➜'));
}

function choiceInput(m, ctx) {
  return h('div', { class: 'choices' }, m.check.options.map((o, i) => h('button', { class: 'btn choice', onclick: (e) => {
    const ok = i === m.check.correct || i === m.check.also;
    e.currentTarget.classList.add(ok ? 'right' : 'wrong');
    if (ok && m.explain) toast(m.explain);
    setTimeout(() => (ok ? ctx.correct() : ctx.wrong()), 350);
  } }, o)));
}

function photoInput(m, ctx) {
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden' });
  const prev = h('div', { class: 'photo-prev' });
  const send = h('button', { class: 'btn big', disabled: true }, '📤 Skicka till Högkvarteret');
  let data = null;
  file.onchange = async () => {
    if (!file.files[0]) return;
    prev.textContent = 'Förbereder bild…';
    try {
      data = await compressImage(file.files[0], 640, 0.6);
      prev.innerHTML = ''; prev.append(h('img', { src: data, alt: 'Ert foto' }));
      send.disabled = false;
    } catch { prev.textContent = 'Kunde inte läsa bilden, försök igen.'; }
  };
  send.onclick = () => { if (data) { send.disabled = true; send.textContent = 'Skickar…'; ctx.photo(data); } };
  return h('div', { class: 'photo-box' }, file, h('button', { class: 'btn big secondary', onclick: () => file.click() }, '📷 Ta foto'), prev, send);
}

function drawInput(m, ctx) {
  const c = h('canvas', { class: 'draw-canvas', width: 600, height: 600 });
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); x.lineCap = 'round'; x.lineJoin = 'round';
  let col = '#111827', size = 8, down = false, last = null, drew = false;
  const pos = (e) => { const r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 600, y: ((e.clientY - r.top) / r.height) * 600 }; };
  c.addEventListener('pointerdown', (e) => { down = true; last = pos(e); c.setPointerCapture(e.pointerId); x.beginPath(); x.fillStyle = col; x.arc(last.x, last.y, size / 2, 0, 7); x.fill(); drew = true; });
  c.addEventListener('pointermove', (e) => { if (!down) return; const p = pos(e); x.strokeStyle = col; x.lineWidth = size; x.beginPath(); x.moveTo(last.x, last.y); x.lineTo(p.x, p.y); x.stroke(); last = p; });
  c.addEventListener('pointerup', () => (down = false));
  const colors = ['#111827', '#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#8b5cf6', '#ffffff'];
  const pal = h('div', { class: 'palette' }, colors.map((cc) => h('button', { class: 'swatch', style: { background: cc }, 'aria-label': cc, onclick: (e) => { col = cc; size = cc === '#ffffff' ? 30 : size === 30 ? 8 : size; pal.querySelectorAll('.swatch').forEach((s) => s.classList.remove('on')); e.target.classList.add('on'); } })),
    h('button', { class: 'btn small ghost', onclick: () => { size = size === 8 ? 18 : size === 18 ? 4 : 8; toast(`Pensel: ${size}px`); } }, '🖌️'),
    h('button', { class: 'btn small ghost', onclick: () => { x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); drew = false; } }, '🗑️'));
  const send = h('button', { class: 'btn big' }, '📤 Skicka teckningen');
  send.onclick = async () => { if (!drew) return toast('Rita något först!', 'warn'); send.disabled = true; ctx.photo(await compressImage(c, 480, 0.7)); };
  return h('div', { class: 'draw-box' }, c, pal, send);
}

function morseTable() {
  return h('details', { class: 'helper', open: true }, h('summary', {}, '📖 Morsetabell'),
    h('div', { class: 'morse' }, Object.entries(MORSE).map(([k, v]) => h('span', {}, h('b', {}, k), ' ', v))));
}
function alphabetStrip(method) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';
  return h('details', { class: 'helper', open: true }, h('summary', {}, '🔤 Alfabetet'),
    h('div', { class: 'abc' }, [...A].map((c, i) => h('span', {}, h('b', {}, c), method === 'number' ? h('small', {}, i + 1) : method === 'atbash' ? h('small', {}, A[A.length - 1 - i]) : null))));
}

export function successSplash(pts, title, extra = '') {
  sfx.ok();
  const el = h('div', { class: 'splash ok' }, h('div', { class: 'splash-in' }, h('div', { class: 'splash-emoji' }, pts >= 6 ? '🏆' : pts >= 4 ? '🌟' : '✅'),
    h('h2', {}, pts >= 6 ? 'PERFEKT!' : 'Uppdrag klart!'), h('div', { class: 'pts' }, `+${pts}`), h('p', {}, title), extra ? h('p', { class: 'small' }, extra) : null));
  document.body.append(el);
  setTimeout(() => el.classList.add('out'), 1900);
  setTimeout(() => el.remove(), 2400);
}
