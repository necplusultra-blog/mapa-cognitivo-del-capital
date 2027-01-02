// Idioma: la versión inglesa (site/en/) declara lang="en-GB" y carga antes i18n.js con el diccionario TRAD_EN.
const LANG = (document.documentElement.lang || 'es').startsWith('en') ? 'en' : 'es';
const BASE = LANG === 'en' ? '../' : '';
const PCT = LANG === 'en' ? '%' : ' %';   // en inglés, «37%» sin espacio
// Formato numérico: en español, coma decimal y punto de miles (como en los textos); en inglés británico, al revés
d3.formatDefaultLocale(LANG === 'en' ? { decimal: '.', thousands: ',', grouping: [3], currency: ['$', ''], minus: '−' }
  : { decimal: ',', thousands: '.', grouping: [3], currency: ['', ' $'], minus: '−' });
const C = ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
const f1 = d3.format(',.1f'), f2 = d3.format('.2f'), f0 = d3.format(',.0f');
const get = (n) => fetch(`${BASE}data/${n}.json`, { cache: 'no-cache' }).then((r) => r.json());
// Traducción de las etiquetas que genera el código (leyendas, tablas, tarjetas): coincidencia exacta con el diccionario y,
// si no, patrones con números ({n}) y sustituciones de unidades. Las cadenas sin traducción quedan en window.__faltan.
const TD = (LANG === 'en' && window.TRAD_EN) || {};
const TP = Object.entries(TD).filter(([k]) => k.includes('{n}')).map(([k, v]) => [new RegExp('^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{n\\\}/g, '(.+?)') + '$'), v]);
const TU = (LANG === 'en' && window.TRAD_EN_UNIDADES) || [];
const TV = new Set(Object.values(TD));
function tr(s) {
  if (LANG !== 'en' || s == null) return s;
  s = String(s);
  if (TD[s] != null) return TD[s];
  if (TV.has(s)) return s;
  for (const [re, v] of TP) { const m = s.match(re); if (m) { let i = 0; return v.replace(/\{n\}/g, () => m[++i]); } }
  let u = s; TU.forEach(([a, b]) => { u = u.split(a).join(b); });
  if (u !== s) return u;
  if (/[a-záéíóúñ]{3}/i.test(s)) (window.__faltan = window.__faltan || new Set()).add(s);
  return s;
}
// En inglés, las etiquetas generadas se traducen cuando se insertan en la página
if (LANG === 'en') {
  const traducirNodo = (n) => {
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const v = t.nodeValue.trim(); if (v && /[A-Za-zÁÉÍÓÚáéíóúñ]/.test(v)) { const x = tr(v); if (x !== v) t.nodeValue = t.nodeValue.replace(v, x); }
      if (/\d[\s\u00a0]%/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/(\d)[\s\u00a0]%/g, '$1%');   // en inglés, «37%» sin espacio
    }
  };
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    const el = n.nodeType === 3 ? n.parentElement : n;
    if (el && !(el.closest && el.closest('svg'))) traducirNodo(el);
  }))).observe(document.body, { childList: true, subtree: true });
}
// Cada página (portada, capítulos) tiene sólo una parte de las secciones: hay() dice si un elemento está; $() devuelve un
// elemento suelto cuando no está, para que el código de una sección ausente no escriba en ninguna parte.
// Tablas por país: nombre en lugar del código ISO (nombres_paises.json). SIPRI llama «Trans-European» a Airbus y MBDA.
let NOMP = {};
const nombresListos = get('nombres_paises').then((n) => { NOMP = { ...n, 'Trans-European': ['Varios países europeos', 'Several European countries'] }; }).catch(() => {});
const nombrarPais = (td, c, cola = '') => { const f = () => { td.textContent = (NOMP[c] ? NOMP[c][LANG === 'en' ? 1 : 0] : c) + cola; }; f(); nombresListos.then(f); };
const hay = (...ids) => ids.some((id) => !!document.getElementById(id));
const $ = (id) => document.getElementById(id) || Object.assign(document.createElement('div'), { id });
const set = (id, v) => { const el = $(id); if (el) el.textContent = LANG === 'en' && v != null ? String(v).replace(/(\d)[\s\u00a0]%/g, '$1%').replace(/([\d%]) en (\d{4})\b/g, '$1 in $2') : v; };

// Colores con significado: el mismo color para lo mismo en todos los gráficos. Lo que no tiene regla toma el primer color libre.
const TONOS = [
  [/^(?!.*(con|sin) China)China\b/, '#ffd166'], [/^India\b/, '#b9a2ff'], [/^(Alemania|Mundo: desempleo)/, '#8fd08a'], [/^(Japón|México)/, '#ff8cc8'],
  [/^(EE\.UU\.(?=$|:|,)|No financiero EE\.UU\. sin)/, '#ff8f5e'], [/altos ingresos/, '#86b3e8'], [/^Mujeres/, '#ff8cc8'], [/^Hombres/, '#86b3e8'],
  [/^(Trabajo necesario|Necesario|de él, trabajo necesario|Remuneración real|Salario)/, '#86b3e8'], [/^(Plustrabajo|Masa de plustrabajo|de él, plustrabajo|Tasa de plusvalor|Bruta(?=$| \(central|, central))/, '#5fd6c8'],
  [/^(Mediana|Total(?=$|,)|Cambio de la tasa|Tasa de ganancia|Todos los países|Estimación central|Semana media|Central)/, '#f1ecdf'],
  [/^(Con contenido de clase|Países con un episodio|Personas subalimentadas|Encabezan el gobierno)/, '#ff6a4d'], [/^(Gasto militar|Con la rama criminal, escenario alto)/, '#ff8f5e'],
  [/^Integran o sostienen/, '#ffc4a6'], [/^En la oposición/, '#8494b0'], [/^Sin dato de su/, '#59627a']];
const LIBRES = ['#5fd6c8', '#ff8f5e', '#b9a2ff', '#86b3e8', '#ffd166', '#8fd08a', '#ff8cc8', '#a9b2bf'];
function tonos(labels) {
  const u = new Set(), r = labels.map((l) => { const t = TONOS.find(([re]) => re.test(l)); if (!t || u.has(t[1])) return null; u.add(t[1]); return t[1]; });
  return r.map((x) => { if (x) return x; const y = LIBRES.find((q) => !u.has(q)) || '#a9b2bf'; u.add(y); return y; });
}
// la leyenda que precede a un gráfico le da sus colores y sus nombres completos
const LEY = {};
const leyendaDe = (el, n) => { if (el.previousElementSibling && el.previousElementSibling.classList.contains('llano-mini')) return null; const L = [...document.querySelectorAll('.legend')].filter((l) => l.compareDocumentPosition(el) & 4).pop(), d = L && LEY[L.id]; return d && d.labels.length === n && el.closest('section') === L.closest('section') ? { ...d, el: L } : null; };
function legend(id, labels, cols = tonos(labels)) {
  const el = $(id); el.replaceChildren(); el.classList.remove('en-linea'); LEY[id] = { labels, cols };
  labels.forEach((l, i) => { const s = document.createElement('span'); const sw = document.createElement('i'); sw.className = 'sw'; sw.style.background = cols[i]; if (!/^▲/.test(l)) s.append(sw); s.append(tr(l)); el.append(s); });
}

// Gráfico de líneas. En pantallas anchas cada serie lleva su nombre y su cifra al final de la línea; al pasar el cursor (o con
// las flechas del teclado) esas cifras muestran el año señalado.
function lineChart(id, rows, series, o = {}) {
  const el = $(id); if (!el.isConnected) return; el.replaceChildren(); el.classList.add('chart');   // también los que inserta el código
  rows = rows.map((r) => ({ ...r, anio: +r.anio }));
  const L = leyendaDe(el, series.length), nombres = series.map((s, i) => tr(L ? L.labels[i] : s.label)), cols = L ? L.cols : tonos(series.map((s) => s.label));
  const W = el.clientWidth || 640, ancho = W >= 820, H = ancho ? Math.max(o.height ? o.height * 1.35 : 0, Math.min(500, W * .34), o.height ? 0 : 340, series.length * (W < 1100 ? 70 : 58)) : (o.height || 270), mt = 16, mb = 30, mr = ancho ? 262 : 14;
  if (L && !el.classList.contains('repite')) L.el.classList.toggle('en-linea', ancho);
  const ext = [];
  series.forEach((s) => rows.forEach((r) => { if (r[s.key] != null) ext.push(+r[s.key]); }));
  (o.bands || []).forEach((b) => rows.forEach((r) => ext.push(+r[b[0]], +r[b[1]])));
  (o.haz || []).forEach((r) => r.forEach((q) => { if (q[1] != null) ext.push(q[1]); }));
  if (o.ref != null) ext.push(o.ref); if (o.cero) ext.push(0); if (o.ext) ext.push(...o.ext);   // o.ext: el mismo eje para dos gráficos que se comparan
  const y = d3.scaleLinear().domain(d3.extent(ext)).nice().range([H - mb, mt]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', o.aria ? tr(o.aria) : series.map((s) => tr(s.label)).join('; '));   // sin título propio, el lector de pantalla nombra las series
  const gy = svg.append('g').attr('class', 'eje-y').call(d3.axisLeft(y).ticks(5).tickSize(0).tickFormat(o.yfmt || d3.format(',.0f')));
  let ml = 0; gy.selectAll('text').each(function () { ml = Math.max(ml, this.getComputedTextLength()); }); ml += 14;
  gy.attr('transform', `translate(${ml},0)`); gy.selectAll('.tick line').attr('x2', W - ml - mr);
  const x = d3.scaleLinear().domain(d3.extent(rows, (r) => r.anio)).range([ml, W - mr]);
  svg.append('g').attr('class', 'eje-x').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickSize(6).ticks(Math.min(Math.max(3, Math.floor((W - ml - mr) / 80)), Math.max(1, Math.round(x.domain()[1] - x.domain()[0])))).tickFormat(o.xlab ? (v) => (o.xlab(v) || '').slice(0, 4) : d3.format('d')));
  const defs = svg.append('defs'), luz = (i, c, a, b) => { const g = defs.append('linearGradient').attr('id', `${id}-g${i}`).attr('gradientUnits', 'userSpaceOnUse').attr('x1', ml).attr('x2', W - mr); [[0, a], [.55, (a + b) / 2 + .1], [1, b]].forEach(([p, q]) => g.append('stop').attr('offset', p).attr('stop-color', c).attr('stop-opacity', Math.min(1, q))); return `url(#${id}-g${i})`; };
  (o.bands || []).forEach((b, i) => svg.append('path').datum(rows).attr('class', 'banda').attr('d', d3.area().x((r) => x(r.anio)).y0((r) => y(+r[b[0]])).y1((r) => y(+r[b[1]]))).style('fill', luz('b' + i, '#ffd9a0', i ? .14 : .05, i ? .30 : .13)));
  // o.haz: muchas líneas tenues detrás de la serie (las especificaciones, en la Lectura)
  if (o.haz) { const l = d3.line().defined((q) => q[1] != null).x((q) => x(q[0])).y((q) => y(q[1])); svg.append('g').attr('class', 'haz').selectAll('path').data(o.haz).join('path').attr('d', l); }
  if (o.ref != null) svg.append('line').attr('class', 'ref').attr('x1', ml).attr('x2', W - mr).attr('y1', y(o.ref)).attr('y2', y(o.ref));
  // o.marcas: fechas señaladas, [[año con decimales, rótulo, 'izq']]: una línea vertical con su nombre arriba; donde no caben, uno bajo el otro
  (o.marcas || []).forEach(([a, t, l], i) => { const g = svg.append('g').attr('class', 'marca-f'), fin = x(a) > W - mr - 150, der = l === 'izq' || fin; g.append('line').attr('x1', x(a)).attr('x2', x(a)).attr('y1', mt).attr('y2', H - mb); g.append('text').attr('x', x(a) + (der ? -6 : 6)).attr('y', mt + 11 + (fin ? i * 16 : 0)).attr('text-anchor', der ? 'end' : 'start').text(t); });
  series.forEach((s, i) => {
    // o.cortes: los años sin dato interrumpen la línea en vez de unir los extremos
    const pts = o.cortes ? rows : rows.filter((r) => r[s.key] != null); const cut = o.prov != null && o.prov >= 0 ? o.prov : Infinity;
    const ln = d3.line().defined((r) => r[s.key] != null).x((r) => x(r.anio)).y((r) => y(+r[s.key])), col = cols[i];
    if (series.length === 1 && !o.bands && y.domain()[0] === 0) { const g = defs.append('linearGradient').attr('id', `${id}-a`).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1); [[0, .26], [1, 0]].forEach(([p, q]) => g.append('stop').attr('offset', p).attr('stop-color', col).attr('stop-opacity', q));
      svg.append('path').datum(pts).attr('d', d3.area().defined((r) => r[s.key] != null).x((r) => x(r.anio)).y0(H - mb).y1((r) => y(+r[s.key]))).style('fill', `url(#${id}-a)`); }
    const g = svg.append('g').attr('class', 'serie').attr('data-key', s.key), t1 = pts.filter((r) => r.anio < cut);
    [[11, .06], [5, .13]].forEach(([w, a]) => g.append('path').datum(t1).attr('d', ln).attr('class', 'halo').style('stroke', col).style('stroke-width', w).style('stroke-opacity', a));
    g.append('path').datum(t1).attr('d', ln).attr('data-key', s.key).style('stroke', luz(i, col, .5, 1)).style('stroke-width', series.length > 4 ? 1.7 : 2.1);
    if (cut !== Infinity) g.append('path').datum(pts.filter((r) => r.anio >= cut - 1)).attr('d', ln).attr('data-key', s.key).style('stroke', col).style('stroke-width', 1.8).attr('stroke-dasharray', '2,4');
  });
  const vf = o.tipfmt || d3.format(',.2f'), nota = (r) => (o.xlab ? o.xlab(r.anio) + (r.provisional ? ' (provisional)' : '') : String(r.anio));
  const ult = series.map((s) => { const v = rows.filter((r) => r[s.key] != null); return v[v.length - 1]; });
  const cab = series.map((s, i) => { const g = svg.append('g').attr('class', 'cabeza').attr('data-key', s.key); g.append('circle').attr('r', 9).style('fill', cols[i]).style('opacity', .16); g.append('circle').attr('r', 2.9).style('fill', cols[i]); return g; });
  const regla = svg.append('g').attr('class', 'regla').style('display', 'none'); regla.append('line').attr('y1', mt).attr('y2', H - mb); const rt = regla.append('text').attr('y', mt - 4).attr('text-anchor', 'middle');
  // rótulos al final de cada línea
  let rot = null;
  if (ancho) {
    const caja = document.createElement('div'); caja.className = 'finales'; caja.setAttribute('aria-hidden', 'true'); el.append(caja);
    rot = series.map((s, i) => { const d = document.createElement('div'); d.dataset.key = s.key; d.style.setProperty('--c', cols[i]); const b = document.createElement('b'), t = document.createElement('span'); t.textContent = nombres[i]; d.append(b, t); caja.append(d); return { d, b, y0: ult[i] ? y(+ult[i][s.key]) : mt }; });
    rot.forEach((r, i) => { r.b.textContent = ult[i] ? tr(vf(+ult[i][series[i].key])) : '—'; r.h = r.d.offsetHeight + 8; });
    const or = [...rot].sort((a, b) => a.y0 - b.y0); let suelo = 0; or.forEach((r) => { r.y = Math.max(suelo, r.y0 - 17); suelo = r.y + r.h; });
    const sobra = suelo - H; if (sobra > 0) { let techo = H; [...or].reverse().forEach((r) => { r.y = Math.min(r.y, techo - r.h); techo = r.y; }); }
    or.forEach((r) => { r.d.style.transform = `translateY(${Math.round(r.y)}px)`; });
    const k = svg.append('g').attr('class', 'guias'); rot.forEach((r, i) => { if (ult[i]) k.append('path').attr('d', `M${x(ult[i].anio) + 7},${r.y0}H${W - mr + 10}L${W - mr + 22},${r.y + 17}h6`).style('stroke', cols[i]); });
  }
  // o.cabos: en los gráficos angostos, la cifra de esos años y la del último, escrita junto a la línea
  if (!ancho && o.cabos) series.forEach((s, i) => o.cabos.map((a) => rows.find((r) => r.anio === a)).concat(ult[i]).forEach((q) => { if (!q || q[s.key] == null) return; const px = x(q.anio), g = svg.append('g').attr('class', 'cabo');
    if (q !== ult[i]) g.append('circle').attr('cx', px).attr('cy', y(+q[s.key])).attr('r', 2.6).style('fill', cols[i]);
    const ini = px < ml + 30, fin = px > W - 60; g.append('text').attr('x', px + (ini ? 6 : 0)).attr('y', y(+q[s.key]) + (ini || fin ? -13 : 25)).attr('text-anchor', ini ? 'start' : fin ? 'end' : 'middle').style('fill', cols[i]).text(tr(vf(+q[s.key]))); }));
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  const poner = (r) => {   // sitúa las cabezas y las cifras en un año, o en el último dato si r es nulo
    series.forEach((s, i) => { const q = r || ult[i], v = q && q[s.key]; cab[i].style('display', v == null ? 'none' : null); if (v != null) cab[i].attr('transform', `translate(${x(q.anio)},${y(+v)})`); if (rot) rot[i].b.textContent = v == null ? '—' : tr(vf(+v)); });
    regla.style('display', r ? null : 'none'); tip.style('display', 'none'); if (!r) return;
    regla.attr('transform', `translate(${x(r.anio)},0)`); rt.text(nota(r));
    const l = (o.tipExtra ? o.tipExtra(r) : []).concat(rot ? [] : series.map((s) => [s.label, r[s.key]])).filter(([, v]) => v != null); if (!l.length) return;
    tip.style('display', null).text(''); if (!rot) tip.append('div').text(nota(r)).style('font-weight', 600); l.forEach(([a, v]) => tip.append('div').text(`${tr(a)}: ${tr(vf(+v))}`));
    const w = tip.node().offsetWidth, px = x(r.anio); tip.style('left', (px + 14 + w > W - (rot ? mr : 0) ? Math.max(0, px - w - 14) : px + 14) + 'px').style('top', mt + 'px');
  };
  poner(null); let ahora = null;
  const cerca = (a) => rows.reduce((m, r) => (Math.abs(r.anio - a) < Math.abs(m.anio - a) ? r : m), rows[0]);
  svg.attr('tabindex', 0).on('pointermove', (ev) => poner(ahora = cerca(x.invert(d3.pointer(ev)[0])))).on('pointerleave blur', () => poner(ahora = null))
    .on('keydown', (ev) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (!d) return; ev.preventDefault(); const i = ahora ? rows.indexOf(ahora) + d : d > 0 ? 0 : rows.length - 1; poner(ahora = rows[Math.max(0, Math.min(rows.length - 1, i))]); });
}

