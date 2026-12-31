"""Une Overture Maps + OpenStreetMap y genera los datos de la web."""
import json,glob,re,unicodedata,math,collections,os
import pyarrow.parquet as pq
from shapely import wkb,STRtree,Point
from shapely.geometry import box
OUT="data";os.makedirs(OUT,exist_ok=True)
norm=lambda s:re.sub(r"[^a-z0-9 ]","",unicodedata.normalize("NFD",(s or "").lower()).encode("ascii","ignore").decode()).strip()
STOP={"hotel","hostal","hostel","hospedaje","lodge","inn","casa","la","el","los","las","de","del","y","and","the","boutique","by","peru","suites","suite","resort","spa"}
key=lambda s:" ".join(w for w in norm(s).split() if w not in STOP)
# departamentos
div=pq.read_table("/tmp/pe_div.parquet").to_pylist(); reg=[]
for r in div:
    if r["subtype"]=="region":
        g=wkb.loads(r["geometry"]); reg.append((r["names"]["primary"],g))
print([a for a,_ in reg])
def nice(n):
    n=re.sub(r"^(Departamento|Región|Provincia Constitucional|Provincia) (de |del )?","",n); return n.strip()
regn=[nice(a) for a,_ in reg]; tree=STRtree([g for _,g in reg])
def region(x,y):
    p=Point(x,y)
    h=[i for i in tree.query(p,predicate="intersects")]
    return regn[min(h,key=lambda i:reg[i][1].area)] if h else None
# overture
KIND={"hotel":"Hotel","hostel":"Hostal","lodge":"Lodge","bed_and_breakfast":"B&B","resort":"Resort","beach_resort":"Resort","inn":"Hostal","cabin":"Cabaña","cottage":"Cabaña","service_apartment":"Departamento","holiday_rental_home":"Departamento","guest_house":"Hostal","campground":"Camping"}
d=pq.read_table("/tmp/peru_places.parquet",columns=["id","confidence","websites","phones","addresses","names","operating_status","taxonomy","bbox"]).to_pylist()
BADN=re.compile(r"sauna|night ?club|ba[nñ]os? turco|agencia|tours?\b|restaurant|inmobiliaria|alquiler|venta|eventos|colegio|cl[ií]nica|\bmotel\b|telo\b|charging|electrolinera|cochera|\bparking\b",re.I)
AG=re.compile(r"booking\.com|airbnb|tripadvisor|expedia|hotels\.com|agoda|paginasamarillas|facebook|instagram|wa\.me|whatsapp|google\.|trivago|despegar|linktr|hostelworld|ucoz|bit\.ly|goo\.gl|blogspot|kayak|minube|foursquare|youtube|tiktok|twitter",re.I)
def web(u):
    for w in u or []:
        if w and re.match(r"https?://[\w.-]+\.\w{2,}",w) and not AG.search(w): return w.split("?")[0].split("#")[0]
def tel(ps):
    for p in filter(None, ps or []):
        q=re.sub(r"[^\d+]","",p)
        if q.startswith("+51") and 10<=len(q)<=13: return q
        if not q.startswith("+") and 7<=len(q)<=9: return "+51"+q.lstrip("0")
H=[]
for r in d:
    t=r["taxonomy"]; hi=(t or {}).get("hierarchy") or []
    if "lodging" not in hi: continue
    a=(r["addresses"] or [{}])[0]
    if a.get("country")!="PE" or r["confidence"]<.6: continue
    n=(r["names"]["primary"] or "").strip()
    if len(n)<3 or len(n)>60 or BADN.search(n): continue
    if hi[-1]=="motel": continue
    k=KIND.get(hi[-1])
    ln=norm(n)
    if re.search(r"\blodge\b",ln):k="Lodge"
    elif re.search(r"hostal|hostel|hospedaje|backpack|guest ?house|posada",ln):k="Hostal"
    elif re.search(r"resort",ln):k="Resort"
    elif re.search(r"\bhotel\b",ln) and k in(None,"Hostal"):k="Hotel"
    if k is None: continue
    if n.isupper() or n.islower(): n=n.title()
    b=r["bbox"];x,y=b["xmin"],b["ymin"]; R=region(x,y)
    if not R: continue
    H.append(dict(n=n,k=k,x=x,y=y,r=R,l=(a.get("locality") or R).title() if (a.get("locality") or "").isupper() else (a.get("locality") or R),a=(a.get("freeform") or "").strip(),w=web(r["websites"]),t=tel(r["phones"]),c=r["confidence"],s=None,am=set(),src=1))
