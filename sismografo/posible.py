"""El tiempo disponible que ya existe (24 dic. 2026): cuántas horas trabaja el mundo, en qué, y cuántas bastarían con lo que ya hay.

No es un plan ni una previsión: es aritmética sobre las horas que el mundo trabaja hoy. Cada palanca cambia una sola cosa y se
puede quitar. Todas parten de que se produce lo mismo que hoy, salvo donde se dice otra cosa.

Horas
-----
- Total mundial: ocupados × horas anuales por ocupado (Penn World Table 11.0, 2023; en los países sin horas, la media mundial
  ponderada por ocupados). Incluye asalariados, campesinos e independientes, no sólo trabajo productivo de plusvalor.
- Reparto por rama: OCDE, TiM 2025 (2022, 80 economías, 79 % de los ocupados). En las demás, la agricultura, la industria y los servicios
  de la OIT (Banco Mundial) y, dentro de cada uno, el reparto de las economías de ingreso bajo y medio que sí tienen datos. Se escala al total de 2023.
- Cuidados no pagados: OIT (2018), 16,4 mil millones de horas al día, 76,2 % de ellas a cargo de mujeres.

Palancas
--------
- tecnica: en cada rama se ordenan las economías por su producto por hora (en paridad de poder adquisitivo) y se busca la técnica con que hoy se
  obtiene el x % más productivo del producto mundial (x = 100, 50, 25, 10). Las economías que producen por debajo pasan a esa técnica; las
  demás no cambian. Con x = 100 nada cambia. No se aplica a la educación, la salud, la administración ni el trabajo en los hogares.
- circulacion: desaparecen las finanzas, los seguros y las inmobiliarias (K, L), la mitad del comercio (G; la otra mitad es distribución) y la parte de los
  servicios profesionales que el mapa trata como costo de circulación (publicidad, servicios jurídicos y contables: 1 − φ_M).
- ejercitos: desaparece el trabajo de las fuerzas armadas (Banco Mundial, MS.MIL.TOTL.P1).
- cuidar: se duplica el trabajo en educación y salud.
- repartir: trabaja la fracción p de las personas de 15 a 64 años (hoy, ocupados / población de 15 a 64).

Salida: site/data/posible.json y resultados/tiempo_mundo_ramas.csv
"""
import json, os, urllib.request

import numpy as np, pandas as pd

from .descarga import UA

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'posible')
GRUPOS = {'campo': ['A01', 'A02', 'A03'], 'minas': ['B05', 'B06', 'B07', 'B08', 'B09'],
          'fabricas': ['C10T12', 'C13T15', 'C16', 'C17_18', 'C19', 'C20', 'C21', 'C22', 'C23', 'C241_2431', 'C242_2432', 'C25', 'C26', 'C27', 'C28', 'C29', 'C301', 'C302T309', 'C31T33'],
          'energia': ['D', 'E'], 'construccion': ['F'], 'transporte': ['H49', 'H50', 'H51', 'H52', 'H53'], 'comercio': ['G'], 'finanzas': ['K', 'L'],
          'oficinas': ['J58T60', 'J61', 'J62_63', 'M', 'N'], 'estado': ['O'], 'educacion': ['P'], 'salud': ['Q'], 'comidas': ['I'], 'otros': ['R', 'S'], 'hogares': ['T']}
SECTOR = {'campo': 'agr', 'minas': 'ind', 'fabricas': 'ind', 'energia': 'ind', 'construccion': 'ind'}   # los demás, servicios
SIN_TECNICA = {'estado', 'educacion', 'salud', 'hogares'}
RAROS = {'MAR'}   # TiM da a Marruecos casi el doble de ocupados de los que tiene: se trata como país sin datos
BM = {'agr': 'SL.AGR.EMPL.ZS', 'ind': 'SL.IND.EMPL.ZS', 'mil': 'MS.MIL.TOTL.P1', 'p1564': 'SP.POP.1564.TO', 'p65': 'SP.POP.65UP.TO', 'pib': 'NY.GDP.PCAP.PP.CD'}
CUIDADOS_DIA_MM, CUIDADOS_MUJERES = 16.4, 76.2   # OIT (2018)
TECNICA = [100, 50, 25, 10]   # parte del producto mundial que ya se obtiene con esa técnica o una mejor


