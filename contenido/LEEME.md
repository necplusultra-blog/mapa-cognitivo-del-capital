# Cómo editar los textos del sitio

Todo el texto del sitio vive en esta carpeta, en archivos Markdown. La forma más cómoda de editarlos es **Pages CMS** (https://app.pagescms.org → repositorio mapa-cognitivo-del-capital): cada página aparece como una colección y cada sección como una entrada, con el texto en un editor Markdown. Al guardar, Pages CMS hace un commit y el sitio se publica solo en unos cinco minutos. La configuración está en `.pages.yml`, en la raíz del repositorio.

También puedes editarlos directamente en GitHub, sin instalar nada:

1. Abre el archivo (por ejemplo, `inicio/08-tiempo.md`).
2. Pulsa el lápiz («Edit this file»).
3. Cambia el texto y pulsa «Commit changes».

En unos cinco minutos, GitHub Actions reconstruye y publica el sitio. El avance se ve en la pestaña «Actions» del repositorio.

## Carpetas

- `inicio/`: la portada y los catorce capítulos. Hay un archivo por sección. La presentación (`00-portada.md`), las cinco cifras (`01-cifras.md`), el alcance y el pie se ven en la portada; las demás secciones, en el capítulo que las contiene. Qué sección va en qué capítulo, y en qué orden, está en `plantillas/capitulos.yml`. Una sección nueva hay que añadirla ahí: si falta, el sitio avisa al construirse.
- `capitulos.yml`: los nombres de los catorce capítulos, su lugar en la relación de capital (la línea bajo cada título, grupo `lugares`), las cuatro puertas de entrada de la portada, el contador, las pestañas del sitio (con el menú «Secciones») y los rótulos («Capítulo siguiente», «Ver en el Globo»…). En Pages CMS aparece como «Portada y capítulos (nombres y rótulos)». `{n}` es una cifra que inserta el sitio: no la borres. La versión inglesa está en `en/capitulos.yml`. Las direcciones de siempre (`index.html#guerra`) llevan solas al capítulo.
- `aceleracion.yml`: los rótulos de las figuras del capítulo «Aceleración y subsunción real» y **los estadios**: su nombre, sus textos, las contratendencias que lo sostienen (si ese campo queda vacío, no se muestra), las crisis y los años entre los que cada franja se enciende y se apaga. En Pages CMS aparece como «Aceleración: estadios y rótulos». Los párrafos del capítulo están en `inicio/` (10n a 10q). La versión inglesa está en `en/aceleracion.yml`; si cambias los años, cámbialos también ahí.
- `cuaderno.yml`: el Cuaderno de la crisis. **Para agregar un recorte** desde Pages CMS: abre «Cuaderno de la crisis: recortes y rótulos», ve a «Recortes», pulsa «Add» y llena fecha, rúbrica, lugar, texto, fuente y enlace; el sitio los ordena por fecha. Para que aparezca también en inglés, agrégalo en «English: Crisis notebook». Lo demás son los nombres, las unidades y las notas de las dieciocho series y los rótulos de la figura. Los párrafos están en `inicio/` (12a y 12b).
- `telefono.yml`: las piezas del teléfono, las capas del corte (de la marca a los cuidados) y los rótulos de las tres figuras de «Un teléfono». Los párrafos están en `inicio/` (13a a 13c).
- `posible.yml`: las seis palancas, las ramas y los rótulos de «El tiempo disponible que ya existe». Los párrafos están en `inicio/` (14a y 14b).
- `figuras.yml`: los títulos y los pies de las figuras de la Lectura. Cada figura aparece donde el texto de la Lectura dice `[[figura clave]]`, en una línea aparte: para moverla, mueve esa línea; para quitarla, bórrala. La numeración, la fuente y el enlace «Cómo se calcula» se ponen solos.
- `registro.yml`: el registro de afirmaciones (Metodología, sección 14c). Aquí se editan las categorías, las afirmaciones, su estado, lo que oculta la forma en que aparecen y lo que las contradiría. Los números los calcula `sismografo/afirmaciones.py` en cada actualización: no se escriben aquí. Si cambias lo que contradiría una afirmación, hay que cambiar también la condición en el programa. La sección aparece en el sitio cuando `oculta` es `false` en `metodologia/14c-registro.md` y en su versión inglesa.
- `lectura/`: la página «Primera lectura de los resultados», la interpretación teórica de la medición.
- `metodologia/`: la página de metodología, también con un archivo por sección.
- `glosario/`: la pestaña «Glosario» (símbolos, series publicadas y decisiones de los cálculos). Las tablas se llenan solas con los datos del mapa; aquí se editan los títulos y los párrafos que las rodean.
- `descargas/`: la página «Descargas» (`site/descargas/index.html`; en inglés, `site/en/downloads.html`). Cada archivo se describe en una línea; un CSV nuevo que nadie describa aparece solo al final, en «Otros resultados».
- `mapa.yml`: **todos los textos de la pestaña Mapa**. El grupo «Escenas del mapa y versión pedagógica» tiene los de la pestaña actual: «Escenas» y «Versión pedagógica (ocho pasos)», con un campo por texto. Los demás grupos son los de la lámina anterior, para imprimir (`lamina.html`) (título y bajada de la figura, botones, panel «Cómo leer la figura», leyenda, fichas de los nodos, capa «Símbolos», los pasos del recorrido guiado, los nombres y descripciones de las cinco estaciones del eje, y los títulos, leyendas y rótulos de los paneles A–D dibujados en la figura). En Pages CMS aparece como «Pestaña Mapa (textos)», con un campo por texto. Reglas:
  - Las llaves `{n}`, `{eeuu}`, `{mundo}`, `{fecha}`, `{semilla}`, `{version}`, `{familia}` se reemplazan por cifras o nombres: no las borres.
  - El título de la figura, el párrafo del panel y los textos del recorrido admiten Markdown (`**negrita**`, `*cursiva*`, `` `código` ``).
  - En el recorrido, cada paso tiene una `clave` que decide adónde vuela la cámara: no la cambies. Sí puedes reordenar, quitar o duplicar pasos y cambiar sus títulos y textos.
  - Si borras un campo, el sitio usa el texto por defecto del código.
  - La versión inglesa está en `en/mapa.yml`.
- `globo.yml`: **todos los textos de la pestaña Globo**. En Pages CMS aparece como «Pestaña Globo (textos)». El grupo «Escenas» reúne, para cada una de las veintiuna escenas, el nombre en la barra, lo observado, lo calculado y lo que no se ve («Cómo está hecha esta imagen»), el título, la cifra, el texto breve, la leyenda y la nota; además, los botones, los pies de las fotografías y los nombres de los episodios de la lucha de clases. Los demás grupos son los selectores, los paneles de análisis de cada capa y el recorrido guiado. Reglas:
  - `{n}`, `{anio}`, `{a}`… son datos que inserta el globo: se pueden mover, pero no borrar ni renombrar.
  - Las «claves» (de los pasos, las fotografías y los episodios) no se cambian: enlazan el texto con el dato.
  - La versión inglesa está en `en/globo.yml`.

## Formato

Markdown corriente:

- `**negrita**` y `*cursiva*`.
- `[texto](enlace)` para enlaces.
- `## Título de sección` y `### Subtítulo`.
- Listas que empiezan con `-` o `1.`.
- Tablas con `|`.

Una línea `{: .nota }` justo debajo de un párrafo lo muestra como nota en letra pequeña.

Además hay atajos para los elementos que se llenan con datos. No cambies los identificadores (lo que va después de `grafico`, `tabla`, `cifra` o dentro de `{{ }}`): el programa los usa para encontrar dónde dibujar. Sí puedes cambiar todo el texto que los rodea, las etiquetas y los títulos de las columnas.

| Atajo | Qué hace |
|---|---|
| `{{hm-n}}` | inserta una cifra calculada |
| `{{.hm-fin}}` | igual, para cifras que se repiten (con punto) |
| `{{.cx-obs}}` | cifras de las pruebas de «Objeciones y pruebas» (todas empiezan con `cx-`; las llena `site/contrastes.js`). Valen en la Metodología, los capítulos y la Lectura |
| `[[grafico c-hm]]` | dibuja un gráfico |
| `[[figura jornada]]` | en la Lectura, una figura numerada con su título, su pie y su fuente (`figuras.yml`) |
| `[[leyenda l-hm]]` | la leyenda de un gráfico |
| `[[tabla t-hm: Col 1 \| Col 2]]` | una tabla; los títulos de columna son editables |
| `[[cifra hm-n \| etiqueta \| nota]]` | una cifra destacada; varias seguidas forman una fila |
| `:::como Título` … `:::` | un desplegable de explicación («¿Cómo se calcula?») |
| `:::como+ Título` … `:::` | lo mismo, abierto por defecto |
| `[[glosario simbolos]]`, `[[glosario series]]`, `[[glosario decisiones]]` | las tablas de la pestaña Glosario (sólo en `glosario/`) |
| `[[cuaderno recortes]]` | los recortes del Cuaderno de la crisis, que se escriben en `cuaderno.yml` |
| `[[cuaderno pagina]]` | la página del cuaderno de Marx de 1857 con sus detalles, que se escriben en `cuaderno.yml` («manuscrito») |
| `[[cuaderno trabajos]]` | lo que Marx escribió entre octubre de 1857 y mayo de 1858 (`cuaderno.yml`, «trabajos») |
| `[[archivo nombre.csv]]`, `[[descargas resto]]` | en `descargas/`: el enlace a un CSV de resultados con su tamaño; la lista de los CSV que ningún texto menciona |
| `:::lectura claves \| Título` … `:::` | una tarjeta de lectura teórica (sección «Seis lecturas»); al pasar el cursor se destacan las líneas indicadas en `claves` (separadas por comas; vacío = todas) |

## Encabezado de cada archivo

El bloque entre las dos líneas `---` del comienzo controla la sección:

- `seccion`: el nombre de la entrada en Pages CMS (ordena la lista; no aparece en el sitio).
- `id`: el ancla del enlace (`#tiempo`).
- `menu`: el texto que aparece en el índice lateral. Si falta, la sección no aparece en el índice.
- `oculta: si`: la sección se muestra sólo cuando sus datos están disponibles.
- `lugar: portada` o `lugar: pie`: el texto va en la portada o en el pie de página.

El pie de página está repetido en las cuatro páginas (`99-pie.md` de cada carpeta): si lo cambias, cámbialo en las cuatro.

## Diseño

El aspecto visual está en `site/style.css` y el marco de cada página en `plantillas/`. Las fórmulas y los cálculos están en `sismografo/`. Si cambias un método, actualiza también su explicación aquí.

## Explicación en lenguaje llano

Cada gráfico lleva, antes del gráfico, un párrafo que lo explica en palabras simples. Se escribe como un párrafo normal seguido, en la línea siguiente, de `{: .llano }`. El detalle técnico va en el desplegable `:::como`.

## Versión en inglés

El sitio tiene una versión en inglés británico en `site/en/` (index.html, map.html, reading.html, methodology.html, glossary.html). Sus textos están en `contenido/en/`, con las mismas carpetas y los mismos nombres de archivo que la versión en español; en Pages CMS aparecen como «Portada (inglés)», «Lectura (inglés)» y «Metodología (inglés)». El marco de esas páginas está en `plantillas/en/`.

- Si cambias un texto en español, cambia también el archivo del mismo nombre en `contenido/en/`. Los atajos (`{{…}}`, `[[…]]`, `:::como`) y los `id` del encabezado deben ser idénticos en las dos versiones; sólo se traducen las partes legibles.
- Convenciones: inglés británico (labour, analyse, -ise), comillas simples, punto decimal y coma de miles (2.05; 1,077), glosario de los artículos del autor (borderline capitalism, tendential fall of the rate of profit, countertendencies, living labour, real subsumption). El glosario completo está en el historial del proyecto (doc 00 del Project).
- Las etiquetas que el código escribe dentro de los gráficos y tablas (leyendas, nombres de países y de ramas, columnas) se traducen en `site/en/i18n.js`. Si una etiqueta nueva aparece en español en la versión inglesa, agrégala ahí.

## Fuente de los datos de cada gráfico

Debajo de cada gráfico va un párrafo con la fuente de los datos, con la clase `fuente`:

```
Fuentes: BEA: cuentas nacionales (NIPA) ...; BLS ... Cálculo propio.
{: .fuente }
```

Es obligatorio: el mapa cognitivo se sostiene en que cada cifra pueda rastrearse hasta su fuente. Si un gráfico cambia de datos, se actualiza su fuente (también en `contenido/en/`, con «Source:» o «Sources:»).
