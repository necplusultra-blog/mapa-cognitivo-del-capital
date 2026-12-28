"""Registro de afirmaciones (26 dic. 2026): comprueba, en cada actualización, si los datos siguen sosteniendo lo que el mapa afirma.

Sólo se someten a prueba las afirmaciones sobre la manifestación fenoménica: lo que aparece en las series. Las categorías (valor, plusvalor, relación de
capital) no se deciden con una serie, y las interpretaciones se discuten con argumentos: el registro las distingue y no les pone un veredicto numérico.

Cada función devuelve la medida del mapa y, si existe, una segunda medida hecha con otra fuente o con otro criterio. `ok` dice si los datos sostienen la
afirmación hoy. Los textos (afirmación, categoría en juego, qué oculta la forma en que aparece, qué la contradiría y estado) se editan en
contenido/registro.yml y contenido/en/registro.yml; aquí sólo están los cálculos. Lee resultados/ y datos_cache/ y escribe site/data/afirmaciones.json y
resultados/registro_afirmaciones.csv. Si una afirmación deja de sostenerse, avisa en GitHub Actions y la página lo dice.
"""
import glob, json, math, os, re
import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VARIANTE = 'educación y salud públicas fuera'
PRUEBAS, _C = {}, {}


def prueba(clave):
    def f(g): PRUEBAS[clave] = g; return g
    return f


def _n(v, d, en):
    s = f'{abs(v):,.{d}f}'
    if abs(v) < 10000 and not en: s = s.replace(',', '')
    if not en: s = s.replace(',', 'X').replace('.', ',').replace('X', '.')
    return ('−' if round(v, d) < 0 else '') + s


def T(es, en, *x):
    """Un texto en los dos idiomas. «{0:1}» es el número 0 con un decimal; «{0:+1}», con su signo."""
    def llena(t, ing):
        def f(m):
            v, s, d = float(x[int(m.group(1))]), m.group(2), int(m.group(3) or 0)
            return ('+' if s and round(v, d) > 0 else '') + _n(v, d, ing)
        t = re.sub(r'\{(\d+):(\+?)(\d*)\}', f, t)
        t = re.sub(r'\{(\d+)\}', lambda m: str(int(x[int(m.group(1))])), t)   # los años y los conteos, sin separador
        return t if ing else re.sub(r'(?<=\d) %', '\u00a0%', t)
    return {'es': llena(es, False), 'en': llena(en, True)}


def R(f, **k):
    c = f + str(k)
    if c not in _C: _C[c] = pd.read_csv(os.path.join(_C['out'], f + '.csv'), low_memory=False, **k)
    return _C[c]


def _cache(*p): return os.path.join(RAIZ, 'datos_cache', *p)


# ---------------------------------------------------------------- series que usan varias pruebas
def _calculos():
    """Los 288 cálculos de la tasa de ganancia de EE.UU. que empiezan en 1948, y a qué familia pertenece cada uno."""
    t, s = R('eeuu_tasas_especificaciones', index_col=0), R('eeuu_especificaciones').set_index('id')
    t = t[[c for c in t if t[c].loc[1948:1950].notna().all()]]
    return t, s.familia.reindex(t.columns)


def _amplias():
    """Los 128 cálculos que distinguen el trabajo productivo del improductivo (con los dos criterios)."""
    t, s = R('eeuu_tasas_especificaciones', index_col=0), R('eeuu_especificaciones').set_index('id').familia
    return t[[c for c in t if str(s.get(c, '')).startswith('empresarial: plusvalor')]]


def _mundo():
    m = R('mundo_horas'); return m[(m.variante == VARIANTE) & (m.china == 'con China')].set_index('anio')


def _paises(col):
    p = R('mundo_horas_paises'); return p[p.variante == VARIANTE].pivot(index='pais', columns='anio', values=col)


def _rotta(): return pd.read_csv(_cache('contraste', 'rotta_kumar_mundo.csv'), index_col=0)


def _pwt():
    if 'pwt' not in _C:
        w = pd.read_stata(_cache('pwt110.dta'), columns=['countrycode', 'year', 'rnna', 'rgdpna', 'emp', 'cn', 'cgdpo', 'labsh'])
        for c in w.columns[1:]: w[c] = w[c].astype(float)
        _C['pwt'] = w.assign(year=w.year.astype(int))
    return _C['pwt']


def _oit(patron, col='obs_value', filtro=None):
    L = []
    for f in glob.glob(_cache('ilo', patron)):
        d = pd.read_csv(f)
        if filtro: d = d[np.logical_and.reduce([d[a] == b for a, b in filtro.items()])]
        L.append(d[['ref_area', 'time', col]])
    return pd.concat(L).pivot_table(index='ref_area', columns='time', values=col)


def _altos():
    g = pd.read_csv(_cache('banco_mundial_grupos.csv')).set_index('iso3').ingreso; i = R('transformacion_icio_paises')
    return i[i.pais.map(g) == 'High income'].groupby('anio').transferencia_mill_h.sum() / 1000


def _fin(s): return int(s.dropna().index.max())


def _mann_whitney(a, b):
    """Probabilidad de una diferencia así entre dos grupos por azar (Mann-Whitney, aproximación normal con corrección por empates). Sin scipy, que la actualización no instala."""
    x = pd.concat([pd.Series(np.asarray(a)), pd.Series(np.asarray(b))], ignore_index=True); r, n, m, N = x.rank(), len(a), len(b), len(x)
    u = r.iloc[:n].sum() - n * (n + 1) / 2; e = x.value_counts(); v = n * m / 12 * (N + 1 - (e ** 3 - e).sum() / (N * (N - 1)))
    return min(1.0, math.erfc(max(0.0, abs(u - n * m / 2) - .5) / math.sqrt(2 * v)))


# ---------------------------------------------------------------- 1. la jornada laboral capitalista (EE.UU.)
@prueba('eeuu-forma')
def eeuu_forma():
    t, _ = _calculos(); m = (100 * t / t.mean()).median(axis=1); u = _fin(m)
    s = R('replicacion_series', index_col=0); s = s[[c for c in s if c not in ('st_e', 'st_e_ramas', 'mo_rs', 'mo_cc', 'mo_uf', 'mo_us')]]
    n = R('replicacion_tendencias').set_index('serie'); s = s[[c for c in s if c in n.index]]; v = _fin(s.iloc[:, 0])
    ini = s.apply(lambda x: x.dropna().iloc[0]); baja, sube = (s.loc[1982] < ini).sum(), (s.loc[v] > s.loc[1982]).sum()
    return dict(ok=m[1982] < m[1948] and m[u] > m[1982], valor=T('Mediana de {0} cálculos (promedio = 100): {1:0} en 1948, {2:0} en 1982, {3:0} en {4}.', 'Median of {0} calculations (average = 100): {1:0} in 1948, {2:0} in 1982, {3:0} in {4}.', t.shape[1], m[1948], m[1982], m[u], u),
                segunda=dict(ok=bool(baja == s.shape[1] and sube == s.shape[1]), valor=T('Las tasas de otros autores, rehechas con sus definiciones: {0} de {1} bajan hasta 1982 y {2} de {1} están hoy por encima de ese año.', 'Other authors’ rates, rebuilt with their own definitions: {0} of {1} fall until 1982 and {2} of {1} are above that year today.', baja, s.shape[1], sube)))


