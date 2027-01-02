# Cambios

## En preparación

- **Capítulo nuevo, «La ley general de la acumulación capitalista»** (propuesta y enfoque de Pablo Jiménez Cea): cuántos asalariados acompañan a cada aumento del capital, en el mundo y en siete países, y la pauperización relativa: la fortuna de los billonarios frente a lo que falta para abolir la miseria extrema, en partes del producto mundial. Cálculo en `sismografo/ley.py`. Dos secciones más en el mismo capítulo: las formas de la sobrepoblación relativa (fluctuante, latente, estancada y quienes quieren un empleo y no lo buscan) y el exceso de trabajo junto al ocio forzoso. Cinco archivos nuevos en Descargas.
- **«Ilustración de la ley, hoy»**, sección nueva del mismo capítulo: las preguntas del apartado 5 del capítulo XXIII de Marx con datos actuales. Venezuela, Zimbabue, Sudáfrica e Irlanda en el lugar de la Irlanda de Marx (elección de Pablo Jiménez Cea), Rumania como caso que no se ajusta, y una figura sobre la economía venezolana y el bloqueo.
- **Escena nueva del Globo, «Ejército de reserva»**: una luz por cada 20.000 personas, con los asalariados y las tres formas de la sobrepoblación relativa que la OIT permite ubicar por país, de 2004 a 2025. Cuatro miradas, versión pedagógica, panel de análisis y capa en el mapa a medida. Es también la Tierra de la sección sobre las formas.
- **Las contratendencias en el mundo**, sección nueva del capítulo «Contratendencias»: seis movimientos desde 2000, con el grado de explotación de siete países por separado. La Lectura decía que su elevación «se detiene con la crisis de 2008»; ahora dice que deja de ser general y se diferencia por países. Objeción de Pablo Jiménez Cea al promedio mundial. Cálculo en `sismografo/campo.py`.
- **Deuda mundial**: la Lectura comparaba dos publicaciones del FMI con coberturas distintas (195 % del producto en 2007 y 235 % en 2024). Con los mismos 115 países todos los años, son 203 % y 243 %.
- **Asalariados de la India**: la OIT cuenta a los jornaleros como trabajo por cuenta propia. Ahora son asalariados, igual que en el resto del mapa: 2.046 millones en el mundo en 2025.
- **La Tierra no se movía detrás de la portada ni de los capítulos**: desde diciembre, el motor fallaba al iniciar y quedaban sólo las fotografías. Corregido.
- **Clima diario**: desde el 31 de diciembre, una fuente muy lenta impedía guardar también las demás. Ahora cada una tiene un tiempo máximo.

## v2.2.0 (diciembre de 2026)

**Secciones nuevas de la Lectura**: «La crisis del capitalismo contemporáneo», al comienzo; «El anacronismo del valor: Postone ante los datos», después de la dedicada a Kurz; dos apartados sobre el nivel de vida y la revolución en la de China; y la formulación nueva de la hipótesis del capitalismo limítrofe, en la Conclusión. **En la Metodología**: registro de afirmaciones y objeción n.º 15.

- **Portada**: la leyenda de la Tierra se superponía a las cuatro entradas cuando su texto ocupaba cuatro líneas, y el panel del capítulo «Estados Unidos» era más alto que una ventana baja y asomaba por debajo de la portada. Ahora la leyenda comparte las filas del título, los trece capítulos y sus paneles caben bajo la barra desde 440 píxeles de alto, y el paso de una sección a la otra no deja borde. Avisado por Pablo Jiménez Cea.

Correcciones que salieron de una segunda crítica del sitio, hecha sobre la v2.1.0:

- **La tasa de plusvalor mundial no baja desde 2007: sube hasta la crisis de 2008 y se estanca.** La baja de la serie publicada venía de los datos chinos de WIOD (medidos sólo en 2002, 2007 y 2012, y con un cambio contable que infla 2007) y, en la versión neta, del desgaste creciente del capital fijo. Objeción nueva, la n.º 15, con siete versiones de la serie y su archivo en Descargas. Cambian el capítulo «Mundo», el de China y la Lectura.
- **China corregida en el cálculo central** (decisión de Pablo Jiménez Cea). Antes de 2014, la tasa de plusvalor de China conserva el nivel de WIOD de 2014 y sigue el movimiento de la participación del trabajo de la Penn World Table. Cambian las cifras mundiales de 2000 a 2013, no las de hoy: tasa de plusvalor, de 1,93 (antes 2,03) en 2000 a 2,16 (antes 2,30) en 2007; masa de plustrabajo de 2000, 1.379 mil millones de horas (antes 1.402), que crece un 48 % hasta 2025 (antes 45 %); neta, un 41 % (antes 38 %). China: 1,79 en 2000, 2,07 en 2010 y 1,98 en 2025. La serie anterior queda en la columna `e_sin_corregir`.
- **Las dos tasas de plusvalor de EE.UU.** (3,16 contando sólo a los obreros de producción; 1,78 contando a todos los asalariados) se explican donde aparecen, y ya no se comparan entre sí.
- **El tamaño de la caída de la tasa de ganancia mundial** depende de la medida (39 % neta, 23 % bruta, 13 % interna desde 2007): ahora se dicen las tres. EE.UU. es una excepción: allí la tasa sube desde 2007 en 285 de 288 cálculos.
- **La masa de plustrabajo en horas** se multiplicó por 2,2 en EE.UU., no por 8; el 8 era en poder de compra.
- **Acciones y billonarios**: en 1965 el capital acumulado de las corporaciones de EE.UU. ya equivalía a sólo el 62 % del precio de sus acciones; hoy, a la mitad. Y se dice que parte del salto de los billonarios viene de un umbral sin corregir por la inflación y del alza general de la bolsa.
- **El comercio exterior pierde peso como vía de apropiación.** La Conclusión de la Lectura decía que la apropiación crece también por el comercio, y los datos del propio mapa dicen lo contrario: los países de altos ingresos reciben en neto el 25 % del plustrabajo mundial en 2000 y el 13,5 % en 2024. Corregido también en «Hacia el campo de las contratendencias».
- En los textos y los gráficos se dice «cálculo» y no «especificación».

