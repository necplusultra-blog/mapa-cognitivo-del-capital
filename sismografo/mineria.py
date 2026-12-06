"""La mina planetaria: extracción y flujos mineros mundiales (capa del globo).

Arboleda (2020) llama «mina planetaria» al sistema de extracción del capitalismo tardío: zonas de extracción
dispersas por el planeta, conectadas por cadenas logísticas con los centros de procesamiento y acumulación. El globo lo
representa con tres series:

  - comercio de la minería y de los metales básicos entre pares de economías (tablas ICIO de la OCDE; herramientas/icio.py,
    datos_cache/externo/icio/icio_bilateral_mineria.csv.gz): carbón (B05), petróleo y gas (B06), minerales metálicos (B07),
    otra minería (B08), servicios mineros (B09) y metales básicos (C24), en dólares y en horas de trabajo directo e
    indirecto (λ);
  - horas trabajadas en la minería de cada economía de ICIO (todas las personas ocupadas, base TiM de la OCDE);
  - renta de los recursos naturales como parte del PIB (Banco Mundial, NY.GDP.TOTL.RT.ZS y sus componentes: minerales,
    petróleo, gas, carbón; hasta 2021): la diferencia entre el valor de la producción a precios mundiales y su costo,
    que el Banco Mundial calcula por mineral.

  - producción de 65 materias primas minerales por país, 2020–2024, en unidades físicas (World Mining Data 2026, cap. 6.4,
    Ministerio Federal de Finanzas de Austria; datos_cache/wmd/), con la parte de cada país en la producción mundial
    (suma de los países de la tabla) y su lugar entre los productores. Cubre también a las economías que ICIO agrupa en
    regiones (Guinea, Ghana, Malí, Irak, Irán, Venezuela…). No se suman minerales distintos: sin precios comunes, la
    comparación se hace mineral por mineral.

Las economías que ICIO agrupa en regiones del resto del mundo no tienen flujos bilaterales propios; la renta del Banco
Mundial y World Mining Data sí las cubren.
"""
import json, os, urllib.request

import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'banco_mundial_rentas.csv')
WB = 'https://api.worldbank.org/v2/country/all/indicator/{i}?format=json&per_page=20000&date=1990:2026'
IND = {'NY.GDP.TOTL.RT.ZS': 'renta_total_pct_pib', 'NY.GDP.MINR.RT.ZS': 'renta_minerales_pct_pib', 'NY.GDP.PETR.RT.ZS': 'renta_petroleo_pct_pib',
       'NY.GDP.NGAS.RT.ZS': 'renta_gas_pct_pib', 'NY.GDP.COAL.RT.ZS': 'renta_carbon_pct_pib'}
