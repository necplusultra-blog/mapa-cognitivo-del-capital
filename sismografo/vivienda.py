"""Indigencia y vivienda (11 dic. 2026; pedido de Pablo).

Pablo pidió agregar la indigencia y la carencia de vivienda, y cuánta gente vive sin poder comprar una casa. No hay
una serie mundial de esto último: se muestran aproximaciones declaradas.
  - Pobreza extrema y pobreza (Banco Mundial, Plataforma de Pobreza y Desigualdad): personas que viven con menos de
    3,00, 4,20 y 8,30 dólares diarios (PPA de 2021);
  - personas sin hogar (OCDE, base de vivienda asequible, HC3.1: en la calle o en alojamientos para personas sin hogar;
    las definiciones nacionales difieren);
  - sobrecarga del costo de la vivienda (OCDE, HC1.2: parte de la población que gasta más del 40 % de su ingreso
    disponible en hipoteca y alquiler);
  - precio de la vivienda frente al ingreso disponible por habitante (OCDE, índice 2015 = 100).
Cachés: datos_cache/vivienda/ (herramientas/vivienda.py) y datos_cache/vivienda/banco_mundial_pobreza.csv.
"""
import json, os, urllib.request
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'vivienda')
CACHE = os.path.join(DIR, 'banco_mundial_pobreza.csv')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=2000:2026'
IND = {'SI.POV.DDAY': 'pobreza_300_pct', 'SI.POV.LMIC': 'pobreza_420_pct', 'SI.POV.UMIC': 'pobreza_830_pct', 'SP.POP.TOTL': 'poblacion'}


