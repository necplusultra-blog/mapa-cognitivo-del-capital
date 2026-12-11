"""El granero planetario y el hambre (11 dic. 2026; decisión de Pablo).

Pablo pidió mostrar los núcleos de la producción mundial de alimentos y las cadenas de su distribución en el mercado
mundial, con la producción total que da cuenta del excedente y de la abundancia material, y contrastarlo con el
hambre: crónica, aguda (hambrunas declaradas), muertes por desnutrición, hambre en los países ricos.

Fuentes:
  - Banco Mundial (indicadores de la FAO y de UNICEF/OMS): prevalencia y número de personas subalimentadas,
    inseguridad alimentaria moderada o grave y grave (FIES), emaciación y retraso del crecimiento en menores de cinco
    años, mortalidad de menores de cinco años, población;
  - ICIO de la OCDE (herramientas/icio.py → datos_cache/externo/icio/icio_bilateral_alimentos.csv.gz): comercio
    bilateral de agricultura (A01), pesca (A03) y alimentos procesados (C10T12), en dólares y en horas;
  - (pendiente) FAOSTAT, balances alimentarios: producción y suministro de alimentos en kilocalorías;
  - (pendiente) IPC / Global Report on Food Crises: población en fases 3–5; IHME: muertes por desnutrición.
"""
import json, os, urllib.request
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'hambre', 'banco_mundial_hambre.csv')
ICIO_AL = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_bilateral_alimentos.csv.gz')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=2000:2026'
IND = {'SN.ITK.DEFC.ZS': 'subalimentacion_pct', 'SN.ITK.DEFC': 'subalimentados', 'SN.ITK.MSFI.ZS': 'inseguridad_mod_grave_pct',
       'SN.ITK.SVFI.ZS': 'inseguridad_grave_pct', 'SH.STA.WAST.ZS': 'emaciacion_pct', 'SH.STA.STNT.ZS': 'retraso_pct',
       'SH.DYN.MORT': 'mortalidad_menores5', 'SP.POP.TOTL': 'poblacion', 'SP.POP.0014.TO': 'pob_0_14'}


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
        print('Banco Mundial (hambre): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


if __name__ == '__main__':
    W = descargar(); print(W.groupby('serie').anio.agg(['min', 'max', 'count']))
    print(W[(W.iso3 == 'WLD')].pivot_table(index='anio', columns='serie', values='valor').tail(6).to_string())