Correcciones que salieron de contrastar todas las cifras de la Lectura con los datos (registro de afirmaciones, 26 de diciembre):

- **La caída de la tasa de ganancia mundial no coincide con «la acumulación más acelerada de la historia del capital».** El capital fijo mundial crece un 4,0 % anual desde 2007, más que entre 1982 y 2007 (3,5 %), pero menos que entre 1960 y 1973 (5,5 %).
- **Lo que los hogares de EE.UU. pagan a las finanzas** creció de la posguerra a 2000 (del 1,5 % al 9,5 % del plusvalor) y desde entonces casi no cambia. La Lectura hablaba de una porción creciente.
- **Las revueltas de subsistencia** ocurren en economías de tasa de plusvalor más alta que las de las luchas en el trabajo, pero parecida a la del país mediano del mapa.
- **China ya no es una región de composición del capital menor**: su capital por ocupado era la sexta parte de la media mundial en 2000 y en 2023 la supera.
- **La concentración de la riqueza** medida por todo el patrimonio (World Inequality Database) crece mucho menos que la fortuna de los billonarios.
- **Precisiones**: los minutos diarios de trabajo productivo por habitante (61, no 60); la masa neta, que hasta 2019 crecía entre un 9 y un 17 % cada siete años (decía 16); el aumento de África subsahariana desde 2015 (25 mil millones de horas; decía 22); la ganancia corporativa de EE.UU., comparada con la media de los años sesenta; y la tasa de 2025, que iguala la de 2000 porque la explotación también aumentó.
- **Sección nueva de la Lectura, «La crisis del capitalismo contemporáneo»**, al comienzo, con una figura del capital fijo y la masa de plustrabajo (con y sin China). Texto revisado por Pablo.
- **Por qué la explotación mundial se estanca aunque la fuerza de trabajo se abarata**: desde 2007 el salario real medio crece al ritmo de la productividad (32 %). Explicado en la Lectura y en la objeción 15.
- La tasa mundial no «se mantiene estable» hasta 2008: oscila entre el 7,6 y el 9,1 %, con una caída en los años setenta y una recuperación hasta 2005.
- **La acumulación mundial depende de China**: sin ella, el capital fijo crece desde 2007 un 2,7 % anual, menos que entre 1982 y 2007 (3,2 %). La Lectura lo dice ahora, y el registro clasifica esa afirmación como dependiente del criterio.
- **Registro de afirmaciones** publicado en la Metodología, después de «Objeciones y pruebas»: siete categorías, 35 afirmaciones y cinco interpretaciones, con lo que se corrigió. Descarga nueva: `registro_afirmaciones.csv`.
- **Proletarización y sobrepoblación relativa** en la sección sobre la crisis, con una figura y datos nuevos de la OIT: asalariados, trabajo por cuenta propia y familiar, y personas que quieren un empleo y no lo tienen. El cálculo reparte el aumento de los asalariados entre la población, el empleo y el paso al trabajo asalariado. Descargas nuevas: `proletarizacion_mundo.csv` y `proletarizacion_descomposicion.csv`.
- **Registro de afirmaciones**: dos más (37 en total). El capital crece más rápido que el plustrabajo, también si se mide en trabajo y no como volumen (entre un 37 y un 86 %, frente a un 26 %); y la tasa mundial no se recupera después de 2008 como después de 1982.
- **Términos completos** en todos los textos: «jornada laboral», «composición del capital», «grado de explotación», «relaciones sociales de producción», «antagonismo de clase», «lucha de clases».
- **La hipótesis del capitalismo limítrofe**, en la Conclusión de la Lectura, tiene una formulación nueva, de Pablo Jiménez Cea: un estadio histórico que tensa al máximo los límites inmanentes del capital y a la vez frena su transformación radical. Cambian también los tres hechos que le quitarían apoyo y su tabla en «Objeciones y pruebas».
- **Dónde bajó la pobreza**: cerca de dos tercios de la baja de la pobreza extrema desde 1990 ocurrieron en China; con la línea de 8,30 dólares, fuera de China el número de pobres aumentó. La sección sobre China dice por qué el nivel de vida y la explotación pueden subir a la vez, y propone como hipótesis que allí se debe a las consecuencias históricas de la revolución. Descarga nueva: `nivel_de_vida.csv`.
- **Menús**: en el Globo y en el Mapa, el texto y los mandos se dibujaban encima de los menús abiertos. Avisado por Pablo Jiménez Cea.
- **«El anacronismo del valor: Postone ante los datos»**: la dialéctica de la transformación y la reconstitución frente a las series de EE.UU. y del mundo. Texto revisado y aprobado por Pablo Jiménez Cea. Cálculo nuevo (`contrastes.reconstitucion`), descarga `contrastes_reconstitucion.csv`, una afirmación y una interpretación más en el registro.
- `sismografo/afirmaciones.py` comprueba en cada actualización si los datos siguen sosteniendo 39 afirmaciones del mapa y avisa en Actions si alguna deja de sostenerse.

## v2.1.0 (diciembre de 2026)

Correcciones que salieron de una crítica del sitio hecha contra sí mismo el 25 de diciembre, y respuesta a las objeciones que dejó abiertas. Las decisiones sobre los textos teóricos son de Pablo Jiménez Cea.

**Sección nueva: «Objeciones y pruebas»** (Metodología)

- Catorce objeciones, la prueba que cada una permite y lo que queda en pie. Las cifras salen de `sismografo/contrastes.py`, que corre con cada actualización, y de `herramientas/ciclo_kurz.py`. Siete archivos nuevos en Descargas.

**El fundamento del mapa: la relación de capital**

- **Lectura, sección nueva «El hilo del mapa: la relación de capital»**: por qué los trece capítulos van en ese orden, en cinco pasos. Cada capítulo lleva bajo su título, y en el índice de la portada, su lugar en la relación de capital.
- **Cuatro objeciones teóricas respondidas** («Objeciones y pruebas», n.º 11 a 14): las tres medidas del valor, la curva del trabajo necesario, la imagen del Globo y la unidad del mapa. Tres frases de la Lectura y una de la Conclusión cambian en consecuencia.
- **Globo, «Cómo está hecha esta imagen»**: cada una de las veinte capas dice qué se observó, qué se calculó y qué no se ve.
- El Globo llama «trabajo transferido en el comercio mundial» a lo que son horas de trabajo contenidas en las mercancías. Antes decía «transferencia de valor en los precios de producción», que es otra cosa.