function bars(id, rows) {
  const el = $(id); if (!el.isConnected) return; el.replaceChildren();
  const W = el.clientWidth || 640, H = W > 820 ? 280 : 210, mb = 24, mt = 10, ml = 34, mr = 8;
  const x = d3.scaleBand().domain(rows.map((r) => r.anio)).range([ml, W - mr]).padding(0.15);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.n)]).nice().range([H - mb, mt]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', tr('Quiebres por año'));
  svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(4));
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.anio).filter((a) => a % 10 === 0)));
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  svg.selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.anio)).attr('width', x.bandwidth()).attr('y', (r) => y(r.n)).attr('height', (r) => y(0) - y(r.n)).attr('rx', 1.5).style('fill', '#ff8f5e')
    .on('pointermove', (ev, r) => tip.style('display', null).text(`${r.anio}: ${r.n} ${tr('cálculos')}`).style('left', Math.min(x(r.anio) + 8, W - 190) + 'px').style('top', '8px'))
    .on('pointerleave', () => tip.style('display', 'none'));
}

function drawSismo(bandas, quiebres) {
  const el = $('sismo'); if (!el.isConnected) return; el.replaceChildren();
  const W = el.clientWidth, H = el.clientHeight, mt = 34, mb = 26, pad = Math.max(20, Math.min(56, W * 0.04));
  const rows = bandas.map((r) => ({ ...r, anio: +r.anio }));
  const x = d3.scaleLinear().domain(d3.extent(rows, (r) => r.anio)).range([pad, W - pad]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.p10), d3.max(rows, (r) => r.p90)]).nice().range([H - mb, mt]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('aria-hidden', 'true');
  svg.append('path').datum(rows).attr('class', 'banda').attr('d', d3.area().curve(d3.curveMonotoneX).x((r) => x(r.anio)).y0((r) => y(r.p10)).y1((r) => y(r.p90)));
  const traza = svg.append('path').datum(rows).attr('class', 'traza').attr('d', d3.line().curve(d3.curveMonotoneX).x((r) => x(r.anio)).y((r) => y(r.p50)));
  // los tres años con más quiebres detectados, separados al menos cinco años entre sí
  const top = []; [...quiebres].sort((a, b) => b.n - a.n).forEach((q) => { if (top.length < 3 && top.every((t) => Math.abs(t.anio - q.anio) >= 5)) top.push(q); });
  const g = svg.selectAll('g.marca-q').data(top).join('g').attr('class', 'marca-q').attr('transform', (q) => `translate(${x(q.anio)},0)`);
  g.append('line').attr('y1', 6).attr('y2', 22); g.append('text').attr('x', 6).attr('y', 18).text((q) => q.anio);
  const dec = rows.map((r) => r.anio).filter((a) => a % 10 === 0);
  svg.selectAll('text.anio').data(dec).join('text').attr('class', 'anio').attr('x', (a) => x(a)).attr('y', H - 8).attr('text-anchor', 'middle').text((a) => a);
  const ult = rows[rows.length - 1];
  svg.append('circle').attr('cx', x(ult.anio)).attr('cy', y(ult.p50)).attr('r', 3.5).style('fill', 'var(--estilete)');
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !drawSismo.hecho) {
    const L = traza.node().getTotalLength();
    traza.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(2600).ease(d3.easeCubicInOut).attr('stroke-dashoffset', 0);
  }
  drawSismo.hecho = true;
}

function indiceActivo() {
  const links = [...document.querySelectorAll('.indice a, .partes li a')]; if (!links.length || !('IntersectionObserver' in window)) return;
  const nav = document.querySelector('.indice, .partes ul');
  const seguir = (a) => { // mantiene a la vista, dentro del índice, la sección activa
    if (nav && nav.parentNode.ver) return nav.parentNode.ver(a);   // franja que se desliza (menu.js)
    if (nav && nav.scrollWidth > nav.clientWidth + 4) nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 40, behavior: 'smooth' });
    if (!nav || nav.scrollHeight <= nav.clientHeight) return;
    const t = a.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    if (t < nav.scrollTop + 40 || t > nav.scrollTop + nav.clientHeight - 60) nav.scrollTop = t - nav.clientHeight / 3; };
  const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => { const on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('activa', on); if (on) seguir(a); }); }), { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('main > section[id]').forEach((s) => obs.observe(s));
}

function barrasFases(id, rows, series) {
  const el = $(id); if (!el.isConnected) return; el.replaceChildren();
  const W = el.clientWidth || 640, H = W > 820 ? 360 : 260, mt = 12, mb = 40, mr = 8;
  const etiquetas = rows.map((r) => `${r.desde}–${r.hasta}`);
  const vals = rows.flatMap((r) => series.map((s) => r[s.key] ?? 0));
  const y = d3.scaleLinear().domain(d3.extent([0, ...vals])).nice().range([H - mb, mt]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', tr('Descomposición de la tasa de ganancia por fases'));
  const gy = svg.append('g').call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('+.2f')));
  let ml = 0; gy.selectAll('text').each(function () { ml = Math.max(ml, this.getComputedTextLength()); }); ml += 12;
  gy.attr('transform', `translate(${ml},0)`); gy.selectAll('.tick line').attr('x2', W - ml - mr);
  const x0 = d3.scaleBand().domain(etiquetas).range([ml, W - mr]).padding(0.22);
  const x1 = d3.scaleBand().domain(series.map((s) => s.key)).range([0, x0.bandwidth()]).padding(0.08);
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x0)).selectAll('text').each(function (t) {   // en columnas angostas, los años en dos líneas
    if (x0.step() < 84) { const e = d3.select(this).text(''), [a, b] = t.split('–'); e.append('tspan').attr('x', 0).text(a + '–'); e.append('tspan').attr('x', 0).attr('dy', '1.15em').text(b); } });
  svg.append('line').attr('x1', ml).attr('x2', W - mr).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--tinta)');
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  const cf = (leyendaDe(el, series.length) || { cols: tonos(series.map((s) => s.label)) }).cols;
  rows.forEach((r, i) => series.forEach((s, j) => {
    const v = r[s.key]; if (v == null) return;
    svg.append('rect').attr('x', x0(etiquetas[i]) + x1(s.key)).attr('width', x1.bandwidth()).attr('y', y(Math.max(0, v))).attr('height', Math.abs(y(v) - y(0))).attr('rx', 1.5).style('fill', cf[j])
      .on('pointermove', () => tip.style('display', null).text(`${etiquetas[i]} · ${s.label}: ${d3.format('+.3f')(v)}`).style('left', Math.min(x0(etiquetas[i]), W - 260) + 'px').style('top', '6px'))
      .on('pointerleave', () => tip.style('display', 'none'));
  }));
}

function drawCT(CT) {
  const I = CT.indicadores, F = CT.fases;
  const desde = (keys) => I.filter((r) => keys.some((k) => r[k] != null));
  const graf = (id, lid, ser, o = {}) => { const rows = desde(ser.map((x) => x[0])); legend(lid, ser.map((x) => x[1])); lineChart(id, rows, ser.map(([key, label]) => ({ key, label })), o); };
  const pct = { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT };
  set('ct-cortes', CT.cortes.join(', '));
  const fr = F.filter((r) => r.variante === 'por ramas'), fi = F.filter((r) => r.variante === 'intra-rama');
  legend('l-ct-fases', ['Tasa de plusvalor e', 'Composición K/V (con signo invertido)', 'Cambio de la tasa (Δ ln r)']);
  barrasFases('c-ct-fases', fr, [{ key: 'aporte_explotacion', label: 'e' }, { key: 'aporte_composicion', label: 'K/V' }, { key: 'dln_tasa', label: 'Δ ln r' }]);
  legend('l-ct-fases-i', ['Tasa de plusvalor e', 'Composición técnica (signo invertido)', 'Precio relativo del capital (signo invertido)', 'Cambio de la tasa (Δ ln r)']);
  barrasFases('c-ct-fases-i', fi, [{ key: 'aporte_explotacion', label: 'e' }, { key: 'aporte_comp_tecnica', label: 'técnica' }, { key: 'aporte_precio_relativo', label: 'precio relativo' }, { key: 'dln_tasa', label: 'Δ ln r' }]);
  const tb = $('t-ct-fases'); tb.replaceChildren();
  F.forEach((r) => { const tr = document.createElement('tr'); [r.variante, `${r.desde}–${r.hasta}`, (r.cambio_tasa_pct > 0 ? '+' : '') + f1(r.cambio_tasa_pct) + PCT, d3.format('+.3f')(r.aporte_explotacion), d3.format('+.3f')(r.aporte_composicion), r.aporte_comp_tecnica == null ? '—' : d3.format('+.3f')(r.aporte_comp_tecnica), r.aporte_precio_relativo == null ? '—' : d3.format('+.3f')(r.aporte_precio_relativo)].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
  graf('c-ct-a', 'l-ct-a', [['productividad_hora_idx', 'Producto por hora (1972 = 100)'], ['remuneracion_real_hora_idx', 'Remuneración real por hora (1972 = 100)']], { tipfmt: d3.format('.1f') });
  graf('c-ct-a2', 'l-ct-a2', [['pluriempleo_pct_ocupados', 'EE.UU.: ocupados con más de un empleo'], ['tiempo_parcial_involuntario_pct', 'EE.UU.: tiempo parcial por razones económicas']], pct);
  const tm = $('t-ct-fm'); if (tm) { tm.replaceChildren(); (CT.fases_multiverso || []).forEach((r) => { const tr = document.createElement('tr'); const g = (a, b, c) => `${d3.format('+.3f')(b)} (${d3.format('+.2f')(a)} a ${d3.format('+.2f')(c)})`;
    [r.variante, `${r.desde}–${r.hasta}`, g(r.aporte_e_p10, r.aporte_e_mediana, r.aporte_e_p90), g(r.aporte_kv_p10, r.aporte_kv_mediana, r.aporte_kv_p90), f0(r.pct_tasa_sube) + PCT, r.pct_composicion_sube > 0 ? f0(r.pct_e_compensa) + PCT : '—'].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tm.append(tr); }); }
  graf('c-ct-b', 'l-ct-b', [['salario_real_obreros_produccion', 'Salario real por hora de los obreros de producción (USD de 2017)']], { tipfmt: (v) => d3.format('.2f')(v) + ' USD' });
  graf('c-ct-c', 'l-ct-c', [['composicion_tecnica_idx', 'Composición técnica: capital real por hora productiva'], ['precio_capital_sobre_salario_idx', 'Precio del capital / salario por hora'], ['precio_relativo_inversion_idx', 'Precio de la inversión / precio del consumo']], { tipfmt: d3.format('.1f'), ref: 100 });
  graf('c-ct-d', 'l-ct-d', [['tasa_empleo_25_54_pct', 'EE.UU.: tasa de empleo de 25 a 54 años'], ['empleo_vulnerable_mundial_pct', 'Mundo: empleo vulnerable (cuenta propia y familiar)'], ['subempleo_u6_pct', 'EE.UU.: subutilización laboral (U-6)'], ['desempleo_mundial_pct', 'Mundo: desempleo']], pct);
  graf('c-ct-e', 'l-ct-e', [['ganancias_del_resto_del_mundo_pct', 'Ganancias recibidas del resto del mundo / ganancias corporativas de EE.UU.'], ['comercio_mundial_pct_pib', 'Comercio mundial / PIB mundial']], pct);
  graf('c-ct-e2', 'l-ct-e2', [['transferencia_horas_altos_ingresos_mmh', 'Países de altos ingresos'], ['transferencia_horas_eeuu_mmh', 'EE.UU.'], ['transferencia_horas_china_mmh', 'China'], ['transferencia_horas_india_mmh', 'India']], { tipfmt: (v) => d3.format(',.0f')(v) + ' mil millones de h', ref: 0 });
  graf('c-ct-f2', 'l-ct-f2', [['acciones_nfc_valor_mercado_pct_pib', 'Valor de mercado de las acciones de las no financieras / PIB'], ['deuda_nfc_pct_pib', 'Deuda de las no financieras / PIB']], pct);
  graf('c-ct-f', 'l-ct-f', [['ganancias_financieras_pct_domesticas', 'Ganancias financieras / ganancias corporativas domésticas'], ['intereses_netos_pct_excedente_nfc', 'Intereses netos / excedente neto (no financieras)'], ['dividendos_pct_ganancia_neta_nfc', 'Dividendos / ganancia después de impuestos (no financieras)'], ['emision_neta_acciones_pct_va_nfc', 'Emisión neta de acciones / valor agregado (no financieras)']], { ...pct, ref: 0 });
}

// Seis lecturas del debate: series, cifras de las tarjetas, tabla y resaltado de líneas
const REFS = [['nfc_ebe_cc', 'No financiero, costo corriente (tipo Duménil-Lévy)'], ['corp_ebe_hc', 'Corporativo, costo histórico (tipo Kliman)'],
  ['emp_todo_cc', 'Empresarial, todo productivo (línea de base)'], ['emp_ramas_cc', 'Plusvalor ampliado por ramas (tipo Shaikh-Tonak)'],
  ['emp_intra_cc', 'Plusvalor ampliado intra-rama, desde 1964 (tipo Moseley)'], ['emp_ramas_cv', 'Plusvalor por ramas sobre c + v (tipo Roberts-Carchedi)']];
function drawLecturas(ref, masa, mtasas, decadas) {
  const en = (k, a) => { const r = ref.find((q) => q.anio === a); return r ? r[k] : null; };
  const ult = (k) => { const v = ref.filter((q) => q[k] != null); return v[v.length - 1]; };
  const p1 = (v) => (v == null ? '—' : f1(v));
  const fin = ref[ref.length - 1].anio;
  document.querySelectorAll('.lx-fin').forEach((e) => { e.textContent = fin; });
  set('lx-ra-48', p1(en('emp_ramas_cc', 1948))); set('lx-ra-82', p1(en('emp_ramas_cc', 1982))); set('lx-ra-u', p1(ult('emp_ramas_cc').emp_ramas_cc) + ` % en ${fin}`);
  set('lx-in-82', p1(en('emp_intra_cc', 1982)));
  const inMax = ref.filter((q) => q.emp_intra_cc != null).reduce((a, b) => (b.emp_intra_cc > a.emp_intra_cc ? b : a));
  set('lx-in-max', `${f1(inMax.emp_intra_cc)} % en ${inMax.anio}`); set('lx-in-u', p1(ult('emp_intra_cc').emp_intra_cc));
  set('lx-dl-65', p1(en('nfc_ebe_cc', 1965))); set('lx-dl-82', p1(en('nfc_ebe_cc', 1982))); set('lx-dl-u', p1(ult('nfc_ebe_cc').nfc_ebe_cc) + ` % en ${fin}`);
  set('lx-dl-rec', d3.format('+.0f')((ult('nfc_ebe_cc').nfc_ebe_cc / en('nfc_ebe_cc', 1982) - 1) * 100) + PCT);
  const klMax = ref.filter((q) => q.anio < 1970).reduce((a, b) => (b.corp_ebe_hc > a.corp_ebe_hc ? b : a));
  set('lx-kl-max', `${f1(klMax.corp_ebe_hc)} % en ${klMax.anio}`); set('lx-kl-19', p1(en('corp_ebe_hc', 2019))); set('lx-kl-u', p1(ult('corp_ebe_hc').corp_ebe_hc));
  set('lx-cv-48', p1(en('emp_ramas_cv', 1948))); set('lx-cv-u', p1(ult('emp_ramas_cv').emp_ramas_cv) + ` % en ${fin}`);
  const w = mtasas.filter((r) => r.neta_K_con != null), w07 = w.find((r) => r.anio === 2007), wz = w[w.length - 1];
  set('lx-w-07', w07 ? f1(w07.neta_K_con) : '—'); set('lx-w-u', `${f1(wz.neta_K_con)} % en ${wz.anio}`);
  const mi = masa.filter((r) => r.e_intra != null), mz = masa[masa.length - 1];
  set('lx-e72', `${f2(mi[0].e_intra)} en ${mi[0].anio}`); set('lx-eu', `${f2(mi[mi.length - 1].e_intra)} en ${mi[mi.length - 1].anio}`);
  const kv = (a) => { const r = masa.find((q) => q.anio === a); return r ? f2(r.kv_ramas) : '—'; };
  set('lx-kv82', kv(1982)); set('lx-kv00', kv(2000)); set('lx-kvu', `${f2(mz.kv_ramas)} en ${mz.anio}`);
  set('lx-dec-rob', String(decadas.filter((r) => r.clase.startsWith('robusto')).length)); set('lx-dec-n', String(decadas.length));
  const tb = $('t-lect');
  if (tb) {
    tb.replaceChildren();
    REFS.forEach(([k, l]) => {
      const u = ult(k), b = en(k, 1982); const tr = document.createElement('tr');
      [l, p1(en(k, 1948)), p1(en(k, 1965)), p1(b), p1(en(k, 2007)), `${p1(u[k])} (${u.anio})`, b ? d3.format('+.0f')((u[k] / b - 1) * 100) + PCT : '—']
        .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); });
      tb.append(tr);
    });
  }
  const arts = [...document.querySelectorAll('article.lectura')];
  const idx = Object.fromEntries(REFS.map(([k], i) => [k, i]));
  let fija = null;
  const marcar = (a) => {
    const ks = a && a.dataset.series ? a.dataset.series.split(',') : null;
    d3.select('#c-ref').selectAll('.serie, .cabeza, .finales > div').style('opacity', function () { return !a || !ks || ks.includes(this.dataset.key) ? 1 : 0.13; })
      .style('stroke-width', function () { return a && ks && ks.includes(this.dataset.key) ? 3.2 : 2; });
    arts.forEach((x) => x.classList.toggle('activa', x === a));
  };
  arts.forEach((a) => {
    const k = (a.dataset.series || '').split(',')[0];
    a.style.borderLeftColor = k in idx ? tonos(REFS.map((s) => s[1]))[idx[k]] : 'var(--tinta)';
    a.onmouseenter = a.onfocus = () => { if (!fija) marcar(a); };
    a.onmouseleave = a.onblur = () => { if (!fija) marcar(null); };
    a.onclick = () => { fija = fija === a ? null : a; marcar(fija || a); };
    // En pantallas angostas el gráfico queda lejos de las tarjetas: un botón fija la lectura y lleva al gráfico.
    if (!a.querySelector('.ver-grafico') && $('c-ref')) {
      const ing = document.documentElement.lang.startsWith('en');
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'ver-grafico';
      bt.textContent = ing ? 'See these series in the chart ↑' : 'Ver estas series en el gráfico ↑';
      bt.onclick = (ev) => { ev.stopPropagation(); fija = a; marcar(a); $('c-ref').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      a.append(bt);
    }
  });
}

