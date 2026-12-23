"""Recortes de la imagen de satélite a 500 metros por píxel, para mirar de cerca Los Bronces y el río Doce.

Uso: OPENCV_IO_MAX_IMAGE_PIXELS=2000000000 python herramientas/ambiente/zonas.py B2.jpg
B2.jpg es la loseta «B2» (90° O a 0°, 0° a 90° S) de Blue Marble Next Generation, diciembre de 2004, con topografía y batimetría
(NASA, dominio público): world.topo.bathy.200412.3x21600x21600.B2.jpg en assets.science.nasa.gov.

El detalle fino de la loseta se multiplica sobre los colores de la imagen que ya usa el globo (site/globo/satelite.webp):
así el recorte no se nota en los bordes. Los límites de cada zona se repiten en site/globo-capas.js (ZONAS).
"""
import os
import sys

import cv2
import numpy as np

SALIDA = os.path.join(os.path.dirname(__file__), '..', '..', 'site', 'globo', '')
ZONAS = {'mariana': (-57, -31, -10, -29), 'bronces': (-84, -58, -24, -42)}   # oeste, este, norte, sur
ANCHO, POR_GRADO = 2560, 240

base, loseta = cv2.imread(SALIDA + 'satelite.webp'), cv2.imread(sys.argv[1])
for n, (x0, x1, y1, y0) in ZONAS.items():
    fina = loseta[int(-y1 * POR_GRADO):int(-y0 * POR_GRADO), int((x0 + 90) * POR_GRADO):int((x1 + 90) * POR_GRADO)]
    alto = int(round(fina.shape[0] * ANCHO / fina.shape[1]))
    fina = cv2.resize(fina, (ANCHO, alto), interpolation=cv2.INTER_AREA).astype('float32')
    k = base.shape[1] / 360
    gruesa = base[int(round((90 - y1) * k)):int(round((90 - y0) * k)), int(round((x0 + 180) * k)):int(round((x1 + 180) * k))]
    gruesa = cv2.resize(gruesa, (ANCHO, alto), interpolation=cv2.INTER_CUBIC).astype('float32')
    s = ANCHO / ((x1 - x0) * k) * 1.1
    r = np.clip((fina + 6) * (cv2.GaussianBlur(gruesa, (0, 0), s) + 6) / (cv2.GaussianBlur(fina, (0, 0), s) + 6) - 6, 0, 255)
    cv2.imwrite(f'{SALIDA}zona_{n}.webp', r.astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(n, ANCHO, alto, os.path.getsize(f'{SALIDA}zona_{n}.webp') // 1024, 'KiB')
