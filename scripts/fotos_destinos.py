"""Descarga las fotos de los destinos del mundo (Wikimedia Commons) con su autor y licencia, y las suma a data/fotos.json. Uso: python3 scripts/fotos_destinos.py"""
import json, os, re, html, io, time, urllib.request, urllib.parse
from PIL import Image, ImageOps
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = {"paris": "La Tour Eiffel vue de la Tour Saint-Jacques, Paris août 2014 (2).jpg", "roma": "Colosseo 2020.jpg", "londres": "Houses of Parliament in 2022 (cropped).jpg", "madrid": "Madrid (38624991251).jpg", "barcelona": "Aerial view of La Sagrada Familia, Barcelona, Spain (51227006134).jpg", "estambul": "Exterior of Sultan Ahmed I Mosque in Istanbul, Turkey 002.jpg", "nueva-york": "Above Gotham.jpg", "ciudad-de-mexico": "Sobrevuelos CDMX HJ2A5091 (40386338731).jpg", "buenos-aires": "Vista aérea de la Plaza del Congreso 10.jpg", "rio": "Cidade Maravilhosa.jpg", "cartagena": "View of Cartagena from Convento de Santa Cruz de la Popa 01.jpg", "santiago": "Santiago de Chile, Desde Cerro San Cristóbal (cropped).jpg", "tokio": "Skyscrapers of Shinjuku 2009 January (revised).jpg", "bangkok": "Wat Arun from Chao Phraya River.jpg", "cancun": "Cancún Hotel Zone coast looking north.jpg", "marrakech": "Mosquée de la Koutoubia - marakesh.jpg"}
def baja(u):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "hotel-directory-builder/1.0"}), timeout=40).read()
        except Exception as e: print(e); time.sleep(6 * (k + 1))
txt = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<style.*?</style>|<[^>]+>", "", s, flags=re.S))).strip()
F = json.load(open("data/fotos.json")); ya = {c["f"] for c in F["credits"]}
for id, f in P.items():
    if id in ya and os.path.exists(f"img/{id}.jpg"): continue
    u = "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(f.replace(" ", "_")); h = baja(u).decode().replace("&#95;", "_")
    a = re.search(r'id="fileinfotpl_aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>', h, re.S); l = re.search(r'class="licensetpl_short"[^>]*>(.*?)<', h); lu = re.search(r'class="licensetpl_link"[^>]*>(.*?)<', h)
    lu = lu and html.unescape(lu[1]); lu = "https://" + re.sub(r"^(https?:)?//", "", lu) if lu else None
    if os.path.exists(f"img/{id}.jpg"): im = Image.open(f"img/{id}.jpg")
    else: im = ImageOps.exif_transpose(Image.open(io.BytesIO(baja("https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(f) + "?width=1280")))).convert("RGB")
    if im.width / im.height > 1.6: w = int(im.height * 1.5); x = (im.width - w) // 2; x = im.width - w if id == "londres" else x; im = im.crop((x, 0, x + w, im.height))
    im.thumbnail((1000, 1000)); im.save(f"img/{id}.jpg", quality=80, optimize=True, progressive=True)
    c = dict(f=id, t=re.sub(r"\.\w+$", "", f), by=(txt(a[1]) if a else "Autor en Wikimedia Commons")[:70], l=l and txt(l[1]), lu=lu, u=u); F["credits"].append(c); print(id, im.size, c["by"], "|", c["l"], c["lu"]); time.sleep(4)
json.dump(F, open("data/fotos.json", "w"), ensure_ascii=False, indent=0)
