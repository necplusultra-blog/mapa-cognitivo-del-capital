"""Antagonismo de clase: epicentros de revuelta, huelgas generales y huelgas, 2018–2026, y su cruce con la posición de
cada economía en la reproducción mundial del capital (capa «Antagonismo de clase» del globo, sección 10f de la portada,
familia del Mapa y Lectura §08b).

Decisiones de Pablo (10 dic. 2026):
  - entran los episodios masivos de revuelta, etiquetados, y se destacan los de contenido de clase explícito;
  - umbral de una «expresión fuerte» (basta uno): pico de al menos 100.000 personas, duración de al menos tres meses,
    huelga general nacional o represión con al menos diez muertos;
  - no hay índice de «eslabones débiles»: se muestra la relación entre el despliegue de la tasa de ganancia (tasa de
    plusvalor, lugar en la reproducción mundial, ramas principales) y las revueltas.

Fuentes (copias en datos_cache/):
  - Carnegie Endowment, Global Protest Tracker (hoja pública, descargada el 10 dic. 2026, 1.084 episodios desde 2017):
    datos_cache/carnegie/global_protest_tracker_2026-12-10.csv. Registra las protestas antigubernamentales más
    significativas; no registra las huelgas contra empleadores ni todas las huelgas generales.
  - Complementos verificados uno por uno (datos_cache/antagonismo/complementos.csv): huelgas generales que Carnegie no
    registra, muertos por la represión según fuentes de derechos humanos y epicentros. Cada fila lleva su fuente.
  - OIT, ILOSTAT, Industrial Relations Data (IRdata): días no trabajados por huelgas y cierres patronales, por mil
    trabajadores y en total, y trabajadores involucrados (datos_cache/ilo/STR_*.csv). Cobertura: unas 40 economías
    con tasa desde 2018; China no informa.
  - China Dissent Monitor (Freedom House): cifras agregadas publicadas en sus boletines (los datos por evento no se
    pueden descargar automáticamente). Se registran como anotación de China, no como episodios.
  - Penn World Table 11.0 (tasa de ganancia bruta (1 − labsh) · cgdpo / cn, como en sismografo/mundo.py) y los
    resultados del sitio: tasa de plusvalor en horas (variante central), transferencias ICIO, renta de los recursos.

Decisiones de Claude, reversibles (a confirmar por Pablo):
  - contenido de clase explícito = huelga general, o detonante o motivo en el trabajo (salario, pensiones, legislación laboral, huelga)
    o en la reproducción de la fuerza de trabajo (precio del combustible, del transporte, de los alimentos, costo de la
    vida, subsidios, impuestos al consumo, austeridad); las protestas de agricultores propietarios van aparte
    («agraria»), como las de pequeños propietarios en general;
  - quedan fuera las movilizaciones abiertamente reaccionarias o progubernamentales (lista EXCLUIR);
  - epicentro = el que fija el complemento; si no, la capital que registra Carnegie; si no, la mayor ciudad.
"""
import json, os, re
import numpy as np
import pandas as pd

from sismografo.paises_nombres import iso3 as _iso3

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARNEGIE = os.path.join(RAIZ, 'datos_cache', 'carnegie', 'global_protest_tracker_2026-12-10.csv')
COMPLEMENTOS = os.path.join(RAIZ, 'datos_cache', 'antagonismo', 'complementos.csv')
ILO = os.path.join(RAIZ, 'datos_cache', 'ilo')
ACLED = os.path.join(RAIZ, 'datos_cache', 'acled')    # agregados derivados (herramientas/acled.py)
DESDE = 2018
FECHA_CORTE = (2026, 10)          # última actualización de la hoja de Carnegie (octubre de 2026)

NOMBRES_EXTRA = {'Democratic Republic of the Congo': 'COD', 'Gaza Strip': 'PSE', 'West Bank': 'PSE', 'Indian Kashmir': 'IND',
                 'Republic of Ireland': 'IRL', 'Transnistria': 'MDA', 'Kosovo': 'XKX'}
