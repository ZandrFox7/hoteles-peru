"""Hoteles de OpenStreetMap de todo el mundo, por cuadros que se parten si son grandes. Uso: python3 osm.py [carpeta]. Se puede cortar y retomar."""
import gzip, json, os, sys, time, threading, queue, urllib.request, urllib.parse
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/osm"
HOSTS = ["https://overpass.kumi.systems/api/interpreter"] * 2
os.makedirs(OUT, exist_ok=True); Q = queue.Queue()
for lo, hi in ((0, 60), (-60, 0), (60, 80)):  # primero las latitudes con más hoteles
    for la in range(lo, hi, 20):
        for x in range(-180, 180, 30): Q.put((la, x, la + 20, x + 30, 0))
def worker(h):
    espera = 5
    while True:
        try: b = Q.get(timeout=60)
        except queue.Empty: return
        f = f"{OUT}/{'_'.join(f'{v:g}' for v in b[:4])}.json.gz"
        if os.path.exists(f): Q.task_done(); continue
        if os.path.exists(f + ".partido"): parte(b); Q.task_done(); continue
        bb = ",".join(f"{v:g}" for v in b[:4])
        q = f'[out:json][timeout:120][maxsize:500000000];nwr["tourism"~"^(hotel|hostel|guest_house)$"]["name"]({bb});out center tags;'
        t0 = time.time()
        try:
            r = urllib.request.Request(h, urllib.parse.urlencode({"data": q}).encode(), {"User-Agent": "hotel-directory-builder/1.0", "Accept-Encoding": "gzip"})
            d = urllib.request.urlopen(r, timeout=170).read(); d = gzip.decompress(d) if d[:2] == b"\x1f\x8b" else d; j = json.loads(d)
            if "remark" in j and "error" in j["remark"]: raise TimeoutError(j["remark"][:90])
            gzip.open(f + ".tmp", "wb").write(json.dumps(j["elements"]).encode()); os.rename(f + ".tmp", f); espera = 3
            print(h[8:20], bb, len(j["elements"]), f"{time.time()-t0:.0f}s", flush=True)
        except Exception as e:
            dur = time.time() - t0; print(h[8:20], bb, "falla", str(e)[:100], f"{dur:.0f}s", flush=True)
            if dur > 60 and b[3] - b[1] > 1.5: open(f + ".partido", "w").close(); parte(b)
            else: Q.put(b); espera = min(25, espera * 1.4)
        Q.task_done(); time.sleep(espera)
def parte(b):
    a, c = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
    for x in ((b[0], b[1], a, c), (b[0], c, a, b[3]), (a, b[1], b[2], c), (a, c, b[2], b[3])): Q.put((*x, b[4] + 1))
T = [threading.Thread(target=worker, args=(h,)) for h in HOSTS]
for t in T: t.start()
for t in T: t.join()
print("FIN")
