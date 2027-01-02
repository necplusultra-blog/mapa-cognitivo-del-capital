"""Actualización diaria de la escena «Clima» del globo. La ejecuta .github/workflows/clima-diario.yml.

Uso: python herramientas/clima/diario.py CARPETA
CARPETA es una copia de la rama «datos-diarios» (o una carpeta vacía). Trae sólo lo que cambió:
  - índices semanales de El Niño y temperatura del mar (NOAA): una imagen nueva cada dos semanas, y el mar de los últimos siete días;
  - extensión y concentración del hielo marino (NSIDC), todos los días;
  - temperatura mensual del planeta (NOAA) y CO2 en Mauna Loa (NOAA), cuando se publican.
De los archivos grandes de la NOAA se leen sólo los días que hacen falta, no el archivo entero.
Si una fuente falla, se conserva lo último que se tenía y se anota en diario.json («avisos»). La página lee esa rama
directamente; si no responde, usa la copia incluida en el sitio.
"""
import csv
import datetime as dt
import io
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import traceback
import urllib.request

import cv2
import h5py
import numpy as np
import pandas as pd
import pyproj
import rasterio
from scipy import ndimage

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, RAIZ)
from sismografo import globo_clima as gc                                  # noqa: E402

D = os.path.abspath(sys.argv[1])
PSL = 'https://downloads.psl.noaa.gov/Datasets/'
CPC = 'https://www.cpc.ncep.noaa.gov/data/indices/'
HIELO = 'https://noaadata.apps.nsidc.org/NOAA/G02135/'
CO2 = 'https://raw.githubusercontent.com/datasets/co2-ppm/main/data/co2-mm-mlo.csv'
AGENTE = {'User-Agent': 'mapa-cognitivo-del-capital (github.com/necplusultra-blog/mapa-cognitivo-del-capital)'}
INI = dt.date(2026, 1, 14)                                               # primera semana de la serie
for c in ('globo', 'datos', 'cuadros'):
    os.makedirs(f'{D}/{c}', exist_ok=True)
E = json.load(open(f'{D}/estado.json')) if os.path.exists(f'{D}/estado.json') else {}
avisos = []


def pide(u, cab=None, metodo='GET', veces=4):
    for i in range(veces):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={**AGENTE, **(cab or {})}, method=metodo), timeout=90)
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429 or i == veces - 1:
                raise
        except OSError:
            if i == veces - 1:
                raise
        time.sleep(5 * 2 ** i)


def baja(u, a=None):
    with pide(u) as r:
        if a is None:
            return r.read()
        with open(a, 'wb') as f:
            shutil.copyfileobj(r, f, 1 << 20)


def sello(u):
    with pide(u, metodo='HEAD') as r:
        return r.headers.get('ETag') or r.headers.get('Last-Modified')


class Remoto(io.RawIOBase):
    """Archivo remoto que se lee por trozos de 512 KiB, para no bajar entero un archivo de cientos de megas."""
    B = 1 << 19

    def __init__(s, u):
        s.u, s.p, s.c, s.bajado = u, 0, {}, 0
        with pide(u, metodo='HEAD') as r:
            s.n = int(r.headers['Content-Length'])

    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p

    def seek(s, o, w=0):
        s.p = o if w == 0 else s.p + o if w == 1 else s.n + o
        return s.p

    def trozo(s, k):
        if k not in s.c:
            with pide(s.u, {'Range': f'bytes={k * s.B}-{min(s.n, (k + 1) * s.B) - 1}'}) as r:
                assert r.status == 206, 'el servidor no entrega el archivo por partes'
                s.c[k] = r.read()
            s.bajado += len(s.c[k])
            if len(s.c) > 160:
                s.c.pop(next(iter(s.c)))
        return s.c[k]

    def readinto(s, b):
        n = min(len(b), s.n - s.p)
        if n <= 0:
            return 0
        k = s.p // s.B
        t = s.trozo(k)[s.p - k * s.B:][:n]
        b[:len(t)] = t
        s.p += len(t)
        return len(t)


def abre(u):
    r = Remoto(u)
    return h5py.File(io.BufferedReader(r, 1 << 16), 'r'), r


