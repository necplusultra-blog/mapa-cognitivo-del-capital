// Motor de imagen del globo: la Tierra trazada rayo a rayo, con relieve y países que se levantan o se hunden según su
// cifra; atmósfera con dispersión de la luz (Rayleigh y Mie), sombras, estrellas reales (Yale BSC), luz de alto rango y
// resplandor. Lo usa globo.js, que decide qué se dibuja; aquí no hay datos ni textos.
// Mapa cognitivo del capital — Pablo Jiménez Cea. Licencia MIT.
import * as THREE from 'three';

// ---------- funciones comunes a todos los sombreadores: de (lon, lat) a la esfera, y altura de la superficie
export const SITIO = `
  uniform sampler2D uC1,uC2,uPais,uTie,uRel,uHA,uHB; uniform vec2 uK; uniform float uHF,uTer,uEx;
  vec3 sitio(vec2 g){ vec2 r=radians(g); vec3 b=vec3(cos(r.y)*sin(r.x),sin(r.y),cos(r.y)*cos(r.x));
    if(uK.x+uK.y<.0005) return b;
    vec2 u=vec2((g.x+180.)/360.,(g.y+90.)/180.);
    vec3 c=b*(1.-uK.x-uK.y)+texture(uC1,u).xyz*uK.x+texture(uC2,u).xyz*uK.y; return normalize(c); }
  vec2 lonlat(vec3 p){ return vec2(degrees(atan(p.x,p.z)),degrees(asin(clamp(p.y,-1.,1.)))); }
  float idDe(vec2 u){ return floor(textureLod(uPais,u,0.).r*255.+.5); }
  float altoPais(float id){ vec2 c=vec2((id+.5)/256.,.5); return mix(textureLod(uHA,c,0.).r,textureLod(uHB,c,0.).r,uHF)*uEx; }
  float terreno(vec2 u,float l){ return max(0.,textureLod(uRel,u,l).r-.098)*uTer; }
  float altoEn(vec2 u,float l){ float c=textureLod(uTie,u,l).r; return c>.503?altoPais(idDe(u))*smoothstep(.503,.66,c)+terreno(u,l):0.; }   // las islas angostas suben menos
  float alto(vec2 g){ return altoEn(vec2((g.x+180.)/360.,(g.y+90.)/180.),0.); }
  vec3 gran(vec3 a,vec3 b,float t){ float w=acos(clamp(dot(a,b),-.9999,.9999)); return (sin((1.-t)*w)*a+sin(t*w)*b)/sin(max(w,1e-3)); }`;

// atmósfera: profundidad óptica hacia el Sol según la aproximación de Schüler a la función de Chapman
const CIELO = `
  uniform vec3 uS; uniform float uAire;
  const float RA=1.052, HR=.0098, HM=.0045; const vec3 BR=vec3(3.8,9.4,22.8); const float BM=4.2;
  float chap(float X,float h,float c){ float k=sqrt(X+h); if(c>=0.) return k/(k*c+1.)*exp(-h);
    float x0=sqrt(max(0.,1.-c*c))*(X+h); return 2.*sqrt(x0)*exp(min(60.,X-x0))-k/(1.-k*c)*exp(-h); }
  vec3 cielo(vec3 ro,vec3 rd,float a,float b,int n,out vec3 tr){
    float ds=(b-a)/float(n),oR=0.,oM=0.; vec3 sR=vec3(0.),sM=vec3(0.);
    for(int i=0;i<n;i++){ vec3 p=ro+rd*(a+(float(i)+.5)*ds); float r=length(p),h=max(0.,r-1.),c=dot(p/r,uS);
      float dR=exp(-h/HR)*ds,dM=exp(-h/HM)*ds; oR+=dR*.5; oM+=dM*.5;
      vec3 t=exp(-(BR*(oR+HR*chap(1./HR,h/HR,c))+BM*1.1*(oM+HM*chap(1./HM,h/HM,c)))); sR+=t*dR; sM+=t*dM; oR+=dR*.5; oM+=dM*.5; }
    tr=exp(-(BR*oR+BM*1.1*oM)); float m=dot(rd,uS),g=.76;
    float pR=.0597*(1.+m*m),pM=.1194*((1.-g*g)*(1.+m*m))/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5));
    return (sR*BR*pR+sM*BM*pM)*uAire; }`;

