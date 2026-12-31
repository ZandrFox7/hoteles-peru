// Mapa propio en canvas: departamentos, calles de los 12 destinos y un punto por alojamiento
import { DEST, H, WX, WY, streets, peru, regions, esc, ico, kinds, place, urlOf } from './base.js';
export function crearMapa(box) {
  box.innerHTML = `<canvas role="img" aria-label="Mapa con los alojamientos"></canvas><div class="tip" hidden></div><div class="zoom">${[['zi', 'Acercar', 'plus'], ['zo', 'Alejar', 'minus'], ['zr', 'Encuadrar', 'locate-fixed']].map(b => `<button class="round" data-z="${b[0]}" aria-label="${b[1]}">${ico(b[2])}</button>`).join('')}</div><a class="mcard" hidden></a><div class="hint"></div>`;
  const cv = box.querySelector('canvas'), tip = box.querySelector('.tip'), card = box.querySelector('.mcard'), hintEl = box.querySelector('.hint'), btn = z => box.querySelector(`[data-z=${z}]`);
  let res = [], act = null, sel = null, zona = '', junto = false, centro = null;
  const pick = h => { sel = act = h; card.hidden = false; card.href = urlOf(h); card.innerHTML = `<span><b>${esc(h.n)}</b><small>${kinds[h.k]} en ${esc(place(h))}</small></span>${ico('arrow-right')}`; draw() };
const cx2 = cv.getContext('2d'), regs = Object.entries(peru).map(([n, d]) => [n, new Path2D(d)]);
const roads = DEST.map(([id]) => { const m = streets[id]; return { m, a: new Path2D(m.a), b: new Path2D(m.b), x: WX(m.c[0] - .0105), y: WY(m.c[1] + .0125) } });
const labels = regions.map(r => { const L = H.filter(h => h.r === r), mid = a => a.sort((p, q) => p - q)[a.length >> 1]; return [r, mid(L.map(h => h.wx)), mid(L.map(h => h.wy))] });
let V = { x: 0, y: 0, k: 1 }, pend = 0;
const draw = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; paintMap() }) };
function paintMap() {
  const w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!w) return;
  if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D) }
  const c = cx2, k = V.k; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h);
  c.setTransform(D * k, 0, 0, D * k, -V.x * k * D, -V.y * k * D); c.lineJoin = 'round';
  const zr = zona[0] === 'r' ? zona.slice(2) : '';
  for (const [n, p] of regs) { c.fillStyle = n === zr ? '#fff' : '#f1f1ee'; c.fill(p); c.strokeStyle = '#c3c4be'; c.lineWidth = 1 / k; c.stroke(p) }
  if (k > 60) for (const r of roads) { if (r.x > V.x + w / k || r.y > V.y + h / k || r.x + 1.7 < V.x || r.y + 2.1 < V.y) continue; c.save(); c.translate(r.x, r.y); c.scale(.00168, .0017); c.strokeStyle = '#cfd0ca'; c.lineWidth = 4; c.stroke(r.b); c.strokeStyle = '#b9bab3'; c.lineWidth = 9; c.stroke(r.a); c.restore() }
  c.setTransform(D, 0, 0, D, 0, 0);
  const rad = Math.min(6, 1.5 + Math.log2(k + 1) * .55 + (res.length < 400 ? 1.2 : 0)); c.fillStyle = '#1b1b1b'; c.globalAlpha = res.length > 4000 && k < 4 ? .55 : .85; c.beginPath();
  for (const q of res) { const X = (q.wx - V.x) * k, Y = (q.wy - V.y) * k; if (X < -9 || Y < -9 || X > w + 9 || Y > h + 9) continue; c.moveTo(X + rad, Y); c.arc(X, Y, rad, 0, 7) } c.fill(); if (res.length < 2500) { c.strokeStyle = '#f1f1ee'; c.lineWidth = 1.2; c.stroke() } c.globalAlpha = 1;
  c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#f1f1ee'; c.fillStyle = '#1b1b1b'; c.font = '500 13px "Host Grotesk",Arial,sans-serif';
  const put = [], lab = (t, x, y) => { const X = (x - V.x) * k, Y = (y - V.y) * k, m = c.measureText(t).width / 2 + 4; if (X < m || X > w - m || Y < 16 || Y > h - 34 || put.some(p => Math.abs(p[0] - X) < p[2] + m && Math.abs(p[1] - Y) < 20)) return; put.push([X, Y, m]); c.strokeText(t, X, Y); c.fillText(t, X, Y) };
  if (k > 9) for (const [id, n] of DEST) lab(n, WX(streets[id].c[0]), WY(streets[id].c[1]) - 14 / k);
  if (k < 40) for (const l of labels) lab(l[0], l[1], l[2] - 10 / k);
  if (act) { const X = (act.wx - V.x) * k, Y = (act.wy - V.y) * k; c.beginPath(); c.arc(X, Y, 10, 0, 7); c.fillStyle = '#cbe86b'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 5; c.fill(); c.stroke();
    const t = tip; t.hidden = X < 0 || Y < 40 || X > w || Y > h; t.textContent = act.n; const m = Math.min(130, act.n.length * 4 + 14); t.style.left = Math.max(m, Math.min(w - m, X)) + 'px'; t.style.top = Y + 'px' } else tip.hidden = true;
  hintEl.textContent = sel || k > 30 ? '' : matchMedia('(pointer:coarse)').matches ? 'Usa los botones para acercar y toca un punto' : 'Acerca con los botones o Ctrl y la rueda. Haz clic en un punto.';
}
function frame() {
  if (centro) { const k = centro.k, w = cv.clientWidth, h = cv.clientHeight; V = { k, x: centro.x - w / k / 2, y: centro.y - h / k / 2 }; return draw() }
  const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; let x0 = 0, x1 = 1050, y0 = 0, y1 = 1500;
  if (res.length && junto) { const X = res.map(r => r.wx).sort((a, b) => a - b), Y = res.map(r => r.wy).sort((a, b) => a - b), a = Math.floor(X.length * (zona[0] === 'd' ? .09 : .01)), b = X.length - 1 - a; x0 = X[a]; x1 = X[b]; y0 = Y[a]; y1 = Y[b] }
  else if (res.length) { x0 = 10; x1 = 1040; y0 = 5; y1 = 1500 }
  const k = Math.max(.1, Math.min(300, (w - 50) / Math.max(.2, x1 - x0), (h - 70) / Math.max(.2, y1 - y0))); V = { k, x: (x0 + x1) / 2 - w / k / 2, y: (y0 + y1) / 2 - h / k / 2 }; draw();
}
function zoom(f, X = cv.clientWidth / 2, Y = cv.clientHeight / 2) { const k = Math.max(.25, Math.min(900, V.k * f)); V.x += X / V.k - X / k; V.y += Y / V.k - Y / k; V.k = k; draw() }
btn('zi').onclick = () => zoom(2); btn('zo').onclick = () => zoom(.5); btn('zr').onclick = frame;
cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .005), e.offsetX, e.offsetY) }, { passive: false });
const hit = (X, Y, R) => { let b = null, m = R; for (const q of res) { const d = Math.hypot((q.wx - V.x) * V.k - X, (q.wy - V.y) * V.k - Y); if (d < m) { m = d; b = q } } return b };
let dr = null;
cv.onpointerdown = e => { dr = { x: e.offsetX, y: e.offsetY, vx: V.x, vy: V.y, mv: 0 }; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId) };
cv.onpointermove = e => { if (dr) { const dx = e.offsetX - dr.x, dy = e.offsetY - dr.y; dr.mv = Math.max(dr.mv, Math.hypot(dx, dy)); if (dr.mv > 4) { cv.classList.add('drag'); V.x = dr.vx - dx / V.k; V.y = dr.vy - dy / V.k; draw() } } else { const h = hit(e.offsetX, e.offsetY, 12); cv.style.cursor = h ? 'pointer' : ''; if (h !== act) { act = h || sel; draw() } } };
cv.onpointerup = e => { if (dr && dr.mv < 6) { const h = hit(e.offsetX, e.offsetY, e.pointerType === 'mouse' ? 12 : 22); if (h) { act = h; draw(); pick(h) } } dr = null; cv.classList.remove('drag') };
cv.onpointercancel = () => { dr = null; cv.classList.remove('drag') };
  let lw = 0; new ResizeObserver(() => { if (cv.clientWidth !== lw) { lw = cv.clientWidth; frame() } else draw() }).observe(cv); document.fonts?.ready.then(draw);
  return {
    pon(r, o = {}) { res = r; zona = o.zona || ''; junto = o.junto ?? true; centro = o.centro || null; if (!r.includes(sel)) { sel = null; card.hidden = true } act = sel; frame() },
    marca(h) { if (act !== h) { act = h || sel; draw() } },
    fija(h) { sel = act = h; draw() },
  };
}
