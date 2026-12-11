"""FAOSTAT → agregados compactos para el granero planetario y el hambre (11 dic. 2026).

Lee los archivos masivos de FAOSTAT (https://www.fao.org/faostat/en/#data, «Bulk downloads»; servidor
bulks-faostat.fao.org) desde FAO_DIR (por defecto datos_brutos/fao/):
  - FoodBalanceSheets_E_All_Data_(Normalized).csv   (balances alimentarios, 2010–2024)
  - Food_Security_Data_E_All_Data_(Normalized).csv  (indicadores de seguridad alimentaria, SOFI)
  - tm_basicos.csv: extracto de Trade_DetailedTradeMatrix_E_All_Data_(Normalized).csv (8,5 GB) con las
    importaciones (elemento 5610) de los alimentos básicos desde 2010; se obtiene con
      awk -F'","' 'NR==1{print;next} ($7=="15"||$7=="16"||$7=="56"||$7=="30"||$7=="236"||$7=="257"||$7=="44"||
          $7=="83"||$7=="162"||$7=="128") && $10=="5610" && $13+0>=2010' Trade_…csv > tm_basicos.csv

y escribe en datos_cache/fao/:
  - granero_paises.csv: país × año: población, producción vegetal primaria en kcal por persona y día, suministro
    alimentario (kcal/persona/día), producción, importación, exportación y piensos de cereales (miles de t);
  - granero_mundo.csv: lo mismo para el mundo, con los usos de los cereales (alimento, pienso, otros usos,
    pérdidas) y las necesidades de energía (media y mínima) de SOFI;
  - granero_flujos.csv: importaciones bilaterales de los alimentos básicos en kilocalorías (exportador → importador),
    los 300 mayores pares de cada año;
  - hambre_paises.csv: país × año (valor anual o, si no hay, el promedio trienal centrado): subalimentación,
    inseguridad alimentaria grave y moderada o grave (FIES), emaciación y retraso del crecimiento infantil.

Producción vegetal primaria en kilocalorías: producción de cada producto vegetal de los balances × kilocalorías por
kilogramo del mismo producto en el suministro alimentario mundial (kcal de alimento ÷ toneladas de alimento). Para no
contar dos veces se excluyen la caña y la remolacha (entra el azúcar en bruto), los aceites salvo el de palma (entran
las semillas), los edulcorantes derivados del maíz y las bebidas alcohólicas.
"""
import os, sys
import numpy as np
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAO = os.environ.get('FAO_DIR', os.path.join(RAIZ, 'datos_brutos', 'fao'))
DEST = os.path.join(RAIZ, 'datos_cache', 'fao')
ANIMAL = set(range(2731, 2790)) | {2848, 2945}
EXCLUIR = {2536, 2537, 2543, 2562, 2655, 2656, 2657, 2658, 2659} | (set(range(2571, 2587)) - {2577})
CEREALES = 2905
# kcal por kg de los productos del comercio (tablas de composición; aproximación declarada)
KCAL_KG = {15: 3340, 16: 3640, 56: 3650, 30: 3600, 236: 4460, 257: 8840, 44: 3540, 83: 3290, 162: 3800, 128: 3400}
NOMBRE_TM = {15: 'trigo', 16: 'trigo', 56: 'maiz', 30: 'arroz', 236: 'soya', 257: 'palma', 44: 'cebada', 83: 'sorgo', 162: 'azucar', 128: 'yuca'}
FS = {'210040': 'subalimentacion_pct', '210010': 'subalimentados_mill', '210400': 'inseg_grave_pct', '210070': 'inseg_grave_mill',
      '210090': 'inseg_modgrave_pct', '210080': 'inseg_modgrave_mill', '21026': 'emaciacion_pct', '210260': 'emaciacion_mill',
      '21025': 'retraso_pct', '210250': 'retraso_mill', '21057': 'ader_kcal', '21056': 'mder_kcal'}
FS3 = {'210041': 'subalimentacion_pct', '210011': 'subalimentados_mill', '210401': 'inseg_grave_pct', '210071': 'inseg_grave_mill',
       '210091': 'inseg_modgrave_pct', '210081': 'inseg_modgrave_mill'}


def m49_iso3(m):
    try:
        import pycountry
        c = pycountry.countries.get(numeric=str(int(str(m).strip("'"))).zfill(3))
        return c.alpha_3 if c else None
    except (ValueError, LookupError):
        return None


def balances():
    F = pd.read_csv(os.path.join(FAO, 'FoodBalanceSheets_E_All_Data_(Normalized).csv'), encoding='latin1', low_memory=False,
                    usecols=['Area Code', 'Area Code (M49)', 'Area', 'Item Code', 'Element Code', 'Year', 'Value'])
    F['iso3'] = F['Area Code (M49)'].map(m49_iso3)
    F.loc[F.Area == 'World', 'iso3'] = 'WLD'
    F = F[F.iso3.notna() & (F['Area Code'] != 351)]          # 351: China con Hong Kong, Macao y Taiwán (agregado)
    filas = []
    for y, Fy in F.groupby('Year'):
        w = Fy[Fy.iso3 == 'WLD'].pivot_table(index='Item Code', columns='Element Code', values='Value')
        fk = (w[661] / w[5142]).replace([np.inf, -np.inf], np.nan)
        d = Fy[(Fy['Element Code'] == 5511) & (Fy['Item Code'] < 2900) & ~Fy['Item Code'].isin(ANIMAL | EXCLUIR)].copy()
        d['kcal'] = d.Value * 1e6 * d['Item Code'].map(fk)
        kc = d.groupby('iso3').kcal.sum()
        pob = Fy[Fy['Element Code'] == 511].groupby('iso3').Value.first() * 1e3
        sup = Fy[(Fy['Element Code'] == 664) & (Fy['Item Code'] == 2901)].groupby('iso3').Value.first()
        ce = Fy[Fy['Item Code'] == CEREALES].pivot_table(index='iso3', columns='Element Code', values='Value')
        for iso in pob.index:
            p = pob[iso]
            if not p: continue
            c = ce.loc[iso] if iso in ce.index else pd.Series(dtype=float)
            filas.append(dict(iso3=iso, anio=int(y), poblacion=p, prod_veg_kcal_pc=kc.get(iso, np.nan) / p / 365,
                              suministro_kcal_pc=sup.get(iso, np.nan), cereales_prod_kt=c.get(5511, np.nan),
                              cereales_import_kt=c.get(5611, np.nan), cereales_export_kt=c.get(5911, np.nan),
                              cereales_alimento_kt=c.get(5142, np.nan), cereales_pienso_kt=c.get(5521, np.nan),
                              cereales_otros_kt=c.get(5154, np.nan), cereales_perdidas_kt=c.get(5123, np.nan),
                              cereales_procesado_kt=c.get(5131, np.nan)))
    return pd.DataFrame(filas)


