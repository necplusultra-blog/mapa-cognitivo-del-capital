"""India por ramas con KLEMS (5 dic. 2026): el ingreso laboral de los cuentapropistas, medido.

Problema que resuelve. Las cuentas nacionales de India (ONU, tabla 2.6) publican el ingreso mixto sólo para la
agricultura; en las demás ramas, el ingreso de los trabajadores por cuenta propia queda dentro del excedente, y con él
el plusvalor queda inflado. TiM lo imputa con el salario medio de los asalariados, lo que sobrestima el ingreso de
unos cuentapropistas con ingresos muy inferiores (sensibilidad del sitio). La base India KLEMS del Banco de la Reserva
de India (versión de julio de 2024, 27 ramas, 1980-81 a 2022-23; archivo entregado por Pablo el 5 dic.) publica la
participación del trabajo en el valor agregado de cada rama, LS = (remuneración + α · ingreso mixto) / VA, donde α, la
parte laboral del ingreso mixto, se estima con los salarios y los días de trabajo de las encuestas de empleo
(NSS y PLFS; manual de datos, cap. 7).

Método, por año fiscal (2011 = 2011-12) y por sección CIIU rev. 4 de la ONU:
  ingreso laboral de los cuentapropistas  cp_s = max(VA_s · LS_g − remuneración_s, 0), con LS_g la participación del
                                          trabajo de KLEMS del grupo g al que pertenece la sección
  v  = Σ_productivas remuneración;  pv = Σ_mercado VA − Σ_mercado cp − v;  e = pv / v
  r  = Σ_mercado consumo de capital fijo / v (ONU)
Mismas ramas productivas, de mercado y variantes de educación y salud que un_ramas.py. La serie de la ONU con base
2011-12 termina en 2020-21; la siguiente (2022-23 en adelante) tiene otra base y un nivel muy distinto. Para 2021 y
2022 se usa la estructura de 2020 (VA por sección y remuneración / ingreso laboral de cada sección) y sólo cambia la
participación del trabajo de KLEMS. Después de 2022, la extensión agregada de la OIT, como antes. La serie se encadena
al nivel WIOD de 2014 (horas_mundo.combinar_un).
"""
import os

import numpy as np, pandas as pd

from sismografo import un_ramas

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVO = os.path.join(RAIZ, 'datos_cache', 'externo', 'india_klems_2024.xlsx')
# ramas de KLEMS (CIIU rev. 3) → grupos de secciones CIIU rev. 4 de la ONU
K2G = {'AtB': 'A', 'C': 'B', 'E': 'DE', 'F': 'F', 'G': 'G', 'H': 'I', '60t63': 'H', '64': 'J', 'J': 'K',
       '71t74': 'MN', 'L': 'O', 'M': 'P', 'N': 'Q', '70+O+P': 'LRST',
       **{c: 'C' for c in ('15t16', '17t19', '20', '21t22', '23', '24', '25', '26', '27t28', '29', '30t33', '34t35', '36t37')}}
S2G = {'A': 'A', 'B': 'B', 'C': 'C', 'D': 'DE', 'E': 'DE', 'F': 'F', 'G': 'G', 'H': 'H', 'I': 'I', 'J': 'J', 'K': 'K',
       'L': 'LRST', 'M': 'MN', 'N': 'MN', 'O': 'O', 'P': 'P', 'Q': 'Q', 'R': 'LRST', 'S': 'LRST', 'T': 'LRST', 'U': 'LRST'}
SERIE_ONU = 1000.0   # base 2011-12
PUENTE = (2021, 2022)