// Fuerzas productivas y tiempo disponible
function drawFZ(F) {
  if (!F || !F.eeuu || !F.eeuu.length) return;
  $('fuerzas').hidden = false;
  const U = F.eeuu, a = U[0], z = U[U.length - 1], dsc = F.desc, h = (v) => f1(v) + ' h';
  document.querySelectorAll('.fz-ini').forEach((e) => { e.textContent = a.anio; });
  document.querySelectorAll('.fz-fin').forEach((e) => { e.textContent = z.anio; });
  set('fz-niv', h(z.necesario_nivel_inicial_h)); set('fz-nec', h(z.necesario_efectivo_h));
  set('fz-lib', h(dsc.liberado_h)); set('fz-plus-pct', f0(dsc.plustrabajo_pct) + PCT); set('fz-cons-pct', f0(dsc.consumo_pct) + PCT); set('fz-jor', '0 h');
  const s1 = [['necesario_efectivo_h', 'Trabajo necesario efectivo'], ['necesario_nivel_inicial_h', `Tiempo que bastaría para el salario real de ${a.anio}`], ['plustrabajo_h', 'Plustrabajo']];
  if (z.necesario_nivel_inicial_pce_h != null) {
    s1.splice(2, 0, ['necesario_nivel_inicial_pce_h', `Ídem, con los precios del consumo (PCE)`]);
    set('fz-niv-pce', h(z.necesario_nivel_inicial_pce_h)); set('fz-cons-pce-pct', f0(dsc.consumo_pce_pct) + PCT); set('fz-plus-pce-pct', f0(dsc.plustrabajo_pce_pct) + PCT);
  }
  if (dsc.jornada_tc_fin != null) {
    ['', '-b'].forEach((s) => {
      set('fz-jtc' + s, h(dsc.jornada_tc_fin)); set('fz-jtc0' + s, h(dsc.jornada_tc_inicio)); set('fz-jtc-a0' + s, String(dsc.jornada_tc_anio_inicio));
      set('fz-jtc-plus' + s, h(dsc.plustrabajo_jornada_tc_fin)); set('fz-jtc-plus0' + s, h(dsc.plustrabajo_jornada_tc_inicio));
    });
  }
  legend('l-fz', s1.map((x) => x[1]));
  lineChart('c-fz', U, s1.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + ' h', tipfmt: (v) => d3.format('.1f')(v) + ' h', aria: 'Tiempo liberado por la fuerza productiva en EE.UU.' });
  const tb = $('t-fz');
  if (tb) {
    tb.replaceChildren();
    [['Tiempo liberado respecto de ' + a.anio, dsc.liberado_h, 100], ['convertido en plustrabajo', dsc.plustrabajo_h, dsc.plustrabajo_pct],
      ['convertido en más consumo obrero', dsc.consumo_h, dsc.consumo_pct], ['convertido en una jornada laboral normal más corta', dsc.jornada_h, 0]]
      .forEach(([l, v, p]) => { const tr = document.createElement('tr'); [l, f1(v), f0(p) + PCT].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
  }
  const M = F.mundo || [];
  if (M.length) {
    const m = M[M.length - 1];
    document.querySelectorAll('.fz-wfin').forEach((e) => { e.textContent = m.anio; });
    set('fz-wmin', f0(m.min_productivo_dia) + ' min'); set('fz-wnec', f0(m.min_necesario_dia) + ' min'); set('fz-wpct', f1(m.poblacion_pct_mundo) + PCT);
    const s2 = [['min_productivo_dia', 'Trabajo productivo'], ['min_plustrabajo_dia', 'de él, plustrabajo'], ['min_necesario_dia', 'de él, trabajo necesario']];
    if (m.min_socialmente_necesario_dia != null) { s2.push(['min_socialmente_necesario_dia', 'Productivo + educación y salud públicas']); set('fz-wsoc', f0(m.min_socialmente_necesario_dia) + ' min'); set('fz-wpub', f0(m.min_educacion_salud_publicas_dia) + ' min'); }
    legend('l-fzw', s2.map((x) => x[1]));
    lineChart('c-fzw', M, s2.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + ' min', tipfmt: (v) => d3.format('.0f')(v) + ' min', prov: (M.find((r) => r.poblacion_extrapolada) || {}).anio ?? -1, aria: 'Minutos diarios de trabajo productivo por habitante' });
  }
}

