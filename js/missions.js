// Uppdragsgenerator: plockar och skapar uppdrag ur banken så att varje spel blir unikt.
import * as B from './bank.js';

export const TYPES = {
  riddle: { label: 'Gåta', emoji: '🧩', color: '#a78bfa', par: 60 },
  emoji: { label: 'Emoji-rebus', emoji: '🎬', color: '#f472b6', par: 50 },
  quiz: { label: 'Snabbquiz', emoji: '🧠', color: '#60a5fa', par: 25 },
  web: { label: 'Nätjakt', emoji: '🔎', color: '#22d3ee', par: 90 },
  cipher: { label: 'Knäck koden', emoji: '🔐', color: '#facc15', par: 75 },
  logic: { label: 'Hjärngympa', emoji: '⚙️', color: '#fb923c', par: 60 },
  photo: { label: 'Fotojakt', emoji: '📸', color: '#4ade80', par: 150 },
  draw: { label: 'Rita', emoji: '🎨', color: '#f87171', par: 120 },
  gps: { label: 'Spaning ute', emoji: '📍', color: '#34d399', par: 180 },
  game: { label: 'Agentprov', emoji: '🎮', color: '#c084fc', par: 45 },
  motion: { label: 'Rörelse', emoji: '🤸', color: '#fbbf24', par: 40 },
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
function pickUnused(arr, prefix, used) {
  const free = arr.map((x, i) => i).filter((i) => !used.has(`${prefix}:${i}`));
  const i = free.length ? pick(free) : ri(0, arr.length - 1);
  return [arr[i], `${prefix}:${i}`];
}
const SV = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ';
const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 'Å': '.--.-', 'Ä': '.-.-', 'Ö': '---.' };
export { MORSE, SV };