**Lo que cambia en los resultados**

- **Quiebres**: el detector encuentra en series simuladas sin ningún quiebre tantos como en las reales (4,1 por serie). Corregida la persistencia, ninguna de las seis lecturas pasa la prueba. La sección de la Lectura se reescribe («Rupturas: lo que el detector no puede decidir»), y el capítulo «Estados Unidos», el Mapa y la figura dejan de presentar los años señalados como rupturas probadas.
- **Los 288 cálculos** equivalen a unas tres series independientes. En 143 de ellos, la tasa de 2025 iguala o supera la de 1948 (126 de 192 de ganancia corporativa; 17 de 96 de plusvalor amplio).
- **La jornada laboral capitalista**: el descenso del trabajo necesario depende de a quién se cuente como obrero productivo; se publican los cuatro criterios.
- **La tasa de ganancia mundial** cae en 68 de 79 países, también donde menos se acumula; es más honda donde el capital más crece. La tasa de ganancia de China se da bruta y neta.
- **Kurz**: se discute su concepto de trabajo productivo y se calcula cuántos obreros quedan con su propio criterio en 42 países (2000–2014): también crecen, de 287 a 390 millones, aunque disminuyen en el centro.
- **Contraste con otras mediciones**: Rotta y Kumar (2024) y Basu, Huato, Jauregui y Wasner (2025).
- **Conclusión de la Lectura**: tres series que, sostenidas diez años, hablarían en contra de la hipótesis.
- **La masa mundial neta de plustrabajo** de 2025 es de 1.808 mil millones de horas, no de 1.795, y crece un 3,8 % desde 2018, no un 3,1 %. La bruta es de 2.036, no de 2.033. Eran dos datos rotos de las fuentes: la OIT da para Bielorrusia una semana de 3,9 horas en 2025, y la PWT, para Venezuela, un desgaste de capital de hasta el 95 % del PIB. Ahora una semana imposible se reemplaza por el año válido más cercano, y la depreciación sobre el PIB tiene el mismo tope que la tasa de plusvalor: la máxima de los 42 países mejor medidos ese año.
- **Por qué cae más la tasa de ganancia donde más se acumula**: en ese tercio de países el producto por hora sube un 41 % desde 2007 y el capital por hora, un 90 %; el reparto entre salarios y ganancias casi no cambia («Objeciones y pruebas», n.º 4).
- **Inteligencia artificial**: el gráfico muestra también la ganancia sobre el capital fijo, que es de lo que hablaba el texto (53 por cada 100 dólares en 2025, frente a 22 en el conjunto no financiero). Antes sólo mostraba la ganancia sobre los activos totales.

**Errores corregidos**

- El trabajo necesario de 2025 es de 9,6 horas (un texto decía 9,7); el tiempo al nivel de vida de 1972, de 6,7 horas (decía 6,8); los minutos diarios por habitante, de 61 y 68 (decía 74 y 83, de una versión anterior del cálculo).
- Las economías con medición agregada son 100, no 104, desde que la OIT retiró cuatro. La estimación central reúne 177, no 181. La corrección intra-rama empieza en 1964, no en 1972.
- Se declara que las horas por obrero de China son un supuesto fijo, que la masa mundial suma horas de reloj y que en «Compartir la técnica» la técnica se mide en dinero.
- La tasa de plusvalor de 1972 en la portada era la de 1964 (2,00; la de 1972 es 1,90). La frase sobre su movimiento distingue los dos criterios: sólo sube con claridad con los salarios de los obreros de producción. Por ramas es la misma en 1994, 2004 y 2016.
- En la tabla de las series rehechas, las «variaciones» eran cocientes entre años; ahora son variaciones. La robustez por décadas dice qué años entran en cada promedio.
- Minutos netos por habitante, crecimiento de la masa en los 42 países, India con TiM, Hong Kong, oro y cocaína en Colombia, manufactura de China, edición de las tablas de la OCDE, tasa de suicidio (es bruta, no estandarizada) y unidades de los puntos en el recorrido del Globo.
- La agricultura y la pesca ceden valor aunque su composición no es baja; India y Grecia, con tasas de plusvalor altas, están entre los países de las huelgas generales. Los textos lo decían de otro modo.
- Las tablas por país dicen el nombre y no el código. Las remisiones de la Metodología llevan el nombre de la sección, porque los números no se ven en la página.
- Las horas por obrero de Indonesia caen en WIOD de una manera que sólo se explica por la fuente: se declara como límite.
- La portada, la Lectura y la Metodología dicen qué textos redactó Claude y que ningún investigador ajeno al proyecto ha revisado todavía los cálculos. Las «auditorías independientes» de versiones anteriores las hicieron otras sesiones del mismo modelo.
- Lectura («Qué sostiene la masa del plusvalor»): cuatro cifras venían de una versión anterior del cálculo. La tasa de plusvalor neta de 2025 es 1,52 (decía 1,50); la masa neta crece un 38 % desde 2000 (decía 37); desde 2015, la masa mundial crece en 134 mil millones de horas (decía 131) y la de África subsahariana, en 22 (decía 25).
- Globo: China e India reúnen más de cuatro de cada diez proletarios productivos (42 % en 2025), no «casi la mitad»; las economías sin población en la PWT son diez, no doce. En la tarjeta de Moseley, la caída (1966–1982) va antes que la recuperación.
- Versión inglesa: seis cifras del capítulo de EE.UU. decían «en 2025» o «en 1964» en español.

## v2.0.0 (diciembre de 2026)

Rediseño completo del sitio, pestañas Mapa y Globo nuevas y versión pedagógica. Incluye todo lo anotado abajo como v1.3.0, que no llegó a publicarse como versión aparte. Los textos anteriores del sitio no cambian, salvo los que se anotan abajo.

**Diseño**

