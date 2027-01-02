"""El campo de las contratendencias en la escala mundial desde 2000: cinco series, cada una en su unidad (capítulo «Contratendencias»).

1. Proletarización: asalariados del mundo, en millones (proletarizacion.mundo(), con los jornaleros de India).
2. Grado de explotación: tasa de plusvalor en horas de siete países y del mundo (estimación central, horas_mundo.py).
3. Capital por ocupado: capital fijo a precios constantes por persona ocupada (Penn World Table), 2007 = 100, con China y sin ella.
4. Comercio: trabajo contenido en las exportaciones, en % de las horas trabajadas en el mundo (ICIO; transformacion_icio_paises.csv).
5. Anticipación: deuda privada (préstamos y títulos) más deuda pública, en % del producto, ponderada por el PIB en dólares, con los mismos países todos los
   años (FMI, Global Debt Database y World Economic Outlook).

Escribe site/data/campo.json y resultados/contratendencias_mundo{,_paises}.csv. Si el FMI no responde, usa datos_cache/campo/deuda_mundial.csv.
"""
import io, json, os, urllib.request
import pandas as pd
from . import proletarizacion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'campo', 'deuda_mundial.csv')
PAISES = ['USA', 'CHN', 'BRA', 'ARG', 'MEX', 'IND', 'DEU']
VARIANTE = 'educación y salud públicas fuera'


def _fmi(ruta):
    q = urllib.request.Request('https://api.imf.org/external/sdmx/2.1/data/' + ruta + '?startPeriod=2000', headers={'Accept': 'application/vnd.sdmx.data+csv;version=1.0.0', 'User-Agent': 'mapa-cognitivo-del-capital'})
    with urllib.request.urlopen(q, timeout=180) as r: return pd.read_csv(io.BytesIO(r.read()), low_memory=False)


def deuda(G, W):
    g = G.pivot_table(index=['COUNTRY', 'TIME_PERIOD'], columns='INDICATOR', values='OBS_VALUE'); y = W[W.INDICATOR == 'NGDPD'].set_index(['COUNTRY', 'TIME_PERIOD']).OBS_VALUE
    t = g.F3T4_PS_POGDP_PT + g.FL_S13_POGDP_PT.fillna(g.FL_S1311MIXED_POGDP_PT); T = t.unstack(0).loc[2000:]; T = T.loc[:T.USA.last_valid_index()]; Y = y.unstack(0).reindex(T.index)
    c = [k for k in T if k in Y and (T[k].notna() & Y[k].notna()).all()]
    if len(c) < 40: raise ValueError('FMI: pocos países con la serie completa')
    d = pd.DataFrame(dict(deuda_pct_pib=(T[c] * Y[c]).sum(axis=1) / Y[c].sum(axis=1), paises=len(c), cobertura_pct=100 * Y[c].sum(axis=1) / Y.G001)).round(2); d.index.name = 'anio'; return d


def descargar():
    d = deuda(_fmi('IMF.FAD,GDD/..A'), _fmi('IMF.RES,WEO/.NGDPD.A')); os.makedirs(os.path.dirname(CACHE), exist_ok=True); d.to_csv(CACHE)


def calcular(out=None, site=None, descarga=False):
    out, site = out or os.path.join(RAIZ, 'resultados'), site or os.path.join(RAIZ, 'site')
    if descarga:
        try: descargar()
        except Exception as e: print('FMI (contratendencias del mundo): se usa la copia guardada', repr(e))  # noqa: BLE001
    p = pd.read_csv(os.path.join(out, 'mundo_horas_paises.csv'), low_memory=False); p = p[p.variante == VARIANTE]; E = p.pivot(index='anio', columns='pais', values='e')[PAISES]
    m = pd.read_csv(os.path.join(out, 'mundo_horas.csv')); E['mundo'] = m[(m.china == 'con China') & (m.variante == VARIANTE)].set_index('anio').e_horas
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rnna', 'emp']).astype({'rnna': float, 'emp': float}); w = w[w.year >= 2000]
    K, O = (w.pivot(index='year', columns='countrycode', values=c) for c in ('rnna', 'emp')); c = [x for x in K if K[x].notna().all() and O[x].notna().all()]; f = lambda q: (lambda s: 100 * s / s[2007])(K[q].sum(axis=1) / O[q].sum(axis=1))
    i = pd.read_csv(os.path.join(out, 'transformacion_icio_paises.csv')).groupby('anio')[['horas_totales_mill', 'horas_cedidas_mill']].sum()
    F = pd.DataFrame(dict(asalariados_mill=proletarizacion.mundo().asalariados.loc[2000:int(E.index.max())] / 1000, tasa_plusvalor=E.mundo, capital_por_ocupado=f(c), capital_por_ocupado_sin_china=f([x for x in c if x != 'CHN']),
                          trabajo_exportado_pct=100 * i.horas_cedidas_mill / i.horas_totales_mill, deuda_pct_pib=pd.read_csv(CACHE, index_col=0).deuda_pct_pib)); F.index.name = 'anio'
    F.round(3).to_csv(os.path.join(out, 'contratendencias_mundo.csv')); E.round(3).to_csv(os.path.join(out, 'contratendencias_mundo_paises.csv'))
    S = lambda s, d=1: [[int(a), round(float(v), d)] for a, v in s.dropna().items()]; z = pd.read_csv(CACHE, index_col=0).iloc[-1]
    J = dict(asalariados=S(F.asalariados_mill, 0), explotacion={k: S(E[k], 3) for k in E}, capital=S(F.capital_por_ocupado), capital_sc=S(F.capital_por_ocupado_sin_china), comercio=S(F.trabajo_exportado_pct), deuda=S(F.deuda_pct_pib), paises_capital=len(c), paises_deuda=int(z.paises), cobertura_deuda=round(float(z.cobertura_pct)))
    json.dump(J, open(os.path.join(site, 'data', 'campo.json'), 'w', encoding='utf-8'), separators=(',', ':'), allow_nan=False); return F, E


if __name__ == '__main__':
    import sys
    F, E = calcular(descarga='--descarga' in sys.argv); print(F.round(1).to_string()); print(E.loc[[2000, 2007, 2014, 2019, 2025]].round(2).to_string())
