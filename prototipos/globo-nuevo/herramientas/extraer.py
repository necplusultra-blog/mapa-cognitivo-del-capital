"""Genera contenido.js a partir de site/globo.js (globo publicado): lecturas, paneles, escalas de color, marcas y fichas.
Se conserva el código tal cual y sólo se sustituye lo que dependía del motor anterior (globe.gl).
    python herramientas/extraer.py RUTA_DEL_REPO"""
import sys, os
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(sys.argv[1], 'site', 'globo.js'), encoding='utf-8').read()
def corta(a, b, desde=0):
    i = s.index(a, desde); return s[i:s.index(b, i)]
def cambia(t, a, b, n=1):
    assert t.count(a) >= 1, a[:90]; return t.replace(a, b)
base = corta("  var C = { ocre:", "  // ------------------------------------------------------------------ capas del globo")
base = cambia(base, "  var maxHex = 0, escalaHex = 1, reproduciendo = null, VISTA = { lat: 22, lng: 78, altitude: window.innerWidth <= 900 ? 3.3 : 2.6 };", "")
capas = corta("  // ---- arcos: un modo a la vez", "  function etiquetas() {")
el = corta("      .htmlElement(function (d) {", "      .htmlAltitude(0.02)")
el = el.replace("      .htmlElement(function (d) {", "  function elemento(d) {", 1).rstrip()
assert el.endswith("})"); el = el[:-2] + "}\n"
el = cambia(el, "var e = document.createElement('div');", "var e = { style: {} };   // sólo se leen el título y el rótulo")
nom = corta("  function nom(iso) {", "  // ------------------------------------------------------------------ tooltip")
tip = corta("  function tip() {", "  // ------------------------------------------------------------------ selección")
panel = corta("  // las cifras del panel cuentan", "  function leyenda() {")
panel = cambia(panel, "function () { seleccionar(null); G.pointOfView({ altitude: VISTA.altitude }, 900); }", "function () { seleccionar(null); }")
panel = cambia(panel, "  function capasActivas() {\n", "  function capasActivas() {\n    if (S.panel) return S.panel.slice();   // las escenas fijan qué secciones se leen\n")
panel = cambia(panel, "    activas.forEach(function (k) { h += seccionCapa(k); });\n", "    if (P) h += fichaCompleta(S.sel);\n    activas.forEach(function (k) { h += seccionCapa(k); });\n")
conf = corta("  // Cada paso fija capas y cámara", "  function recorrido(n) {")
sal = f"""// Generado por herramientas/extraer.py a partir de site/globo.js: no editar a mano.
// Lecturas, paneles, escalas, marcas y fichas del globo; el dibujo está en globo.js.
export function crearContenido({{ TX, LANG, BASE, d3, motor }}) {{
{base}{capas}{el}{nom}{tip}{panel}{conf}
  function leyenda() {{ motor.leyenda(); }}
  function actualizarCapas() {{ motor.actualizar(); }}
  function seleccionar(iso, volar) {{ motor.seleccionar(iso, volar); }}
  // ficha completa de un país: las filas de todas las capas, no sólo de las activas
  var TODAS = ['criminal', 'guerra', 'antag', 'hambre', 'vivienda', 'riqueza', 'salud', 'mujeres', 'imperialismo', 'reaccion'];
  function fichaCompleta(iso) {{
    var g = Object.assign({{}}, S), real = $, falso = {{ innerHTML: '', hidden: false }};
    datosGuerra(); datosImperialismo(); datosReaccion(); datosMujeres(); datosSalud();
    TODAS.forEach(function (k) {{ S[k] = true; }}); S.flujos = FLUJOS.slice(); S.hover = iso;
    try {{ $ = function (id) {{ return id === 'tip' ? falso : real(id); }}; posTip_ = false; tip(); }} finally {{ $ = real; posTip_ = true; Object.assign(S, g); }}
    var h = falso.innerHTML.replace(/^<b>.*?<\\/b>/, '').split('</div>').slice(6).join('</div>');   // las seis primeras filas ya están en las cifras
    return h ? '<h3>' + esc(T('escenas.interfaz.ficha')) + '</h3><div class="filas">' + h + '</div>' : '';
  }}
  function cargar() {{
    return Promise.all([fetch(BASE + 'data/globo.json').then(function (r) {{ return r.json(); }}), fetch(BASE + 'data/meta.json').then(function (r) {{ return r.json(); }}).catch(function () {{ return {{}}; }})]).then(function (r) {{
      D = r[0]; META = r[1]; Object.keys(D.paises).forEach(function (iso) {{ D.paises[iso].iso = iso; }});
      if (S.anio == null) S.anio = D.anios[D.anios.length - 1]; construirEscalas(); return D;
    }});
  }}
  var DATOS = {{ guerra: datosGuerra, antag: datosAntag, hambre: datosGranero, granero: datosGranero, vivienda: datosVivienda, riqueza: datosRiqueza, salud: datosSalud, mujeres: datosMujeres, imperialismo: datosImperialismo, reaccion: datosReaccion }};
  var MARCAS = {{ criminal: anillos, industria: marcadoresGuerra, minas: zonasExtraccion, minerales: etiquetasMinerales, sedes: sedesIA, nucleos: nucleosGranero,
    hambruna: function () {{ return marcadoresHambre().filter(function (d) {{ return d.tipo === 'hambruna'; }}); }}, riqueza: marcadoresRiqueza, salud: marcadoresSalud, mujeres: marcadoresMujeres,
    territorios: marcadoresImperialismo, posicion: marcadoresReaccion, focos: function () {{ return S.antag && datosAntag() ? focosAntag().concat(AN.china ? [{{ lat: AN.china.lat, lng: AN.china.lng, tipo: 'china', iso: 'CHN', px: 40 }}] : []) : []; }} }};
  return {{ S, T, fmt, esc, val, nom, ESC, cargar, panel, tip, elemento, etiquetaArco, arcosModo, pasos, CONF, DATOS, MARCAS, FLUJOS, CMIN, COL_RED, COL_DESP, serieCercana, colorPais,
    get D() {{ return D; }}, get AN() {{ return AN; }} }};
}}
"""
# el selector de elementos y el tip se pueden desviar para componer la ficha
sal = cambia(sal, "  function $(id) { return document.getElementById(id); }", "  var posTip_ = true, $ = function (id) { return document.getElementById(id); };")
sal = cambia(sal, "    var t = $('tip'); if (t.hidden) return;\n", "    if (!posTip_) return;\n    var t = $('tip'); if (t.hidden) return;\n")
# la leyenda va junto al texto de la escena, no en el panel
sal = cambia(sal, """    h += '<h3>' + esc(T('panel.leyenda')) + '</h3><div id="leyenda"></div>';\n""", '')
open(os.path.join(AQUI, 'contenido.js'), 'w', encoding='utf-8').write(sal); print('contenido.js', len(sal) // 1024, 'KB')
