"""La ley general de la acumulación capitalista (capítulo propio; Marx, El capital, t. I, cap. XXIII).

1. Cuántos obreros acompañan a cada aumento del capital: capital fijo a precios constantes (Penn World Table, `rnna`) y asalariados (OIT, estimaciones
   modeladas), 2000 = 100, en el mundo y en siete países. «Por cada 10 %» compara los dos ritmos de crecimiento: si en un periodo el capital se multiplica por
   K y los asalariados por A, a cada aumento de 10 % del capital corresponde un aumento de 1,1^(ln A / ln K) − 1. Dividir los dos porcentajes acumulados
   subestimaría a los países en que el capital se multiplicó varias veces. El capital está medido como volumen: se acerca a la composición técnica, no a la de valor.
2. Los dos polos, en % del producto mundial: la fortuna de los billonarios (Forbes), que es una existencia, y lo que falta cada año para que nadie viva con
   menos de tres dólares diarios (Banco Mundial, brecha de pobreza), que es un flujo.

3. Las formas de la sobrepoblación relativa, en millones de personas (OIT, estimaciones modeladas): desocupados (fluctuante); quienes trabajan en el campo por
   cuenta propia o para su familia (latente); los que lo hacen fuera del campo (estancada); y quienes quieren un empleo y no lo buscan o no pueden tomarlo ya.
   La parte del campo que trabaja por cuenta propia o para su familia sale de las encuestas de 158 países (interpolada entre años); en China, todo el campo,
   como en WIOD; en India se descuentan los jornaleros agrícolas (WIOD hasta 2011; tres de cada cuatro ocupados del campo por cuenta propia en 2017-18 y 78 % en
   2020-21, NITI Aayog, 2022, y Chand, 2023). La correspondencia con las formas de Marx es una decisión teórica de Pablo Jiménez Cea.
4. Exceso de trabajo y ocio forzoso: ocupados con 49 horas o más, personas que quieren un empleo, subocupados por horas, y los empleos de 40 horas que caben, como
   mínimo, en las horas que pasan de 40.
5. «Ilustración de la ley, hoy»: Venezuela, Zimbabue, Sudáfrica e Irlanda (y Rumania, el caso que no se ajusta), con el capital fijo (Penn World Table), los
   asalariados y la sobrepoblación relativa en sus formas latente, estancada y fluctuante (OIT), 2004 = 100; población, emigración neta y producto nacional
   bruto (Banco Mundial). Venezuela, además: producto (Penn World Table), producción de petróleo (Energy Institute) y asalariados, 2013 = 100.

Escribe site/data/ley.json y resultados/ley_{demanda,periodos,polos,formas,formas_paises,irlandas,bloqueo}.csv. Si una fuente no responde, usa la copia de datos_cache/ley/.
"""
import json, os, urllib.request
import numpy as np, pandas as pd
from . import proletarizacion

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'ley', 'banco_mundial.csv')
PAISES = ['USA', 'CHN', 'IND', 'DEU', 'BRA', 'MEX', 'ARG']   # los mismos del grado de explotación por países
IND = {'SI.POV.GAPS': 'brecha_pct', 'SP.POP.TOTL': 'poblacion', 'NY.GDP.MKTP.PP.KD': 'pib_ppa_2021', 'NY.GDP.MKTP.CD': 'pib_usd'}
CORTES = [(2000, 2007), (2007, 2014), (2014, 2019), (2019, None)]
IRLANDAS = ['VEN', 'ZWE', 'ZAF', 'IRL', 'ROU']; IND_P = {'SP.POP.TOTL': 'poblacion', 'SM.POP.NETM': 'migracion_neta', 'NY.GNP.MKTP.CD': 'pnb_usd', 'NY.GDP.MKTP.CD': 'pib_usd'}


