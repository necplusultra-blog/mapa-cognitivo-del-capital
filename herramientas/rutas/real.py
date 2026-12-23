"""El tráfico marítimo real: densidad de señales AIS de los barcos comerciales, enero de 2015 a febrero de 2021
(FMI y Banco Mundial, Global Shipping Traffic Density, CC BY 4.0; Cerdeiro, Komaromi, Liu y Saeed, 2020).
  https://datacatalogfiles.worldbank.org/ddh-published/0037580/5/DR0045405/shipdensity_commercial_.zip (480 MB; el ráster ocupa 9,8 GB)
    gcc -O3 -march=native -o ais ais.c -lm && ./ais ShipDensity_Commercial1.tif /tmp/rutas/ais.f32
    python3 herramientas/rutas/modelo.py && python3 herramientas/rutas/estela.py && python3 herramientas/rutas/real.py
Salidas: site/globo/mar.webp (4096×2048) y mar_8k.webp: densidad por km², en escala logarítmica; site/globo/mar_cambio.webp (1024×512):
qué parte del tráfico de cada lugar pasa por Suez (rojo), por Ormuz (azul) y cuánto crece si lo de Suez rodea África (verde),
según las rutas calculadas. Con ellas el globo sigue, mes a mes, el paso observado en los estrechos."""
import os
import cv2, numpy as np
from scipy.stats import spearmanr
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); TMP = os.environ.get('RUTAS_TMP', '/tmp/rutas'); g = os.path.join(RAIZ, 'site', 'globo')
D = np.fromfile(TMP + '/ais.f32', np.float32).reshape(4096, 8192) / np.cos(np.radians(90 - (np.arange(4096) + .5) * 180 / 4096))[:, None]
O = np.fromfile(TMP + '/estela.f32', np.float32).reshape(2048, 4096, 4)
# contraste: la densidad calculada frente a la observada, en celdas de 1° de mar abierto entre 60° S y 70° N
costa = np.fromfile(TMP + '/costa.f32', np.float32).reshape(2048, 4096); r = lambda x: cv2.resize(x, (360, 180), interpolation=cv2.INTER_AREA)
a, b, m = r(D), r(O[..., 0] + O[..., 1] + O[..., 3]), r(costa) > 60; m[:20] = m[150:] = False
print('Spearman en mar abierto:', round(spearmanr(a[m], b[m])[0], 2), 'celdas', m.sum(), '| donde el cálculo tiene rutas:', round(spearmanr(a[m & (b > 0)], b[m & (b > 0)])[0], 2))
v = np.clip((np.log10(1 + D) - 6.5) / (9.9 - 6.5), 0, 1) * 255
for n, w, q in (('mar.webp', 4096, 76), ('mar_8k.webp', 8192, 52)):
    x = cv2.GaussianBlur(v, (0, 0), .55) if w == 8192 else cv2.resize(v, (w, w // 2), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{g}/{n}', x.round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, os.path.getsize(f'{g}/{n}') // 1024, 'KiB')
# parte de cada clase, suavizada un par de grados para que los cauces reales y los calculados se correspondan
S = np.stack([cv2.GaussianBlur(cv2.resize(np.concatenate([O[:, -256:, i], O[..., i], O[:, :256, i]], 1), (1152, 512), interpolation=cv2.INTER_AREA), (0, 0), 5)[:, 64:-64] for i in range(4)], -1)
t = S[..., 0] + S[..., 1] + S[..., 3] + .4; c = np.stack([S[..., 1] / t, np.minimum(2, S[..., 2] / t) / 2, S[..., 3] / t], -1)
cv2.imwrite(g + '/mar_cambio.webp', (np.clip(c, 0, 1) * 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90]); print('mar_cambio.webp', os.path.getsize(g + '/mar_cambio.webp') // 1024, 'KiB')
for n, la, lo in (('mar Rojo', 20, 38.5), ('golfo Pérsico', 27, 51.5), ('Arábigo', 15, 62), ('El Cabo', -36, 20), ('Atlántico sur', -10, -3), ('Mediterráneo', 34.5, 22)): print(n, c[int((90 - la) / 180 * 512), int((lo + 180) / 360 * 1024)].round(2))
