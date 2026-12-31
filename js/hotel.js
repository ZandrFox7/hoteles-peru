import { $, ROOT, H, DEST, inDest, streets, media, kinds, AM, favs, toggleFav, km, dist, place, esc, ico, urlOf, bindDates, store } from './base.js';
import { crearMapa } from './mapa.js';
const id = new URLSearchParams(location.search).get('id'), h = H.find(h => h.id === id);
if (!h) { $('ficha').hidden = true; $('nohay').hidden = false }
else {
  document.title = `${h.n}, ${h.l} | Hospeda`;
  const d = DEST.filter(d => inDest[d[0]].includes(h)).map(d => [km(...streets[d[0]].c, h.x, h.y), d]).sort((a, b) => a[0] - b[0])[0], q = encodeURIComponent(`${h.n} ${h.l} Perú`);
  const cr = h.ph && media.credits.find(c => c.f === h.ph);
  $('miga').innerHTML = `<a href="hoteles.html">Hoteles</a><span>/</span>${d ? `<a href="destinos/${d[1][0]}.html">${d[1][1]}</a>` : `<a href="hoteles.html?departamento=${encodeURIComponent(h.r)}">${esc(h.r)}</a>`}<span>/</span><span aria-current="page">${esc(h.n)}</span>`;
  // volver a la búsqueda tal como estaba, con filtros y posición
  if (document.referrer.startsWith(ROOT + 'hoteles.html')) { const a = $('miga').firstElementChild; a.href = document.referrer; a.textContent = 'Volver a los resultados'; a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2) return; e.preventDefault(); history.back() } }
  $('nombre').textContent = h.n; $('nombre').className = h.n.length > 34 ? 'l' : h.n.length > 20 ? 'm' : '';
  $('donde').textContent = `${kinds[h.k]} en ${place(h)}`;
  const tel = h.t.replace(/^\+51(9\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3').replace(/^\+51(1)(\d{3})(\d{4})$/, '+51 $1 $2 $3').replace(/^\+51(\d\d)(\d{3})(\d{3})$/, '+51 $1 $2 $3');
  const facts = [h.s && ['star', `${h.s} estrellas`], h.rooms && ['bed-double', `${h.rooms} habitaciones`], ...[...h.am].map(a => [AM[a][1], AM[a][0]])].filter(Boolean);
  $('serv').innerHTML = facts.length ? facts.map(([i, t]) => `<li>${ico(i, i === 'star' ? 'star' : '')}${t}</li>`).join('') : '<li class="none">Las fuentes abiertas aún no registran servicios de este alojamiento. Pregunta directamente al hotel.</li>';
  if (h.ph) $('foto').innerHTML = `<img src="img/${h.ph}.jpg" alt="${esc(h.n)}"><figcaption>Foto: ${esc(cr.by)}, <a href="${esc(cr.u)}" target="_blank" rel="noopener noreferrer">${esc(cr.l)}</a></figcaption>`; else { $('foto').remove(); $('cab').classList.add('solo') }
  const A = (u, i, t, s, c = '') => `<a class="act ${c}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ico(i)}<span>${t}<small>${esc(s)}</small></span>${ico('arrow-up-right')}</a>`;
  const p = $('per'); p.value = store.get('personas', '2');
  const links = () => { const f = s => s.split('-').reverse().slice(0, 2).join('/'), n = +p.value; store.set('personas', p.value);
    const bk = `https://www.booking.com/searchresults.es.html?ss=${q}&checkin=${$('in').value}&checkout=${$('out').value}&group_adults=${n}`;
    $('acts').innerHTML = (h.w ? A(h.w, 'globe', 'Reservar en su web', h.w.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], 'main') : '') + A(bk, 'search', 'Buscar precio en Booking', `Del ${f($('in').value)} al ${f($('out').value)}, ${n} ${n === 1 ? 'persona' : 'personas'}`, h.w ? '' : 'main') + (h.t ? `<a class="act" href="tel:${esc(h.t)}">${ico('phone')}<span>${esc(tel)}<small>Llamar</small></span></a>` : '') };
  bindDates($('in'), $('out'), n => { $('noches').textContent = `${n} ${n === 1 ? 'noche' : 'noches'}`; links() }); p.onchange = links;
  const fv = $('fav'), pf = on => { fv.setAttribute('aria-pressed', on); fv.querySelector('span').textContent = on ? 'Guardado' : 'Guardar' }; pf(favs.has(h.id)); fv.onclick = () => pf(toggleFav(h.id));
  const cp = $('copiar'); cp.onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(location.href) } catch { ok = false } cp.innerHTML = ico(ok ? 'check' : 'x') + `<span>${ok ? 'Enlace copiado' : 'Copia la dirección del navegador'}</span>`; setTimeout(() => cp.innerHTML = ico('copy') + '<span>Copiar enlace</span>', 2200) };
  $('dir').innerHTML = `${h.a ? `<b>${esc(h.a[0].toUpperCase() + h.a.slice(1))}</b>` : ''}<span>${esc(place(h))}</span>${d ? `<span>A ${dist(d[0])} del centro de ${d[1][1].replace('Centro de ', '')}, en línea recta</span>` : ''}`;
  $('maps').href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const near = H.filter(o => o !== h && Math.abs(o.x - h.x) < .06 && Math.abs(o.y - h.y) < .06).map(o => [km(h.x, h.y, o.x, o.y), o]).sort((a, b) => a[0] - b[0]);
  const map = crearMapa($('mapa')); map.pon([h, ...near.map(n => n[1])], { centro: { x: h.wx, y: h.wy, k: d && Math.abs(h.x - streets[d[1][0]].c[0]) < .0105 && Math.abs(h.y - streets[d[1][0]].c[1]) < .0125 ? 520 : 260 } }); map.fija(h);
  $('fuente').textContent = `Datos de ${h.src === 3 ? 'Overture Maps y OpenStreetMap' : h.src === 1 ? 'Overture Maps' : 'OpenStreetMap'}. Confirma con el alojamiento antes de pagar.`;
  $('cerca').hidden = !near.length; $('near').innerHTML = near.slice(0, 6).map(([k, o]) => `<li><a href="${esc(urlOf(o))}"><b>${esc(o.n)}</b><small>${kinds[o.k]}</small><em>${dist(k)}</em>${ico('arrow-right')}</a></li>`).join('');
}