def descargar():
    d = {}
    for i, k in IND.items():
        u = f'https://api.worldbank.org/v2/country/WLD/indicator/{i}?format=json&date=1990:2035&per_page=100'
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'mapa-cognitivo-del-capital'}), timeout=60) as r: f = json.load(r)[1]
        d[k] = {int(x['date']): x['value'] for x in f if x['value'] is not None}
        if not d[k]: raise ValueError('sin datos: ' + i)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); pd.DataFrame(d).sort_index().to_csv(CACHE, index_label='anio')

    d = []
    for i, k in IND_P.items():
        u = f"https://api.worldbank.org/v2/country/{';'.join(IRLANDAS)}/indicator/{i}?format=json&date=2000:2035&per_page=1000"
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'mapa-cognitivo-del-capital'}), timeout=60) as r: f = json.load(r)[1]
        d.append(pd.Series({(x['countryiso3code'], int(x['date'])): x['value'] for x in f if x['value'] is not None}, name=k))
    d = pd.concat(d, axis=1).sort_index(); d.index.names = ['pais', 'anio']
    if d.poblacion.unstack(0).notna().any().sum() < len(IRLANDAS): raise ValueError('faltan países')
    d.to_csv(os.path.join(os.path.dirname(CACHE), 'banco_mundial_paises.csv'))


def _oit(ident, **f):
    import io
    u = f'https://rplumber.ilo.org/data/indicator/?id={ident}&format=.csv&timefrom=2000' + ''.join(f'&{k}={v}' for k, v in f.items())
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'}), timeout=180) as r: d = pd.read_csv(io.BytesIO(r.read()), low_memory=False)
    if 'obs_value' not in d or len(d) < 5: raise ValueError('ILOSTAT: ' + ident)
    return d


def descargar_oit():
    dire = os.path.dirname(CACHE); T = dict(sex='SEX_T')
    e = _oit('EMP_2EMP_SEX_ECO_NB_A', classif1='ECO_SECTOR_AGR', **T).set_index(['ref_area', 'time']).obs_value.rename('ocupados_campo_miles'); e = e[(~e.index.get_level_values(0).str.startswith('X')) | (e.index.get_level_values(0) == 'X01')]
    d = _oit('EMP_TEMP_SEX_STE_ECO_NB_A', classif2='ECO_AGGREGATE_AGR', **T).pivot_table(index=['ref_area', 'time'], columns='classif1', values='obs_value', aggfunc='first'); d = d[d.STE_ICSE93_3.notna()]
    q = (100 * d[['STE_ICSE93_3', 'STE_ICSE93_4', 'STE_ICSE93_5']].fillna(0).sum(axis=1) / d.STE_AGGREGATE_TOTAL).rename('cuenta_propia_y_familiar_pct')
    c = pd.concat([e, q], axis=1).loc[lambda x: x.ocupados_campo_miles.notna()].round(2); c.index.names = ['pais', 'anio']
    if c.cuenta_propia_y_familiar_pct.notna().groupby('pais').any().sum() < 140: raise ValueError('ILOSTAT devolvió pocas encuestas del campo')
    W = dict(ref_area='X01'); uno = lambda i, **k: _oit(i, **W, **k).set_index('time').obs_value
    m = pd.DataFrame({'subocupados': uno('EMP_2TRU_SEX_AGE_NB_A', classif1='AGE_YTHADULT_YGE15', **T), 'quieren_empleo_mujeres': uno('LUU_2LUX_SEX_NB_A', sex='SEX_F'),
                      'desempleadas': uno('UNE_2UNE_SEX_AGE_NB_A', classif1='AGE_YTHADULT_YGE15', sex='SEX_F'), 'ocupados_miseria': uno('EMP_2EMP_SEX_AGE_CLA_NB_A', classif1='AGE_YTHADULT_YGE15', classif2='CLA_ECOCLA_CAT1', **T)}).round(1); m.index.name = 'anio'
    f = _oit('EMP_NIFL_SEX_STE_RT_A', classif1='STE_AGGREGATE_EES', **T).sort_values('time').drop_duplicates('ref_area', keep='last').query('time >= 2012').set_index('ref_area')[['time', 'obs_value']]; f.columns = ['anio', 'asalariados_informales_pct']; f.index.name = 'pais'
    e = _oit('EMP_2EMP_SEX_STE_NB_A', **T); e = e[e.classif1.isin(['STE_ICSE93_3', 'STE_ICSE93_5'])].groupby(['ref_area', 'time']).obs_value.sum(min_count=2).rename('cuenta_propia_y_familiar'); u = _oit('UNE_2UNE_SEX_AGE_NB_A', classif1='AGE_YTHADULT_YGE15', **T).set_index(['ref_area', 'time']).obs_value.rename('desempleados')
    p = pd.concat([e, u], axis=1).dropna(); p = p[~p.index.get_level_values(0).str.startswith('X')].round(1); p.index.names = ['pais', 'anio']
    if p.index.get_level_values(0).nunique() < 150: raise ValueError('ILOSTAT devolvió pocos países')
    p.to_csv(os.path.join(dire, 'oit_paises.csv')); c.to_csv(os.path.join(dire, 'oit_campo.csv')); m.to_csv(os.path.join(dire, 'oit_mundo.csv')); f.round(1).to_csv(os.path.join(dire, 'oit_informalidad.csv'))


