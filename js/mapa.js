// Mapa propio en canvas: países, regiones, calles de los destinos y un punto por alojamiento
import { DEST, PAISES, WX, WY, LX, LY, trae, esc, ico, kinds, place, urlOf, calm } from './base.js';
const paises = Object.entries(await trae('mundo-mapa')).map(([iso, d]) => [iso, new Path2D(d)]);
// las regiones y las calles se piden cuando el mapa se acerca a ellas; las comparten todos los mapas de la página
const regs = {}, roads = {}, mapas = new Set(), pide = (en, k, f, arma) => { if (k in en) return; en[k] = null; trae(f).then(d => { en[k] = arma(d); mapas.forEach(m => m()) }).catch(() => setTimeout(() => delete en[k], 8000)) };
const marco = p => p.mu ??= [WX(p.m[0]), WY(p.m[3]), WX(p.m[2]), WY(p.m[1])];
const porN = [...PAISES].sort((a, b) => b.c - a.c);
const corto = n => n > 9999 ? Math.round(n / 1000) + ' k' : n.toLocaleString('en-US');
export function crearMapa(box, op = {}) {
  box.innerHTML = `<canvas role="img" aria-label="Mapa con los alojamientos"></canvas><div class="tip" hidden></div><div class="zoom">${[['zi', 'Acercar', 'plus'], ['zo', 'Alejar', 'minus'], ['zr', 'Encuadrar', 'locate-fixed']].map(b => `<button class="round" data-z="${b[0]}" aria-label="${b[1]}">${ico(b[2])}</button>`).join('')}</div><button class="aqui" hidden>${ico('search')}Buscar en esta zona</button><a class="mcard" hidden></a><div class="hint"></div>`;
  const cv = box.querySelector('canvas'), tip = box.querySelector('.tip'), card = box.querySelector('.mcard'), hintEl = box.querySelector('.hint'), btn = z => box.querySelector(`[data-z=${z}]`);
  const aqui = box.querySelector('.aqui'), movio = () => { if (op.buscar) aqui.hidden = false };
  let res = [], marcoZ = null, lista = [], G = [], act = null, sel = null, fijo = false, caja = null, zona = '', junto = false, centro = null;
  const suelta = () => { sel = act = null; card.hidden = true; op.elige?.(null); draw() };
  const pick = h => { sel = act = h; op.elige?.(h); card.hidden = false; card.href = urlOf(h); card.innerHTML = `<span><b>${esc(h.n)}</b><small>${kinds[h.k]} en ${esc(place(h))}</small></span>${ico('arrow-right')}`; draw() };
const cx2 = cv.getContext('2d');
let V = { x: 0, y: 0, k: 1 }, pend = 0;
const draw = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; paintMap() }) };
mapas.add(draw);
function paintMap() {
  const w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!w) return;
  if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D) }
  const c = cx2, k = V.k; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h);
  c.setTransform(D * k, 0, 0, D * k, -V.x * k * D, -V.y * k * D); c.lineJoin = 'round';
  const x1 = V.x + w / k, y1 = V.y + h / k, [zp, zr] = zona[0] === 'r' ? [zona.slice(2, 4), zona.slice(5)] : [zona[0] === 'p' ? zona.slice(2) : '', ''];
  // países a la vista; con pocos y de cerca, también sus regiones
  const cerca = PAISES.filter(p => { const m = marco(p); return m[0] < x1 && m[2] > V.x && m[1] < y1 && m[3] > V.y && ((m[2] - m[0]) * k > w * .3 || (m[3] - m[1]) * k > h * .3 || p.iso === zp) && (p.iso === zp || k > .25) }).slice(0, 9);
  for (const p of cerca) pide(regs, p.iso, 'reg/' + p.iso, d => d.filter(r => r[1]).map(r => [r[0], new Path2D(r[1])]));
  const conRegs = new Set(cerca.filter(p => regs[p.iso]?.length).map(p => p.iso));
  c.strokeStyle = '#c3c4be'; c.lineWidth = 1 / k;
  for (const [iso, p] of paises) if (!conRegs.has(iso)) { c.fillStyle = iso === zp && !zr ? '#fff' : '#f1f1ee'; c.fill(p); c.stroke(p) }
  for (const iso of conRegs) for (const [n, p] of regs[iso]) { c.fillStyle = iso === zp && (!zr || n === zr) ? '#fff' : '#f1f1ee'; c.fill(p); c.stroke(p) }
  if (k > 60) for (const d of DEST) { const X = WX(d[5]), Y = WY(d[6]); if (X > x1 + 2 || Y > y1 + 2 || X < V.x - 2 || Y < V.y - 2) continue;
    pide(roads, d[0], 'calles/' + d[0], m => ({ a: new Path2D(m.a), b: new Path2D(m.b), x: WX(m.c[0] - m.h), y: WY(m.c[1] + .0125), sx: m.h * .16, sy: (WY(m.c[1] - .0125) - WY(m.c[1] + .0125)) / 1190 })); const r = roads[d[0]]; if (!r) continue;
    c.save(); c.translate(r.x, r.y); c.scale(r.sx, r.sy); c.strokeStyle = '#cfd0ca'; c.lineWidth = 4; c.stroke(r.b); c.strokeStyle = '#b9bab3'; c.lineWidth = 9; c.stroke(r.a); c.restore() }
  c.setTransform(D, 0, 0, D, 0, 0);
  // agrupar: celdas fijas al terreno para que los grupos no bailen al arrastrar; los hoteles de la lista van aparte, con su número
  const P = [], fuera = new Set();
  if (k > 14) lista.forEach((q, i) => { const X = (q.wx - V.x) * k, Y = (q.wy - V.y) * k; if (X < 0 || Y < 0 || X > w || Y > h || P.some(p => Math.hypot(p.X - X, p.Y - Y) < 27)) return; P.push({ X, Y, r: 14, n: 1, h: q, num: fijo ? ' ' : i + 1 }); fuera.add(q) });
  const cell = 58 / 2 ** Math.round(Math.log2(k)), cs = new Map();
  for (const q of res) { const X = (q.wx - V.x) * k, Y = (q.wy - V.y) * k; if (X < -40 || Y < -40 || X > w + 40 || Y > h + 40 || fuera.has(q)) continue;
    const id = Math.floor(q.wx / cell) * 1e7 + Math.floor(q.wy / cell), u = q.peso || 1, g = cs.get(id); if (g) { g.n += u; g.X += X * u; g.Y += Y * u; g.L.push(q) } else cs.set(id, { n: u, X: X * u, Y: Y * u, L: [q] }) }
  const R = n => n < 2 ? 6 : n > 999 ? Math.min(29, 15 + Math.log2(n) * .8) : 12 + Math.log2(n) * 1.1, C = [];
  for (const g of [...cs.values()].map(g => (g.X /= g.n, g.Y /= g.n, g)).sort((a, b) => b.n - a.n)) { const r = R(g.n), o = C.find(o => Math.hypot(o.X - g.X, o.Y - g.Y) < o.r + r + 1); if (o) { o.X = (o.X * o.n + g.X * g.n) / (o.n + g.n); o.Y = (o.Y * o.n + g.Y * g.n) / (o.n + g.n); o.n += g.n; o.L.push(...g.L); o.r = R(o.n) } else C.push({ ...g, r }) }
  for (const g of C) { g.h = g.L.length === 1 && !g.L[0].peso ? g.L[0] : null; for (const p of P) { const dx = g.X - p.X, dy = g.Y - p.Y, d = Math.hypot(dx, dy) || 1, m = g.r + p.r + 1; if (d < m) { g.X = p.X + dx / d * m; g.Y = p.Y + dy / d * m } } }
  // al apartarse de un número, un grupo puede quedar sobre otro: se unen
  for (let i = 0; i < C.length; i++) for (let j = C.length - 1; j > i; j--) { const a = C[i], b = C[j]; if (Math.hypot(a.X - b.X, a.Y - b.Y) < a.r + b.r - 5) { a.n += b.n; a.L.push(...b.L); a.r = R(a.n); a.h = null; C.splice(j, 1) } }
  G = [...P, ...C]; c.textBaseline = 'middle'; c.textAlign = 'center';
  for (const g of [...C, ...P]) { c.beginPath(); c.arc(g.X, g.Y, g.r, 0, 7); c.fillStyle = g.num ? '#cbe86b' : '#1b1b1b'; c.fill(); c.strokeStyle = g.num ? '#1b1b1b' : '#f1f1ee'; c.lineWidth = g.num ? 2 : 1.5; c.stroke();
    if (g.num || g.n > 1) { c.fillStyle = g.num ? '#1b1b1b' : '#fff'; c.font = `600 ${g.n > 999 ? 11.5 : 12.5}px "Host Grotesk",Arial,sans-serif`; c.fillText(g.num || corto(g.n), g.X, g.Y + .5) } }
  c.textBaseline = 'alphabetic';
  c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#f1f1ee'; c.fillStyle = '#1b1b1b'; c.font = '500 13px "Host Grotesk",Arial,sans-serif';
  const put = G.map(g => [g.X, g.Y, g.r]), lab = (t, x, y) => { const X = (x - V.x) * k, Y = (y - V.y) * k, m = c.measureText(t).width / 2 + 4; if (X < m || X > w - m || Y < 16 || Y > h - 34 || put.some(p => Math.abs(p[0] - X) < p[2] + m && Math.abs(p[1] - Y + 4) < Math.max(17, p[2] + 7))) return; put.push([X, Y, m]); c.strokeText(t, X, Y); c.fillText(t, X, Y) };
  if (k > 9) for (const d of DEST) lab(d[1], WX(d[5]), WY(d[6]) - 30 / k);
  if (k < 40) for (const p of cerca) if (regs[p.iso]) for (const r of p.r) lab(r[0], WX(r[2]), WY(r[3]) - 30 / k);
  if (k < 3) for (const p of porN) { const m = marco(p); if (!conRegs.has(p.iso) && ((m[2] - m[0]) * k > 34 || p.c > 4000)) lab(p.n, (m[0] + m[2]) / 2, (m[1] + m[3]) / 2 + 30 / k) }
  if (act) { const p = G.find(g => g.num && g.h === act), X = (act.wx - V.x) * k, Y = (act.wy - V.y) * k; c.beginPath(); c.arc(X, Y, p ? 17 : 10, 0, 7); c.fillStyle = '#cbe86b'; c.strokeStyle = '#1b1b1b'; c.lineWidth = p ? 4 : 5; c.fill(); c.stroke(); if (p) { c.fillStyle = '#1b1b1b'; c.font = '700 14px "Host Grotesk",Arial,sans-serif'; c.textBaseline = 'middle'; c.fillText(p.num, X, Y + .5); c.textBaseline = 'alphabetic' }
    const t = tip; t.hidden = X < 0 || Y < 40 || X > w || Y > h; t.textContent = act.n; const m = Math.min(130, act.n.length * 4 + 14); t.style.left = Math.max(m, Math.min(w - m, X)) + 'px'; t.style.top = Y + 'px' } else tip.hidden = true;
  hintEl.textContent = sel || k > 30 ? '' : matchMedia('(pointer:coarse)').matches ? 'Toca un grupo para acercarte' : 'Haz clic en un grupo para acercarte';
}
function frame() {
  aqui.hidden = true;
  if (centro) { const k = centro.k, w = cv.clientWidth, h = cv.clientHeight; V = { k, x: centro.x - w / k / 2, y: centro.y - h / k / 2 }; return draw() }
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (caja) { const k = Math.min(900, w / (caja[2] - caja[0]), h / (caja[3] - caja[1])); V = { k, x: (caja[0] + caja[2]) / 2 - w / k / 2, y: (caja[1] + caja[3]) / 2 - h / k / 2 }; return draw() }
  let [x0, y0, x1, y1] = marcoZ || [WX(-125), WY(66), WX(155), WY(-46)];
  if (res.length && junto) { const X = res.map(r => r.wx).sort((a, b) => a - b), Y = res.map(r => r.wy).sort((a, b) => a - b), a = Math.floor(X.length * ('dc'.includes(zona[0] || '-') ? .09 : .01)), b = X.length - 1 - a; x0 = X[a]; x1 = X[b]; y0 = Y[a]; y1 = Y[b] }
  const k = Math.max(.015, Math.min(300, (w - 50) / Math.max(.2, x1 - x0), (h - 70) / Math.max(.2, y1 - y0))); V = { k, x: (x0 + x1) / 2 - w / k / 2, y: (y0 + y1) / 2 - h / k / 2 }; draw();
}
function zoom(f, X = cv.clientWidth / 2, Y = cv.clientHeight / 2) { const k = Math.max(.015, Math.min(900, V.k * f)); V.x += X / V.k - X / k; V.y += Y / V.k - Y / k; V.k = k; draw() }
btn('zi').onclick = () => { zoom(2); movio() }; btn('zo').onclick = () => { zoom(.5); movio() }; btn('zr').onclick = frame;
cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .005), e.offsetX, e.offsetY); movio() }, { passive: false });
cv.ondblclick = e => { zoom(2, e.offsetX, e.offsetY); movio() };
aqui.onclick = () => { aqui.hidden = true; op.buscar([LX(V.x), LY(V.y + cv.clientHeight / V.k), LX(V.x + cv.clientWidth / V.k), LY(V.y)]) };
const hit = (X, Y, x) => { let b = null, m = 1e9; for (const g of G) { const d = Math.hypot(g.X - X, g.Y - Y); if (d < Math.max(g.r + 3, x) && d < m) { m = d; b = g } } return b };
// acercarse hasta que el grupo se separe
const abre = g => { const X = g.L.map(q => q.wx), Y = g.L.map(q => q.wy), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = cv.clientWidth, h = cv.clientHeight;
  if (g.L.length === 1 && g.L[0].ir) return g.L[0].ir();
  if (V.k > 850 || Math.max(x1 - x0, y1 - y0) < .004) return pick(g.L[0]);
  const k = Math.min(900, Math.max(V.k * 1.8, Math.min((w - 110) / Math.max(.02, x1 - x0), (h - 150) / Math.max(.02, y1 - y0)))), a = { ...V }, z = { k, x: (x0 + x1) / 2 - w / k / 2, y: (y0 + y1) / 2 - h / k / 2 }; movio();
  if (calm) { V = z; return draw() }
  const t0 = performance.now(), cx = a.x + w / a.k / 2, cy = a.y + h / a.k / 2, ex = (x0 + x1) / 2, ey = (y0 + y1) / 2, mio = ++viaje;
  const paso = t => { if (mio !== viaje) return; const p = Math.min(1, (t - t0) / 420), e = 1 - (1 - p) ** 3, kk = a.k * (k / a.k) ** e, f = k === a.k ? e : (1 / a.k - 1 / kk) / (1 / a.k - 1 / k); V = { k: kk, x: cx + (ex - cx) * f - w / kk / 2, y: cy + (ey - cy) * f - h / kk / 2 }; draw(); if (p < 1) requestAnimationFrame(paso) }; requestAnimationFrame(paso) };
