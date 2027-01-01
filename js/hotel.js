import { $, ROOT, DEST, PA, trae, busca, cerca, foto, aPais, aRegion, kinds, AM, favs, toggleFav, km, dist, place, esc, ico, urlOf, bindDates, store, telf, falla } from './base.js';
import { crearMapa } from './mapa.js';
const id = new URLSearchParams(location.search).get('id'), h = id && await busca(id).catch(e => { falla(e); throw e });
if (!h) { $('ficha').hidden = true; $('nohay').hidden = false }
else {
  const pais = PA[h.c];
  document.title = `${h.n}, ${h.l} | Hospeda`;
  const d = DEST.map(d => [km(d[5], d[6], h.x, h.y), d]).filter(([k, d]) => k <= d[2]).sort((a, b) => a[0] - b[0])[0], q = encodeURIComponent(`${h.n} ${h.l} ${pais.n}`), local = h.ph[0] === '@';
  $('miga').innerHTML = `<a href="hoteles.html">Hoteles</a><span>/</span><a href="paises/${h.c.toLowerCase()}.html">${esc(pais.n)}</a>${d || h.r ? '<span>/</span>' : ''}${d ? `<a href="destinos/${d[1][0]}.html">${d[1][1]}</a>` : h.r ? `<a href="${esc(aRegion(pais, h.r))}">${esc(h.r)}</a>` : ''}<span>/</span><span aria-current="page">${esc(h.n)}</span>`;
  // volver a la búsqueda tal como estaba, con filtros y posición
  if (document.referrer.startsWith(ROOT + 'hoteles.html')) { const a = $('miga').firstElementChild; a.href = document.referrer; a.textContent = 'Volver a los resultados'; a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2) return; e.preventDefault(); history.back() } }
  $('nombre').textContent = h.n; $('nombre').className = h.n.length > 34 ? 'l' : h.n.length > 20 ? 'm' : '';
  $('donde').textContent = `${kinds[h.k]} en ${place(h)}`;
  const tel = telf(h.t);
  const facts = [h.s && ['star', `${h.s} estrellas`], h.rooms && ['bed-double', `${h.rooms} habitaciones`], ...[...h.am].map(a => [AM[a][1], AM[a][0]])].filter(Boolean);
  $('serv').innerHTML = facts.length ? facts.map(([i, t]) => `<li>${ico(i, i === 'star' ? 'star' : '')}${t}</li>`).join('') : '<li class="none">Las fuentes abiertas aún no registran servicios de este alojamiento. Pregunta directamente al hotel.</li>';
  if (h.ph) $('foto').innerHTML = `<img src="${esc(foto(h.ph, 1280))}" alt="${esc(h.n)}"><figcaption id="cred"></figcaption>`; else { $('foto').remove(); $('cab').classList.add('solo') }
  // autor y licencia de la foto
  if (h.ph) { const pag = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(h.ph.replace(/ /g, '_')), pon = (by, l, u) => $('cred') && ($('cred').innerHTML = `Foto: ${esc(by)}, <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a>`);
    if (local) trae('fotos').then(f => { const c = f.credits.find(c => c.f === h.ph.slice(1)); if (c) pon(c.by, c.l, c.u) }).catch(() => {});
    else { pon('Wikimedia Commons', 'autor y licencia', pag); fetch('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', origin: '*', titles: 'File:' + h.ph, prop: 'imageinfo', iiprop: 'extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName' })).then(r => r.json()).then(d => { const m = Object.values(d.query.pages)[0].imageinfo[0].extmetadata, by = new DOMParser().parseFromString(m.Artist?.value || '', 'text/html').body.textContent.trim().replace(/\s+/g, ' ').slice(0, 70); pon(by || 'Wikimedia Commons', m.LicenseShortName?.value || 'licencia', pag) }).catch(() => {}) } }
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
  const near = (await cerca(h.x, h.y, 6).catch(() => [])).filter(o => o !== h).map(o => [km(h.x, h.y, o.x, o.y), o]).sort((a, b) => a[0] - b[0]);
  const map = crearMapa($('mapa')); map.pon([h, ...near.map(n => n[1])], { centro: { x: h.wx, y: h.wy, k: d && d[0] < 1.3 ? 520 : 260 } }); map.fija(h);
  $('fuente').textContent = `Datos de ${h.src === 3 ? 'Overture Maps y OpenStreetMap' : h.src === 1 ? 'Overture Maps' : 'OpenStreetMap'}. Confirma con el alojamiento antes de pagar.`;
  $('cerca').hidden = !near.length; $('near').innerHTML = near.slice(0, 6).map(([k, o]) => `<li><a href="${esc(urlOf(o))}"><b>${esc(o.n)}</b><small>${kinds[o.k]}</small><em>${dist(k)}</em>${ico('arrow-right')}</a></li>`).join('');
}
