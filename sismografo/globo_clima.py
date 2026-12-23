"""Escena «Clima» del globo: calentamiento desde 1850, El Niño de 2026, hielo, petróleo e instalaciones que emiten CO2.

Las tablas de datos_cache/clima/ y las imágenes site/globo/clima_*.webp las prepara herramientas/clima/datos.py (allí están las
fuentes). Este módulo las reúne en site/data/globo_clima.json y globo_clima.bin, y escribe las descargas.
"""
import array, csv, gzip, json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CACHE = os.path.join(RAIZ, 'datos_cache', 'clima')
CLASES = ['carbon', 'gas', 'petroleo', 'acero', 'cemento', 'biomasa', 'residuos']
# personas en riesgo de hambre aguda que la FAO y el PMA vinculan con El Niño (informe del 26 de noviembre de 2026), en millones
HAMBRE = [['GTM', 3.2], ['ZWE', 3.0], ['MWI', 2.6], ['MOZ', 1.8]]
# temporadas de El Niño muy intensas: primer año y meses que abarca
TEMPORADAS = [[1982, '1982-07', '1983-06'], [1991, '1991-07', '1992-06'], [1997, '1997-07', '1998-06'], [2015, '2015-07', '2016-06'], [2023, '2023-07', '2024-06'], [2026, '2026-07', '2027-06']]


def lee(n):
    p = os.path.join(CACHE, n); f = gzip.open(p, 'rt', encoding='utf-8') if n.endswith('.gz') else open(p, encoding='utf-8')
    with f: return list(csv.DictReader(f))


num = lambda x: float(x) if x not in ('', None) else None


# Estos tres bloques los usa también la actualización diaria (herramientas/clima/diario.py), que los escribe en la rama «datos-diarios».
def aire_(T, ppm):
    v = [round(float(x['anomalia_1850_1900']), 2) for x in T]
    return dict(ini=int(T[0]['anio']), v=v, meses=int(T[-1]['meses']), cols=16, w=144, h=72, lo=-4, hi=6, ppm=[ppm['fecha'], round(float(ppm['desestacionalizado']), 1)],
                decadas=[[d, round(sum(v[i] for i in ii) / len(ii), 2)] for d in range(1850, 2100, 10) for ii in [[y - 1850 for y in range(d, d + 10) if y - 1850 < len(v)]] if ii])


def mar_(N, hasta=None):
    """Semanas desde enero de 2026; hay una imagen cada dos. «hasta»: última semana con imagen."""
    s = [x for x in N if x['semana'] >= '2026-01-14' and (not hasta or x['semana'] <= hasta)]; n34 = [num(x['nino34_anomalia']) for x in s]; i = max(j for j, v in enumerate(n34) if v == max(n34))
    return dict(cols=5, w=720, h=360, lo=-6, hi=8, capas=(len(s) - 1) // 2 + 1, semanas=[x['semana'] for x in s], n34=n34, rel=[num(x['nino34_relativa']) for x in s], n12=[num(x['nino12_anomalia']) for x in s],
                temporadas=[[a, max(num(x['nino34_anomalia']) for x in q), max(num(x['nino34_relativa']) or 0 for x in q)] for a, d, f in TEMPORADAS for q in [[x for x in N if d <= x['semana'][:7] <= f]]],
                maximo=max(num(x['nino34_anomalia']) for x in N if x['semana'] < '2026'), pico=[s[i]['semana'], n34[i], num(s[i]['nino34_relativa'])])


def dia_(H): return dict(mar=H[0]['mar'], media=float(H[0]['media']), anomalia=float(H[0]['anomalia']), hielo=H[0]['hielo'])


def hoy_(H): return {k: v if k == 'fecha' else float(v) for k, v in H[0].items()}