@prueba('eeuu-nivel')
def eeuu_nivel():
    t, f = _calculos(); u = _fin(t.iloc[:, 0]); r = t.loc[u] >= t.loc[1948]; c = f == 'corporativa'; a, b, x, y = r[~c].sum(), (~c).sum(), r[c].sum(), c.sum()
    s = R('replicacion_tendencias').set_index('serie').cambio_total['st_r_ramas']
    return dict(ok=a / b < .5 < x / y, valor=T('En {0} iguala o supera la de 1948 en {1} de los {2} cálculos del plusvalor en sentido amplio y en {3} de los {4} de la ganancia de las corporaciones.', 'In {0} it equals or exceeds 1948 in {1} of the {2} calculations of surplus value in the broad sense and in {3} of the {4} of corporate profit.', u, a, b, x, y),
                segunda=dict(ok=bool(s < 0), valor=T('Tasa marxiana de Shaikh y Tonak, rehecha por ramas: {0:+0} % desde 1948.', 'Shaikh and Tonak’s Marxian rate, rebuilt by industry: {0:+0}% since 1948.', s)))


@prueba('eeuu-2004-2016')
def eeuu_2004():
    d = _amplias(); a, b = (d.loc[2016] < d.loc[2004]).sum(), (d.loc[2016] < d.loc[2001]).sum(); n = d.shape[1]
    return dict(ok=a / n > .9, valor=T('Entre 2004 y 2016 la tasa baja en {0} de los {1} cálculos que distinguen el trabajo productivo.', 'Between 2004 and 2016 the rate falls in {0} of the {1} calculations that distinguish productive labour.', a, n),
                segunda=dict(ok=b / n > .9, valor=T('Si se empieza a contar en 2001, baja en {0} de {1}.', 'Counting from 2001, it falls in {0} of {1}.', b, n)))


@prueba('eeuu-explotacion')
def eeuu_explotacion():
    c, b, s = R('eeuu_masa_plusvalor_c', index_col=0).e, R('eeuu_masa_plusvalor_b', index_col=0).e, R('replicacion_series', index_col=0).st_e; u = _fin(c)
    return dict(ok=c[u] > c[1982], valor=T('Con los salarios de los obreros de producción: {0:2} en 1982 y {1:2} en {2}.', 'With the wages of production workers: {0:2} in 1982 and {1:2} in {2}.', c[1982], c[u], u),
                segunda=dict(ok=bool(b[u] > b[1982] and s[u] > s[1982]), valor=T('Con los salarios de todos los asalariados de las ramas productivas sube mucho menos: {0:2} y {1:2}. Con la definición de Shaikh y Tonak: {2:2} y {3:2}.', 'With the wages of all employees of the productive industries it rises far less: {0:2} and {1:2}. With Shaikh and Tonak’s definition: {2:2} and {3:2}.', b[1982], b[u], s[1982], s[u])))


@prueba('eeuu-necesario')
def eeuu_necesario():
    j = R('contrastes_jornada_criterios', index_col=0); j = j[[c for c in j if c.startswith('necesario_')]]; u = _fin(j.necesario_intra); f = R('fuerzas_eeuu', index_col=0)
    ini = j.loc[1982:].apply(lambda x: x.dropna().iloc[0]); baja = (j.loc[u] < ini); a, b = f.valor_nuevo_real_hora_idx[u], f.salario_real_hora_idx[u]
    return dict(ok=bool(baja.all()), valor=T('Baja desde 1982 con los {0} criterios de trabajo productivo: de {1:1} a {2:1} horas de 40 con el más estricto y de {3:1} a {4:1} con todos los asalariados de las ramas.', 'It falls since 1982 with all {0} criteria of productive labour: from {1:1} to {2:1} hours out of 40 with the strictest and from {3:1} to {4:1} with all employees of those industries.', len(ini), j.necesario_intra[1982], j.necesario_intra[u], j.necesario_ramas[1982], j.necesario_ramas[u]),
                segunda=dict(ok=bool(a > b), valor=T('Entre 1972 y {0} el producto real por hora sube un {1:0} % y el salario real por hora, un {2:0} %.', 'Between 1972 and {0} real output per hour rises by {1:0}% and the real hourly wage by {2:0}%.', u, a - 100, b - 100)))


@prueba('eeuu-jornada')
def eeuu_jornada():
    f = R('fuerzas_eeuu', index_col=0); u = _fin(f.jornada_tc_h); a, b, x, y = f.jornada_tc_h[1972], f.jornada_tc_h[u], f.necesario_efectivo_h[1972], f.necesario_nivel_inicial_h[u]
    return dict(ok=abs(b - a) < 1, valor=T('El salario real de 1972 se reproduciría hoy en {0:1} horas por semana en lugar de {1:1}; la semana de tiempo completo pasó de {2:1} a {3:1} horas.', 'The real wage of 1972 could be reproduced today in {0:1} hours a week instead of {1:1}; the full-time week went from {2:1} to {3:1} hours.', y, x, a, b))


@prueba('eeuu-composicion')
def eeuu_composicion():
    b, p = R('eeuu_masa_plusvalor_b', index_col=0).K_V, R('contratendencias_indicadores', index_col=0).precio_relativo_inversion_idx; u = _fin(b)
    return dict(ok=b[2000] < b[1982] and b[u] > b[2000], valor=T('Capital fijo por unidad de capital variable: {0:2} en 1982, {1:2} en 2000, {2:2} en {3}.', 'Fixed capital per unit of variable capital: {0:2} in 1982, {1:2} in 2000, {2:2} in {3}.', b[1982], b[2000], b[u], u),
                segunda=dict(ok=bool(p[2000] < p[1982]), valor=T('El precio relativo de los medios de producción baja un {0:0} % entre 1982 y 2000 y un {1:0} % desde entonces.', 'The relative price of the means of production falls by {0:0}% between 1982 and 2000 and by {1:0}% since then.', 100 * (1 - p[2000] / p[1982]), 100 * (1 - p[_fin(p)] / p[2000]))))


