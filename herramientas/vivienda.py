"""Vivienda: personas sin hogar, sobrecarga del costo de la vivienda y precios frente al ingreso (11 dic. 2026).

Fuentes:
  - OCDE, Affordable Housing Database (webfs.oecd.org/els-com/Affordable_Housing_Database/): HC3.1 (población en
    situación de calle o en alojamientos para personas sin hogar) y HC1.2 (costo de la vivienda frente al ingreso);
  - OCDE, Analytical house prices indicators (SDMX): índice de la relación precio de la vivienda/ingreso disponible por
    habitante (HPI_YDH, 2015 = 100).
Escribe en datos_cache/vivienda/: sin_hogar.csv, sobrecarga.csv, precio_ingreso.csv. Uso: python herramientas/vivienda.py
(baja los archivos a VIVIENDA_TMP, por defecto /tmp/vivienda).
"""
import io, os, sys, urllib.request
import openpyxl
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, RAIZ)
from sismografo.paises_nombres import iso3 as _iso3

DEST = os.path.join(RAIZ, 'datos_cache', 'vivienda')
TMP = os.environ.get('VIVIENDA_TMP', '/tmp/vivienda')
AHD = 'https://webfs.oecd.org/els-com/Affordable_Housing_Database/'
HPI = ('https://sdmx.oecd.org/public/rest/data/OECD.ECO.MPD,DSD_AN_HOUSE_PRICES@DF_HOUSE_PRICES,1.0/.A.HPI_YDH..?startPeriod=2000&format=csvfile')
NOMBRES = {'Türkiye': 'TUR', 'Slovak Republic': 'SVK', 'Korea': 'KOR', 'United Kingdom': 'GBR', 'Czechia': 'CZE', 'United States': 'USA'}


def iso3(n):
    n = str(n).strip()
    return NOMBRES.get(n) or _iso3(n)


def bajar(nombre, url):
    os.makedirs(TMP, exist_ok=True)
    f = os.path.join(TMP, nombre)
    if not os.path.exists(f):
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
        with urllib.request.urlopen(req, timeout=180) as r, open(f, 'wb') as o:
            o.write(r.read())
    return f


def sin_hogar():
    wb = openpyxl.load_workbook(bajar('HC3-1.xlsx', AHD + 'HC3-1-Population-experiencing-homelessness.xlsx'), read_only=True, data_only=True)
    filas = []
    for r in wb['Table_HC3.1.A1'].iter_rows(values_only=True):
        pct = r[1] if len(r) > 2 else None
        if isinstance(pct, str) and pct.strip().endswith('%') and 'household' not in pct:   # «0,63%» (Alemania)
            try: pct = float(pct.strip().rstrip('%').replace(',', '.')) / 100
            except ValueError: pct = None
        if r[0] and isinstance(pct, (int, float)) and isinstance(r[2], (int, float)):
            i = iso3(r[0])
            if i: filas.append(dict(iso3=i, pais_ocde=r[0], pct_poblacion=pct * 100, personas=r[2], anio=r[9], tipo_dato=r[10]))
    A = pd.DataFrame(filas)
    serie = []
    for r in wb['Table_HC3.1.A2'].iter_rows(values_only=True):
        if r[0] and r[0] != 'Country':
            i = iso3(r[0])
            def num(x):
                try: return float(str(x).replace('\xa0', '').replace(' ', ''))
                except (TypeError, ValueError): return None
            if i: serie.append(dict(iso3=i, hacia_2018=num(r[1]), hacia_2023=num(r[2]), ultimo=num(r[3])))
    S = pd.DataFrame(serie).drop_duplicates('iso3')
    return A.merge(S, on='iso3', how='outer')


def sobrecarga():
    wb = openpyxl.load_workbook(bajar('HC1-2.xlsx', AHD + 'HC1-2-Housing-costs-over-income.xlsx'), read_only=True, data_only=True)
    A, B = {}, {}
    for r in wb['HC12_3'].iter_rows(values_only=True):
        if len(r) > 21:
            if r[13] and isinstance(r[14], (int, float)): A[r[13]] = r[14]
            if r[19] and isinstance(r[20], (int, float)): B[r[19]] = (r[20], r[21] if isinstance(r[21], (int, float)) else None)
    filas = []
    for n in set(A) | set(B):
        i = iso3(n)
        if not i: continue
        b = B.get(n, (None, None))
        filas.append(dict(iso3=i, pais_ocde=n, sobrecarga_total_pct=b[0] * 100 if b[0] is not None else None,
                          sobrecarga_alquiler_privado_pct=b[1] * 100 if b[1] is not None else None,
                          sobrecarga_quintil_bajo_pct=A[n] * 100 if n in A else None))
    return pd.DataFrame(filas)


def precio_ingreso():
    f = bajar('hpi_ydh.csv', HPI)
    D = pd.read_csv(f)
    D = D[D.REF_AREA.str.len() == 3][['REF_AREA', 'TIME_PERIOD', 'OBS_VALUE']]
    return D.rename(columns={'REF_AREA': 'iso3', 'TIME_PERIOD': 'anio', 'OBS_VALUE': 'precio_ingreso_2015_100'})


def main():
    os.makedirs(DEST, exist_ok=True)
    H = sin_hogar(); H.to_csv(os.path.join(DEST, 'sin_hogar.csv'), index=False, float_format='%.6g')
    O = sobrecarga(); O.to_csv(os.path.join(DEST, 'sobrecarga.csv'), index=False, float_format='%.6g')
    P = precio_ingreso(); P.to_csv(os.path.join(DEST, 'precio_ingreso.csv'), index=False, float_format='%.6g')
    print(len(H), 'sin hogar;', len(O), 'sobrecarga;', P.iso3.nunique(), 'países con precio/ingreso')
    print(H.sort_values('personas', ascending=False).head(8).to_string())
    print(O.sort_values('sobrecarga_total_pct', ascending=False).head(8).to_string())


if __name__ == '__main__':
    main()
