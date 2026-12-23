# Licencia de los datos derivados

Los datos derivados (`resultados/`, `site/data/`, `site/descargas/`), los gráficos y los textos del sitio se publican bajo **Creative Commons Atribución 4.0 Internacional (CC BY 4.0)**: https://creativecommons.org/licenses/by/4.0/deed.es

Se pueden copiar, redistribuir y adaptar con cualquier fin, con la condición de citar la fuente:

> Jiménez Cea, P. I. (2026). *Mapa cognitivo del capital: multiverso de la tasa de ganancia*. https://github.com/necplusultra-blog/mapa-cognitivo-del-capital

Los datos originales pertenecen a sus fuentes (BEA, Reserva Federal, BLS, Penn World Table) y se rigen por sus propios términos. La Penn World Table se distribuye bajo CC BY 4.0 (Feenstra, Inklaar y Timmer, 2015, *American Economic Review* 105(10): 3150–3182).

La pestaña Globo usa, además, la población de las ciudades de GeoNames (https://www.geonames.org, CC BY 4.0; caché en `datos_cache/geonames_ciudades.csv`) y los polígonos de los países de Natural Earth (dominio público), en la versión de `world-atlas` (ISC; `herramientas/globo/paises-50m.json`). La superficie es la imagen *Blue Marble: Next Generation* de la NASA (dominio público, en la versión de three-globe); el relieve, de Shaded Relief (Tom Patterson, dominio público, en la versión de webgl-earth); las estrellas, del Yale Bright Star Catalogue (vía d3-celestial, BSD). Las fotografías de `site/globo/fotos/` proceden de Wikimedia Commons y conservan la licencia de sus autores (CC BY, CC BY-SA o dominio público): autoría, licencia y enlace de cada una en `datos_cache/globo_escenas/fotos.json` y en la tarjeta que la muestra; son copias reducidas a 840×560, algunas recortadas o con rostros difuminados. Las bibliotecas de `site/vendor/` conservan sus licencias junto a cada archivo (d3, three.js; world-atlas, en `herramientas/globo/`).

Las escenas de rutas marítimas, robots y metabolismo usan: *Global Shipping Traffic Density* (FMI y Banco Mundial, CC BY 4.0; reducida en `site/globo/mar*.webp`); PortWatch (FMI y Universidad de Oxford), bajo los términos especiales del FMI para datos estadísticos, con atribución al FMI como fuente; la red de rutas de Oak Ridge National Laboratory y Eurostat en la versión de `searoute` 1.7.1 (Apache-2.0); cifras de la International Federation of Robotics; y el *Global Carbon Budget* vía Our World in Data (CC BY 4.0). Las de relaves, bosques y agua usan la cronología de rupturas de relaves del WISE Uranium Project (con atribución; selección, coordenadas aproximadas y notas propias), *Tree Cover Loss by Dominant Driver* de Global Forest Watch y *Deforestation embedded in trade* de Singh et al. (2026), ambas vía Our World in Data (CC BY 4.0), AQUASTAT de la FAO vía Our World in Data, y los ríos de Natural Earth (dominio público).

El código del repositorio se rige por la licencia MIT (`LICENSE`).
