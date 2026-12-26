"""Pestaña Globo: representación planetaria de los datos del sitio (site/data/globo.json).

Reúne, por economía y por año, lo que ya calculan otros módulos, sin cálculos nuevos de valor:
  - proletariado productivo, masa de plustrabajo bruta y neta, tasa de plusvalor en horas, horas trabajadas
    (resultados/mundo_horas_paises.csv, variante central «educación y salud públicas fuera», 177 economías, 2000–2025);
  - población (PWT 11.0; 2024–2025 prolongadas con el crecimiento medio de 2018–2023) para las cifras por habitante;
  - trabajo transferido en el comercio mundial, con el país de origen de cada insumo (ICIO de la OCDE; resultados de
    transformacion_icio_paises.csv) y horas incorporadas en el comercio (intercambio_horas_paises.csv);
  - líneas de la rama criminal con sus países productores (criminal_escenarios.csv y los países declarados en
    criminal.py, narco.py).

Ubicación dentro de cada país (decisión de Pablo del 5 dic. 2026: los asalariados del campo deben aparecer en el
campo). Las estadísticas dan el número de proletarios productivos por país, no su lugar de trabajo. El total de cada
país se divide en una parte agrícola y una no agrícola: en los países de WIOD, con la parte de la agricultura en los
asalariados de sus ramas productivas (la misma base de la estimación central; China sin asalariados agrícolas, como en
la central); en los demás, con la proporción de asalariados de la agricultura entre los asalariados de las ramas
mercantiles (OIT, encuestas de fuerza de trabajo; herramientas/ilo_agricultura.py). La parte
no agrícola se reparte entre las ciudades de más de 15 mil habitantes según su población; la agrícola, entre las
localidades de 1.000 a 15.000 habitantes (GeoNames, CC BY 4.0; cachés datos_cache/geonames_ciudades.csv y
geonames_localidades.csv). Las localidades son un indicador del poblamiento rural; mejor sería una malla de población
rural (GHS-POP), pendiente del archivo.

Flujos de valor bilaterales (ICIO). Para cada par de economías c, p: E[c→p] dólares de exportación (parte capitalista)
y H[c→p] horas que contienen (λ de herramientas/icio.py). Horas por dólar de cada sentido: h_cp = H/E. La transferencia
entre ambas, a igual valor de cambio, es T = V × (h_pc − h_cp), con V la media del comercio en los dos sentidos: si un
dólar de lo que p vende a c contiene más horas que un dólar de lo que c vende a p, c recibe tiempo de trabajo de p.
T es antisimétrica (T[c,p] = −T[p,c]). Se publican los mayores flujos de cada año.

Apropiación por las corporaciones de la IA. Ganancia operativa del último ejercicio de cada empresa (ia_empresas.csv),
repartida por región según la parte de los ingresos que declara en su 10-K (datos_cache/ia_geografia.csv) y, dentro de
cada región, según el PIB de los países. Supone márgenes iguales en todas las regiones (declarado).

Rutas de la cocaína y del oro: tramos documentados por UNODC, Swissaid, GI-TOC y otras fuentes, con su volumen cuando
la fuente lo da (toneladas) o cualitativo (alto, bajo). Son esquemáticos.

Producción minera: World Mining Data 2026 (mineria.py): parte mundial de cada mineral por país y mayores productores.

Guerra y armas: muertes en combate (UCDP), gasto militar y comercio de armas (SIPRI), vía Banco Mundial (guerra.py).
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
MAX_LOCALIDADES = 150   # localidades rurales de 1.000 a 15.000 habitantes por país (muestra fija de la caché)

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
    'NLD': ('Países Bajos', 'Netherlands'), 'KGZ': ('Kirguistán', 'Kyrgyzstan'), 'STP': ('Santo Tomé y Príncipe', 'São Tomé and Príncipe'), 'SUR': ('Surinam', 'Suriname'),
    'DZA': ('Argelia', 'Algeria'), 'SAU': ('Arabia Saudita', 'Saudi Arabia'), 'MMR': ('Myanmar', 'Myanmar'), 'NER': ('Níger', 'Niger'), 'TUN': ('Túnez', 'Tunisia'),
    'BFA': ('Burkina Faso', 'Burkina Faso'), 'COM': ('Comoras', 'Comoros'), 'MDV': ('Maldivas', 'Maldives'),
}


def _nombres():
    import pycountry
    try:
        es = gettext.translation('iso3166-1', pycountry.LOCALES_DIR, languages=['es']).gettext
    except Exception:  # noqa: BLE001
        es = lambda s: s  # noqa: E731

    # Nombres fijados por Pablo en Pages CMS (contenido/globo.yml y en/globo.yml, grupo «nombres_paises»):
    # p. ej., ISR = «Palestina ocupada por el Estado de Israel» (14 dic. 2026). Valen para todo el sitio.
    import os, yaml
    raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cms = {}
    for lengua, ruta in (('es', ('contenido', 'globo.yml')), ('en', ('contenido', 'en', 'globo.yml'))):
        try:
            with open(os.path.join(raiz, *ruta), encoding='utf-8') as fh:
                cms[lengua] = (yaml.safe_load(fh) or {}).get('nombres_paises') or {}
        except OSError:
            cms[lengua] = {}

    def f(iso):
        if cms['es'].get(iso) or cms['en'].get(iso):
            base = NOMBRES.get(iso) or (iso, iso)
            return (cms['es'].get(iso) or base[0], cms['en'].get(iso) or base[1])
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


# --------------------------------------------------------------------------- asalariados agrícolas
def _region_wb():
    g = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    g['region'] = g.region.astype(str).str.strip()
    return g[g.region != 'Aggregates'].set_index('iso3').region.to_dict()


def _agricola_wiod():
    """Parte de la agricultura (A01–A03) en los asalariados de las ramas productivas de WIOD (EMPE), 2000–2014: el mismo
    conjunto con que horas_mundo.py cuenta a los proletarios productivos de los 42 países. China: 0, porque la
    estimación central excluye a sus asalariados agrícolas (método «no agrícola»)."""
    from sismografo.horas_mundo import CIRCULACION, FUERA, PUBLICAS, AGRO
    fn = os.path.join(RAIZ, 'datos_cache', 'wiod_sea.xlsx')
    if not os.path.exists(fn): return pd.DataFrame()
    d = pd.read_excel(fn, sheet_name='DATA', engine='calamine')
    yc = [c for c in d.columns if str(c).isdigit()]
    E = d[d.variable == 'EMPE'].set_index(['country', 'code'])[yc]
    improd = set(CIRCULACION + FUERA + PUBLICAS)
    out = {}
    for c in E.index.get_level_values(0).unique():
        e = E.loc[c]; prod = [k for k in e.index if k not in improd]
        den = e.loc[prod].sum()
        out[c] = (e.loc[[k for k in AGRO if k in e.index]].sum() / den).where(den > 0)
    S = pd.DataFrame(out); S.index = [int(x) for x in S.index]
    S['CHN'] = 0.0
    return S


def agricola(paises, anios):
    """Parte agrícola de los proletarios productivos de cada país y año.
    1) Países de WIOD: la de WIOD (EMPE), 2000–2014; después se mantiene la de 2014.
    2) Los demás: la parte de la agricultura en los asalariados de las ramas mercantiles (agricultura, industria,
       construcción, minería y servicios públicos, servicios de mercado) de las encuestas de la OIT, interpolada entre
       encuestas; fuera de ellas, el valor más cercano; sin encuestas, la mediana de la región del Banco Mundial."""
    fn = os.path.join(RAIZ, 'datos_cache', 'ilo_asalariados_agricolas.csv')
    out = {}
    if not os.path.exists(fn): return {p: [0.0] * len(anios) for p in paises}, set()
    W = _agricola_wiod()
    A = pd.read_csv(fn)
    den = A[['agr', 'man', 'con', 'mel', 'mkt']].sum(axis=1, min_count=4)
    A['s'] = (A.agr / den).where(den > 0)
    A = A.dropna(subset=['s'])
    S = A.pivot_table(index='anio', columns='pais', values='s').reindex(range(min(anios) - 10, max(anios) + 1))
    S = S.interpolate(limit_area='inside').ffill().bfill().reindex(anios)
    reg = _region_wb()
    con_dato = set(S.columns)
    med = {}
    for r in set(reg.values()):
        cols = [c for c in S.columns if reg.get(c) == r]
        med[r] = S[cols].median(axis=1) if cols else S.median(axis=1)
    glob = S.median(axis=1)
    for p in paises:
        if p in W.columns and W[p].notna().any():
            v = W[p].reindex(range(min(anios), max(anios) + 1)).ffill().bfill().reindex(anios); con_dato.add(p)
        else:
            v = S[p] if p in S.columns else med.get(reg.get(p), glob)
        out[p] = [round(float(x), 4) for x in v.clip(0, 0.95).values]
    return out, con_dato


def localidades():
    return pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'geonames_localidades.csv'))


# --------------------------------------------------------------------------- flujos bilaterales ICIO
def flujos_bilaterales(validos, max_por_anio=260):
    fn = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_bilateral.csv.gz')
    if not os.path.exists(fn): return None
    B = pd.read_csv(fn)
    B = B[~B.de.str.contains('_') & ~B.a.str.contains('_')]
    out, totales = {}, {}
    for y, g in B.groupby('anio'):
        E = g.set_index(['de', 'a'])
        inv = E.rename_axis(['a', 'de']).reorder_levels(['de', 'a'])
        J = E.join(inv, rsuffix='_inv', how='inner').reset_index()
        J = J[J.de < J.a]                                                  # cada par una vez
        h1 = J.horas_mill / J.exportaciones_musd                          # horas por dólar de c → p
        h2 = J.horas_mill_inv / J.exportaciones_musd_inv                  # horas por dólar de p → c
        V = (J.exportaciones_musd + J.exportaciones_musd_inv) / 2
        T = V * (h2 - h1)                                                  # > 0: c (de) recibe de p (a)
        F = pd.DataFrame({'origen': np.where(T > 0, J.a, J.de), 'destino': np.where(T > 0, J.de, J.a), 'h': T.abs(),
                          'v': V})
        F = F[F.origen.isin(validos) & F.destino.isin(validos)].sort_values('h', ascending=False)
        tot = F.h.sum()
        totales[str(int(y))] = round(float(tot) / 1e3, 1)
        out[str(int(y))] = [[r.origen, r.destino, round(float(r.h) / 1e3, 3), round(float(r.v) / 1e3, 2)] for r in F.head(max_por_anio).itertuples()]
    return dict(anios=sorted(int(a) for a in out), flujos=out, total=totales)


# --------------------------------------------------------------------------- la mina planetaria
def flujos_mineros(validos, max_por_anio=240):
    fn = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_bilateral_mineria.csv.gz')
    if not os.path.exists(fn): return None
    B = pd.read_csv(fn)
    B = B[B.de.isin(validos) & B.a.isin(validos) & (B.grupo != 'servicios_mineros')]
    out, tot = {}, {}
    for y, g in B.groupby('anio'):
        g = g.sort_values('exportaciones_musd', ascending=False)
        tot[str(int(y))] = {k: round(float(v) / 1e3, 1) for k, v in g.groupby('grupo').exportaciones_musd.sum().items()}
        out[str(int(y))] = [[r.de, r.a, r.grupo, round(float(r.exportaciones_musd) / 1e3, 3), round(float(r.horas_mill), 1)]
                            for r in g.head(max_por_anio).itertuples()]
    return dict(anios=sorted(int(a) for a in out), flujos=out, total=tot)


def produccion_minera(paises):
    """World Mining Data: lo que se extrae en cada país (parte mundial de cada mineral) y los mayores productores de los
    minerales clave, del último año."""
    from sismografo.mineria import MINERALES, CLAVE
    fn = os.path.join(RAIZ, 'resultados', 'mineria_produccion_wmd.csv')
    if not os.path.exists(fn): return None
    W = pd.read_csv(fn)
    y = int(W.anio.max()); W = W[W.anio == y]
    nombres = {h: list(v[:3]) for h, v in MINERALES.items()}
    for iso, g in W.groupby('pais'):
        if iso not in paises: continue
        g = g[(g.cuota_mundial >= 2) | (g.lugar <= 3)].sort_values('cuota_mundial', ascending=False).head(6)
        paises[iso]['minerales'] = [[h, round(float(c), 1), int(l)] for h, c, l in zip(g.hoja, g.cuota_mundial, g.lugar)]
    clave = {}
    for h in CLAVE:
        g = W[W.hoja == h].sort_values('lugar').head(5)
        if len(g): clave[h] = [[p, round(float(c), 1)] for p, c in zip(g.pais, g.cuota_mundial)]
    return dict(anio=y, nombres=nombres, clave=clave, orden=CLAVE)


def mineria(paises, anios):
    fn = os.path.join(RAIZ, 'resultados', 'mineria_paises.csv')
    if not os.path.exists(fn): return
    M = pd.read_csv(fn)
    for iso, P in paises.items():
        g = M[M.iso3 == iso].set_index('anio').reindex(anios)
        def col(c, n=2, esc=1):
            return [_r(v / esc, n) if v is not None and np.isfinite(v) else None for v in (g[c] if c in g else [np.nan] * len(anios))]
        P['renta'] = col('renta_total_pct_pib'); P['renta_min'] = col('renta_minerales_pct_pib')
        P['horas_min'] = col('horas_mineria_mill', 1)


# --------------------------------------------------------------------------- apropiación por las corporaciones de la IA
SEDES = {'Microsoft': (47.674, -122.121, 'Redmond'), 'Alphabet': (37.422, -122.084, 'Mountain View'), 'Amazon': (47.622, -122.337, 'Seattle'),
         'Meta': (37.485, -122.148, 'Menlo Park'), 'Nvidia': (37.371, -121.964, 'Santa Clara'), 'Oracle': (30.243, -97.722, 'Austin'),
         'Broadcom': (37.413, -122.149, 'Palo Alto'), 'AMD': (37.383, -121.971, 'Santa Clara')}
# miembros geográficos que forman una partición de los ingresos de cada empresa (los agregados se descartan)
PARTICION = {'Broadcom': ['country:US', 'avgo:ChinaincludingHongKongMember', 'country:SG', 'country:TW', 'avgo:AllOtherGeographiesMemberMember'],
             'Meta': ['country:US', 'meta:USCanadaMember', 'srt:EuropeMember', 'srt:AsiaPacificMember', 'meta:RestOfWorldMember']}
REG = {'EAP': 'East Asia & Pacific', 'ECA': 'Europe & Central Asia', 'LAC': 'Latin America & Caribbean', 'SAS': 'South Asia',
       'MNA': 'Middle East, North Africa, Afghanistan & Pakistan', 'SSA': 'Sub-Saharan Africa', 'NAC': 'North America'}


def _miembro(m, reg):
    """Países de un miembro geográfico del XBRL; None = el resto del mundo (lo que la empresa no nombra)."""
    import pycountry
    if m.startswith('country:'):
        c = pycountry.countries.get(alpha_2=m.split(':')[1]); return [c.alpha_3] if c else []
    k = m.split(':')[1].lower()
    por = lambda *rs: [p for p, r in reg.items() if r in [REG[x] for x in rs]]  # noqa: E731
    if 'chinaincludinghongkong' in k: return ['CHN', 'HKG']
    if 'uscanada' in k: return ['CAN']                                     # Meta: EE.UU. y Canadá menos EE.UU.
    if 'emea' in k: return por('ECA', 'MNA', 'SSA')
    if 'asiapacific' in k: return por('EAP', 'SAS')
    if 'americasexcludingunitedstates' in k: return por('LAC') + ['CAN']
    if k == 'europemember': return por('ECA')
    if 'restofworld' in k and 'meta' in m: return por('LAC', 'MNA', 'SSA')
    return None


def apropiacion_ia(validos, mu_mundial):
    fg, fe = os.path.join(RAIZ, 'datos_cache', 'ia_geografia.csv'), os.path.join(RAIZ, 'resultados', 'ia_empresas.csv')
    if not (os.path.exists(fg) and os.path.exists(fe)): return None
    G = pd.read_csv(fg); E = pd.read_csv(fe)
    reg = _region_wb()
    pib = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_comercio.csv'))
    pib = pib[pib.serie == 'pib'].sort_values('anio').groupby('iso3').valor.last()
    flujos, empresas = [], []
    for emp, g in G.groupby('empresa'):
        e = E[E.empresa == emp].dropna(subset=['ganancia_operativa']).sort_values('anio')
        if not len(e): continue
        gan = float(e.ganancia_operativa.iloc[-1]); anio = int(e.anio.iloc[-1])
        miembros = PARTICION.get(emp, list(g.miembro))
        g = g.set_index('miembro')
        rev = {m: float(g.ingresos_musd[m]) for m in miembros if m in g.index}
        if emp == 'Meta' and 'meta:USCanadaMember' in rev: rev['meta:USCanadaMember'] -= rev.get('country:US', 0)
        tot = sum(rev.values())
        nombrados = set()
        asign = {}
        for m in rev:
            ps = _miembro(m, reg)
            if ps is not None:
                ps = [p for p in ps if p not in nombrados or m.startswith('country:')]
                asign[m] = ps; nombrados |= set(ps)
        for m in rev:
            if m not in asign: asign[m] = [p for p in validos if p not in nombrados]
        por_pais = {}
        for m, ps in asign.items():
            ps = [p for p in ps if p in validos and p in pib.index]
            w = pib.reindex(ps).fillna(0); 
            if w.sum() <= 0: continue
            for p, wi in (w / w.sum()).items():
                por_pais[p] = por_pais.get(p, 0) + gan * rev[m] / tot * wi
        sede = SEDES.get(emp)
        empresas.append(dict(empresa=emp, anio=anio, ganancia_musd=gan, sede=sede[2] if sede else '', lat=sede[0] if sede else None,
                             lng=sede[1] if sede else None, informe=str(g.informe.iloc[0]), fin=str(g.fin_ejercicio.iloc[0]),
                             fuera_eeuu_pct=round((1 - por_pais.get('USA', 0) / gan) * 100, 1) if gan else None))
        for p, v in por_pais.items():
            flujos.append([p, emp, round(v / 1e3, 4), round(v * 1e6 / mu_mundial / 1e9, 4) if mu_mundial else None])
    flujos.sort(key=lambda x: -x[2])
    return dict(empresas=empresas, flujos=flujos, mu_mundial=mu_mundial)


# --------------------------------------------------------------------------- rutas de la cocaína y del oro
NODOS = {
    'andes': (3.9, -77.0, 'Pacífico colombiano', 'Colombian Pacific'), 'guayaquil': (-2.2, -79.9, 'Guayaquil', 'Guayaquil'),
    'callao': (-12.05, -77.15, 'Callao', 'Callao'), 'santos': (-23.96, -46.33, 'Santos', 'Santos'),
    'centroamerica': (14.6, -87.2, 'Centroamérica', 'Central America'), 'mexico': (19.4, -99.1, 'México', 'Mexico'),
    'eeuu': (34.0, -98.0, 'Estados Unidos', 'United States'), 'caribe': (18.5, -70.0, 'Caribe', 'Caribbean'),
    'mar_norte': (51.6, 4.2, 'Amberes, Róterdam, Hamburgo', 'Antwerp, Rotterdam, Hamburg'), 'iberia': (39.5, -6.0, 'Península ibérica', 'Iberian Peninsula'),
    'africa_occ': (11.8, -15.6, 'África occidental', 'West Africa'), 'africa_norte': (33.5, -7.6, 'África del norte', 'North Africa'),
    'africa_austral': (-29.9, 31.0, 'África austral', 'Southern Africa'), 'oceania': (-33.9, 151.2, 'Oceanía', 'Oceania'),
    'asia_or': (22.3, 114.2, 'Asia oriental', 'East Asia'), 'europa_se': (43.5, 20.0, 'Europa sudoriental', 'South-eastern Europe'),
    'dubai': (25.2, 55.3, 'Dubái', 'Dubai'), 'suiza': (46.8, 8.2, 'Suiza', 'Switzerland'), 'india': (19.1, 72.9, 'India', 'India'),
    'miami': (25.8, -80.2, 'Miami', 'Miami'), 'venezuela': (8.0, -66.0, 'Venezuela', 'Venezuela'),
}
UNODC = 'UNODC, World Drug Report 2023, anexo 7.2.4 (flujos de la cocaína según incautaciones, 2018–2021); UNODC, Global Report on Cocaine 2023'
RUTAS = {
    'cocaina': [
        ('andes', 'centroamerica', 'alto', None, UNODC), ('centroamerica', 'mexico', 'alto', None, UNODC), ('mexico', 'eeuu', 'alto', None, UNODC),
        ('andes', 'caribe', 'alto', None, UNODC), ('caribe', 'mar_norte', 'alto', None, UNODC), ('guayaquil', 'mar_norte', 'alto', None, UNODC),
        ('santos', 'mar_norte', 'alto', None, UNODC), ('santos', 'africa_occ', 'bajo', None, UNODC), ('andes', 'africa_occ', 'bajo', None, UNODC),
        ('africa_occ', 'iberia', 'bajo', None, UNODC), ('africa_occ', 'africa_norte', 'bajo', None, UNODC), ('africa_norte', 'iberia', 'bajo', None, UNODC),
        ('santos', 'africa_austral', 'bajo', None, UNODC), ('callao', 'oceania', 'bajo', None, UNODC), ('callao', 'asia_or', 'bajo', None, UNODC),
        ('centroamerica', 'mar_norte', 'bajo', None, UNODC), ('mar_norte', 'europa_se', 'bajo', None, UNODC)],
    'oro': [
        ('SDN', 'dubai', 'documentado', 29, 'Swissaid (2025): importaciones directas de los EAU desde Sudán, 2024'),
        ('EGY', 'dubai', 'documentado', 27, 'Swissaid (2025): tránsito de oro sudanés por Egipto, 2024'),
        ('TCD', 'dubai', 'documentado', 18, 'Swissaid (2025): tránsito por Chad, 2024'),
        ('LBY', 'dubai', 'documentado', 9, 'Swissaid (2025): tránsito por Libia, 2024'),
        ('UGA', 'dubai', 'documentado', 31, 'Swissaid (2025): Uganda, centro de reexportación de oro de la RDC, 2024'),
        ('RWA', 'dubai', 'documentado', 19, 'Swissaid (2025): Ruanda, centro de reexportación de oro de la RDC, 2024'),
        ('COD', 'UGA', 'alto', None, 'Swissaid (2025); Grupo de Expertos de la ONU sobre la RDC (2024)'),
        ('COD', 'RWA', 'alto', None, 'Swissaid (2025); Grupo de Expertos de la ONU sobre la RDC (2024)'),
        ('MLI', 'dubai', 'alto', None, 'Swissaid (2026): Guinea, Malí y Sudán entre los principales orígenes del oro africano no declarado'),
        ('GIN', 'dubai', 'alto', None, 'Swissaid (2026)'), ('GHA', 'dubai', 'alto', None, 'Swissaid (2024, 2026)'),
        ('BFA', 'dubai', 'alto', None, 'Swissaid (2024)'),
        ('dubai', 'suiza', 'bajo', None, 'Swissaid (2024): el oro blanqueado en los EAU llega a refinerías de Suiza'),
        ('dubai', 'india', 'bajo', None, 'Swissaid (2024): India, otro gran importador de oro africano'),
        ('PER', 'india', 'alto', None, 'Chatham House (2025); FACT Coalition (2025)'), ('PER', 'dubai', 'alto', None, 'Chatham House (2025)'),
        ('PER', 'miami', 'documentado', None, 'FACT Coalition (2025): exportaciones de oro peruano a EE.UU. cercanas a mil millones de dólares en 2023'),
        ('venezuela', 'COL', 'documentado', None, 'Pardo-Herrera (2022, GMU): 68,2 t de oro contrabandeado por Cúcuta y exportado a EE.UU., 2010–2021'),
        ('COL', 'miami', 'documentado', None, 'Pardo-Herrera (2022, GMU)'),
        ('BOL', 'india', 'alto', None, 'LBMA (2024): exportaciones bolivianas a India y los EAU por encima de la producción conocida'),
        ('BOL', 'dubai', 'alto', None, 'LBMA (2024)'),
        ('GUY', 'dubai', 'documentado', 12.6, 'GI-TOC (2026): diferencia entre importaciones de los EAU y exportaciones declaradas de Guyana, 2018–2024'),
        ('BRA', 'venezuela', 'bajo', None, 'GI-TOC (2026): Venezuela como destino regional del oro ilícito'),
        ('GUY', 'venezuela', 'bajo', None, 'GI-TOC (2026)')],
}


def rutas(paises):
    def pos(k):
        if k in NODOS: return NODOS[k][0], NODOS[k][1], NODOS[k][2], NODOS[k][3]
        P = paises.get(k)
        return (P['centro'][0], P['centro'][1], P['es'], P['en']) if P and P.get('centro') else None
    out = {}
    for tipo, L in RUTAS.items():
        R = []
        for de, a, vol, t, fuente in L:
            p, q = pos(de), pos(a)
            if not p or not q: continue
            R.append(dict(de=de, a=a, lat1=p[0], lng1=p[1], lat2=q[0], lng2=q[1], de_es=p[2], de_en=p[3], a_es=q[2], a_en=q[3],
                          volumen=vol, toneladas=t, fuente=fuente))
        out[tipo] = R
    return out


# --------------------------------------------------------------------------- guerra y armas
def guerra(paises, anios):
    fn = os.path.join(RAIZ, 'resultados', 'guerra_paises.csv')
    if not os.path.exists(fn): return None
    W = pd.read_csv(fn)
    for iso, P in paises.items():
        g = W[W.iso3 == iso].set_index('anio').reindex(anios)
        def col(c, n=2): return [_r(v, n) if c in g else None for v in (g[c] if c in g else [None] * len(anios))]
        P['muertes'] = col('muertes_combate', 0); P['gasto_pct'] = col('gasto_militar_pct_pib', 2)
        P['armas_x'] = [_r(v / 1e6, 1) if v is not None and np.isfinite(v) else None for v in (g.exportaciones_armas_tiv if 'exportaciones_armas_tiv' in g else [None] * len(anios))]
        P['armas_m'] = [_r(v / 1e6, 1) if v is not None and np.isfinite(v) else None for v in (g.importaciones_armas_tiv if 'importaciones_armas_tiv' in g else [None] * len(anios))]
    fj = os.path.join(RAIZ, 'site', 'data', 'guerra.json')
    return json.load(open(fj)) if os.path.exists(fj) else {}



def construir(dir_res=None, dir_site=None):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    D = pd.read_csv(os.path.join(dir_res, 'mundo_horas_paises.csv'), low_memory=False)
    D = D[D.variante == CENTRAL].copy()
    anios = list(range(int(D.anio.min()), int(D.anio.max()) + 1))
    nombre = _nombres()
    POB = _poblacion(anios)
    CI = ciudades()
    LO = localidades()
    AGR, agr_con_dato = agricola(sorted(D.pais.unique()), anios)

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
            pob=[_r(v) for v in pob.values], agr=AGR.get(iso), agr_dato=iso in agr_con_dato)
        # puntos: [lat, lng, país, peso no agrícola, peso agrícola]; el peso de cada año es
        # obreros × ((1 − agr) × peso no agrícola + agr × peso agrícola)
        rur = LO[LO.pais == iso].head(MAX_LOCALIDADES)
        if len(c):
            w = c.poblacion / c.poblacion.sum()
            wr = w if not len(rur) else 0 * w      # sin localidades rurales: la parte agrícola también va a las ciudades
            for (_, fila), wi, wri in zip(c.iterrows(), w, wr):
                puntos.append([float(fila.lat), float(fila.lon), iso, round(float(wi), 5), round(float(wri), 5)])
        if len(rur):
            w = rur.poblacion / rur.poblacion.sum()
            for (_, fila), wi in zip(rur.iterrows(), w):
                puntos.append([float(fila.lat), float(fila.lon), iso, 0.0, round(float(wi), 5)])

    # totales mundiales (comprobación contra las cifras del sitio)
    tot = D.groupby('anio').agg(obreros=('obreros_mill', 'sum'), plus=('plustrabajo_mill_h', 'sum'),
                                plus_neto=('plustrabajo_neto_mill_h', 'sum'), horas=('horas_mill', 'sum')).reindex(anios)
    pob_mundo = POB.sum(axis=1)

    # trabajo transferido en el comercio: ICIO (con el país de origen de cada insumo) y la aproximación anterior (horas incorporadas)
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

    validos = set(paises)
    bil = flujos_bilaterales(validos)
    if bil: flujos['icio_bilateral'] = bil
    # μ̄ del último año (como en la rama criminal) para expresar en horas la apropiación por las corporaciones de la IA
    mu_m = None
    fe = os.path.join(dir_res, 'criminal_escenarios.csv')
    if os.path.exists(fe):
        q = pd.read_csv(fe)
        if 'mu_mundial' in q and q.mu_mundial.notna().any(): mu_m = float(q.mu_mundial.dropna().iloc[0])
    ia_ = apropiacion_ia(validos, mu_m)
    rut = rutas(paises)
    gue = guerra(paises, anios)
    mineria(paises, anios)
    wmd = produccion_minera(paises)
    mi = flujos_mineros(validos)
    if mi: flujos['mineria'] = mi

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
               flujos=flujos, criminal=crim, criminal_totales=crim_tot, ia=ia_, rutas=rut, guerra=gue, wmd=wmd)
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'globo.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    return out


if __name__ == '__main__':
    o = construir()
    m = o['mundo']
    print(f"Globo: {o['n_paises']} economías, {len(o['puntos'])} ciudades; obreros {m['obreros'][0]} → {m['obreros'][-1]} M; "
          f"masa bruta {m['plus'][0]} → {m['plus'][-1]} mil M h; neta {m['plus_neto'][0]} → {m['plus_neto'][-1]}")