- **Portada nueva**: la Tierra en vivo, encendida por el proletariado productivo, con cuatro puertas de entrada (Globo, Mapa, Lectura y Versión pedagógica), un contador del plustrabajo producido en el mundo desde que se abre la página y un índice de capítulos en que la cámara vuela al tema de cada uno.
- **Tres capítulos nuevos** (24 de diciembre):
  - **Cuaderno de la crisis**: dieciocho series trimestrales desde 1967 con las rúbricas de los *Krisenhefte* de Marx. El brillo dice cuán alto está cada trimestre en la historia de su propia serie; no hay índice compuesto. Trae las quiebras de quince países y recortes fechados con su fuente, que se agregan desde el CMS (`contenido/cuaderno.yml`). Se actualiza con la corrida mensual. El capítulo se abre con el cuaderno de 1857: la página de Marx, que se acerca detalle por detalle, y lo que escribió en esos meses.
  - **Un teléfono**: el trabajo que contiene un iPhone 16 Pro, unas 27 horas de la mina a la tienda, por pieza, país y rama, comparado con quién recibe su precio, y los cuidados que lo sostienen. Costos de TechInsights; origen del valor agregado, TiVA 2026 de la OCDE.
  - **El tiempo disponible que ya existe**: una semana de trabajo y seis palancas (compartir la técnica, dejar de trabajar para el dinero, disolver los ejércitos, repartir, cuidar y compartir los cuidados) que muestran cuántas horas bastarían con la técnica de hoy, con sus supuestos y límites.
- **Capítulos** en páginas propias, trece: Estados Unidos; Mundo; Valores y precios; Un teléfono; Aceleración y subsunción real; Inteligencia artificial; Contratendencias y rama criminal; Cuaderno de la crisis; Reproducción de la vida; Riqueza, guerra e imperialismo; China; Antagonismo y reacción; El tiempo disponible que ya existe. Las 29 secciones que ya existían conservan su texto; las direcciones antiguas (`index.html#guerra`) llevan al capítulo. El reparto está en `plantillas/capitulos.yml` y los nombres, en `contenido/capitulos.yml`.
- La Tierra detrás de los títulos (`site/tierra.js`) es la misma del Globo, con los mismos datos. En el teléfono, o donde no se puede dibujar en vivo, se ven fotografías de esas miradas (`herramientas/tierra/fotos.py`).
- **Gráficos**: líneas de luz con su nombre y su cifra al final, que muestran el año señalado con el cursor o con las flechas del teclado; el mismo color significa lo mismo en todos (EE.UU., China, India, plustrabajo, trabajo necesario, mujeres, hombres).
- **Pestañas a la vista** en todas las páginas, también en el Mapa y el Globo: Globo va primero y siempre a un clic; las que no caben quedan en «Secciones». Los nombres se editan en `contenido/capitulos.yml`.
- **Franjas que se deslizan** (`site/menu.js`): las escenas del Globo y las secciones de cada capítulo se toman con el mouse y se llevan de la primera a la última; también con la rueda (en el Globo) y con las flechas de los extremos.
- **El tablero del Globo, por temas**: las veinte escenas se agrupan en Trabajo, Circulación y extracción, Técnica, Naturaleza, Guerra y poder y Vida; pulsar el nombre del tema lleva a su primera escena. El teclado y la versión pedagógica siguen el mismo orden. Los nombres se editan en `contenido/globo.yml`.
- **El texto de cada capa del Globo, entero**: la leyenda pasa a un panel aparte que se puede plegar («Qué muestran los colores») y deja su lugar a la lectura; en el teléfono, el texto va en una hoja con fondo propio que se puede ocultar. Los rótulos se editan en `contenido/globo.yml` (interfaz). En pantallas bajas (portátiles, o el navegador con aumento) la columna de lectura baja hasta el tablero y el tiempo se corre a su derecha, bajo el globo; con el teléfono acostado, la lectura va a la izquierda y el globo a la derecha.
- **Mapa**: los hilos se dibujan con luz de alto rango, tienen fondo y se ven sobre la Tierra de noche. Los rótulos de las decisiones caben en su columna o van en dos alturas.
- El Globo y la Tierra de la portada cronometran la tarjeta gráfica y eligen la calidad que da un movimiento parejo.
- **Los capítulos, en la segunda pantalla de la portada**: los trece nombres se recorren mientras la Tierra vuela al tema de cada uno; el texto de presentación sigue íntegro a continuación. En el teléfono caben en una pantalla.
- **La Lectura, con figuras**: veintiún gráficos del sitio junto al párrafo que los interpreta, con su fuente y un enlace a la sección donde se explica el cálculo. Se colocan con una marca `[[figura clave]]`; títulos y pies se editan en `contenido/figuras.yml`.
- Las páginas de texto tienen cada una su propia apertura. Al imprimir, tinta sobre blanco.

**Revisión previa a la versión** (22 de diciembre)

- Los 288 cálculos de EE.UU. (desde 1948) y los 352 que dibuja el Mapa (con los 64 intra-rama, desde 1964) quedan explicados en la página principal, la Lectura y la Metodología.
- **Descargas**: los 111 archivos aparecen descritos y ordenados por tema; faltaban 40, casi todos de las capas nuevas.
- Kosovo entra en `antagonismo_paises.csv` con sus dos episodios fuertes («sin medición»). Se corrige la referencia de Chatham House sobre el oro y la guerra en Sudán (Soliman y Baldo, 2025).
- **Teléfono**: las tablas anchas avisan que se deslizan y dejan fija la primera columna; la lámina para imprimir ya no se desborda.
- Imagen para compartir, icono, dirección canónica y descripción en todas las páginas (`contenido/sitio.yml`, editable en Pages CMS). Los gráficos de contratendencias tienen nombre para los lectores de pantalla.

**Auditoría interna** (23 de diciembre)

Tres sesiones del mismo modelo que programó el sitio (no investigadores externos) volvieron a calcular o a cotejar lo publicado desde el 13 de diciembre. Se corrigió:

