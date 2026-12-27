---
seccion: "10f Antagonismo de clase"
id: antagonismo
menu: Antagonismo de clase
oculta: si
---
## Antagonismo de clase: revueltas y huelgas generales, 2018–2026

La reproducción del capital es también reproducción de la relación de capital y, con ella, del antagonismo de clase. Las series anteriores muestran la relación de capital como un movimiento de magnitudes: masa de plustrabajo, transferencias, apropiación. Esta sección registra los puntos del planeta donde esa reproducción encuentra dificultades que se expresan abiertamente en la lucha de clases. Entre {{.an-desde}} y {{.an-corte}} hubo {{.an-fuertes}} episodios fuertes de revuelta en {{.an-paises}} países. Cuentan como fuertes los que tuvieron al menos 100.000 personas en su punto más alto, duraron tres meses o más, fueron una huelga general nacional o sufrieron una represión con diez muertos o más. De esos episodios, {{.an-clase}} tuvieron un contenido de clase explícito: una huelga general, salarios, pensiones o legislación laboral, o el precio de los medios de subsistencia (combustible, transporte, pan, electricidad, impuestos al consumo). El gráfico los cuenta por año de inicio.
{: .llano }

[[cifra an-fuertes-c | episodios fuertes de revuelta, 2018–2026 | Carnegie y complementos verificados]]
[[cifra an-clase-c | con contenido de clase explícito | trabajo o subsistencia]]
[[cifra an-hg-c | huelgas generales nacionales | registro propio]]

[[leyenda l-antag]]
[[grafico c-antag]]

Fuentes: Carnegie Endowment for International Peace, Global Protest Tracker (hoja pública descargada el 10 de diciembre de 2026); huelgas generales, epicentros y muertos por la represión verificados uno por uno en fuentes de derechos humanos, sindicales y de prensa (lista completa en la descarga `antagonismo_episodios.csv`; la hoja de Carnegie tal como se descargó y los complementos con sus fuentes están en el repositorio, en `datos_cache/carnegie/` y `datos_cache/antagonismo/`). Cálculo propio.
{: .fuente }

Los países que tuvieron al menos un episodio de clase reúnen a {{.an-obreros}} millones de los {{.an-obreros-m}} millones de proletarios productivos del mundo en 2018, y el {{.an-masa}} de la masa mundial de plustrabajo. La cifra se debe sobre todo a India, donde las centrales sindicales convocaron cinco huelgas generales nacionales entre 2019 y 2025, con decenas de millones de huelguistas cada una. Los episodios se reparten en dos grupos, aunque ninguno es homogéneo. Las **luchas en el trabajo** (huelgas generales, salarios, pensiones) se concentran en economías con una tasa de plusvalor relativamente baja (mediana {{.an-e-trab}}): Francia, Argentina, Portugal, Italia, Bélgica, Brasil, Nigeria; India y Grecia, con tasas altas, son la excepción. Las **revueltas de subsistencia** estallan donde la tasa de plusvalor es mayor (mediana {{.an-e-sub}}) y la reproducción de la fuerza de trabajo depende de precios subsidiados o administrados: Sudán, Irán, Kazajistán, Sri Lanka, Líbano, Kenia, Angola; también en Pakistán y Haití, donde la tasa es más baja. En este segundo grupo, la renta de los recursos naturales pesa en promedio más ({{.an-renta-sub}} del PIB, frente a {{.an-renta-trab}}), pero el promedio se debe a unas pocas economías rentistas: las medianas son {{.an-renta-sub-med}} y {{.an-renta-trab-med}}.
{: .llano }

[[tabla t-antag: País | Episodios fuertes (de clase) | Huelgas generales | Muertos registrados | Tasa de plusvalor (2018) | Transferencia de valor (2018) | Tasa de ganancia PWT, 2013–2018]]

Fuentes: episodios, como arriba; tasa de plusvalor en horas y transferencia de valor en los precios de producción (tablas ICIO de la OCDE), estimación central del mapa; tasa de ganancia bruta de la Penn World Table 11.0, (1 − participación salarial) × PIB ÷ capital, en puntos porcentuales. La transferencia es positiva si la economía recibe valor y negativa si lo cede.
{: .fuente }

¿Precede a las revueltas una caída particular de la tasa de ganancia? El segundo gráfico sigue, en cada país, la tasa de ganancia de la PWT en los cinco años anteriores a cada episodio de clase (índice 100 cinco años antes) y la compara con la mediana de todos los países en los mismos años. En la mediana, la tasa de los países en revuelta cae un {{.an-tray}} en esos cinco años, y la de todos los países, un {{.an-tray-m}}: las revueltas no estallan donde la tasa cae más, sino sobre el fondo de una caída general. Lo que distingue a esos países en el registro no es, entonces, una caída particular de la tasa. Las diferencias que sí aparecen remiten al lugar de cada economía en la reproducción mundial y a la forma en que allí se reproduce la fuerza de trabajo; el gráfico las sugiere, no las demuestra como causas.
{: .llano }

