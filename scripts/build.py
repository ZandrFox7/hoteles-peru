"""Une Overture Maps, OpenStreetMap y las fotos de Wikidata de todo el mundo, y escribe data/ en archivos pequeños que la web pide por zona.
Uso: python3 scripts/build.py   (lee /tmp/w: ov/ osm/ div/ wd.json; el Perú sale de scripts/peru.json para conservar los enlaces y guardados que ya existían)"""
import json, glob, gzip, re, unicodedata, math, collections, os, shutil, urllib.parse, sys, time
from multiprocessing import Pool
import numpy as np, pyarrow.parquet as pq
from scipy.spatial import cKDTree
from shapely import from_wkb, STRtree, points, simplify, get_parts
from babel import Locale
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); W = os.environ.get("HOSPEDA_TMP", "/tmp/w"); t0 = time.time()
log = lambda *a: print(f"{time.time()-t0:5.0f}s", *a, flush=True)
plain = lambda s: "".join(c for c in unicodedata.normalize("NFD", s or "") if not "\u0300" <= c <= "\u036f").lower()
ES = {k: v for k, v in Locale("es").territories.items() if len(k) == 2}; ES.update(HK="Hong Kong", MO="Macao", PS="Palestina", MM="Myanmar", CD="República Democrática del Congo", CG="Congo", XK="Kosovo", SZ="Esuatini")
STOP = set("hotel hoteles hotels hostal hostel hospedaje lodge inn casa la el los las de del y and the boutique by suites suite resort spa motel guesthouse guest house apartments apartment apartamentos b bb bed breakfast pension le les du des di il das der die hotell otel pousada residence hôtel a an at in of & villa rooms campground camping".split())
def toks(s): return re.findall(r"[^\W_]+", plain(s))
def key(s): T = toks(s); return frozenset(w for w in T if w not in STOP) or frozenset(T)
KS = ["Hotel", "Hostal", "Lodge", "Resort", "B&B", "Departamento", "Cabaña", "Camping"]
KIND = dict(hotel=0, motel=0, inn=0, country_house=0, hostel=1, guest_house=1, lodge=2, mountain_hut=2, resort=3, beach_resort=3, ski_resort=3, bed_and_breakfast=4, service_apartment=5, holiday_rental_home=5, self_catering_accommodation=5, cabin=6, cottage=6, campground=7, holiday_park=7)
BAD = re.compile(r"sauna|night ?club|ba[nñ]os? turco|agencia|\btours?\b|restaurant|inmobiliaria|\bventa\b|colegio|cl[ií]nica|\btelo\b|charging|electrolinera|cochera|\bparking\b|realt(y|or)|real estate|propert(y|ies)|management|rentals?\b|\bllc\b|\binc\b|travel agen|self storage|apartment homes|student|senior|assisted|nursing|funeral|wedding|car wash|laundry|cat hotel|dog |pet (hotel|resort)|kennel|casino$|permanently closed|\bclosed\b", re.I)
AG = re.compile(r"booking\.com|airbnb|tripadvisor|expedia|hotels\.com|agoda|paginasamarillas|facebook|instagram|wa\.me|whatsapp|google\.|trivago|despegar|linktr|hostelworld|ucoz|bit\.ly|goo\.gl|blogspot|kayak|minube|foursquare|youtube|tiktok|twitter|vrbo|yelp|trip\.com|ctrip|jalan\.net|rakuten|hotelscombined|priceline|orbitz|yellowpages", re.I)
LATAM = set("PE CL BR CO EC AR BO PY UY VE MX GT HN SV NI CR PA DO CU KR TW JP".split())  # ahí «motel» suele ser por horas
def web(u):
    for w in u or []:
        if w and len(w) < 120 and re.match(r"https?://[\w.-]+\.\w{2,}", w) and not AG.search(w): return w.split("?")[0].split("#")[0].rstrip("/")
def tel(ps):
    for p in filter(None, ps or []):
        q = re.sub(r"[^\d+]", "", re.split(r"[;,/]", p)[0])
        if re.fullmatch(r"\+\d{8,15}", q): return q
