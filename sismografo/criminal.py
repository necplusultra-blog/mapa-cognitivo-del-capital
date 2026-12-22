"""La rama criminal de la producción capitalista: otras drogas, minerales de conflicto y trabajo forzado
(escenarios declarados; 4 dic. 2026).

Amplía `narco.py` (cocaína, sintéticos mexicanos, oro ilegal) con otras drogas, cobalto, coltán, diamantes, tala y
pesca ilegales (5 dic.) y trabajo forzado, para que el mapa cubra todas las ramas de la producción,
también las que la legalidad declara criminales (pedido de Pablo, 4 dic.).

Criterio (Pablo, 4 dic.): no hace falta un salario para que un trabajador sea productivo. El esclavo alimentado con
harina, agua y sopa instantánea recibe como «salario» el valor de esos medios de subsistencia; la mercancía que produce
es indistinguible en el mercado de la producida en una fábrica legal, y su venta realiza el plusvalor que contiene. Por
eso cuenta todo el trabajo sometido a un capital, con salario o sin él: asalariado, forzado, por deudas, en reparto de
la producción, obligado a vender a quien controla el territorio. Quedan fuera sólo los productores realmente
independientes (como los campesinos cocaleros por cuenta propia, decisión del 3 dic.), que forman valor sin plusvalor.

Para cada línea, escenarios bajo y alto:
  horas = trabajadores × horas anuales; horas sometidas = horas × parte sometida;
  plustrabajo producido = horas sometidas × e/(1 + e), con e bajo = mediana de los países productores medidos por
  ramas en la central (o la e mundial si no hay ninguno) y e alto = al menos 4 (salario reducido a la subsistencia);
  si hay un ingreso diario documentado, e = jornada × μ regional / ingreso − 1 cuando es mayor (superexplotación);
  valor nuevo = horas × μ̄ mundial (decisión de Pablo del 22 dic. 2026; con la μ mediana de los países productores, como
  contraste, en las columnas `_nac`); capital constante = ic/(1 − ic) × valor nuevo a precios de esos países (WIOD);
  renta = valor de venta − capital constante − valor nuevo (si es positiva), convertida en horas del mercado mundial
  con μ̄; si es negativa, valor cedido. El trabajo forzado en ramas legales no tiene precio de
  venta propio: se muestra, como referencia, la ganancia ilegal que estima la OIT, convertida con μ̄.

Todos los parámetros llevan su fuente o se rotulan como supuesto. Las sumas mezclan años (2021–2024; el valor de la pesca es de 2014, en dólares de 2024) y se comparan con
la masa mundial de plustrabajo de 2024.
"""
import functools
import os

import numpy as np
import pandas as pd

from sismografo.narco import _mu, _nac, CENTRAL, RAIZ, capital_constante

ANIO = 2024
E_ALTO = 4.0

# --- Precio de la madera en rollo por país (FAOSTAT, decisión de Pablo del 5 dic. 2026) ---------------------------
# Valor unitario de exportación de la madera en rollo industrial (valor / cantidad exportada, 2022–2024) de cada país
# productor, ponderado por su producción de 2024. Si un país exporta menos de 0,1 millones de m³ al año (Indonesia y
# Myanmar prohíben exportar trozas; Perú y Laos casi no exportan), su valor unitario no es representativo y se usa el
# del mercado mundial. El valor unitario de exportación es un precio en puerto (FOB): incluye el transporte hasta el
# puerto, de modo que sobrestima algo lo que se paga en el monte.
FAO_MADERA = os.path.join(RAIZ, 'datos_cache', 'fao', 'madera_rollo_industrial.csv')
M49 = {'BRA': '076', 'IDN': '360', 'COD': '180', 'PNG': '598', 'MMR': '104', 'PER': '604', 'CMR': '120', 'LAO': '418',
       'MOZ': '508', 'RUS': '643'}
ANIOS_PRECIO_MADERA = (2022, 2023, 2024)
UMBRAL_EXPORT_M3 = 0.1e6


def precio_madera():
    """(precio medio en USD/m³, producción mundial de 2024 en m³, tabla por país) o None si falta el archivo."""
    if not os.path.exists(FAO_MADERA): return None
    X = pd.read_csv(FAO_MADERA, dtype={'m49': str})
    def suma(m49, cod, anios):
        v = X[(X.m49 == m49) & (X.cod_elemento == cod) & X.anio.isin(anios)].valor
        return float(v.sum()) if len(v) else np.nan
    A = ANIOS_PRECIO_MADERA
    p_mundo = suma('001', 5922, A) * 1000 / suma('001', 5916, A)
    filas = []
    for iso, m in M49.items():
        q, v, prod = suma(m, 5916, A), suma(m, 5922, A) * 1000, suma(m, 5516, (ANIO,))
        rep = q == q and q / len(A) >= UMBRAL_EXPORT_M3
        filas.append(dict(pais=iso, produccion_m3=prod, export_m3_anual=q / len(A), valor_unitario_export=v / q if q else np.nan,
                          representativo=rep, precio_usado=v / q if rep else p_mundo))
    T = pd.DataFrame(filas); ok = T.produccion_m3 > 0
    precio = float((T.precio_usado[ok] * T.produccion_m3[ok]).sum() / T.produccion_m3[ok].sum())
    T['precio_medio_ponderado'] = precio; T['precio_mercado_mundial'] = p_mundo
    T['produccion_mundial_m3'] = suma('001', 5516, (ANIO,))
    return precio, float(T.produccion_mundial_m3.iloc[0]), T


# Capital constante transferido: sismografo.narco.capital_constante (composición técnica de la rama legal en WIOD).

# Cada línea: trabajadores, horas anuales y parte sometida (bajo, alto); países productores para μ y e; valor de venta
# (miles de millones de USD; None si no tiene precio propio) y lo apropiado según otra fuente (referencia).
# IPC-U de EE.UU., promedio anual: 313,689 (2024) / 236,736 (2014) (BLS); para llevar valores de 2014 a dólares de 2024
IPC_2024_2014 = 313.689 / 236.736

