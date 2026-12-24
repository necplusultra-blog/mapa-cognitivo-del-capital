"""De dónde viene el valor agregado de las piezas de un teléfono (24 dic. 2026).

Baja de la OCDE (TiVA, edición 2026, «Origin of value added in gross exports») el valor agregado que contienen las
exportaciones de las ramas que fabrican las piezas, por país y rama de origen, y guarda sólo lo que usa
sismografo/telefono.py: datos_cache/telefono/tiva_origen.csv.gz (exportador, rama, pais, rama_origen, parte), donde «parte»
es la fracción de cada dólar exportado. Se corre a mano cuando la OCDE publica una edición nueva:

    python herramientas/telefono.py [carpeta temporal]
"""
import os, sys, urllib.request

import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANIO = 2024
PARES = [('CHN', 'C26'), ('CHN', 'C27'), ('CHN', 'C25'), ('TWN', 'C26'), ('KOR', 'C26'), ('JPN', 'C26'), ('USA', 'C26'), ('IND', 'C26'), ('VNM', 'C26')]
BASE = 'https://sdmx.oecd.org/sti-public/rest/data/OECD.STI.PIE,DSD_TIVA_EXGRVA@DF_EXGRVA,1.2/EXGRVA...{}.{}.USD.A?startPeriod={}&endPeriod={}&dimensionAtObservation=AllDimensions'
# agregados que no son una economía ni una región de cierre (las «_X» y KEN, MUS, ZMB sí se conservan)
AGREGADOS = {'W', 'APEC', 'S', 'G20', 'WXOECD', 'S2', 'OECD', 'ASEAN', 'S8', 'E', 'A', 'EU28', 'EU15', 'EU27_2020', 'NAFTA', 'EA21', 'A2', 'S3', 'A9', 'O', 'F', 'F4', 'F6', 'S4', 'S7', 'D', 'WXD', 'MERCOSUR', 'EU28XEU15'}
RAMAS = ['A01', 'A02', 'A03', 'B05', 'B06', 'B07', 'B08', 'B09', 'C10T12', 'C13T15', 'C16', 'C17_18', 'C19', 'C20', 'C21', 'C22', 'C23', 'C241_2431', 'C242_2432', 'C25', 'C26', 'C27', 'C28', 'C29',
         'C301', 'C302T309', 'C31T33', 'D', 'E', 'F', 'G', 'H49', 'H50', 'H51', 'H52', 'H53', 'I', 'J58T60', 'J61', 'J62_63', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T']

if __name__ == '__main__':
    tmp = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tiva'; os.makedirs(tmp, exist_ok=True); L = []
    for e, r in PARES:
        f = os.path.join(tmp, f'{e}_{r}.csv')
        if not os.path.exists(f):
            req = urllib.request.Request(BASE.format(e, r, ANIO, ANIO), headers={'Accept': 'application/vnd.sdmx.data+csv', 'User-Agent': 'mapa-cognitivo-del-capital'})
            open(f, 'wb').write(urllib.request.urlopen(req, timeout=300).read())
        d = pd.read_csv(f); d.columns = [c.lower() for c in d.columns]
        d = d.rename(columns={'value_added_source_area': 'pais', 'value_added_source_activity': 'rama_origen', 'obs_value': 'va'})
        tot = d[(d.pais == 'W') & (d.rama_origen == '_T')].va.sum()
        d = d[~d.pais.isin(AGREGADOS) & d.rama_origen.isin(RAMAS)]; d['parte'] = d.va / tot
        print(e, r, 'cobertura', round(d.parte.sum(), 4)); d['exportador'], d['rama'] = e, r
        L.append(d.loc[d.parte > 1e-7, ['exportador', 'rama', 'pais', 'rama_origen', 'parte']])
    dest = os.path.join(RAIZ, 'datos_cache', 'telefono'); os.makedirs(dest, exist_ok=True)
    pd.concat(L).to_csv(os.path.join(dest, 'tiva_origen.csv.gz'), index=False, float_format='%.4g', compression={'method': 'gzip', 'mtime': 0})
