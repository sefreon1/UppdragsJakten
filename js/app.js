import { initDb, db, uid } from './db.js';
import { h, $, toast, modal, qrSvg, share, sfx, confetti, fmtTime, AVATARS, TEAM_LOOKS, compressImage } from './ui.js';
import { TYPES, LEVELS, planTypes, planMissions, generateBonus, estimateMinutes } from './missions.js';
import * as E from './engine.js';
import { renderMission, successSplash } from './play.js';
import { LOGO } from './art.js';

const app = $('#app');
let cleanup = [];
const onCleanup = (f) => cleanup.push(f);
const base = () => location.href.split('#')[0].split('?')[0];
const link = (...p) => `${base()}#/${p.join('/')}`;
const G = (g) => `games/${g}`;
const meKey = (g) => `uj-me-${g}`;
const getMe = (g) => { try { return JSON.parse(localStorage.getItem(meKey(g))); } catch { return null; } };
const adminGames = () => { try { return JSON.parse(localStorage.getItem('uj-admin-games')) || []; } catch { return []; } };
const teamLevel = (t, gm) => (t && t.level) || (gm && gm.level) || 'normal';
const ENV_LABEL = { mixed: '🌳🏠 Både ute och inne', outdoor: '🌳 Utomhus', indoor: '🏠 Inomhus' };

function demoBanner() {
  return db.mode === 'local' ? h('div', { class: 'demo' }, '🧪 DEMOLÄGE – data sparas bara i den här webbläsaren. Lägg in Firebase-nycklar i js/config.js för att spela på flera telefoner (se README).') : '';
}

// ================= ROUTER =================
async function route() {
  cleanup.forEach((f) => { try { f(); } catch { /* */ } }); cleanup = [];
  window.scrollTo(0, 0);
  const [, view, ...p] = (location.hash || '#/').split('/');
  app.innerHTML = '';
  try {
    if (view === 'admin') await adminView(p[0], p[1]);
    else if (view === 'lead') await joinView(p[0], p[1], p[2]);
    else if (view === 'join') await joinView(p[0], p[1], null);
    else if (view === 'play') await playView(p[0]);
    else if (view === 'board') await boardView(p[0]);
    else if (view === 'code') await codeView(p[0]);
    else homeView();
  } catch (e) {
    console.error(e);
    app.append(h('div', { class: 'page' }, h('div', { class: 'card' }, h('h2', {}, '😕 Något gick fel'), h('p', {}, String(e.message || e)), h('a', { class: 'btn', href: '#/' }, 'Till startsidan'))));
  }
}
window.addEventListener('hashchange', route);

// ================= START =================
// 📣 Spelledaren skickar text och/eller bild till alla lag eller ett lag
function composeMessage(g, teams) {
  let img = null;
  const to = h('select', {}, h('option', { value: 'all' }, '📢 Alla lag'), teams.map((t) => h('option', { value: t.id }, `${t.emoji} ${t.name}`)));
  const text = h('textarea', { class: 'answer', rows: 4, placeholder: 'T.ex. "Ledtråd: titta under bänken vid entrén!" eller "Samling vid fontänen kl 15!"' });
  const file = h('input', { type: 'file', accept: 'image/*', class: 'hidden' });
  const prev = h('div', { class: 'photo-prev' });
  const imgBtn = h('button', { class: 'btn secondary', onclick: () => file.click() }, '🖼️ Lägg till bild/foto');
  file.onchange = async () => {
    if (!file.files[0]) return;
    prev.textContent = 'Förbereder bild…';
    try { img = await compressImage(file.files[0], 900, 0.65); prev.innerHTML = ''; prev.append(h('img', { src: img, alt: 'Vald bild' }), h('button', { class: 'btn small link del', onclick: () => { img = null; prev.innerHTML = ''; file.value = ''; } }, 'Ta bort bilden')); }
    catch { prev.textContent = 'Kunde inte läsa bilden, försök igen.'; img = null; }
  };
  const send = h('button', { class: 'btn big', onclick: async () => {
    const t = text.value.trim();
    if (!t && !img) return toast('Skriv något eller välj en bild');
    send.disabled = true; send.textContent = 'Skickar…';
    try { await db.add(`${G(g)}/msgs`, { to: to.value, text: t, img: img || null, at: Date.now() }); close(); toast('📣 Meddelandet är skickat!'); sfx.tap(); }
    catch (e) { console.error(e); send.disabled = false; send.textContent = '📤 Skicka'; toast('Kunde inte skicka (uppdatera Firestore-reglerna, se README)'); }
  } }, '📤 Skicka');
  const close = modal(h('div', { class: 'compose' }, h('h2', {}, '📣 Meddelande till lagen'),
    h('label', {}, 'Till', to), h('label', {}, 'Meddelande', text), file, imgBtn, prev, send));
  setTimeout(() => text.focus(), 50);
}

// Vit blinkning + ljud + vibration när ett lag skickar in något att granska
function alertFlash() {
  const f = h('div', { class: 'flash-white' });
  document.body.append(f); setTimeout(() => f.remove(), 1700);
  sfx.bonus(); setTimeout(() => sfx.bonus(), 450); setTimeout(() => sfx.bonus(), 900);
  navigator.vibrate?.([200, 100, 200, 100, 200]);
}

// När spelledaren raderat spelet medan någon har det öppet
function gone() { if (location.hash !== '#/') { toast('🗑️ Spelet har tagits bort av spelledaren'); location.hash = '#/'; } }

function homeView() {
  const mine = adminGames();
  const code = h('input', { class: 'answer', placeholder: 'Spelkod, t.ex. k3x9pq', autocapitalize: 'off', maxlength: 12 });
  const steps = (items) => h('ol', { class: 'steps' }, items.map(([em, b, txt]) => h('li', {}, h('span', { class: 'step-em' }, em), h('div', {}, h('b', {}, b), h('span', {}, txt)))));
  app.append(h('div', { class: 'page home' }, demoBanner(),
    h('div', { class: 'hero' }, h('div', { html: LOGO }), h('h1', {}, 'UppdragsJakten'), h('p', { class: 'tag' }, 'Gåtor, fotojakt, GPS-spaning och agentprov för hela familjen – 10 till 70 år!'),
      h('div', { class: 'row quick' }, h('button', { class: 'btn small', onclick: () => $('#join-card').scrollIntoView({ behavior: 'smooth' }) }, '🕵️ Gå med i spel'), h('button', { class: 'btn small ghost', onclick: () => $('#hq-card').scrollIntoView({ behavior: 'smooth' }) }, '✨ Skapa spel'))),
    h('div', { class: 'card intro' }, h('h2', {}, '🎯 Vad går spelet ut på?'),
      h('p', {}, 'Ni är hemliga agenter som tävlar mot varandra. Varje lag får en rad uppdrag i mobilen – lös dem rätt och snabbt så får ni poäng. Laget med flest poäng vinner!'),
      h('p', {}, 'Ett lag kan vara en hel grupp – eller bara en person. Spela familj mot familj, kompis mot kompis eller alla mot alla.'),
      h('div', { class: 'type-chips' }, ['🧩 Gåtor', '📸 Fotojakt', '📍 GPS-promenad', '🔎 Googla fram svar', '🔐 Koder', '🎮 Agentprov', '🤸 Rörelse'].map((t) => h('span', { class: 'chip' }, t))),
      h('ul', { class: 'facts' },
        h('li', {}, '⭐ Rätt svar = 3 poäng + upp till 3 extra för snabbhet (max 6 per uppdrag).'),
        h('li', {}, '❌ Varje fel kostar 1 poäng. Efter 3 fel: 15 sekunders straff och ett nytt liknande uppdrag.'),
        h('li', {}, '🎁 Lagkamrater får hemliga bonuskuvert med extrapoäng.'),
        h('li', {}, '🏆 Högst poäng vinner – inte snabbast!'))),
    h('div', { class: 'card' }, h('h2', {}, '🏢 Så gör spelledaren'),
      steps([
        ['✨', 'Skapa ett spel', 'Tryck "Skapa nytt spel" här nedanför och ge det ett namn.'],
        ['⚙️', 'Välj inställningar', 'Inne eller ute, svårighetsnivå, och antingen antal uppdrag eller speltid.'],
        ['👥', 'Skapa lag', 'Skriv in ett lagnamn – eller en persons namn om man spelar själv. Nivån kan sättas olika per lag.'],
        ['📱', 'Dela QR-koden', 'Tryck "QR lagledare" och låt lagledaren skanna koden (eller skicka länken). Spelar någon själv är hen sin egen lagledare.'],
        ['🚀', 'Starta spelet', 'När alla anslutit trycker du "Starta spelet". Under spelet godkänner du foton, kan skicka meddelanden och ser ställningen live.'],
      ])),
    h('div', { class: 'card' }, h('h2', {}, '⭐ Så gör lagledaren och spelarna'),
      steps([
        ['📷', 'Skanna koden', 'Lagledaren skannar QR-koden från spelledaren med mobilkameran och skriver sitt namn.'],
        ['➕', 'Bjud in laget (om ni är fler)', 'Lagledaren visar sin egen QR-kod så att lagkamraterna kan gå med. Spelar du själv hoppar du över det här.'],
        ['🕵️', 'Lös uppdragen', 'Lagledaren får uppdragen. Övriga i laget letar bonuskuvert och hjälper till.'],
      ])),
    h('div', { class: 'card', id: 'join-card' }, h('h2', {}, '🕵️ Gå med i ett spel'),
      h('p', {}, 'Skanna QR-koden du fått med mobilkameran – eller skriv in spelkoden:'),
      h('div', { class: 'answer-box' }, code, h('button', { class: 'btn big', onclick: () => code.value.trim() && (location.hash = `#/code/${code.value.trim().toLowerCase()}`) }, 'Hitta spelet'))),
    h('div', { class: 'card', id: 'hq-card' }, h('h2', {}, '🏢 Högkvarteret – för spelledaren'),
      h('button', { class: 'btn big', onclick: createGame }, '✨ Skapa nytt spel'),
      mine.length ? h('div', { class: 'mine' }, h('h3', {}, 'Dina spel'), mine.map((g) => h('div', { class: 'mine-row' },
        h('a', { href: `#/admin/${g.id}/${g.key}` }, `📁 ${g.name}`, h('small', {}, new Date(g.createdAt).toLocaleString('sv-SE'))),
        h('button', { class: 'btn small link del', title: 'Ta bort spelet', onclick: async () => { if (await deleteGame(g.id, g.name)) route(); } }, '🗑️')))) : null),
    h('footer', {}, 'UppdragsJakten · öppen källkod på GitHub')));
}