- **La jornada y el salario**: la parte de los sueldos y salarios en el ingreso británico iba del 68 % al 73 % porque era otra serie (sin alquileres y con un salario imputado a quienes trabajan por cuenta propia). Con la misma base que la de los obreros manuales, va del 53 % al 58 %.
- **Petróleo**: el de Bakú aparecía en Rusia hasta 1984. Ahora se reparte con la parte de Azerbaiyán en 1901 y 1921 y con la producción de cada república en 1940–1961 (`herramientas/clima/urss.py`).
- **Chimeneas**: el 54 % del CO₂ fósil sale de 15.608 instalaciones; las 17.227 incluían las de biomasa.
- **Nuevas formas de reacción**: la Alianza Nacional de Letonia está en el gobierno (son doce países, no once), y ocho partidos llevan los escaños de su última elección. El texto dice ahora dónde está el aumento del gasto militar.
- **Ferrocarril**: primera línea de vapor en China, Myanmar, Filipinas, Sri Lanka, Turquía, Georgia, Siria y Moldavia. El resultado (42 años) no cambia.
- **El Niño**: la lista del índice relativo incluye 1991–1992. **Los Bronces**: mediciones hasta el 20 de diciembre. **Rutas**: se declaran los pasos donde el cálculo falla y los supuestos.
- Precisiones de redacción, fuentes y bibliografía en «Aceleración», la rama criminal, la IA y el clima, en los dos idiomas.
- **Lectura y «Lecturas del debate»**: dieciséis precisiones de alcance y de cifras, aprobadas por el autor. La principal: entre 2004 y 2016 la tasa de ganancia cae en las 128 especificaciones que distinguen el trabajo productivo del improductivo (y en 254 de las 352), no en «todas las especificaciones». La masa mundial de plustrabajo crece un 45 % entre 2000 y 2025, o un 37 % neta de depreciación; el país que más aporta a ese aumento es India (34 %), no China (13 %).

**Últimas precisiones del autor** (24 de diciembre), en los dos idiomas

- **China e India**: la Lectura nombra también a India en la incorporación de trabajo vivo y en la contratendencia de la sobrepoblación relativa. En el capítulo de China, un pasaje nuevo sobre la planificación dentro de los marcos de una forma abstracta de riqueza.
- **Conclusión de la Lectura**: los hechos que hablarían en contra de la hipótesis del capitalismo limítrofe, en lugar de las condiciones en que resultaría equivocada.
- **Citas**: las dos obras del autor de 2026 se distinguen como 2026a (*Capital & Class*) y 2026b (*Revuelta, capital y praxis social*); *El Capital* I se cita en sus tres volúmenes; se añade la página del pasaje sobre la maquinaria y la familia obrera.
- **Los Bronces**: la fuente de los 241,6 millones de litros y su contraste con las mediciones del río. **Salud mental**: el cruce con las jornadas largas usa 152 países, no 172. **Granero**, **imperialismo** y **antagonismo**: qué falta para sumar cien, qué cifras no se suman entre sí y cuándo empezó el episodio de Irán.
- **Orden del sitio**: los capítulos siguen el recorrido de la Lectura y terminan en el antagonismo de clase; después del último viene la Lectura. Los billonarios y los monopolios pasan al capítulo «Riqueza, guerra e imperialismo». Las Descargas siguen el mismo orden, y las direcciones antiguas llevan a la sección en su nuevo capítulo.
- Las referencias internas nombran el capítulo donde está cada sección, y el índice lateral de la Lectura y la Metodología acompaña a la sección que se lee.
- El sitio nombra a Claude Opus 5.6, con el que se rediseñó por completo; las versiones 1.0 a 1.2 se programaron con Claude Opus 5.5.

**Globo: rutas marítimas, robots, competencia por la IA y metabolismo con la naturaleza** (23 de diciembre)

- **Rutas marítimas**: el tráfico real de los barcos comerciales (señales AIS, FMI y Banco Mundial), unos 10.000 barcos en rutas calculadas con el comercio de 2024, y el paso por 28 estrechos mes a mes desde 2019 (FMI PortWatch).
- **Robots**: robots industriales en uso y por cada 10.000 proletarios productivos, y puertos con terminales automatizadas.
- **IA**: inversión trimestral de las corporaciones de EE.UU. y de China, y valor de los laboratorios, Anthropic incluida; gráfico nuevo en el capítulo «Inteligencia artificial».
- **Metabolismo**: emisiones de CO₂ por país desde 1850, emisiones que cambian de país por el comercio, y el derrame de Los Bronces en el río Mapocho.
- Cuatro miradas más en «Metabolismo»: el lodo de Mariana día a día hasta el mar, con Brumadinho; 60 rupturas de relaves desde 1960, con un punto de luz por cada persona muerta o desaparecida; el bosque perdido por cambio permanente del uso del suelo, 2001–2024; y el agua dulce extraída sobre la disponible.
- El bosque perdido se ve ahora donde se perdió (causas a 1 km, repartidas según el bosque que había en 2000), y el estrés hídrico, cuenca por cuenca (Aqueduct 4.0).
- **Escena «Clima»**: el calentamiento desde 1850, año por año; El Niño de 2026, semana por semana; el hielo marino desde 1979 y el que pierden los glaciares; el petróleo extraído desde 1900, con el gas que se quema en los pozos; y las 15.608 centrales, acerías y cementeras de donde sale más de la mitad del CO₂ fósil. Siete descargas más.
- **Datos al día**: una tarea de GitHub (`clima-diario.yml`) busca todos los días lo último de El Niño, del hielo marino y de la temperatura y lo deja en la rama `datos-diarios`, que la escena «Clima» lee directamente. Si esa rama no responde, se usa la copia incluida en el sitio.
- **Mirada «Hoy»** en «Clima»: la temperatura del mar de los últimos siete días y el hielo marino del día, comparados con su promedio para la fecha. Se rehace sola cada día.
- **Escena «Aceleración»**: del ferrocarril a la IA generativa, qué técnica ha llegado a cada país año por año desde 1825, y cuántos años tarda cada una en dar la vuelta al mundo.
- Siete descargas nuevas. Todo en español e inglés, con versión pedagógica; cada mirada tiene su propio texto pedagógico.
- **Los Bronces y Río Doce, de cerca**: la superficie se ve a 500 metros por píxel (NASA, Blue Marble Next Generation).

**Capítulo nuevo: «Aceleración y subsunción real»** (23 de diciembre)