let dr = null, viaje = 0; const dedos = new Map(); if (op.gestos) cv.style.touchAction = 'none';
cv.onpointerdown = e => { viaje++; dedos.set(e.pointerId, [e.offsetX, e.offsetY]); dr = { x: e.offsetX, y: e.offsetY, vx: V.x, vy: V.y, mv: dedos.size > 1 ? 99 : 0 }; if (e.pointerType === 'mouse' || op.gestos) cv.setPointerCapture(e.pointerId) };
cv.onpointermove = e => {
  if (dedos.size === 2 && dedos.has(e.pointerId)) { const [o] = [...dedos].filter(d => d[0] !== e.pointerId).map(d => d[1]), v = dedos.get(e.pointerId), d0 = Math.hypot(v[0] - o[0], v[1] - o[1]), d1 = Math.hypot(e.offsetX - o[0], e.offsetY - o[1]);
    dedos.set(e.pointerId, [e.offsetX, e.offsetY]); V.x -= (e.offsetX - v[0]) / 2 / V.k; V.y -= (e.offsetY - v[1]) / 2 / V.k; if (d0 > 8) zoom(d1 / d0, (e.offsetX + o[0]) / 2, (e.offsetY + o[1]) / 2); return movio() }
  if (dr) { const dx = e.offsetX - dr.x, dy = e.offsetY - dr.y; dr.mv = Math.max(dr.mv, Math.hypot(dx, dy)); if (dr.mv > 4 && dedos.size < 2) { cv.classList.add('drag'); V.x = dr.vx - dx / V.k; V.y = dr.vy - dy / V.k; movio(); draw() } }
  else { const g = hit(e.offsetX, e.offsetY, 12), h = g?.h || null; cv.style.cursor = g ? 'pointer' : ''; if ((h || sel) !== act) { act = h || sel; op.sobre?.(h); draw() } } };
