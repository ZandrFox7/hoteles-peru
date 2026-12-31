import pyarrow.parquet as pq, pandas as pd
d=pq.read_table("/tmp/peru_places.parquet",columns=["id","confidence","websites","socials","phones","emails","addresses","names","operating_status","basic_category","taxonomy","bbox","brand","sources"]).to_pandas()
d["country"]=d.addresses.map(lambda a:a[0]["country"] if a is not None and len(a) else None)
d=d[d.country=="PE"]
d["hier"]=d.taxonomy.map(lambda t:"/".join(t["hierarchy"]) if t and t["hierarchy"] is not None else "")
print(len(d)); h=d[d.hier.str.contains("lodging|accommodation|hotel")]
print(len(h)); print(h.hier.value_counts().head(25)); print(h.operating_status.value_counts())
print(h.confidence.describe())
h=h.copy(); h["name"]=h.names.map(lambda n:n["primary"]); h["loc"]=h.addresses.map(lambda a:a[0]["locality"]); h["reg"]=h.addresses.map(lambda a:a[0]["region"])
print(h["loc"].value_counts().head(40)); print(h.reg.value_counts().head(40))
print(h.websites.notna().sum(),h.phones.notna().sum())
print(h[(h.confidence>.9)&h.websites.notna()].sample(25,random_state=1)[["name","loc","reg","websites","confidence"]].to_string())
print(h.sources.map(lambda s:(s[0]["dataset"],s[0]["license"])).value_counts())
