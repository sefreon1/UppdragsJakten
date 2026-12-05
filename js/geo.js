// GPS-uppdrag: gå till punkt, varmt/kallt, kompass och triangelrutt.
import { h, toast, sfx } from './ui.js';

const R = 6371000, rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
export function dist(a, b) {
  const dφ = rad(b.lat - a.lat), dλ = rad(b.lng - a.lng);
  const x = Math.sin(dφ / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dλ / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function bearing(a, b) {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
export function dest(p, brg, d) {
  const δ = d / R, θ = rad(brg), φ1 = rad(p.lat), λ1 = rad(p.lng);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return { lat: deg(φ2), lng: deg(λ2) };
}

function makeTargets(chk, p) {
  const b = Math.random() * 360;
  if (chk.variant === 'compass') return { start: p, targets: [dest(p, chk.bearing, chk.dist)], step: 0 };
  if (chk.variant === 'route') {
    const a = dest(p, b, chk.dist), c = dest(a, b + 120, chk.dist);
    return { start: p, targets: [a, c, p], step: 0 };
  }
  return { start: p, targets: [dest(p, b, chk.dist)], step: 0 };
}

// ---- Kompass (enhetens riktning)
let heading = null; let compassOn = false;
function onOrient(e) {
  if (e.webkitCompassHeading != null) heading = e.webkitCompassHeading;
  else if (e.absolute && e.alpha != null) heading = (360 - e.alpha) % 360;
}
async function enableCompass() {
  if (compassOn) return true;
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return false;
    }
  } catch { return false; }
  window.addEventListener('deviceorientationabsolute', onOrient);
  window.addEventListener('deviceorientation', onOrient);
  compassOn = true; return true;
}

let leafletP;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  leafletP = leafletP || new Promise((res, rej) => {
    document.head.append(h('link', { rel: 'stylesheet', href: 'vendor/leaflet/leaflet.css' }));
    const s = h('script', { src: 'vendor/leaflet/leaflet.js' }); s.onload = res; s.onerror = rej; document.head.append(s);
  });
  return leafletP;
}