const LUZ = `
  uniform sampler2D uA,uB,uBor,uSat; uniform float uF,uSel,uSob,uTinte,uNoche,uT,uRet; uniform vec3 uSolC; uniform sampler2D uMar,uMarC; uniform vec2 uMarK; uniform float uMarV,uMarL; uniform sampler2D uBos,uBoR,uAgu; uniform float uBosV,uAguV; uniform sampler2D uZon; uniform vec4 uZonR; uniform float uZonV,uZonK; uniform sampler2DArray uCli; uniform vec4 uCliK,uCliR; uniform float uCliV;
  const float GR=57.29578;
  float borde(vec2 u,float l){ float v=textureLod(uBor,u,l).r; return v*v*1.6; }                 // grados hasta el límite más cercano
  float costa(vec2 u,float l){ return (textureLod(uTie,u,l).r*255.-128.)/127.*.4; }              // grados hasta la costa, tierra > 0
  // clima: valor en grados (o concentración de hielo) entre dos capas de la pila
  float pila(vec2 c){ return mix(textureLod(uCli,vec3(c,uCliK.x),0.).r,textureLod(uCli,vec3(c,uCliK.y),0.).r,uCliK.z); }
  // del azul (más frío) a la brasa (más caliente): cuanto más calor, más luz
  vec4 termo(float t){ if(t<0.) return vec4(mix(vec3(.020,.105,.28),vec3(.085,.36,.80),smoothstep(0.,3.,-t)),smoothstep(.25,1.7,-t)*.82);
    vec3 k=t<1.?mix(vec3(.085,.012,.007),vec3(.205,.022,.010),t):t<2.?mix(vec3(.205,.022,.010),vec3(.52,.075,.014),t-1.):t<3.2?mix(vec3(.52,.075,.014),vec3(.92,.26,.030),(t-2.)/1.2):t<4.6?mix(vec3(.92,.26,.030),vec3(1.10,.62,.16),(t-3.2)/1.4):mix(vec3(1.10,.62,.16),vec3(1.40,1.14,.74),min(1.,(t-4.6)/2.));
    return vec4(k,smoothstep(.20,1.25,t)*.84); }
  vec3 clima(vec3 o,vec2 u,vec3 P,float gr,float luz,bool mar){
    if(uCliK.w>2.5||uCliK.w>1.5&&!mar) return o; float t=pila(vec2(u.x,1.-u.y))*(uCliR.y-uCliR.x)+uCliR.x; vec4 k=termo(uCliK.w>1.5?t*.9:t); return mix(o,k.rgb*mix(1.,gr,.5)*luz,k.a*uCliV); }
  // hielo marino: el del año a la vista, y una línea en el borde que tenía en 1979–1990
  vec3 banquisa(vec3 o,vec3 P,float pix,float luz,float mota){
    float c=acos(clamp(abs(P.y),0.,1.))*GR/40.; if(c>=.99) return o; float a=atan(P.x,P.z); vec2 q=vec2(sin(a),cos(a))*c; q=vec2((.5+.5*q.x)*.5+(P.y>0.?0.:.5),.5-.5*q.y);
    float h=pila(q),r=textureLod(uCli,vec3(q,uCliR.z),0.).r,e=max(.012,pix*.022),n=smoothstep(.10,.62,h); vec3 b=mix(vec3(.17,.27,.35),vec3(.46,.55,.62),smoothstep(.3,.95,h))*(.84+.16*mota);
    o=mix(o,b*luz,n*.95*uCliV); return mix(o,vec3(1.,.40,.17),smoothstep(e*2.2,e*.6,abs(r-.30))*.80*uCliV); }
  // hoy: temperatura del mar de los últimos siete días (capa 0) y concentración del hielo marino (capa 1)
  vec3 hoy(vec3 o,vec2 u,float luz,float mota){ vec2 c=vec2(u.x,1.-u.y); vec4 k=termo((textureLod(uCli,vec3(c,0.),0.).r*(uCliR.y-uCliR.x)+uCliR.x)*.9); o=mix(o,k.rgb*luz,k.a*uCliV);
    float h=textureLod(uCli,vec3(c,1.),0.).r; return mix(o,mix(vec3(.17,.27,.35),vec3(.46,.55,.62),smoothstep(.3,.95,h))*(.84+.16*mota)*luz,smoothstep(.10,.62,h)*.95*uCliV); }
  // el color de una superficie: P punto unitario, N normal, V hacia el ojo, u textura, r radio, pix tamaño del píxel en grados
  vec3 tocar(vec3 P,vec3 N,vec3 V,vec2 u,float r,float id,float cs,bool pared,float techo,float pix,float l,float som,float ao){
    float nl=dot(N,uS),pl=dot(P,uS),nv=max(0.,dot(P,V)); vec2 c=vec2((id+.5)/256.,.5);
    float dia=smoothstep(-.10,.22,pl);                                                            // crepúsculo sobre la esfera
    vec3 sol=uSolC*mix(vec3(1.,.42,.16),vec3(1.),smoothstep(-.02,.30,pl))*max(0.,nl)*som*smoothstep(-.06,.06,pl);
    vec3 amb=mix(vec3(.022,.027,.038),vec3(.11,.135,.17),dia)*ao;
    vec2 q=abs(fract((u*vec2(36.,18.))-.5)-.5)*10./max(vec2(pix/max(.08,sqrt(1.-P.y*P.y)),pix),1e-4); float ret=(1.-clamp(min(q.x,q.y)-.2,0.,1.))*uRet;
    const vec3 Y=vec3(.2126,.7152,.0722); vec3 sat=pow(textureLod(uSat,u,max(0.,l-.4)).rgb,vec3(2.2));
    if(uZonV>.002){ vec2 z=(u-uZonR.xy)/uZonR.zw,b=min(z,1.-z); float k=min(b.x,b.y); if(k>0.) sat=mix(sat,pow(textureLod(uZon,z,max(0.,log2(pix*uZonK)-.35)).rgb,vec3(2.2)),smoothstep(0.,.12,k)*uZonV); }   // recorte de la misma imagen a 500 metros por píxel, para las miradas de cerca
    if(cs<=0.){                                                                                   // mar: fondo marino de la imagen de satélite, cielo reflejado y brillo rasante del Sol
      if(pared){ float z=clamp((1.-r)/max(.004,1.-techo),0.,1.); return mix(vec3(.018,.040,.062),vec3(.003,.007,.012),sqrt(z))*(.4+.8*dia); }
      float F=.02+.60*pow(1.-nv,5.); vec3 o=(mix(vec3(dot(sat,Y)),sat,.78)*vec3(.70,.80,.84)+vec3(.0010,.0026,.0044))*(uSolC*max(0.,pl)*som*1.05+amb*.9+uNoche*.55);
      o+=F*vec3(.024,.060,.125)*(.08+1.0*dia);
      vec3 H=normalize(uS+V); float nh=max(0.,dot(P,H)); o+=uSolC*pow(nh,22.)*.020*som*smoothstep(-.02,.12,pl)*vec3(1.,.84,.62);
      o+=vec3(.030,.052,.072)*ret*.05*(.4+dia);
      if(uMarV>.002){ vec3 z=textureLod(uMarC,u,max(0.,l-2.)).rgb; float s=1.-uMarK.x,q=max(.004,1.-z.r*s-z.b*(1.-uMarK.y))+2.*z.g*s,t=textureLod(uMar,u,max(0.,l+uMarL)).r; t=t>.004?clamp(t+log2(q)*.0885,0.,1.):0.;   // tráfico real (señales AIS), en escala logarítmica, por el cambio en Suez y Ormuz
        o+=mix(vec3(.050,.150,.230),vec3(1.,.86,.66),smoothstep(.26,.95,t))*(t*.10+t*t*.66+pow(t,7.)*.30)*uMarV; }
      if(uCliV>.002){ float lz=.42+.75*dia,mo=fract(sin(dot(floor(u*vec2(4096.,2048.)),vec2(12.99,78.23)))*43758.5); if(uCliK.w>3.5) o=hoy(o,u,lz,mo); else if(uCliK.w>2.5) o=banquisa(o,P,pix,lz*.92,mo); else o=clima(o,u,P,1.,lz,true); }
      return o; }
    // tierra: el terreno real; donde hay dato, su color tiñe el terreno y conserva el grano fino (montañas, ríos, desiertos)
    vec4 da=mix(textureLod(uA,c,0.),textureLod(uB,c,0.),uF); vec3 dato=pow(da.rgb,vec3(2.2))*uTinte;
    float lu=dot(sat,Y),lm=dot(pow(textureLod(uSat,u,5.5).rgb,vec3(2.2)),Y),gr=clamp((lu+.012)/(lm+.012),.35,2.1);
    dato=mix(vec3(dot(dato,Y)),dato,.80); vec3 pelo=mix(vec3(lu),sat,.70)*.80+.0025, alb=mix(pelo,dato*mix(1.,gr,.88)+(sat-lu)*.20,da.a);
    if(uBosV>.002&&!pared){ vec3 z=textureLod(uBos,u,l).rgb; float q=textureLod(uBoR,c,0.).r,a=pow(smoothstep(.012,.36,z.r*z.r*q),.85),m=smoothstep(.004,.13,z.b*z.b*q)*.85;   // bosque de 2000 y suelo despejado hasta el año a la vista
      alb=mix(alb,vec3(.013,.046,.017)*mix(1.,gr,.6)+sat*.35,z.g*.72*uBosV); alb=mix(alb,vec3(.56,.185,.052)*mix(1.,gr,.45),a*uBosV); alb=mix(alb,vec3(.92,.62,.27),m*uBosV); }
    if(uAguV>.002&&!pared){ vec2 z=textureLod(uAgu,u,l).rg; float t=clamp(z.r*1.275,0.,1.)*4.,v=smoothstep(.72,1.,z.g),ar=smoothstep(.2,.5,z.g)*(1.-v);                 // estrés hídrico por cuenca: 80 % o más en el extremo
      vec3 k=t<1.?mix(vec3(.047,.212,.332),vec3(.159,.323,.332),t):t<2.?mix(vec3(.159,.323,.332),vec3(.479,.361,.171),t-1.):t<3.?mix(vec3(.479,.361,.171),vec3(.624,.227,.063),t-2.):mix(vec3(.624,.227,.063),vec3(.694,.089,.027),t-3.);
      k*=.82; alb=mix(alb,k*mix(1.,gr,.88)+(sat-lu)*.20,v*.88*uAguV); alb=mix(alb,vec3(dot(alb,Y))*vec3(1.05,.98,.90)*.62,ar*.8*uAguV); }
    if(uSel>.5) alb*=abs(id-uSel)<.5?1.2:.42; if(uSob>.5&&abs(id-uSob)<.5) alb=alb*1.3+.008;
    float H0=altoPais(id),d=borde(u,l); vec3 o;
    if(pared){ float z=clamp((r-techo)/max(.0015,1.+H0-techo),0.,1.);                              // corte: roca en estratos, más oscura hacia el fondo
      float es=.80+.20*sin((r-1.)*2100.+sin(dot(P,vec3(31.,57.,43.)))*2.6); vec3 roca=mix(vec3(.066,.056,.048),dato,.22*da.a)*es;
      o=roca*(sol*1.1+amb*1.2+uNoche*.9)*mix(.16,1.,z*z); }
    else { o=alb*(sol+amb+uNoche); if(uCliV>.002) o=clima(o,u,P,gr,(.46+.62*dia)*mix(.75,1.25,clamp(dot(N,uS)*.5+.5,0.,1.)),false);
      float w=max(.014,pix*.42),lin=smoothstep(w+pix*.7,w-pix*.3,d);                               // frontera: una línea fina, como en una carta
      o*=1.-lin*(cs>.06?.42:.10); }
    float el=smoothstep(max(.05,pix*1.25),0.,d); if(uSel>.5&&abs(id-uSel)<.5) o+=vec3(1.1,.84,.46)*el*(pared?.2:1.); else if(uSob>.5&&abs(id-uSob)<.5) o+=vec3(.34,.40,.46)*el*(pared?.2:.8);
    return o; }
  vec3 relieveN(vec3 P,vec3 E,vec3 O,vec2 u,float l,float k){ float t=exp2(l)/4096.; float x=textureLod(uRel,u+vec2(t,0.),l).r-textureLod(uRel,u-vec2(t,0.),l).r,y=textureLod(uRel,u+vec2(0.,t*2.),l).r-textureLod(uRel,u-vec2(0.,t*2.),l).r;
    return normalize(P-(E*x/max(.2,sqrt(1.-P.y*P.y))+O*y)*k/exp2(l*.62)); }`;