ALIAS_CIUDAD = {'Washington D.C.': 'Washington', 'Washington, DC': 'Washington', 'Washington, D.C.': 'Washington',
                'Brasilia': 'Brasília', 'Bogota': 'Bogotá', 'San Jose': 'San José', 'Yaounde': 'Yaoundé',
                'Ulaanbaatar': 'Ulan Bator', 'Nur-Sultan': 'Astana', "Sana'a": 'Sanaa', 'Bratslavia': 'Bratislava',
                'Malé': 'Male', 'Papeetee': 'Papeete', 'Naypyidaw': 'Nay Pyi Taw',
                'Muzaffarabad': 'Muzaffarābād'}
# economías sin ciudades en la caché de GeoNames
NOMBRES_SIN_MEDICION = {'XKX': ('Kosovo', 'Kosovo')}
COORD_EXTRA = {'XKX': (42.663, 21.164, 'Pristina')}

# movilizaciones abiertamente reaccionarias o progubernamentales (fuera del registro)
EXCLUIR = re.compile(r'Pro-Yoon|Pro-Bolsonaro|Bolsonaro rally|against LGBTQ|anti-LGBT|Islam out of Europe|Pro-war protest|'
                     r'Anti-Rohingya|Catalan separatist amnesty|Pro-government|Pro-Morales protests|Pro-monarchy', re.I)
# contenido de clase explícito: el trabajo y la reproducción de la fuerza de trabajo
TRABAJO = re.compile(r'\bwages?\b|salar|\bpay\b|unpaid|\bpensions?\b|retirement age|labou?r (law|reform|code|rights)|workers?\b(?!\x27 party)|'
                     r'trade unions?|(?<!military )(?<!air )(?<!missile )\bstrikes?\b|minimum wage|garment|layoffs?|unemploy|job quota|working conditions|social security', re.I)
SUBSISTENCIA = re.compile(r'\bfuel\b|petrol|gasoline|diesel|prices?\b|cost of living|cost-of-living|fuel subsid|subsid(y|ies) (cut|remov)|'
                          r'inflation|bread|food|\bfares?\b|electricity|water (short|cut)|power (cut|outage)|austerity|\bIMF\b|'
                          r'value-added|\bVAT\b|tax(es)? on|new tax|tax (hike|increase|reform|proposal|system)|finance bill|budget cut|'
                          r'housing|\brents?\b|eviction|shortages of (goods|food|fuel|medicine)', re.I)
# el precio de los medios de vida como detonante: prima sobre el trabajo (decisión de Pablo, 22 dic. 2026)
PRECIO = re.compile(r'fuel (costs?|prices?|subsid)|(rising|high) (fuel |food )?prices?|high cost of living', re.I)
AGRARIA = re.compile(r'farmer|agricultur|peasant|farm bill', re.I)
ECOLOGICA = re.compile(r'Just Stop Oil|Extinction Rebellion|Letzte Generation|Ultima Generazione|Greenpeace|climate', re.I)
HUELGA_GENERAL = re.compile(r'general strike|national strike|nationwide strike|paro nacional|paro general|bandh|hartal|'
                            r'nationwide shutdown|general shutdown', re.I)


def iso3(nombre):
    return NOMBRES_EXTRA.get(nombre) or _iso3(nombre)


def _fecha(s):
    M = {m: k + 1 for k, m in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}
    a, b = str(s).strip().lower().split('-')
    return (2000 + int(b), M[a[:3]]) if a[:3] in M else (2000 + int(a), M[b[:3]])


def _pico(s):
    n = [int(x) for x in re.findall(r'\d+', str(s).replace(',', ''))]
    return max(n) if n else np.nan


