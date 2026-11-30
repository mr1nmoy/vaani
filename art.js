// Vaani art: flat illustrations and icons drawn for a rural Indian, ASHA-field context.
// Palette stays inside the design system: cream, coral, dark ink, with teal/amber accents.
(function () {
  const C = {
    cream: '#f7f9fd', card: '#eaf1fc', creamStrong: '#dce6f8',
    coral: '#f2785c', coralDk: '#d65a3e', ink: '#1d2556',
    teal: '#3dbb8a', tealDk: '#2a9a70', amber: '#f5b544', amberLt: '#ffd98a',
    blue: '#3d7bff', blueDk: '#2a5fd6', pink: '#ee6fa0', violet: '#6a5cf0',
    skin: '#b97a55', skinDk: '#a36843', hair: '#2a1d17',
    wall: '#fff6ea', wall2: '#fdecd6', plinth: '#ecd6b8', hill: '#c9e6d3', ground: '#aedbbb',
    bark: '#8a6648', shadow: 'rgba(29,37,86,0.12)', leaf: '#2f9e6a',
    road: '#ffffff', land: '#e7f3e6', field: '#d3ebc6', water: '#bfdcff',
  };

  // ---------- building blocks ----------
  // ASHA worker in a saree, speaking into her phone (voice note), carrying her kit bag. Origin = feet.
  function asha(x, y, s = 1, o = {}) {
    const saree = o.saree || C.blue, sareeDk = o.sareeDk || C.blueDk, blouse = o.blouse || C.pink;
    const phone = o.phone !== false;
    const frontArm = phone
      ? `<path d="M12 -92 L21 -80 L15 -102" fill="none" stroke="${C.skin}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
         <g transform="rotate(-12 15 -108)"><rect x="11" y="-117" width="8.5" height="14" rx="2" fill="${C.ink}"/><rect x="12.4" y="-115.4" width="5.7" height="9.5" rx="1" fill="#9fc2ff"/></g>
         <path d="M26 -114 q4 4.5 0 9 M31.5 -118.5 q8.5 9 0 18" fill="none" stroke="${C.violet}" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M12 -92 L18 -74 L22 -64" fill="none" stroke="${C.skin}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="1" rx="28" ry="3.2" fill="${C.shadow}"/>
      <path d="M-12 -92 L-18 -73 L-17 -63" fill="none" stroke="${C.skinDk}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-15 -65 L15 -65 L24 0 L-24 0 Z" fill="${saree}"/>
      <path d="M-4 -60 L-7 -9 M3 -60 L2 -9" stroke="${sareeDk}" stroke-width="1.6" opacity=".55"/>
      <path d="M-23 -7.5 L23 -7.5 L24 0 L-24 0 Z" fill="${C.amber}"/>
      <path d="M-22.4 -4 L22.4 -4" stroke="${C.coralDk}" stroke-width="1" stroke-dasharray="2 2"/>
      <ellipse cx="-8" cy="0.2" rx="6" ry="2.4" fill="${C.skinDk}"/><ellipse cx="8" cy="0.2" rx="6" ry="2.4" fill="${C.skinDk}"/>
      <path d="M-14 -95 Q0 -99 14 -95 L15 -65 L-15 -65 Z" fill="${blouse}"/>
      <path d="M-14 -95 L-5 -97.5 L15.5 -66 L15.5 -50 L8 -50 Z" fill="${sareeDk}"/>
      <path d="M-5 -97.5 L15.5 -66" stroke="${C.amber}" stroke-width="2.4"/>
      <rect x="-3.6" y="-105" width="7.2" height="11" rx="2" fill="${C.skinDk}"/>
      <circle cx="8.5" cy="-125.5" r="6" fill="${C.hair}"/>
      <path d="M-12.6 -110 a12.6 14 0 0 1 25.2 0 v3 h-25.2z" fill="${C.hair}"/>
      <ellipse cx="-10.6" cy="-111" rx="2.1" ry="3" fill="${C.skinDk}"/>
      <ellipse cx="10.6" cy="-111" rx="2.1" ry="3" fill="${C.skinDk}"/>
      <path d="M-10.4 -114 C-10.6 -122 -6 -125.5 0 -125.5 C6 -125.5 10.6 -122 10.4 -114 C10.4 -106 6.5 -100.5 0 -100.5 C-6.5 -100.5 -10.4 -106 -10.4 -114Z" fill="${C.skin}"/>
      <path d="M-11.4 -109 C-12.6 -121 -6.5 -126.8 0 -126.8 C6.5 -126.8 12.6 -121 11.4 -109 C10.2 -114.5 7 -118.6 1 -119.4 L0 -118 L-1 -119.4 C-7 -118.6 -10.2 -114.5 -11.4 -109Z" fill="${C.hair}"/>
      <path d="M-6.6 -114.6 q2.6 -1.7 5.2 -.2 M1.4 -114.8 q2.6 -1.5 5.2 .2" fill="none" stroke="${C.hair}" stroke-width=".95" stroke-linecap="round"/>
      <ellipse cx="-4" cy="-111.6" rx="1.15" ry="1.35" fill="${C.hair}"/><ellipse cx="4" cy="-111.6" rx="1.15" ry="1.35" fill="${C.hair}"/>
      <circle cx="-3.6" cy="-112" r=".38" fill="#fff"/><circle cx="4.4" cy="-112" r=".38" fill="#fff"/>
      <path d="M.3 -111 q-1.1 3.4 -.1 4.4 q.8 .3 1.4 -.1" fill="none" stroke="${C.skinDk}" stroke-width=".8" stroke-linecap="round"/>
      <circle cx="-6.2" cy="-107.4" r="1.9" fill="#e07a6a" opacity=".3"/><circle cx="6.2" cy="-107.4" r="1.9" fill="#e07a6a" opacity=".3"/>
      <path d="M-3.1 -105.1 q3.1 2.9 6.2 0 q-3.1 1 -6.2 0z" fill="#8e3b35"/>
      <circle cx="0" cy="-115.9" r=".85" fill="#c8102e"/>
      <path d="M-10.9 -108.2 v1.4 M10.9 -108.2 v1.4" stroke="${C.amber}" stroke-width=".7"/>
      <circle cx="-10.9" cy="-106" r="1.15" fill="${C.amber}"/><circle cx="10.9" cy="-106" r="1.15" fill="${C.amber}"/>
      <g>
        <path d="M-27 -63 h18 v14.5 a3 3 0 0 1 -3 3 h-12 a3 3 0 0 1 -3 -3z" fill="${C.coralDk}"/>
        <path d="M-22.5 -63 q4.5 -6.5 9 0" fill="none" stroke="${C.coralDk}" stroke-width="2"/>
        <path d="M-18 -58 v7 M-21.5 -54.5 h7" stroke="${C.cream}" stroke-width="2.2" stroke-linecap="round"/>
      </g>
      ${frontArm}
    </g>`;
  }

  // Village house: mud walls, clay-tile roof, marigold toran over the door. Origin = bottom-left.
  function house(x, y, s = 1, o = {}) {
    const wall = o.wall || C.wall, roof = o.roof || C.coralDk;
    const plate = o.plate ? `<rect x="49" y="-41" width="18" height="8" rx="1.5" fill="${C.cream}" stroke="${C.ink}" stroke-width=".8"/><text x="58" y="-35" font-size="6" font-family="Inter, sans-serif" font-weight="600" text-anchor="middle" fill="${C.ink}">${o.plate}</text>` : '';
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <rect x="0" y="-46" width="72" height="46" fill="${wall}"/>
      <rect x="0" y="-6" width="72" height="6" fill="${C.plinth}"/>
      <path d="M-8 -44 L36 -74 L80 -44 Z" fill="${roof}"/>
      <path d="M5 -52 L67 -52 M17 -60 L55 -60 M27 -67 L45 -67" stroke="${C.coral}" stroke-width="1.6"/>
      <path d="M28 0 V-23 a8 8 0 0 1 16 0 V0Z" fill="${C.ink}"/>
      <path d="M25.5 -31 Q36 -26.5 46.5 -31" fill="none" stroke="${C.leaf}" stroke-width="1"/>
      ${[27.5, 31.5, 36, 40.5, 44.5].map((cx, i) => `<circle cx="${cx}" cy="${[-30.3, -28.7, -28.1, -28.7, -30.3][i]}" r="1.9" fill="${i % 2 ? C.coral : C.amber}"/>`).join('')}
      <rect x="8" y="-31" width="12" height="12" rx="1" fill="${C.ink}"/>
      <path d="M12 -31v12M16 -31v12" stroke="${wall}" stroke-width="1.4"/>
      ${o.plate ? plate : `<rect x="52" y="-31" width="12" height="12" rx="1" fill="${C.ink}"/><path d="M56 -31v12M60 -31v12" stroke="${wall}" stroke-width="1.4"/>`}
    </g>`;
  }

  // Neem tree. Origin = base of trunk.
  function tree(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="1" rx="20" ry="2.6" fill="${C.shadow}"/>
      <path d="M-3.5 0 L-2 -36 L2 -36 L3.5 0Z" fill="${C.bark}"/>
      <path d="M-1 -26 L-11 -38 M1 -30 L10 -42" stroke="${C.bark}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="-14" cy="-46" r="15" fill="${C.tealDk}"/>
      <circle cx="12" cy="-50" r="16" fill="${C.tealDk}"/>
      <circle cx="-1" cy="-62" r="17" fill="${C.teal}"/>
      <circle cx="-6" cy="-44" r="12" fill="${C.teal}"/>
      <circle cx="6" cy="-56" r="4" fill="${C.cream}" opacity=".18"/>
    </g>`;
  }

  // Marigold (genda) and mango-leaf toran strung across the top.
  function toran(x1, x2, y, sag = 14, n = 11) {
    let out = `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}" fill="none" stroke="${C.leaf}" stroke-width="1.4"/>`;
    for (let i = 0; i <= n; i++) {
      const tt = i / n, px = x1 + (x2 - x1) * tt, py = y + sag * 4 * tt * (1 - tt);
      if (i % 2) out += `<path d="M${px} ${py} q-4 7 0 14 q4 -7 0 -14z" fill="${C.leaf}"/>`;
      else out += `<circle cx="${px}" cy="${py + 1}" r="5" fill="${i % 4 ? C.coral : C.amber}"/><circle cx="${px}" cy="${py + 1}" r="2" fill="${i % 4 ? C.coralDk : '#d98a35'}"/>`;
    }
    return out;
  }

  const bird = (x, y, s = 1) => `<path d="M${x} ${y} q${4 * s} ${-4 * s} ${8 * s} 0 q${4 * s} ${-4 * s} ${8 * s} 0" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`;

  // ---------- scenes ----------
  const heroToday = () => `<svg viewBox="0 0 360 160" width="100%" role="img" aria-label="An ASHA worker sending a voice note outside village homes">
    <g fill="#fff" opacity=".9"><ellipse cx="60" cy="40" rx="22" ry="8"/><ellipse cx="74" cy="34" rx="14" ry="9"/><ellipse cx="300" cy="28" rx="18" ry="6"/><ellipse cx="311" cy="23" rx="11" ry="7"/></g>
    ${bird(128, 34)}${bird(150, 26, 0.8)}
    <path d="M0 126 Q60 98 130 118 T262 110 T360 116 V160 H0Z" fill="${C.hill}"/>
    ${house(112, 136, 0.72, { wall: C.wall2 })}
    ${house(18, 142, 1)}
    <path d="M0 140 Q180 130 360 140 V160 H0Z" fill="${C.ground}"/>
    ${tree(214, 142, 0.95)}
    ${asha(292, 152, 0.92)}
  </svg>`;

  const sun = () => `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="${C.amber}" opacity=".18"/>
    <circle cx="32" cy="32" r="20" fill="${C.amber}" opacity=".95"/>
  </svg>`;

  const savedScene = () => `<svg viewBox="0 0 320 200" width="100%" role="img" aria-label="Visit saved">
    ${toran(6, 314, 8, 10, 15)}
    <circle cx="160" cy="128" r="66" fill="#dfe9ff"/>
    ${asha(146, 192, 1.15, { phone: false })}
    <g transform="translate(214 88)">
      <circle r="27" fill="#22a861"/>
      <path d="M-11 0 l7 7 l14 -15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g fill="${C.amber}"><circle cx="70" cy="76" r="3"/><circle cx="252" cy="140" r="2.5"/><circle cx="96" cy="150" r="2"/></g>
    <g fill="${C.coral}"><circle cx="248" cy="52" r="2.5"/><circle cx="62" cy="122" r="2.2"/><circle cx="268" cy="104" r="2"/></g>
  </svg>`;

  // Diya (oil lamp) for "all done" states.
  const diya = () => `<svg viewBox="0 0 160 116" width="132" role="img" aria-label="A lit diya">
    <circle cx="80" cy="52" r="40" fill="${C.amber}" opacity=".16"/>
    <circle cx="80" cy="52" r="24" fill="${C.amber}" opacity=".18"/>
    <path d="M80 22 C89 37 91 47 80 58 C69 47 71 37 80 22Z" fill="${C.amber}"/>
    <path d="M80 36 C84.5 44 85 50 80 56 C75 50 75.5 44 80 36Z" fill="${C.amberLt}"/>
    <path d="M42 64 H118 C114 86 99 96 80 96 C61 96 46 86 42 64Z" fill="${C.coral}"/>
    <ellipse cx="80" cy="64" rx="38" ry="6.5" fill="${C.coralDk}"/>
    <ellipse cx="80" cy="63.5" rx="30" ry="3.8" fill="${C.amber}"/>
    <g fill="${C.cream}" opacity=".85">${[56, 68, 80, 92, 104].map((cx) => `<circle cx="${cx}" cy="80" r="2.4"/>`).join('')}</g>
    <path d="M58 88 Q80 94 102 88" fill="none" stroke="${C.cream}" stroke-width="1.6" opacity=".6"/>
    <g fill="${C.coral}" opacity=".55">${[20, 36, 124, 140].map((cx, i) => `<circle cx="${cx}" cy="${i % 3 ? 104 : 96}" r="3"/>`).join('')}</g>
    <g fill="${C.amber}" opacity=".7">${[28, 132].map((cx) => `<circle cx="${cx}" cy="110" r="2.2"/>`).join('')}</g>
  </svg>`;

  const householdScene = (plate) => `<svg viewBox="0 0 343 132" width="100%" role="img" aria-label="Household">
    <circle cx="290" cy="34" r="16" fill="${C.amber}" opacity=".8"/>
    <path d="M0 106 Q90 86 180 102 T343 98 V132 H0Z" fill="${C.hill}"/>
    ${house(108, 122, 1.18, { plate })}
    <path d="M0 120 Q170 112 343 120 V132 H0Z" fill="${C.ground}"/>
    ${tree(262, 124, 0.85)}
    ${tree(46, 124, 0.6)}
  </svg>`;

  const emptyHistory = () => `<svg viewBox="0 0 200 104" width="160" role="img" aria-label="No visits yet">
    <path d="M0 90 Q100 80 200 90 V104 H0Z" fill="${C.ground}"/>
    ${house(52, 92, 0.95)}
    ${tree(160, 94, 0.6)}
  </svg>`;


  // ---------- street-map style village map ----------
  // Roads are a small graph; the day's route is found along the roads (shortest path), like a navigation app.
  const TONE_HEX = { coral: '#9f1853', amber: '#8e6a00', teal: '#005d5d', rose: '#a2191f', ink: '#6929c4' };
  const NODES = {
    H1: [8, 133], H2: [60, 131], H3: [104, 134], J: [160, 131], H5: [222, 128], H6: [292, 124], H7: [356, 124],
    M1: [158, 0], M2: [155, 58], M3: [160, 100], M4: [158, 160], M5: [163, 182], M6: [168, 232],
    A1: [78, 100], A2: [108, 76], A4: [200, 54], A5: [244, 46],
    B1: [208, 104], B2: [250, 104], B3: [300, 96], B4: [356, 90],
    C1: [118, 174], C2: [78, 190], C3: [20, 206],
    D1: [200, 208], D2: [240, 205], D3: [280, 190], D4: [356, 200],
    G1: [287, 158],
  };
  const ROADS = {
    hwy: ['H1', 'H2', 'H3', 'J', 'H5', 'H6', 'H7'],
    main: ['M1', 'M2', 'M3', 'J', 'M4', 'M5', 'M6'],
    a: ['H2', 'A1', 'A2', 'M2', 'A4', 'A5'],
    b: ['M3', 'B1', 'B2', 'B3', 'B4'],
    c: ['M4', 'C1', 'C2', 'C3'],
    d: ['M5', 'D1', 'D2', 'D3', 'D4'],
    e: ['H5', 'B1'],
    g: ['H6', 'G1', 'D3'],
  };
  const EDGES = {};
  Object.values(ROADS).forEach((r) => r.forEach((n, i) => {
    if (!i) return;
    const a = r[i - 1], [x1, y1] = NODES[a], [x2, y2] = NODES[n], w = Math.hypot(x1 - x2, y1 - y2);
    (EDGES[a] = EDGES[a] || []).push([n, w]); (EDGES[n] = EDGES[n] || []).push([a, w]);
  }));
  const nearestNode = (p) => Object.entries(NODES).reduce((best, [k, [x, y]]) => {
    const d = Math.hypot(p.x - x, p.y - y); return !best || d < best[1] ? [k, d] : best;
  }, null)[0];
  function shortest(a, b) {
    const dist = { [a]: 0 }, prev = {}, todo = new Set(Object.keys(NODES));
    while (todo.size) {
      let u = null; todo.forEach((k) => { if (dist[k] !== undefined && (u === null || dist[k] < dist[u])) u = k; });
      if (u === null || u === b) break;
      todo.delete(u);
      (EDGES[u] || []).forEach(([v, w]) => { if (todo.has(v) && (dist[v] === undefined || dist[u] + w < dist[v])) { dist[v] = dist[u] + w; prev[v] = u; } });
    }
    const path = [b]; while (path[0] !== a && prev[path[0]]) path.unshift(prev[path[0]]);
    return { path, len: dist[b] || 0 };
  }
  // road distance in map units between two points (via their nearest road nodes)
  function roadDistance(p, q) {
    const a = nearestNode(p), b = nearestNode(q);
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    return Math.hypot(p.x - ax, p.y - ay) + shortest(a, b).len + Math.hypot(q.x - bx, q.y - by);
  }
  const poly = (ids) => 'M' + ids.map((k) => NODES[k].join(' ')).join(' L');

  function villageMap(stops, o = {}) {
    const M = { land: '#f1f3f4', green: '#ceead6', green2: '#e6f2e8', water: '#aadaff', bldg: '#e3e5e8', bldgLine: '#d3d6da',
      road: '#ffffff', casing: '#d0d3d7', hwy: '#fde293', hwyCase: '#efc04a', label: '#5f6368', waterLabel: '#3f6fa8', blue: '#4262ff', blueDk: '#2a41b6' };
    const font = 'Noto Sans, Arial, sans-serif';
    const start = o.start || { x: 40, y: 131 };
    const open = stops.filter((p) => !p.done);
    // build route along the roads
    let routePts = [];
    let cur = start;
    open.forEach((p) => {
      const a = nearestNode(cur), b = nearestNode(p);
      const seg = [[cur.x, cur.y], ...shortest(a, b).path.map((k) => NODES[k]), [p.x, p.y]];
      routePts = routePts.concat(seg); cur = p;
    });
    const routeD = routePts.length ? 'M' + routePts.map((q) => q.join(' ')).join(' L') : '';
    const route = routeD ? `<path d="${routeD}" fill="none" stroke="${M.blueDk}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${routeD}" fill="none" stroke="${M.blue}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : '';
    const drive = stops.map((p) => { const [x, y] = NODES[nearestNode(p)]; return `M${p.x} ${p.y} L${x} ${y}`; }).join(' ');
    const minor = ['a', 'b', 'c', 'd', 'e', 'g'].map((k) => poly(ROADS[k])).join(' ');
    const bl = [[66,108,10,7,-30],[96,92,9,7,-38],[122,82,8,6,-30],[132,64,10,6,-8],[178,64,9,6,-8],[214,62,10,7,-8],[226,40,8,6,-8],
      [180,92,9,6,6],[222,92,10,7,0],[262,110,9,6,-6],[272,88,10,7,-6],[236,138,8,6,0],[100,180,10,7,-20],[136,160,9,6,-20],
      [92,196,10,7,-18],[48,192,9,6,-14],[176,196,9,6,30],[220,196,10,7,0],[254,210,9,6,-10],[300,176,10,7,10],[300,204,9,6,10],
      [184,144,9,6,0],[128,112,9,6,0],[80,142,9,6,0],[308,108,10,6,-6],[330,136,9,6,0]];
    const bldgs = bl.map(([x, y, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" transform="rotate(${r} ${x + w / 2} ${y + h / 2})" fill="${M.bldg}" stroke="${M.bldgLine}" stroke-width=".6"/>`).join('');
    const label = (x, y, txt, size = 8, col = M.label, italic = false, weight = 400) =>
      `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" ${italic ? 'font-style="italic"' : ''} fill="${col}" stroke="#ffffff" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${txt}</text>`;
    const poi = (x, y, bg, glyph, name, side = 1) => `<g transform="translate(${x} ${y})">
      <circle r="6" fill="${bg}" stroke="#fff" stroke-width="1"/><text y="2.8" text-anchor="middle" font-family="${font}" font-size="7.5" font-weight="600" fill="#fff">${glyph}</text>
      <text x="${side * 9}" y="2.8" text-anchor="${side > 0 ? 'start' : 'end'}" font-family="${font}" font-size="7.5" fill="${bg}" stroke="#fff" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round" font-weight="600">${name}</text></g>`;
    const pin = (p) => {
      const col = p.done ? '#24a148' : M.blue;
      const s = o.focus === p.id ? 1.25 : 1;
      return `<a href="#/households/${p.id}" aria-label="${p.name || ''}"><g transform="translate(${p.x} ${p.y}) scale(${s})">
        <ellipse cx="0" cy="0.5" rx="4.5" ry="1.6" fill="rgba(0,0,0,.25)"/>
        <path d="M0 0 C-2.5 -5.5 -9 -9 -9 -16 a9 9 0 0 1 18 0 C9 -9 2.5 -5.5 0 0Z" fill="${col}" stroke="#ffffff" stroke-width="1.2"/>
        <circle cx="0" cy="-16" r="5.6" fill="#fff"/>
        <text x="0" y="-13.2" text-anchor="middle" font-size="8" font-weight="600" font-family="${font}" fill="${col}">${p.done ? '✓' : p.n}</text>
      </g>${o.labels ? label(p.x, p.y + 11, p.name || '', 8.5, '#161616', false, 600) : ''}</a>`;
    };
    return `<svg viewBox="0 0 360 230" width="100%" role="img" aria-label="Map of the ward with today's visits" style="display:block;background:${M.land}">
      <defs><pattern id="crop" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="6" height="6" fill="${M.green2}"/><path d="M0 0v6" stroke="#d6ebda" stroke-width="2"/></pattern></defs>
      <rect width="360" height="230" fill="${M.land}"/>
      <path d="M0 0 H132 C118 22 100 34 74 40 S22 52 0 56Z" fill="url(#crop)"/>
      <path d="M300 136 L360 132 V230 H312 C308 200 304 166 300 136Z" fill="url(#crop)"/>
      <path d="M0 214 C30 210 50 218 62 230 H0Z" fill="${M.green}"/>
      <rect x="116" y="104" width="30" height="20" fill="${M.green}"/>
      <path d="M262 64 C262 48 284 40 304 42 S340 52 338 66 S316 84 294 82 S262 78 262 64Z" fill="${M.water}"/>
      ${bldgs}
      <path d="${drive}" fill="none" stroke="${M.casing}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="${minor}" fill="none" stroke="${M.casing}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${poly(ROADS.main)}" fill="none" stroke="${M.casing}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${drive}" fill="none" stroke="${M.road}" stroke-width="2" stroke-linecap="round"/>
      <path d="${minor}" fill="none" stroke="${M.road}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path id="mainrd" d="${poly(ROADS.main)}" fill="none" stroke="${M.road}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${poly(ROADS.hwy)}" fill="none" stroke="${M.hwyCase}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path id="hwy" d="${poly(ROADS.hwy)}" fill="none" stroke="${M.hwy}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <text font-family="${font}" font-size="6.5" fill="#7a5c00" letter-spacing=".3" dy="2.2"><textPath href="#hwy" startOffset="80%">SH 21 · Sitapur Road</textPath></text>
      <text font-family="${font}" font-size="6.5" fill="${M.label}" letter-spacing=".3" dy="2.2"><textPath href="#mainrd" startOffset="72%">Rampur Main Road</textPath></text>
      ${label(300, 66, 'Rampur Talab', 8, M.waterLabel, true)}
      ${label(56, 24, 'Fields', 8, '#3b7a4a', true)}
      ${label(131, 117, 'Park', 7, '#3b7a4a', true)}
      ${poi(326, 168, '#d93025', '+', 'Govt PHC', -1)}
      ${poi(56, 160, '#e8710a', 'A', 'Anganwadi')}
      ${poi(204, 30, '#b06000', '◆', 'Shiv Mandir')}
      ${poi(24, 104, '#7a5af8', 'S', 'School')}
      ${route}
      <g transform="translate(${start.x} ${start.y})"><circle r="14" fill="${M.blue}" opacity=".14"/><circle r="6.5" fill="#fff"/><circle r="4.8" fill="${M.blue}"/></g>
      ${stops.map(pin).join('')}
      <g transform="translate(338 8)" aria-hidden="true"><rect width="16" height="32" fill="#fff" stroke="#d3d6da"/><path d="M8 5v6M5 8h6M5 24h6" stroke="#5f6368" stroke-width="1.4"/><path d="M2 16h12" stroke="#e8eaed"/></g>
      <g transform="translate(8 220)" aria-hidden="true"><path d="M0 0v3h40v-3" fill="none" stroke="#5f6368" stroke-width="1"/><text x="44" y="3.5" font-family="${font}" font-size="6.5" fill="${M.label}">200 m</text></g>
      <text x="354" y="226" text-anchor="end" font-family="${font}" font-size="6" fill="#80868b">Illustrative map · not to scale</text>
    </svg>`;
  }

  // ---------- wins ----------
  const winsScene = () => `<svg viewBox="0 0 360 170" width="100%" role="img" aria-label="Celebrating your progress">
    ${toran(0, 360, 6, 10, 17)}
    <path d="M0 150 Q180 136 360 150 V170 H0Z" fill="${C.ground}"/>
    <g transform="translate(232 150)">
      <path d="M-22 -86 h44 v14 a22 22 0 0 1 -44 0Z" fill="${C.amber}"/>
      <path d="M-22 -82 h-8 a8 8 0 0 0 8 14 M22 -82 h8 a8 8 0 0 1 -8 14" fill="none" stroke="${C.amber}" stroke-width="4"/>
      <rect x="-5" y="-52" width="10" height="16" fill="${C.amber}"/><rect x="-16" y="-36" width="32" height="10" rx="3" fill="${C.violet}"/>
      <path d="M0 -80 l3 6 6.5 1 -4.7 4.6 1.1 6.4 -5.9 -3 -5.9 3 1.1 -6.4 -4.7 -4.6 6.5 -1z" fill="#fff"/>
      <rect x="-24" y="-26" width="48" height="26" rx="4" fill="${C.ink}"/>
    </g>
    ${asha(130, 156, 0.95, { phone: false })}
    <g fill="${C.pink}"><circle cx="90" cy="56" r="3"/><circle cx="300" cy="70" r="2.6"/></g>
    <g fill="${C.blue}"><circle cx="184" cy="44" r="2.6"/><circle cx="320" cy="112" r="2.2"/><circle cx="60" cy="110" r="2.4"/></g>
    <g fill="${C.amber}"><path d="M280 40 l2 5 5 .6 -3.8 3.4 1 5 -4.2 -2.6 -4.4 2.4 1.2 -5 -3.6 -3.6 5 -.4z"/><path d="M50 70 l1.5 3.6 3.8.4 -2.9 2.5.8 3.8-3.2-2-3.3 1.9.9-3.8-2.8-2.6 3.8-.3z"/></g>
  </svg>`;

  const medal = (col, glyph) => `<svg class="medal" viewBox="0 0 52 52" aria-hidden="true">
    <path d="M16 2h8l4 14h-8zM36 2h-8l-4 14h8z" fill="${C.violet}" opacity=".85"/>
    <circle cx="26" cy="32" r="18" fill="${col}"/><circle cx="26" cy="32" r="13" fill="#fff" opacity=".28"/>
    <text x="26" y="38" text-anchor="middle" font-size="16" font-weight="800" font-family="Plus Jakarta Sans, Inter, sans-serif" fill="#fff">${glyph}</text>
  </svg>`;

  // ---------- icons (24px, stroke style matching the UI) ----------
  const sv = (body, s = 22, fill = 'none') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    hut: (s) => sv('<path d="M2.5 11 12 3.5l9.5 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-4.5a2 2 0 0 1 4 0V20"/><path d="M7.5 8.5h9"/>', s),
    huts: (s) => sv('<path d="M1.5 12.5 6.5 8l5 4.5"/><path d="M3 11.5V20h7v-8.5"/><path d="M12 10.5 17 5.5l5.5 5"/><path d="M13.5 9.5V20h7.5V9.5"/><path d="M16 20v-3.5h2.5V20"/>', s),
    // pregnant woman (ANC)
    anc: (s) => sv('<circle cx="11" cy="4.6" r="2.4" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M9.2 8.2C7.6 8.8 7 10.4 7.2 12.4l.4 3.1c.1.8.6 1.3 1.3 1.4v4.3c0 .5.4.8.9.8h.8c.5 0 .9-.4.9-.9v-3.9h.5v3.9c0 .5.4.9.9.9h.7c.5 0 .9-.4.9-.9v-4.4c1.9-.5 3-1.9 3-3.7 0-1.8-1.1-3-2.6-3.3-.6-1.1-1.6-1.7-2.9-1.7h-1.6c-.4 0-.8.1-1.2.2Z"/>', s),
    // jhoola cradle (newborn)
    newborn: (s) => sv('<path d="M2.5 3.5h19"/><path d="M4.5 3.5v9M19.5 3.5v9"/><path d="M3 12.5h18c0 3.6-4 6.5-9 6.5s-9-2.9-9-6.5Z"/><circle cx="8.6" cy="10" r="2" fill="currentColor" stroke="none"/><ellipse cx="14.2" cy="10.6" rx="4.2" ry="1.9" fill="currentColor" stroke="none"/>', s),
    // polio-style dropper (immunisation)
    immunisation: (s) => sv('<path d="M15 3.5l5.5 5.5"/><path d="M17.5 6 10 13.5l-1.2 3.7 3.7-1.2L20 8.5"/><path d="M6 15.2s-2.6 3-2.6 4.6a2.6 2.6 0 0 0 5.2 0c0-1.6-2.6-4.6-2.6-4.6Z" fill="currentColor"/>', s),
    // heart with pulse (NCD)
    ncd: (s) => sv('<path d="M12 20.5s-8-4.6-8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.6c0 5.7-8 10.3-8 10.3Z"/><path d="M7.5 12h2.6l1.2-2.2 2 4.2 1.2-2h2"/>', s),
    // family (family planning)
    fp: (s) => sv('<circle cx="6.8" cy="8.2" r="2.3"/><circle cx="17.2" cy="8.2" r="2.3"/><circle cx="12" cy="13" r="1.7"/><path d="M3 20.5v-3.3a3.8 3.8 0 0 1 6.6-2.6M21 20.5v-3.3a3.8 3.8 0 0 0-6.6-2.6"/><path d="M9.6 20.5v-1.8a2.4 2.4 0 0 1 4.8 0v1.8"/>', s),
    // ANM: nurse cap with plus
    anm: (s) => sv('<path d="M8 7.5 9.2 3.5h5.6L16 7.5Z"/><path d="M12 4.6v2M11 5.6h2"/><circle cx="12" cy="10.5" r="3"/><path d="M5 21c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>', s),
    // Anganwadi: centre with a bowl of food
    aww: (s) => sv('<path d="M2.5 10.5 12 4l9.5 6.5"/><path d="M4.5 9.5V20h15V9.5"/><path d="M8 14h8a4 4 0 0 1-8 0Z"/><path d="M11 11.5c0-.8.6-.8.6-1.6M13.2 11.5c0-.8.6-.8.6-1.6"/>', s),
    doctor: (s) => sv('<path d="M5.5 3.5v5a4 4 0 0 0 8 0v-5"/><path d="M9.5 12.5v2.5a5 5 0 0 0 10 0v-2"/><circle cx="19.5" cy="11" r="2"/>', s),
    facilitator: (s) => sv('<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18.5 14.6c1.7.8 2.7 2.5 3 5.4"/>', s),
    // woman with dupatta
    self: (s) => sv('<circle cx="12" cy="7.5" r="3.2"/><path d="M8.6 7.2C8.8 3.6 15.2 3.6 15.4 7.2"/><path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M8.5 15 16 21"/>', s),
    eye: (s) => sv('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', s),
    care: (s) => sv('<path d="M12 10.5s-3.2-2-3.2-4.4a1.8 1.8 0 0 1 3.2-1.1 1.8 1.8 0 0 1 3.2 1.1c0 2.4-3.2 4.4-3.2 4.4Z"/><path d="M2.5 14.5h3l4 1.5h3.2a1.5 1.5 0 0 1 0 3H9.5"/><path d="M12.7 19l5.6-2.3a1.6 1.6 0 0 1 1.7 2.7L15 22H8l-5.5-1.5"/>', s),
    calendar: (s) => sv('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor"/>', s),
    // medicine strip (IFA), ORS sachet, PHC — used in action chips
    tablets: (s) => sv('<rect x="3" y="7" width="18" height="10" rx="2.5"/><circle cx="8" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="16" cy="12" r="1.7"/>', s),
    phc: (s) => sv('<path d="M3 21V9l9-5 9 5v12"/><path d="M1.5 21h21"/><circle cx="12" cy="11" r="3"/><path d="M12 9.6v2.8M10.6 11h2.8"/><path d="M9.5 21v-4h5v4"/>', s),
  };

  Object.assign(ICON, {
    phone: (s) => sv('<path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2Z"/>', s),
    sms: (s) => sv('<path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-5 3.5v-3.5H4A1.5 1.5 0 0 1 2.5 16V6A1.5 1.5 0 0 1 4 4.5Z"/><path d="M7 9.5h10M7 12.5h6"/>', s),
    route: (s) => sv('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>', s),
    map: (s) => sv('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20Z"/><path d="M9 4v13.5M15 6.5V20"/>', s),
    trophy: (s) => sv('<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/><path d="M12 14v3.5M8.5 20.5h7l-.8-3h-5.4Z"/>', s),
    alertTri: (s) => sv('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>', s),
    clock: (s) => sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', s),
  });

  // tag → tint for icon tiles
  const TAG_TONE = { anc: 'coral', newborn: 'amber', immunisation: 'teal', ncd: 'rose', fp: 'ink' };

  window.ART = { heroToday, sun, savedScene, diya, householdScene, emptyHistory, asha, villageMap, roadDistance, winsScene, medal, ICON, TAG_TONE, TONE_HEX };
})();
