"""Narco-capital: cocaína y drogas sintéticas (escenarios declarados; decisiones del autor, 3 dic. 2026).

Tesis que se contrasta (Jiménez Cea, 2026, *Capital & Class*; Márquez Covarrubias, 2023): el narco-capital aumenta la
masa global de plusvalor explotando productivamente a poblaciones que de otro modo serían inempleables, con salarios
por debajo del costo de subsistencia y aun con trabajo forzado.

Criterios (decisiones de Pablo):
- Productivos: jornaleros asalariados del cultivo de coca (raspachines), trabajo de laboratorio y transporte.
- Improductivos: menudeo, sicarios, «protección» y lavado de dinero. El lavado es la vía por la que el dinero así
  obtenido entra en la economía formal; no forma valor.
- Los campesinos cocaleros por cuenta propia no forman plusvalor (misma regla que los cuentapropistas).
- El trabajo esclavo y forzado forma plusvalor: su salario son los escasos medios de subsistencia que le dan sus
  captores (superexplotación). Entra en el escenario alto de la tasa de plusvalor.
- El sobreprecio que crea la prohibición se trata como renta (plusvalor apropiado, no producido); en un cálculo no
  central, como si fuera producido.

Unidades: las sumas de dinero se convierten en horas con la expresión monetaria de una hora de trabajo social, μ = PIB en
dólares corrientes / horas trabajadas (Banco Mundial y PWT): μ̄ mundial (promedio ponderado por las horas productivas,
como en la ponderación del mercado mundial) o μ del país, para comparar con su masa nacional.

Valor nuevo (decisión de Pablo del 22 dic. 2026): se expresa con μ̄ mundial, porque el valor es una categoría de la totalidad
social y estas mercancías se producen para el mercado mundial. El cálculo con la μ de los países productores queda como
contraste, en las columnas terminadas en `_nac`. El capital constante sigue estimándose sobre el valor nuevo a precios de
los países productores (la composición de WIOD se mide en sus precios), y la tasa de plusvalor documentada, con su μ: el
salario se gasta allí.
"""
import functools
import os
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANIO = 2023
CENTRAL = 'educación y salud públicas fuera'

