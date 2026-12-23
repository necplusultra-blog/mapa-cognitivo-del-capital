"""Billonarios, grandes monopolios y concentración de la riqueza (11 dic. 2026; decisiones de Pablo).

Pablo pidió: concentración por país (World Inequality Database), billonarios, grandes monopolios y la riqueza en
tiempo de trabajo. Precisión de Pablo (22 dic. 2026): la fortuna de los billonarios resulta de la concentración y
monopolización de las condiciones sociales de la producción y de enormes masas de plustrabajo ya realizado; en la forma de
títulos anticipa además plusvalor futuro. Su equivalente en horas no separa una parte de la otra. Fuentes de las listas:
Wikipedia (basada en Forbes y Fortune), por su licencia libre.
  - WID (CC BY 4.0): parte del 1 %, del 10 % y del 50 % más pobre en la riqueza neta y en el ingreso antes de impuestos,
    adultos, reparto igual dentro de la pareja (datos_cache/riqueza/wid_concentracion.csv);
    el mundo (WLD): riqueza a tipos de cambio de mercado e ingreso en paridad de poder adquisitivo (archivo del 18 dic. 2026);
  - Forbes, vía Wikipedia: número de billonarios por país (2025, 2026), número y fortuna mundial 2000–2026, diez
    mayores fortunas de 2026;
  - Fortune Global 500 2026, vía Wikipedia: las 50 mayores corporaciones por ingresos;
  - diez mayores corporaciones por capitalización bursátil, 2000–2026 (Wikipedia);
  - Banco Mundial: capitalización de las empresas cotizadas del mundo (CM.MKT.LCAP.CD);
  - Reserva Federal, cuentas Z.1 (vía FRED): patrimonio neto a costo de reposición (TNWMVBSNNCB) y valor de mercado de las
    acciones (NCBEILQ027S) de las corporaciones no financieras de EE.UU.: qué parte del precio de las acciones tiene detrás
    capital acumulado y qué parte es anticipación;
  - estimación central del mapa: μ̄ (valor medio de una hora de trabajo) y masa bruta de plustrabajo (data/guerra.json).
"""
import json, os, tempfile, urllib.request
import numpy as np
import pandas as pd

from .descarga import fred_csv

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'riqueza')
WB = os.path.join(DIR, 'banco_mundial_capitalizacion.csv')
FED = os.path.join(DIR, 'fed_patrimonio_acciones.csv')


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def capitalizacion_mundial(descarga):
    if descarga or not os.path.exists(WB):
        try:
            req = urllib.request.Request('https://api.worldbank.org/v2/country/WLD/indicator/CM.MKT.LCAP.CD?format=json&date=2000:2026&per_page=100',
                                         headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=60) as r:
                f = [dict(anio=int(x['date']), capitalizacion_mundial_mmusd=x['value'] / 1e9) for x in json.loads(r.read())[1] if x['value']]
            pd.DataFrame(f).sort_values('anio').to_csv(WB, index=False, float_format='%.6g')
        except Exception as e:  # noqa: BLE001
            print('Banco Mundial (capitalización): se usa la copia guardada', repr(e))
    return pd.read_csv(WB) if os.path.exists(WB) else pd.DataFrame(columns=['anio', 'capitalizacion_mundial_mmusd'])