def _meses(s, anio, mes):
    s = str(s).lower()
    if s.startswith('active'): return (FECHA_CORTE[0] - anio) * 12 + (FECHA_CORTE[1] - mes)
    t = 0.0
    for n, u in re.findall(r'(\d+(?:\.\d+)?)\s*(year|month|week|day)', s.split(';')[0]):
        t += float(n) * {'year': 12, 'month': 1, 'week': 1 / 4.35, 'day': 1 / 30}[u]
    return t


def _ciudades():
    c = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'geonames_ciudades.csv'))
    c['clave'] = c.ciudad.str.lower().str.strip()
    return c


def _ubicar(C, iso, ciudad):
    """[lat, lon, ciudad, criterio] del epicentro: la ciudad nombrada si está en GeoNames; si no, la mayor del país."""
    g = C[C.pais == iso]
    if not len(g):
        if iso in COORD_EXTRA: return [COORD_EXTRA[iso][0], COORD_EXTRA[iso][1], COORD_EXTRA[iso][2], 'nombrada']
        return [None, None, ciudad, 'sin_ubicacion']
    if isinstance(ciudad, str) and ciudad.strip():
        for nombre in [ciudad] + [x.strip() for x in ciudad.split(',')]:
            nombre = ALIAS_CIUDAD.get(nombre, nombre)
            s = g[g.clave == nombre.lower().strip()]
            if len(s):
                f = s.sort_values('poblacion').iloc[-1]
                return [round(float(f.lat), 3), round(float(f.lon), 3), f.ciudad, 'nombrada']
    f = g.sort_values('poblacion').iloc[-1]
    return [round(float(f.lat), 3), round(float(f.lon), 3), f.ciudad, 'mayor_ciudad']


def _contenido(t, covid=False):
    """Contenido del episodio según su nombre, detonante y motivos (no según quiénes participan)."""
    nombre = t.split(' | ')[0]
    if ECOLOGICA.search(t): return 'ecologica'
    if AGRARIA.search(t) and not re.search(r'workers?|strike', nombre, re.I): return 'agraria'
    if covid and not TRABAJO.search(nombre): return 'politica'
    if re.search(r'\bpolice protest|soldiers', nombre, re.I): return 'corporativa'
    if TRABAJO.search(t):
        detonante = t.split(' | ', 1)[1] if ' | ' in t else ''
        return 'subsistencia' if PRECIO.search(detonante) else 'trabajo'
    if SUBSISTENCIA.search(t): return 'subsistencia'
    if AGRARIA.search(t): return 'agraria'
    return 'politica'