LINEAS = [
    # --- Drogas ---------------------------------------------------------------------------------------------------
    dict(id='cannabis', sector_wiod='A01', grupo='drogas', anio=2023,
         nombre='Cannabis ilegal', nombre_en='Illegal cannabis',
         trabajadores=(1.0e6, 2.5e6), horas=(1500, 2200), sometida=(0.30, 0.60),
         paises=('MEX', 'MAR', 'PRY', 'COL', 'ALB', 'NGA', 'USA', 'NLD'),
         valor=(68.0, 136.0),
         fuente='Valor: EE.UU., mercado no autorizado 40–72 mil M USD (103 mil M en total en 2023, 31 en tiendas legales; Whitney Economics, 2024); UE 13 mil M USD (12.100 M EUR en 2021; EMCDDA y Europol, 2024); resto del mundo × 1,3–1,6 (supuesto). Trabajadores: 1–2,5 M en el cultivo y el secado (supuesto: Marruecos, México, Paraguay, Colombia, Albania, Nigeria, cultivos de interior en EE.UU. y Europa). Parte sometida: jornaleros, cultivadores de interior traficados, aparceros (supuesto)'),
    dict(id='opiaceos', sector_wiod='A01', grupo='drogas', anio=2024,
         nombre='Opio, heroína y opioides sintéticos', nombre_en='Opium, heroin and synthetic opioids',
         trabajadores=(110e3, 150e3), horas=(2000, 2400), sometida=(0.30, 0.60),
         paises=('MMR', 'AFG', 'MEX', 'LAO'),
         valor=(46.0, 85.0),
         fuente='Cultivo 2024: Myanmar 45.200 ha y Afganistán 12.800 ha (UNODC, 2024a, 2024b), México y Laos 20–40 mil ha (supuesto); 1,17 empleos de tiempo completo por hectárea (Afganistán 2016: 235.100 empleos en 201.000 ha; UNODC, 2017) más laboratorios. Valor: EE.UU. heroína y fentanilo 30–45 mil M USD (heroína: 43 mil M en 2016; Midgette et al., 2019); UE 5,5–8 mil M (EMCDDA y Europol, 2019, 2024); resto × 1,3–1,6 (supuesto). El trabajo de los laboratorios mexicanos de fentanilo ya está en «Cocaína y sintéticos mexicanos»'),
    dict(id='meta_asia', sector_wiod='C20', grupo='drogas', anio=2024,
         nombre='Metanfetamina y ketamina de Asia oriental y sudoriental', nombre_en='Methamphetamine and ketamine from East and Southeast Asia',
         trabajadores=(20e3, 80e3), horas=(2500, 3000), sometida=(0.70, 1.00),
         paises=('MMR', 'THA', 'CHN', 'LAO'),
         valor=(20.0, 50.0),
         fuente='Mercado de la metanfetamina de Asia y el Pacífico: 30,3–61,4 mil M USD (UNODC, 2019); se descuenta la parte que ya entra en el factor del resto del mundo de la cocaína y los sintéticos mexicanos (supuesto). Incautaciones récord: 236 t en 2024 (UNODC-ROSEAP, 2025). Trabajadores de laboratorios y transporte en el Estado Shan y la región (supuesto)'),
    dict(id='captagon', sector_wiod='C20', grupo='drogas', anio=2024,
         nombre='Captagón (Siria y Líbano)', nombre_en='Captagon (Syria and Lebanon)',
         trabajadores=(5e3, 20e3), horas=(2500, 3000), sometida=(0.70, 1.00),
         paises=('SYR', 'LBN'),
         valor=(2.0, 10.0),
         fuente='Valor anual: más de 2 mil M USD tras la caída de Assad (estimaciones de la UNODC y de incautaciones) a unos 10 mil M (New Lines Institute, citado por AP, 2024); otras estimaciones llegan a 57 mil M. Trabajadores: supuesto'),
    dict(id='extasis', sector_wiod='C20', grupo='drogas', anio=2021,
         nombre='Éxtasis (MDMA)', nombre_en='Ecstasy (MDMA)',
         trabajadores=(2e3, 8e3), horas=(2000, 2500), sometida=(0.80, 1.00),
         paises=('NLD', 'BEL'),
         valor=(1.0, 3.0),
         fuente='UE: unos 600 M EUR al menudeo en 2021 (2 % de 31 mil M; EMCDDA y Europol, 2024); Europa es proveedora mundial de MDMA; resto del mundo × 1,5–4 (supuesto). Laboratorios en los Países Bajos y Bélgica (supuesto)'),
    dict(id='nuevas', sector_wiod='C20', grupo='drogas', anio=2024,
         nombre='Nuevas sintéticas: tusi, ketamina fuera de Asia, catinonas', nombre_en='New synthetics: tusi, ketamine outside Asia, cathinones',
         trabajadores=(5e3, 20e3), horas=(2000, 2500), sometida=(0.80, 1.00),
         paises=('COL', 'IND', 'CHN', 'NLD'),
         valor=(1.0, 5.0),
         fuente='Sin estimaciones publicadas del valor de mercado: supuesto. El tusi (mezcla de ketamina, MDMA y cafeína teñida de rosa) nació en Colombia y se extiende por Europa y EE.UU. (Fitzgerald, Abukahok y Palamar, 2025); la ketamina crece en Europa (UNODC, 2026)'),
    # --- Minerales de conflicto -----------------------------------------------------------------------------------
    dict(id='cobalto', sector_wiod='B', ingreso_diario=(9.0, 5.3), jornada=(9.5, 9.5), grupo='mineria', anio=2024,
         nombre='Cobalto y cobre artesanales (RDC)', nombre_en='Artisanal cobalt and copper (DRC)',
         trabajadores=(150e3, 255e3), horas=(2000, 2500), sometida=(0.50, 0.80),
         paises=('COD',),
         valor=(0.3, 1.5),
         fuente='Unos 200 mil trabajadores en la minería artesanal de cobre y cobalto de Katanga (Mongabay, 2024); el cobalto artesanal fue cerca del 2 % de la oferta de la RDC en 2024 (Cobalt Institute, 2025). Valor: supuesto. Parte sometida: negociantes, cooperativas que controlan los pozos, trabajo infantil (supuesto). Ingreso: unos 9 USD diarios en los sitios artesanales y una mediana un 41 % menor entre quienes sufren trabajo forzado; los trabajadores del cobalto trabajan 9,5 horas diarias (Departamento de Trabajo de EE.UU. e ICF, 2023)'),
    dict(id='coltan', sector_wiod='B', ingreso_diario=(5.15, 1.72), jornada=(8, 12), grupo='mineria', anio=2024,
         nombre='Coltán del este de la RDC', nombre_en='Coltan from eastern DRC',
         trabajadores=(15e3, 50e3), horas=(2200, 2600), sometida=(0.60, 0.90),
         paises=('COD', 'RWA'),
         valor=(0.07, 0.20), apropiado=(0.0096, 0.0096),
         fuente='Rubaya, bajo control del M23 desde abril de 2024: el M23 controla el comercio de unas 120 t de coltán al mes (Rubaya produce el 15 % del coltán mundial; Reuters, 2025b); el M23 recauda al menos 800 mil USD al mes (Grupo de Expertos de la ONU, 2024, informe de mitad de período); precio de referencia: 150 t exportadas por 6,6 M USD (Reuters, 2025a). Producción total del este de la RDC 1,5–4,5 mil t (supuesto). Trabajadores: supuesto. Ingreso: un excavador de Rubaya declaró que su jornada había subido al menos al triple, a 15.000 francos congoleños (5,15 USD), con el M23 (Reuters, 2025b); escenario alto: un tercio de esa cifra, 1,72 USD (supuesto: el pago anterior al M23); jornadas de 8 a 12 horas (Reuters, 2025b, informa de turnos de 12 horas)'),
    dict(id='diamantes', sector_wiod='B', grupo='mineria', anio=2024,
         nombre='Diamantes aluviales artesanales de contrabando', nombre_en='Smuggled artisanal alluvial diamonds',
         trabajadores=(0.5e6, 1.0e6), horas=(1500, 2200), sometida=(0.60, 0.90),
         paises=('COD', 'AGO', 'CAF', 'SLE', 'GIN', 'LBR'),
         valor=(0.5, 1.5), ingreso_diario=(3.0, 2.0), jornada=(8, 10),
         fuente='Entre 1 y 1,5 millones de excavadores artesanales de diamantes aluviales en el mundo, alrededor de un millón en África (Smillie, 2005, para la Diamond Development Initiative); hasta el 70 % de la producción de la RDC sería ilícita (Verité, s. f.); la República Centroafricana declara sólo unos 10 M USD al año (Proceso de Kimberley, 2025) aunque tiene 80–100 mil excavadores (Verité, s. f.). Trabajadores en canales ilegales o de contrabando: 0,5–1 millón, de la mitad de un millón a dos tercios de 1,5 millones (supuesto). Valor: supuesto. Parte sometida: excavadores financiados por «patrocinadores» que se quedan con la producción a cambio de comida y herramientas (Smillie, 2005). Superexplotación: los excavadores de Sierra Leona reciben 2–3 USD al día por jornadas de hasta 10 horas (Skrdlik y Dunn, 2022); 8–10 horas en los escenarios bajo y alto'),
    # --- Tala y pesca ilegales -----------------------------------------------------------------------------------
    dict(id='madera', grupo='extraccion', anio=2024,
         nombre='Tala ilegal', nombre_en='Illegal logging',
         trabajadores=(1.9e6, 3.8e6), horas=(1800, 2400), sometida=(0.40, 0.70),
         paises=('BRA', 'IDN', 'COD', 'PNG', 'MMR', 'PER', 'CMR', 'LAO', 'MOZ', 'RUS'),
         valor=(round(0.15 * 1.96e9 * 60 / 1e9, 1), round(0.30 * 1.96e9 * 120 / 1e9, 1)),   # respaldo si falta FAOSTAT
         parte_ilegal=(0.15, 0.30), sector_wiod='A02', tipo_renta='tierra',
         fuente='Valor de la madera en rollo de tala ilegal (desde el 5 dic. 2026, tarde): 15–30 % de la madera en rollo industrial extraída en 2024 (FAOSTAT, 2026) × el valor unitario de exportación de la madera en rollo industrial de los países productores en 2022–2024, ponderado por su producción (FAOSTAT, 2026; para Indonesia, Myanmar, Perú y Laos, que casi no exportan trozas, el del mercado mundial). Se resta el capital constante transferido (consumo intermedio de la silvicultura según WIOD). Antes se usaban 60–120 USD/m³ (supuesto) y, hasta el 5 dic., el valor de May (2017), 52–157 mil M USD de 2014, que es el 10–30 % del comercio mundial de productos forestales, incluidos los elaborados, y sobrestimaba la renta. La tala ilegal sería entre el 15 y el 30 % de la producción mundial de madera, y hasta el 90 % en algunos países tropicales; la silvicultura y la extracción de madera empleaban unos 12,7 millones de personas en 2011 (OIT, 2019). Trabajadores: 12,7 M × 15–30 % (supuesto de proporcionalidad). Parte sometida: motosierristas y cuadrillas de los madereros, contratistas y subcontratistas (supuesto). El trabajo forzado en la tala ya contado por la OIT puede solaparse con la línea de trabajo forzado'),
    dict(id='pesca', grupo='extraccion', anio=2024,
         nombre='Pesca ilegal, no declarada y no reglamentada', nombre_en='Illegal, unreported and unregulated fishing',
         trabajadores=(0.7e6, 2.0e6), horas=(2500, 3500), sometida=(0.60, 0.90),
         paises=('CHN', 'IDN', 'THA', 'VNM', 'KOR', 'PHL', 'SEN', 'PER'),
         valor=(round(15.5 * IPC_2024_2014, 1), round(36.4 * IPC_2024_2014, 1)), sector_wiod='A03', tipo_renta='tierra',
         fuente='Valor: 15,5–36,4 mil M USD al año, de alrededor de 2014 (May, 2017, no indica el año de los precios; se supone 2014), llevados a dólares de 2024 con el índice de precios al consumidor de EE.UU. (× 1,325, BLS); la pesca INDNR sería de 11 a 26 millones de toneladas al año, un 13–31 % de la captura en las pesquerías estudiadas (Agnew et al., 2009). La pesca de captura ocupa 33,6 millones de personas en 2022 (FAO, 2024). Trabajadores: tripulaciones de flotas industriales y semiindustriales INDNR y pescadores subordinados a armadores e intermediarios, 2–6 % de los pescadores (supuesto); se excluyen los pescadores realmente independientes. Jornadas largas en el mar (supuesto). Se resta el capital constante transferido (consumo intermedio de la pesca según WIOD). El trabajo forzado a bordo ya contado por la OIT puede solaparse con la línea de trabajo forzado'),
    # --- Trabajo forzado y trata fuera del narco -----------------------------------------------------------------
    dict(id='sexual', grupo='forzado', anio=2021,
         nombre='Explotación sexual comercial forzada', nombre_en='Forced commercial sexual exploitation',
         trabajadores=(6.3e6, 6.3e6), horas=(1500, 2500), sometida=(1.00, 1.00),
         paises=(), valor=None, apropiado=(172.6, 172.6),
         fuente='6,3 millones de víctimas (OIT, Walk Free y OIM, 2022); ganancias ilegales 172.600 M USD (OIT, 2024). Horas: supuesto. Se cuenta como trabajo productivo porque el tratante vende el servicio como capitalista (mismo criterio que los servicios de las empresas capitalistas); decisión pendiente de confirmar'),
    dict(id='forzado_privado', grupo='forzado', anio=2021,
         nombre='Trabajo forzado en industria, agricultura y servicios', nombre_en='Forced labour in industry, agriculture and services',
         trabajadores=(12.6e6, 14.5e6), horas=(2500, 3000), sometida=(1.00, 1.00),
         paises=(), valor=None, apropiado=(61.3, 61.3),
         fuente='17,3 millones de víctimas en la economía privada sin explotación sexual (OIT, Walk Free y OIM, 2022): industria ≈ 7,2 M, servicios ≈ 6,1 M, agricultura ≈ 2,4 M, trabajo doméstico ≈ 1,7 M (cálculo con las ganancias por víctima de OIT, 2024). Se excluye el trabajo doméstico (servicio pagado con renta, no con capital) y la mitad o una quinta parte de los servicios (mendicidad y delitos forzados, comercio). Ganancias ilegales sin trabajo doméstico: 61.300 M USD (OIT, 2024); la OIT sólo cuenta como ganancia ilegal el salario retenido, no todo el plusvalor'),
    dict(id='forzado_estatal', grupo='forzado', anio=2021,
         nombre='Trabajo forzado impuesto por el Estado que produce mercancías', nombre_en='State-imposed forced labour producing commodities',
         trabajadores=(3.9e6, 3.9e6), horas=(2500, 3000), sometida=(0.20, 0.50),
         paises=(), valor=None,
         fuente='3,9 millones de personas (OIT, Walk Free y OIM, 2022). Parte que produce mercancías vendidas con ganancia (trabajo penitenciario, programas de traslado de mano de obra, trabajadores enviados al extranjero): supuesto. Mismo criterio que las empresas estatales que venden mercancías con fines de lucro (decisión del 24 nov.)'),
]


