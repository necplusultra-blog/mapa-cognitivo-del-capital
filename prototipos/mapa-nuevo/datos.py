"""Datos del mapa nuevo: reúne series ya publicadas (mapa.json, mapa_series.json, mundo_tasas.csv, fuerzas.json). python datos.py REPO"""
import json,sys,csv,os
R=sys.argv[1]; J=lambda f:json.load(open(f'{R}/site/data/{f}.json'))
m,s,f=J('mapa'),J('mapa_series'),J('fuerzas'); tx={}
import yaml
for l,p in(('es','contenido/mapa.yml'),('en','contenido/en/mapa.yml')): tx[l]=yaml.safe_load(open(f'{R}/{p}'))
filas=list(csv.DictReader(open(f'{R}/resultados/mundo_tasas.csv'))); ids=[x[0] for x in m['mundo']['specs']]; ym=[int(q['anio']) for q in filas]
W=[[None if not q[i] else round(float(q[i])*100,3) for q in filas] for i in ids]
O=dict(anios=s['anios'],eeuu=dict(dims=m['eeuu']['dims'],dims_en=m['eeuu']['dims_en'],specs=[[x[0],x[2],x[3]] for x in m['eeuu']['specs']],arbol=m['eeuu']['arbol'],tasas=s['eeuu']),
 mundo=dict(dims=m['mundo']['dims'],dims_en=m['mundo']['dims_en'],specs=m['mundo']['specs'],anios=ym,tasas=W),quiebres=m['quiebres'],
 familias=[dict(e=x['e'],a=x['a'],n=x['n'],n_en=x['n_en'],g=x['g'],g_en=x['g_en']) for x in m['familias']],
 estaciones={l:tx[l]['lamina']['estaciones'] for l in tx},meta=m['meta'],
 jornada=[[q['anio'],q['necesario_efectivo_h'],q['plustrabajo_h']] for q in f['eeuu'] if q.get('necesario_efectivo_h')])
json.dump(O,open('datos.json','w'),ensure_ascii=False,separators=(',',':'),allow_nan=False); print(os.path.getsize('datos.json')//1024,'KB',O['jornada'][0],O['jornada'][-1],len(O['familias']))
import statistics as st
def idx(r):
    v=[x for x in r if x is not None]; a=sum(v)/len(v); return [None if x is None else x/a*100 for x in r]
I=[idx(r) for r in W]
for y in(1960,1970,1984,2000,2008,2023): k=ym.index(y); print(y,round(st.median([r[k] for r in I if r[k] is not None]),1),sum(r[k] is not None for r in I))
print('2023<1960',sum(1 for r in I if r[ym.index(1960)] and r[ym.index(2023)] is not None and r[ym.index(2023)]<r[ym.index(1960)]),ym[0],ym[-1])
i=[x[0] for x in m['eeuu']['specs']].index('B|b|cc|neta|ppi-incl|K-todo|noutil'); print(i,s['eeuu'][i][0],s['eeuu'][i][24],s['eeuu'][i][34],s['eeuu'][i][-1])
