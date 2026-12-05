// Minispel ("Agentprov") och rörelseuppdrag.
import { h, toast, sfx } from './ui.js';
import { LOOKALIKE } from './bank.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function gameMission(m, ctx) {
  const v = m.check.variant;
  const box = h('div', { class: 'game' });
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
  box.destroy = () => timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
  let over = false;
  const win = () => { if (over) return; over = true; box.destroy(); ctx.correct(); };
  const lose = (msg) => { if (over) return; over = true; box.destroy(); if (msg) toast(msg, 'warn'); ctx.wrong(); };

  if (v === 'stopwatch') {
    const disp = h('div', { class: 'sw-disp' }, '0,00');
    let t0 = 0, raf;
    const btn = h('button', { class: 'btn big' }, '▶️ Starta');
    btn.onclick = () => {
      if (!t0) {
        t0 = performance.now(); btn.textContent = '⏹️ Stoppa!'; btn.classList.add('danger');
        const loop = () => { const s = (performance.now() - t0) / 1000; disp.textContent = s < 2 ? s.toFixed(2).replace('.', ',') : '?,??'; raf = requestAnimationFrame(loop); };
        loop();
      } else {
        cancelAnimationFrame(raf);
        const s = (performance.now() - t0) / 1000, diff = s - m.check.target;
        disp.textContent = s.toFixed(2).replace('.', ',');
        btn.disabled = true;
        if (Math.abs(diff) <= (m.check.tol || 0.4)) later(win, 700);
        else later(() => lose(`${Math.abs(diff).toFixed(2).replace('.', ',')} s för ${diff > 0 ? 'sent' : 'tidigt'}!`), 900);
      }
    };
    box.append(h('div', { class: 'sw-target' }, `Mål: ${m.check.target},00 s`), disp, btn);
  }

  if (v === 'memory') {
    const cols = ['#ef4444', '#22c55e', '#3b82f6', '#facc15'];
    const seq = Array.from({ length: m.check.len }, () => ri(0, 3));
    const info = h('div', { class: 'mem-info' }, 'Titta noga…');
    const pads = cols.map((c, i) => h('button', { class: 'pad', style: { background: c }, disabled: true, 'aria-label': `Färg ${i + 1}` }));
    const flash = (i) => { pads[i].classList.add('lit'); sfx.tap(); later(() => pads[i].classList.remove('lit'), 380); };
    const startBtn = h('button', { class: 'btn big' }, '👀 Visa sekvensen');
    let pos = 0;
    startBtn.onclick = () => {
      startBtn.remove();
      seq.forEach((s, k) => later(() => flash(s), 700 * k + 400));
      later(() => { info.textContent = 'Din tur! Upprepa sekvensen.'; pads.forEach((p) => (p.disabled = false)); }, 700 * seq.length + 500);
    };
    pads.forEach((p, i) => (p.onclick = () => {
      flash(i);
      if (i !== seq[pos]) return lose('Fel färg!');
      pos++; info.textContent = `${pos} / ${seq.length}`;
      if (pos === seq.length) later(win, 400);
    }));
    box.append(info, h('div', { class: 'pads' }, pads), startBtn);
  }

  if (v === 'findodd') {
    const [a, b] = LOOKALIKE[ri(0, LOOKALIKE.length - 1)];
    const n = 42, odd = ri(0, n - 1);
    let left = m.check.secs || 25;
    const clock = h('div', { class: 'game-clock' }, `⏱️ ${left}`);
    const grid = h('div', { class: 'odd-grid' }, Array.from({ length: n }, (_, i) => h('button', { class: 'odd-cell', onclick: (e) => {
      if (i === odd) { e.target.classList.add('found'); later(win, 500); }
      else { left = Math.max(0, left - 3); sfx.bad(); e.target.classList.add('nope'); }
    } }, i === odd ? b : a)));
    every(() => { left--; clock.textContent = `⏱️ ${left}`; if (left <= 0) lose('Tiden tog slut!'); }, 1000);
    box.append(clock, grid);
  }

  if (v === 'catch') {
    let hits = 0, left = 20, started = false;
    const score = h('div', { class: 'game-clock' }, `🕵️ 0 / ${m.check.goal}   ⏱️ ${left}`);
    const arena = h('div', { class: 'arena' });
    const startBtn = h('button', { class: 'btn big' }, '▶️ Starta');
    const upd = () => (score.textContent = `🕵️ ${hits} / ${m.check.goal}   ⏱️ ${left}`);
    startBtn.onclick = () => {
      if (started) return; started = true; startBtn.remove();
      every(() => {
        const spy = Math.random() < 0.72;
        const t = h('button', { class: 'target', style: { left: `${ri(4, 82)}%`, top: `${ri(4, 82)}%` } }, spy ? '🕵️' : '👮');
        t.onclick = () => { t.remove(); if (spy) { hits++; sfx.tap(); } else { hits = Math.max(0, hits - 2); sfx.bad(); } upd(); if (hits >= m.check.goal) win(); };
        arena.append(t); later(() => t.remove(), 1100);
      }, 520);
      every(() => { left--; upd(); if (left <= 0) lose(`Ni fångade ${hits} av ${m.check.goal}.`); }, 1000);
    };
    box.append(score, arena, startBtn);
  }

  if (v === 'mathrace') {
    const N = m.check.count || 6, E = m.check.easy, H = m.check.hard;
    const qs = Array.from({ length: N }, () => {
      const op = E ? ['+', '−'][ri(0, 1)] : ['+', '−', '×'][ri(0, 2)];
      if (op === '+') { const a = ri(5, E ? 30 : H ? 120 : 60), b = ri(5, E ? 20 : H ? 90 : 40); return [`${a} + ${b}`, a + b]; }
      if (op === '−') { const a = ri(20, E ? 50 : H ? 150 : 90), b = ri(3, a - 1); return [`${a} − ${b}`, a - b]; }
      const a = ri(2, H ? 15 : 10), b = ri(2, H ? 12 : 10); return [`${a} × ${b}`, a * b];
    });
    let i = 0, left = m.check.secs || 40;
    const clock = h('div', { class: 'game-clock' }, `⏱️ ${left}   1 / ${N}`);
    const q = h('div', { class: 'big-q' }, qs[0][0] + ' = ?');
    const inp = h('input', { class: 'answer', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Svar' });
    const go = () => {
      if (parseInt(inp.value, 10) === qs[i][1]) {
        sfx.tap(); i++; inp.value = '';
        if (i === qs.length) return win();
        q.textContent = qs[i][0] + ' = ?'; clock.textContent = `⏱️ ${left}   ${i + 1} / ${N}`;
      } else { inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400); }
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    every(() => { left--; clock.textContent = `⏱️ ${left}   ${i + 1} / ${N}`; if (left <= 0) lose('Tiden tog slut!'); }, 1000);
    box.append(clock, q, inp, h('button', { class: 'btn big', onclick: go }, 'OK'));
    later(() => inp.focus(), 100);
  }
  return box;
}

// ---- Rörelse
export function motionMission(m, ctx) {
  const v = m.check.variant;
  const box = h('div', { class: 'game' });
  const timers = []; const offs = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
  const listen = (ev, fn) => { window.addEventListener(ev, fn); offs.push(() => window.removeEventListener(ev, fn)); };
  box.destroy = () => { timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); offs.forEach((f) => f()); };
  let over = false;
  const win = () => { if (over) return; over = true; box.destroy(); ctx.correct(); };
  const lose = (msg) => { if (over) return; over = true; box.destroy(); if (msg) toast(msg, 'warn'); ctx.wrong(); };

  const big = h('div', { class: 'sw-disp' }, '0');
  const info = h('div', { class: 'mem-info' }, 'Tryck Starta när ni är redo.');
  const startBtn = h('button', { class: 'btn big' }, '▶️ Starta');
  box.append(info, big, startBtn);

  async function perm() {
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission();
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission();
    } catch { /* ignoreras */ }
  }

  // Reservläge om sensorer saknas: tryck/håll på knappen
  function fallback() {
    info.textContent = 'Ingen rörelsesensor hittades – kör tryckvarianten istället!';
    if (v === 'balance') {
      const need = m.check.secs; let held = 0, iv;
      const hold = h('button', { class: 'btn big hold' }, `✋ Håll inne i ${need} s – stående på ett ben!`);
      const stop = () => { clearInterval(iv); if (held < need && !over) { held = 0; big.textContent = '0'; } };
      hold.onpointerdown = (e) => { e.preventDefault(); iv = setInterval(() => { held += 0.1; big.textContent = held.toFixed(1).replace('.', ','); if (held >= need) { clearInterval(iv); win(); } }, 100); timers.push(iv); };
      hold.onpointerup = stop; hold.onpointerleave = stop;
      box.append(hold);
    } else {
      const goal = Math.round(m.check.goal * 2); let n = 0, left = 12, started = false;
      const tap = h('button', { class: 'btn big tapper' }, `👆 Tryck ${goal} gånger på 12 s!`);
      tap.onclick = () => {
        if (!started) { started = true; every(() => { left--; info.textContent = `⏱️ ${left} s kvar`; if (left <= 0) lose(`${n} av ${goal} tryck.`); }, 1000); }
        n++; big.textContent = n; sfx.tap(); if (n >= goal) win();
      };
      box.append(tap);
    }
  }

  startBtn.onclick = async () => {
    startBtn.remove();
    await perm();
    let got = false;
    if (v === 'balance') {
      let held = 0, flat = false;
      listen('deviceorientation', (e) => { if (e.beta == null) return; got = true; flat = Math.abs(e.beta) < 7 && Math.abs(e.gamma) < 7; });
      info.textContent = 'Håll telefonen platt med skärmen uppåt!';
      every(() => {
        if (!got) return;
        if (flat) { held += 0.1; box.classList.remove('bad'); } else { if (held > 0.5) sfx.bad(); held = 0; box.classList.add('bad'); }
        big.textContent = `${held.toFixed(1).replace('.', ',')} / ${m.check.secs}`;
        if (held >= m.check.secs) win();
      }, 100);
    } else {
      const goal = m.check.goal; let n = 0, up = false, lastT = 0, left = v === 'shake' ? 15 : 25;
      const [hi, lo, gap] = v === 'shake' ? [19, 13, 120] : [21, 8, 350];
      listen('devicemotion', (e) => {
        const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; got = true;
        const mag = Math.hypot(a.x, a.y, a.z), now = performance.now();
        if (!up && mag > hi && now - lastT > gap) { up = true; n++; lastT = now; big.textContent = `${n} / ${goal}`; sfx.tap(); if (n >= goal) win(); }
        else if (up && mag < lo) up = false;
      });
      info.textContent = v === 'shake' ? 'SKAKA!' : 'HOPPA!';
      every(() => { if (!got) return; left--; info.textContent = `${v === 'shake' ? 'SKAKA' : 'HOPPA'}! ⏱️ ${left}`; if (left <= 0) lose(`${n} av ${goal}.`); }, 1000);
    }
    later(() => { if (!got && !over) { box.destroy(); over = false; fallback(); } }, 1500);
  };
  return box;
}