JORNALEROS_CAMPO_INDIA = {2018: 25, 2021: 22}   # % de los ocupados del campo (NITI Aayog, 2022; Chand, 2023); antes, WIOD


def _campo(hasta):
    """Ocupados del campo por país (millones), parte que trabaja por cuenta propia o para su familia (%) y ocupados del campo del mundo."""
    dire = os.path.dirname(CACHE); c = pd.read_csv(os.path.join(dire, 'oit_campo.csv')); A = c.pivot(index='anio', columns='pais', values='ocupados_campo_miles').loc[2000:hasta] / 1000
    Q = c.pivot(index='anio', columns='pais', values='cuenta_propia_y_familiar_pct').reindex(range(2000, hasta + 1)).interpolate(limit_area='inside').ffill().bfill(); W = A.pop('X01')
    w = pd.read_excel(os.path.join(RAIZ, 'datos_cache', 'wiod_sea.xlsx'), sheet_name='DATA'); w = w[(w.country == 'IND') & w.code.isin(['A01', 'A02', 'A03']) & w.variable.isin(['EMP', 'EMPE'])].groupby('variable')[list(range(2000, 2012))].sum()
    Q['IND'] -= pd.concat([100 * w.loc['EMPE'] / w.loc['EMP'], pd.Series(JORNALEROS_CAMPO_INDIA)]).astype(float).reindex(Q.index).interpolate(limit_area='inside').ffill(); Q['CHN'] = 100.
    return A, Q, W


def _propia(hasta):
    """Quienes trabajan por cuenta propia o para su familia, por país, en millones. En India, sin los jornaleros, que son asalariados."""
    d = pd.read_csv(os.path.join(os.path.dirname(CACHE), 'oit_paises.csv'), index_col=['pais', 'anio']).cuenta_propia_y_familiar.unstack(0).reindex(range(2000, hasta + 1)) / 1000
    a, o = (x.unstack(0).reindex(d.index) / 1000 for x in (proletarizacion.paises().asalariados, pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'proletarizacion', 'oit_paises.csv'), index_col=['pais', 'anio']).asalariados))
    d['IND'] -= a.IND - o.IND; return d, a


def formas(hasta=2025):
    A, Q, W = _campo(hasta); p = [x for x in A if Q[x].notna().any()]; s = (Q[p] / 100 * A[p]).sum(axis=1); latente = s + s / A[p].sum(axis=1) * (W - A[p].sum(axis=1))   # lo que falta, con la proporción media
    # en ningún país la población latente puede superar a todos los que trabajan por su cuenta: en China, hasta 2009, los ocupados del campo son más
    P, _ = _propia(hasta); q = [x for x in p if x in P]; latente -= (Q[q] / 100 * A[q] - P[q]).clip(lower=0).sum(axis=1)
    m = proletarizacion.mundo().loc[2000:hasta] / 1000
    F = pd.DataFrame(dict(fluctuante=m.desempleados, no_buscan=m.sin_empleo_que_quieren_uno - m.desempleados, latente=latente, estancada=m.cuenta_propia + m.trabajo_familiar - latente, asalariados=m.asalariados, jornaleros_india=m.jornaleros_india))
    F['total'] = F[['fluctuante', 'no_buscan', 'latente', 'estancada']].sum(axis=1, min_count=4); F['por_100_asalariados'] = 100 * F.total / F.asalariados; return F, len(p)


def formas_paises(hasta=2025):
    """Las tres formas que se pueden ubicar por país, en millones: {pais: DataFrame(latente, estancada, fluctuante, asalariados)}, con índice el año.

    Quienes quieren un empleo y no lo buscan quedan fuera: la OIT sólo publica ese dato por regiones. Un país sin encuesta que separe a los
    ocupados del campo recibe la parte media de los demás. La suma de los países es algo menor que el total mundial (faltan unos pocos)."""
    A, Q, W = _campo(hasta); P, a = _propia(hasta); u = pd.read_csv(os.path.join(os.path.dirname(CACHE), 'oit_paises.csv'), index_col=['pais', 'anio']).desempleados.unstack(0).reindex(P.index) / 1000; r = {}
    c = [x for x in A if Q[x].notna().any()]; media = (Q[c] / 100 * A[c]).sum(axis=1) / A[c].sum(axis=1)
    for k in [x for x in P if x in A and x in a]:
        la = np.minimum(A[k] * (Q[k] / 100 if Q[k].notna().any() else media), P[k]); F = pd.DataFrame(dict(latente=la, estancada=P[k] - la, fluctuante=u[k], asalariados=a[k]))
        if F.notna().all().all(): r[k] = F.clip(lower=0)
    return r