- Los estadios de la subsunción real como franjas que se superponen, sin fechas de corte, sobre seis series de 1750 a hoy: la llegada de cada técnica al mundo, el producto por hora, la jornada, la explotación, la industria mundial y el CO₂. Los nombres, los textos y los años de los estadios se editan en el CMS (`contenido/aceleracion.yml`).
- Cada estadio dice qué contratendencias lo sostienen (texto aprobado por Pablo Jiménez Cea).
- Cuánto tardan en duplicarse la técnica y el producto por hora en seis países; por qué cada duplicación rinde menos plustrabajo; la jornada y el salario en Gran Bretaña desde 1760; y la parte de la industria en el empleo de siete países. Cuatro descargas nuevas. El sitio pasa a tener diez capítulos.

**Lectura completa** (23 de diciembre)

- Tres secciones nuevas, «La reproducción de la vida», «Apropiación y violencia» y «China: la barrera repuesta en la escala más grande», y la conclusión, «Lo que el mapa permite decir». El antagonismo de clase queda justo antes de la conclusión.

**Billonarios y nuevas formas de reacción** (22 de diciembre, decisiones de Pablo Jiménez Cea)

- La fortuna de los billonarios resulta de la concentración y monopolización de las condiciones sociales de la producción y de enormes masas de plustrabajo ya realizado; en la forma de títulos anticipa además plusvalor futuro. Antes el sitio la reducía a esa anticipación. Dato nuevo: qué parte del precio de las acciones de las corporaciones no financieras de EE.UU. tiene detrás capital acumulado (`riqueza_patrimonio_acciones.csv`, Reserva Federal, 1948–2026).
- La categoría «autocracia» sale de la sección de la reacción y del Globo. El gráfico de regímenes políticos deja su lugar a los escaños de las redes de la nueva reacción en 36 países. Del índice de democracia liberal de V-Dem se conserva la medida, leída como avance o retroceso de las mediaciones liberales. Se retira `reaccion_regimenes_mundo.csv`.

**Lectura al día** (22 de diciembre)

- Las cifras pasan a la medición de diciembre: EE.UU., masa mundial, crecimiento de la masa neta desde 2018 (+3,1 %) y horas transferidas por el comercio según las tablas de la OCDE. Se actualizan las frases que daban por pendientes módulos ya hechos.
- La OIT retiró de sus series cuatro economías (Corea del Norte, Eritrea, Guinea Ecuatorial y República Centroafricana): las economías medidas son 177.

**Pestaña Mapa nueva** (`site/mapa.js`)

- Seis escenas: decisiones, trayectorias, relieve, quiebres, mundo, y categorías y series. Cada cálculo es un hilo que cambia de forma de una escena a otra.
- **Versión pedagógica**: ocho pasos en lenguaje llano, con una pista, una pregunta y un texto «Para ir más lejos», en español e inglés. Se abre con un botón desde todas las páginas.
- Textos en `contenido/mapa.yml`, grupo «escenas», editables en Pages CMS.
- La figura anterior, con su recorrido y sus descargas en PNG y SVG, queda en `lamina.html`.

**Pestaña Globo nueva**

- **Imagen nueva** (`site/globo-luz.js`): la Tierra se traza rayo a rayo con el relieve real, atmósfera con dispersión de la luz, sombras, estrellas del catálogo de Yale y resplandor en alto rango dinámico. La calidad se ajusta sola al equipo.
- **Superficie real**: imagen de satélite de la NASA (Blue Marble Next Generation), con su relieve y su fondo marino; los datos tiñen el terreno sin taparlo. Los países se levantan o se hunden según la magnitud que indica la leyenda.
- **Flujos**: corrientes de partículas de luz que salen de las localidades de un país, confluyen en un cauce y se abren sobre las del otro. Una partícula = 10 millones de horas, 100 millones de dólares, 1 millón de TIV o 100 mil millones de kilocalorías.
- **Guerra**: un fuego por celda y una columna de luz según las muertes. Marcas con trazo de carta.
- Un punto de luz = 10.000 obreros productivos (antes, 100.000); 10 millones de horas; 10.000 personas subalimentadas; 20.000 en pobreza extrema; una mujer asesinada.
- **Interfaz**: apertura, tablero con las quince cifras a la vez, línea de tiempo con una columna por año, rótulos con la cifra de cada país, flechas del teclado para pasar de escena.
- Corrección: la escena de la pobreza fallaba en 2019, año sin total mundial del Banco Mundial; ahora toma el último disponible.
- **Versión pedagógica del globo**: quince pasos, uno por escena, con texto llano, pista, pregunta y «Para ir más lejos», en español e inglés (`contenido/globo.yml`, «escenas» → «pedagogica»). El último paso pedagógico del Mapa continúa en el Globo.
- **Quince escenas**: proletariado, plustrabajo, transferencias, mina planetaria, guerra, armas, lucha de clases, granero y hambre, pobreza, IA, cocaína y oro, imperialismo, reacción, mujeres y salud mental. Cada punto y cada partícula es una cantidad fija.
- **La esfera se deforma** según el plustrabajo o los billonarios de cada país (cartograma por difusión; Gastner y Newman, 2004).
- **Lucha de clases** con reloj mensual, epicentros en movimiento y diecisiete fotografías libres de Wikimedia Commons, con autoría y licencia. Muestran el choque mismo (barricadas, fuego, gases, primera línea) y no las concentraciones pacíficas.
- Conserva lo del globo anterior: análisis por capa, fichas, 44 colores, diez flujos y diez marcas combinables («Mapa a medida»), recorrido de 21 pasos, español e inglés.
- **Todos los textos, editables en Pages CMS** (`contenido/globo.yml`, grupo «escenas»): títulos, cifras, textos breves, leyendas, botones, pies de foto y nombres de los episodios.
- Módulo nuevo `sismografo/globo_escenas.py`; texturas y cartogramas en `herramientas/globo/`. Se retiran globe.gl y topojson-client.

## v1.3.0 (13 de diciembre de 2026)

Antagonismo de clase, granero planetario y hambre, indigencia y vivienda, billonarios y monopolios, salud mental, explotación de las mujeres, imperialismo, nuevas formas de reacción y China.