def tipo(n, k, iso):
    l = plain(n)
    if re.search(r"\bmotel", l) and iso in LATAM: return None
    if re.search(r"\blodge\b", l): return 2 if k != 0 or iso not in ("US", "CA", "GB") else 0
    if re.search(r"hostal|hostel|hospedaje|backpack|guest ?house|posada|pousada|albergue|auberge de jeunesse|homestay", l): return 1
    if re.search(r"resort", l): return 3 if k != 7 else 7
    if k in (None, 1) and re.search(r"\b(h.tel|hotell?|otel|gasthof|ryokan)\b|ホテル|旅館|酒店|宾馆|賓館|飯店|호텔|гостиница|отель|готель|فندق|โรงแรม|khach san|ξενοδοχειο|מלון", l): return 0
    return k
def caja(n):
    n = re.sub(r"\s+", " ", n).strip(); return n.title() if (n.isupper() and len(n) > 5 and " " in n) or n.islower() else n
def overture(f):
    o = []; T = pq.read_table(f)
    for r in T.to_pylist():
        h = r["taxonomy"]["hierarchy"]; a = (r["addresses"] or [{}])[0] or {}; iso = a.get("country"); cf = r["confidence"] or 0
        if cf < (.75 if h[-1] in ("holiday_rental_home", "campground") else .6) or iso == "PE" or h[-1] == "rv_park" or r["operating_status"] not in (None, "open"): continue
        n = ((r.get("names") or {}).get("primary") or "").strip()
        if not 2 < len(n) < 61 and not (len(n) == 2 and ord(n[0]) > 0x2e80) or BAD.search(n): continue
        if not iso: iso = ""
        k = tipo(n, KIND.get(h[-1]), iso)
        if k is None: continue
        b = r["bbox"]; o.append([iso, caja(n), k, (b["xmin"] + b["xmax"]) / 2, (b["ymin"] + b["ymax"]) / 2, (a.get("locality") or "").strip(), re.sub(r"\s+", " ", a.get("freeform") or "").strip()[:70], web(r["websites"]) or "", tel(r["phones"]) or "", 0, "", 1, 0, "", round(cf, 2)])
    return o
KO = dict(hotel=0, hostel=1, guest_house=1)
def osm(f):
    o = []
    for e in json.load(gzip.open(f)):
        g = e.get("tags", {}); c = e.get("center", e); x, y = c.get("lon"), c.get("lat"); n = g.get("name", "").strip()
        if x is None or g.get("tourism") not in KO or len(n) < 2 or len(n) > 60 or BAD.search(n) or any(k in g for k in ("disused", "abandoned")): continue
        am = ""; yes = lambda k, *v: g.get(k) in ("yes", *v)
        if yes("wheelchair", "limited"): am += "a"
        if yes("bar"): am += "b"
        if yes("air_conditioning"): am += "c"
        if yes("breakfast"): am += "d"
        if yes("parking"): am += "e"
        if yes("pets") or yes("dog"): am += "m"
        if yes("swimming_pool", "outdoor", "indoor"): am += "p"
        if yes("payment:credit_cards") or yes("payment:visa"): am += "t"
        if yes("internet_access", "wlan", "wifi"): am += "w"
        s = g.get("stars") or ""; s = int(s[0]) if s[:1] in tuple("12345") else 0
        rm = g.get("rooms", ""); rm = int(rm) if rm.isdigit() and 0 < int(rm) < 8000 else 0
        k = tipo(n, KO[g["tourism"]], ""); otro = next((g[t] for t in ("name:es", "name:en", "int_name", "name:latin") if 1 < len(g.get(t, "")) < 61), "")
        if otro and ord(n[0]) > 0x250 and ord(otro[0]) < 0x250: n = otro + "\0" + n  # nombre en letras latinas y, detrás, el original
        o.append(((e["type"], e["id"]), ["", n, k, x, y, g.get("addr:city") or "", " ".join(filter(None, [g.get("addr:street"), g.get("addr:housenumber")]))[:70], web([g.get("website"), g.get("contact:website")]) or "", tel([g.get("phone"), g.get("contact:phone"), g.get("contact:mobile")]) or "", s, am, 2, rm, g.get("wikidata") or "", .7]))
    return o
