(async () => {
const $ = i => document.getElementById(i), fmt = n => n.toLocaleString('es-PE').replace(/,/g, ' ');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// id, nombre, radio en km, texto alternativo
const DEST = [['cusco','Cusco',5,'Fuente e iglesia de la Compañía en la Plaza de Armas del Cusco'],['machupicchu','Machu Picchu',3,'Ciudadela de Machu Picchu'],['arequipa','Arequipa',6,'Catedral de Arequipa'],['miraflores','Miraflores',2,'Acantilados verdes de la Costa Verde en Miraflores'],['paracas','Paracas',8,'Acantilado y mar en la Reserva Nacional de Paracas'],['mancora','Máncora',6,'Playa de Máncora'],['puno','Puno',6,'Puno y el lago Titicaca'],['huaraz','Huaraz',5,'Huaraz con nevados al fondo'],['iquitos','Iquitos',8,'Selva con neblina cerca de Iquitos'],['trujillo','Trujillo',6,'Muelle de Huanchaco, en Trujillo'],['urubamba','Urubamba',5,'Urubamba desde lo alto, en el Valle Sagrado'],['lima','Centro de Lima',2.5,'Plaza Mayor de Lima']];
const KI = ['hotel','backpack','trees','umbrella','coffee','building-2','house','tent'];
const KP = ['Hoteles','Hostales','Lodges','Resorts','B&B','Departamentos','Cabañas','Campings'];
const AM = {w:['Wifi','wifi'],a:['Accesible','accessibility'],c:['Aire acondicionado','snowflake'],b:['Bar','martini'],p:['Piscina','waves'],d:['Desayuno','coffee'],e:['Estacionamiento','square-parking'],t:['Acepta tarjeta','credit-card'],m:['Admite mascotas','paw-print']};
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hospeda.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('hospeda.' + k, JSON.stringify(v)) } catch {} } };

let data, streets, peru, media;
try {
  [data, streets, peru, media] = await Promise.all(['hoteles','calles','peru','fotos'].map(f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw r.status; return r.json() })));
} catch (e) {
  $('count').textContent = 'No se pudieron cargar los hoteles. Revisa tu conexión y recarga la página.'; return;
}
// longitud/latitud -> plano (el mismo que usa scripts/build.py)
const WX = x => (x + 81.6) * 80, WY = y => (0.2 - y) * 80.96;
const H = data.rows.map((r, i) => ({ i, n: r[0], k: r[1], x: r[2], y: r[3], wx: WX(r[2]), wy: WY(r[3]), l: data.places[r[4]], r: data.regions[r[5]], a: r[6], w: r[7], t: r[8], s: r[9], am: r[10], src: r[11], rooms: r[12], ph: media.photos[i], id: norm(r[0]) + '@' + r[2].toFixed(3) + ',' + r[3].toFixed(3) }));
for (const h of H) h.f = norm(h.n + ' ' + h.l + ' ' + h.r + ' ' + h.a);
const km = (a, b, c, d) => Math.hypot((a - c) * Math.cos(b * Math.PI / 180), b - d) * 111.2;
const inDest = {}; for (const [id,, rad] of DEST) { const [x, y] = streets[id].c; inDest[id] = H.filter(h => km(x, y, h.x, h.y) <= rad) }
const place = h => h.l === h.r ? h.l : `${h.l}, ${h.r}`;
const dist = k => k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} m` : `${k.toFixed(1)} km`;

/* estado */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
const plus = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)) };
const today = iso(new Date());
let favs = new Set(store.get('fav', [])), S = { zone: '', kind: '', stars: '0', q: '', on: [], ...store.get('filtros', {}) };
let city = store.get('ciudad', 'cusco'), picked, res = [], shown = 20, act = null;
if (!streets[city]) city = 'cusco';
const saved = store.get('fechas', []);
$('in').min = today; $('in').value = saved[0] >= today ? saved[0] : plus(today, 14);
$('out').value = saved[1] > $('in').value ? saved[1] : plus($('in').value, 2);
const dates = () => {
  if (!$('in').value || $('in').value < today) $('in').value = today;
  $('out').min = plus($('in').value, 1); if (!$('out').value || $('out').value <= $('in').value) $('out').value = plus($('in').value, 1);
  const n = Math.round((new Date($('out').value) - new Date($('in').value)) / 864e5);
  $('nights').textContent = `Para ${n} ${n === 1 ? 'noche' : 'noches'}`; store.set('fechas', [$('in').value, $('out').value]);
};
$('in').onchange = $('out').onchange = dates; dates(); $('avail').onsubmit = e => e.preventDefault();

/* portada: pétalos, mapa en L */
$('dest').innerHTML = DEST.map(d => `<option value="${d[0]}">${d[1]}</option>`).join('');
$('petals').innerHTML = ['machupicchu','cusco','paracas','arequipa'].map((id, i) => { const d = DEST.find(d => d[0] === id); return `<button class="petal p${i + 1}" data-c="${id}" aria-pressed="false"><img src="img/${id}.jpg" alt="${d[3]}"><span>${d[1]}</span></button>` }).join('') +
 `<div class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="arc" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0"/></defs><g><text><textPath href="#arc" textLength="288">${fmt(H.length)} alojamientos en todo el Perú · </textPath></text></g><g style="animation:none" stroke="#f1f1ee" stroke-width="4" stroke-linecap="round">${[0,45,90,135].map(a => `<path d="M60 44V76" transform="rotate(${a} 60 60)"/>`).join('')}</g></svg></div>`;
