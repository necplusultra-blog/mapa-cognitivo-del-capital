/* Pestaña Globo del Mapa cognitivo del capital: representación planetaria de los datos del sitio.
 *
 * Todo lo que se dibuja sale de site/data/globo.json (sismografo/globo.py), que reúne resultados ya publicados:
 *   - columnas hexagonales: proletarios productivos (o masa de plustrabajo) de cada país, repartidos entre sus
 *     ciudades según su población (aproximación declarada) y agrupados en celdas;
 *   - color de los países: tasa de plusvalor en horas, proletarios productivos por cada 100 habitantes, minutos
 *     diarios de plustrabajo por habitante o transferencia de valor en los precios de producción;
 *   - arcos: saldo de horas que cada economía cede, repartido entre las que reciben (fondo común del mercado mundial);
 *   - anillos: países productores de las líneas de la rama criminal.
 * Los textos vienen de contenido/globo.yml (window.GLOBO_TEXTOS, generado por sismografo/paginas.py).
 * Bibliotecas: globe.gl (three.js), topojson-client, d3; polígonos de Natural Earth (world-atlas, 1:50 millones).
 */
(function () {
  'use strict';
  var TX = window.GLOBO_TEXTOS || {};
  var B = document.body, BASE = B.getAttribute('data-base') || '', LANG = B.getAttribute('data-lang') || 'es';
  var C = { ocre: '#d6c39a', agua: '#8cc0bd', cede: '#e2673f', recibe: '#7ea6d8', crimen: '#ff4d5e', tinta: '#e8e4d8', gris: '#9b978b' };

  function T(k, vars) {
    var v = k.split('.').reduce(function (o, p) { return o && o[p]; }, TX);
    if (v == null || v === '') v = k;
    v = String(v);
    if (vars) v = v.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] != null ? vars[n] : m; });
    return v;
  }
  // números: coma decimal y punto de millares en español (como el resto del sitio); convención británica en inglés
  function fmt(x, d) {
    if (x == null || !isFinite(x)) return '—';
    var s = Number(x).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
    return LANG === 'es' ? s.replace(/,/g, '§').replace(/\./g, ',').replace(/§/g, '.') : s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  var D, META = {}, FEAT = [], G, IDX = {};
  var S = { anio: null, columnas: 'obreros', color: 'e', flujos: 'icio', criminal: false, sel: null, linea: null, girar: true, hover: null };
  var maxHex = 0, escalaHex = 1, reproduciendo = null, VISTA = { lat: 22, lng: 78, altitude: window.innerWidth <= 900 ? 3.3 : 2.6 };

  // ------------------------------------------------------------------ magnitudes por país y año
  function i(anio) { return D.anios.indexOf(anio); }
  function val(P, k, anio) {
    var j = i(anio); if (!P || j < 0) return null;
    if (k === 'densidad') { var o = P.obreros[j], p = P.pob[j]; return o != null && p ? o / p * 100 : null; }
    if (k === 'minutos') { var m = P.plus[j], q = P.pob[j]; return m != null && q ? m * 1e3 / q / 365 * 60 : null; }
    if (k === 'icio' || k === 'comercio') { var f = flujoPais(k, P.iso, anio); return f ? f[1] : null; }
    var a = P[k]; return a ? a[j] : null;
  }
  function anioFlujo(fuente, anio) {
    var F = D.flujos[fuente]; if (!F) return null;
    var a = F.anios.filter(function (y) { return y <= anio; });
    return a.length ? a[a.length - 1] : F.anios[0];
  }
  function flujoPais(fuente, iso, anio) {
    var F = D.flujos[fuente]; if (!F || !F.paises[iso]) return null;
    return F.paises[iso][String(anioFlujo(fuente, anio))] || null;
  }
  function mundo(k, anio) { var j = i(anio); return D.mundo[k] ? D.mundo[k][j] : null; }
  function eMundo(anio) {
    var j = i(anio), p = 0, n = 0;
    Object.keys(D.paises).forEach(function (iso) { var P = D.paises[iso]; if (P.plus[j] != null && P.necesario[j] != null) { p += P.plus[j]; n += P.necesario[j]; } });
    return n ? p / n : null;
  }

  // ------------------------------------------------------------------ escalas de color
  var ESC = {};
  function construirEscalas() {
    function rango(k, q0, q1) {
      var v = [];
      Object.keys(D.paises).forEach(function (iso) { D.anios.forEach(function (y) { var x = val(D.paises[iso], k, y); if (x != null && isFinite(x)) v.push(x); }); });
      v.sort(d3.ascending);
      return [d3.quantile(v, q0), d3.quantile(v, q1)];
    }
    var rampa = d3.interpolateRgbBasis(['#1a2230', '#24435a', '#3f7f8c', '#8cc0bd', '#e8e4d8']);
    var re = rango('e', 0.03, 0.97), rd = rango('densidad', 0.02, 0.98), rm = rango('minutos', 0.02, 0.98);
    ESC.e = { f: d3.scaleSequential(rampa).domain(re).clamp(true), d: re, dec: 1 };
    ESC.densidad = { f: d3.scaleSequential(rampa).domain([0, rd[1]]).clamp(true), d: [0, rd[1]], dec: 0 };
    ESC.minutos = { f: d3.scaleSequential(rampa).domain([0, rm[1]]).clamp(true), d: [0, rm[1]], dec: 0 };
    var div = d3.interpolateRgbBasis([C.cede, '#5b3a33', '#252b35', '#33465e', C.recibe]);
    ESC.icio = { f: d3.scaleDiverging(div).domain([-50, 0, 50]).clamp(true), d: [-50, 50], dec: 0, div: true };
  }
  function colorPais(iso) {
    var P = D.paises[iso];
    if (S.color === 'ninguno' || !P) return 'rgba(36, 42, 52, .78)';
    var x = val(P, S.color, S.anio);
    if (x == null) return 'rgba(36, 42, 52, .78)';
    var c = d3.color(ESC[S.color].f(x)); c.opacity = 0.88; return c.formatRgb();
  }
  function atenuado(iso) {
    if (S.linea) { var L = D.criminal.filter(function (l) { return l.linea === S.linea; })[0]; return L && L.paises.indexOf(iso) < 0; }
    return false;
  }

  // ------------------------------------------------------------------ capas del globo
  function puntos() {
    var k = S.columnas, j = i(S.anio), out = [];
    D.puntos.forEach(function (p) {
      var P = D.paises[p[2]]; if (!P) return;
      var t = P[k] ? P[k][j] : null; if (!t) return;
      out.push({ lat: p[0], lng: p[1], w: t * p[3], iso: p[2] });
    });
    return out;
  }
  function estimarEscalaHex() {
    // altura fija para todos los años de una misma capa: se estima el máximo con celdas de 2° (las de globe.gl
    // son algo menores), para que la columna más alta quede cerca de 0,3 radios terrestres
    var k = S.columnas, mx = 0;
    D.anios.forEach(function (y) {
      var j = i(y), cel = {};
      D.puntos.forEach(function (p) {
        var P = D.paises[p[2]]; if (!P || !P[k] || !P[k][j]) return;
        var key = Math.round(p[0] / 2) + ':' + Math.round(p[1] / 2);
        cel[key] = (cel[key] || 0) + P[k][j] * p[3];
      });
      Object.keys(cel).forEach(function (c) { if (cel[c] > mx) mx = cel[c]; });
    });
    escalaHex = 0.3 / (mx || 1);
  }
  var colHex = d3.scaleLinear().domain([0, 0.09, 0.3]).range(['#4a4336', '#9a8a68', '#f1e2bd']).clamp(true);

  function arcos() {
    if (S.flujos === 'ninguno' || !D.flujos[S.flujos]) return [];
    var F = D.flujos[S.flujos], y = String(anioFlujo(S.flujos, S.anio)), ced = [], rec = [], sr = 0;
    Object.keys(F.paises).forEach(function (iso) {
      var v = F.paises[iso][y], P = D.paises[iso]; if (!v || v[0] == null || !P || !P.centro) return;
      if (v[0] < 0) ced.push({ iso: iso, v: -v[0], P: P }); else if (v[0] > 0) { rec.push({ iso: iso, v: v[0], P: P }); sr += v[0]; }
    });
    var A = [];
    ced.forEach(function (c) {
      rec.forEach(function (r) {
        var f = c.v * r.v / sr;
        A.push({ startLat: c.P.centro[0], startLng: c.P.centro[1], endLat: r.P.centro[0], endLng: r.P.centro[1], v: f, de: c.iso, a: r.iso });
      });
    });
    A.sort(function (a, b) { return b.v - a.v; });
    A = A.slice(0, 120);
    var mx = A.length ? A[0].v : 1;
    A.forEach(function (a) { a.s = a.v / mx; });
    if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
    return A;
  }
  function anillos() {
    if (!S.criminal) return [];
    var R = [], mx = d3.max(D.criminal, function (l) { return l.plus[1] || 0; }) || 1;
    D.criminal.forEach(function (L) {
      if (S.linea && L.linea !== S.linea) return;
      L.paises.forEach(function (iso, k) {
        var P = D.paises[iso]; if (!P || !P.centro) return;
        R.push({ lat: P.centro[0], lng: P.centro[1], px: 10 + 30 * Math.sqrt((L.plus[1] || 0) / mx), linea: L.linea, tipo: 'crimen', iso: iso });
      });
    });
    return R;
  }
  function etiquetas() {
    var k = S.columnas, j = i(S.anio);
    var L = Object.keys(D.paises).filter(function (iso) { return D.paises[iso].centro && D.paises[iso][k][j] != null; })
      .sort(function (a, b) { return D.paises[b][k][j] - D.paises[a][k][j]; }).slice(0, 9);
    if (S.sel && L.indexOf(S.sel) < 0) L.push(S.sel);
    return L.map(function (iso) { var P = D.paises[iso]; return { lat: P.centro[0], lng: P.centro[1], iso: iso, tipo: 'etq' }; });
  }

  function actualizarCapas(todo) {
    maxHex = 0;
    G.hexBinPointsData(puntos());
    G.polygonCapColor(function (f) { var iso = f.properties.iso; return atenuado(iso) ? 'rgba(30, 34, 42, .55)' : colorPais(iso); })
     .polygonAltitude(function (f) { return f.properties.iso === S.sel ? 0.012 : f.properties.iso === S.hover ? 0.009 : 0.004; })
     .polygonStrokeColor(function (f) { return f.properties.iso === S.sel ? C.ocre : 'rgba(232, 228, 216, .16)'; });
    G.arcsData(arcos());
    G.htmlElementsData(etiquetas().concat(anillos()));
    setTimeout(leyenda, 60);
    if (todo !== false) { panel(); chispa(); }
  }

  // ------------------------------------------------------------------ montaje
  function montar() {
    var el = $('globo');
    G = Globe({ rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true } })(el)
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true).atmosphereColor(C.agua).atmosphereAltitude(0.13)
      .showGraticules(true)
      .polygonsData(FEAT).polygonSideColor(function () { return 'rgba(0,0,0,0)'; }).polygonsTransitionDuration(250)
      .polygonLabel(function () { return ''; })
      .hexBinPointLat('lat').hexBinPointLng('lng').hexBinPointWeight('w')
      .hexBinResolution(3).hexMargin(0.18).hexBinMerge(true).hexTransitionDuration(0)
      .hexAltitude(function (d) { var a = d.sumWeight * escalaHex; if (d.sumWeight > maxHex) maxHex = d.sumWeight; return a; })
      .hexTopColor(function (d) { return colHex(d.sumWeight * escalaHex); })
      .hexSideColor(function (d) { var c = d3.color(colHex(d.sumWeight * escalaHex)).darker(1.1); c.opacity = 0.92; return c.formatRgb(); })
      .arcColor(function () { return ['rgba(226, 103, 63, .85)', 'rgba(126, 166, 216, .85)']; })
      .arcStroke(function (d) { return 0.08 + 0.95 * Math.sqrt(d.s); })
      .arcAltitudeAutoScale(0.26).arcDashLength(0.28).arcDashGap(0.72).arcDashInitialGap(function () { return Math.random(); })
      .arcDashAnimateTime(function (d) { return 2600 + 1800 * (1 - d.s); }).arcsTransitionDuration(0)
      .arcLabel(function (d) { return '<div class="globo-tip" style="position:static">' + esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + '<br><span class="n">' + fmt(d.v, 1) + ' ' + T('panel.mil_millones_h') + '</span></div>'; })
      .htmlElement(function (d) {
        var e = document.createElement('div');
        if (d.tipo === 'crimen') {
          // anillo pulsante de la rama criminal (HTML, para que el trazo tenga grosor legible a cualquier distancia)
          e.className = 'anillo-crimen'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.style.animationDelay = (-Math.random() * 2.4).toFixed(2) + 's';
          e.title = nom(d.iso); return e;
        }
        e.className = 'globo-etq'; e.textContent = nom(d.iso);
        e.style.cssText = 'font:500 10px/1 "IBM Plex Sans Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:' + (d.iso === S.sel ? C.ocre : 'rgba(232,228,216,.78)') +
          ';pointer-events:none;white-space:nowrap;transform:translate(-50%,-160%);text-shadow:0 0 4px #0a0d12,0 0 2px #0a0d12;transition:opacity .25s';
        return e;
      })
      .htmlAltitude(0.02).htmlTransitionDuration(0)
      .htmlElementVisibilityModifier(function (e, v) { e.style.opacity = v ? 1 : 0; });
    var mat = G.globeMaterial(); mat.color.set('#0d1219'); if (mat.emissive) mat.emissive.set('#06090d'); if ('shininess' in mat) mat.shininess = 4;
    var ctl = G.controls(); ctl.autoRotate = true; ctl.autoRotateSpeed = 0.32; ctl.enableDamping = true; ctl.minDistance = 130; ctl.maxDistance = 650;
    ctl.addEventListener('start', function () { if (S.girar) { S.girar = false; ctl.autoRotate = false; botones(); } });
    G.pointOfView(VISTA, 0);
    function medir() {
      var w = el.clientWidth, h = el.clientHeight; G.width(w).height(h);
      var ancho = window.innerWidth > 900;
      G.globeOffset(ancho ? [-Math.min(60, w * 0.04), 24] : [0, -h * 0.04]);
    }
    medir(); new ResizeObserver(medir).observe(el);
    // País bajo el cursor: se busca el punto de la superficie bajo el puntero (toGlobeCoords) y el polígono que lo
    // contiene, para que las columnas y los arcos no tapen a los países.
    var pend = false, abajo = null;
    el.addEventListener('pointermove', function (ev) {
      var r = el.getBoundingClientRect(); S.mx = ev.clientX - r.left; S.my = ev.clientY - r.top; posTip();
      if (pend) return; pend = true;
      requestAnimationFrame(function () {
        pend = false;
        var iso = paisEn(S.mx, S.my);
        if (iso !== S.hover) { S.hover = iso; tip(); G.polygonAltitude(G.polygonAltitude()); el.style.cursor = iso ? 'pointer' : ''; }
      });
    });
    el.addEventListener('pointerleave', function () { S.hover = null; tip(); });
    el.addEventListener('pointerdown', function (ev) { abajo = [ev.clientX, ev.clientY]; });
    el.addEventListener('pointerup', function (ev) {
      if (!abajo || Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]) > 5) return;   // fue un arrastre
      var r = el.getBoundingClientRect();
      seleccionar(paisEn(ev.clientX - r.left, ev.clientY - r.top), true);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { seleccionar(null); S.linea = null; actualizarCapas(); } });
  }
  function paisEn(x, y) {
    var c = G.toGlobeCoords(x, y); if (!c) return null;
    var p = [c.lng, c.lat];
    for (var k = 0; k < FEAT.length; k++) {
      var f = FEAT[k], b = f.bbox;
      if (b[0] <= b[2] ? (p[0] < b[0] || p[0] > b[2]) : (p[0] < b[0] && p[0] > b[2])) continue;
      if (p[1] < b[1] || p[1] > b[3]) continue;
      if (d3.geoContains(f, p)) return f.properties.iso;
    }
    return null;
  }
  function nom(iso) { var P = D.paises[iso]; return P ? (LANG === 'es' ? P.es : P.en) : iso; }

  // ------------------------------------------------------------------ tooltip
  function tip() {
    var t = $('tip'), iso = S.hover;
    if (!iso) { t.hidden = true; return; }
    var P = D.paises[iso];
    if (!P) { t.innerHTML = '<b>' + esc(iso) + '</b><span class="k">' + T('panel.sin_dato') + '</span>'; t.hidden = false; posTip(); return; }
    var j = i(S.anio), h = '<b>' + esc(nom(iso)) + '</b>';
    h += fila(T('panel.obreros'), fmt(P.obreros[j], 1) + ' ' + T('panel.millones'));
    h += fila(T('panel.plus'), fmt(P.plus[j], 1) + ' ' + T('panel.mil_millones_h'));
    h += fila(T('panel.e'), fmt(P.e[j], 2));
    var dn = val(P, 'densidad', S.anio); if (dn != null) h += fila(T('panel.densidad'), fmt(dn, 1));
    var fi = flujoPais('icio', iso, S.anio); if (fi) h += fila(T('panel.transferencia_icio'), (fi[1] > 0 ? '+' : '') + fmt(fi[1], 1) + ' %');
    t.innerHTML = h; t.hidden = false; posTip();
    function fila(k, v) { return '<div><span class="k">' + esc(k) + ':</span> <span class="n">' + v + '</span></div>'; }
  }
  function posTip() {
    var t = $('tip'); if (t.hidden) return;
    var L = $('lamina'), x = (S.mx || 0) + 16, y = (S.my || 0) + 14;
    if (x + t.offsetWidth > L.clientWidth - 8) x = (S.mx || 0) - t.offsetWidth - 14;
    if (y + t.offsetHeight > L.clientHeight - 8) y = (S.my || 0) - t.offsetHeight - 10;
    t.style.left = x + 'px'; t.style.top = y + 'px';
  }

  // ------------------------------------------------------------------ selección
  function seleccionar(iso, volar) {
    if (iso && !D.paises[iso]) iso = null;
    S.sel = iso;
    if (iso && volar) {
      var P = D.paises[iso];
      if (P.centro) G.pointOfView({ lat: P.centro[0], lng: P.centro[1], altitude: 1.75 }, 1100);
      if (S.girar) { S.girar = false; G.controls().autoRotate = false; botones(); }
    }
    actualizarCapas();
  }

  // ------------------------------------------------------------------ mandos
  function mandos() {
    var M = $('mandos');
    function selector(nombre, opciones) {
      var h = '<label class="sel"><span>' + esc(T('mandos.' + nombre)) + '</span><select name="' + nombre + '">';
      opciones.forEach(function (o) { h += '<option value="' + o + '"' + (S[nombre] === o ? ' selected' : '') + '>' + esc(T('mandos.' + nombre + '_' + o)) + '</option>'; });
      return h + '</select></label>';
    }
    var h = '<button class="plegar" id="plegar" aria-expanded="false">' + esc(LANG === 'es' ? 'Capas' : 'Layers') + '</button><fieldset>';
    h += selector('columnas', ['obreros', 'plus', 'plus_neto']);
    h += selector('color', ['e', 'densidad', 'minutos', 'icio', 'ninguno']);
    h += selector('flujos', ['icio', 'comercio', 'ninguno']);
    h += '<label class="chk"><input type="checkbox" id="chk-crimen"' + (S.criminal ? ' checked' : '') + '> <i class="marca-crimen"></i><span>' + esc(T('mandos.criminal')) + '</span></label>';
    h += '<div class="fila"><button id="btn-girar"></button><button id="btn-encuadre">' + esc(T('mandos.encuadre')) + '</button></div></fieldset>';
    M.innerHTML = h;
    if (window.innerWidth <= 900) M.classList.add('cerrado');
    $('plegar').onclick = function () { var c = M.classList.toggle('cerrado'); this.setAttribute('aria-expanded', String(!c)); };
    M.querySelectorAll('select').forEach(function (r) {
      r.addEventListener('change', function () {
        S[r.name] = r.value;
        if (r.name === 'columnas') estimarEscalaHex();
        actualizarCapas();
      });
    });
    $('chk-crimen').addEventListener('change', function () { S.criminal = this.checked; if (!S.criminal) S.linea = null; actualizarCapas(); });
    $('btn-girar').onclick = function () { S.girar = !S.girar; G.controls().autoRotate = S.girar; botones(); };
    $('btn-encuadre').onclick = function () { S.sel = null; G.pointOfView(VISTA, 900); actualizarCapas(); };
    botones();
  }
  function botones() { var b = $('btn-girar'); if (b) { b.textContent = T('mandos.girar'); b.setAttribute('aria-pressed', String(S.girar)); } }

  // ------------------------------------------------------------------ tiempo
  function tiempo() {
    var a0 = D.anios[0], a1 = D.anios[D.anios.length - 1], marcas = '';
    for (var y = a0; y <= a1; y += 5) marcas += '<span>' + y + '</span>';
    if ((a1 - a0) % 5) marcas += '<span>' + a1 + '</span>';
    $('tiempo').innerHTML = '<button id="btn-play" aria-label="' + esc(T('mandos.reproducir')) + '">▶</button><div class="anio-grande" id="anio-grande"></div>' +
      '<div class="pista"><svg class="chispa" id="chispa" preserveAspectRatio="none"></svg><input type="range" id="rango" min="' + a0 + '" max="' + a1 + '" step="1" value="' + S.anio + '" aria-label="' + esc(T('mandos.anio')) + '"><div class="marcas">' + marcas + '</div></div>';
    $('rango').addEventListener('input', function () { fijarAnio(+this.value); });
    $('btn-play').onclick = function () {
      if (reproduciendo) { parar(); return; }
      if (S.anio >= a1) fijarAnio(a0);
      this.textContent = '❚❚'; this.setAttribute('aria-label', T('mandos.pausar'));
      reproduciendo = setInterval(function () { if (S.anio >= a1) { parar(); return; } fijarAnio(S.anio + 1); }, 900);
    };
    function parar() { clearInterval(reproduciendo); reproduciendo = null; var b = $('btn-play'); b.textContent = '▶'; b.setAttribute('aria-label', T('mandos.reproducir')); }
    $('anio-grande').textContent = S.anio;
  }
  function fijarAnio(y) {
    S.anio = y; $('rango').value = y; $('anio-grande').textContent = y;
    actualizarCapas(); tip();
  }
  function chispa() {
    var svg = d3.select('#chispa'), n = svg.node(); if (!n) return;
    var w = n.clientWidth || 300, h = 26, k = S.columnas;
    var serie = S.sel ? D.paises[S.sel][k] : D.mundo[k];
    var x = d3.scaleLinear().domain([D.anios[0], D.anios[D.anios.length - 1]]).range([7, w - 7]);
    var y = d3.scaleLinear().domain([0, d3.max(serie) || 1]).range([h, 2]);
    var pts = D.anios.map(function (a, j) { return [a, serie[j]]; }).filter(function (p) { return p[1] != null; });
    svg.attr('viewBox', '0 0 ' + w + ' ' + h).selectAll('*').remove();
    svg.append('path').attr('class', 'area').attr('d', d3.area().x(function (p) { return x(p[0]); }).y0(h).y1(function (p) { return y(p[1]); })(pts));
    svg.append('path').attr('d', d3.line().x(function (p) { return x(p[0]); }).y(function (p) { return y(p[1]); })(pts));
  }

  // ------------------------------------------------------------------ panel
  function cifra(v, unidad, etiqueta, clase) {
    return '<div class="cifra' + (clase ? ' ' + clase : '') + '"><div class="v">' + v + (unidad ? '<small>' + esc(unidad) + '</small>' : '') + '</div><div class="l">' + esc(etiqueta) + '</div></div>';
  }
  function transferencia(fuente, iso) {
    var f = iso ? flujoPais(fuente, iso, S.anio) : null; if (!f || f[0] == null) return '';
    var ya = anioFlujo(fuente, S.anio), cls = f[0] < 0 ? 'cede' : 'recibe';
    var et = T('panel.transferencia_' + fuente) + ' (' + T('panel.' + cls) + (ya !== S.anio ? ', ' + ya : '') + ')';
    return cifra('<span class="' + cls + '">' + (f[0] > 0 ? '+' : '') + fmt(f[0], 1) + '</span>', T('panel.mil_millones_h'), et + ' · ' + (f[1] > 0 ? '+' : '') + fmt(f[1], 1) + ' %', 'ancha');
  }
  function panel() {
    var h = '', j = i(S.anio), P = S.sel ? D.paises[S.sel] : null;
    if (P) {
      var parte = P.plus[j] != null ? P.plus[j] / mundo('plus', S.anio) * 100 : null;
      h += '<div class="kicker">' + esc(T('panel.antetitulo_pais', { anio: S.anio })) + '</div><h2>' + esc(nom(S.sel)) + '</h2>';
      h += '<p class="medicion">' + esc(T('panel.medicion_' + P.medicion)) + (P.region ? ' · ' + esc(P.region) : '') + '</p>';
      h += '<div class="cifras">' + cifra(fmt(P.obreros[j], 1), T('panel.millones'), T('panel.obreros')) + cifra(fmt(P.plus[j], 1), T('panel.mil_millones_h'), T('panel.plus'))
        + cifra(fmt(P.e[j], 2), '', T('panel.e')) + cifra(fmt(parte, 1), '%', T('panel.parte'))
        + cifra(fmt(val(P, 'minutos', S.anio), 0), 'min', T('panel.minutos')) + cifra(fmt(val(P, 'densidad', S.anio), 1), '', T('panel.densidad'))
        + transferencia('icio', S.sel) + transferencia('comercio', S.sel) + '</div>';
      h += '<h3>' + esc(T('panel.serie')) + '</h3><div class="serie" id="serie"></div>';
      h += '<button class="boton" id="btn-mundo">' + esc(T('panel.volver_mundo')) + '</button>';
    } else {
      var pob = mundo('pob', S.anio), pl = mundo('plus', S.anio), ob = mundo('obreros', S.anio);
      h += '<div class="kicker">' + esc(T('panel.antetitulo_mundo', { anio: S.anio })) + '</div><h2>' + esc(D.n_paises) + (LANG === 'es' ? ' economías' : ' economies') + '</h2>';
      h += '<div class="cifras">' + cifra(fmt(ob, 0), T('panel.millones'), T('panel.obreros')) + cifra(fmt(pl, 0), T('panel.mil_millones_h'), T('panel.plus'))
        + cifra(fmt(eMundo(S.anio), 2), '', T('panel.e')) + cifra(fmt(mundo('plus_neto', S.anio), 0), T('panel.mil_millones_h'), T('panel.plus_neto'))
        + cifra(fmt(pl * 1e3 / pob / 365 * 60, 0), 'min', T('panel.minutos')) + cifra(fmt(ob / pob * 100, 1), '', T('panel.densidad')) + '</div>';
      h += '<h3>' + esc(T('panel.mayores')) + '</h3>' + ranking();
    }
    h += '<h3>' + esc(T('panel.leyenda')) + '</h3><div id="leyenda"></div>';
    if (S.criminal) h += crimen();
    h += '<h3>' + esc(T('lectura.titulo')) + '</h3><p>' + T('lectura.parrafo') + '</p>';
    h += '<details><summary>' + esc(T('como.titulo')) + '</summary>' + T('como.texto') + '</details>';
    h += '<p class="fuente">' + T('fuentes.texto') + '</p>';
    h += '<p class="fuente">' + esc(T('panel.ayuda')) + '<br>' + esc(T('panel.nota_datos', { fecha: META.actualizado || '' })) + '</p>';
    var A = $('panel'), st = A.scrollTop; A.innerHTML = h; A.scrollTop = st;
    if ($('btn-mundo')) $('btn-mundo').onclick = function () { seleccionar(null); G.pointOfView({ altitude: VISTA.altitude }, 900); };
    A.querySelectorAll('.ranking li').forEach(function (li) { li.onclick = function () { seleccionar(li.getAttribute('data-iso'), true); }; });
    A.querySelectorAll('.lineas-crimen li').forEach(function (li) {
      li.onclick = function () { var l = li.getAttribute('data-linea'); S.linea = S.linea === l ? null : l; actualizarCapas(); };
    });
    if (P) serie(P);
    leyenda();
  }
  function ranking() {
    var j = i(S.anio), L = Object.keys(D.paises).filter(function (iso) { return D.paises[iso].plus[j] != null; })
      .sort(function (a, b) { return D.paises[b].plus[j] - D.paises[a].plus[j]; }).slice(0, 10);
    var mx = D.paises[L[0]].plus[j], h = '<ol class="ranking">';
    L.forEach(function (iso, k) {
      var v = D.paises[iso].plus[j];
      h += '<li data-iso="' + iso + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(iso)) + '</span><span class="val">' + fmt(v, 0) + '</span>' +
        '<span class="barra-r"><span style="width:' + (v / mx * 100).toFixed(1) + '%"></span></span></li>';
    });
    return h + '</ol><p class="fuente">' + esc(T('panel.mil_millones_h')) + ' · ' + esc(T('panel.plus')) + '</p>';
  }
  function crimen() {
    var tot = D.criminal_totales || {}, h = '<h3>' + esc(T('criminal.titulo')) + '</h3><p class="muted">' + T('criminal.parrafo') + '</p>';
    var mx = d3.max(D.criminal, function (l) { return l.plus[1] || 0; }) || 1;
    var L = D.criminal.slice().sort(function (a, b) { return (b.plus[1] || 0) - (a.plus[1] || 0); });
    h += '<ul class="lineas-crimen">';
    L.forEach(function (l) {
      var sin = !l.paises.length;
      h += '<li data-linea="' + l.linea + '"' + (S.linea === l.linea ? ' aria-current="true"' : '') + '><div class="nom">' + esc(LANG === 'es' ? l.es : l.en) + '</div>' +
        '<div class="sub">' + fmt(l.plus[0], 1) + '–' + fmt(l.plus[1], 1) + ' ' + esc(T('panel.mil_millones_h')) + ' · ' + fmt(l.pct[0], 2) + '–' + fmt(l.pct[1], 2) + ' % · ' +
        (sin ? esc(T('criminal.sin_lugar')) : esc(l.paises.map(nom).join(', '))) + '</div>' +
        '<div class="rango"><span style="left:0;width:' + ((l.plus[1] || 0) / mx * 100).toFixed(1) + '%"></span><span class="bajo" style="left:0;width:' + ((l.plus[0] || 0) / mx * 100).toFixed(1) + '%"></span></div></li>';
    });
    h += '</ul>';
    if (tot.total_criminal_bajo) h += '<p class="fuente">' + esc(T('criminal.total', { bajo: fmt(tot.total_criminal_bajo[1], 2), alto: fmt(tot.total_criminal_alto[1], 2), tbajo: fmt(tot.total_todo_bajo[1], 2), talto: fmt(tot.total_todo_alto[1], 2) })) + '</p>';
    return h;
  }
  function serie(P) {
    var el = $('serie'); if (!el) return;
    var w = el.clientWidth || 320, h = 92, m = { l: 4, r: 4, t: 6, b: 16 };
    var ix = function (a) { var b = a.filter(function (v) { return v != null; })[0]; return a.map(function (v) { return v != null && b ? v / b * 100 : null; }); };
    var s1 = ix(P.obreros), s2 = ix(P.plus);
    var x = d3.scaleLinear().domain([D.anios[0], D.anios[D.anios.length - 1]]).range([m.l, w - m.r]);
    var all = s1.concat(s2).filter(function (v) { return v != null; });
    var y = d3.scaleLinear().domain([Math.min(80, d3.min(all)), Math.max(120, d3.max(all))]).nice().range([h - m.b, m.t]);
    var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h);
    svg.append('line').attr('class', 'hoy').attr('x1', x(S.anio)).attr('x2', x(S.anio)).attr('y1', m.t).attr('y2', h - m.b);
    svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(100)).attr('y2', y(100)).attr('stroke', '#2a2f38');
    [[s1, C.ocre], [s2, C.agua]].forEach(function (p) {
      svg.append('path').attr('class', 'ln').attr('stroke', p[1]).attr('d', d3.line().defined(function (v) { return v[1] != null; }).x(function (v) { return x(v[0]); }).y(function (v) { return y(v[1]); })(D.anios.map(function (a, j) { return [a, p[0][j]]; })));
    });
    [D.anios[0], D.anios[D.anios.length - 1]].forEach(function (a, k) { svg.append('text').attr('class', 'eje').attr('x', x(a)).attr('y', h - 3).attr('text-anchor', k ? 'end' : 'start').text(a); });
    svg.append('text').attr('class', 'eje').attr('x', w - m.r).attr('y', y(100) - 3).attr('text-anchor', 'end').text('100 = ' + D.anios[0]);
    d3.select(el).append('div').attr('class', 'leyenda-serie').html('<span><i style="background:' + C.ocre + '"></i>' + esc(T('panel.obreros')) + '</span><span><i style="background:' + C.agua + '"></i>' + esc(T('panel.plus')) + '</span>');
  }
  function leyenda() {
    var el = $('leyenda'); if (!el) return;
    var h = '';
    var uni = S.columnas === 'obreros' ? fmt(maxHex, 1) + ' ' + T('panel.millones') : fmt(maxHex, 1) + ' ' + T('panel.mil_millones_h');
    h += '<div class="simbolo"><i class="col"></i><span>' + esc(T('panel.leyenda_columna', { capa: T('mandos.columnas_' + S.columnas).toLowerCase(), max: uni })) + '</span></div>';
    if (S.color !== 'ninguno') {
      var E = ESC[S.color], n = 7, stops = [];
      for (var k = 0; k <= n; k++) { var t = E.d[0] + (E.d[1] - E.d[0]) * k / n; stops.push(E.f(t)); }
      var ticks = E.div ? ['−50 %', '0', '+50 %'] : [fmt(E.d[0], E.dec), fmt((E.d[0] + E.d[1]) / 2, E.dec), fmt(E.d[1], E.dec)];
      h += '<div class="escala"><div class="l" style="font-size:.74rem;color:var(--gris);margin-bottom:4px">' + esc(T('mandos.color_' + S.color)) + '</div><div class="rampa" style="background:linear-gradient(90deg,' + stops.join(',') + ')"></div><div class="ticks"><span>' + ticks.join('</span><span>') + '</span></div></div>';
    }
    if (S.flujos !== 'ninguno') {
      var ya = anioFlujo(S.flujos, S.anio);
      h += '<div class="simbolo"><i class="arc"></i><span>' + esc(T('panel.leyenda_flujo')) + ' · ' + esc(T('mandos.flujos_' + S.flujos)) + (ya !== S.anio ? ' · ' + esc(T('panel.flujos_anio', { anio: ya })) : '') + '</span></div>';
    }
    if (S.criminal) h += '<div class="simbolo"><i class="ani"></i><span>' + esc(T('panel.leyenda_criminal')) + '</span></div>';
    el.innerHTML = h;
  }

  // ------------------------------------------------------------------ inicio
  function iniciar(res) {
    D = res[0]; META = res[2] || {};
    Object.keys(D.paises).forEach(function (iso) { D.paises[iso].iso = iso; });
    var topo = res[1];
    FEAT = topojson.feature(topo, topo.objects.countries).features.filter(function (f) { return f.id !== '010'; });  // sin la Antártida
    FEAT.forEach(function (f) { f.properties.iso = D.numericos[f.id] || null; var b = d3.geoBounds(f); f.bbox = [b[0][0], b[0][1], b[1][0], b[1][1]]; });
    S.anio = D.anios[D.anios.length - 1];
    var bj = $('bajada'); if (bj) bj.textContent = T('cabecera.bajada', { n: D.n_paises, desde: D.anios[0], hasta: S.anio });
    $('estado').textContent = '';
    construirEscalas(); estimarEscalaHex();
    montar(); mandos(); tiempo(); actualizarCapas();
    window.GLOBO = { globo: G, estado: S, datos: D };   // para depurar desde la consola
  }
  $('estado').textContent = LANG === 'es' ? 'Cargando el globo…' : 'Loading the globe…';
  Promise.all([
    fetch(BASE + 'data/globo.json').then(function (r) { return r.json(); }),
    fetch(BASE + 'vendor/paises-50m.json').then(function (r) { return r.json(); }),
    fetch(BASE + 'data/meta.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
  ]).then(iniciar).catch(function (e) {
    $('estado').textContent = LANG === 'es' ? 'No se pudo cargar el globo (se necesita WebGL).' : 'The globe could not be loaded (WebGL is required).';
    if (window.console) console.error(e);
  });
})();
