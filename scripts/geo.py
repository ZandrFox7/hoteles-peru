"""Departamentos y calles (Overture) para los mapas."""
import os,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.fs as fs,pyarrow.parquet as pq,time
s3=fs.S3FileSystem(anonymous=True,region="us-west-2",proxy_options=os.environ.get("HTTPS_PROXY"))
R="overturemaps-us-west-2/release/2026-12-16.0/"; F=pc.field
d=ds.dataset(R+"theme=divisions/type=division_area/",filesystem=s3,format="parquet")
t=d.to_table(columns=["names","subtype","class","region","geometry"],filter=(F("country")=="PE")&(F("subtype").isin(["region","country"])))
pq.write_table(t,"/tmp/pe_div.parquet"); print(t.num_rows,t["region"].to_pylist())
d=ds.dataset(R+"theme=transportation/type=segment/",filesystem=s3,format="parquet")
C=dict(cusco=(-71.9785,-13.5165),miraflores=(-77.0300,-12.1215),arequipa=(-71.5365,-16.3990),machupicchu=(-72.5245,-13.1548),paracas=(-76.2505,-13.8365),mancora=(-81.0460,-4.1070),iquitos=(-73.2450,-3.7490),puno=(-70.0275,-15.8405),huaraz=(-77.5290,-9.5290),trujillo=(-79.0290,-8.1115),urubamba=(-72.1160,-13.3060),lima=(-77.0340,-12.0480))
for n,(x,y) in C.items():
    t0=time.time();a,b=.0115,.0135
    f=(F("bbox","xmin")<x+a)&(F("bbox","xmax")>x-a)&(F("bbox","ymin")<y+b)&(F("bbox","ymax")>y-b)&(F("subtype")=="road")
    t=d.to_table(columns=["class","names","geometry"],filter=f); pq.write_table(t,f"/tmp/road_{n}.parquet"); print(n,t.num_rows,round(time.time()-t0),flush=True)
