---
seccion: "08 EE.UU. en horas de trabajo"
id: tiempo
menu: EE.UU. en horas de trabajo
---
## Del dinero al tiempo de trabajo: EE.UU.

La masa de plusvalor es el producto de la tasa de plusvalor (pv/v, el grado de explotación) por el número de obreros productivamente explotados. Medida en dinero, la tasa de plusvalor de los obreros productivos expresa la proporción entre plustrabajo y trabajo necesario en su jornada laboral: de cada semana de trabajo, una fracción 1/(1+e) reproduce el valor de su fuerza de trabajo y una fracción e/(1+e) es plustrabajo.

Todo lo de esta sección se refiere **sólo a EE.UU.** y a los obreros de producción y no supervisores empleados por capital en las ramas productivas (sin Estado ni instituciones sin fines de lucro), desde 1964. La escala mundial en horas está en el capítulo [«Mundo»](#horas-mundo).

[[cifra t-n | Obreros productivos explotados en EE.UU., {{.t-fin}} (millones) | {{.t-ini}}: {{t-n0}}]]
[[cifra t-nec | Trabajo necesario en una jornada laboral de tiempo completo de {{t-sem}} h | {{.t-ini}}: {{t-nec0}}]]
[[cifra t-plus | Plustrabajo en esa jornada laboral | {{.t-ini}}: {{t-plus0}}]]
[[cifra t-masa | Masa anual de plustrabajo en EE.UU. (miles de millones de horas) | {{.t-ini}}: {{t-masa0}}]]

### EE.UU.: la semana del obrero productivo, dividida en trabajo necesario y plustrabajo (horas)

Una jornada laboral de tiempo completo de 40 horas de un obrero productivo de EE.UU., partida en dos según la tasa de plusvalor de cada año. Una línea son las horas en que produce el equivalente de su salario (trabajo necesario); la otra, las horas en que trabaja para el capital sin recibir nada a cambio (plustrabajo). El trabajo necesario baja de 13,8 a 9,6 horas desde 1972, a un ritmo desigual: se comprime con fuerza entre 2000 y 2007 y casi se detiene después. Que no pueda llegar a cero es una propiedad de la forma de la jornada laboral, no una explicación de esa pausa, que tiene causas históricas. La tercera línea es la semana media pagada de todos los obreros de producción, de tiempo completo y parcial: no es una jornada laboral, y baja sobre todo porque crecen ramas de jornadas laborales cortas, como la hostelería.
{: .llano }

Cada año, la jornada laboral de 40 horas se reparte según la tasa de plusvalor del mismo año: horas necesarias = 40 / (1 + e); plustrabajo = 40 × e / (1 + e). La semana media pagada viene de la encuesta de establecimientos del BLS (CES).
{: .nota }

El reparto depende de a quién se cuente como obrero productivo. Aquí se cuenta a los obreros de producción sin mando. Si se cuenta a todos los asalariados de las ramas productivas, el trabajo necesario pasa de {{.cx-j-r0}} a {{.cx-j-r1}} horas, y no de {{.cx-j-i0}} a {{.cx-j-i1}} ([los cuatro criterios](metodologia.html#objeciones)).
{: .llano }

[[leyenda l-sem]]
[[grafico c-sem]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED) (empleo, horas semanales y salario por hora de los obreros de producción y no supervisores). Cálculo propio.
{: .fuente }

### EE.UU.: masa anual de plustrabajo (miles de millones de horas)

Suma las horas de plustrabajo de todos los obreros productivos de EE.UU. en un año. Se multiplica por más de dos desde 1972, y casi todo ese crecimiento viene de que hay más obreros, no de que cada uno trabaje más horas para el capital. Las caídas coinciden con las recesiones, cuando se despide a millones.
{: .llano }

Horas trabajadas en el año por todos los obreros productivos de EE.UU. × e / (1 + e). Es la suma de las horas impagas, no un promedio.
{: .nota }

[[grafico c-hplus]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED) (empleo y horas semanales de los obreros de producción y no supervisores). Cálculo propio.
{: .fuente }

:::como+ ¿Cómo se obtienen estos datos?
1. **Obreros productivos (N).** Suma del empleo de los trabajadores de producción y no supervisores (BLS, encuesta CES, series 06) de los supersectores productivos: minería y explotación forestal, construcción, manufactura, transporte y almacenamiento, electricidad, gas y agua, información, servicios profesionales y empresariales, educación y salud privadas, ocio y hospitalidad, otros servicios. Quedan fuera el comercio, las finanzas, el gobierno, los supervisores y la agricultura (la CES no la cubre). De tres supersectores se resta la parte que no es capital productivo: de los servicios profesionales, los servicios jurídicos y contables (ramas de circulación); de la educación y la salud privadas, la parte empleada por instituciones sin fines de lucro (70 % de la educación, 43 % de la salud y 40 % de la asistencia social, según el BLS para 2022); de otros servicios, la parte sin fines de lucro de las organizaciones religiosas y civiles (60 %). Antes de 1990, sin detalle por industria, se usan las proporciones de 1990. Promedio anual, en millones.
2. **Horas (H).** Para cada supersector, empleo × horas semanales promedio pagadas (series 07; en manufactura, AWHMAN) × 52.
3. **Tasa de plusvalor (e).** S/V de la sección anterior, en su variante intra-rama: S es el plusvalor ampliado neto del sector empresarial y V la remuneración de esos mismos obreros (empleo × salario por hora × horas × 52, escalada para incluir prestaciones).
4. **Jornada laboral.** Para una jornada laboral de tiempo completo de 40 horas: trabajo necesario = 40 / (1 + e); plustrabajo = 40 × e / (1 + e). La semana media pagada es H / N / 52: mezcla tiempo completo y parcial, y son horas pagadas (incluye vacaciones pagadas, excluye horas extra no pagadas). Esto da el primer gráfico.
5. **Masa de plustrabajo.** H × e / (1 + e) = N × horas por obrero × e / (1 + e), en miles de millones de horas al año. Esto da el segundo gráfico.
6. **Descomposición.** Entre el primer y el último año, cada factor aporta ln(factor<sub>fin</sub>/factor<sub>inicio</sub>) / ln(masa<sub>fin</sub>/masa<sub>inicio</sub>); los tres aportes suman 100 %.

El supuesto clave de la lectura macromonetaria (Moseley, 2016) es que v es el salario efectivamente pagado, así que la proporción monetaria pv/v es también la proporción entre plustrabajo y trabajo necesario.
:::

### ¿De dónde viene el crecimiento de la masa de plustrabajo?

{{t-desc-intro}}

La tabla separa ese crecimiento en tres causas: más obreros, más o menos horas pagadas por obrero (que bajan sobre todo porque crecen el tiempo parcial y las ramas de jornadas laborales cortas, no porque se acorte la jornada laboral) y una proporción mayor de plustrabajo dentro de la jornada laboral. Contado desde 1972, como en la Lectura, los obreros aportan un 94 %, las horas pagadas un −13 % y la proporción de plustrabajo un 19 %.
{: .llano }

[[tabla t-desc: Factor | Se multiplica por | Aporte al crecimiento (en logaritmos)]]

### Expresión monetaria del tiempo de trabajo en EE.UU.

Cuántos dólares de valor nuevo representa, en promedio, una hora de trabajo productivo. Es el puente que permite leer las cifras en dinero como cifras en tiempo de trabajo. En dólares corrientes sube con la inflación; en dólares de 2017 sube mucho menos.
{: .llano }

Valor nuevo (v + pv) por hora de trabajo productivo: cuántos dólares representa una hora de trabajo social productivo. Es la relación que permite pasar del dinero al tiempo y del tiempo al dinero.
{: .nota }

[[leyenda l-melt]]
[[grafico c-melt]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED); deflactor del PIB (BEA). Cálculo propio.
{: .fuente }

:::como ¿Cómo se calcula este gráfico?
Expresión monetaria del tiempo de trabajo = (V + S) / H: el valor nuevo creado por los obreros productivos (intra-rama), en dólares, dividido por sus horas. La serie en dólares de 2017 divide por el deflactor del PIB.
:::
