// Uppdragsgenerator: plockar och skapar uppdrag ur banken så att varje spel blir unikt.
// Varje innehåll kan dessutom visas i flera FORMAT (fritt svar, flerval, luckor,
// blandade bokstäver, spegelvänt, högre/lägre …) och på tre SVÅRIGHETSNIVÅER.
import * as B from './bank.js';
import { HUNTS, GPS_QUIRKS, OTHER_QUIRKS } from './bank2.js';

export const TYPES = {
  riddle: { label: 'Gåta', emoji: '🧩', color: '#a78bfa', par: 60 },
  emoji: { label: 'Emoji-rebus', emoji: '🎬', color: '#f472b6', par: 50 },
  quiz: { label: 'Snabbquiz', emoji: '🧠', color: '#60a5fa', par: 25 },
  web: { label: 'Nätjakt', emoji: '🔎', color: '#22d3ee', par: 90 },
  cipher: { label: 'Knäck koden', emoji: '🔐', color: '#facc15', par: 75 },
  logic: { label: 'Hjärngympa', emoji: '⚙️', color: '#fb923c', par: 60 },
  photo: { label: 'Fotojakt', emoji: '📸', color: '#4ade80', par: 150 },
  hunt: { label: 'Fotojakt-lista', emoji: '🧺', color: '#86efac', par: 300 },
  draw: { label: 'Rita', emoji: '🎨', color: '#f87171', par: 120 },
  gps: { label: 'Spaning ute', emoji: '📍', color: '#34d399', par: 180 },
  game: { label: 'Agentprov', emoji: '🎮', color: '#c084fc', par: 45 },
  motion: { label: 'Rörelse', emoji: '🤸', color: '#fbbf24', par: 40 },
  sort: { label: 'Sortera', emoji: '🔢', color: '#38bdf8', par: 45 },
  blitz: { label: 'Sant eller falskt', emoji: '⚡', color: '#fb7185', par: 60 },
  chain: { label: 'Kedjeuppdrag', emoji: '🔗', color: '#e879f9', par: 300 },
};

export const LEVELS = {
  easy: { label: '🟢 Lätt', parK: 1.4, gps: [30, 55], route: [25, 35], hunt: [5, 5], minPerMission: 1.5 },
  normal: { label: '🟡 Normal', parK: 1, gps: [45, 80], route: [35, 45], hunt: [6, 7], minPerMission: 2.2 },
  hard: { label: '🔴 Svår', parK: 0.75, gps: [65, 95], route: [45, 55], hunt: [8, 10], minPerMission: 3.2 },
};

