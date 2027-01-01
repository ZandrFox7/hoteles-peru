import { $, H, DEST, PAISES, PA, WX, WY, tot, tiles, hoteles, zonas, enCaja, cerca, ciudades, ordena, favs, misGuardados, KP, AM, LX, norm, fmt, esc, ico, row, km, dist, listFav, lenis, falla } from './base.js';
import { crearMapa } from './mapa.js';
import { buscador, porNombre, exacto } from './buscador.js';
const DEF = { zone: '', kind: '', stars: '0', q: '', ord: '', caja: null, on: [] }, STEP = 20, TOPE = 32000;
const TAGS = { web: ['Con web oficial', 'globe'], tel: ['Con teléfono', 'phone'], ...AM, fav: ['Mis guardados', 'heart'] };
const tiene = (h, t) => t === 'fav' ? favs.has(h.id) : t === 'web' ? h.w : t === 'tel' ? h.t : h.am.includes(t);
// los filtros viven en la dirección: se pueden compartir y el botón Atrás los respeta
// zonas: p:PE país, r:PE:Cusco región, d:paris destino con guía, c:JP.tokio ciudad; vacío es todo el mundo
const viejaY = wy => .2 - wy / 80.96;
const read = () => { const p = new URLSearchParams(location.search), d = p.get('destino'), dp = p.get('departamento'), c = p.get('ciudad'), iso = (p.get('pais') || (dp ? 'PE' : '')).toUpperCase(), r = p.get('region') || dp, k = p.get('tipo'), s = p.get('estrellas'), P = PA[iso];
  let b = (p.get('area') || '').split(',').map(Number); if (b.length !== 4) { b = (p.get('mapa') || '').split(',').map(Number); if (b.length === 4) b = [LX(b[0]), viejaY(b[3]), LX(b[2]), viejaY(b[1])] }
  return { zone: DEST.some(x => x[0] === d) ? 'd:' + d : c && PA[c.slice(0, 2)] ? 'c:' + c : P ? (P.r.some(x => x[0] === r) ? `r:${iso}:${r}` : 'p:' + iso) : '', kind: KP[k] ? k : '', stars: ['3', '4', '5'].includes(s) ? s : '0', q: p.get('q') || '', ord: ['nombre', 'estrellas'].includes(p.get('orden')) ? p.get('orden') : '', caja: b.length === 4 && b.every(Number.isFinite) && b[2] > b[0] && b[3] > b[1] ? b : null, on: (p.get('con') || '').split(',').filter(t => TAGS[t]) } };
const write = () => { const p = new URLSearchParams(), z = S.zone; if (S.q) p.set('q', S.q); if (z[0] === 'd') p.set('destino', z.slice(2)); if (z[0] === 'c') p.set('ciudad', z.slice(2)); if ('pr'.includes(z[0] || '-')) p.set('pais', z.slice(2, 4)); if (z[0] === 'r') p.set('region', z.slice(5));
  if (S.kind !== '') p.set('tipo', S.kind); if (S.stars !== '0') p.set('estrellas', S.stars); if (S.on.length) p.set('con', S.on.join(',')); if (S.ord) p.set('orden', S.ord); if (S.caja) p.set('area', S.caja.map(n => +n.toFixed(4)).join(','));
  const u = p.toString().replace(/%2C/g, ','); history.replaceState(history.state, '', u ? '?' + u : location.pathname) };
