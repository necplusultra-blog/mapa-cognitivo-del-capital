---
seccion: "08b Fuerzas productivas y tiempo disponible"
id: fuerzas
menu: Fuerzas productivas y tiempo disponible
oculta: si
---
## Fuerzas productivas y tiempo disponible

El mapa cognitivo registra también algo que las cifras de la ganancia esconden: el estado de las fuerzas productivas que el capital desarrolla. Cada aumento de la productividad del trabajo reduce el tiempo necesario para reproducir a quienes producen. Bajo la relación de capital, ese tiempo liberado no se convierte en tiempo libre, sino en plustrabajo. Lo que esta sección muestra no es la jornada laboral de una sociedad futura, sino la posibilidad que el propio capital crea y, en el mismo movimiento, convierte en trabajo para él.
{: .llano }

[[cifra fz-niv | Horas por semana que bastarían en {{.fz-fin}} para reproducir el salario real de {{.fz-ini}} (EE.UU.) | trabajo necesario efectivo: {{fz-nec}}]]
[[cifra fz-lib | Horas semanales liberadas desde {{.fz-ini}} en una jornada laboral de 40 h | a plustrabajo: {{fz-plus-pct}} · a más consumo: {{fz-cons-pct}}]]
[[cifra fz-jor | Reducción de la jornada laboral normal desde {{.fz-ini}} | la jornada laboral legal de 40 h rige en EE.UU. desde 1940]]
[[cifra fz-jtc | Semana habitual de los asalariados a tiempo completo, {{.fz-fin}} (EE.UU.) | {{fz-jtc-a0}}: {{fz-jtc0}}; plustrabajo en esa semana: {{fz-jtc-plus0}} → {{fz-jtc-plus}}]]
[[cifra fz-wmin | Minutos diarios de trabajo productivo por habitante, {{.fz-wfin}} (países medidos) | de ellos, para reproducir a los obreros: {{fz-wnec}}]]

### EE.UU.: el tiempo que libera la fuerza productiva y en qué se convierte (horas por semana)

Tres líneas sobre la misma jornada laboral de 40 horas de un obrero productivo de EE.UU. La primera es el trabajo necesario efectivo: las horas en que produce el equivalente de su salario. La segunda es el tiempo que bastaría, con la productividad de cada año, para producir el salario real que ese obrero ganaba en 1972: baja mucho más rápido, porque la productividad crece más que el salario. La tercera es el plustrabajo. La distancia entre la primera y la segunda es lo que el desarrollo de la fuerza productiva devolvió a los obreros como consumo; todo lo demás quedó como trabajo para el capital. La jornada laboral normal no se acortó ni una hora.
{: .llano }

Una línea adicional valúa el salario de 1972 con los precios de lo que los obreros consumen (el índice de precios del gasto de consumo personal, PCE) en lugar de los precios de todo el producto. Con esa medida harían falta {{fz-niv-pce}} por semana para el nivel de vida de 1972, y el tiempo liberado se reparte así: {{fz-plus-pce-pct}} a plustrabajo y {{fz-cons-pce-pct}} a más consumo. La semana real de quienes trabajan a tiempo completo, por su parte, no es de 40 horas: según la encuesta de población de EE.UU., la semana habitual de los asalariados a tiempo completo es de {{fz-jtc-b}} en {{.fz-fin}} ({{fz-jtc0-b}} en {{fz-jtc-a0-b}}). Con esa semana, el plustrabajo semanal pasa de {{fz-jtc-plus0-b}} a {{fz-jtc-plus-b}}.
{: .llano }

[[leyenda l-fz]]
[[grafico c-fz]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED); deflactores del PIB y del gasto de consumo personal (BEA); horas habituales de tiempo completo (OCDE, a partir de la Current Population Survey). Cálculo propio.
{: .fuente }

[[tabla t-fz: Destino del tiempo liberado desde el primer año (jornada laboral de 40 h) | Horas por semana | Parte del tiempo liberado]]

### Mundo: minutos diarios de trabajo productivo por habitante

En las economías del mapa ({{fz-wpct}} de la población mundial), toda la producción de plusvalor descansa en poco más de una hora diaria de trabajo productivo por habitante, y ese tiempo crece porque el capital incorpora a más población al trabajo productivo. La mayor parte de ese tiempo es plustrabajo (con la tasa bruta y también con la neta de depreciación); una porción menor reproduce a los propios obreros productivos. La cifra no dice cuánto trabajaría cada persona en otra sociedad: no cuenta el trabajo improductivo para el capital que toda sociedad necesita (cuidados, salud y educación públicas, administración), ni el trabajo doméstico, ni el campesino. Sí muestra cuán estrecha es la base de trabajo vivo sobre la que el capital produce hoy la riqueza material. Una línea agrega una parte de ese trabajo improductivo para el capital pero socialmente necesario, el de los asalariados de la educación y la salud públicas y sin fines de lucro ({{fz-wpub}} diarios por habitante): con él, el total llega a {{fz-wsoc}}.
{: .llano }

