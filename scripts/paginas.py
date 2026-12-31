"""Genera todas las páginas HTML a partir de data/ y de estas plantillas. Uso: python3 scripts/paginas.py"""
import json,re,math,html,collections,os,hashlib,glob
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D=json.load(open("data/hoteles.json"));C=json.load(open("data/calles.json"));F=json.load(open("data/fotos.json"));SPR=open("scripts/iconos.svg").read()
e=html.escape;fmt=lambda n:f"{n:,}"
js=open("js/base.js").read();DEST=re.findall(r"\['(\w+)','([^']+)',([\d.]+),'([^']+)'\]",js);assert len(DEST)==12
TXT=dict(
cusco=("La antigua capital inca está a unos 3,400 metros de altura. Muchos viajeros duermen aquí antes de seguir al Valle Sagrado y a Machu Picchu.","San Blas y el centro histórico quedan cerca de la Plaza de Armas, con calles empinadas. Dedica el primer día a aclimatarte."),
machupicchu=("Los hoteles están en Machu Picchu Pueblo, también llamado Aguas Calientes, a unos 2,000 metros de altura y al pie de la ciudadela.","No hay carretera directa desde Cusco: se llega en tren o caminando. Dormir aquí permite subir temprano."),
arequipa=("La Ciudad Blanca, construida con sillar volcánico, mira al Misti desde unos 2,300 metros de altura.","El centro histórico concentra casonas convertidas en hotel. Es también la base habitual para visitar el cañón del Colca."),
miraflores=("Distrito de Lima frente al Pacífico, con malecones, parques y una de las mayores ofertas de hoteles del país.","Se puede recorrer a pie el malecón y llegar en poco tiempo a Barranco."),
paracas=("Pueblo costero en la entrada de la Reserva Nacional de Paracas, al sur de Lima.","Del muelle de El Chaco salen los botes a las islas Ballestas. El viento suele aumentar por la tarde."),
mancora=("Balneario del norte, en Piura, conocido por sus olas y su clima cálido.","La oferta se reparte entre el pueblo y playas más tranquilas hacia el sur, como Las Pocitas."),
puno=("Ciudad a orillas del lago Titicaca, a unos 3,800 metros de altura.","Desde su puerto salen las lanchas a las islas de los Uros y Taquile. Las noches son frías todo el año."),
huaraz=("Capital de Áncash, a unos 3,050 metros, entre la Cordillera Blanca y la Cordillera Negra.","Es la base para caminatas como la laguna 69 y el nevado Pastoruri."),
iquitos=("La ciudad más grande de la Amazonía peruana. No tiene carretera al resto del país: se llega en avión o por río.","Además de hoteles urbanos, hay lodges en la selva a los que se entra en bote."),
trujillo=("Capital de La Libertad, con un centro colonial y las ruinas de Chan Chan muy cerca.","El balneario de Huanchaco, con sus caballitos de totora, está a pocos kilómetros."),
urubamba=("Pueblo central del Valle Sagrado, a unos 2,870 metros, más bajo que Cusco.","Queda entre Pisac y Ollantaytambo, desde donde parten trenes a Machu Picchu."),
lima=("El centro histórico reúne la Plaza Mayor, iglesias y balcones coloniales.","Aquí se conservan hoteles antiguos como el Gran Hotel Bolívar y el Maury."))
def km(a,b,c,d):return math.hypot((a-c)*math.cos(math.radians(b)),b-d)*111.2
IN={i:[r for r in D["rows"] if km(*C[i]["c"],r[2],r[3])<=float(rad)] for i,_,rad,_ in DEST}
ico=lambda n,c="":f'<svg class="i {c}" aria-hidden="true"><use href="#i-{n}"/></svg>'
LOGO='<svg viewBox="0 0 26 30" aria-hidden="true"><path d="M7 0h5v13H0V7a7 7 0 0 1 7-7Zm7 2h12v6a6 6 0 0 1-6 6h-6ZM0 15h12v7a6 6 0 0 1-6 6H0Zm14 1h12v14H20a6 6 0 0 1-6-6Z"/></svg>'
def nav(act,r):
    L=[("inicio","index.html","Inicio"),("hoteles","hoteles.html","Hoteles"),("destinos","destinos.html","Destinos"),("guardados","guardados.html","Guardados")]
    return f'<nav aria-label="Principal"><a class="brand" href="{r}index.html">{LOGO}Hospeda</a>'+"".join(f'<a href="{r}{u}"{" aria-current=page" if k==act else ""}>{t}{"<i class=nfav hidden></i>" if k=="guardados" else ""}</a>' for k,u,t in L)+"</nav>"
