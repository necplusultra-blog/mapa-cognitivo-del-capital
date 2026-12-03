"""B2 por ocupaciones: agrega las tablas nacionales por rama de 4 dígitos de la OEWS (BLS) en la masa salarial de cada
grupo de ocupaciones, por supersector productivo. Se corre localmente con los archivos que Pablo descarga de
https://www.bls.gov/oes/tables.htm (fila «Industry: National industry-specific and by ownership», archivos
oesmAAin4.zip ya descomprimidos; el BLS rechaza las descargas automáticas desde el contenedor). Resultado:
datos_cache/oews_b2.csv, que lee sismografo/ocupaciones.py.

Uso: OEWS_DIR=/ruta/a/OEWS python herramientas/oews.py

Clasificación (decisiones de Pablo, 2 dic. 2026), dentro de las ramas productivas:
  g1  obreros, técnicos, ingenieros, diseñadores y demás ocupaciones sin mando ............. productivo
  g2  gerentes de producción, ingeniería, construcción, informática, logística y ciencias .. productivo sólo hasta el
      salario de los técnicos e ingenieros sin mando de su supersector (SOC 15, 17 y 19 de g1); el excedente es salario
      de dirección (ganancia empresarial) y va al plusvalor. Variante estricta: todo g2 improductivo.
  g3  supervisores directos (título con «supervisor») ...................................... improductivo (vigilancia)
  g3b guardias de seguridad (33-9032) ........................... improductivo (vigilancia de la propiedad; método de
      Claude, a confirmar por Pablo; se informa por separado)
  g4  recursos humanos y relaciones laborales ............................................... improductivo (vigilancia)
  g5  ventas, marketing, compras, finanzas y contabilidad, servicio al cliente .............. improductivo (circulación)
  g6  alta dirección (SOC 11-1) ............................................................. improductivo
  g7  administración general (oficina y apoyo administrativo, otros gerentes, analistas de gestión, legales) .. improductivo
"""
import os
import re
import glob
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'datos_cache', 'oews_b2.csv')

# supersectores productivos de la CES (códigos como en descarga.CES_SUPERSECTORES) según el NAICS de 4 dígitos
def supersector(n4):
    n2 = n4[:2]
    if n4 == '1133' or n2 == '21': return '10000000'
    if n2 == '23': return '20000000'
    if n2 in ('31', '32', '33'): return '30000000'
    if n2 in ('48', '49'): return '43000000'
    if n2 == '22': return '44220000'
    if n2 == '51': return '50000000'
    if n2 in ('54', '55', '56'):
        return None if n4 in ('5411', '5412', '5418') else '60000000'   # jurídicos, contables y publicidad: improductivos
    if n2 in ('61', '62'): return '65000000'
    if n2 in ('71', '72'): return '70000000'
    if n2 == '81': return '80000000'
    return None   # comercio, finanzas, inmobiliario, gobierno: ramas improductivas


G2 = {'11-3051', '11-9021', '11-9041', '11-3021', '11-3071', '11-9121', '11-9013'}
HR = ('11-304', '11-311', '11-312', '11-313', '13-107', '13-114', '13-115', '43-4161')
CIRC = ('11-2', '11-3031', '11-3061', '13-102', '13-2', '13-1161', '41-', '43-3', '43-4051', '43-4151', '27-3031')
ADMIN = ('43-', '11-', '13-1', '23-')


def grupo(code, title):
    t = str(title).lower()
    if 'supervisor' in t: return 'g3'
    if code == '33-9032': return 'g3b'
    if code.startswith('11-1'): return 'g6'
    if code in G2: return 'g2'
    if code.startswith(HR): return 'g4'
    if code.startswith(CIRC): return 'g5'
    if code.startswith(ADMIN): return 'g7'
    return 'g1'


def anio(path):
    b = os.path.basename(path)
    m = re.search(r'(20\d\d)', b)
    if m: return int(m.group(1))
    if b == 'nat4d_dl.xls': return 2009
    raise ValueError(b)


def num(s):
    return pd.to_numeric(s.astype(str).str.replace(',', '').str.strip(), errors='coerce')


def leer(path):
    d = pd.read_excel(path, engine='calamine')
    d.columns = [c.lower() for c in d.columns]
    # propiedad: privada (5) o mixta con privada (235, 57…); fuera las ramas puramente estatales (1, 2, 3)
    if 'own_code' in d.columns: d = d[~d['own_code'].astype(str).isin(['1', '2', '3'])]
    if 'i_group' in d.columns: d = d[d['i_group'] == '4-digit']
    d = d[~d['occ_code'].astype(str).str.endswith('0')]   # sólo ocupaciones detalladas (los niveles agregados terminan en 0)
    d = d.assign(emp=num(d['tot_emp']), sal=num(d['a_mean']))
    tope = d['sal'].max()
    hm = num(d['h_mean']) * 2080
    d['sal'] = d['sal'].fillna(hm)
    d.loc[d['a_mean'].astype(str).str.strip() == '#', 'sal'] = tope   # salario medio por encima del tope publicado
    d = d.dropna(subset=['emp', 'sal'])
    d['n4'] = d['naics'].astype(str).str.zfill(6).str[:4]
    d['ss'] = d['n4'].map(supersector)
    d = d.dropna(subset=['ss'])
    d['g'] = [grupo(c, t) for c, t in zip(d['occ_code'].astype(str), d['occ_title'])]
    d['masa'] = d['emp'] * d['sal']
    return d


def agregar(d, a):
    filas = []
    for ss, x in d.groupby('ss'):
        tec = x[(x.g == 'g1') & x.occ_code.astype(str).str[:2].isin(['15', '17', '19'])]
        cap = (tec.masa.sum() / tec.emp.sum()) if tec.emp.sum() > 0 else d[d.g == 'g1'].masa.sum() / d[d.g == 'g1'].emp.sum()
        g2 = x[x.g == 'g2']
        f = {'anio': a, 'supersector': ss, 'masa_total': x.masa.sum(), 'empleo_total': x.emp.sum(),
             'tope_g2': cap, 'masa_g2_hasta_tope': (g2.emp * g2.sal.clip(upper=cap)).sum()}
        for g in ('g1', 'g2', 'g3', 'g3b', 'g4', 'g5', 'g6', 'g7'):
            f[f'masa_{g}'] = x.loc[x.g == g, 'masa'].sum(); f[f'empleo_{g}'] = x.loc[x.g == g, 'emp'].sum()
        filas.append(f)
    return filas


def main():
    base = os.environ.get('OEWS_DIR', '/mnt/user-data/uploads/OEWS')
    arch = sorted(glob.glob(os.path.join(base, '**', 'nat4d*_dl*.xls*'), recursive=True))
    arch = [p for p in arch if 'owner' not in p and 'november' not in p]
    por_anio = {}
    for p in arch: por_anio.setdefault(anio(p), []).append(p)
    filas = []
    for a in sorted(por_anio):
        d = pd.concat([leer(p) for p in por_anio[a]])
        filas += agregar(d, a)
        print(a, len(d), f"{d.masa.sum() / 1e12:.2f} billones USD")
    out = pd.DataFrame(filas)
    out.to_csv(SALIDA, index=False, float_format='%.6g')
    print('Escrito', SALIDA, len(out))


if __name__ == '__main__':
    main()
