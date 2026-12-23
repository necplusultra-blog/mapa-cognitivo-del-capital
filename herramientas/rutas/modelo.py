"""Rutas marítimas del comercio mundial: por dónde navega lo que se intercambia y cómo cambia el paso por los estrechos.

Dos clases de datos, que el sitio distingue:
  · OBSERVADO: barcos por día que pasan por 28 estrechos y canales desde enero de 2019 (FMI PortWatch, señales AIS de los
    barcos; tabla mensual publicada en github.com/datasets/shipping-chokepoints).
  · CALCULADO: las rutas. El comercio de bienes de 2024 entre economías (ICIO de la OCDE, edición 2026, y los flujos de
    alimentos de la FAO) se reparte entre 220 puertos y navega por la red de rutas marítimas (Oak Ridge/Eurostat) por el
    camino más corto; la cantidad de barcos se ajusta a lo observado en los estrechos en 2023, por mínimos cuadrados.
    Desde 2024, la parte del tráfico de Suez que dejó de pasar por el canal rodea África, y el de Ormuz sigue el paso
    observado mes a mes.
No mide el cabotaje (barcos entre puertos de un mismo país) ni el transporte por tierra; el reparto entre los puertos de
un país es una aproximación (miles de TEU de 2024 para los contenedores; pesos del proyecto para petróleo y graneles).

Salidas: site/data/globo_rutas.json (series de los estrechos, puertos y resumen), site/data/globo_rutas.bin (rutas de los
barcos) y resultados/rutas_estrechos.csv. La estela del tráfico (site/globo/mar*.webp) la dibuja herramientas/rutas/estela.py.
"""
import json, os
from collections import defaultdict

import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = os.path.join(RAIZ, 'datos_cache', 'rutas'); ICIO = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio')
ANIO, BASE = 2024, 2023          # comercio y año del ajuste con los estrechos
SUEZ = np.array([.75, .45, .85])  # parte de cada grupo que en 2023 usaba el canal entre los viajes a los que les acorta el camino
GRUPOS = ('petroleo', 'granel', 'contenedor')
SERVICIOS = {'E', 'F', 'H49', 'H50', 'H51', 'H52', 'H53', 'I', 'J58T60', 'J61', 'J62_63', 'M', 'N', 'P', 'Q', 'R', 'S'}
# dólares por tonelada, sólo para pasar de valor a carga; el ajuste con los estrechos corrige la escala de cada grupo
USD_T = {'petroleo_gas': 550, 'carbon': 120, 'otra_mineria': 150, 'refinado': 700, 'general': 3000}
USD_T_MINERAL = defaultdict(lambda: 1500, AUS=110, BRA=100, ZAF=250, F6_X=120, UKR=100, SWE=110, CAN=200, IND=110)
# comercio que va sobre todo por tierra o por ducto: fracción que navega entre economías del mismo bloque continental
EUR = set('AUT BEL BGR CHE CZE DEU DNK ESP EST FRA GRC HRV HUN ITA LTU LUX LVA NLD POL PRT ROU SVK SVN E_O UKR BLR'.split())


def por_mar(a, b, g):
    p = {a, b}
    if p <= EUR: return .12 if g == 'contenedor' else .35
    if p <= {'USA', 'CAN', 'MEX'}: return .15 if 'CAN' in p else .30 if g != 'petroleo' else .9
    if 'TUR' in p and p & EUR: return .5
    if 'RUS' in p and p & (EUR | {'KAZ', 'S4_X', 'BLR'}): return .5 if g == 'petroleo' else .3
    if p in ({'CHN', 'RUS'}, {'CHN', 'VNM'}, {'CHN', 'MMR'}): return .55
    if p in ({'CHN', 'HKG'}, {'CHN', 'KAZ'}, {'CHN', 'S4_X'}, {'CHN', 'LAO'}, {'THA', 'LAO'}, {'THA', 'MMR'}, {'VNM', 'LAO'}, {'KAZ', 'S4_X'}, {'KAZ', 'RUS'}, {'BLR', 'RUS'}, {'ZAF', 'ZMB'}, {'S2_X', 'CHN'}, {'VNM', 'KHM'}): return .08
    if p <= {'BRA', 'ARG', 'CHL', 'A7_X', 'PER', 'COL'}: return .5
    if p <= {'SGP', 'MYS'}: return .4
    if p <= {'ARE', 'SAU', 'S3_X', 'JOR'}: return .5
    if p <= {'ZAF', 'F6_X', 'COD', 'ZMB', 'KEN', 'CMR', 'CIV', 'SEN'}: return .5
    if 'F4_X' in p and p & {'ITA', 'ESP'} and g == 'petroleo': return .6
    return 1.