# --- Trabajo productivo en la producción (escenarios bajo / alto) ------------------------------------------------
CULTIVO = [  # hectáreas de coca, 2023
    dict(pais='COL', ha=253_000, fuente='UNODC-SIMCI, Monitoreo de territorios con presencia de cultivos de coca 2023 (2024)'),
    dict(pais='PER', ha=92_784, fuente='DEVIDA, Monitoreo de cultivos de coca 2023 (2024)'),
    dict(pais='BOL', ha=31_000, fuente='UNODC, Informe Mundial sobre las Drogas 2025'),
]
PARAM = {
    'jornales_ha': (97, 150, 'Jornales por hectárea y año en el cultivo de hoja (Rico, 2008, Colombia: 97). Alto: supuesto, por los rendimientos mayores y las cosechas más frecuentes de hoy'),
    'parte_asalariada': (0.40, 0.70, 'Parte de los jornales hecha por jornaleros asalariados (raspachines); el resto, trabajo familiar por cuenta propia. Supuesto'),
    'horas_jornal': (8, 8, 'Horas por jornal'),
    'procesamiento': (0.20, 0.40, 'Trabajo de transformación (pasta, base y clorhidrato) como proporción del trabajo de cultivo. Supuesto'),
    'carteles_mex': (160_000, 185_000, 'Miembros activos de los cárteles en México, 2022 (Prieto-Curiel, Campedelli y Hope, 2023)'),
    'carteles_productivos': (0.30, 0.50, 'Parte de esos miembros en trabajo productivo (laboratorios de sintéticos, procesamiento y transporte); el resto, sicarios, protección, menudeo y administración. Supuesto'),
    'horas_cartel': (2500, 2900, 'Horas anuales por miembro. Supuesto'),
    'e_alto': (None, 4.0, 'Tasa de plusvalor de los trabajadores productivos del narco. Bajo: la de su país en la estimación central. Alto: al menos 4 (salario de subsistencia o trabajo forzado; superexplotación). Supuesto'),
}
# --- Valor al menudeo (miles de millones de dólares; cocaína y sintéticos) -----------------------------------------
MENUDEO = {
    'eeuu_cocaina': (24, 35, 'EE.UU., cocaína: 24 en 2016 (Midgette et al., 2019); alto: supuesto por el aumento del consumo desde entonces'),
    'eeuu_metanfetamina': (27, 35, 'EE.UU., metanfetamina: 27 en 2016 (Midgette et al., 2019); alto: supuesto'),
    'ue_cocaina': (8.5, 14.0, 'UE, cocaína: 10.500 millones de euros (7.700–12.800) en 2020 (EMCDDA y Europol, 2022), en dólares'),
    'ue_sinteticos': (1.0, 1.5, 'UE, anfetamina y metanfetamina: al menos 1.000 millones de euros (EMCDDA y Europol, 2019)'),
    'resto_mundo': (1.25, 1.60, 'Factor por el resto del mundo (América del Sur, Oceanía, Asia), sobre EE.UU. + UE. Supuesto'),
}
# --- Captación nacional (miles de millones de dólares) -----------------------------------------------------------
NACIONAL = {
    'COL': (2024, 16.5, 16.5, 'Ingreso de la cocaína captado por organizaciones colombianas, 2024: 16.500 millones de dólares, 4,4 % del PIB (Tobón y Mejía, 2026)'),
    'MEX': (2023, 6.2, 29.0, 'Ingresos de exportación de drogas de las organizaciones mexicanas: 6.200 millones (RAND, mejor estimación para 2011) a 29.000 millones (estimaciones publicadas desde 2006)'),
}
# El fentanilo y los opioides, el cannabis, la heroína y las demás sintéticas se miden en criminal.py (4 dic. 2026).

# --- Capital constante transferido (decisión de Pablo del 5 dic. 2026: en toda la rama criminal) -------------------
# Se estima con la composición técnica de la rama legal equivalente en las cuentas de WIOD (SEA, 2014): consumo
# intermedio / producción bruta (ic) de los países productores que tienen WIOD o, si no hay ninguno, de las economías
# emergentes de WIOD. El capital constante es proporcional al valor nuevo producido por el trabajo, c = ic/(1 − ic) ×
# valor nuevo, no al precio de venta, que incluye la renta. No incluye el desgaste del capital fijo (queda en el
# valor agregado de las cuentas). Ramas: A01 agricultura (cultivos ilícitos), C20 química (laboratorios), B minería,
# A02 silvicultura, A03 pesca.
EMERGENTES_WIOD = ('BRA', 'CHN', 'IDN', 'IND', 'MEX', 'RUS', 'TUR', 'BGR', 'ROU')


@functools.lru_cache(maxsize=None)
def _sea():
    fn = os.path.join(RAIZ, 'datos_cache', 'wiod_sea.xlsx')
    return pd.read_excel(fn, 'DATA') if os.path.exists(fn) else None


@functools.lru_cache(maxsize=None)
def consumo_intermedio(sector, paises):
    """(ic, países usados): mediana de consumo intermedio / producción bruta de la rama en 2014."""
    D = _sea()
    if D is None: return 0.0, ()
    g = D[(D.code == sector) & D.variable.isin(['GO', 'II'])].pivot_table(index='country', columns='variable', values=2014)
    g = g[(g.GO > 0) & (g.II > 0)]; r = g.II / g.GO
    for grupo in (paises, EMERGENTES_WIOD):
        sel = r.reindex([p for p in grupo if p in r.index]).dropna()
        if len(sel): return float(sel.median()), tuple(sel.index)
    return float(r.median()), ()


