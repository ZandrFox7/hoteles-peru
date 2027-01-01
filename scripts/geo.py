"""Países y regiones del mundo (Overture), simplificados. Uso: python3 geo.py [carpeta]"""
import os, sys, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow as pa
from shapely import from_wkb, to_wkb, simplify, area
REL = "2026-12-16.0"; OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/div"
os.makedirs(OUT, exist_ok=True); s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"))
R = []
for f in s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{REL}/theme=divisions/type=division_area/")):
    p = pq.ParquetFile(s3.open_input_file(f.path)); print(f.path, p.num_row_groups, flush=True)
    for g in range(p.num_row_groups):
        t = p.read_row_group(g, columns=["id", "division_id", "subtype", "class", "country", "region"])
        m = pc.is_in(t["subtype"], pa.array(["country", "region", "dependency"]))
        if not pc.any(m).as_py(): continue
        t = p.read_row_group(g, columns=["id", "division_id", "subtype", "class", "is_land", "country", "region", "names", "geometry"]).filter(m)
        for r in t.to_pylist():
            if r["class"] == "maritime": continue
            s = simplify(from_wkb(r["geometry"]), .003)
            R.append(dict(div=r["division_id"], subtype=r["subtype"], cls=r["class"], country=r["country"], region=r["region"], name=r["names"]["primary"], es=dict(r["names"]["common"] or []).get("es"), en=dict(r["names"]["common"] or []).get("en"), g=to_wkb(s)))
pq.write_table(pa.Table.from_pylist(R), OUT + "/regiones.parquet"); print(len(R))
