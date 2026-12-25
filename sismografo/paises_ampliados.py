"""Panel ampliado: economías de la base TiM de la OCDE que no están en WIOD (F3e, nov. 2026).

La masa mundial en horas se mide en 42 países: los de WIOD (2000–2014), encadenados después con la OCDE, la OIT, la ONU
y TiM. La base TiM 2025 de la OCDE (empleo, remuneración del trabajo y valor agregado por rama, 2000–2022) cubre además
otras 37 economías, entre ellas Pakistán, Nigeria, Vietnam, Filipinas, Tailandia, Egipto, Bangladés, Colombia,
Argentina, Sudáfrica y Malasia. Este módulo las mide con el mismo criterio por ramas, sin un nivel WIOD al que
encadenarlas: el nivel de e es el que dan TiM y la OIT.

Para cada economía c, año y, sección CIIU rev. 4 j:
  ocupados_j      TiM (EMPN); si TiM no trae empleo, estructura por sección de la OIT (EMP_TEMP) × ocupación total
                  modelada de la OIT
  s_j             asalariados / ocupados de la sección (OIT, encuesta de fuerza de trabajo, una sola fuente,
                  interpolada); si no hay datos por sección, la proporción total modelada de la OIT en todas
  v               Σ_productivas LABR_j · peso productivo_j          (LABR de TiM: remuneración de los asalariados)
  cp_j            LABR_j · (1 − s_j) / s_j, con tope en VA_j − LABR_j  (ingreso laboral imputado a los no asalariados
                  con el salario medio de los asalariados de su sección: la misma regla que en la OCDE)
  pv              Σ_mercado VA_j − Σ_mercado cp_j − v
  N               Σ_productivas ocupados_j · s_j · peso productivo_j
  H               N × horas semanales por ocupado (OIT, HOW_TEMP) × 52; sin dato, la mediana de las demás economías
Mismo criterio de ramas que tim_ramas.py (circulación G, K y la parte improductiva de M; fuera L, O, T; P y Q en dos
variantes). Donde la remuneración de TiM ya incluye el ingreso de los cuentapropistas (remuneración / VA mayor que la participación
del trabajo de la OIT: Vietnam, Congo RD, Santo Tomé), v = Σ_productivas LABR_j · s_j · peso y cp_j = LABR_j · (1 − s_j).
Depreciación: PWT (δ·K/Y) atribuida a la producción capitalista en proporción a su valor agregado: r = (δK/Y) · (1 + e).
Tope: ninguna economía nueva puede tener una e mayor que la máxima de los 42 países medidos ese año (se aplica en
horas_mundo, donde se conoce la central). Después de 2022 se extiende como la central: e con la participación del
trabajo de la OIT, N con los asalariados modelados de la OIT y las horas con la OIT.

Advertencia (igual que en India): donde el trabajo por cuenta propia es masivo y de bajos ingresos, imputarle el
salario medio de los asalariados sobrestima su ingreso y subestima e. Por eso el panel ampliado se publica aparte de
la estimación central, con su efecto sobre la masa mundial, hasta que el autor decida si lo incorpora.
"""
import os
import numpy as np, pandas as pd

from sismografo import tim_ramas
from sismografo.horas_mundo import VARIANTES, _ilo, _serie_anual, _pwt_dep

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR_ILO = os.path.join(RAIZ, 'datos_cache', 'ilo')
SECC = tim_ramas.SECC
CIRC, FUERA, PUB = tim_ramas.CIRC, tim_ramas.FUERA, tim_ramas.PUB
# economías de TiM fuera de WIOD (Taiwán está en WIOD y queda excluido por anomalías; G20 es un agregado)
NUEVOS = ['AGO', 'ARE', 'ARG', 'BGD', 'BLR', 'BRN', 'CHL', 'CIV', 'CMR', 'COD', 'COL', 'CRI', 'EGY', 'HKG', 'ISL', 'ISR',
          'JOR', 'KAZ', 'KHM', 'LAO', 'MAR', 'MMR', 'MYS', 'NGA', 'NZL', 'PAK', 'PER', 'PHL', 'SAU', 'SEN', 'SGP', 'STP',
          'THA', 'TUN', 'UKR', 'VNM', 'ZAF']
