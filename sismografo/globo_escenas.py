"""Datos de las escenas del globo (pestaña Globo): site/data/globo_escenas.json y las nubes de puntos site/data/globo_*.bin.

No estima nada: reúne y ordena resultados ya publicados (globo.json, guerra_globo.json, antagonismo.json, granero.json,
vivienda.json, mujeres.json, salud_mental.json, imperialismo.json, reaccion.json y riqueza.json). Cada punto es una
cantidad fija y se reparte dentro del país según la población de sus ciudades y localidades, no por lugar del hecho:

  globo_luces.bin         1 punto = 100.000 obreros productivos
  globo_plustrabajo.bin   1 punto = 100 millones de horas de plustrabajo
  globo_hambre.bin        1 punto = 100.000 personas subalimentadas
  globo_pobreza.bin       1 punto = 200.000 personas con menos de 3 dólares diarios
  globo_mujeres.bin       1 punto = 100 mujeres asesinadas en un año

Formato de los .bin: enteros de 16 bits, cuatro por punto (latitud × 100, longitud × 100, índice del país, orden en el
país). El orden permite encender o apagar puntos según el año. Los textos (escenas, nombres de los episodios y pies de
foto) no están aquí, sino en contenido/globo.yml y contenido/en/globo.yml (grupo «escenas»), editables en Pages CMS.

datos_cache/globo_escenas/: paises.npz (mapa de 2048×1024 con el índice de cada país; lo hace herramientas/globo/geo.py) y
fotos.json (autoría, licencia y episodio de cada fotografía). Los cartogramas (site/globo/c_*.bin) los hace
herramientas/globo/carto.py; tardan varios minutos y sólo hay que rehacerlos cuando cambie la estimación central.
"""
import json, os
from collections import defaultdict

import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'globo_escenas')
GIRO = 2.39996   # ángulo áureo: reparte los puntos de una localidad en espiral


def clave_episodio(e):
    """Clave de un episodio en globo.yml: país, año y mes de inicio (p. ej. CHL-2019-10)."""
    return f"{e['iso']}-{e['a']}-{e['m']:02d}"


class _Reparto:
    """Reparte N puntos de un país entre sus localidades, en proporción al peso de cada una, sin salir de sus fronteras."""
    def __init__(self, indice, pais, centros):
        self.i, self.pais, self.centros = indice, pais, centros

    def _dentro(self, la, lo, k):
        return self.pais[min(1023, int((la + 90) / 180 * 1024)), int((lo + 180) / 360 * 2048) % 2048] == self.i[k]

    def puntos(self, k, n, lugares, radio, desfase=.6, giro=1.1):
        q = lugares or ([(*self.centros[k], 1)] if self.centros.get(k) else None)
        if not q: return []
        w = np.array([x[2] for x in q], float); w = w / w.sum() if w.sum() > 0 else np.ones(len(q)) / len(q)
        puestos, vueltas, out = np.zeros(len(q)), np.zeros(len(q)), []
        for j in range(n):
            c = int(np.argmax(w * (j + 1) - puestos)); puestos[c] += 1; la, lo = q[c][:2]
            for _ in range(40):
                z = vueltas[c] + desfase; vueltas[c] += 1
                r, th = radio * np.sqrt(z), z * GIRO + giro
                a2 = la + r * np.sin(th); o2 = lo + r * np.cos(th) / max(.2, np.cos(np.radians(la)))
                if (desfase == 0 and z == 0) or self._dentro(a2, o2, k): break
            out += [round(a2 * 100), round(o2 * 100), self.i[k], j]
        return out


