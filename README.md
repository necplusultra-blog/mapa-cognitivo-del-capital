# Mapa cognitivo del capital

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24551894.svg)](https://doi.org/10.5281/zenodo.24551894)

**Observatorio público y reproducible de la tasa y la masa de ganancia y de plusvalor, organizado como un espacio de especificaciones teóricamente explícitas.**

El objetivo de este mapa cognitivo del capitalismo contemporáneo —una cartografía crítica de las relaciones sociales capitalistas a escala global, en el sentido de Jameson (1988)— es dar cuenta de las tendencias fundamentales de la producción capitalista contemporánea, mediante el estudio de diversos datos empíricos y el cruce de las principales interpretaciones marxistas, que se ponen a leer los mismos datos. Registra también el estado de las fuerzas productivas: el tiempo que libera la reducción relativa del trabajo necesario y en qué lo convierte el capital.

Este repositorio descarga datos públicos, recalcula cientos de especificaciones de la tasa de ganancia y describe por tramos la forma de cada serie. Cada especificación está ligada a una decisión teórica del debate marxista (trabajo productivo e improductivo, costo histórico o corriente, propiedad intelectual, etc.), para mostrar qué conclusiones resisten todas las decisiones y cuáles dependen de la teoría que se adopte.

Es un trabajo que se realiza en el marco del proyecto de tesis doctoral de Pablo Ignacio Jiménez Cea, *Los límites inmanentes del capital. Crisis, contratendencias y la hipótesis del capitalismo limítrofe* (Doctorado en Sociología, ICSyH-BUAP), con una beca de la Secretaría de Ciencia, Humanidades, Tecnología e Innovación (SECIHTI), número 4052073. Agradezco a la clase trabajadora mexicana, que con su trabajo hace posible esta beca, y espero estar dándole un uso útil.

Sitio público: https://necplusultra-blog.github.io/mapa-cognitivo-del-capital/

Versión en inglés británico (*Cognitive Map of Capital*): https://necplusultra-blog.github.io/mapa-cognitivo-del-capital/en/ — sus textos están en `contenido/en/` (véase `contenido/LEEME.md`).

## Qué calcula

- **EE.UU., desde 1948.** 288 cálculos en una ventana común desde 1948, más 64 con corrección intra-rama desde 1964.
  - Sector corporativo y no financiero: excedente neto, ganancia antes y después de impuestos.
  - Sector empresarial: *plusvalor ampliado* según el criterio de trabajo productivo declarado en la metodología del sitio.
  - Bifurcaciones: costo corriente o histórico, neta o bruta, propiedad intelectual dentro o fuera del capital, existencias, utilización de capacidad, y capital total o sólo productivo.
- **Masa real de plusvalor, tasa de plusvalor S/V y composición K/V**, por ramas y con corrección intra-rama (trabajadores de producción y no supervisores, BLS).
- **Quiebres de tendencia** por especificación: tendencias lineales por tramos con selección por BIC, más un análisis de sensibilidad (tramo mínimo de 6, 8 o 10 años; criterio BIC o LWZ). Describen la forma de las curvas, no prueban rupturas: en series simuladas sin ningún quiebre, el mismo procedimiento encuentra tantos como en las reales.
- **Objeciones y pruebas** (Metodología; `sismografo/contrastes.py`): quince objeciones al mapa, la prueba que cada una permite y lo que queda en pie. Las cifras se recalculan con cada actualización.
- **Registro de afirmaciones** (Metodología; `sismografo/afirmaciones.py`): 39 afirmaciones del mapa, qué las contradiría y si los datos las siguen sosteniendo. Avisa en Actions cuando una deja de sostenerse.
- **Estimación trimestral** de la tasa corporativa: ganancias trimestrales sobre capital interpolado. Los trimestres con capital extrapolado se marcan como provisionales.
- **Mundo**: núcleo reducido con la Penn World Table 11.0 (tasa bruta, neta y tasa interna de retorno), ponderada por capital o PIB, con y sin China.
- **Globo** (pestaña `globo.html`, `sismografo/globo.py`, `sismografo/globo_escenas.py`): representación planetaria, en una esfera giratoria (three.js), con veintiuna escenas, mapa a medida y recorrido guiado, del proletariado productivo, la masa de plustrabajo, la tasa de plusvalor y el trabajo transferido en el comercio mundial de las 177 economías de la estimación central, 2000–2025, con los países productores de la rama criminal. No hace cálculos nuevos: reúne los resultados ya publicados, y cada escena dice qué se observó, qué se calculó y qué no se ve.
- **Cuaderno de la crisis** (`sismografo/cuaderno.py`): dieciocho series trimestrales desde 1967 con las rúbricas de los *Krisenhefte* de Marx, cada una comparada con su propia historia y sin índice compuesto; quiebras por país y recortes fechados.
- **Un teléfono** (`herramientas/telefono.py`, `sismografo/telefono.py`): las horas de trabajo que contiene un iPhone, por pieza, país y rama, y quién recibe su precio.
- **El tiempo disponible que ya existe** (`sismografo/posible.py`): las horas de trabajo del mundo por rama y cuántas bastarían con la técnica de hoy, según seis palancas con supuestos declarados.

Los resultados muestran la manifestación fenoménica de determinaciones categoriales; no las demuestran.

## Quién hizo qué

El programa del sitio y el procesamiento de los datos los hizo Claude Opus 5.6, un modelo de inteligencia artificial de Anthropic, a partir de las indicaciones de Pablo Ignacio Jiménez Cea. Las decisiones teóricas y la interpretación crítica de los resultados son del autor. Claude redactó además borradores de una parte de los textos, que el autor revisó y aprobó. Las revisiones de los cálculos las hicieron otras sesiones del mismo modelo: todavía no los ha revisado de manera independiente otro investigador. Quien encuentre un error puede avisar en [Issues](https://github.com/necplusultra-blog/mapa-cognitivo-del-capital/issues).

## Actualización

El flujo de trabajo `.github/workflows/actualizar.yml`:
- corre automáticamente el día 3 de cada mes;
- se puede lanzar con un clic desde **Actions › Actualizar el mapa cognitivo › Run workflow**;
- descarga los datos, recalcula todo, guarda los resultados versionados en `resultados/` y `site/data/`, y publica el sitio.

Los datos cambian cuando las fuentes publican: el BEA, cada trimestre y en su revisión anual de septiembre; la Penn World Table, cada pocos años.

## Uso local

```bash
pip install -r requirements.txt
python run.py                 # descarga, calcula y escribe resultados/ y site/data/
python run.py --sin-descarga  # recalcula con datos ya descargados en datos_brutos/
python -m http.server -d site # para ver el sitio en http://localhost:8000
```

## Fuentes

Las de la tasa de ganancia son públicas y no requieren claves:
- U.S. Bureau of Economic Analysis: cuentas nacionales, activos fijos, PIB por industria (SIC y NAICS).
- Federal Reserve: cuentas financieras Z.1 y utilización de capacidad G.17, vía FRED.
- Bureau of Labor Statistics: CES, vía FRED.
- Penn World Table 11.0 (Feenstra, Inklaar y Timmer, 2015).

La escala mundial y los demás capítulos usan muchas más (WIOD, OCDE, OIT, Banco Mundial, FAO, OMS, SIPRI, UCDP y otras). Están debajo de cada gráfico y en la bibliografía de la [Metodología](https://necplusultra-blog.github.io/mapa-cognitivo-del-capital/metodologia.html). Algunas no admiten descarga automática: de ellas se guardan copias reducidas o resultados agregados en `datos_cache/`.

## Licencias y cita

- Código: MIT (`LICENSE`).
- Datos derivados, gráficos y textos: CC BY 4.0 (`LICENSE-DATA.md`).
- Para citar, véase `CITATION.cff`.

Investigación doctoral de Pablo Ignacio Jiménez Cea, *Los límites inmanentes del capital* (Doctorado en Sociología, ICSyH-BUAP; candidatura aprobada, conclusión prevista en agosto de 2029). Marco teórico: Jiménez Cea, P. I. (2026). The immanent dialectic of capital: Falling rate of profit and the crisis of late capitalism. *Capital & Class*. https://doi.org/10.1177/03098168261503922

Jiménez Cea, P. I. (2026). *Mapa cognitivo del capital: tasa y masa de ganancia y de plusvalor* [software y datos]. Zenodo. https://doi.org/10.5281/zenodo.24551894