print("overture",len(H))
# osm
E={}
for f in glob.glob("/tmp/osm_*.json"):
    for e in json.load(open(f))["elements"]:E[e["type"],e["id"]]=e
O=[]
KO=dict(hotel="Hotel",hostel="Hostal",guest_house="Hostal",apartment="Departamento",chalet="Cabaña")
for e in E.values():
    g=e.get("tags",{});c=e.get("center",e);x,y=c.get("lon"),c.get("lat")
    if g.get("tourism") not in KO or BADN.search(g["name"]): continue
    R=region(x,y)
    if not R: continue
    am=set()
    if g.get("internet_access") in("wlan","yes","wifi"):am.add("w")
    if g.get("wheelchair") in("yes","limited"):am.add("a")
    if g.get("air_conditioning")=="yes":am.add("c")
    if g.get("swimming_pool") in("yes","outdoor","indoor"):am.add("p")
    if g.get("breakfast")=="yes":am.add("d")
    if g.get("parking") in("yes",) :am.add("e")
    if g.get("bar")=="yes":am.add("b")
    if g.get("payment:credit_cards")=="yes" or g.get("payment:visa")=="yes":am.add("t")
    if g.get("pets")in("yes",) or g.get("dog")=="yes":am.add("m")
    st=g.get("stars");st=int(st[0]) if st and st[0] in "12345" else None
    ad=" ".join(filter(None,[g.get("addr:street"),g.get("addr:housenumber")]))
    O.append(dict(n=g["name"],k=KO[g["tourism"]],x=x,y=y,r=R,l=g.get("addr:city") or "",a=ad,w=web([g.get("website"),g.get("contact:website")]),t=tel([g.get("phone"),g.get("contact:phone"),g.get("mobile")]),c=.7,s=st,am=am,src=2,rooms=int(g["rooms"]) if g.get("rooms","").isdigit() else None))
print("osm",len(O),"stars",sum(1 for o in O if o["s"]))
grid=collections.defaultdict(list)
def cell(h):return(round(h["x"]*250),round(h["y"]*250))
out=[]
def near(h):
    cx,cy=cell(h)
    for i in(-1,0,1):
        for j in(-1,0,1):yield from grid[cx+i,cy+j]
def dup(h):
    A=set(key(h["n"]).split())or set(norm(h["n"]).split())
    for o in near(h):
        if math.hypot((h["x"]-o["x"])*.97,h["y"]-o["y"])*111000>280: continue
        B=set(key(o["n"]).split())or set(norm(o["n"]).split())
        if A and B and (A==B or len(A&B)/len(A|B)>=.6 or (len(A&B)==min(len(A),len(B)) and len(min(A,B,key=len))>1)): return o
m=0
for h in sorted(H,key=lambda h:-h["c"])+O:
    o=dup(h)
    if o:
        m+=1
        for f in("a","w","t","s","rooms","l"):
            if not o.get(f) and h.get(f):o[f]=h[f]
        o["am"]|=h["am"];o["src"]|=h["src"]
    else: grid[cell(h)].append(h);out.append(h)
print("fusionados",m,"total",len(out))
# localidad para OSM sin ciudad: vecino mas cercano de overture
pts=[h for h in out if h["l"] and h["src"]&1];T=STRtree([Point(h["x"],h["y"]) for h in pts])
for h in out:
    if not h["l"]:h["l"]=pts[T.nearest(Point(h["x"],h["y"]))]["l"]