def _cedido(r, mub, masa):
    """Valor cedido de las líneas de narco.py (oro): valor producido por todo el trabajo − valor de venta, si es positivo."""
    V, vp = getattr(r, 'valor_mmusd', np.nan), getattr(r, 'valor_producido_mmusd', np.nan)
    cc = getattr(r, 'capital_constante_mmusd', 0.0); cc = cc if cc == cc else 0.0
    Ce = max(cc + vp - V, 0.0) if V == V and vp == vp else 0.0
    nac = {k: getattr(r, k) for k in getattr(r, '_fields', ()) if '_nac_' in k}
    return dict(**nac, valor_cedido_mmusd=Ce, valor_cedido_mill_h=Ce * 1e9 / mub / 1e6, valor_cedido_pct_masa=Ce * 1e9 / mub / 1e6 / masa * 100)


def escenarios(P, A, dir_datos, previos=None):
    """Devuelve (E, Pa). `previos`: dict con los DataFrames de narco (cocaína), oro y oro_africa para el agregado."""
    mu = _mu(dir_datos)
    if mu is None: return pd.DataFrame(), pd.DataFrame()
    Q = P[P.variante == CENTRAL]
    c = A[(A.variante == CENTRAL) & (A.china == 'con China')].set_index('anio')
    g = Q[Q.anio == ANIO].set_index('pais'); m = mu.loc[ANIO].reindex(g.index); ok = m.notna()
    mub = float((m[ok] * g.horas_mill[ok]).sum() / g.horas_mill[ok].sum())
    masa = float(c.plustrabajo_mmh[ANIO]) * 1000
    e_mundo = float(c.e_horas[ANIO])
    mu_all = float(np.nanmedian(mu.loc[ANIO].values))
    # Economías de medición agregada (sin ramas): no sirven para la e baja (decisión de Pablo del 5 dic. 2026: criterio
    # A, sólo economías medidas por ramas; el criterio B, con los países productores de medición agregada, queda como
    # sensibilidad). Si ningún productor está medido por ramas, se usa la e mundial.
    agregadas = set(Q[Q.panel == 'agregado'].pais) if 'panel' in Q else set()
    pm = precio_madera()
    filas = []
    for L in LINEAS:
        q = Q[(Q.anio == ANIO) & Q.pais.isin(L['paises'])]
        esA = q[~q.pais.isin(agregadas)].e
        e0 = float(esA.median()) if len(esA) else e_mundo
        e0B = float(q.e.median()) if len(q) else e_mundo
        paises_e = ' '.join(sorted(q[~q.pais.isin(agregadas)].pais))
        mus = [mu.loc[ANIO].get(p, np.nan) for p in L['paises']]
        mu_reg = float(np.nanmedian(mus)) if np.isfinite(mus).any() else np.nan
        mu_l = mu_reg if mu_reg == mu_reg else mu_all
        # renta de la prohibición (drogas) o renta de la tierra usurpada (minería, tala y pesca; decisión de Pablo del 5 dic.)
        tipo_renta = L.get('tipo_renta') or {'drogas': 'prohibicion', 'mineria': 'tierra', 'extraccion': 'tierra'}.get(L['grupo'])
        for k, esc in ((0, 'bajo'), (1, 'alto')):
            H = L['trabajadores'][k] * L['horas'][k] / 1e6
            Hs = H * L['sometida'][k]
            # Superexplotación documentada (decisión de Pablo del 5 dic. 2026: no suponer explotación «normal» donde hay
            # pruebas de lo contrario): si se conoce el ingreso diario, e = valor producido en la jornada / ingreso − 1.
            e_doc = L['jornada'][k] * mu_l / L['ingreso_diario'][k] - 1 if L.get('ingreso_diario') else -np.inf
            e = max(e0, e_doc) if k == 0 else max(e0, E_ALTO, e_doc)
            eB = max(e0B, e_doc) if k == 0 else max(e0B, E_ALTO, e_doc)
            S = Hs * e / (1 + e)
            f = dict(linea=L['id'], grupo=L['grupo'], nombre=L['nombre'], nombre_en=L['nombre_en'], escenario=esc,
                     anio_datos=L['anio'], trabajadores=L['trabajadores'][k], horas_mill=H, horas_sometidas_mill=Hs, e=e,
                     e_documentada=e_doc if np.isfinite(e_doc) else np.nan, paises_e=paises_e,
                     plustrabajo_mill_h=S, pct_masa_mundial=S / masa * 100, mu_regional=mu_reg,
                     e_b=eB, plustrabajo_b_mill_h=Hs * eB / (1 + eB), tipo_renta=tipo_renta)
            if L.get('valor'):
                V = L['valor'][k]
                if L.get('parte_ilegal') and pm:
                    V = L['parte_ilegal'][k] * pm[1] * pm[0] / 1e9
                    f.update(precio_m3=pm[0], volumen_mundial_m3=pm[1], parte_ilegal=L['parte_ilegal'][k])
                vp = H * 1e6 * mub / 1e9                       # valor nuevo producido por todo el trabajo (μ̄ mundial)
                vpn = H * 1e6 * mu_l / 1e9                     # contraste: con la μ mediana de los países productores
                cc, ic, paises_ic = capital_constante(L['sector_wiod'], tuple(L['paises']), vpn) if L.get('sector_wiod') else (0.0, 0.0, ())
                dif = V - cc - vp
                R = max(dif, 0.0); Rh = R * 1e9 / mub / 1e6; difn = V - cc - vpn
                # Valor cedido (decisión de Pablo del 5 dic. 2026): si el valor de las horas trabajadas supera lo que se
                # obtiene por la mercancía, la diferencia es valor transferido fuera de los productores
                Ce = max(-dif, 0.0); Ceh = Ce * 1e9 / mub / 1e6
                f.update(_nac(max(difn, 0.0), max(-difn, 0.0), mub, masa), valor_producido_nac_mmusd=vpn)
                f.update(valor_mmusd=V, capital_constante_mmusd=cc, parte_consumo_intermedio=ic,
                         paises_consumo_intermedio=' '.join(paises_ic), valor_producido_mmusd=vp,
                         renta_mmusd=R, renta_mill_h=Rh, renta_pct_masa=Rh / masa * 100,
                         valor_cedido_mmusd=Ce, valor_cedido_mill_h=Ceh, valor_cedido_pct_masa=Ceh / masa * 100)
            else:
                f.update(renta_mmusd=0.0, renta_mill_h=0.0, renta_pct_masa=0.0)
            if L.get('apropiado'):
                ap = L['apropiado'][k]; f.update(apropiado_mmusd=ap, apropiado_mill_h=ap * 1e9 / mub / 1e6,
                                                 apropiado_pct_masa=ap * 1e9 / mub / 1e6 / masa * 100)
            filas.append(f)
    E = pd.DataFrame(filas)
    # Líneas anteriores (narco.py), para el agregado de la rama criminal
    previos = previos or {}
    extra = []
    for clave, nombre, nombre_en, grupo in (('narco', 'Cocaína y sintéticos mexicanos', 'Cocaine and Mexican synthetics', 'drogas'),
                                             ('oro', 'Oro ilegal de América del Sur', 'Illegal gold from South America', 'mineria'),
                                             ('oro_africa', 'Oro no declarado de África', 'Undeclared gold from Africa', 'mineria')):
        D = previos.get(clave)
        if D is None or D.empty: continue
        for r in D.itertuples():
            extra.append(dict(linea=clave, grupo=grupo, nombre=nombre, nombre_en=nombre_en, escenario=r.escenario,
                              anio_datos=int(r.anio), plustrabajo_mill_h=r.plustrabajo_mill_h,
                              pct_masa_mundial=r.plustrabajo_mill_h / masa * 100,
                              renta_mmusd=r.renta_mmusd, renta_mill_h=r.renta_mill_h, renta_pct_masa=r.renta_mill_h / masa * 100,
                              tipo_renta='prohibicion' if grupo == 'drogas' else 'tierra',
                              e_b=getattr(r, 'e', np.nan), plustrabajo_b_mill_h=r.plustrabajo_mill_h,
                              **_cedido(r, mub, masa), previo=True))
    if extra:
        E = pd.concat([pd.DataFrame(extra), E.assign(previo=False)], ignore_index=True)
    # Agregados: rama criminal (drogas, minería, explotación sexual forzada) y trabajo forzado en ramas legales
    tot = []
    for esc in ('bajo', 'alto'):
        X = E[E.escenario == esc]
        for clave, nombre, nombre_en, mask in (
                ('total_criminal', 'Rama criminal: drogas, minería, tala y pesca ilegales y explotación sexual forzada',
                 'Criminal branch: drugs, illegal mining, logging and fishing, and forced sexual exploitation',
                 X.grupo.isin(['drogas', 'mineria', 'extraccion']) | (X.linea == 'sexual')),
                ('total_forzado_legal', 'Trabajo forzado en ramas legales (privado y estatal)',
                 'Forced labour in legal branches (private and state)', X.linea.isin(['forzado_privado', 'forzado_estatal'])),
                ('total_todo', 'Total', 'Total', X.linea.notna())):
            Y = X[mask]
            S = float(Y.plustrabajo_mill_h.sum()); Rh = float(Y.renta_mill_h.fillna(0).sum())
            SB = float(Y.plustrabajo_b_mill_h.fillna(Y.plustrabajo_mill_h).sum())
            Ceh = float(Y.valor_cedido_mill_h.fillna(0).sum()) if 'valor_cedido_mill_h' in Y else 0.0
            por_tipo = {f'renta_{t}_mill_h': float(Y[Y.tipo_renta == t].renta_mill_h.fillna(0).sum()) for t in ('prohibicion', 'tierra')}
            nac = {}
            for q in ('renta', 'valor_cedido'):
                h = float(Y[f'{q}_nac_mill_h'].fillna(0).sum()); nac[f'{q}_nac_mill_h'] = h; nac[f'{q}_nac_pct_masa'] = h / masa * 100
                nac[f'{q}_nac_mmusd'] = float(Y[f'{q}_nac_mmusd'].fillna(0).sum())
            for t in ('prohibicion', 'tierra'):
                nac[f'renta_{t}_nac_mmusd'] = float(Y[Y.tipo_renta == t].renta_nac_mmusd.fillna(0).sum())
                nac[f'renta_{t}_nac_pct_masa'] = float(Y[Y.tipo_renta == t].renta_nac_mill_h.fillna(0).sum()) / masa * 100
            tot.append(dict(**nac, linea=clave, grupo='total', nombre=nombre, nombre_en=nombre_en, escenario=esc, anio_datos=ANIO,
                            plustrabajo_mill_h=S, pct_masa_mundial=S / masa * 100, renta_mill_h=Rh,
                            renta_mmusd=float(Y.renta_mmusd.fillna(0).sum()), renta_pct_masa=Rh / masa * 100,
                            productivo_pct_masa=(S + Rh) / masa * 100,
                            plustrabajo_b_mill_h=SB, pct_masa_b=SB / masa * 100,
                            valor_cedido_mmusd=float(Y.valor_cedido_mmusd.fillna(0).sum()) if 'valor_cedido_mmusd' in Y else 0.0,
                            valor_cedido_mill_h=Ceh, valor_cedido_pct_masa=Ceh / masa * 100,
                            **{k: v for k, v in por_tipo.items()}, **{k.replace('_mill_h', '_pct_masa'): v / masa * 100 for k, v in por_tipo.items()},
                            previo=False))
    E = pd.concat([E, pd.DataFrame(tot)], ignore_index=True)
    E['mu_mundial'] = mub; E['masa_mundial_mill_h'] = masa; E['anio_masa'] = ANIO
    # referencia: crecimiento de la masa neta mundial entre 2018 y el último año (millones de horas)
    fin = int(c.index.max())
    if 'plustrabajo_neto_mmh' in c and 2018 in c.index:
        E['crec_neto_mill_h'] = (float(c.plustrabajo_neto_mmh[fin]) - float(c.plustrabajo_neto_mmh[2018])) * 1000
        E['anio_fin'] = fin
    Pa = pd.DataFrame([dict(linea=L['id'], nombre=L['nombre'], trabajadores_bajo=L['trabajadores'][0], trabajadores_alto=L['trabajadores'][1],
                            horas_bajo=L['horas'][0], horas_alto=L['horas'][1], parte_sometida_bajo=L['sometida'][0],
                            parte_sometida_alto=L['sometida'][1],
                            valor_bajo=(L['valor'] or (None, None))[0] if L.get('valor') else None,
                            valor_alto=L['valor'][1] if L.get('valor') else None,
                            paises=' '.join(L['paises']), fuente=L['fuente']) for L in LINEAS])
    return E, Pa