const isoDe = z => 'prc'.includes(z[0] || '-') ? z.slice(2, 4) : z[0] === 'd' ? DEST.find(d => d[0] === z.slice(2))[4] : '';
// qué alojamientos trae cada zona. «parte» avisa de que es una selección y no todo lo que hay
async function carga() {
  const z = S.zone, c = S.caja;
  if (S.on.includes('fav')) return { L: await misGuardados(), en: 'entre tus guardados' };
  if (c) { const T = enCaja(...c), n = T.reduce((s, i) => s + tiles[i][5], 0), dentro = h => h.x >= c[0] && h.y >= c[1] && h.x <= c[2] && h.y <= c[3]; if (n <= TOPE) return { L: ordena((await zonas(T)).filter(dentro)), en: 'en esta zona del mapa' };
    const G = PAISES.filter(p => p.big && p.m[0] < c[2] && p.m[2] > c[0] && p.m[1] < c[3] && p.m[3] > c[1]).sort((a, b) => b.c - a.c).slice(0, 4); const L = [...new Set((await Promise.all(['mundo', ...G.map(p => p.iso)].map(f => hoteles('sel/' + f)))).flat())].filter(dentro); return { L: ordena(L), parte: true, en: 'en esta zona del mapa', pista: 'Acerca el mapa para ver todos los alojamientos de la zona.' } }
  if (S.q && (!z || z[0] === 'p' && PA[z.slice(2)].big)) return { L: await porNombre(S.q, z.slice(2), 200), nombre: true, en: z ? 'en ' + PA[z.slice(2)].n : 'en todo el mundo' };
  if (!z) return { L: await hoteles('sel/mundo'), parte: true, t: tot.n, en: 'en todo el mundo', pista: 'Elige un país o una ciudad para verlos todos. Aquí tienes una selección de cada país.', grupos: PAISES.map(p => ({ n: p.c, x: (p.m[0] + p.m[2]) / 2, y: (p.m[1] + p.m[3]) / 2, z: 'p:' + p.iso })), marco: [-120, -42, 152, 64] };
  const P = PA[isoDe(z)];
  if (z[0] === 'p') { if (!P.big) return { L: ordena(await zonas(P.t)), en: 'en ' + P.n }; return { L: await hoteles('sel/' + P.iso), parte: true, t: P.c, en: 'en ' + P.n, pista: 'Elige una región o una ciudad para verlos todos. Aquí tienes una selección.', grupos: P.r.map(r => ({ n: r[1], x: r[2], y: r[3], z: `r:${P.iso}:${r[0]}` })), marco: P.m } }
  if (z[0] === 'r') { const n = z.slice(5), r = P.r.find(r => r[0] === n); return { L: ordena((await zonas(r[4])).filter(h => h.c === P.iso && h.r === n)), en: 'en ' + n } }
  const l = z[0] === 'd' ? (d => ({ n: d[1], x: d[5], y: d[6], rad: d[2] }))(DEST.find(d => d[0] === z.slice(2))) : await ciudad(z);
  if (!l) { S.zone = 'p:' + P.iso; write(); return carga() }
  return { L: ordena(await cerca(l.x, l.y, l.rad)), en: 'en ' + l.n, c: [l.x, l.y] };
}
const ciudad = async z => (await ciudades()).find(c => c.id === z.slice(2));
let nombreC = {};
let S = read(), D = { L: [], en: '' }, res = [], turno = 0, shown = history.state?.n || STEP;
const bar = $('xbar'), hoja = $('hoja'), movil = matchMedia('(max-width:720px)');
const map = crearMapa($('mapa'), { gestos: true, buscar: c => { S.caja = c; S.zone = ''; run({ quieto: true }); if (!movil.matches) arriba() }, elige: h => marca(h), sobre: h => marca(h) });
const marca = h => document.querySelectorAll('.ho').forEach(l => l.classList.toggle('on', !!h && +l.dataset.i === h.i));
const zonaDe = z => z[0] === 'd' ? DEST.find(d => d[0] === z.slice(2))[1] : z[0] === 'p' ? PA[z.slice(2)].n : z[0] === 'r' ? z.slice(5) : nombreC[z] || z.slice(5);
$('tags').innerHTML = Object.entries(TAGS).map(([k, [t, i]]) => `<label class="op"><input type="checkbox" value="${k}">${ico(i)}<span>${t}</span><small></small></label>`).join('');
const abc = new Intl.Collator('es', { numeric: true, ignorePunctuation: true });
// al cambiar un filtro con la lista a medias, volver al primer resultado
const arriba = () => { const y = $('atajos').getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - bar.offsetHeight - 6; if (bar.classList.contains('pega') && scrollY > y) lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }) };
let clave = null;
async function run({ keep, quieto } = {}) {
  if (!keep) { shown = STEP; write() }
  const k = JSON.stringify([S.zone, S.caja, S.on.includes('fav') && favs.size, S.zone[0] === 'p' || !S.zone ? S.q : '']), mio = ++turno;
  if (k !== clave) { $('list').setAttribute('aria-busy', true); sync(); try { const n = await carga(); if (mio !== turno) return; if (S.zone[0] === 'c') nombreC[S.zone] ??= (await ciudad(S.zone))?.n; D = n; clave = k } catch (e) { if (mio === turno) falla(e); return } finally { if (mio === turno) $('list').removeAttribute('aria-busy') } }
  const q = D.nombre ? [] : norm(S.q).split(/\s+/).filter(Boolean);
  const base = D.L.filter(h => h.s >= +S.stars && q.every(w => h.f.includes(w)) && S.on.every(t => tiene(h, t)));
  res = S.kind === '' ? base : base.filter(h => h.k === +S.kind);
  if (S.ord === 'nombre') res = [...res].sort((a, b) => abc.compare(a.n, b.n)); else if (S.ord) res = [...res].sort((a, b) => b.s - a.s);
  // cuántos quedan con cada opción, para no elegir una que no da resultados
  $('kind').innerHTML = `<option value="">Todos (${fmt(base.length)})</option>` + KP.map((k, i) => { const n = base.filter(h => h.k === i).length; return `<option value="${i}" ${n || S.kind === '' + i ? '' : 'disabled'}>${k} (${fmt(n)})</option>` }).join('');
  sync();
  document.querySelectorAll('.op').forEach(o => { const i = o.firstChild, n = res.filter(h => tiene(h, i.value)).length; o.lastChild.textContent = fmt(n); i.disabled = !n && !i.checked });
  const libre = S.kind === '' && S.stars === '0' && !S.on.length && !S.q, G = libre && !S.caja && D.grupos?.map(g => ({ peso: g.n, wx: WX(g.x), wy: WY(g.y), ir: () => { S.zone = g.z; cambia() } }));
  chips(); paint(); map.pon(G || res, { lista: G ? [] : res.slice(0, shown), zona: S.zone, caja: S.caja, quieto, marco: D.marco, junto: !D.marco && res.length > 0 }); colocar();
}
const sync = () => { if (document.activeElement !== $('q')) $('q').value = S.q; paisYRegion(); $('kind').value = S.kind; $('stars').value = S.stars; $('ord').value = S.ord; document.querySelectorAll('.op input').forEach(i => i.checked = S.on.includes(i.value));
  const n = S.on.length, todos = n + !!S.zone + (S.kind !== '') + (S.stars !== '0'); for (const [id, v] of [['mas', n], ['abre', todos]]) { const b = $(id).querySelector('.nf'); b.textContent = v; b.hidden = !v }
  $('aplica').textContent = res.length === 1 ? 'Ver 1 alojamiento' : `Ver ${fmt(res.length)} alojamientos` };