FIX={"Mancora":"Máncora","Huánuco":"Huánuco","Machupicchu":"Machu Picchu","Machupicchu Pueblo":"Machu Picchu","Cuzco":"Cusco"}
for h in out:h["l"]=FIX.get(h["l"],h["l"]).split(",")[0]
def score(h):return (h["src"]==3)*2+bool(h["w"])*2+bool(h["t"])+bool(h["a"])*.5+(h["s"]or 0)*.6+len(h["am"])*.4+h["c"]*2
out.sort(key=lambda h:-score(h))
KS=["Hotel","Hostal","Lodge","Resort","B&B","Departamento","Cabaña","Camping"]
L=sorted({h["l"] for h in out});R=sorted({h["r"] for h in out});li={l:i for i,l in enumerate(L)};ri={l:i for i,l in enumerate(R)}
rows=[[h["n"],KS.index(h["k"]),round(h["x"],5),round(h["y"],5),li[h["l"]],ri[h["r"]],h["a"][:80],h["w"]or"",h["t"]or"",h["s"]or 0,"".join(sorted(h["am"])),h["src"],h.get("rooms")or 0] for h in out]
json.dump(dict(kinds=KS,places=L,regions=R,rows=rows),open(OUT+"/hoteles.json","w"),ensure_ascii=False,separators=(",",":"))
print(collections.Counter(h["r"] for h in out));print(collections.Counter(h["k"] for h in out));print("stars",sum(1 for h in out if h["s"]),"wifi",sum("w" in h["am"] for h in out),"web",sum(1 for h in out if h["w"]),"tel",sum(1 for h in out if h["t"]), os.path.getsize(OUT+"/hoteles.json"))
# mapas
def path(g,f,tol):
    g=g.simplify(tol);P=[g] if g.geom_type in("Polygon","LineString") else list(getattr(g,"geoms",[]));o=[]
    for p in P:
        if p.geom_type=="Polygon":
            if p.area<.002:continue
            cs=p.exterior.coords
        elif p.geom_type=="LineString":cs=p.coords
        else:continue
        o.append("M"+"L".join("%d %d"%f(x,y) for x,y,*_ in cs)+("Z" if p.geom_type=="Polygon" else ""))
    return "".join(o)
W=lambda x,y:((x+81.6)*80,(0.2-y)*80*1.012)
json.dump({nice(n):path(g,W,.02) for n,g in reg},open(OUT+"/peru.json","w"),ensure_ascii=False,separators=(",",":"))
import runpy
src=open("scripts/geo.py").read();C=eval(src.split("C=")[1].split("\nfor")[0])
MAIN={"motorway","trunk","primary","secondary","tertiary"};SK={"service","footway","path","steps","track","cycleway","unknown","bridleway"}
M={}
for n,(x,y) in C.items():
    bx=box(x-.0105,y-.0125,x+.0105,y+.0125);a=[];b=[];ped=[]
    F=lambda X,Y:((X-x+.0105)/.021*1000,(y+.0125-Y)/.021*1000)
    names=[]
    for r in pq.read_table(f"/tmp/road_{n}.parquet").to_pylist():
        g=wkb.loads(r["geometry"]).intersection(bx)
        if g.is_empty or (r["class"] in SK and n!="machupicchu"):continue
        (a if r["class"] in MAIN else b).append(path(g,F,.00002))
        nm=(r["names"]or{}).get("primary")
        if nm and g.geom_type=="LineString" and g.length>.0016 and r["class"] in MAIN|{"residential","pedestrian"}:
            p,q=g.interpolate(.35,True),g.interpolate(.65,True);(X1,Y1),(X2,Y2)=F(p.x,p.y),F(q.x,q.y)
            an=math.degrees(math.atan2(Y2-Y1,X2-X1));an=an-180 if an>90 else an+180 if an<-90 else an
            names.append((g.length,nm,round((X1+X2)/2),round((Y1+Y2)/2),round(an)))
    names.sort(reverse=True);pick=[];sn=set()
    for l,nm,X,Y,an in names:
        if nm in sn or any(math.hypot(X-p[1],Y-p[2])<170 for p in pick):continue
        sn.add(nm);pick.append([nm,X,Y,an])
        if len(pick)>9:break
    M[n]=dict(c=[x,y],a="".join(a),b="".join(b),n=pick)
json.dump(M,open(OUT+"/calles.json","w"),ensure_ascii=False,separators=(",",":"));print(os.path.getsize(OUT+"/calles.json"),os.path.getsize(OUT+"/peru.json"))
