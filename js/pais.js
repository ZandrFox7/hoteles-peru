// Página de un país: una muestra con más datos y el mapa con el total de cada región
import { $, ROOT, H, PA, WX, WY, hoteles, zonas, ordena, aRegion, row, listFav, falla } from './base.js';
import { crearMapa } from './mapa.js';
const P = PA[document.body.dataset.iso], T = P.big ? await hoteles('sel/' + P.iso).catch(e => { falla(e); throw e }) : ordena(await zonas(P.t).catch(e => { falla(e); throw e })), L = T.slice(0, 10);
const map = crearMapa($('mapa'));
if (P.r.length > 1) map.pon(P.r.map(r => ({ peso: r[1], wx: WX(r[2]), wy: WY(r[3]), ir: () => location.href = aRegion(P, r[0]) })), { zona: 'p:' + P.iso, marco: P.m, junto: false }); else map.pon(T, { zona: 'p:' + P.iso, lista: L });
$('list').innerHTML = L.map((h, i) => row(h, i)).join(''); listFav($('list'));
$('list').addEventListener('pointerover', e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse') map.marca(H[li.dataset.i]) });
