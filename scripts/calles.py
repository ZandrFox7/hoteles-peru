"""Calles de los destinos del mundo (Overture). Uso: python3 calles.py [carpeta]"""
import os, sys, json, math, time, pyarrow.parquet as pq, pyarrow.fs as fs, pyarrow as pa, pyarrow.dataset as ds, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
REL = "2026-12-16.0"; OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/road"; F = pc.field
os.makedirs(OUT, exist_ok=True); s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
d = ds.dataset(f"overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/", filesystem=s3, format="parquet")
def uno(c):
    id, _, _, x, y, *_ = c; f = f"{OUT}/{id}.parquet"
    if os.path.exists(f): return
    t0 = time.time(); a = .0112 / math.cos(math.radians(y)); b = .0135
    t = d.to_table(columns=["class", "names", "geometry"], filter=(F("bbox", "xmin") < x + a) & (F("bbox", "xmax") > x - a) & (F("bbox", "ymin") < y + b) & (F("bbox", "ymax") > y - b) & (F("subtype") == "road")); pq.write_table(t, f); print(id, t.num_rows, round(time.time() - t0), flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(uno, json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/destinos.json"))))
