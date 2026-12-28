"""Pruebas de resistencia (25 dic. 2026): qué parte de lo que el mapa afirma resiste cuando se cambia un supuesto o se compara con el azar.

No produce resultados nuevos sobre el capital: mide la fuerza de los que ya están publicados. Lee resultados/ y la Penn World Table y escribe
site/data/contrastes.json y resultados/contrastes_*.csv.

1. Quiebres. El detector (quiebres.py) elige el número de tramos con un criterio que supone errores independientes. Las tasas de ganancia son
   persistentes: cada año se parece al anterior. Aquí se aplica el mismo detector a series simuladas con esa persistencia y sin ningún quiebre, y se
   prueba, serie por serie, si los tramos mejoran el ajuste más de lo que lo mejorarían en una serie así.
2. Independencia. Los 288 cálculos salen de las mismas cuentas: se mide a cuántas series independientes equivalen.
3. Nivel y ventana. En cuántos cálculos la tasa recupera su valor de 1948, y qué pasa con la caída de 2004–2016 si se mueven sus años.
4. Jornada. Trabajo necesario en 40 horas con cada criterio de trabajo productivo.
5. Tasa mundial. En qué países cae, según cuánto acumulan, y qué parte se debe a China.
6. Masa neta. De qué mediciones viene el crecimiento posterior a 2018.
7. Kurz. Cuántos obreros son productivos con su propio criterio, el del ciclo del capital (herramientas/ciclo_kurz.py).
8. Otra medición. El panel de Rotta y Kumar (2024), hecho por otras personas con la misma base (WIOD), país por país.
9. Hipótesis. Las tres series que la Conclusión de la Lectura propone vigilar: hechos que hablarían en contra del capitalismo limítrofe.
10. Explotación mundial. Qué parte del máximo de 2007 viene de los datos de China, que WIOD sólo mide en 2002, 2007 y 2012, y qué parte de la baja
    posterior viene de los salarios y cuál del desgaste del capital fijo.
11. Tamaño de la caída mundial. La tasa bruta, la neta y la interna de retorno; países con la participación del trabajo constante; y EE.UU. frente al mundo.
"""
import collections, json, os
import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG = [('h=6, BIC', 6, 'bic'), ('h=8, BIC (base)', 8, 'bic'), ('h=10, BIC', 10, 'bic'), ('h=8, LWZ', 8, 'lwz')]
LECTURAS = [('Duménil y Lévy', 'C|nfc|nos|cc|neta|ppi-incl|noinv|noutil'), ('Kliman', 'C|corp|nos|hc|neta|ppi-incl|noinv|noutil'),
            ('Shaikh y Tonak', 'B|b|cc|neta|ppi-incl|K-todo|noutil'), ('Roberts y Carchedi', 'B|b|cc|neta|ppi-incl|K-todo|noutil|den-KV'),
            ('Moseley', 'B|c|cc|neta|ppi-incl|K-todo|noutil'), ('Todo productivo', 'B|a|cc|neta|ppi-incl|K-todo|noutil')]
VARIANTE = 'educación y salud públicas fuera'


def _tramos(Y, h, mmax=5, posiciones=False):
    """El detector de quiebres.py para muchas series a la vez (filas de Y). Devuelve la suma de cuadrados con 0…mmax quiebres y, si se pide, dónde."""
    R, n = Y.shape; C = np.full((n, n + 1, R), np.inf)
    for i in range(n - h + 1):
        z = Y[:, i:]; x = np.arange(z.shape[1]); k = x + 1.0
        sx, sxx = np.cumsum(x), np.cumsum(x * x); sy, sxy, syy = np.cumsum(z, 1), np.cumsum(z * x, 1), np.cumsum(z * z, 1)
        with np.errstate(divide='ignore', invalid='ignore'):
            q = (syy - sy ** 2 / k) - (sxy - sx * sy / k) ** 2 / (sxx - sx ** 2 / k)
        C[i, i + h:] = np.maximum(q[:, h - 1:].T, 1e-300)
    D = np.full((mmax + 1, n + 1, R), np.inf); A = np.zeros((mmax + 1, n + 1, R), int); D[0] = C[0]
    for m in range(1, mmax + 1):
        for j in range((m + 1) * h, n + 1):
            i = np.arange(m * h, j - h + 1); c = D[m - 1, i] + C[i, j]; a = c.argmin(0)
            D[m, j] = np.take_along_axis(c, a[None], 0)[0]; A[m, j] = i[a]
    S = D[:, n].T
    if not posiciones: return S
    return S, A


