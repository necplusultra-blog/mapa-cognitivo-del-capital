"""Imperialismo y contienda geopolítica (12 dic. 2026; decisiones de Pablo).

Piezas (Pablo): drenaje del Sur; bases, alianzas y bloques; rivalidad EE.UU.–China; sanciones y alineamientos;
participación en guerras en curso; efectivos militares; arsenales nucleares y el detalle de sus capacidades;
proyectos armamentísticos en desarrollo; y, «muy importante», cómo el control de ciertos territorios está conectado
a las cadenas globales de valor, al genocidio y a la extracción en la mina planetaria.

Marco (Pablo): varias lecturas, como en la capa de las mujeres (Lenin y Luxemburgo; intercambio desigual: Emmanuel,
Amin, Hickel; Harvey; Kurz), más una lectura propia basada en la tesis. China: mostrar el debate, señalando que en
China imperan las relaciones de producción capitalistas —y, por lo tanto, predomina la relación de explotación entre
el capital y el trabajo vivo—, con características específicas que serán objeto de una investigación posterior.

Fuentes (caché en datos_cache/imperialismo/):
  - Banco Mundial: ingreso primario neto (BN.GSR.FCTY.CD), servicio de la deuda externa (DT.TDS.DECT.CD y % de las
    exportaciones), manufactura, exportaciones, PIB PPA, patentes de residentes, gasto en I+D, efectivos (hasta 2020);
  - SIPRI Yearbook 2026, cap. 8 (fuerzas nucleares a enero de 2026): nuclear_sipri_2026.csv;
  - IISS, The Military Balance 2024–2025, vía Wikipedia (efectivos activos, reserva, paramilitares);
  - Wikipedia, «List of ongoing armed conflicts» y «List of countries with overseas military bases» (12 dic. 2026);
  - bloques (OTAN, BRICS y socios, OCS) a diciembre de 2026;
  - territorios y programas de armamento: selección propia con la fuente de cada dato (territorios_2026.csv,
    programas_armamento_2026.csv);
  - opcionales, cuando estén en caché: sanciones (OpenSanctions), votaciones de la Asamblea General de la ONU
    (Voeten et al.), reservas por moneda (FMI, COFER).
"""
import json, os
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'datos_cache', 'imperialismo')
WB = ['BN.GSR.FCTY.CD', 'DT.TDS.DECT.CD', 'DT.TDS.DECT.EX.ZS', 'MS.MIL.TOTL.P1', 'NV.IND.MANF.CD', 'NE.EXP.GNFS.CD',
      'IP.PAT.RESD', 'NY.GDP.MKTP.CD', 'NY.GDP.MKTP.PP.CD', 'GB.XPD.RSDV.GD.ZS', 'MS.MIL.TOTL.TF.ZS']


def descargar():
    from sismografo.mujeres import _get
    filas = []
    try:
        for ind in WB:
            for x in json.loads(_get('https://api.worldbank.org/v2/country/all/indicator/%s?format=json&per_page=20000&date=2000:2025' % ind))[1] or []:
                if x['value'] is not None and x.get('countryiso3code'):
                    filas.append(dict(iso3=x['countryiso3code'], anio=int(x['date']), serie=ind, valor=float(x['value'])))
        pd.DataFrame(filas).to_csv(os.path.join(DIR, 'banco_mundial_imperialismo.csv'), index=False, float_format='%.6g')
    except Exception as e:  # noqa: BLE001
        print('Banco Mundial (imperialismo): se usa la copia guardada', repr(e))
    descargar_opcionales()



# Listas de sanciones de Estados y de la ONU (OpenSanctions). No se usan las listas de terrorismo nacionales: sólo
# las de los Estados que sancionan a otros Estados, a sus empresas y a sus funcionarios (13 dic. 2026).
EMISORES = [  # id de OpenSanctions, emisor (es, en), grupo
    ('us_ofac_sdn', 'EE.UU. (OFAC, SDN)', 'US (OFAC, SDN)', 'occidente'), ('eu_fsf', 'Unión Europea', 'European Union', 'occidente'),
    ('gb_fcdo_sanctions', 'Reino Unido', 'United Kingdom', 'occidente'), ('ca_dfatd_sema_sanctions', 'Canadá', 'Canada', 'occidente'),
    ('au_dfat_sanctions', 'Australia', 'Australia', 'occidente'), ('jp_mof_sanctions', 'Japón', 'Japan', 'occidente'),
    ('ch_seco_sanctions', 'Suiza', 'Switzerland', 'occidente'), ('ua_nsdc_sanctions', 'Ucrania', 'Ukraine', 'occidente'),
    ('un_sc_sanctions', 'Consejo de Seguridad de la ONU', 'UN Security Council', 'onu'),
    ('ru_mfa_sanctions', 'Rusia', 'Russia', 'rusia_china'), ('cn_sanctions', 'China', 'China', 'rusia_china')]
