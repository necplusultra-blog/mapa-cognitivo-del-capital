"""Prepara los datos de la escena «Clima» del globo a partir de los archivos originales.

Uso: python herramientas/clima/datos.py CARPETA
CARPETA contiene:
  noaagt6.nc    NOAAGlobalTemp v6, anomalías mensuales en celdas de 5° desde 1850 (downloads.psl.noaa.gov/Datasets/noaaglobaltemp/v6/air.mon.anom.v6.nc)
  sst2026.nc    OISST v2.1, temperatura diaria del mar en 2026 (…/Datasets/noaa.oisst.v2.highres/sst.day.mean.2026.nc)
  sstltm.nc     la misma, promedio de cada día del año entre 1991 y 2020 (…/sst.day.mean.ltm.1991-2020.nc)
  wksst.txt, rel_wksst.txt   índices semanales de El Niño (www.cpc.ncep.noaa.gov/data/indices/wksst9120.for y rel_wksst9120.txt)
  hielo/N1979.tif, S1979.tif …   concentración del hielo marino, septiembre en el norte y febrero en el sur (NSIDC G02135 v4)
  N_09.csv, S_02.csv   extensión del hielo marino en esos meses (NSIDC G02135 v4)
  gl/           balance de masa de los glaciares 1940–2025 (Anilkumar et al., 2026, Zenodo 24944065)
  ne_gl.geojson zonas con glaciares (Natural Earth, 1:10 millones)
  owid-energy.csv   producción de petróleo por país (Energy Institute y The Shift Data Portal, vía Our World in Data)
  OGIM.gpkg     infraestructura de petróleo y gas (OGIM v3.1, Zenodo 24505991)
  corso/        fuentes puntuales de CO2 (Guevara et al., 2026, Zenodo 24501216)

Escribe las imágenes en site/globo/ y las tablas en datos_cache/clima/.
"""
import csv
import glob
import gzip
import json
import os
import sqlite3
import sys
import warnings

import cv2
import netCDF4
import numpy as np
import pandas as pd
import pycountry
import pyproj
import rasterio
from scipy import ndimage

F = sys.argv[1].rstrip('/') + '/'
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '')
G, C = R + 'site/globo/', R + 'datos_cache/clima/'
if os.environ.get('SALIDA'):      # la actualización diaria (diario.py) escribe en otra carpeta
    G, C = os.environ['SALIDA'] + '/globo/', os.environ['SALIDA'] + '/datos/'
SOLO = sys.argv[2:]          # para rehacer sólo una parte: aire, mar, hielo, glaciares, petroleo, plantas
warnings.filterwarnings('ignore', message='Mean of empty slice')
azar = np.random.default_rng(1867)


def toca(k):
    return not SOLO or k in SOLO


