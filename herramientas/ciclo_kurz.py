"""El proletariado productivo con el criterio de Kurz, y el panel de Rotta y Kumar (25 dic. 2026).

El mapa cuenta como productivo a todo asalariado de un capital que produce mercancías (Marx). Robert Kurz («Die Himmelfahrt des Geldes», Krisis 16/17,
1995) exige más: desde el ciclo del capital total, sólo es productivo el trabajo cuyo producto vuelve a la acumulación, porque lo consume otro capital
productivo o un obrero productivo. Lo que consumen el Estado, los capitalistas y los trabajadores improductivos sale del ciclo. No depende de que el producto
sea un bien o un servicio.

Cálculo, para 42 países y 2000–2014 (WIOD 2016: tablas insumo-producto nacionales y cuentas socioeconómicas):
  f_i = [Σ_j z_ij κ_j f_j + C_i ω + I_i ψ + E_i χ_i] / x_i
  f_i  parte del producto de la rama i que vuelve al ciclo          z_ij  insumos de i que usa j        κ_j  parte de j que es producción capitalista (publico.py)
  ω    salarios de los obreros productivos / consumo de los hogares   ψ     capital de las ramas productivas / capital total (reparte la inversión)
  χ_i  parte de las importaciones mundiales del producto i que vuelve al ciclo en los países que lo compran
Se resuelve por iteración. Obreros según el ciclo = Σ_i κ_i f_i · asalariados_i.
Es una cota alta: ω y ψ cuentan a todos los obreros productivos según Marx. Si se vuelve a aplicar el criterio a esos obreros, quedan menos (segunda vuelta); aplicado sin
fin no quedaría ninguno, porque en cada vuelta una parte del producto se consume fuera del ciclo.
Supuestos: los obreros consumen la misma canasta que el promedio y gastan todo su salario; lo exportado se usa como el promedio mundial de ese producto.

Uso: python herramientas/ciclo_kurz.py [panel_de_Rotta_y_Kumar.xlsx]   → datos_cache/contraste/*.csv (WIOD 2016 no cambia: basta correrlo una vez)
"""
import io, os, sys, zipfile
import numpy as np, pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, RAIZ)
from sismografo import horas_mundo as H, publico  # noqa: E402
DEST = os.path.join(RAIZ, 'datos_cache', 'contraste'); CACHE = os.path.join(RAIZ, 'datos_cache'); Y = list(range(2000, 2015)); FD = ['CONS_h', 'CONS_np', 'CONS_g', 'GFCF', 'INVEN', 'EXP', 'GO']


def leer():
    T = {}
    with zipfile.ZipFile(os.path.join(CACHE, 'externo', 'wiod_niots.zip')) as z:
        for f in sorted(z.namelist()):
            if f.endswith('.xlsx') and not f.startswith('__') and 'TWN' not in f:
                T[os.path.basename(f)[:3]] = pd.read_excel(io.BytesIO(z.read(f)), sheet_name='National IO-tables', engine='calamine')
    ramas = list(T['USA'].columns[4:60]); D = {}
    for c, t in T.items():
        t = t.iloc[1:].copy(); t.columns = ['Y', 'Code', 'Desc', 'Or'] + ramas + FD; t.Y = t.Y.astype(float)
        for y in Y:
            q = t[t.Y == y]; g = lambda o, k: q[q.Or == o].set_index('Code').reindex(ramas)[k].astype(float).fillna(0).values
            D[c, y] = (g('Domestic', ramas), g('Domestic', FD), g('Imports', ramas), g('Imports', FD))
    return ramas, sorted(T), D


