"""Datos de las escenas del globo (pestaña Globo): site/data/globo_escenas.json y site/data/globo_localidades.bin.

No estima nada: reúne y ordena resultados ya publicados (globo.json, guerra_globo.json, antagonismo.json, granero.json,
vivienda.json, mujeres.json, salud_mental.json, imperialismo.json, reaccion.json y riqueza.json). En el globo cada punto
es una cantidad fija y se reparte dentro del país según la población de sus ciudades y localidades, no por lugar del
hecho. El reparto lo hace el navegador (site/globo.js, función nube) con las localidades:

  obreros productivos: 1 punto = 10.000 personas        plustrabajo: 1 punto = 10 millones de horas
  hambre: 1 punto = 10.000 personas subalimentadas      pobreza: 1 punto = 20.000 personas con menos de 3 dólares diarios
  mujeres: 1 punto = 1 mujer asesinada en un año         ejército de reserva: 1 punto = 20.000 personas (data/reserva.json, sismografo/ley.py)

Formato de globo_localidades.bin: enteros de 16 bits, cinco por localidad (latitud × 100, longitud × 100, índice del país,
peso en el empleo productivo y peso en la población; los pesos son relativos a la mayor localidad del país = 32.000).
globo_localidades_campo.bin: un entero por localidad, en el mismo orden, con la parte rural del peso de la población (escena «El
ejército de reserva»: la población latente se reparte por el campo; la estancada y la fluctuante, por las ciudades).
Los textos (escenas, nombres de los episodios y pies de foto) no están aquí, sino en contenido/globo.yml y
contenido/en/globo.yml (grupo «escenas»), editables en Pages CMS.

datos_cache/globo_escenas/: paises.npz (mapa de 2048×1024 con el índice de cada país; lo hace herramientas/globo/geo.py) y
fotos.json (autoría, licencia y episodio de cada fotografía). Los cartogramas (site/globo/c_*.bin) los hace
herramientas/globo/carto.py; tardan varios minutos y sólo hay que rehacerlos cuando cambie la estimación central.
"""
import json, os
from collections import defaultdict

import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'globo_escenas')


def clave_episodio(e):
    """Clave de un episodio en globo.yml: país, año y mes de inicio (p. ej. CHL-2019-10)."""
    return f"{e['iso']}-{e['a']}-{e['m']:02d}"