// ---- slump
export function rng(seed) {
  let s = typeof seed === 'number' ? seed : [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const R = { r: Math.random };
const ri = (a, b) => a + Math.floor(R.r() * (b - a + 1));
const pick = (arr) => arr[Math.floor(R.r() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (w) => { const e = Object.entries(w).filter(([, v]) => v > 0); let x = R.r() * e.reduce((a, [, v]) => a + v, 0); for (const [k, v] of e) { x -= v; if (x <= 0) return k; } return e[0][0]; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function pickUnused(arr, prefix, used) {
  const free = arr.map((x, i) => i).filter((i) => !used.has(`${prefix}:${i}`));
  const i = free.length ? pick(free) : ri(0, arr.length - 1);
  return [arr[i], `${prefix}:${i}`];
}
const SV = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 'Å': '.--.-', 'Ä': '.-.-', 'Ö': '---.' };
export { MORSE, SV };
const fmtNum = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',');

// ---------- FORMATLAGER ----------
const FORMAT_W = {
  easy: { choice: 3, blanks: 2, scramble: 2, free: 1, mirror: 0.6 },
  normal: { free: 2, choice: 1.5, blanks: 1.2, scramble: 1, mirror: 1 },
  hard: { free: 3, mirror: 2, blanks: 0.6, choice: 0.4, scramble: 0.3 },
};
const NUM_W = { easy: { choice: 3, hilo: 2, free: 0.5 }, normal: { hilo: 2, free: 1.5, choice: 1, mirror: 0.6 }, hard: { free: 2.5, hilo: 1, mirror: 1 } };

function numChoices(n) {
  const set = new Set([fmtNum(n)]);
  const year = Number.isInteger(n) && n > 1000 && n < 2100;
  const deltas = year ? [1, 2, 3, 5, 7, 10, 15, 20, -1, -2, -3, -5, -7, -10, -15, -20] : Math.abs(n) < 12 && Number.isInteger(n) ? [1, 2, 3, -1, -2, 4] : [0.1, 0.2, 0.3, -0.1, -0.2, -0.3].map((k) => k * n);
  let g = 0;
  while (set.size < 4 && g++ < 60) { const v = n + pick(deltas); if (v >= 0) set.add(fmtNum(Number.isInteger(n) ? Math.round(v) : Math.round(v * 100) / 100)); }
  const options = shuffle([...set]);
  return { options, correct: options.indexOf(fmtNum(n)) };
}
function textChoices(answer, pool) {
  const others = shuffle(pool.filter((p) => p && p.toLowerCase() !== answer.toLowerCase())).slice(0, 3);
  const options = shuffle([answer, ...others]);
  return { options, correct: options.indexOf(answer) };
}
function blanks(answer, reveal) {
  const chars = [...answer.toUpperCase()];
  const letters = chars.map((c, i) => (/[A-ZÅÄÖ0-9]/.test(c) ? i : -1)).filter((i) => i >= 0);
  const show = new Set(shuffle(letters).slice(0, Math.max(1, Math.round(letters.length * reveal))));
  show.add(letters[0]);
  return chars.map((c, i) => (c === ' ' ? '   ' : show.has(i) ? c : '_')).join(' ');
}
function scramble(answer) {
  const w = answer.toUpperCase().split(' ').map((x) => { let s; let n = 0; do { s = shuffle([...x]).join(''); } while (s === x && x.length > 2 && n++ < 9); return s; });
  return w.join('  ');
}

// Lägger på ett slumpat format på ett textuppdrag
function applyFormat(m, lv, { answer, pool = [], numeric = null, baseChoice = null }) {
  const simpleWord = answer && answer.length <= 14 && answer.split(' ').length <= 2 && !/[()\/]/.test(answer) && !/^\d/.test(answer);
  let w = { ...(numeric != null ? NUM_W[lv] : FORMAT_W[lv]) };
  if (numeric == null && !simpleWord) { delete w.blanks; delete w.scramble; }
  if (numeric == null && !baseChoice && pool.length < 3) delete w.choice;
  if (baseChoice && /[()]/.test(answer)) { w = { choice: 1, mirror: 0.5 }; }
  const f = wpick(w);
  m.format = f;
  if (f === 'choice') {
    const c = numeric != null ? numChoices(numeric) : baseChoice || textChoices(answer, pool);
    m.check = { kind: 'choice', options: c.options, correct: c.correct, also: c.also ?? -1 };
    m.fmtLabel = 'Flerval';
  } else {
    if (baseChoice) {
      const acc = [answer, ...answer.split(/[\/()]/).map((x) => x.trim()).filter((x) => x.length > 1)];
      m.check = { kind: 'text', accept: acc, ...(numeric != null ? { num: numeric, tol: 0 } : {}) };
    }
    if (f === 'blanks') { m.clue = { label: 'Svaret ser ut så här', text: blanks(answer, lv === 'easy' ? 0.55 : lv === 'hard' ? 0.25 : 0.4) }; m.fmtLabel = 'Bokstavsluckor'; }
    if (f === 'scramble') { m.clue = { label: 'Svarets bokstäver i fel ordning', text: scramble(answer) }; m.fmtLabel = 'Blandade bokstäver'; }
    if (f === 'mirror') { m.mirror = true; m.fmtLabel = 'Spegelvänd'; }
    if (f === 'hilo') { m.check = { ...m.check, hilo: true }; m.fmtLabel = 'Högre eller lägre'; m.hint = (m.hint ? m.hint + ' ' : '') + 'Fel svar ger ledtråden HÖGRE eller LÄGRE.'; }
    if (f === 'free') m.fmtLabel = 'Fritt svar';
  }
  return m;
}

// ---------- GENERATORER ----------
const G = {
  riddle(used, env, lv) {
    const src = lv === 'hard' && R.r() < 0.6 ? [B.RIDDLES_HARD, 'rh'] : [B.RIDDLES, 'riddle'];
    const [[q, acc, hint], id] = pickUnused(src[0], src[1], used);
    const pool = [...B.RIDDLES, ...B.RIDDLES_HARD].map((r) => cap(r[1][0]));
    const m = { id, title: 'Lös gåtan', prompt: q, check: { kind: 'text', accept: acc }, hint: lv === 'hard' ? null : hint };
    if (lv === 'easy' && hint) m.clue = { label: 'Ledtråd', text: hint };
    return applyFormat(m, lv, { answer: cap(acc[0]), pool });
  },
  emoji(used, env, lv) {
    const [[e, cat, acc], id] = pickUnused(B.EMOJI, 'emoji', used);
    const isKw = !Array.isArray(acc);
    const answer = isKw ? acc.full : cap(acc[0]);
    const pool = B.EMOJI.filter((x) => (x[1] === 'Ordspråk') === isKw).map((x) => (Array.isArray(x[2]) ? cap(x[2][0]) : x[2].full));
    const check = isKw ? { kind: 'text', accept: [acc.full], kw: acc.kw } : { kind: 'text', accept: acc };
    const m = { id, title: `Vad betyder emojierna? (${cat})`, prompt: isKw ? 'Skriv ordspråket – det räcker med de viktigaste orden.' : 'Skriv namnet.', big: e, check,
      hint: `Kategori: ${cat}.${isKw ? '' : ` Svaret har ${acc[0].length} tecken.`}` };
    return applyFormat(m, lv, { answer, pool });
  },
  quiz(used, env, lv) {
    const [[q, opts], id] = pickUnused(B.QUIZ, 'quiz', used);
    const options = shuffle(opts);
    const m = { id, title: 'Snabbquiz – ingen googling!', prompt: q, check: { kind: 'choice', options, correct: options.indexOf(opts[0]) } };
    const num = /^\d+$/.test(opts[0]) ? +opts[0] : null;
    return applyFormat(m, lv, { answer: opts[0], baseChoice: { options, correct: options.indexOf(opts[0]) }, numeric: num });
  },
  web(used, env, lv) {
    const [[q, acc, num], id] = pickUnused(B.WEB, 'web', used);
    const m = { id, title: 'Nätjakt – sök på nätet!', prompt: q, check: { kind: 'text', accept: acc, ...(num || {}) }, hint: 'Använd en sökmotor. Ju snabbare desto fler poäng!' };
    if (num && num.tol === 0) return applyFormat(m, lv, { answer: acc[0], numeric: num.num });
    if (num) { m.format = 'free'; m.fmtLabel = 'Ungefär rätt räcker'; return m; }
    const ql = q.toLowerCase();
    const pool = ql.includes('huvudstad') ? CAPITALS : /^vem |vem skapade|president|statsminister|astronaut/.test(ql) ? PEOPLE : ql.includes('berg') ? MOUNTAINS
      : [];
    const ans = pool === PEOPLE ? acc[0].split(' ').map(cap).join(' ') : cap(acc[0]);
    return applyFormat(m, lv, { answer: ans, pool });
  },
  cipher(used, env, lv) {
    const methods = lv === 'easy' ? ['reverse', 'anagram', 'number', 'caesar'] : ['caesar', 'number', 'reverse', 'morse', 'anagram', 'atbash'];
    const words = lv === 'easy' ? B.WORDS.filter((w) => w.length <= 5) : lv === 'hard' ? B.WORDS_HARD : B.WORDS;
    let w, m, id, n = 0;
    do { w = pick(words); m = pick(methods); id = `cipher:${m}:${w}`; } while (used.has(id) && n++ < 50);
    return cipherOf(w, m, lv, id);
  },
  logic(used, env, lv) {
    const v = pick(['seq', 'seq', 'clock', 'age', 'fruit', 'fruit', 'odd']);
    if (v === 'seq') {
      const types = lv === 'easy' ? ['add', 'add', 'mul'] : lv === 'hard' ? ['sq', 'fib', 'alt', 'sq1', 'dbl1', 'mul'] : ['add', 'mul', 'sq', 'fib', 'alt', 'tri'];
      const t = pick(types);
      let s = [];
      if (t === 'add') { const a = ri(1, 20), d = lv === 'easy' ? ri(2, 5) : ri(3, 12); s = [0, 1, 2, 3, 4, 5].map((i) => a + i * d); }
      if (t === 'mul') { const a = ri(1, 4), k = pick([2, 3]); s = [0, 1, 2, 3, 4, 5].map((i) => a * k ** i); }
      if (t === 'sq') { const o = ri(1, 5); s = [0, 1, 2, 3, 4, 5].map((i) => (i + o) ** 2); }
      if (t === 'sq1') { const o = ri(1, 4); s = [0, 1, 2, 3, 4, 5].map((i) => (i + o) ** 2 + 1); }
      if (t === 'dbl1') { s = [ri(1, 5)]; while (s.length < 6) s.push(s.at(-1) * 2 + 1); }
      if (t === 'fib') { s = [ri(1, 3), ri(2, 5)]; while (s.length < 6) s.push(s.at(-1) + s.at(-2)); }
      if (t === 'alt') { const a = ri(10, 30), u = ri(3, 9), d = ri(1, 4); s = [a]; for (let i = 1; i < 6; i++) s.push(s.at(-1) + (i % 2 ? u : -d)); }
      if (t === 'tri') { const o = ri(0, 3); s = [1, 3, 6, 10, 15, 21, 28, 36, 45].slice(o, o + 6); }
      const m = { id: `logic:seq:${s.join(',')}`, title: 'Vilket tal kommer sen?', prompt: 'Hitta mönstret i talserien.', big: s.slice(0, 5).join(', ') + ', ?',
        check: { kind: 'text', accept: [String(s[5])], num: s[5], tol: 0 }, hint: 'Titta på skillnaden mellan talen.' };
      return applyFormat(m, lv, { answer: String(s[5]), numeric: s[5] });
    }
    if (v === 'clock') {
      const h = ri(6, 20), m = lv === 'hard' ? ri(0, 59) : pick([0, 15, 30, 45]), ah = ri(1, lv === 'hard' ? 5 : 3), am = lv === 'hard' ? ri(5, 55) : pick([15, 30, 45]);
      const tot = (h * 60 + m + ah * 60 + am) % 1440, H = Math.floor(tot / 60), M = tot % 60;
      const f = (a, b) => `${a}:${String(b).padStart(2, '0')}`;
      return { id: `logic:clock:${h}${m}${ah}${am}`, title: 'Agentklockan', prompt: `Klockan är ${f(h, m)}. Uppdraget startar om ${ah} timmar och ${am} minuter. Vad är klockan då? (skriv t.ex. 14:30)`,
        check: { kind: 'text', accept: [f(H, M), `${H}.${String(M).padStart(2, '0')}`, `${H}${String(M).padStart(2, '0')}`, f(H % 12 || 12, M)] }, format: 'free', fmtLabel: 'Fritt svar' };
    }
    if (v === 'age') {
      const b = ri(4, 15), k = lv === 'easy' ? 2 : lv === 'hard' ? pick([3, 4]) : pick([2, 3]), a = b * k, sum = a + b;
      const word = { 2: 'dubbelt', 3: 'tre gånger', 4: 'fyra gånger' }[k];
      const m = { id: `logic:age:${a}${b}`, title: 'Åldersgåtan', prompt: `Agent Alva är ${word} så gammal som Agent Bo. Tillsammans är de ${sum} år. Hur gammal är Alva?`,
        check: { kind: 'text', accept: [String(a)], num: a, tol: 0 }, hint: `Bo är ${sum} delat med ${k + 1}.` };
      return applyFormat(m, lv, { answer: String(a), numeric: a });
    }
    if (v === 'fruit') {
      const [x, y, z] = shuffle(B.FRUITS).slice(0, 3);
      const vx = ri(2, 9), vy = ri(1, 9), vz = ri(1, 6);
      const lines = [`${x} + ${x} + ${x} = ${3 * vx}`, `${x} + ${y} + ${y} = ${vx + 2 * vy}`, `${y} + ${z} = ${vy + vz}`];
      const ans = lv === 'easy' ? vx + vy : vx + vy * vz;
      const m = { id: `logic:fruit:${x}${y}${z}${vx}${vy}${vz}`, title: 'Emoji-matte', prompt: lv === 'easy' ? `Varje symbol har ett värde. Vad blir  ${x} + ${y} ?` : `Varje symbol har ett värde. Vad blir  ${x} + ${y} × ${z} ?`,
        lines: lv === 'easy' ? lines.slice(0, 2) : lines, check: { kind: 'text', accept: [String(ans)], num: ans, tol: 0 }, hint: lv === 'easy' ? 'Börja med första raden.' : 'Gånger räknas före plus!' };
      return applyFormat(m, lv, { answer: String(ans), numeric: ans });
    }
    const [[opts, why], id] = pickUnused(B.ODD, 'odd', used);
    const options = shuffle(opts);
    return { id: `logic:${id}`, title: 'Vilken passar inte in?', prompt: 'En av dessa sticker ut. Vilken?',
      check: { kind: 'choice', options, correct: options.indexOf(opts[0]), also: B.ODD_FIX[opts[0]] ? options.indexOf(B.ODD_FIX[opts[0]][1]) : -1 }, explain: why };
  },
  photo(used, env) {
    const pools = [B.PHOTO_ANY, B.PHOTO_ANY];
    if (env !== 'indoor') pools.push(B.PHOTO_OUT);
    if (env !== 'outdoor') pools.push(B.PHOTO_IN);
    const useColor = R.r() < 0.3;
    let text, id, n = 0;
    do {
      if (useColor) { const c = pick(B.COLORS), p = pick(B.PROPS); text = /^(som|med) /.test(p) ? `Fota något ${c} ${p}.` : `Fota något ${c} som är ${p}.`; id = `photo:c:${c}${p}`; }
      else { const pool = pick(pools); text = pick(pool); id = `photo:${text}`; }
    } while (used.has(id) && n++ < 40);
    text = text.replace('{L}', pick('ABDEFHKLMOPSTUVY'.split(''))).replace('{N}', ri(2, 9)).replace('{C}', pick(B.COLORS));
    return { id, title: 'Fotojakt', prompt: text, check: { kind: 'photo' }, hint: 'Högkvarteret granskar bilden.' };
  },
  hunt(used, env, lv) {
    const ok = HUNTS.filter((x) => x.env === 'any' || (env === 'mixed') || x.env === env);
    const free = ok.filter((x) => !used.has(`hunt:${x.name}`));
    const hnt = pick(free.length ? free : ok);
    const n = ri(...LEVELS[lv].hunt);
    const items = typeof hnt.items === 'function' ? hnt.items(n, { ri, pick, shuffle }) : shuffle(hnt.items).slice(0, n);
    return { id: `hunt:${hnt.name}`, title: `${hnt.emoji} ${hnt.name}`, prompt: `${hnt.intro} Fota alla ${items.length} sakerna – sedan skickas ett collage till Högkvarteret.`,
      check: { kind: 'hunt', items }, par: 45 * items.length };
  },
  draw(used) {
    const [s, id] = pickUnused(B.DRAW, 'draw', used);
    return { id, title: 'Rita på tid', prompt: `Rita ${s} så att Högkvarteret förstår vad det är!`, check: { kind: 'draw' } };
  },
  gps(used, env, lv) {
    const v = pick(['goto', 'goto', 'hotcold', 'compass', 'route']);
    const L = LEVELS[lv];
    const dirs = [['norrut', 0], ['österut', 90], ['söderut', 180], ['västerut', 270]];
    if (v === 'goto') { const d = ri(...L.gps); return { id: `gps:goto:${d}`, title: 'Ta er till den hemliga punkten', prompt: `En hemlig punkt har dykt upp ca ${d} meter bort. Följ pilen eller kartan!`, check: { kind: 'gps', variant: v, dist: d }, par: 60 + d * 1.5 }; }
    if (v === 'hotcold') { const d = ri(L.gps[0], Math.min(L.gps[1], 85)); return { id: `gps:hot:${d}`, title: 'Varmt eller kallt?', prompt: 'Någonstans i närheten finns en gömd signal. Ni får bara veta om ni blir varmare eller kallare!', check: { kind: 'gps', variant: v, dist: d }, par: 120 + d * 2 }; }
    if (v === 'compass') { const [dn, b] = pick(dirs), d = Math.round(ri(...L.gps) / 10) * 10; return { id: `gps:comp:${b}${d}`, title: 'Kompassuppdraget', prompt: `Gå ${d} meter rakt ${dn}. Ingen karta – bara kompass och känsla! Tryck "Framme" när ni tror att ni är där.`, check: { kind: 'gps', variant: v, dist: d, bearing: b, dirName: dn }, par: 60 + d * 1.5 }; }
    return { id: `gps:route:${ri(1, 999)}`, title: 'Rita en triangel med fötterna', prompt: 'Besök tre hemliga punkter i rätt ordning. Tillsammans bildar de en triangel!', check: { kind: 'gps', variant: 'route', dist: ri(...L.route) }, par: 240 };
  },
  game(used, env, lv) {
    const v = pick(['stopwatch', 'memory', 'findodd', 'catch', 'mathrace']);
    const E = lv === 'easy', H = lv === 'hard';
    if (v === 'stopwatch') { const t = ri(4, 9), tol = E ? 0.6 : H ? 0.25 : 0.4; return { id: `game:sw:${t}`, title: 'Agentens inre klocka', prompt: `Starta klockan och stoppa den på exakt ${t},00 sekunder. Siffrorna försvinner efter 2 sekunder! (±${fmtNum(tol)} s godkänns)`, check: { kind: 'game', variant: v, target: t, tol } }; }
    if (v === 'memory') { const n = E ? 4 : H ? ri(7, 8) : ri(5, 6); return { id: `game:mem:${n}`, title: 'Minnesprovet', prompt: `Titta noga på sekvensen med ${n} färger – och upprepa den!`, check: { kind: 'game', variant: v, len: n } }; }
    if (v === 'findodd') { const secs = E ? 35 : H ? 18 : 25; return { id: `game:odd:${secs}`, title: 'Hitta dubbelagenten', prompt: `En av symbolerna är inte som de andra. Hitta den på ${secs} sekunder!`, check: { kind: 'game', variant: v, secs } }; }
    if (v === 'catch') { const n = E ? ri(8, 10) : H ? ri(17, 20) : ri(12, 15); return { id: `game:catch:${n}`, title: 'Fånga spionerna', prompt: `Tryck på ${n} spioner 🕵️ på 20 sekunder. Tryck INTE på poliserna 👮!`, check: { kind: 'game', variant: v, goal: n } }; }
    const cnt = E ? 5 : H ? 8 : 6, secs = E ? 50 : H ? 45 : 40;
    return { id: `game:math:${cnt}`, title: 'Huvudräkningsrace', prompt: `Lös ${cnt} snabba tal på ${secs} sekunder. Hjälps åt!`, check: { kind: 'game', variant: v, count: cnt, secs, hard: H, easy: E } };
  },
  motion(used, env, lv) {
    const v = pick(['shake', 'balance', 'jump']);
    const k = lv === 'easy' ? 0.7 : lv === 'hard' ? 1.4 : 1;
    if (v === 'shake') { const n = Math.round(ri(25, 35) * k); return { id: `motion:shake:${n}`, title: 'Skakprovet', prompt: `Skaka telefonen ${n} gånger på 15 sekunder (håll hårt!).`, check: { kind: 'motion', variant: v, goal: n } }; }
    if (v === 'balance') { const s = Math.round(ri(8, 11) * k); return { id: `motion:bal:${s}`, title: 'Balansprovet', prompt: `Håll telefonen helt platt (som en bricka) i ${s} sekunder – medan ni står på ett ben!`, check: { kind: 'motion', variant: v, secs: s } }; }
    const n = Math.round(ri(8, 12) * k); return { id: `motion:jump:${n}`, title: 'Hoppa som en agent', prompt: `Håll telefonen i handen och gör ${n} jämfotahopp!`, check: { kind: 'motion', variant: v, goal: n } };
  },
  sort(used, env, lv) {
    const [[fw, bw, items], id] = pickUnused(B.SORT, 'sort', used);
    const rev = R.r() < 0.4;
    const order = rev ? [...items].reverse() : items;
    const instr = rev ? bw : fw;
    const f = wpick(lv === 'easy' ? { first: 2, last: 2, order3: 2, order4: 0.5 } : lv === 'hard' ? { order4: 3, place: 1.5, order3: 0.5 } : { order4: 2, order3: 1.2, first: 1, last: 1, place: 1 });
    const base = { id, title: 'Sortera rätt', prompt: '' };
    if (f === 'order4' || f === 'order3') {
      let list = order;
      if (f === 'order3') { const drop = ri(0, 3); list = order.filter((_, i) => i !== drop); }
      return { ...base, prompt: `Tryck på sakerna i ordning från ${instr}.`, check: { kind: 'order', answer: list, shown: shuffle(list) }, format: f, fmtLabel: f === 'order4' ? 'Sortera 4' : 'Sortera 3' };
    }
    const shown = shuffle(order);
    if (f === 'first') return { ...base, prompt: `Ordningen är från ${instr}. Vilken kommer FÖRST?`, check: { kind: 'choice', options: shown, correct: shown.indexOf(order[0]) }, format: f, fmtLabel: 'Vem är först?' };
    if (f === 'last') return { ...base, prompt: `Ordningen är från ${instr}. Vilken kommer SIST?`, check: { kind: 'choice', options: shown, correct: shown.indexOf(order[3]) }, format: f, fmtLabel: 'Vem är sist?' };
    const p = ri(1, 2);
    return { ...base, prompt: `Ordningen är från ${instr}. Vilken hamnar på plats ${p + 1} av 4?`, check: { kind: 'choice', options: shown, correct: shown.indexOf(order[p]) }, format: f, fmtLabel: 'Rätt plats' };
  },
  blitz(used, env, lv) {
    const n = lv === 'easy' ? 5 : lv === 'hard' ? 8 : 6;
    const need = lv === 'easy' ? 4 : n - 1;
    const items = shuffle(B.TF).slice(0, n).map(([t, a]) => ({ t, a }));
    return { id: `blitz:${items.map((x) => x.t.length).join('')}`, title: '⚡ Sant eller falskt-blixten', prompt: `${n} påståenden – svara SANT eller FALSKT. Minst ${need} rätt krävs!`, check: { kind: 'blitz', items, need }, par: n * 9 };
  },
  chain(used, env, lv) {
    const out = env !== 'indoor';
    const variants = ['spyword', 'trio', 'codechain', 'brainhunt', ...(out ? ['delivery', 'delivery', 'treasure'] : [])];
    const v = pick(variants);
    const g = (t) => generate(t, env, [...used], lv);
    let steps, title, intro;
    if (v === 'delivery') { steps = [g('gps'), g('cipher')]; title = 'Hemlig leverans'; intro = 'Ta er till den hemliga punkten. Där väntar ett kodat meddelande!'; }
    if (v === 'treasure') { steps = [g('gps'), g('riddle'), g('photo')]; title = 'Skattjakten'; intro = 'Tre steg: hitta platsen, lös gåtan och bevisa med ett foto.'; }
    if (v === 'spyword') {
      const w = pick(B.PHOTO_WORDS), meth = pick(lv === 'easy' ? ['reverse', 'number', 'anagram'] : ['caesar', 'number', 'morse', 'atbash', 'reverse']);
      steps = [cipherOf(w, meth, lv, `cipher:${meth}:${w}`), { id: `cphoto:${w}`, title: 'Fota det hemliga ordet', prompt: `Det hemliga ordet var ${w}! Fota något som har med "${w.toLowerCase()}" att göra.`, check: { kind: 'photo' }, type: 'photo' }];
      title = 'Spionordet'; intro = 'Knäck koden – och leta sedan upp det hemliga föremålet!';
    }
    if (v === 'trio') { steps = [g('riddle'), g('logic'), g('quiz')]; title = 'Trippelprovet'; intro = 'Tre hjärnnötter i rad – gåta, logik och quiz.'; }
    if (v === 'codechain') { steps = [g('cipher'), g('emoji'), g('sort')]; title = 'Kodkedjan'; intro = 'Varje rätt svar låser upp nästa kodlås.'; }
    if (v === 'brainhunt') { steps = [g('blitz'), g('photo')]; title = 'Blixt och bild'; intro = 'Först en snabb sant/falskt-runda, sedan ett fotouppdrag.'; }
    steps = steps.map((s) => ({ type: s.type || 'cipher', par: s.par || 60, uid: s.uid || uidShort(), ...s, quirk: null }));
    return { id: `chain:${v}:${steps.map((s) => s.id).join('|')}`, title: `🔗 ${title}`, prompt: intro, steps, check: { kind: 'chain' }, par: steps.reduce((a, s) => a + s.par, 0) };
  },
};

function cipherOf(w, m, lv, id) {
  let code, help;
  if (m === 'caesar') { const k = lv === 'easy' ? 1 : lv === 'hard' ? ri(2, 5) : ri(1, 3); code = [...w].map((c) => (c === ' ' ? ' ' : SV[(SV.indexOf(c) + k) % SV.length])).join(''); help = `Varje bokstav har flyttats ${k} steg FRAMÅT i alfabetet. Flytta tillbaka!`; }
  if (m === 'number') { code = w.split(' ').map((x) => [...x].map((c) => SV.indexOf(c) + 1).join(' – ')).join('   /   '); help = 'A=1, B=2, C=3 … Å=27, Ä=28, Ö=29.'; }
  if (m === 'reverse') { code = [...w].reverse().join(' '); help = 'Spionen skrev meddelandet baklänges.'; }
  if (m === 'morse') { code = w.split(' ').map((x) => [...x].map((c) => MORSE[c]).join('  ')).join('   ///   '); help = 'Morsekod! Använd tabellen nedan. (/// = mellanslag)'; }
  if (m === 'anagram') { code = scramble(w); help = 'Bokstäverna har blandats. Kasta om dem!'; }
  if (m === 'atbash') { code = [...w].map((c) => (c === ' ' ? ' ' : SV[SV.length - 1 - SV.indexOf(c)])).join(''); help = 'Spegelalfabet: A↔Ö, B↔Ä, C↔Å … (första blir sista).'; }
  return { id, type: 'cipher', title: 'Knäck den hemliga koden', prompt: help, big: code, check: { kind: 'text', accept: [w.toLowerCase()] },
    data: { method: m }, hint: `Det hemliga ordet har ${w.replace(/ /g, '').length} bokstäver och börjar på ${w[0]}.`, format: m, fmtLabel: { caesar: 'Caesarchiffer', number: 'Sifferkod', reverse: 'Baklänges', morse: 'Morse', anagram: 'Anagram', atbash: 'Spegelalfabet' }[m] };
}

const CAPITALS = ['Oslo', 'Köpenhamn', 'Helsingfors', 'Reykjavik', 'Canberra', 'Ottawa', 'Wellington', 'Tokyo', 'Berlin', 'Madrid', 'Rom', 'Washington', 'Sydney', 'Toronto', 'Auckland', 'Peking', 'Vancouver', 'Melbourne'];
const PEOPLE = ['Selma Lagerlöf', 'Astrid Lindgren', 'Tove Jansson', 'Christer Fuglesang', 'Magdalena Andersson', 'Alfred Nobel', 'Greta Thunberg', 'Emmanuel Macron', 'Olof Palme', 'Carl von Linné', 'Jessica Meir', 'Stefan Löfven'];
const MOUNTAINS = ['Kebnekaise', 'Galdhøpiggen', 'Mont Blanc', 'Mount Everest', 'Matterhorn', 'Kilimanjaro', 'Sarektjåkkå', 'Åreskutan'];
const uidShort = () => Math.random().toString(36).slice(2, 9);

function addQuirk(m, type) {
  if (type === 'gps' || (type === 'chain' && m.steps?.some((s) => s.type === 'gps'))) m.quirk = pick(GPS_QUIRKS);
  else if (!['chain'].includes(type) && R.r() < 0.15) m.quirk = pick(OTHER_QUIRKS);
  return m;
}

export function generate(type, env = 'mixed', usedArr = [], level = 'normal') {
  const used = new Set(usedArr);
  const lv = LEVELS[level] ? level : 'normal';
  const m = G[type](used, env, lv);
  const t = TYPES[type];
  const par = Math.round((m.par || t.par) * LEVELS[lv].parK);
  return addQuirk({ type, ...m, par, uid: uidShort() }, type);
}

// Planera typordning för ett spel
export function planTypes(count, env, seed) {
  R.r = rng(seed);
  const w = env === 'indoor'
    ? { photo: 1.5, hunt: 1.4, draw: 1, riddle: 1.2, emoji: 1.2, quiz: 1.2, web: 1, cipher: 1.2, logic: 1.2, game: 1.2, motion: 0.8, sort: 1, blitz: 1, chain: 1.3 }
    : env === 'outdoor'
      ? { gps: 2.6, photo: 1.6, hunt: 1.6, riddle: 0.8, emoji: 0.8, quiz: 0.8, web: 0.8, cipher: 0.9, logic: 0.8, game: 0.8, motion: 0.8, draw: 0.3, sort: 0.7, blitz: 0.7, chain: 1.6 }
      : { gps: 1.8, photo: 1.4, hunt: 1.4, draw: 0.6, riddle: 1, emoji: 1, quiz: 1, web: 0.9, cipher: 1, logic: 1, game: 1, motion: 0.8, sort: 0.9, blitz: 0.9, chain: 1.5 };
  const types = Object.keys(w);
  let seq = shuffle(types).slice(0, Math.min(count, types.length));
  while (seq.length < count) seq.push(wpick(w));
  seq = shuffle(seq);
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] === seq[i - 1]) {
      const j = seq.findIndex((t, k) => k > i && t !== seq[i] && seq[k - 1] !== seq[i - 1] && seq[k + 1] !== seq[i]);
      if (j > 0) [seq[i], seq[j]] = [seq[j], seq[i]];
    }
  }
  R.r = Math.random;
  return seq;
}

