// Spelmotor: rena funktioner som räknar fram ändringar ("patchar") för ett lag.
import { generate } from './missions.js';

export const MAX_TRIES = 3;
export const PENALTY_MS = 15000;
export const BASE = 3;

// Poäng: 3 för att klara + 0–3 för snabbhet − 1 per fel försök (minst 1). Max 6.
export function speedPoints(par, secs) {
  if (secs <= par) return 3;
  if (secs <= par * 2) return 2;
  if (secs <= par * 3) return 1;
  return 0;
}
export function calcPoints(m, secs, wrong) {
  return Math.max(1, Math.min(6, BASE + speedPoints(m.par, secs) - wrong));
}

function newCur(m, startAt) {
  return { m, startedAt: startAt, wrong: 0, status: 'active', penaltyUntil: 0, subId: null, fails: 0, step: 0, gps: null };
}
const cfgOf = (c) => (typeof c === 'string' ? { env: c, level: 'normal' } : { env: 'mixed', level: 'normal', ...(c || {}) });
export const curStep = (c) => (c && c.m.type === 'chain' ? c.m.steps[c.step || 0] : c?.m);

export function startPatch(team, now) {
  return { idx: 0, cur: newCur(team.plan[0], now), results: [], score: 0, bonus: team.bonus || 0, finishedAt: null, used: team.plan.map((m) => m.id) };
}

export function isLocked(team, now) {
  return team.cur && team.cur.status === 'penalty' && now < team.cur.penaltyUntil;
}

// deduct = extra poängavdrag (t.ex. när en uppskattning bara var ungefär rätt)
export function correctPatch(team, uid, now, at, deduct = 0) {
  const c = team.cur;
  if (!c || c.m.uid !== uid || team.finishedAt) return null;
  if (isLocked(team, now)) return null;
  // Kedjeuppdrag: gå vidare till nästa steg
  if (c.m.type === 'chain' && (c.step || 0) < c.m.steps.length - 1) {
    return { cur: { ...c, step: (c.step || 0) + 1, status: 'active', subId: null, gps: null }, lastStep: { at: now, step: (c.step || 0) + 1 } };
  }
  const secs = Math.max(0, ((at || now) - c.startedAt) / 1000);
  const pts = calcPoints(c.m, secs, c.wrong + (deduct || 0));
  const res = { type: c.m.type, title: c.m.title, points: pts, secs: Math.round(secs), wrong: c.wrong, fails: c.fails || 0 };
  const results = [...(team.results || []), res];
  const idx = team.idx + 1;
  const done = idx >= team.plan.length;
  return {
    results, idx, score: results.reduce((a, r) => a + r.points, 0),
    cur: done ? null : newCur(team.plan[idx], now),
    finishedAt: done ? now : null,
    lastResult: { ...res, at: now, extra: c.m.quirk?.end || null },
  };
}

export function wrongPatch(team, uid, now, cfg) {
  const { env, level } = cfgOf(cfg);
  const c = team.cur;
  if (!c || c.m.uid !== uid || team.finishedAt) return null;
  if (isLocked(team, now)) return null;
  const wrong = c.wrong + 1;
  if (wrong < MAX_TRIES) return { cur: { ...c, wrong, status: 'active', subId: null } };
  // Misslyckat: nytt liknande uppdrag efter 15 s straff
  const m = generate(c.m.type, env, team.used || [], level);
  const until = now + PENALTY_MS;
  return {
    cur: { ...newCur(m, until), status: 'penalty', penaltyUntil: until, fails: (c.fails || 0) + 1 },
    used: [...(team.used || []), m.id],
    lastFail: { title: c.m.title, at: now },
  };
}

export function pendingPatch(team, uid, subId, now) {
  const c = team.cur;
  if (!c || c.m.uid !== uid || c.status === 'pending') return null;
  return { cur: { ...c, status: 'pending', subId, submittedAt: now } };
}

// Nekat bidrag: räknas som ett fel försök. info = { reason, items } där items är
// index på de saker i en fotojakt som ska göras om (resten behålls).
export function rejectPatch(team, subId, now, cfg, info = {}) {
  const c = team.cur;
  if (!c || c.subId !== subId) return null;
  const p = wrongPatch({ ...team, cur: { ...c, status: 'active' } }, c.m.uid, now, cfg);
  if (!p) return null;
  const reject = { reason: info.reason || '', items: info.items || null, subId, at: now };
  if (p.cur.status === 'penalty') p.lastFail = { ...p.lastFail, reason: reject.reason };
  else p.cur = { ...p.cur, reject };
  return p;
}

export function approvePatch(team, subId, now) {
  const c = team.cur;
  if (!c || c.subId !== subId) return null;
  return correctPatch({ ...team, cur: { ...c, status: 'active' } }, c.m.uid, now, c.submittedAt);
}

// Byt uppdrag utan straff (t.ex. när GPS inte fungerar)
export function swapPatch(team, uid, now, cfg) {
  const { env, level } = cfgOf(cfg);
  const c = team.cur;
  if (!c || c.m.uid !== uid) return null;
  const type = ['riddle', 'cipher', 'logic', 'emoji'][Math.floor(Math.random() * 4)];
  const m = generate(type, env, team.used || [], level);
  if (c.m.type === 'chain') {
    const steps = [...c.m.steps]; steps[c.step || 0] = { ...m, quirk: null };
    return { cur: { ...c, m: { ...c.m, steps }, gps: null }, used: [...(team.used || []), m.id] };
  }
  return { cur: { ...newCur(m, c.startedAt), wrong: c.wrong, fails: c.fails || 0 }, used: [...(team.used || []), m.id] };
}

export function setGpsPatch(team, uid, gps) {
  const c = team.cur;
  if (!c || c.m.uid !== uid || c.gps) return null;
  return { cur: { ...c, gps } };
}
export function gpsStepPatch(team, uid, step) {
  const c = team.cur;
  if (!c || c.m.uid !== uid || !c.gps || (c.gps.step || 0) >= step) return null;
  return { cur: { ...c, gps: { ...c.gps, step } } };
}

export const total = (t) => (t.score || 0) + (t.bonus || 0);

// Rangordning: lag som klarat alla uppdrag först, sedan högst poäng.
// Med tidsgräns (timed) räknas bara poängen.
export function ranking(teams, timed = false) {
  return [...teams].sort((a, b) =>
    (timed ? 0 : (b.finishedAt ? 1 : 0) - (a.finishedAt ? 1 : 0)) ||
    total(b) - total(a) ||
    (a.finishedAt || Infinity) - (b.finishedAt || Infinity) ||
    (b.idx || 0) - (a.idx || 0));
}

// ---- Bonus
export const BONUS_FIRST = [60, 120];
export const BONUS_GAP = [120, 240];
export const randBetween = ([a, b]) => (a + Math.random() * (b - a)) * 1000;
export function bonusPoints(m, secs) { return secs <= m.par ? 2 : 1; }

export const timeUp = (game, now = Date.now()) => !!(game && game.endsAt && now >= game.endsAt);
