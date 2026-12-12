"""Salud mental, suicidio y capitalismo (12 dic. 2026; decisiones de Pablo).

Pablo pidió cuatro piezas: suicidio por país (OMS), depresión y ansiedad (IHME), jornadas largas y estrés laboral, y
el cruce con la explotación. Marco (Pablo): manifestación fenoménica, sin afirmar causalidad país por país, indicando
que hay una constitución social de la enfermedad mental: la explotación no explica todo el fenómeno de la llamada
enfermedad mental, pero sin ella no se entiende nada.

Fuentes:
  - OMS, Global Health Estimates, vía Banco Mundial: tasa de mortalidad por suicidio por 100.000 habitantes, total,
    hombres y mujeres (SH.STA.SUIC.P5, .MA.P5, .FE.P5), 2000–2021;
  - OIT, ILOSTAT: ocupados por horas semanales efectivamente trabajadas (EMP_TEMP_SEX_HOW_NB_A): parte que trabaja
    49 horas o más;
  - IHME, GBD 2023 (si está la descarga): prevalencia de los trastornos depresivos y de ansiedad
    (datos_cache/salud_mental/ihme_gbd2023_salud_mental.csv);
  - OMS y OIT (Pega et al., 2021): muertes atribuibles a jornadas de 55 horas o más (cifra mundial de 2016);
  - estimación central del mapa (data/globo.json): tasa de plusvalor en horas por país.
"""
import json, os, time, urllib.request
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'salud_mental')
WBF = os.path.join(DIR, 'banco_mundial_suicidio.csv')
ILOF = os.path.join(DIR, 'oit_horas_semanales.csv')
IHMEF = os.path.join(DIR, 'ihme_gbd2023_salud_mental.csv')
IND = {'SH.STA.SUIC.P5': 'suicidio', 'SH.STA.SUIC.MA.P5': 'suicidio_hombres', 'SH.STA.SUIC.FE.P5': 'suicidio_mujeres'}


def _get(url, intentos=4, espera=120):
    for k in range(intentos):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=espera) as r:
                return r.read()
        except Exception:  # noqa: BLE001
            if k == intentos - 1: raise
            time.sleep(10 * (k + 1))