def _numero(S, n, crit):
    k = 3 * np.arange(S.shape[1]) + 2; pen = k * np.log(n) if crit == 'bic' else .299 * k * np.log(n) ** 2.1
    return (n * np.log(S / n) + pen).argmin(1)


def _cortes(A, m, r, n):
    j, b = n, []
    for x in range(m, 0, -1): j = A[x, j, r]; b.append(int(j))
    return b


def _ar(rho, n, R, rng, e=None):
    """R series de n años con autocorrelación rho (escalar o por serie), sin tendencia ni quiebres."""
    rho = np.broadcast_to(np.asarray(rho, float), (R,)); q = 150; e = rng.normal(size=(R, n + q)) if e is None else e
    y = np.zeros((R, n + q))
    for t in range(1, n + q): y[:, t] = rho * y[:, t - 1] + e[:, t]
    return y[:, q:]


def _rho(Y):
    """Autocorrelación de cada fila una vez quitada su tendencia lineal."""
    t = np.arange(Y.shape[1]) - (Y.shape[1] - 1) / 2; E = Y - Y.mean(1, keepdims=True); E = E - np.outer(E @ t / (t @ t), t)
    return (E[:, 1:] * E[:, :-1]).sum(1) / (E[:, :-1] ** 2).sum(1)


def _corregir(r, n, rng):
    """En series cortas la autocorrelación se subestima: busca la que, estimada igual, daría en la mediana el valor observado."""
    g = np.r_[np.arange(0, .9, .05), np.arange(.9, .995, .01)]
    m = np.maximum.accumulate([np.median(_rho(_ar(a, n, 1500, rng))) for a in g])
    return float(np.interp(r, m, g))


def _probabilidad(y, rho, h, rng, R=2000):
    """Probabilidad de que una serie sin quiebres, con esa persistencia, mejore tanto con tramos (el mejor número de tramos de 1 a 5, corregido por elegirlo)."""
    F = lambda S: np.log(S[:, :1] / S[:, 1:])
    s = F(_tramos(_ar(rho, len(y), R, rng), h)); o = F(_tramos(np.asarray(y, float)[None], h))[0]
    p_o = ((s >= o).mean(0)).min(); orden = s.argsort(0)[::-1].argsort(0) / R      # p de cada réplica frente a las demás
    return float((orden.min(1) <= p_o).mean())


def quiebres(R, P):
    rng = np.random.default_rng(1857); X = R[P] / R[P].mean(); n = len(X); Y = X.values.T
    a = np.array([np.polyfit(y[:-1], y[1:], 1) for y in Y]); rho = np.minimum(a[:, 0], .995); E = Y[:, 1:] - (a[:, :1] * Y[:, :-1] + a[:, 1:])
    filas = []
    for nombre, h, crit in CONFIG:
        obs = _numero(_tramos(Y, h), n, crit); s = _numero(_tramos(_ar(np.tile(rho, 7), n, 7 * len(P), rng), h), n, crit)
        filas.append(dict(configuracion=nombre, observados=round(float(obs.mean()), 2), sin_quiebres=round(float(s.mean()), 2), sin_quiebres_alguno_pct=round(100 * float((s > 0).mean()))))
    # coincidencia de fechas: 288 series a la vez, con los choques comunes de los datos y sin quiebres
    S, A = _tramos(Y, 8, posiciones=True); m = _numero(S, n, 'bic'); c = collections.Counter(int(X.index[j]) for r in range(len(P)) for j in _cortes(A, m[r], r, n))
    anio, tope = c.most_common(1)[0]; t = []
    for _ in range(200):
        i = rng.integers(0, E.shape[1], n + 150); S, A = _tramos(_ar(rho, n, len(P), rng, E[:, i]), 8, posiciones=True); m = _numero(S, n, 'bic')
        t.append(collections.Counter(j for r in range(len(P)) for j in _cortes(A, m[r], r, n)).most_common(1)[0][1])
    series = [('Mediana de los 288 cálculos', (X * 100).median(axis=1))] + [(k, R[c].dropna()) for k, c in LECTURAS]; prueba = []
    for k, y in series:
        r = float(_rho(y.values[None])[0]); rc = _corregir(r, len(y), rng)
        prueba.append(dict(medida=k, desde=int(y.index[0]), persistencia=round(r, 2), persistencia_corregida=round(rc, 2),
                           probabilidad=round(_probabilidad(y.values, rc, 8, rng), 2), probabilidad_sin_corregir=round(_probabilidad(y.values, r, 8, rng), 2)))
    return dict(control=filas, persistencia_mediana=round(float(np.median(rho)), 2), anio=anio, n_anio=tope, n_anio_azar=int(np.median(t)), azar_igual_o_mas_pct=round(100 * float((np.array(t) >= tope).mean())), prueba=prueba)