# Economías cuya remuneración en TiM ya incluye el ingreso laboral de los cuentapropistas: se detectan porque la
# remuneración / valor agregado supera la participación total del trabajo que estima la OIT (que imputa ese ingreso).
# Con los datos de 2026 son Vietnam, Congo (RD) y Santo Tomé y Príncipe.
def _ingreso_completo(c, g_tot):
    ls = _ilo(c, 'LAP_2GDP_NOC_RT_A', DIR_ILO)
    if ls.empty or g_tot.empty: return False
    a = g_tot[(g_tot.anio >= 2010) & (g_tot.VA_musd > 0)]
    if a.empty: return False
    labr = float((a.LABR_musd / a.VA_musd).median())
    lsv = float(ls[(ls.time >= 2010) & (ls.time <= 2022)].obs_value.median()) / 100
    return np.isfinite(lsv) and labr > lsv
HASTA = 2025


def _secciones_ilo(c, ind):
    d = _ilo(c, ind, DIR_ILO)
    if d.empty or 'classif1' not in d: return None
    d = d[d.classif1.astype(str).str.match(r'ECO_ISIC4_[A-U]$')].copy()
    if d.empty: return None
    d['sec'] = d.classif1.str[-1]
    f = d.groupby('source').time.nunique().idxmax()
    return d[d.source == f].pivot_table(index='time', columns='sec', values='obs_value').reindex(columns=SECC)


def _modelada(c, anios):
    m = _ilo(c, 'EMP_2EMP_SEX_STE_NB_A', DIR_ILO)
    if m.empty: return None, None
    m = m.pivot_table(index='time', columns='classif1', values='obs_value')
    tot = _serie_anual(m['STE_AGGREGATE_TOTAL'], anios) if 'STE_AGGREGATE_TOTAL' in m else None
    ees = _serie_anual(m['STE_AGGREGATE_EES'], anios) if 'STE_AGGREGATE_EES' in m else None
    return tot, ees


# Semana media de los ocupados, en horas. Fuera de estos valores hay un error de la fuente: la OIT publica 3,9 horas
# semanales para Bielorrusia en 2025, frente a 39,1 en 2024 (revisión del 25 dic. 2026).
HORAS_POSIBLES = (15, 80)


def _horas(c, anios):
    h = _ilo(c, 'HOW_TEMP_SEX_ECO_NB_A', DIR_ILO)
    if h.empty or 'classif1' not in h: return None
    hh = h[h.classif1.isin(['ECO_SECTOR_TOTAL', 'ECO_AGGREGATE_TOTAL'])]
    if hh.empty: return None
    s = hh.groupby('time').obs_value.mean()
    s = s[s.between(*HORAS_POSIBLES)]   # un dato imposible es un error de la fuente: se usa el año válido más cercano
    if s.empty: return None
    s = s.reindex(sorted(set(s.index) | set(anios))).interpolate(method='index', limit_area='inside').ffill().bfill()
    return s.reindex(anios)


def _llenar(df, anios):
    df = df.reindex(sorted(set(df.index) | set(anios)))
    return df.interpolate(method='index', limit_area='inside').ffill().bfill().reindex(anios)


