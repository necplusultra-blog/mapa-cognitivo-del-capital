---
seccion: "09 Tasa mundial"
id: mundo
menu: Tasa mundial
---
## Mundo: tasa y masa de ganancia

{{m-wsrc}}
{: .nota }

La tasa de ganancia de la economía mundial, sumando 79 países con los datos de la Penn World Table. Durante casi medio siglo oscila entre el 7,6 y el 9,1 % (la neta): baja con la crisis de los años setenta, se recupera hasta 2005 y cae desde 2008 sin volver a recuperarse, en buena parte por el peso creciente de China, donde se acumuló una masa enorme de capital en poco tiempo. Sin China, la caída es menor, pero también existe: entre {{.cx-t-a}} y {{.cx-t-u}} la tasa neta baja en {{.cx-t-caen}} de los {{.cx-t-n}} países. EE.UU. es una de las excepciones: allí sube en {{.cx-z-us}} de los {{.cx-z-de}} cálculos. Cuánto cae el promedio mundial depende de la medida: un {{.cx-z-n}} la neta, un {{.cx-z-b}} la bruta y un {{.cx-z-i}} la interna de retorno.
{: .llano }

[[leyenda l-mundo]]
[[grafico c-mundo]]

Fuente: Penn World Table 11.0 (Feenstra, Inklaar y Timmer, 2015): participación salarial, PIB, capital, depreciación y tasa interna de retorno. Cálculo propio.
{: .fuente }

### Masa mundial de ganancia bruta

La masa total de ganancia del mundo, en dólares constantes. Mientras la tasa cae, la masa sigue creciendo: el mismo patrón de dos caras que en EE.UU.
{: .llano }

[[leyenda l-wmasa]]
[[grafico c-wmasa corto]]

Fuente: Penn World Table 11.0 (Feenstra, Inklaar y Timmer, 2015). Cálculo propio.
{: .fuente }

:::como ¿Cómo se calculan estos gráficos?
**Tasas** (Penn World Table 11.0, por país): bruta = (1 − labsh)·cgdpo / cn; neta = ((1 − labsh)·cgdpo − δ·cn) / cn; tasa interna de retorno real (irr) de la propia PWT. labsh es la participación del trabajo, cgdpo el PIB a PPA corrientes, cn el stock de capital a PPA corrientes y δ la tasa de depreciación. El promedio mundial pondera cada país por su stock de capital, en el panel de países con datos continuos desde 1960, con y sin China. Otras ponderaciones y paneles están en las descargas (mundo_especificaciones.csv).

**Masa:** Σ (1 − labsh)·rgdpna sobre el mismo panel, en billones de dólares de 2021 (rgdpna: PIB real de cuentas nacionales). La PWT mide la economía total: no distingue trabajo productivo e improductivo, así que esta masa es ganancia bruta en sentido amplio, no plusvalor. Para eso está la sección siguiente. **Capital y plustrabajo** (figura de la Lectura): Σ rnna, el capital fijo a precios constantes de 2021, y Σ horas de plustrabajo del cálculo central, en los mismos 164 países, con 2007 = 100. Para medir ese capital en trabajo se divide por el producto por ocupado: entre 2007 y 2023 crece un 37 % a precios constantes y un 65 % a PPA corrientes si se suma el mundo como un todo, y un 52 y un 86 % si se calcula país por país. Su capital incluye además viviendas y obras públicas (en EE.UU., el 61 % del capital fijo en 2023, según el BEA). Y en {{.cx-z-cte}} de los {{.cx-t-n}} países, China incluida, la participación del trabajo es un valor constante entre 1960 y 1990: en esas décadas la tasa sólo se mueve con el producto y el capital.
:::