RAMAS = ('B05', 'B06', 'B07', 'B08', 'B09')
WMD = os.path.join(RAIZ, 'datos_cache', 'wmd', 'wmd2026_6.4_produccion_por_pais_y_mineral.xlsx')
# hoja de World Mining Data → (nombre en español, nombre en inglés, abreviatura para el globo, grupo)
MINERALES = {
    'Iron (Fe)': ('hierro', 'iron', 'Fe', 'metal'), 'Chromium (Cr2O3)': ('cromo', 'chromium', 'Cr', 'metal'), 'Cobalt': ('cobalto', 'cobalt', 'Co', 'metal'),
    'Manganese': ('manganeso', 'manganese', 'Mn', 'metal'), 'Molybdenum': ('molibdeno', 'molybdenum', 'Mo', 'metal'), 'Nickel': ('níquel', 'nickel', 'Ni', 'metal'),
    'Niobium (Nb2O5)': ('niobio', 'niobium', 'Nb', 'metal'), 'Tantalum (Ta2O5)': ('tantalio (coltán)', 'tantalum (coltan)', 'Ta', 'metal'),
    'Titanium (TiO2)': ('titanio', 'titanium', 'Ti', 'metal'), 'Tungsten (W)': ('wolframio', 'tungsten', 'W', 'metal'), 'Vanadium (V)': ('vanadio', 'vanadium', 'V', 'metal'),
    'Aluminium': ('aluminio', 'aluminium', 'Al', 'metal'), 'Antimony': ('antimonio', 'antimony', 'Sb', 'metal'), 'Arsenic': ('arsénico', 'arsenic', 'As', 'metal'),
    'Bauxite': ('bauxita', 'bauxite', 'Bx', 'metal'), 'Beryllium (conc.)': ('berilio', 'beryllium', 'Be', 'metal'), 'Bismuth': ('bismuto', 'bismuth', 'Bi', 'metal'),
    'Cadmium': ('cadmio', 'cadmium', 'Cd', 'metal'), 'Copper': ('cobre', 'copper', 'Cu', 'metal'), 'Gallium': ('galio', 'gallium', 'Ga', 'metal'),
    'Germanium': ('germanio', 'germanium', 'Ge', 'metal'), 'Indium': ('indio', 'indium', 'In', 'metal'), 'Lead': ('plomo', 'lead', 'Pb', 'metal'),
    'Lithium (Li2O)': ('litio', 'lithium', 'Li', 'metal'), 'Mercury': ('mercurio', 'mercury', 'Hg', 'metal'), 'Rare Earths (REO)': ('tierras raras', 'rare earths', 'TR', 'metal'),
    'Rhenium': ('renio', 'rhenium', 'Re', 'metal'), 'Selenium': ('selenio', 'selenium', 'Se', 'metal'), 'Tellurium': ('telurio', 'tellurium', 'Te', 'metal'),
    'Tin': ('estaño', 'tin', 'Sn', 'metal'), 'Zinc': ('zinc', 'zinc', 'Zn', 'metal'), 'Gold': ('oro', 'gold', 'Au', 'precioso'), 'Palladium': ('paladio', 'palladium', 'Pd', 'precioso'),
    'Platinum': ('platino', 'platinum', 'Pt', 'precioso'), 'Rhodium': ('rodio', 'rhodium', 'Rh', 'precioso'), 'Silver': ('plata', 'silver', 'Ag', 'precioso'),
    'Asbestos': ('asbesto', 'asbestos', 'Asb', 'industrial'), 'Baryte': ('barita', 'baryte', 'Ba', 'industrial'), 'Bentonite': ('bentonita', 'bentonite', 'Bt', 'industrial'),
    'Boron Minerals': ('boratos', 'boron minerals', 'B', 'industrial'), 'Diamonds (Gem)': ('diamantes (gema)', 'diamonds (gem)', 'Dg', 'precioso'),
    'Diamonds (Ind)': ('diamantes (industriales)', 'diamonds (industrial)', 'Di', 'industrial'), 'Diatomite': ('diatomita', 'diatomite', 'Dt', 'industrial'),
    'Feldspar': ('feldespato', 'feldspar', 'Fs', 'industrial'), 'Fluorspar': ('fluorita', 'fluorspar', 'F', 'industrial'), 'Graphite': ('grafito', 'graphite', 'C', 'industrial'),
    'Gypsum and Anhydrite': ('yeso y anhidrita', 'gypsum and anhydrite', 'Gy', 'industrial'), 'Kaolin (China-Clay)': ('caolín', 'kaolin', 'Ka', 'industrial'),
    'Magnesite': ('magnesita', 'magnesite', 'Mg', 'industrial'), 'Perlite': ('perlita', 'perlite', 'Pe', 'industrial'), 'Phosphate Rock (P2O5)': ('roca fosfórica', 'phosphate rock', 'P', 'industrial'),
    'Potash (K2O)': ('potasa', 'potash', 'K', 'industrial'), 'Salt (rock, brines, marine)': ('sal', 'salt', 'Sal', 'industrial'), 'Sulfur (elementar & industrial)': ('azufre', 'sulphur', 'S', 'industrial'),
    'Talc, Steatite & Pyrophyllite': ('talco', 'talc', 'Tc', 'industrial'), 'Vermiculite': ('vermiculita', 'vermiculite', 'Vm', 'industrial'), 'Zircon': ('circón', 'zircon', 'Zr', 'industrial'),
    'Steam Coal ': ('carbón térmico', 'steam coal', 'Ct', 'energia'), 'Coking Coal': ('carbón coquizable', 'coking coal', 'Cq', 'energia'), 'Lignite': ('lignito', 'lignite', 'Lg', 'energia'),
    'Natural Gas': ('gas natural', 'natural gas', 'Gas', 'energia'), 'Petroleum': ('petróleo', 'petroleum', 'Pet', 'energia'),
    'Oil Sands (part of Petroleum)': ('arenas bituminosas', 'oil sands', 'Ab', 'energia'), 'Oil Shales': ('esquistos bituminosos', 'oil shales', 'Eb', 'energia'),
    'Uranium (U3O8)': ('uranio', 'uranium', 'U', 'energia')}
