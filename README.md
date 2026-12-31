# Hospeda, hoteles en Perú

Web estática con 16,287 alojamientos del Perú y datos abiertos reales. Sin servidor ni claves de API.

En línea: https://zandrfox7.github.io/hoteles-peru/

## Páginas

- `index.html`: inicio
- `hoteles.html`: buscador con filtros y mapa. Los filtros quedan en la dirección y se pueden compartir
- `destinos.html` y `destinos/*.html`: 12 destinos y 25 departamentos
- `hotel.html?id=…`: ficha de cada alojamiento
- `guardados.html`: favoritos, guardados en el navegador
- `datos.html`: fuentes y créditos

El HTML se genera con `python3 scripts/paginas.py`: edita ahí los textos y la estructura. El estilo está en `style.css` y la lógica en `js/`.

Para verla en local: `python3 -m http.server` y abre `http://localhost:8000`.

## Fuentes y licencias

- Overture Maps, versión 2026-12-16.0 (lugares: CDLA-Permissive-2.0 y Apache-2.0; calles y límites: ODbL)
- © Colaboradores de OpenStreetMap, ODbL. `data/hoteles.json` y `data/calles.json` son bases derivadas y se ofrecen bajo ODbL
- Fotografías de Wikimedia Commons, recortadas y reducidas. Autor y licencia en `datos.html`
- [Lenis](https://github.com/darkroomengineering/lenis), MIT, para el desplazamiento suave

No incluye precios ni disponibilidad.