def capital_constante(sector, paises, valor_nuevo):
    ic, usados = consumo_intermedio(sector, tuple(paises))
    return ic / (1 - ic) * valor_nuevo, ic, usados


def _nac(renta, cedido, mub, masa):
    """Contraste con la productividad de los países productores: renta y valor cedido, en dólares y en horas de μ̄."""
    r = {}
    for n, x in (('renta', renta), ('valor_cedido', cedido)):
        h = x * 1e9 / mub / 1e6
        r.update({f'{n}_nac_mmusd': x, f'{n}_nac_mill_h': h, f'{n}_nac_pct_masa': h / masa * 100})
    return r


def _mu(dir_datos):
    """μ por país y año: PIB en dólares corrientes / horas trabajadas (como en transformacion.ponderacion_mundial)."""
    from sismografo.intercambio import CACHE
    if not os.path.exists(CACHE): return None
    wb = pd.read_csv(CACHE).pivot_table(index=['iso3', 'anio'], columns='serie', values='valor')
    fn = os.path.join(dir_datos, 'pwt', 'pwt110.dta')
    if not os.path.exists(fn): fn = os.path.join(RAIZ, 'datos_cache', 'pwt110.dta')
    pwt = pd.read_stata(fn, columns=['countrycode', 'year', 'emp', 'avh'])
    pwt['H'] = pwt.emp.astype(float) * pwt.avh.astype(float) * 1e6
    pwt = pwt.rename(columns={'countrycode': 'iso3', 'year': 'anio'}).set_index(['iso3', 'anio'])[['H']]
    d = wb[['pib']].join(pwt, how='inner').dropna()
    d = d[(d.pib > 0) & (d.H > 0)]
    mu = (d.pib / d.H).rename('mu').reset_index().pivot_table(index='anio', columns='iso3', values='mu')
    return mu.reindex(range(int(mu.index.min()), 2026)).ffill()


