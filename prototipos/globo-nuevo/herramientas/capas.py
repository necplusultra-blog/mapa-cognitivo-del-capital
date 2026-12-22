"""Copia los datos del sitio que leen los paneles y arma los textos ES/EN (globo.yml del sitio + textos/escenas*.yml).
    python herramientas/capas.py RUTA_DEL_REPO [CARPETA_DE_DATOS]"""
import sys, os, json, shutil, re
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = sys.argv[1]; DAT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(R, 'site', 'data')
sys.path.insert(0, R)
import yaml
for f in ('globo', 'meta', 'guerra_globo', 'antagonismo', 'granero', 'vivienda', 'riqueza', 'salud_mental', 'mujeres', 'imperialismo', 'reaccion'):
    shutil.copy(os.path.join(DAT, f + '.json'), os.path.join(AQUI, 'data', f + '.json'))
# los textos del sitio que nombran las formas del globo anterior (columnas, círculos) se ajustan a las del nuevo
CAMBIOS = {'es': [
  ('recorrido.inicio', 'Cada columna suma a los proletarios productivos de una zona: los asalariados', 'Cada punto de luz son 100.000 proletarios productivos: los asalariados'),
  ('recorrido.plusvalor', 'Las columnas pasan a medir la masa de plustrabajo:', 'Los puntos pasan a medir la masa de plustrabajo, cien millones de horas cada uno:'),
  ('recorrido.hambre', 'los círculos, cuántas personas la padecen:', 'los puntos, cuántas personas la padecen, cien mil cada uno:'),
  ('recorrido.indigencia', 'Los círculos violetas marcan la pobreza extrema:', 'Los puntos marcan la pobreza extrema, 200.000 personas cada uno:'),
  ('recorrido.antagonismo', 'Los círculos marcan los epicentros de las revueltas y huelgas generales más fuertes desde 2018; los rojos tuvieron un contenido de clase explícito.', 'Las ondas marcan los epicentros de las revueltas y huelgas generales más fuertes desde 2018; las rojas y ocres tuvieron un contenido de clase explícito.'),
  ('lectura.parrafo', 'las **columnas** muestran', 'los **puntos** muestran'),
  ('como.texto', 'las columnas agrupan los puntos en celdas hexagonales', 'cada punto del globo es una cantidad fija de personas o de horas'),
  ('como.texto', 'Se dibujan los 140 mayores traspasos', 'Se dibujan los mayores traspasos'), ('como.texto', 'se dibujan los 180 mayores flujos', 'se dibujan los mayores flujos'),
  ('fuentes.texto', 'globo: globe.gl y three.js (MIT)', 'globo: three.js (MIT); fotografías: Wikimedia Commons, con su autoría y licencia en cada tarjeta')],
 'en': [
  ('recorrido.inicio', 'Each column adds up the productive proletarians of an area: the wage labourers', 'Each point of light is 100,000 productive proletarians: the wage labourers'),
  ('recorrido.plusvalor', 'The columns now measure the mass of surplus labour:', 'The points now measure the mass of surplus labour, a hundred million hours each:'),
  ('recorrido.hambre', 'the circles, how many suffer it:', 'the points, how many suffer it, a hundred thousand each:'),
  ('recorrido.indigencia', 'The violet circles mark extreme poverty:', 'The points mark extreme poverty, 200,000 people each:'),
  ('recorrido.antagonismo', 'The circles mark the epicentres of the strongest revolts and general strikes since 2018; the red ones had an explicit class content.', 'The waves mark the epicentres of the strongest revolts and general strikes since 2018; the red and ochre ones had an explicit class content.'),
  ('lectura.parrafo', 'the **columns** show', 'the **points** show'),
  ('como.texto', 'the columns group the points into hexagonal cells', 'each point on the globe is a fixed quantity of people or hours'),
  ('como.texto', 'The 140 largest transfers', 'The largest transfers'), ('como.texto', 'the 180 largest flows', 'the largest flows'),
  ('fuentes.texto', 'globe: globe.gl and three.js (MIT)', 'globe: three.js (MIT); photographs: Wikimedia Commons, with author and licence on each card')]}
for l, src, esc in (('es', 'contenido/globo.yml', 'escenas.yml'), ('en', 'contenido/en/globo.yml', 'escenas.en.yml')):
    d = yaml.safe_load(open(os.path.join(R, src), encoding='utf-8'))
    for k, a, b in CAMBIOS[l]:
        g, h = k.split('.')
        o, c = (next(p for p in d['recorrido']['pasos'] if p['clave'] == h), 'texto') if g == 'recorrido' else (d[g], h)
        t = ' '.join(o[c].split()) if g != 'como' else o[c]
        if g == 'como': t = '\n\n'.join(' '.join(p.split()) for p in t.split('\n\n'))
        assert a in t, (l, k, a); o[c] = t.replace(a, b)
    # el mismo tratamiento del sitio: **negritas**, *cursivas* y enlaces en los textos largos
    from sismografo import paginas
    d['escenas'] = yaml.safe_load(open(os.path.join(AQUI, 'textos', esc), encoding='utf-8'))
    json.dump(paginas._convertir(d), open(os.path.join(AQUI, 'textos', l + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('textos y datos listos')