def foot(r):
    go="".join(f'<li><a href="{r}destinos/{i}.html" data-c="{i}"><img src="{r}img/{i}.jpg" alt="" loading="lazy"><span>{n}</span><small>{fmt(len(IN[i]))}<span class="vh"> alojamientos</span></small>{ico("arrow-right")}</a></li>' for i,n,*_ in DEST)
    ex=lambda u,t,s:f'<li><a class="lk" href="{u}" target="_blank" rel="noopener noreferrer"><span>{t}</span>{ico("arrow-up-right")}</a><small>{s}</small></li>'
    li=lambda u,t:f'<li><a class="lk" href="{r}{u}"><span>{t}</span>{ico("arrow-right")}</a></li>'
    return f'''<footer id="pie"><div class="wrap">
 <div class="ftop"><h2>¿A dónde vas primero?</h2><a class="up" href="#top"><span class="ring">{ico("arrow-right")}{ico("arrow-right")}</span>Volver arriba</a></div>
 <div class="fir"><ul class="fgo" id="fgo">{go}</ul><a class="fpv" id="fpv" href="{r}destinos/cusco.html" tabindex="-1" aria-hidden="true"><span><b>Cusco</b>Ver hoteles {ico("arrow-right")}</span></a></div>
 <div class="ft"><div><h3>Datos abiertos, sin intermediarios</h3><p>Hospeda no vende habitaciones ni muestra precios. Te lleva a la web o al teléfono de cada alojamiento, o a una búsqueda con tus fechas.</p><p>Verifica siempre los datos con el hotel antes de viajar.</p></div>
 <div><h3>Fuentes</h3><ul>{ex("https://overturemaps.org/","Overture Maps","Versión del 16 de diciembre de 2026")}{ex("https://www.openstreetmap.org/copyright","© Colaboradores de OpenStreetMap","Licencia ODbL")}{ex("https://commons.wikimedia.org/","Wikimedia Commons","Fotografías")}</ul></div>
 <div><h3>Secciones</h3><ul>{li("hoteles.html","Hoteles")}{li("destinos.html","Destinos")}{li("guardados.html","Guardados")}{li("datos.html","Datos y créditos")}</ul></div></div>
 <div class="word" id="word" aria-hidden="true"></div>
</div></footer>'''
# pantalla de carga: solo en la primera página de la visita; cada pétalo del logo es un archivo de datos que terminó de llegar
CARGA='<div class="carga" id="carga" role="status"><svg viewBox="0 0 26 30" aria-hidden="true">'+"".join(f'<path d="{d}"/>' for d in ("M7 0h5v13H0V7a7 7 0 0 1 7-7Z","M14 2h12v6a6 6 0 0 1-6 6h-6Z","M14 16h12v14H20a6 6 0 0 1-6-6Z","M0 15h12v7a6 6 0 0 1-6 6H0Z"))+'</svg><b aria-hidden="true"><span>Hospeda</span></b><span class="vh">Cargando Hospeda</span></div><div class="hilo" id="hilo" aria-hidden="true"></div>'
ENTRA="<script>(d=>{let v;try{v=sessionStorage.getItem('hospeda.visto');sessionStorage.setItem('hospeda.visto',1)}catch{v=1}if(!v){d.classList.add('cargando');setTimeout(()=>d.classList.remove('cargando'),9000)}})(document.documentElement)</script>"
# versión en la dirección de estilos y scripts: al publicar, nadie se queda con archivos viejos en caché
VER=hashlib.md5(b"".join(open(f,"rb").read() for f in ["style.css"]+sorted(glob.glob("js/*.js")))).hexdigest()[:8]
def page(path,act,title,desc,main,mod="base",r="",body="",hero=False):
    top=main if hero else f'<header class="top wrap">{nav(act,r)}</header>\n<main id="main">{main}</main>'
    open(path,"w").write(f'''<!DOCTYPE html>
<html lang="es" id="top"><head><meta charset="utf-8"><title>{e(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#171717">
<meta name="description" content="{e(desc)}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 30'%3E%3Cpath fill='%23cbe86b' d='M7 0h5v13H0V7a7 7 0 0 1 7-7Zm7 2h12v6a6 6 0 0 1-6 6h-6ZM0 15h12v7a6 6 0 0 1-6 6H0Zm14 1h12v14H20a6 6 0 0 1-6-6Z'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..700&display=swap"><link rel="stylesheet" href="{r}style.css?v={VER}">{ENTRA}<link rel="preload" href="{r}data/hoteles.json" as="fetch" crossorigin>
<script src="{r}vendor/lenis.min.js" defer></script><script type="importmap">{json.dumps({"imports":{f"{r or './'}js/{m}.js":f"{r or './'}js/{m}.js?v={VER}" for m in ("base","mapa")}})}</script><script type="module" src="{r}js/{mod}.js?v={VER}"></script></head><body{body}>
{CARGA}
{SPR}
<a class="skip" href="#main">Ir al contenido</a>
{top}
{foot(r)}
</body></html>
''')
card=lambda i,n,alt,r="",tag="h3":f'<a class="dest" href="{r}destinos/{i}.html"><img src="{r}img/{i}.jpg" alt="{alt}" loading="lazy"><b>{n}</b><span>{fmt(len(IN[i]))} alojamientos</span></a>'
hid=lambda r:re.sub(r"[\u0300-\u036f]","",__import__("unicodedata").normalize("NFD",r[0])).lower()+f"@{r[2]:.3f},{r[3]:.3f}"
def gal():
    o=[]
    for p in "country-club nazarenas delfines jw-marriott maury bolivar".split():
        i=next(int(k) for k,v in F["photos"].items() if v=="h-"+p);r=D["rows"][i];l,g=D["places"][r[4]],D["regions"][r[5]]
        o.append(f'<a class="g" data-i="{i}" href="hoteles.html?q={e(r[0])}"><img src="img/h-{p}.jpg" alt="{e(r[0])}" loading="lazy"><span>{e(r[0])}<small>{e(l if l==g else l+", "+g)}</small></span></a>')
    return "".join(o)
