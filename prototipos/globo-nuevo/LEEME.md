# Globo nuevo (prueba, dic. 2026)

Tierra en three.js con quince escenas. Todo sale de `datos/`, `data/`, `textos/` y `fotos/`; no hay descargas externas.

- `globo.js`: dibujo, escenas (`ESCENAS`) y reloj. Toda marca pasa por `sitio()`, que deforma la esfera.
- Lucha de clases: el reloj es mensual (`uL`). Cada epicentro emite ondas mientras dura el episodio y deja una brasa al terminar. Una partícula = 50.000 participantes en el punto máximo (mínimo, seis por episodio).
- `fotos/`: versiones de 840×560 de fotografías libres de Wikimedia Commons. Autoría, licencia, enlace y cambios están en `datos/globo.json` («fotos») y se muestran en cada tarjeta. Las recortadas o con rostros difuminados lo indican.
- `datos/hambre.bin` (un punto = 100.000 personas subalimentadas), `datos/mujeres.bin` (un punto = 100 mujeres asesinadas en un año) y `datos/luces.bin` (un punto = 100.000 obreros productivos): repartidos según la población, no por lugar del hecho.
- En «Cocaína y oro» el caudal sólo distingue volumen alto, documentado y bajo.
- `herramientas/`: scripts que preparan los datos (`extra.py` y `datos_base.py`, los de las escenas nuevas).
- `datos/pobreza.bin`: un punto = 200.000 personas con menos de 3 dólares diarios.
- `contenido.js`: panel de análisis, fichas, tooltips, marcas, escalas de color y pasos del recorrido. Se genera desde `site/globo.js` con `python herramientas/extraer.py REPO`; no se edita a mano.
- `textos/escenas.yml` y `textos/escenas.en.yml`: textos propios de este globo (mismas claves en ambos). `python herramientas/capas.py REPO [DATOS]` los une a `contenido/globo.yml` del sitio en `textos/es.json` y `textos/en.json`, y copia las series a `data/`.
- `datos/plustrabajo.bin`: un punto = 100 millones de horas de plustrabajo.
- Dirección: `#escena` en español, `#en/escena` en inglés. `?quieto` detiene el bucle (para capturas).
- Mapa a medida: `S` guarda puntos, color, flujos y marcas; `capasDe()` los traduce a las capas del globo.