def descargar():
    os.makedirs(CACHE, exist_ok=True); L = []
    for k, s in BM.items():
        try:
            u = f'https://api.worldbank.org/v2/country/all/indicator/{s}?format=json&per_page=20000&date=2018:2030'
            d = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=90).read())[1]
            L += [(k, x['countryiso3code'], int(x['date']), x['value']) for x in d if x['value'] is not None and x['countryiso3code']]
        except Exception as e:  # noqa: BLE001
            print('El tiempo disponible que ya existe: sin descarga de', s, repr(e)[:100]); return
    pd.DataFrame(L, columns=['serie', 'pais', 'anio', 'valor']).to_csv(os.path.join(CACHE, 'banco_mundial.csv'), index=False)


def _bm(serie):
    d = pd.read_csv(os.path.join(CACHE, 'banco_mundial.csv')); d = d[d.serie == serie].sort_values('anio')
    return d.groupby('pais').valor.last(), int(d.anio.max())


def calcular(out=None, descarga=True, site=None):
    if descarga: descargar()
    C = os.path.join(RAIZ, 'datos_cache')
    p = pd.read_stata(os.path.join(C, 'pwt110.dta'), columns=['countrycode', 'year', 'avh', 'emp', 'pl_gdpo'])
    anio = int(p.year.max()); u = p[p.year == anio].set_index('countrycode')
    hm = float((u.emp * u.avh).sum() / u.emp[u.avh.notna()].sum()); u['h'] = u.avh.fillna(hm); u['horas'] = u.emp * u.h   # millones de horas
    H = float(u.horas.sum()); emp = float(u.emp.sum())
    # horas por país y rama
    t = pd.read_csv(os.path.join(C, 'ocde_tim_2025.csv.gz')); t = t[(t.anio == 2022) & ~t.pais.isin({'G20'} | RAROS)]
    r2g = {r: g for g, rs in GRUPOS.items() for r in rs}; t = t[t.actividad.isin(r2g)].copy(); t['g'] = t.actividad.map(r2g)
    t = t[t.pais.isin(u.index)]
    e = t.pivot_table(index='pais', columns='g', values='EMPN_miles', aggfunc='sum').fillna(0); e = e[e.sum(axis=1) > 0]   # Bangladés y otras cuatro economías no tienen ocupados en TiM
    va = t.pivot_table(index='pais', columns='g', values='VA_musd', aggfunc='sum').fillna(0).reindex(e.index)
    hp = e.div(e.sum(axis=1), axis=0).mul(u.horas.reindex(e.index), axis=0)           # el total de cada país es el de la PWT
    # economías sin TiM
    agr, _ = _bm('agr'); ind, _ = _bm('ind'); pib, _ = _bm('pib')
    falta = [c for c in u.index if c not in hp.index]
    pobres = [c for c in hp.index if pib.get(c, 1e9) < 16000]
    comp = {s: hp.loc[pobres, [g for g in GRUPOS if SECTOR.get(g, 'ser') == s]].sum() for s in ('agr', 'ind', 'ser')}
    comp = {s: x / x.sum() for s, x in comp.items()}; ma, mi = float(agr.reindex(falta).median()), float(ind.reindex(falta).median())
    fil = {}
    for c in falta:
        a, i = agr.get(c, ma) / 100, ind.get(c, mi) / 100
        fil[c] = pd.concat([comp['agr'] * a, comp['ind'] * i, comp['ser'] * (1 - a - i)]) * u.horas[c]
    todo = pd.concat([hp, pd.DataFrame(fil).T]).reindex(columns=list(GRUPOS)).fillna(0)
    G = todo.sum()
    # técnica: productividad por hora en paridad de poder adquisitivo, por rama
    tec = {}
    pl = u.pl_gdpo.reindex(va.index)
    for g in GRUPOS:
        if g in SIN_TECNICA: tec[g] = [1.0] * len(TECNICA); continue
        y = va[g] / pl; h = hp[g]; ok = (h > 0) & (y > 0); y, h = y[ok], h[ok]; q = (y / h).sort_values(); w = y.reindex(q.index).cumsum() / y.sum()
        ref = [0.0 if x == 100 else float(q[w >= 1 - x / 100].iloc[0]) for x in TECNICA]
        tec[g] = [round(float((y / np.maximum(y / h, r)).sum() / h.sum()), 4) for r in ref]
    # circulación y ejércitos
    phi = pd.read_csv(os.path.join(C, 'wiod_fraccion_productiva_M.csv')).phi_M; phi = float(phi[(phi > .05) & (phi < .95)].median())
    m = t[t.actividad == 'M'].groupby('pais').EMPN_miles.sum(); ofi = e['oficinas']; parte_m = float((m / ofi * hp['oficinas']).sum() / hp['oficinas'].sum())
    circ = {'finanzas': 1.0, 'comercio': .5, 'oficinas': round(parte_m * (1 - phi), 3)}
    mil, a_mil = _bm('mil'); mil = mil[mil.index.isin(u.index)]; h_mil = float((mil / 1e6 * u.h.reindex(mil.index)).sum())
    p1564, a_pob = _bm('p1564'); p65, _ = _bm('p65'); ad = p1564[p1564.index.isin(u.index)].sum() / 1e6; ad15 = ad + p65[p65.index.isin(u.index)].sum() / 1e6
    J = dict(anio=anio, tecnica=TECNICA, horas_mm=round(H / 1e3, 1), ocupados=round(emp), adultos=round(ad), mayores15=round(ad15), anio_pob=a_pob, horas_ano=round(hm), cobertura=round(float(u.emp.reindex(hp.index).sum() / emp * 100)),
             ramas=[dict(k=g, h=round(float(G[g]) / 1e3, 2), t=tec[g]) for g in GRUPOS], circ=circ, ejercitos_mm=round(h_mil / 1e3, 2), soldados=round(float(mil.sum()) / 1e6, 1), anio_mil=a_mil,
             cuidados_mm=round(CUIDADOS_DIA_MM * 365, 1), cuidados_mujeres=CUIDADOS_MUJERES)
    f = pd.read_csv(os.path.join(out or os.path.join(RAIZ, 'resultados'), 'fuerzas_mundo.csv')).iloc[-1]
    J['capital'] = dict(anio=int(f.anio), productivo=round(float(f.min_productivo_dia), 1), necesario=round(float(f.min_necesario_dia), 1), plus=round(float(f.min_plustrabajo_dia), 1), parte=round(float(f.parte_necesaria_pct), 1))
    json.dump(J, open(os.path.join(site or os.path.join(RAIZ, 'site'), 'data', 'posible.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    pd.DataFrame([dict(rama=g, horas_mil_millones=round(float(G[g]) / 1e3, 2), parte_pct=round(float(G[g] / H * 100), 2), **{f'horas_con_la_tecnica_del_{x}_pct_mas_productivo': round(tec[g][i] * 100, 2) for i, x in enumerate(TECNICA)}) for g in GRUPOS]).to_csv(os.path.join(out or os.path.join(RAIZ, 'resultados'), 'tiempo_mundo_ramas.csv'), index=False)
    return J


if __name__ == '__main__':
    J = calcular(); print({k: v for k, v in J.items() if k != 'ramas'})
    for r in J['ramas']: print(f"{r['k']:13s} {r['h']:8.1f} {r['h'] / J['horas_mm'] * 100:5.1f}%", r['t'])
    print(sum(r['h'] for r in J['ramas']), [round(sum(r['h'] * r['t'][i] for r in J['ramas'])) for i in range(len(J['tecnica']))])
