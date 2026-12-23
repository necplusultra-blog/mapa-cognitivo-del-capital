"""Año en que cada técnica llega a cada país, para la escena «Aceleración» del globo.

Uso: python herramientas/olas.py HATCH_v1.5_Clean.csv internet.csv owid-co2-data.csv
  HATCH     Nemet et al. (2023), Historical Adoption of Technologies v1.5 (Zenodo 10231865)
  internet  usuarios de internet, % de la población (UIT, vía Our World in Data: share-of-individuals-using-the-internet)
  población la del archivo de emisiones de Our World in Data

Ferrocarril: primer año con vías en servicio. HATCH empieza muchas series cuando nace el Estado actual (Hungría, 1921) o cuando hay
estadística (Chile, 1860): para esos países se anota la primera línea de su territorio (PRIMERAS; cotejada con la cronología de
Wikipedia y con la historia ferroviaria de cada país; revisadas una por una el 23 de diciembre de 2026). El criterio es la primera
línea de vapor abierta al tráfico, y no los tramos anteriores tirados por caballos (Chequia, Eslovaquia) o movidos por gravedad
(Australia). Francia conserva el año de HATCH, 1828, aunque su primera línea empezó con caballos. China: 1881, Tangshan; la de
Woosung, de 1876, se desmontó al año siguiente. Teléfono, automóvil, televisor, teléfono móvil e internet: primer año con
1 o más por cada 1.000 habitantes.
IA generativa: el informe por países de Microsoft AI Economy Institute (enero de 2026) da ya para el primer semestre de 2025, a las 147
economías medidas, una proporción muy superior a 1 por cada 1.000; como no hay serie anterior, se anota 2025, el año en que consta
(4,6 % en la que menos), a menos de tres años de ChatGPT (noviembre de 2022).
Escribe datos_cache/olas_tecnicas.csv.
"""
import csv
import os
import sys

import pandas as pd

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
h = pd.read_csv(sys.argv[1], encoding='latin-1', low_memory=False)
net = pd.read_csv(sys.argv[2])
p = pd.read_csv(sys.argv[3], usecols=['iso_code', 'year', 'population']).dropna(subset=['iso_code'])
p = p.pivot_table(index='iso_code', columns='year', values='population')
A = list(range(1700, 2026))
V = h[[str(a) for a in A]].apply(pd.to_numeric, errors='coerce')
V.columns = A
filas, tope = {}, set()     # tope: la serie empieza ya muy por encima del umbral; la técnica llegó antes de ese año


def pon(k, pais, serie, umbral):
    serie = serie[serie > umbral] if umbral == 0 else serie[serie >= umbral]
    if len(serie) and pais in p.index:
        a = int(serie.index[0])
        filas[k, pais] = min(filas.get((k, pais), 9999), a)
        if umbral and serie.iloc[0] >= 4 * umbral:
            tope.add((k, pais))


for k, t, m, u in (('ferrocarril', 'Railroad', 'Cumulative Length', 0), ('telefono', 'Telephones', 'Total Number', 1), ('automovil', 'Passenger Cars', 'Total Number', 1),
                   ('television', 'Television', 'Total Number', 1), ('movil', 'Cellphones', 'Total Number', 1)):
    for i in h.index[(h['Technology Name'] == t) & (h['Metric'] == m) & (h['Spatial Scale'] == 'National')]:
        s, pais = V.loc[i].dropna(), h.loc[i, 'Region']
        if u and pais in p.index:
            s = (s / (p.loc[pais].reindex(s.index).interpolate(limit_direction='both') / 1000)).dropna()
        pon(k, pais, s, u)
for pais, g in net.dropna(subset=['code']).groupby('code'):
    pon('internet', pais, g.set_index('year').it_net_user_zs * 10, 1)
IA = '''AFG AGO ALB ARE ARG ARM AUS AUT AZE BDI BEL BEN BFA BGD BGR BIH BLR BOL BRA BWA CAF CAN CHE CHL CHN CIV CMR COD COG COL
CRI CUB CZE DEU DNK DOM DZA ECU EGY ERI ESP ETH FIN FRA GAB GBR GEO GHA GIN GMB GNB GRC GTM GUF GUY HND HRV HTI HUN IDN
IND IRL IRN IRQ ISR ITA JAM JOR JPN KAZ KEN KGZ KHM KOR KWT LAO LBN LBR LBY LKA LSO LTU MAR MDA MDG MEX MLI MMR MNG MOZ
MRT MWI MYS NAM NER NGA NIC NLD NOR NPL NZL OMN PAK PAN PER PHL PNG POL PRT PRY QAT ROU RUS RWA SAU SDN SEN SGP SLE SLV
SOM SRB SSD SUR SVK SVN SWE SYR TCD TGO THA TJK TKM TUN TUR TWN TZA UGA UKR URY USA UZB VEN VNM ZAF ZMB ZWE'''.split()
for pais in IA:
    filas['ia', pais] = 2025
PRIMERAS = dict(CHL=1851, PER=1851, HUN=1846, POL=1842, CZE=1839, SVK=1848, SVN=1846, HRV=1860, BIH=1872, UKR=1861, BLR=1862, LTU=1860, LVA=1860, EST=1870, MDA=1867, GEO=1871, AZE=1880,
                ARM=1899, KAZ=1894, UZB=1888, TKM=1881, PAK=1861, BGD=1862, KOR=1899, VNM=1885, ISR=1892, LBN=1895, SYR=1894, AUS=1854, EGY=1854, CUB=1837, ZAF=1860, IRQ=1914,
                CHN=1881, MMR=1877, PHL=1891, LKA=1865, TUR=1860)
for pais, a in PRIMERAS.items():
    filas['ferrocarril', pais] = min(a, filas.get(('ferrocarril', pais), 9999))
    tope.discard(('ferrocarril', pais))
# Imperio ruso: 232.337 abonados hacia 1917, 1,3 teléfonos por cada 1.000 habitantes (EHNE, «The telephone in Russia before 1917»)
for pais in 'RUS UKR BLR GEO ARM AZE KAZ UZB TKM TJK KGZ MDA'.split():
    filas['telefono', pais] = 1917
    tope.discard(('telefono', pais))
W = p[2000] / p[2000].sum()
for k in ('ferrocarril', 'telefono', 'automovil', 'television', 'movil', 'internet', 'ia'):
    r = pd.Series({q: a for (t, q), a in filas.items() if t == k}).sort_values()
    c = W.reindex(r.index).cumsum()
    f = lambda z: next((int(a) for a, x in zip(r, c) if x >= z), None)
    print(k, 'primero', r.iloc[0], list(r.index[:3]), '| mitad de la población', f(.5), '| 80 %', f(.8), '| países', len(r), '| alcanzado', round(c.iloc[-1], 2))
with open(os.path.join(RAIZ, 'datos_cache', 'olas_tecnicas.csv'), 'w', encoding='utf-8', newline='') as f:
    w = csv.writer(f)
    w.writerow(['tecnica', 'pais', 'anio', 'serie_empieza_despues'])
    w.writerows(sorted([k, q, a, int((k, q) in tope)] for (k, q), a in filas.items()))
