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
"""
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
# El fentanilo y los opioides, la marihuana, la heroína y la producción de sintéticos fuera de México quedan fuera.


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
        x = Q[(Q.pais == p) & (Q.anio == y)]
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
        # valor producido por el trabajo productivo, en dólares, con la μ de cada país productor
        valor_prod = sum(h_prod[p] * 1e6 * float(mu.loc[ANIO].get(p, mub)) for p in h_prod) / 1e9
        renta = max(menudeo - valor_prod, 0.0)
        renta_h = renta * 1e9 / mub / 1e6                                             # millones de horas del mercado mundial
        f = dict(escenario=esc, anio=ANIO, horas_productivas_mill=H, plustrabajo_mill_h=S, e_media=S / (H - S) if H > S else np.nan,
                 pct_masa_mundial=S / masa * 100, menudeo_mmusd=menudeo, valor_producido_mmusd=valor_prod,
                 renta_mmusd=renta, mu_mundial=mub, renta_mill_h=renta_h, renta_pct_masa=renta_h / masa * 100,
                 productivo_mill_h=S + renta_h, productivo_pct_masa=(S + renta_h) / masa * 100,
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
