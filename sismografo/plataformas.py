"""Trabajo de plataformas de transporte y reparto: escenarios declarados (decisión del autor, 28 nov. 2026).

Criterio (decisión del autor, 25 nov. 2026): el trabajo de conductores y repartidores de plataformas es productivo. La
plataforma subsume ese trabajo; su comisión, descontados sus costos, es la forma fenoménica del plusvalor; es salario a
destajo (Marx, El Capital I, cap. XIX). Las estadísticas lo registran como trabajo por cuenta propia, así que la
medición central no lo cuenta (los cuentapropistas quedan fuera de v y de las horas, y la comisión ya está dentro del
valor agregado de la plataforma).

No hay series por país de número, horas e ingreso. Por eso se calculan dos escenarios, bajo y alto, sólo con los
países que tienen cifras publicadas, en equivalentes a tiempo completo (ETC) y para el último año:

  horas_p        = Σ_países ETC × horas anuales por ETC
  e_p            = plusvalor de la plataforma / ingreso neto del trabajador
                 = (comisión − costos no salariales de la plataforma) / ((1 − comisión) × (1 − costos del vehículo))
  plustrabajo_p  = horas_p × e_p / (1 + e_p)

Se suma a la masa central como una fila del cuadro de sensibilidad. Los parámetros, con su fuente, están en PARAMETROS y
en la sección «Lo que las horas no ven» del sitio; cambiarlos aquí cambia el resultado.
"""
import pandas as pd

# ETC en millones (bajo, alto) y horas anuales por ETC; fuente de cada cifra
PARAMETROS = [
    dict(pais='Brasil', etc_bajo=1.36, etc_alto=1.59, horas=2350,
         fuente='IBGE, PNAD Contínua, módulo de trabajo por plataformas digitales, 3.er trimestre de 2024 (trabajo '
                'principal): 878 mil en aplicaciones de transporte de pasajeros (sin taxi) y 485 mil en aplicaciones de '
                'reparto (bajo); más 228 mil en aplicaciones de taxi (alto); 45–46 h semanales; 86 % por cuenta propia'),
    dict(pais='China', etc_bajo=6.4, etc_alto=18.6, horas=2500,
         fuente='Ministerio de Transporte: 7,48 M conductores con licencia (2024); Meituan: 7,45 M repartidores activos '
                '(la mitad trabajó menos de 30 días al año); informe de empleo de cuello azul: 15 M repartidores (2024). '
                'Bajo: conductores con licencia × 0,5 + repartidores de Meituan × 0,35; alto: 37 M conductores '
                'registrados × 0,3 + 15 M repartidores × 0,5'),
    dict(pais='India', etc_bajo=1.0, etc_alto=3.0, horas=2500,
         fuente='NITI Aayog (2022): 7,7 M trabajadores gig en 2020–21 (con y sin plataforma), 1,3 M en transporte'),
    dict(pais='Estados Unidos', etc_bajo=1.0, etc_alto=3.5, horas=2000,
         fuente='Encuesta EPOP (NBER): 2,2 % de los ocupados con trabajo de plataforma como empleo principal; '
                'transporte y reparto, entre un tercio y la totalidad'),
    dict(pais='Unión Europea', etc_bajo=0.3, etc_alto=1.0, horas=1800,
         fuente='Eurostat, piloto 2022 (17 países): 3 % de 15–64 años en los últimos 12 meses, ≈ 0,65 % en el último '
                'mes; de ellos, 22,7 % más de 30 h al mes; el reparto es la actividad más frecuente'),
]
# e de plataforma (bajo, alto), a partir de Uber, 4.º trimestre de 2024 (movilidad: comisión 30,3 % de las reservas
# brutas; EBITDA ajustado 7,8 % de las reservas): bajo, plusvalor = EBITDA (0,08); alto, comisión menos un 40 % de
# costos no salariales (0,18). Costos del vehículo: 35 % del ingreso bruto del conductor.
COMISION, COSTOS_VEHICULO = 0.30, 0.35
PV_BAJO, PV_ALTO = 0.08, 0.18


def e_plataforma():
    neto = (1 - COMISION) * (1 - COSTOS_VEHICULO)
    return PV_BAJO / neto, PV_ALTO / neto


def escenarios(masa_mmh, obreros_mill):
    """Filas (bajo, alto) con plustrabajo y ETC sumados a la central del último año."""
    P = pd.DataFrame(PARAMETROS)
    eb, ea = e_plataforma()
    filas = []
    for nombre, col, e in (('bajo', 'etc_bajo', eb), ('alto', 'etc_alto', ea)):
        horas = float((P[col] * P.horas).sum())                  # millones de horas
        plus = horas * e / (1 + e) / 1000                        # mil millones de horas
        etc = float(P[col].sum())
        filas.append(dict(escenario=nombre, etc_mill=etc, horas_mmh=horas / 1000, e=e, plustrabajo_mmh=plus,
                          masa_con_plataformas=masa_mmh + plus, diferencia_pct=plus / masa_mmh * 100,
                          obreros_con_plataformas=obreros_mill + etc))
    return pd.DataFrame(filas), P
