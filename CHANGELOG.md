# Cambios

## Sin publicar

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
- Referencia completa de Marx (2025) y nota sobre la copia pública de la hoja de Carnegie en el repositorio.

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
- Bibliografía, metodología y textos ES/EN actualizados; auditoría independiente de tres agentes (5 de diciembre).

## v1.1.0 (3 de diciembre de 2026)

Véase el registro de Zenodo 10.5281/zenodo.24793748.
