"""IHME, Global Burden of Disease 2023 (GBD Results) → muertes por deficiencias nutricionales por país (11 dic. 2026).

Los archivos se bajan a mano en https://vizhub.healthdata.org/gbd-results/ (cuenta gratuita; el sitio tiene una
verificación anti-bots): «Causa de la muerte o lesión», Muertes, Número y Tasa, causas «Desnutrición proteinocalórica»
y «Otras deficiencias nutricionales», todos los países, «Todas las edades» y «Menores de 5 años», ambos sexos,
2000–2023. Uso: IHME_DIR=carpeta python herramientas/ihme.py (lee todos los IHME-GBD_*.csv de la carpeta y sus
subcarpetas y los une a lo ya guardado).

Escribe datos_cache/hambre/ihme_gbd2023_paises.csv: iso3, anio, causa, edad, muertes, tasa_100mil (con el intervalo
de incertidumbre del número). Cita: Global Burden of Disease Collaborative Network. Global Burden of Disease Study
2023 (GBD 2023) Results. Seattle: IHME, 2024.
"""
import glob, os
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(RAIZ, 'datos_cache', 'hambre', 'ihme_gbd2023_paises.csv')
MAPA = os.path.join(RAIZ, 'datos_cache', 'hambre', 'gbd_location_iso3.csv')
CAUSAS = {387: 'desnutricion_proteinocalorica', 391: 'otras_deficiencias_nutricionales'}
EDADES = {1: 'menores_5', 22: 'todas'}


def main():
    iso = pd.read_csv(MAPA).set_index('location_id').iso3
    L = [pd.read_csv(f) for f in glob.glob(os.path.join(os.environ.get('IHME_DIR', '.'), '**', 'IHME-GBD_*.csv'), recursive=True)]
    D = pd.concat(L, ignore_index=True)
    D = D[D.location_id.isin(iso.index) & D.cause_id.isin(CAUSAS) & D.age_id.isin(EDADES) & (D.measure_id == 1) & (D.sex_id == 3)]
    D['iso3'] = D.location_id.map(iso); D['causa'] = D.cause_id.map(CAUSAS); D['edad'] = D.age_id.map(EDADES)
    n = D[D.metric_id == 1].rename(columns={'val': 'muertes', 'lower': 'muertes_inf', 'upper': 'muertes_sup'})
    t = D[D.metric_id == 3][['iso3', 'year', 'causa', 'edad', 'val']].rename(columns={'val': 'tasa_100mil'})
    o = n[['iso3', 'year', 'causa', 'edad', 'muertes', 'muertes_inf', 'muertes_sup']].merge(t, on=['iso3', 'year', 'causa', 'edad'], how='left')
    o = o.rename(columns={'year': 'anio'})
    if os.path.exists(DEST):
        viejo = pd.read_csv(DEST); o = pd.concat([viejo[~viejo.iso3.isin(o.iso3)], o])
    o = o.drop_duplicates(['iso3', 'anio', 'causa', 'edad']).sort_values(['iso3', 'causa', 'edad', 'anio'])
    o.to_csv(DEST, index=False, float_format='%.6g')
    falta = sorted(set(iso) - set(o.iso3))
    print(f'IHME: {o.iso3.nunique()} países; faltan {len(falta)}: {" ".join(falta)}')


if __name__ == '__main__':
    main()
