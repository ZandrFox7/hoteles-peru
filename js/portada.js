import { $, DEST, H, inDest, streets, store, esc, ico, fmt, km, dist, place, urlOf, bindDates, norm, regions, kinds } from './base.js';
let city = store.get('ciudad', 'cusco'), picked;
if (!streets[city]) city = 'cusco';
bindDates($('in'), $('out'), n => $('nights').textContent = `Para ${n} ${n === 1 ? 'noche' : 'noches'}`);
$('avail').onsubmit = e => e.preventDefault();
$('dest').innerHTML = DEST.map(d => `<option value="${d[0]}">${d[1]}</option>`).join('');
$('petals').innerHTML = ['machupicchu','cusco','paracas','arequipa'].map((id, i) => { const d = DEST.find(d => d[0] === id); return `<button class="petal p${i + 1}" data-c="${id}" aria-pressed="false"><img src="img/${id}.jpg" alt="${d[3]}"><span>${d[1]}</span></button>` }).join('') +
 `<div class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="arc" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0"/></defs><g><text><textPath href="#arc" textLength="288">${fmt(H.length)} alojamientos en todo el Perú · </textPath></text></g><g style="animation:none" stroke="#f1f1ee" stroke-width="4" stroke-linecap="round">${[0,45,90,135].map(a => `<path d="M60 44V76" transform="rotate(${a} 60 60)"/>`).join('')}</g></svg></div>`;
