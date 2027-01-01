"""Escribe data/calles/: las calles de cada destino. Uso: python3 scripts/mapas.py   (lee /tmp/w/road; las del Perú ya están hechas)"""
import json, os, math, pyarrow.parquet as pq
from shapely import from_wkb, simplify, get_parts, intersection, box
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); W = os.environ.get("HOSPEDA_TMP", "/tmp/w"); os.makedirs("data/calles", exist_ok=True)
save = lambda id, m: open(f"data/calles/{id}.json", "w").write(json.dumps(m, ensure_ascii=False, separators=(",", ":")))
if os.path.exists("data/calles.json"):
    for id, m in json.load(open("data/calles.json")).items(): save(id, dict(m, h=.0105))
MAIN = {"motorway", "trunk", "primary", "secondary", "tertiary"}; CALLE = {"residential", "pedestrian", "living_street", "unclassified"}
for id, _, _, x, y, *_ in json.load(open("scripts/destinos.json")):
    h = round(.0105 * math.cos(math.radians(13)) / math.cos(math.radians(y)), 5); v = .0125; bx = box(x - h, y - v, x + h, y + v)
    F = lambda X, Y: ((X - x + h) / (2 * h) * 1000, (y + v - Y) / (2 * v) * 1190)
    a, b, names = [], [], []
    for r in pq.read_table(f"{W}/road/{id}.parquet").to_pylist():
        if r["class"] not in MAIN | CALLE: continue
        g = intersection(from_wkb(r["geometry"]), bx)
        if g.is_empty: continue
        for p in get_parts(simplify(g, .00003)):
            if p.geom_type == "LineString": (a if r["class"] in MAIN else b).append("M" + "L".join("%d %d" % F(*c[:2]) for c in p.coords))
        nm = (r["names"] or {}).get("primary")
        if nm and g.geom_type == "LineString" and g.length > .0014 and len(nm) < 34:
            p, q = g.interpolate(.35, True), g.interpolate(.65, True); (X1, Y1), (X2, Y2) = F(p.x, p.y), F(q.x, q.y); an = math.degrees(math.atan2(Y2 - Y1, X2 - X1)); an = an - 180 if an > 90 else an + 180 if an < -90 else an
            names.append((g.length, nm, round((X1 + X2) / 2), round((Y1 + Y2) / 2), round(an)))
    names.sort(reverse=True); pick = []; sn = set()
    for _, nm, X, Y, an in names:
        if nm in sn or any(math.hypot(X - p[1], Y - p[2]) < 170 for p in pick): continue
        sn.add(nm); pick.append([nm, X, Y, an])
        if len(pick) > 9: break
    save(id, dict(c=[x, y], h=h, a="".join(a), b="".join(b), n=pick)); print(id, os.path.getsize(f"data/calles/{id}.json") // 1000, "KB", [p[0] for p in pick[:3]])
