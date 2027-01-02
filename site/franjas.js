// Capítulo «Contratendencias»: las contratendencias en la escala mundial desde 2000, en cinco franjas con el mismo eje de años.
// Datos: data/campo.json (sismografo/campo.py). Textos: contenido/franjas.yml, en #textos-franjas. Usa d3.
(() => {
  const nodo = document.getElementById('textos-franjas'), caja = document.getElementById('c-franjas'); if (!nodo || !caja) return;
  const T = JSON.parse(nodo.textContent), R = T.rotulos, ES = !(document.documentElement.lang || 'es').startsWith('en'), PC = ES ? '\u00a0%' : '%', F = [0, 1, 2].map(n => d3.format(',.' + n + 'f')), Y0 = 2000, Y1 = 2025;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, pon = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m), en = (s, a) => (s.find(p => p[0] === a) || [])[1];
  const C = { asalariados: '#86b3e8', explotacion: '#5fd6c8', capital: '#ff8f5e', comercio: '#8fd08a', deuda: '#b9a2ff' };

  // un gráfico pequeño: series = [{ s, c, tenue }]; devuelve una función que señala un año
  function dibujo(g, series, o) {
    const W = g.clientWidth || 300, H = o.H, a = o.a ?? 0, x = d3.scaleLinear().domain([Y0, Y1]).range([a, W - 8]), y = d3.scaleLinear().domain(o.y).range([H - (o.anios ? 22 : 8), o.arriba ?? 12]);
    const svg = d3.select(g).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', o.voz).attr('tabindex', 0);
    (o.marcas || []).forEach(v => { svg.append('line').attr('class', 'guia').attr('x1', a).attr('x2', W).attr('y1', y(v)).attr('y2', y(v)); if (a) svg.append('text').attr('class', 'marca').attr('x', 0).attr('y', y(v) + 4).text(o.f(v)); });
    svg.append('line').attr('class', 'corte').attr('x1', x(2008)).attr('x2', x(2008)).attr('y1', 0).attr('y2', H - (o.anios ? 22 : 0));
    if (o.anios) o.anios.forEach((v, i) => svg.append('text').attr('class', 'marca').attr('x', x(v)).attr('y', H - 5).attr('text-anchor', i === 0 ? 'start' : i === o.anios.length - 1 ? 'end' : 'middle').text(v));
    const pt = series.map(({ s, c, tenue }) => { const l = d3.line().x(p => x(p[0])).y(p => y(p[1]))(s); (tenue ? [[1.3, .55]] : [[9, .07], [4, .15], [2, 1]]).forEach(([w, q]) => svg.append('path').attr('d', l).attr('fill', 'none').attr('stroke', c).attr('stroke-width', w).attr('stroke-opacity', q)); return svg.append('circle').attr('r', tenue ? 0 : 3).attr('fill', c); });
    const regla = svg.append('line').attr('class', 'regla-l').attr('y1', 0).attr('y2', H - (o.anios ? 22 : 0)).style('display', 'none');
    const ver = q => { series.forEach(({ s }, i) => { const p = s.find(z => z[0] === q) || (q == null || q > s[s.length - 1][0] ? s[s.length - 1] : null); if (p) pt[i].attr('cx', x(p[0])).attr('cy', y(p[1])); }); regla.style('display', q == null ? 'none' : null).attr('x1', x(q ?? Y0)).attr('x2', x(q ?? Y0)); };
    svg.on('pointermove', e => o.mover(Math.round(Math.max(Y0, Math.min(Y1, x.invert(d3.pointer(e)[0])))))).on('pointerleave blur', () => o.mover(null)).on('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); o.mover(d, true); });
    return ver;
  }

  function pintar(J) {
    caja.replaceChildren(); caja.classList.add('ley', 'franjas-m'); const V = []; let act = null; const mover = (a, rel) => { act = rel ? Math.max(Y0, Math.min(Y1, (act ?? (a > 0 ? Y0 - 1 : Y1 + 1)) + a)) : a; V.forEach(f => f(act)); };
    const fila = (k, clase) => { const s = el('section', clase), t = el('div', 'txt'), g = el('div', 'dib'), b = el('p', 'cifra'), d = el('p', 'detalle'); s.style.setProperty('--c', C[k]); t.append(el('h4', null, R[k]), b, d); s.append(t, g); caja.append(s); return { s, t, g, b, d }; };
    const ancho = caja.clientWidth > 760, anios = [2000, 2008, 2015, 2025];
    const simple = (k, series, o) => { const q = fila(k), s = series[0].s, u = s[s.length - 1], f = o.f; const ver = dibujo(q.g, series, { H: 128, a: 46, voz: `${R[k]}. ${pon(R[k + '_nota'], o.v || {})}`, anios, mover, ...o });
      V.push(a => { ver(a); const p = a == null ? u : s.find(z => z[0] === a); q.b.textContent = p ? f(p[1]) : '—'; q.d.textContent = a == null ? pon(R[k + '_nota'], { anio: u[0], ...(o.v || {}) }) : (o.otro && en(series[1].s, a) != null ? `${a}. ${pon(R.sin_china, { n: f(en(series[1].s, a)) })}` : String(a)); }); };
    const A = J.asalariados, E = J.explotacion, K = J.capital, KS = J.capital_sc, M = J.comercio, D = J.deuda, fin = s => s[s.length - 1][1], mx = d3.greatest(D, p => p[1]);
    simple('asalariados', [{ s: A, c: C.asalariados }], { y: [1300, 2100], marcas: [1400, 1700, 2000], f: F[0], v: { a: F[0](en(A, 2000)), b: F[0](en(A, 2007)) } });
    // el grado de explotación, país por país: 2007 = 100; la línea tenue es el promedio mundial
    const q = fila('explotacion', 'paises'); q.b.remove(); q.d.textContent = R.explotacion_nota; const ind = s => s.map(p => [p[0], 100 * p[1] / en(s, 2007)]), W = ind(E.mundo); q.g.classList.add('mini');
    Object.keys(T.paises).filter(k => E[k] && k !== 'mundo').forEach(k => { const c = el('div'), g = el('div'), n = el('p', 'pais'), v = el('b'); n.append(T.paises[k], v); c.append(n, g); q.g.append(c); const s = E[k], ver = dibujo(g, [{ s: ind(s), c: C.explotacion }, { s: W, c: '#f1ecdf', tenue: true }], { H: 108, y: [60, 156], arriba: 6, marcas: [100], voz: `${T.paises[k]}: ${F[2](en(s, 2007))}, 2007; ${F[2](fin(s))}, ${Y1}`, mover });
      V.push(a => { ver(a); v.textContent = a == null ? `${F[2](en(s, 2007))} → ${F[2](fin(s))}` : `${a}: ${F[2](en(s, a))}`; }); });
    simple('capital', [{ s: K, c: C.capital }, { s: KS, c: '#ffc4a6', tenue: true }], { y: [84, 150], marcas: [100, 120, 140], f: F[0], otro: true, v: { b: F[0](fin(KS)) } });
    simple('comercio', [{ s: M, c: C.comercio }], { y: [16, 22], marcas: [17, 19, 21], f: v => F[Number.isInteger(v) ? 0 : 1](v) + PC, v: { a: F[1](en(M, 2007)) + PC } });
    simple('deuda', [{ s: D, c: C.deuda }], { y: [185, 272], marcas: [200, 230, 260], f: v => F[0](v) + PC, v: { a: F[0](en(D, 2007)) + PC, m: F[0](mx[1]) + PC, am: mx[0] } });
    V.forEach(f => f(null));
  }
  const poner = (i, v) => document.querySelectorAll('#' + i + ',.' + i).forEach(e => e.textContent = v);
  fetch((ES ? '' : '../') + 'data/campo.json', { cache: 'no-cache' }).then(r => r.json()).then(J => { poner('fr-pk', J.paises_capital); poner('fr-pd', J.paises_deuda); poner('fr-cd', J.cobertura_deuda + PC); pintar(J); let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => pintar(J), 200); }); }).catch(e => console.error('Contratendencias del mundo, sin datos', e));
})();
