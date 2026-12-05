"""Comercio de armas, industria de armas y violencia organizada para la capa «Guerra y armas» del globo y la sección
«Guerra y armas» de la página principal (site/data/guerra_globo.json).

Fuentes (copias en datos_cache/):
  - SIPRI Arms Transfers Database, registro de transferencias de armas convencionales mayores con entregas en 2000–2025
    (datos_cache/sipri/registro_transferencias_2000_2025.csv, generado el 5 dic. 2026). Cada acuerdo da el TIV de lo
    entregado en el periodo y los años de entrega; el TIV se reparte en partes iguales entre esos años (SIPRI no publica
    en el registro las entregas de cada año). Los actores no estatales se asignan al país donde actúan; las
    organizaciones (OTAN, ONU, UA, UE) y los desconocidos quedan fuera.
  - SIPRI Arms Industry Database, Top 100 de 2002 a 2024 (datos_cache/sipri/sipri_top100_2002_2024.xlsx): ingresos por
    armas y servicios militares, millones de dólares corrientes.
  - UCDP GED 26.1, resumida por herramientas/ucdp_ged.py (datos_cache/ucdp/): muertes por violencia organizada en
    celdas de 0,5°, por tipo (1 estatal, 2 no estatal, 3 unilateral contra civiles), 2000–2025.
"""
import io, json, os

import numpy as np
import pandas as pd

from sismografo.paises_nombres import iso3

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIPRI = os.path.join(RAIZ, 'datos_cache', 'sipri')
UCDP = os.path.join(RAIZ, 'datos_cache', 'ucdp')


def transferencias():
    fn = os.path.join(SIPRI, 'registro_transferencias_2000_2025.csv')
    if not os.path.exists(fn): return pd.DataFrame()
    raw = open(fn, encoding='utf-8', errors='replace').read().splitlines()
    i = [k for k, l in enumerate(raw) if l.startswith('Recipient,Supplier')][0]
    d = pd.read_csv(io.StringIO('\n'.join(raw[i:])))
    d['tiv'] = pd.to_numeric(d['SIPRI TIV of delivered weapons'], errors='coerce')
    d = d.dropna(subset=['tiv'])
    filas = []
    for r in d.itertuples(index=False):
        anios = [int(a) for a in str(getattr(r, '_10')).replace(' ', '').split(';') if a.strip().isdigit()]
        de, a = iso3(r.Supplier), iso3(r.Recipient)
        if not anios or not de or not a or de == a: continue
        for y in anios:
            filas.append(dict(anio=y, de=de, a=a, tiv_mill=r.tiv / len(anios)))
    T = pd.DataFrame(filas).groupby(['anio', 'de', 'a'], as_index=False).tiv_mill.sum()
    return T


def empresas():
    fn = os.path.join(SIPRI, 'sipri_top100_2002_2024.xlsx')
    if not os.path.exists(fn): return pd.DataFrame()
    x = pd.ExcelFile(fn)
    filas = []
    for hoja in x.sheet_names:
        y = int(hoja.strip())
        d = pd.read_excel(x, sheet_name=hoja, header=None)
        h = d.index[d.astype(str).apply(lambda r: r.str.contains('Company').any(), axis=1)][0]
        cab = [' '.join(str(c).split()) for c in d.iloc[h]]
        d = d.iloc[h + 1:]
        ic = next(k for k, c in enumerate(cab) if c.startswith('Company'))
        ip = next(k for k, c in enumerate(cab) if c.startswith('Country'))
        ia = next(k for k, c in enumerate(cab) if c.startswith('Arms revenues') and str(y) in c and 'constant' not in c and '%' not in c)
        it = next((k for k, c in enumerate(cab) if c.startswith('Total revenues') and str(y) in c), None)
        ir = 0
        for r in d.itertuples(index=False):
            emp, pais = r[ic], r[ip]
            arm = pd.to_numeric(r[ia], errors='coerce')
            if not isinstance(emp, str) or pd.isna(arm): continue
            filas.append(dict(anio=y, rango=pd.to_numeric(r[ir], errors='coerce'), empresa=emp.strip(), pais_nombre=str(pais).strip(),
                              pais=iso3(str(pais).split('/')[0].strip()) or str(pais).strip(),
                              ingresos_armas_musd=float(arm), ingresos_totales_musd=pd.to_numeric(r[it], errors='coerce') if it is not None else np.nan))
    return pd.DataFrame(filas)