# --- Serie temporal 2016–2024 (4 dic. 2026) --------------------------------------------------------------------------
# Primera serie de la rama criminal. Sólo cambian, año a año, las líneas que tienen datos anuales o periódicos
# comparables; las demás quedan en su nivel de 2024 (se declara en el sitio):
#   · trabajo forzado y explotación sexual forzada: estimaciones mundiales de la OIT de 2016 y 2021 (comparables entre
#     sí; la de 2012 usa otro método), interpoladas en línea recta y mantenidas en 2022–2024 (no hay estimación nueva);
#     la e baja de cada año es la e mundial de la estimación central de ese año;
#   · cocaína (y sintéticos mexicanos, en la misma línea): superficie de coca de Colombia, Perú y Bolivia;
#   · opiáceos: superficie de amapola de Afganistán y Myanmar (México y Laos, constantes).
# Captagón, éxtasis, nuevas sintéticas, cobalto, coltán, diamantes, tala y pesca ilegales: nivel de 2024 (el
# cannabis sigue a los usuarios de la UNODC y la metanfetamina asiática a las incautaciones, desde el 5 dic.) (el oro sigue la producción de Perú y las importaciones de los Emiratos, y su precio).
SERIE_ANIOS = list(range(2016, 2025))
VICTIMAS_OIT = {  # millones de personas: privado sin explotación sexual, explotación sexual, impuesto por el Estado
    2016: (16.0, 4.8, 4.1),   # OIT y Walk Free (2017)
    2021: (17.3, 6.3, 3.9),   # OIT, Walk Free y OIM (2022)
}
COCA_HA = {  # Colombia (UNODC-SIMCI), Perú (UNODC y DEVIDA; DEVIDA desde 2018), Bolivia (UNODC)
    2016: (146000, 43900, 23100), 2017: (171000, 49900, 24500), 2018: (169000, 54134, 23100),
    2019: (154000, 54655, 25500), 2020: (143000, 61777, 29400), 2021: (204000, 80681, 30500),
    2022: (230000, 95008, 29900), 2023: (253000, 92784, 31000), 2024: (261000, 89755, 31000),  # Bolivia 2024: igual a 2023
}
AMAPOLA_HA = {  # Afganistán, Myanmar (UNODC); Myanmar 2016 sin encuesta: interpolado entre 2015 (55.500) y 2017
    2016: (201000, 48000), 2017: (328000, 41000), 2018: (263000, 37300), 2019: (163000, 33100), 2020: (224000, 29500),
    2021: (177000, 30200), 2022: (233000, 40100), 2023: (10800, 47100), 2024: (12800, 45200),
}
AMAPOLA_RESTO = 30000  # México y Laos, constantes (centro del supuesto de LINEAS)
# Oro ilegal (5 dic.): índices de volumen como aproximación del trabajo, y precio para el valor y la renta.
#   América del Sur: oro ilegal exportado por el Perú (IPE): 92 t en 2024, casi 20 % más que en 2023 y tres veces lo de
#   una década antes; interpolación logarítmica 2014–2023.
#   África: oro introducido de contrabando en los Emiratos Árabes Unidos (Swissaid, 2024): 234 t en 2020, 405 t en 2022,
#   «más del doble» que en 2012; interpolación logarítmica 2012–2020 y lineal 2020–2022; 2023–2024 = 2022 (sin dato).
ORO_PERU_T = {2014: 92 / 3, 2023: 92 / 1.19, 2024: 92}
ORO_UAE_T = {2012: 405 / 2.2, 2020: 234, 2022: 405}
PRECIO_ORO = {2016: 1251, 2017: 1257, 2018: 1269, 2019: 1393, 2020: 1770, 2021: 1799, 2022: 1800, 2023: 1941, 2024: 2386}  # USD/oz, promedio anual (LBMA)


