// Renderar ett uppdrag (huvud- eller bonusuppdrag).
import { h, toast, checkText, compressImage, sfx, playNotes } from './ui.js';
import { TYPES, MORSE, rng } from './missions.js';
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

  // Bilder, ljud och sådant som bara visas en kort stund
  let gate = null;
  if (m.svg) body.append(h('div', { class: 'pic-svg', html: m.svg }));
  if (m.picture) body.append(pictureBox(m.picture, wrong));
  if (opts.preview) {
    if (m.memo) body.append(h('div', { class: 'memo-box' }, h('small', { class: 'muted' }, `Laget får se detta i ${m.memo.secs} s:`), memoContent(m.memo)));
    if (m.flash) body.append(h('div', {}, h('small', { class: 'muted' }, `Laget får se bilden i ${m.flash.secs} s:`), flashField(m)));
    if (m.sound) body.append(h('p', { class: 'muted small' }, '🎧 Laget lyssnar på ljudet i sin telefon.'));
  } else {
    if (m.sound) body.append(soundBox(m));
    if (m.memo || m.flash) { gate = revealBox(m); body.append(gate.el); }
  }

  if (tries > 1 && !['gps', 'photo', 'draw', 'hunt', 'count'].includes(m.check.kind)) {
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
  else if (k === 'estimate') inner = estimateInput(m, ctx);
  else if (k === 'rhythm') inner = rhythmInput(m, ctx);
  else if (k === 'tapgrid') inner = tapgridInput(m, ctx);
  else if (k === 'count') inner = countInput(m, ctx);
  body.append(inner);
  if (gate && !gate.ready && inner) { inner.classList.add('hidden'); gate.onReady(() => inner.classList.remove('hidden')); }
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
  if (k === 'estimate') return h('div', {}, note(`Fullpoäng inom ${Math.round(c.bands[0] * 100)} %, godkänt inom ${Math.round(c.bands[2] * 100)} %.`), facit(`${String(c.num).replace('.', ',')} ${c.unit}`));
  if (k === 'rhythm') return h('div', {}, note('🥁 Laget lyssnar på rytmen och knackar den på en stor knapp.'), facit(c.gaps.map((g) => (g <= 300 ? 'kort' : g <= 550 ? 'mellan' : 'lång')).join(' – ')));
  if (k === 'tapgrid') return h('div', {}, note('Laget ska trycka på skillnaden i den högra bilden (markerad):'), h('div', { class: 'spot-wrap' }, gridEl(c.left, c.cols), gridEl(c.right, c.cols, c.diffs)));
  if (k === 'count') return note(c.tally ? `⏱️ Laget räknar i ${c.tally} sekunder med en räknare, skickar antal och foto.` : c.noNum ? '📷 Laget skickar ett foto som bevis.' : '🧮 Laget skriver antal och skickar ett foto som bevis.');
  if (k === 'photo') return note('📷 Laget tar ett foto och skickar till dig för granskning.');
  if (k === 'draw') return note('✏️ Laget ritar på skärmen och skickar teckningen till dig för granskning.');
  if (k === 'gps') return note(`📍 Laget ser en ${c.variant === 'hotcold' ? 'varmt/kallt-mätare' : c.variant === 'compass' ? 'kompassuppgift utan karta' : c.variant === 'route' ? 'rutt med flera punkter' : 'pil och karta'} mot en punkt ca ${c.dist || '?'} m bort från där de stod när uppdraget började.`);
  if (k === 'game') return note('🎮 Laget spelar minispelet på sin skärm.');
  if (k === 'motion') return note('🤸 Laget gör rörelseprovet med telefonen.');
  return note('');
}

// ================= NYA UPPDRAGSTYPER =================
const once = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const mark = (key, v = '1') => { try { sessionStorage.setItem(key, v); } catch { /* */ } };

