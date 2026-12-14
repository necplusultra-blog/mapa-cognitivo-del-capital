"""China: la modernización capitalista acelerada (13 dic. 2026; decisiones de Pablo).

Sección especial del Mapa, después de todas las capas temáticas. Debe mostrar las características del acelerado
proceso de modernización capitalista propio del «socialismo con características chinas». Posición de Pablo, ya
fijada en la capa de imperialismo: en China imperan las relaciones de producción capitalistas y, por lo tanto,
predomina la relación de explotación entre el capital y el trabajo vivo, con características específicas que esta
sección investiga.

Piezas (Pablo, formulario del 13 dic.): proletarización y hukou; tasa de plusvalor y masa de plustrabajo; salarios y
jornadas; protesta obrera (China Dissent Monitor); capital estatal y privado; deuda e inmobiliaria; tasa de ganancia
según distintas estimaciones; mercado mundial (ICIO) y Franja y Ruta. Lecturas: proletarización china (Chuang, Pun
Ngai, Hart-Landsberg y Burkett), economía política (Lo, Qi, Li, Roberts) y una lectura desde la tesis. Va como sección
propia de la portada (§10m).

Fuentes (caché en datos_cache/china/):
  - estimación central del mapa (site/data/globo.json): obreros productivos, plustrabajo, tasa de plusvalor en horas;
  - Oficina Nacional de Estadística de China (ONE): informes anuales de vigilancia de los trabajadores migrantes
    (农民工监测调查报告), salarios urbanos, jornadas, inversión inmobiliaria (nbs_*.csv y cifras_2025.csv, con la
    fuente de cada cifra);
  - FMI, Global Debt Database (api.imf.org): deuda de hogares, empresas no financieras y gobierno, % del PIB;
  - China Dissent Monitor (Freedom House): base descargable de eventos (chinadissent.net/download). Sólo se guardan
    y publican agregados (año × tipo, grupos, provincias), porque el sitio no declara una licencia de reutilización;
  - PWT 11.0 (resultados/paises_tasa_bruta.csv) y estimaciones publicadas de la tasa de ganancia
    (tasa_ganancia_estimaciones.csv);
  - OCDE, ICIO (resultados/transformacion_icio_paises.csv): horas que China cede en el comercio;
  - PIIE (Huang y Véron), parte privada de las 100 mayores cotizadas; Nedopil (2026), Franja y Ruta.
"""
import io, json, os, time, urllib.request
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'china')
GDDF = os.path.join(DIR, 'fmi_gdd_china.csv')
CDMF = os.path.join(DIR, 'cdm_agregados.csv')
CDMG = os.path.join(DIR, 'cdm_grupos.csv')
CDMP = os.path.join(DIR, 'cdm_provincias.csv')
GDD = {'F3T4_S14_POGDP_PT': 'hogares', 'F3T4_S11_POGDP_PT': 'empresas', 'FL_S13_POGDP_PT': 'gobierno', 'F3T4_PS_POGDP_PT': 'privada'}

# Clasificación de los eventos del CDM (reversible, a confirmar por Pablo). Se toma la primera que coincide.
TRABAJO_TEMAS = ('pay and benefits', 'social security', 'occupational safety', 'right to employment', 'employment contract')
VIVIENDA_TEMAS = ('delayed housing project', 'building quality', 'property management', 'property pricing', 'illegal property handover',
                  'interior finish', 'project plan violation', 'school district')
VIVIENDA_GRUPOS = ('property buyers', 'property owners', 'commercial tenants', 'tenants')
FINANZAS_TEMAS = ('fund withdrawal freeze', 'investment dispute', 'debt disputes')
FINANZAS_GRUPOS = ('investors', 'bank customers', 'creditors')
TIERRA_TEMAS = ('land or forced relocation', 'farming rights', 'agricultural rights', 'fishing rights')
LIBERTADES_TEMAS = ('freedom of belief', 'cultural and language rights', 'forced assimilation', 'sexual and gender diversity', 'gay marriage',
                    'freedom of speech', 'political change', 'state repression', 'fundamental human rights', 'petition rights', 'black jails')