MONEDAS = {'CI_USD': 'usd', 'CI_EUR': 'eur', 'CI_CNY': 'cny', 'CI_JPY': 'jpy', 'CI_GBP': 'gbp', 'CI_CAD': 'cad', 'CI_AUD': 'aud', 'CI_CHF': 'chf', 'CI_OTHC': 'otras'}


def descargar_opcionales():
    """Sanciones (OpenSanctions) y reservas por moneda (FMI, COFER) → datos_cache/imperialismo/*.json."""
    import io, urllib.request
    import pycountry
    def get(url, accept=None):
        h = {'User-Agent': 'Mozilla/5.0 mapa-cognitivo-del-capital'}
        if accept: h['Accept'] = accept
        with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120) as r:
            return r.read()
    def iso3(a2):
        a2 = a2.upper()
        if a2 == 'XK': return 'XKX'
        c = pycountry.countries.get(alpha_2=a2)
        return c.alpha_3 if c else None
    try:
        em, paises, fecha = [], {}, None
        for ds, es, en, grupo in EMISORES:
            idx = json.loads(get('https://data.opensanctions.org/datasets/latest/%s/index.json' % ds))
            st = json.loads(get(idx['statistics_url']))
            fecha = max(fecha or '', idx.get('updated_at', '')[:10])
            em.append(dict(id=ds, es=es, en=en, grupo=grupo, objetivos=int(idx.get('target_count') or st['targets']['total'])))
            for c in st['targets']['countries']:
                i = iso3(c['code'])
                if not i: continue
                d = paises.setdefault(i, {'occidente': 0, 'onu': 0, 'rusia_china': 0, 'emisores': {}})
                d[grupo] += int(c['count']); d['emisores'][ds] = int(c['count'])
        with open(os.path.join(DIR, 'sanciones.json'), 'w', encoding='utf-8') as f:
            json.dump(dict(fecha=fecha, fuente='OpenSanctions (CC BY-NC 4.0); sólo recuentos agregados', emisores=em, paises=paises), f, ensure_ascii=False, separators=(',', ':'))
    except Exception as e:  # noqa: BLE001
        print('OpenSanctions: se usa la copia guardada', repr(e))
    try:
        t = get('https://api.imf.org/external/sdmx/2.1/data/IMF.STA,COFER,7.0.1/G001.AFXRA..SHRO_PT.Q', 'application/vnd.sdmx.data+csv;version=1.0.0').decode('utf-8')
        D = pd.read_csv(io.StringIO(t), usecols=['INDICATOR', 'FXR_CURRENCY', 'TYPE_OF_TRANSFORMATION', 'TIME_PERIOD', 'OBS_VALUE'])
        D = D[(D.INDICATOR == 'AFXRA') & (D.TYPE_OF_TRANSFORMATION == 'SHRO_PT') & D.FXR_CURRENCY.isin(MONEDAS)]
        Pv = D.pivot_table(index='TIME_PERIOD', columns='FXR_CURRENCY', values='OBS_VALUE').rename(columns=MONEDAS)
        anual = Pv[Pv.index.str.endswith('Q4')].copy(); anual.index = anual.index.str[:4].astype(int)
        ult = Pv.index.max()
        serie = [dict(anio=int(a), **{k: (None if pd.isna(v) else round(float(v), 2)) for k, v in r.items()}) for a, r in anual.iterrows()]
        with open(os.path.join(DIR, 'cofer.json'), 'w', encoding='utf-8') as f:
            json.dump(dict(ultimo=ult, ultimo_valores={k: (None if pd.isna(v) else round(float(v), 2)) for k, v in Pv.loc[ult].items()}, serie=serie,
                           fuente='FMI, COFER (parte de las reservas asignadas, IV trimestre de cada año)'), f, ensure_ascii=False, separators=(',', ':'))
    except Exception as e:  # noqa: BLE001
        print('FMI COFER: se usa la copia guardada', repr(e))


def _n(x, d=1):
    return None if x is None or pd.isna(x) else round(float(x), d)


def _ultimo(P, iso, col, desde=2015):
    try:
        s = P.loc[iso][col].dropna()
    except KeyError:
        return None, None
    s = s[s.index >= desde]
    return (int(s.index[-1]), float(s.iloc[-1])) if len(s) else (None, None)


