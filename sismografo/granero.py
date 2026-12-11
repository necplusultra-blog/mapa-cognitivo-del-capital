"""El granero planetario y el hambre (11 dic. 2026; decisión de Pablo).

Pablo pidió mostrar los núcleos de la producción mundial de alimentos y las cadenas de su distribución en el mercado
mundial, con la producción total que da cuenta del excedente y de la abundancia material de la humanidad, y
contrastarlo con el hambre: crónica, aguda (hambrunas declaradas), en los países ricos, y las muertes que causa.

Fuentes (cachés compactos, reconstruibles):
  - FAOSTAT, balances alimentarios, seguridad alimentaria (SOFI) y matriz comercial detallada → datos_cache/fao/
    (herramientas/fao.py);
  - Global Report on Food Crises 2026 (FSIN y Red Mundial contra las Crisis Alimentarias): población en hambre
    aguda y en catástrofe (IPC/CH fase 5) → datos_cache/hambre/grfc_2026.csv;
  - Banco Mundial (indicadores de la FAO, UNICEF y la OMS) → datos_cache/hambre/banco_mundial_hambre.csv;
  - ICIO de la OCDE: comercio de agricultura, pesca y alimentos en horas (herramientas/icio.py), si ya está.
"""
import json, os, urllib.request
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAO = os.path.join(RAIZ, 'datos_cache', 'fao')
HAMBRE = os.path.join(RAIZ, 'datos_cache', 'hambre')
CACHE = os.path.join(HAMBRE, 'banco_mundial_hambre.csv')
ICIO_AL = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_bilateral_alimentos.csv.gz')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=2000:2026'
IND = {'SN.ITK.DEFC.ZS': 'subalimentacion_pct', 'SN.ITK.DEFC': 'subalimentados', 'SN.ITK.MSFI.ZS': 'inseguridad_mod_grave_pct',
       'SN.ITK.SVFI.ZS': 'inseguridad_grave_pct', 'SH.STA.WAST.ZS': 'emaciacion_pct', 'SH.STA.STNT.ZS': 'retraso_pct',
       'SH.DYN.MORT': 'mortalidad_menores5', 'SP.POP.TOTL': 'poblacion', 'SP.POP.0014.TO': 'pob_0_14'}