// 🎧 Ljudspelare med begränsat antal uppspelningar
function soundBox(m) {
  const snd = m.sound, key = `uj-plays-${m.uid}`;
  let used = +(once(key) || 0);
  const disp = h('div', { class: 'sound-disp' }, '🔈');
  const btn = h('button', { class: 'btn big' });
  const upd = () => { const left = snd.plays - used; btn.disabled = left <= 0; btn.textContent = left > 0 ? `▶️ Spela ljudet (${left} ${left === 1 ? 'gång' : 'gånger'} kvar)` : '🔇 Inga fler uppspelningar'; };
  btn.onclick = async () => {
    if (used >= snd.plays) return;
    used++; mark(key, String(used)); btn.disabled = true; btn.textContent = '🔊 Lyssna…';
    disp.classList.add('playing');
    const p = playNotes(snd.notes, (i, n) => {
      if (!n.f) { disp.textContent = '…'; return; }
      disp.textContent = snd.labels && n.l ? `${snd.labelText || ''} ${n.l}` : '🔊';
      disp.classList.remove('pulse1'); void disp.offsetWidth; disp.classList.add('pulse1');
    });
    await p.done;
    disp.classList.remove('playing'); disp.textContent = '🔈'; upd();
  };
  upd();
  return h('div', { class: 'sound-box' }, disp, btn);
}

// Visa text/bild en kort stund – sedan döljs den och frågan visas
function revealBox(m) {
  const key = `uj-seen-${m.uid}`, secs = (m.memo || m.flash).secs;
  const cbs = [];
  const hiddenMsg = () => h('div', { class: 'memo-hidden' }, m.memo ? '🙈 Texten är dold – svara ur minnet!' : '🙈 Bilden är dold – svara ur minnet!');
  if (once(key)) return { el: hiddenMsg(), ready: true, onReady: () => {} };
  const box = h('div', { class: 'memo-box' });
  const gate = { el: box, ready: false, onReady: (f) => cbs.push(f) };
  const finish = () => { if (gate.ready) return; gate.ready = true; mark(key); box.replaceChildren(hiddenMsg()); cbs.forEach((f) => f()); };
  const start = () => {
    const bar = h('div', { class: 'imp-bar' }, h('div', { style: { animationDuration: `${secs}s` } }));
    box.replaceChildren(...[bar, m.memo ? memoContent(m.memo) : flashField(m), m.memo ? h('button', { class: 'btn small ghost', onclick: finish }, 'Jag är klar – dölj') : null].filter(Boolean));
    setTimeout(finish, secs * 1000);
  };
  box.append(h('p', {}, m.memo ? `Ni får se något i ${secs} sekunder. Läs noga – sedan försvinner det!` : `Bilden visas i bara ${secs} sekunder!`),
    h('button', { class: 'btn big', onclick: start }, `👀 Visa (${secs} s)`));
  return gate;
}
function memoContent(mm) {
  if (mm.text) return h('p', { class: 'memo-text' }, mm.text);
  if (mm.lines) return h('div', { class: 'memo-lines' }, mm.lines.map((l) => h('div', {}, l)));
  if (mm.grid) return gridEl(mm.grid, mm.cols);
  return h('div', { class: 'big-q mono' }, mm.big);
}
function gridEl(cells, cols, mark2 = [], onTap = null) {
  return h('div', { class: 'emo-grid', style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } },
    cells.map((e, i) => h(onTap ? 'button' : 'div', { class: `emo-cell ${mark2.includes(i) ? 'hit' : ''}`, onclick: onTap ? (ev) => onTap(i, ev.currentTarget) : null }, e)));
}
function flashField(m) {
  const f = m.flash, r = rng(m.uid);
  const items = [...Array(f.n).fill(f.e), ...Array(f.n2 || 0).fill(f.e2)];
  return h('div', { class: 'flash-field' }, items.map((e) => h('span', { style: { left: `${(r() * 92).toFixed(1)}%`, top: `${(r() * 88).toFixed(1)}%`, fontSize: `${(1.1 + r() * 0.6).toFixed(2)}rem` } }, e)));
}