[[leyenda l-fzw]]
[[grafico c-fzw]]

Fuentes: WIOD, Cuentas Socioeconómicas 2016 y tablas insumo-producto nacionales (2000–2014); OCDE: cuentas nacionales por rama (tablas 6 y 7) y TiM 2025 (China, Indonesia, Rusia y las 35 economías fuera de WIOD); ONU: cuentas nacionales, tabla 2.6 (Brasil e India); OIT (ILOSTAT): asalariados, ocupación, horas y participación del trabajo; Penn World Table 11.0: depreciación y horas; población: Penn World Table 11.0. Cálculo propio.
{: .fuente }

:::como ¿Cómo se calculan estos datos?
**EE.UU.** (obreros de producción y no supervisores de las ramas productivas, variante intra-rama, desde 1972), para una jornada laboral de tiempo completo de 40 horas:

1. **Trabajo necesario efectivo** = 40 / (1 + e), con la tasa de plusvalor e de cada año (sección «EE.UU. en horas de trabajo»).
2. **Tiempo necesario al nivel de vida del primer año** = 40 × w̃<sub>1972</sub> / μ̃<sub>t</sub>. w̃ es la remuneración real por hora de los obreros productivos (V / H); μ̃ es el valor nuevo real por hora de trabajo productivo ((V + S) / H), la expresión monetaria real del tiempo de trabajo. Ambas se deflactan con el deflactor del PIB, de modo que la razón no depende del deflactor elegido salvo por la diferencia entre los precios del consumo obrero y los del producto.
2b. **Con los precios del consumo (v2).** Tiempo al nivel de vida del primer año = 40 × w<sub>1972</sub> × (PCE<sub>t</sub> / PCE<sub>1972</sub>) / μ<sub>t</sub>, en dólares corrientes: horas que hoy bastarían para producir el valor de la canasta que compraba el salario del primer año (PCE: índice de precios del gasto de consumo personal, NIPA 1.1.4). El reparto del tiempo liberado se recalcula con esta medida.
2c. **Jornada laboral efectiva de tiempo completo (v2).** Horas habituales semanales de los asalariados a tiempo completo en su empleo principal (OCDE, a partir de la encuesta de población, CPS), desde 1979; antes se mantiene el valor de 1979. Trabajo necesario = jornada laboral / (1 + e); plustrabajo = jornada laboral − necesario. Son horas habituales, no horas efectivamente trabajadas en una semana dada.
3. **Destino del tiempo liberado.** Lo que la productividad liberó respecto del primer año es la diferencia entre el trabajo necesario de ese año y el tiempo que bastaría hoy para su mismo nivel de vida. Se reparte, exactamente, en: más consumo obrero (trabajo necesario efectivo − tiempo al nivel del primer año), más plustrabajo (plustrabajo de hoy − plustrabajo del primer año) y reducción de la jornada laboral de referencia (cero por construcción, porque la jornada laboral normal de 40 horas no cambió).

**Mundo** (economías del mapa, variante central): horas anuales de trabajo productivo, de plustrabajo bruto y de trabajo necesario (horas productivas − plustrabajo), divididas por la población de esos mismos países (Penn World Table; después de su último año, crecimiento medio de los tres años anteriores) y por 365 días, en minutos. El plustrabajo es el bruto: la depreciación cuenta como parte del valor nuevo del trabajo vivo, a diferencia de la sección de EE.UU., donde e es neta. Con la e neta, el trabajo necesario sería de unos 24 minutos diarios en vez de 19, y el plustrabajo de unos 36 en vez de 41. Variante: se suman las horas de los asalariados de la educación y la salud públicas y sin fines de lucro (la diferencia entre la variante con educación y salud productivas y la central). No se suman el comercio, las finanzas ni la publicidad, que son costos de la circulación propios de la forma mercancía, ni el trabajo doméstico y de cuidados no pagado, que las cuentas no registran.

Estas cifras no son una estimación de la jornada laboral de una sociedad emancipada: en ella el trabajo necesario incluiría los fondos de reposición y ampliación de la producción y los servicios comunes, y se determinaría por las necesidades de los productores asociados, no por el salario. Son una medida de cuánto tiempo libera el desarrollo de la fuerza productiva bajo el capital y de en qué se convierte ese tiempo.
:::