@prueba('eeuu-masa')
def eeuu_masa():
    c, b = R('eeuu_masa_plusvalor_c', index_col=0), R('eeuu_masa_plusvalor_b', index_col=0); u = _fin(c.horas_plustrabajo_mill); a = 1972
    x = c.horas_plustrabajo_mill[u] / c.horas_plustrabajo_mill[a]; w = 100 * np.log(c.obreros_productivos_mill[u] / c.obreros_productivos_mill[a]) / np.log(x)
    return dict(ok=x > 1 and w > 50, valor=T('Se multiplica por {0:1} entre 1972 y {1}; el {2:0} % de ese crecimiento viene del número de obreros.', 'It is multiplied by {0:1} between 1972 and {1}; {2:0}% of that growth comes from the number of workers.', x, u, w),
                segunda=dict(ok=bool(b.S_real_2017[u] > b.S_real_2017[1972]), valor=T('En poder de compra, que mide riqueza material y no valor, se multiplica por {0:1} en los mismos años.', 'In purchasing power, which measures material wealth and not value, it is multiplied by {0:1} over the same years.', b.S_real_2017[u] / b.S_real_2017[1972])))


# ---------------------------------------------------------------- 2. las jornadas laborales simultáneas (mundo)
@prueba('mundo-masa')
def mundo_masa():
    m, r = _mundo(), _rotta(); u = _fin(m.plustrabajo_mmh); a = m.plustrabajo_mmh; k = r.asalariados_productivos_mill * r.tasa_plusvalor / (1 + r.tasa_plusvalor)
    return dict(ok=a[u] > a[2000] and a[u] > a[u - 5], valor=T('{0:0} mil millones de horas en 2000 y {1:0} en {2} ({3:+0} %).', '{0:0} billion hours in 2000 and {1:0} in {2} ({3:+0}%).', a[2000], a[u], u, 100 * (a[u] / a[2000] - 1)),
                segunda=dict(ok=bool(k[2014] > k[2000]), valor=T('Con el panel de Rotta y Kumar (43 países), entre 2000 y 2014, a jornada constante: {0:+0} %. El mapa, en los mismos años: {1:+0} %.', 'With Rotta and Kumar’s panel (43 countries), between 2000 and 2014, at a constant working day: {0:+0}%. The map, over the same years: {1:+0}%.', 100 * (k[2014] / k[2000] - 1), 100 * (a[2014] / a[2000] - 1))))


@prueba('mundo-obreros')
def mundo_obreros():
    m = _mundo().obreros_mill; u = _fin(m); o = _oit('EMP_2EMP_SEX_STE_NB_A_*.csv', filtro={'sex': 'SEX_T', 'classif1': 'STE_AGGREGATE_EES'}).sum() / 1000
    return dict(ok=m[u] > m[2000] and m[u] > m[u - 3], valor=T('{0:0} millones en 2000 y {1:0} en {2} ({3:+0} %).', '{0:0} million in 2000 and {1:0} in {2} ({3:+0}%).', m[2000], m[u], u, 100 * (m[u] / m[2000] - 1)),
                segunda=dict(ok=bool(o[u] > o[2000]), valor=T('Todos los asalariados del mundo, productivos o no, según la OIT: de {0:0} a {1:0} millones ({2:+0} %).', 'All wage workers in the world, productive or not, according to the ILO: from {0:0} to {1:0} million ({2:+0}%).', o[2000], o[u], 100 * (o[u] / o[2000] - 1))))


@prueba('mundo-expulsion')
def mundo_expulsion():
    N = _paises('obreros_mill'); u = int(N.columns.max()); N = N.loc[[c for c in R('mundo_horas_calibracion_depreciacion').pais if c in N.index]]; k = int((N[u] < N[2000]).sum()); c = R('contrastes_ciclo_kurz', index_col=0).obreros_ciclo_mill
    q = R('contrastes_ciclo_kurz_paises'); q = q[q.pais.isin(['USA', 'CAN', 'DEU', 'FRA', 'GBR', 'ITA', 'JPN'])].groupby('anio').obreros_ciclo_mill.sum()
    return dict(ok=k <= len(N) / 4, valor=T('Sólo {0} de los {1} países con tablas por rama tienen hoy menos obreros productivos que en 2000.', 'Only {0} of the {1} countries with tables by industry have fewer productive workers today than in 2000.', k, len(N)),
                segunda=dict(ok=bool(c[2014] > c[2000]), valor=T('Con el criterio de Kurz (el destino del producto), entre 2000 y 2014: {0:+0} % en el conjunto y {1:+0} % en el G7.', 'With Kurz’s criterion (the destination of the product), between 2000 and 2014: {0:+0}% overall and {1:+0}% in the G7.', 100 * (c[2014] / c[2000] - 1), 100 * (q[2014] / q[2000] - 1))))


@prueba('mundo-explotacion')
def mundo_explotacion():
    e = _mundo().e_horas; u = _fin(e); H, w = _paises('horas_mill'), _pwt(); v = int(w.year.max()); L = w.pivot(index='countrycode', columns='year', values='labsh'); i = [c for c in H.index if c in L.index and L.loc[c, [2007, v]].notna().all()]
    f = lambda y: (lambda q: q / (1 - q))(((1 - L.loc[i, y]) * H.loc[i, y]).sum() / H.loc[i, y].sum()); a, b = f(2007), f(v); r = _rotta().tasa_plusvalor   # la OIT no sirve de contraste: desde 2014 el mapa usa su participación del trabajo
    return dict(ok=e[2007] > e[2000] and abs(e[u] / e[2007] - 1) < .05, valor=T('{0:2} en 2000, {1:2} en 2007 y {2:2} en {3}.', '{0:2} in 2000, {1:2} in 2007 and {2:2} in {3}.', e[2000], e[2007], e[u], u),
                segunda=dict(ok=bool(b <= a * 1.05 and r[2014] <= r[2007] * 1.05), valor=T('Con la participación del trabajo en toda la economía según la Penn World Table ({0} países): {1:2} en 2007 y {2:2} en {3}. Con el panel de Rotta y Kumar: {4:2} en 2007 y {5:2} en 2014.', 'With the labour share of the whole economy in the Penn World Table ({0} countries): {1:2} in 2007 and {2:2} in {3}. With Rotta and Kumar’s panel: {4:2} in 2007 and {5:2} in 2014.', len(i), a, b, v, r[2007], r[2014])))


