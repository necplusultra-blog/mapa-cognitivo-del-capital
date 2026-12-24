"""Cuaderno de la crisis (24 dic. 2026): qué se rompe, trimestre a trimestre, con las rúbricas de los cuadernos de Marx.

Entre fines de noviembre de 1857 y febrero de 1858 Marx llevó tres cuadernos sobre la crisis en curso (MEGA² IV/14). Ordenó
los recortes de prensa por rúbricas: quiebras, mercado del dinero, mercado de títulos, mercado de productos, mercado
industrial, mercado de trabajo y varios. Este módulo conserva esas rúbricas y pone en cada una series públicas de hoy.

No es un índice de crisis: las series no se suman ni se promedian. Cada una se compara sólo consigo misma, por el lugar que
ocupa cada trimestre entre todos los suyos (percentil). «sentido» dice qué cuenta como tensión: 1 si la serie sube, −1 si baja.

Descarga: FRED, Eurostat, OCDE y Banco Mundial. Copia guardada en datos_cache/cuaderno/ (si una fuente no responde, se usa).
Salida: site/data/cuaderno.json y resultados/cuaderno_series.csv. Los recortes se escriben en contenido/cuaderno.yml.
"""
import json, os, time, urllib.request

import numpy as np, pandas as pd

from .descarga import UA

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'cuaderno')
DESDE = 1967   # primer año que se dibuja

# clave, rúbrica, fuente, sentido. El nombre de cada serie se escribe en contenido/cuaderno.yml.
SERIES = [
    ('quiebras_eeuu', 'quiebras', 'OCDE', 1), ('quiebras_ue', 'quiebras', 'Eurostat', 1),
    ('riesgo', 'dinero', 'FRED', 1), ('mora_empresas', 'dinero', 'FRED', 1), ('mora_tarjetas', 'dinero', 'FRED', 1), ('oro', 'dinero', 'oro', 1),
    ('caida_bolsa', 'titulos', 'Shiller', 1), ('bolsa_cara', 'titulos', 'Shiller', 1),
    ('viviendas', 'productos', 'FRED', 1), ('existencias', 'productos', 'FRED', 1), ('precios', 'productos', 'FRED', 1),
    ('ociosa', 'industria', 'FRED', 1), ('caida_industria', 'industria', 'FRED', 1), ('ociosa_ue', 'industria', 'Eurostat', 1),
    ('desempleo', 'trabajo', 'FRED', 1), ('despidos', 'trabajo', 'FRED', 1), ('desempleo_ue', 'trabajo', 'Eurostat', 1),
    ('paises', 'mundo', 'Banco Mundial', 1),
]
FRED = ['BAA', 'AAA', 'DRBLACBS', 'DRCCLACBS', 'CPIAUCSL', 'MSACSR', 'ISRATIO', 'PPIACO', 'TCU', 'INDPRO', 'UNRATE', 'ICSA', 'PAYEMS', 'USREC']
CRISIS = [('1973', 1973.5, 1975.5), ('1980', 1979.75, 1983.0), ('1990', 1990.25, 1992.0), ('2001', 2000.5, 2003.0), ('2008', 2007.25, 2010.0), ('2020', 2020.0, 2021.25)]
# países con series largas de quiebras (OCDE) para la comparación con los años anteriores a la pandemia
PAISES = ['USA', 'CAN', 'GBR', 'DEU', 'FRA', 'ESP', 'PRT', 'BEL', 'NLD', 'DNK', 'SWE', 'NOR', 'FIN', 'HUN', 'AUS']


def _bajar(url, dest, acepta='*/*', minimo=200):
    """Descarga a la copia guardada, con un segundo intento; si falla, deja la que había."""
    for i in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': acepta}), timeout=90) as r: b = r.read()
            if len(b) < minimo or b.lstrip()[:5].lower() in (b'<html', b'<!doc'): raise ValueError('respuesta sin datos')
            with open(dest, 'wb') as f: f.write(b)
            return
        except Exception as e:  # noqa: BLE001
            if i: print('Cuaderno: se usa la copia guardada de', os.path.basename(dest), repr(e)[:120])
            else: time.sleep(2)