// Auditoría, bloque B: supuestos del plusvalor (B3 y B4 en la medición central desde el 24 nov. 2026)
function drawBB(B) {
  if (!B || !B.eeuu || !B.eeuu.length) return;
  $('supuestos').hidden = false;
  const E = B.eeuu, z = E[E.length - 1], e72 = E.find((r) => r.anio === 1972) || E[0], e48 = E[0];
  document.querySelectorAll('.bb-fin').forEach((e) => { e.textContent = z.anio; });
  set('bb-fh', f1(z.desplazado_pct_pv_b) + PCT); set('bb-fh48', f1(e48.desplazado_pct_pv_b) + PCT);
  set('bb-sup', f0(z.supervision_pct_v_ramas) + PCT); set('bb-sup72', f0(e72.supervision_pct_v_ramas) + PCT);
  set('bb-ec', f2(z.e_c)); set('bb-ec0', f2(z.e_c_cuentas));
  const s1 = [['r_b', 'Por ramas, pv/(c + v) (central)'], ['r_b_cuentas', 'Por ramas, con los pagos de los hogares'], ['r_c', 'Intra-rama, pv/(c + v) (central)'], ['r_c_cuentas', 'Intra-rama, con los pagos de los hogares']];
  legend('l-bb', s1.map((x) => x[1]));
  lineChart('c-bb', E, s1.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Tasa de ganancia de EE.UU. con y sin los servicios financieros que pagan los hogares' });
  const s2 = [['desplazado_pct_pv_b', 'Plusvalor desplazado desde los salarios hacia las finanzas / plusvalor según las cuentas (por ramas)'], ['supervision_pct_v_ramas', 'Remuneración que no es de obreros de producción y no supervisores / v por ramas']];
  legend('l-bb2', s2.map((x) => x[1]));
  lineChart('c-bb2', E, s2.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Explotación secundaria y supervisión' });
  // B2 por ocupaciones (OEWS, 2002–): tasa de plusvalor entre las dos cotas y composición de la masa salarial
  const O = E.filter((r) => r.e_b2_tope != null);
  if (O.length) {
    const s4 = [['e_b', 'Por ramas (todos los asalariados de las ramas productivas)'], ['e_b2_tope', 'Por ocupaciones: dirección técnica productiva hasta el salario de los técnicos'], ['e_b2_estricto', 'Por ocupaciones: toda la dirección técnica improductiva'], ['e_c', 'Intra-rama (obreros de producción y no supervisores)']];
    legend('l-b2', s4.map((x) => x[1]));
    lineChart('c-b2', O, s4.map(([key, label]) => ({ key, label })), { yfmt: d3.format('.1f'), tipfmt: f2, aria: 'Tasa de plusvalor de EE.UU. con el criterio por ocupaciones' });
    const o = O[O.length - 1], o0 = O[0];
    document.querySelectorAll('.b2-fin').forEach((e) => { e.textContent = o.anio; }); document.querySelectorAll('.b2-a0').forEach((e) => { e.textContent = o0.anio; });
    set('b2-etc', f2(o.e_b2_tope)); set('b2-eec', f2(o.e_b2_estricto));
    set('b2-et', f2(o.e_b2_tope)); set('b2-ee', f2(o.e_b2_estricto)); set('b2-eb', f2(o.e_b)); set('b2-ec', f2(o.e_c));
    set('b2-pt', f0(o.b2_productivo_tope_pct) + PCT); set('b2-pe', f0(o.b2_productivo_estricto_pct) + PCT); set('b2-pc', f0(100 - o.supervision_pct_v_ramas) + PCT);
    set('b2-et0', f2(o0.e_b2_tope)); set('b2-rt', f1(o.r_b2_tope) + PCT); set('b2-re', f1(o.r_b2_estricto) + PCT);
    const tb = $('t-b2');
    if (tb) {
      tb.replaceChildren();
      const filas = [
        ['Obreros, técnicos, ingenieros y demás ocupaciones sin mando', 'Productivo', o.b2_productivo_estricto_pct, o0.b2_productivo_estricto_pct],
        ['Dirección técnica de la producción, hasta el salario de los técnicos', 'Productivo (variante con tope)', o.b2_direccion_tecnica_pct - o.b2_direccion_excedente_pct, o0.b2_direccion_tecnica_pct - o0.b2_direccion_excedente_pct],
        ['Dirección técnica, excedente sobre ese salario', 'Plusvalor (salario de dirección)', o.b2_direccion_excedente_pct, o0.b2_direccion_excedente_pct],
        ['Supervisores directos', 'Improductivo (vigilancia)', o.b2_vigilancia_pct, o0.b2_vigilancia_pct],
        ['Guardias de seguridad', 'Improductivo (vigilancia de la propiedad)', o.b2_guardias_pct, o0.b2_guardias_pct],
        ['Recursos humanos y relaciones laborales', 'Improductivo (vigilancia)', o.b2_rrhh_pct, o0.b2_rrhh_pct],
        ['Ventas, compras, finanzas y contabilidad', 'Improductivo (circulación)', o.b2_circulacion_pct, o0.b2_circulacion_pct],
        ['Alta dirección', 'Improductivo', o.b2_alta_direccion_pct, o0.b2_alta_direccion_pct],
        ['Administración general', 'Improductivo', o.b2_administracion_pct, o0.b2_administracion_pct]];
      filas.forEach((f) => { const fila = document.createElement('tr');
        [tr(f[0]), tr(f[1]), f1(f[3]) + PCT, f1(f[2]) + PCT].forEach((t) => { const td = document.createElement('td'); td.textContent = t; fila.append(td); }); tb.append(fila); });
    }
  }
  const zs = [...E].reverse().find((r) => r.ssn_pct_remuneracion != null);
  if (zs) {
    set('bb-ssn', d3.format('+.1f')(zs.ssn_pct_remuneracion) + PCT); set('bb-essn', f2(zs.e_c_ssn)); set('bb-ec2', f2(zs.e_c));
    legend('l-bb3', ['Salario social neto / remuneración de los asalariados']);
    lineChart('c-bb3', E.filter((r) => r.ssn_pct_remuneracion != null), [{ key: 'ssn_pct_remuneracion', label: 'Salario social neto / remuneración' }], { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('+.1f')(v) + PCT, aria: 'Salario social neto de EE.UU.' });
  }
  const M = B.mundo || [], tb = $('t-bbm');
  if (M.length && tb) {
    tb.replaceChildren();
    const anios = [...new Set(M.map((r) => r.anio))].sort(); const sel = [anios[0], 2014, anios[anios.length - 1]].filter((a, i, x) => anios.includes(a) && x.indexOf(a) === i);
    const vars = [...new Set(M.map((r) => r.variante))], cen = vars[0];
    vars.forEach((v) => { const tr = document.createElement('tr'); const cel = [v];
      sel.forEach((a) => { const r = M.find((q) => q.anio === a && q.variante === v); cel.push(r ? `${f0(r.plustrabajo_mmh)} (e = ${f2(r.e_horas)})` : '—'); });
      const u = M.find((q) => q.anio === sel[sel.length - 1] && q.variante === v), b = M.find((q) => q.anio === sel[sel.length - 1] && q.variante === cen);
      cel.push(u && b ? d3.format('+.1f')((u.plustrabajo_mmh / b.plustrabajo_mmh - 1) * 100) + PCT : '—');
      cel.forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
    set('bb-a0', String(sel[0])); set('bb-a1', String(sel[1])); set('bb-a2', String(sel[2]));
  }
}

// Robustez de la masa mundial neta frente a la depreciación de China e India
function drawRN(R) {
  if (!R || !R.serie || !R.serie.length) return;
  $('rn-bloque').hidden = false;
  const vars = [...new Set(R.serie.map((r) => r.variante))];
  const filas = {}; R.serie.forEach((r) => { (filas[r.anio] = filas[r.anio] || { anio: r.anio })[r.variante] = r.plustrabajo_neto_mmh; });
  const datos = Object.values(filas).sort((a, b) => a.anio - b.anio);
  legend('l-rn', vars);
  lineChart('c-rn', datos, vars.map((k) => ({ key: k, label: k })), { yfmt: (v) => d3.format(',.0f')(v), tipfmt: (v) => d3.format(',.0f')(v), aria: 'Masa mundial neta de plustrabajo con distintas estimaciones de la depreciación de China e India' });
  const tb = $('t-rn');
  if (tb) { tb.replaceChildren(); R.resumen.forEach((r) => { const tr = document.createElement('tr');
    [r.variante, f0(r.m2000), f0(r.m2018), `${f0(r.mfin)} (${r.anio_fin})`, d3.format('+.0f')(r.cambio_2000_2018_pct) + PCT, d3.format('+.1f')(r.cambio_2018_fin_pct) + PCT]
      .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); }); }
  const ext = R.resumen.reduce((a, r) => [Math.min(a[0], r.cambio_2018_fin_pct), Math.max(a[1], r.cambio_2018_fin_pct)], [Infinity, -Infinity]);
  set('rn-rango', `entre ${d3.format('+.1f')(ext[0])} % y ${d3.format('+.1f')(ext[1])} %`);
}

// Replicación de las series de los autores con los datos vigentes (F1.2)
function drawRP(P) {
  if (!P || !P.serie || !P.serie.length) return;
  $('replicacion').hidden = false;
  const s1 = [['st_r_ramas_i', 'Shaikh y Tonak: tasa marxiana (por ramas)'], ['mo_r_i', 'Moseley: tasa convencional (desde 1964)'], ['kl_pat_i', 'Kliman: ganancia antes de impuestos, costo histórico'],
    ['dl_rb_i', 'Duménil y Lévy: tasa amplia, sociedades'], ['ro_hc_i', 'Roberts: toda la economía, costo histórico']];
  legend('l-rp', s1.map((x) => x[1]));
  lineChart('c-rp', P.serie, s1.map(([key, label]) => ({ key, label })), { ref: 100, yfmt: (v) => v, tipfmt: (v) => d3.format('.0f')(v), aria: 'Series de cinco autores reconstruidas con los datos vigentes, índice 1982 = 100' });
  const tb = $('t-rp');
  if (tb) {
    tb.replaceChildren();
    const cocientes = ['st_e', 'st_e_ramas', 'mo_rs', 'mo_cc', 'mo_uf', 'mo_us'];
    const fmt = (r, v) => (v == null ? '—' : r.tipo === 'nivel' ? (cocientes.includes(r.serie) ? f2(v) : f1(v * 100) + PCT) : d3.format('+.1f')(r.tipo === 'razon' ? v - 100 : v) + PCT);
    P.contraste.filter((r) => r.reconstruido != null).forEach((r) => { const tr = document.createElement('tr');
      [r.autor, r.medida, r.tramo, fmt(r, r.publicado), fmt(r, r.reconstruido), r.juicio, r.fuente].forEach((x) => { const td = document.createElement('td'); td.textContent = x; tr.append(td); }); tb.append(tr); });
  }
  const T = Object.fromEntries(P.tendencias.map((r) => [r.serie, r]));
  const pc = (v) => d3.format('+.0f')(v) + PCT;
  if (T.ro_hc) { set('rp-ro-6582', pc(T.ro_hc.cambio_1965_1982)); set('rp-ro-8297', pc(T.ro_hc.cambio_1982_1997)); set('rp-ro-cc-6582', pc(T.ro_cc.cambio_1965_1982)); set('rp-ro-cc-8297', pc(T.ro_cc.cambio_1982_1997)); }
  if (T.dl_rb) { set('rp-dl-6582', pc(T.dl_rb.cambio_1965_1982)); set('rp-dl-8297', pc(T.dl_rb.cambio_1982_1997)); }
  if (T.kl_pi) { set('rp-kl-pi', pc(T.kl_pi.cambio_1982_1997)); set('rp-kl-tp', pc(T.kl_tp.cambio_1982_1997)); set('rp-kl-pat', pc(T.kl_pat.cambio_1982_1997)); }
  if (T.st_e) { set('rp-st-e82', f2(T.st_e.v1982)); set('rp-st-eu', f2(T.st_e.final)); set('rp-fin', String(T.st_e.hasta)); }
  const c = (s, tr) => P.contraste.find((r) => r.serie === s && r.tramo === tr);
  const k78 = c('kl_pat', '1978'), k01 = c('kl_pat', '2001'), d82 = c('dl_rb', '1982–2000'), m77 = c('mo_r', '1977'), u77 = c('mo_uf', '1977');
  if (k78) { set('rp-kl78', f1(k78.reconstruido * 100) + PCT); set('rp-kl01', f1(k01.reconstruido * 100) + PCT); }
  if (d82) set('rp-dl-rec', f0(d82.reconstruido - 100) + PCT);
  if (m77) { set('rp-mo77', f1(m77.reconstruido * 100) + PCT); set('rp-uf77', f2(u77.reconstruido)); }
}

let D = {};
function draw() {
  const { meta, bandas, ref, quiebres, decadas, masa, mtasas, mmasa, trim, sens } = D;
  set('m-act', meta.actualizado); set('m-fin', meta.eeuu_fin); set('m-wfin', meta.mundo_fin); set('m-n', meta.eeuu_n);
  set('m-n2', meta.eeuu_n); set('m-nintra', meta.eeuu_n_intra); set('m-ntot', meta.eeuu_n + (meta.eeuu_n_intra || 0));
  const last = bandas[bandas.length - 1], b82 = bandas.find((r) => r.anio === 1982);
  set('k-med', f1(last.p50)); set('k-med82', f1(b82.p50));
  const mi = masa.filter((r) => r.e_intra != null);
  set('k-e', f2(mi[mi.length - 1].e_intra)); set('k-e72', f2(mi.find((m) => m.anio === 1972).e_intra));
  set('k-masa', f0(masa[masa.length - 1].masa_ramas)); set('k-masa48', f0(masa[0].masa_ramas));
  const cn = mmasa.filter((r) => r.china_pct_K != null);
  set('k-cn', f1(cn[cn.length - 1].china_pct_K) + PCT); set('k-cn00', f1(mmasa.find((r) => r.anio === 2000).china_pct_K) + PCT);
  lineChart('c-bandas', bandas, [{ key: 'p50', label: 'Mediana' }], { bands: [['p10', 'p90'], ['p25', 'p75']], ref: 100, tipfmt: d3.format('.1f'), aria: 'Abanico de los cálculos de la tasa de ganancia de EE.UU.', tipExtra: (r) => [['P90', r.p90], ['P75', r.p75], ['P25', r.p25], ['P10', r.p10]] });
  legend('l-ref', REFS.map((s) => s[1]));
  lineChart('c-ref', ref, REFS.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Seis medidas de la tasa de ganancia de EE.UU., a la manera de las corrientes del debate' });
  drawLecturas(ref, masa, mtasas, decadas);
  set('m-trim', meta.eeuu_trim_fin);
  const tr = trim.map((r, i) => ({ ...r, anio: i, t: r.trimestre }));
  const trS = [['nfc_ebe', 'No financiero, excedente neto'], ['nfc_despues_imp', 'No financiero, después de impuestos'], ['corp_ebe', 'Corporativo total, excedente neto']];
  legend('l-trim', trS.map((x) => x[1]));
  lineChart('c-trim', tr, trS.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, xlab: (i) => (tr[Math.round(i)] || {}).t, prov: tr.findIndex((r) => r.provisional), aria: 'Tasa de ganancia corporativa trimestral' });
  bars('c-quiebres', quiebres);
  const ts = $('t-sens'); ts.replaceChildren();
  sens.forEach((r) => { const tr2 = document.createElement('tr'); [r.configuracion, String(r.quiebres_medios), r.anios_mas_frecuentes].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr2.append(td); }); ts.append(tr2); });
  const tb = $('t-dec'); tb.replaceChildren();
  // «1940s → 1950s» son en realidad 1948–1949 y 1950–1959: se escriben los años que entran en cada promedio
  const tramoDec = (t) => t.replace(/–(\d{2})$/, '–20$1').replace(/(\d{4})s/g, (_, d) => `${Math.max(+d, bandas[0].anio)}–${Math.min(+d + 9, last.anio)}`);
  decadas.forEach((r) => { const tr = document.createElement('tr'); const c = r.clase.includes('baja') ? 'down' : r.clase.includes('sube') ? 'up' : 'dep';
    [[tramoDec(r.tramo)], [f1(r.pct_baja) + PCT], [r.clase, c]].forEach(([t, k]) => { const td = document.createElement('td'); td.textContent = t; if (k) td.className = k; tr.append(td); }); tb.append(tr); });
  legend('l-masa', ['Por ramas (desde 1948)', 'Corrección intra-rama (desde 1964)']);
  lineChart('c-masa', masa, [{ key: 'masa_ramas', label: 'Por ramas' }, { key: 'masa_intra', label: 'Intra-rama' }], { tipfmt: d3.format(',.0f'), aria: 'Masa de plusvalor en poder de compra' });
  lineChart('c-e', masa, [{ key: 'e_ramas', label: 'Por ramas' }, { key: 'e_intra', label: 'Intra-rama' }], { yfmt: d3.format('.1f'), aria: 'Tasa de plusvalor' });
  // rotación del capital variable (variante): r = S/K, S/(K + v·τ) y S/(K + V)
  if (masa.length && masa[masa.length - 1].r_ramas_rot != null) {
    const ROT = [['r_ramas_k', 'Por ramas, S/K (sin capital variable)'], ['r_ramas_rot', 'Por ramas, S/(K + v·τ) (con rotación)'], ['r_ramas_kv', 'Por ramas, S/(K + V) (una rotación al año)'], ['r_intra_rot', 'Intra-rama, S/(K + v·τ) (desde 1964)']];
    legend('l-rot', ROT.map((x) => x[1]));
    lineChart('c-rot', masa, ROT.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Tasa de ganancia con la rotación del capital variable' });
    const rr = masa.filter((r) => r.rotaciones != null), r0 = rr[0], r1 = rr[rr.length - 1];
    set('k-rot0', f1(r0.rotaciones)); set('k-rot1', f1(r1.rotaciones)); set('k-rot-a0', r0.anio); set('k-rot-a1', r1.anio);
    const m0 = masa[0], m1 = masa[masa.length - 1];
    set('k-rrot48', f1(m0.r_ramas_rot) + PCT); set('k-rrot25', f1(m1.r_ramas_rot) + PCT);
    set('k-rk25', f1(m1.r_ramas_k) + PCT); set('k-rkv25', f1(m1.r_ramas_kv) + PCT);
  }
  set('m-wsrc', `${meta.mundo_fuente}. ${meta.mundo_nbal} países con datos continuos desde 1960 (de ${meta.mundo_n}). Ponderación por stock de capital. Tasas en %.`);
  const wk = Object.keys(mtasas[0]).filter((k) => k !== 'anio');
  const name = { bruta: 'Bruta', neta: 'Neta de depreciación', irr: 'Tasa interna de retorno (PWT)' };
  const wl = wk.map((k) => `${name[k.split('_')[0]]}, ${k.endsWith('con') ? 'con' : 'sin'} China`);
  legend('l-mundo', wl);
  lineChart('c-mundo', mtasas, wk.map((k, i) => ({ key: k, label: wl[i] })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Tasa mundial de ganancia' });
  legend('l-wmasa', ['Masa mundial de ganancia bruta (billones USD 2021)', 'Sin China']);
  lineChart('c-wmasa', mmasa, [{ key: 'masa_mundial', label: 'Mundial' }, { key: 'masa_sin_china', label: 'Sin China' }], { height: 220, tipfmt: d3.format(',.1f'), aria: 'Masa mundial de ganancia' });
}

function drawHM(H, Pz, meta) {
  $('horas-mundo').hidden = false;
  const k = (v, c) => `__educación y salud ${v}__${c}`, K = k('públicas fuera', 'con China');
  const z = H[H.length - 1], a = H[0], b = H.find((r) => r.anio === Pz.base_wiod) || a;
  set('hm-fin', z.anio); document.querySelectorAll('.hm-fin').forEach((e) => { e.textContent = z.anio; });
  document.querySelectorAll('.hm-base0').forEach((e) => { e.textContent = Pz.base_wiod; });
  document.querySelectorAll('.hm-base1').forEach((e) => { e.textContent = Pz.base_wiod + 1; });
  set('hm-np', String(Pz.n_paises || '—')); set('hm-base', Pz.base_wiod);
  set('hm-nocde', String((Pz.fuentes_e || {})['OCDE por rama'] || 0));
  set('hm-n', f0(z['obreros_mill' + K])); set('hm-n14', f0(b['obreros_mill' + K]));
  set('hm-masa', f0(z['plustrabajo_mmh' + K])); set('hm-masa0', f0(a['plustrabajo_mmh' + K])); set('hm-masa14', f0(b['plustrabajo_mmh' + K]));
  set('hm-masan', f0(z['plustrabajo_neto_mmh' + K])); set('hm-masan0', f0(a['plustrabajo_neto_mmh' + K]));
  set('hm-e', f2(z['e_horas' + K]) + ' · ' + f2(z['e_horas_neta' + K]));
  set('hm-cn', f1(z['pct_china' + K]) + PCT); set('hm-in', f1(z['pct_india' + K]) + PCT);
  const ser = [['plustrabajo_mmh' + K, 'Bruta (central)'], ['plustrabajo_neto_mmh' + K, 'Neta de depreciación'],
    ['plustrabajo_mmh' + k('públicas fuera', 'sin China'), 'Bruta, sin China'], ['plustrabajo_mmh' + k('productivas', 'con China'), 'Bruta, con educación y salud públicas']];
  legend('l-hm', ser.map((x) => x[1]));
  lineChart('c-hm', H, ser.map(([key, label]) => ({ key, label })), { tipfmt: d3.format(',.0f'), prov: Pz.base_wiod + 1, aria: 'Masa mundial de plustrabajo en horas' });
  const se = [['e_horas' + K, 'Bruta'], ['e_horas_neta' + K, 'Neta de depreciación']];
  legend('l-hme', se.map((x) => x[1]));
  lineChart('c-hme', H, se.map(([key, label]) => ({ key, label })), { yfmt: d3.format('.1f'), tipfmt: d3.format('.2f'), prov: Pz.base_wiod + 1, aria: 'Tasa de plusvalor mundial en horas' });
  const fila = (tb, vals) => { const tr = document.createElement('tr'); vals.forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); };
  const tb = $('t-hm'); tb.replaceChildren();
  Pz.paises.forEach((r) => { fila(tb, [r.pais, f1(r.obreros_mill), f2(r.e), r.e_neta == null ? '—' : f2(r.e_neta), f1(r.plustrabajo_mill_h / 1000), f1(r.pct) + PCT, r.fuente_e || '—']); nombrarPais(tb.lastChild.firstChild, r.pais, r.china_estimada ? (LANG === 'en' ? ' (estimated)' : ' (estimado)') : ''); });
  const ts = $('t-hms'); ts.replaceChildren();
  (Pz.sensibilidad || []).forEach((r) => fila(ts, [r.anio, r.caso, f0(r.plustrabajo_mmh), f0(r.obreros_mill), (r.diferencia_pct > 0 ? '+' : '') + f1(r.diferencia_pct) + PCT, LANG === 'en' ? r.nota || '' : (r.nota || '').replace(/(\d)\.(\d)/g, '$1,$2')]));
  const td = $('t-hmd'); td.replaceChildren();
  const g = (x, f) => (x == null ? '—' : f(x));
  (Pz.diagnostico_ocde || []).forEach((r) => fila(td, [r.pais, g(r.e_wiod_2014, f2), g(r.e_ocde_2014, f2), g(r.N_ocde_sobre_wiod, f2), g(r.H_ocde_sobre_wiod, f2), g(r.r_pwt_2014, f2), g(r.r_ocde_2014, f2), g(r.ultimo_anio_e, String)]) || nombrarPais(td.lastChild.firstChild, r.pais));
  // escenarios de plataformas de transporte y reparto (inicio §10c)
  (Pz.plataformas || []).forEach((r) => {
    const k = r.escenario === 'bajo' ? 'b' : 'a';
    set('pl-etc-' + k, f1(r.etc_mill)); set('pl-e-' + k, f2(r.e)); set('pl-h-' + k, f1(r.horas_mmh));
    set('pl-plus-' + k, f1(r.plustrabajo_mmh)); set('pl-pct-' + k, '+' + f1(r.diferencia_pct) + PCT);
  });
  // narco-capital: cocaína y sintéticos (inicio §10d)
  (Pz.narco || []).forEach((r) => {
    const k = r.escenario === 'bajo' ? 'b' : 'a', f3 = d3.format(',.3f');
    const set = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
    set('nc-h-' + k, f0(r.horas_productivas_mill)); set('nc-s-' + k, f0(r.plustrabajo_mill_h)); set('nc-e-' + k, f2(r.e_media));
    set('nc-sp-' + k, f3(r.pct_masa_mundial) + PCT); set('nc-men-' + k, f0(r.menudeo_mmusd)); set('nc-vp-' + k, f1(r.valor_producido_mmusd)); set('nc-cc-' + k, f1(r.capital_constante_mmusd || 0));
    set('nc-r-' + k, f0(r.renta_mmusd)); set('nc-rn-' + k, f0(r.renta_nac_mmusd)); set('nc-rh-' + k, f0(r.renta_mill_h)); set('nc-rp-' + k, f2(r.renta_pct_masa) + PCT);
    set('nc-pp-' + k, f2(r.productivo_pct_masa) + PCT);
    set('nc-col-' + k, f0(r.captado_COL_pct_masa) + PCT); set('nc-colp-' + k, f1(r.produccion_COL_pct_masa) + PCT);
    set('nc-mex-' + k, f1(r.captado_MEX_pct_masa) + PCT); set('nc-mexp-' + k, f1(r.produccion_MEX_pct_masa) + PCT);
    if (k === 'b') { set('nc-mu', f1(r.mu_mundial)); document.querySelectorAll('.nc-anio').forEach((e) => { e.textContent = r.anio; }); }
  });
  // minería ilegal de oro (inicio §10d)
  (Pz.oro || []).forEach((r) => {
    const k = r.escenario === 'bajo' ? 'b' : 'a', f3 = d3.format(',.3f');
    const set = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
    set('or-v-' + k, f1(r.valor_mmusd)); set('or-h-' + k, f0(r.horas_mill)); set('or-hw-' + k, f0(r.horas_asalariadas_mill));
    set('or-e-' + k, f2(r.e)); set('or-s-' + k, f0(r.plustrabajo_mill_h)); set('or-sp-' + k, f3(r.pct_masa_mundial) + PCT);
    set('or-vp-' + k, f1(r.valor_producido_mmusd)); set('or-cc-' + k, f1(r.capital_constante_mmusd || 0));
    { const ce = Math.max((r.capital_constante_mmusd || 0) + r.valor_producido_mmusd - r.valor_mmusd, 0);
      set('or-ced-' + k, f1(ce)); set('or-cedp-' + k, f3(ce * 1e9 / r.mu_mundial / 1e6 / r.masa_mundial_mill_h * 100) + PCT); set('or-cedn-' + k, f1(r.valor_cedido_nac_mmusd)); }
    set('or-spa-' + k, f3(r.pct_masa_asalariados) + PCT); set('or-per-' + k, f0(r.oro_PER_pct_masa) + PCT); set('or-col-' + k, f1(r.oro_COL_pct_masa) + PCT);
    if (k === 'b') { set('or-anio', String(r.anio)); set('or-mu', f1(r.mu_regional)); }
  });
  // minería ilegal de oro en África (inicio §10d)
  (Pz.oro_africa || []).forEach((r) => {
    const k = r.escenario === 'bajo' ? 'b' : 'a', f3 = d3.format(',.3f');
    const set = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
    set('oa-v-' + k, f1(r.valor_mmusd)); set('oa-h-' + k, f0(r.horas_mill)); set('oa-hw-' + k, f0(r.horas_asalariadas_mill));
    set('oa-e-' + k, f2(r.e)); set('oa-s-' + k, f0(r.plustrabajo_mill_h)); set('oa-sp-' + k, f3(r.pct_masa_mundial) + PCT);
    set('oa-vp-' + k, f1(r.valor_producido_mmusd)); set('oa-cc-' + k, f1(r.capital_constante_mmusd || 0)); 
    { const ce = Math.max((r.capital_constante_mmusd || 0) + r.valor_producido_mmusd - r.valor_mmusd, 0), sc = (c, v) => document.querySelectorAll('.' + c).forEach((e) => { e.textContent = v; });
      sc('oa-ced-' + k, f1(ce)); sc('oa-cedp-' + k, f3(ce * 1e9 / r.mu_mundial / 1e6 / r.masa_mundial_mill_h * 100) + PCT); sc('oa-rn-' + k, f1(r.renta_nac_mmusd)); }
    set('oa-spa-' + k, f3(r.pct_masa_asalariados) + PCT); set('oa-gha-' + k, f1(r.oro_GHA_pct_pib) + PCT);
    if (k === 'b') { set('oa-anio', String(r.anio)); set('oa-mu', f2(r.mu_regional)); }
  });
  // la rama criminal completa (inicio §10d): tabla por línea y agregados
  const CR = Pz.criminal || [];
  if (CR.length) {
    drawCrim(CR);
    { // serie 2016–2024 (miles de millones de horas)
      const SS = Pz.criminal_serie || [];
      const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
      // la estimación central con y sin la rama criminal (miles de millones de horas brutas)
      if (SS.length && $('c-crim-con')) {
        const EN = LANG === 'en', anios = [...new Set(SS.map((r) => r.anio))];
        const q = (y, esc) => SS.find((x) => x.anio === y && x.escenario === esc) || {};
        const rama = (r) => r.rama_mill_h != null ? r.rama_mill_h : r.total_mill_h - r.forzado_legal_mill_h;
        const rows = anios.map((y) => { const b = q(y, 'bajo'), a = q(y, 'alto'), m = b.masa_mundial_mill_h;
          return { anio: y, m: m / 1000, cb: (m + rama(b)) / 1000, ca: (m + rama(a)) / 1000, tb: (m + b.total_mill_h) / 1000, ta: (m + a.total_mill_h) / 1000 }; });
        const ser = EN ? [['ca', 'With the criminal branch, high scenario'], ['cb', 'With the criminal branch, low scenario'], ['m', 'Central estimate (without the criminal branch)']]
                       : [['ca', 'Con la rama criminal, escenario alto'], ['cb', 'Con la rama criminal, escenario bajo'], ['m', 'Estimación central (sin la rama criminal)']];
        const fx = EN ? ['+ forced labour in legal branches, low', '+ forced labour in legal branches, high'] : ['+ trabajo forzado en ramas legales, bajo', '+ trabajo forzado en ramas legales, alto'];
        lineChart('c-crim-con', rows, ser.map(([key, label], i) => ({ key, label, c: [2, 1, 0][i] })), { height: 280, tipfmt: d3.format(',.0f'), yfmt: d3.format(',.0f'),
          tipExtra: (r) => [[fx[0], r.tb], [fx[1], r.ta]],
          aria: EN ? 'Gross world mass of surplus labour with and without the criminal branch, 2016–2024' : 'Masa mundial bruta de plustrabajo con y sin la rama criminal, 2016–2024' });
        legend('l-crim-con', ser.map(([, l]) => l), [2, 1, 0]);
        const y0 = anios[0], y1 = anios[anios.length - 1], r0 = rows[0], r1 = rows[rows.length - 1], fp = d3.format(',.1f'), f0c = d3.format(',.0f');
        const gr = (k) => { const v = (r1[k] / r0[k] - 1) * 100; return (v >= 0 ? '+' : '') + fp(v) + PCT; };
        sc('cw-y0', String(y0)); sc('cw-y1', String(y1));
        sc('cw-m1', f0c(r1.m)); sc('cw-cb1', f0c(r1.cb)); sc('cw-ca1', f0c(r1.ca));
        sc('cw-db', f0c(r1.cb - r1.m)); sc('cw-da', f0c(r1.ca - r1.m));
        sc('cw-gm', gr('m')); sc('cw-gb', gr('cb')); sc('cw-ga', gr('ca'));
        sc('cw-pb', d3.format(',.2f')((r1.cb / r1.m - 1) * 100) + PCT); sc('cw-pa', d3.format(',.2f')((r1.ca / r1.m - 1) * 100) + PCT);
      }
      if (SS.length && $('c-crim-serie')) {
        const EN = LANG === 'en', anios = [...new Set(SS.map((r) => r.anio))];
        const g = (y, esc, k) => { const r = SS.find((x) => x.anio === y && x.escenario === esc); return r ? r[k] / 1000 : null; };
        const rows = anios.map((y) => ({ anio: y, tb: g(y, 'bajo', 'total_mill_h'), ta: g(y, 'alto', 'total_mill_h'),
          fa: g(y, 'alto', 'forzado_legal_mill_h'), sa: g(y, 'alto', 'sexual_mill_h'), ma: g(y, 'alto', 'mineria_mill_h') + (g(y, 'alto', 'extraccion_mill_h') || 0), da: g(y, 'alto', 'drogas_mill_h') }));
        const ser = EN ? [['ta', 'Total, high scenario'], ['tb', 'Total, low scenario'], ['fa', 'Forced labour in legal branches (high)'], ['sa', 'Forced sexual exploitation (high)'], ['ma', 'Illegal mining, logging and fishing (high)'], ['da', 'Drugs (high)']]
                       : [['ta', 'Total, escenario alto'], ['tb', 'Total, escenario bajo'], ['fa', 'Trabajo forzado en ramas legales (alto)'], ['sa', 'Explotación sexual forzada (alto)'], ['ma', 'Minería, tala y pesca ilegales (alto)'], ['da', 'Drogas (alto)']];
        lineChart('c-crim-serie', rows, ser.map(([key, label]) => ({ key, label })), { tipfmt: d3.format(',.1f'), yfmt: d3.format(',.0f'), aria: EN ? 'Surplus labour of the criminal branch, 2016–2024' : 'Plustrabajo de la rama criminal, 2016–2024' });
        legend('l-crim-serie', ser.map(([, l]) => l));
        const p = (y, esc) => (SS.find((x) => x.anio === y && x.escenario === esc) || {}).pct_masa_mundial;
        const t = (y, esc) => (SS.find((x) => x.anio === y && x.escenario === esc) || {}).total_mill_h;
        const y0 = anios[0], y1 = anios[anios.length - 1], f1c = d3.format(',.1f'), f2c = d3.format(',.2f');
        document.querySelectorAll('.cs-y0').forEach((e) => { e.textContent = y0; }); document.querySelectorAll('.cs-y1').forEach((e) => { e.textContent = y1; });
        [['b', 'bajo'], ['a', 'alto']].forEach(([k, esc]) => {
          sc('cs-p0' + k, f2c(p(y0, esc)) + PCT); sc('cs-p1' + k, f2c(p(y1, esc)) + PCT);
          sc('cs-g' + k, f1c((t(y1, esc) / t(y0, esc) - 1) * 100) + PCT); });
        const m0 = (SS.find((x) => x.anio === y0) || {}).masa_mundial_mill_h, m1 = (SS.find((x) => x.anio === y1) || {}).masa_mundial_mill_h;
        const ro = (y) => (SS.find((x) => x.anio === y && x.escenario === 'bajo') || {}).renta_oro_nac_mmusd;
        const co = (y) => (SS.find((x) => x.anio === y && x.escenario === 'bajo') || {}).valor_cedido_oro_mmusd;
        sc('cs-co0', f1c(co(y0))); sc('cs-co1', f1c(co(y1)));
        sc('cs-ro0', f1c(ro(y0))); sc('cs-ro1', f1c(ro(y1)));
        const rd = (y, esc, c) => (SS.find((x) => x.anio === y && x.escenario === esc) || {})[c];
        if (rd(y0, 'bajo', 'renta_drogas_mmusd') != null) {
          sc('cs-rd0', d3.format(',.0f')(rd(y0, 'bajo', 'renta_drogas_mmusd'))); sc('cs-rd1', d3.format(',.0f')(rd(y1, 'bajo', 'renta_drogas_mmusd')));
          sc('cs-rd0a', d3.format(',.0f')(rd(y0, 'alto', 'renta_drogas_mmusd'))); sc('cs-rd1a', d3.format(',.0f')(rd(y1, 'alto', 'renta_drogas_mmusd')));
          sc('cs-rdp0', f2c(rd(y0, 'bajo', 'renta_drogas_pct_masa')) + PCT); sc('cs-rdp1', f2c(rd(y1, 'bajo', 'renta_drogas_pct_masa')) + PCT); }
        sc('cs-po0', d3.format(',.0f')((SS.find((x) => x.anio === y0) || {}).precio_oro)); sc('cs-po1', d3.format(',.0f')((SS.find((x) => x.anio === y1) || {}).precio_oro));
        sc('cs-gm', (m1 >= m0 ? '+' : '') + f1c((m1 / m0 - 1) * 100) + PCT);
      }
    }
    legend('l-crim', LANG === 'en' ? ['Low scenario (light) and high scenario (dark), billion hours, ' + CR[0].anio_masa] : ['Escenario bajo (claro) y alto (oscuro), miles de millones de horas, ' + CR[0].anio_masa]);
    const f3 = d3.format(',.3f'), f2c = d3.format(',.2f');
    const setc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
    const fila = (lin, esc) => CR.find((r) => r.linea === lin && r.escenario === esc) || {};
    [['total_criminal', 'tc'], ['total_forzado_legal', 'tf'], ['total_todo', 'tt']].forEach(([lin, c]) => {
      ['bajo', 'alto'].forEach((esc) => { const r = fila(lin, esc), k = esc === 'bajo' ? 'b' : 'a';
        setc('cr-' + c + '-s' + k, f2c(r.pct_masa_mundial) + PCT); setc('cr-' + c + '-r' + k, f2c(r.renta_pct_masa) + PCT);
        setc('cr-' + c + '-p' + k, f2c(r.productivo_pct_masa) + PCT); setc('cr-' + c + '-h' + k, f0(r.plustrabajo_mill_h / 1000)); });
    });
    ['sexual', 'forzado_privado'].forEach((lin) => { const r = fila(lin, 'bajo'); setc('cr-' + lin + '-ap', f2c(r.apropiado_pct_masa) + PCT); });
    // renta por tipo y valor cedido: con μ̄ mundial (central) y con la productividad de los países productores (contraste)
    // y sensibilidad con las economías de medición agregada (5 dic. 2026, tarde)
    ['bajo', 'alto'].forEach((esc) => { const r = fila('total_criminal', esc), k = esc === 'bajo' ? 'b' : 'a';
      const du = (l) => d3.sum(CR.filter((x) => x.escenario === esc && x.grupo !== 'total' && x.tipo_renta === l), (x) => x.renta_mmusd || 0);
      setc('cr-cp-' + k, f1(du('prohibicion'))); setc('cr-ct-' + k, f1(du('tierra')));
      setc('cr-cpn-' + k, f1(r.renta_prohibicion_nac_mmusd)); setc('cr-ctn-' + k, f1(r.renta_tierra_nac_mmusd)); setc('cr-cedn-' + k, f1(r.valor_cedido_nac_mmusd));
      if (r.valor_cedido_mmusd != null) { setc('cr-ced-' + k, f1(r.valor_cedido_mmusd)); setc('cr-cedp-' + k, f3(r.valor_cedido_pct_masa) + PCT); }
      if (r.pct_masa_b != null) setc('cr-sb-' + k, f2c(r.pct_masa_b) + PCT);
      const m = fila('madera', esc); if (m.valor_mmusd != null) { setc('cr-mad-v-' + k, f1(m.valor_mmusd)); setc('cr-mad-r-' + k, f1(m.renta_nac_mmusd)); setc('cr-mad-c-' + k, f1(m.valor_cedido_mmusd)); }
      const d = fila('diamantes', esc); if (d.e != null) setc('cr-dia-e-' + k, f2(d.e)); if (d.e_documentada != null) setc('cr-dia-ed-' + k, f2(d.e_documentada)); });
    { const m = fila('madera', 'bajo'), pz = fila('pesca', 'bajo');
      if (m.precio_m3 != null) setc('cr-mad-p', f0(m.precio_m3));
      if (m.volumen_mundial_m3 != null) setc('cr-mad-q', f0(m.volumen_mundial_m3 / 1e6));
      if (m.parte_consumo_intermedio != null) setc('cr-ic-mad', f0(m.parte_consumo_intermedio * 100) + PCT);
      if (pz.parte_consumo_intermedio != null) setc('cr-ic-pes', f0(pz.parte_consumo_intermedio * 100) + PCT); }
    const r0 = CR[0]; setc('cr-anio', String(r0.anio_masa));
    setc('cr-crec', f0((r0.crec_neto_mill_h || 0) / 1000)); setc('cr-fin', String(r0.anio_fin || ''));
    { const b = fila('total_todo', 'bajo'), a2 = fila('total_todo', 'alto');
      set('cr-portada', '+' + d3.format(',.1f')(b.pct_masa_mundial) + '–' + d3.format(',.1f')(a2.pct_masa_mundial) + PCT);
      set('hm-crim', '+' + d3.format(',.1f')(b.pct_masa_mundial) + '–' + d3.format(',.1f')(a2.pct_masa_mundial) + PCT);
      ['cr-portada', 'hm-crim'].forEach((i) => { const el = $(i); if (el) { el.style.whiteSpace = 'nowrap'; if (!el.dataset.fs) { el.dataset.fs = 1; el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 0.72) + 'px'; } } }); }
    const tb = $('t-crim');
    if (tb) {
      tb.replaceChildren();
      const orden = ['narco', 'cannabis', 'opiaceos', 'meta_asia', 'captagon', 'extasis', 'nuevas', 'oro', 'oro_africa', 'cobalto', 'coltan', 'diamantes', 'madera', 'pesca', 'sexual', 'total_criminal', 'forzado_privado', 'forzado_estatal', 'total_forzado_legal', 'total_todo'];
      const sinPrecio = ['sexual', 'forzado_privado', 'forzado_estatal', 'total_forzado_legal'];
      orden.forEach((lin) => { const b = fila(lin, 'bajo'), a = fila(lin, 'alto'); if (!b.linea) return;
        const tr_ = document.createElement('tr'); if (b.grupo === 'total') tr_.style.fontWeight = '600';
        const nom = LANG === 'en' ? b.nombre_en : b.nombre;
        [nom, f3(b.pct_masa_mundial) + PCT, f3(a.pct_masa_mundial) + PCT].concat(sinPrecio.includes(lin) ? ['—', '—', '—', '—'] : [f3(b.renta_pct_masa || 0) + PCT, f3(a.renta_pct_masa || 0) + PCT, f3(b.valor_cedido_pct_masa || 0) + PCT, f3(a.valor_cedido_pct_masa || 0) + PCT])
          .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr_.append(td); });
        tb.append(tr_); });
    }
  }
  set('hm-kmed', Pz.k_mediana == null ? '—' : f2(Pz.k_mediana));
  set('hm-excl', Pz.excluidos.length ? Pz.excluidos.join(', ') : 'ninguna');
}

