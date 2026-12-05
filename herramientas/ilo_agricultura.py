"""Asalariados de la agricultura por país y año (OIT, encuestas de fuerza de trabajo), para situar en el campo a los
proletarios productivos agrícolas en la pestaña Globo.

Indicador EMP_TEMP_SEX_STE_ECO_NB_A (empleo por situación en el empleo y actividad económica), asalariados
(STE_AGGREGATE_EES), ambos sexos, por agregados de actividad: agricultura (AGR), manufactura (MAN), construcción (CON),
minería y servicios públicos (MEL), servicios de mercado (MKT) y administración pública, educación y salud (PUB).

Uso: python herramientas/ilo_agricultura.py   →   datos_cache/ilo_asalariados_agricolas.csv
"""
import io, os, sys, time, urllib.request

import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://rplumber.ilo.org/data/indicator/?id=EMP_TEMP_SEX_STE_ECO_NB_A&ref_area={c}&format=.csv'
DEST = os.path.join(RAIZ, 'datos_cache', 'ilo_asalariados_agricolas.csv')
AGR = {'ECO_AGGREGATE_AGR': 'agr', 'ECO_AGGREGATE_MAN': 'man', 'ECO_AGGREGATE_CON': 'con', 'ECO_AGGREGATE_MEL': 'mel',
       'ECO_AGGREGATE_MKT': 'mkt', 'ECO_AGGREGATE_PUB': 'pub'}


def bajar(c):
    for k in range(3):
        try:
            req = urllib.request.Request(URL.format(c=c), headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=120) as r:
                t = r.read().decode('utf-8-sig')
            if t.startswith('{'): return None
            return pd.read_csv(io.StringIO(t))
        except Exception as e:  # noqa: BLE001
            print(' ', c, 'intento', k + 1, e); time.sleep(2)
    return None


def main():
    paises = sorted(pd.read_csv(os.path.join(RAIZ, 'resultados', 'mundo_horas_paises.csv'), usecols=['pais']).pais.unique())
    filas = []
    for c in paises:
        d = bajar(c)
        if d is None or not len(d): print(c, 'sin datos'); continue
        d = d[(d.sex == 'SEX_T') & (d.classif1 == 'STE_AGGREGATE_EES') & d.classif2.isin(AGR)]
        if not len(d): print(c, 'sin agregados'); continue
        # una sola fuente por año: la de más agregados
        d = d.assign(n=d.groupby(['time', 'source']).classif2.transform('size')).sort_values(['time', 'n'], ascending=[True, False])
        d = d[d.source == d.groupby('time').source.transform('first')]
        p = d.pivot_table(index='time', columns='classif2', values='obs_value', aggfunc='first').rename(columns=AGR)
        for y, r in p.iterrows():
            filas.append(dict(pais=c, anio=int(y), **{k: r.get(k) for k in AGR.values()}))
        print(c, len(p), 'años')
    pd.DataFrame(filas).to_csv(DEST, index=False, float_format='%.3f')
    print('→', DEST, len(filas))


if __name__ == '__main__':
    sys.exit(main())