- **Antagonismo de clase** (10 de diciembre de 2026): registro de los episodios fuertes de revuelta de 2018 a octubre de 2026 (Carnegie Global Protest Tracker y complementos verificados uno por uno: huelgas generales, epicentros, muertos por la represión), huelgas de la OIT (IRdata) y anotación de China (China Dissent Monitor); cruce con la tasa de plusvalor, las transferencias de valor, la renta de los recursos y la tasa de ganancia de la PWT (`sismografo/antagonismo.py`):
  - capa «Antagonismo de clase» en el globo, con colores por días de huelga y por episodios de clase, y paso 12 del recorrido;
  - sección 10f de la página principal, sección 08b de la Lectura y familia «antagonismo de clase» en el Mapa (con su paso del recorrido y su glosario);
  - descargas `antagonismo_episodios.csv`, `antagonismo_paises.csv`, `antagonismo_serie.csv`, `antagonismo_trayectorias.csv` y `antagonismo_huelgas_oit.csv`.
- **ACLED en la capa de antagonismo** (11 de diciembre de 2026): protestas y manifestaciones violentas por país y año desde 2018 (datos agregados de ACLED hasta el 28 nov. 2026), color «Protestas por millón de habitantes» y quince focos subnacionales por año en el globo, párrafo y nota en la sección 10f, tres series nuevas en el Mapa y el glosario, descarga `antagonismo_acled_paises_2018_2025.csv`. El repositorio guarda sólo agregados derivados (`datos_cache/acled/`, reconstruibles con `herramientas/acled.py`), porque los términos de ACLED no permiten republicar sus datos.
- **Globo con capas combinables** (11 de diciembre de 2026): los flujos son casillas y se pueden ver varios a la vez; las columnas se pueden apagar; botones «Mostrar todo» y «Limpiar».
- **El granero planetario y el hambre** (11 de diciembre de 2026): calorías vegetales producidas, suministradas y necesarias (FAOSTAT, 2010–2024), núcleos del granero, cadenas de los alimentos básicos en kilocalorías (matriz comercial de FAOSTAT), subalimentación e inseguridad alimentaria por país (FAO), hambre aguda y catástrofe (Global Report on Food Crises 2026). Capa «Hambre», flujo «granero planetario», tres colores nuevos y dos pasos del recorrido en el globo; sección 10g de la portada; descargas `granero_mundo.csv`, `granero_paises.csv`, `hambre_paises.csv`. ICIO: comercio bilateral de agricultura, pesca y alimentos en horas (`herramientas/icio.py`).
- **Hambre aguda, muertes por desnutrición, indigencia y vivienda** (11 de diciembre de 2026): CIF/IPC por país (HDX), muertes por desnutrición proteico-calórica y otras deficiencias nutricionales (IHME, GBD 2023; 160 países, mundo y superregiones), pobreza extrema y pobreza (Banco Mundial), personas sin hogar y sobrecarga del costo de la vivienda (OCDE) y precio de la vivienda frente al ingreso (OCDE). Globo: capa «Indigencia y vivienda», colores de hambre aguda, muertes por desnutrición, pobreza, sobrecarga y personas sin hogar, paso 13 del recorrido (15 en total); sección 10g ampliada.
- **Billonarios, monopolios y concentración de la riqueza** (11 de diciembre de 2026): World Inequality Database (concentración de la riqueza y del ingreso por país), Forbes y Fortune vía Wikipedia (billonarios 2000–2026, por país y diez mayores fortunas; 50 mayores corporaciones; diez mayores capitalizaciones 2000–2026), Banco Mundial (capitalización mundial); la fortuna de los billonarios en tiempo de trabajo, como título sobre plusvalor futuro. Capa «Billonarios y monopolios», tres colores y un paso del recorrido en el globo; sección 10h de la portada.
- **Salud mental y suicidio** (12 de diciembre de 2026): tasas de suicidio por país y sexo, 2000–2021 (OMS, vía Banco Mundial), proporción de ocupados con jornadas de 49 horas o más (OIT), muertes por jornadas de 55 horas o más (OMS/OIT, 2016) y cruce por terciles con la tasa de plusvalor y con las jornadas largas (`sismografo/salud_mental.py`). Marco: constitución social de la llamada enfermedad mental, sin causalidad país por país; el cruce es inverso y se muestra así. Capa «Salud mental y suicidio», cuatro colores y un paso del recorrido en el globo (17 en total); sección 10i de la portada. Falta la depresión y la ansiedad (IHME).
- **Explotación de las mujeres** (12 de diciembre de 2026): trabajo doméstico y de cuidados no pagado por sexo (ODS 5.4.1), víctimas de trata detectadas (UNODC, 16.2.2), homicidio de mujeres (UNODC, 16.1.1), violencia de pareja (OMS, 5.2.1), régimen legal de la prostitución por país (Wikimedia Commons), cifras de la OIT sobre explotación sexual forzada y cuidados, feminicidios (UNODC y ONU Mujeres, 2026) y cuentas de OnlyFans (`sismografo/mujeres.py`). Marco: tres lecturas de la relación entre patriarcado y capitalismo (Scholz, Federici, Fortunati); explotación sexual forzada y trata como capital criminal; industria sexual y pornografía como ramas que producen y se apropian de plusvalor; sin la carga moral que criminaliza a las trabajadoras sexuales. Capa, seis colores (uno categórico) y un paso del recorrido en el globo (18 en total); sección 10j de la portada.
- **Imperialismo y contienda geopolítica** (12 de diciembre de 2026): drenaje del Sur (ingreso primario neto y servicio de la deuda externa, también en horas), rivalidad EE.UU.–China (PIB PPA, manufactura, exportaciones, patentes, gasto militar), arsenales nucleares con sus medios de lanzamiento (SIPRI 2026), efectivos (IISS), bases en el extranjero, bloques (OTAN, BRICS, OCS), guerras en curso, programas de armamento y doce territorios donde el control conecta cadena de valor, mina planetaria y genocidio (`sismografo/imperialismo.py`). Cinco lecturas (Lenin y Luxemburgo, intercambio desigual, Harvey, Kurz, la tesis) y el debate sobre China. Capa, flujo «bases», cinco colores (uno categórico) y un paso del recorrido (19 en total); sección 10k de la portada. Añadidos el 13 de diciembre: sanciones recibidas por país en once listas de Estados y de la ONU (OpenSanctions, recuentos agregados; color «Sanciones recibidas» y sección del panel) y reservas mundiales por moneda (FMI, COFER, 1999–2026). Pendiente: votaciones en la ONU (Voeten et al.).
- **Nuevas formas de reacción** (12 de diciembre de 2026): partidos y gobiernos de las redes internacionales de la nueva reacción (Patriotas por Europa, ECR, ESN, Foro de Madrid, CPAC, Escudo de las Américas), con sus escaños y su posición en el gobierno; autocratización (V-Dem), refugiados por origen y asilo (ACNUR), muros fronterizos, muertes de migrantes (OIM) y deportaciones (ICE); oligarcas tecnológicos (Thiel, Karp/Palantir, Musk); cruces con el imperialismo (transferencias ICIO, gasto militar, guerras y refugiados) (`sismografo/reaccion.py`). Cuatro lecturas (Toscano y Seymour, Kurz y Scholz, Traverso, la tesis) y el debate sobre la categoría. Capa, flujos «redes» y «muros», seis colores (dos categóricos) y dos pasos del recorrido, uno conjunto con el imperialismo (21 en total); sección 10l de la portada. OnlyFans: lo que retienen las plataformas se clasifica como renta sobre ingresos ajenos (decisión de Pablo).
- **China: la modernización capitalista acelerada** (13 de diciembre de 2026): sección especial (10m de la portada) sobre las características de la modernización capitalista propia del «socialismo con características chinas»: proletarios productivos, masa de plustrabajo y tasa de plusvalor (estimación central), trabajadores migrantes, ingresos, jornadas y salarios (Oficina Nacional de Estadística), tasa de ganancia de la PWT frente a estimaciones publicadas (Li, Qi, Chuang, Lo), capital estatal y privado (PIIE), deuda por sector (FMI, Global Debt Database), crisis inmobiliaria, protesta por tipo (base descargable del China Dissent Monitor, sólo agregados), horas cedidas en el comercio (ICIO) y Franja y Ruta (Nedopil, 2026); tres lecturas (formación del proletariado, economía política de la rentabilidad, la tesis) (`sismografo/china.py`). Cuatro gráficos y una tabla; descargas `china_series.csv` y `china_protestas_cdm.csv`.
- Referencia completa de Marx (2025) y nota sobre la copia pública de la hoja de Carnegie en el repositorio.
- **Revisión de Pablo** (22 de diciembre de 2026): lecturas de imperialismo reescritas por él (la tesis, Lenin y Luxemburgo, Kurz), en español y en inglés; quinta huelga general de India (8 ene. 2020) en el registro; el precio de los medios de vida como detonante prima sobre el trabajo en la clasificación de los episodios (Ecuador 2019 y 2022, Francia 2022, Portugal 2023, Grecia 2025); medianas de la renta de los recursos; desigualdad mundial del ingreso en paridad de poder adquisitivo, con el contraste a tipos de mercado (WID, archivo del 18 dic. 2026); formulaciones matizadas en §10f, §10g y Lectura §08b.
- **Rama criminal con la productividad media mundial** (22 de diciembre de 2026, decisión de Pablo): el valor de las horas se expresa con μ̄; la productividad de los países productores queda como contraste (columnas `_nac`). No cambian las horas, el plustrabajo ni la tasa de plusvalor. La renta de la tierra usurpada aparece sólo en el contraste; el valor cedido sube a 174–545 mil millones de dólares. Criterios fijados: agencias que arriendan trabajadoras domésticas, trabajo forzado estatal, contrabando de migrantes, complejos de estafas y productores bajo control armado.
- **Publicación automática**: si otro push coincide con la actualización de los datos, se integra y se reintenta, y el sitio se publica igual. Si la API del Banco Mundial no responde, tras tres fallas se usan las copias guardadas (`sismografo/red.py`), en lugar de agotar el tiempo de la corrida.

