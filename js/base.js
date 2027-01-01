// Lo que comparten todas las páginas: datos por zonas, guardados, fechas, filas de hotel, pie y desplazamiento
export const ROOT = new URL('../', import.meta.url).href;
export const $ = i => document.getElementById(i);
export const fmt = n => n.toLocaleString('en-US');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ico = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// destinos con ficha, foto y calles propias: id, nombre, radio en km, texto de la foto, país, longitud y latitud
export const DEST = [
  ['paris', 'París', 5, 'París y la Torre Eiffel desde la torre Saint-Jacques', 'FR', 2.347, 48.858],
  ['roma', 'Roma', 5, 'Coliseo de Roma', 'IT', 12.48, 41.898],
  ['londres', 'Londres', 5, 'Parlamento y Big Ben, en Londres', 'GB', -0.127, 51.51],
  ['madrid', 'Madrid', 4, 'Tejados de Madrid', 'ES', -3.7036, 40.4168],
  ['barcelona', 'Barcelona', 4, 'Barcelona desde el aire, con la Sagrada Familia', 'ES', 2.17, 41.387],
  ['estambul', 'Estambul', 5, 'Mezquita Azul de Estambul', 'TR', 28.977, 41.007],
  ['nueva-york', 'Nueva York', 6, 'Manhattan desde el aire, en Nueva York', 'US', -73.985, 40.756],
  ['cancun', 'Cancún', 12, 'Playa de Cancún', 'MX', -86.826, 21.16],
  ['ciudad-de-mexico', 'Ciudad de México', 6, 'Ciudad de México desde el aire', 'MX', -99.14, 19.433],
  ['buenos-aires', 'Buenos Aires', 6, 'Plaza del Congreso de Buenos Aires', 'AR', -58.3816, -34.6037],
  ['rio', 'Río de Janeiro', 8, 'Cristo Redentor y la bahía de Río de Janeiro', 'BR', -43.185, -22.968],
  ['cartagena', 'Cartagena', 5, 'Cartagena de Indias desde el cerro de la Popa', 'CO', -75.549, 10.424],
  ['santiago', 'Santiago', 6, 'Santiago de Chile y los Andes', 'CL', -70.65, -33.44],
  ['tokio', 'Tokio', 8, 'Rascacielos de Shinjuku y el monte Fuji, en Tokio', 'JP', 139.767, 35.681],
  ['bangkok', 'Bangkok', 8, 'Wat Arun, en Bangkok', 'TH', 100.495, 13.752],
  ['marrakech', 'Marrakech', 5, 'Mezquita Kutubía de Marrakech', 'MA', -7.989, 31.628],
  ['cusco', 'Cusco', 5, 'Fuente e iglesia de la Compañía en la Plaza de Armas del Cusco', 'PE', -71.9785, -13.5165],
  ['machupicchu', 'Machu Picchu', 3, 'Ciudadela de Machu Picchu', 'PE', -72.5245, -13.1548],
  ['arequipa', 'Arequipa', 6, 'Catedral de Arequipa', 'PE', -71.5365, -16.399],
  ['miraflores', 'Miraflores', 2, 'Acantilados verdes de la Costa Verde en Miraflores', 'PE', -77.03, -12.1215],
  ['paracas', 'Paracas', 8, 'Acantilado y mar en la Reserva Nacional de Paracas', 'PE', -76.2505, -13.8365],
  ['mancora', 'Máncora', 6, 'Playa de Máncora', 'PE', -81.046, -4.107],
  ['puno', 'Puno', 6, 'Puno y el lago Titicaca', 'PE', -70.0275, -15.8405],
  ['huaraz', 'Huaraz', 5, 'Huaraz con nevados al fondo', 'PE', -77.529, -9.529],
  ['iquitos', 'Iquitos', 8, 'Selva con neblina cerca de Iquitos', 'PE', -73.245, -3.749],
  ['trujillo', 'Trujillo', 6, 'Muelle de Huanchaco, en Trujillo', 'PE', -79.029, -8.1115],
  ['urubamba', 'Urubamba', 5, 'Urubamba desde lo alto, en el Valle Sagrado', 'PE', -72.116, -13.306],
  ['lima', 'Centro de Lima', 2.5, 'Plaza Mayor de Lima', 'PE', -77.034, -12.048]
];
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
// junto al identificador se guarda una copia de la fila, para mostrarla sin volver a pedir la zona entera
export const copias = () => store.get('favd', {});
export function toggleFav(h) { const d = copias(); if (favs.has(h.id)) { favs.delete(h.id); delete d[h.id] } else { favs.add(h.id); if (!h.corto) d[h.id] = { n: h.n, k: h.k, x: h.x, y: h.y, l: h.l, r: h.r, c: h.c, a: h.a, w: h.w, t: h.t, s: h.s, am: h.am, src: h.src, rooms: h.rooms, ph: h.ph } }
  store.set('fav', [...favs]); store.set('favd', d); badge(); return favs.has(h.id) }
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
// pantalla de carga: los pétalos se encienden con cada archivo; en las demás páginas, solo un hilo arriba si los datos tardan
const raiz = document.documentElement, entra = raiz.classList.contains('cargando'), petalos = document.querySelectorAll('#carga path'), hilo = $('hilo'), pausa = ms => new Promise(r => setTimeout(r, ms));
let listos = 0, cola = Promise.resolve(), pend = 0, tarda = 0;
const avanza = () => { const n = ++listos; if (entra) cola = cola.then(() => { petalos[n - 1]?.classList.add('ok'); return pausa(calm ? 0 : 150) }) };
const termina = () => { if (entra) cola.then(() => pausa(calm ? 0 : 380)).then(() => { $('carga').classList.add('sale'); return pausa(calm ? 0 : 750) }).then(() => raiz.classList.remove('cargando')) };
// hilo verde: aparece si una descarga pasa de un cuarto de segundo y se completa al llegar la última
const empieza = () => { if (!pend++) { hilo.classList.remove('fin'); hilo.style.setProperty('--h', .15); tarda = setTimeout(() => { hilo.classList.add('on'); hilo.style.setProperty('--h', .7) }, 250) } };
const acaba = () => { if (!--pend) { clearTimeout(tarda); hilo.style.setProperty('--h', 1); hilo.classList.add('fin') } };
const VER = new URL(import.meta.url).search, pedidos = new Map();
export const trae = f => { if (!pedidos.has(f)) { empieza(); const p = fetch(`${ROOT}data/${f}.json${VER}`).then(r => { if (!r.ok) throw Error(r.status + ' ' + f); return r.json() }); p.catch(() => pedidos.delete(f)).finally(acaba); pedidos.set(f, p) } return pedidos.get(f) };
export const falla = e => { console.error(e); document.querySelectorAll('[data-wait]').forEach(n => n.textContent = 'No se pudieron cargar los hoteles. Revisa tu conexión y recarga la página.') };
let mundo;
try { const m = trae('mundo'), g = trae('mundo-mapa'); m.then(() => (avanza(), avanza()), () => {}); g.then(() => (avanza(), avanza()), () => {}); [mundo] = await Promise.all([m, g]) }
catch (e) { termina(); falla(e); throw e }
termina();
export const tot = mundo.tot, kinds = mundo.kinds, tiles = mundo.tiles;
// país: iso, nombre, n alojamientos, con web, marco [o,s,e,n], zonas, regiones [nombre, n, x, y, zonas], por tipo, grande
export const PAISES = mundo.paises.map(p => ({ iso: p[0], n: p[1], c: p[2], web: p[3], m: p[4], t: p[5], r: p[6], k: p[7], big: !!p[8] }));
export const PA = Object.fromEntries(PAISES.map(p => [p.iso, p]));
// proyección Mercator, en unidades de 1/80 de grado
export const WX = x => (x + 81.6) * 80, WY = y => 16 - 80 * 180 / Math.PI * Math.asinh(Math.tan(Math.max(-84, Math.min(84, y)) * Math.PI / 180));
export const LX = wx => wx / 80 - 81.6, LY = wy => Math.atan(Math.sinh((16 - wy) / 80 * Math.PI / 180)) * 180 / Math.PI;
export const km = (a, b, c, d) => Math.hypot((a - c) * Math.cos(b * Math.PI / 180), b - d) * 111.2;
export const dist = k => k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} m` : `${k.toFixed(1)} km`;
export const idDe = (n, x, y) => norm(n) + '@' + x.toFixed(3) + ',' + y.toFixed(3);

/* hoteles: se cargan por zonas y cada uno se registra una sola vez */
export const H = []; const porId = new Map();
export function alta(o) { const id = idDe(o.n, o.x, o.y), ya = porId.get(id); if (ya && (!ya.corto || o.corto)) return ya;
  const h = ya || { i: H.length, id }; if (!ya) { H.push(h); porId.set(id, h) }
  Object.assign(h, { corto: false, l: '', r: '', a: '', w: '', t: '', s: 0, am: '', src: 1, rooms: 0, ph: '' }, o, { wx: WX(o.x), wy: WY(o.y) }); h.f = norm(`${h.n} ${h.l} ${h.r} ${PA[h.c]?.n || ''} ${h.a}`); return h }
const hechas = new Map();
// un archivo de hoteles: h/PE-0 (zona completa) o sel/US (selección)
export const hoteles = f => { if (!hechas.has(f)) hechas.set(f, trae(f).then(d => d.h.map(r => alta({ n: r[0], k: r[1], x: r[2], y: r[3], l: d.l[r[4] || 0], r: d.r[r[5] || 0], c: d.p[r[6] || 0], a: r[7] || '', w: r[8] ? (/^http:/.test(r[8]) ? r[8] : 'https://' + r[8]) : '', t: r[9] || '', s: r[10] || 0, am: r[11] || '', src: r[12] || 1, rooms: r[13] || 0, ph: r[14] || '' }))).catch(e => { hechas.delete(f); throw e })); return hechas.get(f) };
export const zonas = async ix => (await Promise.all(ix.map(i => hoteles('h/' + tiles[i][0])))).flat();
export const enCaja = (x0, y0, x1, y1) => tiles.flatMap((t, i) => t[1] <= x1 && t[3] >= x0 && t[2] <= y1 && t[4] >= y0 ? [i] : []);
// todo lo que hay a menos de tantos km de un punto
export async function cerca(x, y, rad) { const dy = rad / 111, dx = dy / Math.max(.05, Math.cos(y * Math.PI / 180)); return (await zonas(enCaja(x - dx, y - dy, x + dx, y + dy))).filter(h => km(x, y, h.x, h.y) <= rad) }
export async function busca(id) { if (porId.has(id) && !porId.get(id).corto) return porId.get(id); const [x, y] = id.slice(id.lastIndexOf('@') + 1).split(',').map(Number); if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const L = await zonas(enCaja(x - .002, y - .002, x + .002, y + .002)), n = id.slice(0, id.lastIndexOf('@')), h = porId.get(id); return h && !h.corto ? h : L.find(h => norm(h.n) === n && Math.abs(h.x - x) < .002 && Math.abs(h.y - y) < .002) }
// guardados con sus datos; los de versiones anteriores, sin copia, se buscan en su zona
export async function misGuardados() { const d = copias(), L = await Promise.all([...favs].map(async id => { if (d[id]) return alta(d[id]); const h = await busca(id).catch(() => null); if (h) { favs.delete(id); toggleFav(h) } return h })); return L.filter(Boolean) }
const puntua = h => (h.src === 3) * 2 + !!h.w * 2 + !!h.t + !!h.a * .5 + h.s * .6 + h.am.length * .4 + !!h.ph * 1.5;
export const ordena = L => L.map(h => [puntua(h), h]).sort((a, b) => b[0] - a[0]).map(p => p[1]);
// ciudades del buscador: se piden la primera vez que hacen falta
let CI; export const ciudades = () => CI ??= trae('ciudades').then(L => L.map(c => { const p = PAISES[c[1]], s = c[8] || norm(c[0]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return { n: c[0], p, r: c[2] || '', x: c[3], y: c[4], rad: c[5], c: c[6] || 0, pob: c[7] || 0, id: p.iso + '.' + s, alt: c[9] || '' } })).catch(e => { CI = null; throw e });
// enlaces a cada zona
export const aPais = p => `${ROOT}hoteles.html?pais=${p.iso}`, aRegion = (p, r) => `${aPais(p)}&region=${encodeURIComponent(r)}`, aCiudad = c => `${ROOT}hoteles.html?ciudad=${c.id}`;
export const place = h => { const r = h.c === 'PE' || !h.r ? h.r : ''; return [...new Set([h.l, r, PA[h.c]?.n].filter(Boolean))].join(', ') };

/* fotos: «@nombre» está en img/; lo demás son archivos de Wikimedia Commons */
export const foto = (ph, w = 500) => ph[0] === '@' ? `${ROOT}img/${ph.slice(1)}.jpg` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(ph)}?width=${w}`;
// si una foto no llega, se retira en lugar de dejar el hueco roto
addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.src.includes('commons.wikimedia')) (i.closest('.g, .foto') || i).remove() }, true);

