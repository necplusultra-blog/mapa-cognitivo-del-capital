# Globo nuevo (prueba, dic. 2026)

Prototipo aparte del sitio público. Se abre con `python -m http.server` en esta carpeta.

- **Un punto de luz** = 100.000 obreros productivos (estimación central), repartidos dentro de cada país según la población de ciudades y localidades (GeoNames), con la parte agrícola en el campo. Total: 14.756 puntos (máximo de cada país en 2000–2025; se encienden los del año).
- **Una partícula** = 50 millones de horas (transferencias bilaterales ICIO, los mayores pares) o 500 millones de dólares (mina planetaria, ICIO).
- **Una espiga** = una celda de 0,5° con 5 muertes o más (UCDP GED 26.1); altura según la raíz cuadrada.
- **Esfera deformada**: cartograma por difusión (Gastner y Newman, 2004) resuelto sobre la esfera con armónicos esféricos (`herramientas/carto.py`). El océano y las economías sin datos conservan su superficie. Año fijo: plustrabajo de 2025; billonarios de 2026 (número por país de residencia). Error medio del área: 1,6 % en plustrabajo; 7,4 % en billonarios, casi todo por Hong Kong y Singapur, demasiado pequeños para la malla de 0,5°.
- `herramientas/geo.py`, `carto.py` y `datos.py` reconstruyen `datos/` desde `site/data/` (el relieve viene de `three-globe`, MIT).
- Textos en `ESCENAS` (`globo.js`); al pasar al sitio irán a `contenido/globo.yml` y su versión inglesa.