@prueba('mundo-neta')
def mundo_neta():
    n = _mundo().plustrabajo_neto_mmh; u = _fin(n); g = lambda a, b: 100 * ((n[b] / n[a]) ** (1 / (b - a)) - 1); r = R('mundo_neta_robustez_resumen').cambio_2018_fin_pct; w = R('mundo_horas_42_wiod'); w = w[(w.variante == VARIANTE) & (w.china == 'con China')].set_index('anio').plustrabajo_neto_mmh
    return dict(ok=g(2018, u) < g(2000, 2018) / 2, valor=T('Neta de depreciación crece un {0:1} % anual entre 2000 y 2018 y un {1:1} % desde entonces.', 'Net of depreciation it grows by {0:1}% a year between 2000 and 2018 and by {1:1}% since then.', g(2000, 2018), g(2018, u)),
                segunda=dict(ok=True, valor=T('Desde 2018, entre {0:+1} % y {1:+1} % con {2} estimaciones de la depreciación; {3:+1} % en los 42 países con tablas por rama.', 'Since 2018, between {0:+1}% and {1:+1}% with {2} estimates of depreciation; {3:+1}% in the 42 countries with tables by industry.', r.min(), r.max(), len(r), 100 * (w[u] / w[2018] - 1))))


@prueba('mundo-capital-obrero')
def mundo_capital():
    w = _pwt(); u = int(w.year.max()); f = lambda y, a, b: (lambda q: q[a].sum() / q[b].sum())(w[w.year == y].dropna(subset=[a, b])); k = {y: f(y, 'rnna', 'emp') / 1000 for y in (2000, 2007, u)}; c = {y: f(y, 'cn', 'cgdpo') for y in (2000, 2007, u)}
    x = w[(w.countrycode == 'CHN')].set_index('year'); h = (x.rnna / x.emp / 1000)
    return dict(ok=k[u] > k[2007] > k[2000], valor=T('Capital por ocupado, a precios constantes: {0:0} mil dólares en 2000 y {1:0} mil en {2}. En China, de {3:0} mil a {4:0} mil: ya supera la media mundial.' if h[u] > k[u] else 'Capital por ocupado, a precios constantes: {0:0} mil dólares en 2000 y {1:0} mil en {2}. En China, de {3:0} mil a {4:0} mil.',
                                                     'Capital per person employed, at constant prices: {0:0} thousand dollars in 2000 and {1:0} thousand in {2}. In China, from {3:0} to {4:0} thousand: already above the world average.' if h[u] > k[u] else 'Capital per person employed, at constant prices: {0:0} thousand dollars in 2000 and {1:0} thousand in {2}. In China, from {3:0} to {4:0} thousand.', k[2000], k[u], u, h[2000], h[u]),
                segunda=dict(ok=bool(c[u] > c[2007]), valor=T('Capital por unidad de producto: {0:1} en 2000, {1:1} en 2007 y {2:1} en {3} (misma base).', 'Capital per unit of output: {0:1} in 2000, {1:1} in 2007 and {2:1} in {3} (same database).', c[2000], c[2007], c[u], u)))


@prueba('china-relevo')
def china_relevo():
    M = _paises('plustrabajo_mill_h') / 1000; c = M.loc['CHN']; y, u = int(c.idxmax()), int(M.columns.max()); o = _oit('EMP_2EMP_SEX_STE_NB_A_CHN.csv', filtro={'sex': 'SEX_T', 'classif1': 'STE_AGGREGATE_EES'}).loc['CHN'] / 1000; r = (M[u] - M[y]).sum() - (c[u] - c[y])
    return dict(ok=y <= u - 3 and r > 0, valor=T('El plustrabajo de China alcanza su máximo en {0} y desde entonces cambia en {1:0} mil millones de horas; el del resto del mundo, en {2:+0}.', 'China’s surplus labour peaks in {0} and has changed since by {1:0} billion hours; that of the rest of the world by {2:+0}.', y, c[u] - c[y], r),
                segunda=dict(ok=bool(o[u] <= o[y] * 1.02), valor=T('Los asalariados de China, según la OIT, dejan de aumentar: {0:0} millones en {1} y {2:0} en {3}.', 'China’s wage workers, according to the ILO, stop increasing: {0:0} million in {1} and {2:0} in {3}.', o[y], y, o[u], u)))


# ---------------------------------------------------------------- 3. el reparto del plusvalor
@prueba('precios-valores')
def precios_valores():
    d = R('transformacion_desviaciones'); y = int(d.anio.max()); d = d[d.anio == y].spearman_precio_valor_composicion.dropna(); m = R('transformacion_moseley_tssi'); m = m[(m.anio == y) & (m.interpretacion == 'Moseley')].plusvalor_redistribuido_pct.median()
    return dict(ok=(d > 0).mean() > .8, valor=T('En {0} de {1} países, las ramas con más capital por unidad de trabajo venden por encima de su valor ({2}).', 'In {0} of {1} countries, the industries with more capital per unit of labour sell above their value ({2}).', (d > 0).sum(), len(d), y),
                segunda=dict(ok=True, valor=T('Con la interpretación de Moseley cambia de rama alrededor del {0:0} % del plusvalor de cada país (mismas tablas).', 'With Moseley’s interpretation about {0:0}% of each country’s surplus value changes industry (same tables).', m)))


@prueba('comercio-direccion')
def comercio_direccion():
    a, i = _altos(), R('intercambio_horas', index_col=0).altos_ingresos_mmh
    return dict(ok=bool((a > 0).all()), valor=T('Los países de altos ingresos reciben cada año, en neto, entre {0:0} y {1:0} mil millones de horas de trabajo ({2}–{3}).', 'High-income countries receive each year, net, between {0:0} and {1:0} billion hours of labour ({2}–{3}).', a.min(), a.max(), a.index.min(), a.index.max()),
                segunda=dict(ok=bool((i > 0).all()), valor=T('Una medida anterior, que no sigue los insumos intermedios, da el mismo signo con cifras más altas: entre {0:0} y {1:0}.', 'An earlier measure, which does not follow intermediate inputs, gives the same sign with higher figures: between {0:0} and {1:0}.', i.min(), i.max())))


@prueba('comercio-peso')
def comercio_peso():
    M = _mundo().plustrabajo_mmh; a = _altos(); q = 100 * a / M.reindex(a.index); u = _fin(q); i = R('intercambio_horas', index_col=0).altos_ingresos_mmh; w = 100 * i / M.reindex(i.index); v = _fin(w)
    return dict(ok=q[u] < q[2005], valor=T('Lo que reciben equivale al {0:0} % del plustrabajo mundial en 2000, al {1:0} % en 2005 y al {2:0} % en {3}.', 'What they receive equals {0:0}% of world surplus labour in 2000, {1:0}% in 2005 and {2:0}% in {3}.', q[2000], q[2005], q[u], u),
                segunda=dict(ok=bool(w[v] < w[2005]), valor=T('Con la medida anterior, del {0:0} % en 2005 al {1:0} % en {2}.', 'With the earlier measure, from {0:0}% in 2005 to {1:0}% in {2}.', w[2005], w[v], v)))


