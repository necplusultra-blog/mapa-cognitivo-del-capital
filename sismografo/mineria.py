"""La mina planetaria: extracción y flujos mineros mundiales (capa del globo).

Arboleda (2020) llama «mina planetaria» al sistema de extracción del capitalismo tardío: zonas de extracción
dispersas por el planeta, conectadas por cadenas logísticas con los centros de procesamiento y acumulación. El globo lo
representa con tres series:

  - comercio de la minería y de los metales básicos entre pares de economías (tablas ICIO de la OCDE; herramientas/icio.py,
    datos_cache/externo/icio/icio_bilateral_mineria.csv.gz): carbón (B05), petróleo y gas (B06), minerales metálicos (B07),
    otra minería (B08), servicios mineros (B09) y metales básicos (C24), en dólares y en horas de trabajo directo e
    indirecto (λ);
  - horas trabajadas en la minería de cada economía de ICIO (todas las personas ocupadas, base TiM de la OCDE);
  - renta de los recursos naturales como parte del PIB (Banco Mundial, NY.GDP.TOTL.RT.ZS y sus componentes: minerales,
    petróleo, gas, carbón; hasta 2021): la diferencia entre el valor de la producción a precios mundiales y su costo,
    que el Banco Mundial calcula por mineral.

Las economías que ICIO agrupa en regiones del resto del mundo (Guinea, Ghana, Malí, Irak, Irán, Venezuela…) no tienen
flujos bilaterales propios; la renta del Banco Mundial sí las cubre.
"""
import json, os, urllib.request

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'banco_mundial_rentas.csv')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=1990:2026'
IND = {'NY.GDP.TOTL.RT.ZS': 'renta_total_pct_pib', 'NY.GDP.MINR.RT.ZS': 'renta_minerales_pct_pib', 'NY.GDP.PETR.RT.ZS': 'renta_petroleo_pct_pib',
       'NY.GDP.NGAS.RT.ZS': 'renta_gas_pct_pib', 'NY.GDP.COAL.RT.ZS': 'renta_carbon_pct_pib'}
RAMAS = ('B05', 'B06', 'B07', 'B08', 'B09')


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
        print('Banco Mundial (rentas): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


def calcular(dir_res=None, descarga=True):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    W = descargar() if descarga else (pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame())
    out = W.pivot_table(index=['iso3', 'anio'], columns='serie', values='valor') if len(W) else pd.DataFrame()
    fr = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_ramas.csv.gz')
    if os.path.exists(fr):
        R = pd.read_csv(fr)
        R = R[R.rama.isin(RAMAS) & ~R.pais.str.contains('_')]
        h = R.groupby(['pais', 'anio']).agg(horas_mineria_mill=('horas_mill', 'sum'), produccion_mineria_musd=('produccion_musd', 'sum'))
        h.index.names = ['iso3', 'anio']
        out = out.join(h, how='outer') if len(out) else h
    out = out.reset_index()
    out.to_csv(os.path.join(dir_res, 'mineria_paises.csv'), index=False, float_format='%.6g')
    return out


if __name__ == '__main__':
    o = calcular()
    print(o[o.anio == 2021].sort_values('renta_total_pct_pib', ascending=False).head(10)[['iso3', 'renta_total_pct_pib', 'renta_minerales_pct_pib']])
