"""Descarga los alojamientos de todo el mundo desde Overture Maps (datos abiertos, S3 público). Uso: python3 overture.py [carpeta]"""
import os, sys, time, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
REL = "2026-12-16.0"; OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/ov"
os.makedirs(OUT, exist_ok=True); s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
COL = ["id", "confidence", "websites", "phones", "addresses", "names.primary", "operating_status", "taxonomy", "bbox"]
def uno(f):
    out = f"{OUT}/{os.path.basename(f.path)}"
    if os.path.exists(out): return
    p = pq.ParquetFile(s3.open_input_file(f.path), pre_buffer=True); T = []
    for a in range(0, p.num_row_groups, 16):
        for k in range(4):
            try: t = p.read_row_groups(range(a, min(a + 16, p.num_row_groups)), columns=COL, use_threads=False); break
            except OSError as e:
                print("reintento", e, flush=True); time.sleep(5 * (k + 1)); p = pq.ParquetFile(s3.open_input_file(f.path), pre_buffer=True)
        else: raise SystemExit("sin conexión")
        m = pa.array([bool(x and "lodging" in x) for x in pc.struct_field(t["taxonomy"], "hierarchy").to_pylist()])
        T.append(t.filter(m))
    t = pa.concat_tables(T); pq.write_table(t, out + ".tmp"); os.rename(out + ".tmp", out); print(out, t.num_rows, flush=True)
L = s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{REL}/theme=places/type=place/"))
with ThreadPoolExecutor(4) as ex: list(ex.map(uno, L))
