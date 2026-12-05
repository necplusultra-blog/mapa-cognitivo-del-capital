"""Guerra, gasto militar y comercio de armas (sección «Guerra y armas» de la página principal y capa del globo).

Fuentes (Banco Mundial, Indicadores del Desarrollo Mundial, que reproducen bases de SIPRI y de UCDP):
  MS.MIL.XPND.CD     gasto militar, dólares corrientes (SIPRI Military Expenditure Database)
  MS.MIL.XPND.GD.ZS  gasto militar, % del PIB (SIPRI)
  MS.MIL.XPRT.KD     exportaciones de armas, valores indicadores de tendencia (TIV) de SIPRI, millones
  MS.MIL.MPRT.KD     importaciones de armas, TIV de SIPRI, millones
  VC.BTL.DETH        muertes relacionadas con combates (Uppsala Conflict Data Program, UCDP)

Equivalente en horas. El gasto militar se expresa también en horas de plustrabajo mundial dividiéndolo por la expresión
monetaria media del tiempo de trabajo, μ̄ (PIB por hora trabajada de cada país, ponderado por las horas productivas de
la estimación central), la misma que usa la rama criminal. Es una equivalencia que permite comparar magnitudes, no una
afirmación sobre de qué parte del producto social se financia el gasto (impuestos sobre plusvalor y sobre salarios,
deuda pública): esa interpretación queda abierta en el texto del sitio.

Los TIV de SIPRI no son precios de venta: miden el volumen de transferencias de armas convencionales mayores con un
precio unitario común por tipo de arma, para comparar a lo largo del tiempo y entre países.
"""
import json, os, urllib.request

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'banco_mundial_guerra.csv')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=1990:2026'
IND = {'MS.MIL.XPND.CD': 'gasto_militar_usd', 'MS.MIL.XPND.GD.ZS': 'gasto_militar_pct_pib', 'MS.MIL.XPRT.KD': 'exportaciones_armas_tiv',
       'MS.MIL.MPRT.KD': 'importaciones_armas_tiv', 'VC.BTL.DETH': 'muertes_combate'}
CENTRAL = 'educación y salud públicas fuera'
UMBRAL_CONFLICTO = 25   # UCDP: un conflicto armado activo tiene al menos 25 muertes en combate en un año


