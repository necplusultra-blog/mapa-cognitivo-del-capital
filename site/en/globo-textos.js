/* Generado por sismografo/paginas.py a partir de contenido/en/globo.yml: no editar aquí. */
window.GLOBO_TEXTOS = {
 "cabecera": {
  "titulo_pestana": "Globe — Cognitive Map of Capital",
  "descripcion": "Planetary representation of the project's data: where the productive proletariat is, how much surplus labour each economy yields and where value is transferred on the world market, in 181 economies, 2000 to 2025.",
  "saltar": "Skip to the panel",
  "antetitulo": "Interactive figure · Planetary representation",
  "titulo": "The world's surplus labour on the sphere",
  "bajada": "Productive proletariat, mass of surplus labour and value transfers in {n} economies, {desde}–{hasta}. Drag to turn the globe; hover over or click a country to read it in the panel."
 },
 "mandos": {
  "columnas": "Columns",
  "columnas_obreros": "Productive proletariat",
  "columnas_plus": "Mass of surplus labour",
  "columnas_plus_neto": "Net mass of surplus labour",
  "color": "Country colour",
  "color_e": "Rate of surplus value",
  "color_densidad": "Productive proletarians per 100 inhabitants",
  "color_minutos": "Daily minutes of surplus labour per inhabitant",
  "color_icio": "Value transfer (prices of production)",
  "color_ninguno": "No colour",
  "flujos": "Value flows",
  "flujos_icio": "Prices of production (ICIO)",
  "flujos_comercio": "Hours embodied in trade",
  "flujos_ninguno": "No flows",
  "criminal": "Criminal branch",
  "girar": "Rotate",
  "reproducir": "Play",
  "pausar": "Pause",
  "anio": "Year",
  "encuadre": "Reset view"
 },
 "panel": {
  "antetitulo_mundo": "the world in {anio}",
  "antetitulo_pais": "selected economy · {anio}",
  "obreros": "productive proletarians",
  "plus": "mass of surplus labour",
  "plus_neto": "net mass of surplus labour",
  "e": "rate of surplus value (in hours)",
  "minutos": "daily minutes of surplus labour per inhabitant",
  "densidad": "productive proletarians per 100 inhabitants",
  "parte": "share of the world mass",
  "transferencia_icio": "value transfer in prices of production",
  "transferencia_comercio": "hours transferred through trade",
  "millones": "M",
  "mil_millones_h": "bn h",
  "sin_dato": "no data",
  "medicion_ramas": "measured by industry",
  "medicion_ampliada": "measured by industry with the TiM tables (OECD)",
  "medicion_agregada": "aggregate measurement (ILO, calibrated on the TiM economies)",
  "cede": "cedes",
  "recibe": "receives",
  "volver_mundo": "Back to the world",
  "serie": "path 2000–2025",
  "mayores": "the ten largest masses of surplus labour",
  "leyenda": "key",
  "leyenda_columna": "column: {capa} of the cities in that cell (tallest, {max})",
  "leyenda_flujo": "arc: value transferred from the ceding country (red) to the receiving one (blue); the moving stroke shows the direction",
  "leyenda_criminal": "ring: producing country of a line of the criminal branch",
  "flujos_anio": "flows for {anio}, the latest year with data",
  "ayuda": "drag: rotate · wheel or pinch: zoom · click a country: pin it · Esc: back to the world",
  "nota_datos": "Data: {fecha}. Everything drawn comes from the data published on the site."
 },
 "criminal": {
  "titulo": "Criminal branch (2024, low – high scenario)",
  "parrafo": "The lines of the criminal branch are not part of the central estimate. Rings mark the producing countries declared by the sources of each line; forced labour and forced commercial sexual exploitation have no location in the sources and appear only in this list.",
  "sin_lugar": "no location in the sources",
  "total": "Criminal branch: {bajo}–{alto} % of the world mass; with forced labour in legal industries, {tbajo}–{talto} %."
 },
 "lectura": {
  "titulo": "How to read the globe",
  "parrafo": "Fredric Jameson called <strong>cognitive mapping</strong> the representation that enables a subject to situate themselves within a social totality that exceeds their experience. The globe places the site's results on the surface of the planet: the <strong>columns</strong> show where the productive proletariat is concentrated (or the mass of surplus labour it yields), the <strong>colour</strong> of each country a ratio (the rate of surplus value, the weight of the productive proletariat in the population, surplus labour per inhabitant or the value transfer) and the <strong>arcs</strong> the redistribution of value on the world market. What is shown is phenomenal appearance, not categorial demonstration."
 },
 "como": {
  "titulo": "How is it calculated?",
  "texto": "<strong>Economies and figures.</strong> The 181 economies and all their figures are those of the central estimate of the world mass of surplus labour («World mass in hours» on the home page and «World scale» in the methodology): productive proletarians, hours, rate of surplus value in hours and gross and net mass of surplus labour, 2000 to 2025. The globe makes no new value calculations.</p>\n<p><strong>Location within each country.</strong> Statistics give the number of productive proletarians in each country, not their place of work. To place them on the sphere, each country's total is shared out among its cities of more than 15,000 inhabitants (up to 120 per country) in proportion to their population, and the cities are grouped into hexagonal cells; the height of each column is the sum. This is an approximation: it concentrates rural wage labourers in the cities.</p>\n<p><strong>Per inhabitant.</strong> Population from the Penn World Table 11.0; 2024 and 2025 extend the average growth of 2018–2023. Twelve small economies without population in the PWT have no per-inhabitant figures. Daily minutes = mass of surplus labour ÷ population ÷ 365 × 60.</p>\n<p><strong>Flows.</strong> The sources give, for each economy, a net balance (hours ceded minus hours received), not flows between pairs of countries. The arcs share out the balance of each ceding economy among the receiving ones, in proportion to what each receives: value is redistributed through the world market as a whole. The 160 largest arcs are drawn. <strong>Prices of production (ICIO):</strong> hours each economy cedes or receives when its commodities sell at prices of production («Values and prices», OECD ICIO tables; 2000–2005 without 2003, and 2015–2024). <strong>Trade:</strong> hours embodied in exports minus those embodied in imports, valued at world average productivity («Countertendencies», foreign trade; 2005–2023). Outside those years the latest available year is shown.</p>\n<p><strong>Criminal branch.</strong> Low and high 2024 scenarios from «Narco-capital and the criminal branch»; producing countries are those declared by the sources of each line."
 },
 "fuentes": {
  "texto": "Sources: the project's central estimate (ILO, OECD, WIOD, TiM, PWT 11.0; see «World scale» in the methodology); OECD ICIO tables (2025, 2026); World Bank; criminal branch: see «Narco-capital and the criminal branch»; population: Penn World Table 11.0; cities: GeoNames (CC BY 4.0); polygons: Natural Earth (public domain) via world-atlas; globe: globe.gl and three.js (MIT)."
 }
};