def construir(dir_site=None):
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    dat = os.path.join(dir_site, 'data')

    def J(f):
        with open(os.path.join(dat, f + '.json'), encoding='utf-8') as fh: return json.load(fh)

    def guardar(nombre, lista):
        np.array(lista, '<i2').tofile(os.path.join(dat, f'globo_{nombre}.bin')); return len(lista) // 4
    G, W, A, gr, v, m, s, im, r, rq = (J(f) for f in ('globo', 'guerra_globo', 'antagonismo', 'granero', 'vivienda', 'mujeres', 'salud_mental', 'imperialismo', 'reaccion', 'riqueza'))
    z = np.load(os.path.join(CACHE, 'paises.npz')); ids = [str(x) for x in z['ids']]; iid = {k: i + 1 for i, k in enumerate(ids)}
    rep = _Reparto(iid, z['mapa'], {k: p['centro'] for k, p in G['paises'].items()})
    ult = lambda x: next((y for y in reversed(x or []) if y is not None), None)
    lug = defaultdict(list)
    for la, lo, c, a, b in G['puntos']: lug[c].append((la, lo, a, b))
    pob = {k: [(la, lo, a + b) for la, lo, a, b in q] for k, q in lug.items()}
    paises = {k: p for k, p in G['paises'].items() if k in iid}
    cuenta = {}

    # ---- países, obreros y plustrabajo
    O = {'anios': G['anios'], 'mundo': G['mundo'], 'paises': {k: dict(
        i=iid[k], n=p['es'], ne=p['en'], c=p['centro'], o=p['obreros'], pl=p['plus'], e=p['e'], pob=p['pob'], h=p['horas'], r=ult(p.get('renta')),
        mi=p.get('minerales'), pn=[None if x is None else round(x, 2) for x in p['plus_neto']]) for k, p in paises.items()}}
    luces, plus = [], []
    for k, p in paises.items():
        ag = p['agr'][-1] if isinstance(p['agr'], list) else p['agr']; ag = ag or 0; ag = ag / 100 if ag > 1 else ag
        q = [(la, lo, a * (1 - ag) + b * ag) for la, lo, a, b in lug.get(k, [])]
        luces += rep.puntos(k, max(1, int(round(max(x or 0 for x in p['obreros']) * 10))), q, .13, 0, 0)
        plus += rep.puntos(k, int(round(max(x or 0 for x in p['plus']) * 10)), pob.get(k), .15 * .45 / .6)
    cuenta['luces'], cuenta['plustrabajo'] = guardar('luces', luces), guardar('plustrabajo', plus)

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
    L = []; O['hambre'] = {}
    for k, h in gr['hambre'].items():
        if k not in iid: continue
        col = lambda j: [(h.get(str(y)) or [None] * 8)[j] for y in range(2005, 2025)]
        O['hambre'][k] = [col(1), col(0)]; n = int(round(max([x for x in col(1) if x] or [0]) * 10))
        if n and pob.get(k): L += rep.puntos(k, n, pob[k], .15)
    cuenta['hambre'] = guardar('hambre', L); O['hambre_mundo'] = {x['anio']: x['subalimentados_mill'] for x in gr['serie']}
    L = []; O['pob'] = {}
    for k, d in v['paises'].items():
        if k not in iid: continue
        ys = sorted(int(y) for y in d)
        col = lambda j: [round(float(np.interp(y, ys, [d[str(q)][j] or 0 for q in ys])), 2) for y in range(2000, 2025)]
        O['pob'][k] = [col(3), col(2)]; L += rep.puntos(k, int(round(max(col(3)) * 5)), pob.get(k), .15)
    cuenta['pobreza'] = guardar('pobreza', L)
    O['pob_m'] = {x['anio']: [x['n300'], x['n830'], x['p830']] for x in v['serie']}; O['sinhogar'] = v['resumen']['sin_hogar_ocde']

    # ---- mujeres, salud mental, imperialismo, reacción, billonarios
    L = []
    for k, x in m['paises'].items():
        h = x.get('homicidio_m')
        if h and h[2] and k in iid: L += rep.puntos(k, int(round(h[2] / 100)), pob.get(k), .15)
    cuenta['mujeres'] = guardar('mujeres', L)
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