def escenarios(P, A, dir_datos):
    """Devuelve (E, Pa): escenarios bajo y alto, y la tabla de parámetros con sus fuentes."""
    mu = _mu(dir_datos)
    if mu is None: return pd.DataFrame(), pd.DataFrame()
    Q = P[P.variante == CENTRAL]
    c = A[(A.variante == CENTRAL) & (A.china == 'con China')].set_index('anio')

    def mu_mundial(y):
        g = Q[Q.anio == y].set_index('pais'); m = mu.loc[y].reindex(g.index); ok = m.notna()
        return float((m[ok] * g.horas_mill[ok]).sum() / g.horas_mill[ok].sum())

    def e_pais(p, y):
        # criterio A (decisión de Pablo del 5 dic. 2026): un país de medición agregada (Bolivia) toma la mediana de los
        # productores de coca medidos por ramas (Colombia y Perú)
        x = Q[(Q.pais == p) & (Q.anio == y)]
        if len(x) and 'panel' in x and x.panel.iloc[0] == 'agregado':
            m = Q[(Q.anio == y) & Q.pais.isin([c['pais'] for c in CULTIVO]) & (Q.panel != 'agregado')]
            if len(m): return float(m.e.median())
        return float(x.e.iloc[0]) if len(x) else float(Q[Q.anio == y].e.median())

    def masa_pais(p, y):
        x = Q[(Q.pais == p) & (Q.anio == y)]
        return float(x.plustrabajo_mill_h.iloc[0]) if len(x) else np.nan

    mub = mu_mundial(ANIO); masa = float(c.plustrabajo_mmh[ANIO]) * 1000          # millones de horas
    filas = []
    for k, esc in ((0, 'bajo'), (1, 'alto')):
        v = {n: t[k] for n, t in PARAM.items()}
        h_prod, plus = {}, {}
        for cu in CULTIVO:                                                            # coca: cultivo + transformación
            h = cu['ha'] * v['jornales_ha'] * v['horas_jornal'] * v['parte_asalariada'] * (1 + v['procesamiento']) / 1e6
            e = e_pais(cu['pais'], ANIO) if k == 0 else max(e_pais(cu['pais'], ANIO), v['e_alto'])
            h_prod[cu['pais']] = h; plus[cu['pais']] = h * e / (1 + e)
        h = v['carteles_mex'] * v['carteles_productivos'] * v['horas_cartel'] / 1e6     # México: laboratorios y transporte
        e = e_pais('MEX', ANIO) if k == 0 else max(e_pais('MEX', ANIO), v['e_alto'])
        h_prod['MEX'] = h; plus['MEX'] = h * e / (1 + e)
        H = sum(h_prod.values()); S = sum(plus.values())
        m = {n: t[k] for n, t in MENUDEO.items()}
        menudeo = (m['eeuu_cocaina'] + m['eeuu_metanfetamina'] + m['ue_cocaina'] + m['ue_sinteticos']) * m['resto_mundo']  # miles de millones USD
        # valor producido por el trabajo productivo, en dólares: con μ̄ mundial (central) y con la μ de cada país (contraste)
        valor_prod = H * 1e6 * mub / 1e9
        valor_nac = sum(h_prod[p] * 1e6 * float(mu.loc[ANIO].get(p, mub)) for p in h_prod) / 1e9
        # capital constante: cultivo y transformación andinos con la composición de la agricultura; laboratorios
        # mexicanos con la de la química
        cc = sum(capital_constante('C20' if p == 'MEX' else 'A01', (p,), h_prod[p] * 1e6 * float(mu.loc[ANIO].get(p, mub)) / 1e9)[0]
                 for p in h_prod)
        renta = max(menudeo - cc - valor_prod, 0.0); renta_nac = max(menudeo - cc - valor_nac, 0.0)
        renta_h = renta * 1e9 / mub / 1e6                                             # millones de horas del mercado mundial
        f = dict(escenario=esc, anio=ANIO, horas_productivas_mill=H, plustrabajo_mill_h=S, e_media=S / (H - S) if H > S else np.nan,
                 pct_masa_mundial=S / masa * 100, menudeo_mmusd=menudeo, valor_producido_mmusd=valor_prod, capital_constante_mmusd=cc,
                 renta_mmusd=renta, mu_mundial=mub, renta_mill_h=renta_h, renta_pct_masa=renta_h / masa * 100,
                 productivo_mill_h=S + renta_h, productivo_pct_masa=(S + renta_h) / masa * 100,
                 valor_producido_nac_mmusd=valor_nac, **_nac(renta_nac, max(cc + valor_nac - menudeo, 0.0), mub, masa),
                 masa_mundial_mill_h=masa)
        for p in ('COL', 'PER', 'BOL', 'MEX'):
            f[f'plustrabajo_{p}'] = plus[p]; f[f'horas_{p}'] = h_prod[p]
        for p, (y, lo, hi, _) in NACIONAL.items():                                     # captación nacional frente a la masa nacional
            val = (lo, hi)[k]; mp = mu.loc[y].get(p, np.nan); mn = masa_pais(p, y)
            f[f'captado_{p}_mmusd'] = val; f[f'captado_{p}_anio'] = y
            f[f'captado_{p}_mill_h'] = val * 1e9 / mp / 1e6 if mp == mp else np.nan
            f[f'captado_{p}_pct_masa'] = f[f'captado_{p}_mill_h'] / mn * 100 if mn == mn else np.nan
            f[f'produccion_{p}_pct_masa'] = plus.get(p, 0.0) / mn * 100 if mn == mn else np.nan
        filas.append(f)
    E = pd.DataFrame(filas)
    Pa = pd.DataFrame([dict(parametro=n, bajo=t[0], alto=t[1], fuente=t[2]) for n, t in {**PARAM, **MENUDEO}.items()] +
                      [dict(parametro=f'hectareas_{c_["pais"]}', bajo=c_['ha'], alto=c_['ha'], fuente=c_['fuente']) for c_ in CULTIVO] +
                      [dict(parametro=f'captado_{p}', bajo=t[1], alto=t[2], fuente=t[3]) for p, t in NACIONAL.items()])
    return E, Pa