def dependencia(R, P):
    ev = np.linalg.eigvalsh(R[P].corr().values)[::-1]; f = ev / ev.sum()
    return dict(tres_pct=round(100 * float(f[:3].sum())), equivalen=round(float(ev.sum() ** 2 / (ev ** 2).sum()), 1))


def nivel(R, M, P):
    fin = int(R.index.max()); a, b = R.index.min(), fin; F = M.loc[P, 'familia']; sube = R.loc[b, P] >= R.loc[a, P]
    amplio = ~F.str.startswith('corporativa'); B = [c for c in R if c.startswith(('B|b|', 'B|c|'))]
    v = [dict(desde=x, hasta=y, bajan=int((R.loc[y, B] < R.loc[x, B]).sum()), de=len(B)) for x in range(2000, 2008) for y in (2014, 2015, 2016, 2019, fin)]
    return dict(desde=int(a), hasta=fin, recuperan=int(sube.sum()), de=len(P), amplio_recuperan=int(sube[amplio].sum()), amplio_de=int(amplio.sum()), corp_recuperan=int(sube[~amplio].sum()), corp_de=int((~amplio).sum()), ventanas=v)


def jornada(out):
    L = lambda f: pd.read_csv(os.path.join(out, f), index_col=0)
    b, c, w = L('eeuu_masa_plusvalor_b.csv'), L('eeuu_masa_plusvalor_c.csv'), L('eeuu_salarios.csv')
    e = pd.DataFrame({'todo': (b.S - (w.COMP_empresarial - b.V)) / w.COMP_empresarial, 'ramas': b.e, 'intra': c.e})
    try: e['ocupaciones'] = L('bloque_b_eeuu.csv').e_b2_tope
    except (OSError, AttributeError): pass
    h = 40 / (1 + e); h.index.name = 'anio'
    return e, h


def tasa_mundial(desde=2007):
    f = os.path.join(RAIZ, 'datos_brutos', 'pwt', 'pwt110.dta'); f = f if os.path.exists(f) else os.path.join(RAIZ, 'datos_cache', 'pwt110.dta')
    d = pd.read_stata(f); d['neta'] = ((1 - d.labsh) * d.cgdpo - d.delta * d.cn) / d.cn; d['bruta'] = (1 - d.labsh) * d.cgdpo / d.cn
    T = lambda v: d.pivot_table(index='year', columns='countrycode', values=v); r, K, k, br, ls = T('neta'), T('cn'), T('rnna'), T('bruta'), T('labsh')
    fin = int(r.dropna(how='all').index.max()); ok = r.notna() & K.notna(); B = [c for c in r if ok.loc[1960:fin, c].all()]
    w = K[B].div(K[B].sum(axis=1), axis=0); Rm = (w * r[B]).sum(axis=1); D = float(Rm[fin] - Rm[desde])
    ap = (w.loc[desde] + w.loc[fin]) / 2 * (r.loc[fin, B] - r.loc[desde, B]) + ((r.loc[fin, B] + r.loc[desde, B]) / 2 - (Rm[fin] + Rm[desde]) / 2) * (w.loc[fin] - w.loc[desde])
    t = pd.DataFrame({'pais': B, 'crecimiento_capital_pct_anual': (100 * np.log(k.loc[fin, B] / k.loc[desde, B]) / (fin - desde)).values, 'tasa_neta_inicio_pct': 100 * r.loc[desde, B].values,
                      'tasa_neta_fin_pct': 100 * r.loc[fin, B].values, 'aporte_a_la_caida_pct': (100 * ap / D).values}).sort_values('crecimiento_capital_pct_anual').reset_index(drop=True)
    t['cambio_pp'] = t.tasa_neta_fin_pct - t.tasa_neta_inicio_pct; n = len(t) // 3; g = [t.iloc[:n], t.iloc[n:len(t) - n], t.iloc[len(t) - n:]]
    # por hora trabajada: producto y capital a precios constantes; parte de la ganancia en el producto
    d['h'] = d.emp * d.avh; d['yh'] = d.rgdpna / d.h; d['kh'] = d.rnna / d.h; yh, kh = T('yh'), T('kh')
    var = lambda X, x: round(float(100 * (X.loc[fin].reindex(x.pais) / X.loc[desde].reindex(x.pais) - 1).median()))
    reparto = lambda x: f1(100 * (ls.loc[desde].reindex(x.pais) - ls.loc[fin].reindex(x.pais)).median())
    sin = [c for c in B if c != 'CHN']; ws = K[sin].div(K[sin].sum(axis=1), axis=0); Rs = (ws * r[sin]).sum(axis=1); f1 = lambda x: round(float(x), 1)
    return t.round(2), dict(desde=desde, hasta=fin, paises=len(B), caen=int((t.cambio_pp < 0).sum()), inicio=f1(100 * Rm[desde]), fin=f1(100 * Rm[fin]), sin_china_inicio=f1(100 * Rs[desde]), sin_china_fin=f1(100 * Rs[fin]),
                            china_pct=round(float(t.loc[t.pais == 'CHN', 'aporte_a_la_caida_pct'].iloc[0])), tercios=[dict(paises=len(x), caen=int((x.cambio_pp < 0).sum()), mediana=f1(x.cambio_pp.median()), producto_hora=var(yh, x), capital_hora=var(kh, x), ganancia_pp=reparto(x)) for x in g],
                            china=dict(bruta_2000=f1(100 * br.loc[2000, 'CHN']), bruta=f1(100 * br.loc[fin, 'CHN']), neta_2000=f1(100 * r.loc[2000, 'CHN']), neta=f1(100 * r.loc[fin, 'CHN']), trabajo_2007=f1(100 * ls.loc[2007, 'CHN']), trabajo=f1(100 * ls.loc[fin, 'CHN'])))