// Raderar spelet med lag, spelare och foton, och tar bort det ur "Dina spel".
async function deleteGame(g, name) {
  if (!confirm(`Ta bort spelet "${name}" för alltid?\n\nLag, spelare, poäng och foton raderas och länkarna slutar fungera.`)) return false;
  const forget = () => localStorage.setItem('uj-admin-games', JSON.stringify(adminGames().filter((x) => x.id !== g)));
  try {
    if (await db.get(G(g))) {
      for (const c of ['msgs', 'subs', 'players', 'teams']) {
        const docs = await db.list(`${G(g)}/${c}`);
        await Promise.all(docs.map((d) => db.remove(`${G(g)}/${c}/${d.id}`)));
      }
      await db.update(G(g), { status: 'deleted' });
      await db.remove(G(g));
    }
  } catch (e) {
    console.error(e);
    if (!confirm('Spelet kunde inte raderas i databasen (troligen gamla Firestore-regler – se README).\n\nTa bort det från din lista ändå?')) return false;
  }
  forget(); toast('🗑️ Spelet är borttaget');
  return true;
}

async function createGame() {
  const name = prompt('Vad ska spelet heta?', `Uppdrag ${new Date().toLocaleDateString('sv-SE')}`);
  if (name === null) return;
  const id = uid(6), key = uid(10);
  await db.set(G(id), { name: name || 'UppdragsJakten', status: 'lobby', env: 'mixed', level: 'normal', count: 20, timeLimit: 0, autoApprove: 0, adminKey: key, createdAt: Date.now() });
  const list = adminGames(); list.unshift({ id, key, name, createdAt: Date.now() });
  localStorage.setItem('uj-admin-games', JSON.stringify(list.slice(0, 20)));
  location.hash = `#/admin/${id}/${key}`;
}

