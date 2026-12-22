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
  var C = { ocre: '#d6c39a', agua: '#8cc0bd', cede: '#e2673f', recibe: '#7ea6d8', crimen: '#ff4d5e', tinta: '#e8e4d8', gris: '#9b978b',
    ia: '#b49cf0', coca: '#f2efe6', oro: '#e8b84a', guerra: '#ff8a3d', revuelta: '#ff5a36' };
  // la mina planetaria: un color por grupo de la minería (ICIO)
  var CMIN = { carbon: '#9a9a9a', petroleo_gas: '#3fa39b', minerales_metalicos: '#d0783f', otra_mineria: '#c9b48c', metales_basicos: '#9fb6d0' };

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

  var D, META = {}, FEAT = [], G, IDX = {}, GG = null, cargandoGG = false, AN = null, cargandoAN = false, GR = null, cargandoGR = false, VI = null, cargandoVI = false, RQ = null, cargandoRQ = false, SM = null, cargandoSM = false, MJ = null, cargandoMJ = false, IM = null, cargandoIM = false, RX = null, cargandoRX = false;
  var POSICIONES = ['encabeza', 'gobierno', 'apoyo', 'oposicion', 'escudo'];
  var REGIMENES_V = ['autocracia_cerrada', 'autocracia_electoral', 'democracia_electoral', 'democracia_liberal'];
  var COL_RED = { patriotas: '#4f7bd6', ecr: '#56b4d3', esn: '#9a6ad9', foro_madrid: '#e0a030', cpac: '#e05a5a', escudo: '#f08a3c' };
  var BLOQUES = ['otan', 'brics', 'brics_socio', 'ocs', 'brics_ocs'];
  var COL_DESP = { USA: '#6fa8ff', RUS: '#ff6b6b', CHN: '#ffb347', GBR: '#c9c9ff', FRA: '#9ad1c8', TUR: '#e08fd0' };
  var REGIMENES = ['legalizacion', 'despenalizacion', 'abolicionismo', 'neoabolicionismo', 'prohibicionismo', 'variable'];
  var S = { anio: null, columnas: 'obreros', color: 'e', flujos: ['icio'], criminal: false, guerra: false, antag: false, hambre: false, vivienda: false, riqueza: false, salud: false, mujeres: false, imperialismo: false, reaccion: false, sel: null, linea: null, girar: true, hover: null, paso: null };
  var maxHex = 0, escalaHex = 1, reproduciendo = null, VISTA = { lat: 22, lng: 78, altitude: window.innerWidth <= 900 ? 3.3 : 2.6 };

  // flujos activos: varios a la vez (desde el 11 dic. 2026 las capas se combinan libremente)
  function fl(m) { return S.flujos.indexOf(m) >= 0; }
  var FLUJOS = ['icio', 'mineria', 'granero', 'ia', 'armas', 'bases', 'redes', 'muros', 'cocaina', 'oro'];

  // ------------------------------------------------------------------ magnitudes por país y año
  function i(anio) { return D.anios.indexOf(anio); }
  function val(P, k, anio) {
    var j = i(anio); if (!P || j < 0) return null;
    if (k === 'densidad') { var o = P.obreros[j], p = P.pob[j]; return o != null && p ? o / p * 100 : null; }
    if (k === 'minutos') { var m = P.plus[j], q = P.pob[j]; return m != null && q ? m * 1e3 / q / 365 * 60 : null; }
    if (k === 'icio' || k === 'comercio') { var f = flujoPais(k, P.iso, anio); return f ? f[1] : null; }
    if (k === 'gasto') return serieCercana(P.gasto_pct, j);
    if (k === 'renta') return serieCercana(P.renta, j, 5);
    if (k === 'muertes') return serieCercana(P.muertes, j);
    if (k === 'huelgas') return huelgasPais(P.iso, anio);
    if (k === 'protestas') return protestasPais(P, anio);
    if (k === 'kcal') { var g = granPais(P.iso, anio); return g ? g[0] : null; }
    if (k === 'riq1' || k === 'riq50' || k === 'ing10') { var wq = datosRiqueza() && RQ.wid[P.iso] ? RQ.wid[P.iso] : null; return wq ? wq[k] : null; }
    if (k === 'pobreza' || k === 'pobreza830') { var pv = viPais(P.iso, anio); return pv ? pv[k === 'pobreza' ? 0 : 2] : null; }
    if (['reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo'].indexOf(k) >= 0) {
      var rq = datosReaccion() ? RX.paises[P.iso] : null; if (!rq) return null;
      if (k === 'reaccion_pos') { var ix = POSICIONES.indexOf(rq.posicion); return ix >= 0 ? ix : null; }
      if (k === 'reaccion_esc') return rq.esc_pct != null && rq.esc_pct > 0 ? rq.esc_pct : null;
      if (k === 'democracia_d') return rq.ldi_d != null ? rq.ldi_d : null;
      if (k === 'regimen') return rq.regimen != null ? rq.regimen : null;
      if (k === 'refugiados_origen') return rq.ref_origen_mil > 0 ? rq.ref_origen_mil : null;
      if (k === 'refugiados_asilo') return rq.ref_asilo_mil > 0 ? rq.ref_asilo_mil : null;
    }
    if (['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'].indexOf(k) >= 0) {
      var ip = datosImperialismo() ? IM.paises[P.iso] : null; if (!ip) return null;
      if (k === 'renta_primaria') return ip.renta ? ip.renta[2] : null;
      if (k === 'servicio_deuda') return ip.deuda ? ip.deuda[2] : null;
      if (k === 'efectivos') return ip.efectivos && ip.efectivos[0] > 0 ? ip.efectivos[0] : null;
      if (k === 'nuclear') return ip.nuclear ? ip.nuclear[0] : null;
      if (k === 'bloques') return codigoBloque(ip.bloques);
      if (k === 'sanciones') return ip.sanciones && ip.sanciones[0] > 0 ? ip.sanciones[0] : null;
    }
    if (['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'].indexOf(k) >= 0) {
      var mj = datosMujeres() ? MJ.paises[P.iso] : null; if (!mj) return null;
      if (k === 'cuidados_m') return mj.cuidados ? mj.cuidados[1] : null;
      if (k === 'cuidados_razon') return mj.cuidados && mj.cuidados[2] > 0 ? mj.cuidados[1] / mj.cuidados[2] : null;
      if (k === 'trata') return mj.trata ? mj.trata[4] : null;
      if (k === 'homicidio_m') return mj.homicidio_m ? mj.homicidio_m[1] : null;
      if (k === 'violencia_pareja') return mj.violencia_pareja ? mj.violencia_pareja[1] : null;
      if (k === 'prostitucion') { var ix = REGIMENES.indexOf(mj.prostitucion); return ix >= 0 ? ix : null; }
    }
    if (k === 'suicidio' || k === 'suicidio_h' || k === 'suicidio_m') { var sm = smPais(P.iso, anio); return sm ? sm[{ suicidio: 0, suicidio_h: 1, suicidio_m: 2 }[k]] : null; }
    if (k === 'jornadas49') { return datosSalud() && SM.jornadas[P.iso] ? SM.jornadas[P.iso].pct : null; }
    if (k === 'sobrecarga') { return datosVivienda() && VI.sobrecarga[P.iso] ? VI.sobrecarga[P.iso][0] : null; }
    if (k === 'sinhogar') { return datosVivienda() && VI.sin_hogar[P.iso] && VI.sin_hogar[P.iso].pct != null ? VI.sin_hogar[P.iso].pct * 100 : null; }
    if (k === 'desnutricion') { var mp = datosGranero() && GR.muertes_paises ? cercano(GR.muertes_paises[P.iso], Math.min(anio, 2023), 3) : null; return mp && mp[3] != null ? mp[3] : null; }
    if (k === 'agudo') { var ip = datosGranero() && GR.ipc ? GR.ipc[P.iso] : null; return ip && ip.pct3 != null ? ip.pct3 : null; }
    if (k === 'subalimentacion' || k === 'inseguridad') { var hh = hambrePais(P.iso, anio); return hh ? hh[k === 'subalimentacion' ? 0 : 4] : null; }
    if (k === 'revueltas') { if (!datosAntag()) return null; var n = episodiosVisibles().filter(function (e) { return e.iso === P.iso && e.clase; }).length; return n || null; }
    var a = P[k]; return a ? a[j] : null;
  }
  // último valor disponible hasta el año (las series de guerra terminan antes que la estimación central)
  function serieCercana(a, j, atras) { if (!a) return null; for (var k = j; k >= Math.max(0, j - (atras || 2)); k--) if (a[k] != null) return a[k]; return null; }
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
    var rampaG = d3.interpolateRgbBasis(['#1f1b1a', '#4a2a22', '#8a3d26', '#e2673f', '#ffd2a8']);
    var rampaR = d3.interpolateRgbBasis(['#1c1a17', '#3d2a1c', '#7a4524', '#d0783f', '#f3c99a']);
    ESC.renta = { f: d3.scaleSequential(rampaR).domain([0, 30]).clamp(true), d: [0, 30], dec: 0, suf: ' %' };
    ESC.gasto = { f: d3.scaleSequential(rampaG).domain([0, 6]).clamp(true), d: [0, 6], dec: 0, suf: ' %' };
    var rampaA = d3.interpolateRgbBasis(['#1f1a1a', '#4d2320', '#93331f', '#ff5a36', '#ffc7a6']);
    ESC.huelgas = { f: d3.scaleSequentialLog(rampaA).domain([1, 300]).clamp(true), d: [1, 300], dec: 0, log: true };
    ESC.protestas = { f: d3.scaleSequentialLog(rampaA).domain([1, 200]).clamp(true), d: [1, 200], dec: 0, log: true };
    var rampaK = d3.interpolateRgbBasis(['#1d1f17', '#3d4524', '#6f7a2e', '#b6b34a', '#f2e29a']);
    var rampaH = d3.interpolateRgbBasis(['#1c1a1a', '#3a2228', '#6e2b3a', '#b0384c', '#f0a3a0']);
    ESC.kcal = { f: d3.scaleSequentialLog(rampaK).domain([1000, 20000]).clamp(true), d: [1000, 20000], dec: 0, log: true };
    ESC.subalimentacion = { f: d3.scaleSequential(rampaH).domain([0, 40]).clamp(true), d: [0, 40], dec: 0, suf: ' %' };
    var rampaV = d3.interpolateRgbBasis(['#1b1c20', '#2d2a3d', '#4f3d6b', '#8a5aa6', '#d9b3ea']);
    var rampaR2 = d3.interpolateRgbBasis(['#1c1b17', '#3b3320', '#6f5a26', '#b8933a', '#f2d98a']);
    ESC.riq1 = { f: d3.scaleSequential(rampaR2).domain([15, 55]).clamp(true), d: [15, 55], dec: 0, suf: ' %' };
    ESC.riq50 = { f: d3.scaleSequential(rampaR2).domain([8, -1]).clamp(true), d: [8, -1], dec: 0, suf: ' %' };
    ESC.ing10 = { f: d3.scaleSequential(rampaR2).domain([25, 70]).clamp(true), d: [25, 70], dec: 0, suf: ' %' };
    ESC.pobreza = { f: d3.scaleSequential(rampaV).domain([0, 60]).clamp(true), d: [0, 60], dec: 0, suf: ' %' };
    ESC.pobreza830 = { f: d3.scaleSequential(rampaV).domain([0, 100]).clamp(true), d: [0, 100], dec: 0, suf: ' %' };
    ESC.sobrecarga = { f: d3.scaleSequential(rampaV).domain([0, 25]).clamp(true), d: [0, 25], dec: 0, suf: ' %' };
    ESC.sinhogar = { f: d3.scaleSequentialLog(rampaV).domain([1, 100]).clamp(true), d: [1, 100], dec: 0, log: true };
    ESC.desnutricion = { f: d3.scaleSequentialLog(rampaH).domain([0.1, 50]).clamp(true), d: [0.1, 50], dec: 1, log: true };
    ESC.agudo = { f: d3.scaleSequential(rampaH).domain([0, 60]).clamp(true), d: [0, 60], dec: 0, suf: ' %' };
    ESC.inseguridad = { f: d3.scaleSequential(rampaH).domain([0, 80]).clamp(true), d: [0, 80], dec: 0, suf: ' %' };
    var rampaS = d3.interpolateRgbBasis(['#1a1c20', '#23303d', '#2f4a63', '#5b82a6', '#bcd6ea']);
    ESC.suicidio = { f: d3.scaleSequential(rampaS).domain([0, 25]).clamp(true), d: [0, 25], dec: 0 };
    ESC.suicidio_h = { f: d3.scaleSequential(rampaS).domain([0, 40]).clamp(true), d: [0, 40], dec: 0 };
    ESC.suicidio_m = { f: d3.scaleSequential(rampaS).domain([0, 15]).clamp(true), d: [0, 15], dec: 0 };
    ESC.jornadas49 = { f: d3.scaleSequential(rampaS).domain([0, 45]).clamp(true), d: [0, 45], dec: 0, suf: ' %' };
    var rampaI = d3.interpolateRgbBasis(['#1b1d22', '#2a2f3a', '#3f4a5e', '#7486a3', '#c8d3e6']);
    ESC.renta_primaria = { f: d3.scaleDiverging(d3.interpolateRgbBasis(['#e2673f', '#2a2c33', '#7ea6d8'])).domain([-8, 0, 8]).clamp(true), d: [-8, 8], dec: 0, suf: ' %', div: true, divtick: ['−8 %', '0', '+8 %'] };
    ESC.servicio_deuda = { f: d3.scaleSequential(rampaI).domain([0, 40]).clamp(true), d: [0, 40], dec: 0, suf: ' %' };
    ESC.efectivos = { f: d3.scaleSequentialLog(rampaI).domain([1e3, 2e6]).clamp(true), d: [1e3, 2e6], dec: 0, log: true };
    ESC.sanciones = { f: d3.scaleSequentialLog(d3.interpolateRgbBasis(['#24202a', '#4a3350', '#8a4a78', '#d07aa0', '#ffd0e0'])).domain([1, 30000]).clamp(true), d: [1, 30000], dec: 0, log: true };
    ESC.nuclear = { f: d3.scaleSequentialLog(d3.interpolateRgbBasis(['#3a2a14', '#8a5a1c', '#e0a030', '#fff0b0'])).domain([50, 6000]).clamp(true), d: [50, 6000], dec: 0, log: true };
    var COL_BLOQ = ['#5b8fd9', '#d9a441', '#8a7a4a', '#c45c5c', '#e07b39'];
    var COL_POS = ['#d94a3a', '#e8833a', '#e8c04a', '#6b7088', '#9a6ab0'];
    ESC.reaccion_pos = { cat: true, cats: POSICIONES, pref: 'reaccion.pos_', f: function (i) { return COL_POS[Math.round(i)] || '#555'; }, d: [0, 4], dec: 0 };
    ESC.reaccion_esc = { f: d3.scaleSequential(d3.interpolateRgbBasis(['#2b2226', '#6a2f30', '#b8463a', '#f08a5a', '#ffd0a8'])).domain([0, 40]).clamp(true), d: [0, 40], dec: 0, suf: ' %' };
    ESC.democracia_d = { f: d3.scaleDiverging(d3.interpolateRgbBasis(['#d9573f', '#2a2c33', '#6a9ad8'])).domain([-0.3, 0, 0.3]).clamp(true), d: [-0.3, 0.3], dec: 2, div: true, divtick: ['−0,30', '0', '+0,30'] };
    var COL_REG = ['#8a2a2a', '#c8743a', '#7a9ac0', '#3f6fc0'];
    ESC.regimen = { cat: true, cats: REGIMENES_V, pref: 'reaccion.reg_', f: function (i) { return COL_REG[Math.round(i)] || '#555'; }, d: [0, 3], dec: 0 };
    ESC.refugiados_origen = { f: d3.scaleSequentialLog(d3.interpolateRgbBasis(['#1e2230', '#3a4766', '#7385b3', '#c7d2f0'])).domain([0.1, 300]).clamp(true), d: [0.1, 300], dec: 1, log: true, ldec: 1 };
    ESC.refugiados_asilo = { f: d3.scaleSequentialLog(d3.interpolateRgbBasis(['#1e2a26', '#2f5a4c', '#5fa58a', '#c4f0dc'])).domain([0.1, 300]).clamp(true), d: [0.1, 300], dec: 1, log: true, ldec: 1 };
    ESC.bloques = { cat: true, cats: BLOQUES, pref: 'imperialismo.bloque_', f: function (i) { return COL_BLOQ[Math.round(i)] || '#555'; }, d: [0, 4], dec: 0 };
    var rampaM = d3.interpolateRgbBasis(['#1c1a1e', '#3a2533', '#6b3150', '#b0517b', '#f0a6c4']);
    ESC.cuidados_m = { f: d3.scaleSequential(rampaM).domain([0, 7]).clamp(true), d: [0, 7], dec: 0 };
    ESC.cuidados_razon = { f: d3.scaleSequential(rampaM).domain([1, 8]).clamp(true), d: [1, 8], dec: 0 };
    ESC.trata = { f: d3.scaleSequentialLog(rampaM).domain([0.01, 20]).clamp(true), d: [0.01, 20], dec: 2, ldec: 2, log: true };
    ESC.homicidio_m = { f: d3.scaleSequential(rampaM).domain([0, 10]).clamp(true), d: [0, 10], dec: 0 };
    ESC.violencia_pareja = { f: d3.scaleSequential(rampaM).domain([0, 40]).clamp(true), d: [0, 40], dec: 0, suf: ' %' };
    var COL_REG = ['#6b9e78', '#7cc4c4', '#5b7fa6', '#c7924a', '#a65b5b', '#7d7d7d'];
    ESC.prostitucion = { cat: true, cats: REGIMENES, pref: 'mujeres.reg_', f: function (i) { return COL_REG[Math.round(i)] || '#555'; }, d: [0, 5], dec: 0 };
    ESC.revueltas = { f: d3.scaleSequential(rampaA).domain([0, 6]).clamp(true), d: [0, 6], dec: 0 };
  }
  function colorPais(iso) {
    var P = D.paises[iso];
    if (S.color === 'ninguno' || !P) return 'rgba(36, 42, 52, .78)';
    var x = val(P, S.color, S.anio);
    if (x == null) return 'rgba(36, 42, 52, .78)';
    var c = d3.color(ESC[S.color].f(ESC[S.color].log ? Math.max(x, ESC[S.color].d[0]) : x)); c.opacity = 0.88; return c.formatRgb();
  }
  function atenuado(iso) {
    if (S.linea) { var L = D.criminal.filter(function (l) { return l.linea === S.linea; })[0]; return L && L.paises.indexOf(iso) < 0; }
    return false;
  }

  // ------------------------------------------------------------------ capas del globo
  function puntos() {
    var k = S.columnas, j = i(S.anio), out = [];
    if (k === 'ninguno') return out;
    D.puntos.forEach(function (p) {
      var P = D.paises[p[2]]; if (!P) return;
      var t = P[k] ? P[k][j] : null; if (!t) return;
      var a = P.agr ? P.agr[j] || 0 : 0, w = t * ((1 - a) * p[3] + a * p[4]);
      if (w > 0) out.push({ lat: p[0], lng: p[1], w: w, iso: p[2] });
    });
    return out;
  }
  function estimarEscalaHex() {
    // altura fija para todos los años de una misma capa: se estima el máximo con celdas de 2° (las de globe.gl
    // son algo menores), para que la columna más alta quede cerca de 0,3 radios terrestres
    var k = S.columnas === 'ninguno' ? 'obreros' : S.columnas, mx = 0;
    D.anios.forEach(function (y) {
      var j = i(y), cel = {};
      D.puntos.forEach(function (p) {
        var P = D.paises[p[2]]; if (!P || !P[k] || !P[k][j]) return;
        var key = Math.round(p[0] / 2) + ':' + Math.round(p[1] / 2), a = P.agr ? P.agr[j] || 0 : 0;
        cel[key] = (cel[key] || 0) + P[k][j] * ((1 - a) * p[3] + a * p[4]);
      });
      Object.keys(cel).forEach(function (c) { if (cel[c] > mx) mx = cel[c]; });
    });
    escalaHex = 0.3 / (mx || 1);
  }
  var colHex = d3.scaleLinear().domain([0, 0.09, 0.3]).range(['#4a4336', '#9a8a68', '#f1e2bd']).clamp(true);

  // ---- arcos: un modo a la vez (transferencias bilaterales ICIO, apropiación de la IA, rutas de la cocaína o del oro)
  function anioBil(anio) {
    var B = D.flujos.icio_bilateral; if (!B) return null;
    var a = B.anios.filter(function (y) { return y <= anio; });
    return a.length ? a[a.length - 1] : B.anios[0];
  }
  function arcos() {
    var A = [];
    S.flujos.forEach(function (m) { A = A.concat(arcosModo(m)); });
    return A;
  }
  function arcosModo(m) {
    var A = [];
    if (m === 'icio' && D.flujos.icio_bilateral) {
      var L = D.flujos.icio_bilateral.flujos[String(anioBil(S.anio))] || [];
      L.forEach(function (f) {
        var P = D.paises[f[0]], Q = D.paises[f[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'icio', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: f[2], de: f[0], a: f[1] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
      A = A.slice(0, S.sel ? 60 : 140);
    } else if (m === 'ia' && D.ia) {
      var sedes = {}; D.ia.empresas.forEach(function (e) { sedes[e.empresa] = e; });
      D.ia.flujos.forEach(function (f) {
        var P = D.paises[f[0]], E = sedes[f[1]]; if (!P || !P.centro || !E) return;
        A.push({ modo: 'ia', startLat: P.centro[0], startLng: P.centro[1], endLat: E.lat, endLng: E.lng, v: f[2], h: f[3], de: f[0], a: f[1] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel; });
      A = A.filter(function (a) { return a.de !== 'USA'; }).slice(0, S.sel ? 20 : 150);   // el origen estadounidense se lee en el panel
    } else if (m === 'mineria' && D.flujos.mineria) {
      var Fm = D.flujos.mineria, ya = Fm.anios.filter(function (y) { return y <= S.anio; }), y0 = ya.length ? ya[ya.length - 1] : Fm.anios[0];
      (Fm.flujos[String(y0)] || []).forEach(function (f) {
        var P = D.paises[f[0]], Q = D.paises[f[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'mineria', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: f[3], h: f[4], grupo: f[2], de: f[0], a: f[1] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
      A = A.slice(0, S.sel ? 60 : 180);
    } else if (m === 'granero') {
      if (!datosGranero()) return [];
      (GR.flujos[String(anioGranero(S.anio))] || []).forEach(function (f) {
        var P = D.paises[f[0]], Q = D.paises[f[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'granero', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: f[2], prod: f[3], de: f[0], a: f[1] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
      A = A.slice(0, S.sel ? 50 : 140);
    } else if (m === 'armas') {
      if (!datosGuerra() || !GG.armas) return [];
      var y1 = Math.min(S.anio, 2025), y0 = y1 - 4, acc = {};
      GG.armas.forEach(function (f) { if (f[2] >= y0 && f[2] <= y1) { var k = f[0] + '>' + f[1]; acc[k] = (acc[k] || 0) + f[3]; } });
      Object.keys(acc).forEach(function (k) {
        var p = k.split('>'), P = D.paises[p[0]], Q = D.paises[p[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'armas', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: acc[k], de: p[0], a: p[1], y0: y0, y1: y1 });
      });
      A.sort(function (a, b) { return b.v - a.v; });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
      A = A.slice(0, S.sel ? 50 : 130);
    } else if (m === 'redes') {
      if (!datosReaccion()) return [];
      RX.arcos.forEach(function (a) {
        var P = D.paises[a[1]], Q = D.paises[a[2]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'redes', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: 1, red: a[0], de: a[1], a: a[2] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
    } else if (m === 'muros') {
      if (!datosReaccion()) return [];
      RX.muros.forEach(function (w) {
        var P = D.paises[w[0]], Q = D.paises[w[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'muros', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: 1, de: w[0], a: w[1], km: w[2], nombre: w[3] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
    } else if (m === 'bases') {
      if (!datosImperialismo()) return [];
      IM.bases.forEach(function (b) {
        var P = D.paises[b[0]], Q = D.paises[b[1]]; if (!P || !Q || !P.centro || !Q.centro) return;
        A.push({ modo: 'bases', startLat: P.centro[0], startLng: P.centro[1], endLat: Q.centro[0], endLng: Q.centro[1], v: 1, de: b[0], a: b[1] });
      });
      if (S.sel) A = A.filter(function (a) { return a.de === S.sel || a.a === S.sel; });
    } else if ((m === 'cocaina' || m === 'oro') && D.rutas) {
      (D.rutas[m] || []).forEach(function (r) {
        var v = r.toneladas || (r.volumen === 'alto' ? 30 : r.volumen === 'documentado' ? 15 : 6);
        A.push({ modo: m, startLat: r.lat1, startLng: r.lng1, endLat: r.lat2, endLng: r.lng2, v: v, r: r });
      });
    }
    var mx = d3.max(A, function (a) { return a.v; }) || 1;
    A.forEach(function (a) { a.s = a.v / mx; });
    return A;
  }
  function colorArco(d) {
    if (d.modo === 'ia') return ['rgba(180, 156, 240, .15)', 'rgba(180, 156, 240, .95)'];
    if (d.modo === 'armas') return ['rgba(255, 138, 61, .25)', 'rgba(255, 138, 61, 1)'];
    if (d.modo === 'redes') { var cr = d3.color(COL_RED[d.red] || '#aaaaaa'); return [cr.copy({ opacity: 0.2 }).formatRgb(), cr.copy({ opacity: 0.95 }).formatRgb()]; }
    if (d.modo === 'muros') return ['rgba(200, 200, 210, .25)', 'rgba(235, 235, 245, .95)'];
    if (d.modo === 'bases') { var cb = d3.color(COL_DESP[d.de] || '#aaaaaa'); return [cb.copy({ opacity: 0.2 }).formatRgb(), cb.copy({ opacity: 0.95 }).formatRgb()]; }
    if (d.modo === 'granero') return ['rgba(196, 204, 92, .22)', 'rgba(226, 222, 120, .95)'];
    if (d.modo === 'mineria') { var c = d3.color(CMIN[d.grupo] || C.ocre); var c0 = c.copy({ opacity: 0.25 }), c1 = c.copy({ opacity: 0.95 }); return [c0.formatRgb(), c1.formatRgb()]; }
    if (d.modo === 'cocaina') return ['rgba(242, 239, 230, .35)', 'rgba(242, 239, 230, .95)'];
    if (d.modo === 'oro') return ['rgba(232, 184, 74, .4)', 'rgba(232, 184, 74, 1)'];
    return ['rgba(226, 103, 63, .85)', 'rgba(126, 166, 216, .85)'];
  }
  function etiquetaArco(d) {
    var h;
    if (d.modo === 'icio') h = esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + '<br><span class="n">' + fmt(d.v, 2) + ' ' + T('panel.mil_millones_h') + '</span>';
    else if (d.modo === 'armas') h = esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + '<br><span class="n">' + fmt(d.v, 0) + ' ' + T('armas.tiv') + ' · ' + d.y0 + '–' + d.y1 + '</span>';
    else if (d.modo === 'redes') h = esc(nomR(d.de)) + ' → ' + esc(nomR(d.a)) + '<br><span class="n">' + esc(T('reaccion.red_' + d.red)) + '</span>';
    else if (d.modo === 'muros') h = esc(d.nombre) + '<br><span class="n">' + esc(T('reaccion.arco_muro', { a: nomR(d.de) })) + (d.km ? ' · ' + fmt(d.km, 0) + ' km' : '') + '</span>';
    else if (d.modo === 'bases') h = esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + '<br><span class="n">' + esc(T('imperialismo.arco_base')) + '</span>';
    else if (d.modo === 'granero') h = esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + ' · ' + esc(T('granero.prod_' + d.prod)) + '<br><span class="n">' + fmt(d.v, 1) + ' ' + T('granero.bill_kcal') + '</span>';
    else if (d.modo === 'mineria') h = esc(nom(d.de)) + ' → ' + esc(nom(d.a)) + ' · ' + esc(T('mina.grupo_' + d.grupo)) + '<br><span class="n">' + fmt(d.v, 2) + ' ' + T('panel.mil_millones_usd') + ' · ' + fmt(d.h, 0) + ' M h</span>';
    else if (d.modo === 'ia') h = esc(nom(d.de)) + ' → ' + esc(d.a) + '<br><span class="n">' + fmt(d.v, 2) + ' ' + T('panel.mil_millones_usd') + (d.h != null ? ' · ' + fmt(d.h, 2) + ' ' + T('panel.mil_millones_h') : '') + '</span>';
    else { var r = d.r; h = esc(LANG === 'es' ? r.de_es : r.de_en) + ' → ' + esc(LANG === 'es' ? r.a_es : r.a_en) + '<br><span class="n">' + (r.toneladas ? fmt(r.toneladas, 1) + ' t' : esc(T('rutas.volumen_' + r.volumen))) + '</span><br><span class="k">' + esc(r.fuente) + '</span>'; }
    return '<div class="globo-tip" style="position:static">' + h + '</div>';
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
  // site/data/guerra_globo.json (sismografo/armas.py): UCDP GED, registro de SIPRI y Top 100; se carga al pedirlo
  function datosGuerra() {
    if (GG || cargandoGG) return GG;
    cargandoGG = true;
    fetch(BASE + 'data/guerra_globo.json').then(function (r) { return r.json(); }).then(function (j) { GG = j; actualizarCapas(); }).catch(function () { GG = {}; });
    return null;
  }
  function anioGG(clave, anio) {
    if (!GG || !GG[clave]) return null;
    var a = Object.keys(GG[clave]).map(Number).filter(function (y) { return y <= anio; });
    return a.length ? Math.max.apply(null, a) : null;
  }
  // violencia organizada (UCDP GED): una espiga por celda de 0,5°, altura según las muertes, color según el tipo
  var CTIPO = { 1: '#ff8a3d', 2: '#f2c14e', 3: '#ff4d5e' };
  function puntosGuerra() {
    if (!S.guerra || !datosGuerra()) return [];
    var y = anioGG('celdas', S.anio); if (y == null) return [];
    return GG.celdas[String(y)].map(function (c) { return { lat: c[0], lng: c[1], tipo: c[2], v: c[3] }; });
  }
  function marcadoresGuerra() {
    // industria de armas: un cuadrado por país sede, según los ingresos por armas de sus empresas en el Top 100 de SIPRI
    if (!S.guerra || !datosGuerra() || !GG.industria_paises) return [];
    var y = anioGG('industria_paises', S.anio); if (y == null) return [];
    var X = GG.industria_paises[String(y)], mx = d3.max(Object.keys(X), function (k) { return X[k]; }) || 1, R = [];
    Object.keys(X).forEach(function (iso) {
      var P = D.paises[iso]; if (!P || !P.centro) return;
      R.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'industria', iso: iso, px: 7 + 34 * Math.sqrt(X[iso] / mx), v: X[iso] });
    });
    return R;
  }
  function marcadoresGuerraViejo() {
    if (!S.guerra) return [];
    var j = i(S.anio), R = [], mx = 0;
    Object.keys(D.paises).forEach(function (iso) { var v = serieCercana(D.paises[iso].muertes, j); if (v && v > mx) mx = v; });
    Object.keys(D.paises).forEach(function (iso) {
      var P = D.paises[iso], v = serieCercana(P.muertes, j);
      if (!v || v < 25 || !P.centro) return;
      R.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'guerra', iso: iso, px: 9 + 34 * Math.sqrt(v / (mx || 1)), v: v });
    });
    return R;
  }
  function zonasExtraccion() {
    if (!fl('mineria')) return [];
    var j = i(S.anio), R = [], mx = 0;
    Object.keys(D.paises).forEach(function (iso) { var v = serieCercana(D.paises[iso].horas_min, j, 3); if (v && v > mx) mx = v; });
    Object.keys(D.paises).forEach(function (iso) {
      var P = D.paises[iso], v = serieCercana(P.horas_min, j, 3);
      if (!v || !P.centro) return;
      R.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'mina', iso: iso, px: 5 + 30 * Math.sqrt(v / (mx || 1)), v: v });
    });
    return R;
  }
  // World Mining Data: etiqueta sobre los mayores productores de cada mineral clave (parte de la producción mundial)
  function etiquetasMinerales() {
    if (!fl('mineria') || !D.wmd) return [];
    var W = D.wmd, cuenta = {}, R = [];
    W.orden.forEach(function (h) {
      (W.clave[h] || []).forEach(function (x, k) {
        if (k > 1 || x[1] < 12 || (k === 1 && x[1] < 20)) return;
        var P = D.paises[x[0]]; if (!P || !P.centro) return;
        var n = cuenta[x[0]] = (cuenta[x[0]] || 0) + 1;
        if (n > 4) return;
        R.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'mineral', abr: W.nombres[h][2], nombre: W.nombres[h][LANG === 'es' ? 0 : 1], cuota: x[1], orden: n - 1, iso: x[0] });
      });
    });
    return R;
  }
  function sedesIA() {
    if (!fl('ia') || !D.ia) return [];
    return D.ia.empresas.filter(function (e) { return e.lat != null; }).map(function (e) { return { lat: e.lat, lng: e.lng, tipo: 'sede', nombre: e.empresa }; });
  }
  // ---- antagonismo de clase (sismografo/antagonismo.py → data/antagonismo.json; se carga al pedirlo)
  // ---- granero planetario y hambre (sismografo/granero.py → data/granero.json; se carga al pedirlo)
  function datosGranero() {
    if (GR || cargandoGR) return GR;
    cargandoGR = true;
    fetch(BASE + 'data/granero.json').then(function (r) { return r.json(); }).then(function (j) { GR = j; }).catch(function (e) { if (window.console) console.error(e); GR = { paises: {}, hambre: {}, flujos: {}, resumen: {} }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function cercano(o, anio, atras) { if (!o) return null; for (var y = anio; y >= anio - (atras || 3); y--) if (o[String(y)]) return o[String(y)]; return null; }
  function granPais(iso, anio) { return datosGranero() ? cercano(GR.paises[iso], Math.max(anio, 2010), 3) : null; }
  function hambrePais(iso, anio) { return datosGranero() ? cercano(GR.hambre[iso], anio, 4) : null; }
  function anioGranero(anio) { if (!GR) return null; var a = Object.keys(GR.flujos).map(Number).filter(function (y) { return y <= anio; }); return a.length ? Math.max.apply(null, a) : Math.min.apply(null, Object.keys(GR.flujos).map(Number)); }
  function nucleosGranero() {
    if (!fl('granero') || !datosGranero()) return [];
    var y = Math.max(Math.min(S.anio, GR.resumen.anio), 2010), L = [];
    Object.keys(GR.paises).forEach(function (iso) { var g = cercano(GR.paises[iso], y, 2); if (g && g[2] >= 1) L.push([iso, g[2]]); });
    return L.map(function (x) { var P = D.paises[x[0]]; if (!P || !P.centro) return null; return { lat: P.centro[0], lng: P.centro[1], tipo: 'granero', iso: x[0], v: x[1], px: 8 + 9 * Math.sqrt(x[1]) }; }).filter(Boolean);
  }
  function marcadoresHambre() {
    if (!S.hambre || !datosGranero()) return [];
    var R = [];
    Object.keys(GR.hambre).forEach(function (iso) {
      var h = hambrePais(iso, S.anio), P = D.paises[iso]; if (!h || !P || !P.centro) return;
      var n = h[1] != null ? h[1] : (h[0] != null && P.pob[i(S.anio)] ? h[0] / 100 * P.pob[i(S.anio)] : null);
      if (n == null || n < 0.5) return;
      R.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'hambre', iso: iso, v: n, px: 5 + 6 * Math.sqrt(n) });
    });
    if (S.anio >= 2024) GR.agudo.fase5.forEach(function (f) {
      var P = D.paises[f.iso], lat = f.lat != null ? f.lat : (P && P.centro ? P.centro[0] : null), lng = f.lng != null ? f.lng : (P && P.centro ? P.centro[1] : null);
      if (lat == null) return;
      R.push({ lat: lat, lng: lng, tipo: 'hambruna', iso: f.iso, f: f, px: 14 + 26 * Math.sqrt(f.personas / 700000) });
    });
    return R;
  }
  // ---- imperialismo y contienda geopolítica (sismografo/imperialismo.py → data/imperialismo.json)
  function datosImperialismo() {
    if (IM || cargandoIM) return IM;
    cargandoIM = true;
    fetch(BASE + 'data/imperialismo.json').then(function (r) { return r.json(); }).then(function (j) { IM = j; }).catch(function (e) { if (window.console) console.error(e); IM = { paises: {}, resumen: {}, territorios: [], guerras: [], bases: [], nuclear: [], programas: [], rivalidad: [], drenaje: [] }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function codigoBloque(b) {
    if (!b || !b.length) return null;
    if (b.indexOf('OTAN') >= 0) return 0;
    var br = b.indexOf('BRICS') >= 0, oc = b.indexOf('OCS') >= 0;
    if (br && oc) return 4; if (br) return 1; if (oc) return 3; if (b.indexOf('BRICS*') >= 0) return 2;
    return null;
  }
  // ---- nuevas formas de reacción (sismografo/reaccion.py → data/reaccion.json)
  function datosReaccion() {
    if (RX || cargandoRX) return RX;
    cargandoRX = true;
    fetch(BASE + 'data/reaccion.json').then(function (r) { return r.json(); }).then(function (j) { RX = j; }).catch(function (e) { if (window.console) console.error(e); RX = { paises: {}, resumen: { encabeza: [] }, cruces: {}, arcos: [], regimenes: [], top_origen: [], muros: [], oligarcas: [], teatros: [] }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function nomR(iso) { var n = nom(iso); if (n !== iso) return n; var q = RX && RX.paises[iso]; return q ? (LANG === 'es' ? q.es : q.en) : iso; }
  function marcadoresReaccion() {
    if (!S.reaccion || !datosReaccion()) return [];
    var M = [];
    Object.keys(RX.paises).forEach(function (k) {
      var q = RX.paises[k], P = D.paises[k];
      if (!P || !P.centro || ['encabeza', 'gobierno', 'apoyo'].indexOf(q.posicion) < 0) return;
      M.push({ lat: P.centro[0], lng: P.centro[1], tipo: 'reaccion', iso: k, q: q });
    });
    return M;
  }
  function marcadoresImperialismo() {
    if (!S.imperialismo || !datosImperialismo()) return [];
    return IM.territorios.map(function (t) { return { lat: t.lat, lng: t.lng, tipo: 'territorio', t: t }; });
  }
  // ---- explotación de las mujeres (sismografo/mujeres.py → data/mujeres.json)
  function datosMujeres() {
    if (MJ || cargandoMJ) return MJ;
    cargandoMJ = true;
    fetch(BASE + 'data/mujeres.json').then(function (r) { return r.json(); }).then(function (j) { MJ = j; }).catch(function (e) { if (window.console) console.error(e); MJ = { paises: {}, resumen: {}, plataformas: [] }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function marcadoresMujeres() {
    if (!S.mujeres || !datosMujeres()) return [];
    var L = [];
    Object.keys(MJ.paises).forEach(function (iso) { var h = MJ.paises[iso].homicidio_m, P = D.paises[iso]; if (h && h[1] != null && h[0] >= 2015 && P && P.centro) L.push({ iso: iso, v: h[1], P: P }); });
    L.sort(function (a, b) { return b.v - a.v; });
    return L.slice(0, 12).map(function (x) { return { lat: x.P.centro[0] + 1.0, lng: x.P.centro[1] + 1.8, tipo: 'feminicidio', iso: x.iso, v: x.v, px: 8 + x.v * 0.9 }; });
  }
  // ---- salud mental, suicidio y jornadas largas (sismografo/salud_mental.py → data/salud_mental.json)
  function datosSalud() {
    if (SM || cargandoSM) return SM;
    cargandoSM = true;
    fetch(BASE + 'data/salud_mental.json').then(function (r) { return r.json(); }).then(function (j) { SM = j; }).catch(function (e) { if (window.console) console.error(e); SM = { paises: {}, jornadas: {}, resumen: {}, serie: [], cruce: null }; }).then(function () { actualizarCapas(); });
    return null;
  }
  // la serie de la OMS llega hasta 2021: se usa el último año disponible (hasta seis años atrás)
  function smPais(iso, anio) { return datosSalud() ? cercano(SM.paises[iso], anio, 6) : null; }
  function marcadoresSalud() {
    if (!S.salud || !datosSalud()) return [];
    var L = [];
    Object.keys(SM.paises).forEach(function (iso) { var v = smPais(iso, S.anio), P = D.paises[iso]; if (v && v[0] != null && P && P.centro) L.push({ iso: iso, v: v[0], P: P }); });
    L.sort(function (a, b) { return b.v - a.v; });
    return L.slice(0, 12).map(function (x) { return { lat: x.P.centro[0] - 1.0, lng: x.P.centro[1] - 1.8, tipo: 'suicidio', iso: x.iso, v: x.v, px: 8 + x.v * 0.6 }; });
  }
  // ---- indigencia y vivienda (sismografo/vivienda.py → data/vivienda.json)
  // ---- billonarios, monopolios y concentración de la riqueza (sismografo/riqueza.py → data/riqueza.json)
  function datosRiqueza() {
    if (RQ || cargandoRQ) return RQ;
    cargandoRQ = true;
    fetch(BASE + 'data/riqueza.json').then(function (r) { return r.json(); }).then(function (j) { RQ = j; }).catch(function (e) { if (window.console) console.error(e); RQ = { wid: {}, billonarios: {}, monopolios: { paises: {}, lista: [], cap_ultimo: [] }, resumen: {}, serie: [], top10_personas: [] }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function marcadoresRiqueza() {
    if (!S.riqueza || !datosRiqueza()) return [];
    var R = [];
    Object.keys(RQ.billonarios).forEach(function (iso) {
      var b = RQ.billonarios[iso], P = D.paises[iso] || null, c = P && P.centro ? P.centro : null;
      if (!c) return;
      R.push({ lat: c[0] + 1.2, lng: c[1] - 1.2, tipo: 'billonarios', iso: iso, v: b[0], px: 6 + 3.2 * Math.sqrt(b[0]) });
    });
    Object.keys(RQ.monopolios.paises).forEach(function (iso) {
      var m = RQ.monopolios.paises[iso], P = D.paises[iso] || null; if (!P || !P.centro) return;
      R.push({ lat: P.centro[0] - 1.6, lng: P.centro[1] + 2.2, tipo: 'monopolio', iso: iso, m: m, px: 7 + 3.5 * Math.sqrt(m.n) });
    });
    return R;
  }
  function datosVivienda() {
    if (VI || cargandoVI) return VI;
    cargandoVI = true;
    fetch(BASE + 'data/vivienda.json').then(function (r) { return r.json(); }).then(function (j) { VI = j; }).catch(function (e) { if (window.console) console.error(e); VI = { paises: {}, sin_hogar: {}, sobrecarga: {}, precio: {}, resumen: {}, serie: [] }; }).then(function () { actualizarCapas(); });
    return null;
  }
  function viPais(iso, anio) { return datosVivienda() ? cercano(VI.paises[iso], anio, 5) : null; }
  function marcadoresVivienda() {
    if (!S.vivienda || !datosVivienda()) return [];
    var R = [];
    Object.keys(VI.paises).forEach(function (iso) {
      var v = viPais(iso, S.anio), P = D.paises[iso]; if (!v || v[3] == null || v[3] < 0.5 || !P || !P.centro) return;
      R.push({ lat: P.centro[0] - 1.2, lng: P.centro[1] + 1.2, tipo: 'indigencia', iso: iso, v: v[3], px: 5 + 6 * Math.sqrt(v[3]) });
    });
    return R;
  }
  function datosAntag() {
    if (AN || cargandoAN) return AN;
    cargandoAN = true;
    fetch(BASE + 'data/antagonismo.json').then(function (r) { return r.json(); }).then(function (j) { AN = j; actualizarCapas(); }).catch(function () { AN = { episodios: [], huelgas: {} }; });
    return null;
  }
  // episodios visibles: los que empezaron entre 2018 y el año elegido (en el último año, todos, hasta el corte de Carnegie)
  function episodiosVisibles() {
    if (!AN) return [];
    var ult = S.anio === D.anios[D.anios.length - 1];
    return AN.episodios.filter(function (e) { return e.a <= S.anio || ult; });
  }
  function huelgasPais(iso, anio) {
    if (!datosAntag() || !AN.huelgas || !AN.huelgas[iso]) return null;
    for (var y = anio; y >= anio - 3; y--) { var h = AN.huelgas[iso][String(y)]; if (h && h[0] != null) return h[0]; }
    return null;
  }
  // protestas y manifestaciones violentas registradas por ACLED en el año, por millón de habitantes
  function acledPais(iso, anio) {
    if (!datosAntag() || !AN.acled || !AN.acled.paises[iso] || anio < AN.desde) return null;
    return AN.acled.paises[iso][String(anio)] || null;
  }
  function protestasPais(P, anio) {
    var a = acledPais(P.iso, anio), j = i(anio), p = j >= 0 ? P.pob[j] : null;
    return a && p ? (a[0] + a[1]) / p : null;
  }
  // focos subnacionales: las quince unidades administrativas con más protestas del año
  function focosAntag() {
    if (!AN || !AN.acled) return [];
    var F = AN.acled.focos.filter(function (f) { return f.a === S.anio; });
    var mx = d3.max(AN.acled.focos, function (f) { return f.ev; }) || 1;
    return F.map(function (f) { return { lat: f.lat, lng: f.lng, tipo: 'foco', f: f, iso: f.iso, px: 7 + 13 * Math.sqrt(f.ev / mx) }; });
  }
  function marcadoresAntag() {
    if (!S.antag || !datosAntag()) return [];
    var ult = S.anio === D.anios[D.anios.length - 1], R = [];
    episodiosVisibles().forEach(function (e) {
      if (e.lat == null) return;
      var p = e.pico ? Math.min(e.pico, 5e6) : (e.muertos ? 2e5 : 1e5);
      R.push({ lat: e.lat, lng: e.lng, tipo: 'revuelta', e: e, iso: e.iso, nueva: e.a === S.anio || (ult && e.a > S.anio), px: 9 + 26 * Math.sqrt(p / 5e6) });
    });
    if (AN.china) R.push({ lat: AN.china.lat, lng: AN.china.lng, tipo: 'china', iso: 'CHN', px: 40 });
    return focosAntag().concat(R);
  }
  function nomEpisodio(e) { return (LANG === 'es' && e.n_es) ? e.n_es : e.n_en; }
  function etiquetas() {
    var k = S.columnas === 'ninguno' ? 'obreros' : S.columnas, j = i(S.anio);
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
    // cada flujo se dibuja dos veces: una línea base completa y tenue (la ruta entera, siempre visible) y un trazo
    // luminoso que la recorre en el sentido del flujo
    var A = arcos();
    G.arcsData(A.map(function (a) { return Object.assign({}, a, { capa: 'base' }); }).concat(A));
    G.pointsData(puntosGuerra());
    G.htmlElementsData(etiquetas().concat(anillos(), marcadoresGuerra(), sedesIA(), zonasExtraccion(), etiquetasMinerales(), marcadoresAntag(), nucleosGranero(), marcadoresHambre(), marcadoresVivienda(), marcadoresRiqueza(), marcadoresSalud(), marcadoresMujeres(), marcadoresImperialismo(), marcadoresReaccion()));
    setTimeout(leyenda, 60);
    if (todo !== false) { panel(); chispa(); }
  }

  // ------------------------------------------------------------------ montaje
  function montar() {
    var el = $('globo');
    G = Globe({ rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true } })(el)
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true).atmosphereColor('#7fb8c9').atmosphereAltitude(0.16)
      .showGraticules(true)
      .polygonsData(FEAT).polygonSideColor(function () { return 'rgba(0,0,0,0)'; }).polygonsTransitionDuration(250)
      .polygonLabel(function () { return ''; })
      .hexBinPointLat('lat').hexBinPointLng('lng').hexBinPointWeight('w')
      .hexBinResolution(3).hexMargin(0.18).hexBinMerge(true).hexTransitionDuration(0)
      .hexAltitude(function (d) { var a = d.sumWeight * escalaHex; if (d.sumWeight > maxHex) maxHex = d.sumWeight; return a; })
      .hexTopColor(function (d) { var c = d3.color(colHex(d.sumWeight * escalaHex)); c.opacity = Math.min(1, 0.55 + 6 * d.sumWeight * escalaHex); return c.formatRgb(); })
      .hexSideColor(function (d) { var c = d3.color(colHex(d.sumWeight * escalaHex)).darker(1.1); c.opacity = 0.92; return c.formatRgb(); })
      .arcColor(function (d) {
        var c = colorArco(d);
        if (d.capa !== 'base') return c;
        return c.map(function (x) { var k = d3.color(x); k.opacity = 0.10 + 0.22 * Math.sqrt(d.s); return k.formatRgb(); });
      })
      .arcStroke(function (d) {
        var w = d.modo === 'cocaina' || d.modo === 'oro' ? 0.25 + 1.1 * Math.sqrt(d.s) : d.modo === 'mineria' ? 0.1 + 1.2 * Math.sqrt(d.s) : 0.08 + 0.95 * Math.sqrt(d.s);
        return d.capa === 'base' ? w * 0.7 : w;
      })
      // altura según la distancia del gran círculo: los arcos largos (Asia–América) suben lo bastante para no
      // hundirse tras el horizonte
      .arcAltitude(function (d) { var g = d3.geoDistance([d.startLng, d.startLat], [d.endLng, d.endLat]); return Math.min(0.5, 0.04 + 0.26 * g); })
      .arcCurveResolution(96)
      .arcDashLength(function (d) { return d.capa === 'base' ? 1 : 0.16; })
      .arcDashGap(function (d) { return d.capa === 'base' ? 0 : 0.84; })
      .arcDashInitialGap(function (d) { return d.capa === 'base' ? 0 : Math.random(); })
      .arcDashAnimateTime(function (d) { return d.capa === 'base' ? 0 : 2400 + 2200 * (1 - d.s); }).arcsTransitionDuration(0)
      .arcLabel(etiquetaArco)
      .htmlElement(function (d) {
        var e = document.createElement('div');
        if (d.tipo === 'industria') {
          e.className = 'marca-industria'; e.style.width = e.style.height = d.px.toFixed(0) + 'px'; return e;
        }
        if (d.tipo === 'guerra') {
          e.className = 'marca-guerra'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 0); return e;
        }
        if (d.tipo === 'mineral') {
          e.className = 'marca-mineral'; e.innerHTML = '<b>' + esc(d.abr) + '</b> ' + fmt(d.cuota, 0) + ' %';
          e.style.marginTop = (14 + d.orden * 17) + 'px'; e.title = d.nombre + ': ' + fmt(d.cuota, 1) + ' %'; return e;
        }
        if (d.tipo === 'mina') {
          e.className = 'marca-mina'; e.style.width = e.style.height = d.px.toFixed(0) + 'px'; return e;
        }
        if (d.tipo === 'sede') {
          e.className = 'marca-sede'; e.textContent = d.nombre; return e;
        }
        if (d.tipo === 'revuelta') {
          // epicentro de revuelta: los de contenido de clase en rojo vivo; los del año elegido, pulsantes
          var ep = d.e;
          e.className = 'marca-revuelta' + (ep.clase ? ' clase' : '') + (ep.hg ? ' hg' : '') + (d.nueva ? ' nueva' : '');
          e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          if (d.nueva) e.style.animationDelay = (-Math.random() * 2.2).toFixed(2) + 's';
          e.title = nomEpisodio(ep) + ' · ' + ep.ciudad + ' · ' + ep.a + (ep.pico >= 1000 ? ' · ' + fmt(ep.pico, 0) : '') + (ep.muertos ? ' · ' + fmt(ep.muertos, 0) + ' ' + T('antagonismo.muertos_corto') : '');
          return e;
        }
        if (d.tipo === 'granero') {
          e.className = 'marca-granero'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 1) + ' % ' + T('granero.de_calorias'); return e;
        }
        if (d.tipo === 'hambre') {
          e.className = 'marca-hambre'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 1) + ' ' + T('hambre.millones_sub'); return e;
        }
        if (d.tipo === 'billonarios') {
          e.className = 'marca-billonarios'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 0) + ' ' + T('riqueza.billonarios'); return e;
        }
        if (d.tipo === 'monopolio') {
          e.className = 'marca-monopolio'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + d.m.n + ' ' + T('riqueza.de_las_50') + ' · ' + fmt(d.m.ingresos, 0) + ' ' + T('panel.mil_millones_usd'); return e;
        }
        if (d.tipo === 'reaccion') {
          e.className = 'marca-reaccion pos-' + d.q.posicion;
          e.innerHTML = '<i></i>';
          e.title = nomR(d.iso) + ' · ' + T('reaccion.pos_' + d.q.posicion) + ((d.q.partidos || []).length ? ': ' + d.q.partidos.map(function (x) { return x[0]; }).join(', ') : ''); return e;
        }
        if (d.tipo === 'territorio') {
          var tt = d.t, ej = tt.ejes[0];
          e.className = 'marca-territorio eje-' + ej;
          e.innerHTML = '<i></i><span>' + esc(LANG === 'es' ? tt.nombre_es : tt.nombre_en) + '</span>';
          e.title = (LANG === 'es' ? tt.texto_es : tt.texto_en) + ' (' + tt.fuente + ')'; return e;
        }
        if (d.tipo === 'feminicidio') {
          e.className = 'marca-feminicidio'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 1) + ' ' + T('mujeres.por_100mil'); return e;
        }
        if (d.tipo === 'suicidio') {
          e.className = 'marca-suicidio'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 1) + ' ' + T('salud.por_100mil'); return e;
        }
        if (d.tipo === 'indigencia') {
          e.className = 'marca-indigencia'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = nom(d.iso) + ': ' + fmt(d.v, 1) + ' ' + T('vivienda.millones_300'); return e;
        }
        if (d.tipo === 'hambruna') {
          e.className = 'marca-hambruna'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.style.animationDelay = (-Math.random() * 2).toFixed(2) + 's';
          e.title = (LANG === 'es' ? d.f.es : d.f.en) + (d.f.lugar ? ' (' + d.f.lugar + ')' : '') + ' · IPC 5: ' + fmt(d.f.personas, 0) + ' ' + T('hambre.personas'); return e;
        }
        if (d.tipo === 'foco') {
          e.className = 'marca-foco'; e.style.width = e.style.height = d.px.toFixed(0) + 'px';
          e.title = d.f.n + ' (' + nom(d.iso) + ') · ' + d.f.a + ' · ' + fmt(d.f.ev, 0) + ' ' + T('antagonismo.foco_eventos'); return e;
        }
        if (d.tipo === 'china') {
          e.className = 'marca-china'; e.style.width = e.style.height = d.px + 'px'; e.title = T('antagonismo.china_corto'); return e;
        }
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
      .pointLat('lat').pointLng('lng').pointRadius(0.22).pointsMerge(true).pointsTransitionDuration(0)
      .pointAltitude(function (d) { return 0.006 + 0.22 * Math.sqrt(d.v / 20000); })
      .pointColor(function (d) { return CTIPO[d.tipo] || C.guerra; })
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
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { if (S.paso != null) recorrido(null); seleccionar(null); S.linea = null; actualizarCapas(); }
      if (S.paso != null && ev.key === 'ArrowRight') recorrido(S.paso + 1);
      if (S.paso != null && ev.key === 'ArrowLeft' && S.paso > 0) recorrido(S.paso - 1);
    });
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
  function nom(iso) { var c = (TX.nombres_paises || {})[iso]; if (c) return c; var P = D.paises[iso]; return P ? (LANG === 'es' ? P.es : P.en) : ({ XKX: 'Kosovo', PSE: LANG === 'es' ? 'Palestina' : 'Palestine' }[iso] || iso); }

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
    if (fl('mineria') || S.color === 'renta') {
      var rn = serieCercana(P.renta, j, 5), hm = serieCercana(P.horas_min, j, 3);
      if (rn != null) h += fila(T('panel.renta'), fmt(rn, 1) + ' %');
      if (hm != null) h += fila(T('panel.horas_min'), fmt(hm, 0) + ' M h');
      if (P.minerales && D.wmd) h += fila(T('panel.minerales'), P.minerales.slice(0, 3).map(function (m) { return D.wmd.nombres[m[0]][LANG === 'es' ? 0 : 1] + ' ' + fmt(m[1], 0) + ' %'; }).join(', '));
    }
    if (S.guerra || S.color === 'gasto') {
      var g = serieCercana(P.gasto_pct, j), yg = GG ? anioGG('muertes_paises', S.anio) : null, m = yg != null ? (GG.muertes_paises[String(yg)] || {})[iso] : null;
      if (g != null) h += fila(T('panel.gasto'), fmt(g, 1) + ' %');
      if (m != null) h += fila(T('panel.muertes'), fmt(m, 0));
    }
    if (fl('granero') || S.color === 'kcal') {
      var gp = granPais(iso, S.anio);
      if (gp) { h += fila(T('granero.kcal_pc'), fmt(gp[0], 0)); if (gp[2] != null) h += fila(T('granero.parte'), fmt(gp[2], 1) + ' %'); if (gp[3] != null) h += fila(T('granero.saldo'), (gp[3] > 0 ? '+' : '') + fmt(gp[3], 1) + ' Mt'); }
    }
    if (S.hambre || S.color === 'subalimentacion' || S.color === 'inseguridad' || S.color === 'agudo' || S.color === 'desnutricion') {
      var mp = GR && GR.muertes_paises ? cercano(GR.muertes_paises[iso], Math.min(S.anio, 2023), 3) : null;
      if (mp && mp[0] != null) h += fila(T('hambre.muertes_fila'), fmt(mp[0], 0) + (mp[1] != null ? ' (' + fmt(mp[1], 0) + ' ' + T('hambre.menores5') + ')' : ''));
      var ipc = GR && GR.ipc ? GR.ipc[iso] : null;
      if (ipc && ipc.f3 != null) h += fila(T('hambre.ipc_fila', { fecha: ipc.fecha }), fmt(ipc.f3, 1) + ' M (' + fmt(ipc.pct3, 0) + ' %)' + (ipc.f5 ? ' · IPC 5: ' + fmt(ipc.f5, 0) : ''));
      var hp = hambrePais(iso, S.anio);
      if (hp) {
        if (hp[0] != null) h += fila(T('hambre.subalimentacion'), fmt(hp[0], 1) + ' %' + (hp[1] != null ? ' · ' + fmt(hp[1], 1) + ' M' : ''));
        if (hp[4] != null) h += fila(T('hambre.inseguridad'), fmt(hp[4], 1) + ' %' + (hp[5] != null ? ' · ' + fmt(hp[5], 1) + ' M' : ''));
        if (hp[2] != null) h += fila(T('hambre.grave'), fmt(hp[2], 1) + ' %');
      }
    }
    if (S.riqueza || ['riq1', 'riq50', 'ing10'].indexOf(S.color) >= 0) {
      if (datosRiqueza()) {
        var wq = RQ.wid[iso]; if (wq && wq.riq1 != null) h += fila(T('riqueza.fila_riq', { anio: wq.anio }), fmt(wq.riq1, 0) + ' % · ' + T('riqueza.base50') + ' ' + fmt(wq.riq50, 1) + ' %');
        if (RQ.billonarios[iso]) h += fila(T('riqueza.billonarios_fila'), RQ.billonarios[iso][0] + ' (2025: ' + RQ.billonarios[iso][1] + ')');
        if (RQ.monopolios.paises[iso]) h += fila(T('riqueza.fortune_fila'), RQ.monopolios.paises[iso].n + ' · ' + fmt(RQ.monopolios.paises[iso].ingresos, 0) + ' ' + T('panel.mil_millones_usd'));
      }
    }
    if (S.vivienda || ['pobreza', 'pobreza830', 'sobrecarga', 'sinhogar'].indexOf(S.color) >= 0) {
      var pv = viPais(iso, S.anio);
      if (pv) h += fila(T('vivienda.pobreza_fila'), fmt(pv[0], 1) + ' %' + (pv[3] != null ? ' (' + fmt(pv[3], 1) + ' M)' : '') + ' · ' + T('vivienda.bajo_830') + ' ' + fmt(pv[2], 0) + ' %');
      if (VI && VI.sin_hogar[iso]) { var shh = VI.sin_hogar[iso]; h += fila(T('vivienda.sinhogar_fila', { anio: shh.anio }), fmt(shh.personas, 0) + (shh.pct != null ? ' (' + fmt(shh.pct, 2) + ' %)' : '')); }
      if (VI && VI.sobrecarga[iso] && VI.sobrecarga[iso][0] != null) h += fila(T('vivienda.sobrecarga_fila'), fmt(VI.sobrecarga[iso][0], 0) + ' %' + (VI.sobrecarga[iso][2] != null ? ' · ' + T('vivienda.quintil_bajo') + ' ' + fmt(VI.sobrecarga[iso][2], 0) + ' %' : ''));
      if (VI && VI.precio[iso] && VI.precio[iso].v2000) h += fila(T('vivienda.precio_fila', { anio: VI.precio[iso].ultimo }), (VI.precio[iso].valor / VI.precio[iso].v2000 * 100 - 100 > 0 ? '+' : '') + fmt(VI.precio[iso].valor / VI.precio[iso].v2000 * 100 - 100, 0) + ' %');
    }
    if ((S.reaccion || fl('redes') || ['reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo'].indexOf(S.color) >= 0) && RX && RX.paises[iso]) {
      var rq = RX.paises[iso];
      if (rq.redes && rq.redes.length) h += fila(T('reaccion.fila_redes'), rq.redes.map(function (r) { return T('reaccion.red_' + r); }).join(', '));
      if (rq.partidos && rq.partidos.length) h += fila(T('reaccion.fila_partidos'), rq.partidos.map(function (x) { return esc(x[0]) + ' ' + x[1] + '/' + x[2] + ' (' + esc(T('reaccion.pos_' + x[3])) + ')'; }).join('; '));
      if (rq.ldi != null) h += fila(T('reaccion.fila_ldi'), fmt(rq.ldi, 2) + (rq.ldi_d != null ? ' (' + (rq.ldi_d > 0 ? '+' : '') + fmt(rq.ldi_d, 2) + ' ' + T('reaccion.desde_2015') + ')' : ''));
      if (rq.regimen != null) h += fila(T('reaccion.fila_regimen'), T('reaccion.reg_' + REGIMENES_V[rq.regimen]));
      if (rq.ref_origen) h += fila(T('reaccion.fila_ref_origen'), fmt(rq.ref_origen, 0) + (rq.ref_origen_mil != null ? ' (' + fmt(rq.ref_origen_mil, 1) + ' ' + T('reaccion.por_mil') + ')' : ''));
      if (rq.ref_asilo) h += fila(T('reaccion.fila_ref_asilo'), fmt(rq.ref_asilo, 0) + (rq.ref_asilo_mil != null ? ' (' + fmt(rq.ref_asilo_mil, 1) + ' ' + T('reaccion.por_mil') + ')' : ''));
    }
    if ((S.imperialismo || fl('bases') || ['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'].indexOf(S.color) >= 0) && IM && IM.paises[iso]) {
      var ip = IM.paises[iso];
      if (ip.renta) h += fila(T('imperialismo.fila_renta', { anio: ip.renta[0] }), fmt(ip.renta[1], 1) + ' ' + T('panel.mil_millones_usd') + (ip.renta[2] != null ? ' (' + fmt(ip.renta[2], 1) + ' % ' + T('imperialismo.del_pib') + ')' : ''));
      if (ip.deuda) h += fila(T('imperialismo.fila_deuda', { anio: ip.deuda[0] }), fmt(ip.deuda[1], 1) + ' ' + T('panel.mil_millones_usd') + (ip.deuda[2] != null ? ' (' + fmt(ip.deuda[2], 0) + ' % ' + T('imperialismo.de_export') + ')' : ''));
      if (ip.efectivos) h += fila(T('imperialismo.fila_efectivos'), fmt(ip.efectivos[0] / 1e3, 0) + ' mil · ' + T('imperialismo.total') + ' ' + fmt(ip.efectivos[3] / 1e3, 0) + ' mil');
      if (ip.nuclear) h += fila(T('imperialismo.fila_nuclear'), fmt(ip.nuclear[0], 0) + ' · ' + T('imperialismo.desplegadas') + ' ' + fmt(ip.nuclear[2], 0));
      if (ip.sanciones) h += fila(T('imperialismo.fila_sanciones'), fmt(ip.sanciones[0], 0) + (ip.sanciones[1] ? ' · ' + T('imperialismo.onu') + ' ' + fmt(ip.sanciones[1], 0) : '') + (ip.sanciones[2] ? ' · ' + T('imperialismo.rusia_china') + ' ' + fmt(ip.sanciones[2], 0) : ''));
      if (ip.bloques) h += fila(T('imperialismo.fila_bloques'), ip.bloques.map(function (b) { return T('imperialismo.bloque_' + (b === 'BRICS*' ? 'brics_socio' : b.toLowerCase())); }).join(', '));
      if (ip.bases_fuera) h += fila(T('imperialismo.fila_bases_fuera'), ip.bases_fuera.length + ' ' + T('imperialismo.paises'));
      if (ip.bases_ajenas) h += fila(T('imperialismo.fila_bases_ajenas'), ip.bases_ajenas.map(nom).join(', '));
      if (ip.guerras) h += fila(T('imperialismo.fila_guerras'), ip.guerras.map(function (g) { return IM.guerras[g].conflicto; }).join('; '));
    }
    if ((S.mujeres || ['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'].indexOf(S.color) >= 0) && MJ && MJ.paises[iso]) {
      var mj = MJ.paises[iso];
      if (mj.cuidados) h += fila(T('mujeres.fila_cuidados', { anio: mj.cuidados[0] }), fmt(mj.cuidados[1], 1) + ' h · ' + T('mujeres.hombres') + ' ' + fmt(mj.cuidados[2], 1) + ' h');
      if (mj.trata) h += fila(T('mujeres.fila_trata', { anio: mj.trata[0] }), fmt(mj.trata[1], 0) + (mj.trata[2] != null ? ' · ' + T('mujeres.mujeres_ninas') + ' ' + fmt(mj.trata[2], 0) : '') + (mj.trata[3] != null ? ' · ' + T('mujeres.sexual') + ' ' + fmt(mj.trata[3], 0) : ''));
      if (mj.homicidio_m) h += fila(T('mujeres.fila_homicidio', { anio: mj.homicidio_m[0] }), fmt(mj.homicidio_m[1], 1) + (mj.homicidio_m[2] != null ? ' (' + fmt(mj.homicidio_m[2], 0) + ')' : ''));
      if (mj.violencia_pareja) h += fila(T('mujeres.fila_violencia'), fmt(mj.violencia_pareja[1], 0) + ' %');
      if (mj.prostitucion && mj.prostitucion !== 'sin_dato') h += fila(T('mujeres.fila_prostitucion'), T('mujeres.reg_' + mj.prostitucion));
    }
    if (S.salud || ['suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49'].indexOf(S.color) >= 0) {
      var smp = smPais(iso, S.anio);
      if (smp && smp[0] != null) h += fila(T('salud.suicidio_fila'), fmt(smp[0], 1) + ' · ' + T('salud.hombres') + ' ' + fmt(smp[1], 1) + ' · ' + T('salud.mujeres') + ' ' + fmt(smp[2], 1));
      if (SM && SM.jornadas[iso]) h += fila(T('salud.jornadas_fila', { anio: SM.jornadas[iso].anio }), fmt(SM.jornadas[iso].pct, 0) + ' %' + (SM.jornadas[iso].mill != null ? ' (' + fmt(SM.jornadas[iso].mill, 1) + ' M)' : ''));
    }
    if (S.antag || S.color === 'huelgas' || S.color === 'revueltas' || S.color === 'protestas') {
      if (datosAntag()) {
        var Ev = episodiosVisibles().filter(function (x) { return x.iso === iso; });
        if (Ev.length) h += fila(T('antagonismo.episodios_pais'), Ev.length + ' (' + Ev.filter(function (x) { return x.clase; }).length + ' ' + T('antagonismo.de_clase') + ')');
        var hd = huelgasPais(iso, S.anio); if (hd != null) h += fila(T('antagonismo.dias_huelga'), fmt(hd, 0));
        var ac = acledPais(iso, S.anio); if (ac) h += fila(T('antagonismo.acled_pais', { anio: S.anio }), fmt(ac[0], 0) + ' · ' + fmt(ac[1], 0) + (ac[2] ? ' · ' + fmt(ac[2], 0) + ' ' + T('antagonismo.muertos_corto') : ''));
      }
    }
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
    h += selector('columnas', ['obreros', 'plus', 'plus_neto', 'ninguno']);
    h += selector('color', ['e', 'densidad', 'minutos', 'icio', 'renta', 'gasto', 'kcal', 'subalimentacion', 'inseguridad', 'agudo', 'desnutricion', 'pobreza', 'pobreza830', 'sobrecarga', 'sinhogar', 'riq1', 'riq50', 'ing10', 'suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49', 'cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion', 'renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones', 'reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo', 'huelgas', 'protestas', 'revueltas', 'ninguno']);
    h += '<div class="grupo"><span class="tit">' + esc(T('mandos.flujos')) + '</span>';
    FLUJOS.forEach(function (m) { h += '<label class="chk"><input type="checkbox" data-flujo="' + m + '"' + (fl(m) ? ' checked' : '') + '> <i class="mini-arc arc-' + m + '"></i><span>' + esc(T('mandos.flujos_' + m)) + '</span></label>'; });
    h += '</div><div class="grupo"><span class="tit">' + esc(T('mandos.capas')) + '</span>';
    h += '<label class="chk"><input type="checkbox" id="chk-crimen"' + (S.criminal ? ' checked' : '') + '> <i class="marca-crimen"></i><span>' + esc(T('mandos.criminal')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-guerra"' + (S.guerra ? ' checked' : '') + '> <i class="marca-guerra-mini"></i><span>' + esc(T('mandos.guerra')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-antag"' + (S.antag ? ' checked' : '') + '> <i class="marca-rev-mini"></i><span>' + esc(T('mandos.antagonismo')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-hambre"' + (S.hambre ? ' checked' : '') + '> <i class="marca-hambre-mini"></i><span>' + esc(T('mandos.hambre')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-vivienda"' + (S.vivienda ? ' checked' : '') + '> <i class="marca-indigencia-mini"></i><span>' + esc(T('mandos.vivienda')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-riqueza"' + (S.riqueza ? ' checked' : '') + '> <i class="marca-billonarios-mini"></i><span>' + esc(T('mandos.riqueza')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-salud"' + (S.salud ? ' checked' : '') + '> <i class="marca-suicidio-mini"></i><span>' + esc(T('mandos.salud')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-mujeres"' + (S.mujeres ? ' checked' : '') + '> <i class="marca-feminicidio-mini"></i><span>' + esc(T('mandos.mujeres')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-imperialismo"' + (S.imperialismo ? ' checked' : '') + '> <i class="marca-territorio-mini"></i><span>' + esc(T('mandos.imperialismo')) + '</span></label>';
    h += '<label class="chk"><input type="checkbox" id="chk-reaccion"' + (S.reaccion ? ' checked' : '') + '> <i class="marca-reaccion-mini"></i><span>' + esc(T('mandos.reaccion')) + '</span></label>';
    h += '</div><div class="fila"><button id="btn-todo">' + esc(T('mandos.todo')) + '</button><button id="btn-limpiar">' + esc(T('mandos.limpiar')) + '</button></div>';
    h += '<button class="btn-recorrer" id="btn-recorrer">' + esc(T('mandos.recorrer')) + '</button>';
    h += '<div class="fila"><button id="btn-girar"></button><button id="btn-encuadre">' + esc(T('mandos.encuadre')) + '</button></div></fieldset>';
    M.innerHTML = h;
    if (window.innerWidth <= 900) M.classList.add('cerrado');
    $('plegar').onclick = function () { var c = M.classList.toggle('cerrado'); this.setAttribute('aria-expanded', String(!c)); };
    M.querySelectorAll('select').forEach(function (r) {
      r.addEventListener('change', function () {
        S[r.name] = r.value;
        if (r.name === 'columnas') estimarEscalaHex();
        if (r.value === 'huelgas' || r.value === 'revueltas' || r.value === 'protestas') datosAntag();
        if (r.value === 'kcal' || r.value === 'subalimentacion' || r.value === 'inseguridad' || r.value === 'agudo' || r.value === 'desnutricion') datosGranero();
        if (['pobreza', 'pobreza830', 'sobrecarga', 'sinhogar'].indexOf(r.value) >= 0) datosVivienda();
        if (['riq1', 'riq50', 'ing10'].indexOf(r.value) >= 0) datosRiqueza();
        if (['suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49'].indexOf(r.value) >= 0) datosSalud();
        if (['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'].indexOf(r.value) >= 0) datosMujeres();
        if (['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'].indexOf(r.value) >= 0) datosImperialismo();
        if (['reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo'].indexOf(r.value) >= 0) datosReaccion();
        actualizarCapas();
      });
    });
    M.querySelectorAll('input[data-flujo]').forEach(function (c) {
      c.addEventListener('change', function () {
        var m = c.getAttribute('data-flujo');
        S.flujos = FLUJOS.filter(function (x) { return x === m ? c.checked : fl(x); });
        if (m === 'armas' && c.checked) datosGuerra();
        if (m === 'granero' && c.checked) datosGranero();
        if (m === 'bases' && c.checked) datosImperialismo();
        if ((m === 'redes' || m === 'muros') && c.checked) datosReaccion();
        actualizarCapas();
      });
    });
    $('btn-todo').onclick = function () { S.flujos = FLUJOS.slice(); S.criminal = S.guerra = S.antag = S.hambre = S.vivienda = S.riqueza = S.salud = S.mujeres = S.imperialismo = S.reaccion = true; datosVivienda(); datosRiqueza(); datosSalud(); datosMujeres(); datosImperialismo(); datosReaccion(); if (S.columnas === 'ninguno') S.columnas = 'obreros'; datosGuerra(); datosAntag(); datosGranero(); estimarEscalaHex(); mandos(); actualizarCapas(); };
    $('btn-limpiar').onclick = function () { S.flujos = []; S.criminal = S.guerra = S.antag = S.hambre = S.vivienda = S.riqueza = S.salud = S.mujeres = S.imperialismo = S.reaccion = false; S.columnas = 'ninguno'; S.color = 'ninguno'; S.linea = null; mandos(); actualizarCapas(); };
    $('chk-crimen').addEventListener('change', function () { S.criminal = this.checked; if (!S.criminal) S.linea = null; actualizarCapas(); });
    $('chk-guerra').addEventListener('change', function () { S.guerra = this.checked; actualizarCapas(); });
    $('chk-antag').addEventListener('change', function () { S.antag = this.checked; actualizarCapas(); });
    $('chk-riqueza').addEventListener('change', function () { S.riqueza = this.checked; if (S.riqueza) datosRiqueza(); actualizarCapas(); });
    $('chk-reaccion').addEventListener('change', function () { S.reaccion = this.checked; if (S.reaccion) datosReaccion(); actualizarCapas(); });
    $('chk-imperialismo').addEventListener('change', function () { S.imperialismo = this.checked; if (S.imperialismo) datosImperialismo(); actualizarCapas(); });
    $('chk-mujeres').addEventListener('change', function () { S.mujeres = this.checked; if (S.mujeres) datosMujeres(); actualizarCapas(); });
    $('chk-salud').addEventListener('change', function () { S.salud = this.checked; if (S.salud) datosSalud(); actualizarCapas(); });
    $('chk-vivienda').addEventListener('change', function () { S.vivienda = this.checked; if (S.vivienda) datosVivienda(); actualizarCapas(); });
    $('chk-hambre').addEventListener('change', function () { S.hambre = this.checked; if (S.hambre) datosGranero(); actualizarCapas(); });
    $('btn-recorrer').onclick = function () { recorrido(0); };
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
    $('anio-grande').textContent = S.anio; progreso();
  }
  function progreso() {
    var r = $('rango'); if (!r) return;
    var p = (S.anio - D.anios[0]) / (D.anios[D.anios.length - 1] - D.anios[0]) * 100;
    r.style.setProperty('--p', p.toFixed(1) + '%');
  }
  function fijarAnio(y) {
    S.anio = y; $('rango').value = y; $('anio-grande').textContent = y; progreso();
    actualizarCapas(); tip();
  }
  function chispa() {
    var svg = d3.select('#chispa'), n = svg.node(); if (!n) return;
    var w = n.clientWidth || 300, h = 26, k = S.columnas === 'ninguno' ? 'obreros' : S.columnas;
    var serie = S.sel ? D.paises[S.sel][k] : D.mundo[k];
    var x = d3.scaleLinear().domain([D.anios[0], D.anios[D.anios.length - 1]]).range([7, w - 7]);
    var y = d3.scaleLinear().domain([0, d3.max(serie) || 1]).range([h, 2]);
    var pts = D.anios.map(function (a, j) { return [a, serie[j]]; }).filter(function (p) { return p[1] != null; });
    svg.attr('viewBox', '0 0 ' + w + ' ' + h).selectAll('*').remove();
    svg.append('path').attr('class', 'area').attr('d', d3.area().x(function (p) { return x(p[0]); }).y0(h).y1(function (p) { return y(p[1]); })(pts));
    svg.append('path').attr('d', d3.line().x(function (p) { return x(p[0]); }).y(function (p) { return y(p[1]); })(pts));
  }

  // ------------------------------------------------------------------ panel
  // las cifras del panel cuentan desde su valor anterior hasta el nuevo (0,6 s), sin cambiar lo que dicen
  var previas = {};
  function animarCifras(raiz) {
    raiz.querySelectorAll('.cifra .v').forEach(function (el, k) {
      var nodo = el.firstChild; if (!nodo || nodo.nodeType !== 3) return;
      var txt = nodo.textContent, clave = (el.parentNode.querySelector('.l') || {}).textContent || k;
      var num = parseFloat(LANG === 'es' ? txt.replace(/\./g, '').replace(',', '.') : txt.replace(/,/g, ''));
      var dec = (txt.split(LANG === 'es' ? ',' : '.')[1] || '').length, antes = previas[clave];
      previas[clave] = num;
      if (!isFinite(num) || antes == null || antes === num || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var t0 = performance.now();
      (function paso(t) {
        var p = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - p, 3);
        nodo.textContent = (txt.charAt(0) === '+' && num > 0 ? '+' : '') + fmt(antes + (num - antes) * e, dec);
        if (p < 1) requestAnimationFrame(paso); else nodo.textContent = txt;
      })(t0);
    });
  }
  function cifra(v, unidad, etiqueta, clase) {
    return '<div class="cifra' + (clase ? ' ' + clase : '') + '"><div class="v">' + v + (unidad ? '<small>' + esc(unidad) + '</small>' : '') + '</div><div class="l">' + esc(etiqueta) + '</div></div>';
  }
  function transferencia(fuente, iso) {
    var f = iso ? flujoPais(fuente, iso, S.anio) : null; if (!f || f[0] == null) return '';
    var ya = anioFlujo(fuente, S.anio), cls = f[0] < 0 ? 'cede' : 'recibe';
    var et = T('panel.transferencia_' + fuente) + ' (' + T('panel.' + cls) + (ya !== S.anio ? ', ' + ya : '') + ')';
    return cifra('<span class="' + cls + '">' + (f[0] > 0 ? '+' : '') + fmt(f[0], 1) + '</span>', T('panel.mil_millones_h'), et + ' · ' + (f[1] > 0 ? '+' : '') + fmt(f[1], 1) + ' %', 'ancha');
  }
  // ---- capas temáticas del panel
  var FLUJOS_BASE = ['icio'];   // la primera capa: el resumen del mundo y sus transferencias ICIO
  var previasCapas = [], ordenCapas = [], capaArriba = null;
  function enColor(L) { return L.indexOf(S.color) >= 0; }
  function capasActivas() {
    var a = [];
    S.flujos.forEach(function (m) { if (FLUJOS_BASE.indexOf(m) < 0 && ['bases', 'redes', 'muros', 'granero'].indexOf(m) < 0) a.push('flujo:' + m); });
    if (fl('granero') || S.color === 'kcal') a.push('granero');
    if (S.guerra) a.push('guerra');
    if (S.antag || enColor(['huelgas', 'protestas', 'revueltas'])) a.push('antag');
    if (S.hambre || enColor(['subalimentacion', 'inseguridad', 'agudo', 'desnutricion'])) a.push('hambre');
    if (S.vivienda || enColor(['pobreza', 'pobreza830', 'sobrecarga', 'sinhogar'])) a.push('vivienda');
    if (S.riqueza || enColor(['riq1', 'riq50', 'ing10'])) a.push('riqueza');
    if (S.salud || enColor(['suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49'])) a.push('salud');
    if (S.mujeres || enColor(['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'])) a.push('mujeres');
    if (S.imperialismo || fl('bases') || enColor(['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'])) a.push('imperialismo');
    if (S.reaccion || fl('redes') || fl('muros') || enColor(['reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo'])) a.push('reaccion');
    if (S.criminal) a.push('criminal');
    return a;
  }
  function seccionCapa(k) {
    if (k.indexOf('flujo:') === 0) return seccionFlujo(k.slice(6));
    return ({ granero: seccionGranero, guerra: seccionGuerra, antag: seccionAntag, hambre: seccionHambre, vivienda: seccionVivienda, riqueza: seccionRiqueza,
      salud: seccionSalud, mujeres: seccionMujeres, imperialismo: seccionImperialismo, reaccion: seccionReaccion, criminal: crimen })[k]();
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
      if (P.minerales && P.minerales.length && D.wmd) h += '<p class="medicion">' + esc(T('panel.minerales')) + ' (' + D.wmd.anio + '): ' + P.minerales.map(function (m) { return esc(D.wmd.nombres[m[0]][LANG === 'es' ? 0 : 1]) + ' ' + fmt(m[1], 1) + ' %' + (m[2] <= 3 ? ' (' + (LANG === 'es' ? m[2] + '.º' : ['', '1st', '2nd', '3rd'][m[2]]) + ')' : ''); }).join(', ') + '</p>';
      h += '<h3>' + esc(T('panel.serie')) + '</h3><div class="serie" id="serie"></div>';
      h += '<button class="boton" id="btn-mundo">' + esc(T('panel.volver_mundo')) + '</button>';
    }
    // Capas temáticas activas, la última activada primero. Sin ninguna, el panel muestra la primera capa: el mundo
    // (proletariado productivo, masa de plustrabajo y transferencias ICIO). Con alguna, muestra el análisis y los
    // datos de cada capa, y el resumen del mundo queda plegado al final (pedido de Pablo, 13 dic. 2026).
    var activas = capasActivas();
    activas.forEach(function (k) { if (previasCapas.indexOf(k) < 0) ordenCapas = [k].concat(ordenCapas.filter(function (x) { return x !== k; })); });
    previasCapas = activas.map(function (c) { return c; });
    activas.sort(function (a, b) { var ia = ordenCapas.indexOf(a), ib = ordenCapas.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    var resumenMundo = '';
    if (!P) {
      var pob = mundo('pob', S.anio), pl = mundo('plus', S.anio), ob = mundo('obreros', S.anio);
      resumenMundo = '<div class="cifras">' + cifra(fmt(ob, 0), T('panel.millones'), T('panel.obreros')) + cifra(fmt(pl, 0), T('panel.mil_millones_h'), T('panel.plus'))
        + cifra(fmt(eMundo(S.anio), 2), '', T('panel.e')) + cifra(fmt(mundo('plus_neto', S.anio), 0), T('panel.mil_millones_h'), T('panel.plus_neto'))
        + cifra(fmt(pl * 1e3 / pob / 365 * 60, 0), 'min', T('panel.minutos')) + cifra(fmt(ob / pob * 100, 1), '', T('panel.densidad')) + '</div>'
        + '<h3>' + esc(T('panel.mayores')) + '</h3>' + ranking();
      var titMundo = esc(D.n_paises) + (LANG === 'es' ? ' economías' : ' economies');
      if (!activas.length) {
        h += '<div class="kicker">' + esc(T('panel.antetitulo_mundo', { anio: S.anio })) + '</div><h2>' + titMundo + '</h2>' + resumenMundo;
        resumenMundo = '';
      } else {
        h += '<div class="kicker">' + esc(T('panel.antetitulo_capas', { anio: S.anio })) + '</div>';
        resumenMundo = '<details class="resumen-mundo"><summary>' + esc(T('panel.antetitulo_mundo', { anio: S.anio })) + ' · ' + titMundo + '</summary>' + resumenMundo + '</details>';
      }
    }
    activas.forEach(function (k) { h += seccionCapa(k); });
    h += '<h3>' + esc(T('panel.leyenda')) + '</h3><div id="leyenda"></div>';
    S.flujos.forEach(function (m) { if (FLUJOS_BASE.indexOf(m) >= 0) h += seccionFlujo(m); });
    h += resumenMundo;
    h += '<h3>' + esc(T('lectura.titulo')) + '</h3><p>' + T('lectura.parrafo') + '</p>';
    h += '<details><summary>' + esc(T('como.titulo')) + '</summary>' + T('como.texto') + '</details>';
    h += '<p class="fuente">' + T('fuentes.texto') + '</p>';
    h += '<p class="fuente">' + esc(T('panel.ayuda')) + '<br>' + esc(T('panel.nota_datos', { fecha: META.actualizado || '' })) + '</p>';
    // si cambia la capa que encabeza el panel, se vuelve arriba para que se lea su análisis
    var arriba = (P ? 'pais:' + S.sel : '') + (activas[0] || 'mundo'), A = $('panel'), st = arriba === capaArriba ? A.scrollTop : 0; capaArriba = arriba;
    A.innerHTML = h; A.scrollTop = st;
    if ($('btn-mundo')) $('btn-mundo').onclick = function () { seleccionar(null); G.pointOfView({ altitude: VISTA.altitude }, 900); };
    A.querySelectorAll('.ranking li[data-iso], .minerales a[data-iso], .episodios li[data-iso]').forEach(function (li) { li.onclick = function () { seleccionar(li.getAttribute('data-iso'), true); }; });
    A.querySelectorAll('.lineas-crimen li').forEach(function (li) {
      li.onclick = function () { var l = li.getAttribute('data-linea'); S.linea = S.linea === l ? null : l; actualizarCapas(); };
    });
    if (P) serie(P);
    leyenda();
    animarCifras(A);
  }
  function seccionFlujos() { return S.flujos.map(seccionFlujo).join(''); }
  function seccionFlujo(m) {
    var h = '';
    if (m === 'granero') return seccionGranero();
    if (m === 'icio' && D.flujos.icio_bilateral) {
      var y = anioBil(S.anio), L = (D.flujos.icio_bilateral.flujos[String(y)] || []);
      if (S.sel) L = L.filter(function (f) { return f[0] === S.sel || f[1] === S.sel; });
      h += '<h3>' + esc(T('flujos.icio_titulo', { anio: y })) + '</h3><p class="muted">' + T('flujos.icio_parrafo', { total: fmt(D.flujos.icio_bilateral.total[String(y)], 0) }) + '</p><ol class="ranking">';
      var mx = L.length ? L[0][2] : 1;
      L.slice(0, 10).forEach(function (f, k) {
        h += '<li data-iso="' + f[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(f[0])) + ' → ' + esc(nom(f[1])) + '</span><span class="val">' + fmt(f[2], 1) + '</span>' +
          '<span class="barra-r"><span style="width:' + (f[2] / mx * 100).toFixed(1) + '%;background:' + C.recibe + '"></span></span></li>';
      });
      h += '</ol><p class="fuente">' + esc(T('panel.mil_millones_h')) + '</p>';
    } else if (m === 'mineria' && D.flujos.mineria) {
      var Fm = D.flujos.mineria, ya = Fm.anios.filter(function (y) { return y <= S.anio; }), y0 = ya.length ? ya[ya.length - 1] : Fm.anios[0];
      var Lm = (Fm.flujos[String(y0)] || []).slice();
      if (S.sel) Lm = Lm.filter(function (f) { return f[0] === S.sel || f[1] === S.sel; });
      var tg = Fm.total[String(y0)] || {}, ttot = d3.sum(Object.keys(tg), function (k) { return tg[k]; });
      h += '<h3>' + esc(T('mina.titulo', { anio: y0 })) + '</h3><p class="muted">' + T('mina.parrafo', { total: fmt(ttot, 0) }) + '</p>';
      h += '<div class="leyenda-grupos">' + Object.keys(CMIN).map(function (k) { return '<span><i style="background:' + CMIN[k] + '"></i>' + esc(T('mina.grupo_' + k)) + (tg[k] != null ? ' · ' + fmt(tg[k], 0) : '') + '</span>'; }).join('') + '</div>';
      h += '<ol class="ranking">';
      var mxm = Lm.length ? Lm[0][3] : 1;
      Lm.slice(0, 10).forEach(function (f, k) {
        h += '<li data-iso="' + f[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(f[0])) + ' → ' + esc(nom(f[1])) + '</span><span class="val">' + fmt(f[3], 1) + '</span>' +
          '<span class="barra-r"><span style="width:' + (f[3] / mxm * 100).toFixed(1) + '%;background:' + (CMIN[f[2]] || C.ocre) + '"></span></span></li>';
      });
      h += '</ol><p class="fuente">' + esc(T('panel.mil_millones_usd')) + '</p>';
      var j2 = i(S.anio), Z = [];
      Object.keys(D.paises).forEach(function (iso) { var v = serieCercana(D.paises[iso].horas_min, j2, 3); if (v) Z.push([iso, v]); });
      Z.sort(function (a, b) { return b[1] - a[1]; });
      h += '<p class="fuente">' + esc(T('mina.zonas')) + '</p><ol class="ranking">';
      Z.slice(0, 8).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + '</span><span class="val">' + fmt(x[1], 0) + ' M h</span><span class="barra-r"><span style="width:' + (x[1] / Z[0][1] * 100).toFixed(1) + '%;background:#d0783f"></span></span></li>'; });
      h += '</ol>';
      if (D.wmd) {
        var W = D.wmd;
        h += '<p class="fuente">' + esc(T('mina.minerales', { anio: W.anio })) + '</p><ul class="minerales">';
        W.orden.forEach(function (k) {
          var L3 = (W.clave[k] || []).slice(0, 3); if (!L3.length) return;
          h += '<li><span class="mn"><b>' + esc(W.nombres[k][2]) + '</b> ' + esc(W.nombres[k][LANG === 'es' ? 0 : 1]) + '</span><span class="pr">' +
            L3.map(function (x) { return '<a data-iso="' + x[0] + '">' + esc(D.paises[x[0]] ? nom(x[0]) : x[0]) + '</a> ' + fmt(x[1], 0) + ' %'; }).join(' · ') + '</span></li>';
        });
        h += '</ul>';
      }
      h += '<p class="fuente">' + T('mina.nota') + '</p>';
    } else if (m === 'ia' && D.ia) {
      h += '<h3>' + esc(T('flujos.ia_titulo')) + '</h3><p class="muted">' + T('flujos.ia_parrafo', { mu: fmt(D.ia.mu_mundial, 1) }) + '</p><ol class="ranking">';
      var E = D.ia.empresas.slice().sort(function (a, b) { return b.ganancia_musd - a.ganancia_musd; }), mx2 = E.length ? E[0].ganancia_musd : 1;
      E.forEach(function (e, k) {
        h += '<li><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(e.empresa) + ' <span class="muted">(' + esc(e.sede) + ', ' + e.anio + ')</span></span><span class="val">' + fmt(e.ganancia_musd / 1e3, 1) + '</span>' +
          '<span class="barra-r"><span style="width:' + (e.ganancia_musd / mx2 * 100).toFixed(1) + '%;background:' + C.ia + '"></span></span></li>';
      });
      var tot = d3.sum(E, function (e) { return e.ganancia_musd; }), fuera = d3.sum(E, function (e) { return e.ganancia_musd * (e.fuera_eeuu_pct || 0) / 100; });
      h += '</ol><p class="fuente">' + esc(T('flujos.ia_total', { total: fmt(tot / 1e3, 0), fuera: fmt(fuera / tot * 100, 0), horas: fmt(tot / 1e3 / D.ia.mu_mundial, 1) })) + '</p>';
    } else if ((m === 'cocaina' || m === 'oro') && D.rutas) {
      h += '<h3>' + esc(T('rutas.' + m + '_titulo')) + '</h3><p class="muted">' + T('rutas.' + m + '_parrafo') + '</p>';
      var fuentes = {}; (D.rutas[m] || []).forEach(function (r) { fuentes[r.fuente] = 1; });
      h += '<p class="fuente">' + Object.keys(fuentes).map(esc).join('<br>') + '</p>';
    }
    return h;
  }
  function seccionGranero() {
    var h = '<h3>' + esc(T('granero.titulo')) + '</h3>';
    if (!datosGranero()) return h + '<p class="fuente">…</p>';
    var R = GR.resumen, y = anioGranero(S.anio);
    h += '<p class="muted">' + T('granero.parrafo', { kcal: fmt(R.prod_veg_kcal_pc, 0), anio: R.anio, ader: fmt(R.ader, 0), veces: fmt(R.prod_veg_kcal_pc / R.ader, 1), alimentables: fmt(R.alimentables_mill / 1e3, 1), pob: fmt(R.poblacion_mill / 1e3, 1) }) + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.produccion_bill_kcal / 1e3, 1), T('granero.mil_bill_kcal'), T('granero.produccion', { anio: R.anio })) + cifra(fmt(R.prod_veg_kcal_pc, 0), 'kcal', T('granero.por_persona'))
      + cifra(fmt(R.suministro_kcal_pc, 0), 'kcal', T('granero.suministro')) + cifra(fmt(R.ader, 0), 'kcal', T('granero.necesidad')) + '</div>';
    var c = R.cereales;
    h += '<p class="fuente">' + T('granero.cereales', { prod: fmt(c.prod, 0), alim: fmt(c.alimento / c.prod * 100, 0), pienso: fmt(c.pienso / c.prod * 100, 0), otros: fmt(c.otros / c.prod * 100, 0), perd: fmt(c.perdidas / c.prod * 100, 0) }) + '</p>';
    h += '<p class="fuente">' + esc(T('granero.nucleos')) + '</p><ol class="ranking">';
    var N = GR.nucleos.slice(0, 10), mx = N.length ? N[0].parte : 1;
    N.forEach(function (n, k) { h += '<li data-iso="' + n.iso + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(n.iso)) + '</span><span class="val">' + fmt(n.parte, 1) + ' %</span><span class="barra-r"><span style="width:' + (n.parte / mx * 100).toFixed(1) + '%;background:#c4cc5c"></span></span></li>'; });
    h += '</ol>';
    var L = (GR.flujos[String(y)] || []).slice(); if (S.sel) L = L.filter(function (f) { return f[0] === S.sel || f[1] === S.sel; });
    h += '<p class="fuente">' + T('granero.flujos', { anio: y, total: fmt(GR.comercio_total[String(y)], 0) }) + '</p><ol class="ranking">';
    var mf = L.length ? L[0][2] : 1;
    L.slice(0, 8).forEach(function (f, k) { h += '<li data-iso="' + f[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(f[0])) + ' → ' + esc(nom(f[1])) + ' · ' + esc(T('granero.prod_' + f[3])) + '</span><span class="val">' + fmt(f[2], 0) + '</span><span class="barra-r"><span style="width:' + (f[2] / mf * 100).toFixed(1) + '%;background:#e2de78"></span></span></li>'; });
    h += '</ol><p class="fuente">' + esc(T('granero.bill_kcal')) + '</p>';
    if (GR.icio && GR.icio.por_grupo) {
      var pg = GR.icio.por_grupo, th = 0; Object.keys(pg).forEach(function (k) { th += pg[k].horas_mill || 0; });
      h += '<p class="fuente">' + T('granero.icio', { anio: GR.icio.anio, horas: fmt(th / 1e3, 0) }) + '</p>';
    }
    h += '<p class="fuente">' + T('granero.nota') + '</p>';
    return h;
  }
  function seccionHambre() {
    var h = '<h3>' + esc(T('hambre.titulo')) + '</h3>';
    if (!datosGranero()) return h + '<p class="fuente">…</p>';
    var R = GR.resumen, A = GR.agudo;
    h += '<p class="muted">' + T('hambre.parrafo', { sub: fmt(R.subalimentados, 0), anio: R.anio_subalimentados, grave: fmt(R.inseg_grave, 0), modgrave: fmt(R.inseg_modgrave / 1e3, 1), veces: fmt(R.prod_veg_kcal_pc / R.ader, 1) }) + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.subalimentados, 0), 'M', T('hambre.c_sub')) + cifra(fmt(R.inseg_grave, 0), 'M', T('hambre.c_grave'))
      + cifra(fmt(A.fase3 / 1e6, 0), 'M', T('hambre.c_fase3', { anio: A.anio })) + cifra(fmt(A.fase5_total / 1e6, 1), 'M', T('hambre.c_fase5', { anio: A.anio })) + '</div>';
    h += '<p class="fuente">' + esc(T('hambre.fase5_lista', { anio: A.anio })) + '</p><ol class="ranking">';
    A.fase5.forEach(function (f, k) { h += '<li data-iso="' + f.iso + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(LANG === 'es' ? f.es : f.en) + '</span><span class="val">' + fmt(f.personas, 0) + '</span><span class="barra-r"><span style="width:' + (f.personas / A.fase5[0].personas * 100).toFixed(1) + '%;background:#b0384c"></span></span></li>'; });
    h += '</ol>';
    var L = [];
    Object.keys(GR.hambre).forEach(function (iso) { var x = hambrePais(iso, S.anio); if (x && x[1] != null && D.paises[iso]) L.push([iso, x[1], x[0]]); });
    L.sort(function (a, b) { return b[1] - a[1]; });
    h += '<p class="fuente">' + esc(T('hambre.mayores', { anio: S.anio })) + '</p><ol class="ranking">';
    L.slice(0, 10).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + ' <span class="muted">(' + fmt(x[2], 0) + ' %)</span></span><span class="val">' + fmt(x[1], 1) + ' M</span><span class="barra-r"><span style="width:' + (x[1] / L[0][1] * 100).toFixed(1) + '%;background:#6e2b3a"></span></span></li>'; });
    h += '</ol>';
    if (GR.ipc) {
      var Lp = Object.keys(GR.ipc).map(function (k) { return [k, GR.ipc[k]]; }).filter(function (x) { return x[1].f3 && x[1].fecha >= '2024'; }).sort(function (a, b) { return b[1].f3 - a[1].f3; });
      h += '<p class="fuente">' + esc(T('hambre.ipc_lista')) + '</p><ol class="ranking">';
      Lp.slice(0, 10).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + ' <span class="muted">(' + fmt(x[1].pct3, 0) + ' %, ' + x[1].fecha + ')</span></span><span class="val">' + fmt(x[1].f3, 1) + ' M</span><span class="barra-r"><span style="width:' + (x[1].f3 / Lp[0][1].f3 * 100).toFixed(1) + '%;background:#b0384c"></span></span></li>'; });
      h += '</ol>';
    }
    if (GR.muertes) { var Mu = GR.muertes, ym = String(Mu.anio); h += '<p class="fuente">' + T('hambre.muertes', { anio: Mu.anio, pem: fmt(Mu.pem_todas[ym], 0), menores: fmt(Mu.pem_menores5[ym], 0), otras: fmt(Mu.otras_todas[ym], 0), pem2000: fmt(Mu.pem_todas['2000'], 0), ricos: fmt(Mu.regiones.ingresos_altos, 0), africa: fmt(Mu.regiones.africa_subsahariana, 0) }) + '</p>'; }
    h += '<p class="fuente">' + T('hambre.ricos') + '</p><p class="fuente">' + T('hambre.nota') + '</p>';
    return h;
  }
  function seccionRiqueza() {
    var h = '<h3>' + esc(T('riqueza.titulo')) + '</h3>';
    if (!datosRiqueza()) return h + '<p class="fuente">…</p>';
    var R = RQ.resumen;
    h += '<p class="muted">' + T('riqueza.parrafo', { anio: R.anio, n: fmt(R.billonarios, 0), f: fmt(R.fortuna_bill, 1), n2000: fmt(R.billonarios_2000, 0), f2000: fmt(R.fortuna_2000, 1), horas: fmt(R.fortuna_mmh, 0), pct: fmt(R.fortuna_pct_masa, 0), mu: fmt(R.mu, 1), amu: R.anio_mu }) + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.billonarios, 0), '', T('riqueza.c_billonarios', { anio: R.anio })) + cifra(fmt(R.fortuna_bill, 1), T('riqueza.bill_usd'), T('riqueza.c_fortuna'))
      + cifra(fmt(R.fortuna_pct_masa, 0), '%', T('riqueza.c_pct_masa')) + cifra(fmt(R.wid_riq1, 0), '%', T('riqueza.c_wid', { anio: R.wid_anio })) + '</div>';
    h += '<p class="fuente">' + T('riqueza.wid_texto', { anio: R.wid_anio, r1: fmt(R.wid_riq1, 1), r10: fmt(R.wid_riq10, 1), r50: fmt(R.wid_riq50, 1), i10: fmt(R.wid_ing10, 0), i50: fmt(R.wid_ing50, 1) }) + '</p>';
    h += '<p class="fuente">' + esc(T('riqueza.personas', { anio: R.anio })) + '</p><ol class="ranking">';
    var P = RQ.top10_personas, mx = P.length ? P[0].fortuna_mmusd : 1;
    P.forEach(function (x, k) { h += '<li><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(x.nombre) + ' <span class="muted">(' + esc(x.fuente_riqueza) + ')</span></span><span class="val">' + fmt(x.fortuna_mmusd, 0) + '</span><span class="barra-r"><span style="width:' + (x.fortuna_mmusd / mx * 100).toFixed(1) + '%;background:#f2d98a"></span></span></li>'; });
    h += '</ol><p class="fuente">' + esc(T('panel.mil_millones_usd')) + '</p>';
    var B = Object.keys(RQ.billonarios).map(function (k) { return [k, RQ.billonarios[k][0]]; }).sort(function (a, b) { return b[1] - a[1]; });
    h += '<p class="fuente">' + esc(T('riqueza.por_pais', { anio: R.anio })) + '</p><ol class="ranking">';
    B.slice(0, 8).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + '</span><span class="val">' + fmt(x[1], 0) + '</span><span class="barra-r"><span style="width:' + (x[1] / B[0][1] * 100).toFixed(1) + '%;background:#b8933a"></span></span></li>'; });
    h += '</ol>';
    h += '<p class="fuente">' + T('riqueza.monopolios', { ing: fmt(R.fortune50_ingresos / 1e3, 1), gan: fmt(R.fortune50_ganancia, 0), emp: fmt(R.fortune50_empleados / 1e6, 1), usa: R.fortune50_usa, chn: R.fortune50_chn, est: R.fortune50_estatales }) + '</p><ol class="ranking">';
    var Lm = RQ.monopolios.lista.slice(0, 10), mm = Lm.length ? Lm[0].ingresos_mmusd : 1;
    Lm.forEach(function (x, k) { h += '<li data-iso="' + x.pais + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(x.empresa) + ' <span class="muted">(' + esc(nom(x.pais)) + ')</span></span><span class="val">' + fmt(x.ingresos_mmusd, 0) + '</span><span class="barra-r"><span style="width:' + (x.ingresos_mmusd / mm * 100).toFixed(1) + '%;background:#9fb6d0"></span></span></li>'; });
    h += '</ol>';
    h += '<p class="fuente">' + T('riqueza.capitalizacion', { anio: RQ.monopolios.cap_anio, t: fmt(R.top10_bill, 1), t2000: fmt(R.top10_2000, 1), pct: fmt(R.top10_pct_masa, 0), cm: fmt(R.cap_mundial_bill, 0), acm: R.anio_cap_mundial, pcm: fmt(R.cap_mundial_pct_masa / 100, 1) }) + '</p>';
    h += '<p class="fuente">' + T('riqueza.nota') + '</p>';
    return h;
  }
  function seccionVivienda() {
    var h = '<h3>' + esc(T('vivienda.titulo')) + '</h3>';
    if (!datosVivienda()) return h + '<p class="fuente">…</p>';
    var R = VI.resumen;
    h += '<p class="muted">' + T('vivienda.parrafo', { anio: R.anio, n300: fmt(R.n300, 0), p300: fmt(R.p300, 1), n830: fmt(R.n830 / 1e3, 1), p830: fmt(R.p830, 0), n2000: fmt(R.n300_2000 / 1e3, 1) }) + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.n300, 0), 'M', T('vivienda.c_300', { anio: R.anio })) + cifra(fmt(R.n830 / 1e3, 1), T('vivienda.mil_m'), T('vivienda.c_830'))
      + cifra(fmt(R.sin_hogar_ocde / 1e6, 1), 'M', T('vivienda.c_sinhogar', { n: R.paises_sin_hogar })) + cifra('+' + fmt(R.precio_mediana_vs_2000, 0), '%', T('vivienda.c_precio', { n: R.paises_precio })) + '</div>';
    var L = []; Object.keys(VI.paises).forEach(function (iso) { var v = viPais(iso, S.anio); if (v && v[3] != null && D.paises[iso]) L.push([iso, v[3], v[0]]); });
    L.sort(function (a, b) { return b[1] - a[1]; });
    h += '<p class="fuente">' + esc(T('vivienda.mayores')) + '</p><ol class="ranking">';
    L.slice(0, 10).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + ' <span class="muted">(' + fmt(x[2], 0) + ' %)</span></span><span class="val">' + fmt(x[1], 1) + ' M</span><span class="barra-r"><span style="width:' + (x[1] / L[0][1] * 100).toFixed(1) + '%;background:#8a5aa6"></span></span></li>'; });
    h += '</ol>';
    var Sh = Object.keys(VI.sin_hogar).map(function (k) { return [k, VI.sin_hogar[k]]; }).sort(function (a, b) { return b[1].personas - a[1].personas; });
    h += '<p class="fuente">' + esc(T('vivienda.sinhogar_lista')) + '</p><ol class="ranking">';
    Sh.slice(0, 8).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + ' <span class="muted">(' + esc(x[1].anio || '') + ')</span></span><span class="val">' + fmt(x[1].personas, 0) + '</span><span class="barra-r"><span style="width:' + (x[1].personas / Sh[0][1].personas * 100).toFixed(1) + '%;background:#d9b3ea"></span></span></li>'; });
    h += '</ol><p class="fuente">' + T('vivienda.comprar') + '</p><p class="fuente">' + T('vivienda.nota') + '</p>';
    return h;
  }
  function seccionReaccion() {
    var h = '<h3>' + esc(T('reaccion.titulo')) + '</h3>';
    if (!datosReaccion()) return h + '<p class="fuente">…</p>';
    var R = RX.resumen, C = RX.cruces, es = LANG === 'es';
    h += '<p class="muted">' + T('reaccion.parrafo') + '</p>';
    h += '<div class="cifras">' + cifra(R.encabeza.length, '', T('reaccion.c_encabeza', { l: R.encabeza.map(nomR).join(', ') }))
      + cifra(fmt(R.autocracia_pct, 0) + ' %', '', T('reaccion.c_autocracia', { a: fmt(R.autocracia_pct_2005, 0) }))
      + cifra(fmt(R.muertes_migrantes_2025, 0), '', T('reaccion.c_migrantes', { t: fmt(R.muertes_migrantes_acum / 1e3, 0) }))
      + cifra(fmt(R.deportaciones_ice_2026 / 1e3, 0), T('reaccion.mil'), T('reaccion.c_deport', { a: fmt(R.deportaciones_ice_2024 / 1e3, 0) })) + '</div>';
    h += '<h4>' + esc(T('reaccion.h_debate')) + '</h4><p class="fuente">' + T('reaccion.debate') + '</p>';
    h += '<h4>' + esc(T('reaccion.h_redes')) + '</h4><ul class="lista-territorios">';
    ['patriotas', 'ecr', 'esn', 'foro_madrid', 'cpac', 'escudo'].forEach(function (r) {
      var ps = RX.arcos.filter(function (a) { return a[0] === r; }).map(function (a) { return nomR(a[2]); });
      h += '<li><b><i class="red-pt" style="background:' + COL_RED[r] + '"></i>' + esc(T('reaccion.red_' + r)) + '</b> ' + esc(T('reaccion.redtxt_' + r)) + ' <span class="k">' + esc(ps.join(', ')) + '</span></li>';
    });
    h += '</ul><p class="fuente">' + T('reaccion.redes_nota', { n: R.n_partidos, p: R.n_paises_partidos, t: R.n_paises_red }) + '</p>';
    var gob = Object.keys(RX.paises).filter(function (k) { return ['encabeza', 'gobierno', 'apoyo'].indexOf(RX.paises[k].posicion) >= 0; })
      .sort(function (a, b) { return ({ encabeza: 0, gobierno: 1, apoyo: 2 })[RX.paises[a].posicion] - ({ encabeza: 0, gobierno: 1, apoyo: 2 })[RX.paises[b].posicion]; });
    h += '<h4>' + esc(T('reaccion.h_gobiernos')) + '</h4><ol class="ranking">';
    gob.forEach(function (k, i) {
      var q = RX.paises[k], pt = (q.partidos || []).filter(function (x) { return ['encabeza', 'gobierno', 'apoyo'].indexOf(x[3]) >= 0; }).map(function (x) { return x[0]; }).join(', ');
      h += '<li data-iso="' + k + '"><span class="pos">' + (i + 1) + '</span><span class="nom">' + esc(nomR(k)) + ' <span class="muted">(' + esc(T('reaccion.pos_' + q.posicion)) + (pt ? ': ' + esc(pt) : '') + ')</span></span><span class="val">' + (q.esc_pct != null ? fmt(q.esc_pct, 0) + ' %' : '') + '</span><span class="barra-r"><span style="width:' + Math.min(100, q.esc_pct || 0).toFixed(1) + '%;background:' + ESC.reaccion_pos.f(POSICIONES.indexOf(q.posicion)) + '"></span></span></li>';
    });
    h += '</ol><p class="fuente">' + T('reaccion.gobiernos_nota') + '</p>';
    h += '<h4>' + esc(T('reaccion.h_oligarcas')) + '</h4><ul class="lista-territorios">';
    RX.oligarcas.forEach(function (o) { h += '<li><b>' + esc(o[0]) + '</b> <span class="muted">(' + esc(o[1]) + ', ' + o[4] + ')</span><br>' + esc(es ? o[5] : o[6]) + ' <span class="k">' + esc(o[7].replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) + '</span></li>'; });
    h += '</ul><p class="fuente">' + T('reaccion.oligarcas_nota') + '</p>';
    h += '<h4>' + esc(T('reaccion.h_lecturas')) + '</h4>';
    ['toscano', 'kurz', 'traverso', 'propia'].forEach(function (k) { T('reaccion.l_' + k).trim().split(/\n\s*\n/).forEach(function (q) { h += '<p class="fuente">' + q + '</p>'; }); });
    h += '<h4>' + esc(T('reaccion.h_imperialismo')) + '</h4><p class="fuente">' + T('reaccion.imperialismo', { rn: C.recib_n, re: C.recib_esc5, rg: C.recib_gob, cn: C.ceden_n, ce: C.ceden_esc5, cg: C.ceden_gob,
      gg: fmt(C.gasto_gob, 1), gr: fmt(C.gasto_resto, 1), dg: fmt(C.gasto_d_gob, 2), dr: fmt(C.gasto_d_resto, 2), lg: fmt(C.ldi_d_gob, 2), lr: fmt(C.ldi_d_resto, 2), eg: fmt(C.expr_d_gob, 2), er: fmt(C.expr_d_resto, 2), ng: C.n_gob,
      rt: fmt(R.refugiados / 1e6, 1), ra: R.refugiados_anio, rp: fmt(R.refugiados_teatros_pct, 0) }) + '</p>';
    h += '<h4>' + esc(T('reaccion.h_fronteras')) + '</h4><p class="fuente">' + T('reaccion.fronteras', { m: R.muros, km: fmt(R.muros_km / 1e3, 1), d25: fmt(R.muertes_migrantes_2025, 0), d24: fmt(R.muertes_migrantes_2024, 0), ac: fmt(R.muertes_migrantes_acum, 0), ice: fmt(R.deportaciones_ice_2026, 0), ice24: fmt(R.deportaciones_ice_2024, 0), det: fmt(R.detenidos_ice, 0) }) + '</p>';
    h += '<p class="fuente">' + esc(T('reaccion.top_origen', { a: R.refugiados_anio })) + '</p><ol class="ranking">';
    RX.top_origen.slice(0, 8).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nomR(x[0])) + (RX.teatros.indexOf(x[0]) >= 0 ? ' <span class="muted">· ' + esc(T('reaccion.en_guerra')) + '</span>' : '') + '</span><span class="val">' + fmt(x[1] / 1e6, 2) + ' M</span><span class="barra-r"><span style="width:' + (x[1] / RX.top_origen[0][1] * 100).toFixed(1) + '%;background:#9aa7c7"></span></span></li>'; });
    h += '</ol>';
    var u = RX.regimenes[RX.regimenes.length - 1], v = RX.regimenes.filter(function (r) { return r.anio === 2005; })[0];
    h += '<h4>' + esc(T('reaccion.h_autocracia')) + '</h4><p class="fuente">' + T('reaccion.autocracia', { a: u.anio, ac: fmt(u.autocracia_cerrada, 0), ae: fmt(u.autocracia_electoral, 0), de: fmt(u.democracia_electoral, 0), dl: fmt(u.democracia_liberal, 0), dl5: fmt(v.democracia_liberal, 0), au5: fmt(v.autocracia_cerrada + v.autocracia_electoral, 0) }) + '</p>';
    h += '<p class="fuente">' + T('reaccion.nota') + '</p>';
    return h;
  }
  function seccionImperialismo() {
    var h = '<h3>' + esc(T('imperialismo.titulo')) + '</h3>';
    if (!datosImperialismo()) return h + '<p class="fuente">…</p>';
    var R = IM.resumen, es = LANG === 'es';
    h += '<p class="muted">' + T('imperialismo.parrafo') + '</p>';
    h += '<div class="cifras">' + cifra(fmt(-R.renta_primaria_neta_mmusd, 0), T('imperialismo.mm_usd'), T('imperialismo.c_renta', { anio: R.drenaje_anio, h: fmt(R.renta_primaria_mm_h, 0) }))
      + cifra(fmt(R.servicio_deuda_mmusd, 0), T('imperialismo.mm_usd'), T('imperialismo.c_deuda', { anio: R.deuda_anio, h: fmt(R.servicio_deuda_mm_h, 0) }))
      + cifra(fmt(R.nuclear_total, 0), '', T('imperialismo.c_nuclear', { d: fmt(R.nuclear_desplegadas, 0) }))
      + cifra(fmt(R.muertes_guerras_2026 / 1e3, 0), T('imperialismo.mil'), T('imperialismo.c_guerras', { m: R.guerras_mayores, n: R.guerras_menores })) + '</div>';
    h += '<h4>' + esc(T('imperialismo.h_lecturas')) + '</h4>';
    ['lenin', 'intercambio', 'harvey', 'kurz', 'propia'].forEach(function (k) { T('imperialismo.l_' + k).trim().split(/\n\s*\n/).forEach(function (q) { h += '<p class="fuente">' + q + '</p>'; }); });
    h += '<h4>' + esc(T('imperialismo.h_china')) + '</h4><p class="fuente">' + T('imperialismo.china') + '</p>';
    var fv = function (p) { return p && p[1] != null ? fmt(p[1], 1) + ' % <span class="muted">(' + p[0] + ')</span>' : '—'; };
    h += '<h4>' + esc(T('imperialismo.h_rivalidad')) + '</h4><table class="tabla-mini"><tr><th></th><th>' + esc(nom('USA')) + '</th><th>' + esc(nom('CHN')) + '</th></tr>';
    [['pib_ppa', 'r_pib'], ['manufactura', 'r_manuf'], ['exportaciones', 'r_export'], ['patentes', 'r_patentes'], ['gasto_militar', 'r_gasto']].forEach(function (x) {
      h += '<tr><td>' + esc(T('imperialismo.' + x[1])) + '</td><td>' + fv(R['eeuu_' + x[0]]) + '</td><td>' + fv(R['china_' + x[0]]) + '</td></tr>'; });
    var nu = {}; IM.nuclear.forEach(function (n) { nu[n.iso3] = n; });
    var bf = function (i) { return (IM.paises[i] && IM.paises[i].bases_fuera || []).length; };
    h += '<tr><td>' + esc(T('imperialismo.r_ojivas')) + '</td><td>' + fmt(nu.USA.inventario_total, 0) + '</td><td>' + fmt(nu.CHN.inventario_total, 0) + '</td></tr>';
    h += '<tr><td>' + esc(T('imperialismo.r_bases')) + '</td><td>' + bf('USA') + '</td><td>' + bf('CHN') + '</td></tr>';
    h += '<tr><td>' + esc(T('imperialismo.r_renta')) + '</td><td>' + (R.eeuu_renta ? fmt(R.eeuu_renta[1], 0) : '—') + '</td><td>' + (R.china_renta ? fmt(R.china_renta[1], 0) : '—') + '</td></tr></table>';
    h += '<p class="fuente">' + T('imperialismo.rivalidad_nota') + '</p>';
    if (R.cofer && R.cofer.serie) {
      var cf = R.cofer, c0 = cf.serie.filter(function (r) { return r.anio === 2000; })[0] || cf.serie[0], cu = cf.ultimo_valores;
      h += '<h4>' + esc(T('imperialismo.h_cofer')) + '</h4><table class="tabla-mini"><tr><th></th><th>' + c0.anio + '</th><th>' + esc(cf.ultimo) + '</th></tr>';
      [['usd', 'USD'], ['eur', 'EUR'], ['jpy', 'JPY'], ['gbp', 'GBP'], ['cny', 'CNY'], ['otras', T('imperialismo.otras_monedas')]].forEach(function (m) {
        h += '<tr><td>' + esc(m[1]) + '</td><td>' + (c0[m[0]] != null ? fmt(c0[m[0]], 1) + ' %' : '—') + '</td><td>' + (cu[m[0]] != null ? fmt(cu[m[0]], 1) + ' %' : '—') + '</td></tr>'; });
      h += '</table><p class="fuente">' + T('imperialismo.cofer_nota') + '</p>';
    }
    if (R.sanciones && R.sanciones.emisores) {
      var sa = R.sanciones, top = Object.keys(IM.paises).filter(function (i) { return IM.paises[i].sanciones; }).sort(function (a, b) { return IM.paises[b].sanciones[0] - IM.paises[a].sanciones[0]; }).slice(0, 10), smax = top.length ? IM.paises[top[0]].sanciones[0] : 1;
      h += '<h4>' + esc(T('imperialismo.h_sanciones')) + '</h4><p class="fuente">' + T('imperialismo.sanciones_txt', { n: sa.emisores.length }) + '</p><ol class="ranking">';
      top.forEach(function (i, k) { var v = IM.paises[i].sanciones; h += '<li data-iso="' + i + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(i)) + '</span><span class="val">' + fmt(v[0], 0) + '</span><span class="barra-r"><span style="width:' + (v[0] / smax * 100).toFixed(1) + '%;background:#d07aa0"></span></span></li>'; });
      h += '</ol><table class="tabla-mini"><tr><th>' + esc(T('imperialismo.emisor')) + '</th><th>' + esc(T('imperialismo.designaciones')) + '</th></tr>';
      sa.emisores.forEach(function (e) { h += '<tr><td>' + esc(es ? e.es : e.en) + '</td><td>' + fmt(e.objetivos, 0) + '</td></tr>'; });
      h += '</table><p class="fuente">' + T('imperialismo.sanciones_nota', { f: sa.fecha }) + '</p>';
    }
    h += '<h4>' + esc(T('imperialismo.h_drenaje')) + '</h4><p class="fuente">' + T('imperialismo.drenaje', { r: fmt(-R.renta_primaria_neta_mmusd, 0), rh: fmt(R.renta_primaria_mm_h, 0), ra: R.drenaje_anio, rn: R.renta_n, d: fmt(R.servicio_deuda_mmusd, 0), dh: fmt(R.servicio_deuda_mm_h, 0), da: R.deuda_anio, dn: R.deuda_n, masa: fmt(R.masa_mm_h, 0), hk: fmt(R.hickel_mm_h_2021, 0), he: fmt(R.hickel_billones_eur_2021, 1) }) + '</p>';
    h += '<h4>' + esc(T('imperialismo.h_territorios')) + '</h4><ul class="lista-territorios">';
    IM.territorios.forEach(function (t) { h += '<li><b>' + esc(es ? t.nombre_es : t.nombre_en) + '</b> <span class="ejes">' + t.ejes.map(function (e) { return '<i class="eje-' + e + '">' + esc(T('imperialismo.eje_' + e)) + '</i>'; }).join('') + '</span><br>' + esc(es ? t.texto_es : t.texto_en) + ' <span class="k">' + esc(t.fuente) + '</span></li>'; });
    h += '</ul>';
    h += '<h4>' + esc(T('imperialismo.h_nuclear', { t: fmt(R.nuclear_total, 0), a: fmt(R.nuclear_arsenal, 0), d: fmt(R.nuclear_desplegadas, 0) })) + '</h4><ol class="ranking">';
    IM.nuclear.slice().sort(function (a, b) { return b.inventario_total - a.inventario_total; }).forEach(function (n, k) {
      h += '<li data-iso="' + n.iso3 + '" title="' + esc(es ? n.detalle_es : n.detalle_en) + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(n.iso3)) + ' <span class="muted">(' + fmt(n.desplegadas, 0) + ' ' + esc(T('imperialismo.desplegadas')) + ')</span></span><span class="val">' + fmt(n.inventario_total, 0) + '</span><span class="barra-r"><span style="width:' + (n.inventario_total / 5420 * 100).toFixed(1) + '%;background:#e0a030"></span></span></li>'; });
    h += '</ol><p class="fuente">' + T('imperialismo.nuclear_nota') + '</p>';
    h += '<h4>' + esc(T('imperialismo.h_programas')) + '</h4><ul class="lista-territorios">';
    IM.programas.forEach(function (p) { h += '<li><b>' + esc(nom(p.iso3)) + ' · ' + esc(p.programa) + '</b> — ' + esc(es ? p.texto_es : p.texto_en) + ' <span class="k">' + esc(p.fuente) + '</span></li>'; });
    h += '</ul>';
    h += '<h4>' + esc(T('imperialismo.h_guerras')) + '</h4><ol class="ranking">';
    var gs = IM.guerras.filter(function (g) { return g.muertes_2026; }).sort(function (a, b) { return b.muertes_2026 - a.muertes_2026; }).slice(0, 12), gm = gs.length ? gs[0].muertes_2026 : 1;
    gs.forEach(function (g, k) { h += '<li><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(g.conflicto) + ' <span class="muted">(' + g.paises.slice(0, 6).map(nom).join(', ') + (g.paises.length > 6 ? '…' : '') + ')</span></span><span class="val">' + fmt(g.muertes_2026, 0) + '</span><span class="barra-r"><span style="width:' + (g.muertes_2026 / gm * 100).toFixed(1) + '%;background:#c45c5c"></span></span></li>'; });
    h += '</ol><p class="fuente">' + T('imperialismo.guerras_nota', { e: fmt(R.efectivos_activos_mill, 1), t: fmt(R.efectivos_total_mill, 1), bl: R.bases_eeuu_paises_lista, bv: R.bases_eeuu_vine, bp: R.bases_eeuu_vine_paises }) + '</p>';
    h += '<p class="fuente">' + T('imperialismo.nota') + '</p>';
    return h;
  }
  function seccionMujeres() {
    var h = '<h3>' + esc(T('mujeres.titulo')) + '</h3>';
    if (!datosMujeres()) return h + '<p class="fuente">…</p>';
    var R = MJ.resumen, O = (MJ.plataformas || []).filter(function (p) { return p.anio_fiscal === 2025; })[0];
    h += '<p class="muted">' + T('mujeres.parrafo') + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.cuidados_horas_dia_mm, 1), T('mujeres.mm_h_dia'), T('mujeres.c_cuidados', { p: fmt(R.cuidados_parte_mujeres, 0) }))
      + cifra(fmt(R.explotacion_sexual_mujeres_ninas_mill, 1), T('mujeres.mill'), T('mujeres.c_sexual', { t: fmt(R.explotacion_sexual_forzada_mill, 1), g: fmt(R.ganancias_explotacion_sexual_mmusd, 0) }))
      + cifra(fmt(R.feminicidios_pareja_familia_2025 / 1e3, 0), T('mujeres.mil'), T('mujeres.c_feminicidios', { t: fmt(R.feminicidios_2025 / 1e3, 0) }))
      + (O ? cifra(fmt(O.pagos_fans_mmusd / 1e3, 1), T('mujeres.mm_usd'), T('mujeres.c_onlyfans', { i: fmt(O.ingresos_mmusd / 1e3, 2), e: O.empleados })) : '') + '</div>';
    h += '<h4>' + esc(T('mujeres.h_perspectivas')) + '</h4><p class="fuente">' + T('mujeres.scholz') + '</p><p class="fuente">' + T('mujeres.federici') + '</p><p class="fuente">' + T('mujeres.fortunati') + '</p>';
    h += '<h4>' + esc(T('mujeres.h_tiempo')) + '</h4><p class="fuente">' + T('mujeres.tiempo', { n: R.cuidados_paises, cob: fmt(R.cuidados_cobertura_pct, 0), hm: fmt(R.cuidados_h_m_mediana, 1), hh: fmt(R.cuidados_h_h_mediana, 1), r: fmt(R.cuidados_razon_mediana, 1), mm: fmt(R.cuidados_mm_h_mujeres, 0), oit: fmt(R.cuidados_oit_mm_h_mujeres_anio, 0), v: fmt(R.cuidados_oit_veces_masa, 1), masa: fmt(R.masa_mm_h, 0), fuera: R.cuidados_mujeres_fuera_mill, fh: R.cuidados_hombres_fuera_mill }) + '</p>';
    h += '<h4>' + esc(T('mujeres.h_sexual')) + '</h4><p class="fuente">' + T('mujeres.sexual_p', { v: fmt(R.trata_victimas_2018_2022, 0), n: R.trata_paises, pm: R.trata_pct_mujeres, ps: R.trata_pct_sexual, psm: R.trata_sexual_pct_mujeres, g: fmt(R.ganancias_explotacion_sexual_mmusd, 0), gt: fmt(R.ganancias_trabajo_forzado_mmusd, 0) }) + '</p>';
    var C = R.prostitucion || {};
    h += '<p class="fuente">' + T('mujeres.prostitucion_p', { p: C.prohibicionismo || 0, a: C.abolicionismo || 0, n: C.neoabolicionismo || 0, l: C.legalizacion || 0, d: C.despenalizacion || 0 }) + '</p>';
    if (O) h += '<p class="fuente">' + T('mujeres.plataformas_p', { f: fmt(O.pagos_fans_mmusd / 1e3, 1), c: fmt(O.pagos_creadores_mmusd / 1e3, 1), i: fmt(O.ingresos_mmusd / 1e3, 2), g: fmt(O.ganancia_antes_impuestos_mmusd, 0), dv: fmt(O.dividendos_mmusd, 0), e: O.empleados, ca: fmt(O.cuentas_creadoras_mill, 1), act: fmt(O.creadoras_activas_mill, 1) }) + '</p>';
    h += '<h4>' + esc(T('mujeres.h_violencia')) + '</h4><p class="fuente">' + T('mujeres.violencia_p', { t: fmt(R.feminicidios_2025, 0), p: fmt(R.feminicidios_pareja_familia_2025, 0), af: fmt(R.feminicidios_tasa_region['África'], 1), am: fmt(R.feminicidios_tasa_region['América'], 1), eu: fmt(R.feminicidios_tasa_region['Europa'], 1), vm: fmt(R.violencia_mediana, 0), vn: R.violencia_paises }) + '</p>';
    h += '<p class="fuente">' + T('mujeres.nota') + '</p>';
    return h;
  }
  function seccionSalud() {
    var h = '<h3>' + esc(T('salud.titulo')) + '</h3>';
    if (!datosSalud()) return h + '<p class="fuente">…</p>';
    var R = SM.resumen;
    h += '<p class="muted">' + T('salud.parrafo') + '</p>';
    h += '<div class="cifras">' + cifra(fmt(R.muertes / 1e3, 0), T('salud.mil'), T('salud.c_muertes', { anio: R.anio })) + cifra(fmt(R.tasa, 1), '', T('salud.c_tasa', { t2000: fmt(R.tasa_2000, 1) }))
      + cifra(fmt(R.hombres / R.mujeres, 1), '×', T('salud.c_razon')) + cifra(fmt(R.largas_muertes_2016 / 1e3, 0), T('salud.mil'), T('salud.c_largas')) + '</div>';
    var L = []; Object.keys(SM.paises).forEach(function (iso) { var v = smPais(iso, S.anio); if (v && v[0] != null && D.paises[iso]) L.push([iso, v[0], v[1], v[2]]); });
    L.sort(function (a, b) { return b[1] - a[1]; });
    h += '<p class="fuente">' + esc(T('salud.mayores')) + '</p><ol class="ranking">';
    L.slice(0, 10).forEach(function (x, k) { h += '<li data-iso="' + x[0] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(nom(x[0])) + ' <span class="muted">(' + fmt(x[2], 0) + ' / ' + fmt(x[3], 0) + ')</span></span><span class="val">' + fmt(x[1], 1) + '</span><span class="barra-r"><span style="width:' + (x[1] / L[0][1] * 100).toFixed(1) + '%;background:#5b82a6"></span></span></li>'; });
    h += '</ol>';
    var C = SM.cruce;
    if (C && C.por_e) h += '<p class="fuente">' + T('salud.cruce', { anio: C.anio, n: C.n, b: fmt(C.por_e.bajo.mediana_suicidio, 1), m: fmt(C.por_e.medio.mediana_suicidio, 1), a: fmt(C.por_e.alto.mediana_suicidio, 1), rho: fmt(C.rho_e, 2), jb: fmt(C.por_jornadas.bajo.mediana_suicidio, 1), ja: fmt(C.por_jornadas.alto.mediana_suicidio, 1), rhoj: fmt(C.rho_jornadas, 2) }) + '</p>';
    h += '<p class="fuente">' + T('salud.jornadas', { m: fmt(R.largas_muertes_2016 / 1e3, 0), exp: fmt(R.largas_expuestos_2016_mill, 0), n: R.jornadas_paises, mill: fmt(R.jornadas_mill, 0) }) + '</p>';
    h += '<p class="fuente">' + T('salud.nota') + '</p>';
    return h;
  }
  function seccionGuerra() {
    var G2 = D.guerra || {}, h = '<h3>' + esc(T('guerra.titulo')) + '</h3><p class="muted">' + T('guerra.parrafo') + '</p>';
    var mw = (G2.mundo || []).filter(function (r) { return r.anio <= S.anio; }).pop();
    if (mw) h += '<div class="cifras">' + cifra(fmt(mw.gasto_militar_mmusd, 0), T('panel.mil_millones_usd'), T('guerra.gasto_mundial', { anio: mw.anio })) +
      cifra(fmt(mw.gasto_pct_masa_bruta, 1), '%', T('guerra.gasto_horas', { horas: fmt(mw.gasto_militar_mill_h / 1e3, 0) })) + '</div>';
    if (!datosGuerra()) return h + '<p class="fuente">…</p>';
    var yc = anioGG('muertes_tipo', S.anio);
    if (yc != null) {
      var mt = GG.muertes_tipo[String(yc)] || {};
      h += '<p class="fuente">' + esc(T('guerra.violencia', { anio: yc })) + '</p><div class="leyenda-grupos">' + [1, 2, 3].map(function (t) {
        return '<span><i style="background:' + CTIPO[t] + '"></i>' + esc(T('guerra.tipo_' + t)) + ' · ' + fmt(mt[String(t)] || 0, 0) + '</span>'; }).join('') + '</div>';
      var L = (GG.conflictos[String(yc)] || []).slice(0, 10), mx = L.length ? L[0][3] : 1;
      h += '<ol class="ranking">';
      L.forEach(function (c, k) {
        h += '<li data-iso="' + c[1] + '"><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(c[0]) + '</span><span class="val">' + fmt(c[3], 0) + '</span>' +
          '<span class="barra-r"><span style="width:' + (c[3] / mx * 100).toFixed(1) + '%;background:' + CTIPO[c[2]] + '"></span></span></li>';
      });
      h += '</ol>';
    }
    var yi = anioGG('industria_paises', S.anio);
    if (yi != null && GG.empresas) {
      var X = GG.industria_paises[String(yi)], tot = GG.industria_total[String(yi)];
      var Lp = Object.keys(X).sort(function (a, b) { return X[b] - X[a]; }).slice(0, 8), mxp = X[Lp[0]];
      h += '<p class="fuente">' + esc(T('guerra.industria', { anio: yi, total: fmt(tot / 1e3, 0) })) + '</p><ol class="ranking">';
      Lp.forEach(function (p, k) {
        h += '<li' + (D.paises[p] ? ' data-iso="' + p + '"' : '') + '><span class="pos">' + (k + 1) + '</span><span class="nom">' + esc(D.paises[p] ? nom(p) : p) + '</span><span class="val">' + fmt(X[p] / 1e3, 1) + '</span>' +
          '<span class="barra-r"><span style="width:' + (X[p] / mxp * 100).toFixed(1) + '%;background:#c9ced6"></span></span></li>';
      });
      h += '</ol>';
      if (yi === GG.empresas.anio) h += '<p class="fuente">' + esc(T('guerra.empresas', { anio: yi })) + ': ' + GG.empresas.lista.slice(0, 8).map(function (e) { return esc(e[0]) + ' (' + fmt(e[2] / 1e3, 1) + ')'; }).join(', ') + '.</p>';
    }
    h += '<p class="fuente">' + T('guerra.nota') + '</p>';
    return h;
  }
  function seccionAntag() {
    var h = '<h3>' + esc(T('antagonismo.titulo')) + '</h3>';
    if (!datosAntag()) return h + '<p class="fuente">…</p>';
    var V = episodiosVisibles(), ult = S.anio === D.anios[D.anios.length - 1], hasta = ult ? AN.corte.slice(0, 4) : S.anio;
    var nc = V.filter(function (e) { return e.clase; }).length, nh = V.filter(function (e) { return e.hg; }).length, nm = d3.sum(V, function (e) { return e.muertos || 0; });
    h += '<p class="muted">' + T('antagonismo.parrafo', { desde: AN.desde, hasta: hasta }) + '</p>';
    h += '<div class="cifras">' + cifra(fmt(V.length, 0), '', T('antagonismo.episodios', { desde: AN.desde, hasta: hasta })) + cifra(fmt(nc, 0), '', T('antagonismo.clase'))
      + cifra(fmt(nh, 0), '', T('antagonismo.hg')) + cifra(fmt(nm, 0), '', T('antagonismo.muertos')) + '</div>';
    var L = S.sel ? V.filter(function (e) { return e.iso === S.sel; }) : V.filter(function (e) { return ult ? e.a >= S.anio - 1 : e.a === S.anio; });
    L = L.slice().sort(function (a, b) { return (b.a * 12 + b.m) - (a.a * 12 + a.m); });
    h += '<p class="fuente">' + esc(S.sel ? T('antagonismo.lista_pais', { pais: nom(S.sel) }) : T('antagonismo.lista_anio', { anio: ult ? (S.anio - 1) + '–' + AN.corte.slice(0, 4) : S.anio })) + '</p>';
    if (!L.length) h += '<p class="fuente">' + esc(T('antagonismo.sin_episodios')) + '</p>';
    else {
      h += '<ul class="lineas-crimen episodios">';
      L.slice(0, 14).forEach(function (e) {
        var cr = [];
        if (e.crit.indexOf('p') >= 0) cr.push(T('antagonismo.crit_p')); if (e.crit.indexOf('d') >= 0) cr.push(T('antagonismo.crit_d'));
        if (e.crit.indexOf('h') >= 0) cr.push(T('antagonismo.crit_h')); if (e.crit.indexOf('r') >= 0) cr.push(T('antagonismo.crit_r'));
        h += '<li data-iso="' + e.iso + '"><div class="nom"><i class="punto-rev' + (e.clase ? ' clase' : '') + '"></i>' + esc(nomEpisodio(e)) + '</div>' +
          '<div class="sub">' + esc(nom(e.iso)) + ' · ' + esc(e.ciudad || '') + ' · ' + e.m + '/' + e.a + ' · ' + esc(T('antagonismo.cont_' + e.cont)) +
          (e.pico >= 1000 ? ' · ' + fmt(e.pico, 0) + ' ' + esc(T('antagonismo.personas')) : '') + (e.muertos ? ' · ' + fmt(e.muertos, 0) + ' ' + esc(T('antagonismo.muertos_corto')) : '') +
          '<br>' + esc(cr.join(' · ')) + '</div></li>';
      });
      h += '</ul>';
    }
    if (AN.acled) {
      var ya = Math.min(S.anio, AN.acled.ultimo), tp = 0, tv = 0, tm = 0;
      Object.keys(AN.acled.paises).forEach(function (k) { var a = AN.acled.paises[k][String(ya)]; if (a) { tp += a[0]; tv += a[1]; tm += a[2]; } });
      h += '<p class="fuente">' + T('antagonismo.acled', { anio: ya, p: fmt(tp, 0), v: fmt(tv, 0), m: fmt(tm, 0), parte: fmt(AN.acled.parte_clase_pct, 0), n: AN.acled.paises_clase, pob: fmt(AN.acled.pob_clase_pct, 0) + ' %' }) + '</p>';
    }
    if (AN.china) h += '<p class="fuente">' + T('antagonismo.china', { e24: fmt(AN.china.eventos['2024'], 0), e25: fmt(AN.china.eventos['2025'], 0), obreros: fmt(AN.china.obreros_q4_2025, 0), constr: fmt(AN.china.construccion, 0) }) + '</p>';
    h += '<p class="fuente">' + T('antagonismo.nota') + '</p>';
    return h;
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
    if (S.columnas !== 'ninguno') h += '<div class="simbolo"><i class="col"></i><span>' + esc(T('panel.leyenda_columna', { capa: T('mandos.columnas_' + S.columnas).toLowerCase(), max: uni })) + '</span></div>';
    if (S.color !== 'ninguno' && ESC[S.color].cat) {
      h += '<div class="escala"><div class="l" style="font-size:.74rem;color:var(--gris);margin-bottom:4px">' + esc(T('mandos.color_' + S.color)) + '</div>';
      var EC = ESC[S.color];
      EC.cats.forEach(function (r, i) { h += '<div class="simbolo"><i style="background:' + EC.f(i) + ';border-radius:2px"></i><span>' + esc(T(EC.pref + r)) + '</span></div>'; });
      h += '</div>';
    } else if (S.color !== 'ninguno') {
      var E = ESC[S.color], n = 7, stops = [];
      for (var k = 0; k <= n; k++) { var t = E.log ? E.d[0] * Math.pow(E.d[1] / E.d[0], k / n) : E.d[0] + (E.d[1] - E.d[0]) * k / n; stops.push(E.f(t)); }
      var ticks = E.divtick ? E.divtick : E.div ? ['−50 %', '0', '+50 %'] : E.log ? [fmt(E.d[0], E.ldec || 0), fmt(Math.sqrt(E.d[0] * E.d[1]), E.ldec ? 1 : 0), fmt(E.d[1], 0) + '+'] : [fmt(E.d[0], E.dec), fmt((E.d[0] + E.d[1]) / 2, E.dec), fmt(E.d[1], E.dec) + (E.suf ? ' %' : '')];
      h += '<div class="escala"><div class="l" style="font-size:.74rem;color:var(--gris);margin-bottom:4px">' + esc(T('mandos.color_' + S.color)) + '</div><div class="rampa" style="background:linear-gradient(90deg,' + stops.join(',') + ')"></div><div class="ticks"><span>' + ticks.join('</span><span>') + '</span></div></div>';
    }
    S.flujos.forEach(function (m) {
      if (m === 'icio') {
        var ya = anioBil(S.anio);
        h += '<div class="simbolo"><i class="arc"></i><span>' + esc(T('panel.leyenda_flujo')) + (ya !== S.anio ? ' · ' + esc(T('panel.flujos_anio', { anio: ya })) : '') + '</span></div>';
      } else h += '<div class="simbolo"><i class="arc arc-' + m + '"></i><span>' + esc(T('panel.leyenda_' + m)) + '</span></div>';
      if (m === 'mineria') h += '<div class="simbolo"><i class="min"></i><span>' + esc(T('panel.leyenda_mina')) + '</span></div>';
    });
    if (fl('granero')) h += '<div class="simbolo"><i class="gra"></i><span>' + esc(T('panel.leyenda_granero_nucleo')) + '</span></div>';
    if (S.riqueza) h += '<div class="simbolo"><i class="bil"></i><span>' + esc(T('panel.leyenda_billonarios')) + '</span></div><div class="simbolo"><i class="mon"></i><span>' + esc(T('panel.leyenda_monopolio')) + '</span></div>';
    if (S.reaccion) h += '<div class="simbolo"><i class="rxm"></i><span>' + esc(T('panel.leyenda_reaccion')) + '</span></div>';
    if (fl('redes')) ['patriotas', 'ecr', 'esn', 'foro_madrid', 'cpac', 'escudo'].forEach(function (r) { h += '<div class="simbolo"><i style="background:' + COL_RED[r] + ';height:3px;border-radius:2px"></i><span>' + esc(T('reaccion.red_' + r)) + '</span></div>'; });
    if (S.imperialismo) h += '<div class="simbolo"><i class="ter"></i><span>' + esc(T('panel.leyenda_territorio')) + '</span></div>';
    if (S.mujeres) h += '<div class="simbolo"><i class="fem"></i><span>' + esc(T('panel.leyenda_feminicidio')) + '</span></div>';
    if (S.salud) h += '<div class="simbolo"><i class="sui"></i><span>' + esc(T('panel.leyenda_suicidio')) + '</span></div>';
    if (S.vivienda) h += '<div class="simbolo"><i class="ind-v"></i><span>' + esc(T('panel.leyenda_indigencia')) + '</span></div>';
    if (S.hambre) h += '<div class="simbolo"><i class="ham"></i><span>' + esc(T('panel.leyenda_hambre')) + '</span></div><div class="simbolo"><i class="hbr"></i><span>' + esc(T('panel.leyenda_hambruna')) + '</span></div>';
    if (S.guerra) h += '<div class="simbolo"><i class="gue-esp"></i><span>' + esc(T('panel.leyenda_guerra')) + '</span></div><div class="simbolo"><i class="ind"></i><span>' + esc(T('panel.leyenda_industria')) + '</span></div>';
    if (S.criminal) h += '<div class="simbolo"><i class="ani"></i><span>' + esc(T('panel.leyenda_criminal')) + '</span></div>';
    if (S.antag) h += '<div class="simbolo"><i class="rev clase"></i><span>' + esc(T('panel.leyenda_antag_clase')) + '</span></div><div class="simbolo"><i class="rev"></i><span>' + esc(T('panel.leyenda_antag_otros')) + '</span></div><div class="simbolo"><i class="chn"></i><span>' + esc(T('panel.leyenda_antag_china')) + '</span></div><div class="simbolo"><i class="foc"></i><span>' + esc(T('panel.leyenda_antag_foco')) + '</span></div>';
    el.innerHTML = h;
  }

  // ------------------------------------------------------------------ recorrido guiado
  // Cada paso fija capas y cámara según su clave; los títulos y textos vienen de globo.yml (recorrido.pasos).
  var CONF = {
    inicio:      { vista: { lat: 22, lng: 78, altitude: 2.6 }, columnas: 'obreros', color: 'e', flujos: [], criminal: false, guerra: false },
    campo:       { vista: { lat: 23, lng: 80, altitude: 1.75 }, columnas: 'obreros', color: 'densidad', flujos: [], criminal: false, guerra: false },
    plusvalor:   { vista: { lat: 28, lng: 20, altitude: 2.5 }, columnas: 'plus', color: 'e', flujos: [], criminal: false, guerra: false },
    minutos:     { vista: { lat: 10, lng: 10, altitude: 2.6 }, columnas: 'plus', color: 'minutos', flujos: [], criminal: false, guerra: false },
    transferencia: { vista: { lat: 35, lng: 40, altitude: 2.4 }, columnas: 'obreros', color: 'icio', flujos: ['icio'], criminal: false, guerra: false },
    mina:        { vista: { lat: 8, lng: 75, altitude: 2.75 }, columnas: 'obreros', color: 'renta', flujos: ['mineria'], criminal: false, guerra: false },
    ia:          { vista: { lat: 35, lng: -60, altitude: 2.5 }, columnas: 'obreros', color: 'ninguno', flujos: ['ia'], criminal: false, guerra: false },
    cocaina:     { vista: { lat: 10, lng: -45, altitude: 2.3 }, columnas: 'obreros', color: 'ninguno', flujos: ['cocaina'], criminal: true, guerra: false },
    oro:         { vista: { lat: 12, lng: 25, altitude: 2.2 }, columnas: 'obreros', color: 'ninguno', flujos: ['oro'], criminal: true, guerra: false },
    guerra:      { vista: { lat: 30, lng: 30, altitude: 2.3 }, columnas: 'obreros', color: 'gasto', flujos: ['armas'], criminal: false, guerra: true },
    granero:     { vista: { lat: 15, lng: -40, altitude: 2.6 }, columnas: 'ninguno', color: 'kcal', flujos: ['granero'], criminal: false, guerra: false },
    riqueza:     { vista: { lat: 35, lng: -30, altitude: 2.7 }, columnas: 'ninguno', color: 'riq1', flujos: ['ia'], criminal: false, guerra: false, riqueza: true },
    indigencia:  { vista: { lat: 15, lng: 40, altitude: 2.6 }, columnas: 'ninguno', color: 'pobreza830', flujos: [], criminal: false, guerra: false, vivienda: true },
    hambre:      { vista: { lat: 10, lng: 30, altitude: 2.5 }, columnas: 'ninguno', color: 'subalimentacion', flujos: ['granero'], criminal: false, guerra: true, hambre: true },
    reaccion: { vista: { lat: 30, lng: -30, altitude: 2.4 }, columnas: 'ninguno', color: 'reaccion_pos', flujos: ['redes'], criminal: false, guerra: false, reaccion: true },
    reaccion_imperialismo: { vista: { lat: 28, lng: 0, altitude: 2.6 }, columnas: 'ninguno', color: 'democracia_d', flujos: ['redes', 'bases', 'muros'], criminal: false, guerra: false, reaccion: true, imperialismo: true },
    imperialismo: { vista: { lat: 25, lng: 40, altitude: 2.5 }, columnas: 'ninguno', color: 'bloques', flujos: ['bases'], criminal: false, guerra: false, imperialismo: true },
    mujeres:     { vista: { lat: 10, lng: -20, altitude: 2.6 }, columnas: 'ninguno', color: 'cuidados_m', flujos: [], criminal: false, guerra: false, mujeres: true },
    salud:       { vista: { lat: 40, lng: 60, altitude: 2.6 }, columnas: 'ninguno', color: 'suicidio', flujos: [], criminal: false, guerra: false, salud: true },
    antagonismo: { vista: { lat: 12, lng: 15, altitude: 2.7 }, columnas: 'obreros', color: 'e', flujos: ['icio'], criminal: false, guerra: false, antag: true },
    tiempo:      { vista: { lat: 22, lng: 78, altitude: 2.6 }, columnas: 'plus', color: 'e', flujos: ['icio'], criminal: false, guerra: false, reproducir: true }
  };
  function pasos() {
    var L = TX.recorrido && Array.isArray(TX.recorrido.pasos) ? TX.recorrido.pasos : [];
    return L.filter(function (p) { return CONF[p.clave]; });
  }
  function recorrido(n) {
    var P = pasos(), g = $('guia');
    if (n == null || n < 0 || n >= P.length) { g.hidden = true; S.paso = null; return; }
    S.paso = n;
    var p = P[n], c = CONF[p.clave];
    S.columnas = c.columnas; S.color = c.color; S.flujos = c.flujos.slice(); S.criminal = c.criminal; S.guerra = c.guerra; S.antag = !!c.antag; S.hambre = !!c.hambre; S.vivienda = !!c.vivienda; S.riqueza = !!c.riqueza; S.salud = !!c.salud; S.mujeres = !!c.mujeres; S.imperialismo = !!c.imperialismo; S.reaccion = !!c.reaccion; if (S.reaccion || fl('redes') || fl('muros') || S.color === 'reaccion_pos' || S.color === 'democracia_d') datosReaccion(); if (S.imperialismo || fl('bases')) datosImperialismo(); if (S.mujeres || S.color === 'cuidados_m') datosMujeres(); if (S.salud || S.color === 'suicidio') datosSalud(); if (S.riqueza || S.color === 'riq1') datosRiqueza(); if (S.vivienda || S.color === 'pobreza830') datosVivienda(); if (S.hambre || fl('granero') || S.color === 'kcal' || S.color === 'subalimentacion') datosGranero(); S.linea = null; S.sel = null;
    estimarEscalaHex();
    if (S.girar) { S.girar = false; G.controls().autoRotate = false; botones(); }
    G.pointOfView(c.vista, 1600);
    if (c.reproducir) { fijarAnio(D.anios[0]); setTimeout(function () { if (S.paso === n) $('btn-play').click(); }, 1700); }
    else { if (S.anio !== D.anios[D.anios.length - 1]) fijarAnio(D.anios[D.anios.length - 1]); }
    mandos(); actualizarCapas();
    g.innerHTML = '<div class="kicker">' + esc(T('recorrido.paso', { n: n + 1, total: P.length })) + '</div><h2>' + esc(p.titulo) + '</h2><p>' + p.texto + '</p>' +
      '<div class="fila"><button id="g-ant"' + (n === 0 ? ' disabled' : '') + '>' + esc(T('recorrido.anterior')) + '</button><button id="g-sig">' + esc(n === P.length - 1 ? T('recorrido.terminar') : T('recorrido.siguiente')) + '</button><button id="g-salir" aria-label="' + esc(T('recorrido.salir')) + '">×</button></div>';
    g.hidden = false;
    $('g-ant').onclick = function () { recorrido(n - 1); };
    $('g-sig').onclick = function () { recorrido(n + 1); };
    $('g-salir').onclick = function () { recorrido(null); };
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
    var cg = $('cargador'); if (cg) { cg.classList.add('fuera'); setTimeout(function () { cg.remove(); }, 900); }
    construirEscalas(); estimarEscalaHex();
    montar(); mandos(); tiempo(); actualizarCapas();
    window.GLOBO = { globo: G, estado: S, datos: D };   // para depurar desde la consola
  }
  (function () {
    var cg = document.createElement('div'); cg.id = 'cargador'; cg.className = 'cargador';
    cg.innerHTML = '<div class="anillo"></div><div class="txt">' + (LANG === 'es' ? 'Cargando la representación planetaria' : 'Loading the planetary representation') + '</div>';
    $('lamina').appendChild(cg);
  })();
  Promise.all([
    fetch(BASE + 'data/globo.json').then(function (r) { return r.json(); }),
    fetch(BASE + 'vendor/paises-50m.json').then(function (r) { return r.json(); }),
    fetch(BASE + 'data/meta.json').then(function (r) { return r.json(); }).catch(function () { return {}; })
  ]).then(iniciar).catch(function (e) {
    $('estado').textContent = LANG === 'es' ? 'No se pudo cargar el globo (se necesita WebGL).' : 'The globe could not be loaded (WebGL is required).';
    if (window.console) console.error(e);
  });
})();
