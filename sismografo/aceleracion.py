"""Capítulo «Aceleración»: técnica, fuerza productiva, jornada, explotación, industria mundial y CO2, de 1750 a hoy.

Las tablas de datos_cache/aceleracion/ las prepara herramientas/aceleracion/datos.py (allí están las fuentes); la difusión de las
técnicas sale de datos_cache/olas_*.csv (herramientas/olas.py). Escribe site/data/aceleracion.json y las descargas aceleracion_*.csv.
Los nombres, textos y años de los estadios no están aquí, sino en contenido/aceleracion.yml, que se edita en el CMS.
"""
import csv, datetime as dt, gzip, json, math, os

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CACHE = os.path.join(RAIZ, 'datos_cache', 'aceleracion')
PAISES = ['GBR', 'USA', 'DEU', 'FRA', 'JPN', 'KOR', 'CHN', 'IND']          # países de la duplicación del producto por hora
EMPLEO = ['GBR', 'FRA', 'USA', 'JPN', 'KOR', 'CHN', 'IND', 'WLD']


def _lee(n): return pd.read_csv(os.path.join(CACHE, n))


def duplicacion(s):
    """Años que tardó en duplicarse, contados hacia atrás desde cada año. Serie suavizada con el promedio de cinco años; el
    nivel de partida es el último año en que el producto por hora había sido la mitad."""
    s = s.dropna().rolling(5, center=True, min_periods=1).mean(); a, l, o = list(s.index), np.log2(s.values), {}
    for i, y in enumerate(a):
        q = [k for k in range(i + 1) if l[k] <= l[i] - 1]
        if not q: continue
        j = q[-1]; o[y] = round(y - (a[j] + (l[i] - 1 - l[j]) / (l[j + 1] - l[j]) * (a[j + 1] - a[j])), 1)
    return o


def ritmo(x, v, ventana, paso, desde=None, minimo=3):
    """Tiempo de duplicación de una técnica: pendiente de log2 en una ventana de los años anteriores."""
    x, l, o, t = np.array(x, float), np.log2(np.array(v, float)), [], (desde or min(x) + ventana)
    while t <= max(x) + 1e-6:
        k = (x > t - ventana - 1e-6) & (x <= t + 1e-6)
        if k.sum() >= minimo and np.ptp(x[k]) > ventana * .5:
            b = np.polyfit(x[k], l[k], 1)[0]
            if b > 0: o.append([round(t, 2), round(1 / b, 2)])
        t += paso
    return o