@prueba('apropiacion-eeuu')
def apropiacion_eeuu():
    r = pd.DataFrame(json.load(open(os.path.join(_C['site'], 'data', 'eeuu_referencias.json')))).set_index('anio'); u = _fin(r.emp_ramas_cc); a, b = 100 * (r.nfc_ebe_cc[u] / r.nfc_ebe_cc[1982] - 1), 100 * (r.emp_ramas_cc[u] / r.emp_ramas_cc[1982] - 1)
    h = json.load(open(os.path.join(_C['site'], 'data', 'contrastes.json'))).get('hipotesis', {}); s = None
    if h.get('apropia'): s = dict(ok=h['apropia'][-1] > h['apropia'][0], valor=T('La ganancia de las corporaciones equivale al {0} % del plusvalor en {1}, al {2} % en {3} y al {4} % en {5} (mismas cuentas).', 'Corporate profit equals {0}% of surplus value in {1}, {2}% in {3} and {4}% in {5} (same accounts).', *[x for y in zip(h['apropia'], h['apropia_anios']) for x in y]))
    return dict(ok=a > b, valor=T('Desde 1982, la tasa de ganancia de las corporaciones no financieras sube un {0:0} % y la del plusvalor en sentido amplio, un {1:0} %.', 'Since 1982 the rate of profit of non-financial corporations rises by {0:0}% and that of surplus value in the broad sense by {1:0}%.', a, b), segunda=s)


@prueba('ia')
def ia():
    a = R('ia_agregado', index_col=0); u = int(a.index.max()); p = 'pct_ganancia_ia_en_corporativas'
    return dict(ok=a[p][u] > 10, valor=T('Ocho corporaciones reúnen el {0:0} % de las ganancias corporativas de EE.UU. en {1} y hacen el {2:0} % de la inversión privada no residencial.', 'Eight corporations concentrate {0:0}% of US corporate profits in {1} and carry out {2:0}% of private non-residential investment.', a[p][u], u, a.pct_inversion_ia_en_inversion_privada[u]))


@prueba('titulos')
def titulos():
    t, m, p = R('contratendencias_indicadores', index_col=0).acciones_nfc_valor_mercado_pct_pib, R('riqueza_mundo', index_col=0).cap_mundial_pct_masa, R('riqueza_patrimonio_acciones', index_col=0).patrimonio_pct_acciones; u, v = _fin(t), _fin(m)
    return dict(ok=t[u] > t[1982] and m[v] > m[2000], valor=T('Las acciones de las corporaciones no financieras de EE.UU. valen el {0:0} % del PIB en 1982 y el {1:0} % en {2}. La bolsa mundial equivale al {3:0} % del plustrabajo de un año en 2000, al {4:0} % en 2015 y al {5:0} % en {6}.', 'The shares of US non-financial corporations are worth {0:0}% of GDP in 1982 and {1:0}% in {2}. World stock markets equal {3:0}% of a year’s surplus labour in 2000, {4:0}% in 2015 and {5:0}% in {6}.', t[1982], t[u], u, m[2000], m[2015], m[v], v),
                segunda=dict(ok=bool(p[u] < p[1982]), valor=T('El capital acumulado de esas corporaciones equivale al {0:0} % del precio de sus acciones en 1982 y al {1:0} % en {2}. En 1965 era el {3:0} %.', 'The accumulated capital of those corporations equals {0:0}% of the price of their shares in 1982 and {1:0}% in {2}. In 1965 it was {3:0}%.', p[1982], p[u], u, p[1965])))


@prueba('hogares-finanzas')
def hogares():
    f, s = R('bloque_b_eeuu', index_col=0).fin_hogares_total_pct_pv_b, R('contratendencias_indicadores', index_col=0).servicio_deuda_hogares_pct_ingreso; u, v = _fin(f), _fin(s)
    return dict(ok=f[u] > 2 * f[1948], valor=T('Lo que los hogares pagan por servicios financieros equivale al {0:1} % del plusvalor en 1948, al {1:1} % en 2000 y al {2:1} % en {3}.', 'What households pay for financial services equals {0:1}% of surplus value in 1948, {1:1}% in 2000 and {2:1}% in {3}.', f[1948], f[2000], f[u], u),
                segunda=dict(ok=bool(s[v] > s[2007]), valor=T('El servicio de sus deudas, en cambio, baja del {0:1} % de su ingreso en 2007 al {1:1} % en {2}.' if s[v] < s[2007] else 'El servicio de sus deudas sube del {0:1} % de su ingreso en 2007 al {1:1} % en {2}.', 'The servicing of their debts, by contrast, falls from {0:1}% of their income in 2007 to {1:1}% in {2}.' if s[v] < s[2007] else 'The servicing of their debts rises from {0:1}% of their income in 2007 to {1:1}% in {2}.', s[2007], s[v], v)))


@prueba('billonarios')
def billonarios():
    x = R('riqueza_mundo', index_col=0).fortuna_pct_masa; u = _fin(x); w = R('riqueza_concentracion_wid'); w = w[w.iso3 == 'WLD'].set_index('anio').riq_top01; v = _fin(w)
    return dict(ok=x[u] > 2 * x[2000], valor=T('Su fortuna equivale al {0:0} % del plustrabajo mundial de un año en 2000 y al {1:0} % en {2}.', 'Their fortune equals {0:0}% of a year’s world surplus labour in 2000 and {1:0}% in {2}.', x[2000], x[u], u),
                segunda=dict(ok=bool(w[v] > w[2000]), valor=T('La parte de la riqueza mundial en manos del 0,1 % más rico sube mucho menos: del {0:1} % en 2000 al {1:1} % en {2} (WID).', 'The share of world wealth held by the richest 0.1% rises far less: from {0:1}% in 2000 to {1:1}% in {2} (WID).', w[2000], w[v], v)))


@prueba('renta-exterior')
def renta_exterior():
    d = R('imperialismo_drenaje', index_col=0); d = d[d.n_renta > 100]; u = int(d.index.max())
    return dict(ok=bool((d.renta_primaria_neta_mmusd < 0).all()), valor=T('Las economías de ingreso bajo y medio pagan al exterior, en neto, {0:0} mil millones de dólares en {1}: unos {2:0} mil millones de horas de trabajo a la hora media mundial.', 'Low- and middle-income economies pay abroad, net, {0:0} billion dollars in {1}: some {2:0} billion hours of labour at the world average hour.', -d.renta_primaria_neta_mmusd[u], u, d.renta_primaria_mm_h[u]))


