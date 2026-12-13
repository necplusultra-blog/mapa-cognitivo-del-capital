"""Nuevas formas de reacción (12 dic. 2026; decisiones de Pablo).

Categoría (Pablo): «nuevas formas de reacción», dando cuenta de que existe un amplio debate sobre su naturaleza y
especificidad histórica (fascismo tardío, nacionalismo de desastre, posfascismo, derecha radical populista...).

Piezas (Pablo): fuerza electoral y gobierno; autocratización; régimen de fronteras; redes y financiamiento. «Es
importante dar cuenta de las redes mundiales de la nueva reacción y también de su relación con los grandes oligarcas
tecnológicos (Peter Thiel y Alex Karp son un importante ejemplo)», mostrar que estos grupos expresan necesidades
objetivas del capital y se amalgaman con determinados Estados nacionales en la competencia capitalista mundial.
Vínculo con el imperialismo: guerra y refugiados, centro y periferia, gasto militar y rearme, recorrido conjunto.

Criterio de inclusión (Claude, reversible): participar en las redes internacionales documentadas de la nueva
reacción —Patriotas por Europa, Partido de los Conservadores y Reformistas Europeos (ECR, con sus socios mundiales),
Europa de las Naciones Soberanas (ESN), firmantes de la Carta de Madrid (Foro de Madrid), CPAC y sus ediciones
internacionales, y el «Escudo de las Américas» (alianza de gobiernos convocada por Trump, marzo de 2026)—. No es una
clasificación propia de los partidos: es la red que ellos mismos forman.

Fuentes (caché en datos_cache/reaccion/):
  - partidos_redes_2026.csv: escaños en la cámara baja y posición en el gobierno, de Wikipedia (tablas de miembros de
    Patriots.eu, ECR Party y ESN Party, y fichas de partidos), 12 dic. 2026; gobiernos verificados en prensa;
  - redes_2026.csv: pertenencia a cada red (fuente por fila);
  - V-Dem (vía Our World in Data): índice de democracia liberal, régimen político (Regimes of the World), libertad de
    expresión y población por régimen;
  - ACNUR (vía Our World in Data): refugiados por país de origen y de asilo;
  - muros_wikipedia_2026-12-12.csv (Wikipedia, «Border barrier»); fronteras_2026.csv (OIM, DHS/ICE);
  - oligarcas_2026.csv (Thiel, Karp/Palantir, Musk; fuente por fila);
  - de otros módulos: gasto militar (% del PIB) y transferencias ICIO, de site/data/globo.json.
"""
import json, os
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'reaccion')
ORDEN = {'encabeza': 5, 'gobierno': 4, 'apoyo': 3, 'oposicion': 2, 'sin_dato': 1, 'extraparlamentario': 0}
# país central de cada red, para dibujar los arcos (sede o anfitrión)
CENTRO_RED = {'patriotas': 'BEL', 'ecr': 'BEL', 'esn': 'BEL', 'foro_madrid': 'ESP', 'cpac': 'USA', 'escudo': 'USA'}
# escenarios principales de las guerras en curso (de la lista de conflictos de la capa de imperialismo)
TEATROS = {'PSE', 'LBN', 'IRN', 'MMR', 'SDN', 'SSD', 'COD', 'SOM', 'MLI', 'BFA', 'NER', 'MEX', 'YEM', 'UKR', 'PAK',
           'ETH', 'COL', 'AFG', 'ECU', 'NGA', 'VEN', 'SYR', 'CMR', 'CAF', 'HTI'}


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def _owid(nombre, col):
    d = pd.read_csv(os.path.join(DIR, nombre))
    d = d[d.code.notna() & ~d.code.astype(str).str.startswith('OWID')].copy()
    if col == 'regime_row_owid':
        d[col] = d[col].map({'Closed autocracy': 0, 'Electoral autocracy': 1, 'Electoral democracy': 2, 'Liberal democracy': 3})
    d[col] = pd.to_numeric(d[col], errors='coerce')
    return d.pivot_table(index='code', columns='year', values=col)