def seguridad():
    S = pd.read_csv(os.path.join(FAO, 'Food_Security_Data_E_All_Data_(Normalized).csv'), encoding='latin1', low_memory=False,
                    dtype={'Item Code': str, 'Value': str})
    S = S[S.Element == 'Value']
    S['iso3'] = S['Area Code (M49)'].map(m49_iso3)
    S.loc[S.Area == 'World', 'iso3'] = 'WLD'
    S = S[S.iso3.notna()]
    S['v'] = pd.to_numeric(S.Value.str.replace('<', '', regex=False), errors='coerce')
    S.loc[S.Value.astype(str).str.startswith('<'), 'v'] = S.v / 2          # «<2,5»: se toma la mitad del umbral (declarado)
    anual = S[S['Item Code'].isin(FS) & S.Year.str.fullmatch(r'\d{4}')].copy()
    anual['serie'] = anual['Item Code'].map(FS); anual['anio'] = anual.Year.astype(int)
    tri = S[S['Item Code'].isin(FS3) & S.Year.str.contains('-')].copy()
    tri['serie'] = tri['Item Code'].map(FS3); tri['anio'] = tri.Year.str[:4].astype(int) + 1   # centro del trienio
    A = anual.pivot_table(index=['iso3', 'anio'], columns='serie', values='v')
    T = tri.pivot_table(index=['iso3', 'anio'], columns='serie', values='v')
    H = A.combine_first(T).reset_index()
    return H


def flujos():
    T = pd.read_csv(os.path.join(FAO, 'tm_basicos.csv'), low_memory=False)
    T = T[T['Item Code'].isin(KCAL_KG)]
    T['a'] = T['Reporter Country Code (M49)'].map(m49_iso3)     # importador (informante)
    T['de'] = T['Partner Country Code (M49)'].map(m49_iso3)     # exportador (socio)
    T = T[T.a.notna() & T.de.notna() & (T.a != T.de)]
    T['kcal_bill'] = T.Value * 1e3 * T['Item Code'].map(KCAL_KG) / 1e12   # t → kg × kcal/kg, en billones de kcal
    T['producto'] = T['Item Code'].map(NOMBRE_TM)
    G = T.groupby(['Year', 'de', 'a', 'producto']).kcal_bill.sum().reset_index()
    P = G.groupby(['Year', 'de', 'a']).kcal_bill.sum().reset_index()
    princ = G.sort_values('kcal_bill').groupby(['Year', 'de', 'a']).producto.last().reset_index()
    P = P.merge(princ, on=['Year', 'de', 'a']).rename(columns={'Year': 'anio', 'producto': 'principal'})
    tot = P.groupby('anio').kcal_bill.sum().rename('total_anio')
    P = P.sort_values(['anio', 'kcal_bill'], ascending=[True, False]).groupby('anio').head(300)
    return P, tot, G.groupby(['Year', 'producto']).kcal_bill.sum().reset_index()


def main():
    os.makedirs(DEST, exist_ok=True)
    B = balances()
    B[B.iso3 != 'WLD'].to_csv(os.path.join(DEST, 'granero_paises.csv'), index=False, float_format='%.6g')
    H = seguridad()
    M = B[B.iso3 == 'WLD'].merge(H[H.iso3 == 'WLD'], on=['iso3', 'anio'], how='left')
    P, tot, prod = flujos()
    M = M.merge(tot.rename_axis('anio').reset_index(), on='anio', how='left').rename(columns={'total_anio': 'comercio_basicos_kcal_bill'})
    M.to_csv(os.path.join(DEST, 'granero_mundo.csv'), index=False, float_format='%.6g')
    H[H.iso3 != 'WLD'].to_csv(os.path.join(DEST, 'hambre_paises.csv'), index=False, float_format='%.6g')
    P.to_csv(os.path.join(DEST, 'granero_flujos.csv'), index=False, float_format='%.6g')
    prod.rename(columns={'Year': 'anio'}).to_csv(os.path.join(DEST, 'granero_comercio_productos.csv'), index=False, float_format='%.6g')
    print(M[['anio', 'poblacion', 'prod_veg_kcal_pc', 'suministro_kcal_pc', 'ader_kcal', 'mder_kcal', 'subalimentados_mill',
             'inseg_grave_mill', 'comercio_basicos_kcal_bill']].to_string(index=False))
    print(len(B), 'filas país-año;', len(H), 'filas de hambre;', len(P), 'flujos')


if __name__ == '__main__':
    main()