def comercio():
    """Millones de toneladas entre economías, por grupo de carga."""
    lee = lambda f: pd.read_csv(os.path.join(ICIO, f))
    b, m, r = lee('icio_bilateral.csv.gz'), lee('icio_bilateral_mineria.csv.gz'), lee('icio_ramas.csv.gz')
    b, m, r = b[b.anio == ANIO], m[m.anio == ANIO], r[r.anio == ANIO]
    tot = r.groupby('pais').exportaciones_musd.sum(); de = lambda f: (r[f].groupby('pais').exportaciones_musd.sum() / tot).fillna(0).to_dict()
    refi, serv = de(r.rama == 'C19'), de(r.rama.isin(SERVICIOS | {'B09'})); mina = de(r.rama.isin(['B05', 'B06', 'B07', 'B08'])); agr = de(r.rama == 'A01')
    T = {g: defaultdict(float) for g in GRUPOS}
    for x in m.itertuples():
        if x.grupo == 'petroleo_gas': T['petroleo'][x.de, x.a] += x.exportaciones_musd / USD_T['petroleo_gas']
        elif x.grupo in ('carbon', 'otra_mineria'): T['granel'][x.de, x.a] += x.exportaciones_musd / USD_T[x.grupo]
        elif x.grupo == 'minerales_metalicos': T['granel'][x.de, x.a] += x.exportaciones_musd / USD_T_MINERAL[x.de]
    for x in b.itertuples():
        if x.de == x.a: continue
        T['petroleo'][x.de, x.a] += x.exportaciones_musd * refi.get(x.de, 0) / USD_T['refinado']
        T['contenedor'][x.de, x.a] += x.exportaciones_musd * max(0, 1 - refi.get(x.de, 0) - serv.get(x.de, 0) - mina.get(x.de, 0) - agr.get(x.de, 0) * .5) / USD_T['general']
    g = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'fao', 'granero_flujos.csv')); g = g[g.anio == g.anio.max()]
    for x in g.itertuples(): T['granel'][x.de, x.a] += x.kcal_bill * 1e12 / 3.4e6 / 1e6     # 3,4 millones de kcal por tonelada
    return {k: {p: v * por_mar(*p, k) for p, v in d.items() if v > 0} for k, d in T.items()}


# ---------- la red y los caminos
class Red:
    def __init__(s):
        from scipy.sparse import coo_matrix
        z = np.load(os.path.join(CACHE, 'red_maritima.npz')); s.xy = z['xy'].astype(float); s.e = z['tramos']; pasos = [str(x) for x in z['pasos']]
        s.paso = np.array(pasos)[z['paso']]; s.km = np.maximum(z['km'].astype(float), .01); n = len(s.xy)
        ok = ~np.isin(s.paso, ['northwest', 'don-volga', 'bering']); sin = ok & ~np.isin(s.paso, ['suez', 'babalmandab'])
        M = lambda f: coo_matrix((np.r_[s.km[f], s.km[f]], (np.r_[s.e[f, 0], s.e[f, 1]], np.r_[s.e[f, 1], s.e[f, 0]])), (n, n)).tocsr()
        s.G = {'normal': M(ok), 'africa': M(sin)}; s.tr = {tuple(sorted(map(int, e))): p for e, p in zip(s.e, s.paso)}
        usados = np.unique(s.e[ok]); s.nod = usados
        r = np.radians(s.xy); s.v = np.c_[np.cos(r[:, 1]) * np.cos(r[:, 0]), np.cos(r[:, 1]) * np.sin(r[:, 0]), np.sin(r[:, 1])]

    def cerca(s, la, lo):
        a, o = np.radians(la), np.radians(lo); q = np.array([np.cos(a) * np.cos(o), np.cos(a) * np.sin(o), np.sin(a)])
        return int(s.nod[np.argmax(s.v[s.nod] @ q)])

    def arboles(s, puertos):
        from scipy.sparse.csgraph import dijkstra
        u = sorted(set(puertos)); s.fila = {p: i for i, p in enumerate(u)}
        s.arb = {k: dijkstra(G, directed=False, indices=u, return_predecessors=True) for k, G in s.G.items()}

    def camino(s, a, b, modo='normal'):
        d, p = s.arb[modo]; i = s.fila[a]
        if not np.isfinite(d[i, b]): return None
        c = [b]
        while c[-1] != a: c.append(int(p[i, c[-1]]))
        return c[::-1], float(d[i, b])