# ---------------------------------------------------------------- 4. la tensión de los límites inmanentes
@prueba('mundo-tasa')
def mundo_tasa():
    J = json.load(open(os.path.join(_C['site'], 'data', 'contrastes.json')))['tamano']; t = R('contrastes_tasa_mundial_paises'); r = _rotta().tasa_ganancia_capital_total; m = J['medidas']
    return dict(ok=m['neta'][1] < m['neta'][0], valor=T('De {0:1} % en {1} a {2:1} % en {3}; baja en {4} de {5} países. Bruta, cae un {6:0} %; como tasa interna de retorno, un {7:0} %.', 'From {0:1}% in {1} to {2:1}% in {3}; it falls in {4} of {5} countries. Gross, it falls by {6:0}%; as an internal rate of return, by {7:0}%.', m['neta'][0], J['desde'], m['neta'][1], J['hasta'], (t.cambio_pp < 0).sum(), len(t), -m['bruta'][2], -m['interna'][2]),
                segunda=dict(ok=bool(r[2014] < r[2007]), valor=T('Con el panel de Rotta y Kumar, de {0:1} % en 2007 a {1:1} % en 2014: la misma dirección, con una caída mucho menor.', 'With Rotta and Kumar’s panel, from {0:1}% in 2007 to {1:1}% in 2014: the same direction, with a much smaller fall.', 100 * r[2007], 100 * r[2014])))


@prueba('mundo-tasa-acumulacion')
def tasa_acumulacion():
    t = R('contrastes_tasa_mundial_paises').sort_values('crecimiento_capital_pct_anual'); n = len(t) // 3; a, b = t.head(n).cambio_pp.median(), t.tail(n).cambio_pp.median()
    return dict(ok=b < a, valor=T('Mediana de la caída desde 2007: {0:1} puntos en el tercio de países que más acumula y {1:1} en el que menos.', 'Median fall since 2007: {0:1} points in the third of countries that accumulates most and {1:1} in the third that accumulates least.', -b, -a))


@prueba('mundo-acumulacion')
def mundo_acumulacion():
    w = _pwt(); u = int(w.year.max()); z = w[w.year >= 1960].dropna(subset=['rnna']); n = z.groupby('countrycode').year.nunique(); z = z[z.countrycode.isin(n[n == u - 1959].index)]
    f = lambda q: (lambda K: [100 * ((K[b] / K[a]) ** (1 / (b - a)) - 1) for a, b in ((2007, u), (1982, 2007), (1960, 1973))])(q.groupby('year').rnna.sum()); g, s = f(z), f(z[z.countrycode != 'CHN'])
    return dict(ok=g[0] >= g[1] * .95, valor=T('El capital fijo mundial crece un {0:1} % anual desde 2007. Entre 1982 y 2007 crecía un {1:1} %, y entre 1960 y 1973, un {2:1} %.', 'World fixed capital has grown by {0:1}% a year since 2007. Between 1982 and 2007 it grew by {1:1}%, and between 1960 and 1973 by {2:1}%.', *g),
                segunda=dict(ok=bool(s[0] >= s[1] * .95), valor=T('Sin China: un {0:1} % anual desde 2007 y un {1:1} % entre 1982 y 2007.', 'Without China: {0:1}% a year since 2007 and {1:1}% between 1982 and 2007.', *s[:2])))


@prueba('mundo-tijera')
def mundo_tijera():
    w = _pwt(); u = int(w.year.max()); M = _paises('plustrabajo_mill_h'); V = {c: w.pivot(index='countrycode', columns='year', values=c) for c in ('rnna', 'rgdpna', 'cn', 'cgdpo', 'emp')}; i = [c for c in M.index if c in V['cn'].index and all(V[k].loc[c, [2007, u]].notna().all() for k in V)]
    def f(q):   # aumento del capital como volumen, de la masa de plustrabajo, y del capital medido en trabajo (÷ producto por ocupado) de cuatro maneras
        s = lambda k, y: V[k].loc[q, y].sum(); r = lambda g: 100 * (g(u) / g(2007) - 1); T1 = [lambda y, a=a, b=b: s(a, y) / s(b, y) * s('emp', y) for a, b in (('rnna', 'rgdpna'), ('cn', 'cgdpo'))]; T2 = [lambda y, a=a, b=b: (V[a].loc[q, y] / V[b].loc[q, y] * V['emp'].loc[q, y]).sum() for a, b in (('rnna', 'rgdpna'), ('cn', 'cgdpo'))]
        return r(lambda y: s('rnna', y)), r(lambda y: M.loc[q, y].sum()), [r(g) for g in T1 + T2]
    a, b = f(i), f([c for c in i if c != 'CHN'])
    return dict(ok=a[0] > a[1] and b[0] > b[1], valor=T('Entre 2007 y {0}, el capital fijo del mundo aumenta un {1:0} % y la masa de plustrabajo, un {2:0} %. Sin China, un {3:0} % y un {4:0} %.', 'Between 2007 and {0} the world’s fixed capital increases by {1:0}% and the mass of surplus labour by {2:0}%. Without China, by {3:0}% and {4:0}%.', u, a[0], a[1], b[0], b[1]),
                segunda=dict(ok=bool(min(a[2]) > a[1] and min(b[2]) > b[1]), valor=T('Medido en trabajo y no como volumen de medios de producción, el capital aumenta entre un {0:0} y un {1:0} %, según los precios y la forma de sumar. Sin China, entre un {2:0} y un {3:0} % (misma base).', 'Measured in labour and not as a volume of means of production, capital increases by between {0:0} and {1:0}%, depending on the prices and the way of adding up. Without China, by between {2:0} and {3:0}% (same database).', min(a[2]), max(a[2]), min(b[2]), max(b[2]))))