def masa_neta(out, desde=2018):
    m = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); m = m[m.variante == VARIANTE]; fin = int(m.anio.max())
    m['grupo'] = m.panel.fillna('wiod'); G = m.pivot_table(index='anio', columns='grupo', values='plustrabajo_neto_mill_h', aggfunc='sum') / 1000; d = G.loc[fin] - G.loc[desde]; u = m[m.anio == fin]
    rama = float(u.loc[u.fuente_e == 'OCDE por rama', 'plustrabajo_mill_h'].sum() / u.plustrabajo_mill_h.sum() * 100)
    return dict(desde=desde, hasta=fin, aumento=round(float(d.sum())), wiod_pct=round(float(d['wiod'] / G.loc[desde, 'wiod'] * 100), 1), resto_parte_pct=round(float(100 * (d.sum() - d['wiod']) / d.sum())), resto_paises=int(u[u.grupo != 'wiod'].pais.nunique()), wiod_paises=int(u[u.grupo == 'wiod'].pais.nunique()), e_por_rama_pct=round(rama, 1))


def ponderada(out):
    """Masa con cada hora pesada por el valor nuevo monetario de su país (transformacion.py), sólo desde que el número de economías es constante."""
    t = pd.read_csv(os.path.join(out, 'transformacion_masa_ponderada.csv')).set_index('anio'); n = t.paises.iloc[-1]; t = t[t.paises == n]
    return dict(desde=int(t.index[0]), hasta=int(t.index[-1]), paises=int(n), horas_pct=round(100 * (t.plustrabajo_mmh.iloc[-1] / t.plustrabajo_mmh.iloc[0] - 1)), ponderada_pct=round(100 * (t.plustrabajo_ponderado_mmh.iloc[-1] / t.plustrabajo_ponderado_mmh.iloc[0] - 1)),
                peso_china=round(float(t.peso_china.iloc[-1]), 2), peso_india=round(float(t.peso_india.iloc[-1]), 2), peso_eeuu=round(float(t.peso_eeuu.iloc[-1]), 1))


def _contraste(f): return pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'contraste', f))


def kurz():
    t = _contraste('ciclo_kurz.csv').set_index('anio'); p = _contraste('ciclo_kurz_paises.csv').pivot(index='pais', columns='anio'); a, b = int(t.index[0]), int(t.index[-1])
    x = lambda c: [round(float(t.loc[y, c])) for y in (a, b)]; r = lambda c: round(100 * (t.loc[b, c] / t.loc[a, c] - 1)); k = p['obreros_ciclo_mill']; m = p['obreros_marx_mill']; G7 = ['USA', 'JPN', 'DEU', 'GBR', 'FRA', 'ITA', 'CAN']
    return dict(desde=a, hasta=b, paises=len(p), marx=x('obreros_marx_mill'), ciclo=x('obreros_ciclo_mill'), marx_pct=r('obreros_marx_mill'), ciclo_pct=r('obreros_ciclo_mill'), segunda_pct=r('obreros_ciclo_segunda_vuelta_mill'), parte=[round(100 * float(t.obreros_ciclo_mill[y] / t.obreros_marx_mill[y])) for y in (a, b)],
                caen=int((k[b] < k[a]).sum()), caen_marx=int((m[b] < m[a]).sum()), g7_pct=round(100 * float(k.loc[G7, b].sum() / k.loc[G7, a].sum() - 1)), eeuu_pct=round(100 * float(k.loc['USA', b] / k.loc['USA', a] - 1)), serie=[[int(y), round(float(v.obreros_marx_mill), 1), round(float(v.obreros_ciclo_mill), 1)] for y, v in t.iterrows()])


