"""Economías del resto del mundo fuera de las 77 (5 dic. 2026, decisión del autor): primero África subsahariana, Asia
central y Oriente Medio; después, todas las demás.

Las 77 economías de la estimación central (42 de WIOD y 35 de la base TiM de la OCDE) se miden por ramas. Para las
economías de África subsahariana, Asia central y Oriente Medio (con el norte de África y Afganistán, según la región
del Banco Mundial) que no tienen tablas por rama, el mapa usa una medición agregada con las estimaciones modeladas de
la OIT, calibrada con las 35 economías de TiM, que son las más parecidas:

  asalariados       OIT, asalariados modelados (EMP_2EMP_SEX_STE_NB_A, STE_AGGREGATE_EES)
  N                 asalariados × f, con f = asalariados productivos / asalariados totales, mediana de las economías de
                    TiM de la misma región del Banco Mundial (si hay al menos tres) o de todas, por año y variante
  e                 k × (1 − LS) / LS, con LS = participación del trabajo de la OIT (LAP_2GDP_NOC_RT_A, que imputa el
                    ingreso laboral de los cuentapropistas) y k = mediana, en las economías de TiM, de la e por ramas
                    sobre la e agregada de su propia participación del trabajo, por año y variante
  horas             N × horas anuales por asalariado productivo (mediana de las economías de TiM de cada año)
  r                 PWT (δ·K/Y) × (1 + e); sin dato de la PWT, la mediana de δ·K/Y de las economías de TiM
La participación del trabajo modelada de la OIT empieza en 2004; en 2000–2003 se usa la de 2004 (en las economías nuevas
y en la calibración). Como en las economías de TiM, la e no puede superar la máxima de los 42 países medidos ese año (se aplica en
horas_mundo). Es una medición mucho más gruesa que la de las 77: no distingue ramas, y la parte productiva de los
asalariados y la relación entre la e por ramas y la agregada se toman de otras economías.
"""
import os
import numpy as np, pandas as pd

from sismografo.horas_mundo import VARIANTES, _ilo, _serie_anual, _pwt_dep

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR_ILO = os.path.join(RAIZ, 'datos_cache', 'ilo')
GRUPOS = os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv')
ASIA_CENTRAL = ['KAZ', 'KGZ', 'TJK', 'TKM', 'UZB']
CAL_ASIA_CENTRAL = ['KAZ', 'BLR', 'UKR']   # economías postsoviéticas de TiM con que se calibra Asia central
HASTA = 2025
MIN_ASAL = 0.05   # millones: se omiten las economías con menos de 50 mil asalariados (microestados)


REGIONES = {'Sub-Saharan Africa': 'África subsahariana', 'Latin America & Caribbean': 'América Latina y el Caribe',
            'East Asia & Pacific': 'Asia oriental y el Pacífico', 'South Asia': 'Asia del Sur',
            'Europe & Central Asia': 'Europa', 'North America': 'América del Norte'}


def candidatos():
    """Todas las economías del mundo según la clasificación del Banco Mundial (sin agregados), con su región del mapa.
    Desde el 5 dic. 2026 (decisión del autor), no sólo África subsahariana, Asia central y Oriente Medio."""
    g = pd.read_csv(GRUPOS)
    g['region'] = g.region.astype(str).str.strip()
    g = g[(g.ingreso != 'Aggregates') & g.region.ne('') & g.region.ne('nan')]
    out = {}
    for c, r in zip(g.iso3, g.region):
        if c in ASIA_CENTRAL: out[c] = 'Asia central'
        elif r.startswith('Middle East'): out[c] = 'Oriente Medio y norte de África'
        elif r in REGIONES: out[c] = REGIONES[r]
    return out


def _ees(c, anios):
    m = _ilo(c, 'EMP_2EMP_SEX_STE_NB_A', DIR_ILO)
    if m.empty or 'classif1' not in m: return None
    m = m[m.classif1 == 'STE_AGGREGATE_EES'].set_index('time').obs_value
    return _serie_anual(m, anios) / 1000 if len(m) else None   # millones


def _ls(c, anios):
    d = _ilo(c, 'LAP_2GDP_NOC_RT_A', DIR_ILO)
    if d.empty: return None
    return _serie_anual(d.set_index('time').obs_value / 100, anios)