def participaciones():
    """Participación del trabajo por grupo y año (ponderada por el VA de KLEMS). None si el archivo no es válido."""
    if not os.path.exists(ARCHIVO): return None
    try:
        x = pd.read_excel(ARCHIVO, sheet_name=['VA', 'LSH_va'], header=1)
    except Exception:  # noqa: BLE001  (p. ej. una página HTML guardada como .xlsx)
        return None
    va = x['VA'].set_index('Industry code'); ls = x['LSH_va'].set_index('Industry code')
    anios = [c for c in va.columns if isinstance(c, str) and len(c) == 7 and c[4] == '-']
    filas = []
    for a in anios:
        num, den = {}, {}
        for k, g in K2G.items():
            if k in va.index and k in ls.index and pd.notna(ls.at[k, a]):
                num[g] = num.get(g, 0) + va.at[k, a] * ls.at[k, a]; den[g] = den.get(g, 0) + va.at[k, a]
        filas += [dict(anio=int(a[:4]), grupo=g, ls=num[g] / den[g]) for g in num if den[g] > 0]
    return pd.DataFrame(filas).pivot(index='anio', columns='grupo', values='ls') if filas else None


def calcular(wiod):
    """Filas en el formato de un_ramas.calcular para India (segmento 'KLEMS') y diagnóstico ONU frente a KLEMS."""
    LS = participaciones()
    fn = os.path.join(RAIZ, 'datos_cache', 'externo', 'un_206_ind.zip')
    if LS is None or not os.path.exists(fn): return pd.DataFrame(), pd.DataFrame()
    d = un_ramas._leer(fn)
    d = d[d.Series == SERIE_ONU]
    P = d.pivot_table(index=['anio', 's'], columns='item', values='valor', aggfunc='sum')
    try:
        m = wiod['VA'].loc['IND'].reindex(['M69_M70', 'M71', 'M72', 'M73', 'M74_M75'])[2014]
        fM = float((m['M69_M70'] + m['M73']) / m.sum())
    except Exception:  # noqa: BLE001
        fM = 0.3
    secc = un_ramas.SECC
    anios_onu = sorted(P.index.get_level_values(0).unique())
    ult = max(a for a in anios_onu if a in LS.index)
    filas, diag = [], []
    for variante, publicas_prod in (('educación y salud productivas', True), ('educación y salud fuera', False)):
        fuera = un_ramas.FUERA + ([] if publicas_prod else un_ramas.PUB)
        improd = un_ramas.IMPROD + fuera
        merc = [s for s in secc if s not in fuera]
        peso = pd.Series({s: 0.0 if s in improd else 1.0 for s in secc}); peso['M'] = 1 - fM
        for y in [a for a in anios_onu if a in LS.index] + [a for a in PUENTE if a in LS.index and a > ult]:
            puente = y > ult
            g = P.loc[ult if puente else y].reindex(secc).fillna({'va': 0, 'comp': 0})
            ls_s = pd.Series({s: LS.at[y, S2G[s]] if S2G[s] in LS.columns else np.nan for s in secc})
            if puente:   # estructura de 2020: remuneración / ingreso laboral constante por sección
                ls0 = pd.Series({s: LS.at[ult, S2G[s]] if S2G[s] in LS.columns else np.nan for s in secc})
                comp = g.comp * (ls_s / ls0).fillna(1)
            else:
                comp = g.comp
            cp = (g.va * ls_s - comp).clip(lower=0).fillna(0)
            v = float((comp * peso).sum())
            pv = float(g.loc[merc, 'va'].sum() - cp[merc].sum()) - v
            cfc = float(g.loc[merc, 'cfc'].fillna(0).sum()) if 'cfc' in g and not puente else np.nan
            if v <= 0: continue
            filas.append(dict(pais='IND', variante=variante, segmento='KLEMS', anio=int(y), v=v, pv=pv, e=pv / v,
                              r=cfc / v if not np.isnan(cfc) else np.nan, ingreso_mixto=True))
            if variante == 'educación y salud fuera':
                mixto = float(g.loc[merc, 'mixto'].fillna(0).sum()) if 'mixto' in g else 0.0
                diag.append(dict(anio=int(y), e_klems=pv / v, e_onu_sin_klems=np.nan if puente else (float(g.loc[merc, 'va'].sum()) - mixto - v) / v,
                                 cuentapropistas_pct_va_mercado=float(cp[merc].sum() / g.loc[merc, 'va'].sum() * 100),
                                 puente_estructura_2020=puente))
    return pd.DataFrame(filas), pd.DataFrame(diag)
