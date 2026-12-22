"""Cartogramas esféricos por difusión (Gastner y Newman, 2004, llevado a la esfera con armónicos esféricos de grado 150):
site/globo/c_plustrabajo.bin y site/globo/c_billonarios.bin (180×360 posiciones xyz, enteros de 16 bits, ejes de three.js).
Tarda varios minutos. Hay que rehacerlos cuando cambie la estimación central o la lista de billonarios.
    python herramientas/globo/carto.py plus 14
    python herramientas/globo/carto.py billonarios 14"""
import json,os,sys,numpy as np
from geo import raster,ids,G,S,RAIZ
from scipy.ndimage import map_coordinates
W,H=720,360; L=150
I=raster(W,H); th=(np.arange(H)+.5)/H*np.pi   # colatitud desde el polo sur (fila 0=-90)
lat=(-90+(np.arange(H)+.5)*180/H); x=np.sin(np.radians(lat)); cosl=np.cos(np.radians(lat)); dA=(cosl/cosl.sum()/W)[:,None]*np.ones((1,W))
# Legendre asociados normalizados P[m][l-m, lat]
P=[]; pmm=np.full(H,np.sqrt(1/(4*np.pi)))
for m in range(L+1):
    if m: pmm=-np.sqrt((2*m+1)/(2*m))*cosl*pmm
    Q=np.zeros((L+1-m,H)); Q[0]=pmm
    if m<L: Q[1]=np.sqrt(2*m+3)*x*pmm
    for l in range(m+2,L+1):
        a=np.sqrt((4*l*l-1)/(l*l-m*m)); b=np.sqrt(((l-1)**2-m*m)/(4*(l-1)**2-1)); Q[l-m]=a*(x*Q[l-m-1]-b*Q[l-m-2])
    P.append(Q)
w=np.empty(H); xs,wt=np.polynomial.legendre.leggauss(8)
w=(np.sin(np.radians(lat+90/H))-np.sin(np.radians(lat-90/H)))
def ana(f):
    F=np.fft.rfft(f,axis=1)[:,:L+1]*2*np.pi/W
    return [P[m]@(F[:,m]*w) for m in range(L+1)]
def sin(c,t):
    F=np.zeros((H,W//2+1),complex)
    for m in range(L+1):
        l=np.arange(m,L+1); F[:,m]=(c[m]*np.exp(-l*(l+1)*t))@P[m]
    return np.fft.irfft(F*W,n=W,axis=1)
gla,glo=np.meshgrid(np.radians(lat),np.radians(-180+(np.arange(W)+.5)*360/W),indexing='ij')
def xyz(la,lo): return np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
P0=xyz(gla,glo)
def muestra(f,p):
    la=np.degrees(np.arcsin(np.clip(p[...,2],-1,1))); lo=np.degrees(np.arctan2(p[...,1],p[...,0]))
    r=(la+90)*H/180-.5; c=((lo+180)*W/360-.5)%W
    g=np.concatenate([f,f[:,:2]],1); return map_coordinates(g,[r,c],order=1,mode='nearest')
def vel(c,t):
    rho=np.maximum(sin(c,t),.02); d=np.radians(180/H)
    gy=np.gradient(rho,d,axis=0); gx=(np.roll(rho,-1,1)-np.roll(rho,1,1))/(2*d)/np.maximum(cosl[:,None],.02)
    e=np.stack([-np.sin(glo),np.cos(glo),0*glo],-1); n=np.stack([-np.sin(gla)*np.cos(glo),-np.sin(gla)*np.sin(glo),np.cos(gla)],-1)
    return -(gx[...,None]*e+gy[...,None]*n)/rho[...,None]
def flujo(D,T=.35,n=90):
    c=ana(D); p=P0.copy(); ts=T*(np.linspace(0,1,n+1)**3)
    v0=vel(c,2e-4)
    for a,b in zip(ts[:-1],ts[1:]):
        v1=vel(c,max(b,2e-4)); h=b-a
        k=np.stack([muestra(v0[...,i],p) for i in range(3)],-1); q=p+h*k; q/=np.linalg.norm(q,axis=-1,keepdims=True)
        k2=np.stack([muestra(v1[...,i],q) for i in range(3)],-1); p=p+h*(k+k2)/2; p/=np.linalg.norm(p,axis=-1,keepdims=True); v0=v1
    return p
def areas(p):
    # área de cada celda deformada con las esquinas vecinas (dos triángulos esféricos)
    q=np.concatenate([p,p[:,:1]],1); a,b,c,d=q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]
    t=lambda u,v,s:np.einsum('...i,...i',np.cross(v-u,s-u),(u+v+s)/3)/2
    A=t(a,b,c)+t(a,c,d); o=np.zeros((H,W)); 
    for i,j in((0,0),(1,0)): o[i:H-1+i]+=A/4; o[i:H-1+i]+=np.roll(A,1,1)/4
    return o/(4*np.pi), (A<0).mean()
def carto(val,nombre,it=14):
    n=len(ids); A0=np.bincount(I.ravel(),dA.ravel(),n+1); v=np.array([0]+[val.get(k,0) or 0 for k in ids],float)
    con=v>0; con&=A0>0; obj=np.where(con,0,A0); T=A0[con].sum()
    if nombre=='billonarios':   # economías medidas sin billonarios: casi nada (4 % de su superficie)
        z=np.array([False]+[k in G['paises'] and not val.get(k) for k in ids])&(A0>0); obj[z]=.04*A0[z]; T+=.96*A0[z].sum(); con_z=z
    obj[con]=v[con]/v[con].sum()*T
    if nombre=='billonarios': con=con|con_z
    r=np.ones(n+1); r[con]=np.maximum(obj[con]/A0[con],.03); mejor=None
    for k in range(it):
        D=r[I]*1.0; D/= (D*dA).sum()
        p=flujo(D); a,neg=areas(p); A=np.bincount(I.ravel(),a.ravel(),n+1)
        g=con&(obj>2e-4); e=np.abs(A[g]-obj[g])/obj[g]; em=(e*obj[g]).sum()/obj[g].sum(); 
        print(nombre,k,'error medio ponderado %.3f'%em,'pliegues %.4f'%neg,flush=True)
        if mejor is None or em<mejor[0]: mejor=(em,p,A)
        r[con]*=np.clip(obj[con]/np.maximum(A[con],1e-7),.4,2.5)**.8; r[con]=np.clip(r[con],.02,60)
    em,p,A=mejor
    top=sorted([(ids[i-1],round(obj[i]*100,2),round(A[i]*100,2)) for i in np.where(con)[0]],key=lambda z:-z[1])[:12]; print(top)
    # mapa de desplazamiento 720×360 → posiciones xyz int16
    q=np.clip(p,-1,1).reshape(180,2,360,2,3).mean((1,3)); q/=np.linalg.norm(q,axis=-1,keepdims=True)
    (q[...,[1,2,0]]*32767).round().astype('<i2').tofile(S+f'c_{nombre}.bin')
    return em
if __name__=='__main__':
    y=-1; pl={k:p['plus'][y] for k,p in G['paises'].items()}
    B=json.load(open(os.path.join(RAIZ,'site','data','riqueza.json')))['billonarios']
    # Hong Kong y Taiwán: como los nombra la fuente
    q=sys.argv[1]
    carto(pl if q=='plus' else {k:v[0] for k,v in B.items()},'plustrabajo' if q=='plus' else 'billonarios',int(sys.argv[2]))