// ---- generatorer per typ
const G = {
  riddle(used) {
    const [[q, acc, hint], id] = pickUnused(B.RIDDLES, 'riddle', used);
    return { id, title: 'Lös gåtan', prompt: q, check: { kind: 'text', accept: acc }, hint };
  },
  emoji(used) {
    const [[e, cat, acc], id] = pickUnused(B.EMOJI, 'emoji', used);
    const check = Array.isArray(acc) ? { kind: 'text', accept: acc } : { kind: 'text', accept: [], kw: acc.kw };
    return { id, title: `Vad betyder emojierna? (${cat})`, prompt: 'Skriv namnet eller ordspråket.', big: e, check,
      hint: `Kategori: ${cat}. ${Array.isArray(acc) ? `Svaret har ${acc[0].length} tecken.` : 'Det räcker med de viktigaste orden.'}` };
  },
  quiz(used) {
    const [[q, opts], id] = pickUnused(B.QUIZ, 'quiz', used);
    const options = shuffle(opts);
    return { id, title: 'Snabbquiz – ingen googling!', prompt: q, check: { kind: 'choice', options, correct: options.indexOf(opts[0]) } };
  },
  web(used) {
    const [[q, acc, num], id] = pickUnused(B.WEB, 'web', used);
    return { id, title: 'Nätjakt – sök på nätet!', prompt: q, check: { kind: 'text', accept: acc, ...(num || {}) },
      hint: 'Använd en sökmotor. Ju snabbare desto fler poäng!' };
  },
  cipher(used) {
    const methods = ['caesar', 'number', 'reverse', 'morse', 'anagram', 'atbash'];
    let w, m, id, n = 0;
    do { w = pick(B.WORDS); m = pick(methods); id = `cipher:${m}:${w}`; } while (used.has(id) && n++ < 50);
    let code, help;
    if (m === 'caesar') { const k = ri(1, 3); code = [...w].map((c) => SV[(SV.indexOf(c) + k) % SV.length]).join(''); help = `Varje bokstav har flyttats ${k} steg FRAMÅT i alfabetet. Flytta tillbaka!`; }
    if (m === 'number') { code = [...w].map((c) => SV.indexOf(c) + 1).join(' – '); help = 'A=1, B=2, C=3 … Å=27, Ä=28, Ö=29.'; }
    if (m === 'reverse') { code = [...w].reverse().join(' '); help = 'Spionen skrev ordet baklänges.'; }
    if (m === 'morse') { code = [...w].map((c) => MORSE[c]).join('  /  '); help = 'Morsekod! Använd tabellen nedan.'; }
    if (m === 'anagram') { let s; do { s = shuffle([...w]).join(''); } while (s === w && w.length > 2); code = s; help = 'Bokstäverna har blandats. Kasta om dem till ett ord!'; }
    if (m === 'atbash') { code = [...w].map((c) => SV[SV.length - 1 - SV.indexOf(c)]).join(''); help = 'Spegelalfabet: A↔Ö, B↔Ä, C↔Å … (första blir sista).'; }
    return { id, title: 'Knäck den hemliga koden', prompt: help, big: code, check: { kind: 'text', accept: [w.toLowerCase()] },
      data: { method: m }, hint: `Ordet har ${w.length} bokstäver och börjar på ${w[0]}.` };
  },
  logic() {
    const v = pick(['seq', 'seq', 'clock', 'age', 'fruit', 'fruit', 'odd']);
    if (v === 'seq') {
      const t = pick(['add', 'mul', 'sq', 'fib', 'alt', 'tri']);
      let s = [];
      if (t === 'add') { const a = ri(1, 20), d = ri(2, 9); s = [0, 1, 2, 3, 4, 5].map((i) => a + i * d); }
      if (t === 'mul') { const a = ri(1, 4), k = pick([2, 3]); s = [0, 1, 2, 3, 4, 5].map((i) => a * k ** i); }
      if (t === 'sq') { const o = ri(1, 4); s = [0, 1, 2, 3, 4, 5].map((i) => (i + o) ** 2); }
      if (t === 'fib') { s = [ri(1, 3), ri(2, 5)]; while (s.length < 6) s.push(s.at(-1) + s.at(-2)); }
      if (t === 'alt') { const a = ri(10, 30), u = ri(3, 7), d = ri(1, 2); s = [a]; for (let i = 1; i < 6; i++) s.push(s.at(-1) + (i % 2 ? u : -d)); }
      if (t === 'tri') { s = [1, 3, 6, 10, 15, 21].map((x) => x + ri(0, 0)); }
      return { id: `logic:seq:${s.join(',')}`, title: 'Vilket tal kommer sen?', prompt: 'Hitta mönstret i talserien.',
        big: s.slice(0, 5).join(', ') + ', ?', check: { kind: 'text', accept: [String(s[5])], num: s[5], tol: 0 },
        hint: 'Titta på skillnaden mellan talen.' };
    }
    if (v === 'clock') {
      const h = ri(6, 20), m = pick([0, 15, 30, 45]), ah = ri(1, 3), am = pick([15, 30, 45]);
      const tot = (h * 60 + m + ah * 60 + am) % 1440, H = Math.floor(tot / 60), M = tot % 60;
      const f = (a, b) => `${a}:${String(b).padStart(2, '0')}`;
      return { id: `logic:clock:${h}${m}${ah}${am}`, title: 'Agentklockan', prompt: `Klockan är ${f(h, m)}. Uppdraget startar om ${ah} timmar och ${am} minuter. Vad är klockan då? (skriv t.ex. 14:30)`,
        check: { kind: 'text', accept: [f(H, M), `${H}.${String(M).padStart(2, '0')}`, `${H}${String(M).padStart(2, '0')}`, f(H % 12 || 12, M)] } };
    }
    if (v === 'age') {
      const b = ri(4, 15), k = pick([2, 3]), a = b * k, sum = a + b;
      return { id: `logic:age:${a}${b}`, title: 'Åldersgåtan', prompt: `Agent Alva är ${k === 2 ? 'dubbelt' : 'tre gånger'} så gammal som Agent Bo. Tillsammans är de ${sum} år. Hur gammal är Alva?`,
        check: { kind: 'text', accept: [String(a)], num: a, tol: 0 }, hint: `Bo är ${sum} delat med ${k + 1}.` };
    }
    if (v === 'fruit') {
      const [x, y, z] = shuffle(B.FRUITS).slice(0, 3);
      const vx = ri(2, 9), vy = ri(1, 9), vz = ri(1, 6);
      const lines = [`${x} + ${x} + ${x} = ${3 * vx}`, `${x} + ${y} + ${y} = ${vx + 2 * vy}`, `${y} + ${z} = ${vy + vz}`];
      const ans = vx + vy * vz;
      return { id: `logic:fruit:${x}${y}${z}${vx}${vy}${vz}`, title: 'Emoji-matte', prompt: `Varje symbol har ett värde. Vad blir  ${x} + ${y} × ${z} ?`,
        lines, check: { kind: 'text', accept: [String(ans)], num: ans, tol: 0 }, hint: 'Gånger räknas före plus!' };
    }
    const [[opts, why], id] = pickUnused(B.ODD, 'odd', new Set());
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
  draw(used) {
    const [s, id] = pickUnused(B.DRAW, 'draw', used);
    return { id, title: 'Rita på tid', prompt: `Rita ${s} så att Högkvarteret förstår vad det är!`, check: { kind: 'draw' } };
  },
  gps(used) {
    const v = pick(['goto', 'goto', 'hotcold', 'compass', 'route']);
    const dirs = [['norrut', 0], ['österut', 90], ['söderut', 180], ['västerut', 270]];
    if (v === 'goto') { const d = ri(40, 90); return { id: `gps:goto:${d}`, title: 'Ta er till den hemliga punkten', prompt: `En hemlig punkt har dykt upp ca ${d} meter bort. Följ pilen eller kartan!`, check: { kind: 'gps', variant: v, dist: d }, par: 60 + d * 1.5 }; }
    if (v === 'hotcold') { const d = ri(35, 75); return { id: `gps:hot:${d}`, title: 'Varmt eller kallt?', prompt: 'Någonstans i närheten finns en gömd signal. Ni får bara veta om ni blir varmare eller kallare!', check: { kind: 'gps', variant: v, dist: d }, par: 120 + d * 2 }; }
    if (v === 'compass') { const [dn, b] = pick(dirs), d = pick([30, 40, 50, 60]); return { id: `gps:comp:${b}${d}`, title: 'Kompassuppdraget', prompt: `Gå ${d} meter rakt ${dn}. Ingen karta – bara kompass och känsla! Tryck "Framme" när ni tror att ni är där.`, check: { kind: 'gps', variant: v, dist: d, bearing: b, dirName: dn }, par: 60 + d * 1.5 }; }
    return { id: `gps:route:${ri(1, 999)}`, title: 'Rita en triangel med fötterna', prompt: 'Besök tre hemliga punkter i rätt ordning. Tillsammans bildar de en triangel!', check: { kind: 'gps', variant: 'route', dist: ri(30, 45) }, par: 240 };
  },
  game() {
    const v = pick(['stopwatch', 'memory', 'findodd', 'catch', 'mathrace']);
    if (v === 'stopwatch') { const t = ri(4, 9); return { id: `game:sw:${t}`, title: 'Agentens inre klocka', prompt: `Starta klockan och stoppa den på exakt ${t},00 sekunder. Siffrorna försvinner efter 2 sekunder! (±0,40 s godkänns)`, check: { kind: 'game', variant: v, target: t } }; }
    if (v === 'memory') { const n = ri(5, 6); return { id: `game:mem:${n}`, title: 'Minnesprovet', prompt: `Titta noga på sekvensen med ${n} färger – och upprepa den!`, check: { kind: 'game', variant: v, len: n } }; }
    if (v === 'findodd') return { id: 'game:odd', title: 'Hitta dubbelagenten', prompt: 'En av symbolerna är inte som de andra. Hitta den på 25 sekunder!', check: { kind: 'game', variant: v } };
    if (v === 'catch') { const n = ri(12, 16); return { id: `game:catch:${n}`, title: 'Fånga spionerna', prompt: `Tryck på ${n} spioner 🕵️ på 20 sekunder. Tryck INTE på poliserna 👮!`, check: { kind: 'game', variant: v, goal: n } }; }
    return { id: 'game:math', title: 'Huvudräkningsrace', prompt: 'Lös 6 snabba tal på 40 sekunder. Hjälps åt!', check: { kind: 'game', variant: v } };
  },
  motion() {
    const v = pick(['shake', 'balance', 'jump']);
    if (v === 'shake') { const n = ri(25, 40); return { id: `motion:shake:${n}`, title: 'Skakprovet', prompt: `Skaka telefonen ${n} gånger på 15 sekunder (håll hårt!).`, check: { kind: 'motion', variant: v, goal: n } }; }
    if (v === 'balance') { const s = ri(8, 12); return { id: `motion:bal:${s}`, title: 'Balansprovet', prompt: `Håll telefonen helt platt (som en bricka) i ${s} sekunder – medan ni står på ett ben!`, check: { kind: 'motion', variant: v, secs: s } }; }
    const n = ri(8, 15); return { id: `motion:jump:${n}`, title: 'Hoppa som en agent', prompt: `Håll telefonen i handen och gör ${n} jämfotahopp!`, check: { kind: 'motion', variant: v, goal: n } };
  },
};

export function generate(type, env = 'mixed', usedArr = []) {
  const used = new Set(usedArr);
  const m = G[type](used, env);
  const t = TYPES[type];
  return { type, par: Math.round(m.par || t.par), ...m, uid: Math.random().toString(36).slice(2, 9) };
}

// Planera typordning för ett spel
export function planTypes(count, env, seed) {
  R.r = rng(seed);
  const w = env === 'indoor'
    ? { photo: 2, draw: 1.2, riddle: 1.5, emoji: 1.5, quiz: 1.5, web: 1.2, cipher: 1.5, logic: 1.5, game: 1.5, motion: 1 }
    : env === 'outdoor'
      ? { gps: 3, photo: 2.2, riddle: 1, emoji: 1, quiz: 1, web: 1, cipher: 1, logic: 1, game: 1, motion: 1, draw: 0.4 }
      : { gps: 2, photo: 2, draw: 0.8, riddle: 1.2, emoji: 1.2, quiz: 1.2, web: 1, cipher: 1.2, logic: 1.2, game: 1.2, motion: 1 };
  const types = Object.keys(w);
  let seq = shuffle(types).slice(0, Math.min(count, types.length));
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  while (seq.length < count) {
    let x = R.r() * total;
    for (const t of types) { x -= w[t]; if (x <= 0) { seq.push(t); break; } }
  }
  seq = shuffle(seq);
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] === seq[i - 1]) {
      const j = seq.findIndex((t, k) => k > i && t !== seq[i] && seq[k - 1] !== seq[i - 1]);
      if (j > 0) [seq[i], seq[j]] = [seq[j], seq[i]];
    }
  }
  R.r = Math.random;
  return seq;
}