def episodios():
    d = pd.read_csv(CARNEGIE)
    d = d[d['Start Month-Year'].notna()].copy()
    d['anio'], d['mes'] = zip(*d['Start Month-Year'].map(_fecha))
    d = d[d.anio >= DESDE].copy()
    d['iso3'] = d.Country.map(iso3)
    # el contenido se lee en el nombre y el detonante; los motivos de Carnegie suelen mencionar de paso la carestía
    txt = (d['Protest Name'].fillna('') + ' | ' + d['Triggers'].fillna(''))
    d['pico'] = d['Peak Size'].map(_pico)
    grandes = {'Over 1 million': 1e6, 'Millions': 1e6, 'Tens of millions': 1e7, 'Hundreds of thousands': 1e5, 'Hundreds of of thousands': 1e5}
    d['pico'] = np.fmax(d.pico.fillna(0), d['Size category'].map(grandes).fillna(0)).replace(0, np.nan)
    d['meses'] = [_meses(a, b, c) for a, b, c in zip(d.Duration, d.anio, d.mes)]
    d['huelga_general'] = (txt + ' | ' + d['Key Participants'].fillna('') + ' | ' + d.Outcomes.fillna('')).str.contains(HUELGA_GENERAL)
    d['muertos'] = np.nan
    d['epicentro'] = d['Capital city']
    d.loc[d.Country == 'Gaza Strip', 'epicentro'] = 'Gaza'
    d.loc[d.Country == 'West Bank', 'epicentro'] = 'Ramallah'
    d['contenido'] = [_contenido(t, c) for t, c in zip(txt, d['Coronavirus-related protests'].notna())]
    d['fuente'] = 'Carnegie Global Protest Tracker'
    d['url'] = 'https://carnegieendowment.org/features/global-protest-tracker'
    d['nombre_en'] = d['Protest Name']
    d['nombre_es'] = None
    d['economico'] = d['Economic motivation?'].notna()
    d['violento'] = d['Violent government response'].notna()
    d['grande_flag'] = d['Large protests (Over 100,000 protesting)'].notna()
    d['largo_flag'] = d['Long protests (more than 3 months)'].notna()
    d['covid'] = d['Coronavirus-related protests'].notna()
    d['resultado'] = d['Protests with a significant outcome'].notna()

    # complementos verificados
    K = pd.read_csv(COMPLEMENTOS)
    for r in K[K.tipo == 'correccion'].itertuples():
        m = (d.Country == r.pais) & (d['Protest Name'] == r.carnegie_nombre)
        if not m.any():
            print(f'  [antagonismo] complemento sin episodio en Carnegie: {r.pais} · {r.carnegie_nombre}')
            continue
        if pd.notna(r.muertos): d.loc[m, 'muertos'] = r.muertos
        if isinstance(r.epicentro, str): d.loc[m, 'epicentro'] = r.epicentro
        if r.huelga_general == 1: d.loc[m, 'huelga_general'] = True
        if isinstance(r.iso3, str) and r.iso3 != d.loc[m, 'iso3'].iloc[0]: d.loc[m, 'iso3'] = r.iso3
        d.loc[m, 'fuente'] = d.loc[m, 'fuente'] + '; ' + r.fuente
        d.loc[m, 'url'] = d.loc[m, 'url'] + ' ' + r.url
    nuevos = []
    for r in K[K.tipo == 'episodio'].itertuples():
        nuevos.append(dict(Country=r.iso3, iso3=r.iso3, anio=int(r.anio), mes=int(r.mes), pico=r.participantes, meses=0.03,
                           huelga_general=True, muertos=r.muertos, epicentro=r.epicentro, contenido='trabajo',
                           nombre_es=r.nombre_es, nombre_en=r.nombre_en, fuente=r.fuente, url=r.url, economico=True,
                           violento=False, grande_flag=False, largo_flag=False, covid=False, resultado=False))
    d = pd.concat([d, pd.DataFrame(nuevos)], ignore_index=True)

    d['grande'] = d.grande_flag | (d.pico >= 100000)
    d['largo'] = d.largo_flag | (d.meses >= 3)
    d['represion'] = d.muertos >= 10
    d['excluido'] = d['Protest Name'].fillna('').str.contains(EXCLUIR)
    d['fuerte'] = (d.grande | d.largo | d.huelga_general | d.represion) & ~d.excluido
    # la huelga general es la forma de lucha de clase por excelencia: cuenta como de clase aunque sus demandas sean políticas
    d['clase'] = d.contenido.isin(['trabajo', 'subsistencia']) | d.huelga_general
    C = _ciudades()
    ub = [_ubicar(C, i, c) for i, c in zip(d.iso3, d.epicentro)]
    d['lat'], d['lon'], d['ciudad'], d['ubicacion'] = zip(*ub)
    d['fin'] = [round(a + (m - 1 + max(x, 0.03)) / 12, 2) for a, m, x in zip(d.anio, d.mes, d.meses)]
    return d