def construir(dir_res=None, dir_site=None, descarga=False):
    dir_res = dir_res or os.path.join(RAIZ, 'resultados')
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    if descarga: descargar()
    from sismografo.globo import _nombres
    nom = _nombres()
    W = pd.read_csv(os.path.join(DIR, 'banco_mundial_imperialismo.csv'))
    P = W.pivot_table(index=['iso3', 'anio'], columns='serie', values='valor')
    grupos = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_grupos.csv'))
    grupos['ingreso'] = grupos.ingreso.astype(str).str.strip()
    agregados = set(grupos[grupos.ingreso == 'Aggregates'].iso3)
    sur = set(grupos[grupos.ingreso.isin(['Low income', 'Lower middle income', 'Upper middle income'])].iso3)
    # μ̄ (dólares por hora de la masa mundial) y masa bruta por año, de guerra.json (estimación central)
    with open(os.path.join(dir_site, 'data', 'guerra.json'), encoding='utf-8') as f:
        G = json.load(f)
    mu = {r['anio']: r['mu_mundial'] for r in G['mundo'] if r.get('mu_mundial')}
    masa = {r['anio']: r['gasto_militar_mill_h'] / r['gasto_pct_masa_bruta'] * 100 / 1e3 for r in G['mundo'] if r.get('gasto_pct_masa_bruta')}

    # ---- drenaje: suma de los países de ingreso bajo y medio
    serie_dren = []
    for a in range(2000, 2026):
        try: X = P.xs(a, level='anio')
        except KeyError: continue
        X = X[X.index.isin(sur)]
        ip = X['BN.GSR.FCTY.CD'].dropna(); ds = X['DT.TDS.DECT.CD'].dropna()
        r = dict(anio=a, renta_primaria_neta_mmusd=_n(ip.sum() / 1e9, 0), n_renta=int(len(ip)),
                 servicio_deuda_mmusd=_n(ds.sum() / 1e9, 0), n_deuda=int(len(ds)))
        if a in mu:
            r['renta_primaria_mm_h'] = _n(-ip.sum() / mu[a] / 1e9, 1)
            r['servicio_deuda_mm_h'] = _n(ds.sum() / mu[a] / 1e9, 1)
        serie_dren.append(r)

    # ---- rivalidad EE.UU.–China: parte de cada uno en el total mundial
    def parte(col, iso, a, suma=False):
        try:
            v = P.loc[(iso, a), col]
            tot = P.xs(a, level='anio')[col]
            tot = tot[~tot.index.isin(agregados)].sum() if suma else P.loc[('WLD', a), col]
            return _n(v / tot * 100, 1) if pd.notna(v) and tot else None
        except KeyError:
            return None
    Gm = pd.read_csv(os.path.join(RAIZ, 'datos_cache', 'banco_mundial_guerra.csv'))
    Gm = Gm[Gm.serie == 'gasto_militar_usd'].pivot_table(index='anio', columns='iso3', values='valor')
    rival = []
    for a in range(2000, 2026):
        r = dict(anio=a)
        for iso, k in (('USA', 'eeuu'), ('CHN', 'china')):
            r[k + '_pib_ppa'] = parte('NY.GDP.MKTP.PP.CD', iso, a)
            r[k + '_manufactura'] = parte('NV.IND.MANF.CD', iso, a)
            r[k + '_exportaciones'] = parte('NE.EXP.GNFS.CD', iso, a)
            r[k + '_patentes'] = parte('IP.PAT.RESD', iso, a, suma=True)
            r[k + '_gasto_militar'] = _n(Gm.loc[a, iso] / Gm.loc[a, 'WLD'] * 100, 1) if a in Gm.index and iso in Gm.columns and 'WLD' in Gm.columns and pd.notna(Gm.loc[a, iso]) else None
        rival.append(r)

    # ---- capas por país
    N = pd.read_csv(os.path.join(DIR, 'nuclear_sipri_2026.csv'))
    E = pd.read_csv(os.path.join(DIR, 'efectivos_militares_iiss_wikipedia_2026-12-12.csv')).set_index('iso3')
    B = pd.read_csv(os.path.join(DIR, 'bases_extranjeras_wikipedia_2026-12-12.csv'))
    BL = pd.read_csv(os.path.join(DIR, 'bloques_2026.csv'))
    C = pd.read_csv(os.path.join(DIR, 'conflictos_wikipedia_2026-12-12.tsv'), sep='\t')
    T = pd.read_csv(os.path.join(DIR, 'territorios_2026.csv'))
    PR = pd.read_csv(os.path.join(DIR, 'programas_armamento_2026.csv'))
    import pycountry
    def iso_nombre(n):
        al = {'Palestine': 'PSE', 'Syria': 'SYR', 'Iran': 'IRN', 'Russia': 'RUS', 'Democratic Republic of the Congo': 'COD', 'Ivory Coast': 'CIV',
              'Somaliland': 'SOM', 'Bolivia': 'BOL', 'Venezuela': 'VEN', 'Tanzania': 'TZA', 'Turkey': 'TUR', 'Laos': 'LAO', 'Sahrawi Republic': 'ESH'}
        if n in al: return al[n]
        try: return pycountry.countries.lookup(n).alpha_3
        except LookupError: return None
    paises = {}
    def put(iso, k, v):
        if v is None or iso is None: return
        paises.setdefault(iso, {})[k] = v
    for iso in set(P.index.get_level_values(0)) - agregados:
        a, v = _ultimo(P, iso, 'BN.GSR.FCTY.CD'); a2, g = _ultimo(P, iso, 'NY.GDP.MKTP.CD')
        if v is not None: put(iso, 'renta', [a, _n(v / 1e9, 2), _n(v / g * 100, 1) if g and a2 == a else None])
        a, v = _ultimo(P, iso, 'DT.TDS.DECT.CD'); a2, x = _ultimo(P, iso, 'DT.TDS.DECT.EX.ZS')
        if v is not None: put(iso, 'deuda', [a, _n(v / 1e9, 2), _n(x, 1) if a2 == a else None])
    for iso, r in E.iterrows():
        put(iso, 'efectivos', [int(r.activos), int(r.reserva), int(r.paramilitares), int(r.total)])
    for r in N.itertuples():
        put(r.iso3, 'nuclear', [int(r.inventario_total), int(r.arsenal_militar), int(r.desplegadas), int(r.arsenal_2025)])
    for iso, g in B.groupby('despliega'):
        put(iso, 'bases_fuera', sorted(g.anfitrion.tolist()))
    for iso, g in B.groupby('anfitrion'):
        put(iso, 'bases_ajenas', sorted(g.despliega.tolist()))
    for r in BL.itertuples():
        for iso in r.iso3.split(';'):
            paises.setdefault(iso, {}).setdefault('bloques', []).append(r.bloque + ('*' if r.condicion == 'socio' else ''))
    for r in C.itertuples():
        for n in [x for x in str(r.lugares).split(' ') if x]:
            pass
    # los lugares de la tabla vienen separados por espacios: se reconocen nombres de varios términos
    nombres = sorted({c.name for c in pycountry.countries} | {'Palestine', 'Syria', 'Iran', 'Russia', 'Democratic Republic of the Congo', 'Ivory Coast',
                      'Somaliland', 'Bolivia', 'Venezuela', 'Tanzania', 'Turkey', 'Laos', 'Saudi Arabia', 'United Arab Emirates', 'South Sudan',
                      'Central African Republic', 'United States', 'El Salvador', 'Burkina Faso'}, key=len, reverse=True)
    guerras = []
    for r in C.itertuples():
        s, isos = ' ' + str(r.lugares) + ' ', []
        for n in nombres:
            if ' ' + n + ' ' in s:
                isos.append(iso_nombre(n)); s = s.replace(' ' + n + ' ', ' ')
        isos = list(dict.fromkeys(i for i in isos if i))
        m26 = str(r.muertes_2026).replace(',', '').replace('+', '')
        guerras.append(dict(conflicto=r.conflicto, nivel=int(r.nivel), inicio=int(r.inicio), paises=isos,
                            muertes_2026=int(m26) if m26.isdigit() else None, muertes_2025=str(r.muertes_2025), acumuladas=str(r.muertes_acumuladas)))
        for i in isos:
            paises.setdefault(i, {}).setdefault('guerras', []).append(len(guerras) - 1)
    # participaciones estatales externas documentadas (además de los lugares de la tabla)
    externas = {'Russo-Ukrainian war': ['PRK'], 'Arab–Israeli': ['USA']}
    for gi, gg in enumerate(guerras):
        for i in externas.get(gg['conflicto'], []):
            if i not in gg['paises']:
                gg['paises'].append(i); paises.setdefault(i, {}).setdefault('guerras', []).append(gi)

    territorios = T.to_dict(orient='records')
    for t in territorios: t['ejes'] = t['ejes'].split(';')
    programas = PR.to_dict(orient='records')
    nuclear = N.to_dict(orient='records')
    for r in nuclear:
        r['primer_ensayo'] = None if pd.isna(r['primer_ensayo']) else int(r['primer_ensayo'])

    # ---- resumen
    u = [r for r in serie_dren if r['renta_primaria_neta_mmusd'] is not None and r['n_renta'] >= 100][-1]
    ud = [r for r in serie_dren if r['servicio_deuda_mmusd'] and r['n_deuda'] > 80][-1]
    ur = rival[-1]
    def ultimo_valor(k):
        # último año en que hay dato para EE.UU. y para China a la vez, para comparar el mismo año
        par = k.replace('eeuu_', 'china_') if k.startswith('eeuu_') else k.replace('china_', 'eeuu_')
        v = [(r['anio'], r[k]) for r in rival if r.get(k) is not None and r.get(par) is not None]
        return v[-1] if v else (None, None)
    resumen = dict(
        drenaje_anio=u['anio'], renta_primaria_neta_mmusd=u['renta_primaria_neta_mmusd'], renta_primaria_mm_h=u.get('renta_primaria_mm_h'), renta_n=u['n_renta'],
        deuda_anio=ud['anio'], servicio_deuda_mmusd=ud['servicio_deuda_mmusd'], servicio_deuda_mm_h=ud.get('servicio_deuda_mm_h'), deuda_n=ud['n_deuda'],
        masa_mm_h=_n(masa.get(ud['anio']), 0),
        hickel_mm_h_2021=826, hickel_billones_eur_2021=16.9,
        nuclear_total=int(N.inventario_total.sum()), nuclear_arsenal=int(N.arsenal_militar.sum()), nuclear_desplegadas=int(N.desplegadas.sum()),
        efectivos_activos_mill=_n(E.activos.sum() / 1e6, 1), efectivos_total_mill=_n(E.total.sum() / 1e6, 1),
        bases_eeuu_paises_lista=int((B.despliega == 'USA').sum()), bases_eeuu_vine=750, bases_eeuu_vine_paises=80,
        guerras_mayores=int(sum(1 for g in guerras if g['nivel'] == 0)), guerras_menores=int(sum(1 for g in guerras if g['nivel'] == 1)),
        muertes_guerras_2026=int(sum(g['muertes_2026'] or 0 for g in guerras)),
        **{k: ultimo_valor(k) for k in ['eeuu_pib_ppa', 'china_pib_ppa', 'eeuu_manufactura', 'china_manufactura', 'eeuu_exportaciones', 'china_exportaciones',
                                        'eeuu_patentes', 'china_patentes', 'eeuu_gasto_militar', 'china_gasto_militar']})
    for k in ['eeuu_renta', 'china_renta']:
        iso = 'USA' if k.startswith('eeuu') else 'CHN'
        resumen[k] = paises.get(iso, {}).get('renta')
    # sanciones por país (OpenSanctions): objetivos en listas occidentales, de la ONU y de Rusia y China
    fs = os.path.join(DIR, 'sanciones.json')
    if os.path.exists(fs):
        with open(fs, encoding='utf-8') as fh: SA = json.load(fh)
        for i, d in SA['paises'].items():
            if d['occidente'] or d['onu'] or d['rusia_china']:
                paises.setdefault(i, {})['sanciones'] = [d['occidente'], d['onu'], d['rusia_china']]
    # opcionales
    for nombre in ['sanciones', 'onu_alineamiento', 'cofer']:
        f = os.path.join(DIR, nombre + '.json')
        if os.path.exists(f):
            with open(f, encoding='utf-8') as fh: resumen[nombre] = json.load(fh)
            resumen[nombre].pop('paises', None)   # las sanciones por país ya están en paises[iso]['sanciones']
    os.makedirs(dir_res, exist_ok=True)
    pd.DataFrame(serie_dren).to_csv(os.path.join(dir_res, 'imperialismo_drenaje.csv'), index=False)
    pd.DataFrame(rival).to_csv(os.path.join(dir_res, 'imperialismo_rivalidad_eeuu_china.csv'), index=False)
    N.to_csv(os.path.join(dir_res, 'imperialismo_nuclear_sipri_2026.csv'), index=False)
    B.to_csv(os.path.join(dir_res, 'imperialismo_bases.csv'), index=False)
    out = dict(resumen=resumen, paises=paises, drenaje=serie_dren, rivalidad=rival, nuclear=nuclear, programas=programas,
               territorios=territorios, guerras=guerras, bases=B.values.tolist(),
               nombres={i: list(nom(i)) for i in set(B.despliega) | set(N.iso3) | set(T.iso3)})
    with open(os.path.join(dir_site, 'data', 'imperialismo.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    return out


if __name__ == '__main__':
    o = construir(); print(json.dumps(o['resumen'], ensure_ascii=False))
