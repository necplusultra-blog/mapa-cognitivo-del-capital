// Capítulo «La ley general de la acumulación capitalista»: cuántos asalariados acompañan a cada aumento del capital, y los dos polos.
// Datos: data/ley.json (sismografo/ley.py). Textos: contenido/ley.yml, en #textos-ley. Usa d3, legend y lineChart de app.js.
(() => {
  const nodo = document.getElementById('textos-ley'); if (!nodo) return;
  const T = JSON.parse(nodo.textContent), R = T.rotulos, ES = !(document.documentElement.lang || 'es').startsWith('en'), PC = ES ? '\u00a0%' : '%', C = { capital: '#ff8f5e', asalariados: '#86b3e8' };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, pon = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m), F = [0, 1].map(n => d3.format(',.' + n + 'f'));
  const poner = (i, v) => document.querySelectorAll('#' + i + ',.' + i).forEach(e => e.textContent = v), todo = (J, k) => J.periodos[k].find(p => p.desde === 2000 && p.hasta === J.fin);

  // ---------- el mundo y siete países, con la misma escala logarítmica
  function demanda(J) {
    const caja = document.getElementById('c-ley-demanda'); if (!caja) return; caja.replaceChildren(); caja.classList.add('ley'); caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', R.voz);
    const ley = el('div', 'legend'); ['capital', 'asalariados'].forEach(k => { const s = el('span'), i = el('i', 'sw'); i.style.background = C[k]; s.append(i, R[k]); ley.append(s); }); ley.append(el('span', 'que', R.cifra)); caja.append(ley);
    const K = ['mundo', ...Object.keys(T.paises).filter(k => k !== 'mundo' && J.series[k]).sort((a, b) => todo(J, a).por10 - todo(J, b).por10)], red = el('div', 'red'); caja.append(red);
    const tope = d3.max(K, k => d3.max(J.series[k], p => p[1])) * 1.06, P = [];
    K.forEach(k => {
      const p = todo(J, k), fig = el('section', k === 'mundo' ? 'mundo' : null), h = el('h4', null, T.paises[k]), b = el('p', 'cifra', (p.por10 > 0 ? '+' : '') + F[1](p.por10) + PC), d = el('p', 'detalle', pon(R.detalle, { k: F[0](p.k) + PC, a: F[0](p.a) + PC }));
      const g = el('div', 'dib'); fig.append(h, b, g, d); red.append(fig);
      const W = g.clientWidth || 260, H = 190, S = J.series[k], x = d3.scaleLinear().domain([2000, J.fin]).range([30, W - 8]), y = d3.scaleLog().domain([92, tope]).range([H - 20, 8]), u = S[S.length - 1];
      const svg = d3.select(g).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('tabindex', 0).attr('role', 'img').attr('aria-label', `${T.paises[k]}. ${d.textContent}`);
      [100, 200, 400, 800].forEach(v => { svg.append('line').attr('class', 'guia').attr('x1', 30).attr('x2', W).attr('y1', y(v)).attr('y2', y(v)); svg.append('text').attr('class', 'marca').attr('x', 0).attr('y', y(v) + 4).text(v); });
      svg.append('text').attr('class', 'marca').attr('x', 30).attr('y', H - 4).text(2000); svg.append('text').attr('class', 'marca').attr('x', W - 8).attr('y', H - 4).attr('text-anchor', 'end').text(J.fin);
      const q = svg.append('defs').append('linearGradient').attr('id', 'ley-' + k).attr('x1', 0).attr('x2', 1); [[0, .03], [1, .3]].forEach(([o, a]) => q.append('stop').attr('offset', o).attr('stop-color', C.capital).attr('stop-opacity', a));
      svg.append('path').attr('d', d3.area().x(s => x(s[0])).y0(s => y(s[2])).y1(s => y(s[1]))(S)).style('fill', `url(#ley-${k})`);
      const cab = [['asalariados', 2], ['capital', 1]].map(([c, i]) => { const l = d3.line().x(s => x(s[0])).y(s => y(s[i]))(S); [[9, .07], [4, .15], [2, 1]].forEach(([w, a]) => svg.append('path').attr('d', l).attr('fill', 'none').attr('stroke', C[c]).attr('stroke-width', w).attr('stroke-opacity', a)); return svg.append('circle').attr('r', 3).attr('fill', C[c]); });
      const regla = svg.append('line').attr('class', 'regla-l').attr('y1', 8).attr('y2', H - 20).style('display', 'none');
      P.push(a => { const s = a == null ? u : S.find(z => z[0] === a) || u; cab[0].attr('cx', x(s[0])).attr('cy', y(s[2])); cab[1].attr('cx', x(s[0])).attr('cy', y(s[1])); regla.style('display', a == null ? 'none' : null).attr('x1', x(s[0])).attr('x2', x(s[0])); d.textContent = a == null ? pon(R.detalle, { k: F[0](p.k) + PC, a: F[0](p.a) + PC }) : pon(R.anio, { n: a, k: F[0](s[1]), a: F[0](s[2]) }); });
      let en = null; const ver = a => { en = a; P.forEach(f => f(a)); }, lim = a => Math.round(Math.max(2000, Math.min(J.fin, a)));
      svg.on('pointermove', e => ver(lim(x.invert(d3.pointer(e)[0])))).on('pointerleave blur', () => ver(null)).on('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; e.preventDefault(); ver(lim((en ?? (s > 0 ? 1999 : J.fin + 1)) + s)); });
    });
    P.forEach(f => f(null));
  }

  // ---------- ilustración de la ley, hoy: capital, asalariados y sobrepoblación relativa en cuatro países (2004 = 100)
  function irlandas(J) {
    const caja = document.getElementById('c-ley-irlandas'); if (!caja) return; caja.replaceChildren(); caja.classList.add('ley', 'irlandas'); caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', R.irlandas_voz);
    const L = [['capital', 1, C.capital], ['asalariados', 2, C.asalariados], ['sobrepoblacion', 3, '#8fd08a']], ley = el('div', 'legend'); L.forEach(([k, , c]) => { const s = el('span'), i = el('i', 'sw'); i.style.background = c; s.append(i, R[k]); ley.append(s); }); ley.append(el('span', null, R.base_2004)); caja.append(ley);
    const red = el('div', 'red'), Z = J.irlandas.paises, K = ['VEN', 'ZWE', 'ZAF', 'IRL'], P = [], v = K.flatMap(k => Z[k].serie.flatMap(s => [s[1], s[2], s[3]])).filter(z => z != null), dom = [d3.min(v) * .94, d3.max(v) * 1.05]; caja.append(red);
    K.forEach(k => {
      const S = Z[k].serie, a0 = S[0], u = S[S.length - 1], fig = el('section'), b = el('p', 'cifra', F[0](u[4])), d = el('p', 'detalle'), g = el('div', 'dib'); fig.append(el('h4', null, T.paises[k]), b, g, d); red.append(fig);
      const W = g.clientWidth || 260, H = 190, x = d3.scaleLinear().domain([a0[0], u[0]]).range([30, W - 8]), y = d3.scaleLog().domain(dom).range([H - 20, 8]), reposo = pon(R.irlandas_detalle, { a: a0[0], c: F[0](a0[4]) });
      const svg = d3.select(g).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('tabindex', 0).attr('role', 'img').attr('aria-label', `${T.paises[k]}: ${F[0](u[4])}. ${reposo}`);
      [75, 100, 150, 200].filter(z => z > dom[0]).forEach(z => { svg.append('line').attr('class', 'guia').attr('x1', 30).attr('x2', W).attr('y1', y(z)).attr('y2', y(z)); svg.append('text').attr('class', 'marca').attr('x', 0).attr('y', y(z) + 4).text(z); });
      svg.append('text').attr('class', 'marca').attr('x', 30).attr('y', H - 4).text(a0[0]); svg.append('text').attr('class', 'marca').attr('x', W - 8).attr('y', H - 4).attr('text-anchor', 'end').text(u[0]);
      const cab = L.map(([, i, c]) => { const q = S.filter(s => s[i] != null), l = d3.line().x(s => x(s[0])).y(s => y(s[i]))(q); [[9, .07], [4, .15], [2, 1]].forEach(([w, a]) => svg.append('path').attr('d', l).attr('fill', 'none').attr('stroke', c).attr('stroke-width', w).attr('stroke-opacity', a)); return [i, q[q.length - 1], svg.append('circle').attr('r', 3).attr('fill', c)]; });
      const regla = svg.append('line').attr('class', 'regla-l').attr('y1', 8).attr('y2', H - 20).style('display', 'none');
      P.push(a => { const s = a == null ? null : S.find(z => z[0] === a); cab.forEach(([i, f, e]) => { const z = s && s[i] != null ? s : f; e.attr('cx', x(z[0])).attr('cy', y(z[i])); }); regla.style('display', s ? null : 'none'); if (s) regla.attr('x1', x(a)).attr('x2', x(a)); b.textContent = F[0]((s || u)[4]); d.textContent = s ? pon(R.irlandas_anio, { n: a, k: s[1] == null ? '—' : F[0](s[1]), a: F[0](s[2]), s: F[0](s[3]) }) : reposo; });
      let en = null; const ver = a => { en = a; P.forEach(f => f(a)); }, lim = a => Math.round(Math.max(a0[0], Math.min(u[0], a)));
      svg.on('pointermove', e => ver(lim(x.invert(d3.pointer(e)[0])))).on('pointerleave blur', () => ver(null)).on('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; e.preventDefault(); ver(lim((en ?? (s > 0 ? a0[0] - 1 : u[0] + 1)) + s)); });
    });
    P.forEach(f => f(null));
  }
  function bloqueo(J) {
    if (!document.getElementById('c-ley-bloqueo')) return; legend('l-ley-bloqueo', [R.producto, R.petroleo, R.asalariados], ['#f1ecdf', '#ffb45c', C.asalariados]);
    lineChart('c-ley-bloqueo', J.irlandas.bloqueo, [{ key: 'producto', label: R.producto }, { key: 'petroleo', label: R.petroleo }, { key: 'asalariados', label: R.asalariados }], { height: 340, cero: true, ref: 100, tipfmt: F[0], yfmt: F[0], aria: R.bloqueo_voz, marcas: [[2017.65, R.sanciones_2017, 'izq'], [2019.08, R.sanciones_2019]] });
  }

  // ---------- los dos polos, en % del producto mundial
  function polos(J) {
    if (!document.getElementById('c-ley-polos')) return; const r = J.polos.filter(p => p.anio >= 2001); legend('l-ley-polos', [R.fortuna, R.falta]);
    lineChart('c-ley-polos', r.filter(p => p.fortuna != null), [{ key: 'fortuna', label: R.fortuna }, { key: 'falta', label: R.falta }], { height: 320, cero: true, yfmt: v => F[0](v) + PC, tipfmt: v => d3.format(v < 1.5 ? '.2f' : '.1f')(v) + PC, cabos: [2001], aria: R.voz_polos });
  }
  // ---------- las formas de la sobrepoblación relativa, en capas
  const CAPAS = [['latente', '#8fd08a'], ['estancada', '#ff8cc8'], ['no_buscan', '#a9b2bf'], ['fluctuante', '#86b3e8']];
  function formas(J) {
    const caja = document.getElementById('c-ley-formas'); if (!caja) return; caja.replaceChildren(); caja.classList.add('ley', 'formas');
    const g = el('div', 'dib'), ol = el('ol'), S = J.formas, a07 = S.find(s => s.anio === 2007), u = S[S.length - 1]; caja.append(g, ol);
    const filas = [...CAPAS].reverse().map(([k, c]) => { const li = el('li'), b = el('b'), d = u[k] - a07[k]; li.style.setProperty('--c', c); li.append(b, el('span', null, R[k]), el('small', null, pon(R.cambio, { d: (d > 0 ? '+' : '−') + F[0](Math.abs(d)) }))); ol.append(li); return [k, b]; });
    const W = g.clientWidth || 320, H = W > 560 ? 430 : 320, x = d3.scaleLinear().domain(d3.extent(S, s => s.anio)).range([46, W - 10]), y = d3.scaleLinear().domain([0, d3.max(S, s => s.total) * 1.04]).range([H - 24, 10]);
    const svg = d3.select(g).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('tabindex', 0).attr('aria-label', R.formas_voz), defs = svg.append('defs');
    y.ticks(5).forEach(v => { svg.append('line').attr('class', 'guia').attr('x1', 46).attr('x2', W).attr('y1', y(v)).attr('y2', y(v)); svg.append('text').attr('class', 'marca').attr('x', 0).attr('y', y(v) + 4).text(F[0](v)); });
    (W > 560 ? [2004, 2007, 2010, 2015, 2020, u.anio] : [2004, 2007, 2015, u.anio]).forEach(v => svg.append('text').attr('class', 'marca').attr('x', x(v)).attr('y', H - 4).attr('text-anchor', v === 2004 ? 'start' : v === u.anio ? 'end' : 'middle').text(v));
    d3.stack().keys(CAPAS.map(c => c[0]))(S).forEach((s, i) => { const c = CAPAS[i][1], q = defs.append('linearGradient').attr('id', 'ley-f' + i); [[0, .22], [1, .62]].forEach(([o, a]) => q.append('stop').attr('offset', o).attr('stop-color', c).attr('stop-opacity', a));
      svg.append('path').attr('d', d3.area().x(p => x(p.data.anio)).y0(p => y(p[0])).y1(p => y(p[1]))(s)).style('fill', `url(#ley-f${i})`); svg.append('path').attr('d', d3.line().x(p => x(p.data.anio)).y(p => y(p[1]))(s)).attr('fill', 'none').attr('stroke', c).attr('stroke-width', 1.6); });
    const regla = svg.append('g').style('display', 'none'); regla.append('line').attr('class', 'regla-l').attr('y1', 10).attr('y2', H - 24); const rt = regla.append('text').attr('class', 'marca').attr('y', 10).attr('text-anchor', 'middle');
    let en = null; const ver = a => { en = a; const s = S.find(z => z.anio === a) || u; filas.forEach(([k, b]) => b.textContent = F[0](s[k])); regla.style('display', a == null ? 'none' : null); if (a != null) { regla.select('line').attr('x1', x(a)).attr('x2', x(a)); rt.attr('x', Math.min(W - 18, x(a))).text(a); } }, lim = a => Math.round(Math.max(S[0].anio, Math.min(u.anio, a))); ver(null);
    svg.on('pointermove', e => ver(lim(x.invert(d3.pointer(e)[0])))).on('pointerleave blur', () => ver(null)).on('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; e.preventDefault(); ver(lim((en ?? (s > 0 ? S[0].anio - 1 : u.anio + 1)) + s)); });
  }
  function cifras(J) {
    const f = J.formas[J.formas.length - 1], g = J.formas.find(s => s.anio === 2007), X = J.exceso, IN = J.series.IND;
    Object.entries({ 'fo-total': f.total, 'fo-cien': f.por_100_asalariados, 'fo-fluc': f.fluctuante, 'fo-lat0': g.latente, 'fo-lat': f.latente, 'fo-est0': g.estancada, 'fo-est': f.estancada, 'fo-nob': f.no_buscan, 'fo-jorn': f.jornaleros_india, 'fo-dlat': Math.abs(f.latente - g.latente), 'fo-dest': f.estancada - g.estancada, 'fo-campo': J.paises_campo, 'fo-chn': J.estancada_china[1],
      'fo-inf': X.informales_pct, 'fo-inf-n': X.paises_informales, 'fo-muj': X.no_buscan_mujeres_pct, 'fo-mis': X.ocupados_miseria, 'ex-exceso': X.exceso, 'ex-quieren': X.quieren, 'ex-sub': X.subocupados, 'ex-empleos': X.empleos, 'ex-paises': X.paises_horas }).forEach(([k, v]) => poner(k, F[0](v)));
    const Z = J.irlandas.paises, c = (k, a) => Z[k].serie.find(s => s[0] === a), fin = k => Z[k].serie[Z[k].serie.length - 1], mas = (k, i) => { const q = Z[k].serie.filter(s => s[i] != null); return F[0](q[q.length - 1][i] - 100) + PC; }, B = a => J.irlandas.bloqueo.find(r => r.anio === a), ult = v => v[v.length - 1], ar = J.irlandas.argentina;
    Object.entries({ 'ir-ven-p0': F[1](Z.VEN.poblacion.maxima), 'ir-ven-p1': F[1](Z.VEN.poblacion.ultima), 'ir-ven-c16': F[0](c('VEN', 2016)[4]), 'ir-ven-c': F[0](fin('VEN')[4]), 'ir-ven-a17': F[1](Z.VEN.asalariados[2017 - 2004]), 'ir-ven-a': F[1](ult(Z.VEN.asalariados)), 'ir-ven-m': F[1](-Z.VEN.migracion), 'ir-ven-k': F[0](100 - 100 * c('VEN', 2023)[1] / c('VEN', 2013)[1]) + PC,
      'ir-zwe-m': F[0](-Z.ZWE.migracion), 'ir-zwe-k': mas('ZWE', 1), 'ir-zwe-c0': F[0](c('ZWE', 2004)[4]), 'ir-zwe-c': F[0](fin('ZWE')[4]), 'ir-zaf-k': mas('ZAF', 1), 'ir-zaf-f0': F[1](Z.ZAF.fluctuante[0]), 'ir-zaf-f': F[1](Z.ZAF.fluctuante[1]),
      'ir-irl-x': F[1](ult(Z.IRL.serie.filter(s => s[1] != null))[1] / 100), 'ir-irl-a': mas('IRL', 2), 'ir-irl-c': F[0](fin('IRL')[4]), 'ir-irl-s': F[0](100 - Z.IRL.pnb_pib) + PC, 'ir-irl-pa': Z.IRL.poblacion.anio,
      'ir-rou-p': F[1](Z.ROU.poblacion.p2000 - Z.ROU.poblacion.ultima), 'ir-rou-c0': F[0](c('ROU', 2004)[4]), 'ir-rou-c': F[0](fin('ROU')[4]), 'ir-rou-l0': F[1](Z.ROU.latente[0]), 'ir-rou-l': F[1](Z.ROU.latente[1]), 'ir-arg-c13': F[0](ar[0]), 'ir-arg-c': F[0](ar[1]), 'ir-ind-j': F[0](J.irlandas.jornaleros_campo_india),
      'bl-y16': F[0](100 - B(2016).producto) + PC, 'bl-o16': F[0](100 - B(2016).petroleo) + PC, 'bl-o21': F[0](100 - B(2021).petroleo) + PC }).forEach(([k, v]) => poner(k, v));
    poner('ley-x-india', F[0](IN[IN.length - 1][1] / 100)); poner('ley-a-india', F[0](todo(J, 'IND').a) + PC);
    const P = (k, a, b) => J.periodos[k].find(p => p.desde === a && p.hasta === b), dos = J.polos.filter(p => p.anio >= 2001 && p.falta != null && p.fortuna != null), a = dos[0], z = dos[dos.length - 1];
    const ch = J.series.CHN, n = [[2000, 2007], [2007, 2014], [2014, 2019], [2019, J.fin]];
    poner('ley-fin', J.fin); poner('ley-paises', J.paises); poner('ley-a-mundo', F[0](todo(J, 'mundo').a) + PC); poner('ley-k-mundo', F[0](todo(J, 'mundo').k) + PC); poner('ley-x-china', F[0](ch[ch.length - 1][1] / 100)); poner('ley-a-china', F[0](todo(J, 'CHN').a) + PC);
    n.forEach(([p, q], i) => { poner('ley-m' + (i + 1), F[1](P('mundo', p, q).por10) + PC); poner('ley-s' + (i + 1), F[1](P('sin_china', p, q).por10) + PC); });
    poner('ley-n', F[0](J.billonarios.n)); poner('ley-na', J.billonarios.anio); poner('ley-v0', F[0](a.fortuna / a.falta)); poner('ley-v1', F[0](z.fortuna / z.falta)); poner('ley-va', z.anio); poner('ley-f0', F[2](a.falta) + PC); poner('ley-f1', F[2](z.falta) + PC);
  }
  F.push(d3.format(',.2f'));
  fetch((ES ? '' : '../') + 'data/granero.json', { cache: 'no-cache' }).then(r => r.json()).then(g => poner('ley-hambre', F[0](g.resumen.subalimentados))).catch(() => {});
  fetch((ES ? '' : '../') + 'data/ley.json', { cache: 'no-cache' }).then(r => r.json()).then(J => { const dib = () => { demanda(J); formas(J); polos(J); irlandas(J); bloqueo(J); }; cifras(J); dib(); let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(dib, 200); }); }).catch(e => console.error('La ley general, sin datos', e));
})();
