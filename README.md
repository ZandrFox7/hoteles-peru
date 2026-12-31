# Hospeda, hoteles en Perú

Buscador de 16 320 alojamientos del Perú con datos abiertos reales. Sitio estático, sin servidor ni claves de API.

- `index.html`, `style.css`, `app.js`: la web
- `data/`: hoteles, calles, departamentos y créditos de fotos
- `scripts/`: cómo se obtuvieron los datos (guardan archivos intermedios en `/tmp`)

Para verla en local: `python3 -m http.server` y abre `http://localhost:8000`.

## Fuentes y licencias

- Overture Maps, versión 2026-12-16.0 (lugares: CDLA-Permissive-2.0 y Apache-2.0; calles y límites: ODbL)
- © Colaboradores de OpenStreetMap, ODbL. `data/hoteles.json` y `data/calles.json` son bases derivadas y se ofrecen bajo ODbL
- Fotografías de Wikimedia Commons, recortadas y reducidas. Autor y licencia de cada una al pie de la web

No incluye precios ni disponibilidad.