// Economías de TiM fuera de WIOD (F3e; en la central desde el 3 dic. 2026) frente a la variante de los 42 países de WIOD
// La rama criminal a la vista: componentes del plustrabajo producido y de la renta, frente al crecimiento de la masa neta
function drawCrim(CR) {
  const el = $('c-crim'); if (!el.isConnected || !CR.length) return;
  el.replaceChildren();
  const EN = LANG === 'en';
  const suma = (esc, f) => d3.sum(CR.filter((r) => r.escenario === esc && f(r)), (r) => r.plustrabajo_mill_h || 0) / 1000;
  const fila = (lin, esc) => CR.find((r) => r.linea === lin && r.escenario === esc) || {};
  const cats = [
    [EN ? 'Drugs' : 'Drogas', (e) => suma(e, (r) => r.grupo === 'drogas'), 0],
    [EN ? 'Illegal mining and conflict minerals' : 'Minería ilegal y minerales de conflicto', (e) => suma(e, (r) => r.grupo === 'mineria'), 0],
    [EN ? 'Illegal logging and fishing' : 'Tala y pesca ilegales', (e) => suma(e, (r) => r.grupo === 'extraccion'), 0],
    [EN ? 'Forced sexual exploitation' : 'Explotación sexual forzada', (e) => suma(e, (r) => r.linea === 'sexual'), 0],
    [EN ? 'Forced labour in legal branches' : 'Trabajo forzado en ramas legales', (e) => (fila('total_forzado_legal', e).plustrabajo_mill_h || 0) / 1000, 0],
    [EN ? 'Total surplus labour produced' : 'Total de plustrabajo producido', (e) => (fila('total_todo', e).plustrabajo_mill_h || 0) / 1000, 1],
    [EN ? 'Rent appropriated (not new mass)' : 'Renta apropiada (no es masa nueva)', (e) => (fila('total_criminal', e).renta_mill_h || 0) / 1000, 2],
    [EN ? 'Value ceded (not new mass)' : 'Valor cedido (no es masa nueva)', (e) => (fila('total_criminal', e).valor_cedido_mill_h || 0) / 1000, 2],
    [(EN ? 'Reference: growth of the net mass, 2018–' : 'Referencia: crecimiento de la masa neta, 2018–') + (CR[0].anio_fin || ''), () => (CR[0].crec_neto_mill_h || 0) / 1000, 3]];
  const rows = [];
  cats.forEach(([lab, f, tipo]) => { if (tipo === 3) rows.push({ lab, esc: '', v: f(), tipo });
    else ['bajo', 'alto'].forEach((e) => rows.push({ lab, esc: e, v: f(e), tipo })); });
  const W = el.clientWidth || 680, estrecho = W < 560, ml = estrecho ? 6 : Math.min(330, W * 0.45), mr = 62, bh = 13, gap = 9, lh = estrecho ? 16 : 0;
  const H = rows.length * bh + cats.length * (gap + lh) + 30;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.v) * 1.05]).nice().range([ml, W - mr]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', EN ? 'Surplus labour of the criminal branch and forced labour' : 'Plustrabajo de la rama criminal y del trabajo forzado');
  const col = (r) => r.tipo === 3 ? 'var(--tinta)' : r.tipo === 2 ? '#8b93a0' : r.tipo === 1 ? '#ff6a4d' : '#ff8f5e';
  let yy = 4; const fmt = d3.format(EN ? ',.1f' : ',.1f');
  cats.forEach(([lab, , tipo]) => {
    const rs = rows.filter((r) => r.lab === lab);
    svg.append('text').attr('x', estrecho ? ml : ml - 8).attr('y', estrecho ? yy + 11 : yy + (rs.length * bh) / 2 + 4).attr('text-anchor', estrecho ? 'start' : 'end').attr('font-size', 12)
      .attr('font-weight', tipo === 1 ? 600 : 400).style('fill', 'currentColor').text(lab);
    yy += lh;
    rs.forEach((r) => {
      svg.append('rect').attr('x', ml).attr('y', yy).attr('width', Math.max(1, x(r.v) - ml)).attr('height', bh - 2)
        .style('fill', r.esc === 'bajo' ? `color-mix(in srgb, ${col(r)} 45%, #0a0d13)` : col(r));
      svg.append('text').attr('x', x(r.v) + 4).attr('y', yy + bh - 3).attr('font-size', 11).style('fill', 'currentColor')
        .text(fmt(r.v) + (r.esc ? (EN ? (r.esc === 'bajo' ? ' (low)' : ' (high)') : (r.esc === 'bajo' ? ' (bajo)' : ' (alto)')) : ''));
      yy += bh; });
    yy += gap; });
  svg.append('g').attr('transform', `translate(0,${H - 22})`).call(d3.axisBottom(x).ticks(5));
}

// Guerra y armas (inicio §10e): gasto militar mundial y su equivalente en horas frente a la masa de plustrabajo
function drawGuerra(GU) {
  if (!GU || !GU.mundo || !GU.mundo.length || !hay('guerra')) return;
  $('guerra').hidden = false;
  const M = GU.mundo.filter((r) => r.anio >= 2000), z = M[M.length - 1];
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  sc('gu-anio', String(z.anio)); sc('gu-gasto', f0(z.gasto_militar_mmusd)); sc('gu-pct-pib', f1(z.gasto_militar_pct_pib_mundo) + PCT);
  sc('gu-horas', f0(z.gasto_militar_mill_h / 1000)); sc('gu-pct-masa', f1(z.gasto_pct_masa_bruta) + PCT);
  set('gu-gasto-c', f0(z.gasto_militar_mmusd)); set('gu-pct-masa-c', f1(z.gasto_pct_masa_bruta) + PCT);
  set('gu-conf-c', String((GU.conflictos || []).length) + ' (' + GU.anio_conflictos + ')');
  const rows = M.map((r) => ({ anio: r.anio, g: r.gasto_militar_mmusd, p: r.gasto_pct_masa_bruta }));
  legend('l-guerra', ['Gasto militar mundial (mil millones de USD corrientes)']);
  lineChart('c-guerra', rows, [{ key: 'g', label: 'Gasto militar mundial (mil millones de USD corrientes)' }], { tipfmt: d3.format(',.0f'), aria: 'Gasto militar mundial, 2000 en adelante' });
  // segundo panel: equivalente en horas como parte de la masa mundial de plustrabajo
  const el = $('c-guerra');
  if (el) { const d = document.createElement('div'); d.id = 'c-guerra-pct'; el.after(d);
    const t = document.createElement('p'); t.className = 'llano-mini'; t.textContent = tr('Equivalente en horas del gasto militar, como parte de la masa mundial de plustrabajo (%)'); el.after(t);
    lineChart('c-guerra-pct', rows.filter((r) => r.p != null), [{ key: 'p', label: 'Gasto militar ÷ μ̄, % de la masa bruta', c: 3 }], { tipfmt: d3.format('.1f'), yfmt: d3.format('.1f'), height: 180, aria: 'Gasto militar en horas como parte de la masa de plustrabajo' }); }
  const tb = $('t-armas');
  if (tb && GU.quinquenio && GU.quinquenio.exportadores) {
    tb.replaceChildren();
    GU.quinquenio.exportadores.slice(0, 12).forEach((r) => { const tr_ = document.createElement('tr');
      [r.pais, f1(r.pct) + PCT, f0(r.tiv_mill)].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr_.append(td); }); tb.append(tr_); nombrarPais(tr_.firstChild, r.pais); });
  }
}