// ================= HÖGKVARTERET =================
async function adminView(g, key) {
  const game0 = await db.get(G(g));
  if (!game0) throw new Error('Spelet finns inte.');
  if (game0.adminKey !== key) throw new Error('Fel administratörslänk.');
  const S = { game: game0, teams: [], players: [], subs: [] };
  const root = h('div', { class: 'page admin' });
  app.append(root);
  let seenSubs = new Set(), firstSubs = true, draft = '';

  const unsub = [
    db.watchDoc(G(g), (d) => { if (!d) return gone(); S.game = d; render(); }),
    db.watchCol(`${G(g)}/teams`, (d) => { S.teams = d.sort((a, b) => a.order - b.order); render(); }),
    db.watchCol(`${G(g)}/players`, (d) => { S.players = d; render(); }),
    db.watchCol(`${G(g)}/subs`, (d) => {
      S.subs = d;
      const pend = d.filter((s) => s.status === 'pending');
      if (!firstSubs && pend.some((s) => !seenSubs.has(s.id))) { alertFlash(); toast('📸 Nytt bidrag att granska!'); }
      pend.forEach((s) => seenSubs.add(s.id)); firstSubs = false;
      render();
    }),
  ];
  unsub.forEach(onCleanup);

  // Auto-godkänn
  const auto = setInterval(() => {
    const sec = S.game?.autoApprove || 0; if (!sec || S.game.status !== 'running') return;
    S.subs.filter((s) => s.status === 'pending' && Date.now() - s.createdAt > sec * 1000).forEach((s) => decide(s, true));
  }, 3000);
  onCleanup(() => clearInterval(auto));
  const autoEnd = setInterval(() => { if (S.game?.status === 'running' && E.timeUp(S.game)) { db.update(G(g), { status: 'ended', endedAt: Date.now() }); confetti(150); } }, 2000);
  onCleanup(() => clearInterval(autoEnd));
  const tick = setInterval(() => { root.querySelectorAll('[data-left]').forEach((el) => { const l = (+el.dataset.left - Date.now()) / 1000; el.textContent = `⏳ ${fmtTime(Math.max(0, l))} kvar`; el.classList.toggle('low', l < 120); }); root.querySelectorAll('[data-since]').forEach((el) => (el.textContent = fmtTime((Date.now() - +el.dataset.since) / 1000))); }, 1000);
  onCleanup(() => clearInterval(tick));

  async function addTeam(name) {
    const i = S.teams.length;
    const [emoji, color] = TEAM_LOOKS[i % TEAM_LOOKS.length];
    await db.add(`${G(g)}/teams`, { name, emoji, color, leaderToken: uid(8), order: Date.now(), score: 0, bonus: 0, idx: 0, plan: null, cur: null, results: [], createdAt: Date.now() });
  }

  async function start() {
    if (!S.teams.length) return toast('Skapa minst ett lag först!', 'warn');
    const empty = S.teams.filter((t) => !S.players.some((p) => p.teamId === t.id));
    if (empty.length && !confirm(`${empty.map((t) => t.name).join(', ')} har inga spelare ännu. Starta ändå?`)) return;
    const count = S.game.timeLimit ? Math.min(90, Math.max(20, Math.ceil(S.game.timeLimit * 1.5))) : S.game.count;
    const types = planTypes(count, S.game.env, uid(6));
    const plans = planMissions(types, S.teams.length, S.game.env, S.teams.map((t) => teamLevel(t, S.game)));
    await Promise.all(S.teams.map((t) => db.update(`${G(g)}/teams/${t.id}`, { level: teamLevel(t, S.game) })));
    const now = Date.now() + 3000;
    await Promise.all(S.teams.map((t, i) => db.update(`${G(g)}/teams/${t.id}`, { plan: plans[i], ...E.startPatch({ ...t, plan: plans[i] }, now) })));
    await db.update(G(g), { status: 'running', startedAt: now, types, endsAt: S.game.timeLimit ? now + S.game.timeLimit * 60000 : null });
    confetti();
  }

  // Neka ett bidrag: anledning krävs. Vid fotojakt kan enskilda bilder nekas.
  function rejectDialog(s) {
    const shots = Array.isArray(s.shots) ? s.shots : null;
    const sel = new Set();
    const ta = h('textarea', { class: 'answer', rows: 3, placeholder: 'Varför nekas bidraget? Laget ser texten.' });
    const quick = ['Suddigt foto', 'Fel sak', 'Saken syns inte tydligt', 'Ni måste vara med på bilden', 'Ta bilden närmare'];
    const chips = h('div', { class: 'type-chips' }, quick.map((q) => h('button', { class: 'chip', onclick: () => { ta.value = ta.value ? `${ta.value}. ${q}` : q; } }, q)));
    const btnSel = h('button', { class: 'btn danger', disabled: true }, 'Neka valda');
    const grid = shots ? h('div', { class: 'rej-grid' }, shots.map((x, i) => h('button', { class: 'rej-cell', onclick: (e) => {
      sel.has(i) ? sel.delete(i) : sel.add(i); e.currentTarget.classList.toggle('on', sel.has(i));
      btnSel.disabled = !sel.size; btnSel.textContent = sel.size ? `❌ Neka ${sel.size} ${sel.size === 1 ? 'bild' : 'bilder'}` : 'Neka valda';
    } }, h('img', { src: x.img, alt: x.item }), h('span', {}, x.item)))) : null;
    const go = (items) => {
      const reason = ta.value.trim();
      if (!reason) { ta.focus(); return toast('Skriv en anledning så att laget vet vad som var fel', 'warn'); }
      close(); decide(s, false, { reason, items });
    };
    btnSel.onclick = () => go([...sel].sort((a, b) => a - b));
    const close = modal(h('div', { class: 'compose' }, h('h2', {}, '❌ Neka bidrag'),
      h('p', { class: 'muted small' }, s.prompt),
      shots ? h('p', {}, 'Tryck på de bilder som är fel – bara de behöver göras om:') : h('img', { src: s.img, class: 'rej-one', alt: 'bidrag' }),
      grid, h('label', {}, 'Anledning', ta), chips,
      shots ? h('div', { class: 'row wrap' }, btnSel, h('button', { class: 'btn danger ghost', onclick: () => go(shots.map((_, i) => i)) }, 'Neka alla')) : h('button', { class: 'btn danger big', onclick: () => go(null) }, '❌ Neka bidraget')), { wide: true });
  }

  async function decide(s, ok, info = {}) {
    if (s.status !== 'pending') return;
    await db.update(`${G(g)}/subs/${s.id}`, { status: ok ? 'approved' : 'rejected', decidedAt: Date.now(), reason: info.reason || null, rejectedItems: info.items || null });
    const now = Date.now();
    if (s.bonus) {
      let pts = 0;
      await db.tx(`${G(g)}/players/${s.playerId}`, (p) => {
        if (!p.bonus || p.bonus.subId !== s.id) return null;
        pts = ok ? E.bonusPoints(p.bonus.m, (p.bonus.submittedAt - p.bonus.openedAt) / 1000) : 0;
        return { bonus: null, nextBonusAt: now + E.randBetween(E.BONUS_GAP), bonusPts: (p.bonusPts || 0) + pts, bonusCount: (p.bonusCount || 0) + (ok ? 1 : 0), bonusLast: { ok, pts, at: now, reason: info.reason || null } };
      });
      if (pts) await db.tx(`${G(g)}/teams/${s.teamId}`, (t) => ({ bonus: (t.bonus || 0) + pts }));
    } else {
      await db.tx(`${G(g)}/teams/${s.teamId}`, (t) => (ok ? E.approvePatch(t, s.id, now) : E.rejectPatch(t, s.id, now, { env: S.game.env, level: teamLevel(t, S.game) }, info)));
    }
  }

  function renameTeam(t) {
    const n = prompt('Nytt namn på laget:', t.name);
    if (n === null) return;
    const name = n.trim().slice(0, 30);
    if (!name) return toast('Namnet kan inte vara tomt', 'warn');
    if (name !== t.name) db.update(`${G(g)}/teams/${t.id}`, { name }).then(() => toast(`✏️ Laget heter nu ${name}`));
  }
  function teamQR(t) {
    const url = link('lead', g, t.id, t.leaderToken);
    modal(h('div', { class: 'qr-modal' }, h('h2', {}, `${t.emoji} ${t.name}`), h('p', {}, 'Lagledaren skannar den här koden. Spelar någon ensam skannar hen själv koden och är sin egen lagledare.'),
      h('div', { class: 'qr', html: qrSvg(url, 300) }), h('div', { class: 'url' }, url),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => share(url, `Lagledare för ${t.name} – UppdragsJakten`) }, '📤 Dela länk'))));
  }
  function joinQR(t) {
    const url = link('join', g, t.id);
    modal(h('div', { class: 'qr-modal' }, h('h2', {}, `${t.emoji} ${t.name} – deltagare`), h('div', { class: 'qr', html: qrSvg(url, 300) }), h('div', { class: 'url' }, url),
      h('button', { class: 'btn', onclick: () => share(url, `Gå med i ${t.name}`) }, '📤 Dela länk')));
  }

  // 👁️ Övervaka ett lag: visar exakt vilket uppdrag laget har på skärmen just nu (med facit)
  let mon = null;
  function monitor(t) {
    const el = h('div', { class: 'monitor' });
    mon = { id: t.id, el, key: '' };
    const close = modal(el, { wide: true, onClose: () => { mon = null; } });
    mon.close = close;
    updateMonitor();
  }
  function updateMonitor() {
    if (!mon) return;
    const t = S.teams.find((x) => x.id === mon.id);
    if (!t) return mon.close();
    const c = t.cur, gm = S.game, now = Date.now();
    const locked = E.isLocked(t, now);
    const key = [t.idx, c?.m?.uid, c?.status, c?.wrong, c?.step, locked, t.finishedAt, gm.status].join('|');
    if (key === mon.key) return;
    mon.key = key;
    const pl = S.players.filter((p) => p.teamId === t.id);
    let state;
    if (gm.status !== 'running') state = h('p', { class: 'muted' }, gm.status === 'lobby' ? 'Spelet har inte startat ännu.' : 'Spelet är slut.');
    else if (t.finishedAt || !c) state = h('div', { class: 'card center' }, h('h2', {}, '🏁 Laget är klart!'), h('p', {}, `${E.total(t)} poäng`));
    else state = h('div', {},
      locked ? h('div', { class: 'mon-state bad' }, '⏳ Laget har 15 sekunders straff just nu') : null,
      c.status === 'pending' ? h('div', { class: 'mon-state warn' }, '📸 Laget väntar på att du granskar deras bidrag') : null,
      renderMission(c.m, {}, { preview: true, wrong: c.wrong, number: t.idx + 1, total: gm.timeLimit ? null : t.plan.length, pending: c.status === 'pending', step: c.step || 0 }));
    mon.el.replaceChildren(
      h('div', { class: 'mon-head' }, h('span', { class: 'temoji' }, t.emoji), h('div', {}, h('b', {}, `👁️ ${t.name}`), h('small', { class: 'muted' }, `${pl.map((p) => `${p.avatar} ${p.name}`).join(', ') || 'Inga spelare'} · ${E.total(t)} p · ${(t.results || []).length} klara`))),
      h('p', { class: 'muted small' }, 'Så här ser lagets skärm ut just nu. Uppdateras automatiskt. Facit syns bara för dig.'),
      state);
  }

  const monTick = setInterval(updateMonitor, 1000);
  onCleanup(() => { clearInterval(monTick); mon?.close(); });

  function render() {
    updateMonitor();
    const gm = S.game; if (!gm) return;
    const st = gm.status;
    const pend = S.subs.filter((s) => s.status === 'pending').sort((a, b) => a.createdAt - b.createdAt);
    root.innerHTML = '';
    root.append(demoBanner(),
      h('div', { class: 'admin-head' }, h('div', {}, h('h1', {}, `🏢 ${gm.name}`), h('div', { class: 'muted' }, `Spelkod: `, h('b', { class: 'code' }, g), ' · ', { lobby: '🟡 Väntar på start', running: '🟢 Pågår', ended: '🏁 Avslutat' }[st], ` · ${LEVELS[gm.level || 'normal'].label}`, st === 'running' && gm.endsAt ? h('div', {}, h('span', { class: 'timer-left', 'data-left': gm.endsAt }, '')) : null)),
        h('div', { class: 'row wrap' }, h('a', { class: 'btn ghost small', href: `#/board/${g}`, target: '_blank' }, '📺 Storbild'), h('button', { class: 'btn ghost small', onclick: () => share(location.href, 'Admin – UppdragsJakten') }, '🔑 Spara adminlänk'), h('button', { class: 'btn small', onclick: () => composeMessage(g, S.teams) }, '📣 Skicka meddelande'))));

    if (st === 'lobby') {
      const sel = (k, opts) => h('select', { onchange: (e) => db.update(G(g), { [k]: isNaN(+e.target.value) ? e.target.value : +e.target.value }) }, opts.map(([v, l]) => h('option', { value: v, selected: String(gm[k]) === String(v) }, l)));
      root.append(h('div', { class: 'card' }, h('h2', {}, '⚙️ Inställningar'),
        h('label', {}, 'Var spelar ni?', sel('env', Object.entries(ENV_LABEL))),
        h('label', {}, 'Svårighetsnivå', sel('level', Object.entries(LEVELS).map(([k, v]) => [k, `${v.label}${k === 'easy' ? ' – barn och nybörjare' : k === 'hard' ? ' – för vana agenter' : ' – blandade åldrar'}`]))),
        h('label', {}, 'Hur ska spelet sluta?'),
        h('div', { class: 'mode-pick' },
          h('button', { class: `mode ${!gm.timeLimit ? 'on' : ''}`, onclick: () => db.update(G(g), { timeLimit: 0 }) }, h('b', {}, '🎯 Antal uppdrag'), h('small', {}, 'Klart när alla uppdrag är lösta')),
          h('button', { class: `mode ${gm.timeLimit ? 'on' : ''}`, onclick: () => db.update(G(g), { timeLimit: gm.timeLimit || 60 }) }, h('b', {}, '⏳ Speltid'), h('small', {}, 'Klart när tiden är ute'))),
        !gm.timeLimit
          ? h('label', {}, 'Antal uppdrag per lag', sel('count', [6, 10, 15, 20, 25, 30, 40].map((n) => [n, `${n} uppdrag (ca ${estimateMinutes(n, gm.level)} min)`])))
          : h('label', {}, 'Speltid', sel('timeLimit', [[15, '15 minuter'], [20, '20 minuter'], [30, '30 minuter'], [45, '45 minuter'], [60, '1 timme'], [90, '1,5 timme'], [120, '2 timmar']])),
        h('p', { class: 'est' }, gm.timeLimit
          ? `⏳ Spelet slutar automatiskt efter ${gm.timeLimit} minuter. Lagen får så många uppdrag att ingen hinner ta slut på dem – högst poäng när tiden är ute vinner.`
          : `⏱️ Uppskattad speltid: ca ${estimateMinutes(gm.count, gm.level)} minuter. Laget som klarar alla uppdrag med högst poäng vinner.`),
        h('label', {}, 'Fotobidrag', sel('autoApprove', [[0, 'Jag godkänner alla själv'], [45, 'Godkänn automatiskt efter 45 s'], [90, 'Godkänn automatiskt efter 90 s']]))));
    }

    if (st !== 'lobby' && pend.length) {
      root.append(h('div', { class: 'card queue' }, h('h2', {}, `📸 Att granska (${pend.length})`),
        h('div', { class: 'subs' }, pend.map((s) => {
          const t = S.teams.find((x) => x.id === s.teamId) || {};
          return h('div', { class: 'sub' }, h('img', { src: s.img, alt: 'bidrag', onclick: () => modal(h('img', { src: s.img, class: 'full' }), { wide: true }) }),
            h('div', { class: 'sub-info' }, h('b', {}, `${t.emoji || ''} ${t.name || '?'}`, s.bonus ? ' · 🎁 bonus' : ''), h('small', {}, `av ${s.playerName}`), h('p', {}, s.prompt), s.answer ? h('p', { class: 'sub-answer' }, `🧮 Lagets svar: ${s.answer}`) : null),
            h('div', { class: 'row' }, h('button', { class: 'btn ok', onclick: () => decide(s, true) }, '✅ Godkänn'), h('button', { class: 'btn danger', onclick: () => rejectDialog(s) }, '❌ Neka')));
        }))));
    }

    const name = h('input', { class: 'answer', placeholder: 'Lagnamn eller spelarens namn', maxlength: 30, value: draft, oninput: (e) => (draft = e.target.value) });
    const add = () => { const n = name.value.trim() || `Lag ${S.teams.length + 1}`; draft = ''; addTeam(n); };
    name.onkeydown = (e) => { if (e.key === 'Enter') add(); };
    const ranked = E.ranking(S.teams, !!gm.timeLimit);
    root.append(h('div', { class: 'card' }, h('h2', {}, st === 'lobby' ? `👥 Lag och spelare (${S.teams.length})` : '🏆 Ställning'),
      st === 'lobby' ? h('div', { class: 'answer-box' }, name, h('button', { class: 'btn', onclick: add }, '+ Skapa lag')) : null,
      h('div', { class: 'teams' }, (st === 'lobby' ? S.teams : ranked).map((t, i) => {
        const pl = S.players.filter((p) => p.teamId === t.id);
        const c = t.cur;
        const prog = t.plan ? (t.idx || 0) / t.plan.length : 0;
        return h('div', { class: 'team-card', style: { '--tc': t.color } },
          h('div', { class: 'team-top' }, st !== 'lobby' ? h('span', { class: 'rank' }, `${i + 1}`) : null, h('span', { class: 'temoji' }, t.emoji), h('b', { class: 'tname', title: 'Byt namn', onclick: () => renameTeam(t) }, t.name, h('span', { class: 'edit-ic' }, ' ✏️')),
            st !== 'lobby' && t.level && t.level !== (gm.level || 'normal') ? h('span', { class: 'chip' }, LEVELS[t.level].label) : null,
            st !== 'lobby' ? h('span', { class: 'tscore' }, `${E.total(t)} p`, t.bonus ? h('small', {}, ` (varav 🎁${t.bonus})`) : '') : null),
          h('div', { class: 'members' }, pl.length ? pl.map((p) => h('span', { class: 'member' }, `${p.avatar || '🙂'} ${p.name}${p.isLeader ? ' ⭐' : ''}`)) : h('span', { class: 'muted' }, 'Inga spelare ännu')),
          st === 'lobby' ? h('label', { class: 'team-level' }, 'Nivå för laget',
            h('select', { onchange: (e) => db.update(`${G(g)}/teams/${t.id}`, { level: e.target.value || null }) },
              h('option', { value: '', selected: !t.level }, `Samma som spelet (${LEVELS[gm.level || 'normal'].label})`),
              Object.entries(LEVELS).map(([k, v]) => h('option', { value: k, selected: t.level === k }, v.label)))) : null,
          st !== 'lobby' && t.plan ? h('div', { class: 'progress' }, h('div', { style: { width: `${prog * 100}%` } })) : null,
          st === 'running' && c ? h('div', { class: 'cur-line' }, `${TYPES[c.m.type]?.emoji} ${t.idx + 1}${gm.timeLimit ? '' : `/${t.plan.length}`}: ${c.m.title} `,
            c.status === 'pending' ? h('span', { class: 'chip warn' }, 'väntar på dig') : E.isLocked(t, Date.now()) ? h('span', { class: 'chip bad' }, 'straff') : h('span', { class: 'chip', 'data-since': c.startedAt }, ''),
            c.wrong ? h('span', { class: 'chip bad' }, `${c.wrong} fel`) : null) : null,
          t.finishedAt ? h('div', { class: 'cur-line' }, '🏁 Alla uppdrag klara!') : null,
          h('div', { class: 'row wrap' },
            st !== 'ended' ? h('button', { class: 'btn small', onclick: () => teamQR(t) }, '📱 QR lagledare') : null,
            st === 'running' ? h('button', { class: 'btn small ghost', onclick: () => monitor(t) }, '👁️ Övervaka') : null,
            st !== 'ended' ? h('button', { class: 'btn small ghost', onclick: () => joinQR(t) }, '➕ QR deltagare') : null,
            st === 'running' && c && !t.finishedAt ? h('button', { class: 'btn small ghost', onclick: () => confirm(`Godkänna ${c.m.type === 'chain' ? `steg ${(c.step || 0) + 1} i ` : ''}"${c.m.title}" för ${t.name}? (t.ex. om GPS krånglar)`) && db.tx(`${G(g)}/teams/${t.id}`, (tt) => E.correctPatch(tt, c.m.uid, Date.now())) }, '✔️ Godkänn uppdrag') : null,
            st === 'lobby' ? h('button', { class: 'btn small link', onclick: () => confirm(`Ta bort ${t.name}?`) && db.remove(`${G(g)}/teams/${t.id}`) }, 'Ta bort') : null));
      }))));

    if (st === 'lobby') root.append(h('div', { class: 'card center' }, h('p', {}, `${S.players.length} agenter har anslutit.`), h('button', { class: 'btn huge', onclick: start }, '🚀 STARTA SPELET')));
    if (st === 'running') root.append(h('div', { class: 'card center' }, h('p', { class: 'muted' }, 'När alla lag är klara (eller tiden är slut) avslutar du spelet.'),
      h('button', { class: 'btn danger big', onclick: () => confirm('Avsluta spelet och visa vinnaren?') && db.update(G(g), { status: 'ended', endedAt: Date.now() }) }, '🏁 Avsluta spelet')));
    if (st === 'ended') root.append(podium(ranked, !!gm.timeLimit));
    if (st !== 'running') root.append(h('div', { class: 'center' }, h('button', { class: 'btn small link del', onclick: async () => { if (await deleteGame(g, gm.name)) { if (location.hash === '#/') route(); else location.hash = '#/'; } } }, '🗑️ Ta bort spelet')));
  }
  render();
}