def descargar():
    filas = []
    try:
        for ind, nombre in IND.items():
            req = urllib.request.Request(WB.format(i=ind), headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=120) as r:
                for x in json.loads(r.read())[1] or []:
                    if x['value'] is not None and x.get('countryiso3code'):
                        filas.append(dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=nombre, valor=float(x['value'])))
        if filas: pd.DataFrame(filas).to_csv(CACHE, index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('Banco Mundial (pobreza): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


NIVEL = {'SI.POV.DDAY': 'pobreza_300_pct', 'SI.POV.UMIC': 'pobreza_830_pct', 'SN.ITK.DEFC.ZS': 'subalimentacion_pct', 'SP.DYN.LE00.IN': 'esperanza_vida', 'SP.POP.TOTL': 'poblacion'}
CACHE_NIVEL = os.path.join(DIR, 'banco_mundial_nivel_de_vida.csv')


def nivel_de_vida(dir_res, descarga=False):
    """Dónde bajó la pobreza (27 dic. 2026; pedido de Pablo): series largas del mundo, China, India, Vietnam, Asia meridional y África subsahariana."""
    if descarga or not os.path.exists(CACHE_NIVEL):
        try:
            filas = []
            for ind, nombre in NIVEL.items():
                req = urllib.request.Request(f'https://api.worldbank.org/v2/country/WLD;CHN;IND;VNM;SAS;SSF/indicator/{ind}?format=json&per_page=5000&date=1960:2027', headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
                with urllib.request.urlopen(req, timeout=120) as r:
                    filas += [dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=nombre, valor=float(x['value'])) for x in json.loads(r.read())[1] or [] if x['value'] is not None]
            pd.DataFrame(filas).to_csv(CACHE_NIVEL, index=False, float_format='%.6g')
        except Exception as e:  # noqa: BLE001
            print('Banco Mundial (nivel de vida): se usa la copia guardada', repr(e))
    P = pd.read_csv(CACHE_NIVEL).pivot_table(index=['iso3', 'anio'], columns='serie', values='valor').reset_index()
    for a, b in (('pobreza_300_pct', 'pobreza_300_mill'), ('pobreza_830_pct', 'pobreza_830_mill'), ('subalimentacion_pct', 'subalimentados_mill')): P[b] = P[a] * P.poblacion / 1e8
    P.to_csv(os.path.join(dir_res, 'nivel_de_vida.csv'), index=False, float_format='%.6g'); return P


def _n(x, d=1):
    return None if x is None or pd.isna(x) or (isinstance(x, float) and not np.isfinite(x)) else round(float(x), d)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    W = descargar() if (descarga or not os.path.exists(CACHE)) else pd.read_csv(CACHE)
    if W.empty: return None
    P = W.pivot_table(index=['iso3', 'anio'], columns='serie', values='valor').reset_index()
    P.to_csv(os.path.join(dir_res, 'indigencia_paises.csv'), index=False, float_format='%.6g')
    nivel_de_vida(dir_res, descarga)
    mundo = P[P.iso3 == 'WLD'].sort_values('anio')
    serie = [dict(anio=int(r.anio), p300=_n(r.pobreza_300_pct), p420=_n(r.pobreza_420_pct), p830=_n(r.pobreza_830_pct),
                  n300=_n(r.pobreza_300_pct * r.poblacion / 1e8, 0), n830=_n(r.pobreza_830_pct * r.poblacion / 1e8, 0))
             for r in mundo.itertuples() if pd.notna(r.pobreza_300_pct)]
    paises = {}
    grupos = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    agregados = set(grupos[grupos.ingreso.astype(str).str.strip() == 'Aggregates'].iso3) | {'WLD'}
    for iso, g in P[(P.iso3.str.len() == 3) & ~P.iso3.isin(agregados)].groupby('iso3'):
        g = g.dropna(subset=['pobreza_300_pct'])
        if g.empty: continue
        paises[iso] = {str(int(r.anio)): [_n(r.pobreza_300_pct), _n(r.pobreza_420_pct), _n(r.pobreza_830_pct),
                                          _n(r.pobreza_300_pct * r.poblacion / 1e8, 2) if pd.notna(r.poblacion) else None] for r in g.itertuples()}
    H = pd.read_csv(os.path.join(DIR, 'sin_hogar.csv')); O = pd.read_csv(os.path.join(DIR, 'sobrecarga.csv')); Q = pd.read_csv(os.path.join(DIR, 'precio_ingreso.csv'))
    sin_hogar = {r.iso3: dict(pct=_n(r.pct_poblacion, 2), personas=_n(r.personas, 0), anio=str(r.anio) if pd.notna(r.anio) else None,
                              h2018=_n(r.hacia_2018, 0), h2023=_n(r.hacia_2023, 0)) for r in H.itertuples() if pd.notna(r.personas)}
    sobrecarga = {r.iso3: [_n(r.sobrecarga_total_pct), _n(r.sobrecarga_alquiler_privado_pct), _n(r.sobrecarga_quintil_bajo_pct)] for r in O.itertuples()}
    precio = {}
    for iso, g in Q.groupby('iso3'):
        g = g.set_index('anio').precio_ingreso_2015_100
        ult = int(g.index.max())
        precio[iso] = dict(ultimo=ult, valor=_n(g[ult]), v2000=_n(g.get(2000)), v2015=_n(g.get(2015)))
    pd.concat([H.set_index('iso3'), O.set_index('iso3').drop(columns='pais_ocde')], axis=1).to_csv(os.path.join(dir_res, 'vivienda_paises.csv'), float_format='%.6g')
    u = serie[-1]
    tot_sh = sum(v['personas'] for v in sin_hogar.values() if v['personas'])
    alza = [v for v in precio.values() if v['v2000'] and v['valor']]
    resumen = dict(anio=u['anio'], p300=u['p300'], p830=u['p830'], n300=u['n300'], n830=u['n830'], p300_2000=serie[0]['p300'], n300_2000=serie[0]['n300'],
                   sin_hogar_ocde=int(tot_sh), paises_sin_hogar=len(sin_hogar),
                   precio_mediana_vs_2000=_n(np.median([v['valor'] / v['v2000'] * 100 - 100 for v in alza]), 0), paises_precio=len(alza))
    out = dict(resumen=resumen, serie=serie, paises=paises, sin_hogar=sin_hogar, sobrecarga=sobrecarga, precio=precio)
    with open(os.path.join(dir_site, 'data', 'vivienda.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir(descarga=True); print(json.dumps(o['resumen'], ensure_ascii=False))
