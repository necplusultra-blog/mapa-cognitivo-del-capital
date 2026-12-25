// Capítulo «El tiempo disponible que ya existe»: la semana de 168 horas, las seis palancas y las ramas del trabajo del mundo.
// Datos: data/posible.json (sismografo/posible.py). Textos: contenido/posible.yml, en #textos-posible.
(() => {
  const nodo = document.getElementById('textos-posible'); if (!nodo) return;
  const T = JSON.parse(nodo.textContent), R = T.rotulos, P = T.palancas, ES = !(document.documentElement.lang || 'es').startsWith('en'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id), pon = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m), F = [0, 1, 2].map(n => d3.format(',.' + n + 'f')), SEM = 365.25 / 7;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  // la cuenta: horas anuales por rama con las palancas puestas, y horas por semana de cada persona que trabaja
  function cuenta(J, e) {
    const h = {}; J.ramas.forEach(r => { let v = r.h * r.t[e.tecnica]; if (e.circulacion && J.circ[r.k]) v *= 1 - J.circ[r.k]; if (e.ejercitos && r.k === 'estado') v = Math.max(0, v - J.ejercitos_mm); if (e.cuidar && (r.k === 'educacion' || r.k === 'salud')) v *= 2; h[r.k] = v; });
    const gente = e.repartir ? J.adultos * .8 : J.ocupados, a = {}; let s = 0; for (const k in h) { a[k] = h[k] * 1e3 / gente / SEM; s += a[k]; } return { ramas: a, semana: s };
  }
  const NADA = { tecnica: 0, circulacion: 0, ejercitos: 0, repartir: 0, cuidar: 0, compartir: 0 }, TODO = { tecnica: 3, circulacion: 1, ejercitos: 1, repartir: 1, cuidar: 1, compartir: 1 };

  function figura(J) {
    const c = $('c-ps-semana'); if (!c) return; c.replaceChildren(); c.classList.add('posible'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', R.voz); let E = { ...NADA }; const hoy = cuenta(J, NADA), cuid = J.cuidados_mm * 1e3 / J.mayores15 / SEM, cm = cuid * 2 * J.cuidados_mujeres / 100, ch = 2 * cuid - cm;
    const pal = el('div', 'palancas'), sem = el('div', 'semana'), ram = el('div', 'ramas'), bot = {}; c.append(pal, sem, ram);
    // las palancas
    const v = { ejercitos: { n: F[0](J.soldados) }, repartir: { n: F[0](J.ocupados / J.adultos * 10) } };
    Object.keys(NADA).forEach(k => { const d = el('div', 'palanca'), b = el('button', 'mover'), t = P[k]; b.type = 'button'; b.append(el('i'), el('span', '', t.nombre), el('em')); d.append(b); const p = el('p', '', pon(t.texto, v[k])); 
      if (k === 'tecnica') { const g = el('div', 'grados'); g.setAttribute('role', 'group'); t.opciones.forEach((o, i) => { const q = el('button', '', o); q.type = 'button'; q.onclick = () => { E.tecnica = i; poner(); }; g.append(q); }); bot.grados = [...g.children]; d.append(p, g); b.onclick = () => { E.tecnica = E.tecnica ? 0 : 2; poner(); }; } else { d.append(p); b.onclick = () => { E[k] = E[k] ? 0 : 1; poner(); }; }
      bot[k] = b; pal.append(d); });
    const tod = el('div', 'todas'), t1 = el('button', '', R.todas), t0 = el('button', '', R.ninguna); [t1, t0].forEach(b => b.type = 'button'); t1.onclick = () => { E = { ...TODO }; poner(); }; t0.onclick = () => { E = { ...NADA }; poner(); }; tod.append(t1, t0); pal.append(tod); const bar = el('p', 'barrita'), bn = el('b'), br = el('span'); bar.setAttribute('aria-hidden', 'true'); bar.append(br, bn, el('span', '', R.horas)); pal.append(bar);
    // la semana: 7 días de 24 horas
    const cab = el('div', 'resultado'), num = el('b', 'num'), rot = el('span', 'rot'), sub = el('p', 'libre'); cab.setAttribute('aria-live', 'polite'); cab.append(rot, num, el('span', 'uni', R.horas), sub); const re = el('div', 'reja'), cel = d3.range(168).map(() => { const i = el('i'); re.append(i); return i; }); re.setAttribute('aria-hidden', 'true');
    const ley = el('div', 'legend'); [['d', R.dormir], ['t', R.trabajo], ['c', R.cuidados], ['r', R.resto], ['n', R.nuevo]].forEach(([k, n]) => { const s = el('span'); s.append(el('i', 'sw ' + k), n); ley.append(s); });
    const cu = el('div', 'cuidan'); cu.append(el('h4', '', R.titulo_cuidados)); const CU = [[R.mujer, cm], [R.hombre, ch]].map(([n, h]) => { const f = el('div'), i = el('i'), b = el('b'); const w = el('div', 'via'); w.append(i); f.append(el('span', '', n), w, b); cu.append(f); return { i, b, h }; }); sem.append(cab, re, ley, cu);
    // las ramas
    ram.append(el('h4', '', R.titulo_ramas), el('p', 'nota-r', R.nota_ramas)); const ol = el('ol'), mx = d3.max(Object.values(hoy.ramas)), RA = J.ramas.slice().sort((a, b) => b.h - a.h).map(r => { const li = el('li'), w = el('div', 'via'), an = el('u'), i = el('i', J.circ[r.k] ? 'circ' : ''), b = el('b'); an.style.width = hoy.ramas[r.k] / mx * 100 + '%'; w.append(an, i); li.append(el('span', '', T.ramas[r.k]), w, b); ol.append(li); return { k: r.k, i, b }; }); ram.append(ol);

    let vista = hoy.semana, cuadro = 0;
    function celdas(h) { const t = Math.round(h), t0 = Math.round(hoy.semana), k = Math.round(cuid); cel.forEach((x, i) => { // cada columna es un día: arriba se duerme, luego se trabaja, se cuida y queda lo demás
        const dia = i % 7, hora = Math.floor(i / 7), q = (hora - 8) * 7 + dia; x.className = hora < 8 ? 'd' : q < t ? 't' : q < t0 ? 'n' : q < Math.max(t, t0) + k ? 'c' : 'r'; }); }
    function poner() {
      const r = cuenta(J, E); for (const k in NADA) bot[k].setAttribute('aria-pressed', !!E[k]); bot.grados.forEach((b, i) => b.setAttribute('aria-pressed', i === E.tecnica));
      // cuánto mueve cada palanca, sola, respecto de cómo están las demás
      for (const k in NADA) { const e = bot[k].querySelector('em'); if (k === 'compartir') { e.textContent = ''; continue; } const d = cuenta(J, { ...E, [k]: k === 'tecnica' ? E.tecnica || 2 : 1 }).semana - cuenta(J, { ...E, [k]: 0 }).semana; e.textContent = (d > 0 ? '+' : '−') + F[Math.abs(d) < 1 ? 1 : 0](Math.abs(d)) + ' h'; e.classList.toggle('suma', d > 0); }
      const movida = Object.keys(NADA).some(k => k !== 'compartir' && E[k]); rot.textContent = br.textContent = movida ? R.bastarian : R.hoy_corto; const l = hoy.semana - r.semana; sub.textContent = !movida ? pon(R.hoy, { n: F[0](hoy.semana) }) : l >= 0 ? pon(R.libres, { n: F[0](l), m: F[0](l * SEM / 24) }) : pon(R.mas, { n: F[0](-l) });
      CU.forEach((x, i) => { const h = E.compartir ? cuid : x.h; x.i.style.width = h / cm * 100 + '%'; x.b.textContent = pon(R.cuidado_dato, { n: F[0](h) }); });
      RA.forEach(x => { const h = r.ramas[x.k]; x.i.style.width = h / mx * 100 + '%'; x.b.textContent = h >= .95 ? pon(R.horas_corto, { n: F[1](h) }) : pon(R.minutos_corto, { n: F[0](h * 60) }); });
      cancelAnimationFrame(cuadro); const a = vista, b = r.semana, ini = performance.now(), paso = t => { const u = quieto ? 1 : d3.easeCubicOut(Math.min(1, (t - ini) / 800)); vista = a + (b - a) * u; num.textContent = bn.textContent = F[0](vista); celdas(vista); if (u < 1) cuadro = requestAnimationFrame(paso); }; paso(ini); cuadro = requestAnimationFrame(paso);
    }
    poner();
  }
  function cifras(J) { const s = (i, v) => document.querySelectorAll('#' + i + ',.' + i).forEach(e => e.textContent = v), h = cuenta(J, NADA).semana, n = h * J.capital.parte / 100; s('ps-total', F[1](J.horas_mm / 1e3)); s('ps-cuid', F[Math.round(J.cuidados_mm / 100) % 10 ? 1 : 0](J.cuidados_mm / 1e3)); s('ps-sem', F[0](h)); s('ps-sem-b', F[0](h)); s('ps-nec', F[0](n)); s('ps-plus', F[0](Math.round(h) - Math.round(n))); s('ps-min', F[0](cuenta(J, TODO).semana)); s('ps-anio', J.anio); }
  fetch((ES ? '' : '../') + 'data/fuerzas.json', { cache: 'no-cache' }).then(r => r.json()).then(Z => { const U = Z.eeuu, a = $('ps-fz'), b = $('ps-fz-a'); if (a) a.textContent = F[0](U[U.length - 1].necesario_nivel_inicial_h); if (b) b.textContent = U[0].anio; }).catch(() => {});
  fetch((ES ? '' : '../') + 'data/posible.json', { cache: 'no-cache' }).then(r => r.json()).then(J => { cifras(J); figura(J); }).catch(e => { console.error('El tiempo disponible que ya existe, sin datos', e); $('c-ps-semana')?.closest('figure')?.remove(); });
})();