KP=[("Hoteles","hotel",0),("Hostales","backpack",1),("Lodges","trees",2),("Resorts","umbrella",3),("Cabañas","house",6),("Campings","tent",7)]
N=len(D["rows"])
opt=lambda i,n:f'<a class="feat" id="f-{i}" href="hoteles.html?con={i}"><i>{ico(dict(w="wifi",a="accessibility")[i])}</i><span><b>{n}</b><small id="c-{i}">Cargando…</small></span></a>'
page("index.html","inicio","Hospeda, hoteles en Perú","Más de 16 mil hoteles, hostales y lodges del Perú con mapa, teléfono y web oficial.",f'''<header class="hero wrap">{nav("inicio","")}
 <div class="title"><h1>Hoteles en <b id="big">Perú</b></h1><form class="busca" id="busca" action="hoteles.html" role="search"><label class="f">{ico("search")}<span class="vh">Buscar destino u hotel</span><input id="bq" name="q" type="search" placeholder="Destino, distrito u hotel" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sug" aria-autocomplete="list"></label><button>Buscar</button><ul class="sug" id="sug" role="listbox" aria-label="Sugerencias" hidden></ul></form></div><div class="petals" id="petals"></div>
 <div class="dash"><div class="ell" id="ell"><div class="city" id="city"><svg class="st" id="streets" viewBox="0 0 1000 1190" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><div id="pins"></div><div class="chip" id="dist"></div><a class="sel" id="selh"></a></div>
   <form class="avail" id="avail"><label for="dest">Destino</label><select id="dest"></select><div class="when"><label><i></i><span>Entrada<input type="date" id="in"></span></label><label><i></i><span>Salida<input type="date" id="out"></span></label></div><div class="nums"><span>Alojamientos<b id="n1">…</b></span><span>Con web<b id="n2">…</b></span></div></form></div>
  <div><p class="lead" data-wait>Hoteles, hostales y lodges reales de todo el país, con su ubicación, teléfono y web oficial para que reserves directo.</p><div class="amen"><h3>Servicios <a class="round" id="allserv" href="hoteles.html" aria-label="Ver todos los filtros">{ico("ellipsis")}</a></h3>{opt("w","Wifi")}{opt("a","Acceso en silla de ruedas")}</div></div>
  <a class="book" href="hoteles.html" id="book"><p><span id="nights">Elige y reserva directo</span><span class="round">{ico("bed-double")}</span></p><strong>Ver hoteles {ico("arrow-right")}</strong></a>
  <button class="today" id="today"><strong>{ico("shuffle")}Sorpréndeme</strong><span>Un hotel al azar con web oficial</span></button></div></header>
<main id="main">
<section class="s wrap"><div class="sh"><h2>Elige cómo quieres dormir</h2></div><div class="tipos">{"".join(f'<a class="tipo" href="hoteles.html?tipo={k}">{ico(i)}<b>{fmt(sum(r[1]==k for r in D["rows"]))}</b><span>{t}</span></a>' for t,i,k in KP)}</div></section>
<section class="s wrap"><div class="sh"><h2>Destinos para empezar</h2><a class="btn" href="destinos.html">Ver los 12 destinos {ico("arrow-right")}</a></div><div class="cuatro">{"".join(card(*[(i,n,a) for i,n,_,a in DEST if i==q][0]) for q in ("cusco","miraflores","mancora","huaraz"))}</div></section>
<section class="s wrap"><div class="sh"><h2>Hoteles con foto</h2><a class="btn" href="hoteles.html">Ver todos los hoteles {ico("arrow-right")}</a></div><div class="gal" id="gal">{gal()}</div></section></main>''',"portada",hero=True)
deps=collections.Counter(D["regions"][r[5]] for r in D["rows"])
zones='<option value="">Todo el Perú</option><optgroup label="Destinos">'+"".join(f'<option value="d:{i}">{n}</option>' for i,n,*_ in DEST)+'</optgroup><optgroup label="Departamentos">'+"".join(f'<option value="r:{e(r)}">{e(r)}</option>' for r in D["regions"])+"</optgroup>"
page("hoteles.html","hoteles","Buscar hoteles en Perú | Hospeda","Busca por nombre, zona, tipo, estrellas y servicios entre más de 16 mil alojamientos del Perú.",f'''<section class="paper wrap" id="explorar"><h1 class="h">Encuentra dónde quedarte</h1>
 <div class="xbar" id="xbar"><label class="f q">{ico("search")}<span class="vh">Buscar</span><input id="q" type="search" placeholder="Nombre, calle o distrito" autocomplete="off"></label>
  <button class="abre" id="abre" aria-expanded="false" aria-controls="hoja">Filtros<b class="nf" hidden></b></button>
  <div class="hoja" id="hoja" data-lenis-prevent><div class="hcab"><h2>Filtros</h2><button class="round" id="cierra" aria-label="Cerrar filtros">{ico("x")}</button></div>
   <label class="f"><span>Zona</span><select id="zone">{zones}</select></label><label class="f"><span>Tipo</span><select id="kind"></select></label><label class="f"><span>Estrellas</span><select id="stars"><option value="0">Todas</option><option value="3">3 o más</option><option value="4">4 o más</option><option value="5">Solo 5</option></select></label>
   <div class="mas"><button class="f" id="mas" aria-expanded="false" aria-controls="pop">Servicios y contacto<b class="nf" hidden></b></button><fieldset class="pop" id="pop"><legend>Servicios y contacto</legend><div id="tags"></div><p>Solo aparece lo que está registrado en las fuentes abiertas. Si falta un servicio, pregunta al hotel.</p></fieldset></div>
   <button class="aplica" id="aplica">Ver alojamientos</button></div></div>
 <div class="atajos" id="atajos"></div>
 <div class="status"><h2 id="count" role="status" data-wait>Cargando alojamientos…</h2><label class="ord">Ordenar por <select id="ord"><option value="">Más datos confirmados</option><option value="estrellas">Más estrellas</option><option value="nombre">Nombre, de la A a la Z</option></select></label></div>
 <div class="cols"><div><ul class="list" id="list"></ul><button class="more" id="more" hidden></button></div><div class="mapbox" id="mapa"></div></div><button class="vista" id="vista" aria-pressed="false">{ico("map-pin")}<span>Ver mapa</span></button></section>''',"hoteles")
