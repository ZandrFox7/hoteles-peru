"""Ciudades y pueblos del mundo con su nombre en español y su población (Overture). Uso: python3 lugares.py [carpeta]"""
import os, sys, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow as pa
from shapely import from_wkb
REL = "2026-12-16.0"; OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/div"
os.makedirs(OUT, exist_ok=True); s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY")); R = []
for f in s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{REL}/theme=divisions/type=division/")):
    p = pq.ParquetFile(s3.open_input_file(f.path), pre_buffer=True); print(f.path, f.size, p.num_row_groups, flush=True)
    for g in range(p.num_row_groups):
        t = p.read_row_group(g, columns=["subtype", "class", "country", "region", "population", "names", "geometry"])
        t = t.filter(pc.and_(pc.equal(t["subtype"], "locality"), pc.or_(pc.is_valid(t["population"]), pc.is_in(t["class"], pa.array(["city", "town"])))))
        for r in t.to_pylist():
            c = dict(r["names"]["common"] or []); q = from_wkb(r["geometry"])
            R.append(dict(cls=r["class"], country=r["country"], region=r["region"], pop=r["population"], name=r["names"]["primary"], es=c.get("es"), en=c.get("en"), x=q.x, y=q.y))
pq.write_table(pa.Table.from_pylist(R), OUT + "/lugares.parquet"); print(len(R))