function pickCity(id, say = true) {
  city = id; store.set('ciudad', id); $('dest').value = id;
  const d = DEST.find(d => d[0] === id), m = streets[id], L = inDest[id];
  document.querySelectorAll('.petal').forEach(p => p.setAttribute('aria-pressed', say && p.dataset.c === id));
  if (say) { const b = $('big'); b.textContent = d[1]; b.className = d[1].length > 11 ? 'l' : d[1].length > 6 ? 'm' : ''; void b.offsetWidth; b.classList.add('in') }
  $('n1').textContent = fmt(L.length); $('n2').textContent = fmt(L.filter(h => h.w).length);
  for (const a of ['w', 'a']) { const n = L.filter(h => h.am.includes(a)).length; $('c-' + a).textContent = n ? `Confirmado en ${n} de ${d[1]}` : `Sin datos en ${d[1]}` }
  $('streets').innerHTML = `<path d="${m.b}" fill="none" stroke="#fff" stroke-width="7"/><path d="${m.a}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="${m.a}" fill="none" stroke="#d2d3ce" stroke-width="1.5"/>` +
   m.n.map(([t, x, y, a]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" font-size="27" fill="#73736e" text-anchor="middle" dominant-baseline="central" stroke="#ececea" stroke-width="7" paint-order="stroke">${esc(t)}</text>`).join('') + '<path id="route" fill="none" stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>';
  picked = null; layoutCity();
}
let clipKey = '';
function layoutCity() {
  const el = $('ell'), W = el.clientWidth, Ht = el.clientHeight, m = streets[city]; if (!W) return;
  const av = document.querySelector('.avail').getBoundingClientRect(), g = 12, r = 26, w = av.width + g, h = av.height + g, bt = r;
  $('city').style.clipPath = `path("M${w + r} 0H${W - r}Q${W} 0 ${W} ${r}V${Ht - bt}Q${W} ${Ht} ${W - bt} ${Ht}H${bt}Q0 ${Ht} 0 ${Ht - bt}V${h + r}Q0 ${h} ${r} ${h}H${w - r}Q${w} ${h} ${w} ${h - r}V${r}Q${w} 0 ${w + r} 0Z")`;
  // el centro de la ciudad cae en la parte visible de la L
  const u = .6, v = .64, k = Math.max(2 * u * W / 1000, 2 * v * Ht / 1190), ox = u * W - 500 * k, oy = v * Ht - 595 * k, [cx, cy] = m.c;
  $('streets').setAttribute('viewBox', `${-ox / k} ${-oy / k} ${W / k} ${Ht / k}`);
  const P = (x, y) => [((x - cx + .0105) / .021 * 1000), ((cy + .0125 - y) / .021 * 1000)], px = p => [p[0] * k + ox, p[1] * k + oy];
  const free = ([X, Y]) => X > 20 && X < W - 20 && Y > 74 && Y < Ht - 96 && !(X < w + 16 && Y < h + 16);
  const pins = [];
  for (const q of inDest[city]) { const s = px(P(q.x, q.y)); if (free(s) && pins.every(p => Math.hypot(p.s[0] - s[0], p.s[1] - s[1]) > 40)) pins.push({ h: q, s }); if (pins.length > 13) break }
  let c = px(P(cx, cy)); if (!free(c)) c = null;
  if (!pins.some(p => p.h === picked)) picked = (pins.find(p => c && Math.hypot(p.s[0] - c[0], p.s[1] - c[1]) > 110) || pins[0])?.h;
  $('pins').innerHTML = (c ? `<span class="pin c" style="left:${c[0]}px;top:${c[1]}px" title="Centro"></span>` : '') + pins.map(p => `<button class="pin ${p.h === picked ? 'on' : ''}" data-h="${p.h.i}" style="left:${p.s[0]}px;top:${p.s[1]}px" aria-label="${esc(p.h.n)}" title="${esc(p.h.n)}"></button>`).join('');
  const sel = pins.find(p => p.h === picked), route = $('route');
  if (sel) {
    const a = P(cx, cy), b = P(sel.h.x, sel.h.y); route.setAttribute('d', c ? `M${a}L${b}` : '');
    $('dist').textContent = `${dist(km(cx, cy, sel.h.x, sel.h.y))} al centro`;
    $('selh').innerHTML = `<span><b>${esc(sel.h.n)}</b><small>${esc(sel.h.a || place(sel.h))}</small></span>${ico('arrow-up-right')}`; $('selh').onclick = () => open(sel.h);
  }
  $('selh').hidden = $('dist').hidden = !sel;
}
$('pins').onclick = e => { const b = e.target.closest('[data-h]'); if (b) { picked = H[b.dataset.h]; layoutCity(); $('pins').querySelector('.on')?.focus({ preventScroll: true }) } };
$('dest').onchange = e => pickCity(e.target.value);
$('petals').onclick = e => { const b = e.target.closest('[data-c]'); if (b) pickCity(b.dataset.c) };
$('today').onclick = () => { const L = H.filter(h => h.w && h.t && h.src === 3); open(L[Math.floor(Math.random() * L.length)]) };
const go = () => $('explorar').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
$('book').onclick = e => { e.preventDefault(); reset({ zone: 'd:' + city }); go() };
document.querySelectorAll('.feat').forEach(b => b.onclick = () => { reset({ zone: 'd:' + city, on: [b.dataset.am] }); go() });
$('allserv').onclick = () => { reset({ zone: 'd:' + city }); go(); $('tags').firstElementChild.focus({ preventScroll: true }) };
$('navfav').onclick = e => { e.preventDefault(); reset({ on: ['fav'] }); go() };

/* filtros */
$('zone').innerHTML = `<option value="">Todo el Perú</option><optgroup label="Destinos">${DEST.map(d => `<option value="d:${d[0]}">${d[1]}</option>`).join('')}</optgroup><optgroup label="Departamentos">${data.regions.map(r => `<option value="r:${esc(r)}">${esc(r)}</option>`).join('')}</optgroup>`;
$('kind').innerHTML = `<option value="">Todos los tipos</option>` + KP.map((k, i) => `<option value="${i}">${k}</option>`).join('');
const amUsed = Object.keys(AM).filter(a => H.filter(h => h.am.includes(a)).length > 9);
$('tags').innerHTML = [['fav', 'Guardados', 'heart'], ['web', 'Con web', 'globe'], ['tel', 'Con teléfono', 'phone'], ...amUsed.map(a => [a, ...AM[a]])].map(([k, t, i]) => `<button class="tag" data-t="${k}">${ico(i)}${t}</button>`).join('');
const sync = () => { $('q').value = S.q; $('zone').value = S.zone; if ($('zone').selectedIndex < 0) $('zone').value = S.zone = ''; $('kind').value = S.kind; $('stars').value = S.stars; document.querySelectorAll('.tag').forEach(t => t.setAttribute('aria-pressed', S.on.includes(t.dataset.t))) };
function reset(o = {}) { S = { zone: '', kind: '', stars: '0', q: '', on: [], ...o }; sync(); run(true) }
function run(fit) {
  let L = S.zone[0] === 'd' ? inDest[S.zone.slice(2)] : S.zone ? H.filter(h => h.r === S.zone.slice(2)) : H;
  const q = norm(S.q).split(/\s+/).filter(Boolean), on = S.on;
  res = L.filter(h => (S.kind === '' || h.k === +S.kind) && h.s >= +S.stars && q.every(w => h.f.includes(w)) && on.every(t => t === 'fav' ? favs.has(h.id) : t === 'web' ? h.w : t === 'tel' ? h.t : h.am.includes(t)));
  shown = 20; act = null; store.set('filtros', S); paint(); if (fit) frame(); else draw();
  $('clear').hidden = !(S.q || S.zone || S.kind !== '' || S.stars !== '0' || on.length);
}
const stars = h => h.s ? `<span title="${h.s} estrellas"><span class="vh">${h.s} estrellas</span>${ico('star', 'star')}${h.s}</span>` : '';
function row(h) {
  const am = [...h.am].map(a => `<span title="${AM[a][0]}">${ico(AM[a][1])}<span class="vh">${AM[a][0]}</span></span>`).join('');
  return `<li class="row" data-i="${h.i}"><button class="go">${h.ph ? `<img src="img/${h.ph}.jpg" alt="" loading="lazy">` : `<i>${ico(KI[h.k])}</i>`}<span><b>${esc(h.n)}</b><small>${data.kinds[h.k]} en ${esc(place(h))}${h.a ? '. ' + esc(h.a) : ''}</small>${h.s || am ? `<span class="meta">${stars(h)}<em>${am}</em></span>` : ''}</span></button><button class="fav" aria-pressed="${favs.has(h.id)}" aria-label="Guardar ${esc(h.n)}">${ico('heart')}</button></li>`;
}
function paint() {
  $('count').innerHTML = `<b>${fmt(res.length)}</b> ${res.length === 1 ? 'alojamiento' : 'alojamientos'}`;
  const f = S.on.includes('fav') && !favs.size;
  $('list').innerHTML = res.length ? res.slice(0, shown).map(row).join('') : `<li class="empty"><b>${f ? 'Aún no guardas hoteles' : 'Nada coincide con esos filtros'}</b>${f ? 'Toca el corazón de un hotel y aparecerá aquí.' : 'Quita algún servicio o busca en todo el Perú.'}<br><button id="e0">${f ? 'Ver todos los hoteles' : 'Quitar filtros'}</button></li>`;
  if ($('e0')) $('e0').onclick = () => reset();
  $('more').hidden = shown >= res.length; $('more').textContent = `Mostrar ${Math.min(20, res.length - shown)} más`;
}
$('more').onclick = () => { const n = shown; shown += 20; paint(); $('list').children[n]?.querySelector('.go').focus({ preventScroll: true }) };
$('clear').onclick = () => reset();
let tm; $('q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value; run(true) }, 160) };
for (const k of ['zone', 'kind', 'stars']) $(k).onchange = e => { S[k] = e.target.value; run(true) };
$('tags').onclick = e => { const t = e.target.closest('.tag'); if (!t) return; const k = t.dataset.t; S.on = S.on.includes(k) ? S.on.filter(x => x !== k) : [...S.on, k]; sync(); run(true) };
function fav(h) { favs.has(h.id) ? favs.delete(h.id) : favs.add(h.id); store.set('fav', [...favs]) }
$('list').onclick = e => { const li = e.target.closest('[data-i]'); if (!li) return; const h = H[li.dataset.i], f = e.target.closest('.fav'); if (f) { fav(h); f.setAttribute('aria-pressed', favs.has(h.id)); draw() } else if (e.target.closest('.go')) open(h) };
$('list').onpointerover = e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse' && act !== H[li.dataset.i]) { act = H[li.dataset.i]; draw() } };

/* mapa */
const cv = $('map'), cx2 = cv.getContext('2d'), regs = Object.entries(peru).map(([n, d]) => [n, new Path2D(d)]);
const roads = DEST.map(([id]) => { const m = streets[id]; return { m, a: new Path2D(m.a), b: new Path2D(m.b), x: WX(m.c[0] - .0105), y: WY(m.c[1] + .0125) } });
const labels = data.regions.map(r => { const L = H.filter(h => h.r === r), mid = a => a.sort((p, q) => p - q)[a.length >> 1]; return [r, mid(L.map(h => h.wx)), mid(L.map(h => h.wy))] });
let V = { x: 0, y: 0, k: 1 }, pend = 0;
const draw = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; paintMap() }) };
function paintMap() {
  const w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!w) return;
  if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D) }
  const c = cx2, k = V.k; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h);
  c.setTransform(D * k, 0, 0, D * k, -V.x * k * D, -V.y * k * D); c.lineJoin = 'round';
  const zr = S.zone[0] === 'r' ? S.zone.slice(2) : '';
  for (const [n, p] of regs) { c.fillStyle = n === zr ? '#fff' : '#f1f1ee'; c.fill(p); c.strokeStyle = '#c3c4be'; c.lineWidth = 1 / k; c.stroke(p) }
  if (k > 60) for (const r of roads) { if (r.x > V.x + w / k || r.y > V.y + h / k || r.x + 1.7 < V.x || r.y + 2.1 < V.y) continue; c.save(); c.translate(r.x, r.y); c.scale(.00168, .0017); c.strokeStyle = '#cfd0ca'; c.lineWidth = 4; c.stroke(r.b); c.strokeStyle = '#b9bab3'; c.lineWidth = 9; c.stroke(r.a); c.restore() }
  c.setTransform(D, 0, 0, D, 0, 0);
  const rad = Math.min(6, 1.5 + Math.log2(k + 1) * .55 + (res.length < 400 ? 1.2 : 0)); c.fillStyle = '#1b1b1b'; c.globalAlpha = res.length > 4000 && k < 4 ? .55 : .85; c.beginPath();
  for (const q of res) { const X = (q.wx - V.x) * k, Y = (q.wy - V.y) * k; if (X < -9 || Y < -9 || X > w + 9 || Y > h + 9) continue; c.moveTo(X + rad, Y); c.arc(X, Y, rad, 0, 7) } c.fill(); if (res.length < 2500) { c.strokeStyle = '#f1f1ee'; c.lineWidth = 1.2; c.stroke() } c.globalAlpha = 1;
  c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#f1f1ee'; c.fillStyle = '#1b1b1b'; c.font = '500 13px "Host Grotesk",Arial,sans-serif';
  const put = [], lab = (t, x, y) => { const X = (x - V.x) * k, Y = (y - V.y) * k, m = c.measureText(t).width / 2 + 4; if (X < m || X > w - m || Y < 16 || Y > h - 34 || put.some(p => Math.abs(p[0] - X) < p[2] + m && Math.abs(p[1] - Y) < 20)) return; put.push([X, Y, m]); c.strokeText(t, X, Y); c.fillText(t, X, Y) };
  if (k > 9) for (const [id, n] of DEST) lab(n, WX(streets[id].c[0]), WY(streets[id].c[1]) - 14 / k);
  if (k < 40) for (const l of labels) lab(l[0], l[1], l[2] - 10 / k);
  if (act) { const X = (act.wx - V.x) * k, Y = (act.wy - V.y) * k; c.beginPath(); c.arc(X, Y, 10, 0, 7); c.fillStyle = '#cbe86b'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 5; c.fill(); c.stroke();
    const t = $('tip'); t.hidden = X < 0 || Y < 40 || X > w || Y > h; t.textContent = act.n; const m = Math.min(130, act.n.length * 4 + 14); t.style.left = Math.max(m, Math.min(w - m, X)) + 'px'; t.style.top = Y + 'px' } else $('tip').hidden = true;
  $('hint').textContent = k > 30 ? '' : matchMedia('(pointer:coarse)').matches ? 'Usa los botones para acercar y toca un punto' : 'Acerca con los botones o Ctrl y la rueda. Haz clic en un punto.';
}
function frame() {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; let x0 = 0, x1 = 1050, y0 = 0, y1 = 1500;
  if (res.length && (S.zone || S.q || res.length < 300)) { const X = res.map(r => r.wx).sort((a, b) => a - b), Y = res.map(r => r.wy).sort((a, b) => a - b), a = Math.floor(X.length * (S.zone[0] === 'd' ? .09 : .01)), b = X.length - 1 - a; x0 = X[a]; x1 = X[b]; y0 = Y[a]; y1 = Y[b] }
  else if (res.length) { x0 = 10; x1 = 1040; y0 = 5; y1 = 1500 }
  const k = Math.max(.1, Math.min(300, (w - 50) / Math.max(.2, x1 - x0), (h - 70) / Math.max(.2, y1 - y0))); V = { k, x: (x0 + x1) / 2 - w / k / 2, y: (y0 + y1) / 2 - h / k / 2 }; draw();
}
function zoom(f, X = cv.clientWidth / 2, Y = cv.clientHeight / 2) { const k = Math.max(.25, Math.min(900, V.k * f)); V.x += X / V.k - X / k; V.y += Y / V.k - Y / k; V.k = k; draw() }
$('zi').onclick = () => zoom(2); $('zo').onclick = () => zoom(.5); $('zr').onclick = frame;
cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .005), e.offsetX, e.offsetY) }, { passive: false });
const hit = (X, Y, R) => { let b = null, m = R; for (const q of res) { const d = Math.hypot((q.wx - V.x) * V.k - X, (q.wy - V.y) * V.k - Y); if (d < m) { m = d; b = q } } return b };
let dr = null;
cv.onpointerdown = e => { dr = { x: e.offsetX, y: e.offsetY, vx: V.x, vy: V.y, mv: 0 }; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId) };
cv.onpointermove = e => { if (dr) { const dx = e.offsetX - dr.x, dy = e.offsetY - dr.y; dr.mv = Math.max(dr.mv, Math.hypot(dx, dy)); if (dr.mv > 4) { cv.classList.add('drag'); V.x = dr.vx - dx / V.k; V.y = dr.vy - dy / V.k; draw() } } else { const h = hit(e.offsetX, e.offsetY, 12); cv.style.cursor = h ? 'pointer' : ''; if (h !== act) { act = h; draw() } } };
cv.onpointerup = e => { if (dr && dr.mv < 6) { const h = hit(e.offsetX, e.offsetY, e.pointerType === 'mouse' ? 12 : 22); if (h) { act = h; draw(); open(h) } } dr = null; cv.classList.remove('drag') };
cv.onpointercancel = () => { dr = null; cv.classList.remove('drag') };

