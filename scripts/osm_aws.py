"""Hoteles de OpenStreetMap desde la copia pública de Daylight en AWS (noviembre de 2024). Se usa cuando Overpass no responde; lo que traiga osm.py, más reciente, manda.
Uso: python3 osm_aws.py node|way [carpeta]"""
import gzip, json, os, sys, time, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow.fs as fs
from concurrent.futures import ThreadPoolExecutor
TIPO = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/w/osm"; NAT = pa.array(["hotel", "hostel", "guest_house"])
os.makedirs(OUT, exist_ok=True); s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
def uno(x):
    f = f"{OUT}/aws_{TIPO}_{os.path.basename(x.path)[-12:]}.json.gz"
    if os.path.exists(f): return
    o = []; p = pq.ParquetFile(s3.open_input_file(x.path), pre_buffer=True)
    for g in range(p.num_row_groups):
        for k in range(5):
            try: t = p.read_row_group(g, columns=["id", "tags", "min_lon", "max_lon", "min_lat", "max_lat"] if TIPO == "way" else ["id", "tags", "min_lon", "min_lat"], use_threads=False); break
            except OSError: time.sleep(4 * (k + 1)); p = pq.ParquetFile(s3.open_input_file(x.path), pre_buffer=True)
        for b in t.to_batches():
            m = b.column("tags"); hit = pc.and_(pc.equal(m.keys, "tourism"), pc.is_in(m.items, NAT)); i = pc.indices_nonzero(hit)
            if not len(i): continue
            fila = pc.subtract(pa.array(__import__("numpy").searchsorted(m.offsets.to_numpy(), i.to_numpy() + m.offsets[0].as_py() * 0, side="right")), 1)
            for r in b.take(fila).to_pylist():
                g_ = dict(r["tags"])
                if "name" in g_: o.append(dict(type=TIPO, id=r["id"], lon=(r["min_lon"] + r.get("max_lon", r["min_lon"])) / 2, lat=(r["min_lat"] + r.get("max_lat", r["min_lat"])) / 2, tags=g_))
    gzip.open(f + ".tmp", "wb").write(json.dumps(o).encode()); os.rename(f + ".tmp", f); print(f, len(o), o[:1] and o[0]["tags"].get("tourism"), flush=True)
L = [x for x in s3.get_file_info(fs.FileSelector(f"daylight-openstreetmap/parquet/osm_features/release=v1.58/type={TIPO}/")) if x.size]
with ThreadPoolExecutor(5) as ex: list(ex.map(uno, L))
print("FIN")