# minerales que el globo señala con etiquetas sobre los mayores productores (los de la transición energética, la industria
# de armas y la electrónica, los combustibles y los de la rama criminal)
CLAVE = ['Petroleum', 'Natural Gas', 'Steam Coal ', 'Iron (Fe)', 'Copper', 'Bauxite', 'Nickel', 'Cobalt', 'Lithium (Li2O)', 'Rare Earths (REO)',
         'Tantalum (Ta2O5)', 'Tin', 'Tungsten (W)', 'Graphite', 'Manganese', 'Gold', 'Platinum', 'Diamonds (Gem)', 'Uranium (U3O8)', 'Phosphate Rock (P2O5)']


def wmd():
    """Producción por país y mineral (World Mining Data 2026, cap. 6.4), con parte mundial y lugar entre los productores."""
    if not os.path.exists(WMD): return pd.DataFrame()
    from sismografo.paises_nombres import iso3
    x = pd.ExcelFile(WMD)
    filas = []
    for hoja in x.sheet_names:
        d = pd.read_excel(x, sheet_name=hoja, header=1)
        d.columns = [str(c).strip() for c in d.columns]
        anios = [c for c in d.columns if c.isdigit()]
        d = d.dropna(subset=['Country'])
        d = d[~d.Country.astype(str).str.lower().str.startswith(('total', 'world', 'source', 'note'))]
        for y in anios:
            v = pd.to_numeric(d[y], errors='coerce')
            tot = v.sum()
            for pais, unidad, q in zip(d.Country, d.unit, v):
                if pd.isna(q) or q <= 0: continue
                filas.append(dict(hoja=hoja, pais_nombre=str(pais).strip(), pais=iso3(str(pais).strip()), unidad=unidad, anio=int(y),
                                  produccion=float(q), cuota_mundial=float(q / tot * 100) if tot else np.nan))
    W = pd.DataFrame(filas)
    W['lugar'] = W.groupby(['hoja', 'anio']).produccion.rank(ascending=False, method='min').astype(int)
    W['mineral'] = W.hoja.map(lambda h: MINERALES.get(h, (h,))[0])
    return W


def descargar():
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
        print('Banco Mundial (rentas): se usa la copia guardada', repr(e))
    return pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame()


def calcular(dir_res=None, descarga=True):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    W = descargar() if descarga else (pd.read_csv(CACHE) if os.path.exists(CACHE) else pd.DataFrame())
    out = W.pivot_table(index=['iso3', 'anio'], columns='serie', values='valor') if len(W) else pd.DataFrame()
    fr = os.path.join(RAIZ, 'datos_cache', 'externo', 'icio', 'icio_ramas.csv.gz')
    if os.path.exists(fr):
        R = pd.read_csv(fr)
        R = R[R.rama.isin(RAMAS) & ~R.pais.str.contains('_')]
        h = R.groupby(['pais', 'anio']).agg(horas_mineria_mill=('horas_mill', 'sum'), produccion_mineria_musd=('produccion_musd', 'sum'))
        h.index.names = ['iso3', 'anio']
        out = out.join(h, how='outer') if len(out) else h
    out = out.reset_index()
    out.to_csv(os.path.join(dir_res, 'mineria_paises.csv'), index=False, float_format='%.6g')
    W = wmd()
    if len(W):
        W.to_csv(os.path.join(dir_res, 'mineria_produccion_wmd.csv'), index=False, float_format='%.6g')
        sin = sorted(W[W.pais.isna()].pais_nombre.unique())
        if sin: print('World Mining Data: países sin código ISO:', sin)
    return out


if __name__ == '__main__':
    o = calcular()
    print(o[o.anio == 2021].sort_values('renta_total_pct_pib', ascending=False).head(10)[['iso3', 'renta_total_pct_pib', 'renta_minerales_pct_pib']])
