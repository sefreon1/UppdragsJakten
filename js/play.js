// Renderar ett uppdrag (huvud- eller bonusuppdrag).
import { h, toast, checkText, compressImage, sfx } from './ui.js';
import { TYPES, MORSE } from './missions.js';
import { art } from './art.js';
import { gpsMission } from './geo.js';
import { gameMission, motionMission } from './games.js';
import { MAX_TRIES } from './engine.js';

export function renderMission(m, ctx, opts = {}) {
  const { wrong = 0, tries = MAX_TRIES, number, total, pending = false, step = 0, chain = null } = opts; // opts.preview = spelledarens övervakning
  if (m.check.kind === 'chain') {
    const sub = m.steps[step];
    return renderMission({ ...sub, quirk: step === 0 ? m.quirk : null }, ctx, { ...opts, chain: { title: m.title, intro: m.prompt, step, total: m.steps.length, quirk: m.quirk } });
  }
  const t = TYPES[m.type] || TYPES.riddle;
  const card = h('div', { class: 'mission', style: { '--accent': chain ? TYPES.chain.color : t.color } });
  card.append(h('div', { class: 'art-wrap', html: art(m.bonus ? 'bonus' : chain ? 'chain' : m.type, m.uid, chain ? TYPES.chain.color : t.color) },
    h('div', { class: 'badge' }, chain ? `🔗 Steg ${chain.step + 1}/${chain.total} · ${t.emoji}` : `${t.emoji} ${m.bonus ? 'Bonus' : t.label}`),
    number ? h('div', { class: 'badge right' }, `Uppdrag ${number}${total ? `/${total}` : ''}`) : null));
  const body = h('div', { class: 'mission-body' });
  card.append(body);
  if (chain) {
    body.append(h('div', { class: 'chain-head' }, h('b', {}, chain.title), h('div', { class: 'chain-dots' }, Array.from({ length: chain.total }, (_, i) => h('span', { class: `cdot ${i < chain.step ? 'done' : i === chain.step ? 'now' : ''}` }, i < chain.step ? '✓' : i + 1))),
      chain.step === 0 ? h('p', { class: 'small muted' }, chain.intro) : null));
  }
  if (m.quirk && m.quirk.start) body.append(h('div', { class: 'quirk' }, '📢 ', m.quirk.start));
  body.append(h('h2', {}, m.title, m.fmtLabel ? h('span', { class: 'fmt' }, m.fmtLabel) : null));
  if (m.prompt) body.append(h('p', { class: `prompt ${m.mirror ? 'mirror' : ''}` }, m.prompt));
  if (m.big) body.append(h('div', { class: `big-q ${m.data?.method === 'morse' ? 'mono' : ''} ${m.mirror && !m.prompt ? 'mirror' : ''}` }, m.big));
  if (m.lines) body.append(h('div', { class: 'lines' }, m.lines.map((l) => h('div', {}, l))));
  if (m.clue) body.append(h('div', { class: 'clue' }, h('small', {}, m.clue.label), h('div', {}, m.clue.text)));
  if (m.data?.method === 'morse') body.append(morseTable());
  if (m.data?.method === 'caesar' || m.data?.method === 'atbash' || m.data?.method === 'number') body.append(alphabetStrip(m.data.method));

  if (tries > 1 && !['gps', 'photo', 'draw', 'hunt'].includes(m.check.kind)) {
    body.append(h('div', { class: 'tries' }, 'Försök: ', ...Array.from({ length: tries }, (_, i) => h('span', { class: `dot ${i < wrong ? 'used' : ''}` }))));
  }
  if (wrong > 0 && m.hint) body.append(h('div', { class: 'hint' }, `💡 Ledtråd: ${m.hint}`));

  if (pending) {
    body.append(h('div', { class: 'pending' }, h('div', { class: 'spinner' }), h('p', {}, 'Högkvarteret granskar ert bidrag…'), h('small', {}, 'Tiden räknas fram till när ni skickade in.')));
    return card;
  }

  const rj = opts.reject;
  if (rj && !pending) {
    const names = rj.items && m.check.kind === 'hunt' ? rj.items.map((i) => m.check.items[i]).filter(Boolean) : null;
    body.append(h('div', { class: 'reject-box' }, h('b', {}, '❌ Högkvarteret nekade ert bidrag'), rj.reason ? h('p', {}, `”${rj.reason}”`) : null,
      names ? h('p', { class: 'small' }, names.length === m.check.items.length ? 'Gör om alla bilderna.' : `Gör bara om: ${names.join(', ')}. Övriga bilder är sparade.`) : h('p', { class: 'small' }, 'Försök igen!')));
  }
  if (opts.preview) { body.append(previewOf(m)); return card; }

  let inner;
  const k = m.check.kind;
  if (k === 'text') inner = textInput(m, ctx);
  else if (k === 'choice') inner = choiceInput(m, ctx);
  else if (k === 'photo') inner = photoInput(m, ctx);
  else if (k === 'draw') inner = drawInput(m, ctx);
  else if (k === 'gps') inner = gpsMission(m, ctx);
  else if (k === 'game') inner = gameMission(m, ctx);
  else if (k === 'motion') inner = motionMission(m, ctx);
  else if (k === 'order') inner = orderInput(m, ctx);
  else if (k === 'blitz') inner = blitzInput(m, ctx);
  else if (k === 'hunt') inner = huntInput(m, ctx, rj);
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
    if (checkText(inp.value, m.check)) ctx.correct();
    else {
      if (m.check.hilo && m.check.num != null) {
        const n = parseFloat(inp.value.replace(/\s/g, '').replace(',', '.'));
        if (!Number.isNaN(n)) setTimeout(() => toast(n < m.check.num ? `⬆️ HÖGRE än ${inp.value}!` : `⬇️ LÄGRE än ${inp.value}!`, 'warn'), 900);
      }
      ctx.wrong();
    }
    setTimeout(() => (busy = false), 600);
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }, 50);
  return h('div', { class: 'answer-box' }, inp, h('button', { class: 'btn big', onclick: go }, 'Skicka svar ➜'));
}