page("destinos.html","destinos","Destinos en Perú | Hospeda","Doce destinos y 25 departamentos del Perú con sus hoteles, hostales y lodges.",f'''<div class="wrap ph"><h1 class="h">Destinos</h1><p>Doce lugares con mapa de calles propio, y todos los departamentos del país.</p></div>
<div class="wrap grid12">{"".join(card(i,n,a) for i,n,_,a in DEST)}</div>
<section class="s wrap"><div class="sh"><h2>Por departamento</h2></div><ul class="deps">{"".join(f'<li><a href="hoteles.html?departamento={e(r)}"><span>{e(r)}</span><small>{fmt(n)}</small>{ico("arrow-right")}</a></li>' for r,n in sorted(deps.items(),key=lambda x:-x[1]))}</ul></section>''')
for k,(i,n,_,a) in enumerate(DEST):
    L=IN[i];w=sum(1 for r in L if r[7]);others=sorted((d for d in DEST if d[0]!=i),key=lambda d:km(*C[i]["c"],*C[d[0]]["c"]))[:4]
    page(f"destinos/{i}.html","destinos",f"Hoteles en {n} | Hospeda",f"{fmt(len(L))} alojamientos en {n}, con mapa, teléfono y web oficial. {TXT[i][0]}",f'''<div class="wrap dh"><div><p class="miga"><a href="../destinos.html">Destinos</a><span>/</span><span aria-current="page">{n}</span></p><h1 class="{"l" if len(n)>11 else "m" if len(n)>8 else ""}">Hoteles en <b>{n}</b></h1><p class="intro">{TXT[i][0]}</p><p class="intro">{TXT[i][1]}</p><div class="cif"><span><b>{fmt(len(L))}</b>alojamientos</span><span><b>{fmt(w)}</b>con web oficial</span></div><a class="btn big" href="../hoteles.html?destino={i}">Buscar en {n} {ico("arrow-right")}</a></div><img class="pet" src="../img/{i}.jpg" alt="{a}"></div>
<section class="s wrap"><div class="tipos" id="tipos"></div></section>
<section class="paper wrap pan"><div class="xhead"><h2>Por dónde empezar</h2><p>Primero, los que tienen más datos confirmados. No es un ranking de calidad.</p></div><div class="cols"><div><ul class="list" id="list"><li class="empty" data-wait>Cargando alojamientos…</li></ul><a class="more" href="../hoteles.html?destino={i}">Ver los {fmt(len(L))} alojamientos</a></div><div class="mapbox" id="mapa"></div></div></section>
<section class="s wrap"><div class="sh"><h2>Sigue el viaje</h2></div><div class="cuatro">{"".join(card(o[0],o[1],o[3],"../") for o in others)}</div></section>''',"destino","../",f' data-id="{i}"')
page("hotel.html","hoteles","Hotel | Hospeda","Ficha del alojamiento: ubicación, teléfono, web y servicios.",f'''<div id="ficha"><div class="wrap cab" id="cab"><div><p class="miga" id="miga"></p><h1 class="m" id="nombre" data-wait>Cargando…</h1><p class="intro" id="donde"></p><div class="btns"><button class="btn" id="fav" aria-pressed="false">{ico("heart")}<span>Guardar</span></button><button class="btn" id="copiar">{ico("copy")}<span>Copiar enlace</span></button></div></div><figure class="foto" id="foto"></figure></div>
<div class="wrap hc"><div><section><h2 class="h3">Servicios registrados</h2><ul class="serv" id="serv"></ul></section><section><h2 class="h3">Ubicación</h2><div class="dir"><p id="dir"></p><a class="btn" id="maps" target="_blank" rel="noopener noreferrer">{ico("map-pin")}Cómo llegar</a></div><div class="mapbox" id="mapa"></div></section></div>
<aside class="paper res"><h2 class="h3">Reserva directo</h2><div class="rf"><label>Entrada<input type="date" id="in"></label><label>Salida<input type="date" id="out"></label><label>Personas<select id="per"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label><p id="noches"></p></div><div class="acts" id="acts"></div><p class="note" id="fuente"></p></aside></div>
<section class="s wrap" id="cerca" hidden><div class="sh"><h2>Cerca de aquí</h2></div><ul class="deps near" id="near"></ul></section></div>
<div class="wrap ph" id="nohay" hidden><h1 class="h">No encontramos ese hotel</h1><p>El enlace puede estar incompleto o el alojamiento ya no figura en los datos.</p><a class="btn big" href="hoteles.html">Buscar hoteles {ico("arrow-right")}</a></div>''',"hotel")
page("guardados.html","guardados","Hoteles guardados | Hospeda","Tus hoteles guardados en este navegador.",f'''<div class="wrap ph" id="vacio"><h1 class="h">Tus guardados</h1><p data-wait>Cargando…</p><a class="btn big" href="hoteles.html">Buscar hoteles {ico("arrow-right")}</a></div>
<section class="paper wrap pan first" id="hay" hidden><div class="xhead"><h1 class="h">Tus guardados</h1><p>Se guardan solo en este navegador.</p></div><div class="status"><span id="count" role="status"></span></div><div class="cols"><ul class="list" id="list"></ul><div class="mapbox" id="mapa"></div></div></section>''',"guardados")
cred="".join(f'<li><a class="cr" href="{e(c["u"])}" target="_blank" rel="noopener noreferrer"><img src="img/{c["f"]}.jpg" alt="" loading="lazy"><span><b>{e(c["t"])}</b>{e(c["by"])}</span></a>'+(f'<a href="{e(c["lu"])}" target="_blank" rel="noopener noreferrer">{e(c["l"])}</a>' if c["lu"] else f'<span>{e(c["l"] or "")}</span>')+"</li>" for c in F["credits"])
R=D["rows"];bar=lambda t,n:f'<li><span>{t}</span><b>{fmt(n)}</b><i style="--w:{n/N*100:.1f}%"></i></li>'
page("datos.html","datos","Datos y créditos | Hospeda","De dónde salen los hoteles de Hospeda, qué tan completos están y quién tomó las fotos.",f'''<div class="wrap ph"><h1 class="h">De dónde sale cada hotel</h1><p>Unimos Overture Maps y OpenStreetMap, quitamos los duplicados que detectamos por nombre y cercanía, y quedaron {fmt(N)} alojamientos.</p></div>
<section class="paper wrap pan"><div class="xhead"><h2>Qué tan completos están</h2><p>Si un hotel no muestra un servicio, no significa que no lo tenga: nadie lo ha registrado todavía.</p></div><ul class="bars">{bar("Alojamientos",N)}{bar("Con teléfono",sum(1 for r in R if r[8]))}{bar("Con dirección",sum(1 for r in R if r[6]))}{bar("Con web",sum(1 for r in R if r[7]))}{bar("Con wifi confirmado",sum("w" in r[10] for r in R))}{bar("Con estrellas",sum(1 for r in R if r[9]))}</ul></section>
<section class="s wrap prosa"><h2>Lo que no encontrarás</h2><p>No hay precios, disponibilidad ni opiniones, porque esas fuentes no los incluyen. Los enlaces a Booking y Google Maps abren una búsqueda y no son publicidad.</p><p>¿Un dato está mal? Puedes corregirlo en <a href="https://www.openstreetmap.org/" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>, que es editable por cualquiera.</p></section>
<section class="s wrap"><div class="sh"><h2>Créditos de las fotografías</h2></div><p class="sub">Todas vienen de Wikimedia Commons. Se recortaron y redujeron.</p><ul class="creds">{cred}</ul></section>''')
page("404.html","","Página no encontrada | Hospeda","Página no encontrada.",'<div class="wrap ph"><h1 class="h">Esta página no existe</h1><p>Puede que el enlace haya cambiado.</p><a class="btn big" href="/hoteles-peru/hoteles.html">Buscar hoteles '+ico("arrow-right")+"</a></div>",r="/hoteles-peru/")