// 🖼️ Inzoomad, pixlig eller siluett
function pictureBox(p, wrong) {
  const box = h('div', { class: 'pic-box' });
  if (p.mode === 'zoom') {
    const k = Math.max(1.2, p.k / (1 + wrong * 0.9));
    box.append(h('span', { class: 'pic-emoji', style: { transform: `scale(${k})`, transformOrigin: `${p.x}% ${p.y}%` } }, p.e));
  } else if (p.mode === 'pixel') {
    const px = p.px + wrong * 5, S = 220;
    const small = document.createElement('canvas'); small.width = small.height = px;
    const sx = small.getContext('2d'); sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.font = `${px * 0.85}px serif`; sx.fillText(p.e, px / 2, px / 2 + px * 0.05);
    const big = h('canvas', { width: S, height: S, class: 'pic-canvas' }); const bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(small, 0, 0, S, S);
    box.append(big);
  } else {
    box.append(h('span', { class: 'pic-emoji sil', style: { transform: p.flip === 'x' ? 'scaleX(-1)' : p.flip === 'y' ? 'scaleY(-1)' : 'none' } }, p.e));
  }
  return box;
}

// 📏 Uppskatta: poäng efter hur nära man är
function estimateInput(m, ctx) {
  const c = m.check;
  const inp = h('input', { class: 'answer', inputmode: 'decimal', placeholder: 'Er gissning…', autocomplete: 'off' });
  const go = () => {
    const x = parseFloat(inp.value.replace(/\s/g, '').replace(',', '.'));
    if (Number.isNaN(x)) return toast('Skriv ett tal', 'warn');
    const err = Math.abs(x - c.num) / Math.max(Math.abs(c.num), 1e-9);
    const band = c.bands.findIndex((b) => err <= b + 1e-9);
    if (band === -1) { setTimeout(() => toast(x < c.num ? `⬆️ För lite! Gissa HÖGRE än ${inp.value}` : `⬇️ För mycket! Gissa LÄGRE än ${inp.value}`, 'warn'), 900); ctx.wrong(); return; }
    btn.disabled = true;
    toast(`🎯 Rätt svar: ${String(c.num).replace('.', ',')} ${c.unit}. Ni var ${Math.round(err * 100)} % fel${band ? ` (−${band} p)` : ' – fullpoäng!'}`);
    setTimeout(() => ctx.correct(band), 1600);
  };
  inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  const btn = h('button', { class: 'btn big', onclick: go }, 'Skicka gissning ➜');
  return h('div', { class: 'answer-box' }, h('div', { class: 'est-row' }, inp, h('span', { class: 'unit' }, c.unit)), btn);
}

// 🥁 Härma rytmen
function rhythmInput(m, ctx) {
  const c = m.check, need = c.gaps.length + 1;
  let taps = [];
  const dots = h('div', { class: 'rhythm-dots' });
  const draw = () => { dots.replaceChildren(...Array.from({ length: need }, (_, i) => h('span', { class: `dot ${i < taps.length ? 'used' : ''}` }))); };
  const pad = h('button', { class: 'rhythm-pad', onpointerdown: (e) => {
    e.preventDefault();
    taps.push(performance.now()); sfx.tap(); pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit'); draw();
    if (taps.length < need) return;
    const g = taps.slice(1).map((t, i) => t - taps[i]);
    const sumG = g.reduce((a, b) => a + b, 0), sumC = c.gaps.reduce((a, b) => a + b, 0);
    const ok = g.every((x, i) => Math.abs(x / sumG - c.gaps[i] / sumC) <= c.tol * (c.gaps[i] / sumC) + 0.04);
    taps = []; setTimeout(draw, 400);
    ok ? ctx.correct() : ctx.wrong();
  } }, '🥁 KNACKA');
  draw();
  return h('div', { class: 'rhythm' }, h('p', { class: 'small muted' }, `Knacka ${need} gånger i samma rytm som ljudet. Tempot behöver inte vara exakt – men avstånden mellan slagen ska stämma.`), dots, pad,
    h('button', { class: 'btn small ghost', onclick: () => { taps = []; draw(); } }, '↺ Börja om'));
}