def huelgas():
    """Días no trabajados por huelgas y cierres patronales (OIT): tasa por mil trabajadores y total, por país y año."""
    def leer(ind, col):
        fn = os.path.join(ILO, ind + '.csv')
        if not os.path.exists(fn): return pd.DataFrame(columns=['iso3', 'anio', col])
        x = pd.read_csv(fn)
        x = x[x.classif1 == 'ECO_SECTOR_TOTAL'] if 'classif1' in x else x
        x = x.sort_values('source').drop_duplicates(['ref_area', 'time'], keep='last')
        return x.rename(columns={'ref_area': 'iso3', 'time': 'anio', 'obs_value': col})[['iso3', 'anio', col]]
    H = leer('STR_DAYS_ECO_RT_A', 'dias_por_mil')
    for ind, col in (('STR_DAYS_ECO_NB_A', 'dias'), ('STR_WORK_ECO_NB_A', 'trabajadores_mil'), ('STR_TSTR_ECO_NB_A', 'huelgas')):
        H = H.merge(leer(ind, col), on=['iso3', 'anio'], how='outer')
    return H[H.anio >= 2010].sort_values(['iso3', 'anio'])


def acled():
    """Agregados anuales de ACLED por país (protestas, manifestaciones violentas, muertes) y focos subnacionales."""
    fp, ff = os.path.join(ACLED, 'acled_pais_anio.csv'), os.path.join(ACLED, 'acled_focos.csv')
    if not os.path.exists(fp):
        return None, None
    return pd.read_csv(fp), pd.read_csv(ff)


def tasa_ganancia_pwt():
    """Tasa de ganancia bruta de la PWT 11.0 por país, (1 − labsh) · cgdpo / cn, como en sismografo/mundo.py."""
    fn = os.path.join(RAIZ, 'datos_cache', 'pwt110.dta')
    if not os.path.exists(fn): return pd.DataFrame()
    p = pd.read_stata(fn, columns=['countrycode', 'year', 'labsh', 'cgdpo', 'cn'])
    p['tasa'] = (1 - p.labsh) * p.cgdpo / p.cn
    return p.pivot_table(index='year', columns='countrycode', values='tasa')


def _ultimo(serie, anio, atras=3):
    for y in range(anio, anio - atras - 1, -1):
        v = serie.get(y) if hasattr(serie, 'get') else None
        if v is not None and pd.notna(v): return float(v), y
    return None, None