function podium(ranked, timed = false) {
  const top = ranked.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  return h('div', { class: 'card center podium-card' }, h('h2', {}, '🏆 Resultat'),
    h('div', { class: 'podium' }, order.map((t) => {
      const place = ranked.indexOf(t) + 1;
      return h('div', { class: `pod p${place}`, style: { '--tc': t.color } }, h('div', { class: 'pod-emoji' }, t.emoji), h('b', {}, t.name), h('div', {}, `${E.total(t)} p`), h('div', { class: 'pod-block' }, ['🥇', '🥈', '🥉'][place - 1]));
    })),
    timed ? h('p', { class: 'muted' }, '⏰ Tiden är ute – högst poäng vinner!') : ranked.length && !ranked[0].finishedAt ? h('p', { class: 'muted' }, 'Inget lag hann klara alla uppdrag – högst poäng vinner.') : null,
    h('ol', { class: 'final-list' }, ranked.map((t) => h('li', {}, `${t.emoji} ${t.name} – ${E.total(t)} p `, h('small', {}, `(${t.score || 0} + 🎁${t.bonus || 0}, ${(t.results || []).length}${timed ? '' : `/${t.plan?.length || 0}`} uppdrag${t.finishedAt ? ' ✅' : ''})`)))));
}

// ================= ANSLUT =================
async function codeView(g) {
  const game = await db.get(G(g));
  if (!game) throw new Error('Hittade inget spel med den koden.');
  const teams = (await db.list(`${G(g)}/teams`)).sort((a, b) => a.order - b.order);
  app.append(h('div', { class: 'page' }, h('div', { class: 'card' }, h('h2', {}, `Välj lag i "${game.name}"`),
    teams.length ? teams.map((t) => h('a', { class: 'btn big team-pick', style: { '--tc': t.color }, href: `#/join/${g}/${t.id}` }, `${t.emoji} ${t.name}`)) : h('p', {}, 'Inga lag ännu.'))));
}