def rotta(out):
    w, p = _contraste('rotta_kumar_mundo.csv').set_index('anio'), _contraste('rotta_kumar_paises.csv'); q = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); q = q[(q.variante == VARIANTE) & q.panel.isna() & (q.anio <= 2014)]
    P = lambda d, c: d.pivot(index='pais', columns='anio', values=c); a, b, e, f = P(q, 'obreros_mill'), P(p, 'asalariados_productivos_mill'), P(q, 'e'), P(p, 'tasa_plusvalor'); i = a.index.intersection(b.index); a, b, e, f = a.loc[i], b.loc[i], e.loc[i], f.loc[i]
    m = pd.read_csv(os.path.join(out, 'mundo_horas_42_wiod.csv')); m = m[(m.variante == VARIANTE) & (m.china == 'con China')].set_index('anio').e_horas; L = lambda d: np.log(d[2014] / d[2000]); r2 = lambda x: round(float(x), 2)
    return dict(paises=len(i), obreros_pct=[round(100 * float(x[2014].sum() / x[2000].sum() - 1)) for x in (a, b)], corr_obreros=r2(L(a).corr(L(b))), rangos_e=r2(e[2014].rank().corr(f[2014].rank())), corr_e=r2(L(e).corr(L(f))), e_mapa=[r2(m[y]) for y in (2000, 2007, 2014)], e_rk=[r2(w.tasa_plusvalor[y]) for y in (2000, 2007, 2014)],
                g_rk=[round(100 * float(w.tasa_ganancia_capital_total[y]), 1) for y in (2000, 2007, 2014)])


def hipotesis(out, w):
    m = pd.read_csv(os.path.join(out, 'mundo_horas.csv')); m = m[(m.variante == VARIANTE) & (m.china == 'con China')].set_index('anio'); fin = int(m.index.max()); r2 = lambda x: round(float(x), 2)
    j = pd.read_csv(os.path.join(out, 'salud_mental_jornadas.csv')).pivot(index='anio', columns='iso3', values='pct_49mas'); u = int(j.index.max()) if j.loc[j.index.max()].notna().sum() > 20 else int(j.index.max()) - 1
    a, b = j.loc[2015:2017].mean(), j.loc[u - 3:u].mean(); ok = a.notna() & b.notna()
    d = dict(tasa_antes=w['inicio'], tasa=w['fin'], tasa_anio=w['hasta'], obreros_antes=round(float(m.obreros_mill[fin - 10])), obreros=round(float(m.obreros_mill[fin])), desde=fin - 10, hasta=fin, e_antes=r2(m.e_horas[fin - 10]), e=r2(m.e_horas[fin]),
             e_2007=r2(m.e_horas[2007]), largas_paises=int(ok.sum()), largas_bajan=int((b[ok] < a[ok]).sum()), largas_antes=round(float(a[ok].median()), 1), largas=round(float(b[ok].median()), 1), largas_tramo=[u - 3, u])
    v = pd.read_csv(os.path.join(out, 'nivel_de_vida.csv')); v = v[v.iso3 == 'WLD'].set_index('anio')
    for k, c in (('miseria', 'pobreza_300_mill'), ('hambre', 'subalimentacion_pct')): s = v[c].dropna(); d[k] = [round(float(s[2008]), 1), round(float(s.iloc[-1]), 1), int(s.index[-1])]
    try:   # ganancia de las corporaciones en proporción del plusvalor producido (BEA; hacen falta los datos brutos)
        from .eeuu import Datos
        g = Datos(os.path.join(RAIZ, 'datos_brutos')).s('N', 'W322RC'); S = pd.read_csv(os.path.join(out, 'eeuu_masa_plusvalor_b.csv'), index_col=0).S; x = 100 * g / S; y = int(S.index.max())
        d.update(apropia=[round(float(x[z])) for z in (1982, y - 10, y)], apropia_anios=[1982, y - 10, y], ganancia_pct=round(100 * float(g[y] / g[y - 10] - 1)), plusvalor_pct=round(100 * float(S[y] / S[y - 10] - 1)))
    except Exception as e: print('Contrastes: sin datos brutos del BEA, se conserva la parte apropiada anterior', repr(e)[:80])  # noqa: BLE001, E701
    return d


