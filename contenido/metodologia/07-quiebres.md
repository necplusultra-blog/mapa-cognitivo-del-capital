---
seccion: "07 Quiebres endógenos"
id: quiebres
menu: Quiebres endógenos
---
## Quiebres endógenos

A cada especificación se le ajustan tendencias lineales por tramos (sin continuidad obligatoria entre tramos, como en Bai y Perron, 1998; 2003), con un tramo mínimo de h años y hasta 5 quiebres. El número de quiebres se elige por criterio de información:

<div class="f">BIC = n·ln(SCR/n) + k·ln(n) · LWZ = n·ln(SCR/n) + 0,299·k·(ln n)<sup>2,1</sup> · k = 3m + 2</div>

Las fechas de quiebre nunca se fijan de antemano. El gráfico cuenta cuántas especificaciones detectan un quiebre en cada año (configuración base: h = 8, BIC). La tabla de sensibilidad repite el cálculo con h = 6, 10 y con el criterio LWZ (Liu, Wu y Zidek, 1997). Los dos criterios suponen errores independientes de un año a otro. Las tasas de ganancia no los tienen, y por eso el detector encuentra quiebres de más: la prueba y sus consecuencias están en [«Objeciones y pruebas»](#objeciones).