# --- Minería ilegal de oro en América Latina (escenarios declarados; 3 dic. 2026) ----------------------------------
# Actividad propia del narco-capital (observación del autor): los mismos grupos controlan territorios de coca y de oro.
# Criterio (Pablo, 4 dic.): no hace falta un salario. Todo trabajo sometido a un capital (asalariado, forzado, por
# deudas, en reparto de la producción, obligado a vender al grupo armado) forma plusvalor; su trabajo necesario es el
# valor de los medios de subsistencia que recibe. Sólo los mineros realmente independientes forman valor sin plusvalor; la extorsión de los grupos armados sobre la
# producción es apropiación. A diferencia de la cocaína, el oro ilegal se vende al precio mundial: no hay sobreprecio
# de la prohibición. La diferencia entre su precio y el capital constante más el valor producido por el trabajo (renta de la tierra usurpada y extorsión) se
# trata como renta, y en la variante no central, como si fuera producida.
ANIO_ORO = 2024
ORO = {
    'valor_regional': (15.9, 16.9, 'Exportaciones de oro ilegal de América del Sur, miles de millones de USD, 2024: las de Perú (más de 7.000 millones, IPE, 2025; 7.415 millones, IPE) son el 44 % del total regional (FACT Coalition, 2025)'),
    'trabajadores': (0.8e6, 1.5e6, 'Trabajadores de la minería ilegal de oro. La minería artesanal y en pequeña escala ocupa a algo más de 2 millones de personas en América Latina y el Caribe, todos los minerales (Banco Mundial y Pact, 2019). Supuesto'),
    'parte_sometida': (0.50, 0.80, 'Parte del trabajo sometida a un capital, con salario o sin él: asalariados de dragas, retroexcavadoras y socavones, trabajo forzado o por deudas, reparto de la producción con el dueño de la maquinaria, mineros obligados a vender al grupo armado. El resto, mineros realmente independientes. Supuesto'),
    'parte_asalariada': (0.30, 0.60, 'Variante: sólo la parte asalariada en sentido estricto. Supuesto'),
    'horas': (2200, 2600, 'Horas anuales por trabajador. Supuesto'),
    'e_alto': (None, 4.0, 'Tasa de plusvalor: bajo, la mediana de Perú, Colombia y Brasil en la estimación central; alto, al menos 4 (superexplotación, trabajo forzado). Supuesto'),
}
ORO_NACIONAL = {
    'PER': (2024, 7.0, 7.4, 'Exportaciones de oro ilegal de Perú, 2024: más de 7.000 millones de USD (IPE, 2025) a 7.415 millones (IPE)'),
    'COL': (2024, 3.3, 3.3, 'Oro ilegal en Colombia, 2024: alrededor de una quinta parte del ingreso de la cocaína captado en el país (16.500 millones; Tobón y Mejía, 2026)'),
}
PAISES_ORO = ('PER', 'COL', 'BRA', 'ECU', 'VEN', 'BOL')


