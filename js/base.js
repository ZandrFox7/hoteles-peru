// Lo que comparten todas las páginas: datos, guardados, fechas, filas de hotel, pie y desplazamiento
export const ROOT = new URL('../', import.meta.url).href;
export const $ = i => document.getElementById(i);
export const fmt = n => n.toLocaleString('en-US');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ico = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const DEST = [['cusco','Cusco',5,'Fuente e iglesia de la Compañía en la Plaza de Armas del Cusco'],['machupicchu','Machu Picchu',3,'Ciudadela de Machu Picchu'],['arequipa','Arequipa',6,'Catedral de Arequipa'],['miraflores','Miraflores',2,'Acantilados verdes de la Costa Verde en Miraflores'],['paracas','Paracas',8,'Acantilado y mar en la Reserva Nacional de Paracas'],['mancora','Máncora',6,'Playa de Máncora'],['puno','Puno',6,'Puno y el lago Titicaca'],['huaraz','Huaraz',5,'Huaraz con nevados al fondo'],['iquitos','Iquitos',8,'Selva con neblina cerca de Iquitos'],['trujillo','Trujillo',6,'Muelle de Huanchaco, en Trujillo'],['urubamba','Urubamba',5,'Urubamba desde lo alto, en el Valle Sagrado'],['lima','Centro de Lima',2.5,'Plaza Mayor de Lima']];
export const KI = ['hotel','backpack','trees','umbrella','coffee','building-2','house','tent'];
export const KP = ['Hoteles','Hostales','Lodges','Resorts','B&B','Departamentos','Cabañas','Campings'];
export const AM = {w:['Wifi','wifi'],a:['Accesible','accessibility'],c:['Aire acondicionado','snowflake'],b:['Bar','martini'],p:['Piscina','waves'],d:['Desayuno','coffee'],e:['Estacionamiento','square-parking'],t:['Acepta tarjeta','credit-card'],m:['Admite mascotas','paw-print']};
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hospeda.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('hospeda.' + k, JSON.stringify(v)) } catch {} } };


/* pie y desplazamiento: funcionan sin esperar a los datos */
// rueda con inercia; el táctil y quien pide menos movimiento conservan el nativo
export const lenis = !calm && window.Lenis ? new Lenis({ autoRaf: true, lerp: .09 }) : null;
document.querySelector('.up').onclick = e => { e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 1.4 }) : scrollTo({ top: 0 }) };
$('word').innerHTML = [...'Hospeda'].map(c => `<span>${c}</span>`).join('');
if (matchMedia('(hover:hover)').matches && !calm) {
  const pie = $('pie'), fly = $('fly'), L = [...$('word').children], p = { x: 0, y: 0, tx: 0, ty: 0, on: false, id: 0 };
  fly.hidden = false;
  const tick = () => { const dx = p.tx - p.x, dy = p.ty - p.y; p.x += dx * .13; p.y += dy * .13; fly.style.transform = `translate(${p.x}px,${p.y}px) rotate(${Math.max(-9, Math.min(9, dx * .05))}deg)`; p.id = p.on || Math.abs(dx) + Math.abs(dy) > .5 ? requestAnimationFrame(tick) : 0 };
  const hide = () => { p.on = false; fly.classList.remove('on') };
  $('fgo').onpointermove = e => {
    const b = e.target.closest('[data-c]'); if (!b) return hide();
    const r = pie.getBoundingClientRect(), q = b.getBoundingClientRect(), w = fly.offsetWidth, h = fly.offsetHeight, right = q.right + 30 + w < r.right - 12;
    // al costado del nombre, sin taparlo, y acompañando al cursor
    p.tx = (right ? q.right + 18 : q.left - w - 30) - r.left + (e.clientX - q.left) / q.width * 16; p.ty = Math.max(10, e.clientY - r.top - h * .5);
    if (!p.on) { p.x = p.tx; p.y = p.ty + 40; p.on = true; fly.classList.add('on') }
    const src = `${ROOT}img/${b.dataset.c}.jpg`; if (fly.getAttribute('src') !== src) fly.src = src;
    if (!p.id) p.id = requestAnimationFrame(tick);
  };
  $('fgo').onpointerleave = hide; addEventListener('scroll', hide, { passive: true });
  $('word').onpointermove = e => { for (const l of L) { const r = l.getBoundingClientRect(); l.style.setProperty('--p', Math.max(0, 1 - Math.abs(e.clientX - r.left - r.width / 2) / (r.width * 1.5)).toFixed(2)) } };
  $('word').onpointerleave = () => L.forEach(l => l.style.setProperty('--p', 0));
}