def irlandas(R, out):
    """Ilustración de la ley, hoy. R: formas_paises(). Devuelve lo que necesitan las dos figuras y el texto."""
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rnna', 'rgdpna']); w = w[w.countrycode.isin(IRLANDAS)]
    K, Y = (w.pivot(index='year', columns='countrycode', values=c).astype(float) for c in ('rnna', 'rgdpna')); B = pd.read_csv(os.path.join(os.path.dirname(CACHE), 'banco_mundial_paises.csv'), index_col=['pais', 'anio'])
    N = lambda v, d=1: None if pd.isna(v) else round(float(v), d); J, T = {}, []
    for k in IRLANDAS:
        x = R[k].loc[2004:]; s = x[['latente', 'estancada', 'fluctuante']].sum(axis=1); c = 100 * s / x.asalariados; b = B.loc[k]; p = b.poblacion.dropna(); t = (b.pnb_usd / b.pib_usd).dropna()
        D = pd.DataFrame(dict(capital=100 * K[k] / K[k][2004], asalariados=100 * x.asalariados / x.asalariados[2004], sobrepoblacion=100 * s / s[2004])).loc[2004:int(x.index[-1])]
        T.append(D.assign(pais=k, por_100_asalariados=c, asalariados_mill=x.asalariados, sobrepoblacion_mill=s, poblacion_mill=b.poblacion / 1e6, migracion_neta_mill=b.migracion_neta / 1e6))
        J[k] = dict(serie=[[int(a), N(v.capital), N(v.asalariados), N(v.sobrepoblacion), N(c[a], 0)] for a, v in D.iterrows()], asalariados=[N(v, 2) for v in x.asalariados], latente=[N(x.latente.iloc[0], 2), N(x.latente.iloc[-1], 2)], fluctuante=[N(x.fluctuante.iloc[0], 2), N(x.fluctuante.iloc[-1], 2)],
                    poblacion=dict(p2000=N(p[2000] / 1e6), maxima=N(p.max() / 1e6), anio_maxima=int(p.idxmax()), ultima=N(p.iloc[-1] / 1e6), anio=int(p.index[-1])), migracion=N(b.migracion_neta.sum() / 1e6, 2), pnb_pib=N(100 * t.iloc[-1], 0))
    pd.concat(T).round(3).reset_index(names='anio').set_index('pais').to_csv(os.path.join(out, 'ley_irlandas.csv'))
    o = pd.read_csv(os.path.join(out, 'clima_petroleo_paises.csv')); o = o[o.pais == 'VEN'].set_index('anio').millones_toneladas; a = R['VEN'].asalariados
    V = pd.DataFrame(dict(producto=Y.VEN, petroleo=o, asalariados=a)).loc[2004:2025]; V = 100 * V / V.loc[2013]; V.round(2).to_csv(os.path.join(out, 'ley_bloqueo.csv'), index_label='anio')
    ar = 100 * R['ARG'][['latente', 'estancada', 'fluctuante']].sum(axis=1) / R['ARG'].asalariados; A = _campo(int(ar.index[-1]))[0]
    return dict(paises=J, argentina=[N(ar[2013], 0), N(ar.iloc[-1], 0)], jornaleros_campo_india=N(A.IND.iloc[-1] * JORNALEROS_CAMPO_INDIA[max(JORNALEROS_CAMPO_INDIA)] / 100, 1), bloqueo=[dict(anio=int(y), **{c: N(v[c]) for c in V}) for y, v in V.iterrows()])


