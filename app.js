// Vaani — voice-first visit notes for ASHA workers (prototype).
(function () {
  const { t, setLang } = window.I18N;
  const { parseVisit } = window.VaaniParser;
  const { iso } = window.VaaniDate;
  const STORE = 'vaani.v1';
  const $app = document.getElementById('app');

  // ---------- storage ----------
  function seed(prefs = {}) {
    const s = JSON.parse(JSON.stringify(window.VAANI_SEED));
    return { v: 1, lang: 'en', speechLang: 'hi-IN', ...s, ...prefs };
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) { const d = JSON.parse(raw); if (d && d.v === 1) return d; }
    } catch (e) { /* storage unavailable */ }
    return seed();
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) { /* ignore */ } }

  let db = load();
  // bring older saved data up to date with new seed fields (map position, risk flag, phone)
  window.VAANI_SEED.households.forEach((sh) => {
    const h = db.households.find((x) => x.id === sh.id);
    if (h) ['x', 'y', 'highRisk', 'phone'].forEach((k) => { if (h[k] === undefined && sh[k] !== undefined) h[k] = sh[k]; });
    // profile details that only come from the seed (never edited in the app) always follow the latest version
    if (h) ['photo', 'members', 'note', 'noteHi'].forEach((k) => { if (sh[k] !== undefined) h[k] = sh[k]; });
  });
  ['photo', 'phc', 'phcHi'].forEach((k) => { if (db.worker[k] === undefined) db.worker[k] = window.VAANI_SEED.worker[k]; });
  if (!db.peers) db.peers = JSON.parse(JSON.stringify(window.VAANI_SEED.peers));
  if (!db.learned) db.learned = {};
  // photos now sit next to index.html (no img/ folder) so a plain GitHub upload works
  const flat = (x) => (x && typeof x.photo === 'string' ? (x.photo = x.photo.replace(/^img\//, '')) : null);
  db.households.forEach(flat); flat(db.worker); (db.peers || []).forEach(flat);
  setLang(db.lang);

  const freshRec = (presetId = null) => ({
    phase: 'idle', source: null, paused: false, segments: [], interim: '', text: '',
    unclear: false, presetId, draft: null, audioUrl: null, sampleId: null, saved: null, editTranscript: false,
  });
  const ui = { rec: freshRec(), taskFilter: 'pending', hhQuery: '', hhFilter: 'all', sheet: null, editing: null, sms: null };

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (x) => (x == null ? '' : typeof x === 'string' ? x : x.key ? t(x.key, x.params) : x.text || '');
  const todayIso = () => iso(new Date());
  const hh = (id) => db.households.find((h) => h.id === id);
  const hhName = (h) => (h ? (db.lang === 'hi' && h.nameHi ? h.nameHi : h.name) : '');
  const hhAddr = (h) => (h ? (db.lang === 'hi' && h.addressHi ? h.addressHi : h.address) : '');
  const hhNote = (h) => (h ? (db.lang === 'hi' && h.noteHi ? h.noteHi : h.note) : '');
  const { ICON, TAG_TONE } = window.ART;
  const ART = window.ART;
  const typeIcon = (h, sz) => ((h && ICON[h.tag]) ? ICON[h.tag](sz) : ICON.hut(sz));
  const tile = (h, cls = '') => (h && h.photo
    ? `<span class="tile photo ${cls}" aria-hidden="true"><img src="${h.photo}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('nophoto');this.remove()"><i class="type-badge tone-${TAG_TONE[h.tag] || 'ink'}">${typeIcon(h, cls === 'tile-lg' ? 15 : 12)}</i></span>`
    : `<span class="tile ${cls} tone-${(h && TAG_TONE[h.tag]) || 'ink'}" aria-hidden="true">${typeIcon(h, cls === 'tile-lg' ? 28 : 24)}</span>`);
  // stop avatar: the family's photo with the route order (or a tick) on it
  const stopAvatar = (s) => `<span class="stop-ava ${s.done ? 'done' : ''}" aria-hidden="true">${s.h && s.h.photo ? `<img src="${s.h.photo}" alt="" loading="lazy" onerror="this.parentNode.classList.add('nophoto');this.remove()">` : ''}<b>${s.done ? I.check(11) : s.n}</b></span>`;
  const person = (src, cls = '') => `<span class="ava ${cls}" aria-hidden="true"><img src="${src}" alt="" loading="lazy" onerror="this.parentNode.classList.add('nophoto');this.remove()"></span>`;
  const whoLabel = (k) => (k ? `<span class="who">${(ICON[k] || ICON.self)(16)}${t('who.' + k)}</span>` : '');
  const initials = (h) => (h ? h.name.split(' ').map((p) => p[0]).slice(0, 2).join('') : '?');
  function dayDiff(d) {
    if (!d) return null;
    const a = new Date(todayIso() + 'T00:00:00'), b = new Date(d + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function fmtDate(d) {
    if (!d) return '';
    return new Date(d + 'T00:00:00').toLocaleDateString(db.lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function relWhen(d) {
    const n = dayDiff(d);
    if (n === null) return '';
    if (n === 0) return t('when.today');
    if (n === 1) return t('when.tomorrow');
    if (n === -1) return t('when.yesterday');
    return n > 1 ? t('when.inDays', { n }) : t('when.daysAgo', { n: -n });
  }
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }
  const route = () => (location.hash.replace(/^#\/?/, '') || 'today').split('/');
  const go = (path) => { location.hash = '#/' + path; };

  // ---------- icons ----------
  const I = {
    mic: (s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4"/></svg>`,
    wave: (s = 18, c = '#faf9f5') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><rect x="4" y="10" width="2.6" height="4" rx="1.3"/><rect x="8.5" y="7" width="2.6" height="10" rx="1.3"/><rect x="13" y="4.5" width="2.6" height="15" rx="1.3"/><rect x="17.5" y="8.5" width="2.6" height="7" rx="1.3"/></svg>`,
    home: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>`,
    list: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 7 2 2 3-3.5M4 15.5l2 2 3-3.5M12.5 8h7.5M12.5 16.5h7.5"/></svg>`,
    users: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.7 2.5 3 5.2"/></svg>`,
    check: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
    x: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
    chev: `<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    chevR: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>`,
    pencil: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>`,
    pause: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>`,
    play: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5Z"/></svg>`,
    up: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>`,
    search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/></svg>`,
    alert: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>`,
    globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/></svg>`,
    plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    trash: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
  };
  // shadcn/ui icon set (Lucide) for every interface icon. Household-type tiles (pregnancy, jhoola, polio drops,
  // ANM cap, Anganwadi) keep their custom drawings because Lucide has no Indian-context equivalents.
  const lc = (n, sz = 20) => window.LUCIDE.svg(n, sz);
  const ico = (n, sz = 16) => `<span class="info-ico" aria-hidden="true">${lc(n, sz)}</span>`;
  Object.assign(I, {
    mic: (sz = 24) => lc('mic', sz), check: (sz = 18) => lc('check', sz),
    x: lc('x', 20), back: lc('chevron-left', 22), chevR: lc('chevron-right', 18),
    chev: lc('chevron-down', 18).replace('class="lucide', 'class="chev lucide'),
    pencil: lc('pencil', 16), pause: lc('pause', 20), play: lc('play', 20), up: lc('arrow-up', 20), search: lc('search', 18),
    alert: lc('triangle-alert', 20), globe: lc('globe', 16), plus: lc('plus', 18), trash: lc('trash-2', 18), list: lc('list-checks', 22),
  });
  Object.assign(ICON, {
    hut: (sz) => lc('house', sz), huts: (sz) => lc('users', sz), self: (sz) => lc('user', sz), eye: (sz) => lc('eye', sz),
    care: (sz) => lc('hand-heart', sz), calendar: (sz) => lc('calendar-check', sz), phone: (sz) => lc('phone', sz),
    sms: (sz) => lc('message-square', sz), route: (sz) => lc('route', sz), map: (sz) => lc('map', sz), trophy: (sz) => lc('trophy', sz),
    alertTri: (sz) => lc('triangle-alert', sz), clock: (sz) => lc('timer', sz), doctor: (sz) => lc('stethoscope', sz),
    facilitator: (sz) => lc('users', sz), family: (sz) => lc('users', sz),
  });
  const brand = `<div class="brand"><span class="brand-mark">${I.wave(18)}</span>Vaani</div>`;

  // ---------- nav ----------
  function nav(active) {
    const pending = db.tasks.filter((x) => !x.done && x.due && dayDiff(x.due) <= 0).length;
    const item = (id, icon, extra = '') =>
      `<a href="#/${id}" class="${id === 'record' ? 'nav-rec' : ''}" ${active === id ? 'aria-current="page"' : ''}><span class="nav-ico">${icon}</span>${t('nav.' + id)}${extra}</a>`;
    return `<nav class="nav" aria-label="Main">
      ${item('today', ICON.hut(22))}
      ${item('tasks', I.list, pending ? `<span class="nav-count">${pending}</span>` : '')}
      ${item('record', I.mic(22))}
      ${item('households', ICON.huts(22))}
      ${item('wins', ICON.trophy(22))}
    </nav>`;
  }

  // ---------- live street map ----------
  // Real web map tiles with the day's houses as photo pins. The walking route comes from the public OSRM
  // router; if tiles or routing are unavailable (offline), the drawn map stays in place.
  const GEO = { lat: 27.4936, lng: 80.9971 };
  const toLatLng = (x, y) => [GEO.lat + (115 - y) * 0.0000225, GEO.lng + (x - 180) * 0.0000254];
  const routeCache = {};
  let liveMaps = [];
  function pinIcon(s, focus) {
    const html = `<div class="map-pin ${s.done ? 'done' : ''} ${focus ? 'focus' : ''}">${s.h && s.h.photo ? `<img src="${s.h.photo}" alt="" onerror="this.remove()">` : ''}<b>${s.done ? '✓' : s.n}</b></div>`;
    return window.L.divIcon({ className: 'map-pin-wrap', html, iconSize: [44, 52], iconAnchor: [22, 52] });
  }
  function initLiveMaps() {
    liveMaps.forEach((m) => { try { m.remove(); } catch (e) { /* */ } });
    liveMaps = [];
    if (!window.L || !navigator.onLine) return;
    document.querySelectorAll('.live-map').forEach((el) => {
      const mini = el.dataset.mode === 'mini';
      const stops = planStops();
      const holder = document.createElement('div');
      holder.className = 'leaflet-holder';
      el.appendChild(holder);
      const map = window.L.map(holder, { zoomControl: !mini, attributionControl: true, dragging: !mini, scrollWheelZoom: false, doubleClickZoom: !mini, touchZoom: !mini, boxZoom: false, keyboard: !mini, tap: !mini });
      liveMaps.push(map);
      const tiles = window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19, attribution: 'Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors',
      }).addTo(map);
      let loaded = false;
      tiles.on('load', () => { if (!loaded) { loaded = true; el.classList.add('is-live'); } });
      // if the tile server refuses us, quietly keep the drawn map instead
      let tileErrors = 0;
      tiles.on('tileerror', () => { if (++tileErrors > 4 && !loaded) { el.classList.remove('is-live'); try { map.remove(); } catch (e) { /* */ } holder.remove(); } });
      const start = toLatLng(START.x, START.y);
      const pts = [start];
      window.L.marker(start, { icon: window.L.divIcon({ className: 'me-dot-wrap', html: '<div class="me-dot"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false }).addTo(map);
      const poi = (x, y, cls, label) => window.L.marker(toLatLng(x, y), { icon: window.L.divIcon({ className: 'poi-wrap', html: `<div class="poi ${cls}"><i></i><span>${label}</span></div>`, iconSize: [10, 10], iconAnchor: [5, 5] }), interactive: false }).addTo(map);
      poi(326, 168, 'phc', 'Govt PHC'); poi(56, 160, 'awc', 'Anganwadi');
      stops.forEach((s) => {
        const ll = toLatLng(s.x, s.y); if (!s.done) pts.push(ll);
        const m = window.L.marker(ll, { icon: pinIcon(s, el.dataset.focus === s.id), keyboard: false }).addTo(map);
        if (!mini) m.on('click', () => go('plan/' + s.id));
      });
      map.fitBounds(window.L.latLngBounds([start, ...stops.map((s) => toLatLng(s.x, s.y))]), { padding: mini ? [24, 24] : [36, 36] });
      if (mini) map.on('click', () => go('plan'));
      // walking route along real streets
      const key = pts.map((p) => p.map((n) => n.toFixed(5)).join(',')).join(';');
      const draw = (coords) => {
        window.L.polyline(coords, { color: '#2a41b6', weight: 8, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(map);
        window.L.polyline(coords, { color: '#4262ff', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(map);
      };
      if (pts.length < 2) return;
      if (routeCache[key]) { draw(routeCache[key]); return; }
      const lonlat = pts.map((p) => `${p[1]},${p[0]}`).join(';');
      fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${lonlat}?overview=full&geometries=geojson`)
        .then((r) => r.json())
        .then((j) => { const c = j.routes[0].geometry.coordinates.map(([lo, la]) => [la, lo]); routeCache[key] = c; if (liveMaps.includes(map)) draw(c); })
        .catch(() => { routeCache[key] = pts; if (liveMaps.includes(map)) draw(pts); });
    });
  }

  // ---------- shared data helpers ----------
  function stats() {
    const pend = db.tasks.filter((x) => !x.done);
    return {
      due: pend.filter((x) => x.due && dayDiff(x.due) === 0).length,
      overdue: pend.filter((x) => x.due && dayDiff(x.due) < 0).length,
      risk: db.households.filter((h) => h.highRisk).length,
    };
  }
  const visitedTodaySet = () => new Set(db.visits.filter((v) => v.date === todayIso()).map((v) => v.householdId));
  const START = { x: 40, y: 131 };
  // distance along roads; 1 map unit ≈ 5 m
  const meters = (a, b) => Math.max(50, Math.round(ART.roadDistance(a, b) * 5 / 10) * 10);
  function planStops() {
    const visited = visitedTodaySet();
    const ids = [...new Set([...db.plannedToday, ...visited])];
    const all = ids.map(hh).filter((h) => h && h.x != null);
    const done = all.filter((h) => visited.has(h.id));
    let left = all.filter((h) => !visited.has(h.id));
    const order = []; let cur = START;
    while (left.length) {
      left.sort((a, b) => meters(cur, a) - meters(cur, b));
      const nx = left.shift(); order.push({ h: nx, dist: meters(cur, nx) }); cur = nx;
    }
    const stops = order.map((o, i) => ({ id: o.h.id, x: o.h.x, y: o.h.y, n: i + 1, done: false, tone: TAG_TONE[o.h.tag], name: o.h.name.split(' ')[0], dist: o.dist, h: o.h }))
      .concat(done.map((h) => ({ id: h.id, x: h.x, y: h.y, done: true, tone: TAG_TONE[h.tag], name: h.name.split(' ')[0], h })));
    return stops;
  }
  const riskBadge = (h) => (h && h.highRisk ? `<span class="badge risk">${ICON.alertTri(14)} ${t('risk.badge')}</span>` : '');

  // ---------- task row ----------
  function taskRow(task) {
    const h = hh(task.householdId);
    const n = dayDiff(task.due);
    let due = '';
    if (task.done) due = '';
    else if (n === null) due = `<span class="badge">${t('tasks.nodate')}</span>`;
    else if (n < 0) due = `<span class="badge badge-late">${t('when.overdue', { n: -n })}</span>`;
    else if (n === 0) due = `<span class="badge badge-coral">${t('when.today')}</span>`;
    else due = `<span class="badge">${relWhen(task.due)}</span>`;
    const sub = esc(hhName(h)) + (task.who ? `</div><div class="row-sub">${whoLabel(task.who)}` : '');
    return `<div class="list-row ${task.done ? 'is-done' : ''}">
      <button class="check-hit" data-act="toggle-task" data-id="${task.id}" aria-label="${task.done ? 'Mark not done' : 'Mark done'}"><span class="check">${I.check(16)}</span></button>
      <a class="grow" href="#/households/${task.householdId}" style="text-decoration:none">
        <div class="row-title">${esc(L(task.title))}</div>
        <div class="row-sub">${sub}</div>
      </a>
      ${due}
    </div>`;
  }

  // ---------- TODAY ----------
  function viewToday() {
    const w = db.worker;
    const st = stats();
    const stops = planStops();
    const open = stops.filter((s) => !s.done);
    const doneN = stops.length - open.length;
    const due = db.tasks.filter((x) => !x.done && (x.due === null || dayDiff(x.due) <= 1))
      .sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 4);
    const dateLine = new Date().toLocaleDateString(db.lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const first = (db.lang === 'hi' ? w.nameHi : w.name).split(' ')[0];
    const qa = (to, icon, tone, label) => `<a class="qa" href="#/${to}"><span class="tile tone-${tone}">${icon(24)}</span><span class="title-sm">${label}</span><span class="go">${I.chevR}</span></a>`;

    return `<main class="screen">
      <div class="topbar">
        <div class="row" style="gap:10px">${person(w.photo)}
          <div><div class="caption" style="font-weight:400;line-height:1.2">${esc(t('today.hi', { name: first }))}</div><div class="title-sm">${esc(db.lang === 'hi' ? w.villageHi : w.village)}</div></div></div>
        <button class="chip" data-act="toggle-lang" aria-label="${t('lang.ui')}">${I.globe} ${db.lang === 'hi' ? 'English' : 'हिन्दी'}</button>
      </div>
      <section class="hero">
        <div class="hero-text"><span class="hero-sun">${ART.sun()}</span>
          <p class="caption" style="margin:0 0 6px">${esc(dateLine)}</p>
          <h1 class="display-lg">${esc(t('today.greet', { name: first }))}</h1>
        </div>
        ${ART.heroToday()}
      </section>

      <section style="margin-top:24px">
        <h2 class="display-sm" style="margin-bottom:12px">${t('today.glimpse')}</h2>
        <div class="stats">
          <button class="stat blue" data-act="stat-go" data-v="due">${ico('calendar-clock', 18)}<b>${st.due}</b><span>${t('stat.due')}</span></button>
          <button class="stat coral" data-act="stat-go" data-v="overdue">${ico('clock-alert', 18)}<b>${st.overdue}</b><span>${t('stat.overdue')}</span></button>
          <button class="stat pink" data-act="stat-go" data-v="risk">${ico('heart-pulse', 18)}<b>${st.risk}</b><span>${t('stat.risk')}</span></button>
        </div>
      </section>


      <section class="section">
        <h2 class="display-sm" style="margin-bottom:12px">${t('today.quick')}</h2>
        <div class="qa-grid">
          ${qa('plan', ICON.map, 'teal', t('qa.plan'))}
          ${qa('households/remind', ICON.sms, 'coral', t('qa.remind'))}
          ${qa('households', ICON.huts, 'ink', t('nav.households'))}
          ${qa('wins', ICON.trophy, 'amber', t('qa.wins'))}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="display-sm">${t('today.visits')}</h2><span class="caption">${t('today.progress', { done: doneN, total: stops.length })}</span></div>
        <div class="plan-card">
          <div class="map live-map" data-mode="mini" role="link" tabindex="0" aria-label="${t('plan.title')}">${ART.villageMap(stops)}</div>
          ${stops.map((s) => `<div class="list-row">
              ${stopAvatar(s)}
              <a href="#/households/${s.id}" class="grow" style="text-decoration:none">
                <span class="row-title" style="display:block">${esc(hhName(s.h))}</span>
                <span class="row-sub" style="display:block">${esc(hhNote(s.h))}${s.dist && !s.done ? ' · ' + t('plan.approx', { m: s.dist }) : ''}</span>
              </a>
              ${s.done ? `<span class="badge badge-done">${t('status.done')}</span>`
                : `<button class="icon-btn" data-act="go" data-to="record/${s.id}" aria-label="${t('hh.recordFor')}: ${esc(s.h.name)}">${I.mic(20)}</button>`}
            </div>`).join('')}
          <div class="body"><a class="btn btn-primary btn-block" href="#/plan">${ICON.route(20)} ${t('plan.start')}</a></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="display-sm">${t('today.followups')}</h2><a class="link" href="#/tasks">${t('today.seeAll')}</a></div>
        ${due.length ? `<div class="list">${due.map(taskRow).join('')}</div>` : `<div class="card empty-art">${ART.diya()}<span>${t('today.noFollowups')}</span></div>`}
      </section>

      <div class="rangoli-rule" aria-hidden="true"></div>
      <p class="footnote with-ico" style="margin-top:16px">${ico('info', 14)}<span>${t('foot.proto')}<br><button data-act="reset">${t('foot.reset')}</button></span></p>
    </main>${nav('today')}`;
  }

  // ---------- PLAN ----------
  function viewPlan(focus) {
    const stops = planStops();
    const open = stops.filter((s) => !s.done);
    const next = (focus && stops.find((s) => s.id === focus)) || open[0];
    return `<main class="screen">
      <div class="topbar"><a class="icon-btn" href="#/today" aria-label="Back">${I.back}</a>
        <div class="grow" style="text-align:center"><div class="title-md">${t('plan.title')}</div><div class="caption">${t('plan.sub', { n: open.length })}</div></div><span style="width:44px"></span></div>
      <div class="map-full live-map" data-mode="full" data-focus="${next ? next.id : ''}">${ART.villageMap(stops, { labels: true, focus: next && next.id })}</div>
      ${next ? `<div class="next-card">
        <div class="eyebrow with-ico">${ico('navigation', 14)}${next.done ? t('status.done') : t('plan.next')}</div>
        <div class="row" style="margin-top:10px">${tile(next.h)}
          <div class="grow"><div class="title-md">${esc(hhName(next.h))}</div><div class="caption">${esc(hhAddr(next.h))}${next.dist && !next.done ? ' · ' + t('plan.approx', { m: next.dist }) : ''}</div></div></div>
        <div class="rec-controls" style="grid-template-columns:auto 1fr">
          <button class="btn btn-dark btn-center" data-act="call" aria-label="${t('act.call')}">${ICON.phone(20)}</button>
          <button class="btn btn-primary" data-act="go" data-to="record/${next.id}">${I.mic(18)} ${t('hh.recordFor')}</button>
        </div>
      </div>` : `<div class="card empty-art" style="margin-top:16px">${ART.diya()}<span class="title-sm">${t('plan.allDone')}</span></div>`}
      <div class="list" style="margin-top:20px">
        ${stops.map((s) => `<a class="list-row" href="#/plan/${s.id}" style="text-decoration:none">
          ${stopAvatar(s)}
          <span class="grow"><span class="row-title" style="display:block">${esc(hhName(s.h))}</span><span class="row-sub" style="display:block">${esc(hhNote(s.h))}</span></span>
          ${riskBadge(s.h)}${s.done ? `<span class="badge badge-done">${t('status.done')}</span>` : `<span class="caption">${s.dist} m</span>`}
        </a>`).join('')}
      </div>
      <p class="footnote with-ico">${ico('info', 14)}<span>${t('plan.note')}</span></p>
    </main>${nav('today')}`;
  }

  // ---------- WINS ----------
  function viewWins() {
    const w = db.worker;
    const visits = db.visits.length;
    const closed = db.tasks.filter((x) => x.done).length;
    const st = stats();
    const ontime = closed + st.overdue ? Math.round((closed / (closed + st.overdue)) * 100) : 100;
    const wards = [...new Set(db.households.map((h) => (h.address || '').split(',')[1]).filter(Boolean).map((s) => s.trim()))];
    const hasDeva = db.visits.some((v) => /[ऀ-ॿ]/.test(v.transcript || ''));
    const hasLatin = db.visits.some((v) => /[a-z]{3}/i.test(v.transcript || ''));
    const stops = planStops();
    const badges = [
      ['b1', '#2f6bed', '1', visits >= 1], ['b2', '#22b39a', '5', closed >= 5], ['b3', '#ee6fa0', 'अA', hasDeva && hasLatin],
      ['b4', '#f5a524', '✓', stops.length && stops.every((s) => s.done)], ['b5', '#7c6cf2', '10', visits >= 10], ['b6', '#f2785c', '0', st.overdue === 0],
    ];
    const first = (db.lang === 'hi' ? w.nameHi : w.name).split(' ')[0];
    return `<main class="screen">
      <div class="topbar">${brand}</div>
      <section class="wins-hero">
        ${ART.winsScene()}
      </section>
      <h1 class="display-lg" style="margin-top:18px">${esc(t('wins.congrats', { name: first }))}</h1>
      <p class="muted" style="margin:6px 0 0">${t('wins.sub')}</p>
      <div class="stats" style="margin-top:18px">
        <div class="stat blue">${ico('audio-lines', 18)}<b>${visits}</b><span>${t('wins.visits')}</span></div>
        <div class="stat teal">${ico('circle-check', 18)}<b>${closed}</b><span>${t('wins.closed')}</span></div>
        <div class="stat violet">${ico('timer', 18)}<b>~${visits * 4}</b><span>${t('wins.saved')}</span></div>
      </div>
      <section class="card-outline" style="margin-top:12px">
        <div class="row" style="justify-content:space-between"><span class="title-sm with-ico">${ico('calendar-check')}${t('wins.ontime')}</span><span class="title-md" style="color:var(--accent-teal)">${ontime}%</span></div>
        <div class="meter" style="margin-top:10px"><span style="width:${ontime}%"></span></div>
        <div class="row" style="margin-top:16px;flex-wrap:wrap;gap:8px"><span class="caption with-ico">${ico('map-pin', 14)}${t('wins.villages')}:</span>${wards.map((x) => `<span class="badge" style="background:#e3ecff;color:var(--primary)">${esc(x)}</span>`).join('')}</div>
      </section>
      <section class="section">
        <h2 class="display-sm" style="margin-bottom:12px">${t('wins.badges')}</h2>
        <div class="badges">${badges.map(([k, c, g, on]) => `<div class="badge-card ${on ? '' : 'locked'}">${ART.medal(c, g)}${t('wins.' + k)}</div>`).join('')}</div>
      </section>
      ${pointsSection()}
      ${learnSection()}
      ${leaderboardSection()}
    </main>${nav('wins')}`;
  }

  // ---------- brownie points, learning, PHC leaderboard ----------
  const LESSONS = [
    { id: 'speak', icon: 'audio-lines', min: 2, pts: 20 },
    { id: 'followup', icon: 'calendar-check', min: 2, pts: 20 },
    { id: 'numbers', icon: 'scan-eye', min: 3, pts: 25 },
    { id: 'mix', icon: 'languages', min: 1, pts: 15 },
    { id: 'soon', icon: 'timer', min: 1, pts: 20 },
    { id: 'remind', icon: 'message-square', min: 2, pts: 20 },
  ];
  const LEVELS = [0, 150, 300, 500, 800];
  function myPoints() {
    const learnPts = LESSONS.filter((l) => db.learned[l.id]).reduce((a, l) => a + l.pts, 0);
    return db.visits.length * 10 + db.tasks.filter((x) => x.done).length * 5 + learnPts;
  }
  function pointsSection() {
    const pts = myPoints();
    let lvl = 0; LEVELS.forEach((v, i) => { if (pts >= v) lvl = i; });
    const next = LEVELS[lvl + 1];
    const pct = next ? Math.round(((pts - LEVELS[lvl]) / (next - LEVELS[lvl])) * 100) : 100;
    return `<section class="section">
      <div class="points-card">
        <div class="row" style="justify-content:space-between;align-items:flex-start">
          <div><div class="eyebrow with-ico">${ico('award')}${t('pts.title')}</div><div class="points-num">${pts}</div></div>
          <span class="badge level-badge">${t('pts.level', { n: lvl + 1, name: t('lvl.' + lvl) })}</span>
        </div>
        <div class="meter" style="margin-top:12px"><span style="width:${pct}%"></span></div>
        <p class="caption" style="margin-top:8px">${next ? t('pts.toNext', { n: next - pts, name: t('lvl.' + (lvl + 1)) }) : t('pts.max')}</p>
        <div class="pts-how">${t('pts.how')}</div>
      </div>
    </section>`;
  }
  function learnSection() {
    const done = LESSONS.filter((l) => db.learned[l.id]).length;
    return `<section class="section">
      <div class="section-head"><h2 class="display-sm title-with-info">${t('learn.title')}<button class="info-btn" data-act="info" data-v="learn" aria-label="${t('info.more')}">${lc('info', 18)}</button></h2><span class="caption">${t('learn.progress', { done, total: LESSONS.length })}</span></div>
      <div class="list">
        ${LESSONS.map((l) => `<button class="list-row learn-row ${db.learned[l.id] ? 'is-learned' : ''}" data-act="lesson" data-v="${l.id}">
          <span class="tile learn-tile">${lc(l.icon, 20)}</span>
          <span class="grow"><span class="row-title" style="display:block">${t('learn.' + l.id + '.t')}</span>
          <span class="row-sub with-ico">${ico('timer', 12)}${t('learn.min', { n: l.min })}</span></span>
          ${db.learned[l.id] ? `<span class="badge badge-done">${I.check(12)} +${l.pts}</span>` : `<span class="badge pts-chip">+${l.pts}</span>`}
        </button>`).join('')}
      </div>
    </section>`;
  }
  function lessonSheet() {
    const l = LESSONS.find((x) => x.id === ui.lessonId);
    const learned = db.learned[l.id];
    return `<div class="lesson-head"><span class="tile learn-tile">${lc(l.icon, 22)}</span><span class="badge pts-chip">+${l.pts} ${t('pts.short')}</span></div>
      <h2 class="display-sm" style="margin-top:12px">${t('learn.' + l.id + '.t')}</h2>
      <p class="muted" style="margin-top:6px">${t('learn.' + l.id + '.d')}</p>
      <ol class="lesson-steps">${[1, 2, 3].map((i) => `<li>${t('learn.' + l.id + '.' + i)}</li>`).join('')}</ol>
      ${learned ? `<div class="badge badge-done" style="margin-top:16px">${I.check(12)} ${t('learn.done')}</div>`
        : `<button class="btn btn-primary btn-block" style="margin-top:20px" data-act="lesson-done" data-v="${l.id}">${I.check(18)} ${t('learn.markDone', { n: l.pts })}</button>`}`;
  }
  function leaderboardSection() {
    const w = db.worker;
    const me = { id: 'me', name: w.name, nameHi: w.nameHi, village: w.village.split(' · ')[0] + ' ' + (w.village.split(' · ')[1] || ''), photo: w.photo, points: myPoints(), me: true };
    const rows = [...db.peers, me].sort((a, b) => b.points - a.points);
    const medal = ['🥇', '🥈', '🥉'];
    return `<section class="section">
      <div class="section-head"><h2 class="display-sm title-with-info">${t('lb.title')}<button class="info-btn" data-act="info" data-v="lb" aria-label="${t('info.more')}">${lc('info', 18)}</button></h2><span class="caption">${t('lb.month')}</span></div>
      <p class="muted body-sm with-ico" style="margin:-4px 0 12px">${ico('house', 14)}${esc(db.lang === 'hi' ? w.phcHi : w.phc)} · ${t('lb.count', { n: rows.length })}</p>
      <div class="list">
        ${rows.map((r, i) => `<div class="list-row lb-row ${r.me ? 'is-me' : ''}">
          <span class="lb-rank">${i < 3 ? medal[i] : i + 1}</span>
          ${person(r.photo)}
          <span class="grow"><span class="row-title" style="display:block">${esc(db.lang === 'hi' && r.nameHi ? r.nameHi : r.name)}${r.me ? ` <span class="badge you-badge">${t('lb.you')}</span>` : ''}</span>
          <span class="row-sub">${esc(r.village)}</span></span>
          <span class="lb-pts">${r.points}<small>${t('pts.short')}</small></span>
        </div>`).join('')}
      </div>
    </section>`;
  }

  // ---------- TASKS ----------
  function viewTasks() {
    const pending = ui.taskFilter === 'pending';
    const list = db.tasks.filter((x) => x.done !== pending);
    let body = '';
    if (!list.length) body = `<div class="card empty-art" style="margin-top:20px">${ART.diya()}<span class="title-sm">${pending ? t('tasks.empty') : t('tasks.emptyDone')}</span></div>`;
    else if (!pending) body = `<div class="list" style="margin-top:20px">${list.map(taskRow).join('')}</div>`;
    else {
      const groups = { overdue: [], today: [], tomorrow: [], later: [], nodate: [] };
      list.forEach((x) => {
        const n = dayDiff(x.due);
        if (n === null) groups.nodate.push(x); else if (n < 0) groups.overdue.push(x); else if (n === 0) groups.today.push(x); else if (n === 1) groups.tomorrow.push(x); else groups.later.push(x);
      });
      body = Object.entries(groups).filter(([, v]) => v.length).map(([k, v]) =>
        `<h3 class="eyebrow group-label with-ico">${ico({ overdue: 'clock-alert', today: 'calendar-check', tomorrow: 'calendar-clock', later: 'calendar-range', nodate: 'calendar-x' }[k])}${t('tasks.' + k)} · ${v.length}</h3><div class="list">${v.sort((a, b) => (a.due || '').localeCompare(b.due || '')).map(taskRow).join('')}</div>`).join('');
    }
    return `<main class="screen">
      <div class="topbar">${brand}</div>
      <h1 class="display-lg" style="margin-bottom:20px">${t('tasks.title')}</h1>
      <div class="seg" role="group">
        <button data-act="task-filter" data-v="pending" aria-pressed="${pending}">${t('tasks.pending')} · ${db.tasks.filter((x) => !x.done).length}</button>
        <button data-act="task-filter" data-v="done" aria-pressed="${!pending}">${t('tasks.done')}</button>
      </div>
      ${body}
    </main>${nav('tasks')}`;
  }

  // ---------- HOUSEHOLDS ----------
  function lastVisit(id) { return db.visits.filter((v) => v.householdId === id).sort((a, b) => b.date.localeCompare(a.date))[0]; }
  const FILTERS = ['all', 'due', 'overdue', 'risk', 'anc', 'newborn', 'immunisation'];
  function matchFilter(h, f) {
    const pend = db.tasks.filter((x) => x.householdId === h.id && !x.done);
    if (f === 'due') return pend.some((x) => x.due && dayDiff(x.due) === 0);
    if (f === 'overdue') return pend.some((x) => x.due && dayDiff(x.due) < 0);
    if (f === 'risk') return !!h.highRisk;
    if (f === 'remind') return pend.length > 0;
    if (f === 'anc' || f === 'newborn' || f === 'immunisation') return h.tag === f;
    return true;
  }
  function viewHouseholds() {
    const q = ui.hhQuery.trim().toLowerCase();
    const f = ui.hhFilter || 'all';
    const list = db.households.filter((h) => (!q || [h.name, h.nameHi, h.address, h.addressHi, h.members].join(' ').toLowerCase().includes(q)) && matchFilter(h, f));
    const flabel = (k) => (k.startsWith('filter') ? t(k) : t(k));
    const fname = { all: 'filter.all', due: 'filter.due', overdue: 'filter.overdue', risk: 'filter.risk', anc: 'type.anc', newborn: 'type.newborn', immunisation: 'type.immunisation' };
    return `<main class="screen">
      <div class="topbar">${brand}</div>
      <h1 class="display-lg" style="margin-bottom:16px">${f === 'remind' ? t('qa.remind') : t('hh.title')}</h1>
      <div class="search">${I.search}<input class="input" id="hh-search" type="search" placeholder="${t('hh.search')}" value="${esc(ui.hhQuery)}" autocomplete="off"></div>
      <div class="filters" role="group">${FILTERS.map((k) => `<button class="chip" data-act="hh-filter" data-v="${k}" aria-pressed="${f === k}">${flabel(fname[k]).replace(/ (visit|विज़िट|follow-up|फॉलो-अप)$/i, '')}</button>`).join('')}</div>
      <div class="list" style="margin-top:14px" id="hh-list">
        ${list.map((h) => {
          const lv = lastVisit(h.id);
          const open = db.tasks.filter((x) => x.householdId === h.id && !x.done).length;
          return `<div class="list-row">
            <a href="#/households/${h.id}" class="row grow" style="text-decoration:none;gap:14px">
            ${tile(h)}
            <span class="grow"><span class="row-title" style="display:block">${esc(hhName(h))} ${h.highRisk ? `<span style="color:#c23b30;vertical-align:-2px;display:inline-block">${ICON.alertTri(15)}</span>` : ''}</span>
            <span class="row-sub" style="display:block">${esc(hhNote(h) || hhAddr(h))} · ${lv ? t('hh.lastVisit', { when: relWhen(lv.date).toLowerCase() }) : t('hh.never')}</span></span></a>
            ${f === 'remind' || open ? `<button class="icon-btn" data-act="sms-open" data-v="${h.id}" aria-label="${t('act.sms')}" style="color:var(--primary)">${ICON.sms(20)}</button>` : `<span class="muted">${I.chevR}</span>`}
          </div>`;
        }).join('') || `<div class="empty">—</div>`}
      </div>
    </main>${nav('households')}`;
  }

  function visitCard(v) {
    const row = (label, items, icon) => items && items.length ? `<dt class="with-ico">${ico(icon, 14)}${label}</dt><dd>${items.map((x) => esc(L(x))).join('<br>')}</dd>` : '';
    const fu = db.tasks.filter((x) => x.createdFrom === v.id);
    return `<article class="visit">
      <div class="row" style="justify-content:space-between"><span class="title-sm with-ico">${ico('clipboard-list')}${esc(L(v.type))}</span><span class="caption">${fmtDate(v.date)}</span></div>
      <dl>
        ${row(t('rev.obs'), v.observations, 'eye')}
        ${row(t('rev.action'), v.actions, 'hand-heart')}
        ${row(t('rev.followup'), fu.map((x) => x.title), 'calendar-check')}
      </dl>
      ${v.transcript ? `<details class="transcript" style="margin-top:12px"><summary><span class="caption" style="color:var(--ink)">${t('hh.heard')}</span>${I.chev}</summary><div class="transcript-body">“${esc(v.transcript)}”</div></details>` : ''}
    </article>`;
  }

  function viewHousehold(id) {
    const h = hh(id);
    if (!h) return viewHouseholds();
    const visits = db.visits.filter((v) => v.householdId === id).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const open = db.tasks.filter((x) => x.householdId === id && !x.done);
    return `<main class="screen">
      <div class="topbar"><a class="icon-btn" href="#/households" aria-label="Back">${I.back}</a>
        <div class="grow topbar-title"><div class="title-md">${t('hdr.household')}</div></div><span style="width:44px"></span></div>
      <div class="scene-card">${ART.householdScene(((h.address || '').match(/\d+/) || [''])[0])}</div>
      <div class="profile-head">
        ${tile(h, 'tile-lg')}
        <div class="grow" style="padding-top:48px"><h1 class="display-md">${esc(hhName(h))}</h1><div class="caption with-ico" style="margin-top:4px">${ico('map-pin', 14)}${esc(hhAddr(h))}</div></div>
      </div>
      <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px">
        ${riskBadge(h)}
        ${hhNote(h) ? `<span class="badge">${esc(hhNote(h))}</span>` : ''}
        ${h.members ? `<span class="caption with-ico">${ico('users', 14)}${esc(h.members)}</span>` : ''}
      </div>
      <div class="actions-row">
        <button class="act" data-act="call"><span class="tile tone-teal">${ICON.phone(20)}</span>${t('act.call')}</button>
        <button class="act" data-act="sms-open" data-v="${h.id}"><span class="tile tone-coral">${ICON.sms(20)}</span>${t('act.sms')}</button>
        <a class="act" href="#/plan/${h.id}"><span class="tile tone-ink">${ICON.route(20)}</span>${t('act.directions')}</a>
      </div>
      <button class="btn btn-primary btn-block" style="margin-top:16px" data-act="go" data-to="record/${h.id}">${I.mic(20)} ${t('hh.recordFor')}</button>

      ${open.length ? `<section class="section"><h2 class="display-sm" style="margin-bottom:12px">${t('hh.openTasks')}</h2><div class="list">${open.map(taskRow).join('')}</div></section>` : ''}

      <section class="section">
        <h2 class="display-sm" style="margin-bottom:12px">${t('hh.history')}</h2>
        ${visits.length ? visits.map(visitCard).join('') : `<div class="card empty-art">${ART.emptyHistory()}<span>${t('hh.noHistory')}</span></div>`}
      </section>
    </main>${nav('households')}`;
  }

  // ---------- SMS reminder ----------
  const SMS_LANGS = [['en', 'English', 'en-IN'], ['hi', 'हिन्दी', 'hi-IN'], ['kn', 'ಕನ್ನಡ', 'kn-IN'], ['ta', 'தமிழ்', 'ta-IN'], ['bn', 'বাংলা', 'bn-IN']];
  function inLang(x, lang) { setLang(lang); const r = L(x); setLang(db.lang); return r; }
  function smsText(h, lang) {
    const task = db.tasks.filter((x) => x.householdId === h.id && !x.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))[0];
    const loc = (SMS_LANGS.find((l) => l[0] === lang) || SMS_LANGS[0])[2];
    const d = task && task.due ? new Date(task.due + 'T00:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'long' }) : '';
    const wn = lang === 'hi' ? db.worker.nameHi.split(' ')[0] : db.worker.name.split(' ')[0];
    const n = lang === 'hi' ? (h.nameHi || h.name).split(' ')[0] : h.name.split(' ')[0];
    const what = (l) => (task ? inLang(task.title, l) : inLang({ key: 'sms.task' }, l));
    switch (lang) {
      case 'hi': return `नमस्ते ${n} जी, मैं आशा ${wn} हूँ। याद दिला रही हूँ: ${d ? d + ' को ' : ''}${what('hi')}। कोई सवाल हो तो मुझे फ़ोन करें।`;
      case 'kn': return `ನಮಸ್ಕಾರ ${n}, ನಾನು ಆಶಾ ${wn}. ನೆನಪಿಸುತ್ತಿದ್ದೇನೆ: ${d ? d + ' ರಂದು ' : ''}ನಿಮ್ಮ ಮುಂದಿನ ಆರೋಗ್ಯ ಭೇಟಿ ಇದೆ. ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ನನಗೆ ಕರೆ ಮಾಡಿ.`;
      case 'ta': return `வணக்கம் ${n}, நான் ஆஷா ${wn}. நினைவூட்டல்: ${d ? d + ' அன்று ' : ''}உங்கள் அடுத்த சுகாதார சந்திப்பு உள்ளது. கேள்விகள் இருந்தால் என்னை அழைக்கவும்.`;
      case 'bn': return `নমস্কার ${n}, আমি আশা ${wn}। মনে করিয়ে দিচ্ছি: ${d ? d + ' তারিখে ' : ''}আপনার পরবর্তী স্বাস্থ্য পরিদর্শন আছে। কোনো প্রশ্ন থাকলে আমাকে ফোন করুন।`;
      default: return `Namaste ${n}, this is ASHA ${wn}. Reminder: ${what('en')}${d ? ' on ' + d : ''}. Please call me if you have any questions.`;
    }
  }
  function smsSheet() {
    const h = hh(ui.sms.hid);
    if (ui.sms.sent) {
      return `<div class="sms-done" role="status">
        <svg class="done-tick" viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
          <circle class="done-circle" cx="40" cy="40" r="34" fill="none" stroke="#24a148" stroke-width="5"/>
          <path class="done-check" d="M25 41 l10 10 l20 -22" fill="none" stroke="#24a148" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <h2 class="display-sm">${t('sms.doneTitle')}</h2>
        <p class="muted" style="font-size:14px;margin-top:8px">${t('sms.doneBody', { name: esc(hhName(h)) })}</p>
        <button class="btn btn-primary btn-block" style="margin-top:24px" data-act="sheet-close-btn">${I.check(18)} ${t('sms.done')}</button>
      </div>`;
    }
    const msg = smsText(h, ui.sms.lang);
    return `<h2 class="display-sm">${t('sms.title')}</h2>
      <div class="row" style="margin-top:14px">${tile(h)}<div class="grow"><div class="title-sm">${esc(hhName(h))}</div><div class="caption">${esc(h.phone || '')}</div></div></div>
      <label class="label with-ico">${ico('languages')}${t('sms.lang')}</label>
      <div class="filters" style="margin-top:0">${SMS_LANGS.map(([k, n]) => `<button class="chip" data-act="sms-lang" data-v="${k}" aria-pressed="${ui.sms.lang === k}">${n}</button>`).join('')}</div>
      <label class="label with-ico">${ico('message-square')}${t('sms.preview')}</label>
      <div class="sms-preview" lang="${ui.sms.lang}">${esc(msg)}</div>
      <button class="btn btn-primary btn-block" style="margin-top:16px" data-act="sms-send">${ICON.sms(20)} ${t('sms.send')}</button>
      <p class="caption" style="font-weight:400;margin:10px 2px 0">${t('sms.note')} ${['kn', 'ta', 'bn'].includes(ui.sms.lang) ? t('sms.check') : ''}</p>`;
  }

  // ---------- RECORD ----------
  const SAMPLES = {
    rani: { lang: 'en-IN', segments: [
      { text: 'I visited Rani today.' },
      { text: 'She missed her last checkup, so I explained that she should visit the health centre.' },
      { text: 'I also need to speak to the ANM tomorrow about her appointment.' },
    ] },
    meena: { lang: 'hi-IN', segments: [
      { text: 'Aaj Meena ke ghar gayi thi.' },
      { text: 'Rohan ka MR vaccine miss ho gaya hai.' },
      { text: 'Maine unko VHND ke baare mein samjhaya.' },
      { text: 'Thursday ko Rohan ko teeka lagwane le jaana hai, Anganwadi didi ko bhi bolna hai.' },
    ] },
    sunita: { lang: 'hi-IN', segments: [
      { text: 'आज मैं सुनिता के घर गई थी।' },
      { text: 'बच्चे का वज़न 3.2 किलो है और वह ठीक से दूध पी रहा है।' },
      { text: 'मैंने माँ को स्तनपान के बारे में फिर से समझाया।' },
      { text: 'कल ANM दीदी से टीके के बारे में बात करनी है।' },
    ] },
    noisy: { lang: 'en-IN', segments: [
      { text: 'I visited Lakshmi Bai today.' },
      { text: 'Her BP was 150 by 95.' },
      { text: 'I told her to go to the PHC for a check.' },
      { text: 'Also I need to … the …', conf: 0.31 },
    ], repeat: [{ text: 'I need to check her referral slip on Friday.' }] },
  };

  const rec = () => ui.rec;
  const endStop = (txt) => (/[.!?।]$/.test(txt) ? txt : txt + (/[\u0900-\u097F]/.test(txt) ? '।' : '.'));
  const transcriptText = () => (rec().source === 'keyboard' || rec().source === 'typed' ? rec().text : rec().segments.map((s) => endStop(s.text.trim())).join(' ')).trim();

  function recTop() {
    const r = rec();
    return `<div class="rec-top">
      <button class="icon-btn" data-act="rec-close" aria-label="Close">${I.x}</button>
      <div class="seg lang-toggle" role="group" aria-label="${t('lang.title')}">
        <button data-act="set-speech" data-v="hi-IN" aria-pressed="${db.speechLang === 'hi-IN'}" lang="hi">हिन्दी</button>
        <button data-act="set-speech" data-v="en-IN" aria-pressed="${db.speechLang === 'en-IN'}" lang="en">English</button>
      </div>
    </div>`;
  }

  // Words appear one by one as they are recognised; only newly added words animate in.
  function segmentsHtml() {
    const r = rec();
    const words = [];
    r.segments.forEach((seg) => seg.text.split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, unclear: seg.conf != null && seg.conf < 0.5 })));
    const finals = words.length;
    (r.interim || '').split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, interim: true }));
    const shown = r.shown || 0;
    r.shown = words.length;
    return words.map((x, i) => `<span class="word${i >= shown ? ' pop' : ''}${x.interim ? ' interim' : ''}${x.unclear ? ' unclear' : ''}">${esc(x.w)}</span>`).join(' ')
      + (finals || words.length ? '' : `<span class="interim">${t('rec.speakNow')}</span>`);
  }

  function orb(live, paused) {
    return `<div class="orb-wrap ${live ? 'is-live' : ''} ${paused ? 'is-paused' : ''}" id="orb">
      ${live ? '' : '<span class="glyphs" aria-hidden="true"><span>अ</span><span>A</span><span>த</span><span>ক</span></span>'}
      <span class="orb-ring"></span><span class="orb-ring r2"></span>
      <button class="orb" data-act="${live ? (rec().source === 'keyboard' ? 'focus-keyboard' : 'toggle-pause') : 'start'}" aria-label="${t('rec.start')}">${I.mic(44)}</button>
    </div>`;
  }

  function viewRecord(presetId) {
    const r = rec();
    if (r.phase === 'idle' && presetId && r.presetId !== presetId) r.presetId = presetId;
    if (r.phase === 'review') return viewReview();
    if (r.phase === 'saved') return viewSaved();
    const preset = r.presetId ? hh(r.presetId) : null;

    if (r.phase === 'processing') {
      return `<main class="rec">${recTop()}<div class="rec-center">${orb(true)}<h1 class="display-sm">${t('rec.thinking')}</h1><div class="thinking"><span></span><span></span><span></span></div></div></main>`;
    }

    if (r.phase === 'listening' && r.source === 'keyboard') {
      return `<main class="rec">${recTop()}
        <div class="rec-center" style="justify-content:flex-start;padding-top:16px">
          ${orb(true)}
          ${preset ? `<span class="badge" style="margin-bottom:10px">${t('rec.for', { name: esc(hhName(preset)) })}</span>` : ''}
          <div class="hint" style="width:100%">${I.mic(18)}<span>${t('rec.kbHint')}</span></div>
          <textarea id="dictation-input" class="transcript-live textarea" style="min-height:180px;margin-top:14px;font-size:18px" placeholder="${t('rec.kbWaiting')}" lang="${db.speechLang === 'hi-IN' ? 'hi' : 'en'}">${esc(r.text)}</textarea>
        </div>
        <div class="rec-controls">
          <button class="btn btn-secondary" data-act="rec-cancel">${I.back} ${db.lang === 'hi' ? 'वापस' : 'Back'}</button>
          <button class="btn btn-primary" data-act="rec-done">${I.check(18)} ${t('rec.done')}</button>
        </div>
      </main>`;
    }

    if (r.phase === 'listening') {
      return `<main class="rec">${recTop()}
        <div class="rec-center" style="justify-content:flex-start;padding-top:24px">
          ${orb(true, r.paused)}
          ${preset ? `<span class="badge" style="margin-bottom:10px">${t('rec.for', { name: esc(hhName(preset)) })}</span>` : ''}
          <p class="title-md" style="margin:0">${r.paused ? t('rec.paused') : t('rec.listening')}</p>
          <p class="caption" style="margin:4px 0 0">${t('rec.pauseOk')}</p>
          <div class="transcript-live" id="live">${segmentsHtml()}</div>
          ${r.noSpeech && !r.unclear ? `<div class="banner" role="status" style="margin-top:16px;width:100%">${I.mic(18)}<div><div class="title-sm">${t('rec.noSpeech')}</div><div>${t('rec.noSpeechBody')}</div>
            <div class="banner-actions"><button class="btn btn-primary btn-sm" data-act="mic-retry">${I.mic(16)} ${t('rec.retry')}</button><button class="btn btn-secondary btn-sm" data-act="to-keyboard">${t('rec.typeInstead')}</button></div></div></div>` : ''}
          ${r.unclear ? unclearBanner() : ''}
        </div>
        <div class="rec-controls">
          <button class="btn btn-secondary" data-act="toggle-pause">${r.paused ? I.play : I.pause} ${r.paused ? t('rec.resume') : t('rec.pause')}</button>
          <button class="btn btn-primary" data-act="rec-done">${I.check(18)} ${t('rec.done')}</button>
        </div>
      </main>`;
    }

    // idle
    return `<main class="rec">${recTop()}
      <div class="rec-center">
        ${orb(false)}
        ${preset ? `<span class="badge" style="margin-bottom:12px">${t('rec.for', { name: esc(hhName(preset)) })}</span>` : ''}
        <h1 class="display-md">${t('rec.title')}</h1>
        <p class="rec-sub">${t('rec.sub')}</p>
        <button class="pill-cta" data-act="start">${I.mic(18)} ${t('rec.start')}</button>
      </div>
      <p class="eyebrow" style="margin:0 0 6px 2px">${t('rec.samples')}</p>
      <div class="samples">${Object.keys(SAMPLES).filter((k) => SAMPLES[k].lang === db.speechLang).map((k) => `<button class="chip" data-act="sample" data-v="${k}">${t('sample.' + k)}</button>`).join('')}</div>
      <div class="composer" style="margin-top:8px">
        <textarea id="composer" rows="1" placeholder="${t('rec.composer')}" aria-label="${t('rec.composer')}">${esc(r.source === 'typed' ? r.text : '')}</textarea>
        <button class="plain-ico" data-act="start" aria-label="${t('rec.start')}">${I.mic(22)}</button>
        <button class="send-btn" data-act="send-typed" aria-label="${t('rec.done')}" aria-disabled="${!(r.source === 'typed' && r.text.trim())}">${I.up}</button>
      </div>
    </main>`;
  }

  function unclearBanner() {
    return `<div class="banner" role="alert" style="margin-top:16px;width:100%">${I.alert}<div><div class="title-sm">${t('rec.unclearTitle')}</div><div>${t('rec.unclearBody')}</div>
      <div class="banner-actions"><button class="btn btn-primary btn-sm" data-act="repeat">${I.mic(16)} ${t('rec.repeat')}</button><button class="btn btn-secondary btn-sm" data-act="skip-unclear">${t('rec.skip')}</button></div></div></div>`;
  }

  // ----- voice engines -----
  let recog = null, mediaRec = null, chunks = [], stream = null, sampleTimer = null;

  function pulse() {
    const o = document.getElementById('orb');
    if (!o) return;
    o.classList.add('is-hearing'); clearTimeout(pulse._t); pulse._t = setTimeout(() => o.classList.remove('is-hearing'), 260);
  }
  function updateLive() {
    const el = document.getElementById('live');
    if (el) { el.innerHTML = segmentsHtml(); el.scrollTop = el.scrollHeight; }
  }

  let keyboardOnly = false;
  function startListening(append = false) {
    const r = rec();
    if (!append) { const p = r.presetId; ui.rec = freshRec(p); }
    const cur = rec();
    if (!keyboardOnly && (window.SpeechRecognition || window.webkitSpeechRecognition)) return startMic(append);
    // Fallback: the phone keyboard's own mic (or typing) fills a text field.
    keyboardFallback(append);
  }
  function focusKeyboard() {
    const el = document.getElementById('dictation-input');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  }

  // ---------- phone speech recognition ----------
  // One live session at a time; every handler checks its session id so a stale recogniser can't write into a new note.
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const IS_ANDROID = /Android/i.test(navigator.userAgent);
  let micSession = 0;
  function teardownMic() {
    micSession++;
    if (recog) { const old = recog; recog = null; old.onresult = old.onerror = old.onend = null; try { old.abort(); } catch (e) { /* */ } }
    try { mediaRec && mediaRec.state !== 'inactive' && mediaRec.stop(); } catch (e) { /* */ }
    if (stream) stream.getTracks().forEach((tr) => tr.stop());
    stream = null; mediaRec = null;
  }

  function startMic(append) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = rec();
    if (!SR) { toast(t('rec.noMic')); keyboardOnly = true; return startListening(append); }
    teardownMic();
    const id = micSession;
    if (!navigator.onLine) toast(t('rec.offline'));
    if (append && (r.source === 'keyboard' || r.source === 'typed') && r.text.trim()) { r.segments = [{ text: r.text.trim() }]; }
    Object.assign(r, { source: 'mic', phase: 'listening', paused: false, stopping: false, unclear: false, noSpeech: false, heard: false, interim: '' });
    render();

    const rg = new SR();
    recog = rg;
    rg.lang = db.speechLang;
    rg.continuous = !IS_ANDROID; // Android repeats results in continuous mode; we restart per phrase instead
    rg.interimResults = true;
    rg.maxAlternatives = 1;
    let quietRestarts = 0;
    rg.onresult = (e) => {
      if (id !== micSession) return;
      const c = rec();
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript.trim();
        if (!text) continue;
        if (res.isFinal) {
          const conf = res[0].confidence || 0.9; // some engines report 0 = unknown
          c.segments.push({ text, conf });
          if (conf < 0.5) { c.unclear = true; c.interim = ''; render(); return; }
        } else interim += (interim ? ' ' : '') + text;
      }
      quietRestarts = 0;
      if (!c.heard || c.noSpeech) { c.heard = true; c.noSpeech = false; c.interim = interim; render(); return; }
      c.interim = interim; pulse(); updateLive();
    };
    rg.onerror = (e) => {
      if (id !== micSession) return;
      const c = rec();
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
        toast(t(e.error === 'audio-capture' ? 'rec.noMic' : 'rec.micDenied')); teardownMic(); keyboardFallback(true);
      } else if (e.error === 'network') {
        toast(t('rec.offline')); teardownMic(); keyboardFallback(true);
      } else if (e.error === 'no-speech' && !c.noSpeech) {
        c.noSpeech = true; render();
      }
    };
    // Browsers end recognition after a silence. Restart so natural pauses don't end the note.
    rg.onend = () => {
      if (id !== micSession) return;
      const c = rec();
      if (c.interim) { c.segments.push({ text: c.interim }); c.interim = ''; updateLive(); }
      if (c.stopping) { if (c.onStopped) { const f = c.onStopped; c.onStopped = null; f(); } return; }
      if (c.phase === 'listening' && c.source === 'mic' && !c.paused) {
        if (++quietRestarts > 12 && !c.noSpeech) { c.noSpeech = true; render(); }
        setTimeout(() => { if (id === micSession && !rec().paused && !rec().stopping) { try { rg.start(); } catch (err) { /* already running */ } } }, 200);
      }
    };
    try { rg.start(); } catch (err) { /* ignore */ }

    // A replayable recording only on desktop: on phones a second mic capture starves speech recognition.
    chunks = [];
    if (!IS_MOBILE && navigator.mediaDevices && window.MediaRecorder) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => {
        if (id !== micSession) { s.getTracks().forEach((tr) => tr.stop()); return; }
        stream = s; mediaRec = new MediaRecorder(s);
        const mr = mediaRec;
        mr.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
        mr.onstop = () => { if (chunks.length) rec().audioUrl = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); };
        mr.start();
      }).catch(() => {});
    }
  }

  // Stop listening but wait for the recogniser to hand over its last words before continuing.
  function stopMic(then) {
    const r = rec();
    r.stopping = true;
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (r.interim) { r.segments.push({ text: r.interim.trim() }); r.interim = ''; }
      try { mediaRec && mediaRec.state !== 'inactive' && mediaRec.stop(); } catch (e) { /* */ }
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
      if (recog) { recog.onresult = recog.onerror = recog.onend = null; recog = null; }
      micSession++;
      if (then) then();
    };
    r.onStopped = finish;
    if (recog) { try { recog.stop(); } catch (e) { finish(); } }
    else finish();
    setTimeout(finish, 1500); // safety net if the engine never fires onend
  }

  function keyboardFallback(append) {
    const cur = rec();
    if (append && cur.source !== 'keyboard' && cur.source !== 'typed') cur.text = cur.segments.map((s) => s.text).join(' ');
    cur.source = 'keyboard'; cur.phase = 'listening';
    if (cur.text && !/\s$/.test(cur.text)) cur.text += ' ';
    render(); focusKeyboard();
  }

  function playSample(id) {
    clearTimeout(sampleTimer);
    const s = SAMPLES[id];
    const p = rec().presetId;
    ui.rec = freshRec(p);
    Object.assign(rec(), { phase: 'listening', source: 'sample', sampleId: id });
    db.speechLang = s.lang; save();
    render();
    typeSegments(s.segments, finishListening);
  }
  function typeSegments(segs, done) {
    let si = 0;
    const nextSeg = () => {
      const r = rec();
      if (r.source !== 'sample' || r.phase !== 'listening') return;
      if (si >= segs.length) return done();
      const seg = segs[si];
      const words = seg.text.split(' ');
      let wi = 0;
      const tick = () => {
        const c = rec();
        if (c.phase !== 'listening' || c.source !== 'sample') return;
        if (c.paused) { sampleTimer = setTimeout(tick, 200); return; }
        wi++;
        c.interim = words.slice(0, wi).join(' ');
        pulse(); updateLive();
        if (wi < words.length) sampleTimer = setTimeout(tick, 95 + Math.random() * 80);
        else { c.segments.push({ ...seg }); c.interim = ''; updateLive(); si++; sampleTimer = setTimeout(nextSeg, 550); }
      };
      tick();
    };
    nextSeg();
  }

  function finishListening() {
    const r = rec();
    if (r.source === 'mic' && !r.stopped) { r.phase = 'processing'; render(); stopMic(() => { r.stopped = true; r.phase = 'listening'; finishListening(); }); return; }
    r.stopped = false;
    if (r.source === 'keyboard') { const el = document.getElementById('dictation-input'); if (el) r.text = el.value; }
    const last = r.segments[r.segments.length - 1];
    if (r.source !== 'keyboard' && last && last.conf != null && last.conf < 0.5) { r.unclear = true; r.paused = true; render(); return; }
    processTranscript();
  }

  function processTranscript() {
    const r = rec();
    const text = transcriptText();
    if (!text) { toast(t('rec.empty')); r.phase = 'idle'; render(); return; }
    r.phase = 'processing'; r.unclear = false; render();
    setTimeout(() => {
      r.draft = parseVisit(text, db.households, { presetId: r.presetId });
      r.segmentsSnapshot = r.segments.slice();
      r.phase = 'review'; ui.editing = null; render(); window.scrollTo(0, 0);
    }, 1100);
  }

  // ---------- REVIEW ----------
  function unresolved(d) {
    let n = 0;
    if (d.person.status !== 'ok') n++;
    d.observations.forEach((o) => { if (o.confirm) n++; });
    d.followups.forEach((f) => { if (f.addTask && (f.dateStatus !== 'ok' || !f.due)) n++; });
    return n;
  }

  // "All correct": confirm everything Vaani could only half-verify in one tap.
  // Things it cannot fill in by itself (an unknown name, a missing date) still need the worker's input.
  function confirmAll(d) {
    if (d.person.status === 'confirm' && d.person.suggestionId) Object.assign(d.person, { householdId: d.person.suggestionId, status: 'ok' });
    d.observations.forEach((o) => { delete o.confirm; });
    d.followups.forEach((f) => { if (f.due) f.dateStatus = 'ok'; });
    return unresolved(d);
  }
  function canConfirmAll(d) {
    const copy = JSON.parse(JSON.stringify(d));
    return confirmAll(copy) === 0;
  }

  function personField(d) {
    const p = d.person;
    const h = hh(p.householdId);
    const sug = hh(p.suggestionId);
    let body = '';
    if (p.status === 'ok' && h) {
      body = `<div class="row" style="margin-top:12px">${tile(h)}<div class="grow"><div class="display-sm">${esc(hhName(h))}</div><div class="caption">${esc(hhAddr(h))}${hhNote(h) ? ' · ' + esc(hhNote(h)) : ''}</div></div></div>`;
    } else {
      const msg = p.status === 'confirm' ? t('rev.heardName', { heard: `<span class="heard">${esc(p.heard)}</span>`, name: `<b>${esc(hhName(sug))}</b>` })
        : p.status === 'new' ? t('rev.newName', { heard: `<span class="heard">${esc(p.heard)}</span>` }) : t('rev.noName');
      body = `${p.heard ? `<div class="display-sm" style="margin-top:8px">${esc(p.heard)}</div>` : ''}
        <div class="confirm-box">${msg}<div class="actions">
          ${p.status === 'confirm' ? `<button class="btn btn-primary" data-act="person-accept">${I.check(16)} ${t('rev.yesIs', { name: esc(hhName(sug)) })}</button>` : ''}
          ${p.status === 'new' ? `<button class="btn btn-primary" data-act="person-new">${t('rev.add')} “${esc(p.heard)}”</button>` : ''}
          <button class="btn btn-secondary" data-act="sheet" data-v="person">${p.status === 'confirm' ? t('rev.someoneElse') : t('rev.choosePerson')}</button>
        </div></div>`;
    }
    return `<section class="field ${p.status !== 'ok' ? 'needs' : ''}">
      <div class="field-head"><span class="field-label"><span class="tile tile-sm">${ICON.self(18)}</span><span class="eyebrow">${t('rev.person')}</span></span>
        ${p.status !== 'ok' ? `<span class="badge badge-confirm">${t('rev.needs')}</span>` : `<button class="edit-btn" data-act="sheet" data-v="person">${I.pencil} ${t('rev.change')}</button>`}</div>
      ${body}
    </section>`;
  }

  function typeField(d) {
    const editing = ui.editing === 'type';
    const keys = ['type.followup', 'type.anc', 'type.newborn', 'type.immunisation', 'type.ncd', 'type.fp', 'type.routine'];
    return `<section class="field">
      <div class="field-head"><span class="field-label"><span class="tile tile-sm">${ICON.hut(18)}</span><span class="eyebrow">${t('rev.visit')}</span></span>${editBtn('type')}</div>
      ${editing ? `<select class="select" style="margin-top:8px" data-bind="type">${keys.map((k) => `<option value="${k}" ${d.type.key === k ? 'selected' : ''}>${t(k)}</option>`).join('')}${d.type.text ? `<option selected>${esc(d.type.text)}</option>` : ''}</select>`
        : `<div class="field-val">${esc(L(d.type))}</div>`}
    </section>`;
  }

  function editBtn(id) {
    return `<button class="edit-btn" data-act="edit" data-v="${id}">${ui.editing === id ? I.check(16) + ' ' + t('rev.doneEdit') : I.pencil + ' ' + t('rev.edit')}</button>`;
  }

  function listField(d, kind) {
    const arr = kind === 'obs' ? d.observations : d.actions;
    const title = kind === 'obs' ? t('rev.obs') : t('rev.action');
    const editing = ui.editing === kind;
    const needs = arr.some((x) => x.confirm);
    let body;
    if (editing) {
      body = arr.map((x, i) => `<div class="edit-list-item"><input class="input" data-bind="${kind}:${i}" value="${esc(L(x))}"><button class="icon-btn" data-act="list-del" data-kind="${kind}" data-i="${i}" aria-label="Remove">${I.trash}</button></div>`).join('')
        + `<button class="btn btn-ghost" style="margin-top:6px;color:var(--primary)" data-act="list-add" data-kind="${kind}">${I.plus} ${t('rev.add')}</button>`;
    } else if (!arr.length) {
      body = `<div class="field-val muted" style="font-weight:400">${t('rev.none')}</div>`;
    } else {
      body = `<ul>${arr.map((x, i) => `<li><div class="grow">${esc(L(x))}${x.confirm ? `
        <div class="confirm-box" style="margin-top:8px">${t('rev.checkNumber')}<div class="actions">
          <button class="btn btn-primary" data-act="confirm-item" data-kind="${kind}" data-i="${i}">${I.check(16)} ${t('rev.correct')}</button>
          <button class="btn btn-secondary" data-act="edit" data-v="${kind}">${t('rev.change')}</button></div></div>` : ''}</div></li>`).join('')}</ul>`;
    }
    return `<section class="field ${needs ? 'needs' : ''}">
      <div class="field-head"><span class="field-label"><span class="tile tile-sm">${(kind === 'obs' ? ICON.eye : ICON.care)(18)}</span><span class="eyebrow">${title}</span></span>${needs && !editing ? `<span class="badge badge-confirm">${t('rev.needs')}</span>` : editBtn(kind)}</div>
      ${body}
    </section>`;
  }

  function followupField(f, i) {
    const id = 'fu-' + i;
    const editing = ui.editing === id;
    const dateNeeds = f.addTask && (f.dateStatus !== 'ok' || !f.due);
    const whoKeys = ['', 'anm', 'aww', 'doctor', 'facilitator', 'family', 'self'];
    let body;
    if (editing) {
      body = `<label class="label">${t('rev.task')}</label><input class="input" data-bind="fu-title:${i}" value="${esc(L(f.title))}">
        <label class="label">${t('rev.with')}</label><select class="select" data-bind="fu-who:${i}">${whoKeys.map((k) => `<option value="${k}" ${f.who === k ? 'selected' : ''}>${k ? t('who.' + k) : '—'}</option>`).join('')}</select>
        <label class="label">${t('rev.when')}</label><input class="input" type="date" data-bind="fu-due:${i}" value="${f.due || ''}" min="${todayIso()}">
        <button class="btn btn-ghost" style="margin-top:8px;color:var(--error)" data-act="fu-del" data-i="${i}">${I.trash} ${db.lang === 'hi' ? 'फॉलो-अप हटाएँ' : 'Remove follow-up'}</button>`;
    } else {
      const note = f.dateNote ? L(f.dateNote) : t('rev.checkDate');
      body = `<div class="title-md" style="margin-top:8px;font-size:20px">${esc(L(f.title))}</div>
        <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px">
          ${f.who ? `<span class="badge badge-dark">${whoLabel(f.who)}</span>` : ''}
          ${f.due ? `<span class="badge ${dateNeeds ? 'badge-confirm' : 'badge-coral'}">${relWhen(f.due)} · ${fmtDate(f.due)}</span>` : ''}
        </div>
        ${dateNeeds ? `<div class="confirm-box">${esc(note)}
          ${f.due ? `<div class="actions"><button class="btn btn-primary" data-act="confirm-date" data-i="${i}">${I.check(16)} ${t('rev.correct')}</button><button class="btn btn-secondary" data-act="edit" data-v="${id}">${t('rev.change')}</button></div>`
            : `<input class="input" type="date" style="margin-top:10px;background:#fff;color:var(--ink)" data-bind="fu-due-now:${i}" min="${todayIso()}">`}
        </div>` : ''}`;
    }
    return `<section class="field card-dark ${dateNeeds ? 'needs' : ''}">
      <div class="field-head"><span class="field-label"><span class="tile tile-sm">${ICON.calendar(18)}</span><span class="eyebrow">${t('rev.followup')}</span></span>${editBtn(id)}</div>
      ${body}
      <div class="toggle-row"><span>${t('rev.addTask')}</span><button class="switch" role="switch" aria-checked="${f.addTask}" data-act="fu-toggle" data-i="${i}" aria-label="${t('rev.addTask')}"></button></div>
    </section>`;
  }

  function viewReview() {
    const r = rec(), d = r.draft;
    const n = unresolved(d);
    const segs = r.segmentsSnapshot && r.segmentsSnapshot.length && r.source !== 'keyboard' && r.source !== 'typed'
      ? r.segmentsSnapshot.map((s) => (s.conf != null && s.conf < 0.5 ? `<span class="unclear">${esc(s.text)}</span>` : esc(s.text))).join(' ')
      : esc(d.transcript);
    return `<main class="review">
      <div class="rec-top" style="margin-bottom:16px"><button class="icon-btn" data-act="rec-close" aria-label="Close">${I.x}</button>
        <div class="grow topbar-title"><div class="title-md">${t('hdr.review')}</div><div class="caption">${fmtDate(todayIso())}</div></div><span style="width:44px"></span></div>
      <h1 class="display-md">${t('rev.title')}</h1>
      <p class="muted" style="margin:6px 0 20px">${t('rev.sub')}</p>
      ${n > 0 ? `<div class="check-summary" role="status">
        <div class="grow"><div class="title-sm">${t('rev.checkTitle', { n })}</div><div class="caption" style="margin-top:4px">${t(canConfirmAll(d) ? 'rev.checkBody' : 'rev.checkBodyPartial')}</div></div>
        <button class="btn btn-secondary btn-sm" data-act="confirm-all">${I.check(16)} ${t('rev.allCorrect')}</button>
      </div>` : ''}

      ${personField(d)}
      ${typeField(d)}
      ${listField(d, 'obs')}
      ${listField(d, 'act')}
      ${d.followups.map(followupField).join('')}
      ${d.followups.length ? '' : `<section class="field"><div class="field-head"><span class="field-label"><span class="tile tile-sm">${ICON.calendar(18)}</span><span class="eyebrow">${t('rev.followup')}</span></span></div><div class="field-val muted" style="font-weight:400">${t('rev.noFollowup')}</div></section>`}
      <button class="btn btn-ghost" style="color:var(--primary);margin-top:4px" data-act="fu-add">${I.plus} ${t('rev.addFollowup')}</button>

      <details class="transcript" ${r.editTranscript ? 'open' : ''}>
        <summary>${t('rev.transcript')} ${I.chev}</summary>
        <div class="transcript-body">
          ${r.editTranscript ? `<textarea class="textarea" id="transcript-edit">${esc(d.transcript)}</textarea><button class="btn btn-secondary btn-block" style="margin-top:10px" data-act="reparse">${t('rev.update')}</button>`
            : `<p style="margin:0 0 12px">“${segs}”</p>
              ${r.audioUrl ? `<audio controls src="${r.audioUrl}" style="width:100%;margin-bottom:10px"></audio>` : ''}
              <button class="link" data-act="edit-transcript">${I.pencil}&nbsp; ${t('rev.editTranscript')}</button>`}
        </div>
      </details>
    </main>
    <div class="sticky-actions">
      <button class="btn btn-secondary" data-act="add-more">${I.mic(18)} ${t('rev.more')}</button>
      ${n > 0 && canConfirmAll(d)
        ? `<button class="btn btn-primary" data-act="confirm-all-save">${I.check(18)} ${t('rev.allCorrectSave')}</button>`
        : `<button class="btn btn-primary" data-act="save" aria-disabled="${n > 0}">${n > 0 ? t('rev.confirmN', { n }) : I.check(18) + ' ' + t('rev.save')}</button>`}
    </div>`;
  }

  function saveVisit() {
    const r = rec(), d = r.draft;
    const n = unresolved(d);
    if (n > 0) {
      const el = document.querySelector('.field.needs');
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
      return;
    }
    const vid = 'v' + Date.now();
    const clean = (arr) => arr.map((x) => (x.key ? { key: x.key, params: x.params } : { text: x.text })).filter((x) => x.key || (x.text && x.text.trim()));
    db.visits.push({ id: vid, householdId: d.person.householdId, date: todayIso(), type: d.type, observations: clean(d.observations), actions: clean(d.actions), transcript: d.transcript });
    const added = [];
    d.followups.filter((f) => f.addTask && L(f.title).trim()).forEach((f, i) => {
      const task = { id: 't' + Date.now() + i, householdId: d.person.householdId, title: f.title, who: f.who, due: f.due, done: false, createdFrom: vid };
      db.tasks.push(task); added.push(task);
    });
    save();
    r.phase = 'saved'; r.saved = { householdId: d.person.householdId, tasks: added };
    render(); window.scrollTo(0, 0);
  }

  function viewSaved() {
    const s = rec().saved;
    const h = hh(s.householdId);
    return `<main class="saved">
      <div class="saved-art">${ART.savedScene()}</div>
      <h1 class="display-lg">${t('saved.title')}</h1>
      <p class="title-md" style="font-weight:400;color:var(--body);margin-top:10px">${t('saved.body', { name: esc(hhName(h)) })}</p>
      ${s.tasks.length ? `<div class="card-dark" style="margin-top:24px"><div class="eyebrow with-ico">${ico('list-checks')}${t('saved.task')}</div>
        ${s.tasks.map((x) => `<div class="title-md" style="margin-top:10px">${esc(L(x.title))}</div><div class="caption" style="margin-top:4px">${[x.who ? whoLabel(x.who) : '', x.due ? relWhen(x.due) + ' · ' + fmtDate(x.due) : ''].filter(Boolean).join(' · ')}</div>`).join('')}
      </div>` : ''}
      <div style="margin-top:32px;display:grid;gap:10px">
        <button class="btn btn-primary btn-block" data-act="rec-new">${I.mic(18)} ${t('saved.another')}</button>
        <button class="btn btn-secondary btn-block" data-act="rec-home">${t('saved.today')}</button>
      </div>
    </main>`;
  }

  // ---------- sheets ----------
  function sheet() {
    if (!ui.sheet) return '';
    let inner = '';
    if (ui.sheet === 'lang') {
      const opt = (k, title) => `<button class="opt" role="radio" aria-checked="${db.speechLang === k}" data-act="set-speech" data-v="${k}"><span class="radio"></span><span class="title-sm">${title}</span></button>`;
      const soon = ['தமிழ்', 'বাংলা', 'తెలుగు', 'मराठी', 'ಕನ್ನಡ'].map((n) => `<button class="opt" disabled><span class="radio"></span><span class="grow title-sm">${n}</span><span class="caption">${t('lang.soon')}</span></button>`).join('');
      inner = `<h2 class="display-sm" style="margin-bottom:12px">${t('lang.title')}</h2>${opt('hi-IN', t('lang.hi'))}${opt('en-IN', t('lang.en'))}${soon}`;
    } else if (ui.sheet === 'info') {
      const body = ui.infoKey === 'learn'
        ? [t('learn.sub'), t('pts.how'), t('wins.estNote')]
        : [t('lb.note'), t('lb.how')];
      inner = `<div class="info-head"><span class="tile learn-tile">${lc(ui.infoKey === 'learn' ? 'award' : 'trophy', 22)}</span></div>
        <h2 class="display-sm" style="margin-top:12px">${t(ui.infoKey === 'learn' ? 'learn.title' : 'lb.title')}</h2>
        <ul class="info-list">${body.map((x) => `<li>${x}</li>`).join('')}</ul>
        <button class="btn btn-primary btn-block" style="margin-top:20px" data-act="sheet-close-btn">${t('info.close')}</button>`;
    } else if (ui.sheet === 'lesson') {
      inner = lessonSheet();
    } else if (ui.sheet === 'sms') {
      inner = smsSheet();
    } else if (ui.sheet === 'person') {
      const cur = rec().draft && rec().draft.person.householdId;
      inner = `<h2 class="display-sm" style="margin-bottom:12px">${t('rev.choosePerson')}</h2>` + db.households.map((h) =>
        `<button class="opt" role="radio" aria-checked="${cur === h.id}" data-act="pick-person" data-v="${h.id}">${tile(h)}<span class="grow"><span class="title-sm" style="display:block">${esc(hhName(h))}</span><span class="caption" style="display:block;font-weight:400">${esc(hhAddr(h))}</span></span></button>`).join('');
    }
    return `<div class="sheet-backdrop" data-act="sheet-close"><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>
      <button class="icon-btn sheet-x" data-act="sheet-close-btn" aria-label="${t('sheet.close')}">${I.x}</button>${inner}</div></div>`;
  }

  // ---------- render ----------
  function render() {
    setLang(db.lang);
    document.documentElement.lang = db.lang === 'hi' ? 'hi' : 'en';
    document.body.classList.toggle('hi', db.lang === 'hi');
    const [r0, r1] = route();
    let html;
    if (r0 === 'record') html = viewRecord(r1);
    else if (r0 === 'tasks') html = viewTasks();
    else if (r0 === 'households') { if (r1 === 'remind') { ui.hhFilter = 'remind'; html = viewHouseholds(); } else html = r1 ? viewHousehold(r1) : viewHouseholds(); }
    else if (r0 === 'plan') html = viewPlan(r1);
    else if (r0 === 'wins') html = viewWins();
    else html = viewToday();
    $app.innerHTML = html + sheet();
    initLiveMaps();
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, v = el.dataset.v;
    const r = rec();
    const d = r.draft;
    switch (act) {
      case 'go': {
        const to = el.dataset.to;
        // opening Record from a button starts dictation straight away
        if (to.startsWith('record') && rec().phase === 'idle') { ui.rec = freshRec(to.split('/')[1] || null); go(to); startListening(false); }
        else go(to);
        break;
      }
      case 'toggle-lang': db.lang = db.lang === 'hi' ? 'en' : 'hi'; save(); render(); break;
      case 'reset':
        if (confirm(db.lang === 'hi' ? 'डेमो डेटा रीसेट करें?' : 'Reset demo data? Recorded visits and tasks will be cleared.')) {
          db = seed({ lang: db.lang, speechLang: db.speechLang }); save(); ui.rec = freshRec(); render();
        }
        break;
      case 'toggle-task': {
        const task = db.tasks.find((x) => x.id === el.dataset.id);
        task.done = !task.done; save(); render();
        if (task.done) toast(t('tasks.completed'));
        break;
      }
      case 'task-filter': ui.taskFilter = v; render(); break;
      case 'hh-filter': ui.hhFilter = v; render(); break;
      case 'stat-go': ui.hhFilter = v; ui.hhQuery = ''; go('households'); render(); break;
      case 'call': toast(t('call.proto')); break;
      case 'sheet-close-btn': ui.sheet = null; render(); break;
      case 'lesson': ui.lessonId = v; ui.sheet = 'lesson'; render(); break;
      case 'info': ui.infoKey = v; ui.sheet = 'info'; render(); break;
      case 'lesson-done': {
        db.learned[v] = true; save(); render();
        toast(t('learn.earned', { n: LESSONS.find((l) => l.id === v).pts }));
        break;
      }
      case 'sms-send': {
        const a = document.createElement('a');
        a.href = 'sms:?&body=' + encodeURIComponent(smsText(hh(ui.sms.hid), ui.sms.lang));
        a.click();
        ui.sms.sent = true; render(); break;
      }
      case 'sms-open': ui.sms = { hid: v, lang: db.lang === 'hi' ? 'hi' : 'en', sent: false }; ui.sheet = 'sms'; render(); break;
      case 'sms-lang': ui.sms.lang = v; render(); break;
      case 'sheet': ui.sheet = v; render(); break;
      case 'sheet-close': if (e.target !== el) break; ui.sheet = null; render(); break;
      case 'set-speech': {
        db.speechLang = v; db.lang = v === 'hi-IN' ? 'hi' : 'en'; save(); ui.sheet = null;
        if (recog && r.source === 'mic') { recog.lang = v; try { recog.stop(); } catch (err) { /* restarts in onend */ } }
        render(); break;
      }
      case 'start': keyboardOnly = false; startListening(false); break;
      case 'mic-retry': r.noSpeech = false; startMic(true); break;
      case 'to-keyboard': teardownMic(); keyboardFallback(true); break;
      case 'focus-keyboard': focusKeyboard(); break;
      case 'sample': playSample(v); break;
      case 'toggle-pause':
        if (r.source === 'mic') {
          r.paused = !r.paused;
          if (r.paused) { try { recog && recog.stop(); } catch (err) { /* */ } if (mediaRec && mediaRec.state === 'recording') mediaRec.pause(); }
          else { try { recog && recog.start(); } catch (err) { /* */ } if (mediaRec && mediaRec.state === 'paused') mediaRec.resume(); }
        } else r.paused = !r.paused;
        render(); break;
      case 'rec-done': clearTimeout(sampleTimer); finishListening(); break;
      case 'rec-cancel': ui.rec = freshRec(r.presetId); render(); break;
      case 'send-typed': if (r.source === 'typed' && r.text.trim()) processTranscript(); break;
      case 'repeat': {
        if (r.segments.length && r.segments[r.segments.length - 1].conf < 0.5) r.segments.pop();
        r.unclear = false; r.paused = false;
        if (r.source === 'sample') { render(); typeSegments(SAMPLES[r.sampleId].repeat || [], finishListening); }
        else if (r.source === 'mic') { if (recog) { render(); try { recog.start(); } catch (err) { /* */ } } else startMic(true); }
        else render();
        break;
      }
      case 'skip-unclear':
        if (r.segments.length && r.segments[r.segments.length - 1].conf < 0.5) r.segments.pop();
        r.unclear = false; r.paused = false;
        if (r.source === 'sample' || !recog) processTranscript(); else render();
        break;
      case 'rec-close':
        if (r.phase === 'review' && !confirm(t('rev.discard'))) break;
        clearTimeout(sampleTimer); teardownMic();
        ui.rec = freshRec(); history.length > 1 ? history.back() : go('today'); setTimeout(render, 0);
        break;
      case 'rec-new': ui.rec = freshRec(); go('record'); startListening(false); break;
      case 'rec-home': ui.rec = freshRec(); go('today'); break;

      // review
      case 'edit': ui.editing = ui.editing === v ? null : v; render(); break;
      case 'person-accept': Object.assign(d.person, { householdId: d.person.suggestionId, status: 'ok' }); render(); break;
      case 'person-new': {
        const name = d.person.heard;
        const id = 'h-' + Date.now();
        db.households.push({ id, name, nameHi: name, aliases: [name.toLowerCase()], address: 'New household', addressHi: 'नया परिवार', members: '', tag: '', note: '', noteHi: '' });
        save(); Object.assign(d.person, { householdId: id, status: 'ok' }); render(); break;
      }
      case 'pick-person': Object.assign(d.person, { householdId: v, status: 'ok' }); ui.sheet = null; render(); break;
      case 'confirm-item': { const arr = el.dataset.kind === 'obs' ? d.observations : d.actions; delete arr[+el.dataset.i].confirm; render(); break; }
      case 'list-del': { const arr = el.dataset.kind === 'obs' ? d.observations : d.actions; arr.splice(+el.dataset.i, 1); render(); break; }
      case 'list-add': { const arr = el.dataset.kind === 'obs' ? d.observations : d.actions; arr.push({ text: '' }); render(); const ins = document.querySelectorAll(`[data-bind^="${el.dataset.kind}:"]`); ins[ins.length - 1] && ins[ins.length - 1].focus(); break; }
      case 'confirm-date': d.followups[+el.dataset.i].dateStatus = 'ok'; render(); break;
      case 'fu-toggle': { const f = d.followups[+el.dataset.i]; f.addTask = !f.addTask; render(); break; }
      case 'fu-del': d.followups.splice(+el.dataset.i, 1); ui.editing = null; render(); break;
      case 'fu-add': d.followups.push({ title: { text: '' }, who: '', due: null, dateStatus: 'ok', addTask: true }); ui.editing = 'fu-' + (d.followups.length - 1); render(); break;
      case 'edit-transcript': r.editTranscript = true; render(); break;
      case 'reparse': {
        const txt = document.getElementById('transcript-edit').value;
        r.source = 'typed'; r.text = txt; r.editTranscript = false; r.segmentsSnapshot = null;
        r.draft = parseVisit(txt, db.households, { presetId: r.presetId }); render(); break;
      }
      case 'add-more': r.draft = null; r.phase = 'idle'; startListening(true); break;
      case 'save': saveVisit(); break;
      case 'confirm-all': {
        const left = confirmAll(d); render();
        toast(left ? t('rev.stillNeeds', { n: left }) : t('rev.allConfirmed'));
        if (left) setTimeout(() => { const f = document.querySelector('.field.needs'); f && f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
        break;
      }
      case 'confirm-all-save': confirmAll(d); saveVisit(); break;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    const r = rec();
    if (el.id === 'composer') {
      r.source = 'typed'; r.text = el.value;
      el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, window.innerHeight * 0.4) + 'px';
      const btn = document.querySelector('[data-act="send-typed"]'); if (btn) btn.setAttribute('aria-disabled', String(!el.value.trim()));
      pulse();
      return;
    }
    if (el.id === 'dictation-input') { r.text = el.value; pulse(); return; }
    if (el.id === 'hh-search') {
      ui.hhQuery = el.value; const pos = el.selectionStart; render();
      const s = document.getElementById('hh-search'); s.focus(); s.setSelectionRange(pos, pos); return;
    }
    const bind = el.dataset.bind;
    if (!bind || !r.draft) return;
    const d = r.draft;
    const [k, idx] = bind.split(':');
    const i = +idx;
    if (k === 'obs' || k === 'act') { const arr = k === 'obs' ? d.observations : d.actions; arr[i] = { text: el.value }; }
    else if (k === 'type') d.type = el.value.startsWith('type.') ? { key: el.value } : { text: el.value };
    else if (k === 'fu-title') d.followups[i].title = { text: el.value };
    else if (k === 'fu-who') d.followups[i].who = el.value;
    else if (k === 'fu-due') { d.followups[i].due = el.value || null; d.followups[i].dateStatus = el.value ? 'ok' : 'confirm'; d.followups[i].dateNote = el.value ? null : { key: 'rev.noDate' }; }
    else if (k === 'fu-due-now' && el.value) { d.followups[i].due = el.value; d.followups[i].dateStatus = 'ok'; render(); }
  });
  document.addEventListener('change', (e) => {
    const b = e.target.dataset && e.target.dataset.bind;
    if (b && (b === 'type' || b.startsWith('fu-who'))) e.target.dispatchEvent(new Event('input', { bubbles: true }));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.sheet) { ui.sheet = null; render(); }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      if (e.target.id === 'composer' && rec().text.trim()) processTranscript();
      if (e.target.id === 'dictation-input') finishListening();
    }
  });
  window.addEventListener('hashchange', () => {
    // leaving the Record screen mid-note: release the mic so the next recording starts clean
    if (!location.hash.startsWith('#/record') && rec().phase === 'listening') { clearTimeout(sampleTimer); teardownMic(); ui.rec = freshRec(); }
    ui.sheet = null; ui.editing = null; if (ui.hhFilter === 'remind' && location.hash !== '#/households/remind') ui.hhFilter = 'all'; render(); window.scrollTo(0, 0); });
  window.addEventListener('offline', () => toast(t('rec.offline')));

  // debug hook for testing
  window.__vaani = { db: () => db, ui, render };
  render();
})();
