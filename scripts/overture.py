"""Descarga alojamientos de Peru desde Overture Maps (datos abiertos, S3 publico)."""
import sys, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs
REL = "2026-12-16.0"
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=__import__("os").environ.get("HTTPS_PROXY"))
d = ds.dataset(f"overturemaps-us-west-2/release/{REL}/theme=places/type=place/", filesystem=s3, format="parquet")
print(d.schema, file=sys.stderr)
b = pc.field("bbox")
f = (pc.field("bbox","xmin")>-81.5)&(pc.field("bbox","xmin")<-68.5)&(pc.field("bbox","ymin")>-18.5)&(pc.field("bbox","ymin")<0.1)
t = d.to_table(filter=f)
print(t.num_rows, file=sys.stderr)
import pyarrow.parquet as pq
pq.write_table(t, "/tmp/peru_places.parquet")
