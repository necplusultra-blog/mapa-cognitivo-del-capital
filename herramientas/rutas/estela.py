"""Calcula la densidad de las rutas marítimas y prepara las rutas de los barcos para el globo.
    python3 herramientas/rutas/modelo.py && python3 herramientas/rutas/estela.py
Usa estela.c. Salidas: /tmp/rutas/estela.f32 (densidad calculada en cuatro clases: rutas que no dependen de Suez ni de Ormuz;
por Suez; las mismas por el cabo de Buena Esperanza; por Ormuz), que usa real.py, y site/data/globo_rutas.bin (rutas y barcos)."""
import json, os, pickle, struct, subprocess, sys
import cv2, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); TMP = os.environ.get('RUTAS_TMP', '/tmp/rutas')
sys.path.insert(0, os.path.join(RAIZ, 'herramientas', 'globo'))
W, H, M = 4096, 2048, 96
xy, v, rutas, S = pickle.load(open(TMP + '/modelo.pkl', 'rb')); v = v.astype(np.float32)

if not os.path.exists(TMP + '/costa.f32'):
    from campos import dist
    t = cv2.imread(os.path.join(RAIZ, 'site', 'globo', 'tierra.webp'), 0) >= 128
    D = dist(t[::-1])[::-1] * 111.2; D = np.where(t, -1, np.minimum(D, 900)); D.astype(np.float32).tofile(TMP + '/costa.f32')

# rutas con al menos un barco cada 200 días; clase: 0 las demás, 1 por Suez, 2 alternativa por África, 3 por Ormuz
E = {}
from modelo import Red
R = Red(); R.arboles({r[0] for r in rutas})
for a, b, c, km, f, suez, ormuz, panama in rutas:
    if f.sum() < .005: continue
    k = (a, b, 1 if suez else 3 if ormuz else 0); E.setdefault(k, [c, np.zeros(3), ormuz])[1] += f
    if suez: E.setdefault((a, b, 2), [R.camino(a, b, 'africa')[0], np.zeros(3), ormuz])[1] += f
L = list(E.items())
with open(TMP + '/estela.ent', 'wb') as h:
    h.write(struct.pack('i', len(L)))
    for (a, b, cl), (c, f, o) in L:
        h.write(struct.pack('iif', len(c), 3 if o and cl != 2 else cl, f.sum())); h.write(v[c].tobytes())
if not os.path.exists(TMP + '/estela') or os.path.getmtime(TMP + '/estela') < os.path.getmtime(AQUI + '/estela.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-o', TMP + '/estela', AQUI + '/estela.c', '-lm'], check=True)
K = 60.; print(subprocess.run([TMP + '/estela', TMP, str(K)], check=True, capture_output=True, text=True).stdout)

O = np.fromfile(TMP + '/estela.f32', np.float32).reshape(H, W, 4) / K; print('máximos por clase', O.max((0, 1)).round())

# barcos: una estela por cada barco que navega a la vez (600 km por día), sobre las rutas que llevan más tráfico
z = np.fromfile(TMP + '/rutas.f32', np.float32).reshape(len(L), 1 + M * 4); km = z[:, 0]; q = z[:, 1:].reshape(-1, M, 4)
F = np.array([f for (_, (_, f, _)) in L]); cl = np.array([k[2] for k, _ in L]); orm = np.array([o for _, (_, _, o) in L]); nav = F * km[:, None] / 600
print('barcos navegando', nav[cl != 2].sum(0).round(), 'y por África si Suez cerrara', nav[cl == 2].sum(0).round())
NR = 900; sel = np.argsort(-nav.sum(1))[:NR]; print('las', NR, 'rutas mayores llevan', round(nav[sel][cl[sel] != 2].sum() / nav[cl != 2].sum() * 100), '% del tráfico')
rng = np.random.default_rng(7); bar = []
for es in (0, 1):                                                 # cada barco: ruta y carga; las rutas elegidas representan a todas
    s = sel[(cl[sel] == 2) == bool(es)]; tot = nav[(cl == 2) == bool(es)].sum(0)
    for j in range(3):
        p = nav[s, j]; n = int(round(tot[j])); c = np.floor(p / p.sum() * n + rng.random(len(s))).astype(int); pos = {x: i for i, x in enumerate(sel)}
        for x, m in zip(s, c): bar += [(pos[x], j)] * m
bar = np.array(bar); rng.shuffle(bar); lat, lon = np.degrees(np.arcsin(np.clip(q[sel][..., 2], -1, 1))), np.degrees(np.arctan2(q[sel][..., 1], q[sel][..., 0]))
with open(os.path.join(RAIZ, 'site', 'data', 'globo_rutas.bin'), 'wb') as h:
    h.write(np.array([NR, M, len(bar), 0], '<i4').tobytes()); h.write(np.stack([km[sel] / 10, cl[sel] + 4 * orm[sel]], 1).round().astype('<i2').tobytes())
    h.write(np.stack([lat * 180, lon * 180, q[sel][..., 3] * 32000], -1).round().astype('<i2').tobytes()); h.write((bar[:, 0] * 4 + bar[:, 1]).astype('<i2').tobytes())
print(len(bar), 'barcos;', os.path.getsize(os.path.join(RAIZ, 'site', 'data', 'globo_rutas.bin')) // 1024, 'KiB')
