"""Recorta fotos (Wikimedia Commons), escribe creditos, iconos y fotos por hotel."""
import json,os,re,html,math
from PIL import Image,ImageOps
P=json.load(open("/tmp/photos.json"));B={os.path.basename(v["f"])[:8]:(k,v) for k,v in P.items()}
D=dict(machupicchu="2cd99f15",cusco="0dc49699",arequipa="c48de30f",miraflores="af8bb63a",lima="2bd61caa",paracas="bb126114",mancora="37efcc63",iquitos="174a6d09",puno="c8c96e9a",huaraz="09386e4e",trujillo="dfe68644",urubamba="466c1d6e")
HP=[("a2bb6c52","country club",(-77.0489,-12.0981)),("73ec2aa3","monasterio",(-71.9768,-13.5154)),("3d2270b8","bolivar",(-77.0354,-12.0508)),("7551a9d6","sheraton",(-77.037,-12.0574)),("06386bdb","jw marriott",(-71.9757,-13.5169)),("8b3a4265","jw marriott",(-77.0296,-12.1314)),("1e1b688a","delfines",(-77.0478,-12.0976)),("99415c03","nazarenas",(-71.9772,-13.515)),("388ce332","espana",(-77.0271,-12.0463)),("285e2bfb","europa",(-77.0275,-12.046)),("8e81314b","maury",(-77.0309,-12.0477)),("2667dfbc","ucayali river",(-74.5289,-8.3806)),("fd5a0142","turistas",(-75.208,-12.0704)),("39197a0b","revash",(-77.873,-6.229)),("f98602ad","sanctuary",(-72.5429,-13.166)),("efdc3b25","inkaterra machu",(-72.53,-13.157))]
norm=__import__("runpy") and (lambda s:__import__("unicodedata").normalize("NFD",s.lower()).encode("ascii","ignore").decode())
rows=json.load(open("site/data/hoteles.json"))["rows"]
cred=[];photos={}
def save(h,name,w):
    k,v=B[h];im=ImageOps.exif_transpose(Image.open(v["f"])).convert("RGB")
    if im.width/im.height>1.8: 
        nw=int(im.height*1.7);im=im.crop(((im.width-nw)//2,0,(im.width-nw)//2+nw,im.height))
    im.thumbnail((w,w));im.save(f"site/img/{name}.jpg",quality=80,optimize=True,progressive=True)
    by=re.sub(r"\s+"," ",html.unescape(re.sub("<[^>]+>","",v["by"] or "Autor desconocido"))).strip()[:70]
    cred.append(dict(f=name,t=re.sub(r"\.\w+$","",k),by=by,l=v["lic"],lu=v["licurl"],u=v["page"]))
for d,h in D.items(): save(h,d,1000)
for h,k,(x,y) in HP:
    c=[(math.hypot(r[2]-x,r[3]-y),i) for i,r in enumerate(rows) if k in norm(r[0]) and math.hypot(r[2]-x,r[3]-y)<.012]
    if not c or h not in B: print("sin match",k);continue
    i=min(c)[1];n="h-"+re.sub(r"\W+","-",k)+("-cusco" if y<-13 and k=="jw marriott" else "");save(h,n,900);photos[i]=n;print(rows[i][0],"|",n)
json.dump(dict(photos=photos,credits=cred),open("site/data/fotos.json","w"),ensure_ascii=False,indent=0)
I="bed-double backpack trees waves coffee building-2 house tent wifi accessibility snowflake umbrella square-parking martini credit-card paw-print heart arrow-right arrow-up-right map-pin phone globe star x search plus minus shuffle ellipsis locate-fixed chevron-left chevron-right hotel".split()
s=""
for i in I:
    t=open(f"/tmp/luc/package/icons/{i}.svg").read();b=re.search(r"<svg[^>]*>(.*)</svg>",t,re.S)[1]
    s+=f'<symbol id="i-{i}" viewBox="0 0 24 24">{re.sub(chr(10)+" *","",b).strip()}</symbol>'
open("/tmp/sprite.svg","w").write(s)