def explotacion(out):
    """La tasa de plusvalor mundial, con la serie de China corregida (el cálculo central desde el 26 de diciembre de 2026) y como sale de WIOD. En WIOD, la
    participación del trabajo de China es la de las tablas insumo-producto de 2002, 2007 y 2012, unidas por rectas; y entre 2004 y 2008 las cuentas chinas
    pasaron parte del ingreso de los trabajadores por cuenta propia al excedente (Bai y Qian, 2010). La corrección está en horas_mundo.corregir_china: conserva
    el nivel de 2014 y toma el movimiento anterior de la Penn World Table. Aquí se compara con el de la OIT."""
    p = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); p = p[p.variante == VARIANTE]
    P = lambda c: p.pivot(index='pais', columns='anio', values=c)
    H, e, n = P('horas_mill'), P('e'), P('e_neta'); d = (e - n) / (1 + e); ys = list(e.columns); fin = int(max(ys)); base = 2014
    def mundo(E, fuera=()):
        E = E.drop(list(fuera), errors='ignore'); h = H.loc[E.index]; s = E / (1 + E); q = (s * h).sum() / h[s.notna()].sum(); return q / (1 - q)
    def con(E, col):
        E = E.copy(); E.loc['CHN'] = p[p.pais == 'CHN'].set_index('anio')[col].reindex(ys).values; return E
    oit = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'ilo', 'LAP_2GDP_NOC_RT_A_CHN.csv')).groupby('time').obs_value.mean() / 100
    o = ((1 - oit) / oit).reindex(ys).bfill(); B = e.copy()
    for y in ys:
        if y < base: B.loc['CHN', y] = e.loc['CHN', base] * o[y] / o[base]
    e0, fijo = con(e, 'e_sin_corregir'), pd.DataFrame({y: d[2007] for y in ys})
    S = dict(central=mundo(e), sin_corregir=mundo(e0), china_oit=mundo(B), sin_china=mundo(e, ['CHN']), neta=mundo(n), neta_sin_corregir=mundo(con(n, 'e_neta_sin_corregir')), neta_desgaste_2007=mundo(e - fijo * (1 + e)))
    pd.DataFrame(S).round(4).to_csv(os.path.join(out, 'contrastes_explotacion_mundial.csv'), index_label='anio')
    a = [2000, 2007, base, fin]; g = lambda y: 100 * float((d[y] * H[y]).sum() / H[y][d[y].notna()].sum()); u = lambda T, y: round(float(T.loc['USA', y]), 2)
    ci = pd.read_csv(os.path.join(out, 'eeuu_masa_plusvalor_c.csv'), index_col=0).e; cb = pd.read_csv(os.path.join(out, 'eeuu_masa_plusvalor_b.csv'), index_col=0).e; f = int(ci.index.max())
    return dict(eeuu_intra=round(float(ci[f]), 2), desde_1982=[round(100 * float(x[f] / x[1982] - 1)) for x in (ci, cb)], anios=a, series={k: [round(float(v[y]), 2) for y in a] for k, v in S.items()},
                china=[round(float(e.loc['CHN', y]), 2) for y in a], china_sin_corregir=[round(float(e0.loc['CHN', y]), 2) for y in a],
                desgaste=[round(g(y), 1) for y in a], eeuu=[u(e, fin), u(n, fin)], mundo=[round(float(S['central'][fin]), 2), round(float(S['neta'][fin]), 2)])


