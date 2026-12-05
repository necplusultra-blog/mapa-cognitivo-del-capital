"""Resumen de la UCDP Georeferenced Event Dataset (GED) para la capa «Guerra y armas» del globo.

El archivo completo de GED (≈ 270 MB, un evento de violencia organizada letal por fila, georreferenciado) no se guarda
en el repositorio. Este script lo resume, desde 2000, en:
  datos_cache/ucdp/ged_celdas.csv.gz     anio, lat, lon (centro de una celda de 0,5°), pais, tipo, muertes, eventos
  datos_cache/ucdp/ged_conflictos.csv    anio, conflicto, pais, tipo, muertes, eventos
tipo: 1 = conflicto estatal (al menos un Estado es parte), 2 = conflicto no estatal, 3 = violencia unilateral contra
civiles. muertes = la estimación «best» de UCDP.

Uso: GED_CSV=/ruta/GEDEvent_v26_1.csv python herramientas/ucdp_ged.py
Cita: Sundberg y Melander (2013); Högbladh (2026), UCDP GED Codebook version 26.1.
"""
import os, sys

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, RAIZ)
from sismografo.paises_nombres import iso3  # noqa: E402

DEST = os.path.join(RAIZ, 'datos_cache', 'ucdp')
CELDA = 0.5


def main():
    fn = os.environ.get('GED_CSV') or sys.argv[1]
    g = pd.read_csv(fn, usecols=['year', 'type_of_violence', 'country', 'latitude', 'longitude', 'best', 'conflict_name'])
    g = g[g.year >= 2000]
    paises = {n: iso3(n) for n in g.country.unique()}
    g['pais'] = g.country.map(paises)
    g['lat'] = (np.floor(g.latitude / CELDA) * CELDA + CELDA / 2).round(2)
    g['lon'] = (np.floor(g.longitude / CELDA) * CELDA + CELDA / 2).round(2)
    os.makedirs(DEST, exist_ok=True)
    C = g.groupby(['year', 'lat', 'lon', 'pais', 'type_of_violence']).agg(muertes=('best', 'sum'), eventos=('best', 'size')).reset_index()
    C.columns = ['anio', 'lat', 'lon', 'pais', 'tipo', 'muertes', 'eventos']
    C.to_csv(os.path.join(DEST, 'ged_celdas.csv.gz'), index=False, compression='gzip')
    K = g.groupby(['year', 'conflict_name', 'pais', 'type_of_violence']).agg(muertes=('best', 'sum'), eventos=('best', 'size')).reset_index()
    K.columns = ['anio', 'conflicto', 'pais', 'tipo', 'muertes', 'eventos']
    K.to_csv(os.path.join(DEST, 'ged_conflictos.csv'), index=False)
    print(f'{len(g)} eventos 2000–{g.year.max()}; {len(C)} celdas-año; {len(K)} conflictos-año; sin país: {g.pais.isna().sum()}')


if __name__ == '__main__':
    main()
