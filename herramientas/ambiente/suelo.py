"""Imágenes de la superficie para las miradas «Bosques» y «Agua» del Globo, y superficie de cada país en estrés hídrico extremo.

    python herramientas/ambiente/suelo.py CARPETA

CARPETA contiene tres descargas (CC BY 4.0):
  drivers_forest_loss_1km_2001_2025_v1_3.tif   causa dominante de la pérdida de bosque, celdas de 0,01° (Zenodo 19485190; Sims et al., 2025)
  hansen_2000_forestcover_025deg.nc            parte de cada celda de 0,25° cubierta de bosque en 2000 (Zenodo 21921989; Hansen et al., 2013)
  la geodatabase de Aqueduct 4.0 (Aq40_*.gdb)  estrés hídrico anual de referencia por cuenca (files.wri.org; Kuzma et al., 2023)

Bosque: el total de cada país es observado (datos_cache/ambiente/bosques_gfw.csv.gz). Dentro del país se reparte en proporción a la parte de
cada píxel donde domina la causa, multiplicada por el bosque que había en 2000; ningún píxel pierde más bosque del que tenía.
Escribe site/globo/bosque.webp (R agricultura, G bosque en 2000, B minería, energía y ciudades; R y B, raíz cuadrada), site/globo/agua.webp
(R puntaje de 0 a 5, G 255 con dato y 128 desierto con poco uso) y datos_cache/ambiente/agua_cuencas.csv.
Necesita rasterio, pyogrio, shapely, netCDF4 y opencv.
"""
import collections, csv, glob, gzip, json, os, sys
import cv2, netCDF4, numpy as np, pyogrio, rasterio, shapely
from rasterio.features import rasterize
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SITIO = os.path.join(RAIZ, 'site', 'globo'); CACHE = os.path.join(RAIZ, 'datos_cache', 'ambiente'); W, H = 4096, 2048


def bosque(car):
    r = rasterio.open(os.path.join(car, 'drivers_forest_loss_1km_2001_2025_v1_3.tif')); a = r.read(1); parte = []
    for clases in ((1,), (2, 6)):   # agricultura permanente; minería, energía y urbanización
        d = np.zeros((H, W), 'float32'); reproject(np.isin(a, clases).astype('uint8') * 255, d, src_transform=r.transform, src_crs='EPSG:4326', dst_transform=from_bounds(-180, -90, 180, 90, W, H), dst_crs='EPSG:4326', resampling=Resampling.average); parte.append(d / 255)
    fc = np.array(netCDF4.Dataset(os.path.join(car, 'hansen_2000_forestcover_025deg.nc'))['band_data'][:], dtype='float32'); fc = np.clip(cv2.resize(fc, (W, H), interpolation=cv2.INTER_CUBIC), 0, 1)
    pais = cv2.resize(cv2.imread(os.path.join(SITIO, 'paises.png'), 0), (W, H), interpolation=cv2.INTER_NEAREST); ids = json.load(open(os.path.join(SITIO, 'ids.json')))
    area = ((180 / H * 111.2) ** 2 * np.cos(np.radians(90 - (np.arange(H) + .5) * 180 / H)) / 1e4)[:, None] * np.ones((1, W), 'float32')   # millones de hectáreas
    tot = collections.defaultdict(lambda: [0, 0])
    for x in csv.DictReader(gzip.open(os.path.join(CACHE, 'bosques_gfw.csv.gz'), 'rt')): tot[x['pais']][0] += int(x['agricultura_ha']) / 1e6; tot[x['pais']][1] += (int(x['mineria_energia_ha']) + int(x['urbanizacion_ha'])) / 1e6
    L = np.zeros((H, W, 2), 'float32')
    for i, c in enumerate(ids):
        m = pais == i + 1
        if c not in tot or not m.any(): continue
        f = np.maximum(fc[m], .02); ar = area[m]
        for q in (0, 1):
            w = parte[q][m] * f; s = (w * ar).sum()
            if not s: continue
            k = tot[c][q] / s
            for _ in range(12):
                l = np.minimum(w * k, f * .98); s = (l * ar).sum()
                if s >= tot[c][q] * .999: break
                k *= min(3, tot[c][q] / max(s, 1e-9))
            L[..., q][m] = l
    raiz = lambda x: (np.sqrt(np.clip(x, 0, 1)) * 255).round().astype('uint8')
    cv2.imwrite(os.path.join(SITIO, 'bosque.webp'), np.dstack([raiz(L[..., 1]), (fc * 255).round().astype('uint8'), raiz(L[..., 0])]), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print('bosque: repartidos', round(float((L * area[..., None]).sum()), 1), 'millones de hectáreas')


def agua(car):
    meta, _, geo, f = pyogrio.raw.read(glob.glob(os.path.join(car, '**', '*.gdb'), recursive=True)[0], layer='baseline_annual', columns=['bws_score', 'bws_cat', 'gid_0', 'area_km2']); D = {k: f[i] for i, k in enumerate(meta['fields'])}
    cat, pun = D['bws_cat'].astype(float), D['bws_score'].astype(float); v = np.where(cat == -9999, 0, np.where(cat == -1, 1, np.round(np.clip(pun, 0, 5) * 50) + 2)).astype('uint8')
    a = rasterize(((x, int(y)) for x, y in zip(shapely.from_wkb(geo), v) if x is not None and not shapely.is_empty(x) and y), out_shape=(H * 2, W * 2), transform=from_bounds(-180, -90, 180, 90, W * 2, H * 2), fill=0, dtype='uint8')[::2, ::2]
    # lo que no tiene dato toma el puntaje vecino, para que la costa no se mezcle con cero; el canal G dice dónde hay dato
    m = (a < 2).astype('uint8'); _, lab = cv2.distanceTransformWithLabels(m, cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL); val = np.where(a >= 2, a - 2, 0).astype('uint8'); idx = np.zeros(lab.max() + 1, 'uint8'); idx[lab[m == 0]] = val[m == 0]
    cv2.imwrite(os.path.join(SITIO, 'agua.webp'), np.dstack([np.zeros_like(a), np.where(a >= 2, 255, np.where(a == 1, 128, 0)).astype('uint8'), idx[lab]]), [cv2.IMWRITE_WEBP_QUALITY, 101])
    A = collections.defaultdict(lambda: [0., 0., 0.])
    for p, k, s in zip(D['gid_0'], cat, D['area_km2'].astype(float)):
        if k >= -1 and p: A[str(p)][0] += s; A[str(p)][1] += s * (k == 4); A[str(p)][2] += s * (k == -1)
    with open(os.path.join(CACHE, 'agua_cuencas.csv'), 'w', encoding='utf-8', newline='') as h:
        w = csv.writer(h); w.writerow(['pais', 'area_km2', 'extremo_km2', 'desierto_km2']); w.writerows([k, *map(round, x)] for k, x in sorted(A.items()) if len(k) == 3 and x[0] > 0)
    print('agua:', len(A), 'países')


if __name__ == '__main__': bosque(sys.argv[1]); agua(sys.argv[1])
