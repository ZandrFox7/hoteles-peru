import { $, H, DEST, inDest, streets, regions, favs, KP, AM, WX, WY, norm, fmt, esc, ico, row, km, dist, listFav, lenis, ROOT } from './base.js';
import { crearMapa } from './mapa.js';
const DEF = { zone: '', kind: '', stars: '0', q: '', ord: '', caja: null, on: [] }, STEP = 20;
const TAGS = { web: ['Con web oficial', 'globe'], tel: ['Con teléfono', 'phone'], ...Object.fromEntries(Object.keys(AM).filter(a => H.filter(h => h.am.includes(a)).length > 9).map(a => [a, AM[a]])), fav: ['Mis guardados', 'heart'] };
const tiene = (h, t) => t === 'fav' ? favs.has(h.id) : t === 'web' ? h.w : t === 'tel' ? h.t : h.am.includes(t);
// los filtros viven en la dirección: se pueden compartir y el botón Atrás los respeta
const read = () => { const p = new URLSearchParams(location.search), d = p.get('destino'), r = p.get('departamento'), k = p.get('tipo'), s = p.get('estrellas'), c = (p.get('mapa') || '').split(',').map(Number);
  return { zone: inDest[d] ? 'd:' + d : regions.includes(r) ? 'r:' + r : '', kind: KP[k] ? k : '', stars: ['3', '4', '5'].includes(s) ? s : '0', q: p.get('q') || '', ord: ['nombre', 'estrellas'].includes(p.get('orden')) ? p.get('orden') : '', caja: c.length === 4 && c.every(Number.isFinite) && c[2] > c[0] && c[3] > c[1] ? c : null, on: (p.get('con') || '').split(',').filter(t => TAGS[t] || AM[t]) } };
const write = () => { const p = new URLSearchParams(); if (S.q) p.set('q', S.q); if (S.zone) p.set(S.zone[0] === 'd' ? 'destino' : 'departamento', S.zone.slice(2)); if (S.kind !== '') p.set('tipo', S.kind); if (S.stars !== '0') p.set('estrellas', S.stars); if (S.on.length) p.set('con', S.on.join(',')); if (S.ord) p.set('orden', S.ord); if (S.caja) p.set('mapa', S.caja.map(n => +n.toFixed(3)).join(','));
  const u = p.toString().replace(/%2C/g, ','); history.replaceState(history.state, '', u ? '?' + u : location.pathname) };
let S = read(), res = [], shown = history.state?.n || STEP;
const bar = $('xbar'), hoja = $('hoja'), movil = matchMedia('(max-width:720px)');
const map = crearMapa($('mapa'), { gestos: true, buscar: c => { S.caja = c; S.zone = ''; run({ quieto: true }); if (!movil.matches) arriba() }, elige: h => marca(h), sobre: h => marca(h) });
const marca = h => document.querySelectorAll('.ho').forEach(l => l.classList.toggle('on', !!h && +l.dataset.i === h.i));
const zonaDe = z => z[0] === 'd' ? DEST.find(d => d[0] === z.slice(2))[1] : z.slice(2);
$('tags').innerHTML = Object.entries(TAGS).map(([k, [t, i]]) => `<label class="op"><input type="checkbox" value="${k}">${ico(i)}<span>${t}</span><small></small></label>`).join('');
const abc = new Intl.Collator('es', { numeric: true, ignorePunctuation: true });
// al cambiar un filtro con la lista a medias, volver al primer resultado
const arriba = () => { const y = $('atajos').getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight - bar.offsetHeight - 6; if (bar.classList.contains('pega') && scrollY > y) lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }) };
function run({ keep, quieto } = {}) {
  const L = S.zone[0] === 'd' ? inDest[S.zone.slice(2)] : S.zone ? H.filter(h => h.r === S.zone.slice(2)) : H, q = norm(S.q).split(/\s+/).filter(Boolean), c = S.caja;
  const base = L.filter(h => h.s >= +S.stars && (!c || h.wx >= c[0] && h.wy >= c[1] && h.wx <= c[2] && h.wy <= c[3]) && q.every(w => h.f.includes(w)) && S.on.every(t => tiene(h, t)));
  res = S.kind === '' ? base : base.filter(h => h.k === +S.kind);
  if (S.ord === 'nombre') res = [...res].sort((a, b) => abc.compare(a.n, b.n)); else if (S.ord) res = [...res].sort((a, b) => b.s - a.s);
  if (!keep) { shown = STEP; write() }
  // cuántos quedan con cada opción, para no elegir una que no da resultados
  $('kind').innerHTML = `<option value="">Todos (${fmt(base.length)})</option>` + KP.map((k, i) => { const n = base.filter(h => h.k === i).length; return `<option value="${i}" ${n || S.kind === '' + i ? '' : 'disabled'}>${k} (${fmt(n)})</option>` }).join('');
  sync();
  document.querySelectorAll('.op').forEach(o => { const i = o.firstChild, n = res.filter(h => tiene(h, i.value)).length; o.lastChild.textContent = fmt(n); i.disabled = !n && !i.checked });
  chips(); paint(); map.pon(res, { lista: res.slice(0, shown), zona: S.zone, caja: c, quieto, junto: !!(S.zone || S.q || res.length < 300) });
}
const sync = () => { if (document.activeElement !== $('q')) $('q').value = S.q; $('zone').value = S.zone; $('kind').value = S.kind; $('stars').value = S.stars; $('ord').value = S.ord; document.querySelectorAll('.op input').forEach(i => i.checked = S.on.includes(i.value));
  const n = S.on.length, todos = n + !!S.zone + (S.kind !== '') + (S.stars !== '0'); for (const [id, v] of [['mas', n], ['abre', todos]]) { const b = $(id).querySelector('.nf'); b.textContent = v; b.hidden = !v }
  $('aplica').textContent = res.length === 1 ? 'Ver 1 alojamiento' : `Ver ${fmt(res.length)} alojamientos` };