TIPOS = ['trabajo', 'vivienda', 'finanzas', 'tierra', 'libertades', 'covid', 'otros']


def _get(url, espera=120, headers=None):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital', **(headers or {})})
    with urllib.request.urlopen(req, timeout=espera) as r:
        return r.read()


def tipo_cdm(issue, group):
    i, g = str(issue).lower(), str(group).lower()
    if any(t in i for t in TRABAJO_TEMAS) or g == 'workers' or g.endswith(' workers'):
        return 'trabajo'
    if any(t in i for t in VIVIENDA_TEMAS) or any(t == g or g.startswith(t + ',') for t in VIVIENDA_GRUPOS):
        return 'vivienda'
    if any(t in i for t in FINANZAS_TEMAS) or g in FINANZAS_GRUPOS or ('fraud' in i and g in ('investors', 'bank customers')):
        return 'finanzas'
    if any(t in i for t in TIERRA_TEMAS):
        return 'tierra'
    if any(t in i for t in LIBERTADES_TEMAS) or g in ('falun gong', 'christians', 'tibetans', 'uyghurs', 'muslims', 'ethnic mongolians', 'lgbt+ people'):
        return 'libertades'
    if 'covid' in i:
        return 'covid'
    return 'otros'


def agregar_cdm(xlsx_bytes):
    """Reduce la base de eventos del CDM a agregados publicables."""
    d = pd.read_excel(io.BytesIO(xlsx_bytes))
    d['fecha'] = pd.to_datetime(d['beginning date'], errors='coerce')
    d = d[d.fecha.notna()].copy()
    d['anio'] = d.fecha.dt.year
    d['trimestre'] = d.fecha.dt.to_period('Q').astype(str)
    d['tipo'] = [tipo_cdm(i, g) for i, g in zip(d['issue'], d['group'])]
    d['huelga'] = d['mode'].astype(str).str.contains('strike')
    d['represion'] = d['repression type'].astype(str).str.contains('arrest|violence', regex=True)
    A = d.groupby(['anio', 'trimestre', 'tipo']).agg(eventos=('tipo', 'size'), huelgas=('huelga', 'sum'), con_detenciones_o_violencia=('represion', 'sum')).reset_index()
    A['fecha_min'] = d.fecha.min().date().isoformat(); A['fecha_max'] = d.fecha.max().date().isoformat()
    A.to_csv(CDMF, index=False)
    d.groupby(['group', 'tipo']).size().rename('eventos').reset_index().sort_values('eventos', ascending=False).to_csv(CDMG, index=False)
    d.groupby(['province', 'tipo']).size().rename('eventos').reset_index().sort_values('eventos', ascending=False).to_csv(CDMP, index=False)


def descargar():
    os.makedirs(DIR, exist_ok=True)
    try:
        url = 'https://api.imf.org/external/sdmx/2.1/data/IMF.FAD,GDD,2.0.0/CHN..A'
        t = _get(url, headers={'Accept': 'application/vnd.sdmx.data+csv;version=1.0.0'}).decode('utf-8')
        G = pd.read_csv(io.StringIO(t), usecols=['INDICATOR', 'TIME_PERIOD', 'OBS_VALUE'])
        G = G[G.INDICATOR.isin(GDD)].dropna()
        G.columns = ['serie', 'anio', 'valor']
        G['serie'] = G.serie.map(GDD)
        G.sort_values(['serie', 'anio']).to_csv(GDDF, index=False, float_format='%.4f')
    except Exception as e:  # noqa: BLE001
        print('FMI GDD (China): se usa la copia guardada', repr(e))
    for k in range(3):
        try:
            agregar_cdm(_get('https://chinadissent.net/download', espera=180))
            break
        except Exception as e:  # noqa: BLE001
            if k == 2: print('China Dissent Monitor: se usan los agregados guardados', repr(e))
            time.sleep(15)