def calcular():
    ramas, paises, D = leer(); n = len(ramas); ix = {k: i for i, k in enumerate(ramas)}
    d = pd.read_excel(os.path.join(CACHE, 'wiod_sea.xlsx'), sheet_name='DATA', engine='calamine'); d = d.rename(columns={c: int(c) for c in d.columns if str(c).isdigit()})
    S = {v: d[d.variable == v].set_index(['country', 'code'])[Y] for v in ('GO', 'COMP', 'EMPE', 'EMP', 'H_EMPE', 'K')}; ilo = H._ilo_china()
    G = publico.proporciones(os.path.join(RAIZ, 'datos_brutos'), paises, Y).pivot(index='pais', columns='anio', values='g'); fuera = [ix[k] for k in H.CIRCULACION + H.FUERA if k in ix]

    def base(c, y):
        k = np.ones(n); k[fuera] = 0; k[[ix[x] for x in H.PUBLICAS]] = 1 - G.loc[c, y]; f = lambda v: S[v].loc[c].reindex(ramas)[y].astype(float).fillna(0).values
        if c == 'CHN':
            s = np.full(n, H._china_params(y, {'EMP': S['EMP']}, ilo)); s[[ix[x] for x in H.AGRO]] = 0; w, N = f('COMP') * s, f('EMP') * s
        else: w, N = f('COMP'), f('EMPE')
        usd = D[c, y][1][:, 6].sum() / f('GO').sum()
        return k, w * usd, N / 1000, f('K') * usd

    def vuelta(y, peso=None):
        B = {c: base(c, y) for c in paises}; F = {c: np.ones(n) for c in paises}; om, ps = {}, {}
        for c in paises:
            k, w, _, K = B[c]; q = k * (peso[c] if peso else 1); om[c] = min(1, (q * w).sum() / (D[c, y][1][:, 0].sum() + D[c, y][3][:, 0].sum())); ps[c] = (q * K).sum() / K.sum()
        for _ in range(400):
            num, den, dif = np.zeros(n), np.zeros(n), 0
            for c in paises:
                z, f = D[c, y][2], D[c, y][3]; num += z @ (B[c][0] * F[c]) + f[:, 0] * om[c] + f[:, 3] * ps[c]; den += z.sum(1) + f[:, :4].sum(1)
            chi = np.where(den > 0, num / np.maximum(den, 1e-9), 0)
            for c in paises:
                z, f = D[c, y][0], D[c, y][1]; t = z.sum(1) + f[:, :4].sum(1) + f[:, 5]
                v = np.where(t > 0, np.clip((z @ (B[c][0] * F[c]) + f[:, 0] * om[c] + f[:, 3] * ps[c] + f[:, 5] * chi) / np.maximum(t, 1e-9), 0, 1), 0); dif = max(dif, abs(v - F[c]).max()); F[c] = v
            if dif < 1e-7: break
        return F, {c: float((B[c][0] * B[c][2] * F[c]).sum()) for c in paises}, {c: float((B[c][0] * B[c][2]).sum()) for c in paises}

    tot, por = [], []
    for y in Y:
        F, a, m = vuelta(y); _, b, _ = vuelta(y, F); tot.append(dict(anio=y, obreros_marx_mill=sum(m.values()), obreros_ciclo_mill=sum(a.values()), obreros_ciclo_segunda_vuelta_mill=sum(b.values())))
        por += [dict(pais=c, anio=y, obreros_marx_mill=m[c], obreros_ciclo_mill=a[c]) for c in paises]
    os.makedirs(DEST, exist_ok=True); T = pd.DataFrame(tot); T.round(3).to_csv(os.path.join(DEST, 'ciclo_kurz.csv'), index=False); pd.DataFrame(por).round(4).to_csv(os.path.join(DEST, 'ciclo_kurz_paises.csv'), index=False)
    print(T.round(1).to_string())


def rotta(fn):
    """Columnas que se comparan del panel de Rotta y Kumar (2024; CC BY 4.0, doi:10.5281/zenodo.17342264)."""
    os.makedirs(DEST, exist_ok=True); g = pd.read_excel(fn, 'Global Aggregates in US dollars'); w = 'global.weighted.average.'
    pd.DataFrame({'anio': g.Year, 'asalariados_productivos_mill': g['global.in.thousands.of.workers.EMPE.PA'] / 1000, 'tasa_plusvalor': g[w + 'Rate.of.Surplus.Value.PA.LAB'], 'tasa_ganancia_capital_productivo': g[w + 'Rate.of.Profit.over.Kpa.LAB'],
                  'tasa_ganancia_capital_total': g[w + 'Rate.of.Profit.over.K.LAB']}).round(4).to_csv(os.path.join(DEST, 'rotta_kumar_mundo.csv'), index=False)
    p = pd.read_excel(fn, 'Panel Data')
    pd.DataFrame({'pais': p.Country, 'anio': p.Year, 'asalariados_productivos_mill': p['country.in.thousands.of.workers.EMPE.PA'] / 1000, 'tasa_plusvalor': p['WIOT.SEA.Rate.of.Surplus.Value.PA.LAB'], 'tasa_ganancia': p['WIOT.SEA.Rate.of.Profit.over.K.LAB']}).round(4).to_csv(os.path.join(DEST, 'rotta_kumar_paises.csv'), index=False)


if __name__ == '__main__':
    if len(sys.argv) > 1: rotta(sys.argv[1])
    calcular()