def descargar():
    os.makedirs(DIR, exist_ok=True)
    try:
        filas = []
        for ind, n in IND.items():
            for x in json.loads(_get(f'https://api.worldbank.org/v2/country/all/indicator/{ind}?format=json&per_page=20000&date=2000:2026'))[1] or []:
                if x['value'] is not None and x.get('countryiso3code'):
                    filas.append(dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=n, valor=float(x['value'])))
        pd.DataFrame(filas).to_csv(WBF, index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('Banco Mundial (suicidio): se usa la copia guardada', repr(e))
    try:
        import io
        D = pd.read_csv(io.BytesIO(_get('https://rplumber.ilo.org/data/indicator/?id=EMP_TEMP_SEX_HOW_NB_A&sex=SEX_T&format=.csv&timefrom=2010', intentos=1, espera=90)))
        D = D[D.classif1.isin(['HOW_BANDS_TOTAL', 'HOW_BANDS_HGE49'])].pivot_table(index=['ref_area', 'time'], columns='classif1', values='obs_value').reset_index()
        D.columns = ['iso3', 'anio', 'ocupados_49mas_mil', 'ocupados_mil']
        D.to_csv(ILOF, index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('OIT (horas): se usa la copia guardada', repr(e))


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    if descarga or not os.path.exists(WBF): descargar()
    W = pd.read_csv(WBF).pivot_table(index=['iso3', 'anio'], columns='serie', values='valor').reset_index()
    H = pd.read_csv(ILOF); H['pct_49mas'] = H.ocupados_49mas_mil / H.ocupados_mil * 100
    grupos = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    agregados = set(grupos[grupos.ingreso.astype(str).str.strip() == 'Aggregates'].iso3)
    mundo = W[W.iso3 == 'WLD'].sort_values('anio')
    W = W[~W.iso3.isin(agregados | {'WLD'})]
    W.to_csv(os.path.join(dir_res, 'salud_mental_suicidio.csv'), index=False, float_format='%.6g')
    H.to_csv(os.path.join(dir_res, 'salud_mental_jornadas.csv'), index=False, float_format='%.6g')
    paises = {}
    for iso, g in W.groupby('iso3'):
        paises[iso] = {str(int(r.anio)): [_n(r.suicidio), _n(r.suicidio_hombres), _n(r.suicidio_mujeres)] for r in g.itertuples()}
    jornadas = {}
    for iso, g in H.dropna(subset=['pct_49mas']).groupby('iso3'):
        u = g.sort_values('anio').iloc[-1]; jornadas[iso] = dict(anio=int(u.anio), pct=_n(u.pct_49mas), mill=_n(u.ocupados_49mas_mil / 1e3, 2))
    # cruce sin índice con la tasa de plusvalor (horas) y la posición en las transferencias ICIO del globo
    cruce = None
    try:
        with open(os.path.join(dir_site, 'data', 'globo.json'), encoding='utf-8') as f:
            GL = json.load(f)
        j = GL['anios'].index(2019)
        filas = []
        for iso, P in GL['paises'].items():
            s = paises.get(iso, {}).get('2019')
            if not s or s[0] is None: continue
            e = P.get('e', [None] * (j + 1))[j] if 'e' in P else None
            filas.append(dict(iso3=iso, suicidio=s[0], e=e, jornadas=jornadas.get(iso, {}).get('pct')))
        C = pd.DataFrame(filas)
        C.to_csv(os.path.join(dir_res, 'salud_mental_cruce.csv'), index=False)
        def mediana_por_terciles(col):
            x = C.dropna(subset=[col])
            if len(x) < 15: return None
            x = x.assign(t=pd.qcut(x[col], 3, labels=['bajo', 'medio', 'alto']))
            return {k: dict(n=int(len(g)), mediana_suicidio=_n(g.suicidio.median()), rango=[_n(g[col].min(), 2), _n(g[col].max(), 2)]) for k, g in x.groupby('t', observed=True)}
        cruce = dict(anio=2019, por_e=mediana_por_terciles('e'), por_jornadas=mediana_por_terciles('jornadas'),
                     rho_e=_n(C[['suicidio', 'e']].dropna().corr(method='spearman').iloc[0, 1], 2),
                     rho_jornadas=_n(C[['suicidio', 'jornadas']].dropna().corr(method='spearman').iloc[0, 1], 2), n=int(len(C)))
    except (OSError, ValueError, KeyError) as e:
        print('Salud mental: cruce omitido', repr(e))
    ihme = None
    if os.path.exists(IHMEF):
        ihme = pd.read_csv(IHMEF).to_dict(orient='records')
    serie = [dict(anio=int(r.anio), total=_n(r.suicidio, 2), hombres=_n(r.suicidio_hombres, 2), mujeres=_n(r.suicidio_mujeres, 2)) for r in mundo.itertuples()]
    u = serie[-1]
    pob = None
    try:  # población mundial: la que ya guarda vivienda.py (Banco Mundial, SP.POP.TOTL)
        P = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'vivienda', 'banco_mundial_pobreza.csv'))
        P = P[(P.iso3 == 'WLD') & (P.anio == u['anio'])]
        if 'serie' in P.columns: P = P[P.serie == 'poblacion']; pob = float(P.valor.iloc[0])
        else: pob = float(P.poblacion.iloc[0])
    except (OSError, IndexError, AttributeError, KeyError) as e:
        print('Salud mental: sin población mundial', repr(e))
    tot_49 = sum(v['mill'] for v in jornadas.values() if v['mill'])
    resumen = dict(anio=u['anio'], tasa=u['total'], hombres=u['hombres'], mujeres=u['mujeres'], tasa_2000=serie[0]['total'],
                   muertes=_n(u['total'] * pob / 1e5, -3) if pob else None, jornadas_paises=len(jornadas), jornadas_mill=_n(tot_49, 0),
                   largas_muertes_2016=745194, largas_expuestos_2016_mill=488)
    out = dict(resumen=resumen, serie=serie, paises=paises, jornadas=jornadas, cruce=cruce, ihme=ihme)
    with open(os.path.join(dir_site, 'data', 'salud_mental.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir(descarga=True); print(json.dumps(o['resumen'], ensure_ascii=False)); print(json.dumps(o['cruce'], ensure_ascii=False))