@prueba('mundo-recuperacion')
def mundo_recuperacion():
    t = R('mundo_tasas', index_col=0); u = int(t.index.max()); n = u - 2009; s = lambda m, c: 100 * t[f'W|{m}|K|china-{c}|balanceado-1960']; g = lambda m, c: (s(m, c)[u] - s(m, c)[2009], s(m, c)[1982 + n] - s(m, c)[1982]); d = {(m, c): g(m, c) for m in ('neta', 'bruta', 'irr') for c in ('con', 'sin')}; x = s('neta', 'con')
    return dict(ok=d['neta', 'con'][0] < d['neta', 'con'][1] and x[u] < x[2009], valor=T('La tasa neta pasa de {0:1} % en 1982 a {1:1} % en 2005. Después de la crisis sigue bajando: {2:1} % en 2009 y {3:1} % en {4}.' if x[u] < x[2009] else 'La tasa neta pasa de {0:1} % en 1982 a {1:1} % en 2005. Después de la crisis, de {2:1} % en 2009 a {3:1} % en {4}.', 'The net rate goes from {0:1}% in 1982 to {1:1}% in 2005. After the crisis it goes on falling: {2:1}% in 2009 and {3:1}% in {4}.' if x[u] < x[2009] else 'The net rate goes from {0:1}% in 1982 to {1:1}% in 2005. After the crisis, from {2:1}% in 2009 to {3:1}% in {4}.', x[1982], x[2005], x[2009], x[u], u),
                segunda=dict(ok=all(a < b for a, b in d.values()), valor=T('En {0} años desde el mínimo de 1982 mejoran las tres medidas, con China y sin ella; desde 2009, {1} de las seis. La que más se recupera, la interna de retorno sin China, gana {2:1} puntos; entonces ganó {3:1} (misma base).', 'In the {0} years after the low point of 1982 all three measures improve, with China and without it; since 2009, {1} of the six. The one that recovers most, the internal rate of return without China, gains {2:1} points; back then it gained {3:1} (same database).', n, sum(a > 0 for a, _ in d.values()), *d['irr', 'sin'])))


@prueba('quiebres')
def quiebres():
    q = R('contrastes_quiebres_prueba').probabilidad
    return dict(ok=q.min() > .05, valor=T('Ninguna de las {0} medidas baja del {1:0} % de probabilidad de no tener ningún quiebre; para afirmarlo se suele pedir menos del 5 %.', 'None of the {0} measures falls below a {1:0}% probability of having no break at all; to assert one, less than 5% is usually required.', len(q), 100 * q.min()))


# ---------------------------------------------------------------- 5. la reproducción de la vida y la lucha de clases
@prueba('jornadas-largas')
def jornadas_largas():
    h = json.load(open(os.path.join(_C['site'], 'data', 'contrastes.json')))['hipotesis']; j = R('salud_mental_jornadas').sort_values('anio').groupby('iso3').tail(1).ocupados_49mas_mil.sum() / 1000
    return dict(ok=h['largas_bajan'] > h['largas_paises'] / 2, valor=T('{0:0} millones de ocupados trabajan 49 horas o más por semana. Desde 2015 su proporción baja en {1} de {2} países.', '{0:0} million employed people work 49 hours or more a week. Since 2015 their proportion falls in {1} of {2} countries.', j, h['largas_bajan'], h['largas_paises']))


@prueba('hambre')
def hambre():
    g = json.load(open(os.path.join(_C['site'], 'data', 'granero.json')))['resumen']; i = R('indigencia_paises'); i = i[i.iso3 == 'WLD'].dropna(subset=['pobreza_300_pct']).set_index('anio'); u = _fin(i.pobreza_300_pct); q = i.pobreza_300_pct[u] * i.poblacion[u] / 1e8
    return dict(ok=g['produccion_sobre_ader'] > 100 and g['subalimentados'] > 0, valor=T('En {0} se producen {1:0} kilocalorías vegetales por persona y día, {2:1} veces la necesidad media, y {3:0} millones de personas padecen subalimentación crónica (FAO).', 'In {0}, {1:0} plant kilocalories are produced per person per day, {2:1} times the average requirement, and {3:0} million people suffer chronic undernourishment (FAO).', g['anio'], g['prod_veg_kcal_pc'], g['produccion_sobre_ader'] / 100, g['subalimentados']),
                segunda=dict(ok=q > 0, valor=T('{0:0} millones de personas viven con menos de tres dólares diarios en {1} (Banco Mundial).', '{0:0} million people live on less than three dollars a day in {1} (World Bank).', q, u)))


@prueba('reconstitucion')
def reconstitucion():
    r = R('contrastes_reconstitucion'); g = lambda z, m: r[(r.zona == z) & (r.medida == m)].iloc[0]; p, k, y, o, e = g('Mundo', 'producto real por ocupado'), _mundo().plustrabajo_mmh, g('Mundo', 'producto real'), _mundo().obreros_mill, g('EE.UU.', 'masa de plusvalor en poder de compra'); h = g('EE.UU.', 'masa de plustrabajo'); z = int(y.hasta)
    return dict(ok=bool(p.cambio_pct > 0 and k[z] > k[2007] and o[z] > o[2007]), valor=T('Entre 2007 y {0} el producto real del mundo aumenta un {1:0} % y la masa de plustrabajo, un {2:0} %.', 'Between 2007 and {0} world real output increases by {1:0}% and the mass of surplus labour by {2:0}%.', z, y.cambio_pct, 100 * (k[z] / k[2007] - 1)),
                segunda=dict(ok=bool(e.cambio_pct > h.cambio_pct > 0), valor=T('En EE.UU., desde 1972, la masa de plusvalor se multiplica por {0:1} en poder de compra y por {1:1} en horas.', 'In the US, since 1972, the mass of surplus value is multiplied by {0:1} in purchasing power and by {1:1} in hours.', e.fin / e.inicio, h.fin / h.inicio)))


@prueba('nivel-de-vida')
def nivel_de_vida():
    v = R('nivel_de_vida'); p = lambda i, c='pobreza_300_mill': v[v.iso3 == i].dropna(subset=[c]).set_index('anio')[c]; w, c, e = p('WLD'), p('CHN'), _mundo().e_horas; u, f = _fin(w), _fin(e); q = c.iloc[-1] if _fin(c) >= u - 4 else float('nan')
    w8, c8 = p('WLD', 'pobreza_830_mill'), p('CHN', 'pobreza_830_mill'); z = max(set(w8.index) & set(c8.index)); r0, r1 = w8[1990] - c8[1990], w8[z] - c8[z]
    return dict(ok=w[u] < w[2000] and e[f] > e[2000], valor=T('Con menos de tres dólares diarios vivían {0:0} millones de personas en 2000 y {1:0} en {2}. La tasa de plusvalor mundial pasó de {3:2} a {4:2} en {5}.', '{0:0} million people lived on less than three dollars a day in 2000 and {1:0} million in {2}. The world rate of surplus value went from {3:2} to {4:2} in {5}.', w[2000], w[u], u, e[2000], e[f], f),
                segunda=dict(ok=bool(r1 > r0), valor=T('El {0:0} % de la baja desde 1990 ocurrió en China. Con la línea de 8,30 dólares, fuera de China el número pasó de {1:0} a {2:0} millones ({3}).', '{0:0}% of the fall since 1990 took place in China. With the line of 8.30 dollars, outside China the number went from {1:0} to {2:0} million ({3}).', 100 * (c[1990] - q) / (w[1990] - w[u]), r0, r1, z)))


