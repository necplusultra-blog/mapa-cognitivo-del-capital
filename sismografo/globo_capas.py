"""Capas nuevas del globo que se cargan sólo al abrirlas: rutas marítimas, robots, competencia por la IA y metabolismo con la
naturaleza. Reúne archivos de datos_cache/ (rutas, robots, ambiente, ia_competencia.csv) en site/data/globo_capas.json.

  rutas     barcos por día en 28 estrechos (FMI PortWatch), por mes desde 2019: OBSERVADO. Las rutas las calcula
            herramientas/rutas/modelo.py (site/data/globo_rutas.bin y site/globo/mar*.webp).
  robots    robots industriales en uso (IFR) en los diez países con cifra pública, y robots por 10.000 proletarios
            productivos (cálculo del proyecto: IFR / estimación central).
  ia        inversión trimestral de las grandes corporaciones de la nube de EE.UU. y China, e ingresos y valor de los laboratorios.
  ambiente  emisiones de CO2 de combustibles fósiles e industria por país desde 1850 (Global Carbon Budget, vía Our World in Data).
"""
import csv, gzip, json, os
from collections import defaultdict

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CACHE = os.path.join(RAIZ, 'datos_cache')
NOMBRES = {1: 'Canal de Suez', 2: 'Canal de Panamá', 3: 'Bósforo', 4: 'Bab el-Mandeb', 5: 'Malaca', 6: 'Ormuz', 7: 'Cabo de Buena Esperanza', 8: 'Gibraltar', 9: 'Paso de Calais', 10: 'Øresund', 11: 'Estrecho de Taiwán',
           12: 'Estrecho de Corea', 13: 'Tsugaru', 14: 'Luzón', 15: 'Lombok', 16: 'Ombai', 17: 'Bohai', 18: 'Torres', 19: 'Sonda', 20: 'Macasar', 21: 'Magallanes', 22: 'Canal de Yucatán', 23: 'Paso de los Vientos', 24: 'Canal de la Mona',
           25: 'Balabac', 26: 'Bering', 27: 'Mindoro', 28: 'Kerch'}


def lee(*r):
    p = os.path.join(CACHE, *r); f = gzip.open(p, 'rt', encoding='utf-8') if p.endswith('.gz') else open(p, encoding='utf-8')
    with f: return list(csv.DictReader(f))


