"""Un teléfono: el trabajo del mundo que contiene un iPhone (24 dic. 2026).

El teléfono es el iPhone 16 Pro de 256 GB, porque es el último cuyo costo se publicó pieza por pieza: TechInsights para The Wall Street Journal
(abril de 2025). Precio en EE.UU., 1.100 dólares; piezas, 549,73; montaje y pruebas, unos 30.

Cada pieza se trata como una exportación de la rama y el país que la fabrican (electrónica de Taiwán para el procesador, de
Japón para las cámaras, etc.; lo que no tiene origen publicado, como electrónica china). Con el origen del valor agregado de esas exportaciones
(OCDE, TiVA 2026, año 2024; herramientas/telefono.py) su costo se reparte entre los países y ramas de los que proviene, y con las horas por
dólar de valor agregado de cada rama de cada país (OCDE, TiM 2025: ocupados y valor agregado de 2022; Penn World Table 11.0: horas anuales por
ocupado) se convierte en horas. Es el trabajo de toda la cadena, también el del comercio, el transporte y las finanzas que la atraviesan.

Es una estimación: supone que cada pieza se parece al promedio de lo que exporta su rama. No mide el teléfono de una persona, sino la
división mundial del trabajo que hace falta para que exista.

Se añade el trabajo de la propia Apple (166.000 empleados a tiempo completo en 2025, repartidos por dólar vendido) y, aparte, los cuidados no pagados,
en la proporción mundial entre las horas de cuidados y las del resto del trabajo (sismografo/posible.py).

Salida: site/data/telefono.json y resultados/telefono_paises.csv, telefono_ramas.csv
"""
import json, os

import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# pieza, costo en dólares (TechInsights / WSJ, 2025), país y rama que la exportan
PIEZAS = [('camaras', 126.95, 'JPN', 'C26'), ('procesador', 90.85, 'TWN', 'C26'), ('pantalla', 37.97, 'KOR', 'C26'), ('modem', 26.62, 'USA', 'C26'), ('memoria', 21.80, 'USA', 'C26'),
          ('caja', 20.79, 'CHN', 'C25'), ('almacenamiento', 20.59, 'JPN', 'C26'), ('bateria', 4.10, 'CHN', 'C27'), ('otras', 200.06, 'CHN', 'C26'), ('montaje', 30.00, 'CHN', 'C26')]