def construir(dir_site=None, dir_res=None):
    res = dir_res or os.path.join(RAIZ, 'resultados'); dat = os.path.join(dir_site or os.path.join(RAIZ, 'site'), 'data')
    # ---- producto por hora: Gran Bretaña desde 1760 (Bank of England, prolongado con la Penn World Table) y otros países desde 1950
    G = _lee('gran_bretana.csv').set_index('anio'); p = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta')); p['ph'] = p.rgdpna / (p.emp * p.avh); W = p.pivot(index='year', columns='countrycode', values='ph'); AVH = p[p.countrycode == 'GBR'].set_index('year').avh
    gb, hs, base = G.producto_hora.dropna().copy(), G.horas_semana.dropna().copy(), G.producto_hora.dropna().index[-1]
    for y in range(base + 1, int(W['GBR'].last_valid_index()) + 1): gb[y] = gb[base] * W['GBR'][y] / W['GBR'][base]; hs[y] = hs[base] * AVH[y] / AVH[base]
    D = {k: duplicacion(gb if k == 'GBR' else W[k]) for k in PAISES}; minimo = {k: [min(d, key=d.get), min(d.values())] for k, d in D.items()}
    # ---- salario real por hora y producto por hora (1760 = 100)
    sal = (G.salario_semanal_real / G.horas_semana).dropna(); a0 = max(sal.index[0], gb.index[0])
    filas = [dict(anio=int(y), horas=round(float(hs[y]), 1) if y in hs.index else None, prod=round(float(gb[y] / gb[a0] * 100), 1) if y in gb.index else None, sal=round(float(sal[y] / sal[a0] * 100), 1) if y in sal.index and y >= a0 else None) for y in range(1750, int(gb.index[-1]) + 1)]
    # ---- explotación: aproximación británica (todo lo que no es salario obrero, por cada libra de salario obrero) y EE.UU. (sitio, intra-rama)
    q = G.dropna(subset=['ingreso_nacional', 'salarios_obreros']); us = pd.read_csv(os.path.join(res, 'eeuu_masa_plusvalor_c.csv')).set_index('anio').e
    e = [dict(anio=y, gb=round(float((q.ingreso_nacional[y] - q.salarios_obreros[y]) / q.salarios_obreros[y]), 2) if y in q.index else None, eeuu=round(float(us[y]), 2) if y in us.index else None) for y in range(int(q.index[0]), int(us.index[-1]) + 1)]
    parte = G.parte_trabajo.dropna()
    # ---- técnica: tiempo de duplicación de la potencia de vapor, de los transistores y del cómputo de la IA
    pot = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'olas_potencia.csv')); v = pot[pot.serie == 'maquinas_vapor_mw']; T = _lee('transistores.csv'); C = _lee('computo_ia.csv')
    fecha = [(lambda d: d.year + d.timetuple().tm_yday / 365.25)(dt.date.fromisoformat(f)) for f in C.fecha]
    # sólo los modelos que al publicarse estaban entre los diez de mayor cómputo
    top, punta = [], []
    for t, f in zip(fecha, C.flop):
        if len(top) < 10 or f >= sorted(top)[-10]: punta.append((t, f))
        top.append(f)
    tec = dict(vapor=ritmo(v.anio, v.valor, 40, 10, 1780), transistores=ritmo(T.fecha, T.transistores, 10, 1, 1982, 6), computo=ritmo(*zip(*punta), 5, .5, 2015, 8))
    # ---- difusión de cada técnica: parte de la población mundial en países alcanzados
    O = json.load(open(os.path.join(dat, 'globo_capas.json'), encoding='utf-8'))['olas']; olas = [[k, *O['tec'][i][:2], O['curva'][k]] for i, k in enumerate(O['orden'])]
    # ---- industria del mundo, empleo industrial y CO2
    B, U, H = _lee('manufactura_bairoch.csv'), _lee('manufactura_onu.csv'), _lee('industria_empleo.csv'); g = [c for c in B.columns if c != 'anio']; U = U[U.anio >= 1980]
    emp = {k: [[int(x.anio), round(x.porcentaje, 1)] for x in H[H.pais == k].itertuples()] for k in EMPLEO}; pico = {k: max(l, key=lambda z: z[1]) for k, l in emp.items()}
    with gzip.open(os.path.join(RAIZ, 'datos_cache', 'ambiente', 'co2_owid_gcp.csv.gz'), 'rt', encoding='utf-8') as f: co2 = {int(x['anio']): float(x['emisiones_t']) / 1e9 for x in csv.DictReader(f) if x['pais'] == 'MUNDO'}
    uk = {int(x['anio']): float(x['mundo_mt']) / 1000 for x in csv.DictReader(open(os.path.join(RAIZ, 'datos_cache', 'clima', 'co2_1750_1850.csv'), encoding='utf-8'))}; co2 = {**uk, **co2}
    empleo_fuente = {k: int(H[(H.pais == k) & (H.fuente == 'oit')].anio.min()) for k in EMPLEO}; J = dict(gb=filas, e=e, parte={int(y): round(float(parte[y]) * 100) for y in (1760, 1855, 1910, 1970, 2016)}, dupl={k: [[int(y), n] for y, n in d.items()] for k, d in D.items()}, minimo=minimo, tec=tec, olas=olas,
             mundo=dict(grupos=g, bairoch=B.values.tolist(), onu=U[['anio', *g]].values.tolist()), empleo=emp, empleo_oit=empleo_fuente, pico=pico, co2=[[y, round(co2[y], 3)] for y in sorted(co2)])
    with open(os.path.join(dat, 'aceleracion.json'), 'w', encoding='utf-8') as f: json.dump(J, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    # ---- descargas
    def tabla(n, cab, fs):
        with open(os.path.join(res, n), 'w', encoding='utf-8', newline='') as f: w = csv.writer(f); w.writerow(cab); w.writerows(fs)
    tabla('aceleracion_gran_bretana.csv', ['anio', 'horas_por_semana', 'producto_por_hora_1760_100', 'salario_real_por_hora_1760_100', 'aproximacion_plusvalor_por_salario_obrero'], [[r['anio'], r['horas'], r['prod'], r['sal'], next((x['gb'] for x in e if x['anio'] == r['anio']), None)] for r in filas])
    tabla('aceleracion_duplicacion.csv', ['serie', 'anio', 'anios_en_duplicarse'], [['producto_por_hora_' + k, *x] for k in PAISES for x in J['dupl'][k]] + [['tecnica_' + k, *x] for k, l in tec.items() for x in l])
    tabla('aceleracion_industria_mundial.csv', ['fuente', 'anio', *g], [['bairoch_1982', *x] for x in B.values.tolist()] + [['onu', *x] for x in U[['anio', *g]].values.tolist()])
    tabla('aceleracion_empleo_industrial.csv', ['pais', 'anio', 'porcentaje', 'fuente'], H.values.tolist())
    print('Aceleración:', 'mínimos', minimo, '| hoy', {k: l[-1] for k, l in J['dupl'].items()}, '| técnica', {k: [l[0], l[-1]] for k, l in tec.items()}, '| modelos', len(punta), 'de', len(C), '| picos', pico, '| e', e[0], q.index[-1], e[-1], '| parte', J['parte'], '| gb', [f for f in filas if f['anio'] in (1760, 1830, 2023)])
    return J


if __name__ == '__main__': construir()
