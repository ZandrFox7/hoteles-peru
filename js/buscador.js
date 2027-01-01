// Buscador con sugerencias: países, regiones, ciudades y alojamientos de todo el mundo
import { $, ROOT, DEST, PAISES, tot, trae, ciudades, alta, norm, fmt, esc, ico, kinds, place, urlOf, aPais, aRegion, aCiudad } from './base.js';
const VACIAS = new Set('hotel hoteles hotels hostal hostel hospedaje lodge inn casa la el los las de del y and the boutique by suites suite resort spa motel guesthouse guest house apartments apartment apartamentos b bb bed breakfast pension le les du des di il das der die hotell otel pousada residence a an at in of villa rooms campground camping en'.split(' '));
let largos; const palabras = q => norm(q).match(/[\p{L}\p{N}]+/gu) || [];
// archivo del índice que corresponde a una palabra (las letras con muchos hoteles están partidas en más archivos)
async function indice(w) { largos ??= new Set((await trae('mundo')).largos); const ascii = /^[a-z0-9]+$/.test(w); if (ascii && w.length < 2) return []; let k = ascii ? w.slice(0, 2) : 'u' + w.codePointAt(0).toString(16);
  while (largos.has(k)) { if (w.length <= k.length) { k += '_'; break } k = w.slice(0, k.length + 1) }
  const d = await trae('b/' + k).catch(() => null); return d ? d[1].map(r => ({ n: r[0], k: r[1], x: r[2], y: r[3], l: d[0][r[4]][0], c: d[0][r[4]][1], corto: true })) : [] }