def construir(dir_site=None):
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    dat = os.path.join(dir_site, 'data')

    def J(f):
        with open(os.path.join(dat, f + '.json'), encoding='utf-8') as fh: return json.load(fh)

    G, W, A, gr, v, m, s, im, r, rq = (J(f) for f in ('globo', 'guerra_globo', 'antagonismo', 'granero', 'vivienda', 'mujeres', 'salud_mental', 'imperialismo', 'reaccion', 'riqueza'))
    z = np.load(os.path.join(CACHE, 'paises.npz')); ids = [str(x) for x in z['ids']]; iid = {k: i + 1 for i, k in enumerate(ids)}
    ult = lambda x: next((y for y in reversed(x or []) if y is not None), None)
    lug = defaultdict(list)
    for la, lo, c, a, b in G['puntos']: lug[c].append((la, lo, a, b))
    paises = {k: p for k, p in G['paises'].items() if k in iid}
    cuenta = {}

    # ---- países, obreros y plustrabajo
    O = {'anios': G['anios'], 'mundo': G['mundo'], 'paises': {k: dict(
        i=iid[k], n=p['es'], ne=p['en'], c=p['centro'], o=p['obreros'], pl=p['plus'], e=p['e'], pob=p['pob'], h=p['horas'], r=ult(p.get('renta')),
        mi=p.get('minerales'), pn=[None if x is None else round(x, 2) for x in p['plus_neto']]) for k, p in paises.items()}}
    loc, rural = [], []
    for k, p in paises.items():
        ag = p['agr'][-1] if isinstance(p['agr'], list) else p['agr']; ag = ag or 0; ag = ag / 100 if ag > 1 else ag
        q = lug.get(k, []); o = [a * (1 - ag) + b * ag for _, _, a, b in q]; t = [a + b for _, _, a, b in q]; mo, mt = max(o or [0]) or 1, max(t or [0]) or 1
        for (la, lo, _, z_), x, y in zip(q, o, t): loc += [round(la * 100), round(lo * 100), iid[k], round(x / mo * 32000), round(y / mt * 32000)]; rural.append(round(z_ / mt * 32000))
    np.array(loc, '<i2').tofile(os.path.join(dat, 'globo_localidades.bin')); np.array(rural, '<i2').tofile(os.path.join(dat, 'globo_localidades_campo.bin')); cuenta['localidades'] = len(loc) // 5

    # ---- flujos: ICIO, minería, granero, IA, armas, bases, redes, muros, rutas
    b, mi = G['flujos']['icio_bilateral'], G['flujos']['mineria']
    O.update(icio={y: [f[:3] for f in x] for y, x in b['flujos'].items()}, icio_total=b['total'], icio_neto=G['flujos']['icio']['paises'], icio_anios=G['flujos']['icio']['anios'],
             mina={y: [f[:4] for f in x] for y, x in mi['flujos'].items()}, mina_total=mi['total'],
             clave=[[G['wmd']['nombres'].get(k, [k, k, k]), x[0]] for k, x in G['wmd']['clave'].items()],
             granero={y: [f[:3] for f in x] for y, x in gr['flujos'].items()}, granero_total=gr['comercio_total'],
             granero_res={k: gr['resumen'][k] for k in ('prod_veg_kcal_pc', 'alimentables_mill', 'poblacion_mill', 'ader')},
             ia=[f[:3] for f in G['ia']['flujos'] if f[2] >= .05], ia_emp=[[e['empresa'], e['lat'], e['lng'], e['ganancia_musd']] for e in G['ia']['empresas']])
    for k in ('cocaina', 'oro'):
        O['r_' + k] = [[x['lat1'], x['lng1'], x['lat2'], x['lng2'], x['volumen'], x['toneladas'], x['de_es'], x['a_es']] for x in G['rutas'][k]]
    ar = defaultdict(list)
    for x in W['armas']: ar[x[2]].append([x[0], x[1], x[3]])
    O['armas'] = {y: [f for f in sorted(x, key=lambda f: -f[2]) if f[2] >= 5] for y, x in ar.items()}
    O['armas_total'] = {y: round(sum(f[2] for f in x)) for y, x in ar.items()}
    O['armas_eeuu'] = {y: round(sum(f[2] for f in x if f[0] == 'USA') / sum(f[2] for f in x) * 100, 1) for y, x in ar.items()}
    O['top100'] = W['industria_total']; O['crim'] = [c['paises'] for c in G['criminal'] if c['paises']]; O['crim_tot'] = G['criminal_totales']

    # ---- guerra: muertes por celda de 0,5° (cinco o más)
    O['celdas'], O['conf'] = {}, {y: x[:4] for y, x in W['conflictos'].items()}
    for y, c in W['celdas'].items():
        d = defaultdict(int)
        for la, lo, t, n in c: d[(la, lo)] += n
        O['celdas'][y] = [[a, o, n] for (a, o), n in d.items() if n >= 5]
    O['muertes'] = {y: sum(x.values()) for y, x in W['muertes_tipo'].items()}

    # ---- lucha de clases: episodios y fotografías
    eps = [e for e in A['episodios'] if e['lat'] is not None]
    O['epis'] = [[e['lat'], e['lng'], round(e['a'] + (e['m'] - 1) / 12, 3), e['fin'], e['pico'], e['muertos'],
                  0 if not e['clase'] else 2 if e['cont'] == 'subsistencia' else 1, int(e['hg']), (e['n_es'] or e['n_en']) if e['clase'] else '', e['iso'], e['ciudad'],
                  e['n_en'] if e['clase'] else '', clave_episodio(e)] for e in eps]
    O['epis_res'] = A['resumen']; O['fotos'] = []
    with open(os.path.join(CACHE, 'fotos.json'), encoding='utf-8') as fh: fotos = json.load(fh)
    for f in fotos:
        n = [i for i, e in enumerate(eps) if e['clase'] and clave_episodio(e) == f['episodio']]
        if len(n) != 1: print('Fotografía sin episodio:', f['k'], f['episodio']); continue
        e = eps[n[0]]; O['fotos'].append(dict(k=f['k'], lat=e['lat'], lng=e['lng'], ini=O['epis'][n[0]][2], autor=f['autor'], lic=f['lic'], lu=f['lu'], url=f['url'], ep=n[0]))

    # ---- hambre y pobreza
    O['hambre'] = {}
    for k, h in gr['hambre'].items():
        if k not in iid: continue
        col = lambda j: [(h.get(str(y)) or [None] * 8)[j] for y in range(2005, 2025)]
        O['hambre'][k] = [col(1), col(0)]
    O['hambre_mundo'] = {x['anio']: x['subalimentados_mill'] for x in gr['serie']}
    O['pob'] = {}
    for k, d in v['paises'].items():
        if k not in iid: continue
        ys = sorted(int(y) for y in d)
        col = lambda j: [round(float(np.interp(y, ys, [d[str(q)][j] or 0 for q in ys])), 2) for y in range(2000, 2025)]
        O['pob'][k] = [col(3), col(2)]
    O['pob_m'] = {x['anio']: [x['n300'], x['n830'], x['p830']] for x in v['serie']}; O['sinhogar'] = v['resumen']['sin_hogar_ocde']

    # ---- mujeres, salud mental, imperialismo, reacción, billonarios
    g3 = lambda x, c: x.get(c) or [0, None, None]
    O['muj'] = {k: [g3(x, 'cuidados')[1], g3(x, 'cuidados')[2], g3(x, 'homicidio_m')[2], g3(x, 'homicidio_m')[1]] for k, x in m['paises'].items()}
    O['muj_res'] = {k: m['resumen'][k] for k in ('cuidados_horas_dia_mm', 'cuidados_parte_mujeres')}
    O['sui'] = {k: [(x.get(str(y)) or [None])[0] for y in range(2000, 2022)] for k, x in s['paises'].items()}
    O['sui_m'] = [x['total'] for x in s['serie']]; O['jorn_mill'] = s['resumen']['jornadas_mill']
    O['bases'] = im['bases']; O['imp'] = {k: [g3(x, 'renta')[2], g3(x, 'deuda')[2]] for k, x in im['paises'].items()}
    O['imp_res'] = {k: im['resumen'][k] for k in ('renta_primaria_neta_mmusd', 'renta_primaria_mm_h', 'servicio_deuda_mmusd', 'servicio_deuda_mm_h')}
    O['redes'] = r['arcos']; O['muros'] = [x[:4] for x in r['muros']]; O['posic'] = {k: x['posicion'] for k, x in r['paises'].items() if x.get('posicion')}
    O['reac_res'] = {k: r['resumen'][k] for k in ('encabeza', 'gobierno', 'n_paises_red', 'n_partidos')}
    O['billonarios'] = [rq['resumen']['billonarios'], rq['resumen']['anio']]
    with open(os.path.join(dat, 'globo_escenas.json'), 'w', encoding='utf-8') as fh:
        json.dump(O, fh, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    print('Escenas del globo:', cuenta, f"{len(O['epis'])} episodios, {len(O['fotos'])} fotografías")
    return O


if __name__ == '__main__':
    construir()