[[leyenda l-antag-tray]]
[[grafico c-antag-tray]]

Fuentes: Penn World Table 11.0 (Feenstra, Inklaar y Timmer, 2015), hasta 2023; episodios, como arriba. Cálculo propio.
{: .fuente }

La base de Carnegie registra episodios; ACLED (Armed Conflict Location & Event Data) registra eventos: cada protesta y cada manifestación violenta que informa la prensa local, semana a semana y región por región. Entre 2018 y 2025 codificó {{.an-acled-total}} protestas y manifestaciones violentas, con {{.an-acled-muertes}} muertes por la fuerza ejercida contra los manifestantes o en los enfrentamientos. El {{.an-acled-parte}} de esos eventos ocurrió en los {{.an-acled-n}} países que tuvieron al menos un episodio fuerte de contenido de clase, donde vivía el {{.an-acled-pob}} de la población mundial en 2018. El antagonismo de clase no se agota en los episodios que estallan: es un murmullo constante, que en ciertos puntos se condensa. En el globo, los países pueden colorearse por el número de protestas por millón de habitantes, y unos rombos marcan las quince regiones con más eventos de cada año.
{: .llano }

Fuentes: ACLED, datos agregados por semana y región administrativa (descargados el 11 de diciembre de 2026, hasta la semana del 28 de noviembre); Raleigh, Kishi y Linke (2023). Los términos de ACLED no permiten republicar sus datos: el repositorio guarda sólo los totales anuales por país y los quince focos de cada año (`datos_cache/acled/`), y el programa `herramientas/acled.py` los reconstruye a partir de los archivos de ACLED, que cualquiera puede descargar con una cuenta gratuita. Cálculo propio.
{: .fuente }

:::como ¿Cómo se calcula?
**Episodios.** Se parte del *Global Protest Tracker* de Carnegie, que registra desde 2017 las protestas antigubernamentales más significativas del mundo (1.084 en la hoja descargada). Un episodio es fuerte si cumple al menos uno de los cuatro criterios de Pablo Jiménez Cea: pico de 100.000 personas o más, duración de tres meses o más, huelga general nacional, o represión con diez muertos o más. El tamaño y la duración se leen en la hoja (y en las marcas de Carnegie para protestas grandes y largas). Las huelgas generales que Carnegie no registra (India 2019, 2020 y 2022; Brasil 2019; Argentina 2024 y 2025; Nigeria 2024; Italia y Portugal 2025) y los muertos por la represión se añaden con su fuente, una por una.

**Contenido de clase explícito.** Huelga general, o un detonante en el trabajo (salarios, pensiones, legislación laboral, huelgas) o en la reproducción de la fuerza de trabajo (combustible, transporte, alimentos, electricidad, costo de la vida, subsidios, impuestos al consumo, austeridad), según el nombre y el detonante que registra Carnegie, no según quiénes participan. Las protestas de agricultores propietarios, las ecologistas y las de policías van aparte. Quedan fuera las movilizaciones abiertamente reaccionarias o progubernamentales ({{.an-excl}}).

**Epicentro.** El que fijan las fuentes del episodio; si no, la capital que registra Carnegie. En el globo se dibuja en esa ciudad.

**Límites.** Carnegie registra protestas contra gobiernos: las huelgas contra empleadores sólo aparecen en las series de la OIT (unas 40 economías con datos desde 2018) y en las huelgas generales añadidas. Toda base de protestas depende de lo que informa la prensa: donde la represión impide la protesta visible, la ausencia de revueltas no es ausencia de antagonismo. China casi no aparece en Carnegie ni en la OIT; el China Dissent Monitor (Freedom House) contó 5.343 protestas en 2025, un 44 % más que en 2024; en el último trimestre de 2025, más de la mitad las encabezaron obreros. **ACLED.** Se suman las protestas (pacíficas, con intervención policial o con fuerza excesiva) y las manifestaciones violentas; la «violencia de turba» queda fuera, porque no siempre es antagonismo de clase (incluye linchamientos y ataques comunales). La cobertura de ACLED crece con el tiempo: Asia, África, Oriente Medio y América Latina desde 2018; Europa y EE.UU. desde 2020; Canadá y Oceanía desde 2021; el último año está incompleto. Por eso la parte de los eventos en los países con episodios de clase está algo sesgada al alza en 2018 y 2019. Las cifras de muertos de ACLED y las del registro de episodios no siempre coinciden: para el episodio de Irán que empezó en diciembre de 2025, ACLED codifica unas 27.600 muertes en manifestaciones de 2026, y el registro usa la cifra de Carnegie (7.000). No se calcula un índice de «eslabones débiles»: el cruce se muestra para que se lea.
:::

En el globo, la capa «Antagonismo de clase» sitúa cada episodio en su epicentro, distingue los de contenido de clase y permite colorear los países por los días no trabajados por huelga (OIT) o por las protestas por millón de habitantes (ACLED). Así se ven juntos los flujos del valor, la mina planetaria, la guerra y la lucha de clases.