/* ficha */
const dlg = $('dlg');
function open(h) {
  const q = encodeURIComponent(`${h.n} ${h.l} Perú`), bk = `https://www.booking.com/searchresults.es.html?ss=${q}&checkin=${$('in').value}&checkout=${$('out').value}&group_adults=2`;
  const near = H.filter(o => o !== h && Math.abs(o.x - h.x) < .03 && Math.abs(o.y - h.y) < .03).map(o => [km(h.x, h.y, o.x, o.y), o]).sort((a, b) => a[0] - b[0]).slice(0, 4);
  const cr = h.ph && media.credits.find(c => c.f === h.ph), dd = s => s.split('-').reverse().slice(0, 2).join('/');
  const A = (u, i, t, s, c = '') => `<a class="act ${c}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ico(i)}<span>${t}<small>${esc(s)}</small></span>${ico('arrow-up-right')}</a>`;
  dlg.innerHTML = `<div class="dtop">${h.ph ? `<img src="img/${h.ph}.jpg" alt="Foto de ${esc(h.n)}"><span class="cr">Foto: ${esc(cr.by)}, ${esc(cr.l)}</span>` : '<canvas></canvas>'}<button class="round" id="dx" aria-label="Cerrar">${ico('x')}</button></div><div class="db"><h2 id="dn">${esc(h.n)}</h2><p class="sub">${data.kinds[h.k]} en ${esc(place(h))}${h.a ? '<br>' + esc(h.a) : ''}</p>
  ${h.s || h.am || h.rooms ? `<ul class="serv">${h.s ? `<li>${ico('star', 'star')}${h.s} estrellas</li>` : ''}${h.rooms ? `<li>${ico('bed-double')}${h.rooms} habitaciones</li>` : ''}${[...h.am].map(a => `<li>${ico(AM[a][1])}${AM[a][0]}</li>`).join('')}</ul>` : ''}
  <div class="acts">${h.w ? A(h.w, 'globe', 'Reservar en su web', h.w.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], 'main') : ''}${A(bk, 'search', 'Buscar precio en Booking', `Del ${dd($('in').value)} al ${dd($('out').value)}, 2 personas`, h.w ? '' : 'main')}${h.t ? `<a class="act" href="tel:${esc(h.t)}">${ico('phone')}<span>${esc(h.t.replace(/^\+51(9\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3').replace(/^\+51(1)(\d{3})(\d{4})$/, '+51 $1 $2 $3').replace(/^\+51(\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3'))}<small>Llamar</small></span></a>` : ''}${A(`https://www.google.com/maps/search/?api=1&query=${q}`, 'map-pin', 'Cómo llegar', 'Abrir en Google Maps')}<button class="act" id="df">${ico('heart')}<span></span></button></div>
  <p class="note">Datos de ${h.src === 3 ? 'Overture Maps y OpenStreetMap' : h.src === 1 ? 'Overture Maps' : 'OpenStreetMap'}. Confirma con el alojamiento antes de pagar.</p>
  ${near.length ? `<h3>A pocos pasos</h3><div class="nb">${near.map(([d, o]) => `<button data-n="${o.i}"><span>${esc(o.n)}</span><small>${dist(d)}</small></button>`).join('')}</div>` : ''}</div>`;
  const df = $('df'), pf = () => { df.querySelector('span').textContent = favs.has(h.id) ? 'Guardado. Toca para quitar' : 'Guardar'; df.querySelector('.i').style.cssText = favs.has(h.id) ? 'fill:var(--rose);color:var(--rose)' : '' }; pf();
  df.onclick = () => { fav(h); pf(); const b = document.querySelector(`.row[data-i="${h.i}"] .fav`); if (b) b.setAttribute('aria-pressed', favs.has(h.id)) };
  $('dx').onclick = () => dlg.close(); dlg.querySelectorAll('[data-n]').forEach(b => b.onclick = () => open(H[b.dataset.n]));
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('dx').focus();
  const m = dlg.querySelector('canvas'); if (m) mini(m, h);
}
function mini(m, h) {
  const w = m.clientWidth, t = m.clientHeight, c = m.getContext('2d'), rd = roads.find(r => h.wx > r.x && h.wx < r.x + 1.68 && h.wy > r.y && h.wy < r.y + 2.02), k = rd ? 480 : 14, X = h.wx - w / k / 2, Y = h.wy - t / k / 2;
  m.width = w * 2; m.height = t * 2; c.setTransform(2 * k, 0, 0, 2 * k, -X * k * 2, -Y * k * 2); c.fillStyle = '#d9dad6'; c.fillRect(X, Y, w / k, t / k); for (const [, p] of regs) { c.fillStyle = '#ececea'; c.fill(p); c.lineWidth = 1 / k; c.strokeStyle = '#b9bab3'; c.stroke(p) }
  if (rd) { c.save(); c.translate(rd.x, rd.y); c.scale(.00168, .0017); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(rd.b); c.lineWidth = 14; c.stroke(rd.a); c.restore() }
  c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#6b6b66'; c.beginPath(); for (const o of H) { const x = (o.wx - X) * k, y = (o.wy - Y) * k; if (o !== h && x > 0 && y > 0 && x < w && y < t) { c.moveTo(x + 3, y); c.arc(x, y, 3, 0, 7) } } c.fill();
  c.beginPath(); c.arc(w / 2, t / 2, 12, 0, 7); c.fillStyle = '#cbe86b'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#1b1b1b'; c.stroke();
}
dlg.onclick = e => { if (e.target === dlg) dlg.close() }; dlg.onclose = () => { if (S.on.includes('fav')) run() };

/* destinos, fotos, créditos */
$('rail').innerHTML = DEST.map(d => `<button class="dest" data-c="${d[0]}"><img src="img/${d[0]}.jpg" alt="${d[3]}" loading="lazy"><b>${d[1]}</b><span>${fmt(inDest[d[0]].length)} alojamientos</span></button>`).join('');
$('rail').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { reset({ zone: 'd:' + b.dataset.c }); go() } };
const slide = n => { const c = $('rail'), s = c.firstElementChild.offsetWidth + 14; c.scrollTo({ left: Math.round(c.scrollLeft / s + n) * s, behavior: calm ? 'auto' : 'smooth' }) };
$('rp').onclick = () => slide(-2); $('rn').onclick = () => slide(2); $('rail').onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); slide(e.key === 'ArrowRight' ? 1 : -1) } };
$('gal').innerHTML = ['h-country-club','h-nazarenas','h-delfines','h-jw-marriott','h-maury','h-bolivar','h-monasterio','h-sheraton','h-ucayali-river','h-revash','h-jw-marriott-cusco','h-turistas'].map(p => H.find(h => h.ph === p)).filter(Boolean).map(h => `<button class="g" data-i="${h.i}"><img src="img/${h.ph}.jpg" alt="${esc(h.n)}" loading="lazy"><span>${esc(h.n)}<small>${esc(place(h))}</small></span></button>`).join('');
$('gal').onclick = e => { const b = e.target.closest('[data-i]'); if (b) open(H[b.dataset.i]) };
$('cred').innerHTML = media.credits.map(c => `<li><a href="${esc(c.u)}" target="_blank" rel="noopener noreferrer">${esc(c.t)}</a>, ${esc(c.by)}, ${c.lu ? `<a href="${esc(c.lu)}" target="_blank" rel="noopener noreferrer">${esc(c.l)}</a>` : esc(c.l)}</li>`).join('');

pickCity(city, false); sync(); run(true);
let lw = 0; const ro = new ResizeObserver(() => { layoutCity(); if (cv.clientWidth !== lw) { lw = cv.clientWidth; frame() } else draw() }); ro.observe($('ell')); ro.observe(cv);
document.fonts?.ready.then(draw);
})();