// Bygg uppdrag för alla lag: samma typer, olika innehåll
// level kan vara en nivå för alla lag, eller en lista med en nivå per lag
export function planMissions(types, teamCount, env, level = 'normal') {
  const used = [];
  const out = [];
  for (let t = 0; t < teamCount; t++) {
    const lv = Array.isArray(level) ? level[t] || 'normal' : level;
    const list = types.map((ty) => { const m = generate(ty, env, used, lv); used.push(m.id); return m; });
    out.push(list);
  }
  return out;
}

export function estimateMinutes(count, level) { return Math.round(count * (LEVELS[level] || LEVELS.normal).minPerMission); }

// ---- Bonusuppdrag (korta)
const SNAPS = ['Fota lagledaren utan att lagledaren märker det! 🤫', 'Fota en lagkamrat som skrattar.', 'Ta en selfie med en grimas som skrämmer en spion.',
  'Fota något i närheten som är exakt lika stort som din hand.', 'Fota din sko bredvid något som börjar på samma bokstav som ditt namn.', 'Fota en sak som ser ut som en hemlig agent.',
  'Fota något som är lika gammalt som du (ungefär).', 'Ta en bild där det ser ut som att du håller något jättestort i handen.',
  'Fota en lagkamrat i en superhjältepose.', 'Fota något som har din favoritfärg.', 'Fota en skugga som ser rolig ut.'];
export function generateBonus(env, usedArr = [], level = 'normal') {
  const used = new Set(usedArr);
  const lv = LEVELS[level] ? level : 'normal';
  const v = pick(['quiz', 'quiz', 'emoji', 'riddle', 'cipher', 'sort', 'stopwatch', 'findodd', 'catch', 'snap', 'snap']);
  let m;
  if (['quiz', 'emoji', 'riddle', 'cipher', 'sort'].includes(v)) m = { type: v, ...G[v](used, env, lv) };
  else if (v === 'snap') { const s = pick(SNAPS); m = { type: 'photo', id: `bsnap:${s}`, title: 'Hemligt fotouppdrag', prompt: s, check: { kind: 'photo' } }; }
  else { let g = G.game(used, env, lv), n = 0; while (g.check.variant !== v && n++ < 60) g = G.game(used, env, lv); m = { type: 'game', ...g }; }
  return { ...m, par: 40, bonus: true, uid: uidShort() };
}