// Guerra y armas (inicio §10e): Top 100 de SIPRI y muertes por violencia organizada de UCDP GED
function drawGuerraDetalle(GG) {
  if (!GG || !hay('guerra')) return;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  if (GG.empresas) {
    const y = String(GG.empresas.anio), X = GG.industria_paises[y] || {};
    sc('gu-top-anio', y); sc('gu-top-total', f0(GG.industria_total[y] / 1000)); sc('gu-top-usa', f0((X.USA || 0) / 1000));
    const tb = $('t-armas-empresas');
    if (tb) { tb.replaceChildren();
      GG.empresas.lista.slice(0, 15).forEach((e) => { const tr_ = document.createElement('tr');
        [e[0], e[1], f0(e[2]), e[3] ? f0(e[2] / e[3] * 100) + PCT : '—'].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr_.append(td); }); tb.append(tr_); nombrarPais(tr_.children[1], e[1]); }); }
  }
  const ys = Object.keys(GG.muertes_tipo || {}).map(Number), y = ys.length ? String(Math.max(...ys)) : null;
  if (y) { const m = GG.muertes_tipo[y]; const t = (m['1'] || 0) + (m['2'] || 0) + (m['3'] || 0);
    sc('gu-ged-total', f0(t)); sc('gu-ged-1', f0(m['1'] || 0)); sc('gu-ged-2', f0(m['2'] || 0)); sc('gu-ged-3', f0(m['3'] || 0)); }
}

// Antagonismo de clase (inicio §10f): episodios fuertes de revuelta por año y cruce con la reproducción mundial
function barrasApiladas(id, rows, series, o = {}) {
  const el = $(id); if (!el.isConnected) return; el.replaceChildren();
  const W = el.clientWidth || 640, H = W > 820 ? Math.max(340, o.height || 0) : o.height || 240, mt = 14, mb = 24, ml = o.ml || 34, mr = 8;
  const x = d3.scaleBand().domain(rows.map((r) => r.anio)).range([ml, W - mr]).padding(0.22);
  const tot = (r) => series.reduce((a, s) => a + (r[s.key] || 0), 0);
  const y = d3.scaleLinear().domain([0, d3.max(rows, tot) * 1.12]).nice().range([H - mb, mt]);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', tr(o.aria || ''));
  const gy = svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(5)); gy.selectAll('.tick line').attr('x2', W - ml - mr);
  svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickFormat((a) => (o.ultimo && a === o.ultimo.anio ? a + '*' : a)));
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  const ca = (() => { const L = [...document.querySelectorAll('.legend')].filter((l) => l.compareDocumentPosition(el) & 4).pop(), d = L && LEY[L.id]; return d ? d.cols : tonos(series.map((s) => s.label)); })();
  rows.forEach((r) => {
    let acc = 0;
    series.forEach((s, j) => { const v = r[s.key] || 0; if (!v) return;
      svg.append('rect').attr('x', x(r.anio)).attr('width', x.bandwidth()).attr('y', y(acc + v)).attr('height', Math.max(1, y(acc) - y(acc + v) - 1)).attr('rx', 1.5).style('fill', ca[j]); acc += v; });
    if (o.marca && r[o.marca]) svg.append('text').attr('x', x(r.anio) + x.bandwidth() / 2).attr('y', y(acc) - 4).attr('text-anchor', 'middle').style('font-size', Math.min(11, x.step() / Math.min(r[o.marca], 5) * .92) + 'px').style('fill', 'var(--tinta)').text('▲'.repeat(Math.min(r[o.marca], 5)));
    svg.append('rect').attr('x', x(r.anio)).attr('width', x.bandwidth()).attr('y', mt).attr('height', H - mb - mt).style('fill', 'transparent')
      .on('pointermove', () => { tip.style('display', null).text(''); tip.append('div').text(r.anio).style('font-weight', 600);
        series.forEach((s) => tip.append('div').text(`${tr(s.label)}: ${r[s.key] || 0}`)); (o.extra ? o.extra(r) : []).forEach((t) => tip.append('div').text(tr(t)));
        tip.style('left', Math.min(x(r.anio) + 10, W - 230) + 'px').style('top', '6px'); })
      .on('pointerleave', () => tip.style('display', 'none'));
  });
}
function drawAntag(A) {
  if (!A || !A.serie || !hay('antagonismo')) return;
  $('antagonismo').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = A.resumen, P = A.parte || {}, G = A.grupos || {}, EN = LANG === 'en';
  const MES = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [ya, ma] = A.corte.split('-').map(Number);
  sc('an-desde', String(A.desde)); sc('an-corte', EN ? `${MES[ma - 1]} ${ya}` : `${MES[ma - 1]} de ${ya}`);
  sc('an-fuertes', f0(R.fuertes)); sc('an-paises', f0(R.paises)); sc('an-clase', f0(R.clase)); sc('an-excl', f0(R.excluidos));
  set('an-fuertes-c', f0(R.fuertes)); set('an-clase-c', f0(R.clase)); set('an-hg-c', f0(R.huelgas_generales));
  sc('an-obreros', f0(P.obreros)); sc('an-obreros-m', f0(P.obreros_mundo)); sc('an-masa', f0(P.masa_pct) + PCT);
  if (G.trabajo) { sc('an-e-trab', f2(G.trabajo.e_mediana)); sc('an-renta-trab', f1(G.trabajo.renta_media) + PCT); sc('an-renta-trab-med', f1(G.trabajo.renta_mediana) + PCT); }
  if (G.subsistencia) { sc('an-e-sub', f2(G.subsistencia.e_mediana)); sc('an-renta-sub', f1(G.subsistencia.renta_media) + PCT); sc('an-renta-sub-med', f1(G.subsistencia.renta_mediana) + PCT); }
  if (A.acled) { sc('an-acled-total', f0(A.acled.total_2018_2025)); sc('an-acled-parte', f0(A.acled.parte_clase_pct) + PCT); sc('an-acled-n', f0(A.acled.paises_clase)); if (A.acled.pob_clase_pct != null) sc('an-acled-pob', f0(A.acled.pob_clase_pct) + PCT); sc('an-acled-muertes', f0(A.acled.muertes_2018_2025)); }
  const T = A.tray_mediana || [], t0 = T.find((r) => r.k === 0);
  if (t0) { sc('an-tray', f1(100 - t0.revuelta) + PCT); sc('an-tray-m', f1(100 - t0.mundo) + PCT); }
  const lab = ['Con contenido de clase explícito', 'Otros episodios fuertes'];
  legend('l-antag', [...lab, '▲ Huelga general nacional'], [3, 1, 3]);
  barrasApiladas('c-antag', A.serie, [{ key: 'episodios_clase', label: lab[0], c: 3 }, { key: 'episodios_otros', label: lab[1], c: 1 }],
    { marca: 'huelgas_generales', ultimo: A.serie[A.serie.length - 1], aria: 'Episodios fuertes de revuelta por año, 2018–2026',
      extra: (r) => [`${tr('Huelgas generales')}: ${r.huelgas_generales}`, `${tr('Países')}: ${r.paises_revuelta}`] });
  const el = $('c-antag');
  if (el && !hay('c-antag-nota')) { const p = document.createElement('p'); p.id = 'c-antag-nota'; p.className = 'llano-mini';
    p.textContent = tr('* 2026: hasta la última actualización de Carnegie (octubre).'); el.after(p); }
  legend('l-antag-tray', ['Países con un episodio de clase (mediana)', 'Todos los países, mismos años (mediana)'], [3, 0]);
  lineChart('c-antag-tray', T.map((r) => ({ anio: r.k, rv: r.revuelta, mu: r.mundo })), [{ key: 'rv', label: 'Países con un episodio de clase (mediana)', c: 3 }, { key: 'mu', label: 'Todos los países, mismos años (mediana)', c: 0 }],
    { ref: 100, height: 220, yfmt: d3.format('.0f'), tipfmt: d3.format('.1f'), xlab: (v) => (v === 0 ? 't' : 't' + (v < 0 ? '−' : '+') + Math.abs(v)), aria: 'Tasa de ganancia en los cinco años previos a las revueltas' });
  const tb = $('t-antag');
  if (tb) {
    tb.replaceChildren();
    const L = (A.paises || []).filter((p) => p.episodios_clase > 0).sort((a, b) => b.episodios_clase - a.episodios_clase || b.episodios - a.episodios || (b.muertos || 0) - (a.muertos || 0));
    const sg = (v, d) => (v == null ? '—' : (v > 0 ? '+' : '') + d3.format(`.${d}f`)(v));
    L.slice(0, 20).forEach((p) => { const tr_ = document.createElement('tr');
      [EN ? p.en : p.es, `${p.episodios} (${p.episodios_clase})`, p.huelgas_generales ? String(p.huelgas_generales) : '—', p.muertos ? f0(p.muertos) : '—',
        p.e_2018 == null ? '—' : f2(p.e_2018), p.transferencia_pct_2018 == null ? '—' : sg(p.transferencia_pct_2018, 1) + PCT, sg(p.var_tasa_2013_2018, 1)]
        .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr_.append(td); }); tb.append(tr_); });
    const tabla = tb.closest('table');
    if (tabla && !hay('t-antag-nota')) { const n = document.createElement('p'); n.id = 't-antag-nota'; n.className = 'llano-mini';
      n.textContent = tr(`Los 20 países con más episodios de clase, de ${L.length}; la lista completa está en la descarga antagonismo_paises.csv.`); tabla.after(n); }
  }
}

// El granero planetario y el hambre (inicio §10g): sismografo/granero.py → data/granero.json
function drawGranero(G) {
  if (!G || !G.resumen || !hay('granero', 'c-granero')) return;
  $('granero').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = G.resumen, c = R.cereales, A = G.agudo || {};
  sc('gr-anio', String(R.anio)); sc('gr-prod', f1(R.produccion_bill_kcal / 1000)); sc('gr-kcal', f0(R.prod_veg_kcal_pc));
  sc('gr-veces', f1(R.prod_veg_kcal_pc / R.ader)); sc('gr-ader', f0(R.ader)); sc('gr-alimentables', f1(R.alimentables_mill / 1000));
  sc('gr-pob', f1(R.poblacion_mill / 1000)); sc('gr-sum', f0(R.suministro_kcal_pc));
  sc('gr-alim', f0(c.alimento / c.prod * 100)); sc('gr-pienso', f0(c.pienso / c.prod * 100)); sc('gr-otros', f0(c.otros / c.prod * 100));
  sc('gr-anio-sub', String(R.anio_subalimentados)); sc('gr-sub', f0(R.subalimentados)); sc('gr-grave', f0(R.inseg_grave));
  if (R.inseg_modgrave != null) sc('gr-modgrave', f1(R.inseg_modgrave / 1000));
  if (A.fase3) { sc('gr-fase3', f0(A.fase3 / 1e6)); sc('gr-fase5', f1(A.fase5_total / 1e6)); }
  if (G.muertes) { const Mu = G.muertes, y = String(Mu.anio); sc('gr-m-anio', y); sc('gr-m-pem', f0(Mu.pem_todas[y])); sc('gr-m-5', f0(Mu.pem_menores5[y])); sc('gr-m-otras', f0(Mu.otras_todas[y])); }
  set('gr-kcal-c', f0(R.prod_veg_kcal_pc)); set('gr-veces-c', f1(R.prod_veg_kcal_pc / R.ader)); set('gr-sub-c', f0(R.subalimentados));
  const lab = ['Calorías vegetales producidas por persona y día', 'Suministro alimentario por persona y día', 'Necesidad media de energía', 'Necesidad mínima de energía'];
  legend('l-granero', lab, [3, 0, 1, 2]);
  lineChart('c-granero', G.serie, [{ key: 'prod_veg_kcal_pc', label: lab[0], c: 3 }, { key: 'suministro_kcal_pc', label: lab[1], c: 0 },
    { key: 'ader_kcal', label: lab[2], c: 1 }, { key: 'mder_kcal', label: lab[3], c: 2 }], { tipfmt: d3.format(',.0f'), aria: 'Calorías producidas, suministradas y necesarias por persona y día, 2010–2024' });
  const lh = ['Personas subalimentadas (millones)', 'Personas en inseguridad alimentaria grave (millones)'];
  legend('l-hambre', lh, [3, 1]);
  lineChart('c-hambre', G.serie.filter((r) => r.subalimentados_mill != null || r.inseg_grave_mill != null), [{ key: 'subalimentados_mill', label: lh[0], c: 3 }, { key: 'inseg_grave_mill', label: lh[1], c: 1 }],
    { tipfmt: d3.format(',.0f'), aria: 'Personas subalimentadas y en inseguridad alimentaria grave, millones', cortes: true });
}

// Billonarios, monopolios y concentración de la riqueza (inicio §10h): sismografo/riqueza.py → data/riqueza.json
function drawRiqueza(Q) {
  if (!Q || !Q.resumen || !hay('riqueza', 'c-riqueza')) return;
  $('riqueza').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = Q.resumen;
  sc('rq-anio', String(R.anio)); sc('rq-n', f0(R.billonarios)); sc('rq-f', f1(R.fortuna_bill)); sc('rq-n2000', f0(R.billonarios_2000)); sc('rq-f2000', f1(R.fortuna_2000));
  sc('rq-mu', f1(R.mu)); sc('rq-horas', f0(R.fortuna_mmh)); sc('rq-pct', f0(R.fortuna_pct_masa) + PCT); sc('rq-t', f1(R.top10_bill)); sc('rq-t2000', f1(R.top10_2000));
  sc('rq-wid-anio', String(R.wid_anio)); sc('rq-r1', f1(R.wid_riq1) + PCT); sc('rq-r10', f1(R.wid_riq10) + PCT); sc('rq-r50', f1(R.wid_riq50) + PCT);
  sc('rq-i10', f0(R.wid_ing10) + PCT); sc('rq-i50', f1(R.wid_ing50) + PCT); sc('rq-i10-mer', f1(R.wid_ing10_mer) + PCT); sc('rq-i50-mer', f1(R.wid_ing50_mer) + PCT); sc('rq-ing', f1(R.fortune50_ingresos / 1000));
  set('rq-n-c', f0(R.billonarios)); set('rq-f-c', f1(R.fortuna_bill)); set('rq-pct-c', f0(R.fortuna_pct_masa) + PCT);
  sc('rq-pa', f0(R.patrimonio_pct_acciones) + PCT); sc('rq-pa-anio', String(R.patrimonio_anio)); sc('rq-pa-82', f0(R.patrimonio_pct_acciones_1982) + PCT);
  const lab = ['Fortuna de los billonarios (billones de USD)', 'Valor en bolsa de las diez mayores corporaciones (billones de USD)'];
  legend('l-riqueza', lab, [3, 1]);
  lineChart('c-riqueza', Q.serie, [{ key: 'fortuna_bill', label: lab[0], c: 3 }, { key: 'top10_bill', label: lab[1], c: 1 }],
    { tipfmt: d3.format(',.1f'), yfmt: d3.format(',.0f'), aria: 'Fortuna de los billonarios y valor de las diez mayores corporaciones, 2000–2026',
      tipExtra: (r) => [['Fortuna de los billonarios, % de la masa anual de plustrabajo', r.fortuna_pct_masa]] });
}

function drawImperialismo(M) {
  if (!M || !M.resumen || !hay('imperialismo')) return;
  $('imperialismo').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = M.resumen;
  sc('im-ra', String(R.drenaje_anio)); sc('im-r', f0(-R.renta_primaria_neta_mmusd)); sc('im-rh', f0(R.renta_primaria_mm_h));
  sc('im-da', String(R.deuda_anio)); sc('im-d', f0(R.servicio_deuda_mmusd)); sc('im-nuc', f0(R.nuclear_total));
  set('im-r-c', f0(-R.renta_primaria_neta_mmusd)); set('im-nuc-c', f0(R.nuclear_total)); set('im-g-c', f0(R.muertes_guerras_2026 / 1e3));
  const lab = [tr('EE.UU., PIB (PPA)'), tr('China, PIB (PPA)'), tr('EE.UU., manufactura'), tr('China, manufactura')];
  legend('l-imperialismo', lab, [1, 3, 0, 2]);
  lineChart('c-imperialismo', M.rivalidad, [{ key: 'eeuu_pib_ppa', label: lab[0], c: 1 }, { key: 'china_pib_ppa', label: lab[1], c: 3 }, { key: 'eeuu_manufactura', label: lab[2], c: 0 }, { key: 'china_manufactura', label: lab[3], c: 2 }],
    { tipfmt: (v) => d3.format(',.1f')(v) + PCT, yfmt: (v) => v + PCT, aria: tr('Parte de EE.UU. y de China en el PIB mundial (PPA) y en la manufactura mundial, 2000–2025') });
}