PRECIO = 1100
APPLE = dict(empleados=166000, ventas_musd=416161, horas_ano=1900)   # 10-K del año fiscal 2025
VENTAS_ANUALES_MILL = 247.8   # iPhone entregados en 2025 (IDC)
SALARIO = dict(yuan_hora=25, yuan_por_dolar=7.2)   # China Labor Watch (2025), Zhengzhou
GRUPOS = {'electronica': ['C26', 'C27'], 'materiales': ['C16', 'C17_18', 'C19', 'C20', 'C21', 'C22', 'C23', 'C241_2431', 'C242_2432', 'C25'], 'minas': ['B05', 'B06', 'B07', 'B08', 'B09'],
          'otras_fabricas': ['C10T12', 'C13T15', 'C28', 'C29', 'C301', 'C302T309', 'C31T33'], 'campo': ['A01', 'A02', 'A03'], 'energia': ['D', 'E', 'F'], 'transporte': ['H49', 'H50', 'H51', 'H52', 'H53'],
          'comercio': ['G'], 'finanzas': ['K', 'L'], 'servicios': ['I', 'J58T60', 'J61', 'J62_63', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T']}
MINERALES = ['Copper', 'Cobalt', 'Lithium (Li2O)', 'Rare Earths (REO)', 'Tantalum (Ta2O5)', 'Tin', 'Tungsten (W)', 'Gold']
RAROS = {'MAR'}   # empleo por rama inverosímil en TiM: se usa la mediana mundial de la rama


def calcular(out=None, site=None):
    C = os.path.join(RAIZ, 'datos_cache'); out = out or os.path.join(RAIZ, 'resultados'); site = site or os.path.join(RAIZ, 'site')
    o = pd.read_csv(os.path.join(C, 'telefono', 'tiva_origen.csv.gz'))
    t = pd.read_csv(os.path.join(C, 'ocde_tim_2025.csv.gz')); t = t[(t.anio == 2022) & ~t.pais.isin({'G20'} | RAROS) & (t.VA_musd > 5)].copy()
    p = pd.read_stata(os.path.join(C, 'pwt110.dta'), columns=['countrycode', 'year', 'avh']).dropna().sort_values('year').groupby('countrycode').avh.last()
    t['hd'] = t.EMPN_miles * 1e3 * t.pais.map(p).fillna(2000) / (t.VA_musd * 1e6)
    t.loc[t.hd <= 0, 'hd'] = np.nan
    med = t.groupby('actividad').hd.median(); hd = t.set_index(['pais', 'actividad']).hd
    r2g = {r: g for g, rs in GRUPOS.items() for r in rs}; L = []
    for k, usd, e, r in PIEZAS:
        d = o[(o.exportador == e) & (o.rama == r)].copy(); d['pieza'] = k; d['usd'] = usd * d.parte / d.parte.sum()
        d['hd'] = hd.reindex(pd.MultiIndex.from_frame(d[['pais', 'rama_origen']])).values; d['hd'] = d.hd.fillna(d.rama_origen.map(med)); d['h'] = d.usd * d.hd; d['g'] = d.rama_origen.map(r2g); L.append(d)
    a = pd.concat(L); total = float(a.h.sum()); costo = sum(x[1] for x in PIEZAS)
    ap = APPLE['empleados'] * APPLE['horas_ano'] / (APPLE['ventas_musd'] * 1e6) * PRECIO
    paises = a.groupby('pais').agg(h=('h', 'sum'), usd=('usd', 'sum')).sort_values('h', ascending=False)
    resto = [c for c in paises.index if '_' in c]; nombrados = paises.drop(resto)
    con_minuto = int((nombrados.h * 60 >= 1).sum())
    piezas = []
    for k, usd, e, r in PIEZAS:
        x = a[a.pieza == k]; y = x.groupby('pais').h.sum().sort_values(ascending=False)
        piezas.append(dict(k=k, usd=usd, de=e, h=round(float(x.h.sum()), 2), g={g: round(float(v), 3) for g, v in x.groupby('g').h.sum().items()}, p={c: round(float(v), 4) for c, v in y.items() if '_' not in c and v * 3600 >= 5}))
    cu = json.load(open(os.path.join(site, 'data', 'posible.json'))); razon = cu['cuidados_mm'] / cu['horas_mm']
    J = dict(precio=PRECIO, costo=round(costo, 2), piezas=piezas, horas=round(total, 1), apple_h=round(ap, 2), resto_h=round(float(paises.loc[resto].h.sum()), 2), n_paises=con_minuto,
             paises=[dict(p=c, h=round(float(r.h), 3), usd=round(float(r.usd), 2)) for c, r in nombrados.iterrows()], grupos={g: round(float(v), 2) for g, v in a.groupby('g').h.sum().items()}, grupos_usd={g: round(float(v), 2) for g, v in a.groupby('g').usd.sum().items()},
             cuidados_h=round((total + ap) * razon, 1), cuidados_mujeres=cu['cuidados_mujeres'], ventas_mill=VENTAS_ANUALES_MILL, horas_todas_mm=round((total + ap) * VENTAS_ANUALES_MILL / 1e3, 1),
             personas_mill=round((total + ap) * VENTAS_ANUALES_MILL / cu['horas_ano'], 2), salario_usd=round(SALARIO['yuan_hora'] / SALARIO['yuan_por_dolar'], 2), horas_para_comprarlo=round(PRECIO / (SALARIO['yuan_hora'] / SALARIO['yuan_por_dolar'])))
    # minerales del teléfono: los tres primeros productores (World Mining Data, de site/data/globo.json) y puntos de luz para el mapa (GeoNames)
    try:
        g = json.load(open(os.path.join(site, 'data', 'globo.json'), encoding='utf-8')); w = g['wmd']; J['minerales'] = dict(anio=w['anio'], l=[dict(k=k.split(' (')[0].strip(), n=w['nombres'][k][:2], p=w['clave'][k][:3]) for k in MINERALES if k in w['clave']])
        d = pd.DataFrame([x[:4] for x in g['puntos']], columns=['la', 'lo', 'p', 'w']); d = d[d.p.isin(set(nombrados.index)) & (d.w > 0)].sort_values(['p', 'w'], ascending=[True, False]); d['s'] = d.w / d.groupby('p').w.transform('sum')
        d = d[(d.groupby('p').cumcount() < 260) & (d.groupby('p').s.cumsum() - d.s < .93)]; L = {}
        for p_, x in d.groupby('p'): L[p_] = [v for la, lo, s in zip(x.la, x.lo, x.s / x.s.sum()) for v in (round(float(la), 1), round(float(lo), 1), round(float(s) * 1e4))]
        # GeoNames no trae Taiwán en la copia del sitio: sus ciudades, con la población de sus municipios
        if 'TWN' not in L: L['TWN'] = [25.0, 121.5, 2900, 25.0, 121.3, 1400, 24.8, 121.0, 700, 24.2, 120.7, 1700, 24.1, 120.5, 700, 23.5, 120.4, 400, 23.0, 120.2, 900, 22.6, 120.3, 1300]
        json.dump(L, open(os.path.join(site, 'data', 'telefono_luces.json'), 'w'), separators=(',', ':'))
    except Exception as e:  # noqa: BLE001
        print('Teléfono: sin minerales ni luces nuevas:', repr(e))
    json.dump(J, open(os.path.join(site, 'data', 'telefono.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    a.groupby(['pieza', 'pais']).agg(horas=('h', 'sum'), dolares=('usd', 'sum')).round(5).reset_index().to_csv(os.path.join(out, 'telefono_paises.csv'), index=False)
    a.groupby(['pieza', 'rama_origen']).agg(horas=('h', 'sum'), dolares=('usd', 'sum')).round(5).reset_index().to_csv(os.path.join(out, 'telefono_ramas.csv'), index=False)
    return J


if __name__ == '__main__':
    J = calcular(); print({k: v for k, v in J.items() if k not in ('piezas', 'paises')}); print([(x['k'], x['h'], len(x['p'])) for x in J['piezas']]); print(J['paises'][:16])
