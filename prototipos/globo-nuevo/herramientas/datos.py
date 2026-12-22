import json,sys,os,numpy as np,cv2
from collections import defaultdict
sys.path.insert(0,'/home/claude/mapa-cognitivo-del-capital')
R='/home/claude/mapa-cognitivo-del-capital/site/data/'; S='/home/claude/globo-nuevo/datos/'
G=json.load(open(R+'globo.json')); ids=json.load(open(S+'ids.json')); ix={k:i+1 for i,k in enumerate(ids)}
from geo import raster
I=raster(2048,1024)
def pais(la,lo): return I[min(1023,int((la+90)/180*1024)),int((lo+180)/360*2048)%2048]
P={}
for k,p in G['paises'].items():
    P[k]=dict(i=ix[k],n=p['es'],c=p['centro'],o=p['obreros'],pl=p['plus'],e=p['e'],pob=p['pob'],h=p['horas'],r=next((x for x in reversed(p.get('renta') or []) if x is not None),None),mi=p.get('minerales'))
print({k:(type(v),str(v)[:150]) for k,v in G['paises']['CHL'].items() if k in('agr','renta','minerales','e')}, str(G['flujos']['icio']['paises']['IND'])[:300])
pt=defaultdict(list)
for la,lo,c,a,b in G['puntos']: pt[c].append((la,lo,a,b))
L=[]; tot=0
for k,p in G['paises'].items():
    N=max(1,int(round(max(p['obreros'])*10))); ag=p['agr'][-1] if isinstance(p['agr'],list) else p['agr']; ag=ag or 0
    if ag>1: ag/=100
    q=pt.get(k) or [(p['centro'][0],p['centro'][1],1,0)]
    w=np.array([a*(1-ag)+b*ag for _,_,a,b in q]); w=w/w.sum() if w.sum()>0 else np.ones(len(q))/len(q)
    n=np.zeros(len(q)); esp=np.zeros(len(q))
    for j in range(N):
        c=int(np.argmax(w*(j+1)-n)); n[c]+=1; la,lo=q[c][:2]
        for t in range(40):
            z=esp[c]; esp[c]+=1; r=.13*np.sqrt(z); th=z*2.39996
            a2=la+r*np.sin(th); o2=lo+r*np.cos(th)/max(.2,np.cos(np.radians(la)))
            if z==0 or pais(a2,o2)==ix[k]: break
        L+= [round(a2*100),round(o2*100),ix[k],j]
print('luces',len(L)//4)
np.array(L,'<i2').tofile(S+'luces.bin')
b=G['flujos']['icio_bilateral']; m=G['flujos']['mineria']
W=json.load(open(R+'guerra_globo.json')); cel={}
for y,c in W['celdas'].items():
    d=defaultdict(int)
    for la,lo,t,n in c: d[(la,lo)]+=n
    cel[y]=[[a,o,n] for (a,o),n in d.items() if n>=5]
A=json.load(open(sys.argv[1]))
out=dict(anios=G['anios'],paises=P,mundo=G['mundo'],icio={y:[f[:3] for f in v] for y,v in b['flujos'].items()},icio_total=b['total'],
 icio_neto=G['flujos']['icio']['paises'],icio_anios=G['flujos']['icio']['anios'],mina={y:[[f[0],f[1],f[2],f[3]] for f in v] for y,v in m['flujos'].items()},mina_total=m['total'],
 muertes={y:sum(v.values()) for y,v in W['muertes_tipo'].items()},celdas=cel,conf={y:[c for c in v[:4]] for y,v in W['conflictos'].items()},
 epis=[[e['lat'],e['lng'],e['a'],e['m'],e['fin'],e['pico'],e['muertos'],int(e['clase']),int(e['hg']),e['n_es'] or e['n_en'],e['iso'],e['ciudad']] for e in A['episodios'] if e['lat'] is not None],
 epis_res=A['resumen'],clave={v2[0]:[G['wmd']['nombres'].get(k,[k])[0],G['wmd']['nombres'].get(k,[0,0,k])[2],v2] for k,v in G['wmd']['clave'].items() for v2 in v[:1]} if 0 else [[G['wmd']['nombres'].get(k,[k,k,k]),v[0]] for k,v in G['wmd']['clave'].items()])
json.dump(out,open(S+'globo.json','w'),ensure_ascii=False,separators=(',',':'),allow_nan=False)
for n in ('plustrabajo','billonarios'):
    p=np.fromfile(S+f'carto_{n}.bin','<i2').reshape(360,720,3).astype(float)
    p=p.reshape(180,2,360,2,3).mean((1,3)); p/=np.linalg.norm(p,axis=-1,keepdims=True)
    p=p[...,[1,2,0]]   # ejes de three.js
    (p*32767).round().astype('<i2').tofile(S+f'c_{n}.bin'); os.remove(S+f'carto_{n}.bin')
t=cv2.imread('tg/package/example/img/earth-topology.png',0); cv2.imwrite(S+'relieve.jpg',t,[1,88])
