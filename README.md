# Hospeda, hoteles en todo el mundo

Web estática con más de dos millones de alojamientos de todos los países y datos abiertos reales. Sin servidor ni claves de API.

En línea: https://zandrfox7.github.io/hoteles-peru/

## Páginas

- `index.html`: inicio, con buscador de países, ciudades y hoteles
- `hoteles.html`: filtros y mapa. Todo queda en la dirección y se puede compartir: `?pais=ES`, `?pais=PE&region=Cusco`, `?ciudad=JP.osaka`, `?destino=paris`
- `destinos.html`, `destinos/*.html` y `paises/*.html`: 28 destinos con guía y una página por país
- `hotel.html?id=…`: ficha de cada alojamiento
- `guardados.html`: favoritos, guardados en el navegador
- `datos.html`: fuentes y créditos

El HTML se genera con `python3 scripts/paginas.py`: edita ahí los textos y la estructura. El estilo está en `style.css` y la lógica en `js/`.

Para verla en local: `python3 -m http.server` y abre `http://localhost:8000`.

## Datos por zonas

El navegador nunca descarga el mundo entero. Pide `data/mundo.json` (índice) y después solo los archivos de la zona que se mira:

- `data/h/`: alojamientos, como mucho 5,000 por archivo
- `data/sel/`: selección para la vista mundial y los países grandes
- `data/b/`: índice para buscar por nombre, por primeras letras
- `data/ciudades.json`, `data/reg/`, `data/calles/`: ciudades, regiones y calles de los destinos

## Rehacer los datos

```
pip install pyarrow shapely scipy babel numpy pillow
python3 scripts/overture.py; python3 scripts/geo.py; python3 scripts/lugares.py; python3 scripts/calles.py
python3 scripts/osm.py            # Overpass; si no responde: python3 scripts/osm_aws.py node; python3 scripts/osm_aws.py way
python3 scripts/wikidata.py; python3 scripts/mapas.py; python3 scripts/build.py; python3 scripts/paginas.py
```

Todo se descarga en `/tmp/w`. El Perú sale de `scripts/peru.json`, para no romper enlaces ni guardados anteriores.

## Fuentes y licencias

- Overture Maps, versión 2026-12-16.0 (lugares: CDLA-Permissive-2.0 y Apache-2.0; calles y límites: ODbL)
- © Colaboradores de OpenStreetMap, ODbL. Fuera del Perú, sobre todo la copia de Daylight de noviembre de 2024. Los archivos de `data/` son bases derivadas y se ofrecen bajo ODbL
- Wikidata, CC0: relaciona cada hotel con su foto
- Fotografías de Wikimedia Commons. Autor y licencia en `datos.html` o en la ficha de cada hotel
- [Lenis](https://github.com/darkroomengineering/lenis), MIT, para el desplazamiento suave

No incluye precios ni disponibilidad.