// alojamientos por nombre; «nombre ciudad» también vale
export async function porNombre(q, iso, max = 60) {
  const W = palabras(q), prop = W.filter(w => !VACIAS.has(w)); if (!prop.length) return [];
  for (const w of [...prop].sort((a, b) => b.length - a.length).slice(0, 3)) { const o = [], ya = new Set();
    for (const h of await indice(w)) { if (iso && h.c !== iso) continue; const f = norm(`${h.n} ${h.l} ${PAISES.find(p => p.iso === h.c)?.n}`); if (!prop.every(p => f.includes(p))) continue; const id = h.n + h.x; if (ya.has(id)) continue; ya.add(id); const n = norm(h.n); h.p = prop.every(p => n.includes(p)) ? 0 : 1; o.push(h); if (o.length > 400) break }
    if (o.length) return o.sort((a, b) => a.p - b.p).slice(0, max).map(({ p, ...h }) => alta(h)) }
  return [];
}
// lugares que empiezan o contienen lo escrito, los más conocidos primero: [enlace, nombre, detalle, zona]
export async function lugares(q, max = 6) {
  const t = norm(q.trim()).replace(/\s+/g, ' '); if (!t) return []; const o = [], enc = f => f === t ? 3 : f.startsWith(t) ? 2 : f.includes(' ' + t) ? 1 : 0, pon = (v, p, ...r) => v && o.push([v * 1e9 + p, ...r]);
  for (const p of PAISES) { pon(enc(norm(p.n)), p.c * 400 + 2e7, aPais(p), p.n, `País, ${fmt(p.c)} alojamientos`, 'p:' + p.iso); if (t.length > 2) for (const r of p.r) pon(enc(norm(r[0])), r[1] * 20, aRegion(p, r[0]), r[0], `Región de ${p.n}, ${fmt(r[1])} alojamientos`, `r:${p.iso}:${r[0]}`) }
  const C = await ciudades().catch(() => []), otro = Object.fromEntries(C.filter(c => c.alt).map(c => [c.p.iso + c.n, c.alt]).reverse());
  for (const d of DEST) pon(Math.max(enc(norm(d[1])), enc(otro[d[4] + d[1]] || '')), 3e7, `${ROOT}destinos/${d[0]}.html`, d[1], 'Destino con guía', 'd:' + d[0]);
  const nd = new Set(DEST.map(d => d[4] + d[1]));
  for (const c of C) { if (nd.has(c.p.iso + c.n)) continue; pon(Math.max(enc(norm(c.n)), Math.min(2, enc(c.alt))), c.pob * 1000 + c.c, aCiudad(c), c.n, `${c.r ? c.r + ', ' : ''}${c.p.n}, ${fmt(c.c)} alojamientos`, 'c:' + c.id) }
  return o.sort((a, b) => b[0] - a[0]).slice(0, max).map(x => x.slice(1));
}
// zona que se llama exactamente así, para que escribir «Tokio» y pulsar Enter funcione
export async function exacto(q) { const t = norm(q.trim()); if (!t) return; const C = await ciudades().catch(() => []), d = DEST.find(d => norm(d[1]) === t || C.some(c => c.alt === t && c.n === d[1] && c.p.iso === d[4])); if (d) return 'd:' + d[0]; const e = (await lugares(q, 8)).find(l => norm(l[1]) === t); if (e) return e[3]; const c = C.filter(c => ` ${c.alt} `.includes(` ${t} `)).sort((a, b) => b.pob - a.pob)[0]; return c && 'c:' + c.id }
// lista desplegable accesible; elige(zona) devuelve true si la página se encarga sin navegar
export function buscador(q, box, { elige, hoteles = true } = {}) {
  let on = -1, turno = 0, tm;
  const cierra = () => { turno++; clearTimeout(tm); box.hidden = true; on = -1; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant') };
  const pinta = (L, mas) => { on = -1; q.removeAttribute('aria-activedescendant');
    box.innerHTML = L.length ? L.map(([u, i, a, b, z], k) => `<li role="option" id="s${k}" aria-selected="false"><a tabindex="-1" href="${esc(u)}"${z ? ` data-z="${esc(z)}"` : ''}>${ico(i)}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></a></li>`).join('') : `<li class="nada">${mas ? 'Buscando…' : 'Sin coincidencias. Prueba con una ciudad, un país o parte del nombre.'}</li>`;
    box.hidden = !L.length && !hoteles; q.setAttribute('aria-expanded', !box.hidden) };
  const abre = async () => { const t = q.value.trim(), mio = ++turno; if (!t) return cierra();
    const go = (await lugares(t, hoteles ? 4 : 6)).map(([u, a, b, z]) => [u, 'map-pin', a, b, z]); if (mio !== turno) return; pinta(go, hoteles); if (!hoteles) return;
    const ho = await porNombre(t, '', 7 - go.length).catch(() => []); if (mio !== turno || on >= 0) return; pinta([...go, ...ho.map(h => [urlOf(h), 'bed-double', h.n, `${kinds[h.k]} en ${place(h)}`])]) };
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(abre, 120) }); q.addEventListener('focus', () => { ciudades().catch(() => {}); if (q.value && hoteles) abre() });
  q.addEventListener('keydown', e => { const L = [...box.querySelectorAll('[role=option]')]; if (e.key === 'Escape') { if (!box.hidden) e.preventDefault(); return cierra() }
    if (e.key === 'Enter') { if (on >= 0 && !box.hidden) { e.preventDefault(); L[on].firstChild.click() } else if (!hoteles) cierra(); return }
    if (box.hidden || !L.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
    on = e.key === 'ArrowDown' ? (on + 1) % L.length : (on <= 0 ? L.length : on) - 1; L.forEach((l, k) => l.setAttribute('aria-selected', k === on)); q.setAttribute('aria-activedescendant', 's' + on) });
  box.addEventListener('click', e => { const a = e.target.closest('a[data-z]'); if (a && elige && !e.ctrlKey && !e.metaKey && elige(a.dataset.z)) { e.preventDefault(); cierra() } });
  const dentro = n => q.parentElement.contains(n) || box.contains(n);
  document.addEventListener('pointerdown', e => { if (!dentro(e.target)) cierra() });
  q.addEventListener('focusout', e => { if (e.relatedTarget && !dentro(e.relatedTarget)) cierra() });
  return { cierra };
}