def cruce(E, H, R):
    """Por país: posición en la reproducción mundial y despliegue de la tasa de ganancia, frente a los episodios."""
    G = json.load(open(os.path.join(RAIZ, 'site', 'data', 'globo.json'), encoding='utf-8'))
    anios = G['anios']; j18 = anios.index(2018); jult = len(anios) - 1
    icio = (G.get('flujos', {}).get('icio') or {}).get('paises', {})
    mundo_plus = G['mundo']['plus']
    F = E[E.fuerte]
    filas = []
    for iso, P in G['paises'].items():
        f = F[F.iso3 == iso]
        tr = icio.get(iso, {})
        t18 = tr.get('2018') or tr.get('2019') or (tr[sorted(tr)[0]] if tr else None)
        tg = R[iso] if iso in R else pd.Series(dtype=float)
        r08, _ = _ultimo(tg, 2008); r13, _ = _ultimo(tg, 2013); r18, _ = _ultimo(tg, 2018); r19, y19 = _ultimo(tg, 2019)
        e = P.get('e') or []
        renta = [v for v in (P.get('renta') or []) if v is not None]
        filas.append(dict(
            iso3=iso, es=P['es'], en=P['en'], region=P.get('region'), medicion=P.get('medicion'),
            episodios=int(len(f)), episodios_clase=int(f.clase.sum()), huelgas_generales=int(f.huelga_general.sum()),
            muertos=float(f.muertos.sum()) if f.muertos.notna().any() else None,
            primer_anio=int(f.anio.min()) if len(f) else None,
            obreros_mill_2018=P['obreros'][j18], parte_masa_2018_pct=(P['plus'][j18] / mundo_plus[j18] * 100) if P['plus'][j18] else None,
            e_2013=e[anios.index(2013)] if e else None, e_2018=e[j18] if e else None, e_ultimo=e[jult] if e else None,
            transferencia_pct_2018=t18[1] if t18 else None,
            tasa_pwt_2008=r08, tasa_pwt_2013=r13, tasa_pwt_2018=r18,
            var_tasa_2008_2018=(r18 - r08) * 100 if r08 is not None and r18 is not None else None,
            var_tasa_2013_2018=(r18 - r13) * 100 if r13 is not None and r18 is not None else None,
            renta_recursos_pct=renta[-1] if renta else None, agr_2018=(P.get('agr') or [None] * len(anios))[j18],
            dias_huelga_mil_media=H[(H.iso3 == iso) & (H.anio >= DESDE)].dias_por_mil.mean() if len(H) else None))
    # países con episodios fuertes que la medición mundial no incluye (hoy, Kosovo): entran con sus episodios y sin medición
    for iso, f in F[~F.iso3.isin(list(G['paises']))].groupby('iso3'):
        es, en = NOMBRES_SIN_MEDICION.get(iso, (f.Country.iloc[0], f.Country.iloc[0]))
        filas.append(dict(iso3=iso, es=es, en=en, region='Europa' if iso == 'XKX' else None, medicion='sin medición', episodios=int(len(f)),
                          episodios_clase=int(f.clase.sum()), huelgas_generales=int(f.huelga_general.sum()),
                          muertos=float(f.muertos.sum()) if f.muertos.notna().any() else None, primer_anio=int(f.anio.min())))
    X = pd.DataFrame(filas)
    # trayectoria de la tasa de ganancia en los cinco años previos a cada episodio fuerte de clase (hasta 2023, PWT)
    tray = []
    for r in F[F.clase & (F.anio <= int(R.index.max()) + 1)].itertuples():
        if r.iso3 not in R: continue
        s = R[r.iso3]
        base, yb = _ultimo(s, r.anio - 5, 1)
        if base is None or not base: continue
        fila = [r.iso3, int(r.anio)] + [round(float(s.get(r.anio - 5 + k)) / base * 100, 2) if pd.notna(s.get(r.anio - 5 + k)) else None for k in range(6)]
        # contraste: mediana de todos los países de la PWT en los mismos años (índice 100 = cinco años antes)
        b0 = R.loc[r.anio - 5].dropna() if (r.anio - 5) in R.index else pd.Series(dtype=float)
        ctrl = [round(float((R.loc[r.anio - 5 + k].reindex(b0.index) / b0 * 100).median()), 2) if (r.anio - 5 + k) in R.index and len(b0) else None for k in range(6)]
        tray.append(fila + ctrl)
    return X, tray


