# Texturas de países (identificador, costa, fronteras) y cartogramas esféricos por difusión (Gastner y Newman, 2004, llevado a la esfera)
import json, numpy as np, cv2
R='/home/claude/mapa-cognitivo-del-capital/site/'; S='/home/claude/globo-nuevo/datos/'
G=json.load(open(R+'data/globo.json')); T=json.load(open(R+'vendor/paises-50m.json'))
sc,tr=T['transform']['scale'],T['transform']['translate']
arcs=[]
for a in T['arcs']:
    p=np.cumsum(np.array(a,float),0)*sc+tr; arcs.append(p)
def anillo(r):
    o=[]
    for i in r:
        p=arcs[i] if i>=0 else arcs[~i][::-1]
        o.append(p if not o else p[1:])
    return np.concatenate(o)
print(T['objects'].keys())
geos=T['objects']['countries']['geometries']; num=G['numericos']; 
pol={}; ids=[]
for g in geos:
    iso=num.get(g.get('id'))
    if g['properties']['name']=='Kosovo': iso='XKX'
    k=iso or ('_'+g['properties']['name'])
    P=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    pol.setdefault(k,[]).extend([[anillo(r) for r in q] for q in P])
ids=sorted(pol); con=[k for k in ids if k in G['paises']]
print(len(ids),len(con),[k for k in G['paises'] if k not in pol])
def seguido(r):
    # longitudes continuas: un anillo que cruza el antimeridiano no puede saltar de 180 a -180
    r=r.copy(); r[:,0]=np.degrees(np.unwrap(np.radians(r[:,0])))
    if abs(r[-1,0]-r[0,0])>180: r=np.vstack([r,[r[-1,0],-90],[r[0,0],-90]])   # Antártida: se cierra por el polo
    return r
def raster(W,H,f=1):
    im=np.zeros((H,W),np.uint8)
    for n,k in enumerate(ids,1):
        m=np.zeros((H,W),np.uint8)
        for q in pol[k]:
            q=[seguido(r) for r in q]
            for d in (-360,0,360):
                if q[0][:,0].max()+d<-180 or q[0][:,0].min()+d>180: continue
                cv2.fillPoly(m,[np.round((r+[180+d,90])*[W/360,H/180]*16-8).astype(np.int32) for r in q],1,shift=4)
        im[(m>0)]=n
    return im   # fila 0 = -90
assert len(ids)<256
if __name__=='__main__':
    W=4096; I=raster(W,W//2)
    from scipy.ndimage import distance_transform_edt as edt
    d,(a,b)=edt(I==0,return_indices=True); I=np.where(d<=5,I[a,b],0).astype(np.uint8)
    cv2.imwrite(S+'paises.png',I[::-1])
    # costa y fronteras suavizadas: R=frontera interior, G=tierra, B=costa
    W2=8192; tierra=(raster(W2,W2//2)>0).astype(np.uint8)*255
    fr=np.zeros((W2//2,W2),np.uint8); co=fr.copy(); cuenta={}
    for g in geos:
        for q in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]):
            for r in q:
                for i in r: cuenta[i if i>=0 else ~i]=cuenta.get(i if i>=0 else ~i,0)+1
    for i,c in cuenta.items():
        p=arcs[i]; 
        if (np.abs(np.abs(p[:,0])-180)<1e-3).mean()>.5 or (p[:,1]<-89.9).any(): continue
        p=p.copy(); p[:,0]=np.degrees(np.unwrap(np.radians(p[:,0])))
        for d in (-360,0,360): cv2.polylines(co if c==1 else fr,[np.round((p+[180+d,90])*W2/360*16-8).astype(np.int32)],False,255,2,cv2.LINE_AA,4)
    m=cv2.merge([co,tierra,fr])[::-1]   # BGR → B=costa, G=tierra, R=frontera
    cv2.imwrite(S+'lineas.png',cv2.resize(m,(4096,2048),interpolation=cv2.INTER_AREA))
    json.dump(ids,open(S+'ids.json','w'))
    top=cv2.imread('tg/package/example/img/earth-topology.png',0); print('topo',top.shape,top.min(),top.max())