// ---- Sortera: tryck i rätt ordning
function orderInput(m, ctx) {
  const ans = m.check.answer;
  let picked = [];
  const list = h('div', { class: 'order-picked' });
  const btns = m.check.shown.map((o) => h('button', { class: 'btn choice', onclick: (e) => {
    if (picked.includes(o)) return;
    picked.push(o); e.currentTarget.disabled = true; e.currentTarget.prepend(h('span', { class: 'onum' }, picked.length));
    sfx.tap(); draw();
    if (picked.length === ans.length) setTimeout(() => (picked.every((x, i) => x === ans[i]) ? ctx.correct() : ctx.wrong()), 400);
  } }, o));
  const draw = () => { list.innerHTML = ''; picked.forEach((x, i) => list.append(h('span', { class: 'chip' }, `${i + 1}. ${x}`))); };
  const reset = h('button', { class: 'btn small ghost', onclick: () => { picked = []; btns.forEach((b) => { b.disabled = false; b.querySelector('.onum')?.remove(); }); draw(); } }, '↩️ Börja om');
  return h('div', {}, list, h('div', { class: 'choices' }, btns), reset);
}

// ---- Sant/falskt-blixten
function blitzInput(m, ctx) {
  const items = m.check.items;
  let i = 0, right = 0;
  const q = h('div', { class: 'blitz-q' });
  const prog = h('div', { class: 'game-clock' });
  const box = h('div', { class: 'game' }, prog, q);
  const btnT = h('button', { class: 'btn big ok' }, '✅ SANT');
  const btnF = h('button', { class: 'btn big danger' }, '❌ FALSKT');
  const show = () => { prog.textContent = `${i + 1} / ${items.length}   ·   ${right} rätt`; q.textContent = items[i].t; q.classList.remove('flash-ok', 'flash-bad'); };
  const answer = (v) => {
    const ok = items[i].a === v; if (ok) right++;
    q.classList.add(ok ? 'flash-ok' : 'flash-bad'); ok ? sfx.tap() : sfx.bad();
    btnT.disabled = btnF.disabled = true;
    setTimeout(() => {
      btnT.disabled = btnF.disabled = false; i++;
      if (i < items.length) return show();
      if (right >= m.check.need) ctx.correct();
      else { toast(`${right} av ${items.length} rätt – ${m.check.need} krävdes.`, 'warn'); ctx.wrong(); }
    }, 650);
  };
  btnT.onclick = () => answer(true); btnF.onclick = () => answer(false);
  box.append(h('div', { class: 'row' }, btnT, btnF));
  show();
  return box;
}