/* filas */
export const urlOf = h => `${ROOT}hotel.html?id=${encodeURIComponent(h.id)}`;
const PAIS_TEL = /^\+(1|7|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|\d{3})(\d+)$/;
export const telf = t => { const m = PAIS_TEL.exec(t); if (!m) return t; const [, c, n] = m;
  if (c === '51') return '+51 ' + (n.length === 9 ? n.replace(/(\d{3})(?=\d)/g, '$1 ') : n[0] === '1' ? n.replace(/^(1)(\d{3})/, '$1 $2 ') : n.replace(/^(\d\d)(\d{3})/, '$1 $2 '));
  if (c === '1' && n.length === 10) return '+1 ' + n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3'); return `+${c} ` + n.replace(/\d{3}(?=\d{2})/g, '$& ') };
// tarjeta de hotel: el número es el mismo que lleva en el mapa
export function row(h, i, extra = '') {
  const am = [...h.am].map(a => `<li>${ico(AM[a][1])}${AM[a][0]}</li>`);
  return `<li class="ho" data-i="${h.i}"><span class="num" aria-hidden="true">${i + 1}</span><div class="hb"><a class="go" href="${esc(urlOf(h))}">${esc(h.n)}</a>
<p class="hd"><span>${kinds[h.k]}</span>${h.s ? `<span class="est"><span class="vh">${h.s} estrellas</span>${ico('star', 'star').repeat(h.s)}</span>` : ''}<span>${esc(place(h))}</span></p>${h.a || extra ? `<p class="ha">${h.a && extra ? `${esc(h.a.replace(/[.,\s]+$/, ''))}, ${extra}` : esc(h.a) || extra[0].toUpperCase() + extra.slice(1)}</p>` : ''}
${am.length ? `<ul class="hs">${am.slice(0, 4).join('')}${am.length > 4 ? `<li>y ${am.length - 4} más</li>` : ''}</ul>` : ''}<div class="hx">${h.w ? `<a href="${esc(h.w)}" target="_blank" rel="noopener noreferrer" aria-label="Web oficial de ${esc(h.n)}">${ico('globe')}Web oficial</a>` : ''}${h.t ? `<a href="tel:${esc(h.t)}" aria-label="Llamar a ${esc(h.n)}">${ico('phone')}${esc(telf(h.t))}</a>` : ''}${h.corto ? `<a href="${esc(urlOf(h))}">${ico('arrow-right')}Ver contacto y servicios</a>` : h.w || h.t ? '' : '<span>Sin contacto registrado</span>'}</div></div>${h.ph ? `<img src="${esc(foto(h.ph))}" alt="" loading="lazy">` : ''}<button class="fav" aria-pressed="${favs.has(h.id)}" aria-label="Guardar ${esc(h.n)}">${ico('heart')}</button></li>`;
}
export const listFav = (el, cb) => el.addEventListener('click', e => { const f = e.target.closest('.fav'); if (!f) return; const h = H[f.closest('[data-i]').dataset.i]; f.setAttribute('aria-pressed', toggleFav(h)); cb?.(h) });