def mosaico(capas, cols, nombre, q):
    """Pega las capas (alto × ancho, 0–255) en una sola imagen gris."""
    h, w = capas[0].shape
    filas = -(-len(capas) // cols)
    M = np.zeros((filas * h, cols * w), 'uint8')
    for i, c in enumerate(capas):
        M[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = c
    cv2.imwrite(G + nombre, cv2.merge([M, M, M]), [cv2.IMWRITE_WEBP_QUALITY, q])
    print(nombre, len(capas), 'capas', (w, h), M.shape[::-1], os.path.getsize(G + nombre) // 1024, 'KiB')


def octeto(a, lo, hi):
    return np.clip(np.round((a - lo) / (hi - lo) * 255), 0, 255).astype('uint8')


def rellena(a):
    """Los huecos toman el valor de la celda con dato más cercana (con la vuelta al mundo)."""
    b = np.hstack([a, a, a])
    i = ndimage.distance_transform_edt(np.isnan(b), return_distances=False, return_indices=True)
    return b[tuple(i)][:, a.shape[1]:2 * a.shape[1]]


def tabla(nombre, cab, filas):
    ab = gzip.open if nombre.endswith('.gz') else open
    with ab(C + nombre, 'wt', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(cab)
        w.writerows(filas)
    print(nombre, len(filas))


# ---------- temperatura del aire y del mar, 1850–2026: diferencia con el promedio de 1850–1900 de cada celda y de cada mes
if toca('aire'):
    d = netCDF4.Dataset(F + 'noaagt6.nc')
    a = np.ma.filled(d['air'][:], np.nan)
    t = netCDF4.num2date(d['time'][:], d['time'].units)
    anio, mes = np.array([x.year for x in t]), np.array([x.month for x in t])
    la = np.asarray(d['lat'][:])
    for m in range(1, 13):
        a[mes == m] -= a[(mes == m) & (anio <= 1900)].mean(0)
    w = np.cos(np.radians(la))[:, None] * np.ones(a.shape[2])
    w /= w.sum()
    capas, filas = [], []
    for y in range(1850, anio.max() + 1):
        if (anio == y).sum() < 3:                                   # un año que recién empieza no se compara con los demás
            continue
        z = a[anio == y].mean(0)
        filas.append([y, round(float((z * w).sum()), 3), int((anio == y).sum())])
        z = np.roll(z if la[0] > la[-1] else z[::-1], 36, 1)       # norte arriba, de 180° O a 180° E
        z = np.pad(z, ((3, 3), (0, 0)), mode='edge')
        z = np.hstack([z[:, -3:], z, z[:, :3]]).astype('float32')
        z = cv2.resize(z, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)[6:-6, 6:-6]
        for i in range(72):                                         # cerca de los polos las celdas se juntan: se suavizan a lo ancho
            z[i] = ndimage.gaussian_filter1d(z[i], min(18, .9 / max(.03, np.cos(np.radians(88.75 - 2.5 * i)))), mode='wrap')
        capas.append(octeto(z, -4, 6))
    mosaico(capas, 16, 'clima_aire.webp', 92)
    tabla('temperatura_anual.csv', ['anio', 'anomalia_1850_1900', 'meses'], filas)
    k = anio == anio.max()
    tabla('temperatura_mensual.csv', ['anio', 'mes', 'anomalia_1850_1900'], [[int(y), int(m), round(float((z * w).sum()), 3)] for y, m, z in zip(anio, mes, a) if y >= 1990])
    print(filas[-3:], filas[0])

# ---------- El Niño: temperatura del mar por semanas, diferencia con 1991–2020
if toca('mar'):
    d, e = netCDF4.Dataset(F + 'sst2026.nc'), netCDF4.Dataset(F + 'sstltm.nc')
    ini, capas, fechas = 13, [], []                               # 14 de enero
    ultimo = d['sst'].shape[0]
    for c in range(ini, ultimo - 2, 14):
        z = np.ma.filled(d['sst'][c - 3:c + 4], np.nan) - np.ma.filled(e['sst'][c - 3:c + 4], np.nan)
        z = np.nanmean(z, 0)
        z = np.nanmean(z.reshape(360, 2, 720, 2), axis=(1, 3))
        z = np.roll(z[::-1], 360, 1)
        capas.append(octeto(cv2.GaussianBlur(rellena(z).astype('float32'), (0, 0), .6), -6, 8))
        fechas.append(str(np.datetime64('2026-01-01') + np.timedelta64(c, 'D')))
    mosaico(capas, 5, 'clima_mar.webp', 80)
    print(fechas[0], fechas[-1])

    def indices(f):
        r = {}
        for l in open(F + f):
            p = l.replace('-', ' -').split()
            if len(p) in (5, 9) and p[0][:2].isdigit():
                r[pd.to_datetime(p[0], format='%d%b%Y').date()] = [float(x) for x in p[1:]]
        return r
    x, y = indices('wksst.txt'), indices('rel_wksst.txt')
    tabla('nino_semanal.csv', ['semana', 'nino12_anomalia', 'nino34_temperatura', 'nino34_anomalia', 'nino34_relativa'],
          [[k, v[1], v[4], v[5], (y.get(k) or [''] * 4)[2]] for k, v in x.items()])

# ---------- hielo marino: el mínimo de cada hemisferio (septiembre en el norte, febrero en el sur), en proyección acimutal
if toca('hielo'):
    N, ANG = 320, 40
    yy, xx = np.mgrid[0:N, 0:N]
    px, py = (xx + .5) / N * 2 - 1, 1 - (yy + .5) / N * 2
    col, lon = np.hypot(px, py) * ANG, np.degrees(np.arctan2(px, py))

    def leer(h, y):
        d = rasterio.open(f'{F}hielo/{h}{y}.tif')
        z = d.read(1).astype('float32')
        z[z == 2510] = 1000                                        # el hueco del polo, sin medición, se da por cubierto
        z[z > 1000] = np.nan
        i = ndimage.distance_transform_edt(np.isnan(z), return_distances=False, return_indices=True)
        z = z[tuple(i)]
        X, Y = pyproj.Transformer.from_crs(4326, d.crs, always_xy=True).transform(lon, (90 - col) * (1 if h == 'N' else -1))
        q = d.transform
        r = cv2.remap(z, ((X - q.c) / q.a - .5).astype('float32'), ((Y - q.f) / q.e - .5).astype('float32'), cv2.INTER_LINEAR, borderValue=0)
        r[col > ANG] = 0
        return r / 1000
    A = [np.hstack([leer('N', y), leer('S', y)]) for y in range(1979, 2027)]
    A.append(np.mean(A[:12], 0))                                   # referencia: 1979–1990
    mosaico([octeto(a, 0, 1) for a in A], 6, 'clima_hielo.webp', 72)
    n, s = [{int(l.split(',')[0]): [float(v) for v in l.split(',')[4:6]] for l in open(F + f) if l[:1] in '12'} for f in ('N_09.csv', 'S_02.csv')]
    tabla('hielo_marino.csv', ['anio', 'artico_septiembre_extension', 'artico_septiembre_area', 'antartida_febrero_extension', 'antartida_febrero_area'],
          [[y, *n.get(y, ['', '']), *s.get(y, ['', ''])] for y in range(1979, 2027)])

# ---------- glaciares: un punto = 2 gigatoneladas de hielo perdidas desde 1979, repartidas en las zonas con glaciares de su región
if toca('glaciares'):
    r = pd.read_csv(glob.glob(F + 'gl/*/outputs/regional_global_annual/bnf_gmb_regional_annual.csv')[0])
    tabla('glaciares_regiones.csv', ['region', 'nombre', 'anio', 'gt', 'gt_incertidumbre'], [[x.region, x.region_name, x.year, round(x.mb_gt, 2), round(x.unc_gt, 2)] for x in r.itertuples()])
    # recuadros de las regiones de primer orden del inventario RGI 6.0 (aproximados): oeste, este, sur, norte
    CAJA = {'r01': [(-180, -131, 52, 72)], 'r02': [(-131, -104, 36, 66)], 'r03': [(-126, -60, 74, 84)], 'r04': [(-95, -60, 58, 74)], 'r05': [(-74, -10, 59, 84)], 'r06': [(-25, -13, 63, 67)], 'r07': [(-10, 34, 70, 82)],
            'r08': [(4, 30, 58, 71)], 'r09': [(35, 112, 70, 83)], 'r10': [(59, 180, 45, 69.9)], 'r11': [(-2, 20, 42, 48)], 'r12': [(32, 57, 27, 44)], 'r13': [(67, 105, 30, 46)], 'r14': [(67, 78, 30, 37.5)], 'r15': [(76, 104, 26, 33)],
            'r16': [(-100, 141, -25, 20)], 'r17': [(-76, -66, -56, -25)], 'r18': [(166, 176, -47, -38)], 'r19': [(-180, 180, -90, -46)]}
    P = []
    for f in json.load(open(F + 'ne_gl.geojson'))['features']:
        g = f['geometry']
        for q in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            P.append(np.array(q[0])[:, :2])
    lienzo = np.zeros((3600, 7200), 'uint8')                       # 0,05° por celda
    for q in P:
        cv2.fillPoly(lienzo, [np.round((q * [1, -1] + [180, 90]) * 20).astype('int32')], 1)
        cv2.polylines(lienzo, [np.round((q * [1, -1] + [180, 90]) * 20).astype('int32')], True, 1)
    interior = cv2.erode(lienzo, np.ones((13, 13), 'uint8'))        # en Groenlandia y la Antártida, sólo la orilla de la capa de hielo
    filas = []
    for k, v in r[r.year >= 1979].groupby('region'):
        m = np.zeros_like(lienzo)
        for x0, x1, y0, y1 in CAJA[k]:
            m[int((90 - y1) * 20):int((90 - y0) * 20), int((x0 + 180) * 20):int((x1 + 180) * 20)] = 1
        z = lienzo * m
        if k in ('r05', 'r19'):
            z = z * (1 - interior)
        if k == 'r19':
            z[int((90 + 75) * 20):] = 0
        yy, xx = np.nonzero(z)
        p = np.cos(np.radians(90 - (yy + .5) / 20))
        # cada punto se enciende el año en que la pérdida acumulada de su región llega a esa cantidad
        ac = -np.cumsum(v.sort_values('year').mb_gt.values)
        tope = np.maximum.accumulate(ac)
        n = int(tope[-1] // 2)
        i = azar.choice(len(yy), n, p=p / p.sum())
        for j in range(n):
            filas.append([k, round((xx[i[j]] + azar.random()) / 20 - 180, 2), round(90 - (yy[i[j]] + azar.random()) / 20, 2), 1979 + int(np.argmax(tope >= 2 * (j + 1)))])
        print(k, len(yy), n)
    tabla('glaciares_puntos.csv.gz', ['region', 'lon', 'lat', 'anio'], filas)

# ---------- petróleo: producción por país desde 1900 y lugares de extracción
ALIAS = {'UNITED STATES OF AMERICA': 'USA', 'RUSSIAN FEDERATION': 'RUS', 'IRAN': 'IRN', 'VENEZUELA': 'VEN', 'BOLIVIA': 'BOL', 'SYRIA': 'SYR', 'VIETNAM': 'VNM', 'TANZANIA': 'TZA', 'CONGO': 'COG', 'DEMOCRATIC REPUBLIC OF THE CONGO': 'COD', "COTE D'IVOIRE": 'CIV', 'BRUNEI': 'BRN', 'TURKEY': 'TUR', 'KOREA': 'KOR', 'SOUTH KOREA': 'KOR', 'CZECH REPUBLIC': 'CZE', 'MOLDOVA': 'MDA', 'BRUNEI DARUSSALAM': 'BRN', 'TRINIDAD AND TOBAGO': 'TTO'}


def iso(n):
    n = (n or '').strip().upper()
    if n in ALIAS:
        return ALIAS[n]
    try:
        return pycountry.countries.lookup(n).alpha_3
    except LookupError:
        return None


if toca('petroleo'):
    e = pd.read_csv(F + 'owid-energy.csv', usecols=['country', 'year', 'iso_code', 'oil_production'])
    p = e[e.iso_code.notna() & e.oil_production.gt(0)].pivot_table(index='year', columns='iso_code', values='oil_production')
    # el Imperio ruso y la URSS se reparten entre los países de hoy (herramientas/clima/urss.py)
    from urss import partes
    u = e[e.country == 'USSR'].set_index('year').oil_production.dropna()
    rep = [k for k in ('RUS', 'KAZ', 'AZE', 'TKM', 'UZB', 'UKR', 'BLR', 'GEO', 'LTU') if k in p and p[k].get(1985, 0) > 0]
    q, tot = p.loc[1985, rep] / p.loc[1985, rep].sum(), (u.reindex(range(1900, 1985)).interpolate(limit_direction='both') / 11.63).to_dict()
    S = partes(tot, q.to_dict(), p.loc[1985, rep].sum() / 11.63)
    for y in u.index[u.index < 1985]:
        if y in p.index:
            p.loc[y, rep] = [u[y] * S[y][k] for k in rep]
    p = p.reindex(range(1900, int(p.index.max()) + 1)).interpolate(limit=2, limit_area='inside').fillna(0) / 11.63      # TWh → millones de toneladas
    p = p.loc[:, p.max() >= .5]
    w = e[e.country == 'World'].set_index('year').oil_production / 11.63
    print('mundo', w.get(2024), 'suma', p.sum(axis=1).loc[[1900, 1950, 1973, 2000, 2024]].round(0).to_dict(), w.loc[[1900, 1950, 1973, 2000]].round(0).to_dict())
    tabla('petroleo_paises.csv', ['anio', 'pais', 'millones_toneladas'], [[y, k, round(v, 3)] for y, f in p.iterrows() for k, v in f.items() if v > 0])
    tabla('petroleo_mundo.csv', ['anio', 'millones_toneladas'], [[int(y), round(v, 1)] for y, v in w.dropna().items()])
    b = sqlite3.connect(F + 'OGIM.gpkg')
    S = {}

    def pon(n, lon, lat, peso, t):
        for x in (n or '').split(', '):
            k = iso(x)
            if k and lon is not None:
                S.setdefault(k, {}).setdefault(t, []).append((lon, lat, peso))
    # antorchas en campos de petróleo (satélite VIIRS): el mismo criterio en todo el mundo
    ant = b.execute("select COUNTRY,LONGITUDE,LATITUDE,FAC_TYPE,MMCF_2012,MMCF_2013,MMCF_2014,MMCF_2015,MMCF_2016,MMCF_2017,MMCF_2018,MMCF_2019,MMCF_2020,MMCF_2021,MMCF_2022,MMCF_2023,MMCF_2024,MMCF_2025 from Natural_Gas_Flaring_Detections").fetchall()
    for x in ant:
        v = max(max(y or 0, 0) for y in x[4:])
        if x[3] == 'OIL' and v > 0:
            pon(x[0], x[1], x[2], v ** .5, 'antorcha')
    # yacimientos: el centro de cada polígono, con peso según su superficie
    for n, tipo, area, g in b.execute('select COUNTRY,RESERVOIR_TYPE,AREA_KM2,geom from Oil_and_Natural_Gas_Fields'):
        if tipo and 'GAS' in tipo and 'OIL' not in tipo or not area or area <= 0:
            continue
        x0, x1, y0, y1 = np.frombuffer(g[8:40], '<f8')
        pon(n, (x0 + x1) / 2, (y0 + y1) / 2, min(area, 4000) ** .6, 'campo')
    for n, x, y in b.execute('select COUNTRY,LONGITUDE,LATITUDE from Offshore_Platforms'):
        pon(n, x, y, 1, 'plataforma')
    for n, x, y, v in b.execute("select COUNTRY,round(LONGITUDE,1),round(LATITUDE,1),sum(OIL_BBL) from Oil_and_Natural_Gas_Production where OIL_BBL>0 group by 1,2,3"):
        pon(n, x, y, v, 'produccion')
    for n, x, y, v in b.execute("select COUNTRY,round(LONGITUDE,1),round(LATITUDE,1),count(*) from Oil_and_Natural_Gas_Wells where COUNTRY not in ('UNITED STATES OF AMERICA') and (FAC_TYPE like '%OIL%' or FAC_TYPE='N/A') group by 1,2,3"):
        pon(n, x, y, v ** .7, 'pozos')
    MEZCLA = {'produccion': 6, 'antorcha': 3, 'campo': 2, 'pozos': 2, 'plataforma': 1}
    filas, sin = [], []
    for k in p.columns:
        s = S.get(k)
        if not s:
            sin.append((k, round(p[k].max(), 1)))
            continue
        L, W = [], []
        for t, l in s.items():
            l = np.array(l, float)
            L.append(l[:, :2])
            W.append(l[:, 2] / l[:, 2].sum() * MEZCLA[t] * min(1, len(l) / 12))
        L, W = np.vstack(L), np.concatenate(W)
        n = int(round(p[k].max()))
        i = azar.choice(len(L), max(n, 1), p=W / W.sum())
        r = .16 * np.sqrt(azar.random(len(i)))
        h = azar.random(len(i)) * 2 * np.pi
        filas += [[k, round(L[j, 0] + a, 3), round(L[j, 1] + c, 3)] for j, a, c in zip(i, r * np.cos(h), r * np.sin(h))]
    print('sin lugares', sin)
    tabla('petroleo_puntos.csv.gz', ['pais', 'lon', 'lat'], filas)
    A = [[iso(x[0]) or '', round(x[1], 3), round(x[2], 3), round(max(x[16] or 0, 0) / 35314.667, 5), round(max(x[17] or 0, 0) / 35314.667, 5)] for x in ant]
    print('quema de gas, miles de millones de m3:', sum(a[3] for a in A), sum(a[4] for a in A))
    A = sorted([a for a in A if a[4] >= .0015], key=lambda a: -a[4])
    print(len(A), sum(a[4] for a in A))
    tabla('antorchas.csv.gz', ['pais', 'lon', 'lat', 'bcm_2024', 'bcm_2025'], A)
    T = {y: sum(max(x[4 + y - 2012] or 0, 0) for x in ant) / 35314.667 for y in range(2012, 2026)}
    tabla('antorchas_mundo.csv', ['anio', 'bcm'], [[y, round(v, 1)] for y, v in T.items()])

# ---------- instalaciones que emiten CO2: centrales, acerías y cementeras
if toca('plantas'):
    x = pd.read_csv(glob.glob(F + 'corso/corso_ps_catalogue*.csv')[0], sep=';')
    x['clase'] = [{'coal': 'carbon', 'gas': 'gas', 'oil': 'petroleo', 'biomass': 'biomasa', 'waste': 'residuos'}.get(f, '') if s == 'power' else {'iron&steel': 'acero', 'cement': 'cemento'}.get(s, 'carbon') for s, f in zip(x.sector, x.fuel)]
    x['mt'] = x.co2_kty / 1000
    x = x.sort_values('mt', ascending=False)
    print(len(x), x.mt.sum(), x.groupby('clase').mt.agg(['sum', 'count']))
    print('las 1.000 mayores', x.mt[:1000].sum() / x.mt.sum(), 'las 100', x.mt[:100].sum())
    tabla('plantas_resumen.csv', ['clase', 'instalaciones', 'mt'], [[k, len(v), round(v.mt.sum(), 1)] for k, v in x.groupby('clase')])
    x = x[x.mt >= .02]
    tabla('plantas.csv.gz', ['pais', 'nombre', 'clase', 'lon', 'lat', 'mt'], [[a.ISO3, a.plant_name, a.clase, round(a.longitude, 3), round(a.latitude, 3), round(a.mt, 3)] for a in x.itertuples()])