def _med(v):
    v = [x for x in v if x is not None and not pd.isna(x)]
    return _n(pd.Series(v).median(), 2) if v else None


def construir(dir_res=None, dir_site=None, descarga=False):  # noqa: ARG001  (todo viene de la caché)
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    from sismografo.globo import _nombres
    nom = _nombres()
    with open(os.path.join(dir_site, 'data', 'globo.json'), encoding='utf-8') as f:
        G = json.load(f)
    anios = G['anios']

    # ---- partidos y redes
    P = pd.read_csv(os.path.join(DIR, 'partidos_redes_2026.csv'))
    R = pd.read_csv(os.path.join(DIR, 'redes_2026.csv'))
    paises = {}
    for r in P.itertuples():
        p = paises.setdefault(r.iso3, dict(partidos=[], redes=set(), escanos=0, total=int(r.total), posicion='extraparlamentario'))
        p['partidos'].append([r.partido, int(r.escanos), int(r.total), r.posicion, r.redes.split(';'), r.fuente])
        p['escanos'] += int(r.escanos)
        p['redes'].update(r.redes.split(';'))
        if ORDEN[r.posicion] > ORDEN[p['posicion']]: p['posicion'] = r.posicion
    for r in R.itertuples():
        p = paises.setdefault(r.iso3, dict(partidos=[], redes=set(), escanos=0, total=None, posicion=None))
        p['redes'].add(r.red)
    for iso, p in paises.items():
        p['redes'] = sorted(p['redes'])
        p['esc_pct'] = _n(100 * p['escanos'] / p['total']) if p.get('total') else None
        if p['posicion'] is None and 'escudo' in p['redes']: p['posicion'] = 'escudo'
        if p['posicion'] in ('extraparlamentario', 'sin_dato', None) and 'escudo' in p['redes']: p['posicion'] = 'escudo'
        del p['escanos']
    arcos = [[r.red, CENTRO_RED[r.red], r.iso3] for r in R.itertuples() if CENTRO_RED[r.red] != r.iso3]

    # ---- V-Dem (OWID)
    LDI = _owid('owid_democracia_liberal_vdem.csv', 'libdem_vdem__estimate_best')
    REG = _owid('owid_regimenes_vdem.csv', 'regime_row_owid')
    EXP = _owid('owid_libertad_expresion_vdem.csv', 'freeexpr_vdem__estimate_best')
    pr = pd.read_csv(os.path.join(DIR, 'owid_poblacion_regimen_vdem.csv'))
    w = pr[pr.entity == 'World'].set_index('year')
    cols = ['population_regime__category_closed_autocracy', 'population_regime__category_electoral_autocracy',
            'population_regime__category_electoral_democracy', 'population_regime__category_liberal_democracy']
    serie_reg = []
    for a in range(1990, 2026):
        if a in w.index:
            v = w.loc[a, cols].astype(float); t = v.sum()
            serie_reg.append(dict(anio=a, autocracia_cerrada=_n(100 * v.iloc[0] / t), autocracia_electoral=_n(100 * v.iloc[1] / t),
                                  democracia_electoral=_n(100 * v.iloc[2] / t), democracia_liberal=_n(100 * v.iloc[3] / t)))
    # ---- refugiados (ACNUR vía OWID)
    RA = _owid('owid_refugiados_asilo.csv', 'refugees')
    RO = _owid('owid_refugiados_origen.csv', 'refugees')
    a_ref = int(max(c for c in RO.columns if RO[c].notna().sum() > 100))
    tot_ref = float(RO[a_ref].sum())
    teatro_ref = float(RO.loc[[i for i in RO.index if i in TEATROS], a_ref].sum())
    top_origen = [[i, int(v)] for i, v in RO[a_ref].dropna().sort_values(ascending=False).head(12).items()]
    top_asilo = [[i, int(v)] for i, v in RA[a_ref].dropna().sort_values(ascending=False).head(12).items()]

    def pob(iso):
        q = G['paises'].get(iso)
        return q['pob'][-1] if q and q.get('pob') else None  # millones

    todos = set(G['paises']) | set(paises) | set(LDI.index)
    for iso in todos:
        p = paises.setdefault(iso, {})
        for nombre, M, ys, d in (('ldi', LDI, (2015, 2025), 3), ('expr', EXP, (2015, 2025), 3)):
            if iso in M.index:
                p[nombre] = _n(M.loc[iso].get(ys[1]), d)
                v0 = M.loc[iso].get(ys[0])
                p[nombre + '_d'] = _n(M.loc[iso].get(ys[1]) - v0, 3) if v0 is not None and not pd.isna(v0) else None
        if iso in REG.index and not pd.isna(REG.loc[iso].get(2025)): p['regimen'] = int(REG.loc[iso][2025])
        po = pob(iso)
        if iso in RO.index and not pd.isna(RO.loc[iso].get(a_ref)):
            p['ref_origen'] = int(RO.loc[iso][a_ref]); p['ref_origen_mil'] = _n(1000 * RO.loc[iso][a_ref] / (po * 1e6), 2) if po else None
        if iso in RA.index and not pd.isna(RA.loc[iso].get(a_ref)):
            p['ref_asilo'] = int(RA.loc[iso][a_ref]); p['ref_asilo_mil'] = _n(1000 * RA.loc[iso][a_ref] / (po * 1e6), 2) if po else None
        q = G['paises'].get(iso)
        if q and q.get('gasto_pct'):
            gp = q['gasto_pct']
            p['gasto'] = gp[anios.index(2025)] if gp[anios.index(2025)] is not None else None
            g15 = gp[anios.index(2015)]
            p['gasto_d'] = _n(p['gasto'] - g15, 2) if p.get('gasto') is not None and g15 is not None else None
        ic = G['flujos']['icio']['paises'].get(iso, {}).get('2024')
        if ic: p['icio_pct'] = ic[1]
    paises = {k: {kk: vv for kk, vv in v.items() if vv is not None and not (isinstance(vv, float) and pd.isna(vv))} for k, v in paises.items() if v}
    for k in paises: paises[k]['es'], paises[k]['en'] = nom(k)

    # ---- cruces (manifestación fenoménica: magnitudes lado a lado, sin causalidad)
    gob = [k for k, v in paises.items() if v.get('posicion') in ('encabeza', 'gobierno', 'apoyo')]
    con_esc = [k for k, v in paises.items() if (v.get('esc_pct') or 0) >= 5]
    resto = [k for k in paises if k not in gob and 'ldi' in paises[k]]
    recib = [k for k, v in paises.items() if v.get('icio_pct') is not None and v['icio_pct'] > 0]
    ceden = [k for k, v in paises.items() if v.get('icio_pct') is not None and v['icio_pct'] < 0]
    cruces = dict(
        n_gob=len(gob), n_esc5=len(con_esc),
        ldi_d_gob=_med([paises[k].get('ldi_d') for k in gob]), ldi_d_resto=_med([paises[k].get('ldi_d') for k in resto]),
        expr_d_gob=_med([paises[k].get('expr_d') for k in gob]), expr_d_resto=_med([paises[k].get('expr_d') for k in resto]),
        gasto_gob=_med([paises[k].get('gasto') for k in gob]), gasto_resto=_med([paises[k].get('gasto') for k in resto]),
        gasto_d_gob=_med([paises[k].get('gasto_d') for k in gob]), gasto_d_resto=_med([paises[k].get('gasto_d') for k in resto]),
        recib_n=len(recib), recib_esc5=sum(1 for k in recib if k in con_esc),
        ceden_n=len(ceden), ceden_esc5=sum(1 for k in ceden if k in con_esc),
        recib_gob=sum(1 for k in recib if k in gob), ceden_gob=sum(1 for k in ceden if k in gob),
        ref_asilo_gob=int(sum(paises[k].get('ref_asilo', 0) for k in gob)),
        ref_total=int(tot_ref), ref_teatros=int(teatro_ref), ref_anio=a_ref)

    M = pd.read_csv(os.path.join(DIR, 'muros_wikipedia_2026-12-12.csv'))
    O = pd.read_csv(os.path.join(DIR, 'oligarcas_2026.csv'))
    F = pd.read_csv(os.path.join(DIR, 'fronteras_2026.csv'))
    fr = {(r.serie, int(r.anio)): r.valor for r in F.itertuples()}
    ult = serie_reg[-1]
    v2005 = next(r for r in serie_reg if r['anio'] == 2005)
    resumen = dict(
        n_partidos=int(len(P)), n_paises_partidos=int(P.iso3.nunique()),
        n_paises_red=int(len(set(R.iso3) | set(P.iso3))),
        encabeza=sorted(k for k, v in paises.items() if v.get('posicion') == 'encabeza'),
        gobierno=sorted(k for k, v in paises.items() if v.get('posicion') in ('gobierno', 'apoyo')),
        escudo=sorted(R[R.red == 'escudo'].iso3),
        autocracia_pct=_n(ult['autocracia_cerrada'] + ult['autocracia_electoral']),
        autocracia_pct_2005=_n(v2005['autocracia_cerrada'] + v2005['autocracia_electoral']),
        democracia_liberal_pct=ult['democracia_liberal'], democracia_liberal_pct_2005=v2005['democracia_liberal'],
        muertes_migrantes_2025=int(fr[('muertes_migrantes', 2025)]), muertes_migrantes_2024=int(fr[('muertes_migrantes', 2024)]),
        muertes_migrantes_acum=int(fr[('muertes_migrantes_acum', 2025)]),
        deportaciones_ice_2026=int(fr[('deportaciones_ice', 2026)]), deportaciones_ice_2024=int(fr[('deportaciones_ice', 2024)]),
        detenidos_ice=int(fr[('detenidos_ice', 2026)]),
        muros=int(len(M)), muros_km=int(M.km.fillna(0).sum()),
        refugiados=int(tot_ref), refugiados_anio=a_ref, refugiados_teatros_pct=_n(100 * teatro_ref / tot_ref),
        palantir_ingresos=4475, palantir_gob_eeuu=1855, musk_2024=290, thiel_vance=15)

    os.makedirs(dir_res, exist_ok=True)
    pd.DataFrame([dict(iso3=k, pais=v['es'], redes=';'.join(v.get('redes', [])), escanos_pct=v.get('esc_pct'), posicion=v.get('posicion'),
                       democracia_liberal_2025=v.get('ldi'), cambio_2015_2025=v.get('ldi_d'), regimen_2025=v.get('regimen'),
                       refugiados_origen=v.get('ref_origen'), refugiados_asilo=v.get('ref_asilo'), gasto_militar_pct_pib_2025=v.get('gasto'),
                       transferencia_icio_pct_2024=v.get('icio_pct')) for k, v in sorted(paises.items())]
                 ).to_csv(os.path.join(dir_res, 'reaccion_paises.csv'), index=False)
    P.to_csv(os.path.join(dir_res, 'reaccion_partidos.csv'), index=False)
    pd.DataFrame(serie_reg).to_csv(os.path.join(dir_res, 'reaccion_regimenes_mundo.csv'), index=False)

    out = dict(resumen=resumen, cruces=cruces, paises=paises, arcos=arcos, regimenes=serie_reg,
               top_origen=top_origen, top_asilo=top_asilo, muros=M.astype(object).where(M.notna(), None).values.tolist(),
               oligarcas=O.astype(object).where(O.notna(), None).values.tolist(),
               fronteras=F.astype(object).where(F.notna(), None).values.tolist(), teatros=sorted(TEATROS))
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'reaccion.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir(); print(json.dumps(o['resumen'], ensure_ascii=False)); print(json.dumps(o['cruces'], ensure_ascii=False))
