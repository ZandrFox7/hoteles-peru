import { $, DEST, H, inDest, streets, KP, KI, WX, WY, fmt, ico, row, listFav, km, dist } from './base.js';
import { crearMapa } from './mapa.js';
const id = document.body.dataset.id, L = inDest[id], [x, y] = streets[id].c;
const map = crearMapa($('mapa')); map.pon(L, { zona: 'd:' + id, lista: L.slice(0, 10), centro: { x: WX(x), y: WY(y), k: 330 } });
$('list').innerHTML = L.slice(0, 10).map((h, i) => row(h, i, `a ${dist(km(x, y, h.x, h.y))} del centro`)).join(''); listFav($('list'));
$('list').addEventListener('pointerover', e => { const li = e.target.closest('[data-i]'); if (li && e.pointerType === 'mouse') map.marca(H[li.dataset.i]) });
$('tipos').innerHTML = KP.map((k, i) => [k, i, L.filter(h => h.k === i).length]).filter(t => t[2]).sort((a, b) => b[2] - a[2]).map(([k, i, n]) => `<a href="../hoteles.html?destino=${id}&tipo=${i}" class="tipo">${ico(KI[i])}<b>${fmt(n)}</b><span>${k}</span></a>`).join('');