// ---- Fotojakt-lista: fota alla saker, skicka collage
function huntInput(m, ctx, rj) {
  const key = `uj-hunt-${m.uid}`;
  let shots = {};
  try { shots = JSON.parse(sessionStorage.getItem(key)) || {}; } catch { /* */ }
  const rejected = new Set(rj?.items || []);
  // Delvis nekad fotojakt: hämta de godkända bilderna från förra bidraget
  if (rj?.subId && rj.items && !Object.keys(shots).length && ctx.loadSub) {
    ctx.loadSub(rj.subId).then((sub) => {
      if (!sub || !Array.isArray(sub.shots) || Object.keys(shots).length) return;
      sub.shots.forEach((x, i) => { if (!rejected.has(i) && x.img) shots[i] = x.img; });
      save(); draw();
    }).catch(() => {});
  }
  const items = m.check.items;
  const box = h('div', { class: 'hunt' });
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden' });
  let target = null;
  const counter = h('div', { class: 'game-clock' });
  const grid = h('div', { class: 'hunt-grid' });
  const send = h('button', { class: 'btn big' }, '📤 Skicka collaget till Högkvarteret');
  const save = () => { try { sessionStorage.setItem(key, JSON.stringify(shots)); } catch { toast('Mobilens minne är fullt – skicka snart!', 'warn'); } };
  const draw = () => {
    grid.innerHTML = '';
    const n = Object.keys(shots).length;
    counter.textContent = `📸 ${n} av ${items.length} hittade`;
    send.disabled = n < items.length;
    items.forEach((it, i) => grid.append(h('button', { class: `hunt-cell ${shots[i] ? 'got' : ''}`, onclick: () => { target = i; file.value = ''; file.click(); } },
      shots[i] ? h('img', { src: shots[i], alt: it }) : h('span', { class: 'hunt-plus' }, rejected.has(i) ? '🔁' : '📷'), h('span', { class: 'hunt-label' }, `${shots[i] ? '✅ ' : rejected.has(i) ? '❌ ' : ''}${cap(it)}`))));
  };
  file.onchange = async () => {
    if (!file.files[0] || target == null) return;
    try { shots[target] = await compressImage(file.files[0], 420, 0.55); save(); sfx.tap(); draw(); }
    catch { toast('Kunde inte läsa bilden', 'warn'); }
  };
  send.onclick = async () => {
    send.disabled = true; send.textContent = 'Bygger collage…';
    const img = await collage(items, shots);
    try { sessionStorage.removeItem(key); } catch { /* */ }
    ctx.photo(img, { shots: items.map((it, i) => ({ item: it, img: shots[i] })) });
  };
  draw();
  box.append(counter, h('p', { class: 'small muted' }, 'Tryck på en ruta för att fota just den saken. Ni kan byta bild genom att trycka igen.'), file, grid, send);
  return box;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
async function collage(items, shots) {
  const n = items.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), S = 300, LBL = 40;
  const c = document.createElement('canvas'); c.width = cols * S; c.height = rows * (S + LBL);
  const x = c.getContext('2d'); x.fillStyle = '#0b1026'; x.fillRect(0, 0, c.width, c.height);
  await Promise.all(items.map((it, i) => new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const cx = (i % cols) * S, cy = Math.floor(i / cols) * (S + LBL);
      const k = Math.max(S / img.width, S / img.height), w = img.width * k, hh = img.height * k;
      x.save(); x.beginPath(); x.rect(cx, cy, S, S); x.clip(); x.drawImage(img, cx + (S - w) / 2, cy + (S - hh) / 2, w, hh); x.restore();
      x.fillStyle = '#facc15'; x.fillRect(cx, cy + S, S, LBL); x.fillStyle = '#111'; x.font = 'bold 20px system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText(`${i + 1}. ${cap(it)}`.slice(0, 26), cx + S / 2, cy + S + 27, S - 10); res();
    };
    img.onerror = res; img.src = shots[i];
  })));
  return compressImage(c, 900, 0.62);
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

// Spelledarens övervakning: samma uppdrag som laget ser, men utan knappar och med facit.
function previewOf(m) {
  const c = m.check, k = c.kind;
  const facit = (txt) => h('div', { class: 'facit' }, h('small', {}, '🔑 Facit (syns bara för dig)'), h('div', {}, txt));
  const note = (txt) => h('p', { class: 'muted small' }, txt);
  if (k === 'text') return facit(c.kw ? `Nyckelord: ${c.kw.join(', ')}` : c.num != null ? `${String(c.num).replace('.', ',')}${c.tol ? ` (±${c.tol})` : ''}` : [...new Set((c.accept || []).map((x) => String(x).toLowerCase()))].slice(0, 3).join(' / '));
  if (k === 'choice') return h('div', { class: 'choices' }, c.options.map((o, i) => h('div', { class: `btn choice ${i === c.correct || i === c.also ? 'right' : ''}` }, o)));
  if (k === 'order') return h('div', {}, note('Laget ser sakerna i blandad ordning:'), h('div', { class: 'choices' }, c.shown.map((o) => h('div', { class: 'btn choice' }, o))), facit(c.answer.join(' → ')));
  if (k === 'blitz') return h('div', {}, note(`Laget svarar på ett påstående i taget (minst ${c.need} rätt):`), h('ol', { class: 'blitz-list' }, c.items.map((x) => h('li', {}, `${x.a ? '✅' : '❌'} ${x.t}`))));
  if (k === 'hunt') return h('div', {}, note('Laget ska fota alla dessa och skicka ett collage:'), h('ul', { class: 'blitz-list' }, c.items.map((x) => h('li', {}, `📸 ${x}`))));
  if (k === 'photo') return note('📷 Laget tar ett foto och skickar till dig för granskning.');
  if (k === 'draw') return note('✏️ Laget ritar på skärmen och skickar teckningen till dig för granskning.');
  if (k === 'gps') return note(`📍 Laget ser en ${c.variant === 'hotcold' ? 'varmt/kallt-mätare' : c.variant === 'compass' ? 'kompassuppgift utan karta' : c.variant === 'route' ? 'rutt med flera punkter' : 'pil och karta'} mot en punkt ca ${c.dist || '?'} m bort från där de stod när uppdraget började.`);
  if (k === 'game') return note('🎮 Laget spelar minispelet på sin skärm.');
  if (k === 'motion') return note('🤸 Laget gör rörelseprovet med telefonen.');
  return note('');
}
