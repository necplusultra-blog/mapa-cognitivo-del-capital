"""La rama criminal de la producción capitalista: otras drogas, minerales de conflicto y trabajo forzado
(escenarios declarados; 4 dic. 2026).

Amplía `narco.py` (cocaína, sintéticos mexicanos, oro ilegal) para que el mapa cubra todas las ramas de la producción,
también las que la legalidad declara criminales (pedido de Pablo, 4 dic.).

Criterio (Pablo, 4 dic.): no hace falta un salario para que un trabajador sea productivo. El esclavo alimentado con
harina, agua y sopa instantánea recibe como «salario» el valor de esos medios de subsistencia; la mercancía que produce
es indistinguible en el mercado de la producida en una fábrica legal, y su venta realiza el plusvalor que contiene. Por
eso cuenta todo el trabajo sometido a un capital, con salario o sin él: asalariado, forzado, por deudas, en reparto de
la producción, obligado a vender a quien controla el territorio. Quedan fuera sólo los productores realmente
independientes (como los campesinos cocaleros por cuenta propia, decisión del 3 dic.), que forman valor sin plusvalor.

Para cada línea, escenarios bajo y alto:
  horas = trabajadores × horas anuales; horas sometidas = horas × parte sometida;
  plustrabajo producido = horas sometidas × e/(1 + e), con e bajo = mediana de los países productores en la central
  (o la e mundial si no hay ninguno) y e alto = al menos 4 (salario reducido a la subsistencia);
  valor producido = horas × μ mediana de los países productores; renta = valor de venta − valor producido (si es
  positiva), convertida en horas del mercado mundial con μ̄. El trabajo forzado en ramas legales no tiene precio de
  venta propio: se muestra, como referencia, la ganancia ilegal que estima la OIT, convertida con μ̄.

Todos los parámetros llevan su fuente o se rotulan como supuesto. Las sumas mezclan años (2021–2024) y se comparan con
la masa mundial de plustrabajo de 2024.
"""
import numpy as np
import pandas as pd

from sismografo.narco import _mu, CENTRAL

ANIO = 2024
E_ALTO = 4.0

