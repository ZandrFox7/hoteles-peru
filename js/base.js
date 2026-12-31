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
// destinos del pie: la foto cambia en un panel fijo, sin mover ni tapar los enlaces
{ const go = $('fgo'), pv = $('fpv'), cap = pv.querySelector('b'), im = {}; let now, tm;
  const ver = a => { const c = a.dataset.c; if (c === now) return; now = c; pv.href = a.href; cap.textContent = a.querySelector('span').textContent;
    go.querySelectorAll('a').forEach(x => x.classList.toggle('ve', x === a));
    const i = im[c] ??= pv.insertBefore(Object.assign(new Image(), { src: `${ROOT}img/${c}.jpg`, alt: '' }), pv.lastElementChild);
    i.decode().catch(() => {}).then(() => { if (now === c) for (const k in im) im[k].classList.toggle('on', k === c) }) };
  go.addEventListener('pointerover', e => { const a = e.target.closest('a'); clearTimeout(tm); if (a && e.pointerType === 'mouse') tm = setTimeout(ver, 60, a) });
  go.addEventListener('focusin', e => ver(e.target.closest('a')));
  new IntersectionObserver((r, o) => { if (r.some(x => x.isIntersecting)) { o.disconnect(); if (!now && pv.offsetWidth) ver(go.querySelector(`a:not([href$="/${document.body.dataset.id}.html"])`)) } }, { rootMargin: '400px' }).observe($('pie'));
}
if (matchMedia('(hover:hover)').matches && !calm) {
  const L = [...$('word').children];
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
// pantalla de carga: un pétalo por archivo; en las demás páginas, solo un hilo arriba si los datos tardan
const raiz = document.documentElement, entra = raiz.classList.contains('cargando'), petalos = document.querySelectorAll('#carga path'), hilo = $('hilo'), pausa = ms => new Promise(r => setTimeout(r, ms));
let listos = 0, cola = Promise.resolve();
const avanza = () => { const n = ++listos; hilo.style.setProperty('--h', n / 4); if (entra) cola = cola.then(() => { petalos[n - 1]?.classList.add('ok'); return pausa(calm ? 0 : 170) }) };
const tarda = entra ? 0 : setTimeout(() => hilo.classList.add('on'), 250);
const termina = () => { clearTimeout(tarda); hilo.classList.add('fin'); if (entra) cola.then(() => pausa(calm ? 0 : 380)).then(() => { $('carga').classList.add('sale'); return pausa(calm ? 0 : 750) }).then(() => raiz.classList.remove('cargando')) };
const get = f => fetch(`${ROOT}data/${f}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json() }).then(d => (avanza(), d));
let data, S, P, M;
try { [data, S, P, M] = await Promise.all(['hoteles', 'calles', 'peru', 'fotos'].map(get)) }
catch (e) { termina(); document.querySelectorAll('[data-wait]').forEach(n => n.textContent = 'No se pudieron cargar los hoteles. Revisa tu conexión y recarga la página.'); throw e }
termina();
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
export const telf = t => t.replace(/^\+51(9\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3').replace(/^\+51(1)(\d{3})(\d{4})$/, '+51 $1 $2 $3').replace(/^\+51(\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3');
// tarjeta de hotel: el número es el mismo que lleva en el mapa
export function row(h, i, extra = '') {
  const am = [...h.am].map(a => `<li>${ico(AM[a][1])}${AM[a][0]}</li>`);
  return `<li class="ho" data-i="${h.i}"><span class="num" aria-hidden="true">${i + 1}</span><div class="hb"><a class="go" href="${esc(urlOf(h))}">${esc(h.n)}</a>
<p class="hd"><span>${data.kinds[h.k]}</span>${h.s ? `<span class="est"><span class="vh">${h.s} estrellas</span>${ico('star', 'star').repeat(h.s)}</span>` : ''}<span>${esc(place(h))}</span></p>${h.a || extra ? `<p class="ha">${h.a && extra ? `${esc(h.a.replace(/[.,\s]+$/, ''))}, ${extra}` : esc(h.a) || extra[0].toUpperCase() + extra.slice(1)}</p>` : ''}
${am.length ? `<ul class="hs">${am.slice(0, 4).join('')}${am.length > 4 ? `<li>y ${am.length - 4} más</li>` : ''}</ul>` : ''}<div class="hx">${h.w ? `<a href="${esc(h.w)}" target="_blank" rel="noopener noreferrer" aria-label="Web oficial de ${esc(h.n)}">${ico('globe')}Web oficial</a>` : ''}${h.t ? `<a href="tel:${esc(h.t)}" aria-label="Llamar a ${esc(h.n)}">${ico('phone')}${esc(telf(h.t))}</a>` : ''}${h.w || h.t ? '' : '<span>Sin contacto registrado</span>'}</div></div>${h.ph ? `<img src="${ROOT}img/${h.ph}.jpg" alt="" loading="lazy">` : ''}<button class="fav" aria-pressed="${favs.has(h.id)}" aria-label="Guardar ${esc(h.n)}">${ico('heart')}</button></li>`;
}
export const listFav = (el, cb) => el.addEventListener('click', e => { const f = e.target.closest('.fav'); if (!f) return; const h = H[f.closest('[data-i]').dataset.i]; f.setAttribute('aria-pressed', toggleFav(h.id)); cb?.(h) });
