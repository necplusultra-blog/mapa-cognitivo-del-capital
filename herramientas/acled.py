"""ACLED (Armed Conflict Location & Event Data): agregados propios de manifestaciones para la capa de antagonismo.

Los archivos de ACLED no se redistribuyen (términos de uso de ACLED): se descargan con una cuenta gratuita en
acleddata.com → Conflict data → Download data files → Aggregated data, y se dejan en una carpeta local
(por defecto datos_brutos/acled/). Archivos usados (versión del 11 dic. 2026, semana del 28 nov. 2026):
  Africa_aggregated_data_up_to_week_of-2026-11-28_0.xlsx, Asia-Pacific_…, Europe-Central-Asia_…,
  Latin-America-the-Caribbean_…, Middle-East_…, US-and-Canada_… (eventos y muertes por semana y unidad
  administrativa de primer nivel), number_of_demonstration_events_by_country-year_as-of-04Dec2026_0.xlsx.

Este script escribe en datos_cache/acled/ sólo agregados derivados, mucho más gruesos que los de ACLED (que no se
republican): 
  - acled_pais_anio.csv: país × año (2018–2026): eventos de protesta (pacífica, con intervención o con fuerza
    excesiva), manifestaciones violentas y violencia de turba; muertes por fuerza excesiva contra manifestantes y en
    manifestaciones violentas;
  - acled_focos.csv: las 15 unidades administrativas de primer nivel con más protestas y manifestaciones violentas
    de cada año (sin violencia de turba), con su centroide.

Uso: ACLED_DIR=ruta/a/los/xlsx python herramientas/acled.py
"""
import glob, os, sys
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, RAIZ)
from sismografo.paises_nombres import iso3 as _iso3

SALIDA = os.path.join(RAIZ, 'datos_cache', 'acled')
SUBTIPOS = {'Peaceful protest': 'protesta', 'Protest with intervention': 'protesta', 'Excessive force against protesters': 'protesta',
            'Violent demonstration': 'violenta', 'Mob violence': 'turba'}
NOMBRES = {'Democratic Republic of Congo': 'COD', 'Republic of Congo': 'COG', 'East Timor': 'TLS', 'Caribbean Netherlands': 'BES',
           'Bailiwick of Guernsey': 'GGY', 'Bailiwick of Jersey': 'JEY', 'Kosovo': 'XKX'}
FOCOS_POR_ANIO = 15


def iso3(p):
    return NOMBRES.get(p) or _iso3(p)


def main():
    d0 = os.environ.get('ACLED_DIR', os.path.join(RAIZ, 'datos_brutos', 'acled'))
    L = []
    for f in sorted(glob.glob(os.path.join(d0, '*aggregated_data*.xlsx'))):
        x = pd.read_excel(f, sheet_name=0)
        L.append(x[x.EVENT_TYPE.isin(['Protests', 'Riots'])])
        print('  leído', os.path.basename(f))
    if not L:
        sys.exit('No hay archivos agregados de ACLED en ' + d0)
    D = pd.concat(L, ignore_index=True)
    D['WEEK'] = pd.to_datetime(D.WEEK)
    D = D[D.WEEK >= '2018-01-01'].copy()
    D['iso3'] = D.COUNTRY.map(iso3)
    D = D[D.iso3.notna()]            # quedan fuera los mares y océanos
    D['anio'] = D.WEEK.dt.year
    D['sub'] = D.SUB_EVENT_TYPE.map(SUBTIPOS)
    D['m_fuerza'] = D.FATALITIES.where(D.SUB_EVENT_TYPE == 'Excessive force against protesters', 0)
    D['m_violenta'] = D.FATALITIES.where(D.SUB_EVENT_TYPE == 'Violent demonstration', 0)
    os.makedirs(SALIDA, exist_ok=True)
    P = D.pivot_table(index=['iso3', 'anio'], columns='sub', values='EVENTS', aggfunc='sum', fill_value=0).reset_index()
    Mu = D.groupby(['iso3', 'anio'])[['m_fuerza', 'm_violenta']].sum().reset_index()
    P = P.merge(Mu, on=['iso3', 'anio'], how='left')
    P = P.rename(columns={'m_fuerza': 'muertes_fuerza_excesiva', 'm_violenta': 'muertes_manif_violentas'})
    P = P[['iso3', 'anio', 'protesta', 'violenta', 'turba', 'muertes_fuerza_excesiva', 'muertes_manif_violentas']]
    P.to_csv(os.path.join(SALIDA, 'acled_pais_anio.csv'), index=False)
    A = D[D['sub'] != 'turba']
    G = A.groupby(['iso3', 'ADMIN1', 'anio']).agg(eventos=('EVENTS', 'sum'), lat=('CENTROID_LATITUDE', 'first'),
                                                   lon=('CENTROID_LONGITUDE', 'first')).reset_index()
    G = G.sort_values(['anio', 'eventos'], ascending=[True, False]).groupby('anio').head(FOCOS_POR_ANIO)
    G = G.rename(columns={'ADMIN1': 'admin1'})
    G['lat'] = G.lat.round(2); G['lon'] = G.lon.round(2)
    G.to_csv(os.path.join(SALIDA, 'acled_focos.csv'), index=False)
    ult = D.WEEK.max().date()
    with open(os.path.join(SALIDA, 'LEEME.md'), 'w', encoding='utf-8') as f:
        f.write(f"""# ACLED: agregados derivados

Construidos con `herramientas/acled.py` a partir de los archivos agregados de ACLED (versión hasta la semana del {ult}).
ACLED no permite republicar sus datos, así que aquí sólo hay totales anuales por país y los 15 focos subnacionales de cada
año. Para auditar: crear una cuenta gratuita en acleddata.com, descargar los «Aggregated data» regionales y correr
`ACLED_DIR=carpeta python herramientas/acled.py`; los archivos deben coincidir con estos.

Cita: Raleigh, C., Kishi, R. y Linke, A. (2023). Political instability patterns are obscured by conflict dataset scope
conditions, sources, and coding choices. *Humanities and Social Sciences Communications*, 10, 74. Datos: ACLED,
www.acleddata.com.

Cobertura: África desde 1997; Asia meridional y sudoriental desde 2010; Medio Oriente desde 2015; Europa, Asia
central y oriental, las Américas desde 2018; Oceanía desde 2020. El año {ult.year} está incompleto.
""")
    print(f'ACLED: {len(P)} filas país-año, {len(G)} focos; {int(A.EVENTS.sum()):,} protestas y manifestaciones violentas desde 2018')


if __name__ == '__main__':
    main()