def patrimonio_acciones(descarga):
    """Patrimonio neto (a costo de reposición) y valor de las acciones de las no financieras de EE.UU., promedio de los
    trimestres de cada año, en billones de USD. Copia guardada en datos_cache/riqueza."""
    if descarga or not os.path.exists(FED):
        try:
            with tempfile.TemporaryDirectory() as tmp:      # con el mismo descargador que las demás series de FRED
                if not fred_csv('TNWMVBSNNCB,NCBEILQ027S', tmp): raise IOError('FRED no respondió')
                q = pd.read_csv(os.path.join(tmp, 'TNWMVBSNNCB,NCBEILQ027S.csv'), na_values='.')
            q['anio'] = q.iloc[:, 0].str[:4].astype(int)
            q = q.dropna(subset=['TNWMVBSNNCB', 'NCBEILQ027S'])
            a = q.groupby('anio').agg(patrimonio_neto_bill=('TNWMVBSNNCB', 'mean'), acciones_bill=('NCBEILQ027S', 'mean'), trimestres=('anio', 'size')).reset_index()
            a[['patrimonio_neto_bill', 'acciones_bill']] /= 1e6
            a['patrimonio_pct_acciones'] = 100 * a.patrimonio_neto_bill / a.acciones_bill
            a[a.anio >= 1948].to_csv(FED, index=False, float_format='%.5g')
        except Exception as e:  # noqa: BLE001
            print('Reserva Federal (patrimonio y acciones): se usa la copia guardada', repr(e))
    return pd.read_csv(FED)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    W = pd.read_csv(os.path.join(DIR, 'wid_concentracion.csv'))
    BP = pd.read_csv(os.path.join(DIR, 'billonarios_paises_2026.csv'))
    BM = pd.read_csv(os.path.join(DIR, 'billonarios_mundo.csv'))
    BT = pd.read_csv(os.path.join(DIR, 'billonarios_top10_2026.csv'))
    F = pd.read_csv(os.path.join(DIR, 'fortune_global500_2026_top50.csv'))
    C = pd.read_csv(os.path.join(DIR, 'capitalizacion_top10.csv'))
    CM = capitalizacion_mundial(descarga)
    # μ̄ y masa bruta de plustrabajo por año (estimación central, la misma que usa la sección de guerra)
    with open(os.path.join(dir_site, 'data', 'guerra.json'), encoding='utf-8') as f:
        G = pd.DataFrame(json.load(f)['mundo'])
    G = G.dropna(subset=['gasto_militar_mill_h', 'gasto_pct_masa_bruta'])
    G['mu'] = G.gasto_militar_mmusd * 1e9 / (G.gasto_militar_mill_h * 1e6)          # USD por hora
    G['masa_mmh'] = G.gasto_militar_mill_h / G.gasto_pct_masa_bruta * 100 / 1e3      # miles de millones de horas
    G = G.set_index('anio')[['mu', 'masa_mmh']]
    ult_mu = int(G.index.max())

    def horas(usd_bill, anio):
        y = min(anio, ult_mu)
        if y not in G.index: return None, None
        h = usd_bill * 1e12 / G.loc[y, 'mu'] / 1e9                                       # miles de millones de horas
        return h, h / G.loc[y, 'masa_mmh'] * 100
    # serie mundial: billonarios, diez mayores capitalizaciones, capitalización total
    top10 = C.groupby('anio').capitalizacion_mmusd.sum()
    serie = []
    for r in BM.itertuples():
        hb, pb = horas(r.fortuna_bill_usd, r.anio)
        t = top10.get(r.anio); ht, pt = horas(t / 1e3, r.anio) if t else (None, None)
        cmw = CM.set_index('anio').capitalizacion_mundial_mmusd.get(r.anio) if len(CM) else None
        hc, pc = horas(cmw / 1e3, r.anio) if cmw else (None, None)
        serie.append(dict(anio=int(r.anio), billonarios=int(r.billonarios), fortuna_bill=_n(r.fortuna_bill_usd, 2), fortuna_mmh=_n(hb, 0), fortuna_pct_masa=_n(pb),
                          top10_bill=_n(t / 1e3 if t else None, 2), top10_pct_masa=_n(pt), cap_mundial_bill=_n(cmw / 1e3 if cmw else None, 1), cap_mundial_pct_masa=_n(pc, 0)))
    S = pd.DataFrame(serie); S.to_csv(os.path.join(dir_res, 'riqueza_mundo.csv'), index=False)
    # concentración por país (último año) y mundo
    W.to_csv(os.path.join(dir_res, 'riqueza_concentracion_wid.csv'), index=False)
    wid = {}
    for iso, g in W[W.iso3 != 'WLD'].groupby('iso3'):
        g = g.sort_values('anio'); r = g.dropna(subset=['riq_top1']); i = g.dropna(subset=['ing_top10'])
        if r.empty and i.empty: continue
        a = r.iloc[-1] if len(r) else None; b = i.iloc[-1] if len(i) else None
        wid[iso] = dict(anio=int(a.anio) if a is not None else None, riq1=_n(a.riq_top1) if a is not None else None, riq10=_n(a.riq_top10) if a is not None else None,
                        riq50=_n(a.riq_base50) if a is not None else None, ing1=_n(b.ing_top1) if b is not None else None, ing10=_n(b.ing_top10) if b is not None else None,
                        ing50=_n(b.ing_base50) if b is not None else None)
    wm = W[W.iso3 == 'WLD'].sort_values('anio')
    wid_mundo = [dict(anio=int(r.anio), riq1=_n(r.riq_top1), riq01=_n(r.riq_top01), riq10=_n(r.riq_top10), riq50=_n(r.riq_base50), ing1=_n(r.ing_top1), ing10=_n(r.ing_top10), ing50=_n(r.ing_base50))
                 for r in wm.itertuples()]
    billonarios = {r.iso3: [int(r.b2026), int(r.b2025)] for r in BP.itertuples()}
    Fp = F.groupby('pais').agg(n=('empresa', 'size'), ingresos=('ingresos_mmusd', 'sum'), ganancia=('ganancia_mmusd', 'sum'), empleados=('empleados', 'sum')).reset_index()
    monopolios = dict(lista=F.to_dict(orient='records'), paises={r.pais: dict(n=int(r.n), ingresos=_n(r.ingresos, 0), ganancia=_n(r.ganancia, 1), empleados=int(r.empleados)) for r in Fp.itertuples()},
                      cap_ultimo=C[C.anio == C.anio.max()].to_dict(orient='records'), cap_anio=int(C.anio.max()), cap_trimestre=str(C[C.anio == C.anio.max()].trimestre.iloc[0]))
    u = S.iloc[-1]; s0 = S.iloc[0]
    resumen = dict(anio=int(u.anio), billonarios=int(u.billonarios), fortuna_bill=u.fortuna_bill, fortuna_mmh=u.fortuna_mmh, fortuna_pct_masa=u.fortuna_pct_masa,
                   billonarios_2000=int(s0.billonarios), fortuna_2000=s0.fortuna_bill, mu=_n(G.loc[ult_mu, 'mu'], 2), anio_mu=ult_mu, masa_mmh=_n(G.loc[ult_mu, 'masa_mmh'], 0),
                   top10_bill=u.top10_bill, top10_pct_masa=u.top10_pct_masa, top10_2000=_n(top10.get(2000) / 1e3, 2),
                   fortune50_ingresos=_n(F.ingresos_mmusd.sum(), 0), fortune50_ganancia=_n(F.ganancia_mmusd.sum(), 0), fortune50_empleados=int(F.empleados.sum()),
                   fortune50_estatales=int((F.estatal == 'si').sum()), fortune50_usa=int((F.pais == 'USA').sum()), fortune50_chn=int((F.pais == 'CHN').sum()),
                   wid_anio=int(wm.dropna(subset=['riq_top1']).anio.max()), wid_riq1=_n(wm.dropna(subset=['riq_top1']).riq_top1.iloc[-1]), wid_riq10=_n(wm.dropna(subset=['riq_top1']).riq_top10.iloc[-1]), wid_riq50=_n(wm.dropna(subset=['riq_top1']).riq_base50.iloc[-1]), wid_ing10=wid_mundo[-1]['ing10'], wid_ing50=wid_mundo[-1]['ing50'], wid_riq1_1995=_n(wm.riq_top1.iloc[0]))
    # el ingreso mundial va en paridad de poder adquisitivo (WO-PPP) y la riqueza a tipos de mercado (WO-MER); contraste a mercado:
    mer = pd.read_csv(os.path.join(DIR, 'wid_mundo_ingreso_mercado.csv')).set_index('anio')
    resumen.update(wid_ing10_mer=_n(mer.ing_top10_mer.iloc[-1]), wid_ing50_mer=_n(mer.ing_base50_mer.iloc[-1]))
    lc = S.dropna(subset=['cap_mundial_bill'])
    if len(lc): resumen.update(cap_mundial_bill=lc.cap_mundial_bill.iloc[-1], cap_mundial_pct_masa=lc.cap_mundial_pct_masa.iloc[-1], anio_cap_mundial=int(lc.anio.iloc[-1]))
    # las dos partes del precio de las acciones: capital acumulado y anticipación (no financieras de EE.UU.)
    PA = patrimonio_acciones(descarga); PA.to_csv(os.path.join(dir_res, 'riqueza_patrimonio_acciones.csv'), index=False)
    pa = PA.set_index('anio').patrimonio_pct_acciones
    resumen.update(patrimonio_pct_acciones=_n(pa.iloc[-1], 0), patrimonio_anio=int(pa.index[-1]), patrimonio_pct_acciones_1982=_n(pa.loc[1982], 0))
    out = dict(resumen=resumen, serie=serie, wid=wid, wid_mundo=wid_mundo, billonarios=billonarios, top10_personas=BT.to_dict(orient='records'), monopolios=monopolios)
    with open(os.path.join(dir_site, 'data', 'riqueza.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False, default=lambda o: None)
    return out


if __name__ == '__main__':
    o = construir(descarga=True); print(json.dumps(o['resumen'], ensure_ascii=False, indent=0))