# --- Minería ilegal de oro en África (escenarios declarados; 3 dic. 2026) ---------------------------------------------
# Mismos criterios que en América Latina. La minería artesanal africana se organiza a menudo con «patrocinadores» que
# adelantan equipo y se reparten la producción: ese trabajo, aunque no tenga salario, está sometido a un capital y forma
# plusvalor (criterio del 4 dic.); los grupos armados que gravan las minas (Sahel, este de la RDC) se apropian de él. El oro no declarado se
# vende al precio mundial (casi todo, vía Emiratos Árabes Unidos): no hay sobreprecio de la prohibición.
ANIO_AFR = 2024
ORO_AFR = {
    'valor_regional': (23.7, 35.0, 'Oro de la minería artesanal africana no declarado en las exportaciones: 321 a 474 toneladas al año, 23.700 a 35.000 millones de USD a precios de mayo de 2024 (Swissaid, 2024)'),
    'trabajadores': (3.0e6, 5.0e6, 'Trabajadores de la minería de oro no declarada. La minería artesanal y en pequeña escala ocupa a 9,9 millones de personas en África subsahariana, todos los minerales; 1 a 1,5 millones en Ghana, Sudán y Tanzania cada uno, y 2 millones en la RDC (Banco Mundial y Pact, 2019). Supuesto'),
    'parte_sometida': (0.50, 0.80, 'Parte del trabajo sometida a un capital, con salario o sin él: asalariados, trabajo forzado, infantil o por deudas, reparto de la producción con «patrocinadores» que adelantan el equipo, minas gravadas por grupos armados. El resto, mineros realmente independientes. Supuesto'),
    'parte_asalariada': (0.20, 0.50, 'Variante: sólo la parte asalariada en sentido estricto. Supuesto'),
    'horas': (2000, 2500, 'Horas anuales por trabajador. Supuesto'),
    'ingreso_diario': (50 / 6, 25 / 6, 'Ingreso diario en USD: los peones de pozo ganan unos 25 USD por semana y los especialistas unos 50 (Kamituga, Kivu del Sur, RDC; Geenen, Stoop y Verpoorten, 2021), en seis días de trabajo (supuesto)'),
    'jornada': (8, 10, 'Horas por jornada. Supuesto'),
    'e_alto': (None, 4.0, 'Tasa de plusvalor: bajo, la mediana de las economías de África subsahariana medidas por ramas en la estimación central (Costa de Marfil, Camerún, RDC, Nigeria, Sudáfrica); alto, al menos 4 (superexplotación, trabajo forzado e infantil). Supuesto'),
}
ORO_AFR_NACIONAL = {
    'GHA': (2025, 7.7, 8.8, 'Oro de la pequeña minería en Ghana, 2025: unos 11.000 millones de USD en divisas; el 70-80 % de los mineros artesanales opera sin licencia (Srem, 2026). Se aplica esa proporción al valor. Supuesto'),
}
PAISES_ORO_AFR = ('GHA', 'MLI', 'BFA', 'SDN', 'TZA', 'COD', 'ZWE', 'NER', 'CIV')
E_AFR = ('CIV', 'CMR', 'COD', 'NGA', 'ZAF')


def _pib(dir_datos):
    from sismografo.intercambio import CACHE
    if not os.path.exists(CACHE): return None
    w = pd.read_csv(CACHE)
    return w[w.serie == 'pib'].pivot_table(index='anio', columns='iso3', values='valor')