def _limpio(o):
    """Reemplaza NaN por None (JSON válido) y numpy por tipos de Python."""
    if isinstance(o, dict): return {k: _limpio(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [_limpio(v) for v in o]
    if hasattr(o, 'item'): o = o.item()
    if isinstance(o, float) and o != o: return None
    return o


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    if descarga: descargar()
    with open(os.path.join(dir_site, 'data', 'globo.json'), encoding='utf-8') as f:
        GL = json.load(f)
    anios, C, M = GL['anios'], GL['paises']['CHN'], GL['mundo']

    # ---- trabajo, plusvalor y masa (estimación central)
    T = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'china', 'nbs_trabajadores_migrantes.csv'))
    migr = dict(zip(T.anio, T.migrantes_mill)); ingr = dict(zip(T.anio, T.ingreso_mensual_yuan))
    tasa = pd.read_csv(os.path.join(dir_res, 'paises_tasa_bruta.csv')).set_index('anio')['CN'].dropna()
    icio = pd.read_csv(os.path.join(dir_res, 'transformacion_icio_paises.csv'))
    icio = icio[icio.pais == 'CHN'].set_index('anio')
    serie = []
    for i, a in enumerate(anios):
        r = dict(anio=a, obreros=_n(C['obreros'][i], 1), plus=_n(C['plus'][i], 1), plus_neto=_n(C['plus_neto'][i], 1),
                 e=_n(C['e'][i], 3), e_neta=_n(C['e_neta'][i], 3), horas=_n(C['horas'][i], 1), pob=_n(C['pob'][i], 1),
                 parte_masa=_n(100 * C['plus'][i] / M['plus'][i], 2) if M['plus'][i] else None,
                 parte_obreros=_n(100 * C['obreros'][i] / M['obreros'][i], 2) if M['obreros'][i] else None,
                 migrantes=_n(migr.get(a), 2), ingreso_migrantes=_n(ingr.get(a), 0),
                 tasa_pwt=_n(100 * tasa[a], 2) if a in tasa.index else None,
                 icio_mm_h=_n(icio.transferencia_mill_h[a] / 1e3, 1) if a in icio.index else None,
                 icio_pct=_n(icio.transferencia_pct_horas[a], 2) if a in icio.index else None)
        serie.append(r)
    S = pd.DataFrame(serie)
    base = S[S.anio == 2000].iloc[0]
    for k, c in (('masa', 'plus'), ('e', 'e'), ('obreros', 'obreros'), ('tasa', 'tasa_pwt')):
        S['i_' + k] = (100 * S[c] / base[c]).round(1)
    S.to_csv(os.path.join(dir_res, 'china_series.csv'), index=False)

    # ---- deuda (FMI, GDD)
    G = pd.read_csv(GDDF).pivot_table(index='anio', columns='serie', values='valor')
    deuda = [dict(anio=int(a), **{k: _n(v, 1) for k, v in r.items()}) for a, r in G.loc[2000:].iterrows()]

    # ---- China Dissent Monitor
    A = pd.read_csv(CDMF)
    cdm_anio = []
    for a, g in A.groupby('anio'):
        r = dict(anio=int(a)); r.update({t: int(g[g.tipo == t].eventos.sum()) for t in TIPOS})
        r['total'] = int(g.eventos.sum()); r['huelgas'] = int(g.huelgas.sum()); cdm_anio.append(r)
    tot = A.eventos.sum()
    partes = {t: _n(100 * A[A.tipo == t].eventos.sum() / tot, 1) for t in TIPOS}
    grupos = pd.read_csv(CDMG).groupby('group').eventos.sum().sort_values(ascending=False).head(8)
    prov = pd.read_csv(CDMP).groupby('province').eventos.sum().sort_values(ascending=False)
    trab = pd.read_csv(CDMG); trab = trab[trab.tipo == 'trabajo'].groupby('group').eventos.sum().sort_values(ascending=False)
    cdm = dict(desde=A.fecha_min.iloc[0], hasta=A.fecha_max.iloc[0], total=int(tot), huelgas=int(A.huelgas.sum()),
               detenciones_o_violencia=int(A.con_detenciones_o_violencia.sum()), partes=partes, por_anio=cdm_anio,
               grupos=[dict(grupo=g, eventos=int(v)) for g, v in grupos.items()],
               trabajo_construccion_pct=_n(100 * trab.get('construction workers', 0) / A[A.tipo == 'trabajo'].eventos.sum(), 1),   # sobre todos los eventos de trabajo, con o sin grupo
               provincias=[dict(provincia=p, eventos=int(v)) for p, v in prov.head(6).items()],
               guangdong_pct=_n(100 * prov.get('Guangdong', 0) / prov.sum(), 1))

    # ---- cifras curadas y estimaciones de la tasa de ganancia
    K = pd.read_csv(os.path.join(DIR, 'cifras_2025.csv'))
    cifras = {r.clave: dict(valor=r.valor, unidad=r.unidad, anio=int(r.anio), fuente=r.fuente, url=r.url) for r in K.itertuples()}
    E = pd.read_csv(os.path.join(DIR, 'tasa_ganancia_estimaciones.csv')).fillna('')
    estimaciones = E.to_dict(orient='records')

    u = S.dropna(subset=['plus']).iloc[-1]; t_ult = S.dropna(subset=['tasa_pwt']).iloc[-1]; i_ult = S.dropna(subset=['icio_mm_h']).iloc[-1]
    resumen = dict(
        anio=int(u.anio), obreros=u.obreros, obreros_2000=base.obreros, masa=u.plus, masa_2000=base.plus, parte_masa=u.parte_masa,
        parte_obreros=u.parte_obreros, e=u.e, e_2000=base.e, e_neta=u.e_neta, e_neta_2000=base.e_neta,
        e_max=_n(S.e.max(), 3), e_max_anio=int(S.loc[S.e.idxmax(), 'anio']),
        migrantes=S.migrantes.dropna().iloc[-1], migrantes_2008=migr[2008], ingreso=S.ingreso_migrantes.dropna().iloc[-1],
        tasa_2000=base.tasa_pwt, tasa_ult=t_ult.tasa_pwt, tasa_anio=int(t_ult.anio),
        tasa_max=_n(S.tasa_pwt.max(), 1), tasa_max_anio=int(S.loc[S.tasa_pwt.idxmax(), 'anio']),
        icio_anio=int(i_ult.anio), icio_mm_h=i_ult.icio_mm_h, icio_pct=i_ult.icio_pct, icio_2000=base.icio_mm_h, icio_pct_2000=base.icio_pct,
        deuda_anio=deuda[-1]['anio'], deuda_privada=deuda[-1].get('privada'), deuda_privada_2008=G.loc[2008, 'privada'].round(1),
        deuda_hogares=deuda[-1].get('hogares'), deuda_hogares_2008=G.loc[2008, 'hogares'].round(1),
        deuda_gobierno=deuda[-1].get('gobierno'), deuda_gobierno_2008=G.loc[2008, 'gobierno'].round(1))
    out = dict(resumen=resumen, serie=S.where(S.notna(), None).to_dict(orient='records'), deuda=deuda, cdm=cdm,
               cifras=cifras, estimaciones=estimaciones)
    pd.DataFrame(cdm_anio).to_csv(os.path.join(dir_res, 'china_protestas_cdm.csv'), index=False)
    with open(os.path.join(dir_site, 'data', 'china.json'), 'w', encoding='utf-8') as f:
        json.dump(_limpio(out), f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    print(f"China: {u.obreros:.0f} M de obreros productivos ({u.parte_obreros:.1f} % del mundo), masa {u.plus:.0f} mil M h "
          f"({u.parte_masa:.1f} %), e {base.e:.2f} → {u.e:.2f}; tasa PWT {base.tasa_pwt:.1f} → {t_ult.tasa_pwt:.1f} %; "
          f"CDM {tot} eventos, trabajo {partes['trabajo']} %, vivienda {partes['vivienda']} %")
    return out


if __name__ == '__main__':
    import sys
    construir(descarga='--descarga' in sys.argv)
