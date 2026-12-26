// Uppdragsgenerator: plockar och skapar uppdrag ur banken så att varje spel blir unikt.
// Varje innehåll kan dessutom visas i flera FORMAT (fritt svar, flerval, luckor,
// blandade bokstäver, spegelvänt, högre/lägre …) och på tre SVÅRIGHETSNIVÅER.
import * as B from './bank.js';
import { HUNTS, GPS_QUIRKS, OTHER_QUIRKS } from './bank2.js';
import * as B3 from './bank3.js';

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
  listen: { label: 'Lyssna', emoji: '🎧', color: '#f9a8d4', par: 50 },
  estimate: { label: 'Uppskatta', emoji: '📏', color: '#fdba74', par: 45 },
  recall: { label: 'Läs och minns', emoji: '📖', color: '#93c5fd', par: 50 },
  pic: { label: 'Bildgåta', emoji: '🖼️', color: '#a3e635', par: 50 },
  count: { label: 'Räkna', emoji: '🧮', color: '#fcd34d', par: 150 },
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
  // 🎧 Lyssna: telefonen spelar ljud (inga ljudfiler – tonerna skapas i webbläsaren)
  listen(used, env, lv) {
    const E = lv === 'easy', H = lv === 'hard';
    const plays = E ? 3 : H ? 1 : 2;
    const base = { title: '🎧 Lyssna noga!', hint: 'Höj volymen och var helt tysta i laget!' };
    const v = pick(['beeps', 'beeps', 'morse', 'highest', 'same', 'rhythm']);
    if (v === 'beeps') {
      if (!E && R.r() < 0.45) {
        const hi = ri(H ? 7 : 4, H ? 12 : 8), lo = ri(3, H ? 9 : 6);
        const seq = shuffle([...Array(hi).fill(1), ...Array(lo).fill(0)]);
        const notes = seq.map((x) => ({ f: x ? 1250 : 420, d: 120, g: ri(H ? 110 : 200, H ? 380 : 520) }));
        return { ...base, id: `listen:hl:${hi}:${lo}`, prompt: 'Telefonen spelar LJUSA och MÖRKA pip huller om buller. Hur många LJUSA pip hör ni?', sound: { notes, plays }, check: { kind: 'text', num: hi, tol: 0, accept: [String(hi)] }, format: 'beeps2', fmtLabel: 'Bara ljusa pip' };
      }
      const n = E ? ri(4, 8) : H ? ri(12, 18) : ri(7, 12);
      const notes = Array.from({ length: n }, () => ({ f: 880, d: 110, g: ri(E ? 380 : H ? 110 : 180, E ? 650 : H ? 420 : 520) }));
      return { ...base, id: `listen:beeps:${n}`, prompt: 'Hur många pip hör ni? Räkna tyst för er själva!', sound: { notes, plays }, check: { kind: 'text', num: n, tol: 0, accept: [String(n)] }, format: 'beeps', fmtLabel: 'Räkna pip' };
    }
    if (v === 'morse') {
      const words = B.WORDS.filter((w) => !w.includes(' ') && w.length >= 2 && w.length <= (E ? 3 : H ? 5 : 4));
      let w, n = 0; do { w = pick(words); } while (used.has(`listen:morse:${w}`) && n++ < 30);
      const u = E ? 120 : H ? 75 : 95;
      const notes = [];
      [...w].forEach((c, i) => [...MORSE[c]].forEach((sym, j, arr) => notes.push({ f: 700, d: sym === '.' ? u : u * 3, g: j === arr.length - 1 ? u * 4 : u, l: String(i + 1) })));
      return { ...base, id: `listen:morse:${w}`, prompt: `Lyssna på morsekoden – ett ord med ${w.length} bokstäver. Kort pip = prick, långt pip = streck. Använd tabellen!`, sound: { notes, plays: plays + 1, labels: true, labelText: 'Bokstav' },
        check: { kind: 'text', accept: [w.toLowerCase()] }, data: { method: 'morse' }, format: 'morse', fmtLabel: 'Morseljud' };
    }
    const SCALE = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784, 880];
    if (v === 'highest') {
      const k = E ? 3 : H ? 5 : 4;
      let idx;
      if (H) { const st = ri(0, SCALE.length - k); idx = shuffle(Array.from({ length: k }, (_, i) => st + i)); }
      else idx = shuffle(SCALE.map((_, i) => i)).slice(0, k);
      const L = 'ABCDE';
      const high = R.r() < 0.6;
      const target = idx.indexOf(high ? Math.max(...idx) : Math.min(...idx));
      const notes = idx.map((i, j) => ({ f: SCALE[i], d: 550, g: 350, l: L[j] }));
      const options = idx.map((_, j) => `Ton ${L[j]}`);
      return { ...base, id: `listen:hi:${idx.join('')}`, prompt: `Ni hör ${k} toner: ${options.join(', ')}. Vilken ton är ${high ? 'HÖGST (ljusast)' : 'LÄGST (mörkast)'}?`, sound: { notes, plays, labels: true, labelText: 'Ton' },
        check: { kind: 'choice', options, correct: target }, format: 'highest', fmtLabel: high ? 'Högsta tonen' : 'Lägsta tonen' };
    }
    if (v === 'same') {
      const len = E ? 3 : H ? 6 : 4;
      const mel = Array.from({ length: len }, () => ri(0, SCALE.length - 1));
      const diff = R.r() < 0.55;
      const mel2 = [...mel];
      if (diff) { const p = ri(0, len - 1), step = H ? (R.r() < 0.5 ? 1 : -1) : (R.r() < 0.5 ? 2 : -2); mel2[p] = Math.min(SCALE.length - 1, Math.max(0, mel[p] + step)); if (mel2[p] === mel[p]) mel2[p] = mel[p] === 0 ? 2 : mel[p] - 2; }
      const notes = [...mel.map((i) => ({ f: SCALE[i], d: 330, g: 90, l: '1' })), { f: 0, d: 900, g: 0, l: '' }, ...mel2.map((i) => ({ f: SCALE[i], d: 330, g: 90, l: '2' }))];
      const options = ['Samma melodi', 'Olika melodier'];
      return { ...base, id: `listen:same:${mel.join('')}${diff ? 'd' : 's'}`, prompt: `Ni hör två korta melodier efter varandra. Är de exakt likadana?`, sound: { notes, plays, labels: true, labelText: 'Melodi' },
        check: { kind: 'choice', options, correct: diff ? 1 : 0 }, format: 'same', fmtLabel: 'Samma eller olika?' };
    }
    const k = E ? 4 : H ? 7 : 5;
    const gaps = Array.from({ length: k - 1 }, () => pick(E ? [300, 700] : [250, 500, 750]));
    const notes = [...gaps.map((g) => ({ f: 640, d: 90, g: g - 90 })), { f: 640, d: 90, g: 0 }];
    return { ...base, id: `listen:rhythm:${gaps.join('-')}`, prompt: `Lyssna på rytmen (${k} slag) och knacka sedan samma rytm på den stora knappen!`, sound: { notes, plays: plays + 1 },
      check: { kind: 'rhythm', gaps, tol: E ? 0.38 : H ? 0.22 : 0.3 }, format: 'rhythm', fmtLabel: 'Härma rytmen', par: 60 };
  },
  // 📏 Uppskatta: ju närmare desto fler poäng
  estimate(used, env, lv) {
    const E = lv === 'easy', H = lv === 'hard';
    const k = E ? 1.4 : H ? 0.7 : 1;
    const bands = [0.1, 0.25, 0.5].map((x) => +(x * k).toFixed(3));
    const est = (num, unit) => ({ kind: 'estimate', num, unit, bands });
    const v = pick(['fact', 'fact', 'dots', 'crowd', 'percent', 'angle']);
    const title = '📏 Uppskatta – ju närmare desto bättre!';
    const hint = `Inom ${Math.round(bands[0] * 100)} % = fullpoäng, inom ${Math.round(bands[2] * 100)} % = godkänt med avdrag.`;
    if (v === 'fact') {
      const [[q, num, unit], id] = pickUnused(B3.ESTIMATES, 'est', used);
      return { id, title, prompt: q, check: est(num, unit), hint, format: 'fact', fmtLabel: 'Gissa siffran' };
    }
    if (v === 'dots' || v === 'crowd') {
      const n = E ? ri(10, 22) : H ? ri(45, 80) : ri(22, 40);
      const e = pick(['🔴', '⭐', '🐞', '🟦', '🍬', '🐟', '🌼', '🍪']);
      const secs = E ? 6 : H ? 3 : 4;
      if (v === 'crowd') {
        const e2 = pick(['🟡', '🍋', '🐥', '🌕'].filter((x) => x !== e)), n2 = Math.round(n * (0.5 + R.r()));
        return { id: `est:crowd:${n}`, title, prompt: `Ni får se en bild i ${secs} sekunder. Hur många ${e} finns det? (Bry er inte om ${e2})`, flash: { e, n, e2, n2, secs }, check: est(n, `st ${e}`), hint, format: 'crowd', fmtLabel: 'Folkmassan' };
      }
      return { id: `est:dots:${n}`, title, prompt: `Ni får se en bild i ${secs} sekunder. Hur många ${e} är det?`, flash: { e, n, secs }, check: est(n, `st ${e}`), hint, format: 'dots', fmtLabel: 'Blixtbild' };
    }
    if (v === 'percent') {
      const p = ri(4, 19) * 5 + ri(-2, 2);
      return { id: `est:pct:${p}`, title, prompt: 'Hur många procent av cirkeln är färgad?', svg: pieSvg(p), check: est(p, '%'), hint, format: 'percent', fmtLabel: 'Procent' };
    }
    const a = ri(2, 17) * 10 + ri(-4, 4);
    return { id: `est:ang:${a}`, title, prompt: 'Hur många grader är vinkeln mellan de två linjerna?', svg: angleSvg(a), check: est(a, 'grader'), hint: `${hint} (Rät vinkel = 90°)`, format: 'angle', fmtLabel: 'Vinkel' };
  },
  // 📖 Läs och minns: något visas en kort stund och försvinner – sedan kommer frågan
  recall(used, env, lv) {
    const E = lv === 'easy', H = lv === 'hard';
    const secs = E ? 30 : H ? 15 : 22;
    const title = '📖 Läs och minns';
    const v = pick(['story', 'story', 'missing', 'grid', 'digits', 'order']);
    const choiceOf = (answer, others) => { const options = shuffle([answer, ...shuffle(others.filter((x) => x !== answer)).slice(0, 3)]); return { kind: 'choice', options, correct: options.indexOf(answer) }; };
    if (v === 'story') {
      const gen = (x) => (/[sxz]$/.test(x) ? x : `${x}s`);
      const N = pick(B3.NAMES), P = pick(B3.PLACES), t = ri(8, 18), n = ri(2, 9), sn = pick(B3.SNACKS);
      const col = pick(B3.COLORS3), [item, g2] = pick(B3.BAGITEMS), [pet, petName] = pick(B3.PETS);
      const VEH = [['tog bussen', 'buss'], ['cyklade', 'cykel'], ['tog tåget', 'tåg'], ['åkte taxi', 'taxi'], ['tog båten', 'båt'], ['åkte spårvagn', 'spårvagn'], ['gick', 'till fots'], ['åkte sparkcykel', 'sparkcykel']];
      const [vt, vn] = pick(VEH);
      const text = `${N} ${vt} till ${P} klockan ${t}. I väskan låg ${n} ${sn}. ${N} hade ${g2} ${g2 === 'en' ? col[0] : col[1]} ${item} och sällskap av sin ${pet} som hette ${petName}.`;
      const qs = [
        [`Vilken färg hade ${gen(N)} ${item}?`, cap(col[0]), B3.COLORS3.map((c) => cap(c[0]))],
        [`Hur många ${sn} låg i väskan?`, String(n), [n - 2, n - 1, n + 1, n + 2, n + 3].filter((x) => x > 0).map(String)],
        [`Vad hette ${gen(N)} ${pet}?`, petName, B3.PETS.map((x) => x[1])],
        [`Vart skulle ${N}?`, cap(P), B3.PLACES.map(cap)],
        [`Vilken tid var det?`, `Klockan ${t}`, [t - 2, t - 1, t + 1, t + 2].map((x) => `Klockan ${x}`)],
        [`Hur tog sig ${N} dit?`, cap(vn), VEH.map((x) => cap(x[1]))],
        [`Vilket djur hade ${N} med sig?`, cap(pet), B3.PETS.map((x) => cap(x[0]))],
      ];
      const [q, ans, pool] = pick(qs);
      const check = H && !/^Klockan/.test(ans) ? { kind: 'text', accept: [ans.toLowerCase(), ...(/^\d+$/.test(ans) ? [] : [])], ...(/^\d+$/.test(ans) ? { num: +ans, tol: 0 } : {}) } : choiceOf(ans, pool);
      return { id: `recall:story:${N}${P}${t}`, title, prompt: q, memo: { text, secs }, check, format: 'story', fmtLabel: 'Berättelsen' };
    }
    if (v === 'missing' || v === 'order') {
      const k = E ? 5 : H ? 9 : 7;
      const words = shuffle(B3.MEMOWORDS).slice(0, k + 3);
      const list = words.slice(0, k), extra = words.slice(k);
      if (v === 'missing') {
        const ans = cap(extra[0]);
        const options = shuffle([ans, ...shuffle(list).slice(0, 3).map(cap)]);
        return { id: `recall:miss:${list.join('')}`, title, prompt: 'Vilket av dessa ord fanns INTE med i listan?', memo: { lines: list.map(cap), secs: Math.round(secs * 0.8) }, check: { kind: 'choice', options, correct: options.indexOf(ans) }, format: 'missing', fmtLabel: 'Vad saknas?' };
      }
      const p = ri(1, k - 1);
      return { id: `recall:order:${list.join('')}`, title, prompt: `Vilket ord stod på plats nummer ${p + 1} i listan?`, memo: { lines: list.map((w, i) => `${i + 1}. ${cap(w)}`), secs: Math.round(secs * 0.8) }, check: choiceOf(cap(list[p]), list.map(cap)), format: 'order', fmtLabel: 'Vilken plats?' };
    }
    if (v === 'grid') {
      const cols = H ? 4 : 3;
      const grid = shuffle(B3.MEMOEMOJI).slice(0, cols * cols);
      const pos = [['uppe till vänster', 0], ['uppe till höger', cols - 1], ['nere till vänster', cols * (cols - 1)], ['nere till höger', cols * cols - 1], ...(cols === 3 ? [['i mitten', 4]] : [['på andra raden längst till vänster', cols]])];
      const [where, i] = pick(pos);
      return { id: `recall:grid:${grid.join('')}`, title, prompt: `Vilken bild låg ${where}?`, memo: { grid, cols, secs: E ? 12 : H ? 7 : 9 }, check: choiceOf(grid[i], grid), format: 'grid', fmtLabel: 'Bildrutnät' };
    }
    const k = E ? 5 : H ? 9 : 7;
    const digits = Array.from({ length: k }, () => ri(0, 9)).join('');
    return { id: `recall:digits:${digits}`, title, prompt: 'Skriv sifferkoden ni just såg – i rätt ordning!', memo: { big: digits.split('').join(' '), secs: E ? 8 : H ? 5 : 6 }, check: { kind: 'text', accept: [digits] }, format: 'digits', fmtLabel: 'Sifferkod' };
  },
  // 🖼️ Bildgåtor
  pic(used, env, lv) {
    const E = lv === 'easy', H = lv === 'hard';
    const title = '🖼️ Bildgåtan';
    const v = pick(['spot', 'spot', 'zoom', 'pixel', 'sil', 'ladder', 'shapes']);
    if (v === 'spot') {
      const cols = E ? 3 : H ? 5 : 4, n = cols * cols;
      const [a, b] = pick(B3.LOOKPAIRS);
      const fill = shuffle(B3.MEMOEMOJI.filter((x) => x !== a && x !== b)).slice(0, H ? 3 : 2);
      const left = Array.from({ length: n }, () => (R.r() < 0.55 ? a : pick(fill)));
      const diffs = shuffle(left.map((x, i) => i).filter((i) => left[i] === a)).slice(0, H ? 2 : 1);
      if (!diffs.length) { left[0] = a; diffs.push(0); }
      const right = left.map((x, i) => (diffs.includes(i) ? b : x));
      return { id: `pic:spot:${left.join('')}`, title, prompt: H ? 'Det finns 2 skillnader mellan bilderna. Tryck på dem i den högra bilden!' : 'En ruta skiljer sig mellan bilderna. Tryck på den i den högra bilden!',
        check: { kind: 'tapgrid', left, right, cols, diffs }, format: 'spot', fmtLabel: 'Hitta felet' };
    }
    if (v === 'ladder') {
      const n = E ? 3 : H ? 5 : 4, rows = E ? 5 : H ? 11 : 8;
      const rungs = []; let last = -2;
      for (let r = 0; r < rows; r++) { let c; do { c = ri(0, n - 2); } while (c === last && n > 2); rungs.push({ r, c }); last = c; }
      let pos = ri(0, n - 1); const start = pos;
      rungs.forEach(({ c }) => { if (c === pos) pos++; else if (c === pos - 1) pos--; });
      const L = 'ABCDE';
      const options = Array.from({ length: n }, (_, i) => `${i + 1}`);
      return { id: `pic:ladder:${rungs.map((x) => x.c).join('')}${start}`, title, prompt: `Följ linjen från ${L[start]} uppifrån och ner. Varje gång ni når en tvärslå MÅSTE ni ta den. Vilken siffra hamnar ni på?`,
        svg: ladderSvg(n, rungs, start), check: { kind: 'choice', options, correct: pos }, format: 'ladder', fmtLabel: 'Linjelabyrint' };
    }
    if (v === 'shapes') {
      const total = E ? 12 : H ? 30 : 20;
      const shapes = ['cirklar', 'kvadrater', 'trianglar'], colors = [['röda', '#ef4444'], ['blå', '#3b82f6'], ['gula', '#facc15'], ['gröna', '#22c55e']];
      const items = Array.from({ length: total }, () => ({ s: ri(0, 2), c: ri(0, H ? 3 : 2) }));
      const t = { ...pick(items) };
      const ans = items.filter((x) => x.s === t.s && x.c === t.c).length;
      const q = `Hur många ${colors[t.c][0]} ${shapes[t.s]} finns det i bilden?`;
      const check = E ? (() => { const c = numChoices(ans); return { kind: 'choice', options: c.options, correct: c.correct }; })() : { kind: 'text', num: ans, tol: 0, accept: [String(ans)] };
      return { id: `pic:shapes:${items.map((x) => x.s + '' + x.c).join('')}`, title, prompt: q, svg: shapesSvg(items, colors.map((c) => c[1])), check, format: 'shapes', fmtLabel: 'Räkna former' };
    }
    const [[e, name, cat], id] = pickUnused(B3.PICS, 'pic', used);
    const pool = B3.PICS.filter((x) => x[2] === cat).map((x) => cap(x[1]));
    const picture = v === 'zoom' ? { e, mode: 'zoom', k: E ? 3.5 : H ? 8 : 5.5, x: ri(25, 75), y: ri(25, 75) }
      : v === 'pixel' ? { e, mode: 'pixel', px: E ? 12 : H ? 6 : 8 }
        : { e, mode: 'sil', flip: H ? pick(['x', 'y']) : '' };
    const prompt = { zoom: 'Vi har zoomat in jättemycket. Vad är det på bilden? (Bilden zoomar ut lite för varje fel svar.)', pixel: 'Bilden är supersuddig. Vad föreställer den? (Den blir skarpare för varje fel svar.)', sil: 'Bara skuggan syns! Vad är det?' }[v];
    const m = { id: `${id}:${v}`, title, prompt, picture, check: { kind: 'text', accept: [name] }, hint: `Kategori: ${cat}. ${name.length} bokstäver.`, format: v, fmtLabel: { zoom: 'Inzoomad', pixel: 'Pixlig', sil: 'Siluett' }[v] };
    if (!H) { const c = textChoices(cap(name), pool); m.check = { kind: 'choice', options: c.options, correct: c.correct }; }
    return m;
  },
  // 🧮 Räkna i verkligheten – svaret skickas med ett foto till spelledaren
  count(used, env, lv) {
    const E = lv === 'easy', H = lv === 'hard';
    const okEnv = (x) => x === 'any' || env === 'mixed' || x === env;
    const title = '🧮 Räkna i verkligheten';
    const v = pick(['count', 'count', 'tally', 'collect', 'pace', 'compare']);
    if (v === 'tally') {
      const [[txt], id] = pickUnused(B3.TALLIES.filter((x) => okEnv(x[1])), 'tally', used);
      const secs = E ? 45 : H ? 90 : 60;
      return { id, title, prompt: `${txt} ${secs} sekunder! Starta räknaren och tryck +1 för varje. Fota sedan platsen.`, check: { kind: 'count', tally: secs }, par: secs + 90, format: 'tally', fmtLabel: 'Räknaren' };
    }
    if (v === 'collect') {
      const [[what], id] = pickUnused(B3.COLLECTS.filter((x) => okEnv(x[1])), 'collect', used);
      const n = E ? ri(4, 6) : H ? ri(9, 13) : ri(6, 9);
      return { id: `${id}:${n}`, title, prompt: `Samla exakt ${n} ${what}, lägg dem i en rad och fota raden.`, check: { kind: 'count', noNum: true }, par: 180, format: 'collect', fmtLabel: 'Samla ihop' };
    }
    if (v === 'pace') {
      const [[where], id] = pickUnused(B3.PACES.filter((x) => okEnv(x[1])), 'pace', used);
      return { id, title, prompt: `Hur många steg är det ${where}? Gå och räkna, skriv antalet och fota sträckan.`, check: { kind: 'count' }, par: 120, format: 'pace', fmtLabel: 'Stega upp' };
    }
    if (v === 'compare') {
      const [[[a, b]], id] = pickUnused(B3.COMPARES.filter((x) => okEnv(x[1])), 'compare', used);
      return { id, title, prompt: `Räkna både ${a} och ${b} som ni kan se härifrån. Skriv båda antalen och fota som bevis.`, check: { kind: 'count', two: [a, b] }, par: 150, format: 'compare', fmtLabel: 'Vilka är flest?' };
    }
    const [[txt], id] = pickUnused(B3.COUNTS.filter((x) => okEnv(x[1])), 'count', used);
    return { id, title, prompt: `${txt} Skriv antalet och fota som bevis.`, check: { kind: 'count' }, par: 120, format: 'count', fmtLabel: 'Räkna' };
  },
  chain(used, env, lv) {
    const out = env !== 'indoor';
    const variants = ['spyword', 'trio', 'codechain', 'brainhunt', 'senses', ...(out ? ['delivery', 'delivery', 'treasure'] : [])];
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
    if (v === 'senses') { steps = [g('listen'), g('recall'), g('pic')]; title = 'Sinnesprovet'; intro = 'Öron, minne och ögon – tre prov i rad!'; }
    if (v === 'brainhunt') { steps = [g('blitz'), g('photo')]; title = 'Blixt och bild'; intro = 'Först en snabb sant/falskt-runda, sedan ett fotouppdrag.'; }
    steps = steps.map((s) => ({ type: s.type || 'cipher', par: s.par || 60, uid: s.uid || uidShort(), ...s, quirk: null }));
    return { id: `chain:${v}:${steps.map((s) => s.id).join('|')}`, title: `🔗 ${title}`, prompt: intro, steps, check: { kind: 'chain' }, par: steps.reduce((a, s) => a + s.par, 0) };
  },
};

