"""Explotación de las mujeres (12 dic. 2026; decisiones de Pablo).

Piezas (Pablo): trata y explotación sexual forzada; prostitución por país; industria pornográfica y plataformas;
cuidados no pagados y feminicidios; pobreza de tiempo de las mujeres en todo lo anterior.

Marco (Pablo): hay distintas perspectivas sobre la relación entre patriarcado y capitalismo; las más importantes,
para él, son las de Roswitha Scholz, Silvia Federici y Leopoldina Fortunati, y el sitio explica cómo se leen los
datos desde cada una. La explotación sexual forzada y la trata son parte del capital criminal; la explotación
sexual y la pornografía son ramas capitalistas que producen o se apropian de plusvalor. Sin la carga moral del
abolicionismo que criminaliza a las trabajadoras sexuales: la sexualidad está constituida socialmente por las
relaciones de producción capitalistas y será mercancía mientras exista ese modo de producción; el trabajo sexual
se distingue de la trata, sin perder de vista que también está mediado por la explotación general.

Fuentes (caché en datos_cache/mujeres/):
  - ONU, base mundial de los indicadores de los ODS (API UNSDG, unstats.un.org), con datos de:
      * 5.4.1, tiempo dedicado al trabajo doméstico y de cuidados no remunerado, por sexo (SL_DOM_TSPD, % del día;
        encuestas de uso del tiempo; población de 15 años o más);
      * 16.2.2, víctimas detectadas de la trata, por sexo, edad y forma de explotación (UNODC: VC_HTF_DETV,
        VC_HTF_DETVSX, VC_HTF_DETVR);
      * 16.1.1, víctimas de homicidio intencional por sexo (UNODC: VC_IHR_PSRC, VC_IHR_PSRCN);
      * 5.2.1, mujeres que sufrieron violencia física o sexual de su pareja en los últimos 12 meses (OMS: VC_VAW_MARR);
  - Banco Mundial: población femenina y masculina de 15 años o más (SP.POP.1564.FE.IN + SP.POP.65UP.FE.IN, etc.);
  - régimen legal de la prostitución: mapa «Prostitution laws of the world» de Wikimedia Commons (rev. del
    29 sep. 2025), leído por país, con correcciones anotadas (prostitucion_regimen_legal.csv);
  - cifras mundiales fijas con su fuente (OIT 2022 y 2024; OIT 2018; UNODC y ONU Mujeres 2026; cuentas de
    Fenix International, dueña de OnlyFans): plataformas_sexuales.csv y CIFRAS más abajo.
"""
import json, os, time, urllib.request
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'mujeres')
SERIES = ['SL_DOM_TSPD', 'VC_HTF_DETV', 'VC_HTF_DETVSX', 'VC_HTF_DETVR', 'VC_IHR_PSRC', 'VC_IHR_PSRCN', 'VC_VAW_MARR']
POB = {'f1564': 'SP.POP.1564.FE.IN', 'f65': 'SP.POP.65UP.FE.IN', 'm1564': 'SP.POP.1564.MA.IN', 'm65': 'SP.POP.65UP.MA.IN'}

# Cifras mundiales (cada una con su fuente; se citan en el sitio y en la bibliografía)
CIFRAS = dict(
    # OIT, Walk Free y OIM (2022), Global Estimates of Modern Slavery (datos de 2021)
    trabajo_forzado_mill=27.6, explotacion_sexual_forzada_mill=6.3, explotacion_sexual_mujeres_ninas_mill=4.9,
    # OIT (2024), Profits and Poverty: ganancias ilegales anuales del trabajo forzado (miles de millones USD)
    ganancias_trabajo_forzado_mmusd=236, ganancias_explotacion_sexual_mmusd=173,
    # OIT (2018), Care work and care jobs: horas diarias de cuidados no pagados (64 países, 2/3 de la población en edad de trabajar)
    cuidados_horas_dia_mm=16.4, cuidados_parte_mujeres=76.2, cuidados_mujeres_fuera_mill=606, cuidados_hombres_fuera_mill=41,
    # UNODC y ONU Mujeres (2026), Femicides in 2025
    feminicidios_2025=78000, feminicidios_pareja_familia_2025=47000, feminicidios_pareja_familia_2024=50000,
    feminicidios_tasa_region={'África': 2.9, 'América': 1.4, 'Oceanía': 1.1, 'Asia': 0.6, 'Europa': 0.5},
)


