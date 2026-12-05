"""Pestaña Globo: representación planetaria de los datos del sitio (site/data/globo.json).

Reúne, por economía y por año, lo que ya calculan otros módulos, sin cálculos nuevos de valor:
  - proletariado productivo, masa de plustrabajo bruta y neta, tasa de plusvalor en horas, horas trabajadas
    (resultados/mundo_horas_paises.csv, variante central «educación y salud públicas fuera», 181 economías, 2000–2025);
  - población (PWT 11.0; 2024–2025 prolongadas con el crecimiento medio de 2018–2023) para las cifras por habitante;
  - transferencia de valor en la formación de los precios de producción (ICIO de la OCDE; resultados de
    transformacion_icio_paises.csv) y horas incorporadas en el comercio (intercambio_horas_paises.csv);
  - líneas de la rama criminal con sus países productores (criminal_escenarios.csv y los países declarados en
    criminal.py, narco.py).

Ubicación dentro de cada país. Las estadísticas dan el número de asalariados productivos por país, no su lugar de
trabajo. Para situarlos sobre la esfera, el globo reparte el total de cada país entre sus ciudades de más de 15 mil
habitantes en proporción a su población (GeoNames, CC BY 4.0; caché en datos_cache/geonames_ciudades.csv). Es una
aproximación declarada en la página: concentra en las ciudades a los asalariados agrícolas, que viven en el campo.

Flujos. Las tablas dan, para cada economía, un saldo neto (horas cedidas menos horas recibidas), no flujos bilaterales.
Los arcos se dibujan con un reparto de fondo común: el saldo de cada economía que cede se distribuye entre las que
reciben en proporción a lo que cada una recibe. Es coherente con la idea de que el valor se redistribuye a través del
mercado mundial en su conjunto, no en el comercio entre dos países; la página lo declara.
"""
import gettext
import json
import os

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CENTRAL = 'educación y salud públicas fuera'
CACHE_CIUDADES = os.path.join(RAIZ, 'datos_cache', 'geonames_ciudades.csv')
MAX_CIUDADES = 120   # por país, en el JSON (las mayores; los pesos se renormalizan entre ellas)

# Países productores de las líneas que no los declaran en criminal_parametros.csv (véanse narco.py y criminal.py)
PRODUCTORES_EXTRA = {'narco': ('COL', 'PER', 'BOL', 'MEX'),
                     'oro': ('PER', 'COL', 'BRA', 'ECU', 'VEN', 'BOL'),
                     'oro_africa': ('GHA', 'MLI', 'BFA', 'SDN', 'TZA', 'COD', 'ZWE', 'NER', 'CIV')}

# Nombres cortos donde la norma ISO es poco legible
NOMBRES = {
    'BOL': ('Bolivia', 'Bolivia'), 'COD': ('R. D. del Congo', 'DR Congo'), 'COG': ('Congo', 'Congo'),
    'KOR': ('Corea del Sur', 'South Korea'), 'PRK': ('Corea del Norte', 'North Korea'), 'IRN': ('Irán', 'Iran'),
    'RUS': ('Rusia', 'Russia'), 'TZA': ('Tanzania', 'Tanzania'), 'VEN': ('Venezuela', 'Venezuela'),
    'SYR': ('Siria', 'Syria'), 'LAO': ('Laos', 'Laos'), 'MDA': ('Moldavia', 'Moldova'), 'VNM': ('Vietnam', 'Vietnam'),
    'TWN': ('Taiwán', 'Taiwan'), 'CZE': ('Chequia', 'Czechia'), 'MKD': ('Macedonia del Norte', 'North Macedonia'),
    'PSE': ('Palestina', 'Palestine'), 'CIV': ('Costa de Marfil', "Côte d'Ivoire"), 'CPV': ('Cabo Verde', 'Cabo Verde'),
    'SWZ': ('Esuatini', 'Eswatini'), 'TUR': ('Turquía', 'Türkiye'), 'BRN': ('Brunéi', 'Brunei'), 'FSM': ('Micronesia', 'Micronesia'),
    'GBR': ('Reino Unido', 'United Kingdom'), 'USA': ('Estados Unidos', 'United States'), 'HKG': ('Hong Kong', 'Hong Kong'),
    'MAC': ('Macao', 'Macao'), 'CAF': ('Rep. Centroafricana', 'Central African Rep.'), 'DOM': ('Rep. Dominicana', 'Dominican Rep.'),
    'BIH': ('Bosnia y Herzegovina', 'Bosnia and Herzegovina'), 'ARE': ('Emiratos Árabes Unidos', 'United Arab Emirates'),
    'NLD': ('Países Bajos', 'Netherlands'), 'KGZ': ('Kirguistán', 'Kyrgyzstan'), 'STP': ('Santo Tomé y Príncipe', 'São Tomé and Príncipe'),
}


