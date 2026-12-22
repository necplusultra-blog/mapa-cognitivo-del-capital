# Mapa nuevo (prueba, dic. 2026)

Los 352 cálculos de EE.UU., los 24 mundiales y las 185 series son los mismos hilos en todas las escenas: cambian de forma.
- `mapa.js`: dibujo (three.js). Cada escena es una función en `hacer` que da la posición de cada hilo; la GPU mezcla una y otra.
- `textos.js`: textos ES/EN; `normal` y `ped` (versión pedagógica). Al integrar pasan a `contenido/mapa.yml` y `en/`.
- `datos.py REPO`: arma `datos.json` con series ya publicadas; no calcula nada nuevo.
- Direcciones: `#escena`, `#ped/escena`, `#en/…`. `?quieto` detiene el bucle.