# campos de cada fila
ISO, N, K, X, Y, L, A, WEB, T, ST, AM, SRC, RM, PH, CF, RG = range(16)
def une(job):
    """quita duplicados de un país por nombre y cercanía; el primero en llegar conserva su lugar"""
    iso, H, WD = job; grid = collections.defaultdict(list); out = []
    for h in H:
        nl, _, no = h[N].partition("\0"); h[N] = nl; ky = key(nl); k2 = key(no) if no else ky; cx, cy = int(h[X] * 250 // 1), int(h[Y] * 250 // 1); cs = math.cos(math.radians(h[Y])); hit = None; dx = 1 + int(.0026 / cs * 250) if cs > .05 else 1; dx = min(dx, 4)
        for i in range(-dx, dx + 1):
            for j in (-1, 0, 1):
                for o, B in grid.get((cx + i, cy + j), ()):
                    d = math.hypot((h[X] - o[X]) * cs, h[Y] - o[Y]) * 111000
                    if d > 280: continue
                    m = len(ky & B)
                    if ky == B or k2 == B or m and (m / len(ky | B) >= .6 or m == min(len(ky), len(B)) and m > 1): hit = o; break
                if hit: break
            if hit: break
        if hit:
            if no and ord(hit[N][0]) > 0x250: hit[N] = nl
            for f in (A, WEB, T, ST, RM, L, PH):
                if not hit[f] and h[f]: hit[f] = h[f]
            hit[AM] = "".join(sorted(set(hit[AM]) | set(h[AM]))); hit[SRC] |= h[SRC]; hit[CF] = max(hit[CF], h[CF])
        else: grid[cx, cy].append((h, ky)); out.append(h)
    # fotos: por identificador de Wikidata, o por nombre y cercanía
    for h in out:
        if h[PH]: h[PH] = QID.get(h[PH], "")
    for n, x, y, img, w in WD:
        ky = key(n); cx, cy = int(x * 250 // 1), int(y * 250 // 1); cs = math.cos(math.radians(y)); best = None; dw = re.sub(r"^https?://(www\.)?", "", w or "").split("/")[0]
        for i in range(-2, 3):
            for j in (-1, 0, 1):
                for o, B in grid.get((cx + i, cy + j), ()):
                    d = math.hypot((x - o[X]) * cs, y - o[Y]) * 111000
                    if d > 300: continue
                    m = len(ky & B)
                    if m and (m / len(ky | B) >= .6 or m == min(len(ky), len(B)) and (m > 1 or d < 90)) or dw and dw in o[WEB] and d < 150:
                        if best is None or d < best[0]: best = (d, o)
        if best and not best[1][PH]: best[1][PH] = img
    return iso, out
B = json.load(open(W + "/wd.json"))["results"]["bindings"]; QID = {}; WDL = []
for b in B:
    q = b["h"]["value"].rsplit("/", 1)[1]; img = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1])
    if q in QID or not re.search(r"\.(jpe?g|png|webp|tiff?)$", img, re.I) or re.search(r"logo|map|plan\b|sign", img, re.I): continue
    QID[q] = img; m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", b["c"]["value"])
    if m and "l" in b: WDL.append([b["l"]["value"], float(m[1]), float(m[2]), img, b.get("w", {}).get("value", ""), b.get("iso", {}).get("value", "")])