const fin = e => { dedos.delete(e.pointerId); cv.classList.remove('drag'); const [q] = dedos.values(); dr = q ? { x: q[0], y: q[1], vx: V.x, vy: V.y, mv: 99 } : null };
cv.onpointerup = e => { if (dr && dr.mv < 6) { const g = hit(e.offsetX, e.offsetY, e.pointerType === 'mouse' ? 12 : 22); if (!g) { if (sel && !fijo) suelta() } else if (g.h) pick(g.h); else abre(g) } fin(e) };
cv.onpointercancel = fin;
cv.onpointerleave = () => { if (!dr && act !== sel) { act = sel; op.sobre?.(null); draw() } };
  let lw = 0; new ResizeObserver(() => { if (cv.clientWidth !== lw) { lw = cv.clientWidth; frame() } else draw() }).observe(cv); document.fonts?.ready.then(draw);
  return {
    pon(r, o = {}) { res = r; zona = o.zona || ''; junto = o.junto ?? true; lista = o.lista || []; marcoZ = o.marco ? [WX(o.marco[0]), WY(o.marco[3]), WX(o.marco[2]), WY(o.marco[1])] : null; caja = o.caja ? [WX(o.caja[0]), WY(o.caja[3]), WX(o.caja[2]), WY(o.caja[1])] : null; centro = o.centro || null; if (!r.includes(sel)) { sel = null; card.hidden = true } act = sel; if (o.quieto) { aqui.hidden = true; draw() } else frame() },
    lista(l) { lista = l; draw() },
    marca(h) { if (act !== h) { act = h || sel; draw() } },
    fija(h) { sel = act = h; fijo = true; lista = [h]; draw() },
  };
}
