// Datalager: Firebase Firestore eller lokalt demoläge (localStorage).
// Alla dokument adresseras med sökvägar, t.ex. "games/abc/teams/xyz".
import { firebaseConfig } from './config.js';

const clean = (o) => JSON.parse(JSON.stringify(o ?? null));
export const uid = (n = 8) => {
  const c = 'abcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  const a = crypto.getRandomValues(new Uint8Array(n));
  for (const x of a) s += c[x % c.length];
  return s;
};

// ---------------- Lokalt demoläge ----------------
function localBackend() {
  const KEY = 'uppdragsjakten-db';
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('uppdragsjakten') : null;
  const listeners = new Set();
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (db) => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { alert('Demolägets lagring är full. Rensa genom att skapa ett nytt spel.'); throw e; }
  };
  const notify = () => listeners.forEach((l) => l());
  const changed = () => { notify(); bc && bc.postMessage('x'); };
  if (bc) bc.onmessage = notify;
  window.addEventListener('storage', (e) => { if (e.key === KEY) notify(); });

  const childrenOf = (db, col) => {
    const depth = col.split('/').length + 1;
    return Object.keys(db)
      .filter((k) => k.startsWith(col + '/') && k.split('/').length === depth)
      .map((k) => ({ id: k.split('/').pop(), ...db[k] }));
  };
  const watch = (fn) => {
    let last = null;
    const run = () => {
      const v = JSON.stringify(fn(load()));
      if (v !== last) { last = v; return JSON.parse(v); }
      return undefined;
    };
    return run;
  };
  return {
    mode: 'local',
    async get(path) { const d = load()[path]; return d ? { id: path.split('/').pop(), ...d } : null; },
    async set(path, data) { const db = load(); db[path] = clean(data); save(db); changed(); },
    async add(col, data) { const id = uid(); await this.set(`${col}/${id}`, data); return id; },
    async update(path, patch) {
      const db = load(); if (!db[path]) throw new Error('Saknas: ' + path);
      db[path] = { ...db[path], ...clean(patch) }; save(db); changed();
    },
    async remove(path) { const db = load(); delete db[path]; save(db); changed(); },
    async tx(path, fn) {
      const db = load(); const cur = db[path];
      if (!cur) throw new Error('Saknas: ' + path);
      const patch = fn({ id: path.split('/').pop(), ...cur });
      if (patch) { db[path] = { ...cur, ...clean(patch) }; save(db); changed(); }
      return patch;
    },
    watchDoc(path, cb) {
      const run = watch((db) => (db[path] ? { id: path.split('/').pop(), ...db[path] } : null));
      const l = () => { const v = run(); if (v !== undefined) cb(v); };
      listeners.add(l); setTimeout(l, 0);
      return () => listeners.delete(l);
    },
    watchCol(col, cb) {
      const run = watch((db) => childrenOf(db, col));
      const l = () => { const v = run(); if (v !== undefined) cb(v); };
      listeners.add(l); setTimeout(l, 0);
      return () => listeners.delete(l);
    },
    async list(col) { return childrenOf(load(), col); },
  };
}

// ---------------- Firebase ----------------
async function firebaseBackend() {
  const { initializeApp } = await import('../vendor/firebase/firebase-app.js');
  const fs = await import('../vendor/firebase/firebase-firestore.js');
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const ref = (p) => fs.doc(db, p);
  const snapObj = (s) => (s.exists() ? { id: s.id, ...s.data() } : null);
  return {
    mode: 'firebase',
    async get(path) { return snapObj(await fs.getDoc(ref(path))); },
    async set(path, data) { await fs.setDoc(ref(path), clean(data)); },
    async add(col, data) { const id = uid(); await fs.setDoc(ref(`${col}/${id}`), clean(data)); return id; },
    async update(path, patch) { await fs.updateDoc(ref(path), clean(patch)); },
    async remove(path) { await fs.deleteDoc(ref(path)); },
    async tx(path, fn) {
      return fs.runTransaction(db, async (t) => {
        const s = await t.get(ref(path));
        if (!s.exists()) throw new Error('Saknas: ' + path);
        const patch = fn({ id: s.id, ...s.data() });
        if (patch) t.update(ref(path), clean(patch));
        return patch;
      });
    },
    watchDoc(path, cb) { return fs.onSnapshot(ref(path), (s) => cb(snapObj(s)), (e) => console.error(e)); },
    watchCol(col, cb) {
      return fs.onSnapshot(fs.collection(db, col),
        (q) => cb(q.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => console.error(e));
    },
    async list(col) { const q = await fs.getDocs(fs.collection(db, col)); return q.docs.map((d) => ({ id: d.id, ...d.data() })); },
  };
}

export let db = null;
export async function initDb() {
  const forceLocal = new URLSearchParams(location.search).has('demo');
  if (firebaseConfig.apiKey && !forceLocal) {
    try { db = await firebaseBackend(); return db; }
    catch (e) { console.error('Firebase kunde inte starta', e); }
  }
  db = localBackend();
  return db;
}
