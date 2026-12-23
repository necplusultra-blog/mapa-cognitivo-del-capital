"""Guarda la red marítima mundial (nodos y tramos) en datos_cache/rutas/red_maritima.npz.
Origen: Global Shipping Lane Network (Oak Ridge National Laboratory, 2000), completada por Eurostat con datos AIS
(SeaRoute) y por el paquete searoute 1.7.1 para Python (Apache-2.0).
    pip download searoute==1.7.1 --no-deps -d CARPETA && unzip CARPETA/*.whl -d CARPETA && python -I herramientas/rutas/red.py CARPETA"""
import os, runpy, sys
import numpy as np
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
m = runpy.run_path(os.path.join(sys.argv[1], 'searoute', 'data', 'marnet_dict.py'))
N = {k: i for i, k in enumerate(m['node_list'])}; E = {}
for a, v in m['edge_list'].items():
    for b, d in v.items():
        if b not in N: N[b] = len(N)
        i, j = sorted((N[a], N[b])); E[(i, j)] = (d['weight'], d.get('passage') or '')
xy = np.array(list(N), np.float32); xy[:, 0] = (xy[:, 0] + 180) % 360 - 180
e = np.array(list(E), np.int32); p = sorted({v[1] for v in E.values()})
np.savez_compressed(os.path.join(RAIZ, 'datos_cache', 'rutas', 'red_maritima.npz'), xy=xy, tramos=e, km=np.array([v[0] for v in E.values()], np.float32), paso=np.array([p.index(v[1]) for v in E.values()], np.uint8), pasos=np.array(p))
print(len(N), 'nodos', len(E), 'tramos', p)