def descargar():
    filas = []
    try:
        for ind, nombre in IND.items():
            req = urllib.request.Request(WB.format(i=ind), headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=120) as r:
                for x in json.loads(r.read())[1] or []:
                    if x['value'] is not None and x.get('countryiso3code'):
                        filas.append(dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=nombre, valor=float(x['value'])))
        if filas: pd.DataFrame(filas).to_csv(CACHE, index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('Banco Mundial (guerra): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


def calcular(dir_res=None, dir_site=None, descarga=True):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    W = descargar() if descarga else (pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame())
    if W.empty: return None
    grupos = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    agregados = set(grupos[grupos.ingreso.astype(str).str.strip() == 'Aggregates'].iso3)
    mundo_wb = W[W.iso3 == 'WLD'].pivot_table(index='anio', columns='serie', values='valor')
    W = W[~W.iso3.isin(agregados | {'WLD'})]
    P = W.pivot_table(index=['iso3', 'anio'], columns='serie', values='valor').reset_index()
    P.to_csv(os.path.join(dir_res, 'guerra_paises.csv'), index=False, float_format='%.6g')

    # μ̄ y masa mundial de plustrabajo de la estimación central
    from sismografo.narco import _mu
    mu = _mu(RAIZ)
    H = pd.read_csv(os.path.join(dir_res, 'mundo_horas_paises.csv'), low_memory=False)
    H = H[H.variante == CENTRAL]
    masa = H.groupby('anio').plustrabajo_mill_h.sum()

    def mub(y):
        if mu is None or y not in mu.index: return np.nan
        g = H[H.anio == y].set_index('pais'); m = mu.loc[y].reindex(g.index); ok = m.notna()
        return float((m[ok] * g.horas_mill[ok]).sum() / g.horas_mill[ok].sum()) if ok.any() else np.nan

    anios = sorted(P.anio.unique())
    M = []
    for y in anios:
        q = P[P.anio == y]
        gasto = q.gasto_militar_usd.sum() if 'gasto_militar_usd' in q else np.nan
        m_ = mub(y)
        muertes = q.muertes_combate if 'muertes_combate' in q else pd.Series(dtype=float)
        fila = dict(anio=int(y), gasto_militar_mmusd=gasto / 1e9 if gasto else np.nan,
                    gasto_militar_pct_pib_mundo=mundo_wb.gasto_militar_pct_pib.get(y, np.nan) if 'gasto_militar_pct_pib' in mundo_wb else np.nan,
                    exportaciones_armas_tiv_mill=q.exportaciones_armas_tiv.sum() / 1e6 if 'exportaciones_armas_tiv' in q else np.nan,
                    muertes_combate=muertes.sum() if muertes.notna().any() else np.nan,
                    paises_en_conflicto=int((muertes >= UMBRAL_CONFLICTO).sum()) if muertes.notna().any() else np.nan,
                    mu_mundial=m_)
        fila['gasto_militar_mill_h'] = gasto / m_ / 1e6 if gasto and np.isfinite(m_) else np.nan
        fila['gasto_pct_masa_bruta'] = fila['gasto_militar_mill_h'] / masa.get(y, np.nan) * 100 if y in masa.index else np.nan
        M.append(fila)
    M = pd.DataFrame(M)
    # el último año suele tener pocos países con datos: se descarta si cubre menos del 80 % del gasto del anterior
    while len(M) > 2 and M.gasto_militar_mmusd.iloc[-1] < 0.8 * M.gasto_militar_mmusd.iloc[-2]:
        M = M.iloc[:-1]
    M.to_csv(os.path.join(dir_res, 'guerra_mundo.csv'), index=False, float_format='%.6g')

    # exportadores e importadores del último quinquenio con datos (como SIPRI, en ventanas de cinco años)
    ult = int(P.dropna(subset=['exportaciones_armas_tiv']).anio.max()) if 'exportaciones_armas_tiv' in P else None
    quinq = {}
    if ult:
        v = P[(P.anio > ult - 5) & (P.anio <= ult)]
        for col, k in (('exportaciones_armas_tiv', 'exportadores'), ('importaciones_armas_tiv', 'importadores')):
            s = v.groupby('iso3')[col].sum().sort_values(ascending=False)
            s = s[s > 0]
            quinq[k] = [dict(pais=i, tiv_mill=round(x / 1e6, 1), pct=round(x / s.sum() * 100, 2)) for i, x in s.head(15).items()]
        quinq['desde'], quinq['hasta'] = ult - 4, ult
    # conflictos del último año con muertes en combate
    ultc = int(P.dropna(subset=['muertes_combate']).anio.max()) if 'muertes_combate' in P else None
    conflictos = []
    if ultc:
        c = P[(P.anio == ultc) & (P.muertes_combate >= UMBRAL_CONFLICTO)].sort_values('muertes_combate', ascending=False)
        conflictos = [dict(pais=r.iso3, muertes=int(r.muertes_combate)) for r in c.itertuples()]
    out = dict(mundo=json.loads(M.to_json(orient='records')), quinquenio=quinq, anio_conflictos=ultc, conflictos=conflictos,
               umbral=UMBRAL_CONFLICTO)
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'guerra.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    return out


if __name__ == '__main__':
    o = calcular()
    z = o['mundo'][-1]
    print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in z.items()})
    print('exportadores', o['quinquenio'].get('exportadores', [])[:5])
    print('conflictos', o['anio_conflictos'], len(o['conflictos']), o['conflictos'][:8])