def _get(url, intentos=3, espera=180):
    for k in range(intentos):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'})
            with urllib.request.urlopen(req, timeout=espera) as r:
                return r.read()
        except Exception:  # noqa: BLE001
            if k == intentos - 1: raise
            time.sleep(10 * (k + 1))


def _iso_m49():
    import pycountry
    d = {int(c.numeric): c.alpha_3 for c in pycountry.countries}
    d[412] = 'XKX'
    return d


def descargar():
    os.makedirs(DIR, exist_ok=True)
    m49 = _iso_m49()
    for s in SERIES:
        try:
            D = json.loads(_get('https://unstats.un.org/sdgs/UNSDGAPIV5/v1/sdg/Series/Data?seriesCode=%s&pageSize=100000' % s))['data']
            filas = []
            for x in D:
                iso = m49.get(int(x['geoAreaCode'])) if str(x['geoAreaCode']).isdigit() else None
                if iso is None and str(x['geoAreaCode']) != '1': continue
                dm = x['dimensions']
                try: v = float(x['value'])
                except (TypeError, ValueError): continue
                filas.append(dict(iso3=iso or 'WLD', anio=int(x['timePeriodStart']), sexo=dm.get('Sex', ''), edad=dm.get('Age', ''),
                                  zona=dm.get('Location', ''), valor=v))
            pd.DataFrame(filas).to_csv(os.path.join(DIR, 'ods_%s.csv' % s.lower()), index=False, float_format='%.6g')
        except Exception as e:  # noqa: BLE001
            print('ODS %s: se usa la copia guardada' % s, repr(e))
    try:
        filas = []
        for k, ind in POB.items():
            for x in json.loads(_get('https://api.worldbank.org/v2/country/all/indicator/%s?format=json&per_page=20000&date=2010:2025' % ind))[1] or []:
                if x['value'] is not None and x.get('countryiso3code'):
                    filas.append(dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=k, valor=float(x['value'])))
        pd.DataFrame(filas).to_csv(os.path.join(DIR, 'banco_mundial_poblacion_15mas.csv'), index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('Banco Mundial (población por sexo): se usa la copia guardada', repr(e))


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def _ultimo(D, cols):
    """Último año por país; devuelve DataFrame iso3 → (anio, cols…)."""
    D = D.dropna(subset=cols).sort_values('anio')
    return D.groupby('iso3').tail(1).set_index('iso3')


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    if descarga or not os.path.exists(os.path.join(DIR, 'ods_sl_dom_tspd.csv')): descargar()
    L = lambda s: pd.read_csv(os.path.join(DIR, 'ods_%s.csv' % s.lower()), keep_default_na=False, na_values=[''])  # noqa: E731
    grupos = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    agregados = set(grupos[grupos.ingreso.astype(str).str.strip() == 'Aggregates'].iso3)

    # ---- tiempo de trabajo doméstico y de cuidados no pagado (15 años o más, todo el país)
    T = L('SL_DOM_TSPD'); T = T[(T.edad == '15+') & (T.zona == 'ALLAREA')]
    T = T.pivot_table(index=['iso3', 'anio'], columns='sexo', values='valor').reset_index()
    T['h_m'] = T.FEMALE * 24 / 100; T['h_h'] = T.MALE * 24 / 100
    Tu = _ultimo(T[T.iso3 != 'WLD'], ['h_m', 'h_h'])
    # horas anuales no pagadas de mujeres y hombres en los países con encuesta (población del mismo año o la más cercana)
    P = pd.read_csv(os.path.join(DIR, 'banco_mundial_poblacion_15mas.csv')).pivot_table(index=['iso3', 'anio'], columns='serie', values='valor').reset_index()
    P['f'] = P.f1564 + P.f65; P['m'] = P.m1564 + P.m65
    pu = P.sort_values('anio').groupby('iso3').tail(1).set_index('iso3')
    cob = Tu.join(pu[['f', 'm']], how='inner')
    hm = (cob.h_m * cob.f).sum() * 365 / 1e9; hh = (cob.h_h * cob.m).sum() * 365 / 1e9
    pw = pu.loc[['WLD']] if 'WLD' in pu.index else None
    cob_pob = cob.f.sum() / float(pw.f.iloc[0]) * 100 if pw is not None else None

    # ---- trata: víctimas detectadas (último año con dato por país; suma 2018–2022 para las partes)
    V = L('VC_HTF_DETV'); V = V[V.edad == 'ALLAGE'].pivot_table(index=['iso3', 'anio'], columns='sexo', values='valor').reset_index()
    VS = L('VC_HTF_DETVSX'); VS = VS[VS.edad == 'ALLAGE'].pivot_table(index=['iso3', 'anio'], columns='sexo', values='valor').reset_index()
    VS.columns = ['iso3', 'anio'] + ['sx_' + c for c in VS.columns[2:]]
    VR = L('VC_HTF_DETVR'); VR = VR[(VR.edad == 'ALLAGE') & (VR.sexo == 'BOTHSEX')][['iso3', 'anio', 'valor']].rename(columns={'valor': 'tasa'})
    TR = V.merge(VS, on=['iso3', 'anio'], how='left').merge(VR, on=['iso3', 'anio'], how='left')
    TR = TR[~TR.iso3.isin(agregados | {'WLD'})]
    ven = TR[(TR.anio >= 2018) & (TR.anio <= 2022)]
    tot = ven.BOTHSEX.sum()
    vf = ven.dropna(subset=['FEMALE', 'MALE']); fem = vf.FEMALE.sum() / (vf.FEMALE.sum() + vf.MALE.sum()) * tot
    vs = ven.dropna(subset=['sx_BOTHSEX']); sx = vs.sx_BOTHSEX.sum() / vs.BOTHSEX.sum() * tot   # parte en los países-año que desglosan la forma
    vsf = ven.dropna(subset=['sx_FEMALE', 'sx_MALE']); sxf = vsf.sx_FEMALE.sum() / (vsf.sx_FEMALE.sum() + vsf.sx_MALE.sum()) * sx
    TRu = _ultimo(TR, ['BOTHSEX'])

    # ---- homicidio de mujeres, violencia de pareja
    H = L('VC_IHR_PSRC'); H = H[H.sexo == 'FEMALE'][['iso3', 'anio', 'valor']].rename(columns={'valor': 'tasa_m'})
    HN = L('VC_IHR_PSRCN'); HN = HN[HN.sexo == 'FEMALE'][['iso3', 'anio', 'valor']].rename(columns={'valor': 'n_m'})
    H = H.merge(HN, on=['iso3', 'anio'], how='left'); H = H[~H.iso3.isin(agregados | {'WLD'})]
    Hu = _ultimo(H, ['tasa_m'])
    VP = L('VC_VAW_MARR'); VP = VP[VP.edad == '15-49'][['iso3', 'anio', 'valor']]; VPu = _ultimo(VP[VP.iso3 != 'WLD'], ['valor'])

    # ---- prostitución
    PR = pd.read_csv(os.path.join(DIR, 'prostitucion_regimen_legal.csv'), keep_default_na=False)
    regimen = dict(zip(PR.iso3, PR.regimen))
    from collections import Counter
    cuenta = Counter(PR.regimen)

    # ---- plataformas
    PL = pd.read_csv(os.path.join(DIR, 'plataformas_sexuales.csv'))

    paises = {}
    def put(iso, k, v):
        if v is None: return
        paises.setdefault(iso, {})[k] = v
    for iso, r in Tu.iterrows():
        put(iso, 'cuidados', [int(r.anio), _n(r.h_m, 2), _n(r.h_h, 2)])
    for iso, r in TRu.iterrows():
        put(iso, 'trata', [int(r.anio), _n(r.BOTHSEX, 0), _n(r.get('FEMALE'), 0), _n(r.get('sx_BOTHSEX'), 0), _n(r.get('tasa'), 2)])
    for iso, r in Hu.iterrows():
        put(iso, 'homicidio_m', [int(r.anio), _n(r.tasa_m, 2), _n(r.n_m, 0)])
    for iso, r in VPu.iterrows():
        put(iso, 'violencia_pareja', [int(r.anio), _n(r.valor, 1)])
    for iso, g in regimen.items():
        put(iso, 'prostitucion', g)
    resumen = dict(
        cuidados_paises=int(len(Tu)), cuidados_cobertura_pct=_n(cob_pob, 0),
        cuidados_h_m_mediana=_n(Tu.h_m.median(), 1), cuidados_h_h_mediana=_n(Tu.h_h.median(), 1),
        cuidados_razon_mediana=_n((Tu.h_m / Tu.h_h).median(), 1),
        cuidados_mm_h_mujeres=_n(hm, 0), cuidados_mm_h_hombres=_n(hh, 0),
        trata_paises=int(TRu.shape[0]), trata_victimas_2018_2022=_n(tot, 0), trata_pct_mujeres=_n(fem / tot * 100, 0),
        trata_pct_sexual=_n(sx / tot * 100, 0), trata_sexual_pct_mujeres=_n(sxf / sx * 100, 0),
        homicidio_paises=int(len(Hu)), violencia_paises=int(len(VPu)),
        violencia_mediana=_n(VPu.valor.median(), 1),
        prostitucion=dict(cuenta), **CIFRAS)
    plataformas = [{k: (None if pd.isna(v) else v) for k, v in r.items()} for r in PL.to_dict(orient='records')]
    # horas de cuidados de las mujeres frente a la masa mundial de plustrabajo (sólo como comparación de magnitudes)
    try:
        with open(os.path.join(dir_site, 'data', 'guerra.json'), encoding='utf-8') as f:
            G = json.load(f)
        M = [r for r in G['mundo'] if r.get('gasto_militar_mill_h') and r.get('gasto_pct_masa_bruta')]
        u = M[-1]; masa = u['gasto_militar_mill_h'] / u['gasto_pct_masa_bruta'] * 100 / 1e3
        resumen['masa_anio'] = int(u['anio']); resumen['masa_mm_h'] = _n(masa, 0)
        oit_m = CIFRAS['cuidados_horas_dia_mm'] * 365 * CIFRAS['cuidados_parte_mujeres'] / 100
        resumen['cuidados_oit_mm_h_mujeres_anio'] = _n(oit_m, 0)
        resumen['cuidados_oit_veces_masa'] = _n(oit_m / masa, 1)
    except (OSError, KeyError, IndexError, ValueError) as e:
        print('Mujeres: sin masa de plustrabajo', repr(e))
    os.makedirs(dir_res, exist_ok=True)
    Tu.reset_index()[['iso3', 'anio', 'h_m', 'h_h']].to_csv(os.path.join(dir_res, 'mujeres_cuidados.csv'), index=False, float_format='%.4g')
    TR.to_csv(os.path.join(dir_res, 'mujeres_trata.csv'), index=False, float_format='%.6g')
    H.to_csv(os.path.join(dir_res, 'mujeres_homicidio.csv'), index=False, float_format='%.6g')
    PR.to_csv(os.path.join(dir_res, 'mujeres_prostitucion_regimen.csv'), index=False)
    # gráfico de la portada: las 16 economías con más mujeres de 15 años o más entre las que tienen encuesta
    from sismografo.globo import _nombres
    nom = _nombres()
    top = cob.sort_values('f', ascending=False).head(16).sort_values('h_m', ascending=False)
    cuidados_top = [dict(iso3=i, es=nom(i)[0], en=nom(i)[1], anio=int(r.anio), mujeres=_n(r.h_m, 2), hombres=_n(r.h_h, 2)) for i, r in top.iterrows()]
    out = dict(resumen=resumen, paises=paises, plataformas=plataformas, cuidados_top=cuidados_top)
    with open(os.path.join(dir_site, 'data', 'mujeres.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir(descarga=True); print(json.dumps(o['resumen'], ensure_ascii=False, indent=0))