def tamano(R, P):
    """La caída mundial desde 2007 con las tres medidas de la Penn World Table; cuántos países tienen constante la participación del trabajo, y en cuántos
    de los cálculos de EE.UU. sube la tasa mientras la mundial cae."""
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'labsh', 'cgdpo', 'cn', 'delta', 'irr']).astype({k: float for k in ('labsh', 'cgdpo', 'cn', 'delta', 'irr')})
    z = w[w.year >= 1960].dropna(subset=['labsh', 'cgdpo', 'cn', 'delta']); n = z.groupby('countrycode').year.nunique(); z = z[z.countrycode.isin(n[n == n.max()].index)]
    b = int(z.year.max()); a = 2007; f = {}
    for k, v in dict(neta=(1 - z.labsh) * z.cgdpo - z.delta * z.cn, bruta=(1 - z.labsh) * z.cgdpo, interna=z.irr * z.cn).items():
        x = v.groupby(z.year).sum() / z.cn[v.notna()].groupby(z.year).sum(); f[k] = [round(100 * float(x[a]), 1), round(100 * float(x[b]), 1), round(100 * float(x[b] / x[a] - 1))]
    L = z.pivot(index='year', columns='countrycode', values='labsh'); u = z[z.countrycode == 'USA'].set_index('year'); ru = (1 - u.labsh) * u.cgdpo / u.cn - u.delta
    q = R.loc[b, P] / R.loc[a, P] - 1
    return dict(desde=a, hasta=b, paises=int(L.shape[1]), medidas=f, constantes_1990=int((L.loc[1960:1990].nunique() == 1).sum()), eeuu_suben=int((q > 0).sum()), eeuu_de=len(P), eeuu_mediana=round(100 * float(q.median())), eeuu_pwt=[round(100 * float(ru[y]), 1) for y in (a, b)])


def reconstitucion(out):
    """Lectura, «El anacronismo del valor»: lo que se transforma y lo que se reconstituye en EE.UU. (desde 1972) y en el mundo (desde 2007)."""
    f, c, b = (pd.read_csv(os.path.join(out, x), index_col=0) for x in ('fuerzas_eeuu.csv', 'eeuu_masa_plusvalor_c.csv', 'eeuu_masa_plusvalor_b.csv'))
    m = pd.read_csv(os.path.join(out, 'mundo_horas.csv')); m = m[(m.variante == VARIANTE) & (m.china == 'con China')].set_index('anio')
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rgdpna', 'emp', 'rnna', 'labsh']).astype({k: float for k in ('rgdpna', 'emp', 'rnna', 'labsh')})
    def suma(cols):   # los mismos países al comienzo y al final
        x = w.dropna(subset=cols); y = int(x.year.max()); i = set(x[x.year == 2007].countrycode) & set(x[x.year == y].countrycode); return len(i), x[x.countrycode.isin(i)].groupby('year')[['rgdpna', 'emp', 'rnna']].sum().loc[2007:]
    u = w[w.countrycode == 'USA'].set_index('year'); (n1, p), (n2, k), (n3, q) = suma(['rgdpna', 'emp', 'labsh']), suma(['rnna', 'emp']), suma(['rgdpna']); F = []
    def fila(zona, momento, medida, unidad, s, desde, paises=''):
        s = s.dropna(); z = int(s.index.max()); F.append(dict(zona=zona, momento=momento, medida=medida, unidad=unidad, desde=desde, hasta=z, inicio=float(s[desde]), fin=float(s[z]), cambio_pct=100 * float(s[z] / s[desde] - 1), paises=paises))
    e, a = 'EE.UU.', 1972
    fila(e, 'transformación', 'producto real por hora', f'{a} = 100', f.valor_nuevo_real_hora_idx, a); fila(e, 'transformación', 'capital fijo por ocupado', 'dólares de 2021', u.rnna / u.emp, a)
    fila(e, 'reconstitución', 'jornada laboral semanal, tiempo completo', 'horas', f.jornada_tc_h, a); fila(e, 'reconstitución', 'obreros productivos', 'millones', c.obreros_productivos_mill, a)
    fila(e, 'reconstitución', 'masa de plustrabajo', 'millones de horas al año', c.horas_plustrabajo_mill, a); fila(e, 'riqueza material', 'masa de plusvalor en poder de compra', 'dólares de 2017', b.S_real_2017, a)
    e, a = 'Mundo', 2007
    fila(e, 'transformación', 'producto real por ocupado', 'dólares de 2021', p.rgdpna / p.emp, a, n1); fila(e, 'transformación', 'capital fijo por ocupado', 'dólares de 2021', k.rnna / k.emp, a, n2)
    fila(e, 'reconstitución', 'jornada laboral semanal media', 'horas', m.semana_horas, a); fila(e, 'reconstitución', 'obreros productivos', 'millones', m.obreros_mill, a)
    fila(e, 'reconstitución', 'masa de plustrabajo', 'miles de millones de horas al año', m.plustrabajo_mmh, a); fila(e, 'riqueza material', 'producto real', 'millones de dólares de 2021', q.rgdpna, a, n3)
    pd.DataFrame(F).round(3).to_csv(os.path.join(out, 'contrastes_reconstitucion.csv'), index=False)


