// Pruebas de resistencia: llena las cifras ({{.cx-…}}) y las tablas (t-cx-…) de «Objeciones y pruebas» (metodología) y de los capítulos, con data/contrastes.json.
(() => {
  const EN = document.documentElement.lang.startsWith('en'), base = EN ? '../data/' : (/\/descargas\//.test(location.pathname) ? '../data/' : 'data/');
  if (document.querySelector('[data-af]')) fetch(base + 'afirmaciones.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : null).then((A) => {   // registro de afirmaciones: cifras de hoy y veredicto
    if (!A) return;
    document.querySelectorAll('[data-af]').forEach((d) => {
      const a = A[d.dataset.af], l = EN ? 'en' : 'es'; if (!a) return;
      d.querySelector('[data-que="valor"]').textContent = a.valor[l];
      if (a.segunda) { const s = d.querySelector('.af-s'); s.hidden = false; s.querySelector('[data-que]').textContent = a.segunda.valor[l]; }
      if (!a.ok) { d.classList.add('caida'); d.querySelector('.af-x').hidden = false; }
    });
    document.querySelectorAll('[data-estado]').forEach((e) => { e.textContent = '(' + document.querySelectorAll('summary .e-' + e.dataset.estado).length + ').'; });
  }).catch(() => {});
  if (!document.querySelector('[class^="cx-"],[id^="t-cx-"]')) return;
  const n = (v, d = 0) => v == null ? '—' : v.toLocaleString(EN ? 'en-GB' : 'es-CL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(v) >= 1000 });
  const p = (v, d = 0) => n(v, d) + (EN ? '%' : '\u00a0%'), s = (v, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + n(Math.abs(v), d), sp = (v, d) => s(v, d) + (EN ? '%' : '\u00a0%');
  const L = (es, en) => EN ? en : es, get = (f) => fetch(base + f, { cache: 'no-cache' }).then((r) => r.ok ? r.json() : null).catch(() => null);
  const tabla = (id, filas) => { const t = document.getElementById(id); if (!t) return; t.replaceChildren(...filas.map((f) => { const tr = document.createElement('tr'); f.forEach((x) => { const td = document.createElement('td'); td.textContent = x; tr.append(td); }); return tr; })); };
  Promise.all([get('contrastes.json'), get('eeuu_sensibilidad.json')]).then(([D, sens]) => {
    if (!D) return;
    const q = D.quiebres, b = q.control[1], j = D.jornada, w = D.mundial, m = D.masa, k = D.kurz, r = D.rotta, o = D.ponderada, h = D.hipotesis, v = D.nivel, x = D.explotacion, z = D.tamano, u = j.anios.length - 1, J = j.necesario;
    const ventana = (a, z) => v.ventanas.find((x) => x.desde === a && x.hasta === z) || {}, w04 = ventana(2004, 2016), w01 = ventana(2001, 2016), min = Math.min(...q.prueba.map((x) => x.probabilidad));
    const C = {
      obs: n(b.observados, 1), sin: n(b.sin_quiebres, 1), anio: q.anio, nanio: q.n_anio, nazar: q.n_anio_azar, azar: p(q.azar_igual_o_mas_pct), persist: n(q.persistencia_mediana, 2), pmin: p(100 * min),
      tres: p(D.dependencia.tres_pct), equiv: n(D.dependencia.equivalen, 1), rec: v.recuperan, de: v.de, 'corp-rec': v.corp_recuperan, 'corp-de': v.corp_de, 'am-rec': v.amplio_recuperan, 'am-de': v.amplio_de, fin: v.hasta, w04: w04.bajan, w01: w01.bajan, wde: w04.de,
      'j-a': j.anios[0], 'j-u': j.anios[u], 'j-i0': n(J.intra[0], 1), 'j-i1': n(J.intra[u], 1), 'j-r0': n(J.ramas[0], 1), 'j-r1': n(J.ramas[u], 1),
      't-a': w.desde, 't-u': w.hasta, 't-n': w.paises, 't-caen': w.caen, 't-ph': p(w.tercios[2].producto_hora), 't-kh': p(w.tercios[2].capital_hora), 't-0': p(w.inicio, 1), 't-1': p(w.fin, 1), 't-s0': p(w.sin_china_inicio, 1), 't-s1': p(w.sin_china_fin, 1), 't-chn': p(w.china_pct), 't-b0': p(w.china.bruta_2000, 1), 't-b1': p(w.china.bruta, 1), 't-n0': p(w.china.neta_2000, 1), 't-n1': p(w.china.neta, 1),
      'm-a': m.desde, 'm-u': m.hasta, 'm-aum': n(m.aumento), 'm-resto': p(m.resto_parte_pct), 'm-np': m.resto_paises, 'm-wiod': p(m.wiod_pct, 1), 'm-rama': p(m.e_por_rama_pct, 1),
      'o-a': o.desde, 'o-u': o.hasta, 'o-n': o.paises, 'o-h': p(o.horas_pct), 'o-p': p(o.ponderada_pct),
      'k-n': k.paises, 'k-a': k.desde, 'k-u': k.hasta, 'k-p0': p(k.parte[0]), 'k-p1': p(k.parte[1]), 'k-0': n(k.ciclo[0]), 'k-1': n(k.ciclo[1]), 'k-pct': p(k.ciclo_pct), 'k-m': p(k.marx_pct), 'k-g7': p(-k.g7_pct), 'k-us': p(-k.eeuu_pct), 'k-caen': k.caen, 'k-2': p(k.segunda_pct),
      'r-n': r.paises, 'r-o0': p(r.obreros_pct[0]), 'r-o1': p(r.obreros_pct[1]), 'r-c': n(r.corr_obreros, 2), 'r-e': n(r.corr_e, 2),
      'h-ap0': p(h.apropia && h.apropia[0]), 'h-ap1': p(h.apropia && h.apropia[2]), 'h-g': p(h.ganancia_pct), 'h-s': p(h.plusvalor_pct),
      ...(x && { 'x-us': n(x.eeuu[0], 2), 'x-in': n(x.eeuu_intra, 2), 'x-m': n(x.mundo[0], 2), 'x-c0': n((x.series.central || x.series.china_pwt)[0], 2), 'x-c1': n((x.series.central || x.series.china_pwt)[1], 2), 'x-s1': n((x.series.sin_corregir || x.series.publicada)[1], 2), 'x-cs': n((x.china_sin_corregir || x.china)[1], 2), 'x-d1': p(x.desgaste[1], 1), 'x-d2': p(x.desgaste[3], 1) }),
      ...(z && { 'z-us': z.eeuu_suben, 'z-de': z.eeuu_de, 'z-med': p(z.eeuu_mediana), 'z-cte': z.constantes_1990, 'z-n': p(-z.medidas.neta[2]), 'z-b': p(-z.medidas.bruta[2]), 'z-i': p(-z.medidas.interna[2]) }),
    };
    for (const [c, x] of Object.entries(C)) document.querySelectorAll('.cx-' + c).forEach((e) => { e.textContent = x; });
    const cfg = (x) => EN ? x.replace('(base)', '(baseline)') : x;
    tabla('t-cx-sens', q.control.map((x, i) => [cfg(x.configuracion), n(x.observados, 1), n(x.sin_quiebres, 1), sens && sens[i] ? sens[i].anios_mas_frecuentes : '']));
    const med = { 'Mediana de los 288 cálculos': 'Median of the 288 calculations', 'Duménil y Lévy': 'Duménil and Lévy', 'Shaikh y Tonak': 'Shaikh and Tonak', 'Roberts y Carchedi': 'Roberts and Carchedi', 'Todo productivo': 'All labour productive' };
    tabla('t-cx-prueba', q.prueba.map((x) => [EN ? med[x.medida] || x.medida : x.medida, n(x.persistencia, 2), p(100 * x.probabilidad)]));
    const oc = j.ocupaciones, cr = [['todo', L('Todo el trabajo de las empresas', 'All business labour')], ['ramas', L('Por ramas: todos los asalariados de las ramas productivas', 'By industry: all employees of productive industries')], ['ocupaciones', L('Por ocupaciones: sin mando, ventas ni administración', 'By occupation: without supervision, sales or administration')], ['intra', L('Intra-rama: obreros de producción (el que usa el mapa)', 'Within industries: production workers (the one the map uses)')]];
    tabla('t-cx-jornada', cr.filter(([c]) => J[c]).map(([c, t]) => [t, ...J[c].map((x, i) => x == null ? (c === 'ocupaciones' && oc && i === 2 ? `${n(oc.inicio, 1)} (${oc.desde})` : '—') : n(x, 1))]));
    tabla('t-cx-tasa', [L('El tercio que menos acumula', 'The third that accumulates least'), L('El tercio intermedio', 'The middle third'), L('El tercio que más acumula', 'The third that accumulates most')].map((t, i) => [t, w.tercios[i].paises, w.tercios[i].caen, s(w.tercios[i].mediana, 1), sp(w.tercios[i].producto_hora), sp(w.tercios[i].capital_hora)]));
    tabla('t-cx-kurz', [[L('Criterio de Marx: trabajo que un capital explota', 'Marx’s criterion: labour exploited by a capital'), n(k.marx[0]), n(k.marx[1]), sp(k.marx_pct)], [L('Criterio de Kurz: trabajo cuyo producto vuelve a la acumulación', 'Kurz’s criterion: labour whose product returns to accumulation'), n(k.ciclo[0]), n(k.ciclo[1]), sp(k.ciclo_pct)]]);
    tabla('t-cx-rotta', [[L('Obreros productivos, 2000–2014', 'Productive workers, 2000–2014'), sp(r.obreros_pct[0]), sp(r.obreros_pct[1])], [L('Tasa de plusvalor en 2000, 2007 y 2014', 'Rate of surplus value in 2000, 2007 and 2014'), r.e_mapa.map((x) => n(x, 2)).join(' · '), r.e_rk.map((x) => n(x, 2)).join(' · ')]]);
    if (z) tabla('t-cx-tamano', [['neta', L('Neta de depreciación (la que cita la Lectura)', 'Net of depreciation (the one quoted in the Reading)')], ['bruta', L('Bruta', 'Gross')], ['interna', L('Interna de retorno, calculada por la propia base', 'Internal rate of return, calculated by the database itself')]].map(([c, t]) => [t, p(z.medidas[c][0], 1), p(z.medidas[c][1], 1), sp(z.medidas[c][2])]));
    if (x && x.series.central) tabla('t-cx-expl', [['central', L('Bruta, cálculo central (China corregida con la Penn World Table)', 'Gross, central calculation (China corrected with the Penn World Table)')], ['china_oit', L('Bruta, China corregida con la OIT', 'Gross, China corrected with the ILO')], ['sin_corregir', L('Bruta, China sin corregir', 'Gross, China uncorrected')], ['sin_china', L('Bruta, sin China', 'Gross, without China')], ['neta', L('Neta de depreciación, cálculo central', 'Net of depreciation, central calculation')], ['neta_sin_corregir', L('Neta, China sin corregir', 'Net, China uncorrected')], ['neta_desgaste_2007', L('Neta, con el desgaste del capital fijo de 2007', 'Net, with the wear and tear of fixed capital of 2007')]].map(([c, t]) => [t, ...x.series[c].map((v) => n(v, 2))]));
    tabla('t-cx-hip', [
      [L('La tasa mundial vuelve a su nivel anterior a 2008 y el número de obreros productivos deja de crecer', 'The world rate returns to its pre-2008 level and the number of productive workers stops growing'), L(`Tasa: ${p(h.tasa_antes, 1)} en 2007 y ${p(h.tasa, 1)} en ${h.tasa_anio}. Obreros: ${n(h.obreros_antes)} millones en ${h.desde} y ${n(h.obreros)} en ${h.hasta}`, `Rate: ${p(h.tasa_antes, 1)} in 2007 and ${p(h.tasa, 1)} in ${h.tasa_anio}. Workers: ${n(h.obreros_antes)} million in ${h.desde} and ${n(h.obreros)} in ${h.hasta}`)],
      [L('La ganancia apropiada crece menos que el plusvalor producido', 'Appropriated profit grows less than the surplus value produced'), h.apropia ? L(`EE.UU., ${h.apropia_anios[1]}–${h.apropia_anios[2]}: la ganancia de las corporaciones, ${sp(h.ganancia_pct)}; el plusvalor, ${sp(h.plusvalor_pct)}`, `US, ${h.apropia_anios[1]}–${h.apropia_anios[2]}: corporate profit, ${sp(h.ganancia_pct)}; surplus value, ${sp(h.plusvalor_pct)}`) : '—'],
      [L('La tasa de plusvalor mundial sube mientras bajan las jornadas laborales largas', 'The world rate of surplus value rises while long working weeks decline'), L(`Tasa de plusvalor: ${n(h.e_antes, 2)} en ${h.desde} y ${n(h.e, 2)} en ${h.hasta}. Las jornadas laborales de 49 horas o más bajan en ${h.largas_bajan} de ${h.largas_paises} países`, `Rate of surplus value: ${n(h.e_antes, 2)} in ${h.desde} and ${n(h.e, 2)} in ${h.hasta}. Weeks of 49 hours or more decline in ${h.largas_bajan} of ${h.largas_paises} countries`)]]);
  });
})();