async function joinView(g, teamId, token) {
  const game = await db.get(G(g));
  if (!game) throw new Error('Spelet finns inte (kontrollera länken).');
  const team = await db.get(`${G(g)}/teams/${teamId}`);
  if (!team) throw new Error('Laget finns inte.');
  const leader = !!token;
  if (leader && token !== team.leaderToken) throw new Error('Ogiltig lagledarlänk.');
  const me = getMe(g);
  let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  const name = h('input', { class: 'answer', placeholder: 'Ditt namn eller smeknamn', maxlength: 20, autocomplete: 'given-name' });
  const avs = h('div', { class: 'avatars' }, AVATARS.map((a) => h('button', { class: `av ${a === avatar ? 'on' : ''}`, onclick: (e) => { avatar = a; avs.querySelectorAll('.av').forEach((x) => x.classList.remove('on')); e.target.classList.add('on'); } }, a)));
  const go = async () => {
    const n = name.value.trim(); if (!n) return toast('Skriv ditt namn!', 'warn');
    const pid = await db.add(`${G(g)}/players`, { name: n, avatar, teamId, isLeader: leader, joinedAt: Date.now(), bonusPts: 0, bonusCount: 0 });
    localStorage.setItem(meKey(g), JSON.stringify({ playerId: pid, teamId }));
    location.hash = `#/play/${g}`;
  };
  name.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  app.append(h('div', { class: 'page' }, demoBanner(), h('div', { class: 'card join', style: { '--tc': team.color } },
    h('div', { class: 'join-emoji' }, team.emoji), h('h1', {}, team.name), h('p', { class: 'muted' }, `${game.name} · ${leader ? 'Du blir ⭐ LAGLEDARE' : 'Du går med som agent'}`),
    me && me.teamId === teamId ? h('a', { class: 'btn big secondary', href: `#/play/${g}` }, '↩️ Fortsätt där jag var') : null,
    h('label', {}, 'Vad heter du?', name), h('label', {}, 'Välj din agentfigur'), avs,
    h('button', { class: 'btn huge', onclick: go }, leader ? '⭐ Bli lagledare' : '🕵️ Gå med i laget'))));
}