// ---- SVG för bildgåtor
function pieSvg(p) {
  const a = (p / 100) * Math.PI * 2, r = 70, x = 100 + r * Math.sin(a), y = 100 - r * Math.cos(a);
  const rot = ri(0, 359);
  return `<svg viewBox="0 0 200 200" class="pic-svg-el"><circle cx="100" cy="100" r="${r}" fill="#1e293b" stroke="#e5e7eb" stroke-width="3"/>
    <path d="M100 100 L100 ${100 - r} A${r} ${r} 0 ${p > 50 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)} Z" fill="#f97316" transform="rotate(${rot} 100 100)"/></svg>`;
}
function angleSvg(deg) {
  const rot = ri(0, 359), L = 85, a = (deg * Math.PI) / 180;
  return `<svg viewBox="0 0 200 200" class="pic-svg-el"><g transform="rotate(${rot} 100 100)" stroke-linecap="round">
    <line x1="100" y1="100" x2="${100 + L}" y2="100" stroke="#e5e7eb" stroke-width="5"/>
    <line x1="100" y1="100" x2="${(100 + L * Math.cos(a)).toFixed(1)}" y2="${(100 - L * Math.sin(a)).toFixed(1)}" stroke="#e5e7eb" stroke-width="5"/>
    <circle cx="100" cy="100" r="6" fill="#facc15"/></g></svg>`;
}
function ladderSvg(n, rungs, start) {
  const W = 60, H = 22, top = 34, w = n * W, h = top + rungs.length * H + 40;
  const x = (i) => W / 2 + i * W;
  const L = 'ABCDE';
  return `<svg viewBox="0 0 ${w} ${h}" class="pic-svg-el">
    ${Array.from({ length: n }, (_, i) => `<line x1="${x(i)}" y1="${top - 8}" x2="${x(i)}" y2="${h - 30}" stroke="#e5e7eb" stroke-width="4"/>
      <text x="${x(i)}" y="20" text-anchor="middle" font-size="18" font-weight="900" fill="${i === start ? '#facc15' : '#94a3b8'}">${L[i]}</text>
      <text x="${x(i)}" y="${h - 8}" text-anchor="middle" font-size="18" font-weight="900" fill="#e5e7eb">${i + 1}</text>`).join('')}
    ${rungs.map(({ r, c }) => `<line x1="${x(c)}" y1="${top + r * H + 11}" x2="${x(c + 1)}" y2="${top + r * H + 11}" stroke="#60a5fa" stroke-width="4"/>`).join('')}</svg>`;
}
function shapesSvg(items, cols) {
  const g = Math.ceil(Math.sqrt(items.length * 1.6)), S = 300 / g;
  const cells = shuffle(Array.from({ length: g * g }, (_, i) => i)).slice(0, items.length);
  return `<svg viewBox="0 0 300 300" class="pic-svg-el">${items.map((it, i) => {
    const cx = (cells[i] % g) * S + S / 2 + (R.r() - 0.5) * S * 0.2, cy = Math.floor(cells[i] / g) * S + S / 2 + (R.r() - 0.5) * S * 0.2, r = S * 0.32, f = cols[it.c];
    if (it.s === 0) return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}"/>`;
    if (it.s === 1) return `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" fill="${f}" transform="rotate(${ri(0, 40)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
    return `<polygon points="${cx.toFixed(1)},${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)},${(cy + r * 0.8).toFixed(1)} ${(cx - r).toFixed(1)},${(cy + r * 0.8).toFixed(1)}" fill="${f}"/>`;
  }).join('')}</svg>`;
}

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
    ? { photo: 1.5, hunt: 1.4, draw: 1, riddle: 1.2, emoji: 1.2, quiz: 1.2, web: 1, cipher: 1.2, logic: 1.2, game: 1.2, motion: 0.8, sort: 1, blitz: 1, chain: 1.3, listen: 1, estimate: 1, recall: 1, pic: 1.1, count: 0.8 }
    : env === 'outdoor'
      ? { gps: 2.6, photo: 1.6, hunt: 1.6, riddle: 0.8, emoji: 0.8, quiz: 0.8, web: 0.8, cipher: 0.9, logic: 0.8, game: 0.8, motion: 0.8, draw: 0.3, sort: 0.7, blitz: 0.7, chain: 1.6, listen: 0.6, estimate: 0.7, recall: 0.6, pic: 0.7, count: 1.3 }
      : { gps: 1.8, photo: 1.4, hunt: 1.4, draw: 0.6, riddle: 1, emoji: 1, quiz: 1, web: 0.9, cipher: 1, logic: 1, game: 1, motion: 0.8, sort: 0.9, blitz: 0.9, chain: 1.5, listen: 0.8, estimate: 0.8, recall: 0.8, pic: 0.9, count: 1 };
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
  const v = pick(['quiz', 'quiz', 'emoji', 'riddle', 'cipher', 'sort', 'pic', 'estimate', 'stopwatch', 'findodd', 'catch', 'snap', 'snap']);
  let m;
  if (['quiz', 'emoji', 'riddle', 'cipher', 'sort', 'pic', 'estimate'].includes(v)) m = { type: v, ...G[v](used, env, lv) };
  else if (v === 'snap') { const s = pick(SNAPS); m = { type: 'photo', id: `bsnap:${s}`, title: 'Hemligt fotouppdrag', prompt: s, check: { kind: 'photo' } }; }
  else { let g = G.game(used, env, lv), n = 0; while (g.check.variant !== v && n++ < 60) g = G.game(used, env, lv); m = { type: 'game', ...g }; }
  return { ...m, par: 40, bonus: true, uid: uidShort() };
}