def exceso():
    dire = os.path.dirname(CACHE); h = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'salud_mental', 'oit_horas_semanales.csv')); h = h.sort_values('anio').drop_duplicates('iso3', keep='last'); n = h.ocupados_49mas_mil.sum() / 1000
    f = pd.read_csv(os.path.join(dire, 'oit_informalidad.csv'), index_col=0); a = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'proletarizacion', 'oit_paises.csv')); a = a[a.anio == 2025].set_index('pais').asalariados / 1000; i = a.index.intersection(f.index)
    m = pd.read_csv(os.path.join(dire, 'oit_mundo.csv'), index_col=0).dropna().loc[:2025] / 1000; u = m.iloc[-1]; g = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'proletarizacion', 'oit_mundo.csv'), index_col=0) / 1000; y = int(m.index[-1]); b = g.sin_empleo_que_quieren_uno[y]
    return dict(anio=y, paises_horas=len(h), exceso=round(float(n)), empleos=round(float(n * 9 / 40)), quieren=round(float(b)), empleos_pct=round(float(100 * n * 9 / 40 / b)), subocupados=round(float(u.subocupados)), ocupados_miseria=round(float(u.ocupados_miseria)),
                no_buscan_mujeres_pct=round(float(100 * (u.quieren_empleo_mujeres - u.desempleadas) / (b - g.desempleados[y]))), informales_pct=round(float((a[i] * f.asalariados_informales_pct[i]).sum() / a[i].sum())), informales_mill=round(float((a[i] * f.asalariados_informales_pct[i]).sum() / 100)), paises_informales=len(i))


def demanda():
    w = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'rnna']); w['rnna'] = w.rnna.astype(float)
    K = w[w.year >= 2000].pivot(index='year', columns='countrycode', values='rnna')
    A = proletarizacion.paises().asalariados.unstack('pais').reindex(K.index)   # con los jornaleros de India
    c = [x for x in A if x in K and K[x].notna().all() and A[x].notna().all()]   # los mismos países en las dos series y en todos los años
    Z = {'mundo': c, 'sin_china': [x for x in c if x != 'CHN'], **{x: [x] for x in PAISES}}
    return len(c), {k: pd.DataFrame(dict(capital=K[q].sum(axis=1), asalariados=A[q].sum(axis=1))) for k, q in Z.items()}


def calcular(out=None, site=None, descarga=False):
    out, site = out or os.path.join(RAIZ, 'resultados'), site or os.path.join(RAIZ, 'site')
    if descarga:
        try: descargar()
        except Exception as e: print('Banco Mundial (ley general): se usa la copia guardada', repr(e))  # noqa: BLE001
    if descarga:
        try: descargar_oit()
        except Exception as e: print('OIT (ley general): se usa la copia guardada', repr(e))  # noqa: BLE001
    G, n_campo = formas(); G.round(1).to_csv(os.path.join(out, 'ley_formas.csv'), index_label='anio')
    R = formas_paises(); pd.concat(R, names=['pais', 'anio']).round(3).to_csv(os.path.join(out, 'ley_formas_paises.csv'))
    # escena «El ejército de reserva» del Globo: las tres formas que la OIT permite ubicar por país y los asalariados, en millones
    m3 = ('latente', 'estancada', 'fluctuante', 'asalariados'); g = G.dropna(); a0 = int(g.index[0])
    json.dump(dict(ini=a0, fin=int(g.index[-1]), formas=m3, paises={k: [[round(float(v), 3) for v in x.loc[a0:, c]] for c in m3] for k, x in R.items()},
                   mundo={int(y): [round(float(v[c]), 1) for c in m3 + ('no_buscan', 'total', 'por_100_asalariados')] for y, v in g.iterrows()}),
              open(os.path.join(site, 'data', 'reserva.json'), 'w', encoding='utf-8'), separators=(',', ':'), allow_nan=False)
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
             formas=[dict(anio=int(y), **{k: N(v[k]) for k in ('latente', 'estancada', 'no_buscan', 'fluctuante', 'total', 'por_100_asalariados', 'jornaleros_india')}) for y, v in G.dropna().iterrows()], irlandas=irlandas(R, out), paises_campo=n_campo, estancada_china=[N(R['CHN'].estancada[y], 0) for y in (2007, 2025)], exceso=exceso(),
             billonarios=dict(anio=int(r.fortuna_bill.dropna().index[-1]), n=int(r.billonarios.dropna().iloc[-1]), bill=N(r.fortuna_bill.dropna().iloc[-1])))
    json.dump(J, open(os.path.join(site, 'data', 'ley.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return F, P


if __name__ == '__main__':
    import sys
    F, P = calcular(descarga='--descarga' in sys.argv); print(F.round(1).to_string()); print(P.round(3).to_string())