def _nombres():
    import pycountry
    try:
        es = gettext.translation('iso3166-1', pycountry.LOCALES_DIR, languages=['es']).gettext
    except Exception:  # noqa: BLE001
        es = lambda s: s  # noqa: E731

    def f(iso):
        if iso in NOMBRES: return NOMBRES[iso]
        p = pycountry.countries.get(alpha_3=iso)
        if p is None: return (iso, iso)
        return (es(p.name), getattr(p, 'common_name', p.name))
    return f


def _numericos():
    """Código numérico ISO 3166-1 (el que usan los polígonos de world-atlas) → alfa-3."""
    import pycountry
    return {c.numeric: c.alpha_3 for c in pycountry.countries}


def ciudades():
    """Ciudades de más de 15 mil habitantes por país (GeoNames). Se lee de la caché; si no existe, se crea con el
    paquete geonamescache (pip install geonamescache), que no hace falta en la corrida normal."""
    if not os.path.exists(CACHE_CIUDADES):
        import geonamescache
        import pycountry
        a2 = {c.alpha_2: c.alpha_3 for c in pycountry.countries}
        g = geonamescache.GeonamesCache(min_city_population=15000).get_cities()
        C = pd.DataFrame([dict(pais=a2.get(c['countrycode']), ciudad=c['name'], lat=round(c['latitude'], 3),
                               lon=round(c['longitude'], 3), poblacion=int(c['population'])) for c in g.values()])
        C = C.dropna(subset=['pais']).sort_values(['pais', 'poblacion'], ascending=[True, False])
        C = C.groupby('pais').head(250)
        C.to_csv(CACHE_CIUDADES, index=False)
    return pd.read_csv(CACHE_CIUDADES)


def _poblacion(anios):
    """Población (millones) por país y año: PWT 11.0 hasta 2023; después, crecimiento medio anual de 2018–2023."""
    p = pd.read_stata(os.path.join(RAIZ, 'datos_cache', 'pwt110.dta'), columns=['countrycode', 'year', 'pop'])
    P = p.pivot(index='year', columns='countrycode', values='pop')
    ult = int(P.index.max())
    g = (P.loc[ult] / P.loc[ult - 5]) ** (1 / 5)
    for y in range(ult + 1, max(anios) + 1):
        P.loc[y] = P.loc[y - 1] * g
    return P.reindex(anios)


def _centro(C):
    """Centro de población de un país (media de las ciudades ponderada por población, en la esfera)."""
    la, lo, w = np.radians(C.lat.values), np.radians(C.lon.values), C.poblacion.values.astype(float)
    x, y, z = (w * np.cos(la) * np.cos(lo)).sum(), (w * np.cos(la) * np.sin(lo)).sum(), (w * np.sin(la)).sum()
    return [round(float(np.degrees(np.arctan2(z, np.hypot(x, y)))), 2), round(float(np.degrees(np.arctan2(y, x))), 2)]


def _r(x, n=3):
    return None if x is None or not np.isfinite(x) else round(float(x), n)