/* guardados */
export let favs = new Set(store.get('fav', []));
const badge = () => document.querySelectorAll('.nfav').forEach(b => { b.textContent = favs.size; b.hidden = !favs.size });
export function toggleFav(id) { favs.has(id) ? favs.delete(id) : favs.add(id); store.set('fav', [...favs]); badge(); return favs.has(id) }
addEventListener('storage', e => { if (e.key === 'hospeda.fav') { favs = new Set(store.get('fav', [])); badge() } });
badge();

/* fechas */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
const plus = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)) };
export function bindDates(a, b, cb) {
  const today = iso(new Date()), sv = store.get('fechas', []); a.min = today;
  a.value = sv[0] >= today ? sv[0] : plus(today, 14); b.value = sv[1] > a.value ? sv[1] : plus(a.value, 2);
  const f = () => { if (!a.value || a.value < today) a.value = today; b.min = plus(a.value, 1); if (!b.value || b.value <= a.value) b.value = b.min;
    store.set('fechas', [a.value, b.value]); cb(Math.round((new Date(b.value) - new Date(a.value)) / 864e5)) };
  a.onchange = b.onchange = f; f();
}

/* datos */
const get = f => fetch(`${ROOT}data/${f}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json() });
let data, S, P, M;
try { [data, S, P, M] = await Promise.all(['hoteles', 'calles', 'peru', 'fotos'].map(get)) }
catch (e) { document.querySelectorAll('[data-wait]').forEach(n => n.textContent = 'No se pudieron cargar los hoteles. Revisa tu conexión y recarga la página.'); throw e }
export const streets = S, peru = P, media = M, regions = data.regions, kinds = data.kinds;
export const WX = x => (x + 81.6) * 80, WY = y => (0.2 - y) * 80.96;
export const H = data.rows.map((r, i) => ({ i, n: r[0], k: r[1], x: r[2], y: r[3], wx: WX(r[2]), wy: WY(r[3]), l: data.places[r[4]], r: data.regions[r[5]], a: r[6], w: r[7], t: r[8], s: r[9], am: r[10], src: r[11], rooms: r[12], ph: media.photos[i], id: norm(r[0]) + '@' + r[2].toFixed(3) + ',' + r[3].toFixed(3) }));
for (const h of H) h.f = norm(h.n + ' ' + h.l + ' ' + h.r + ' ' + h.a);
export const km = (a, b, c, d) => Math.hypot((a - c) * Math.cos(b * Math.PI / 180), b - d) * 111.2;
export const inDest = {}; for (const [id,, rad] of DEST) { const [x, y] = streets[id].c; inDest[id] = H.filter(h => km(x, y, h.x, h.y) <= rad) }
export const place = h => h.l === h.r ? h.l : `${h.l}, ${h.r}`;
export const dist = k => k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} m` : `${k.toFixed(1)} km`;


/* filas */
export const urlOf = h => `${ROOT}hotel.html?id=${encodeURIComponent(h.id)}`;
const stars = h => h.s ? `<span title="${h.s} estrellas"><span class="vh">${h.s} estrellas</span>${ico('star', 'star')}${h.s}</span>` : '';
export function row(h) {
  const am = [...h.am].map(a => `<span title="${AM[a][0]}">${ico(AM[a][1])}<span class="vh">${AM[a][0]}</span></span>`).join('');
  return `<li class="row" data-i="${h.i}"><a class="go" href="${esc(urlOf(h))}">${h.ph ? `<img src="${ROOT}img/${h.ph}.jpg" alt="" loading="lazy">` : `<i>${ico(KI[h.k])}</i>`}<span><b>${esc(h.n)}</b><small>${data.kinds[h.k]} en ${esc(place(h))}${h.a ? '. ' + esc(h.a) : ''}</small>${h.s || am ? `<span class="meta">${stars(h)}<em>${am}</em></span>` : ''}</span></a><button class="fav" aria-pressed="${favs.has(h.id)}" aria-label="Guardar ${esc(h.n)}">${ico('heart')}</button></li>`;
}
export const listFav = (el, cb) => el.addEventListener('click', e => { const f = e.target.closest('.fav'); if (!f) return; const h = H[f.closest('[data-i]').dataset.i]; f.setAttribute('aria-pressed', toggleFav(h.id)); cb?.(h) });
