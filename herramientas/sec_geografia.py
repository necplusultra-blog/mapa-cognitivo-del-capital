"""Ingresos por región geográfica de las corporaciones de la IA (último 10-K de cada una), para la capa de apropiación
del globo.

Las empresas declaran en la nota de segmentos sus ingresos por país o región de los clientes (el criterio varía: Nvidia
y Broadcom por lugar de facturación o de envío, Alphabet y Meta por ubicación del usuario o del cliente). Esos datos
están en el XBRL del 10-K con el eje srt:StatementGeographicalAxis; companyfacts no trae dimensiones, por eso se lee
el documento de instancia de cada informe en EDGAR.

Uso: SEC_USER_AGENT="Nombre correo" python herramientas/sec_geografia.py
Salida: datos_cache/ia_geografia.csv (empresa, cik, informe, fin_ejercicio, miembro, ingresos_musd, ingresos_totales_musd)
"""
import json, os, re, sys, time, urllib.request
import xml.etree.ElementTree as ET

import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, RAIZ)
from sismografo.ia import EMPRESAS  # noqa: E402

UA = os.environ.get('SEC_USER_AGENT') or 'Mapa cognitivo del capital research project'
DEST = os.path.join(RAIZ, 'datos_cache', 'ia_geografia.csv')
CONCEPTOS = ('RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'RevenueFromContractWithCustomerIncludingAssessedTax')
XI = '{http://www.xbrl.org/2003/instance}'
XD = '{http://xbrl.org/2006/xbrldi}'


def _get(url):
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=120) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            print('  intento', k + 1, url, e); time.sleep(2)
    raise RuntimeError(url)


def ultimo_10k(cik):
    d = json.loads(_get(f'https://data.sec.gov/submissions/CIK{cik:010d}.json'))
    r = d['filings']['recent']
    for f, a, p, fecha in zip(r['form'], r['accessionNumber'], r['primaryDocument'], r['reportDate']):
        if f == '10-K':
            return a, p, fecha
    return None


def geografia(cik):
    a, p, fecha = ultimo_10k(cik)
    base = f'https://www.sec.gov/Archives/edgar/data/{cik}/{a.replace("-", "")}/'
    raiz = ET.fromstring(_get(base + p.replace('.htm', '_htm.xml')))
    ctx = {}
    for c in raiz.iter(XI + 'context'):
        per = c.find(XI + 'period')
        ini, fin = per.find(XI + 'startDate'), per.find(XI + 'endDate')
        dims = {m.get('dimension'): (m.text or '').strip() for m in c.iter(XD + 'explicitMember')}
        ctx[c.get('id')] = (ini.text if ini is not None else None, fin.text if fin is not None else None, dims)
    filas, total = [], {}
    for el in raiz:
        nombre = el.tag.split('}')[-1]
        if nombre not in CONCEPTOS or el.text is None: continue
        ini, fin, dims = ctx.get(el.get('contextRef'), (None, None, {}))
        if not ini or fin != fecha: continue
        if (pd.Timestamp(fin) - pd.Timestamp(ini)).days < 330: continue
        v = float(el.text) / 1e6
        if not dims: total[nombre] = v
        elif list(dims) == ['srt:StatementGeographicalAxis']:
            filas.append(dict(concepto=nombre, miembro=dims['srt:StatementGeographicalAxis'], ingresos_musd=v))
    if not filas: return a, fecha, pd.DataFrame(), None
    F = pd.DataFrame(filas)
    con = F.concepto.value_counts().index[0]          # el concepto con más miembros geográficos
    F = F[F.concepto == con].drop_duplicates('miembro')
    return a, fecha, F, total.get(con)


def main():
    R = []
    for empresa, ciks in EMPRESAS.items():
        a, fecha, F, tot = geografia(ciks[0])
        print(f'{empresa}: {a} ({fecha}); total {tot}; miembros {list(F.miembro) if len(F) else "—"}')
        for r in F.itertuples():
            R.append(dict(empresa=empresa, cik=ciks[0], informe=a, fin_ejercicio=fecha, miembro=r.miembro,
                          ingresos_musd=round(r.ingresos_musd, 1), ingresos_totales_musd=tot))
        time.sleep(0.5)
    pd.DataFrame(R).to_csv(DEST, index=False)
    print('→', DEST)


if __name__ == '__main__':
    main()