def construir(dir_res=None, dir_site=None):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    D = pd.read_csv(os.path.join(dir_res, 'mundo_horas_paises.csv'), low_memory=False)
    D = D[D.variante == CENTRAL].copy()
    anios = list(range(int(D.anio.min()), int(D.anio.max()) + 1))
    nombre = _nombres()
    POB = _poblacion(anios)
    CI = ciudades()

    paises, puntos = {}, []
    for iso, g in D.groupby('pais'):
        g = g.set_index('anio').reindex(anios)
        ult = g.dropna(subset=['obreros_mill']).iloc[-1]
        es, en = nombre(iso)
        c = CI[CI.pais == iso].head(MAX_CIUDADES)
        pob = POB[iso] if iso in POB.columns else pd.Series(np.nan, index=anios)
        panel = ult.get('panel')
        paises[iso] = dict(
            es=es, en=en, region=(ult.get('region_mapa') if isinstance(ult.get('region_mapa'), str) else None),
            medicion=('agregada' if panel == 'agregado' else 'ampliada' if panel == 'ampliado' else 'ramas'),
            fuente_e=str(ult.get('fuente_e', '')), centro=_centro(c) if len(c) else None,
            obreros=[_r(v) for v in g.obreros_mill], plus=[_r(v / 1e3, 4) for v in g.plustrabajo_mill_h],
            plus_neto=[_r(v / 1e3, 4) for v in g.plustrabajo_neto_mill_h], necesario=[_r(v / 1e3, 4) for v in g.necesario_mill_h],
            e=[_r(v) for v in g.e], e_neta=[_r(v) for v in g.e_neta], horas=[_r(v / 1e3, 4) for v in g.horas_mill],
            pob=[_r(v) for v in pob.values])
        if len(c):
            w = c.poblacion / c.poblacion.sum()
            for (_, fila), wi in zip(c.iterrows(), w):
                puntos.append([float(fila.lat), float(fila.lon), iso, round(float(wi), 5)])

    # totales mundiales (comprobación contra las cifras del sitio)
    tot = D.groupby('anio').agg(obreros=('obreros_mill', 'sum'), plus=('plustrabajo_mill_h', 'sum'),
                                plus_neto=('plustrabajo_neto_mill_h', 'sum'), horas=('horas_mill', 'sum')).reindex(anios)
    pob_mundo = POB.sum(axis=1)

    # transferencias de valor: ICIO (precios de producción) y comercio (horas incorporadas)
    flujos = {}
    fn = os.path.join(dir_res, 'transformacion_icio_paises.csv')
    if os.path.exists(fn):
        T = pd.read_csv(fn)
        T = T[~T.pais.str.contains('_')]
        flujos['icio'] = dict(anios=sorted(int(a) for a in T.anio.unique()), paises={
            iso: {str(int(r.anio)): [_r(r.transferencia_mill_h / 1e3, 3), _r(r.transferencia_pct_horas, 2)] for r in g.itertuples()}
            for iso, g in T.groupby('pais')})
    fn = os.path.join(dir_res, 'intercambio_horas_paises.csv')
    if os.path.exists(fn):
        I = pd.read_csv(fn)
        flujos['comercio'] = dict(anios=sorted(int(a) for a in I.anio.unique()), paises={
            iso: {str(int(r.anio)): [_r(r.transferencia_horas / 1e9, 3), _r(r.transferencia_pct_horas, 2)] for r in g.itertuples()}
            for iso, g in I.groupby('iso3')})

    # rama criminal
    crim = []
    fe, fp = os.path.join(dir_res, 'criminal_escenarios.csv'), os.path.join(dir_res, 'criminal_parametros.csv')
    if os.path.exists(fe):
        E = pd.read_csv(fe)
        Pp = pd.read_csv(fp) if os.path.exists(fp) else pd.DataFrame(columns=['linea', 'paises'])
        prod = {r.linea: str(r.paises).split() for r in Pp.itertuples() if isinstance(r.paises, str)}
        prod.update({k: list(v) for k, v in PRODUCTORES_EXTRA.items()})
        for linea, g in E[E.grupo != 'total'].groupby('linea', sort=False):
            b, a = g[g.escenario == 'bajo'].iloc[0], g[g.escenario == 'alto'].iloc[0]
            crim.append(dict(linea=linea, grupo=b.grupo, es=b.nombre, en=b.nombre_en, paises=prod.get(linea, []),
                             plus=[_r(b.plustrabajo_mill_h / 1e3, 3), _r(a.plustrabajo_mill_h / 1e3, 3)],
                             pct=[_r(b.pct_masa_mundial, 3), _r(a.pct_masa_mundial, 3)],
                             renta=[_r(b.renta_mill_h / 1e3, 3), _r(a.renta_mill_h / 1e3, 3)],
                             trabajadores=[_r(b.trabajadores / 1e6, 2), _r(a.trabajadores / 1e6, 2)] if pd.notna(b.trabajadores) else None,
                             anio=int(b.anio_datos) if pd.notna(b.anio_datos) else None))
        T0 = E[E.grupo == 'total']
        crim_tot = {r.linea + '_' + r.escenario: [_r(r.plustrabajo_mill_h / 1e3, 2), _r(r.pct_masa_mundial, 2)] for r in T0.itertuples()}
    else:
        crim_tot = {}

    out = dict(anios=anios, variante=CENTRAL, n_paises=len(paises), paises=paises, puntos=puntos,
               numericos=_numericos(),
               mundo=dict(obreros=[_r(v, 1) for v in tot.obreros], plus=[_r(v / 1e3, 1) for v in tot.plus],
                          plus_neto=[_r(v / 1e3, 1) for v in tot.plus_neto], horas=[_r(v / 1e3, 1) for v in tot.horas],
                          pob=[_r(v, 1) for v in pob_mundo.values]),
               flujos=flujos, criminal=crim, criminal_totales=crim_tot)
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'globo.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    return out


if __name__ == '__main__':
    o = construir()
    m = o['mundo']
    print(f"Globo: {o['n_paises']} economías, {len(o['puntos'])} ciudades; obreros {m['obreros'][0]} → {m['obreros'][-1]} M; "
          f"masa bruta {m['plus'][0]} → {m['plus'][-1]} mil M h; neta {m['plus_neto'][0]} → {m['plus_neto'][-1]}")