def modelo():
    """Barcos por día entre cada par de puertos, ajustados al paso observado por los estrechos en 2023."""
    from scipy.optimize import nnls
    T = comercio(); P = pd.read_csv(os.path.join(CACHE, 'puertos.csv')); R = Red(); P['nodo'] = [R.cerca(a, o) for a, o in zip(P.lat, P.lon)]
    peso = {'contenedor': P.miles_teu_2024 + 1, 'petroleo': P.peso_petroleo, 'granel': P.peso_granel}; ec = {k: g.index.values for k, g in P.groupby('economia')}
    R.arboles(P.nodo); D = R.arb['normal'][0]
    V = {}                                                        # (puerto, puerto) → Mt por grupo
    for j, g in enumerate(GRUPOS):
        w = peso[g].values.astype(float)
        for (a, b), t in T[g].items():
            if a not in ec or b not in ec or t <= 0: continue
            ia, ib = ec[a], ec[b]; d = D[[R.fila[n] for n in P.nodo[ia]]][:, P.nodo[ib].values]                       # dentro de cada país pesa también la cercanía a la otra costa
            q = w[ia][:, None] * w[ib][None, :] * np.exp(-(d - d.min()) / (2500. if g != 'contenedor' else 4000.))
            if not np.isfinite(q).all() or q.sum() <= 0: continue
            q = q / q.sum() * t
            for x, y in zip(*np.nonzero(q > 1e-5)): V.setdefault((int(P.nodo[ia[x]]), int(P.nodo[ib[y]])), np.zeros(3))[j] += q[x, y]
    S = pd.read_csv(os.path.join(CACHE, 'estrechos.csv')); M = pd.read_csv(os.path.join(CACHE, 'estrechos_mensual.csv')); obs = M[M.month.str.startswith(str(BASE))].groupby('chokepoint_id').mean(numeric_only=True)
    r = np.radians(S[['lon', 'lat']].values); vs = np.c_[np.cos(r[:, 1]) * np.cos(r[:, 0]), np.cos(r[:, 1]) * np.sin(r[:, 0]), np.sin(r[:, 1])]
    rutas, tam = [], []                                           # cada ruta: puertos, camino, km, Mt por grupo, pasos y estrechos que cruza
    ancho = np.cos(np.radians([.6 if k in (1, 2, 3, 4, 6, 8, 9, 10, 28) else 1.6 for k in S.chokepoint_id]))
    for (a, b), v in V.items():
        if a == b: continue
        c = R.camino(a, b); pa = {R.tr.get(tuple(sorted(e))) for e in zip(c[0], c[0][1:])}
        op = [(c, v)]
        af = R.camino(a, b, 'africa') if 'suez' in pa else None   # None: puertos del mar Rojo, sin otra salida
        if af: op = [(c, v * SUEZ), (af, v * (1 - SUEZ))]      # ya antes de 2024 parte de los graneles rodeaba África
        for i, (q, u) in enumerate(op):
            rutas.append([a, b, q[0], q[1], u, i == 0 and af is not None, 'ormuz' in pa, 'panama' in pa]); tam.append((densa(R.v[q[0]]) @ vs.T).max(0) > ancho)
    C = np.array(tam); Q = np.array([r[4] for r in rutas]); L = np.array([r[3] for r in rutas])
    tq, cg = obs.tankers_per_day.reindex(S.chokepoint_id).values, obs.cargo_ships_per_day.reindex(S.chokepoint_id).values
    k = [i for i, n in enumerate(S.chokepoint_id) if n not in (17, 26, 28, 13)]; w = lambda y: 1 / np.sqrt(y[k] + 5)          # sin los pasos de cabotaje: Bohai, Bering, Kerch y Tsugaru
    mejor = None
    for be in np.arange(0, 1.01, .1):                             # en las rutas largas navegan barcos mayores: menos barcos por tonelada
        X = Q * (np.maximum(L, 300) / 8000)[:, None] ** -be; A = C.T.astype(float) @ X
        (ft, e1), (fc, e2) = nnls(A[k][:, :1] * w(tq)[:, None], tq[k] * w(tq)), nnls(A[k][:, 1:] * w(cg)[:, None], cg[k] * w(cg))
        if mejor is None or e1 ** 2 + e2 ** 2 < mejor[0]: mejor = (e1 ** 2 + e2 ** 2, be, ft, fc, X, A)
    _, be, ft, fc, X, A = mejor; f = np.r_[ft, fc]; print('exponente de tamaño', round(be, 1), 'error', round(mejor[0], 1))
    for r, x in zip(rutas, X): r[4] = x * f                        # de aquí en adelante, barcos por día
    S['calc_petroleros'], S['calc_carga'], S['obs_petroleros'], S['obs_carga'] = A[:, 0] * ft[0], A[:, 1:] @ fc, tq, cg
    return R, P, rutas, f, S, M


def densa(v, km=60.):
    """Puntos cada pocos kilómetros sobre los círculos máximos de una poligonal de vectores unitarios."""
    o = []
    for a, b in zip(v, v[1:]):
        w = np.arccos(np.clip(a @ b, -1, 1)); n = max(1, int(w * 6371 / km)); t = np.arange(n)[:, None] / n
        o.append((np.sin((1 - t) * w) * a + np.sin(t * w) * b) / np.sin(w) if w > 1e-6 else a[None])
    o.append(v[-1:]); return np.concatenate(o)


if __name__ == '__main__':
    R, P, rutas, f, S, M = modelo()
    print(S[['chokepoint', 'obs_petroleros', 'calc_petroleros', 'obs_carga', 'calc_carga']].round(1).to_string())
    B = np.array([r[4] for r in rutas]); km = np.array([r[3] for r in rutas]); print(len(rutas), 'pares; salidas por día', B.sum(0).round(), 'barcos navegando a 600 km/día', (B * km[:, None] / 600).sum(0).round())
    import pickle; pickle.dump((R.xy, R.v, rutas, S), open('/tmp/rutas/modelo.pkl', 'wb'))