def calcular(dir_datos):
    """Filas país-año en el formato de mundo_horas_paises (variantes 'productivas' y 'fuera'), 2000–HASTA."""
    if not os.path.exists(tim_ramas.FN): return pd.DataFrame(), pd.DataFrame()
    d = pd.read_csv(tim_ramas.FN)
    fm = pd.read_csv(tim_ramas.FN_M).set_index('pais').phi_M if os.path.exists(tim_ramas.FN_M) else pd.Series(dtype=float)
    dep = _pwt_dep(dir_datos)
    anios_tim = list(range(2000, 2023)); anios = list(range(2000, HASTA + 1))
    filas, diag = [], []
    horas_conocidas = {}
    for c in NUEVOS:
        h = _horas(c, anios)
        if h is not None and h.notna().all(): horas_conocidas[c] = h
    h_med = pd.concat(horas_conocidas.values(), axis=1).median(axis=1) if horas_conocidas else pd.Series(42.0, index=anios)
    for c in NUEVOS:
        g0 = d[(d.pais == c) & d.actividad.isin(SECC)]
        if g0.empty: continue
        completo = _ingreso_completo(c, d[(d.pais == c) & (d.actividad == '_T')])
        tot_mod, ees_mod = _modelada(c, anios)
        # proporción de asalariados por sección
        Sx = _secciones_ilo(c, 'EES_TEES_SEX_ECO_NB_A'); Ox = _secciones_ilo(c, 'EMP_TEMP_SEX_ECO_NB_A')
        if Sx is not None and Ox is not None:
            S = _llenar((Sx / Ox.replace(0, np.nan)).clip(upper=1.0), anios); fuente_s = 'OIT por sección'
        elif tot_mod is not None and ees_mod is not None:
            S = pd.DataFrame({k: (ees_mod / tot_mod).clip(upper=1.0) for k in SECC}); fuente_s = 'OIT modelada (total)'
        else:
            continue
        # empleo por sección: TiM, o estructura OIT × ocupación modelada
        E_tim = g0.pivot_table(index='anio', columns='actividad', values='EMPN_miles').reindex(columns=SECC)
        tiene_emp = E_tim.sum(axis=1).gt(0).sum() >= 10
        if tiene_emp:
            E = _llenar(E_tim.where(E_tim.sum(axis=1) > 0), anios_tim); fuente_n = 'TiM (ocupados) × OIT (asalariados)'
        elif Ox is not None and tot_mod is not None:
            est = _llenar(Ox.div(Ox.sum(axis=1), axis=0), anios_tim)
            E = est.mul(tot_mod.reindex(anios_tim), axis=0); fuente_n = 'OIT (estructura por sección × ocupación modelada)'
        else:
            continue
        H_sem = horas_conocidas.get(c, h_med); fuente_h = 'OIT' if c in horas_conocidas else 'mediana de las economías nuevas'
        phi_m = float(fm.get(c, fm.median() if len(fm) else 0.45))
        dser = dep[c] if c in dep else None
        base = {}
        for y, g in g0.groupby('anio'):
            g = g.set_index('actividad').reindex(SECC).fillna(0.0)
            if g.VA_musd.sum() <= 0 or y not in S.index or y not in E.index: continue
            sv = S.loc[y].reindex(SECC)
            sv = sv.fillna(float(np.nanmedian(sv.values)) if sv.notna().any() else 1.0).clip(lower=0.02)
            emp = E.loc[y].reindex(SECC).fillna(0.0)
            if completo:
                cp_j = g.LABR_musd * (1 - sv); lab_asal = g.LABR_musd * sv
            else:
                cp_j = np.minimum((g.LABR_musd * (1 - sv) / sv).clip(lower=0), (g.VA_musd - g.LABR_musd).clip(lower=0))
                lab_asal = g.LABR_musd
            dd = float(dser.reindex(range(1990, y + 1)).ffill().get(y, np.nan)) if dser is not None else np.nan
            for variante, publicas_prod in VARIANTES:
                fuera = FUERA + ([] if publicas_prod else PUB)
                mercado = [k for k in SECC if k not in fuera]
                peso = pd.Series(1.0, index=SECC); peso[CIRC + fuera] = 0.0; peso['M'] = phi_m
                v = float((lab_asal * peso).sum())
                cp = float(cp_j[mercado].sum()); vam = float(g.VA_musd[mercado].sum())
                pv = vam - cp - v
                N = float((emp * sv * peso).sum()) / 1000          # millones
                if not (v > 0 and N > 0): continue
                e = pv / v
                if not 0 < e < 8: continue
                Hh = N * float(H_sem.get(y, np.nan)) * 52          # millones de horas
                # depreciación atribuida a la producción capitalista en proporción a su parte del valor agregado de
                # mercado (pv + v): la depreciación de la PWT es la de toda la economía, también la del capital de los
                # cuentapropistas, masivo en estas economías
                r = dd * (1 + e) if np.isfinite(dd) else np.nan
                fila = dict(variante=variante, pais=c, anio=int(y), obreros_mill=N, horas_mill=Hh, e=e, r=r, cp_v=cp / v,
                            dep_pib=dd, china_estimada=False, extension=False, fuente_e='TiM 2025 (panel ampliado)',
                            fuente_obreros=fuente_n + f'; s: {fuente_s}', fuente_horas=fuente_h,
                            fuente_r='PWT (δ·K/Y × (1 + e), VA capitalista)', panel='ampliado')
                filas.append(fila); base[(variante, int(y))] = fila
        # extensión 2023–HASTA, como la central (participación del trabajo, asalariados modelados, horas OIT)
        ultimo = max((y for (_, y) in base), default=None)
        if ultimo is None: continue
        ls = _ilo(c, 'LAP_2GDP_NOC_RT_A', DIR_ILO)
        LS = _serie_anual(ls.set_index('time')['obs_value'] / 100, anios) if not ls.empty else None
        for variante, _ in VARIANTES:
            b = base.get((variante, ultimo))
            if b is None: continue
            for y in range(ultimo + 1, HASTA + 1):
                if LS is not None and np.isfinite(LS.get(y, np.nan)) and np.isfinite(LS.get(ultimo, np.nan)):
                    e = b['e'] * ((1 - LS[y]) / LS[y]) / ((1 - LS[ultimo]) / LS[ultimo])
                else:
                    e = b['e']
                kN = float(ees_mod[y] / ees_mod[ultimo]) if ees_mod is not None and np.isfinite(ees_mod.get(y, np.nan)) else 1.0
                kH = float(H_sem.get(y, np.nan) / H_sem.get(ultimo, np.nan)) if np.isfinite(H_sem.get(y, np.nan)) else 1.0
                dd = b['dep_pib']
                filas.append(dict(b, anio=y, obreros_mill=b['obreros_mill'] * kN, horas_mill=b['horas_mill'] * kN * kH, e=e,
                                  r=dd * (1 + e) if np.isfinite(dd) else np.nan, extension=True,
                                  fuente_e='OIT (participación del trabajo)'))
        x = [f for f in filas if f['pais'] == c and f['variante'] == VARIANTES[1][0] and f['anio'] == 2019]
        if x:
            diag.append(dict(pais=c, e_2019=round(x[0]['e'], 2), obreros_mill_2019=round(x[0]['obreros_mill'], 2),
                             horas_semana=round(float(H_sem.get(2019, np.nan)), 1), fuente_s=fuente_s, fuente_n=fuente_n,
                             fuente_horas=fuente_h, cp_v=round(x[0]['cp_v'], 2), ingreso_completo=completo))
    X = _completar(pd.DataFrame(filas))
    D = pd.DataFrame(diag)
    if not D.empty: D = D[D.pais.isin(X.pais.unique())]
    return X, D


