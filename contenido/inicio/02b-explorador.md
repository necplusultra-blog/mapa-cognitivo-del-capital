---
seccion: "02b Explorador de cálculos"
id: explorador
menu: Explorador de cálculos
---
## Explorador: un cálculo a la vez

Elija una opción en cada bifurcación y el gráfico dibuja la tasa de ganancia que resulta de esa combinación de decisiones, sobre el abanico de todos los cálculos.

El abanico de arriba resume cientos de mediciones; aquí se puede mirar cada una por separado. Cada menú es una decisión teórica: qué sector se mide, qué se cuenta como ganancia o como plusvalor, cómo se valora el capital, si se incluye la propiedad intelectual, etc. Al cambiar una opción, el explorador busca el cálculo publicado que la usa y que conserva el mayor número posible de las demás decisiones; si una decisión no tiene sentido para esa familia de cálculos (por ejemplo, el criterio de trabajo productivo en las series corporativas), su menú queda en «no aplica». La línea de color es el cálculo elegido; las líneas punteadas, los años en que ese cálculo muestra un quiebre de tendencia. Debajo se informan su nivel en tres años y su identificador. Lo que interesa comparar es la forma de la curva con la del abanico: dónde la decisión teórica cambia el movimiento y dónde sólo cambia el nivel. La misma información está en el [mapa](mapa.html) (al pulsar una hoja o una bifurcación) y, completa, en la [tabla de los cálculos](descargas/eeuu_tabla_especificaciones.csv).
{: .llano }

[[explorador]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED); Reserva Federal: utilización de capacidad (G.17) y existencias (Z.1, vía FRED). Cálculo propio de 288 cálculos principales (1948–) y 64 de la familia intra-rama (1964–).
{: .fuente }

:::como ¿Cómo se calcula este gráfico?
Cada cálculo es la tasa anual r = numerador / denominador definida por sus decisiones (véase la [metodología](metodologia.html#multiverso)). La serie elegida se divide por su propio promedio del periodo y se multiplica por 100, igual que en el abanico; los cálculos intra-rama comienzan en 1964 y su promedio se toma desde ese año. El abanico de fondo (percentiles 10–90 y 25–75 y mediana) es el de los 288 cálculos principales. Los quiebres son los que el procedimiento de Bai y Perron detecta en ese cálculo (véase la metodología). Los niveles se dan en porcentaje, sin normalizar.

La tabla descargable tiene una fila por cálculo, con sus decisiones en palabras, la tasa (%) en 1948, 1982 y el último año, y los años de quiebre. Este modo de exponer todas las combinaciones razonables de decisiones, en lugar de una sola estimación, es lo que Steegen, Tuerlinckx, Gelman y Vanpaemel (2016) llaman *multiverse analysis*.
:::