function chips() {
  const A = [S.q && ['q', `“${S.q}”`], S.zone && ['zone', zonaDe(S.zone)], S.caja && ['caja', 'Zona del mapa'], S.kind !== '' && ['kind', KP[S.kind]], S.stars !== '0' && ['stars', S.stars === '5' ? '5 estrellas' : `${S.stars} estrellas o más`], ...S.on.map(t => ['on:' + t, (TAGS[t] || AM[t])[0]])].filter(Boolean);
  $('atajos').innerHTML = A.length ? A.map(([k, t]) => `<button class="tag act1" data-x="${k}" aria-label="Quitar ${esc(t)}">${esc(t)}${ico('x')}</button>`).join('') + (A.length > 1 ? '<button class="clear" data-x="todo">Quitar todos</button>' : '')
    : '<span>Destinos</span>' + DEST.slice(0, 16).map(d => `<button class="tag" data-z="d:${d[0]}">${d[1]}</button>`).join('');
  // dentro de un país, atajos a sus ciudades con más alojamientos
  const z = S.zone, iso = isoDe(z); if (z[0] === 'p' && !S.caja) ciudades().then(C => { if (S.zone !== z || $('atajos').querySelector('[data-z]')) return; $('atajos').insertAdjacentHTML('beforeend', C.filter(c => c.p.iso === iso).sort((a, b) => b.pob - a.pob).slice(0, 10).map(c => (nombreC['c:' + c.id] = c.n, `<button class="tag" data-z="c:${c.id}">${esc(c.n)}</button>`)).join('')); lenis?.resize() }).catch(() => {});
}
// país y, dentro de él, región
let pintado = null;
function paisYRegion() { const iso = isoDe(S.zone), P = PA[iso]; $('pais').value = iso; if (pintado !== iso) { pintado = iso; $('region').innerHTML = `<option value="">${P ? 'Todas' : 'Elige antes un país'}</option>` + (P?.r || []).map(r => `<option value="${esc(r[0])}">${esc(r[0])} (${fmt(r[1])})</option>`).join(''); $('region').disabled = !P?.r.length } $('region').value = S.zone[0] === 'r' ? S.zone.slice(5) : '' }
function paint() {
  history.replaceState({ ...history.state, n: shown }, '');
  const c = D.c, libre = S.kind === '' && S.stars === '0' && !S.on.length && !S.q, n = D.parte && libre && D.t ? D.t : res.length;
  $('count').innerHTML = `<b>${fmt(n)}</b> ${n === 1 ? 'alojamiento' : 'alojamientos'} ${esc(D.parte && !(libre && D.t) ? 'de la selección ' : '')}${esc(D.en)}`; $('pista').textContent = D.parte ? (libre ? D.pista : D.pista.split('. Aquí')[0].replace('verlos todos', 'filtrar entre todos') + (D.pista.endsWith('zona.') ? '' : '.')) : D.nombre && res.length ? 'Coincidencias por nombre. Elige una ciudad para usar los filtros de servicios.' : ''; $('pista').hidden = !$('pista').textContent;
  $('list').innerHTML = res.length ? res.slice(0, shown).map((h, i) => row(h, i, c ? `a ${dist(km(...c, h.x, h.y))} del centro` : '')).join('') : `<li class="empty"><b>Nada coincide con esos filtros</b>Quita alguno de los filtros de arriba${D.parte || D.nombre ? ', elige un país o una ciudad,' : ''}  o empieza de nuevo.<br><button id="e0">Quitar todos los filtros</button></li>`;
  if ($('e0')) $('e0').onclick = clear;
  $('more').hidden = shown >= res.length; $('more').textContent = `Mostrar ${Math.min(STEP, res.length - shown)} más. Has visto ${fmt(Math.min(shown, res.length))} de ${fmt(res.length)}`; lenis?.resize();
}
const cambia = () => { run().then(arriba) }, clear = () => { S = { ...DEF, ord: S.ord, on: [] }; $('q').value = ''; cambia() };
$('atajos').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { z, x } = b.dataset; if (z) { S.zone = z; S.caja = null } else if (x === 'todo') return clear(); else if (x.startsWith('on:')) S.on = S.on.filter(t => t !== x.slice(3)); else { S[x] = x === 'zone' && 'rc'.includes(S.zone[0]) ? 'p:' + isoDe(S.zone) : DEF[x]; if (x === 'q') $('q').value = '' } cambia(); $('atajos').querySelector('button')?.focus({ preventScroll: true }) };
$('more').onclick = () => { const n = shown; shown += STEP; paint(); map.lista(res.slice(0, shown)); $('list').children[n]?.querySelector('.go').focus({ preventScroll: true }) };
let tm; $('q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value.trim(); if (S.zone || S.caja || !S.q || S.q.length > 2) cambia() }, 260) };
const irA = z => { clearTimeout(tm); S.zone = z; S.caja = null; S.q = $('q').value = ''; cambia(); return true };
const sug = buscador($('q'), $('sug'), { hoteles: false, elige: irA });
$('q').addEventListener('keydown', async e => { if (e.key !== 'Enter' || e.defaultPrevented) return; const z = await exacto(e.target.value).catch(() => null); sug.cierra(); if (z) irA(z) });
for (const k of ['kind', 'stars', 'ord']) $(k).onchange = e => { S[k] = e.target.value; cambia() };
$('pais').onchange = e => { S.zone = e.target.value && 'p:' + e.target.value; S.caja = null; cambia() };
$('region').onchange = e => { const iso = isoDe(S.zone); S.zone = e.target.value ? `r:${iso}:${e.target.value}` : 'p:' + iso; S.caja = null; cambia() };
$('tags').onchange = e => { const k = e.target.value; S.on = e.target.checked ? [...S.on, k] : S.on.filter(x => x !== k); cambia() };
// servicios: desplegable en escritorio, parte de la hoja en celular
const pop = v => { $('mas').setAttribute('aria-expanded', v); $('pop').classList.toggle('ab', v) };
$('mas').onclick = () => pop(!$('pop').classList.contains('ab'));
document.addEventListener('pointerdown', e => { if (!e.target.closest('.mas')) pop(false); if (e.target === bar && bar.classList.contains('abierto')) panel(false) });
document.querySelector('.mas').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) pop(false) });
const resto = [document.querySelector('.top'), document.querySelector('.cols'), $('atajos'), document.querySelector('.status'), $('pie'), $('vista'), $('q').parentElement, $('abre')];
function panel(v) { bar.classList.toggle('abierto', v); document.documentElement.classList.toggle('quieta', v); $('abre').setAttribute('aria-expanded', v); if (v) { hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-modal', true); hoja.setAttribute('aria-label', 'Filtros') } else for (const a of ['role', 'aria-modal', 'aria-label']) hoja.removeAttribute(a); resto.forEach(n => n.inert = v); (v ? $('cierra') : $('abre')).focus({ preventScroll: true }) }
$('abre').onclick = () => panel(true); $('cierra').onclick = $('aplica').onclick = () => panel(false);
movil.addEventListener('change', () => bar.classList.contains('abierto') && panel(false));
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (bar.classList.contains('abierto')) panel(false); else if ($('pop').classList.contains('ab')) { pop(false); $('mas').focus() } });
new IntersectionObserver(([x]) => bar.classList.toggle('pega', !x.isIntersecting), { rootMargin: '-70px 0px 0px 0px' }).observe(document.querySelector('#explorar>h1'));
// en el celular se ve la lista o el mapa, no uno encima del otro
$('vista').onclick = () => { const m = $('explorar').classList.toggle('conmapa'), v = $('vista'); v.setAttribute('aria-pressed', m); v.innerHTML = ico(m ? 'search' : 'map-pin') + `<span>${m ? 'Ver lista' : 'Ver mapa'}</span>`; lenis?.resize(); const t = $('atajos').getBoundingClientRect().top + scrollY - 134; scrollTo({ top: t, behavior: 'instant' }) };
listFav($('list'), () => S.on.includes('fav') && run());
$('list').addEventListener('pointerover', e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse') map.marca(H[li.dataset.i]) });
$('list').addEventListener('pointerleave', () => map.marca(null));
// guardar la posición de la lista para volver desde la ficha
addEventListener('pagehide', () => history.replaceState({ n: shown, y: scrollY }, ''));
let y0 = history.state?.y; $('q').value = S.q;
const colocar = () => { const y = y0; y0 = 0; if (y) requestAnimationFrame(() => { lenis?.resize(); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }) }) };
// quien llega con ?q=Tokio busca un lugar: se abre esa zona en vez de hoteles llamados así
if (S.q && !S.zone && !S.caja) { const z = await exacto(S.q).catch(() => null); if (z) { S.zone = z; S.q = $('q').value = ''; write() } }
run({ keep: true });
