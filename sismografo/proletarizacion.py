"""Proletarización y sobrepoblación relativa en la escala mundial (Lectura, «La crisis del capitalismo contemporáneo»; contratendencias, causa 4).

1. Mundo, en millones de personas (OIT, estimaciones modeladas): asalariados; ocupados por cuenta propia y en el trabajo familiar; y personas sin empleo que
   quieren uno («jobs gap»: desempleadas o no). Las dos últimas sumadas son la medida amplia de la sobrepoblación relativa que usa el mapa. Es una cota: entre
   quienes trabajan por cuenta propia hay también pequeños propietarios, y la subocupación de los asalariados queda fuera.
2. De dónde vienen los asalariados, los obreros productivos y el plustrabajo nuevos. En cada país, asalariados = población de 15 años o más × ocupados por
   habitante × asalariados por ocupado; obreros productivos = asalariados × parte productiva; y plustrabajo = obreros × horas × parte de la jornada laboral
   que es plustrabajo. El cambio se reparte entre los factores con el índice de Divisia en medias logarítmicas (LMDI), que no deja residuo, y se suma por países.

India: la OIT cuenta como trabajo por cuenta propia a los jornaleros eventuales, que según el criterio del mapa son asalariados (y productivos). Por eso
   los asalariados de India son aquí los ocupados de la OIT por la parte que no trabaja por cuenta propia ni para su familia en las encuestas del país: de 2000
   a 2011, la de WIOD, que se apoya en las NSS; desde 2012, la misma serie NSS y PLFS de la estimación central (horas_mundo.INDIA_CUENTA_PROPIA). La diferencia
   se suma a los asalariados del mundo y se resta de la cuenta propia.

Descarga de ILOSTAT una copia reducida (datos_cache/proletarizacion/); si la fuente falla, usa la guardada. Escribe site/data/proletarizacion.json y
resultados/proletarizacion_{mundo,descomposicion}.csv.
"""
import io, json, os, urllib.request
import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'proletarizacion')
VARIANTE = 'educación y salud públicas fuera'
URL = 'https://rplumber.ilo.org/data/indicator/?id={}&sex=SEX_T&format=.csv&timefrom=2000'
ESTATUS = {'STE_AGGREGATE_TOTAL': 'ocupados', 'STE_AGGREGATE_EES': 'asalariados', 'STE_ICSE93_3': 'cuenta_propia', 'STE_ICSE93_5': 'trabajo_familiar'}
FACTORES = ['poblacion', 'empleo', 'asalarizacion', 'parte_productiva', 'horas', 'explotacion']


