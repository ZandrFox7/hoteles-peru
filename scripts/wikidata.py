"""Hoteles de Wikidata con foto. Uso: python3 wikidata.py"""
import os,urllib.request,urllib.parse,json;os.makedirs("/tmp/w",exist_ok=True)
q='''SELECT ?h ?l ?c ?img ?iso ?w ?st WHERE { ?h wdt:P31/wdt:P279* wd:Q27686; wdt:P18 ?img; wdt:P625 ?c. OPTIONAL{?h wdt:P17/wdt:P297 ?iso} OPTIONAL{?h wdt:P856 ?w} OPTIONAL{?h rdfs:label ?l FILTER(LANG(?l)="en")} }'''
r=urllib.request.Request("https://query.wikidata.org/sparql?"+urllib.parse.urlencode(dict(query=q,format="json")),headers={"User-Agent":"hotel-directory-builder/1.0"})
d=urllib.request.urlopen(r,timeout=70).read();open("/tmp/w/wd.json","wb").write(d);print(len(json.loads(d)["results"]["bindings"]))
