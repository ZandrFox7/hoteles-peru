# Product

<!-- impeccable:product-schema 1 -->

> Lo marcado con **[por confirmar]** es una deducción a partir del código y de los pedidos, no una decisión confirmada.

## Platform

web

## Users

Viajeros reales que buscan alojamiento en cualquier país (decisión de zandro, 2027-01-01; antes, solo el Perú). **[por confirmar]** Leen en español y quieren encontrar un hotel, hostal o lodge por zona y contactarlo directamente.

## Product Purpose

Reunir alojamientos reales de todo el mundo en una web con buscador, filtros, mapa y ficha de cada lugar. Lleva a la web o al teléfono del alojamiento, o a una búsqueda en Booking con las fechas elegidas.

Es un servicio para público real, no una pieza de portafolio. **[por confirmar]** Cómo se mide el éxito.

## Positioning

Directorio mundial de alojamientos hecho con datos abiertos, que no vende habitaciones y dice de dónde sale cada dato. **[por confirmar]** Que esta sea la diferencia principal que se quiere comunicar.

## Operating Context

- El recorrido va de elegir destino o filtros, a comparar en lista y mapa, a abrir la ficha y salir a la web, el teléfono, Booking o Google Maps.
- Los filtros quedan en la dirección y se pueden compartir. Los guardados viven solo en el navegador.
- Sitio estático en GitHub Pages: cada push a `main` se publica en https://zandrfox7.github.io/hoteles-peru/.

## Capabilities and Constraints

- Páginas: inicio, hoteles, destinos (28 fichas de destino), una página por país, ficha de hotel, guardados, datos y créditos, 404.
- Pedido explícito: una web de varias páginas, no una landing de una sola página.
- Pedido explícito: footer con efectos hover modernos y desplazamiento suave con la rueda.
- Los datos se cargan por zonas: ninguna página descarga el mundo entero. En todo el mundo y en los países grandes se muestra una selección y se pide elegir región o ciudad.
- Sin servidor, cuentas ni claves de API. No hay precios, disponibilidad ni opiniones: las fuentes no los incluyen.
- El HTML se genera con `python3 scripts/paginas.py`; no se editan los `.html` a mano.
- Que un servicio no aparezca significa que nadie lo registró, no que el hotel no lo tenga.
- Hay que conservar la atribución a OpenStreetMap (ODbL), Overture Maps y los autores de las fotos.

## Brand Commitments

- Nombre definitivo: Hospeda.
- Idioma: español.
- Referencia visual vinculante: la imagen "Star Hotel" del pedido original (fondo negro, fotos con formas de pétalo, tarjetas claras, mapa en L).

## Evidence on Hand

- `data/`: más de 2,2 millones de alojamientos; las cifras al día están en `data/mundo.json` (`tot`) y en `datos.html`.
- `img/`: 28 fotos de destinos y 16 de hoteles, de Wikimedia Commons. Créditos en `data/fotos.json` y `datos.html`. Unos 14 mil hoteles más muestran su foto desde Wikimedia Commons.
- No existen testimonios, opiniones, precios, cifras de uso ni acuerdos con hoteles. No inventarlos.

## Product Principles

**[por confirmar]**

1. Mostrar solo datos reales y decir cuándo faltan.
2. Llevar al contacto directo con el alojamiento.
3. Ordenar por datos confirmados sin presentarlo como ranking de calidad.
4. Que cada búsqueda se pueda compartir y retomar.

## Accessibility & Inclusion

No se ha fijado un estándar. El código ya contempla navegación con teclado, enlace para saltar al contenido y la preferencia de menos movimiento.
