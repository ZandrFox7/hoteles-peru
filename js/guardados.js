import { $, H, favs, misGuardados, fmt, row, listFav, lenis } from './base.js';
import { crearMapa } from './mapa.js';
let map, todos = await misGuardados();
function paint() {
  const L = todos.filter(h => favs.has(h.id)); $('vacio').hidden = !!L.length; $('hay').hidden = !L.length;
  if (!L.length) { $('vacio').querySelector('[data-wait]').textContent = 'Toca el corazón de cualquier hotel y lo encontrarás aquí, en este navegador.'; return }
  $('count').innerHTML = `<b>${fmt(L.length)}</b> ${L.length === 1 ? 'hotel guardado' : 'hoteles guardados'}`; $('list').innerHTML = L.map((h, i) => row(h, i)).join('');
  map ??= crearMapa($('mapa')); map.pon(L, { lista: L }); lenis?.resize();
}
listFav($('list'), paint);
$('list').addEventListener('pointerover', e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse') map.marca(H[li.dataset.i]) });
addEventListener('pageshow', e => e.persisted && location.reload());
paint();