// ================= SPELA =================
async function playView(g) {
  const me = getMe(g);
  if (!me) { location.hash = '#/'; return; }
  const S = { game: null, teams: [], players: [], me: null, tab: 'mission' };
  const teamPath = `${G(g)}/teams/${me.teamId}`;
  const mePath = `${G(g)}/players/${me.playerId}`;
  const loadedAt = Date.now();
  let seenRej = null, seenResult = null, seenFail = null, seenStep = null, seenBonusLast = null, missionKey = '', missionEl = null, bonusKey = '', bonusEl = null, bonusReadyNotified = false;

  const root = h('div', { class: 'page play' });
  const head = h('div', { class: 'play-head' });
  const tabs = h('div', { class: 'tabs' });
  const paneM = h('div', { class: 'pane' }), paneB = h('div', { class: 'pane' }), paneR = h('div', { class: 'pane' });
  root.append(demoBanner(), head, tabs, paneM, paneB, paneR);
  app.append(root);

  // håll skärmen vaken
  let lock; const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* */ } };
  wake(); document.addEventListener('visibilitychange', wake);
  onCleanup(() => { document.removeEventListener('visibilitychange', wake); lock?.release?.(); });

  const team = () => S.teams.find((t) => t.id === me.teamId);
  const teamPlayers = () => S.players.filter((p) => p.teamId === me.teamId);
  const bonusEligible = () => S.me && (!S.me.isLeader || teamPlayers().length === 1);

  [db.watchDoc(G(g), (d) => { if (!d) return gone(); S.game = d; render(); }),
    db.watchCol(`${G(g)}/teams`, (d) => { S.teams = d; render(); }),
    db.watchCol(`${G(g)}/players`, (d) => { S.players = d; S.me = d.find((p) => p.id === me.playerId) || null; render(); })].forEach(onCleanup);

  const ticker = setInterval(() => render(true), 500);
  onCleanup(() => clearInterval(ticker));
  onCleanup(() => { missionEl?.destroy?.(); bonusEl?.destroy?.(); });

  // 📣 Meddelanden från Högkvarteret
  const seenKey = `uj-msgs-${g}-${me.playerId}`;
  const seenMsgs = new Set(JSON.parse(localStorage.getItem(seenKey) || '[]'));
  let myMsgs = [], closeMsgs = null;
  const fab = h('button', { class: 'msg-fab hidden', onclick: () => showMsgs(myMsgs, 'Meddelanden från Högkvarteret') }, '📣');
  root.append(fab);
  const showMsgs = (list, title, important = false) => {
    closeMsgs?.();
    const ok = h('button', { class: 'btn big', onclick: () => closeMsgs() }, 'Uppfattat! 👍');
    closeMsgs = modal(h('div', { class: `msgs ${important ? 'important' : ''}` }, important ? h('h2', { class: 'imp-title' }, '⚠️ VIKTIGT MEDDELANDE!!!') : h('h2', {}, `📣 ${title}`),
      important ? h('div', { class: 'imp-bar' }, h('div', {})) : null,
      [...list].reverse().map((m) => h('div', { class: 'msg' },
        h('small', { class: 'muted' }, `${new Date(m.at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}${m.to === 'all' ? ' · till alla lag' : ' · bara till er'}`),
        m.text ? h('p', {}, m.text) : null, m.img ? h('img', { src: m.img, alt: 'Bild från Högkvarteret' }) : null)),
      ok), { onClose: () => { closeMsgs = null; } });
    if (important) {
      // Meddelandet står kvar i minst 5 sekunder innan det går att stänga
      const box = closeMsgs.el;
      box?.classList.add('locked');
      ok.disabled = true;
      let n = 5; ok.textContent = `Läs meddelandet… ${n}`;
      const iv = setInterval(() => { n--; if (n > 0) ok.textContent = `Läs meddelandet… ${n}`; else { clearInterval(iv); ok.disabled = false; ok.textContent = 'Uppfattat! 👍'; box?.classList.remove('locked'); } }, 1000);
    }
  };
  onCleanup(db.watchCol(`${G(g)}/msgs`, (d) => {
    myMsgs = d.filter((m) => m.to === 'all' || m.to === me.teamId).sort((a, b) => a.at - b.at);
    fab.classList.toggle('hidden', !myMsgs.length);
    fab.dataset.n = myMsgs.length;
    const fresh = myMsgs.filter((m) => !seenMsgs.has(m.id));
    if (!fresh.length) return;
    fresh.forEach((m) => seenMsgs.add(m.id));
    localStorage.setItem(seenKey, JSON.stringify([...seenMsgs]));
    sfx.bonus(); navigator.vibrate?.([120, 60, 120]);
    showMsgs(fresh, fresh.length > 1 ? 'Nya meddelanden!' : 'Nytt meddelande!', true);
  }));

  // ---- åtgärder (huvuduppdrag)
  const env = () => S.game?.env || 'mixed';
  const cfg = () => ({ env: env(), level: teamLevel(team(), S.game) });
  const blocked = () => { if (E.timeUp(S.game)) { toast('⏰ Tiden är ute!', 'warn'); return true; } return false; };
  const ctxFor = (m) => ({
    getCur: () => team()?.cur,
    correct: (deduct = 0) => !blocked() && db.tx(teamPath, (t) => E.correctPatch(t, m.uid, Date.now(), undefined, deduct)),
    wrong: async () => {
      if (blocked()) return;
      const p = await db.tx(teamPath, (t) => E.wrongPatch(t, m.uid, Date.now(), cfg()));
      if (p && p.cur && p.cur.status !== 'penalty') { sfx.bad(); toast(`❌ Fel! ${E.MAX_TRIES - p.cur.wrong} försök kvar`, 'bad'); }
    },
    photo: async (img, extra = {}) => {
      if (blocked()) return;
      const st = E.curStep(team()?.cur) || m;
      const subId = await db.add(`${G(g)}/subs`, { teamId: me.teamId, playerId: me.playerId, playerName: S.me?.name || '?', uid: m.uid, bonus: false, step: team()?.cur?.step || 0, hunt: st.check?.kind === 'hunt', img, ...extra, prompt: st.check?.kind === 'hunt' ? `${st.title}: ${st.check.items.join(', ')}` : st.prompt, title: st.title, status: 'pending', createdAt: Date.now() });
      const p = await db.tx(teamPath, (t) => E.pendingPatch(t, m.uid, subId, Date.now()));
      if (!p) { await db.update(`${G(g)}/subs/${subId}`, { status: 'rejected' }); toast('En lagkamrat hann skicka först!'); }
    },
    swap: () => db.tx(teamPath, (t) => E.swapPatch(t, m.uid, Date.now(), cfg())),
    loadSub: (id) => db.get(`${G(g)}/subs/${id}`),
    setGps: (gps) => db.tx(teamPath, (t) => E.setGpsPatch(t, m.uid, gps)),
    gpsStep: (n) => db.tx(teamPath, (t) => E.gpsStepPatch(t, m.uid, n)),
  });

  // ---- bonusåtgärder
  const bonusCtx = (m) => ({
    getCur: () => null,
    correct: async () => {
      let pts = 0;
      await db.tx(mePath, (p) => {
        if (!p.bonus || p.bonus.m.uid !== m.uid) return null;
        pts = E.bonusPoints(m, (Date.now() - p.bonus.openedAt) / 1000);
        return { bonus: null, nextBonusAt: Date.now() + E.randBetween(E.BONUS_GAP), bonusPts: (p.bonusPts || 0) + pts, bonusCount: (p.bonusCount || 0) + 1, bonusLast: { ok: true, pts, at: Date.now() } };
      });
      if (pts) await db.tx(teamPath, (t) => ({ bonus: (t.bonus || 0) + pts }));
    },
    wrong: () => db.tx(mePath, (p) => (p.bonus && p.bonus.m.uid === m.uid ? { bonus: null, nextBonusAt: Date.now() + E.randBetween(E.BONUS_GAP), bonusLast: { ok: false, pts: 0, at: Date.now() } } : null)),
    photo: async (img) => {
      const subId = await db.add(`${G(g)}/subs`, { teamId: me.teamId, playerId: me.playerId, playerName: S.me?.name || '?', uid: m.uid, bonus: true, img, prompt: m.prompt, title: m.title, status: 'pending', createdAt: Date.now() });
      await db.tx(mePath, (p) => (p.bonus && p.bonus.m.uid === m.uid ? { bonus: { ...p.bonus, status: 'pending', subId, submittedAt: Date.now() } } : null));
    },
    swap: () => {}, setGps: () => {}, gpsStep: () => {},
  });

  async function openBonus() {
    const m = generateBonus(env(), S.me?.bonusUsed || [], teamLevel(team(), S.game));
    await db.tx(mePath, (p) => (p.bonus ? null : { bonus: { m, openedAt: Date.now(), status: 'open' }, bonusUsed: [...(p.bonusUsed || []), m.id].slice(-60) }));
  }

  function render(fromTick) {
    const gm = S.game, t = team();
    if (!gm || !t || !S.me) {
      if (!fromTick && gm && S.players.length && !S.me) { paneM.innerHTML = ''; paneM.append(h('div', { class: 'card' }, h('p', {}, 'Du finns inte i spelet längre.'), h('a', { class: 'btn', href: '#/' }, 'Startsidan'))); }
      return;
    }
    const now = Date.now();

    // händelser: lyckat / misslyckat
    if (t.lastResult && t.lastResult.at !== seenResult) {
      if (seenResult !== null || t.lastResult.at > loadedAt) { successSplash(t.lastResult.points, t.lastResult.title, (t.lastResult.extra ? `📢 ${t.lastResult.extra}  ` : '') + (t.lastResult.wrong ? `${t.lastResult.wrong} fel försök (−${t.lastResult.wrong})` : `${t.lastResult.secs} sekunder`)); if (t.finishedAt) confetti(); }
      seenResult = t.lastResult.at;
    }
    if (t.lastStep && t.lastStep.at !== seenStep) {
      if (seenStep !== null || t.lastStep.at > loadedAt) { sfx.ok(); toast(`🔗 Steg ${t.lastStep.step} klart! Nu kommer steg ${t.lastStep.step + 1}…`); }
      seenStep = t.lastStep.at;
    }
    const rj = t.cur?.reject;
    if (rj && rj.at !== seenRej) {
      if (seenRej !== null || rj.at > loadedAt) { sfx.bad(); navigator.vibrate?.([150, 80, 150]); toast('❌ Högkvarteret nekade bidraget – se varför i uppdraget', 'bad'); }
      seenRej = rj.at;
    }
    if (t.lastFail && t.lastFail.at !== seenFail) {
      if (seenFail !== null || t.lastFail.at > loadedAt) { sfx.bad(); if (t.lastFail.reason) toast(`❌ Högkvarteret nekade: ${t.lastFail.reason}`, 'bad'); }
      seenFail = t.lastFail.at;
    }
    const bl = S.me.bonusLast;
    if (bl && bl.at !== seenBonusLast) {
      if (seenBonusLast !== null || bl.at > loadedAt) { if (bl.ok) { sfx.bonus(); toast(`🎁 Bonus! +${bl.pts} till laget`); confetti(60); } else { sfx.bad(); toast(`🎁 Bonusen nekades${bl.reason ? `: ${bl.reason}` : ''} – ett nytt kuvert kommer snart!`, 'warn'); } }
      seenBonusLast = bl.at;
    }

    // bonus: tidsstyrt kuvert
    if (gm.status === 'running' && bonusEligible() && !t.finishedAt && S.me.nextBonusAt == null && !fromTick) {
      db.update(mePath, { nextBonusAt: Math.max(now, gm.startedAt || now) + E.randBetween(E.BONUS_FIRST) });
    }
    const bonusReady = gm.status === 'running' && !E.timeUp(gm, now) && bonusEligible() && !t.finishedAt && !S.me.bonus && S.me.nextBonusAt && now >= S.me.nextBonusAt;
    if (bonusReady && !bonusReadyNotified) { bonusReadyNotified = true; sfx.bonus(); toast('📩 Ett hemligt bonuskuvert har dykt upp!'); }
    if (!bonusReady) bonusReadyNotified = false;

    // huvud
    if (!fromTick || head.dataset.k !== `${t.score}|${t.bonus}|${t.idx}|${gm.endsAt}|${gm.status}`) {
      head.dataset.k = `${t.score}|${t.bonus}|${t.idx}|${gm.endsAt}|${gm.status}`;
      head.innerHTML = '';
      head.style.setProperty('--tc', t.color);
      head.append(h('div', { class: 'ph-team' }, h('span', { class: 'temoji' }, t.emoji), h('div', {}, h('b', {}, t.name), h('small', {}, `${S.me.avatar} ${S.me.name}${S.me.isLeader ? ' ⭐ lagledare' : ''}`))),
        h('div', { class: 'ph-score' }, h('b', {}, E.total(t)), h('small', {}, 'poäng'), gm.status === 'running' && gm.endsAt ? h('div', { class: 'timer-left', 'data-left': gm.endsAt }) : null));
    }
    head.querySelectorAll('[data-left]').forEach((el) => { const l = (+el.dataset.left - now) / 1000; el.textContent = `⏳ ${fmtTime(Math.max(0, l))}`; el.classList.toggle('low', l < 120); });

    // flikar
    const showTabs = gm.status === 'running';
    tabs.innerHTML = '';
    if (showTabs) {
      const tb = (id, label, badge) => h('button', { class: `tab ${S.tab === id ? 'on' : ''}`, onclick: () => { S.tab = id; render(); } }, label, badge ? h('span', { class: 'tbadge' }, badge) : null);
      tabs.append(...[tb('mission', '🎯 Uppdrag'), bonusEligible() ? tb('bonus', '🎁 Bonus', bonusReady ? '!' : S.me.bonus ? '•' : '') : null, tb('rank', '🏆 Ställning')].filter(Boolean));
    }
    const tab = showTabs ? S.tab : 'mission';
    paneM.hidden = tab !== 'mission'; paneB.hidden = tab !== 'bonus'; paneR.hidden = tab !== 'rank';

    // ---- uppdragspanel
    let key;
    if (gm.status === 'lobby') key = `lobby|${teamPlayers().map((p) => p.id + p.name).join(',')}`;
    else if (gm.status === 'ended') key = `ended|${S.teams.map((x) => E.total(x)).join(',')}`;
    else if (E.timeUp(gm, now)) key = `timeup|${S.teams.map((x) => E.total(x)).join(',')}`;
    else if (t.finishedAt) key = `done|${S.teams.map((x) => E.total(x) + '' + x.idx).join(',')}`;
    else if (!t.cur) key = 'wait';
    else if (now < (gm.startedAt || 0)) key = `countdown|${Math.ceil((gm.startedAt - now) / 1000)}`;
    else if (E.isLocked(t, now)) key = `penalty|${Math.ceil((t.cur.penaltyUntil - now) / 1000)}`;
    else key = `m|${t.cur.m.uid}|${t.cur.status}|${t.cur.wrong}|${t.cur.gps ? 1 : 0}|${t.cur.step || 0}`;

    if (key !== missionKey) {
      missionKey = key; missionEl?.destroy?.(); missionEl = null; paneM.innerHTML = '';
      if (key.startsWith('lobby')) {
        const url = link('join', g, t.id);
        paneM.append(h('div', { class: 'card center' }, h('div', { class: 'big-emoji pulse' }, '🕵️'), h('h2', {}, 'Väntar på att Högkvarteret startar spelet…'), h('p', { class: 'muted' }, `Er nivå: ${LEVELS[teamLevel(t, gm)].label}`),
          h('div', { class: 'members' }, teamPlayers().map((p) => h('span', { class: 'member' }, `${p.avatar} ${p.name}${p.isLeader ? ' ⭐' : ''}`)))),
        S.me.isLeader ? h('div', { class: 'card center' }, h('h2', {}, '➕ Bjud in fler agenter'), h('p', {}, 'Låt lagkamraterna skanna koden med mobilkameran. Spelar du själv behöver du inte göra något – vänta bara på start!'), h('div', { class: 'qr', html: qrSvg(url, 260) }),
          h('button', { class: 'btn', onclick: () => share(url, `Gå med i ${t.name} – UppdragsJakten`) }, '📤 Dela länk')) : null,
        rulesCard());
      } else if (key.startsWith('countdown')) {
        paneM.append(h('div', { class: 'card center' }, h('h2', {}, 'Spelet startar om'), h('div', { class: 'countdown' }, key.split('|')[1])));
        sfx.tick();
      } else if (key.startsWith('penalty')) {
        const s = key.split('|')[1];
        paneM.append(h('div', { class: 'card center penalty' }, h('div', { class: 'big-emoji' }, '⛔'), h('h2', {}, 'Uppdraget misslyckades'), t.lastFail?.reason && Date.now() - t.lastFail.at < 60000 ? h('div', { class: 'reject-box' }, h('b', {}, '❌ Högkvarteret nekade:'), h('p', {}, t.lastFail.reason)) : null, h('p', {}, 'Straff! Ett nytt liknande uppdrag kommer om'), h('div', { class: 'countdown bad' }, s), h('p', { class: 'muted' }, 'Andas. Peppa varandra. 💪')));
        sfx.tick();
      } else if (key.startsWith('m|')) {
        const c = t.cur;
        missionEl = renderMission(c.m, ctxFor(c.m), { reject: c.reject || null, wrong: c.wrong, number: t.idx + 1, total: gm.timeLimit ? null : t.plan.length, pending: c.status === 'pending', step: c.step || 0 });
        const timer = h('div', { class: 'mission-timer' });
        paneM.append(timer, missionEl);
      } else if (key.startsWith('timeup')) {
        paneM.append(h('div', { class: 'card center' }, h('div', { class: 'big-emoji' }, '⏰'), h('h2', {}, 'Tiden är ute!'), h('p', {}, `Ni fick ${E.total(t)} poäng. Väntar på att Högkvarteret visar resultatet…`)), resultsCard(t));
      } else if (key.startsWith('done') || key.startsWith('ended')) {
        const ranked = E.ranking(S.teams, !!gm.timeLimit);
        if (key.startsWith('ended')) paneM.append(podium(ranked, !!gm.timeLimit));
        else paneM.append(h('div', { class: 'card center' }, h('div', { class: 'big-emoji' }, '🏁'), h('h2', {}, 'Alla uppdrag klara!'), h('p', {}, `Ni fick ${E.total(t)} poäng. Väntar på att Högkvarteret avslutar spelet…`)));
        paneM.append(resultsCard(t));
      } else paneM.append(h('div', { class: 'card center' }, h('div', { class: 'spinner' })));
    }
    // timer & poängvärde
    const timerEl = paneM.querySelector('.mission-timer');
    if (timerEl && t.cur && !t.finishedAt) {
      const c = t.cur;
      const secs = (Math.min(now, c.status === 'pending' ? c.submittedAt || now : now) - c.startedAt) / 1000;
      const val = E.calcPoints(c.m, Math.max(0, secs), c.wrong);
      timerEl.innerHTML = '';
      timerEl.append(h('span', {}, `⏱️ ${fmtTime(Math.max(0, secs))}`), h('span', { class: 'stars' }, '★'.repeat(val) + '☆'.repeat(6 - val)), h('span', {}, `värt ${val} p`));
    }

    // ---- bonuspanel
    if (bonusEligible()) {
      const b = S.me.bonus;
      let bk;
      if (gm.status !== 'running' || t.finishedAt) bk = 'off';
      else if (b) bk = `b|${b.m.uid}|${b.status}`;
      else if (bonusReady) bk = 'ready';
      else bk = `wait|${S.me.nextBonusAt ? Math.ceil((S.me.nextBonusAt - now) / 1000) : '-'}`;
      if (bk !== bonusKey) {
        bonusKey = bk; bonusEl?.destroy?.(); bonusEl = null; paneB.innerHTML = '';
        const stats = h('div', { class: 'bonus-stats' }, `Dina bonuspoäng: ${S.me.bonusPts || 0} · Klarade kuvert: ${S.me.bonusCount || 0}`);
        if (bk === 'off') paneB.append(h('div', { class: 'card center' }, h('p', {}, 'Inga fler bonuskuvert just nu.')), stats);
        else if (bk === 'ready') paneB.append(h('div', { class: 'card center' }, h('div', { class: 'envelope', onclick: openBonus }, '📩'), h('h2', {}, 'Ett hemligt kuvert!'), h('p', {}, 'Bara ett försök – klarar du det snabbt får laget +2, annars +1.'), h('button', { class: 'btn huge', onclick: openBonus }, '✉️ Öppna kuvertet')), stats);
        else if (bk.startsWith('wait')) paneB.append(h('div', { class: 'card center' }, h('div', { class: 'big-emoji' }, '⏳'), h('h2', {}, 'Nästa hemliga kuvert om'), h('div', { class: 'countdown small' }, S.me.nextBonusAt ? fmtTime(Math.max(0, (S.me.nextBonusAt - now) / 1000)) : '…'), h('p', { class: 'muted' }, 'Hjälp laget med huvuduppdraget så länge!')), stats);
        else { bonusEl = renderMission(b.m, bonusCtx(b.m), { tries: 1, pending: b.status === 'pending' }); paneB.append(bonusEl, stats); }
      }
    }

    // ---- ställning
    if (!fromTick || paneR.dataset.k !== S.teams.map((x) => E.total(x) + x.idx).join()) {
      paneR.dataset.k = S.teams.map((x) => E.total(x) + x.idx).join();
      paneR.innerHTML = '';
      paneR.append(rankCard(S.teams, me.teamId, !!gm.timeLimit));
    }
  }
  render();
}