def construir(dir_site=None, dir_res=None):
    res = dir_res or os.path.join(RAIZ, 'resultados'); dat = os.path.join(dir_site or os.path.join(RAIZ, 'site'), 'data'); num = lambda x: float(x) if x else None
    # ---- estrechos: sólo meses con al menos 25 días observados
    m = lee('rutas', 'estrechos_mensual.csv'); meses = sorted({x['month'] for x in m if int(x['days']) >= 25}); v = {(x['chokepoint_id'], x['month']): x for x in m}
    R = dict(ini=int(meses[0][:4]) + (int(meses[0][5:]) - 1) / 12, n=len(meses), estrechos=[])
    for e in lee('rutas', 'estrechos.csv'):
        f = [v.get((e['chokepoint_id'], k)) for k in meses]; b = [round(float(x['ships_per_day']), 1) if x else None for x in f]
        i = [k for k, a in enumerate(meses) if a.startswith('2023')]; med = lambda c: sum(float(v[e['chokepoint_id'], meses[k]][c]) for k in i) / len(i)
        R['estrechos'].append(dict(id=int(e['chokepoint_id']), es=NOMBRES[int(e['chokepoint_id'])], en=e['chokepoint'], la=float(e['lat']), lo=float(e['lon']), b=b, b23=round(med('ships_per_day'), 1), t23=round(med('tonnes_per_day') / 1e6, 2), t=[round(float(x['tonnes_per_day']) / 1e6, 2) if x else None for x in f]))
    R['puertos'] = [[x['puerto'], x['pais'], float(x['lat']), float(x['lon']), int(x['automatizadas']), int(x['semiautomatizadas'])] for x in lee('rutas', 'terminales_automatizadas_2022.csv')]
    # ---- robots
    G = json.load(open(os.path.join(dat, 'globo.json'), encoding='utf-8')); y24 = G['anios'].index(2024); uso = lee('robots', 'robots_en_uso.csv')
    B = dict(uso={x['pais']: int(x['robots']) for x in uso if x['pais'] != 'MUNDO'}, mundo={x['anio']: int(x['robots']) for x in uso if x['pais'] == 'MUNDO'}, inst=defaultdict(dict))
    for x in lee('robots', 'robots_instalados.csv'): B['inst'][x['pais']][x['anio']] = int(x['instalados'])
    B['dens'] = {k: round(n / (G['paises'][k]['obreros'][y24] * 1e6) * 1e4, 1) for k, n in B['uso'].items() if k in G['paises']}; B['dens_mundo'] = round(B['mundo']['2024'] / (G['mundo']['obreros'][y24] * 1e6) * 1e4, 1)
    # ---- competencia por la IA; a horas con la expresión monetaria mundial
    mu = G['ia']['mu_mundial']; I = [dict(n=x['empresa'], p=x['pais'], la=float(x['lat']), lo=float(x['lon']), papel=x['papel'], inv=num(x['inversion_musd']), est=x['inversion_periodo'] == 'estimado', nota=x['inversion_nota'], ing=num(x['ingresos_anualizados_musd']), ingp=x['ingresos_periodo'], val=num(x['valor_musd']), valf=x['valor_fecha']) for x in lee('ia_competencia.csv')]
    # ---- emisiones
    A = defaultdict(dict)
    for x in lee('ambiente', 'co2_owid_gcp.csv.gz'): A[x['pais']][int(x['anio'])] = (float(x['emisiones_t']) / 1e6, num(x['consumo_t']))
    ys = range(1850, max(A['MUNDO']) + 1); red = lambda z: None if z is None else round(z) if z >= 100 else round(z, 1)
    E = dict(ini=1850, mundo=[red(A['MUNDO'].get(y, (0,))[0]) for y in ys], paises={k: [red(d.get(y, (0,))[0]) for y in ys] for k, d in A.items() if k in G['paises']}, acum={k: round(sum(z[0] for z in d.values()) / 1e3, 2) for k, d in A.items() if k in G['paises'] or k == 'MUNDO'})
    c = max(y for y, z in A['CHN'].items() if z[1]); E['consumo_anio'] = c; E['saldo'] = {k: round((z[1] / 1e6) - z[0]) for k, d in A.items() if k in G['paises'] for z in [d.get(c, (0, None))] if z[1]}
    # ---- descargas y datos del gráfico del capítulo «Inteligencia artificial»
    def csv_(n, cab, filas):
        with open(os.path.join(res, n), 'w', encoding='utf-8', newline='') as f: w = csv.writer(f); w.writerow(cab); w.writerows(filas)
    csv_('rutas_estrechos_mensual.csv', ['mes', 'estrecho', 'latitud', 'longitud', 'barcos_por_dia', 'petroleros_por_dia', 'otros_de_carga_por_dia', 'toneladas_por_dia'],
         [[x['month'], NOMBRES[int(x['chokepoint_id'])], *cg[x['chokepoint_id']], x['ships_per_day'], x['tankers_per_day'], x['cargo_ships_per_day'], x['tonnes_per_day']] for cg in [{e['chokepoint_id']: (e['lat'], e['lon']) for e in lee('rutas', 'estrechos.csv')}] for x in m])
    csv_('robots_paises.csv', ['pais', 'anio', 'robots_en_uso', 'robots_por_10000_proletarios_productivos'], [[k, 2024, n, B['dens'].get(k, '')] for k, n in B['uso'].items()] + [['MUNDO', 2024, B['mundo']['2024'], B['dens_mundo']], ['MUNDO', 2025, B['mundo']['2025'], '']])
    ia = lee('ia_competencia.csv'); csv_('ia_competencia.csv', list(ia[0]) + ['inversion_mill_h'], [list(x.values()) + [round(float(x['inversion_musd']) / mu) if x['inversion_musd'] else ''] for x in ia])
    csv_('emisiones_co2_paises.csv', ['pais', 'anio', 'emisiones_mt', 'emisiones_consumo_mt'], [[k, y, round(a, 3), '' if c0 is None else round(c0 / 1e6, 3)] for k in sorted(A) for y, (a, c0) in sorted(A[k].items()) if a or c0])
    with open(os.path.join(dat, 'ia_competencia.json'), 'w', encoding='utf-8') as f: json.dump(dict(mu=mu, empresas=[{k: e[k] for k in ('n', 'p', 'papel', 'inv', 'est', 'ing', 'val')} for e in I]), f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    O = dict(rutas=R, robots=B, ia=dict(mu=mu, empresas=I), ambiente=E)
    with open(os.path.join(dat, 'globo_capas.json'), 'w', encoding='utf-8') as f: json.dump(O, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    print('Capas nuevas del globo:', len(R['estrechos']), 'estrechos,', R['n'], 'meses hasta', meses[-1], '| robots por 10.000:', B['dens'], B['dens_mundo'], '| CO2', E['mundo'][-1], len(E['paises']))
    return O


if __name__ == '__main__': construir()