function drawReaccion(M) {
  if (!M || !M.resumen || !hay('reaccion')) return;
  $('reaccion').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = M.resumen, nm = (i) => (M.paises[i] ? (LANG === 'en' ? M.paises[i].en : M.paises[i].es) : i);
  sc('rx-ne', String(R.encabeza.length)); sc('rx-lista', R.encabeza.map(nm).join(', '));
  sc('rx-muros', String(R.muros)); sc('rx-mig', f0(R.muertes_migrantes_2025)); sc('rx-dep', f0(R.deportaciones_ice_2026));
  sc('rx-ng', String(R.n_gob)); sc('rx-nd', String(R.n_gob_democracias)); sc('rx-ref', f1(R.refugiados / 1e6)); sc('rx-refp', f0(R.refugiados_teatros_pct));
  set('rx-ne-c', String(R.encabeza.length)); set('rx-mig-c', f0(R.muertes_migrantes_2025)); set('rx-dep-c', f0(R.deportaciones_ice_2026 / 1e3));
  // escaños de los partidos de las redes, país por país; el color es la posición más alta que ocupa alguno de ellos
  const lab = ['Encabezan el gobierno', 'Integran o sostienen el gobierno', 'En la oposición', 'Sin dato de su posición'], GR = { encabeza: 0, gobierno: 1, apoyo: 1, oposicion: 2 };
  legend('l-reaccion', lab);
  const ley = $('l-reaccion'); if (ley.lastChild) ley.lastChild.classList.add('sin-dato');
  const mi = document.createElement('span'); mi.className = 'mitad'; mi.append(document.createElement('i'), tr('Mitad de la cámara')); ley.append(mi);
  const el = $('c-reaccion'); if (!el.isConnected) return; el.replaceChildren(); el.classList.add('escanos');
  const cols = LEY['l-reaccion'].cols, pos = { encabeza: 'encabeza el gobierno', gobierno: 'en el gobierno', apoyo: 'apoyo parlamentario', oposicion: 'oposición' };
  const rows = Object.entries(M.paises).filter(([, p]) => p.esc_pct > 0).sort((p, q) => q[1].esc_pct - p[1].esc_pct);
  const lista = d3.select(el).append('ol').style('--filas', Math.ceil(rows.length / 2)).attr('aria-label', tr('Parte de los escaños de la cámara baja que ocupan los partidos de las redes, por país'));
  const tip = d3.select(el).append('div').attr('class', 'tip').style('display', 'none');
  rows.forEach(([i, p]) => {
    const li = lista.append('li').attr('tabindex', 0).classed('sin-dato', !(p.posicion in GR)).style('--c', cols[GR[p.posicion] ?? 3]).style('--v', p.esc_pct + '%');
    li.append('span').attr('class', 'pais').text(nm(i)); li.append('span').attr('class', 'via').append('i'); li.append('b').text(f0(p.esc_pct) + PCT);
    const ver = () => {
      tip.style('display', null).text(''); tip.append('div').text(nm(i)).style('font-weight', 600);
      p.partidos.filter((x) => x[1] > 0).forEach((x) => tip.append('div').text(`${x[0]}: ${x[1]} / ${x[2]}${pos[x[3]] ? ' (' + tr(pos[x[3]]) + ')' : ''}`));
      const n = li.node(), t = tip.node(); tip.style('left', Math.max(0, Math.min(n.offsetLeft + 40, el.clientWidth - t.offsetWidth)) + 'px').style('top', (n.offsetTop + n.offsetHeight + 4) + 'px');
    };
    li.on('pointerenter focus', ver).on('pointerleave blur', () => tip.style('display', 'none'));
  });
}

function drawMujeres(M) {
  if (!M || !M.resumen || !hay('mujeres', 'c-mujeres')) return;
  $('mujeres').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = M.resumen, EN = LANG === 'en', O = (M.plataformas || []).filter((p) => p.anio_fiscal === 2025)[0];
  sc('mj-n', String(R.cuidados_paises)); sc('mj-hm', f1(R.cuidados_h_m_mediana)); sc('mj-hh', f1(R.cuidados_h_h_mediana));
  sc('mj-oit', f0(R.cuidados_oit_mm_h_mujeres_anio)); sc('mj-veces', f1(R.cuidados_oit_veces_masa));
  if (O) { sc('mj-of-f', f1(O.pagos_fans_mmusd / 1e3)); sc('mj-of-i', d3.format(',.2f')(O.ingresos_mmusd / 1e3)); sc('mj-of-e', String(O.empleados)); }
  set('mj-cuidados-c', f1(R.cuidados_horas_dia_mm)); set('mj-sexual-c', f1(R.explotacion_sexual_mujeres_ninas_mill)); set('mj-fem-c', f0(R.feminicidios_pareja_familia_2025 / 1e3));
  const lab = [tr('Mujeres'), tr('Hombres')];
  legend('l-mujeres', lab, [3, 1]);
  const el = $('c-mujeres'); if (!el.isConnected) return; el.replaceChildren();
  const rows = M.cuidados_top || [], W = el.clientWidth || 640, fila = W > 820 ? 27 : 22, mt = 6, mb = 24, mr = 40, H = mt + mb + rows.length * fila, nm = (r) => (EN ? r.en : r.es) + ' (' + r.anio + ')';
  const lz = document.createElement('canvas').getContext('2d'); lz.font = '13px ' + getComputedStyle(document.documentElement).getPropertyValue('--sans'); const ml = Math.ceil(d3.max(rows, (r) => lz.measureText(nm(r)).width) || 110) + 10;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.mujeres) * 1.08]).nice().range([ml, W - mr]);
  const y = d3.scaleBand().domain(rows.map((r) => r.iso3)).range([mt, H - mb]).padding(0.18);
  const svg = d3.select(el).append('svg').attr('width', '100%').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', tr('Horas diarias de trabajo doméstico y de cuidados no pagado, mujeres y hombres de 15 años o más'));
  const gx = svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).ticks(6).tickFormat((v) => v + ' h')); gx.selectAll('.tick line').attr('y2', -(H - mb - mt)).style('opacity', 0.15);
  svg.selectAll('text.nom').data(rows).join('text').attr('class', 'eje').attr('x', ml - 6).attr('y', (r) => y(r.iso3) + y.bandwidth() / 2 + 4).attr('text-anchor', 'end').text(nm);
  const h2 = y.bandwidth() / 2;
  svg.selectAll('rect.m').data(rows).join('rect').attr('x', ml).attr('y', (r) => y(r.iso3)).attr('height', h2).attr('width', (r) => x(r.mujeres) - ml).attr('rx', 1.5).style('fill', '#ff8cc8');
  svg.selectAll('rect.h').data(rows).join('rect').attr('x', ml).attr('y', (r) => y(r.iso3) + h2).attr('height', h2).attr('width', (r) => x(r.hombres) - ml).attr('rx', 1.5).style('fill', '#86b3e8');
  svg.selectAll('text.v').data(rows).join('text').attr('class', 'eje').attr('x', (r) => x(r.mujeres) + 4).attr('y', (r) => y(r.iso3) + h2 - 1).text((r) => f1(r.mujeres));
}

function drawSalud(M) {
  if (!M || !M.resumen || !hay('salud-mental')) return;
  $('salud-mental').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = M.resumen, C = M.cruce;
  sc('sm-anio', String(R.anio)); sc('sm-muertes', f0(R.muertes / 1e3)); sc('sm-tasa', f1(R.tasa)); sc('sm-tasa2000', f1(R.tasa_2000));
  sc('sm-h', f1(R.hombres)); sc('sm-m', f1(R.mujeres)); sc('sm-razon', f1(R.hombres / R.mujeres));
  sc('sm-j-n', String(R.jornadas_paises)); sc('sm-j-mill', f0(R.jornadas_mill));
  if (C && C.por_e) { sc('sm-c-anio', String(C.anio)); sc('sm-c-n', String(C.n)); sc('sm-c-b', f1(C.por_e.bajo.mediana_suicidio)); sc('sm-c-m', f1(C.por_e.medio.mediana_suicidio)); sc('sm-c-a', f1(C.por_e.alto.mediana_suicidio));
    sc('sm-c-nj', String(C.por_jornadas.bajo.n + C.por_jornadas.medio.n + C.por_jornadas.alto.n)); sc('sm-c-jb', f1(C.por_jornadas.bajo.mediana_suicidio)); sc('sm-c-ja', f1(C.por_jornadas.alto.mediana_suicidio)); }
  set('sm-muertes-c', f0(R.muertes / 1e3)); set('sm-tasa-c', f1(R.tasa)); set('sm-largas-c', f0(R.largas_muertes_2016 / 1e3));
  const lab = ['Hombres', 'Total', 'Mujeres'];
  legend('l-salud', lab, [3, 0, 1]);
  lineChart('c-salud', M.serie, [{ key: 'hombres', label: lab[0], c: 3 }, { key: 'total', label: lab[1], c: 0 }, { key: 'mujeres', label: lab[2], c: 1 }],
    { tipfmt: d3.format(',.1f'), yfmt: d3.format(',.0f'), aria: 'Tasa mundial de suicidio por 100.000 habitantes, total, hombres y mujeres, 2000–2021' });
}

// China: la modernización capitalista acelerada (inicio §10m): sismografo/china.py → data/china.json
function drawChina(M) {
  if (!M || !M.resumen || !hay('china')) return;
  $('china').hidden = false;
  const sc = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
  const R = M.resumen, K = M.cifras || {}, D = M.cdm || {}, EN = LANG === 'en';
  const MES = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    : ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fecha = (s) => { const [y, m] = s.split('-').map(Number); return EN ? `${MES[m - 1]} ${y}` : `${MES[m - 1]} de ${y}`; };
  sc('cn-anio', String(R.anio)); sc('cn-obreros', f0(R.obreros)); sc('cn-p-obreros', f1(R.parte_obreros)); sc('cn-masa', f0(R.masa)); sc('cn-p-masa', f1(R.parte_masa));
  sc('cn-migr', f0(R.migrantes)); sc('cn-migr08', f0(R.migrantes_2008)); if (K.migrantes_ciudad) sc('cn-ciudad', f0(K.migrantes_ciudad.valor));
  sc('cn-ingreso', f0(R.ingreso)); sc('cn-masa00', f0(R.masa_2000)); sc('cn-emax', f2(R.e_max)); sc('cn-emax-a', String(R.e_max_anio)); sc('cn-e', f2(R.e)); sc('cn-e00', f2(R.e_2000));
  sc('cn-tasa00', f1(R.tasa_2000)); sc('cn-tasa', f1(R.tasa_ult)); sc('cn-tasa-a', String(R.tasa_anio));
  sc('cn-dp08', f0(R.deuda_privada_2008)); sc('cn-dp', f0(R.deuda_privada)); sc('cn-d-a', String(R.deuda_anio)); sc('cn-dh08', f0(R.deuda_hogares_2008)); sc('cn-dh', f0(R.deuda_hogares));
  sc('cn-dg08', f0(R.deuda_gobierno_2008)); sc('cn-dg', f0(R.deuda_gobierno));
  sc('cn-icio', f1(-R.icio_mm_h)); sc('cn-icio-a', String(R.icio_anio)); sc('cn-icio-p', f1(-R.icio_pct)); sc('cn-icio00', f0(-R.icio_2000)); sc('cn-icio-p00', f1(-R.icio_pct_2000));
  if (D.total) { sc('cn-cdm', f0(D.total)); sc('cn-cdm-desde', fecha(D.desde)); sc('cn-cdm-hasta', fecha(D.hasta)); sc('cn-cdm-viv', f0(D.partes.vivienda)); sc('cn-cdm-trab', f0(D.partes.trabajo));
    sc('cn-cdm-const', f0(D.trabajo_construccion_pct)); sc('cn-cdm-huelgas', f0(D.huelgas)); sc('cn-cdm-rep', f0(D.detenciones_o_violencia)); }
  set('cn-migr-c', f0(R.migrantes)); set('cn-masa-c', f1(R.parte_masa) + PCT); if (K.horas_semana_2025) set('cn-horas-c', f1(K.horas_semana_2025.valor));
  const S = M.serie;
  const l1 = [tr('Proletarios productivos (estimación central)'), tr('Trabajadores migrantes (ONE)')];
  legend('l-china-trabajo', l1, [3, 1]);
  lineChart('c-china-trabajo', S, [{ key: 'obreros', label: l1[0], c: 3 }, { key: 'migrantes', label: l1[1], c: 1 }],
    { tipfmt: (v) => f0(v) + ' M', yfmt: d3.format(',.0f'), aria: tr('Proletarios productivos y trabajadores migrantes en China, millones, 2000–2025') });
  const l2 = [tr('Masa de plustrabajo'), tr('Proletarios productivos'), tr('Tasa de plusvalor'), tr('Tasa de ganancia (PWT)')];
  legend('l-china-indices', l2, [3, 0, 1, 2]);
  lineChart('c-china-indices', S, [{ key: 'i_masa', label: l2[0], c: 3 }, { key: 'i_obreros', label: l2[1], c: 0 }, { key: 'i_e', label: l2[2], c: 1 }, { key: 'i_tasa', label: l2[3], c: 2 }],
    { ref: 100, tipfmt: d3.format('.1f'), yfmt: d3.format('.0f'), aria: tr('China: masa de plustrabajo, proletarios productivos, tasa de plusvalor y tasa de ganancia, índice 2000 = 100') });
  const l3 = [tr('Empresas no financieras'), tr('Hogares'), tr('Gobierno general')];
  legend('l-china-deuda', l3, [3, 1, 0]);
  lineChart('c-china-deuda', M.deuda, [{ key: 'empresas', label: l3[0], c: 3 }, { key: 'hogares', label: l3[1], c: 1 }, { key: 'gobierno', label: l3[2], c: 0 }],
    { tipfmt: (v) => f1(v) + PCT, yfmt: (v) => v + PCT, aria: tr('Deuda de China por sector, % del PIB, 2000–2024') });
  if (D.por_anio) {
    const l4 = [tr('Trabajo'), tr('Vivienda y propiedad'), tr('Tierra'), tr('Libertades'), tr('Otros')];
    legend('l-china-cdm', l4, [3, 1, 2, 0, 4]);
    const rows = D.por_anio.map((r) => ({ ...r, resto: r.otros + r.finanzas + r.covid }));
    barrasApiladas('c-china-cdm', rows, [{ key: 'trabajo', label: l4[0], c: 3 }, { key: 'vivienda', label: l4[1], c: 1 }, { key: 'tierra', label: l4[2], c: 2 }, { key: 'libertades', label: l4[3], c: 0 }, { key: 'resto', label: l4[4], c: 4 }],
      { ml: 44, ultimo: rows[rows.length - 1], aria: tr('Protestas en China por tipo, base descargable del China Dissent Monitor'), extra: (r) => [`${tr('Huelgas')}: ${r.huelgas}`] });
    const el = $('c-china-cdm');
    if (el && !hay('c-china-cdm-nota')) { const p = document.createElement('p'); p.id = 'c-china-cdm-nota'; p.className = 'llano-mini';
      p.textContent = tr('2022 desde mayo; * 2025 hasta julio (fin de la base descargable).'); el.after(p); }
  }
}

function drawAMP(M) {
  if (!M || !M.serie || !M.serie.length) return;
  $('amp-bloque').hidden = false;
  const S = M.serie, z = S[S.length - 1], b18 = S.find((r) => r.anio === 2018), a = S[0];
  const pct = (x, y) => d3.format('+.1f')((x / y - 1) * 100) + PCT;
  set('amp-n', String(M.n_nuevas)); set('amp-total', String(M.n_total));
  document.querySelectorAll('.amp-fin').forEach((e) => { e.textContent = z.anio; });
  set('amp-obr', f0(M.obreros_tim != null ? M.obreros_tim : z.obreros_central - z.obreros_42)); set('amp-masa', f0(z.bruta_central)); set('amp-masa42', f0(z.bruta_42));
  set('amp-dif', pct(z.bruta_central, z.bruta_42));
  set('amp-b', pct(z.bruta_central, a.bruta_central)); set('amp-b0', pct(z.bruta_42, a.bruta_42));
  if (b18) {
    set('amp-n18', pct(b18.neta_central, a.neta_central)); set('amp-n18c', pct(b18.neta_42, a.neta_42));
    set('amp-nf', pct(z.neta_central, b18.neta_central)); set('amp-nfc', pct(z.neta_42, b18.neta_42));
  }
  const con77 = z.bruta_77 != null;
  const ser = [['bruta_central', 'Bruta, central'], ...(con77 ? [['bruta_77', 'Bruta, sólo las 77 economías medidas por ramas']] : []), ['bruta_42', 'Bruta, sólo los 42 países de WIOD'],
    ['neta_central', 'Neta, central'], ...(con77 ? [['neta_77', 'Neta, sólo las 77 economías medidas por ramas']] : []), ['neta_42', 'Neta, sólo los 42 países de WIOD']];
  // economías de medición agregada (África subsahariana, Asia central, Oriente Medio; 5 dic. 2026)
  const G = M.agregados || {};
  if (con77 && G.n) {
    const set = (id, v) => document.querySelectorAll('.' + id).forEach((e) => { e.textContent = v; });
    set('agr-n', String(G.n)); set('agr-obr', f0(z.obreros_central - z.obreros_77)); set('agr-masa77', f0(z.bruta_77));
    set('agr-dif', d3.format('.1f')((z.bruta_central / z.bruta_77 - 1) * 100) + PCT);
    if (b18) { set('agr-nf', pct(z.neta_central, b18.neta_central)); set('agr-nfc', pct(z.neta_77, b18.neta_77)); }
    const rg = (n) => (G.regiones || []).find((r) => r.region_mapa === n) || {};
    [['ssa', 'África subsahariana'], ['me', 'Oriente Medio y norte de África'], ['ac', 'Asia central'], ['al', 'América Latina y el Caribe'], ['ao', 'Asia oriental y el Pacífico'], ['as', 'Asia del Sur'], ['eu', 'Europa']].forEach(([k, n]) => {
      const r = rg(n); set('agr-' + k + '-n', String(r.n || 0)); set('agr-' + k + '-o', f1(r.obreros_mill || 0)); });
    const tg = $('t-agr');
    if (tg) { tg.replaceChildren();
      G.paises.slice(0, 15).forEach((r) => { const tr = document.createElement('tr');
        [r.pais, r.region_mapa, f2(r.obreros_mill), f2(r.e), r.e_neta == null ? '—' : f2(r.e_neta), f1(r.plustrabajo_mill_h / 1000)]
          .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tg.append(tr); nombrarPais(tr.firstChild, r.pais); }); }
  }
  legend('l-amp', ser.map((x) => x[1]));
  lineChart('c-amp', S, ser.map(([key, label]) => ({ key, label })), { tipfmt: d3.format(',.0f'), prov: 2015, aria: 'Masa mundial de plustrabajo: central, sólo las 77 economías medidas por ramas y sólo los 42 países de WIOD' });
  const tb = $('t-amp');
  if (tb) {
    tb.replaceChildren();
    M.paises.slice(0, 15).forEach((r) => { const tr = document.createElement('tr');
      [r.pais, f1(r.obreros_mill), f2(r.e), r.e_neta == null ? '—' : f2(r.e_neta), f1(r.plustrabajo_mill_h / 1000), r.fuente_obreros || '—']
        .forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); nombrarPais(tr.firstChild, r.pais); });
  }
}