function rulesCard() {
  return h('div', { class: 'card rules' }, h('h2', {}, '📜 Regler i korthet'), h('ul', {},
    h('li', {}, 'Klara uppdraget: 3 p + upp till 3 p för snabbhet.'), h('li', {}, 'Fel svar: −1 p. Tre fel: 15 s straff och nytt uppdrag.'),
    h('li', {}, 'Lagkamrater får 🎁 bonuskuvert.'), h('li', {}, '🔗 Kedjeuppdrag har flera steg – alla måste klaras.'), h('li', {}, 'Högst poäng vinner! Har spelet tidsgräns räknas poängen när tiden är ute.')));
}
function resultsCard(t) {
  return h('div', { class: 'card' }, h('h2', {}, '📋 Era uppdrag'), h('div', { class: 'results' }, (t.results || []).map((r, i) => h('div', { class: 'res' },
    h('span', {}, `${i + 1}. ${/^\p{L}/u.test(r.title) ? (TYPES[r.type]?.emoji || '') + ' ' : ''}${r.title}`), h('span', { class: 'stars' }, '★'.repeat(r.points) + '☆'.repeat(6 - r.points)),
    h('small', {}, `${fmtTime(r.secs)}${r.wrong ? ` · ${r.wrong} fel` : ''}${r.fails ? ` · ${r.fails} misslyckade` : ''}`)))));
}
function rankCard(teams, myId, timed = false) {
  const r = E.ranking(teams, timed);
  return h('div', { class: 'card' }, h('h2', {}, '🏆 Ställning'), h('div', { class: 'rank-list' }, r.map((t, i) => h('div', { class: `rank-row ${t.id === myId ? 'me' : ''}`, style: { '--tc': t.color } },
    h('span', { class: 'rank' }, i + 1), h('span', { class: 'temoji' }, t.emoji), h('div', { class: 'grow' }, h('b', {}, t.name), h('div', { class: 'progress' }, h('div', { style: { width: `${t.plan ? ((t.idx || 0) / t.plan.length) * 100 : 0}%` } }))),
    h('b', {}, `${E.total(t)} p`), t.finishedAt ? ' 🏁' : ''))), h('p', { class: 'muted small' }, timed ? 'Högst poäng när tiden är ute vinner!' : 'Lag som klarat alla uppdrag rankas först. Högst poäng vinner!'));
}