def _mineria(P, A, dir_datos, y, T, NAC, paises_mu, paises_e):
    mu = _mu(dir_datos)
    if mu is None: return pd.DataFrame(), pd.DataFrame()
    pib = _pib(dir_datos)
    Q = P[P.variante == CENTRAL]
    c = A[(A.variante == CENTRAL) & (A.china == 'con China')].set_index('anio')
    g = Q[Q.anio == y].set_index('pais'); m = mu.loc[y].reindex(g.index); ok = m.notna()
    mub = float((m[ok] * g.horas_mill[ok]).sum() / g.horas_mill[ok].sum())
    e0 = float(Q[(Q.anio == y) & Q.pais.isin(paises_e)].e.median())
    mu_reg = float(np.nanmedian([mu.loc[y].get(p, np.nan) for p in paises_mu]))
    masa = float(c.plustrabajo_mmh[y]) * 1000
    filas = []
    for k, esc in ((0, 'bajo'), (1, 'alto')):
        v = {n: t[k] for n, t in T.items()}
        H = v['trabajadores'] * v['horas'] / 1e6                                  # millones de horas, todo el trabajo
        Hw = H * v['parte_sometida']                                              # trabajo sometido a un capital (con o sin salario)
        # superexplotación documentada (5 dic. 2026): e = valor producido en la jornada / ingreso diario − 1
        e_doc = v['jornada'] * mu_reg / v['ingreso_diario'] - 1 if 'ingreso_diario' in v else -np.inf
        e = max(e0, e_doc) if k == 0 else max(e0, v['e_alto'], e_doc)
        S = Hw * e / (1 + e)
        S_asal = H * v['parte_asalariada'] * e / (1 + e)                           # variante: sólo asalariados en sentido estricto
        valor_prod = H * 1e6 * mub / 1e9                                          # valor producido por todo el trabajo, miles de millones USD (μ̄)
        valor_nac = H * 1e6 * mu_reg / 1e9                                        # contraste: con la μ de los países productores
        cc, ic, _ = capital_constante('B', tuple(paises_mu), valor_nac)          # capital constante (mercurio, combustible, máquinas)
        renta = max(v['valor_regional'] - cc - valor_prod, 0.0); renta_nac = max(v['valor_regional'] - cc - valor_nac, 0.0)
        renta_h = renta * 1e9 / mub / 1e6
        f = dict(escenario=esc, anio=y, valor_mmusd=v['valor_regional'], horas_mill=H, horas_asalariadas_mill=Hw, e=e,
                 plustrabajo_mill_h=S, pct_masa_mundial=S / masa * 100, plustrabajo_asalariados_mill_h=S_asal,
                 pct_masa_asalariados=S_asal / masa * 100, mu_regional=mu_reg, mu_mundial=mub,
                 valor_producido_mmusd=valor_prod, capital_constante_mmusd=cc, parte_consumo_intermedio=ic,
                 e_documentada=e_doc if np.isfinite(e_doc) else np.nan,
                 renta_mmusd=renta, renta_mill_h=renta_h, renta_pct_masa=renta_h / masa * 100,
                 valor_producido_nac_mmusd=valor_nac, **_nac(renta_nac, max(cc + valor_nac - v['valor_regional'], 0.0), mub, masa),
                 productivo_pct_masa=(S + renta_h) / masa * 100, masa_mundial_mill_h=masa)
        for p, (yy, lo, hi, _) in NAC.items():
            val = (lo, hi)[k]; mp = mu.loc[yy].get(p, np.nan)
            x = Q[(Q.pais == p) & (Q.anio == yy)]; mn = float(x.plustrabajo_mill_h.iloc[0]) if len(x) else np.nan
            f[f'oro_{p}_mmusd'] = val
            f[f'oro_{p}_pct_masa'] = val * 1e9 / mp / 1e6 / mn * 100 if (mp == mp and mn == mn) else np.nan
            pb = np.nan
            if pib is not None and p in pib.columns:
                s_ = pib[p].dropna(); pb = s_.get(yy, s_.iloc[-1] if len(s_) else np.nan)
            f[f'oro_{p}_pct_pib'] = val * 1e9 / pb * 100 if pb == pb else np.nan
        filas.append(f)
    Pa = pd.DataFrame([dict(parametro=n, bajo=t[0], alto=t[1], fuente=t[2]) for n, t in T.items()] +
                      [dict(parametro=f'oro_{p}', bajo=t[1], alto=t[2], fuente=t[3]) for p, t in NAC.items()])
    return pd.DataFrame(filas), Pa


def mineria(P, A, dir_datos):
    return _mineria(P, A, dir_datos, ANIO_ORO, ORO, ORO_NACIONAL, PAISES_ORO, ('PER', 'COL', 'BRA'))


def mineria_africa(P, A, dir_datos):
    return _mineria(P, A, dir_datos, ANIO_AFR, ORO_AFR, ORO_AFR_NACIONAL, PAISES_ORO_AFR, E_AFR)