# Cannabis: personas que usaron cannabis en el último año, millones (UNODC, Informe Mundial sobre las Drogas de cada año:
# 2018 para 2016, 2019 para 2017, …, 2025 para 2023); 2024 = 2023. Índice del volumen del mercado y del trabajo.
USUARIOS_CANNABIS = {2016: 192, 2017: 188, 2018: 192, 2019: 200, 2020: 209, 2021: 219, 2022: 228, 2023: 244, 2024: 244}
# Metanfetamina de Asia oriental y sudoriental: incautaciones en toneladas (UNODC-ROSEAP, informes anuales de drogas
# sintéticas; 2016 ≈ 172 t / 2,8, «casi el triple» en cinco años, según UNODC-ROSEAP 2022). Índice del volumen.
INCAUT_META = {2016: 61, 2017: 82, 2018: 126, 2019: 142, 2020: 170, 2021: 172, 2022: 151, 2023: 190, 2024: 236}
# IPC-U de EE.UU., promedio anual (BLS): para llevar a dólares de cada año el valor de las drogas de 2024
IPC = {2016: 240.007, 2017: 245.120, 2018: 251.107, 2019: 255.657, 2020: 258.811, 2021: 270.970, 2022: 292.655,
       2023: 304.702, 2024: 313.689}