if __name__ == "__main__":
    with Pool(4) as P:
        H = [h for o in P.imap_unordered(overture, glob.glob(W + "/ov/*.parquet")) for h in o]; log("overture", len(H))
        O = {k: v for o in P.imap_unordered(osm, glob.glob(W + "/osm/*.json.gz")) for k, v in o}; H += O.values(); log("osm", len(O))
    # región y país de cada punto
    G = pq.read_table(W + "/div/regiones.parquet").to_pylist(); REGS = [g for g in G if g["subtype"] == "region"]; PAIS = [g for g in G if g["subtype"] != "region"]
    latin = lambda s: bool(s) and all(ord(c) < 0x250 or 0x1e00 <= ord(c) < 0x1f00 or c in "’‘–" for c in s)
    nom = lambda g: next((s for s in (g["es"], g["name"] if latin(g["name"]) else None, g["en"]) if s), g["name"])
    def nice(n, c): n = n if c == "MX" else re.sub(r"(?i)^(Departamento|Región|Provincia|Estado|Prefectura|Gobernación|Óblast|Cantón|Condado) (Constitucional )?(de la |de los |de las |del |de )", "", n).strip(); return n[:1].upper() + n[1:]
    geo = [from_wkb(g["g"]) for g in REGS]; gp = [from_wkb(g["g"]) for g in PAIS]; XY = np.array([(h[X], h[Y]) for h in H]); pts = points(XY)
    tr = STRtree(geo); arb = STRtree(pts); j, i = arb.query(geo, predicate="intersects"); reg = np.full(len(H), -1); reg[i] = j
    j, i = arb.query(gp, predicate="intersects"); cty = np.full(len(H), -1); cty[i] = j
    falta = np.where(reg < 0)[0]; cerca = tr.query_nearest(pts[falta], max_distance=.3, all_matches=False); reg[falta[cerca[0]]] = cerca[1]; log("regiones")
    S = collections.defaultdict(list)
    for h, r, c in zip(H, reg.tolist(), cty.tolist()):
        iso = h[ISO] or (PAIS[c]["country"] if c >= 0 else REGS[r]["country"] if r >= 0 else "")
        if r >= 0 and REGS[r]["country"] != iso:
            if h[SRC] == 1 and c >= 0 and PAIS[c]["country"] != iso: continue  # dirección y coordenadas no coinciden
            r = -1
        if iso in ES and iso != "PE": h[ISO] = iso; h.append(r); S[iso].append(h)
    wd = collections.defaultdict(list)
    for w in WDL: wd[w[5]].append(w[:5])
    jobs = [(iso, sorted(L_, key=lambda h: (h[SRC], -h[CF])), wd[iso]) for iso, L_ in sorted(S.items(), key=lambda s: -len(s[1]))]; n0 = sum(len(j[1]) for j in jobs); del H, pts
    with Pool(4) as P: S = dict(P.imap_unordered(une, jobs, chunksize=1))
    log("sin duplicados", sum(map(len, S.values())), "de", n0)
    # Perú: las filas que la web ya tenía
    D = json.load(open("scripts/peru.json")); F = json.load(open("data/fotos.json")); pe = []
    for i, r in enumerate(D["rows"]):
        rn = D["regions"][r[5]]; pe.append(["PE", r[0], r[1], r[2], r[3], D["places"][r[4]], r[6], r[7], r[8], r[9], r[10], r[11], r[12], "", .8, "PE:" + rn])
        ph = F["photos"].get(str(i)); pe[-1][PH] = "@" + ph if ph else ""
    S["PE"] = pe  # sus fotos ya están elegidas a mano
    # lugares: nombre en español, centro y radio
    LU = pq.read_table(W + "/div/lugares.parquet").to_pylist(); LU = [l for l in LU if l["country"] in S and (latin(nom(l)))]; log("lugares", len(LU))
    for l in LU: l["n"] = nom(l); p = l["pop"] or 0; l["r"] = 15 if p > 3e6 else 10 if p > 8e5 else 7 if p > 2e5 else 5 if p > 5e4 else 4
    ALL = [h for iso in S for h in S[iso]]; A3 = lambda a: np.c_[np.cos(np.radians(a[:, 1])) * np.cos(np.radians(a[:, 0])), np.cos(np.radians(a[:, 1])) * np.sin(np.radians(a[:, 0])), np.sin(np.radians(a[:, 1]))] * 6371
    hp = A3(np.array([(h[X], h[Y]) for h in ALL])); lp = A3(np.array([(l["x"], l["y"]) for l in LU])); KT = cKDTree(lp); near = KT.query(hp, k=12, distance_upper_bound=45)
    for h, ds, ix in zip(ALL, near[0].tolist(), near[1].tolist()):
        if h[ISO] == "PE": continue
        c = [(d, LU[i]) for d, i in zip(ds, ix) if d < 45 and LU[i]["country"] == h[ISO]]; l = re.sub(r"\s*[,;(].*", "", h[L]).strip(); pl = plain(l)
        m = next((q for d, q in c if pl and pl in (plain(q["n"]), plain(q["name"]), plain(q["en"]))), None)
        if m: h[L] = m["n"]
        elif latin(l) and 1 < len(l) < 36 and not re.search(r"\d{3}", l): h[L] = l.title() if l.isupper() or l.islower() else l
        elif c: h[L] = min(c, key=lambda q: q[0] - q[1]["r"])[1]["n"]
        else: h[L] = ""
    for h in ALL:
        if isinstance(h[RG], int): h[RG] = nice(nom(REGS[h[RG]]), h[ISO]) if h[RG] >= 0 else ""
        else: h[RG] = h[RG][3:]
        if not h[L]: h[L] = h[RG] or ES[h[ISO]]
    KH = cKDTree(hp); cnt = np.array([len(x) for x in KH.query_ball_point(lp, np.array([l["r"] for l in LU]), workers=4)]); log("localidades")
    score = lambda h: (h[SRC] == 3) * 2 + bool(h[WEB]) * 2 + bool(h[T]) + bool(h[A]) * .5 + h[ST] * .6 + len(h[AM]) * .4 + h[CF] * 2 + bool(h[PH]) * 1.5
    for iso in S: S[iso].sort(key=lambda h: -score(h)) if iso != "PE" else None
    # ---- archivos
    for d in ("h", "sel", "b", "reg"): shutil.rmtree("data/" + d, ignore_errors=True); os.makedirs("data/" + d)
    dump = lambda o, f: open("data/" + f, "w").write(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
    def paquete(L_, f, pais=False):
        pl, rg, ps = {}, {}, {}; R = []; ix = lambda d, v: d.setdefault(v, len(d))
        for h in L_:
            r = [h[N], h[K], round(h[X], 5), round(h[Y], 5), ix(pl, h[L]), ix(rg, h[RG]), ix(ps, h[ISO]), h[A], h[WEB].replace("https://", "", 1) if h[WEB].startswith("https://") else h[WEB], h[T], h[ST], h[AM], h[SRC], h[RM], h[PH]]
            while r[-1] in ("", 0): r.pop()
            R.append(r)
        dump(dict(l=list(pl), r=list(rg), p=list(ps), h=R), f)
    TMAX = 5000; tiles = []; paises = []
    def parte(L_):
        if len(L_) <= TMAX: return [L_]
        xs = [h[X] for h in L_]; ys = [h[Y] for h in L_]; c = math.cos(math.radians(sum(ys) / len(ys))); d = X if (max(xs) - min(xs)) * c > max(ys) - min(ys) else Y
        o = sorted(L_, key=lambda h: h[d]); m = len(o) // 2; v = o[m][d]; a = [h for h in L_ if h[d] < v]; b = [h for h in L_ if h[d] >= v]
        return [L_] if not a or not b else parte(a) + parte(b)
    GRANDE = 20500
    def turnos(L_, campo):
        """reparte la selección: primero uno de cada ciudad o país, luego el segundo de cada uno…"""
        v = collections.Counter(); o = []
        for h in L_: o.append((v[h[campo]], h)); v[h[campo]] += 1
        return [h for _, h in sorted(o, key=lambda p: p[0])]
    for iso in sorted(S, key=lambda i: plain(ES[i])):
        Q = S[iso]; rt = collections.defaultdict(set); rc = collections.Counter(h[RG] for h in Q); rb = {}
        for n, t in enumerate([Q] if len(Q) < GRANDE and iso == "PE" else parte(Q)):
            i = len(tiles); tiles.append([f"{iso}-{n}", *(round(f(h[d] for h in t), 4) for f, d in ((min, X), (min, Y), (max, X), (max, Y))), len(t)]); paquete(t, f"h/{iso}-{n}.json")
            for h in t: rt[h[RG]].add(i)
        xs = sorted(h[X] for h in Q); ys = sorted(h[Y] for h in Q); q = len(Q) // 50
        for r in rc:
            a = sorted(h[X] for h in Q if h[RG] == r) if len(Q) < 4e5 else []; b = sorted(h[Y] for h in Q if h[RG] == r); rb[r] = [round(a[len(a) // 2], 2), round(b[len(b) // 2], 2)]
        regs = [[r, c, *rb[r], sorted(rt[r])] for r, c in sorted(rc.items(), key=lambda x: plain(x[0])) if r]
        big = len(Q) > GRANDE
        if big:
            cc = collections.Counter(); sel = []
            for h in Q:
                cc[h[L]] += 1
                if cc[h[L]] <= 20: sel.append(h)
                if len(sel) == 1500: break
            paquete(turnos(sel, L), f"sel/{iso}.json")
        kc = collections.Counter(h[K] for h in Q)
        paises.append([iso, ES[iso], len(Q), sum(1 for h in Q if h[WEB]), [round(v, 2) for v in (xs[q], ys[q], xs[-1 - q], ys[-1 - q])], [i for i, t in enumerate(tiles) if t[0].split("-")[0] == iso], regs, [kc[k] for k in range(8)], int(big)])
    sel = []; 
    for iso in S:
        cc = collections.Counter(); n = 0
        for h in sorted(S[iso][:4000], key=lambda h: -score(h) - bool(h[PH]) * 3):
            cc[h[L]] += 1
            if cc[h[L]] <= 2: sel.append(h); n += 1
            if n == min(14, 2 + len(S[iso]) // 400): break
    sel.sort(key=lambda h: -score(h) - bool(h[PH]) * 3); paquete(turnos(sel, ISO), "sel/mundo.json"); log("zonas", len(tiles), "selección", len(sel))
    # mapa del mundo (países) y de cada país (regiones), en la proyección de js/base.js
    WX = lambda x: (x + 81.6) * 80; WY = lambda y: .2 * 80 - 80 * math.degrees(math.asinh(math.tan(math.radians(max(-84, min(84, y))))))
    def path(g, tol, amin, dec):
        o = []; f = "%%.%df" % dec
        for p in get_parts(simplify(g, tol)):
            if p.geom_type != "Polygon" or p.area < amin: continue
            pts_ = []; 
            for x, y, *_ in p.exterior.coords:
                s = (f % WX(x)).rstrip("0").rstrip(".") + " " + (f % WY(y)).rstrip("0").rstrip(".") if dec else "%d %d" % (WX(x), WY(y))
                if not pts_ or pts_[-1] != s: pts_.append(s)
            if len(pts_) > 3: o.append("M" + "L".join(pts_) + "Z")
        return "".join(o)
    dump({g["country"]: path(p, .07, .012, 0) or path(p, .01, 0, 0) for g, p in zip(PAIS, gp) if g["country"] != "AQ"}, "mundo-mapa.json")
    porp = collections.defaultdict(list)
    for g, p in zip(REGS, geo): porp[g["country"]].append((nice(nom(g), g["country"]), p))
    for iso in S:
        a = sum(p.area for _, p in porp[iso]); tol = .0035 if a < 60 else .007 if a < 400 else .012
        dump([[n, path(p, tol, tol * tol * 2, 1)] for n, p in porp[iso]], f"reg/{iso}.json")
    log("mapas")
    # ciudades para el buscador
    slug = lambda s: re.sub(r"[^a-z0-9]+", "-", plain(s)).strip("-"); usados = set(); ciu = []; pi = {p[0]: i for i, p in enumerate(paises)}
    rgn = {}; j_, i_ = STRtree(points(np.array([(l["x"], l["y"]) for l in LU]))).query(geo, predicate="intersects")
    for a, b in zip(i_.tolist(), j_.tolist()): rgn[a] = nice(nom(REGS[b]), REGS[b]["country"])
    for i in sorted(range(len(LU)), key=lambda i: -(LU[i]["pop"] or 0)):
        l = LU[i]
        if cnt[i] < 8 or (cnt[i] < 60 and (l["pop"] or 0) < 25000): continue
        s = l["country"] + "." + slug(l["n"]); rn = rgn.get(i, "")
        if s in usados: s += "." + slug(rn)
        if s in usados or s.endswith("."): continue
        usados.add(s); otros = {plain(l["name"]), plain(l["en"])} - {plain(l["n"]), ""}; alt = " ".join(o for o in otros if o not in plain(l["n"]))[:60]
        r = [l["n"], pi[l["country"]], rn if plain(rn) != plain(l["n"]) else "", round(l["x"], 4), round(l["y"], 4), l["r"], int(cnt[i]), int((l["pop"] or 0) // 1000), s.split(".", 1)[1] if s.split(".", 1)[1] != slug(l["n"]) else "", alt]
        while r[-1] in ("", 0): r.pop()
        ciu.append(r)
    dump(ciu, "ciudades.json"); log("ciudades", len(ciu))
    # índice para buscar por nombre: un archivo por las primeras letras de sus dos primeras palabras propias
    buc = collections.defaultdict(list)
    for iso in S:
        for h in S[iso]:
            T_ = [w for w in toks(h[N]) if w not in STOP and len(w) > 1] or toks(h[N]); e = (score(h), h)
            for q, w in enumerate(dict.fromkeys(T_[:2])):
                if q and not (h[WEB] and h[T] or h[SRC] == 3 or h[PH]): continue  # la segunda palabra, solo en los que tienen más datos
                buc[w[:2] if w.isascii() else "u%x" % ord(w[0])].append((w, e))
    largos = []
    def escribe(k, L_):
        if len(L_) > 3500 and len(k) < 7 and not re.fullmatch(r"u[0-9a-f]{3,5}", k):
            g = collections.defaultdict(list)
            for w, e in L_: g[w[:len(k) + 1]].append((w, e))
            if len(g) > 1 or len(next(iter(g))) > len(k): largos.append(k); [escribe(a if a != k else k + "_", b) for a, b in g.items()]; return
        pl = {}; L_ = sorted(L_, key=lambda e: -e[1][0])[:6000]
        R = [[h[N], h[K], round(h[X], 3), round(h[Y], 3), pl.setdefault((h[L], h[ISO]), len(pl))] for _, (_, h) in L_]; dump([[list(p) for p in pl], R], f"b/{k}.json")
    for k, L_ in buc.items(): escribe(k, L_)
    R = [h for iso in S for h in S[iso]]
    tot = dict(n=len(R), tel=sum(1 for h in R if h[T]), dir=sum(1 for h in R if h[A]), web=sum(1 for h in R if h[WEB]), wifi=sum("w" in h[AM] for h in R), estrellas=sum(1 for h in R if h[ST]), foto=sum(1 for h in R if h[PH]), tipos=[sum(1 for h in R if h[K] == k) for k in range(8)])
    dump(dict(kinds=KS, tot=tot, tiles=tiles, paises=paises, largos=largos), "mundo.json")
    log("listo", tot); sz = lambda d: sum(os.path.getsize(f) for f in glob.glob(d, recursive=True) if os.path.isfile(f)) // 1000
    for d in ("data/h/*", "data/b/*", "data/reg/*", "data/sel/*", "data/mundo.json", "data/mundo-mapa.json", "data/ciudades.json"): print(d, len(glob.glob(d)), sz(d), "KB")
    print([(p[1], p[2], len(p[5])) for p in sorted(paises, key=lambda p: -p[2])[:25]])