// ================= STORBILD =================
async function boardView(g) {
  const S = { game: null, teams: [] };
  const root = h('div', { class: 'page board' });
  app.append(root);
  const render = () => {
    if (!S.game) return;
    root.innerHTML = '';
    root.append(h('div', { class: 'board-head' }, h('div', { html: LOGO }), h('h1', {}, S.game.name)));
    if (S.game.status === 'ended') { root.append(podium(E.ranking(S.teams, !!S.game.timeLimit), !!S.game.timeLimit)); return; }
    if (S.game.status === 'running' && S.game.endsAt) root.append(h('div', { class: 'center' }, h('span', { class: 'timer-left big', 'data-left': S.game.endsAt }, '')));
    root.append(rankCard(S.teams, null, !!S.game.timeLimit));
    if (S.game.status === 'lobby') root.append(h('p', { class: 'center muted' }, 'Spelet har inte startat ännu…'));
  };
  const bt = setInterval(() => root.querySelectorAll('[data-left]').forEach((el) => { const l = (+el.dataset.left - Date.now()) / 1000; el.textContent = `⏳ ${fmtTime(Math.max(0, l))} kvar`; el.classList.toggle('low', l < 120); }), 1000);
  onCleanup(() => clearInterval(bt));
  [db.watchDoc(G(g), (d) => { if (!d) return gone(); const was = S.game?.status; S.game = d; if (was === 'running' && d.status === 'ended') confetti(200); render(); }),
    db.watchCol(`${G(g)}/teams`, (d) => { S.teams = d; render(); })].forEach(onCleanup);
}

// ================= START =================
await initDb();
route();