def descargar():
    """Indicadores del Banco Mundial (sólo como respaldo y contraste; la fuente principal es FAOSTAT)."""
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
        print('Banco Mundial (hambre): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


def _n(x, d=1):
    return None if x is None or (isinstance(x, float) and not np.isfinite(x)) or pd.isna(x) else round(float(x), d)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    if not os.path.exists(os.path.join(FAO, 'granero_mundo.csv')):
        print('Granero: faltan los cachés de FAOSTAT (herramientas/fao.py)'); return None
    if descarga: descargar()
    P = pd.read_csv(os.path.join(FAO, 'granero_paises.csv'))
    M = pd.read_csv(os.path.join(FAO, 'granero_mundo.csv'))
    H = pd.read_csv(os.path.join(FAO, 'hambre_paises.csv'))
    Fl = pd.read_csv(os.path.join(FAO, 'granero_flujos.csv'))
    CP = pd.read_csv(os.path.join(FAO, 'granero_comercio_productos.csv'))
    G = pd.read_csv(os.path.join(HAMBRE, 'grfc_2026.csv'))
    os.makedirs(dir_res, exist_ok=True)

    # mundo
    M = M.sort_values('anio')
    M['personas_alimentables_mill'] = M.prod_veg_kcal_pc * M.poblacion / M.ader_kcal / 1e6
    M['suministro_sobre_ader_pct'] = M.suministro_kcal_pc / M.ader_kcal * 100
    M['produccion_sobre_ader_pct'] = M.prod_veg_kcal_pc / M.ader_kcal * 100
    M['produccion_bill_kcal'] = M.prod_veg_kcal_pc * M.poblacion * 365 / 1e12
    M.to_csv(os.path.join(dir_res, 'granero_mundo.csv'), index=False, float_format='%.6g')
    u = M.dropna(subset=['prod_veg_kcal_pc']).iloc[-1]
    usos = {k: _n(u[f'cereales_{k}_kt'] / 1e3, 0) for k in ('prod', 'alimento', 'pienso', 'otros', 'perdidas', 'procesado')}

    # núcleos del granero: parte de cada país en las calorías vegetales producidas en el mundo
    P['kcal_dia_mill'] = P.prod_veg_kcal_pc * P.poblacion / 1e6
    tot = P.groupby('anio').kcal_dia_mill.sum()
    P['parte_kcal_pct'] = P.kcal_dia_mill / P.anio.map(tot) * 100
    P['saldo_cereales_kt'] = P.cereales_export_kt.fillna(0) - P.cereales_import_kt.fillna(0)
    P.to_csv(os.path.join(dir_res, 'granero_paises.csv'), index=False, float_format='%.6g')
    ya = int(u.anio)
    Pu = P[P.anio == ya].sort_values('parte_kcal_pct', ascending=False)
    nucleos = [dict(iso=r.iso3, parte=_n(r.parte_kcal_pct, 2), kcal_pc=_n(r.prod_veg_kcal_pc, 0), saldo=_n(r.saldo_cereales_kt / 1e3, 1))
               for r in Pu.head(20).itertuples()]

    paises = {}
    for iso, g in P.groupby('iso3'):
        paises[iso] = {str(int(r.anio)): [_n(r.prod_veg_kcal_pc, 0), _n(r.suministro_kcal_pc, 0), _n(r.parte_kcal_pct, 2), _n(r.saldo_cereales_kt / 1e3, 2)]
                       for r in g.itertuples()}
    hambre = {}
    cols = ['subalimentacion_pct', 'subalimentados_mill', 'inseg_grave_pct', 'inseg_grave_mill', 'inseg_modgrave_pct', 'inseg_modgrave_mill',
            'emaciacion_mill', 'retraso_mill']
    for c in cols:
        if c not in H: H[c] = np.nan
    H.to_csv(os.path.join(dir_res, 'hambre_paises.csv'), index=False, float_format='%.6g')
    for iso, g in H[H.anio >= 2005].groupby('iso3'):
        d = {str(int(r.anio)): [_n(getattr(r, c), 2) for c in cols] for r in g.itertuples()}
        d = {k: v for k, v in d.items() if any(x is not None for x in v)}
        if d: hambre[iso] = d
    flujos = {str(int(y)): [[r.de, r.a, _n(r.kcal_bill, 2), r.principal] for r in g.head(160).itertuples()] for y, g in Fl.groupby('anio')}
    total_com = {str(int(r.anio)): _n(r.comercio_basicos_kcal_bill, 0) for r in M.itertuples() if pd.notna(r.comercio_basicos_kcal_bill)}
    prod_com = {str(int(y)): {r.producto: _n(r.kcal_bill, 0) for r in g.itertuples()} for y, g in CP.groupby('anio')}
    agudo = dict(fase5=[dict(iso=r.iso3, es=r.territorio_es, en=r.territorio_en, personas=int(r.personas), lat=_n(r.lat, 2), lng=_n(r.lon, 2), lugar=r.lugar if isinstance(r.lugar, str) else None)
                        for r in G[G.tipo == 'fase5'].itertuples()],
                 fase3=int(G[G.tipo == 'total_fase3'].personas.iloc[0]), fase4=int(G[G.tipo == 'total_fase4'].personas.iloc[0]),
                 fase5_total=int(G[G.tipo == 'total_fase5'].personas.iloc[0]), anio=2025, fuente='Global Report on Food Crises 2026')
    serie = []
    for r in M.itertuples():
        serie.append(dict(anio=int(r.anio), prod_veg_kcal_pc=_n(r.prod_veg_kcal_pc, 0), suministro_kcal_pc=_n(r.suministro_kcal_pc, 0),
                          ader_kcal=_n(r.ader_kcal, 0), mder_kcal=_n(r.mder_kcal, 0), subalimentados_mill=_n(r.subalimentados_mill, 1),
                          inseg_grave_mill=_n(r.inseg_grave_mill, 1), inseg_modgrave_mill=_n(getattr(r, 'inseg_modgrave_mill', np.nan), 1),
                          personas_alimentables_mill=_n(r.personas_alimentables_mill, 0), poblacion_mill=_n(r.poblacion / 1e6, 0)))
    hm = M.dropna(subset=['subalimentados_mill']).iloc[-1]
    hg = M.dropna(subset=['inseg_grave_mill']).iloc[-1]
    hmg = M.dropna(subset=['inseg_modgrave_mill']).iloc[-1] if 'inseg_modgrave_mill' in M and M.inseg_modgrave_mill.notna().any() else None
    resumen = dict(anio=ya, prod_veg_kcal_pc=_n(u.prod_veg_kcal_pc, 0), suministro_kcal_pc=_n(u.suministro_kcal_pc, 0), ader=_n(u.ader_kcal, 0),
                   mder=_n(u.mder_kcal, 0), poblacion_mill=_n(u.poblacion / 1e6, 0), alimentables_mill=_n(u.personas_alimentables_mill, 0),
                   produccion_bill_kcal=_n(u.produccion_bill_kcal, 0), produccion_sobre_ader=_n(u.produccion_sobre_ader_pct, 0),
                   suministro_sobre_ader=_n(u.suministro_sobre_ader_pct, 0), cereales=usos,
                   subalimentados=_n(hm.subalimentados_mill, 1), anio_subalimentados=int(hm.anio),
                   inseg_grave=_n(hg.inseg_grave_mill, 0), anio_inseg=int(hg.anio),
                   inseg_modgrave=_n(hmg.inseg_modgrave_mill, 0) if hmg is not None else None,
                   comercio_bill_kcal=_n(M.dropna(subset=['comercio_basicos_kcal_bill']).comercio_basicos_kcal_bill.iloc[-1], 0),
                   anio_comercio=int(M.dropna(subset=['comercio_basicos_kcal_bill']).anio.iloc[-1]))
    # horas de trabajo en el comercio de alimentos (ICIO), si el workflow ya las calculó
    # hambre aguda por país: último análisis de la CIF/IPC (Plataforma de Datos Humanitarios, CC0)
    ipc = {}
    fi = os.path.join(HAMBRE, 'ipc_nacional_ultimo.csv')
    if os.path.exists(fi):
        I = pd.read_csv(fi)
        I = I[I['Population analyzed current'].notna()]
        I['fecha'] = pd.to_datetime(I['Date of analysis'], format='%b %Y', errors='coerce')
        for x in I.itertuples():
            ipc[x.Country] = dict(fecha=x.fecha.strftime('%Y-%m') if pd.notna(x.fecha) else None, analizada=_n(getattr(x, '_6') / 1e6, 2),
                                  f3=_n(x._7 / 1e6, 2), pct3=_n(x._8 * 100, 0), f4=_n(x._15 / 1e6, 2), f5=_n(x._17, 0))
        I.to_csv(os.path.join(dir_res, 'hambre_ipc_ultimo.csv'), index=False)
    # muertes por deficiencias nutricionales (IHME, GBD 2023): mundo y superregiones
    muertes = None
    fm = os.path.join(HAMBRE, 'ihme_gbd2023_deficiencias_nutricionales.csv')
    if os.path.exists(fm):
        Mu = pd.read_csv(fm)
        Mu.to_csv(os.path.join(dir_res, 'hambre_muertes_ihme.csv'), index=False)
        n = Mu[Mu.metrica == 'numero']
        def serie_m(causa, edad, region='WLD'):
            x = n[(n.causa == causa) & (n.edad == edad) & (n.region == region)].sort_values('anio')
            return {str(int(a)): _n(v, 0) for a, v in zip(x.anio, x.valor)}
        yM = int(n.anio.max())
        reg = n[(n.anio == yM) & (n.causa == 'desnutricion_proteinocalorica') & (n.edad == 'todas') & ~n.region.isin(['WLD']) & ~n.region.str.startswith('isd')]
        muertes = dict(anio=yM, pem_todas=serie_m('desnutricion_proteinocalorica', 'todas'), pem_menores5=serie_m('desnutricion_proteinocalorica', 'menores_5'),
                       otras_todas=serie_m('otras_deficiencias_nutricionales', 'todas'),
                       regiones={r.region: _n(r.valor, 0) for r in reg.itertuples()},
                       fuente='IHME, Global Burden of Disease Study 2023 (GBD Results)')
    # muertes por país (IHME, GBD 2023): desnutrición proteico-calórica (todas las edades, menores de 5) y otras deficiencias
    muertes_paises = {}
    fp = os.path.join(HAMBRE, 'ihme_gbd2023_paises.csv')
    if os.path.exists(fp):
        MP = pd.read_csv(fp)
        MP.to_csv(os.path.join(dir_res, 'hambre_muertes_paises_ihme.csv'), index=False)
        W = MP.pivot_table(index=['iso3', 'anio'], columns=['causa', 'edad'], values=['muertes', 'tasa_100mil'])
        for (iso, y), r in W.iterrows():
            g = lambda m, c, e: _n(r.get((m, c, e), np.nan), 1)
            muertes_paises.setdefault(iso, {})[str(int(y))] = [g('muertes', 'desnutricion_proteinocalorica', 'todas'), g('muertes', 'desnutricion_proteinocalorica', 'menores_5'),
                                                               g('muertes', 'otras_deficiencias_nutricionales', 'todas'), g('tasa_100mil', 'desnutricion_proteinocalorica', 'todas')]
        if muertes is not None:
            muertes['faltan_paises'] = sorted(set(pd.read_csv(os.path.join(HAMBRE, 'gbd_location_iso3.csv')).iso3) - set(MP.iso3))
    icio = None
    if os.path.exists(ICIO_AL):
        A = pd.read_csv(ICIO_AL)
        yA = int(A.anio.max()); a = A[A.anio == yA]
        icio = dict(anio=yA, por_grupo={g: dict(musd=_n(x.exportaciones_musd.sum(), 0), horas_mill=_n(x.horas_mill.sum(), 0)) for g, x in a.groupby('grupo')})
    out = dict(resumen=resumen, serie=serie, nucleos=nucleos, paises=paises, hambre=hambre, hambre_cols=cols, flujos=flujos,
               comercio_total=total_com, ipc=ipc, muertes=muertes, muertes_paises=muertes_paises, comercio_productos=prod_com, agudo=agudo, icio=icio)
    with open(os.path.join(dir_site, 'data', 'granero.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir()
    print(json.dumps(o['resumen'], ensure_ascii=False, indent=1)); print(o['nucleos'][:8])
