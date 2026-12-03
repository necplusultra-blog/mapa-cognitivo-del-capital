"""B2 por ocupaciones (decisiones de Pablo, 2 dic. 2026): qué parte de la masa salarial de las ramas productivas de
EE.UU. es capital variable cuando se separa, ocupación por ocupación, el trabajo productivo del improductivo.

Lee datos_cache/oews_b2.csv (lo genera herramientas/oews.py con las tablas nacionales por rama de 4 dígitos de la
OEWS; el BLS no permite bajarlas desde el contenedor ni desde Actions). Grupos y criterio: véase herramientas/oews.py.

Dos variantes:
- «tope»: los gerentes de producción, ingeniería, construcción, informática, logística y ciencias (g2) son productivos
  hasta el salario medio de los técnicos e ingenieros sin mando de su supersector; el excedente va al plusvalor.
- «estricta»: todo g2 es improductivo.
Las proporciones se aplican a la remuneración por ramas (V_b); los años sin tabla (2006–2008) se interpolan.
"""
import os
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, 'datos_cache', 'oews_b2.csv')
GRUPOS = {'g3': 'vigilancia', 'g3b': 'guardias', 'g4': 'rrhh', 'g5': 'circulacion', 'g6': 'alta_direccion', 'g7': 'administracion'}


def proporciones():
    """Proporciones anuales (sobre la masa salarial de las ramas productivas, en %)."""
    if not os.path.exists(CACHE): return None
    d = pd.read_csv(CACHE)
    a = d.groupby('anio').sum(numeric_only=True)
    out = pd.DataFrame(index=a.index)
    out['b2_productivo_tope_pct'] = (a.masa_g1 + a.masa_g2_hasta_tope) / a.masa_total * 100
    out['b2_productivo_estricto_pct'] = a.masa_g1 / a.masa_total * 100
    out['b2_direccion_tecnica_pct'] = a.masa_g2 / a.masa_total * 100
    out['b2_direccion_excedente_pct'] = (a.masa_g2 - a.masa_g2_hasta_tope) / a.masa_total * 100
    for g, nm in GRUPOS.items():
        out[f'b2_{nm}_pct'] = a[f'masa_{g}'] / a.masa_total * 100
    anios = range(int(out.index.min()), int(out.index.max()) + 1)
    out = out.reindex(anios).interpolate(limit_area='inside')
    out.index.name = 'anio'
    return out