def calcular(dir_res=None, dir_site=None):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    T = transferencias(); E = empresas()
    if len(T): T.to_csv(os.path.join(dir_res, 'armas_transferencias_pares.csv'), index=False, float_format='%.4g')
    if len(E): E.to_csv(os.path.join(dir_res, 'armas_empresas_top100.csv'), index=False)
    out = {'fuentes': {'sipri_registro': 'SIPRI Arms Transfers Database, registro 2000–2025 (5 dic. 2026)',
                       'sipri_top100': 'SIPRI Arms Industry Database, Top 100 2002–2024', 'ucdp': 'UCDP GED 26.1'}}
    if len(T):
        out['armas'] = [[r.de, r.a, int(r.anio), round(float(r.tiv_mill), 1)] for r in T.itertuples() if r.tiv_mill >= 0.5]
    if len(E):
        por = E.groupby(['anio', 'pais']).ingresos_armas_musd.sum().reset_index()
        out['industria_paises'] = {str(int(y)): {p: round(float(v)) for p, v in g.set_index('pais').ingresos_armas_musd.items()} for y, g in por.groupby('anio')}
        out['industria_total'] = {str(int(y)): round(float(v)) for y, v in E.groupby('anio').ingresos_armas_musd.sum().items()}
        ult = int(E.anio.max())
        e = E[E.anio == ult].sort_values('ingresos_armas_musd', ascending=False)
        out['empresas'] = dict(anio=ult, lista=[[r.empresa, r.pais, round(r.ingresos_armas_musd), None if pd.isna(r.ingresos_totales_musd) else round(r.ingresos_totales_musd)] for r in e.head(25).itertuples()])
    fc = os.path.join(UCDP, 'ged_celdas.csv.gz')
    if os.path.exists(fc):
        C = pd.read_csv(fc)
        out['celdas'] = {str(int(y)): [[r.lat, r.lon, int(r.tipo), int(r.muertes)] for r in g.itertuples() if r.muertes > 0] for y, g in C.groupby('anio')}
        P = C.groupby(['anio', 'pais']).muertes.sum().reset_index()
        P.to_csv(os.path.join(dir_res, 'conflictos_paises.csv'), index=False)
        out['muertes_paises'] = {str(int(y)): {p: int(v) for p, v in g.set_index('pais').muertes.items()} for y, g in P.groupby('anio')}
        out['muertes_tipo'] = {str(int(y)): {str(int(t)): int(v) for t, v in g.groupby('tipo').muertes.sum().items()} for y, g in C.groupby('anio')}
        K = pd.read_csv(os.path.join(UCDP, 'ged_conflictos.csv'))
        out['conflictos'] = {str(int(y)): [[r.conflicto, r.pais, int(r.tipo), int(r.muertes)] for r in g.sort_values('muertes', ascending=False).head(15).itertuples()]
                             for y, g in K.groupby('anio')}
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'guerra_globo.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    return out


if __name__ == '__main__':
    o = calcular()
    print('armas', len(o.get('armas', [])), 'empresas', o.get('empresas', {}).get('anio'), 'total', o.get('industria_total', {}).get('2024'))
    print('muertes 2025 por tipo', o.get('muertes_tipo', {}).get('2025'))
    print('conflictos 2025', o.get('conflictos', {}).get('2025', [])[:6])
    print('MB', round(os.path.getsize(os.path.join(RAIZ, 'site', 'data', 'guerra_globo.json')) / 1e6, 2))