def construir(dir_res=None, dir_site=None):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    E = episodios(); H = huelgas(); R = tasa_ganancia_pwt(); AP, AF = acled()
    cols = ['iso3', 'Country', 'nombre_es', 'nombre_en', 'anio', 'mes', 'fin', 'meses', 'pico', 'muertos', 'huelga_general', 'grande',
            'largo', 'represion', 'fuerte', 'excluido', 'contenido', 'clase', 'economico', 'violento', 'covid', 'resultado', 'ciudad',
            'lat', 'lon', 'ubicacion', 'fuente', 'url']
    E[cols].sort_values(['anio', 'mes', 'iso3']).to_csv(os.path.join(dir_res, 'antagonismo_episodios.csv'), index=False)
    H.to_csv(os.path.join(dir_res, 'antagonismo_huelgas_oit.csv'), index=False)
    X, tray = cruce(E, H, R)
    X.to_csv(os.path.join(dir_res, 'antagonismo_paises.csv'), index=False)
    F = E[E.fuerte].copy()

    # serie anual (episodios fuertes según su año de inicio)
    anios = list(range(DESDE, FECHA_CORTE[0] + 1))
    serie = []
    for y in anios:
        f = F[F.anio == y]
        serie.append(dict(anio=y, episodios=int(len(f)), episodios_clase=int(f.clase.sum()), episodios_otros=int((~f.clase).sum()),
                          huelgas_generales=int(f.huelga_general.sum()), paises_revuelta=int(f.iso3.nunique()),
                          muertos_represion=float(f.muertos.sum()) if f.muertos.notna().any() else 0.0))
    if AP is not None:
        for d in serie:
            a = AP[AP.anio == d['anio']]
            d['protestas_acled'] = round(float(a.protesta.sum()) / 1e3, 2)
            d['manif_violentas_acled'] = round(float(a.violenta.sum()) / 1e3, 2)
            d['muertes_manif_acled'] = float((a.muertes_fuerza_excesiva + a.muertes_manif_violentas).sum())
    S = pd.DataFrame(serie)
    # mediana de las trayectorias (episodios de clase) y del contraste mundial en los mismos años
    T = pd.DataFrame(tray, columns=['iso3', 'anio'] + [f'r{k}' for k in range(-5, 1)] + [f'm{k}' for k in range(-5, 1)])
    tray_med = [dict(k=k, revuelta=float(T[f'r{k}'].median()), mundo=float(T[f'm{k}'].median())) for k in range(-5, 1)] if len(T) else []
    T.to_csv(os.path.join(dir_res, 'antagonismo_trayectorias.csv'), index=False)
    # grupos de episodios de clase: trabajo (huelgas generales, salarios, pensiones) y subsistencia (precios, subsidios)
    G = F[F.clase].copy()
    G['grupo'] = np.where(G.contenido == 'subsistencia', 'subsistencia', 'trabajo')
    Xi = X.set_index('iso3')
    for c in ('e_2018', 'renta_recursos_pct', 'transferencia_pct_2018', 'var_tasa_2013_2018'):
        G[c] = G.iso3.map(Xi[c])
    grupos = {g: dict(episodios=int(len(h)), paises=int(h.iso3.nunique()), e_mediana=float(h.e_2018.median()),
                      renta_media=float(h.renta_recursos_pct.mean()), renta_mediana=float(h.renta_recursos_pct.median()),
                      transf_mediana=float(h.transferencia_pct_2018.median()), var_tasa_mediana=float(h.var_tasa_2013_2018.median()))
              for g, h in G.groupby('grupo')}
    cc = X[X.episodios_clase > 0]
    parte = dict(obreros=float(cc.obreros_mill_2018.sum()), obreros_mundo=float(X.obreros_mill_2018.sum()), masa_pct=float(cc.parte_masa_2018_pct.sum()),
                 paises_clase=int(len(cc)), e_mediana_clase=float(cc.e_2018.median()), e_mediana_resto=float(X[X.episodios_clase == 0].e_2018.median()))
    S.to_csv(os.path.join(dir_res, 'antagonismo_serie.csv'), index=False)

    def n(x, d=2):
        return None if x is None or (isinstance(x, float) and not np.isfinite(x)) else round(float(x), d)
    epis = []
    for r in F.sort_values(['anio', 'mes']).itertuples():
        epis.append(dict(iso=r.iso3, n_en=r.nombre_en, n_es=r.nombre_es if isinstance(r.nombre_es, str) else None, a=int(r.anio), m=int(r.mes),
                         fin=n(r.fin), pico=n(r.pico, 0), muertos=n(r.muertos, 0), hg=bool(r.huelga_general), cont=r.contenido,
                         clase=bool(r.clase), crit=''.join(k for k, v in (('p', r.grande), ('d', r.largo), ('h', r.huelga_general), ('r', r.represion)) if v),
                         lat=r.lat, lng=r.lon, ciudad=r.ciudad, res=bool(r.resultado), f=r.fuente))
    hu = {}
    for iso, g in H[H.anio >= 2015].groupby('iso3'):
        hu[iso] = {str(int(a)): [n(x, 0), n(y, 0)] for a, x, y in zip(g.anio, g.dias_por_mil, g.dias)}
    china = dict(iso='CHN', ciudad='Shenzhen', lat=22.543, lng=114.058, eventos={'2024': 3704, '2025': 5343},
                 obreros_q4_2025=54, laborales_q3_2026=45.2, construccion=52.8, provincia='Guangdong', provincia_pct=16,
                 fuente='China Dissent Monitor (Freedom House), boletines 11 y 13', url='https://freedomhouse.org/report/china-dissent-monitor/2025/issue-11-october-december-2025')
    ac = None
    if AP is not None:
        ac = dict(paises={iso: {str(int(r.anio)): [int(r.protesta), int(r.violenta), int(r.muertes_fuerza_excesiva + r.muertes_manif_violentas)]
                                for r in g.itertuples()} for iso, g in AP.groupby('iso3')},
                  focos=[dict(iso=r.iso3, n=r.admin1, a=int(r.anio), ev=int(r.eventos), lat=float(r.lat), lng=float(r.lon)) for r in AF.itertuples()],
                  ultimo=int(AP.anio.max()))
        # parte de las protestas y manifestaciones violentas (2018–2025) en los países con episodios de clase
        cl = set(F[F.clase].iso3)
        a = AP[AP.anio <= 2025]; tot = (a.protesta + a.violenta)
        ac['parte_clase_pct'] = round(float(tot[a.iso3.isin(cl)].sum() / tot.sum() * 100), 1)
        ac['paises_clase'] = len(cl)
        ac['total_2018_2025'] = int(tot.sum())
        try:   # población de esos países en 2018 (PWT, vía el globo), como término de comparación
            with open(os.path.join(dir_site, 'data', 'globo.json'), encoding='utf-8') as fg:
                gl = json.load(fg)
            j = gl['anios'].index(2018)
            pob = {k: v['pob'][j] for k, v in gl['paises'].items() if v['pob'][j]}
            ac['pob_clase_pct'] = round(sum(v for k, v in pob.items() if k in cl) / sum(pob.values()) * 100, 1)
        except (OSError, ValueError, KeyError):
            ac['pob_clase_pct'] = None
        ac['muertes_2018_2025'] = int((a.muertes_fuerza_excesiva + a.muertes_manif_violentas).sum())
        a.groupby('iso3')[['protesta', 'violenta', 'turba', 'muertes_fuerza_excesiva', 'muertes_manif_violentas']].sum().reset_index() \
            .to_csv(os.path.join(dir_res, 'antagonismo_acled_paises_2018_2025.csv'), index=False)
    out = dict(desde=DESDE, corte='%d-%02d' % FECHA_CORTE, episodios=epis, serie=serie, tray_mediana=tray_med, grupos=grupos, parte=parte,
               paises=X.replace({np.nan: None}).to_dict(orient='records'), trayectorias=tray, huelgas=hu, china=china, acled=ac,
               resumen=dict(fuertes=int(len(F)), clase=int(F.clase.sum()), paises=int(F.iso3.nunique()),
                            huelgas_generales=int(F.huelga_general.sum()), muertos=n(F.muertos.sum(), 0),
                            excluidos=int((E.excluido & (E.grande | E.largo | E.huelga_general | E.represion)).sum()),
                            carnegie=int(len(E[E.Country.notna() & E.Triggers.notna()]))))
    def limpio(o):
        if isinstance(o, dict): return {k: limpio(v) for k, v in o.items()}
        if isinstance(o, list): return [limpio(v) for v in o]
        if isinstance(o, (float, np.floating)): return None if not np.isfinite(o) else round(float(o), 3)
        if isinstance(o, np.integer): return int(o)
        if isinstance(o, np.bool_): return bool(o)
        return o
    out = limpio(out)
    os.makedirs(os.path.join(dir_site, 'data'), exist_ok=True)
    with open(os.path.join(dir_site, 'data', 'antagonismo.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False, default=lambda o: None)
    return out, E, X, S


if __name__ == '__main__':
    o, E, X, S = construir()
    r = o['resumen']
    print(f"Antagonismo: {r['fuertes']} episodios fuertes en {r['paises']} países ({r['clase']} de clase, "
          f"{r['huelgas_generales']} huelgas generales, {r['muertos']:.0f} muertos registrados); excluidos {r['excluidos']}")
    print(S.to_string(index=False))
