"""Reparte el petróleo del Imperio ruso y de la URSS entre los países de hoy (1900–1984).

Our World in Data sólo da el total hasta 1984. El reparto usa:
- 1901 y 1921: la parte de Azerbaiyán según su Ministerio de Energía (11 y 2,4 millones de toneladas).
- 1940–1961: la producción de cada república según el Archivo Estatal Ruso de Economía (RGAE), en
  datos_cache/clima/petroleo_urss_republicas.csv (tabla 2 del documento de trabajo COE 87 del Instituto de Investigación
  Económica de la Universidad de Hitotsubashi). «resto» es Rusia y, en cantidades menores, Ucrania, Bielorrusia, Georgia,
  Kirguistán y Tayikistán.
- 1985: la parte de cada país en Our World in Data.
Antes de 1940 se interpola la parte de Azerbaiyán, y lo demás se divide como en 1940. Entre 1961 y 1985 se interpola la
producción de cada república, y Rusia es lo que resta.
Uso: python herramientas/clima/urss.py (rehace datos_cache/clima/petroleo_paises.csv sobre sí mismo)
"""
import csv
import os

C = os.path.join(os.path.dirname(__file__), '..', '..', 'datos_cache', 'clima', '')
BAKU = {1901: 11.0, 1921: 2.4}   # millones de toneladas


def partes(total, parte85, total85):
    """Parte de cada país en cada año. total: {año: millones de toneladas de la URSS}; parte85: {país: parte en 1985}; total85: millones de toneladas en 1985."""
    R = {int(x['anio']): {k: float(v) for k, v in x.items() if k != 'anio'} for x in csv.DictReader(open(C + 'petroleo_urss_republicas.csv'))}
    ks, otros = ['AZE', 'KAZ', 'TKM', 'UZB'], [k for k in parte85 if k not in ('AZE', 'KAZ', 'TKM', 'UZB', 'RUS')]
    P = {}
    for y, r in R.items():
        t = sum(r.values())
        P[y] = {**{k: r[k] / t for k in ks}, **{k: 0 for k in otros}, 'RUS': r['resto'] / t}
    for y, v in BAKU.items():
        a, q = min(.96, v / total[y]), P[1940]
        P[y] = {k: a if k == 'AZE' else (1 - a) * q[k] / (1 - q['AZE']) for k in q}
    P[1985] = dict(parte85)
    ys, S = sorted(P), {}
    for y in range(1900, 1985):
        a = max([z for z in ys if z <= y], default=ys[0])
        b = min(z for z in ys if z >= y)
        f = 0 if a == b or y < ys[0] else (y - a) / (b - a)
        S[y] = {k: P[a].get(k, 0) + (P[b].get(k, 0) - P[a].get(k, 0)) * f for k in P[1985]}
        if a >= 1961 and b == 1985:
            t = {k: (P[a].get(k, 0) * total[a] * (1 - f) + parte85[k] * total85 * f) / total[y] for k in P[1985] if k != 'RUS'}
            S[y] = {**t, 'RUS': 1 - sum(t.values())}
    return S


if __name__ == '__main__':
    F = list(csv.DictReader(open(C + 'petroleo_paises.csv')))
    V = {(int(x['anio']), x['pais']): float(x['millones_toneladas']) for x in F}
    ks = ['RUS', 'KAZ', 'AZE', 'TKM', 'UZB', 'UKR', 'BLR', 'LTU']
    t85 = sum(V.get((1985, k), 0) for k in ks)
    total = {y: sum(V.get((y, k), 0) for k in ks) for y in range(1900, 1985)}
    S = partes(total, {k: V.get((1985, k), 0) / t85 for k in ks}, t85)
    for y in range(1900, 1985):
        for k in ks:
            V[y, k] = total[y] * S[y][k]
    with open(C + 'petroleo_paises.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(['anio', 'pais', 'millones_toneladas'])
        w.writerows([[y, k, round(v, 3)] for (y, k), v in sorted(V.items()) if round(v, 3) > 0])
    for y in (1900, 1901, 1913, 1921, 1932, 1941, 1950, 1961, 1970, 1984):
        print(y, round(total[y], 2), {k: round(V[y, k], 2) for k in ks if V[y, k] > .004})