@prueba('cuidados')
def cuidados():
    c = R('mujeres_cuidados'); r = json.load(open(os.path.join(_C['site'], 'data', 'mujeres.json')))['resumen']; n = int((c.h_m > c.h_h).sum())
    return dict(ok=n >= .95 * len(c), valor=T('Las mujeres dedican más tiempo que los hombres en {0} de {1} países: {2:1} horas diarias frente a {3:1} en la mediana.', 'Women spend more time than men in {0} of {1} countries: {2:1} hours a day against {3:1} at the median.', n, len(c), c.h_m.median(), c.h_h.median()),
                segunda=dict(ok=True, valor=T('En el mundo, según la OIT, las horas de las mujeres suman {0:1} veces la masa de plustrabajo del mapa. No se añaden a ella.', 'Worldwide, according to the ILO, women’s hours add up to {0:1} times the map’s mass of surplus labour. They are not added to it.', r['cuidados_oit_veces_masa'])))


@prueba('suicidio')
def suicidio():
    s = R('salud_mental_cruce').dropna(subset=['suicidio', 'e']); r = s.suicidio.rank().corr(s.e.rank()); m = s.groupby(pd.qcut(s.e, 3, labels=False)).suicidio.median()
    return dict(ok=r < 0, valor=T('Mediana de suicidios por cada 100.000 habitantes: {0:1} en el tercio de países con menor tasa de plusvalor y {1:1} en el de mayor ({2} países).', 'Median suicides per 100,000 inhabitants: {0:1} in the third of countries with the lowest rate of surplus value and {1:1} in the third with the highest ({2} countries).', m[0], m[2], len(s)))


@prueba('revuelta-tasa')
def revuelta_tasa():
    t = R('antagonismo_trayectorias'); a, b = (t.r0 - t['r-5']).median(), (t.m0 - t['m-5']).median()
    return dict(ok=a >= b, valor=T('En los cinco años previos a cada episodio de clase la tasa del país cambia en {0:1} puntos; la de todos los países, en {1:1} (medianas de {2} episodios).', 'In the five years before each class episode the country’s rate changes by {0:1} points; that of all countries by {1:1} (medians of {2} episodes).', a, b, len(t)))


@prueba('revuelta-subsistencia')
def revuelta_subsistencia():
    e = R('antagonismo_episodios'); e = e[e.fuerte & ~e.excluido].copy(); P = _paises('e'); u = int(P.columns.max()); e['ep'] = [P.at[i, min(int(a), u)] if i in P.index else np.nan for i, a in zip(e.iso3, e.anio)]
    g = e.groupby(['contenido', 'iso3']).ep.median().dropna(); s, t, w = g['subsistencia'], g['trabajo'], P.loc[:, 2018:].median(axis=1).median(); p = _mann_whitney(s, t)
    return dict(ok=s.median() > t.median(), valor=T('Tasa de plusvalor del país mediano: {0:1} donde estallan revueltas de subsistencia y {1:1} donde predominan las luchas en el trabajo ({2} y {3} países).', 'Rate of surplus value of the median country: {0:1} where subsistence revolts break out and {1:1} where struggles at work predominate ({2} and {3} countries).', s.median(), t.median(), len(s), len(t)),
                segunda=dict(ok=bool(s.median() > w * 1.05), valor=T('El país mediano del mapa tiene {0:1}: la diferencia es con las luchas en el trabajo, no con el resto del mundo. Podría deberse al azar con una probabilidad de {1:0} %.', 'The map’s median country has {0:1}: the difference is with struggles at work, not with the rest of the world. It could be due to chance with a probability of {1:0}%.', w, 100 * p)))


@prueba('guerra')
def guerra():
    g = R('guerra_mundo', index_col=0).gasto_pct_masa_bruta.dropna(); u = _fin(g)
    return dict(ok=g.min() > 5, valor=T('Desde 2000, el gasto militar equivale cada año a entre el {0:0} % y el {1:0} % del plustrabajo mundial; en {2}, al {3:0} %.', 'Since 2000 military spending has equalled between {0:0}% and {1:0}% of world surplus labour every year; in {2}, {3:0}%.', g.min(), g.max(), u, g[u]))


# ----------------------------------------------------------------
def calcular(out=None, site=None):
    out, site = out or os.path.join(RAIZ, 'resultados'), site or os.path.join(RAIZ, 'site')
    _C.clear(); _C.update(out=out, site=site); f = os.path.join(site, 'data', 'afirmaciones.json'); J = {}
    falta = []; previo = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    for k, g in PRUEBAS.items():
        try:
            r = g(); J[k] = {'ok': bool(r['ok']), 'valor': r['valor']}
            if r.get('segunda'): J[k]['segunda'] = {'ok': bool(r['segunda']['ok']), 'valor': r['segunda']['valor']}
        except Exception as e:  # noqa: BLE001
            print(f'::warning::Registro de afirmaciones: «{k}» no se pudo comprobar ({e!r})')
            falta.append(k)
            if k in previo: J[k] = previo[k]
            continue
        if not r['ok']: print(f"::warning::Registro de afirmaciones: los datos ya no sostienen «{k}». {r['valor']['es']}")
    json.dump(J, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    seccion = open(os.path.join(RAIZ, 'contenido', 'metodologia', '14c-registro.md'), encoding='utf-8').read()
    if not re.search(r'^oculta:\s*(true|s[ií])', seccion, re.M):   # la tabla se publica en Descargas cuando la sección es visible
        pd.DataFrame([dict(clave=k, la_sostiene=v['ok'], medida=v['valor']['es'], segunda_medida=v.get('segunda', {}).get('valor', {}).get('es', ''), segunda_coincide=v.get('segunda', {}).get('ok', '')) for k, v in J.items()]).to_csv(os.path.join(out, 'registro_afirmaciones.csv'), index=False)
    print(f"Registro de afirmaciones: {sum(v['ok'] for v in J.values())} de {len(PRUEBAS)} se sostienen; sin comprobar en esta corrida: {', '.join(falta) or 'ninguna'}")
    return J


if __name__ == '__main__':
    for k, v in calcular().items(): print(('  ' if v['ok'] else 'X ') + k, '|', v['valor']['es'], '||', ('' if v.get('segunda', {}).get('ok', True) else '[no coincide] ') + v.get('segunda', {}).get('valor', {}).get('es', '—'))