function pickCity(id, say = true) {
  city = id; store.set('ciudad', id); $('dest').value = id;
  const d = DEST.find(d => d[0] === id), m = streets[id], L = inDest[id];
  document.querySelectorAll('.petal').forEach(p => p.setAttribute('aria-pressed', say && p.dataset.c === id));
  if (say) { const b = $('big'); b.textContent = d[1]; b.className = d[1].length > 11 ? 'l' : d[1].length > 6 ? 'm' : ''; void b.offsetWidth; b.classList.add('in') }
  $('book').href = `hoteles.html?destino=${id}`; $('allserv').href = $('book').href; for (const a of ['w', 'a']) $('f-' + a).href = `hoteles.html?destino=${id}&con=${a}`;
  $('n1').textContent = fmt(L.length); $('n2').textContent = fmt(L.filter(h => h.w).length);
  for (const a of ['w', 'a']) { const n = L.filter(h => h.am.includes(a)).length; $('c-' + a).textContent = n ? `Confirmado en ${n} de ${d[1]}` : `Sin datos en ${d[1]}` }
  $('streets').innerHTML = `<path d="${m.b}" fill="none" stroke="#fff" stroke-width="7"/><path d="${m.a}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="${m.a}" fill="none" stroke="#d2d3ce" stroke-width="1.5"/>` +
   m.n.map(([t, x, y, a]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" font-size="27" fill="#73736e" text-anchor="middle" dominant-baseline="central" stroke="#ececea" stroke-width="7" paint-order="stroke">${esc(t)}</text>`).join('') + '<path id="route" fill="none" stroke="#1b1b1b" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>';
  picked = null; layoutCity();
}
let clipKey = '';
function layoutCity() {
  const el = $('ell'), W = el.clientWidth, Ht = el.clientHeight, m = streets[city]; if (!W) return;
  const av = document.querySelector('.avail').getBoundingClientRect(), g = 12, r = 26, w = av.width + g, h = av.height + g, bt = r;
  $('city').style.clipPath = `path("M${w + r} 0H${W - r}Q${W} 0 ${W} ${r}V${Ht - bt}Q${W} ${Ht} ${W - bt} ${Ht}H${bt}Q0 ${Ht} 0 ${Ht - bt}V${h + r}Q0 ${h} ${r} ${h}H${w - r}Q${w} ${h} ${w} ${h - r}V${r}Q${w} 0 ${w + r} 0Z")`;
  // el centro de la ciudad cae en la parte visible de la L
  const u = .6, v = .64, k = Math.max(2 * u * W / 1000, 2 * v * Ht / 1190), ox = u * W - 500 * k, oy = v * Ht - 595 * k, [cx, cy] = m.c;
  $('streets').setAttribute('viewBox', `${-ox / k} ${-oy / k} ${W / k} ${Ht / k}`);
  const P = (x, y) => [((x - cx + .0105) / .021 * 1000), ((cy + .0125 - y) / .021 * 1000)], px = p => [p[0] * k + ox, p[1] * k + oy];
  const free = ([X, Y]) => X > 20 && X < W - 20 && Y > 74 && Y < Ht - 96 && !(X < w + 16 && Y < h + 16);
  const pins = [];
  for (const q of inDest[city]) { const s = px(P(q.x, q.y)); if (free(s) && pins.every(p => Math.hypot(p.s[0] - s[0], p.s[1] - s[1]) > 40)) pins.push({ h: q, s }); if (pins.length > 13) break }
  let c = px(P(cx, cy)); if (!free(c)) c = null;
  if (!pins.some(p => p.h === picked)) picked = (pins.find(p => c && Math.hypot(p.s[0] - c[0], p.s[1] - c[1]) > 110) || pins[0])?.h;
  $('pins').innerHTML = (c ? `<span class="pin c" style="left:${c[0]}px;top:${c[1]}px" title="Centro"></span>` : '') + pins.map(p => `<button class="pin ${p.h === picked ? 'on' : ''}" data-h="${p.h.i}" style="left:${p.s[0]}px;top:${p.s[1]}px" aria-label="${esc(p.h.n)}" title="${esc(p.h.n)}"></button>`).join('');
  const sel = pins.find(p => p.h === picked), route = $('route');
  if (sel) {
    const a = P(cx, cy), b = P(sel.h.x, sel.h.y); route.setAttribute('d', c ? `M${a}L${b}` : '');
    $('dist').textContent = `${dist(km(cx, cy, sel.h.x, sel.h.y))} al centro`;
    $('selh').innerHTML = `<span><b>${esc(sel.h.n)}</b><small>${esc(sel.h.a || place(sel.h))}</small></span>${ico('arrow-up-right')}`; $('selh').href = urlOf(sel.h);
  }
  $('selh').hidden = $('dist').hidden = !sel;
}
$('pins').onclick = e => { const b = e.target.closest('[data-h]'); if (b) { picked = H[b.dataset.h]; layoutCity(); $('pins').querySelector('.on')?.focus({ preventScroll: true }) } };
$('dest').onchange = e => pickCity(e.target.value);
$('petals').onclick = e => { const b = e.target.closest('[data-c]'); if (b) pickCity(b.dataset.c) };
$('today').onclick = () => { const L = H.filter(h => h.w && h.t && h.src === 3); location.href = urlOf(L[Math.floor(Math.random() * L.length)]) };
pickCity(city, false);
new ResizeObserver(layoutCity).observe($('ell'));
$('gal').querySelectorAll('[data-i]').forEach(a => a.href = urlOf(H[a.dataset.i]));

/* buscador: destinos, departamentos y hoteles mientras escribes */
{ const q = $('bq'), box = $('sug'); let on = -1;
  const cierra = () => { box.hidden = true; on = -1; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant') };
  const abre = () => { const t = norm(q.value.trim()), w = t.split(/\s+/); if (!t) return cierra();
    const go = DEST.filter(d => norm(d[1]).includes(t)).map(d => [`destinos/${d[0]}.html`, 'map-pin', d[1], `${fmt(inDest[d[0]].length)} alojamientos`]);
    for (const r of regions) if (norm(r).includes(t)) go.push([`hoteles.html?departamento=${encodeURIComponent(r)}`, 'map-pin', r, 'Todo el departamento']);
    const nom = [], otros = []; for (const h of H) { if (nom.length > 4) break; if (!w.every(x => h.f.includes(x))) continue; const n = norm(h.n); (w.every(x => n.includes(x)) ? nom : otros.length < 5 ? otros : []).push(h) }
    const ho = [...nom, ...otros].slice(0, Math.max(3, 6 - go.length)).map(h => [urlOf(h), 'bed-double', h.n, `${kinds[h.k]} en ${place(h)}`]);
    const L = [...go.slice(0, 4), ...ho]; on = -1; q.removeAttribute('aria-activedescendant');
    box.innerHTML = L.length ? L.map(([u, i, a, b], k) => `<li role="option" id="s${k}" aria-selected="false"><a tabindex="-1" href="${esc(u)}">${ico(i)}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></a></li>`).join('') : '<li class="nada">Sin coincidencias. Prueba con una ciudad o parte del nombre.</li>';
    box.hidden = false; q.setAttribute('aria-expanded', true) };
  q.oninput = abre; q.onfocus = abre;
  q.onkeydown = e => { const L = [...box.querySelectorAll('[role=option]')]; if (e.key === 'Escape') { if (!box.hidden) e.preventDefault(); return cierra() }
    if (e.key === 'Enter' && on >= 0 && !box.hidden) { e.preventDefault(); return L[on].firstChild.click() }
    if (box.hidden || !L.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
    on = e.key === 'ArrowDown' ? (on + 1) % L.length : (on <= 0 ? L.length : on) - 1; L.forEach((l, k) => l.setAttribute('aria-selected', k === on)); q.setAttribute('aria-activedescendant', 's' + on) };
  document.addEventListener('pointerdown', e => { if (!$('busca').contains(e.target)) cierra() });
  $('busca').addEventListener('focusout', e => { if (e.relatedTarget && !$('busca').contains(e.relatedTarget)) cierra() });
  if (document.activeElement === q) abre();
}