def _oit(ident):
    q = urllib.request.Request(URL.format(ident), headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
    with urllib.request.urlopen(q, timeout=180) as r: return pd.read_csv(io.BytesIO(r.read()))


def descargar():
    e = _oit('EMP_2EMP_SEX_STE_NB_A'); e = e[e.classif1.isin(ESTATUS)].assign(serie=lambda d: d.classif1.map(ESTATUS))
    w = _oit('POP_2WAP_SEX_AGE_NB_A'); w = w[w.classif1 == 'AGE_YTHADULT_YGE15'].assign(serie='poblacion_15_mas')
    b = _oit('LUU_2LUX_SEX_NB_A').assign(serie='sin_empleo_que_quieren_uno'); u = _oit('UNE_2UNE_SEX_AGE_NB_A'); u = u[u.classif1 == 'AGE_YTHADULT_YGE15'].assign(serie='desempleados')
    d = pd.concat([x[['ref_area', 'time', 'serie', 'obs_value']] for x in (e, w, b, u)]).rename(columns={'ref_area': 'pais', 'time': 'anio', 'obs_value': 'miles'}).dropna()
    m = d[d.pais == 'X01']; p = d[d.serie.isin(['ocupados', 'asalariados', 'poblacion_15_mas']) & ~d.pais.str.startswith('X')]
    if m.serie.nunique() < 7 or p.pais.nunique() < 150: raise ValueError('ILOSTAT devolvió series incompletas')
    os.makedirs(CACHE, exist_ok=True)
    m.pivot_table(index='anio', columns='serie', values='miles').round(1).to_csv(os.path.join(CACHE, 'oit_mundo.csv'))
    p.pivot_table(index=['pais', 'anio'], columns='serie', values='miles').round(1).to_csv(os.path.join(CACHE, 'oit_paises.csv'))


def _india():
    """Asalariados de India, en miles, con los jornaleros eventuales; índice, el año."""
    from .horas_mundo import INDIA_CUENTA_PROPIA
    w = pd.read_excel(os.path.join(RAIZ, 'datos_cache', 'wiod_sea.xlsx'), sheet_name='DATA'); w = w[(w.country == 'IND') & w.variable.isin(['EMP', 'EMPE'])].groupby('variable')[list(range(2000, 2012))].sum()
    o = pd.read_csv(os.path.join(CACHE, 'oit_paises.csv')); o = o[o.pais == 'IND'].set_index('anio'); c = pd.concat([1 - w.loc['EMPE'] / w.loc['EMP'], pd.Series(INDIA_CUENTA_PROPIA)]).astype(float)
    return o.ocupados * (1 - c.reindex(o.index).interpolate(limit_area='inside').ffill())


def paises():
    """Ocupados, asalariados y población de 15 años o más por país y año (miles), con los jornaleros de India entre los asalariados."""
    d = pd.read_csv(os.path.join(CACHE, 'oit_paises.csv'), index_col=['pais', 'anio']); i = _india(); d.loc[[('IND', a) for a in i.index], 'asalariados'] = i.values.round(1); return d


def mundo():
    m = pd.read_csv(os.path.join(CACHE, 'oit_mundo.csv'), index_col=0); o = pd.read_csv(os.path.join(CACHE, 'oit_paises.csv')); o = o[o.pais == 'IND'].set_index('anio').asalariados
    j = (_india() - o).reindex(m.index); m['jornaleros_india'] = j; m['asalariados'] += j; m['cuenta_propia'] -= j; return m


def _media_log(a, b): return pd.Series(np.where(np.isclose(a, b), a, (a - b) / np.log(a / b)), a.index)


def descomponer(d, col, desde, hasta):
    """Reparte el cambio de la suma mundial de `col` entre sus factores. Sólo entran los países con todos los datos en los dos años."""
    n = {'asalariados': 3, 'obreros_mill': 4, 'plustrabajo_mill_h': 6}[col]; a, b = d.xs(desde, level='anio'), d.xs(hasta, level='anio')
    f = lambda x: pd.DataFrame(dict(poblacion=x.poblacion_15_mas, empleo=x.ocupados / x.poblacion_15_mas, asalarizacion=x.asalariados / x.ocupados, parte_productiva=x.obreros_mill / x.asalariados,
                                    horas=x.horas_mill / x.obreros_mill, explotacion=x.plustrabajo_mill_h / x.horas_mill)).iloc[:, :n]
    A, B = f(a).dropna(), f(b).dropna(); i = A.index.intersection(B.index); c = np.log(B.loc[i] / A.loc[i]).mul(_media_log(b.loc[i, col], a.loc[i, col]), axis=0).sum(); t = b.loc[i, col].sum() - a.loc[i, col].sum()
    return dict(medida=col, desde=desde, hasta=hasta, paises=len(i), parte_del_total_pct=round(100 * float(b.loc[i, col].sum() / b[col].sum()), 1), inicio=round(float(a.loc[i, col].sum()), 1), fin=round(float(b.loc[i, col].sum()), 1), **{k: round(100 * float(c[k]) / t, 1) for k in c.index})


def calcular(out=None, site=None, descarga=False):
    out, site = out or os.path.join(RAIZ, 'resultados'), site or os.path.join(RAIZ, 'site')
    if descarga:
        try: descargar()
        except Exception as e: print('OIT (proletarización): se usa la copia guardada', repr(e))  # noqa: BLE001
    p = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); p = p[p.variante == VARIANTE].set_index(['pais', 'anio'])[['obreros_mill', 'horas_mill', 'plustrabajo_mill_h']]; u = int(p.index.get_level_values('anio').max())
    m = mundo().loc[2000:u] / 1000
    m['sobrepoblacion'] = m.cuenta_propia + m.trabajo_familiar + m.sin_empleo_que_quieren_uno; m['sobrepoblacion_por_100_asalariados'] = 100 * m.sobrepoblacion / m.asalariados; m['asalariados_pct_ocupados'] = 100 * m.asalariados / m.ocupados
    m.round(2).to_csv(os.path.join(out, 'proletarizacion_mundo.csv'))
    d = (paises() / 1000).join(p, how='inner')
    D = pd.DataFrame([descomponer(d, c, a, b) for c in ('asalariados', 'obreros_mill', 'plustrabajo_mill_h') for a, b in ((2000, 2007), (2007, u), (2007, 2014), (2014, u))]); D.to_csv(os.path.join(out, 'proletarizacion_descomposicion.csv'), index=False)
    N = lambda v: None if pd.isna(v) else round(float(v), 1)
    J = [dict(anio=int(y), asalariados=N(r.asalariados), sobrepoblacion=N(r.sobrepoblacion)) for y, r in m.iterrows()]
    json.dump(J, open(os.path.join(site, 'data', 'proletarizacion.json'), 'w', encoding='utf-8'), separators=(',', ':'), allow_nan=False)
    return m, D


if __name__ == '__main__':
    import sys
    m, D = calcular(descarga='--descarga' in sys.argv); print(m.round(1).to_string()); print(D.to_string())
