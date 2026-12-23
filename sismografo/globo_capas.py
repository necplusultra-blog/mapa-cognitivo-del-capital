"""Capas nuevas del globo que se cargan sólo al abrirlas: rutas marítimas, robots, competencia por la IA y metabolismo con la
naturaleza. Reúne archivos de datos_cache/ (rutas, robots, ambiente, ia_competencia.csv) en site/data/globo_capas.json.

  rutas     barcos por día en 28 estrechos (FMI PortWatch), por mes desde 2019: OBSERVADO. Las rutas las calcula
            herramientas/rutas/modelo.py (site/data/globo_rutas.bin y site/globo/mar*.webp).
  robots    robots industriales en uso (IFR) en los diez países con cifra pública, y robots por 10.000 proletarios
            productivos (cálculo del proyecto: IFR / estimación central).
  ia        inversión trimestral de las grandes corporaciones de la nube de EE.UU. y China, e ingresos y valor de los laboratorios.
  olas      año en que cada técnica, del ferrocarril a la IA generativa, llega a cada país (herramientas/olas.py).
  ambiente  emisiones de CO2 de combustibles fósiles e industria por país desde 1850 (Global Carbon Budget, vía Our World in Data);
            rupturas y derrames de relaves desde 1960 (WISE Uranium Project: 10 o más muertos, o 1 millón de m3 o de toneladas) y
            camino del lodo de Mariana hasta el mar; bosque perdido por cambio permanente del uso del suelo, 2001–2024 (Global
            Forest Watch, vía Our World in Data); extracción de agua dulce sobre la disponible (FAO, ODS 6.4.2).
"""
import csv, gzip, json, math, os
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
    # ---- relaves: fecha en años con decimales, lugar, volumen en millones de m3 (o de toneladas), muertos y desaparecidos
    rv = lee('ambiente', 'relaves_wise.csv'); dec = lambda f: round(int(f[:4]) + (int(f[5:7]) - 1) / 12 + (int(f[8:]) - 1) / 365, 3)
    E['relaves'] = [[dec(x['fecha']), x['lugar'], x['pais'], float(x['lat']), float(x['lon']), num(x['volumen_millones']), int(x['muertos_y_desaparecidos'] or 0), x['empresa'], x['tipo']] for x in rv]
    rio = lee('ambiente', 'rio_doce.csv'); tot = float(rio[-1]['km_trazado']); E['rio'] = [[float(x['lon']), float(x['lat']), round(float(x['km_trazado']) / tot, 4)] for x in rio]
    # ---- bosques: pérdida acumulada, en millones de hectáreas, por agricultura permanente, minería y energía, y urbanización
    F = defaultdict(dict); fr = lee('ambiente', 'bosques_gfw.csv.gz'); CAU = ('agricultura_ha', 'mineria_energia_ha', 'urbanizacion_ha')
    for x in fr: F[x['pais']][int(x['anio'])] = [int(x[c]) / 1e6 for c in CAU]
    yb = range(2001, max(F['MUNDO']) + 1); ac = lambda k: [round(sum(sum(F[k].get(z, (0,))) for z in yb if z <= y), 3) for y in yb]
    cm = lee('ambiente', 'bosques_comercio.csv.gz'); yc = max(int(x['anio']) for x in cm); sal = defaultdict(float)
    for x in cm:
        if int(x['anio']) > yc - 10 and x['pais'] in G['paises']: sal[x['pais']] += float(x['deforestacion_neta_comercio_ha']) / 1e6
    E['bosque'] = dict(ini=2001, mundo=ac('MUNDO'), causas=[round(sum(F['MUNDO'][y][i] for y in yb), 1) for i in range(3)], paises={k: v for k in F if k in G['paises'] for v in [ac(k)] if v[-1] >= .001}, saldo={k: round(v, 3) for k, v in sal.items() if abs(v) >= .001}, saldo_anios=[yc - 9, yc])
    # ---- agua: último año con dato
    W = defaultdict(dict)
    for x in lee('ambiente', 'agua_fao.csv'): W[x['pais']][int(x['anio'])] = float(x['estres_hidrico_pct'])
    ya = max(W['MUNDO']); E['agua'] = dict(anio=ya, mundo=W['MUNDO'][ya], paises={k: round(d[ya], 1) for k, d in W.items() if k in G['paises'] and ya in d})
    cu = lee('ambiente', 'agua_cuencas.csv'); E['agua']['cuencas'] = {x['pais']: [round(float(x['extremo_km2']) / float(x['area_km2']) * 100, 1), round(float(x['desierto_km2']) / float(x['area_km2']) * 100, 1), round(float(x['area_km2']))] for x in cu if x['pais'] in G['paises'] and float(x['area_km2'])}
    # ---- descargas y datos del gráfico del capítulo «Inteligencia artificial»
    def csv_(n, cab, filas):
        with open(os.path.join(res, n), 'w', encoding='utf-8', newline='') as f: w = csv.writer(f); w.writerow(cab); w.writerows(filas)
    csv_('rutas_estrechos_mensual.csv', ['mes', 'estrecho', 'latitud', 'longitud', 'barcos_por_dia', 'petroleros_por_dia', 'otros_de_carga_por_dia', 'toneladas_por_dia'],
         [[x['month'], NOMBRES[int(x['chokepoint_id'])], *cg[x['chokepoint_id']], x['ships_per_day'], x['tankers_per_day'], x['cargo_ships_per_day'], x['tonnes_per_day']] for cg in [{e['chokepoint_id']: (e['lat'], e['lon']) for e in lee('rutas', 'estrechos.csv')}] for x in m])
    csv_('robots_paises.csv', ['pais', 'anio', 'robots_en_uso', 'robots_por_10000_proletarios_productivos'], [[k, 2024, n, B['dens'].get(k, '')] for k, n in B['uso'].items()] + [['MUNDO', 2024, B['mundo']['2024'], B['dens_mundo']], ['MUNDO', 2025, B['mundo']['2025'], '']])
    ia = lee('ia_competencia.csv'); csv_('ia_competencia.csv', list(ia[0]) + ['inversion_mill_h'], [list(x.values()) + [round(float(x['inversion_musd']) / mu) if x['inversion_musd'] else ''] for x in ia])
    csv_('emisiones_co2_paises.csv', ['pais', 'anio', 'emisiones_mt', 'emisiones_consumo_mt'], [[k, y, round(a, 3), '' if c0 is None else round(c0 / 1e6, 3)] for k in sorted(A) for y, (a, c0) in sorted(A[k].items()) if a or c0])
    csv_('relaves_rupturas.csv', list(rv[0]), [list(x.values()) for x in rv])
    csv_('bosques_perdidos_paises.csv', list(fr[0]), [list(x.values()) for x in fr])
    csv_('agua_estres_paises.csv', ['pais', 'anio', 'extraccion_sobre_agua_disponible_pct'], [[k, y, v] for k in sorted(W) for y, v in sorted(W[k].items())])
    csv_('agua_cuencas_paises.csv', list(cu[0]), [list(x.values()) for x in cu])
    with open(os.path.join(dat, 'ia_competencia.json'), 'w', encoding='utf-8') as f: json.dump(dict(mu=mu, empresas=[{k: e[k] for k in ('n', 'p', 'papel', 'inv', 'est', 'ing', 'val')} for e in I]), f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    # ---- olas técnicas: año en que cada técnica llega a cada país y parte de la población mundial (la de 2000) que vive en los países alcanzados
    ot = lee('olas_tecnicas.csv'); po = {x['pais']: float(x['poblacion_2000']) for x in lee('olas_poblacion.csv')}; pt = sum(po.values()); orden = ['ferrocarril', 'telefono', 'automovil', 'television', 'movil', 'internet', 'ia']; Q = dict(orden=orden, mapa=[0, 1, 2, 5, 6], tec=[], paises={}, curva={}, pob={k: round(x / 1e6, 1) for k, x in po.items() if x >= 5e5 and k in G['paises']})
    for i, k in enumerate(orden):
        l = sorted((int(x['anio']), x['pais']) for x in ot if x['tecnica'] == k); ac, cur = 0, {}
        for a, q in l: ac += po.get(q, 0) / pt; cur[a] = round(ac * 100, 1); Q['paises'].setdefault(q, [0] * len(orden))[i] = a
        ini = 2022 if k == 'ia' else l[0][0]; Q['curva'][k] = sorted(cur.items()); Q['tec'].append([ini, next(a for a in sorted(cur) if cur[a] >= 50), len(l)])
    v = defaultdict(list)
    for x in lee('olas_potencia.csv'): v[x['serie']].append((int(x['anio']), float(x['valor'])))
    Q['duplica'] = {k: round((w[-1][0] - w[0][0]) / math.log2(w[-1][1] / w[0][1]), 1) for k, w in v.items()}
    for x in ot:
        if x['serie_empieza_despues'] == '1': Q.setdefault('tope', {}).setdefault(x['pais'], []).append(orden.index(x['tecnica']))
    csv_('olas_tecnicas.csv', list(ot[0]), [list(x.values()) for x in ot])
    O = dict(rutas=R, robots=B, ia=dict(mu=mu, empresas=I), ambiente=E, olas=Q)
    with open(os.path.join(dat, 'globo_capas.json'), 'w', encoding='utf-8') as f: json.dump(O, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    print('Capas nuevas del globo:', len(R['estrechos']), 'estrechos,', R['n'], 'meses hasta', meses[-1], '| robots por 10.000:', B['dens'], B['dens_mundo'], '| CO2', E['mundo'][-1], len(E['paises']),
          '| relaves', len(E['relaves']), 'muertos', sum(x[6] for x in E['relaves']), '| bosque', E['bosque']['mundo'][-1], E['bosque']['causas'], '| agua >100 %:', sum(v > 100 for v in E['agua']['paises'].values()), 'en', ya)
    return O


if __name__ == '__main__': construir()