# Cada línea: trabajadores, horas anuales y parte sometida (bajo, alto); países productores para μ y e; valor de venta
# (miles de millones de USD; None si no tiene precio propio) y lo apropiado según otra fuente (referencia).
LINEAS = [
    # --- Drogas ---------------------------------------------------------------------------------------------------
    dict(id='cannabis', grupo='drogas', anio=2023,
         nombre='Cannabis ilegal', nombre_en='Illegal cannabis',
         trabajadores=(1.0e6, 2.5e6), horas=(1500, 2200), sometida=(0.30, 0.60),
         paises=('MEX', 'MAR', 'PRY', 'COL', 'ALB', 'NGA', 'USA', 'NLD'),
         valor=(68.0, 136.0),
         fuente='Valor: EE.UU., mercado no autorizado 40–72 mil M USD (103 mil M en total en 2023, 31 en tiendas legales; Whitney Economics, 2024); UE 13 mil M USD (12.100 M EUR en 2021; EMCDDA y Europol, 2024); resto del mundo × 1,3–1,6 (supuesto). Trabajadores: 1–2,5 M en el cultivo y el secado (supuesto: Marruecos, México, Paraguay, Colombia, Albania, Nigeria, cultivos de interior en EE.UU. y Europa). Parte sometida: jornaleros, cultivadores de interior traficados, aparceros (supuesto)'),
    dict(id='opiaceos', grupo='drogas', anio=2024,
         nombre='Opio, heroína y opioides sintéticos', nombre_en='Opium, heroin and synthetic opioids',
         trabajadores=(110e3, 150e3), horas=(2000, 2400), sometida=(0.30, 0.60),
         paises=('MMR', 'AFG', 'MEX', 'LAO'),
         valor=(46.0, 85.0),
         fuente='Cultivo 2024: Myanmar 45.200 ha y Afganistán 12.800 ha (UNODC, 2024a, 2024b), México y Laos 20–40 mil ha (supuesto); 1,17 empleos de tiempo completo por hectárea (Afganistán 2016: 235.100 empleos en 201.000 ha; UNODC, 2017) más laboratorios. Valor: EE.UU. heroína y fentanilo 30–45 mil M USD (heroína: 43 mil M en 2016; Midgette et al., 2019); UE 5,5–8 mil M (EMCDDA y Europol, 2019, 2024); resto × 1,3–1,6 (supuesto). El trabajo de los laboratorios mexicanos de fentanilo ya está en «Cocaína y sintéticos mexicanos»'),
    dict(id='meta_asia', grupo='drogas', anio=2024,
         nombre='Metanfetamina y ketamina de Asia oriental y sudoriental', nombre_en='Methamphetamine and ketamine from East and Southeast Asia',
         trabajadores=(20e3, 80e3), horas=(2500, 3000), sometida=(0.70, 1.00),
         paises=('MMR', 'THA', 'CHN', 'LAO'),
         valor=(20.0, 50.0),
         fuente='Mercado de la metanfetamina de Asia y el Pacífico: 30,3–61,4 mil M USD (UNODC, 2019); se descuenta la parte que ya entra en el factor del resto del mundo de la cocaína y los sintéticos mexicanos (supuesto). Incautaciones récord: 236 t en 2024 (UNODC-ROSEAP, 2025). Trabajadores de laboratorios y transporte en el Estado Shan y la región (supuesto)'),
    dict(id='captagon', grupo='drogas', anio=2024,
         nombre='Captagón (Siria y Líbano)', nombre_en='Captagon (Syria and Lebanon)',
         trabajadores=(5e3, 20e3), horas=(2500, 3000), sometida=(0.70, 1.00),
         paises=('SYR', 'LBN'),
         valor=(2.0, 10.0),
         fuente='Valor anual: más de 2 mil M USD tras la caída de Assad (estimaciones de la UNODC y de incautaciones) a unos 10 mil M (New Lines Institute, citado por AP, 2024); otras estimaciones llegan a 57 mil M. Trabajadores: supuesto'),
    dict(id='extasis', grupo='drogas', anio=2021,
         nombre='Éxtasis (MDMA)', nombre_en='Ecstasy (MDMA)',
         trabajadores=(2e3, 8e3), horas=(2000, 2500), sometida=(0.80, 1.00),
         paises=('NLD', 'BEL'),
         valor=(1.0, 3.0),
         fuente='UE: unos 600 M EUR al menudeo en 2021 (2 % de 31 mil M; EMCDDA y Europol, 2024); Europa es proveedora mundial de MDMA; resto del mundo × 1,5–4 (supuesto). Laboratorios en los Países Bajos y Bélgica (supuesto)'),
    dict(id='nuevas', grupo='drogas', anio=2024,
         nombre='Nuevas sintéticas: tusi, ketamina fuera de Asia, catinonas', nombre_en='New synthetics: tusi, ketamine outside Asia, cathinones',
         trabajadores=(5e3, 20e3), horas=(2000, 2500), sometida=(0.80, 1.00),
         paises=('COL', 'IND', 'CHN', 'NLD'),
         valor=(1.0, 5.0),
         fuente='Sin estimaciones publicadas del valor de mercado: supuesto. El tusi (mezcla de ketamina, MDMA y cafeína teñida de rosa) nació en Colombia y se extiende por Europa y EE.UU. (Fitzgerald, Abukahok y Palamar, 2025); la ketamina crece en Europa (UNODC, 2026)'),
    # --- Minerales de conflicto -----------------------------------------------------------------------------------
    dict(id='cobalto', grupo='mineria', anio=2024,
         nombre='Cobalto y cobre artesanales (RDC)', nombre_en='Artisanal cobalt and copper (DRC)',
         trabajadores=(150e3, 255e3), horas=(2000, 2500), sometida=(0.50, 0.80),
         paises=('COD',),
         valor=(0.3, 1.5),
         fuente='Unos 200 mil trabajadores en la minería artesanal de cobre y cobalto de Katanga (Mongabay, 2024); el cobalto artesanal fue cerca del 2 % de la oferta de la RDC en 2024 (Cobalt Institute, 2025). Valor: supuesto. Parte sometida: negociantes, cooperativas que controlan los pozos, trabajo infantil (supuesto)'),
    dict(id='coltan', grupo='mineria', anio=2024,
         nombre='Coltán del este de la RDC', nombre_en='Coltan from eastern DRC',
         trabajadores=(15e3, 50e3), horas=(2200, 2600), sometida=(0.60, 0.90),
         paises=('COD', 'RWA'),
         valor=(0.07, 0.20), apropiado=(0.0096, 0.0096),
         fuente='Rubaya, bajo control del M23 desde abril de 2024: unas 120 t de coltán al mes, 15 % del coltán mundial; el M23 recauda al menos 800 mil USD al mes (Grupo de Expertos de la ONU, 2024); precio de referencia: 150 t exportadas por 6,6 M USD (Reuters, 2025). Producción total del este de la RDC 1,5–4,5 mil t (supuesto). Trabajadores: supuesto'),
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
    filas = []
    for L in LINEAS:
        es = Q[(Q.anio == ANIO) & Q.pais.isin(L['paises'])].e
        e0 = float(es.median()) if len(es) else e_mundo
        mus = [mu.loc[ANIO].get(p, np.nan) for p in L['paises']]
        mu_reg = float(np.nanmedian(mus)) if np.isfinite(mus).any() else np.nan
        for k, esc in ((0, 'bajo'), (1, 'alto')):
            H = L['trabajadores'][k] * L['horas'][k] / 1e6
            Hs = H * L['sometida'][k]
            e = e0 if k == 0 else max(e0, E_ALTO)
            S = Hs * e / (1 + e)
            f = dict(linea=L['id'], grupo=L['grupo'], nombre=L['nombre'], nombre_en=L['nombre_en'], escenario=esc,
                     anio_datos=L['anio'], trabajadores=L['trabajadores'][k], horas_mill=H, horas_sometidas_mill=Hs, e=e,
                     plustrabajo_mill_h=S, pct_masa_mundial=S / masa * 100, mu_regional=mu_reg)
            if L.get('valor'):
                V = L['valor'][k]; vp = H * 1e6 * (mu_reg if mu_reg == mu_reg else mu_all) / 1e9
                R = max(V - vp, 0.0); Rh = R * 1e9 / mub / 1e6
                f.update(valor_mmusd=V, valor_producido_mmusd=vp, renta_mmusd=R, renta_mill_h=Rh, renta_pct_masa=Rh / masa * 100)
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
                              previo=True))
    if extra:
        E = pd.concat([pd.DataFrame(extra), E.assign(previo=False)], ignore_index=True)
    # Agregados: rama criminal (drogas, minería, explotación sexual forzada) y trabajo forzado en ramas legales
    tot = []
    for esc in ('bajo', 'alto'):
        X = E[E.escenario == esc]
        for clave, nombre, nombre_en, mask in (
                ('total_criminal', 'Rama criminal: drogas, minería ilegal y explotación sexual forzada',
                 'Criminal branch: drugs, illegal mining and forced sexual exploitation',
                 X.grupo.isin(['drogas', 'mineria']) | (X.linea == 'sexual')),
                ('total_forzado_legal', 'Trabajo forzado en ramas legales (privado y estatal)',
                 'Forced labour in legal branches (private and state)', X.linea.isin(['forzado_privado', 'forzado_estatal'])),
                ('total_todo', 'Total', 'Total', X.linea.notna())):
            Y = X[mask]
            S = float(Y.plustrabajo_mill_h.sum()); Rh = float(Y.renta_mill_h.fillna(0).sum())
            tot.append(dict(linea=clave, grupo='total', nombre=nombre, nombre_en=nombre_en, escenario=esc, anio_datos=ANIO,
                            plustrabajo_mill_h=S, pct_masa_mundial=S / masa * 100, renta_mill_h=Rh,
                            renta_mmusd=float(Y.renta_mmusd.fillna(0).sum()), renta_pct_masa=Rh / masa * 100,
                            productivo_pct_masa=(S + Rh) / masa * 100, previo=False))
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
