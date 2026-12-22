# Datos de las escenas nuevas: fotografías, nombres de episodios, hambre, IA, rutas, imperialismo, mujeres, salud mental y reacción
import json,glob,numpy as np,cv2,os
from collections import defaultdict
from datos_base import *
R='/home/claude/mapa-cognitivo-del-capital/site/data/'; S='/home/claude/globo-nuevo/'
J=lambda f:json.load(open(R+f+'.json'))
A=json.load(open('/tmp/an/data/antagonismo.json')); G=J('globo'); O=json.load(open(S+'datos/globo.json'))
# ---- fotografías (capturas de la versión web de Wikimedia Commons, 1200×800)
D='/tmp/claude-tool-results/'; D+=os.listdir(D)[0]+'/'
os.makedirs(S+'fotos',exist_ok=True); fot=[]
U='https://commons.wikimedia.org/wiki/File:'
import urllib.parse as up
for k,(fich,rec,arch,autor,lic,lu,fecha,pie,ep,nota) in FOTOS.items():
    f=[x for x in os.listdir(D) if x.endswith(fich+'.jpg')][0]; m=cv2.imread(D+f)
    if k=='IRN':   # rostros reconocibles: se difuminan
        z=m[235:460,0:690]; m[235:460,0:690]=cv2.GaussianBlur(z,(0,0),9)
    if k=='KAZ': z=m[45:175,60:1080]; m[45:175,60:1080]=cv2.GaussianBlur(z,(0,0),9)
    if rec: x,y,w=rec; m=m[y:y+w*2//3,x:x+w]
    cv2.imwrite(S+f'fotos/{k.lower()}.jpg',cv2.resize(m,(840,560),interpolation=cv2.INTER_AREA if m.shape[1]>840 else cv2.INTER_CUBIC),[1,80])
    e=[i for i,x in enumerate(A['episodios']) if (x['iso'],x['a'],x['m'])==ep and x['clase']]; assert len(e)==1,(k,ep,len(e))
    x=A['episodios'][e[0]]
    fot.append(dict(k=k.lower(),lat=x['lat'],lng=x['lng'],ini=round(x['a']+(x['m']-1)/12,3),f=fecha,pie=pie,autor=autor,lic=lic,lu=lu,url=U+up.quote(arch.replace(' ','_')),nota=nota,ep=e[0]))
assert set(NOMBRES)=={(e['iso'],e['a'],e['m']) for e in A['episodios'] if e['clase'] and not e['n_es']},(set(NOMBRES)^{(e['iso'],e['a'],e['m']) for e in A['episodios'] if e['clase'] and not e['n_es']})
O['epis']=[[e['lat'],e['lng'],round(e['a']+(e['m']-1)/12,3),e['fin'],e['pico'],e['muertos'],(0 if not e['clase'] else 2 if e['cont']=='subsistencia' else 1),int(e['hg']),e['n_es'] or NOMBRES.get((e['iso'],e['a'],e['m']),'') if e['clase'] else '',e['iso'],e['ciudad']] for e in A['episodios'] if e['lat'] is not None]
# índice de la foto → índice en la lista filtrada
ix={}; n=0
for i,e in enumerate(A['episodios']):
    if e['lat'] is not None: ix[i]=n; n+=1
for f in fot: f['ep']=ix[f['ep']]
O['fotos']=fot
# ---- hambre: un punto por cada 100.000 personas subalimentadas, según la población
g=J('granero'); ids=json.load(open(S+'datos/ids.json')); iid={k:i+1 for i,k in enumerate(ids)}
from geo import raster
I=raster(2048,1024); pais=lambda la,lo:I[min(1023,int((la+90)/180*1024)),int((lo+180)/360*2048)%2048]
pt=defaultdict(list)
for la,lo,c,a,b in G['puntos']: pt[c].append((la,lo,a+b*1.0))
CEN={k:p['centro'] for k,p in G['paises'].items()}
H={}; L=[]
for k,h in g['hambre'].items():
    if k not in iid: continue
    s=[ (h.get(str(y)) or [None]*8)[1] for y in range(2005,2025)]
    p=[ (h.get(str(y)) or [None]*8)[0] for y in range(2005,2025)]
    H[k]=[s,p]; mx=max([x for x in s if x] or [0]); N=int(round(mx*10))
    q=pt.get(k); 
    if not q or N<1: continue
    w=np.array([x[2] for x in q]); w=w/w.sum(); n=np.zeros(len(q)); esp=np.zeros(len(q))
    for j in range(N):
        c=int(np.argmax(w*(j+1)-n)); n[c]+=1; la,lo=q[c][:2]
        for t in range(40):
            z=esp[c]+.6; esp[c]+=1; r=.15*np.sqrt(z); th=z*2.39996+1.1; a2=la+r*np.sin(th); o2=lo+r*np.cos(th)/max(.2,np.cos(np.radians(la)))
            if pais(a2,o2)==iid[k]: break
        L+=[round(a2*100),round(o2*100),iid[k],j]
np.array(L,'<i2').tofile(S+'datos/hambre.bin'); print('puntos de hambre',len(L)//4,'sin puntos',[k for k in H if k not in pt and max([x for x in H[k][0] if x] or [0])>1])
rg=g['resumen']; O['hambre']=H; O['granero']={y:[f[:3] for f in v] for y,v in g['flujos'].items()}; O['granero_total']=g['comercio_total']; O['granero_res']={k:rg[k] for k in('prod_veg_kcal_pc','alimentables_mill','poblacion_mill','ader')}
O['hambre_mundo']={s['anio']:s['subalimentados_mill'] for s in g['serie']}
# ---- puntos por países, según la población (función común)
def reparte(k,N,paso=.6):
    q=pt.get(k) or ([(P0[0],P0[1],1)] if (P0:=CEN.get(k)) else None)
    if not q: return []
    w=np.array([x[2] for x in q]); w=w/w.sum(); n=np.zeros(len(q)); esp=np.zeros(len(q)); r_=[]
    for j in range(N):
        c=int(np.argmax(w*(j+1)-n)); n[c]+=1; la,lo=q[c][:2]
        for t in range(40):
            z=esp[c]+.6; esp[c]+=1; r=.15*np.sqrt(z)*(paso/.6); th=z*2.39996+1.1; a2=la+r*np.sin(th); o2=lo+r*np.cos(th)/max(.2,np.cos(np.radians(la)))
            if pais(a2,o2)==iid[k]: break
        r_+=[round(a2*100),round(o2*100),iid[k],j]
    return r_
Mj=J('mujeres')['paises']; L=[]; tm=0
for k,v in Mj.items():
    h=v.get('homicidio_m')
    if h and h[2] and k in iid: tm+=h[2]; L+=reparte(k,int(round(h[2]/100)))
np.array(L,'<i2').tofile(S+'datos/mujeres.bin'); print('puntos mujeres',len(L)//4,tm); O['muj_total']=tm
# ---- IA
O['ia']=[[f[0],f[1],f[2]] for f in G['ia']['flujos'] if f[2]>=.05]; O['ia_emp']=[[e['empresa'],e['lat'],e['lng'],e['ganancia_musd']] for e in G['ia']['empresas']]
# ---- rutas
for k in('cocaina','oro'): O['r_'+k]=[[r['lat1'],r['lng1'],r['lat2'],r['lng2'],r['volumen'],r['toneladas'],r['de_es'],r['a_es']] for r in G['rutas'][k]]
O['crim']=[c['paises'] for c in G['criminal'] if c['paises']]; O['crim_tot']=G['criminal_totales']; O['r_vol']=sorted({x[4] for k in('cocaina','oro') for x in O['r_'+k]}); print(O['r_vol'])
# ---- armas y vivienda
gg=J('guerra_globo'); ar=defaultdict(list)
for x in gg['armas']: ar[x[2]].append([x[0],x[1],x[3]])
O['armas']={y:[f for f in sorted(v,key=lambda f:-f[2]) if f[2]>=5] for y,v in ar.items()}; O['armas_total']={y:round(sum(f[2] for f in v)) for y,v in ar.items()}
O['armas_eeuu']={y:round(sum(f[2] for f in v if f[0]=='USA')/sum(f[2] for f in v)*100,1) for y,v in ar.items()}; O['top100']=gg['industria_total']
v=J('vivienda'); O['pob']={}; L=[]
for k,d in v['paises'].items():
    if k not in iid: continue
    ys=sorted(int(y) for y in d); f=lambda j:[round(float(np.interp(y,ys,[d[str(z)][j] or 0 for z in ys])),2) for y in range(2000,2025)]
    n,p=f(3),f(2); O['pob'][k]=[n,p]; L+=reparte(k,int(round(max(n)*5)))
np.array(L,'<i2').tofile(S+'datos/pobreza.bin'); print('puntos pobreza',len(L)//4,[ (2000+i,round(sum(x[0][i] for x in O['pob'].values()))) for i in(0,10,24)])
O['pob_m']={x['anio']:[x['n300'],x['n830'],x['p830']] for x in v['serie']}; O['sinhogar']=v['resumen']['sin_hogar_ocde']
# ---- imperialismo, mujeres, salud mental, reacción
i=J('imperialismo'); O['bases']=i['bases']; O['imp']={k:[(v.get('renta') or [0,None,None])[2],(v.get('deuda') or [0,None,None])[2]] for k,v in i['paises'].items()}; O['imp_res']={k:i['resumen'][k] for k in('renta_primaria_neta_mmusd','renta_primaria_mm_h','servicio_deuda_mmusd','servicio_deuda_mm_h')}
O['territorios']=[[t['lat'],t['lng'],t['nombre_es']] for t in i['territorios']]; O['nuclear']=[[n['iso3'],n['inventario_total']] for n in i['nuclear']]
m=J('mujeres'); O['muj']={k:[(v.get('cuidados') or [0,None,None])[1],(v.get('cuidados') or [0,None,None])[2],(v.get('homicidio_m') or [0,None,None])[2],(v.get('homicidio_m') or [0,None,None])[1]] for k,v in m['paises'].items()}; print({k:v for k,v in m['resumen'].items()})
s=J('salud_mental'); O['sui']={k:[ (v.get(str(y)) or [None])[0] for y in range(2000,2022)] for k,v in s['paises'].items()}; O['sui_m']=[x['total'] for x in s['serie']]; O['jorn']={k:v['pct'] for k,v in s['jornadas'].items()}; O['jorn_mill']=s['resumen']['jornadas_mill']; O['jorn_mu']=s['resumen']['largas_muertes_2016']
r=J('reaccion'); O['redes']=r['arcos']; O['muros']=[x[:4] for x in r['muros']]; O['posic']={k:v.get('posicion') for k,v in r['paises'].items() if v.get('posicion')}; O['reac_res']={k:r['resumen'][k] for k in('encabeza','gobierno','n_paises_red','n_partidos')}; print(set(O['posic'].values()),{x[0] for x in r['arcos']})
# ---- inglés y masa de plustrabajo en puntos (1 punto = 100 millones de horas)
for k,p in G['paises'].items():
    if k in O['paises']: O['paises'][k]['ne']=p['en']; O['paises'][k]['pn']=[None if x is None else round(x,2) for x in p['plus_neto']]
j=0
for e in A['episodios']:
    if e['lat'] is None: continue
    O['epis'][j]=O['epis'][j][:11]+[e['n_en'] if e['clase'] else '']; j+=1
for f in O['fotos']: f['pie_en'],f['f_en']=PIES_EN[f['k'].upper()]; f['nota_en']={'':'','recortada':'cropped','rostros difuminados':'faces blurred'}[f['nota']]
L=[]
for k,p in G['paises'].items():
    if k in iid: L+=reparte(k,int(round(max(x or 0 for x in p['plus'])*10)),.45)
np.array(L,'<i2').tofile(S+'datos/plustrabajo.bin'); print('puntos plustrabajo',len(L)//4)
json.dump(O,open(S+'datos/globo.json','w'),ensure_ascii=False,separators=(',',':'),allow_nan=False); print(os.path.getsize(S+'datos/globo.json')//1024,'KB'); os.system(f'du -ch {S}fotos/*|tail -1')