// 🔍 Hitta felet
function tapgridInput(m, ctx) {
  const c = m.check, key = `uj-found-${m.uid}`;
  const found = new Set(JSON.parse(once(key) || '[]'));
  const right = gridEl(c.right, c.cols, [...found], (i, el) => {
    if (found.has(i)) return;
    if (c.diffs.includes(i)) {
      found.add(i); mark(key, JSON.stringify([...found])); el.classList.add('hit'); sfx.tap();
      if (found.size >= c.diffs.length) setTimeout(() => ctx.correct(), 400);
      else toast(`✅ Bra! ${c.diffs.length - found.size} kvar`);
    } else { el.classList.add('miss'); setTimeout(() => el.classList.remove('miss'), 500); ctx.wrong(); }
  });
  return h('div', {}, h('div', { class: 'spot-wrap' }, h('div', {}, h('small', { class: 'muted' }, 'Original'), gridEl(c.left, c.cols)), h('div', {}, h('small', { class: 'muted' }, 'Kopia – tryck här'), right)));
}

// 🧮 Räkna i verkligheten: antal + foto till spelledaren
function countInput(m, ctx) {
  const c = m.check;
  const parts = [];
  let tallyN = 0;
  const inputs = c.noNum ? [] : (c.two || ['Antal']).map((lbl) => h('input', { class: 'answer', inputmode: 'numeric', placeholder: c.two ? `Antal ${lbl}` : 'Antal', autocomplete: 'off' }));
  if (c.tally) {
    const num = h('div', { class: 'tally-num' }, '0');
    const clock = h('div', { class: 'game-clock' }, `${c.tally} s`);
    const plus = h('button', { class: 'btn huge', disabled: true, onclick: () => { tallyN++; num.textContent = tallyN; sfx.tap(); } }, '+1');
    const minus = h('button', { class: 'btn small ghost', disabled: true, onclick: () => { tallyN = Math.max(0, tallyN - 1); num.textContent = tallyN; } }, '−1');
    const startB = h('button', { class: 'btn big', onclick: () => {
      startB.remove(); plus.disabled = minus.disabled = false;
      let left = c.tally;
      const iv = setInterval(() => { left--; clock.textContent = `${left} s`; if (left <= 5 && left > 0) sfx.tick(); if (left <= 0) { clearInterval(iv); plus.disabled = minus.disabled = true; clock.textContent = '⏰ Tiden är ute!'; sfx.ok(); if (inputs[0]) inputs[0].value = tallyN; } }, 1000);
      parts.iv = iv;
    } }, `⏱️ Starta räknaren (${c.tally} s)`);
    parts.push(h('div', { class: 'tally' }, clock, num, startB, plus, minus));
  }
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'hidden' });
  const prev = h('div', { class: 'photo-prev' });
  let img = null;
  file.onchange = async () => {
    if (!file.files[0]) return;
    prev.textContent = 'Förbereder bild…';
    try { img = await compressImage(file.files[0], 640, 0.6); prev.replaceChildren(h('img', { src: img, alt: 'Ert foto' })); } catch { prev.textContent = 'Kunde inte läsa bilden.'; }
  };
  const send = h('button', { class: 'btn big', onclick: () => {
    const vals = inputs.map((i) => i.value.trim());
    if (vals.some((v) => !v)) return toast('Skriv antalet först', 'warn');
    if (!img) return toast('Ta ett foto som bevis', 'warn');
    send.disabled = true; send.textContent = 'Skickar…';
    const answer = c.two ? c.two.map((l, i) => `${vals[i]} ${l}`).join(', ') : vals[0] ? `${vals[0]}` : null;
    ctx.photo(img, answer ? { answer } : {});
  } }, '📤 Skicka till Högkvarteret');
  const el = h('div', { class: 'photo-box' }, ...parts, ...inputs, file, h('button', { class: 'btn big secondary', onclick: () => file.click() }, '📷 Ta foto som bevis'), prev, send);
  el.destroy = () => clearInterval(parts.iv);
  return el;
}