def construir(dir_site=None, dir_res=None):
    res = dir_res or os.path.join(RAIZ, 'resultados'); dat = os.path.join(dir_site or os.path.join(RAIZ, 'site'), 'data')
    # ---- temperatura y El Niño, por semanas
    uk = lee('co2_1750_1850.csv'); aire = dict(aire_(lee('temperatura_anual.csv'), lee('co2_ppm_mensual.csv')[-1]),
                                               uk=[round(sum(float(x['reino_unido_mt']) for x in uk if int(x['anio']) <= y) / sum(float(x['mundo_mt']) for x in uk if int(x['anio']) <= y) * 100) for y in (1800, 1850)])
    cu = os.path.join(CACHE, 'nino_ultima_imagen.txt'); mar = dict(mar_(lee('nino_semanal.csv'), open(cu).read().strip() if os.path.exists(cu) else None), hambre=HAMBRE)
    # ---- hielo
    H = lee('hielo_marino.csv'); G = lee('glaciares_regiones.csv'); art = [num(x['artico_septiembre_extension']) for x in H]; ac, s = [], 0
    for y in range(1979, 2026): s -= sum(float(x['gt']) for x in G if int(x['anio']) == y); ac.append(round(s))
    reg = {}
    for x in G:
        if int(x['anio']) >= 1979: reg[x['region']] = reg.get(x['region'], 0) - float(x['gt'])
    hielo = dict(ini=1979, cols=6, w=640, h=320, capas=len(H) + 1, art=art, ant=[num(x['antartida_febrero_extension']) for x in H], ref=round(sum(art[:12]) / 12, 2), hoy=hoy_(lee('hielo_hoy.csv')), glaciares=ac, regiones=[[k, round(a)] for k, a in sorted(reg.items(), key=lambda z: -z[1])])
    # ---- petróleo
    P = {}; A = lee('petroleo_paises.csv')
    for x in A: P.setdefault(x['pais'], {})[int(x['anio'])] = float(x['millones_toneladas'])
    M = {int(x['anio']): float(x['millones_toneladas']) for x in lee('petroleo_mundo.csv')}; y1 = max(M); an = lee('antorchas.csv.gz'); qp = {}
    for x in an: qp[x['pais']] = qp.get(x['pais'], 0) + float(x['bcm_2025'])
    pet = dict(ini=1900, mundo=[round(M[y]) for y in range(1900, y1 + 1)], paises={k: [round(d.get(y, 0), 1) for y in range(1900, y1 + 1)] for k, d in P.items()}, quema=[[k, round(b, 1)] for k, b in sorted(qp.items(), key=lambda z: -z[1])[:10] if k], bcm=[[int(x['anio']), float(x['bcm'])] for x in lee('antorchas_mundo.csv')])
    # ---- instalaciones
    pl = lee('plantas.csv.gz'); rs = lee('plantas_resumen.csv')
    with gzip.open(os.path.join(RAIZ, 'datos_cache', 'ambiente', 'co2_owid_gcp.csv.gz'), 'rt', encoding='utf-8') as f: c21 = sum(float(x['emisiones_t']) for x in csv.DictReader(f) if x['pais'] == 'MUNDO' and x['anio'] == '2021') / 1e6
    tot = sum(float(x['mt']) for x in rs); fos = tot - sum(float(x['mt']) for x in rs if x['clase'] == 'biomasa')
    pla = dict(clases=CLASES, resumen=sorted([[CLASES.index(x['clase']), int(x['instalaciones']), float(x['mt'])] for x in rs], key=lambda z: -z[2]), n=sum(int(x['instalaciones']) for x in rs if x['clase'] != 'biomasa'), gt=round(tot / 1000, 1), parte=round(fos / c21 * 100) if c21 else None, mil=round(sum(float(x['mt']) for x in pl[:1000]) / tot * 100),
               mayores=[[x['pais'], x['nombre'], CLASES.index(x['clase']), round(float(x['mt']), 1)] for x in pl[:12]])
    # ---- puntos: enteros de 16 bits; las coordenadas van multiplicadas por 180
    g = lee('glaciares_puntos.csv.gz'); po = lee('petroleo_puntos.csv.gz'); ids = sorted({x['pais'] for x in po}); b = array.array('h'); c = lambda x: [round(float(x['lon']) * 180), round(float(x['lat']) * 180)]
    for x in g: b.extend([*c(x), int(x['anio'])])
    for x in po: b.extend([*c(x), ids.index(x['pais'])])
    for x in an: b.extend([*c(x), round((float(x['bcm_2025']) ** .5) * 10000)])
    for x in pl: b.extend([*c(x), CLASES.index(x['clase']) * 5000 + round((float(x['mt']) ** .5) * 600)])
    with open(os.path.join(dat, 'globo_clima.bin'), 'wb') as f: b.tofile(f)
    dia = os.path.join(CACHE, 'al_dia.txt'); O = dict(dia=open(dia).read().strip() if os.path.exists(dia) else mar['semanas'][-1], hoy=dia_(lee('hoy.csv')), aire=aire, mar=mar, hielo=hielo, petroleo=pet, plantas=pla, ids=ids, n=[len(g), len(po), len(an), len(pl)])
    with open(os.path.join(dat, 'globo_clima.json'), 'w', encoding='utf-8') as f: json.dump(O, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    # ---- descargas
    def copia(de, a):
        F = lee(de)
        with open(os.path.join(res, a), 'w', encoding='utf-8', newline='') as f: w = csv.DictWriter(f, F[0].keys()); w.writeheader(); w.writerows(F)
    for de, a in (('temperatura_anual.csv', 'clima_temperatura_anual.csv'), ('nino_semanal.csv', 'clima_nino_semanal.csv'), ('hielo_marino.csv', 'clima_hielo_marino.csv'), ('glaciares_regiones.csv', 'clima_glaciares_regiones.csv'), ('petroleo_paises.csv', 'clima_petroleo_paises.csv'), ('antorchas.csv.gz', 'clima_quema_gas.csv'), ('plantas.csv.gz', 'clima_instalaciones_co2.csv')): copia(de, a)
    print('Clima:', aire['v'][-3:], aire['uk'], aire['ppm'], '| El Niño', mar['n34'][-1], mar['rel'][-1], mar['capas'], mar['temporadas'], '| Ártico', art[-1], hielo['ref'], '| glaciares', ac[-1], '| petróleo', y1, pet['mundo'][-1], '| instalaciones', pla['n'], pla['gt'], pla['parte'], pla['mil'], O['n'], len(b) * 2 // 1024, 'KiB')
    return O


if __name__ == '__main__': construir()