## v1.2.0 (5 de diciembre de 2026)

- **181 economías** en la estimación central de la masa mundial de plustrabajo: medición agregada de África subsahariana, Asia central, Oriente Medio y del resto del mundo con la OIT, calibrada en las 35 economías de TiM; India con India KLEMS.
- **Rama criminal v3**: diamantes, tala (precios FAO por país) y pesca; renta de la tierra usurpada; capital constante restado; criterio A para la tasa de plusvalor baja; superexplotación documentada; serie 2016–2024 con la renta de las drogas por año; gráfico de la masa mundial con y sin la rama criminal; familia «rama criminal» en el Mapa.
- **B2** (trabajo productivo en EE.UU. por ocupaciones, OEWS).
- **Pestaña Globo**: representación planetaria del mapa cognitivo (globe.gl, three.js), 2000–2025, con recorrido guiado:
  - proletariado productivo situado en ciudades y, su parte agrícola, en localidades rurales (WIOD y OIT; GeoNames);
  - transferencias bilaterales de valor entre pares de economías (tablas ICIO de la OCDE 1995–2024, `icio_bilateral.csv.gz`);
  - la mina planetaria (Arboleda, 2020): comercio minero y de metales básicos por pares (ICIO), horas trabajadas en la minería, renta de los recursos naturales (Banco Mundial) y producción de 65 minerales por país (World Mining Data 2026);
  - apropiación por las corporaciones de la IA según la geografía de sus ingresos (10-K);
  - rutas de la cocaína y del oro ilegal;
  - violencia organizada georreferenciada (UCDP GED 26.1), transferencias de armas (registro de SIPRI 2000–2025) y Top 100 de SIPRI.
- **Sección «Guerra y armas»** de la página principal: gasto militar mundial y su equivalente en horas frente a la masa de plustrabajo, exportadores, Top 100, violencia organizada y la industria de armas en el campo de las contratendencias.
- Bibliografía, metodología y textos ES/EN actualizados; auditoría de otras tres sesiones del mismo modelo (5 de diciembre).

## v1.1.0 (3 de diciembre de 2026)

Véase el registro de Zenodo 10.5281/zenodo.24793748.