def calcular(dir_datos, X_amp, existentes):
    """Filas país-año en el formato de mundo_horas_paises (dos variantes), para las economías de las tres regiones que
    no están en `existentes`. X_amp: filas de las economías de TiM (calibración)."""
    if X_amp is None or X_amp.empty: return pd.DataFrame(), pd.DataFrame()
    anios = list(range(2000, HASTA + 1))
    g = pd.read_csv(GRUPOS); g['region'] = g.region.astype(str).str.strip(); reg_wb = g.set_index('iso3').region
    dep = _pwt_dep(dir_datos)
    # calibración con las economías de TiM: f (productivos / asalariados), k (e por ramas / e agregada), horas por N
    cal = []
    for c in X_amp.pais.unique():
        ees, ls = _ees(c, anios), _ls(c, anios)
        if ees is None or ls is None: continue
        ls = ls.bfill()   # la participación del trabajo de la OIT empieza en 2004: antes se mantiene la de 2004
        for r in X_amp[X_amp.pais == c].itertuples():
            y = int(r.anio)
            if y not in ees.index or not np.isfinite(ees[y]) or not np.isfinite(ls.get(y, np.nan)) or ees[y] <= 0: continue
            e_ls = (1 - ls[y]) / ls[y]
            cal.append(dict(pais=c, region=reg_wb.get(c, ''), variante=r.variante, anio=y, f=r.obreros_mill / ees[y],
                            k=r.e / e_ls if e_ls > 0 else np.nan, h=r.horas_mill / r.obreros_mill, d=r.dep_pib))
    C = pd.DataFrame(cal)
    if C.empty: return pd.DataFrame(), pd.DataFrame()
    C = C[(C.f > 0) & (C.f <= 1.2) & C.k.between(0.1, 10)]
    glob = C.groupby(['variante', 'anio'])[['f', 'k', 'h', 'd']].median()
    # Asia central (5 dic. 2026): calibrada con las economías postsoviéticas de TiM (Kazajistán, Bielorrusia, Ucrania), no
    # con la región «Europa y Asia central» del Banco Mundial (que incluye Islandia); f, k, horas y δK/Y de ese grupo
    cal_ac = C[C.pais.isin(CAL_ASIA_CENTRAL)].groupby(['variante', 'anio'])[['f', 'k', 'h', 'd']].median()
    n_ac = C[C.pais.isin(CAL_ASIA_CENTRAL)].groupby(['variante', 'anio']).pais.nunique()
    porreg = C.groupby(['region', 'variante', 'anio'])[['f']].agg(['median', 'count'])
    filas, diag = [], []
    for c, region in candidatos().items():
        if c in existentes: continue
        ees, ls = _ees(c, anios), _ls(c, anios)
        if ees is None or ls is None or not np.isfinite(ees).any() or not np.isfinite(ls).any(): continue
        if float(np.nanmax(ees.values)) < MIN_ASAL: continue
        ees = ees.ffill().bfill(); ls = ls.ffill().bfill()
        dser = dep[c] if c in dep else None
        rw = reg_wb.get(c, '')
        for variante, _ in VARIANTES:
            for y in anios:
                if (variante, y) not in glob.index: continue
                gg = glob.loc[(variante, y)]
                f = gg.f; fuente_f = 'mediana de las economías de TiM'
                key = (rw, variante, y)
                if region == 'Asia central' and (variante, y) in cal_ac.index and n_ac.get((variante, y), 0) >= 3:
                    gg = cal_ac.loc[(variante, y)]; f = gg.f
                    fuente_f = 'mediana de Kazajistán, Bielorrusia y Ucrania (TiM)'
                elif key in porreg.index and porreg.loc[key][('f', 'count')] >= 3:
                    f = porreg.loc[key][('f', 'median')]; fuente_f = 'mediana de las economías de TiM de la región'
                e = gg.k * (1 - ls[y]) / ls[y]
                N = ees[y] * f
                H = N * gg.h
                dd = float(dser.reindex(range(1990, y + 1)).ffill().get(y, np.nan)) if dser is not None else np.nan
                fuente_r = 'PWT (δ·K/Y × (1 + e), VA capitalista)'
                if not np.isfinite(dd): dd = gg.d; fuente_r = 'mediana de δ·K/Y de las economías de TiM'
                if not (N > 0 and e > 0): continue
                filas.append(dict(variante=variante, pais=c, anio=y, obreros_mill=N, horas_mill=H, e=e, r=dd * (1 + e),
                                  cp_v=np.nan, dep_pib=dd, china_estimada=False, extension=False,
                                  fuente_e='OIT (participación del trabajo × k de las economías de TiM)',
                                  fuente_obreros=f'OIT (asalariados modelados) × {fuente_f}',
                                  fuente_horas='mediana de las economías de TiM', fuente_r=fuente_r, panel='agregado',
                                  region_mapa=region))
        x = [f_ for f_ in filas if f_['pais'] == c and f_['anio'] == 2019 and f_['variante'] == VARIANTES[1][0]]
        if x:
            diag.append(dict(pais=c, region=region, asalariados_mill_2019=round(float(ees[2019]), 2),
                             productivos_mill_2019=round(x[0]['obreros_mill'], 2), ls_2019=round(float(ls[2019]), 3),
                             e_2019=round(x[0]['e'], 2)))
    return pd.DataFrame(filas), pd.DataFrame(diag)