MIN_ANIOS = 15   # años válidos de TiM (2000–2022) para incluir una economía


def _completar(X):
    """Panel balanceado: una economía entra si tiene al menos MIN_ANIOS años válidos de TiM; los años que faltan
    (e fuera de rango o sin datos) se interpolan dentro del país y, en los extremos, se mantiene el valor más cercano.
    Así la suma mundial no salta cuando una economía entra o sale de la muestra."""
    if X.empty: return X
    validos = X[~X.extension].groupby(['pais', 'variante']).anio.nunique().groupby('pais').min()
    X = X[X.pais.isin(validos[validos >= MIN_ANIOS].index)]
    num = ['obreros_mill', 'horas_mill', 'e', 'r', 'cp_v', 'dep_pib']
    out = []
    for (c, var), g in X.groupby(['pais', 'variante']):
        g = g.set_index('anio').sort_index()
        todos = range(2000, HASTA + 1)
        faltan = [y for y in todos if y not in g.index]
        h = g.reindex(todos)
        h[num] = h[num].interpolate(method='index', limit_area='inside').ffill().bfill()
        for k in [k for k in g.columns if k not in num]:
            h[k] = h[k].ffill().bfill()
        if faltan:
            h.loc[faltan, 'fuente_e'] = 'interpolada (dato TiM fuera de rango o ausente)'
        out.append(h.reset_index().rename(columns={'index': 'anio'}))
    return pd.concat(out, ignore_index=True)