export function gpsMission(m, ctx) {
  const chk = m.check;
  const status = h('div', { class: 'gps-status' }, '📡 Söker GPS-signal… (tillåt platsåtkomst)');
  const arrow = h('div', { class: 'gps-arrow' }, h('div', { class: 'arrow-shape' }));
  const big = h('div', { class: 'gps-big' }, '…');
  const sub = h('div', { class: 'gps-sub' }, '');
  const therm = h('div', { class: 'therm' }, h('div', { class: 'therm-fill' }));
  const mapBox = h('div', { class: 'gps-map hidden' });
  const box = h('div', { class: 'gps' });
  let map, meM, tgM, lastD = null, lastHot = null, last = null, done = false, timer;

  const btns = h('div', { class: 'row wrap' });
  if (chk.variant !== 'hotcold') btns.append(h('button', { class: 'btn ghost small', onclick: async () => { if (await enableCompass()) toast('Kompass aktiverad 🧭'); else toast('Kompass saknas – använd kartan', 'warn'); } }, '🧭 Aktivera kompass'));
  if (chk.variant === 'goto' || chk.variant === 'route') btns.append(h('button', { class: 'btn ghost small', onclick: () => toggleMap() }, '🗺️ Visa karta'));
  if (chk.variant === 'compass') btns.append(h('button', { class: 'btn big', onclick: () => arrived() }, '🏁 Framme!'));
  const swap = h('button', { class: 'btn link small', onclick: () => { if (confirm('Byta till ett annat uppdrag utan straff?')) ctx.swap(); } }, 'GPS krånglar? Byt uppdrag');

  if (chk.variant === 'hotcold') box.append(therm, big, sub, status);
  else if (chk.variant === 'compass') box.append(h('div', { class: 'compass-rose' }, h('div', { class: 'needle' }), h('span', { class: 'n' }, 'N')), big, sub, status, btns);
  else box.append(arrow, big, sub, status, btns, mapBox);
  box.append(swap);

  async function toggleMap() {
    mapBox.classList.toggle('hidden');
    if (mapBox.classList.contains('hidden') || map) { map && map.invalidateSize(); return; }
    try {
      await loadLeaflet();
      const g = ctx.getCur().gps; if (!g) return;
      map = window.L.map(mapBox, { zoomControl: true, attributionControl: true }).setView([g.start.lat, g.start.lng], 18);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      updateMap();
    } catch { toast('Kartan kunde inte laddas', 'warn'); }
  }
  function updateMap() {
    if (!map || !last) return;
    const g = ctx.getCur().gps; if (!g) return;
    const t = g.targets[g.step || 0];
    const L = window.L;
    if (!meM) meM = L.circleMarker([last.lat, last.lng], { radius: 9, color: '#fff', fillColor: '#3b82f6', fillOpacity: 1, weight: 3 }).addTo(map);
    meM.setLatLng([last.lat, last.lng]);
    if (!tgM) tgM = L.marker([t.lat, t.lng]).addTo(map);
    tgM.setLatLng([t.lat, t.lng]);
  }

  function radius(acc) { return Math.max(12, Math.min(acc || 15, 25)); }
  function arrived() {
    const g = ctx.getCur().gps;
    if (!g || !last) return toast('Väntar på GPS…', 'warn');
    const d = dist(last, g.targets[0]);
    if (d <= Math.max(20, Math.min(last.acc, 30))) { done = true; ctx.correct(); }
    else { toast(`Ni är ${Math.round(d)} m från rätt plats!`, 'warn'); ctx.wrong(); }
  }

  function tick() {
    const g = ctx.getCur()?.gps;
    if (!g || !last || done) return;
    const step = g.step || 0, t = g.targets[step];
    const d = dist(last, t);
    const b = bearing(last, t);
    const rot = heading == null ? b : b - heading;
    arrow.style.transform = `rotate(${rot}deg)`;
    const rose = box.querySelector('.compass-rose');
    if (rose) rose.style.transform = `rotate(${heading == null ? 0 : -heading}deg)`;
    if (chk.variant === 'hotcold') {
      const pct = Math.max(0, Math.min(1, 1 - d / (chk.dist * 1.6)));
      therm.firstChild.style.height = `${pct * 100}%`;
      const word = d > 70 ? '🧊 Iskallt' : d > 45 ? '❄️ Kallt' : d > 28 ? '🌤️ Ljummet' : d > 16 ? '🔥 Varmt!' : '🌋 Kokhett!!';
      big.textContent = word;
      if (lastHot == null) lastHot = d;
      if (Math.abs(d - lastHot) >= 4) { sub.textContent = d < lastHot ? '⬆️ Varmare!' : '⬇️ Kallare…'; sub.className = 'gps-sub ' + (d < lastHot ? 'hot' : 'cold'); lastHot = d; }
    } else if (chk.variant === 'compass') {
      big.textContent = `${chk.dist} m ${chk.dirName}`;
      sub.textContent = heading == null ? 'Tips: aktivera kompassen. Mitt på dagen står solen i söder – norr är åt motsatt håll!' : `Du tittar mot ${Math.round(heading)}°`;
    } else {
      big.textContent = `${Math.round(d)} m`;
      sub.textContent = chk.variant === 'route' ? `Punkt ${step + 1} av 3` + (heading == null ? ' · pilen visar riktning med norr uppåt' : '') : (heading == null ? 'Pilen pekar med norr uppåt – aktivera kompassen!' : 'Följ pilen!');
    }
    updateMap();
    if (chk.variant !== 'compass' && d <= radius(last.acc)) {
      if (step < g.targets.length - 1) { sfx.ok(); toast(`Punkt ${step + 1} klar! ✅`); ctx.gpsStep(step + 1); }
      else { done = true; ctx.correct(); }
    }
    lastD = d;
  }

  let watchId = null;
  if (!navigator.geolocation) status.textContent = '❌ Den här enheten saknar GPS. Byt uppdrag nedan.';
  else {
    watchId = navigator.geolocation.watchPosition((pos) => {
      last = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
      status.textContent = `📡 GPS-noggrannhet: ±${Math.round(last.acc)} m`;
      const cur = ctx.getCur();
      if (cur && !cur.gps) ctx.setGps(makeTargets(chk, { lat: last.lat, lng: last.lng }));
      tick();
    }, (err) => {
      status.textContent = err.code === 1 ? '❌ Platsåtkomst nekad. Tillåt plats i webbläsaren – eller byt uppdrag nedan.' : '⚠️ Ingen GPS-signal ännu…';
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
  }
  timer = setInterval(tick, 500);
  box.destroy = () => { clearInterval(timer); if (watchId != null) navigator.geolocation.clearWatch(watchId); if (map) map.remove(); };
  return box;
}
