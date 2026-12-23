"""Prepara los datos del capítulo «Aceleración» a partir de los archivos originales.

Uso: python herramientas/aceleracion/datos.py CARPETA
CARPETA contiene:
  boe.xlsx         A millennium of macroeconomic data for the UK, v3.1 (Bank of England)
  epoch.csv        Notable AI Models (Epoch AI): epoch.ai/data/notable_ai_models.csv
  transistores.dat transistores por microprocesador, miles (K. Rupp): github.com/karlrupp/microprocessor-trend-data, 50yrs/transistors.dat
  una2.bin         PIB por actividad y país, dólares corrientes (ONU, National Accounts Main Aggregates, archivo 2)
  herrendorf.csv   empleo por sector (Herrendorf et al.), vía Our World in Data: grapher/employment-by-economic-sector.csv
  wbind.json       industria, % del empleo (OIT, vía Banco Mundial, SL.IND.EMPL.ZS)

Escribe datos_cache/aceleracion/*.csv, que lee sismografo/aceleracion.py.
"""
import csv
import json
import os
import sys

import numpy as np
import pandas as pd
from python_calamine import CalamineWorkbook

F = sys.argv[1].rstrip('/') + '/'
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '')
C = R + 'datos_cache/aceleracion/'


def tabla(n, cab, filas):
    with open(C + n, 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(cab)
        w.writerows(filas)
    print(n, len(filas))


# ---------- Gran Bretaña, 1760–2016 (Bank of England)
W = CalamineWorkbook.from_path(F + 'boe.xlsx')
hojas = {}


def ser(hoja, col):
    if hoja not in hojas:
        hojas[hoja] = W.get_sheet_by_name(hoja).to_python()
    d = {}
    for x in hojas[hoja]:
        try:
            d[int(float(x[0]))] = float(x[col])
        except (ValueError, TypeError, IndexError):
            pass
    return d


prod = ser('A56. Productivity', 14)                         # producto por hora, 2013 = 100
horas = ser('A54. Hours worked', 47)                        # horas semanales, promedio de todos los ocupados
sal = ser('A48. Real Earnings ', 1)                         # salario semanal real, 1900 = 100
part = {**ser('A56. Productivity', 1), **ser('A56. Productivity', 2)}     # parte del trabajo en el ingreso (Clark hasta 1854)
pib = ser('A17. GDP(I) components', 48)                     # ingreso nacional a costo de factores
obr = {**ser('A52a. Wages, Salaries and Comp', 2), **{y: v for y, v in ser('A52a. Wages, Salaries and Comp', 31).items() if y <= 1919}}   # salarios de los obreros manuales
r = lambda d, y, n: round(d[y], n) if y in d else ''
tabla('gran_bretana.csv', ['anio', 'producto_hora', 'horas_semana', 'salario_semanal_real', 'parte_trabajo', 'ingreso_nacional', 'salarios_obreros'],
      [[y, r(prod, y, 4), r(horas, y, 3), r(sal, y, 3), r(part, y, 4), r(pib, y, 1) if y in obr else '', r(obr, y, 1) if y in pib else ''] for y in range(1750, 2017)])

# ---------- cómputo de entrenamiento de los modelos de IA (Epoch AI)
e = pd.read_csv(F + 'epoch.csv')
e['d'] = pd.to_datetime(e['Publication date'], errors='coerce')
e = e[e['Training compute (FLOP)'].notna() & (e.d >= '2010-01-01')].sort_values('d')
tabla('computo_ia.csv', ['modelo', 'organizacion', 'fecha', 'flop'], [[a.Model, a.Organization, a.d.date(), f'{v:.4g}'] for a, v in zip(e.itertuples(), e['Training compute (FLOP)'])])

# ---------- transistores por microprocesador (Rupp)
T = [l.split() for l in open(F + 'transistores.dat') if l[:1] in '12']
T = sorted((float(a), float(b) * 1000) for a, b in (x[:2] for x in T))
tabla('transistores.csv', ['fecha', 'transistores'], [[a, int(b)] for a, b in T])

# ---------- industria del mundo por país (ONU, dólares corrientes)
q = W2 = CalamineWorkbook.from_path(F + 'una2.bin').get_sheet_by_index(0).to_python()
cab = [int(float(c)) if str(c).replace('.', '').isdigit() else c for c in q[2]]
d = pd.DataFrame(q[3:], columns=cab)
m, ind = (d[d.IndicatorName.str.contains(k, regex=False)].set_index('Country').drop(columns=['CountryID', 'IndicatorName']).apply(pd.to_numeric, errors='coerce') for k in ('Manufacturing (ISIC D)', '(ISIC C-E)'))
# China sólo separa la manufactura desde 2004: antes se aplica a toda su industria la proporción de ese año
y0 = m.loc['China'].first_valid_index()
k = m.loc['China', y0] / ind.loc['China', y0]
for y in m.columns:
    if y < y0:
        m.loc['China', y] = ind.loc['China', y] * k
print('China: manufactura desde', y0, 'proporción', round(k, 3))
EX = ['Russian Federation', 'Ukraine', 'Belarus', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Tajikistan', 'Kyrgyzstan', 'Armenia', 'Azerbaijan', 'Georgia', 'Republic of Moldova', 'Estonia', 'Latvia', 'Lithuania', 'USSR (Former)']
G = {'gran_bretana': ['United Kingdom'], 'francia_alemania': ['France', 'Germany'], 'rusia_urss': EX, 'eeuu': ['United States'], 'japon': ['Japan'], 'china': ['China'], 'india': ['India']}
filas = []
for y in m.columns:
    v = {g: float(m.loc[[c for c in l if c in m.index and (c != 'USSR (Former)' or not m.loc['Russian Federation', y] > 0)], y].sum()) for g, l in G.items()}
    t = float(m.loc[[c for c in m.index if c != 'USSR (Former)' or not m.loc['Russian Federation', y] > 0], y].sum())
    filas.append([y, *[round(v[g] / t * 100, 2) for g in G], round(100 - sum(v.values()) / t * 100, 2), round(t / 1e9)])
tabla('manufactura_onu.csv', ['anio', *G, 'resto', 'mundo_mil_millones_usd'], filas)
# Bairoch (1982), pp. 296 y 304: partes de la producción manufacturera mundial, artesanía incluida
B = {1750: [1.9, 6.9, 5.0, .1, 3.8, 32.8, 24.5], 1800: [4.3, 7.7, 5.6, .8, 3.5, 33.3, 19.7], 1830: [9.5, 8.7, 5.6, 2.4, 2.8, 29.8, 17.6], 1860: [19.9, 12.8, 7.0, 7.2, 2.6, 19.7, 8.6], 1880: [22.9, 16.3, 7.6, 14.7, 2.4, 12.5, 2.8],
     1900: [18.5, 20.0, 8.8, 23.6, 2.4, 6.2, 1.7], 1913: [13.6, 20.9, 8.2, 32.0, 2.7, 3.6, 1.4], 1928: [9.9, 17.6, 5.3, 39.3, 3.3, 3.4, 1.9], 1938: [10.7, 17.1, 9.0, 31.4, 5.2, 3.1, 2.4], 1953: [8.4, 9.1, 10.7, 44.7, 2.9, 2.3, 1.7],
     1963: [6.4, 10.2, 14.2, 35.1, 5.1, 3.5, 1.8], 1973: [4.9, 9.4, 14.4, 33.0, 8.8, 3.9, 2.1], 1980: [4.0, 8.6, 14.8, 31.5, 9.1, 5.0, 2.3]}
tabla('manufactura_bairoch.csv', ['anio', *G, 'resto'], [[y, *v, round(100 - sum(v), 1)] for y, v in B.items()])

# ---------- la industria en el empleo
h = pd.read_csv(F + 'herrendorf.csv')
h.columns = ['pais', 'iso', 'anio', 's', 'i', 'a']
h['p'] = h.i / (h.s + h.i + h.a) * 100
filas = [[x.iso, int(x.anio), round(x.p, 2), 'herrendorf'] for x in h[h.p.notna()].itertuples()]
ult = {k: max(f[1] for f in filas if f[0] == k) for k in {f[0] for f in filas}}
for x in json.load(open(F + 'wbind.json'))[1]:
    k, y = x['countryiso3code'], int(x['date'])
    if x['value'] is not None and y > ult.get(k, 0):
        filas.append([k, y, round(x['value'], 2), 'oit'])
tabla('industria_empleo.csv', ['pais', 'anio', 'porcentaje', 'fuente'], sorted(filas))