// Bygg uppdrag för alla lag: samma typer, olika innehåll
export function planMissions(types, teamCount, env) {
  const used = [];
  const out = [];
  for (let t = 0; t < teamCount; t++) {
    const list = types.map((ty) => { const m = generate(ty, env, used); used.push(m.id); return m; });
    out.push(list);
  }
  return out;
}

// ---- Bonusuppdrag (korta)
const SNAPS = ['Fota lagledaren utan att lagledaren märker det! 🤫', 'Fota en lagkamrat som skrattar.', 'Ta en selfie med en grimas som skrämmer en spion.',
  'Fota något i närheten som är exakt lika stort som din hand.', 'Fota din sko bredvid något som börjar på samma bokstav som ditt namn.', 'Fota en sak som ser ut som en hemlig agent.',
  'Fota något som är lika gammalt som du (ungefär).', 'Ta en bild där det ser ut som att du håller något jättestort i handen.'];
export function generateBonus(env, usedArr = []) {
  const used = new Set(usedArr);
  const v = pick(['quiz', 'quiz', 'emoji', 'riddle', 'cipher', 'stopwatch', 'findodd', 'catch', 'snap']);
  let m;
  if (['quiz', 'emoji', 'riddle', 'cipher'].includes(v)) m = { type: v, ...G[v](used, env) };
  else if (v === 'snap') { const s = pick(SNAPS); m = { type: 'photo', id: `bsnap:${s}`, title: 'Hemligt fotouppdrag', prompt: s, check: { kind: 'photo' } }; }
  else { let g = G.game(), n = 0; while (g.check.variant !== v && n++ < 60) g = G.game(); m = { type: 'game', ...g }; }
  return { par: 40, ...m, bonus: true, uid: Math.random().toString(36).slice(2, 9) };
}