def escribe(nombre, filas):
    with open(f'{D}/datos/{nombre}', 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerows(filas)


def lee(nombre):
    with open(f'{D}/datos/{nombre}', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def octeto(a, lo, hi):
    return np.clip(np.round((a - lo) / (hi - lo) * 255), 0, 255).astype('uint8')


def rellena(a):
    b = np.hstack([a, a, a])
    i = ndimage.distance_transform_edt(np.isnan(b), return_distances=False, return_indices=True)
    return b[tuple(i)][:, a.shape[1]:2 * a.shape[1]]


def webp(nombre, m, q):
    cv2.imwrite(f'{D}/globo/{nombre}', cv2.merge([m, m, m]), [cv2.IMWRITE_WEBP_QUALITY, q])


# ---------- temperatura del mar
class Mar:
    """Anomalía del promedio de siete días respecto de 1991–2020 en la misma fecha (OISST v2.1)."""
    def __init__(s):
        s.f = {}

    def archivo(s, y):
        if y not in s.f:
            s.f[y] = abre(PSL + 'noaa.oisst.v2.highres/' + (f'sst.day.mean.{y}.nc' if y else 'sst.day.mean.ltm.1991-2020.nc'))
        return s.f[y][0]

    def dia(s, f):
        d = s.archivo(f.year)['sst']
        i = f.timetuple().tm_yday - 1
        return s.limpia(d[i]) if i < d.shape[0] else None

    def normal(s, f):
        i = min(364, (dt.date(2027, f.month, f.day) if (f.month, f.day) != (2, 29) else dt.date(2027, 2, 28)).timetuple().tm_yday - 1)
        return s.limpia(s.archivo(0)['sst'][i])

    @staticmethod
    def limpia(a):
        a = np.asarray(a, 'float32').copy()
        a[(a < -5) | (a > 60)] = np.nan
        return a

    def ultimo(s, hoy):
        for y in (hoy.year, hoy.year - 1):
            try:
                return dt.date(y, 1, 1) + dt.timedelta(s.archivo(y)['sst'].shape[0] - 1)
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
        raise RuntimeError('sin datos de OISST')

    def semana(s, dias):
        a, n = [s.dia(d) for d in dias], [s.normal(d) for d in dias]
        assert all(x is not None for x in a)
        return np.nanmean(a, 0) - np.nanmean(n, 0), np.nanmean(a, 0)


def indices():
    def tabla(f):
        r = {}
        for l in baja(CPC + f).decode('latin-1').splitlines():
            p = l.replace('-', ' -').split()
            if len(p) in (5, 9) and p[0][:2].isdigit():
                r[dt.datetime.strptime(p[0], '%d%b%Y').date()] = [float(x) for x in p[1:]]
        return r
    x, y = tabla('wksst9120.for'), tabla('rel_wksst9120.txt')
    assert len(x) > 2300 and max(x) >= dt.date(2026, 12, 16), 'tabla de índices incompleta'
    # si falta el índice relativo de la última semana, esa semana espera
    escribe('nino_semanal.csv', [['semana', 'nino12_anomalia', 'nino34_temperatura', 'nino34_anomalia', 'nino34_relativa']] + [[k, v[1], v[4], v[5], (y.get(k) or [''] * 4)[2]] for k, v in x.items() if k < dt.date(2026, 1, 1) or k in y])


def mar():
    m = Mar()
    hoy = dt.datetime.now(dt.timezone.utc).date()
    fin = m.ultimo(hoy)
    sem = max(dt.date.fromisoformat(x['semana']) for x in lee('nino_semanal.csv'))
    j, cu = 0, []
    while True:                                                            # una imagen cada dos semanas
        c = INI + dt.timedelta(14 * j)
        if c > sem or c + dt.timedelta(3) > fin:
            break
        n = f'{D}/cuadros/mar_{c}.png'
        if not os.path.exists(n):
            z, _ = m.semana([c + dt.timedelta(i) for i in range(-3, 4)])
            z = np.roll(np.nanmean(z.reshape(360, 2, 720, 2), axis=(1, 3))[::-1], 360, 1)
            cv2.imwrite(n, octeto(cv2.GaussianBlur(rellena(z).astype('float32'), (0, 0), .6), -6, 8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
            print('imagen nueva', c)
        cu.append(cv2.imread(n, 0))
        j += 1
    assert len(cu) >= 25
    M = np.zeros((-(-len(cu) // 5) * 360, 5 * 720), 'uint8')
    for i, z in enumerate(cu):
        M[i // 5 * 360:(i // 5 + 1) * 360, i % 5 * 720:(i % 5 + 1) * 720] = z
    webp('clima_mar.webp', M, 80)
    # la última semana que se muestra es la de la última imagen, o la siguiente si ya tiene índice
    ult = INI + dt.timedelta(14 * (len(cu) - 1))
    open(f'{D}/datos/nino_ultima_imagen.txt', 'w').write(str(min(sem, ult + dt.timedelta(7))))
    # los últimos siete días
    if E.get('mar_hoy') != str(fin) or not os.path.exists(f'{D}/cuadros/hoy_mar.png'):
        z, t = m.semana([fin - dt.timedelta(i) for i in range(7)])
        w = np.cos(np.radians(np.asarray(m.archivo(0)['lat'][:])))[:, None] * np.ones(1440)
        w[(np.abs(np.asarray(m.archivo(0)['lat'][:])) > 60)] = 0
        k = ~np.isnan(z)
        E['mar_hoy'], E['mar_media'], E['mar_anomalia'] = str(fin), round(float((t * w)[k].sum() / w[k].sum()), 2), round(float((z * w)[k].sum() / w[k].sum()), 2)
        z = np.roll(z[::-1], 720, 1)
        cv2.imwrite(f'{D}/cuadros/hoy_mar.png', octeto(cv2.GaussianBlur(rellena(z).astype('float32'), (0, 0), .8), -6, 8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    print('mar hasta', fin, len(cu), 'imágenes;', E['mar_media'], E['mar_anomalia'], '| bajado', sum(r.bajado for _, r in m.f.values()) >> 20, 'MiB')


def hielo():
    r = {}
    for h, n in (('N', 'north'), ('S', 'south')):
        x = pd.read_csv(io.BytesIO(baja(f'{HIELO}{n}/daily/data/{h}_seaice_extent_daily_v4.0.csv')), skiprows=[1], skipinitialspace=True)
        x.columns = [c.strip() for c in x.columns]
        x['f'] = pd.to_datetime(dict(year=x.Year, month=x.Month, day=x.Day))
        x = x.set_index('f').Extent.astype(float)
        f = x.index[-1]
        v = float(x[x.index > f - pd.Timedelta(5, 'D')].mean())            # promedio de cinco días, como lo presenta el NSIDC
        q = [float(x[(x.index > g - pd.Timedelta(5, 'D')) & (x.index <= g)].mean()) for g in (f.replace(year=a, day=min(f.day, 28) if f.month == 2 else f.day) for a in range(1981, 2011))]
        a = [float(x[(x.index > g - pd.Timedelta(5, 'D')) & (x.index <= g)].mean()) for g in (f.replace(year=a, day=min(f.day, 28) if f.month == 2 else f.day) for a in range(1979, f.year))]
        r[h] = (f.date(), round(v, 2), round(float(np.nanmean(q)), 2), int(sum(z <= v for z in a if z == z)) + 1)
    f = min(r['N'][0], r['S'][0])
    assert r['N'][1] > 1 and r['S'][1] > 1
    escribe('hielo_hoy.csv', [['fecha', 'artico', 'artico_media', 'artico_puesto', 'antartida', 'antartida_media', 'antartida_puesto'], [f, *r['N'][1:], *r['S'][1:]]])
    # concentración del último día, en grados de longitud y latitud
    if E.get('hielo_hoy') != str(f) or not os.path.exists(f'{D}/cuadros/hoy_hielo.png'):
        lat = 90 - (np.arange(720) + .5) / 4
        lon = -180 + (np.arange(1440) + .5) / 4
        o = np.zeros((720, 1440), 'float32')
        MES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
        for h, n in (('N', 'north'), ('S', 'south')):
            with rasterio.MemoryFile(baja(f'{HIELO}{n}/daily/geotiff/{f.year}/{f.month:02d}_{MES[f.month - 1]}/{h}_{f:%Y%m%d}_concentration_v4.0.tif')) as mf, mf.open() as d:
                z = d.read(1).astype('float32')
                z[z == 2510] = 1000                                        # el hueco del polo, sin medición, se da por cubierto
                z[z > 1000] = np.nan
                i = ndimage.distance_transform_edt(np.isnan(z), return_distances=False, return_indices=True)
                z = z[tuple(i)]
                s = lat > 30 if h == 'N' else lat < -38
                LO, LA = np.meshgrid(lon, lat[s])
                X, Y = pyproj.Transformer.from_crs(4326, d.crs, always_xy=True).transform(LO, LA)
                t = d.transform
                o[s] = cv2.remap(z, ((X - t.c) / t.a - .5).astype('float32'), ((Y - t.f) / t.e - .5).astype('float32'), cv2.INTER_LINEAR, borderValue=0) / 1000
        cv2.imwrite(f'{D}/cuadros/hoy_hielo.png', octeto(o, 0, 1), [cv2.IMWRITE_PNG_COMPRESSION, 9])
        E['hielo_hoy'] = str(f)
    print('hielo', f, r['N'][1:], r['S'][1:])


def aire():
    u = PSL + 'noaaglobaltemp/v6/air.mon.anom.v6.nc'
    s = sello(u)
    if E.get('aire') == s and os.path.exists(f'{D}/globo/clima_aire.webp'):
        return print('temperatura: sin cambios')
    with tempfile.TemporaryDirectory() as t:
        baja(u, t + '/noaagt6.nc')
        subprocess.run([sys.executable, os.path.join(RAIZ, 'herramientas', 'clima', 'datos.py'), t, 'aire'], check=True, env={**os.environ, 'SALIDA': D})
    E['aire'] = s


def co2():
    x = pd.read_csv(io.BytesIO(baja(CO2)))
    assert len(x) > 800
    escribe('co2_ppm_mensual.csv', [['fecha', 'promedio', 'desestacionalizado']] + [[a, b, c] for a, b, c in zip(x['Date'], x['Average'], x['Trend'])])


class Demora(Exception):
    """Una fuente que tarda demasiado. No es un OSError, para que pide() no lo tome por un corte y vuelva a intentarlo."""


def corta(*_):
    raise Demora()


signal.signal(signal.SIGALRM, corta)
for f in (indices, mar, hielo, aire, co2):
    try:
        signal.setitimer(signal.ITIMER_REAL, 270, 5)                       # cuatro minutos y medio por fuente: una que responde a cuentagotas agotaba los treinta del trabajo
        try:
            f()
        finally:
            signal.setitimer(signal.ITIMER_REAL, 0)
    except Exception as e:                                                 # una fuente caída o muy lenta no detiene a las demás
        traceback.print_exc()
        avisos.append(f'{f.__name__}: {type(e).__name__}')

hoy = str(dt.datetime.now(dt.timezone.utc).date())
if len(avisos) < 5:
    webp('clima_hoy.webp', np.vstack([cv2.imread(f'{D}/cuadros/hoy_mar.png', 0), cv2.imread(f'{D}/cuadros/hoy_hielo.png', 0)]), 86)
    open(f'{D}/datos/al_dia.txt', 'w').write(hoy)
    escribe('hoy.csv', [['mar', 'media', 'anomalia', 'hielo'], [E['mar_hoy'], E['mar_media'], E['mar_anomalia'], E['hielo_hoy']]])
    J = dict(version=1, dia=hoy, aire=gc.aire_(lee('temperatura_anual.csv'), lee('co2_ppm_mensual.csv')[-1]), mar=gc.mar_(lee('nino_semanal.csv'), open(f'{D}/datos/nino_ultima_imagen.txt').read()),
             hielo=dict(hoy=gc.hoy_(lee('hielo_hoy.csv'))), hoy=gc.dia_(lee('hoy.csv')), avisos=avisos)
    json.dump(J, open(f'{D}/diario.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    json.dump(E, open(f'{D}/estado.json', 'w'), indent=1)
    open(f'{D}/LEEME.md', 'w', encoding='utf-8').write('# Datos diarios del clima\n\nEsta rama la escribe cada día `.github/workflows/clima-diario.yml` y la lee la escena «Clima» del globo. No se edita a mano: cada actualización la reemplaza entera.\n\n'
                                                      'Fuentes: NOAA (OISST v2.1, NOAAGlobalTemp v6, Climate Prediction Center, CO₂ en Mauna Loa) y NSIDC (Sea Ice Index v4).\n')
    print('listo', hoy, 'avisos:', avisos or 'ninguno')
for a in avisos:
    print('::warning::Clima diario, no se pudo traer', a)
sys.exit(1 if len(avisos) == 5 else 0)