def crisis(out, site):
    """La tijera de la crisis actual (Lectura, «La crisis actual»): capital fijo a precios constantes y masa de plustrabajo en horas, 2007 = 100, con los mismos
    países en las dos series, con y sin China. Escribe site/data/crisis.json y contrastes_crisis_tijera.csv."""
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rnna']); w['rnna'] = w.rnna.astype(float)
    p = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); p = p[p.variante == 'educación y salud públicas fuera']
    M, K = p.pivot(index='anio', columns='pais', values='plustrabajo_mill_h'), w[w.year >= 2000].pivot(index='year', columns='countrycode', values='rnna'); c = [x for x in M if x in K and K[x].notna().all()]; r = {}
    for k, q in (('mundo', c), ('sin_china', [x for x in c if x != 'CHN'])):
        m, f = M[q].sum(axis=1), K[q].sum(axis=1); r[k] = [dict(anio=int(y), capital=round(100 * f[y] / f[2007], 1) if y in f.index else None, masa=round(100 * m[y] / m[2007], 1)) for y in m.index]
    pd.DataFrame([dict(paises=k, **x) for k, v in r.items() for x in v]).to_csv(os.path.join(out, 'contrastes_crisis_tijera.csv'), index=False)
    json.dump(dict(paises=len(c), **r), open(os.path.join(site, 'data', 'crisis.json'), 'w', encoding='utf-8'), separators=(',', ':'), allow_nan=False)


def calcular(out=None, site=None):
    out = out or os.path.join(RAIZ, 'resultados'); site = site or os.path.join(RAIZ, 'site')
    R = pd.read_csv(os.path.join(out, 'eeuu_tasas_especificaciones.csv'), index_col=0); M = pd.read_csv(os.path.join(out, 'eeuu_especificaciones.csv'), index_col=0); P = [c for c in R if not c.startswith('B|c|')]
    q = quiebres(R, P); e, h = jornada(out); t, w = tasa_mundial(); v = nivel(R, M, P)
    pd.DataFrame(q['control']).to_csv(os.path.join(out, 'contrastes_quiebres_control.csv'), index=False); pd.DataFrame(q['prueba']).to_csv(os.path.join(out, 'contrastes_quiebres_prueba.csv'), index=False)
    pd.DataFrame(v['ventanas']).to_csv(os.path.join(out, 'contrastes_ventana_2004_2016.csv'), index=False); t.to_csv(os.path.join(out, 'contrastes_tasa_mundial_paises.csv'), index=False)
    pd.concat([e.add_prefix('e_'), h.add_prefix('necesario_')], axis=1).round(3).to_csv(os.path.join(out, 'contrastes_jornada_criterios.csv'))
    a = [1972, 1982, 2000, 2007, int(h.index.max())]; N = lambda x: None if pd.isna(x) else round(float(x), 1)
    J = dict(quiebres=q, dependencia=dependencia(R, P), nivel=v, jornada=dict(anios=a, necesario={k: [N(h.loc[y, k]) for y in a] for k in h}, ocupaciones=dict(desde=int(h.ocupaciones.first_valid_index()), inicio=N(h.ocupaciones.dropna().iloc[0]), fin=N(h.ocupaciones.dropna().iloc[-1])) if 'ocupaciones' in h else None),
             mundial=w, masa=masa_neta(out), ponderada=ponderada(out), kurz=kurz(), rotta=rotta(out), explotacion=explotacion(out), tamano=tamano(R, P))
    J['hipotesis'] = hipotesis(out, w); f = os.path.join(site, 'data', 'contrastes.json')
    if 'apropia' not in J['hipotesis'] and os.path.exists(f):
        v0 = json.load(open(f, encoding='utf-8')).get('hipotesis', {}); J['hipotesis'].update({k: v0[k] for k in ('apropia', 'apropia_anios', 'ganancia_pct', 'plusvalor_pct') if k in v0})
    for a, b in (('ciclo_kurz.csv', 'contrastes_ciclo_kurz.csv'), ('ciclo_kurz_paises.csv', 'contrastes_ciclo_kurz_paises.csv')): _contraste(a).to_csv(os.path.join(out, b), index=False)
    json.dump(J, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    crisis(out, site); reconstitucion(out)
    return J


if __name__ == '__main__':
    J = calcular(); J['nivel'].pop('ventanas'); print(json.dumps(J, ensure_ascii=False, indent=1))