def _interp_log(d, y):
    ks = sorted(d)
    if y in d: return d[y]
    if y < ks[0]: return d[ks[0]]
    if y > ks[-1]: return d[ks[-1]]
    a = max(k for k in ks if k < y); b = min(k for k in ks if k > y)
    return d[a] * (d[b] / d[a]) ** ((y - a) / (b - a))


def _idx_oro_latam(y): return _interp_log(ORO_PERU_T, y) / ORO_PERU_T[2024]


def _idx_oro_africa(y):
    if 2020 < y < 2022: v = ORO_UAE_T[2020] + (ORO_UAE_T[2022] - ORO_UAE_T[2020]) * (y - 2020) / 2
    else: v = _interp_log(ORO_UAE_T, y)
    return v / ORO_UAE_T[2022]


def _victimas(y):
    a, b = VICTIMAS_OIT[2016], VICTIMAS_OIT[2021]
    if y <= 2016: return a
    if y >= 2021: return b
    t = (y - 2016) / 5
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def serie(E, A, P=None, dir_datos=None, previos=None):
    """Serie 2016–2024 del plustrabajo producido por la rama criminal y el trabajo forzado (escenarios bajo y alto)."""
    if E is None or E.empty: return pd.DataFrame()
    c = A[(A.variante == CENTRAL) & (A.china == 'con China')].set_index('anio')
    previos = previos or {}
    from sismografo import narco as _n
    mu = _mu(dir_datos) if dir_datos else None
    def mub(y):  # μ̄ del año: PIB por hora ponderado por las horas productivas de la central
        if mu is None or P is None or y not in mu.index: return None
        g = P[(P.variante == CENTRAL) & (P.anio == y)].set_index('pais'); m = mu.loc[y].reindex(g.index); ok = m.notna()
        return float((m[ok] * g.horas_mill[ok]).sum() / g.horas_mill[ok].sum()) if ok.any() else None
    def mureg(y, paises):
        if mu is None or y not in mu.index: return None
        v = [mu.loc[y].get(p, np.nan) for p in paises]
        return float(np.nanmedian(v)) if np.isfinite(v).any() else None
    L = {l['id']: l for l in LINEAS}
    coca_base = sum(COCA_HA[2023]); amap_base = sum(AMAPOLA_HA[2024]) + AMAPOLA_RESTO
    filas = []
    for esc, k in (('bajo', 0), ('alto', 1)):
        X = E[E.escenario == esc].set_index('linea')
        S24 = X.plustrabajo_mill_h
        fijo_drogas = float(S24.reindex(['captagon', 'extasis', 'nuevas']).fillna(0).sum())
        R24 = X.renta_mmusd if 'renta_mmusd' in X else pd.Series(dtype=float)   # renta de 2024 por línea (mil M USD)
        fijo_mineria = float(S24.reindex(['cobalto', 'coltan', 'diamantes']).fillna(0).sum())
        fijo_extraccion = float(S24.reindex(['madera', 'pesca']).fillna(0).sum())
        oro = {}
        for clave, paises, idx in (('oro', _n.PAISES_ORO, _idx_oro_latam), ('oro_africa', _n.PAISES_ORO_AFR, _idx_oro_africa)):
            D = previos.get(clave)
            r = D[D.escenario == esc].iloc[0] if D is not None and not D.empty else None
            oro[clave] = (r, paises, idx, float(S24.get(clave, 0)), mureg(ANIO, paises))
        for y in SERIE_ANIOS:
            if y not in c.index: continue
            e_y = float(c.e_horas[y]); e = e_y if k == 0 else max(e_y, E_ALTO)
            fe = e / (1 + e)
            pr, sx, st = _victimas(y)
            frac_priv = L['forzado_privado']['trabajadores'][k] / 17.3e6     # parte productiva del trabajo forzado privado
            S_priv = pr * 1e6 * frac_priv * L['forzado_privado']['horas'][k] / 1e6 * fe
            S_sex = sx * 1e6 * L['sexual']['horas'][k] / 1e6 * fe
            S_est = st * 1e6 * L['forzado_estatal']['sometida'][k] * L['forzado_estatal']['horas'][k] / 1e6 * fe
            S_coca = float(S24.get('narco', 0)) * sum(COCA_HA[y]) / coca_base
            S_opi = float(S24.get('opiaceos', 0)) * (sum(AMAPOLA_HA[y]) + AMAPOLA_RESTO) / amap_base
            i_coca = sum(COCA_HA[y]) / coca_base; i_opi = (sum(AMAPOLA_HA[y]) + AMAPOLA_RESTO) / amap_base
            i_can = USUARIOS_CANNABIS[y] / USUARIOS_CANNABIS[ANIO]; i_met = INCAUT_META[y] / INCAUT_META[ANIO]
            S_can = float(S24.get('cannabis', 0)) * i_can
            S_met = float(S24.get('meta_asia', 0)) * i_met
            drogas = S_coca + S_opi + S_can + S_met + fijo_drogas
            # renta de las drogas por año: renta de 2024 de cada línea × índice de volumen × precios (IPC de EE.UU.)
            # (los opiáceos, no: tras la prohibición de los talibanes en 2023 el precio del opio subió en lugar de caer el valor)
            idx = {'narco': i_coca, 'cannabis': i_can, 'meta_asia': i_met}
            R_dro = sum(float(R24.get(l, 0) or 0) * idx.get(l, 1.0) for l in ('narco', 'opiaceos', 'cannabis', 'meta_asia', 'captagon', 'extasis', 'nuevas')) * IPC[y] / IPC[ANIO]
            S_oro, R_oro_usd, R_oro_h, R_oro_nac, C_oro = {}, 0.0, 0.0, 0.0, 0.0
            mb = mub(y); mb24 = mub(ANIO)
            for clave, (r, paises, idx, s24, mr24) in oro.items():
                i = idx(y); S_oro[clave] = s24 * i
                if r is not None and mb and mr24:
                    V = float(r.valor_mmusd) * i * PRECIO_ORO[y] / PRECIO_ORO[ANIO]
                    mr = mureg(y, paises) or mr24
                    VP = float(r.valor_producido_mmusd) * i * mb / mb24                              # μ̄ mundial de cada año
                    VPn = float(r.valor_producido_nac_mmusd) * i * mr / mr24                         # contraste nacional
                    CC = float(getattr(r, 'capital_constante_mmusd', 0.0) or 0.0) * i * mr / mr24   # proporcional al valor nuevo
                    R_oro_nac += max(V - CC - VPn, 0.0); C_oro += max(CC + VP - V, 0.0)
                    R = max(V - CC - VP, 0.0); R_oro_usd += R; R_oro_h += R * 1e9 / mb / 1e6
            R_dro_h = R_dro * 1e9 / mb / 1e6 if mb else np.nan
            mineria = fijo_mineria + sum(S_oro.values())
            total = drogas + mineria + fijo_extraccion + S_sex + S_priv + S_est
            masa = float(c.plustrabajo_mmh[y]) * 1000
            filas.append(dict(anio=y, escenario=esc, e=e, drogas_mill_h=drogas, cocaina_mill_h=S_coca, opiaceos_mill_h=S_opi,
                              cannabis_mill_h=S_can, meta_asia_mill_h=S_met,
                              renta_drogas_mmusd=R_dro, renta_drogas_mill_h=R_dro_h, renta_drogas_pct_masa=R_dro_h / masa * 100,
                              renta_mill_h=R_dro_h + R_oro_h, usuarios_cannabis_mill=USUARIOS_CANNABIS[y], incautaciones_meta_t=INCAUT_META[y],
                              mineria_mill_h=mineria, extraccion_mill_h=fijo_extraccion, oro_latam_mill_h=S_oro.get('oro', 0.0), oro_africa_mill_h=S_oro.get('oro_africa', 0.0),
                              renta_oro_nac_mmusd=R_oro_nac, valor_cedido_oro_mmusd=C_oro, valor_cedido_oro_mill_h=C_oro * 1e9 / mb / 1e6 if mb else np.nan, valor_cedido_oro_pct_masa=C_oro * 1e9 / mb / 1e6 / masa * 100 if mb else np.nan,
                              renta_oro_mmusd=R_oro_usd, renta_oro_mill_h=R_oro_h, renta_oro_pct_masa=R_oro_h / masa * 100,
                              precio_oro=PRECIO_ORO[y], indice_oro_latam=_idx_oro_latam(y), indice_oro_africa=_idx_oro_africa(y),
                              sexual_mill_h=S_sex, forzado_legal_mill_h=S_priv + S_est,
                              total_mill_h=total, masa_mundial_mill_h=masa, pct_masa_mundial=total / masa * 100,
                              # la rama criminal propiamente tal (sin el trabajo forzado en ramas legales) y la masa central con ella
                              rama_mill_h=total - S_priv - S_est, rama_pct_masa=(total - S_priv - S_est) / masa * 100,
                              masa_con_rama_mill_h=masa + total - S_priv - S_est, masa_con_todo_mill_h=masa + total,
                              victimas_privado_mill=pr, victimas_sexual_mill=sx, victimas_estado_mill=st,
                              coca_ha=sum(COCA_HA[y]), amapola_ha=sum(AMAPOLA_HA[y]) + AMAPOLA_RESTO))
    return pd.DataFrame(filas)
