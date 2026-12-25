---
seccion: "05 Quiebres endógenos"
id: quiebres
menu: Quiebres endógenos
---
## Quiebres endógenos

Cuántas especificaciones detectan un quiebre de tendencia en cada año. Ningún corte se fija de antemano.

El detector es un procedimiento estadístico. Parte la serie de cada medición en tramos, traza en cada uno la recta que mejor la sigue y anota los años en que termina una y empieza otra. Cada barra cuenta en cuántas mediciones aparece un cambio de rumbo en ese año. Las barras altas dicen que muchas mediciones giran a la vez, lo que es esperable: todas salen de las mismas cuentas.
{: .llano }

[[grafico c-quiebres corto]]

Fuentes: BEA: cuentas nacionales (NIPA), PIB por industria y activos fijos; BLS: encuesta de establecimientos (CES, vía FRED). Detector de quiebres propio sobre las 288 especificaciones (Bai y Perron, 1998; 2003).
{: .fuente }

### ¿Quiebres o parecido entre un año y el siguiente?

La tasa de ganancia de un año se parece mucho a la del anterior. En series así, el detector encuentra quiebres aunque no los haya. Para saber cuánto pesa ese efecto, se lo aplicó a miles de series simuladas con el mismo parecido y sin ningún quiebre: halla {{.cx-sin}} por serie, casi los mismos que en las reales ({{.cx-obs}}). Por eso estos años describen la forma de las curvas, pero no prueban un cambio de época.
{: .llano }

[[tabla t-cx-sens: Configuración | Quiebres por especificación | En series simuladas sin ninguno | Años más frecuentes (n.º de especificaciones)]]

Fuentes: las mismas del gráfico anterior; simulación propia. La prueba completa está en la [metodología](metodologia.html#objeciones).
{: .fuente }

:::como ¿Cómo se calculan los quiebres?
A cada especificación se le ajustan tendencias lineales por tramos, con hasta 5 quiebres y un tramo mínimo de h años, por programación dinámica (como en Bai y Perron, 2003). El número de quiebres m se elige minimizando BIC = n·ln(SCR/n) + k·ln(n), con k = 3m + 2. El gráfico suma, año por año, cuántas especificaciones ponen un quiebre en ese año (configuración base: h = 8, BIC). La tabla repite el cálculo con h = 6 y h = 10, y con el criterio LWZ, más exigente.

Las series simuladas siguen y<sub>t</sub> = ρ·y<sub>t−1</sub> + error, con el ρ de cada especificación (mediana: {{.cx-persist}}), sin tendencia ni quiebres. El criterio BIC supone errores independientes de un año a otro; cuando no lo son, encuentra quiebres de más (Nunes, Newbold y Kuan, 1996).
:::