function chips() {
  const A = [S.q && ['q', `“${S.q}”`], S.zone && ['zone', zonaDe(S.zone)], S.caja && ['caja', 'Zona del mapa'], S.kind !== '' && ['kind', KP[S.kind]], S.stars !== '0' && ['stars', S.stars === '5' ? '5 estrellas' : `${S.stars} estrellas o más`], ...S.on.map(t => ['on:' + t, (TAGS[t] || AM[t])[0]])].filter(Boolean);
  $('atajos').innerHTML = A.length ? A.map(([k, t]) => `<button class="tag act1" data-x="${k}" aria-label="Quitar ${esc(t)}">${esc(t)}${ico('x')}</button>`).join('') + (A.length > 1 ? '<button class="clear" data-x="todo">Quitar todos</button>' : '')
    : '<span>Destinos</span>' + DEST.map(d => `<button class="tag" data-d="${d[0]}">${d[1]}</button>`).join('');
}
function paint() {
  history.replaceState({ ...history.state, n: shown }, '');
  const c = S.zone[0] === 'd' && streets[S.zone.slice(2)].c, donde = S.zone ? ` en ${zonaDe(S.zone)}` : S.caja ? ' en esta zona del mapa' : ' en todo el Perú';
  $('count').innerHTML = `<b>${fmt(res.length)}</b> ${res.length === 1 ? 'alojamiento' : 'alojamientos'}${esc(donde)}`;
  $('list').innerHTML = res.length ? res.slice(0, shown).map((h, i) => row(h, i, c ? `a ${dist(km(...c, h.x, h.y))} del centro` : '')).join('') : '<li class="empty"><b>Nada coincide con esos filtros</b>Quita alguno de los filtros de arriba o empieza de nuevo en todo el Perú.<br><button id="e0">Quitar todos los filtros</button></li>';
  if ($('e0')) $('e0').onclick = clear;
  $('more').hidden = shown >= res.length; $('more').textContent = `Mostrar ${Math.min(STEP, res.length - shown)} más. Has visto ${fmt(Math.min(shown, res.length))} de ${fmt(res.length)}`; lenis?.resize();
}
const cambia = () => { run(); arriba() }, clear = () => { S = { ...DEF, ord: S.ord, on: [] }; $('q').value = ''; cambia() };
$('atajos').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { d, x } = b.dataset; if (d) S.zone = 'd:' + d; else if (x === 'todo') return clear(); else if (x.startsWith('on:')) S.on = S.on.filter(t => t !== x.slice(3)); else { S[x] = DEF[x]; if (x === 'q') $('q').value = '' } cambia(); $('atajos').querySelector('button')?.focus({ preventScroll: true }) };
$('more').onclick = () => { const n = shown; shown += STEP; paint(); map.lista(res.slice(0, shown)); $('list').children[n]?.querySelector('.go').focus({ preventScroll: true }) };
let tm; $('q').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { S.q = e.target.value.trim(); cambia() }, 180) };
for (const k of ['zone', 'kind', 'stars', 'ord']) $(k).onchange = e => { S[k] = e.target.value; if (k === 'zone') S.caja = null; cambia() };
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
const y = history.state?.y; $('q').value = S.q; run({ keep: true });
if (y) requestAnimationFrame(() => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }));
