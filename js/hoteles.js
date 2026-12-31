import { $, H, inDest, regions, favs, KP, AM, norm, fmt, esc, ico, row, listFav, lenis } from './base.js';
import { crearMapa } from './mapa.js';
const DEF = { zone: '', kind: '', stars: '0', q: '', ord: '', on: [] }, STEP = 20;
// los filtros viven en la dirección: se pueden compartir y el botón Atrás los respeta
const read = () => { const p = new URLSearchParams(location.search), d = p.get('destino'), r = p.get('departamento'), k = p.get('tipo'), s = p.get('estrellas');
  return { zone: inDest[d] ? 'd:' + d : regions.includes(r) ? 'r:' + r : '', kind: KP[k] ? k : '', stars: '345'.includes(s ?? 'x') ? s : '0', q: p.get('q') || '', ord: ['nombre', 'estrellas'].includes(p.get('orden')) ? p.get('orden') : '', on: (p.get('con') || '').split(',').filter(t => AM[t] || ['web', 'tel', 'fav'].includes(t)) } };
const write = () => { const p = new URLSearchParams(); if (S.q) p.set('q', S.q); if (S.zone) p.set(S.zone[0] === 'd' ? 'destino' : 'departamento', S.zone.slice(2)); if (S.kind !== '') p.set('tipo', S.kind); if (S.stars !== '0') p.set('estrellas', S.stars); if (S.on.length) p.set('con', S.on.join(',')); if (S.ord) p.set('orden', S.ord);
  const u = p.toString().replace(/%2C/g, ','); history.replaceState(history.state, '', u ? '?' + u : location.pathname) };
let S = read(), res = [], shown = history.state?.n || STEP;
const map = crearMapa($('mapa'));
$('kind').innerHTML = '<option value="">Todos los tipos</option>' + KP.map((k, i) => `<option value="${i}">${k}</option>`).join('');
$('tags').innerHTML = [['web', 'Con web', 'globe'], ['tel', 'Con teléfono', 'phone'], ...Object.keys(AM).filter(a => H.filter(h => h.am.includes(a)).length > 9).map(a => [a, ...AM[a]]), ['fav', 'Guardados', 'heart']].map(([k, t, i]) => `<button class="tag" data-t="${k}">${ico(i)}${t}</button>`).join('');
const sync = () => { $('q').value = S.q; $('zone').value = S.zone; $('kind').value = S.kind; $('stars').value = S.stars; $('ord').value = S.ord; document.querySelectorAll('.tag').forEach(t => t.setAttribute('aria-pressed', S.on.includes(t.dataset.t))) };
const abc = new Intl.Collator('es', { numeric: true, ignorePunctuation: true });
function run(keep) {
  const L = S.zone[0] === 'd' ? inDest[S.zone.slice(2)] : S.zone ? H.filter(h => h.r === S.zone.slice(2)) : H, q = norm(S.q).split(/\s+/).filter(Boolean);
  res = L.filter(h => (S.kind === '' || h.k === +S.kind) && h.s >= +S.stars && q.every(w => h.f.includes(w)) && S.on.every(t => t === 'fav' ? favs.has(h.id) : t === 'web' ? h.w : t === 'tel' ? h.t : h.am.includes(t)));
  if (S.ord === 'nombre') res = [...res].sort((a, b) => abc.compare(a.n, b.n)); else if (S.ord) res = [...res].sort((a, b) => b.s - a.s);
  if (!keep) { shown = STEP; write() } paint(); map.pon(res, { zona: S.zone, junto: !!(S.zone || S.q || res.length < 300) });
  $('clear').hidden = !(S.q || S.zone || S.kind !== '' || S.stars !== '0' || S.on.length);
}
function paint() {
  history.replaceState({ ...history.state, n: shown }, '');
  $('count').innerHTML = `<b>${fmt(res.length)}</b> ${res.length === 1 ? 'alojamiento' : 'alojamientos'}`;
  $('list').innerHTML = res.length ? res.slice(0, shown).map(row).join('') : '<li class="empty"><b>Nada coincide con esos filtros</b>Quita algún servicio o busca en todo el Perú.<br><button id="e0">Quitar filtros</button></li>';
  if ($('e0')) $('e0').onclick = clear;
  $('more').hidden = shown >= res.length; $('more').textContent = `Mostrar ${Math.min(STEP, res.length - shown)} más`; lenis?.resize();
}
const clear = () => { S = { ...DEF, ord: S.ord, on: [] }; sync(); run() };
$('clear').onclick = clear;
$('more').onclick = () => { const n = shown; shown += STEP; paint(); $('list').children[n]?.querySelector('.go').focus({ preventScroll: true }) };
let tm; $('q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value; run() }, 160) };
for (const k of ['zone', 'kind', 'stars', 'ord']) $(k).onchange = e => { S[k] = e.target.value; run() };
$('tags').onclick = e => { const t = e.target.closest('.tag'); if (!t) return; const k = t.dataset.t; S.on = S.on.includes(k) ? S.on.filter(x => x !== k) : [...S.on, k]; sync(); run() };
// en el celular se ve la lista o el mapa, no uno encima del otro
$('vista').onclick = () => { const m = $('explorar').classList.toggle('conmapa'), v = $('vista'); v.setAttribute('aria-pressed', m); v.innerHTML = ico(m ? 'search' : 'map-pin') + `<span>${m ? 'Ver lista' : 'Ver mapa'}</span>`; lenis?.resize(); const t = $('count').getBoundingClientRect().top + scrollY - 80; scrollTo({ top: t, behavior: 'instant' }) };
listFav($('list'));
$('list').addEventListener('pointerover', e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse') map.marca(H[li.dataset.i]) });
// guardar la posición de la lista para volver desde la ficha
addEventListener('pagehide', () => history.replaceState({ n: shown, y: scrollY }, ''));
const y = history.state?.y; sync(); run(true);
if (y) requestAnimationFrame(() => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }));