function drawTF(T) {
  $('transformacion').hidden = false;
  const S = T.serie, z = S[S.length - 1];
  set('tf-desv', f1(z.desv_mediana) + PCT); set('tf-rho', f2(z.spearman_mediana)); set('tf-pos', f0(T.pct_spearman_pos) + PCT);
  document.querySelectorAll('.tf-anio').forEach((e) => { e.textContent = T.anio_ramas; });
  document.querySelectorAll('.tf-n').forEach((e) => { e.textContent = T.n_paises; });
  const s1 = [['desv_mediana', 'Mediana de los países'], ['desv_USA', 'EE.UU.'], ['desv_DEU', 'Alemania'], ['desv_CHN', 'China'], ['desv_IND', 'India']];
  legend('l-tf-desv', s1.map((x) => x[1]));
  lineChart('c-tf-desv', S, s1.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Desviación media de los precios respecto de los valores' });
  const tb = $('t-tf-ramas'); tb.replaceChildren();
  T.ramas.forEach((r) => { const tr = document.createElement('tr'); [r.nombre, f2(r.precio_valor), r.composicion == null ? '—' : f1(r.composicion)].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
  const s2 = [['altos_ingresos', 'Países de altos ingresos (de los 43)'], ['USA', 'EE.UU.'], ['DEU', 'Alemania'], ['JPN', 'Japón'], ['CHN', 'China'], ['IND', 'India']];
  legend('l-tf-com', s2.map((x) => x[1]));
  lineChart('c-tf-com', T.comercio, s2.map(([key, label]) => ({ key, label })), { tipfmt: (v) => d3.format(',.0f')(v) + ' mil millones de h', ref: 0, aria: 'Trabajo incorporado en el comercio exterior' });
  const MS = T.moseley;
  if (MS && MS.serie) {
    set('tf-red', f0(MS.redistribuido_pct) + PCT); set('tf-cve', f2(MS.cv_efectivas)); set('tf-cvv', f2(MS.cv_valores)); set('tf-igu', f0(MS.pct_igualacion) + PCT);
    set('tf-dv', f1(MS.desv_valor) + PCT); set('tf-dpp', f1(MS.desv_pp) + PCT); set('tf-ppm', f0(MS.pct_pp_mejor) + PCT);
    const z2 = MS.serie[MS.serie.length - 1], a2 = MS.serie[0];
    set('tf-rm0', f1(a2.mundo_moseley) + PCT); set('tf-rm', f1(z2.mundo_moseley) + PCT); set('tf-rt', f1(z2.mundo_tssi) + PCT);
    const s4 = [['mundo_moseley', '43 países: Moseley (central)'], ['mundo_tssi', '43 países: TSSI'], ['USA_moseley', 'EE.UU.: Moseley'], ['USA_tssi', 'EE.UU.: TSSI'], ['CHN_moseley', 'China: Moseley'], ['CHN_tssi', 'China: TSSI']];
    legend('l-tf-mt', s4.map((x) => x[1]));
    lineChart('c-tf-mt', MS.serie, s4.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Tasa de ganancia de las ramas productivas, Moseley y TSSI' });
    const tm = $('t-tf-mr');
    if (tm) { tm.replaceChildren(); MS.ramas.forEach((r) => { const tr = document.createElement('tr'); [r.nombre, d3.format('+.1f')(r.transferencia_pct) + PCT, f1(r.tasa_en_valores) + PCT, f1(r.tasa_efectiva) + PCT].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tm.append(tr); }); }
  }
  const tc = $('t-tf-conc');
  if (tc && T.conciliacion && T.conciliacion.length) {
    tc.replaceChildren();
    T.conciliacion.forEach((r) => { const tr = document.createElement('tr'); [r.nombre, f0(r.asalariados_pct) + PCT, f2(r.v1), f2(r.v1_asalariados), f2(r.moseley)].forEach((x) => { const td = document.createElement('td'); td.textContent = x; tr.append(td); }); tc.append(tr); });
    const ag = T.conciliacion.find((r) => r.nombre === 'Agricultura');
    if (ag) { set('tf-ag-v1', f2(ag.v1)); set('tf-ag-v1a', f2(ag.v1_asalariados)); set('tf-ag-mo', f2(ag.moseley)); set('tf-ag-as', f0(ag.asalariados_pct) + PCT); }
    if (T.conciliacion_explicada_pct != null) set('tf-ag-expl', f0(T.conciliacion_explicada_pct) + PCT);
  }
  if (T.icio && T.icio.serie && T.icio.serie.length) {
    const I = T.icio; $('tf-icio').hidden = false;
    document.querySelectorAll('.tf-ifin').forEach((e) => { e.textContent = I.anio_fin; });
    set('tf-in', f0(I.n_paises)); set('tf-idesv', f1(I.desv_fin) + PCT);
    const ci = I.comercio[I.comercio.length - 1]; if (ci) { set('tf-icalto', f0(ci.altos_ingresos)); set('tf-icchn', f0(ci.CHN)); set('tf-icind', f0(ci.IND)); }
    const s5 = [['desv_mediana', 'Mediana de los países'], ['desv_USA', 'EE.UU.'], ['desv_DEU', 'Alemania'], ['desv_CHN', 'China'], ['desv_IND', 'India'], ['desv_MEX', 'México']];
    legend('l-tf-idesv', s5.map((x) => x[1]));
    lineChart('c-tf-idesv', I.serie, s5.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Desviación media de los precios respecto de los valores con las tablas mundiales de la OCDE', cortes: true });
    const s6 = [['altos_ingresos', 'Países de altos ingresos'], ['USA', 'EE.UU.'], ['DEU', 'Alemania'], ['CHN', 'China'], ['IND', 'India'], ['MEX', 'México']];
    legend('l-tf-icom', s6.map((x) => x[1]));
    lineChart('c-tf-icom', I.comercio, s6.map(([key, label]) => ({ key, label })), { tipfmt: (v) => d3.format(',.0f')(v) + ' mil millones de h', ref: 0, aria: 'Trabajo incorporado en el comercio exterior con las tablas mundiales de la OCDE', cortes: true });
  }
  if (T.ponderada && T.ponderada.length) {
    const W = T.ponderada, w = W[W.length - 1];
    set('tf-pond', f0(w.plustrabajo_ponderado_mmh)); set('tf-sinpond', f0(w.plustrabajo_mmh)); set('tf-cnp', f1(w.pct_china_ponderado) + PCT);
    set('tf-wcn', f2(w.peso_china)); set('tf-win', f2(w.peso_india)); set('tf-wus', f2(w.peso_eeuu));
    const s3 = [['plustrabajo_mmh', 'Horas de trabajo explotado (sin ponderar)'], ['plustrabajo_ponderado_mmh', 'Horas del mercado mundial (ponderadas por productividad)']];
    legend('l-tf-pond', s3.map((x) => x[1]));
    lineChart('c-tf-pond', W, s3.map(([key, label]) => ({ key, label })), { tipfmt: d3.format(',.0f'), aria: 'Masa mundial de plustrabajo ponderada' });
  }
}

function drawIA(A, E) {
  if (!A || !A.length) return;
  $('ia').hidden = false;
  const last = A[A.length - 1];
  set('ia-fin', last.anio); set('ia-pct-corp', f1(last.pct_ganancia_ia_en_corporativas) + PCT);
  set('ia-pct-mundo', f1(last.pct_ganancia_ia_en_masa_mundial) + PCT); set('ia-pct-inv', f1(last.pct_inversion_ia_en_inversion_privada) + PCT);
  const t0 = A.find((r) => r.tasa_ia_sobre_capital_fijo != null) || last;
  set('ia-tf', f0(last.tasa_ia_sobre_capital_fijo)); set('ia-tn', f0(last.tasa_nfc_hc_sin_ppi)); set('ia-ta', f0(last.tasa_ia_sobre_activos) + PCT); set('ia-a0', String(t0.anio)); set('ia-tf0', f0(t0.tasa_ia_sobre_capital_fijo));
  const s1 = [['tasa_ia_sobre_capital_fijo', 'Grupo IA: ganancia operativa / capital fijo'], ['tasa_ia_sobre_activos', 'Grupo IA: ganancia operativa / activos totales'], ['tasa_nfc_hc_sin_ppi', 'No financiero EE.UU. (costo histórico, sin propiedad intelectual)'], ['tasa_nfc_sin_ia', 'No financiero EE.UU. sin el grupo IA']];
  legend('l-ia1', s1.map((x) => x[1]));
  lineChart('c-ia1', A, s1.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.1f')(v) + PCT, aria: 'Tasa de ganancia del grupo IA' });
  const s2 = [['pct_ganancia_ia_en_corporativas', 'Ganancias corporativas de EE.UU.'], ['pct_inversion_ia_en_inversion_privada', 'Inversión privada no residencial de EE.UU.'], ['pct_ganancia_ia_en_masa_mundial', 'Masa mundial de ganancia bruta']];
  legend('l-ia2', s2.map((x) => x[1]));
  lineChart('c-ia2', A, s2.map(([key, label]) => ({ key, label })), { yfmt: (v) => v + PCT, tipfmt: (v) => d3.format('.2f')(v) + PCT, aria: 'Peso del grupo IA' });
  const yrs = E.slice(-4); const emp = Object.keys(E[0]).filter((k) => k !== 'anio').sort();
  const h = $('t-ia-h'); h.replaceChildren(); const hr = document.createElement('tr');
  ['Empresa', ...yrs.map((r) => String(r.anio))].forEach((t) => { const th = document.createElement('th'); th.textContent = t; hr.append(th); }); h.append(hr);
  const tb = $('t-ia'); tb.replaceChildren();
  emp.forEach((e) => { const tr = document.createElement('tr'); [e, ...yrs.map((r) => (r[e] == null ? '—' : f0(r[e])))].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
}

// competencia por la IA: inversión de un trimestre y valor de los laboratorios, EE.UU. y China
function drawIAComp(I) {
  if (!I || !I.empresas || !$('c-ia-comp')) return;
  const suma = (p, k) => I.empresas.filter((e) => e.p === p && e[k]).reduce((a, e) => a + e[k], 0) / 1e3, a = suma('USA', 'inv'), b = suma('CHN', 'inv');
  set('iac-a', f0(a)); set('iac-b', f0(b)); set('iac-v', f1(a / b)); set('iac-h', f1(a / I.mu));
  [['c-ia-comp', 'l-ia-comp', 'inv', 'nube', 'Inversión de un trimestre por empresa, en miles de millones de dólares'], ['c-ia-lab', 'l-ia-lab', 'val', 'laboratorio', 'Valor de los laboratorios, en miles de millones de dólares']].forEach(([id, ley, k, papel, aria]) => {
    const el = $(id); if (!el || !el.isConnected) return; legend(ley, ['EE.UU.', 'China']); const cols = LEY[ley].cols;
    const L = I.empresas.filter((e) => e.papel === papel).sort((x, y) => y[k] - x[k]); el.replaceChildren(); el.classList.add('escanos', 'sin-mitad');
    const lista = d3.select(el).append('ol').style('--filas', L.length).attr('aria-label', tr(aria));
    L.forEach((e) => { const li = lista.append('li').classed('sin-dato', !!e.est).style('--c', cols[e.p === 'USA' ? 0 : 1]).style('--v', e[k] / L[0][k] * 100 + '%'), v = e[k] / 1e3;
      li.append('span').attr('class', 'pais').text(e.n + (e.est ? '*' : '')); li.append('span').attr('class', 'via').append('i'); li.append('b').text(v < 10 ? f1(v) : f0(v)); });
  });
}

function drawTiempo(T, Dc) {
  const a = T[0], z = T[T.length - 1];
  document.querySelectorAll('.t-fin').forEach((e) => { e.textContent = z.anio; });
  document.querySelectorAll('.t-ini').forEach((e) => { e.textContent = a.anio; });
  set('t-n', f1(z.obreros_productivos_mill)); set('t-n0', f1(a.obreros_productivos_mill));
  set('t-sem', '40'); set('t-nec', f1(z.semana_tc_necesario) + ' h'); set('t-nec0', f1(a.semana_tc_necesario) + ' h');
  set('t-plus', f1(z.semana_tc_plustrabajo) + ' h'); set('t-plus0', f1(a.semana_tc_plustrabajo) + ' h');
  set('t-masa', f1(z.horas_plustrabajo_mmh)); set('t-masa0', f1(a.horas_plustrabajo_mmh));
  legend('l-sem', ['Trabajo necesario (semana de 40 h)', 'Plustrabajo (semana de 40 h)', 'Semana media pagada (tiempo completo y parcial)']);
  lineChart('c-sem', T, [{ key: 'semana_tc_necesario', label: 'Necesario' }, { key: 'semana_tc_plustrabajo', label: 'Plustrabajo' }, { key: 'semana_horas', label: 'Semana media pagada' }], { yfmt: (v) => v + ' h', tipfmt: (v) => d3.format('.1f')(v) + ' h', aria: 'Trabajo necesario y plustrabajo semanal' });
  lineChart('c-hplus', T, [{ key: 'horas_plustrabajo_mmh', label: 'Plustrabajo' }], { tipfmt: d3.format(',.1f'), aria: 'Masa anual de plustrabajo en horas' });
  set('t-desc-intro', `Entre ${Dc.desde} y ${Dc.hasta} la masa anual de plustrabajo se multiplica por ${f2(Dc.factor_total)}: horas de plustrabajo = obreros × horas por obrero × e/(1+e).`);
  const tb = $('t-desc'); tb.replaceChildren();
  Dc.factores.forEach((r) => { const tr = document.createElement('tr'); [r.factor, f2(r.multiplica), f1(r.aporte_pct) + PCT].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); tb.append(tr); });
  legend('l-melt', ['USD corrientes por hora', 'USD de 2017 por hora']);
  lineChart('c-melt', T, [{ key: 'expresion_monetaria_hora', label: 'Corrientes' }, { key: 'expresion_monetaria_hora_real', label: 'De 2017' }], { tipfmt: (v) => d3.format('.1f')(v) + ' USD', aria: 'Expresión monetaria del tiempo de trabajo' });
}

Promise.all(['meta', 'eeuu_bandas', 'eeuu_referencias', 'eeuu_quiebres', 'eeuu_decadas', 'eeuu_masa', 'mundo_tasas', 'mundo_masa', 'eeuu_trimestral', 'eeuu_sensibilidad'].map(get)).then(([meta, bandas, ref, quiebres, decadas, masa, mtasas, mmasa, trim, sens]) => {
  D = { meta, bandas, ref, quiebres, decadas, masa, mtasas, mmasa, trim, sens }; draw(); drawSismo(bandas, quiebres); indiceActivo();
  if (hay('tiempo', 'c-sem')) Promise.all([get('eeuu_tiempo'), get('eeuu_descomposicion')]).then(([T, Dc]) => { D.T = T; D.Dc = Dc; drawTiempo(T, Dc); });
  if (meta.mundo_horas) Promise.all([get('mundo_horas'), get('mundo_horas_paises')]).then(([H, Pz]) => { D.H = H; D.Pz = Pz; drawHM(H, Pz, meta); });
  if (meta.mundo_horas && hay('horas-mundo')) get('mundo_horas_ampliado').then((M) => { D.AMP = M; drawAMP(M); }).catch(() => {});
  if (meta.contratendencias && hay('contratendencias', 'c-ct-fases-i')) get('contratendencias').then((CT) => { D.CT = CT; $('contratendencias').hidden = false; drawCT(CT); });
  if (meta.transformacion && hay('transformacion', 'c-tf-icom')) get('transformacion').then((TF) => { D.TF = TF; drawTF(TF); });
  if (meta.robustez_neta && hay('horas-mundo', 'c-rn')) get('robustez_neta').then((RN) => { D.RN = RN; drawRN(RN); });
  if (meta.replicacion && hay('replicacion')) get('replicacion').then((RP) => { D.RP = RP; drawRP(RP); });
  if (meta.bloque_b && hay('supuestos')) get('bloque_b').then((BB) => { D.BB = BB; drawBB(BB); });
  if (meta.fuerzas && hay('fuerzas', 'c-fz')) get('fuerzas').then((FZ) => { D.FZ = FZ; drawFZ(FZ); });
  if (meta.ia && hay('ia')) Promise.all([get('ia_agregado'), get('ia_empresas')]).then(([A, E]) => { D.iaA = A; D.iaE = E; drawIA(A, E); });
  if (hay('ia')) get('ia_competencia').then((I) => { D.iaC = I; drawIAComp(I); }).catch(() => {});
  if (hay('guerra')) get('guerra').then((GU) => { D.GU = GU; drawGuerra(GU); }).catch(() => {});
  if (hay('guerra')) get('guerra_globo').then(drawGuerraDetalle).catch(() => {});
  if (hay('antagonismo')) get('antagonismo').then((AN) => { D.AN = AN; drawAntag(AN); }).catch(() => {});
  if (hay('granero', 'c-granero')) get('granero').then((GR) => { D.GR = GR; drawGranero(GR); }).catch(() => {});
  if (hay('riqueza', 'c-riqueza')) get('riqueza').then((RQ) => { D.RQ = RQ; drawRiqueza(RQ); }).catch(() => {});
  if (hay('salud-mental')) get('salud_mental').then((SMd) => { D.SM = SMd; drawSalud(SMd); }).catch(() => {});
  if (hay('mujeres', 'c-mujeres')) get('mujeres').then((MJd) => { D.MJ = MJd; drawMujeres(MJd); }).catch(() => {});
  if (hay('imperialismo')) get('imperialismo').then((IMd) => { D.IM = IMd; drawImperialismo(IMd); }).catch(() => {});
  if (hay('reaccion')) get('reaccion').then((RXd) => { D.RX = RXd; drawReaccion(RXd); }).catch(() => {});
  if (hay('china')) get('china').then((CNd) => { D.CN = CNd; drawChina(CNd); }).catch(() => {});
  let t, w0 = innerWidth; window.addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(() => { draw(); drawSismo(D.bandas, D.quiebres); if (D.T) drawTiempo(D.T, D.Dc); if (D.H) drawHM(D.H, D.Pz, D.meta); if (D.iaA) drawIA(D.iaA, D.iaE); if (D.CT) drawCT(D.CT); if (D.TF) drawTF(D.TF); if (D.FZ) drawFZ(D.FZ); if (D.BB) drawBB(D.BB); if (D.RN) drawRN(D.RN); if (D.RP) drawRP(D.RP); if (D.AMP) drawAMP(D.AMP); if (D.AN) drawAntag(D.AN); if (D.GR) drawGranero(D.GR); if (D.RQ) drawRiqueza(D.RQ); if (D.SM) drawSalud(D.SM); if (D.MJ) drawMujeres(D.MJ); if (D.IM) drawImperialismo(D.IM); if (D.RX) drawReaccion(D.RX); if (D.CN) drawChina(D.CN); }, 150); });
}).catch((e) => { const l = document.querySelector('.lede'); if (l) l.insertAdjacentText('afterend', ' No se pudieron cargar los datos: ' + e); });
