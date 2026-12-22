"""Campos del globo para el motor de luz (site/globo-luz.js), a partir de los mismos polígonos que usa geo.py:
  site/globo/borde.webp    distancia al límite de país o a la costa más cercanos: (v/255)² × 1,6 grados
  site/globo/tierra.webp   distancia con signo a la costa: (v − 128)/127 × 0,4 grados (tierra > 0)
  site/globo/relieve.webp  elevación del terreno, en grises (Shaded Relief, Tom Patterson, dominio público, versión de
                           4096×2048 de github.com/turban/webgl-earth)
  site/globo/estrellas.bin estrellas hasta la magnitud 6 (Yale BSC, vía d3-celestial, BSD): dirección, brillo y color
Con esos campos la costa y las fronteras se dibujan nítidas a cualquier distancia y los países pueden levantarse o hundirse.
    python herramientas/globo/campos.py elev_bump_4k.jpg stars.6.json"""
import json, sys, numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt
from geo import raster, S

def dist(m):
    """Distancia (grados sobre la esfera) de cada píxel al más cercano donde m es verdadero, por franjas de latitud."""
    H, W = m.shape; out = np.full((H, W), 9., np.float32); g = 180 / H; pad = 96; F = 64
    for y in range(0, H, F):
        a, b = max(0, y - pad), min(H, y + F + pad); la = abs((y + F / 2) * g - 90); c = max(.03, np.cos(np.radians(min(89, la))))
        q = m[a:b]; 
        if not q.any(): continue
        lado = min(W // 2, int(pad / c)); q = np.concatenate([q[:, -lado:], q, q[:, :lado]], 1)
        d = edt(~q, sampling=(g, g * c)); out[y:y + F] = d[y - a:y - a + min(F, H - y), lado:lado + W]
    return out

if __name__ == '__main__':
    W = 8192; I = raster(W, W // 2).astype(np.int16); T = I > 0
    lim = np.zeros_like(T); d1 = I != np.roll(I, 1, 1); d2 = I[1:] != I[:-1]
    lim |= d1; lim[1:] |= d2
    D = dist(lim); med = lambda x: cv2.resize(x, (4096, 2048), interpolation=cv2.INTER_AREA)[::-1]
    cv2.imwrite(S + 'borde.webp', np.clip(np.sqrt(med(D) / 1.6) * 255, 0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    co = T != np.roll(T, 1, 1); co[1:] |= T[1:] != T[:-1]; C = dist(co) * np.where(T, 1, -1)
    cv2.imwrite(S + 'tierra.webp', np.clip(med(C.astype(np.float32)) / .4 * 127 + 128, 0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    r = cv2.imread(sys.argv[1], 0); print('relieve', r.shape, r[T.shape[0] // 4:][:9].max(), np.percentile(r[med(T.astype(np.float32)) < .01], [1, 50, 99]))
    cv2.imwrite(S + 'relieve.webp', r, [cv2.IMWRITE_WEBP_QUALITY, 86])
    e = json.load(open(sys.argv[2]))['features']; o = []
    for s in e:
        ra, de = np.radians(s['geometry']['coordinates']); o.append([np.cos(de) * np.sin(ra), np.sin(de), np.cos(de) * np.cos(ra), s['properties']['mag'], float(s['properties']['bv'] or .6)])
    o = np.array(o); np.round(o * [32000, 32000, 32000, 1000, 1000]).astype('<i2').tofile(S + 'estrellas.bin'); print(len(o), 'estrellas')
