"""La ley general de la acumulación capitalista (capítulo propio; Marx, El capital, t. I, cap. XXIII).

1. Cuántos obreros acompañan a cada aumento del capital: capital fijo a precios constantes (Penn World Table, `rnna`) y asalariados (OIT, estimaciones
   modeladas), 2000 = 100, en el mundo y en siete países. «Por cada 10 %» compara los dos ritmos de crecimiento: si en un periodo el capital se multiplica por
   K y los asalariados por A, a cada aumento de 10 % del capital corresponde un aumento de 1,1^(ln A / ln K) − 1. Dividir los dos porcentajes acumulados
   subestimaría a los países en que el capital se multiplicó varias veces. El capital está medido como volumen: se acerca a la composición técnica, no a la de valor.
2. Los dos polos, en % del producto mundial: la fortuna de los billonarios (Forbes), que es una existencia, y lo que falta cada año para que nadie viva con
   menos de tres dólares diarios (Banco Mundial, brecha de pobreza), que es un flujo.

Escribe site/data/ley.json y resultados/ley_{demanda,periodos,polos}.csv. Si el Banco Mundial no responde, usa la copia de datos_cache/ley/.
"""
import json, os, urllib.request
import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'ley', 'banco_mundial.csv')
PAISES = ['USA', 'CHN', 'IND', 'DEU', 'BRA', 'MEX', 'ARG']   # los mismos del grado de explotación por países
IND = {'SI.POV.GAPS': 'brecha_pct', 'SP.POP.TOTL': 'poblacion', 'NY.GDP.MKTP.PP.KD': 'pib_ppa_2021', 'NY.GDP.MKTP.CD': 'pib_usd'}
CORTES = [(2000, 2007), (2007, 2014), (2014, 2019), (2019, None)]


def descargar():
    d = {}
    for i, k in IND.items():
        u = f'https://api.worldbank.org/v2/country/WLD/indicator/{i}?format=json&date=1990:2035&per_page=100'
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'mapa-cognitivo-del-capital'}), timeout=60) as r: f = json.load(r)[1]
        d[k] = {int(x['date']): x['value'] for x in f if x['value'] is not None}
        if not d[k]: raise ValueError('sin datos: ' + i)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); pd.DataFrame(d).sort_index().to_csv(CACHE, index_label='anio')


def demanda():
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rnna']); w['rnna'] = w.rnna.astype(float)
    K = w[w.year >= 2000].pivot(index='year', columns='countrycode', values='rnna')
    A = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'proletarizacion', 'oit_paises.csv')).pivot(index='anio', columns='pais', values='asalariados').reindex(K.index)
    c = [x for x in A if x in K and K[x].notna().all() and A[x].notna().all()]   # los mismos países en las dos series y en todos los años
    Z = {'mundo': c, 'sin_china': [x for x in c if x != 'CHN'], **{x: [x] for x in PAISES}}
    return len(c), {k: pd.DataFrame(dict(capital=K[q].sum(axis=1), asalariados=A[q].sum(axis=1))) for k, q in Z.items()}


def calcular(out=None, site=None, descarga=False):
    out, site = out or os.path.join(RAIZ, 'resultados'), site or os.path.join(RAIZ, 'site')
    if descarga:
        try: descargar()
        except Exception as e: print('Banco Mundial (ley general): se usa la copia guardada', repr(e))  # noqa: BLE001
    n, D = demanda(); fin = int(D['mundo'].index.max())
    I = {k: 100 * d / d.iloc[0] for k, d in D.items()}
    pd.concat([x.assign(zona=k) for k, x in I.items()]).round(2).reset_index(names='anio')[['zona', 'anio', 'capital', 'asalariados']].to_csv(os.path.join(out, 'ley_demanda.csv'), index=False)
    F = []
    for k, d in D.items():
        for a, b in [(x, y or fin) for x, y in CORTES] + [(2000, fin), (2007, fin)]:
            g = 100 * (d.loc[b] / d.loc[a] - 1)
            F.append(dict(zona=k, desde=a, hasta=b, capital_pct=g.capital, asalariados_pct=g.asalariados, asalariados_por_10_de_capital=100 * (1.1 ** (np.log1p(g.asalariados / 100) / np.log1p(g.capital / 100)) - 1)))
    F = pd.DataFrame(F); F.round(2).to_csv(os.path.join(out, 'ley_periodos.csv'), index=False)
    b = pd.read_csv(CACHE, index_col=0); r = pd.read_csv(os.path.join(out, 'riqueza_mundo.csv'), index_col=0)
    P = pd.DataFrame(dict(falta_pct=100 * b.brecha_pct / 100 * 3 * 365 * b.poblacion / b.pib_ppa_2021, fortuna_pct=100 * (r.fortuna_bill * 1e12).reindex(b.index) / b.pib_usd, billonarios=r.billonarios.reindex(b.index)))
    P.round(4).to_csv(os.path.join(out, 'ley_polos.csv'), index_label='anio')
    N = lambda v, d=1: None if pd.isna(v) else round(float(v), d)
    f = lambda k, a, z=fin: F[(F.zona == k) & (F.desde == a) & (F.hasta == z)].iloc[0]
    J = dict(paises=n, fin=fin, series={k: [[int(y), N(v.capital), N(v.asalariados)] for y, v in x.iterrows()] for k, x in I.items()},
             periodos={k: [dict(desde=int(x.desde), hasta=int(x.hasta), k=N(x.capital_pct), a=N(x.asalariados_pct), por10=N(x.asalariados_por_10_de_capital)) for x in F[F.zona == k].itertuples()] for k in D},
             polos=[dict(anio=int(y), falta=N(v.falta_pct, 3), fortuna=N(v.fortuna_pct, 2)) for y, v in P.iterrows() if not (pd.isna(v.falta_pct) and pd.isna(v.fortuna_pct))],
             billonarios=dict(anio=int(r.fortuna_bill.dropna().index[-1]), n=int(r.billonarios.dropna().iloc[-1]), bill=N(r.fortuna_bill.dropna().iloc[-1])))
    json.dump(J, open(os.path.join(site, 'data', 'ley.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return F, P


if __name__ == '__main__':
    import sys
    F, P = calcular(descarga='--descarga' in sys.argv); print(F.round(1).to_string()); print(P.round(3).to_string())
