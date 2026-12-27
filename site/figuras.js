/* Figuras propias de la Lectura. Las demás las dibuja app.js con los mismos identificadores de los capítulos. Los lugares, en
   contenido/lectura/ ([[figura clave]]); los títulos y pies, en contenido/figuras.yml; el armado, en plantillas/figuras.yml.
   Mapa cognitivo del capital — Pablo Jiménez Cea. Licencia MIT. */
(function () {
  'use strict';
  const pct = (v) => d3.format('.1f')(v), miles = d3.format(',.0f'), D2 = {};
  function haz() {   // las 288 especificaciones que comienzan en 1948, cada una respecto de su promedio
    if (!D2.S) return; const { anios, eeuu } = D2.S, H = eeuu.filter((r) => r[0] != null).map((r) => { const q = d3.mean(r, (x) => x); return r.map((x) => (x == null ? null : x / q * 100)); });
    lineChart('c-f-haz', D2.B, [{ key: 'p50', label: 'Mediana' }], { haz: H.map((r) => r.map((v, i) => [anios[i], v])), ref: 100, height: 330, tipfmt: pct, aria: 'Los cálculos de la tasa de ganancia de EE.UU., una línea cada uno' });
  }
  function dibujar() {
    if (D2.B) lineChart('c-f-tasa', D2.B, [{ key: 'p50', label: 'Mediana' }], { bands: [['p10', 'p90']], ref: 100, height: 320, tipfmt: pct, cabos: [1948, 1982], aria: 'Tasa de ganancia de EE.UU., mediana de los cálculos' });
    if (D2.M) lineChart('c-f-masa', D2.M, [{ key: 'masa_ramas', label: 'Masa de plusvalor' }], { height: 320, cero: true, tipfmt: miles, cabos: [1948, 1982], aria: 'Masa de plusvalor de EE.UU. en poder de compra' });
    haz();
    if (D2.C) [['c-f-tijera', 'mundo'], ['c-f-tijera-sc', 'sin_china']].forEach(([id, k]) => { if (!document.getElementById(id)) return; legend('l' + id.slice(1), ['Capital fijo', 'Masa de plustrabajo']); lineChart(id, D2.C[k], [{ key: 'capital', label: 'Capital fijo' }, { key: 'masa', label: 'Masa de plustrabajo' }], { height: 300, ref: 100, ext: [d3.min(D2.C.mundo, (r) => r.capital), d3.max(D2.C.mundo, (r) => r.capital)], tipfmt: pct, aria: 'Capital fijo y masa de plustrabajo del mundo' }); });
    if (D2.P && document.getElementById('c-f-sobrep')) { legend('l-f-sobrep', ['Asalariados', 'Sobrepoblación relativa']); lineChart('c-f-sobrep', D2.P, [{ key: 'asalariados', label: 'Asalariados' }, { key: 'sobrepoblacion', label: 'Sobrepoblación relativa' }], { height: 320, tipfmt: miles, aria: 'Asalariados y sobrepoblación relativa del mundo' }); }
    if (D2.T) lineChart('c-f-obreros', D2.T.filter((r) => r.anio >= 1972), [{ key: 'obreros_productivos_mill', label: 'Obreros productivos' }], { height: 300, cero: true, tipfmt: pct, cabos: [1972], aria: 'Obreros productivos de EE.UU.' });
    if (D2.H) lineChart('c-f-obreros-m', D2.H.map((r) => ({ anio: r.anio, n: r['obreros_mill__educación y salud públicas fuera__con China'] })), [{ key: 'n', label: 'Obreros productivos' }], { height: 300, cero: true, tipfmt: miles, prov: 2015, cabos: [2000], aria: 'Asalariados productivos del mundo' });
    if (D2.G) lineChart('c-f-guerra', D2.G.filter((r) => r.gasto_pct_masa_bruta != null), [{ key: 'gasto_pct_masa_bruta', label: 'Gasto militar, en % de la masa de plustrabajo' }], { yfmt: (v) => d3.format('.1f')(v) + PCT, tipfmt: (v) => pct(v) + PCT, aria: 'Gasto militar en horas como parte de la masa de plustrabajo' });
  }
  Promise.all(['eeuu_bandas', 'eeuu_masa', 'mapa_series', 'eeuu_tiempo', 'mundo_horas', 'guerra', 'crisis', 'proletarizacion'].map((n) => get(n).catch(() => null))).then(([B, M, S, T, H, G, C, P]) => {
    Object.assign(D2, { B, M, S, T, H, G: G && G.mundo, C, P });
    [['.f-fin', T], ['.f-finm', H]].forEach(([c, r]) => { if (r) document.querySelectorAll(c).forEach((e) => { e.textContent = r[r.length - 1].anio; }); });
    dibujar();
  });
  let t, w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(dibujar, 150); });
})();