def descargar():
    os.makedirs(CACHE, exist_ok=True)
    for s in FRED: _bajar(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={s}', os.path.join(CACHE, s + '.csv'))
    g = 'https://raw.githubusercontent.com/datasets/'
    _bajar(g + 's-and-p-500/main/data/data.csv', os.path.join(CACHE, 'shiller.csv'))
    _bajar(g + 'gold-prices/main/data/monthly.csv', os.path.join(CACHE, 'oro.csv'))
    e = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
    _bajar(e + 'sts_rb_q?format=JSON&geo=EU27_2020&geo=DE&geo=FR&geo=ES&geo=IT&indic_bt=BKRT&nace_r2=B-S_X_O_S94&s_adj=SCA&unit=I21', os.path.join(CACHE, 'eurostat_quiebras.json'))
    _bajar(e + 'ei_bsin_q_r2?format=JSON&geo=EU27_2020&indic=BS-ICU-PC&s_adj=SA', os.path.join(CACHE, 'eurostat_capacidad.json'))
    _bajar(e + 'une_rt_m?format=JSON&geo=EU27_2020&s_adj=SA&age=TOTAL&unit=PC_ACT&sex=T', os.path.join(CACHE, 'eurostat_desempleo.json'))
    _bajar('https://api.worldbank.org/v2/country/all/indicator/NY.GDP.PCAP.KD.ZG?format=json&per_page=20000&date=1961:2030', os.path.join(CACHE, 'bm.json'))
    if os.path.exists(os.path.join(CACHE, 'bm.json')):   # compacto: país, año, crecimiento
        try:
            d = json.load(open(os.path.join(CACHE, 'bm.json')))[1]
            pd.DataFrame([(x['countryiso3code'], int(x['date']), round(x['value'], 3)) for x in d if x['value'] is not None and x['countryiso3code']], columns=['pais', 'anio', 'crec']).to_csv(os.path.join(CACHE, 'crecimiento.csv'), index=False)
        finally: os.remove(os.path.join(CACHE, 'bm.json'))
    tmp = os.path.join(CACHE, 'tie.csv')
    _bajar('https://sdmx.oecd.org/public/rest/data/OECD.SDD.TPS,DSD_TIE@DF_TIE,1.1/Q..BANKRUPTCIES.....?startPeriod=2005-Q1&dimensionAtObservation=AllDimensions', tmp, 'application/vnd.sdmx.data+csv', 5000)
    if os.path.exists(tmp):
        d = pd.read_csv(tmp, low_memory=False); os.remove(tmp)
        d = d[d.REF_AREA.isin(PAISES) & (d.ADJUSTMENT == 'N') & d.ACTIVITY.isin(['BTSXO_S94', '_T']) & d.LEGAL_FORM.isin(['_T', 'LL'])]
        d['pri'] = d.ACTIVITY.map({'_T': 0, 'BTSXO_S94': 1}) + d.LEGAL_FORM.map({'_T': 0, 'LL': .5})
        n = d.groupby(['REF_AREA', 'pri']).OBS_VALUE.count().reset_index(name='n').sort_values(['n', 'pri'], ascending=[False, True]).groupby('REF_AREA').head(1)
        d = d.merge(n[['REF_AREA', 'pri']])[['REF_AREA', 'TIME_PERIOD', 'OBS_VALUE']].sort_values(['REF_AREA', 'TIME_PERIOD'])
        d.columns = ['pais', 'trimestre', 'quiebras']; d.to_csv(os.path.join(CACHE, 'quiebras_ocde.csv'), index=False)


def _fred(s):
    d = pd.read_csv(os.path.join(CACHE, s + '.csv')); d.columns = ['f', 'v']; d['v'] = pd.to_numeric(d.v, errors='coerce'); d = d.dropna()
    return pd.Series(d.v.values, index=pd.to_datetime(d.f))


def _q(s, como='mean'):
    """Serie trimestral con índice en años decimales (2008.25 = segundo trimestre)."""
    r = getattr(s.resample('QS'), como)(); r.index = [t.year + (t.quarter - 1) / 4 for t in r.index]; return r.dropna()


def _eurostat(nombre, geo='EU27_2020'):
    j = json.load(open(os.path.join(CACHE, nombre))); dims, tam = j['id'], j['size']
    t = j['dimension']['time']['category']['index']; g = j['dimension']['geo']['category']['index']
    paso = {k: int(np.prod(tam[i + 1:])) for i, k in enumerate(dims)}
    v = {int(k): x for k, x in j['value'].items()}
    out = {p: v.get(g[geo] * paso['geo'] + i * paso['time']) for p, i in t.items()}
    s = pd.Series({p: x for p, x in out.items() if x is not None}, dtype=float)
    if '-Q' in s.index[0] or 'Q' in s.index[0]:
        s.index = [int(p[:4]) + (int(p[-1]) - 1) / 4 for p in s.index]; return s.sort_index()
    s.index = pd.to_datetime([p.replace('M', '-') if 'M' in p else p for p in s.index]); return _q(s.sort_index())


def _series():
    S = {}
    ocde = pd.read_csv(os.path.join(CACHE, 'quiebras_ocde.csv')); ocde['q'] = ocde.trimestre.str[:4].astype(int) + (ocde.trimestre.str[-1].astype(int) - 1) / 4
    P = ocde.pivot(index='q', columns='pais', values='quiebras')
    S['quiebras_eeuu'] = (P.USA.dropna(), 0); S['quiebras_ue'] = (_eurostat('eurostat_quiebras.json'), 1)
    S['riesgo'] = (_q((_fred('BAA') - _fred('AAA')).dropna()), 2)
    S['mora_empresas'], S['mora_tarjetas'] = (_q(_fred('DRBLACBS')), 2), (_q(_fred('DRCCLACBS')), 2)
    ipc = _fred('CPIAUCSL')
    o = pd.read_csv(os.path.join(CACHE, 'oro.csv')); o = pd.Series(o.Price.values, index=pd.to_datetime(o.Date + '-01')); o = (o / ipc.reindex(o.index, method='ffill')).dropna() * ipc.iloc[-1]
    S['oro'] = (_q(o), 0)
    sh = pd.read_csv(os.path.join(CACHE, 'shiller.csv')); sh.index = pd.to_datetime(sh.Date); r = pd.to_numeric(sh.SP500, errors='coerce').dropna(); ip = pd.to_numeric(sh['Consumer Price Index'], errors='coerce').ffill().reindex(r.index)
    real = r / ip; S['caida_bolsa'] = (_q((1 - real / real.cummax()) * 100), 1)
    S['bolsa_cara'] = (_q(pd.to_numeric(sh.PE10, errors='coerce').dropna()), 1)
    S['viviendas'], S['existencias'] = (_q(_fred('MSACSR')), 1), (_q(_fred('ISRATIO')), 2)
    pp = _fred('PPIACO'); S['precios'] = (_q((pp / pp.shift(12) - 1).abs().dropna() * 100), 1)
    S['ociosa'] = (_q(100 - _fred('TCU')), 1)
    ind = _fred('INDPRO'); S['caida_industria'] = (_q(((1 - ind / ind.rolling(24, min_periods=1).max()) * 100).dropna()), 1)
    S['ociosa_ue'] = (100 - _eurostat('eurostat_capacidad.json'), 1); S['desempleo_ue'] = (_eurostat('eurostat_desempleo.json'), 1)
    S['desempleo'] = (_q(_fred('UNRATE')), 1)
    ic, em = _fred('ICSA').resample('MS').mean(), _fred('PAYEMS'); S['despidos'] = (_q((ic / em.reindex(ic.index, method='ffill')).dropna()), 2)
    c = pd.read_csv(os.path.join(CACHE, 'crecimiento.csv'))
    paises = set(pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode']).countrycode); c = c[c.pais.isin(paises)]
    a = c.groupby('anio').crec.agg(lambda x: (x < 0).mean() * 100); n = c.groupby('anio').crec.count(); a = a[n > 80]
    S['paises'] = (pd.Series({y + k / 4: v for y, v in a.items() for k in range(4)}), 0)
    return S, P, int(n.loc[a.index[-1]]), int(a.index[-1]), a


def calcular(out=None, descarga=True, site=None):
    if descarga: descargar()
    S, P, n_paises, u_paises, anual = _series()
    J, filas = [], []
    ult = max(s.index[-1] for k, (s, _) in S.items())
    for clave, rub, fuente, sentido in SERIES:
        s, dec = S[clave]; s = s[s.index >= DESDE].astype(float)
        pct = (sentido * s).rank(pct=True) * 100
        eje = np.arange(DESDE, ult + .25, .25); v = s.reindex(eje); p = pct.reindex(eje)
        J.append(dict(k=clave, r=rub, f=fuente, d=dec, desde=float(s.index[0]), hasta=float(s.index[-1]), v=[None if not np.isfinite(x) else round(float(x), dec + 1) for x in v],
                      p=[None if not np.isfinite(x) else int(round(x)) for x in p]))
        filas += [dict(serie=clave, rubrica=rub, fuente=fuente, trimestre=f'{int(t)}-T{int(round((t % 1) * 4)) + 1}', valor=round(float(x), 4), percentil=round(float(pct[t]), 1)) for t, x in s.items()]
    rec = _q(_fred('USREC'), 'max'); rec = rec[rec.index >= DESDE]
    # quiebras de los últimos cuatro trimestres frente al promedio anual de 2015–2019, por país
    comp = []
    for c in P.columns:
        s = P[c].dropna(); b = s[(s.index >= 2015) & (s.index < 2020)]
        if len(b) == 20 and len(s) > 40 and s.index[-1] >= 2025: comp.append(dict(p=c, x=round(float(s.iloc[-4:].sum() / (b.sum() / 5) * 100 - 100), 1), n=int(s.iloc[-4:].sum()), h=f'{int(s.index[-1])}-T{int(s.index[-1] % 1 * 4) + 1}'))
    comp.sort(key=lambda d: -d['x'])
    J = dict(desde=DESDE, hasta=float(ult), series=J, recesiones=[int(x) for x in rec.reindex(np.arange(DESDE, ult + .25, .25)).fillna(0)], crisis=[dict(k=k, a=a, b=b) for k, a, b in CRISIS], quiebras=comp, n_paises=n_paises, u_paises=u_paises)
    dest = os.path.join(site or os.path.join(RAIZ, 'site'), 'data', 'cuaderno.json')
    json.dump(J, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    pd.DataFrame(filas).to_csv(os.path.join(out or os.path.join(RAIZ, 'resultados'), 'cuaderno_series.csv'), index=False)
    return J


if __name__ == '__main__':
    J = calcular()
    for s in J['series']:
        i = max(i for i, x in enumerate(s['v']) if x is not None); print(f"{s['k']:18s} {s['desde']:8.2f} {s['hasta']:8.2f}  {s['v'][i]:>9}  p{s['p'][i]}")
    print(J['quiebras']); print(J['n_paises'], J['u_paises'])