export function crearLuz({ R, E, cam, U, movil, quieto, nx }) {
  const tel = movil, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const negra = new THREE.DataTexture(new Uint8Array(4), 1, 1); negra.needsUpdate = true; const pilaNula = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); pilaNula.needsUpdate = true;
  Object.assign(U, { uMar: { value: negra }, uMarC: { value: negra }, uMarK: { value: new THREE.Vector2(1, 1) }, uMarV: { value: 0 }, uMarL: { value: 0 }, uBos: { value: negra }, uBoR: { value: negra }, uAgu: { value: negra }, uBosV: { value: 0 }, uAguV: { value: 0 }, uZon: { value: negra }, uZonR: { value: new THREE.Vector4(0, 0, 1, 1) }, uZonV: { value: 0 }, uZonK: { value: 0 }, uCli: { value: pilaNula }, uCliK: { value: new THREE.Vector4() }, uCliR: { value: new THREE.Vector4(0, 1, 0, 0) }, uCliV: { value: 0 }, uS: { value: V3(.5, .4, .7) }, uAire: { value: 11 }, uSolC: { value: V3(.94, .89, .82) }, uNoche: { value: .16 }, uRet: { value: 1 }, uTer: { value: .021 }, uEx: { value: 1 }, uHF: { value: 1 },
    uRe: { value: 1.03 }, uRb: { value: 1 }, uAng: { value: .001 }, uPas: { value: tel ? 34 : 60 }, uSom: { value: tel ? 0 : 16 }, uCie: { value: tel ? 5 : 8 } });

  // ---------- la Tierra trazada: cada píxel busca dónde su rayo toca la superficie
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: SITIO + CIELO + LUZ + `
    uniform float uRe,uRb,uAng; uniform int uPas,uSom,uCie; varying vec3 w; uniform mat4 projectionMatrix;
    vec2 tex(vec3 n){ return vec2(atan(n.x,n.z)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5); }
    void main(){
      vec3 ro=cameraPosition,rd=normalize(w-ro); float b=dot(ro,rd),k=b*b-dot(ro,ro),de=k+uRe*uRe; if(de<=0.) discard;
      float ta=max(0.,-b-sqrt(de)),db=k+uRb*uRb,tb=db>0.?-b-sqrt(db):-b+sqrt(de); bool toca=false;
      int n=int(clamp((tb-ta)/.0075,10.,float(uPas))); float dt=(tb-ta)/float(n),t=ta,tp=ta; vec3 p; vec2 u; float r;
      float l0=max(0.,log2(ta*uAng*4096./6.2832)-.5);
      for(int i=0;i<n;i++){ t+=dt; p=ro+rd*t; r=length(p); u=tex(p/r); if(r<1.+altoEn(u,l0)){ toca=true; break; } tp=t; }
      if(!toca){ if(db<=0.) discard; t=tb; p=ro+rd*t; r=length(p); u=tex(p/r); }
      else for(int i=0;i<8;i++){ float m=(tp+t)*.5; p=ro+rd*m; r=length(p); u=tex(p/r); if(r<1.+altoEn(u,l0)) t=m; else tp=m; }
      p=ro+rd*t; r=length(p); vec3 P=p/r,V=-rd; u=tex(P); float pix=t*uAng,nv=max(.12,dot(P,V)),l=max(0.,log2(pix*4096./6.2832/sqrt(nv))-.35);
      float h=altoEn(u,0.),id=idDe(u),cs=costa(u,max(0.,l-1.)); pix*=GR/sqrt(nv);
      vec3 Ee=normalize(vec3(P.z,0.,-P.x)+1e-6),O=cross(P,Ee);
      bool pared=1.+h-r>.0022+t*uAng*1.5; vec2 e=vec2(4./4096.,4./2048.);
      vec3 g=(Ee*(textureLod(uBor,u+vec2(e.x,0.),2.).r-textureLod(uBor,u-vec2(e.x,0.),2.).r)/max(.2,sqrt(1.-P.y*P.y))+O*(textureLod(uBor,u+vec2(0.,e.y),2.).r-textureLod(uBor,u-vec2(0.,e.y),2.).r)); float gl=length(g); g=gl>1e-4?g/gl:vec3(0.);
      vec3 N=cs>0.?relieveN(P,Ee,O,u,l,5.2):P; float H0=altoPais(id),d=borde(u,l);
      if(pared) N=normalize(-g+P*.12); else if(cs>0.&&abs(H0)>.002) N=normalize(N-g*sign(H0)*smoothstep(.20,.02,d)*.75);
      // oclusión: vecinos más altos alrededor
      float ao=1.,techo=1.; if(uSom>0){ float s=0.,mn=9.; for(int i=0;i<6;i++){ float a=float(i)*1.0472+.4; vec3 q=normalize(P+(Ee*cos(a)+O*sin(a))*(i%2==0?.012:.030)); float hh=altoEn(tex(q),1.); s+=clamp((1.+hh-r)/(i%2==0?.016:.040),0.,1.); mn=min(mn,hh); } ao=1.-s/6.*.72; techo=1.+mn; }
      if(pared) techo=min(techo,1.+min(0.,h)); 
      float som=1.; if(uSom>0&&dot(P,uS)>-.12){ float s=.004; for(int i=0;i<uSom;i++){ vec3 q=p+N*.0016+uS*s; float rq=length(q); if(rq>uRe) break; som=min(som,9.*(rq-1.-altoEn(tex(q/rq),1.))/s+.5); if(som<=0.) break; s*=1.33; } som=clamp(som,0.,1.); }
      vec3 o=tocar(P,N,V,u,r,id,cs,pared,techo,pix,l,som,ao);
      float da=k+RA*RA; vec3 tr=vec3(1.),in_=vec3(0.); if(da>0.){ float a=max(0.,-b-sqrt(da)); if(a<t) in_=cielo(ro,rd,a,t,uCie,tr); }
      o=o*mix(vec3(1.),tr,.55)+in_*(.20+.55*pow(1.-max(0.,dot(P,V)),3.));
      gl_FragColor=vec4(o,0.); vec4 z=projectionMatrix*viewMatrix*vec4(p,1.); gl_FragDepth=z.z/z.w*.5+.5;
    }` }));
  tierra.frustumCulled = false; tierra.renderOrder = -2; E.add(tierra);

  // ---------- la misma superficie sobre una malla, para cuando la esfera se deforma (cartogramas)
  const ny = nx / 2, ll = new Float32Array((nx + 1) * (ny + 1) * 3), ind = new Uint32Array(nx * ny * 6);
  for (let j = 0, q = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { ll[q++] = -180 + 360 * i / nx; ll[q++] = -90 + 180 * j / ny; ll[q++] = 0; }
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ind.set([a, a + 1, b, b, a + 1, b + 1], q); q += 6; }
  const gT = new THREE.BufferGeometry(); gT.setAttribute('position', new THREE.BufferAttribute(ll, 3)); gT.setIndex(new THREE.BufferAttribute(ind, 1));
  const malla = new THREE.Mesh(gT, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: SITIO + 'varying vec2 g; varying vec3 w; void main(){ g=position.xy; w=sitio(g)*(1.+alto(g)*step(uK.x+uK.y,.2)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: SITIO + CIELO + LUZ + `
    varying vec2 g; varying vec3 w; uniform float uAng;
    void main(){ vec3 ro=cameraPosition,P=normalize(w),rd=normalize(w-ro),V=-rd; float t=length(w-ro); vec2 u=vec2((g.x+180.)/360.,(g.y+90.)/180.); vec2 fw=fwidth(g); float pix=max(1e-3,length(fw)*.7),l=max(0.,log2(pix*4096./360.)-.3);
      vec3 Ee=normalize(vec3(P.z,0.,-P.x)+1e-6),O=cross(P,Ee); float cs=costa(u,max(0.,l-1.)),id=idDe(u); vec3 N=cs>0.?relieveN(P,Ee,O,u,l,4.*(1.-.7*min(1.,uK.x+uK.y))):P;
      vec3 o=tocar(P,N,V,u,1.,id,cs,false,1.,pix,l,1.,1.); float b=dot(ro,rd),da=b*b-dot(ro,ro)+RA*RA; vec3 tr=vec3(1.),in_=vec3(0.); if(da>0.){ float a=max(0.,-b-sqrt(da)); in_=cielo(ro,rd,a,t,6,tr); }
      gl_FragColor=vec4(o*mix(vec3(1.),tr,.55)+in_*(.20+.55*pow(1.-max(0.,dot(P,V)),3.)),0.); }` }));
  malla.frustumCulled = false; malla.renderOrder = -2; malla.visible = false; E.add(malla);

  // ---------- el aire que sobresale del disco
  const aire = new THREE.Mesh(new THREE.SphereGeometry(1.07, 128, 64), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: U,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: CIELO + `varying vec3 w; void main(){ vec3 ro=cameraPosition,rd=normalize(w-ro); float b=dot(ro,rd),k=b*b-dot(ro,ro),da=k+RA*RA; if(da<=0.) discard; float s=sqrt(da); vec3 tr; vec3 c=cielo(ro,rd,max(0.,-b-s),-b+s,${tel ? 10 : 18},tr); gl_FragColor=vec4(c,0.); }` }));
  aire.renderOrder = -1; E.add(aire);

  // ---------- estrellas: posición, brillo y color de cada una
  const estrellas = b => { const s = new Int16Array(b), n = s.length / 5, p = new Float32Array(n * 3), c = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { p.set([s[i * 5] / 800, s[i * 5 + 1] / 800, s[i * 5 + 2] / 800], i * 3); const m = s[i * 5 + 3] / 1000, v = Math.max(-.3, Math.min(1.7, s[i * 5 + 4] / 1000)), f = Math.pow(2.512, 4.2 - m);
      const k = v < .4 ? [.72 + v * .5, .84 + v * .3, 1] : [1, .96 - (v - .4) * .28, .92 - (v - .4) * .52]; c.set([...k, f], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 4));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
      vertexShader: 'attribute vec4 c; uniform float uPx; varying vec3 k; void main(){ vec4 m=viewMatrix*vec4(position,0.); gl_Position=projectionMatrix*vec4(m.xyz,1.); gl_Position.z=gl_Position.w*.99999; float f=c.w; k=c.rgb*min(4.,.16+f*.26); gl_PointSize=uPx*(1.3+min(2.2,sqrt(f)*.42)); }',
      fragmentShader: 'varying vec3 k; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(k*exp(-d*d*3.2),1.); }' })); o.frustumCulled = false; o.renderOrder = -3; E.add(o); };

  // ---------- luz de alto rango → resplandor → pantalla
  const cuadroG = new THREE.BufferGeometry(); cuadroG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camP = new THREE.Camera(), pas = (fs, u) => { const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs }), s = new THREE.Scene(), o = new THREE.Mesh(cuadroG, m); o.frustumCulled = false; s.add(o); return { u, m, a: r => { R.setRenderTarget(r); R.render(s, camP); } }; };
  const rt = (w, h, z) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!z, generateMipmaps: false });
  const N = 6; let base, ldr, baj = [], sub = [];
  const pBaj = pas(`uniform sampler2D t; uniform vec2 p; uniform float k; varying vec2 u;
    vec3 s(float x,float y){ vec3 c=min(texture2D(t,u+vec2(x,y)*p).rgb,vec3(40.)); return k>.5?c/(1.+max(c.r,max(c.g,c.b))*.22):c; }
    void main(){ vec3 c=s(0.,0.)*.125+(s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125+(s(0.,2.)+s(2.,0.)+s(0.,-2.)+s(-2.,0.))*.0625+(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
  const pSub = pas(`uniform sampler2D t,a; uniform vec2 p; uniform float f; varying vec2 u; vec3 s(float x,float y){ return texture2D(t,u+vec2(x,y)*p).rgb; }
    void main(){ vec3 c=(s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))/16.; gl_FragColor=vec4(texture2D(a,u).rgb+c*f,1.); }`, { t: { value: null }, a: { value: null }, p: { value: new THREE.Vector2() }, f: { value: .85 } });
  const pTono = pas(`uniform sampler2D t,b; uniform float exp_,res,vin; uniform vec2 cen; varying vec2 u;
    vec3 tono(vec3 c){ float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float s=.76; if(p>s){ float d=1.-s,n=1.-d*d/(p+d-s); c*=n/p; float g=1.-1./(.15*(p-n)+1.); c=mix(c,vec3(n),g); } return c; }   // Khronos PBR Neutral: respeta el color de los datos
    void main(){ vec4 c=texture2D(t,u); vec3 o=c.rgb+texture2D(b,u).rgb*res; o*=exp_*(1.-vin*pow(length((u-cen)*vec2(1.05,1.)),2.4)); o=tono(max(o,0.)); o=mix(o*12.92,1.055*pow(o,vec3(1./2.4))-.055,step(.0031308,o)); gl_FragColor=vec4(o,c.a); }`, { t: { value: null }, b: { value: null }, exp_: { value: 1 }, res: { value: .075 }, vin: { value: .42 }, cen: { value: new THREE.Vector2(.5, .5) } });
  // suavizado de bordes (FXAA) donde no hay luces, y grano fino para que los degradados no formen bandas
  const pFin = pas(`uniform sampler2D t; uniform vec2 p; uniform float q; varying vec2 u; float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
    float az(vec2 v){ return fract(52.9829189*fract(dot(v,vec2(.06711056,.00583715)))); }
    void main(){ vec4 m=texture2D(t,u); vec3 o=m.rgb; float a=L(texture2D(t,u+vec2(-1.,-1.)*p).rgb),b=L(texture2D(t,u+vec2(1.,-1.)*p).rgb),c=L(texture2D(t,u+vec2(-1.,1.)*p).rgb),d=L(texture2D(t,u+vec2(1.,1.)*p).rgb),e=L(o),mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d)));
      if(mx-mn>max(.018,mx*.07)&&m.a<.9){ vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03125,.0078),i=1./(min(abs(v.x),abs(v.y))+r); v=clamp(v*i,-8.,8.)*p; vec3 A=.5*(texture2D(t,u+v*(1./3.-.5)).rgb+texture2D(t,u+v*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,u-v*.5).rgb+texture2D(t,u+v*.5).rgb); float lb=L(B); o=mix(lb<mn||lb>mx?A:B,o,clamp(m.a,0.,1.)); }
      o+=(az(gl_FragCoord.xy+q)-.5)*1.6/255.; gl_FragColor=vec4(o,1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, q: { value: 0 } });
  const tam = new THREE.Vector2();
  function medir() {
    R.getDrawingBufferSize(tam); const [w, h] = [tam.x, tam.y]; if (base && base.width === w && base.height === h) return;
    [base, ldr, ...baj, ...sub].forEach(x => x && x.dispose()); base = rt(w, h, true); ldr = rt(w, h); baj = []; sub = [];
    for (let i = 0, a = w / 2, b = h / 2; i < N; i++, a /= 2, b /= 2) { baj.push(rt(a, b)); sub.push(rt(a, b)); }
  }
  function pintar() {
    medir(); U.uAng.value = 2 * Math.tan(cam.fov * Math.PI / 360) / tam.y; tierra.scale.setScalar(U.uRe.value * 1.0025);
    R.setRenderTarget(base); R.setClearColor(0x000000, 0); R.clear(); R.render(E, cam);
    let o = base; for (let i = 0; i < N; i++) { pBaj.u.t.value = o.texture; pBaj.u.p.value.set(1 / o.width, 1 / o.height); pBaj.u.k.value = i ? 0 : 1; pBaj.a(baj[i]); o = baj[i]; }
    for (let i = N - 2; i >= 0; i--) { pSub.u.t.value = o.texture; pSub.u.a.value = baj[i].texture; pSub.u.p.value.set(1 / o.width, 1 / o.height); pSub.a(sub[i]); o = sub[i]; }
    pTono.u.t.value = base.texture; pTono.u.b.value = o.texture; pTono.a(ldr);
    pFin.u.t.value = ldr.texture; pFin.u.p.value.set(1 / ldr.width, 1 / ldr.height); pFin.u.q.value = quieto ? 0 : (pFin.u.q.value + 5.588) % 64; pFin.a(null);
  }
  // el Sol se da respecto de la mirada (azimut y elevación en grados; 180 = detrás de la Tierra) y se acerca a esa posición sin saltos
  const meta = V3(0, 0, 1), ej = [V3(), V3(), V3()], rad = Math.PI / 180;
  function sol(az, el, k) { const c = cam.position.clone().normalize(), a = V3(0, 1, 0).cross(c).normalize(), b = c.clone().cross(a); meta.set(0, 0, 0).addScaledVector(a, Math.sin(az * rad) * Math.cos(el * rad)).addScaledVector(b, Math.sin(el * rad)).addScaledVector(c, Math.cos(az * rad) * Math.cos(el * rad));
    const s = U.uS.value; if (k >= 1) s.copy(meta); else { const w = s.angleTo(meta); if (w > 1e-3) { const q = V3().crossVectors(s, meta); if (q.lengthSq() < 1e-6) q.copy(b); s.applyAxisAngle(q.normalize(), w * k).normalize(); } } }
  return { tierra, malla, aire, estrellas, pintar, medir, sol, tono: pTono.u, RES: () => tam };
}
