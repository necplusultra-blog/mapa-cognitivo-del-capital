// Capas del globo que se cargan al abrirlas: rutas marítimas, robots, competencia por la IA y metabolismo con la naturaleza.
// Datos: data/globo_capas.json (sismografo/globo_capas.py), data/globo_rutas.bin y globo/mar*.webp (herramientas/rutas/).
// Las llama globo.js, que les presta el motor; los textos están en contenido/globo.yml (escenas y leyendas).
import * as THREE from 'three';

export async function crear(M) {
  const { BASE, mat, capa, capas, suma, U, P, D, IDS, LUG, nube, puntos, numeros, marcas, uni, cinta, R, fmt, esc, X, LANG, nom, pct, est, altoJS, quieto } = M;
  const d = await fetch(BASE + 'data/globo_capas.json').then(r => r.json()), RU = d.rutas, RO = d.robots, AM = d.ambiente, IA = d.ia, hechas = {};
  const PCT = x => pct(fmt(x)), mil = x => fmt(x / 1000, x < 1e4 ? 1 : 0);

  // ---------- rutas marítimas
  const estr = Object.fromEntries(RU.estrechos.map(e => [e.id, e])), FIN = RU.ini + (RU.n - 1) / 12, mesI = m => Math.max(0, Math.min(RU.n - 1, Math.round((m - RU.ini) * 12)));
  const razon = (id, i) => { const e = estr[id]; let s = 0, n = 0; for (let k = Math.max(0, i - 1); k <= Math.min(RU.n - 1, i); k++) if (e.b[k] != null) { s += e.b[k]; n++; } return s / n / e.b23; };
  U.uSu = { value: 1 }; U.uHo = { value: 1 };
  let metaSu = 1, metaHo = 1;
  function ponerMes(m) { const i = mesI(m); metaSu = Math.min(1, razon(1, i)); metaHo = Math.min(1, razon(6, i)); if (hechas.rutas) estrechos(i); }
  function cuadro(dt) {   // el tráfico se apaga y se enciende sin saltos
    const x = Math.min(1, dt * 2.4); U.uSu.value += (metaSu - U.uSu.value) * x; U.uHo.value += (metaHo - U.uHo.value) * x;
    if (U.uAR) U.uAR.value += (metaAR - U.uAR.value) * Math.min(1, dt * 6);
    if (K) K.cuadro(dt); U.uBosV.value = capas.bosques ? capas.bosques.v : 0; U.uAguV.value = capas.agua ? capas.agua.v : 0;
    const mz = M.mirada(), z = mz === 1 ? 'bronces' : mz === 2 ? 'mariana' : null; if (z !== zona.p) acercar(z); U.uZonV.value += ((zona.a && zona.a === zona.p ? 1 : 0) - U.uZonV.value) * (quieto ? 1 : Math.min(1, dt * 2.6)); if (zona.p !== zona.a && U.uZonV.value < .02 && zona.t[zona.p]) { zona.a = zona.p; const [x0, x1, y0, y1] = ZONAS[zona.a], t = zona.t[zona.a]; U.uZon.value = t; U.uZonR.value.set((x0 + 180) / 360, (y0 + 90) / 180, (x1 - x0) / 360, (y1 - y0) / 180); U.uZonK.value = t.image.width / (x1 - x0); if (quieto) U.uZonV.value = 1; }
    const v = capas.rutas ? capas.rutas.v : 0; U.uMarV.value = v; if (v > 0) U.uMarK.value.set(U.uSu.value, U.uHo.value);
  }
  function estrechos(i) {
    marcas('m_estrechos', RU.estrechos.filter(e => e.b[i] != null && ![17, 26].includes(e.id)).map(e => ({ tipo: 'estrecho', lat: e.la, lng: e.lo, px: 2.6 + Math.sqrt(e.b[i]) * .72, tip: `<b>${esc(e[LANG] || e.es)}</b><br><span class="n">${X('rutas.tip', { n: fmt(e.b[i]), a: fmt(e.b23) })}</span>` })));
  }
  const img = f => new Promise((s, n) => { const i = new Image(); i.onload = () => s(i); i.onerror = n; i.src = BASE + 'globo/' + f; });
  // recortes de la imagen de satélite a 500 metros por píxel (herramientas/ambiente/zonas.py), para mirar de cerca Los Bronces y el río Doce
  const ZONAS = { bronces: [-84, -58, -42, -24], mariana: [-57, -31, -29, -10] }, zona = { t: {}, p: null, a: null };
  function acercar(z) { zona.p = z; if (z && zona.t[z] === undefined) { zona.t[z] = null; img('zona_' + z + '.webp').then(i => { const t = new THREE.Texture(i); Object.assign(t, { colorSpace: THREE.NoColorSpace, anisotropy: 8, needsUpdate: true }); zona.t[z] = t; }).catch(() => {}); } }
  async function rutas() {
    const [b, m1, m2] = await Promise.all([fetch(BASE + 'data/globo_rutas.bin').then(r => r.arrayBuffer()), img('mar.webp'), img('mar_cambio.webp')]);
    const tx = (i, f) => { const t = new THREE.Texture(i); Object.assign(t, { wrapS: THREE.RepeatWrapping, format: f, colorSpace: THREE.NoColorSpace, needsUpdate: true }); return t; };
    U.uMar.value = tx(m1, THREE.RedFormat); U.uMarC.value = tx(m2, THREE.RGBAFormat);
    // en pantallas grandes llega después la misma imagen al doble de resolución
    if (!M.movil && R.capabilities.maxTextureSize >= 8192) img('mar_8k.webp').then(i => { const v = U.uMar.value; U.uMar.value = tx(i, THREE.RedFormat); U.uMarL.value = 1; v.dispose(); }).catch(() => {});
    const [NR, MU, NB] = new Int32Array(b, 0, 3), s = new Int16Array(b, 16), at = NR * 2, br = at + NR * MU * 3, pos = new Float32Array(NR * MU * 4), arc = new Float32Array(NR * MU);
    for (let r = 0; r < NR; r++) { let k = 0; for (let j = 0; j < MU; j++) { const i = at + (r * MU + j) * 3; uni(s[i] / 180, s[i + 1] / 180, pos, (r * MU + j) * 4); pos[(r * MU + j) * 4 + 3] = s[i + 2] / 32000; }
      for (let j = 0; j < MU; j++) { const f = j / (MU - 1), v = q => pos[(r * MU + q) * 4 + 3]; while (k < MU - 2 && v(k + 1) < f) k++; arc[r * MU + j] = k + Math.max(0, Math.min(1, (f - v(k)) / Math.max(1e-6, v(k + 1) - v(k)))); } }
    const T1 = new THREE.DataTexture(pos, MU, NR, THREE.RGBAFormat, THREE.FloatType), T2 = new THREE.DataTexture(arc, MU, NR, THREE.RedFormat, THREE.FloatType); T1.needsUpdate = T2.needsUpdate = true;
    const n = new Float32Array(NB * 4), z = new Float32Array(NB * 4), q = new Float32Array(NB * 2);
    for (let i = 0; i < NB; i++) { const c = s[br + i], r = c >> 2; n.set([r, Math.random(), s[r * 2 + 1], c & 3], i * 4); z.set([(Math.random() + Math.random() + Math.random() - 1.5) * 1.15, Math.random() * 6.283, Math.random(), Math.random()], i * 4); q.set([s[r * 2] * 10, .55 + Math.random() * .9], i * 2); }
    const H = cinta(5), g = new THREE.InstancedBufferGeometry(); g.setIndex(H.i); g.setAttribute('position', H.p); g.instanceCount = NB;
    [['n', n, 4], ['z', z, 4], ['q', q, 2]].forEach(([k, x, w]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(x, w)));
    const op = { value: 0 };
    capa('rutas', new THREE.Mesh(g, mat({ ...suma, side: THREE.DoubleSide }, `attribute vec4 n,z; attribute vec2 q; uniform sampler2D uRut,uArc,uBor; uniform float uT,uPx,uSu,uHo,op; uniform vec2 uPant; varying vec3 c; varying vec2 v;
      vec3 via(float s){ int f=int(n.x+.5); float a=clamp(s,0.,1.)*${(MU - 1).toFixed(1)}; int i=min(int(a),${MU - 2}); float k=mix(texelFetch(uArc,ivec2(i,f),0).r,texelFetch(uArc,ivec2(i+1,f),0).r,a-float(i)); i=min(int(k),${MU - 2});
        vec3 p=texelFetch(uRut,ivec2(i,f),0).xyz,b=texelFetch(uRut,ivec2(i+1,f),0).xyz,l=normalize(cross(p,b)+1e-6); p=normalize(mix(p,b,k-float(i)));
        vec2 g=lonlat(p); float d=textureLod(uBor,vec2((g.x+180.)/360.,(g.y+90.)/180.),2.).r; d=d*d*178.; float km=s*q.x,e=min(95.,d*.42)+.8;
        return normalize(p+l*e*(z.x*.62+.42*sin(km/1500.*6.283+z.y)+.16*sin(km/400.*6.283+z.y*3.))/6371.)*1.0014; }
      void main(){ int cl=int(n.z+.5); float ho=cl>3?1.:0.; cl=cl&3; float a=cl==1?uSu:cl==2?1.-uSu:1.; a=smoothstep(z.z-.05,z.z+.02,a*1.05); if(ho>.5||cl==3) a*=smoothstep(z.w-.05,z.w+.02,uHo*1.05);
        a*=smoothstep(0.,.35,op*1.35-z.w*.35); if(a<.004){ gl_Position=vec4(2.); return; }
        float s=fract(n.y+uT*75.*q.y/q.x),L=clamp(length(cameraPosition)*118.-130.,46.,430.)/q.x,y=position.y,s0=max(0.,s-(1.-y)*L); vec3 p=via(s0),p2=via(min(1.,s0+12./q.x));
        c=n.w<.5?vec3(1.,.66,.30):n.w<1.5?vec3(.80,.84,.62):vec3(.66,.84,1.); c*=c*a*smoothstep(0.,.012,s)*smoothstep(1.,.985,s); v=vec2(position.x,y);
        vec4 m=projectionMatrix*modelViewMatrix*vec4(p,1.),m2=projectionMatrix*modelViewMatrix*vec4(p2,1.); vec2 w=(m2.xy/m2.w-m.xy/m.w)*uPant; w=length(w)>1e-5?normalize(w):vec2(1.,0.);
        c*=smoothstep(.02,.26,dot(p,normalize(cameraPosition-p))); m.xy+=vec2(-w.y,w.x)/uPant*2.*position.x*uPx*(.62+.62*y*y)*m.w; gl_Position=m; }`,
    'uniform float op; varying vec3 c; varying vec2 v; void main(){ float y=clamp(v.y,0.,1.),e=exp(-v.x*v.x*2.4); gl_FragColor=vec4((c*(.04+.62*y*y*y)+vec3(1.,.95,.86)*dot(c,vec3(.33))*smoothstep(.90,1.,y)*.9)*e*op,.5); }', { op, uRut: { value: T1 }, uArc: { value: T2 } })), op);
  }

  // ---------- robots: un punto = 100 robots en uso, repartidos según el empleo productivo de las localidades del país
  const TAIWAN = [[25.03, 121.5, 5], [24.8, 121.0, 5], [24.15, 120.65, 5], [23.0, 120.2, 3], [22.62, 120.32, 3]];
  function robots() {
    const c = Object.fromEntries(Object.entries(RO.uso).filter(([k]) => P[k]).map(([k, n]) => [k, n / 100])), [a, b] = nube(c, 2, .016), t = Math.round((RO.uso.TWN || 0) / 100), A = new Float32Array(a.length + t * 3), B = new Float32Array(b.length + t * 2); A.set(a); B.set(b);
    const w = TAIWAN.flatMap(x => Array(x[2]).fill(x)); for (let i = 0; i < t; i++) { const x = w[i % w.length], r = .32 * Math.sqrt(Math.random()), th = Math.random() * 6.283; A.set([x[1] + r * Math.cos(th), x[0] + r * Math.sin(th), 0], a.length + i * 3); B.set([0, 0], b.length + i * 2); }
    const L = numeros(); for (let i = 0; i < 256; i++) L.image.data[i * 4] = 1e6; L.needsUpdate = true;
    puntos('robots', [A, B], L, '#cfe2ff', 1.25, 3.5, .35);
    marcas('m_puertos', RU.puertos.map(p => ({ tipo: 'puerto', lat: p[2], lng: p[3], px: 3.6 + 1.9 * Math.sqrt(p[4] + p[5]), tip: `<b>${esc(p[0])}</b><br><span class="n">${X('robots.tip', { a: p[4], b: p[5] })}</span>` })));
  }

  // ---------- competencia por la IA: cada sede es una mancha de luz; un punto = 100 millones de dólares invertidos en el trimestre
  //            (nube) o 1.000 millones de valor de la empresa (laboratorios); azul EE.UU., ámbar China
  const BLOQUE = { USA: '#9fbcff', CHN: '#ffa45e' }, CORRE = { Amazon: [48.6, -120.4], Microsoft: [45.9, -121.6], Alphabet: [38.6, -121.4], Meta: [35.9, -119.6], Oracle: [30.6, -98.2], ByteDance: [40.4, 114.6], Baidu: [41.2, 119.2], Alibaba: [30.4, 119.4], Tencent: [23.4, 113.4], Anthropic: [40.6, -121.8], OpenAI: [33.0, -116.8], Zhipu: [41.0, 114.2], 'Moonshot (Kimi)': [38.2, 117.8], DeepSeek: [30.4, 119.6] };
  function haces(papel) {
    const l = IA.empresas.filter(e => e.papel === papel), k = papel === 'nube' ? 'inv' : 'val', u = papel === 'nube' ? 100 : 1000, v = capas.haces;
    if (v) { v.o.forEach(([x]) => { x.parent && x.parent.remove(x); x.geometry.dispose(); x.material.dispose(); }); v.o = []; }
    const L = numeros(); for (let i = 0; i < 256; i++) L.image.data[i * 4] = 1e6; L.needsUpdate = true;
    for (const b in BLOQUE) { const A = [], Q = []; l.filter(e => e.p === b).forEach(e => { e.g = CORRE[e.n] || [e.la, e.lo]; const n = Math.max(1, Math.round(e[k] / u)), R = .125 * Math.sqrt(n);
        for (let i = 0; i < n; i++) { const w = Math.random() * .97, r = R * Math.min(2.2, .62 * w / Math.pow(1 - w, .42)), t = Math.random() * 6.2832; A.push(e.g[1] + r * Math.cos(t) / Math.cos(e.g[0] * .01745), e.g[0] + r * Math.sin(t), 0); Q.push(0, i); } });
      puntos('haces', [new Float32Array(A), new Float32Array(Q)], L, BLOQUE[b], 1.5, 4.6, .3); }
    if (v) M.pintarCapa('haces'); haces.p = papel; haces.l = l;
  }

  // ---------- metabolismo: un punto = 1 millón de toneladas de CO2 al año; el humo deriva con los vientos dominantes (ilustración)
  const LE = numeros(), anA = y => Math.max(0, Math.min(AM.mundo.length - 1, Math.round(y) - AM.ini)), emi = (k, y) => (AM.paises[k] || [])[anA(y)];
  const acum = {}; for (const k in AM.paises) { let s = 0; acum[k] = AM.paises[k].map(v => s += v / 1000); }
  function ponerAnioA(y) { const f = LE.image.data; for (const k in AM.paises) f[P[k].i * 4] = Math.max(emi(k, y) > .3 ? 1 : 0, emi(k, y)); LE.needsUpdate = true; }
  // p = [lon, lat, país, número] por voluta; LUT dice cuántas se encienden en cada país
  function humo(k, p, LUT, tam) {
    const n = p.length / 4, z = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) z[i] = Math.random();
    const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.instanceCount = n; g.setAttribute('q', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4));
    const op = { value: 0 };
    capa(k, new THREE.Mesh(g, mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, `attribute vec4 q,z; uniform sampler2D uQ; uniform float uT,op; varying vec2 u; varying float a,f;
      void main(){ float N=texture(uQ,vec2((q.z+.5)/256.,.5)).r/4.; a=clamp(N-q.w,0.,1.); if(a<=0.||op<.003){ gl_Position=vec4(2.); return; }
        float x=fract(z.x+uT*.011*(.7+.6*z.y)),la=q.y,s=smoothstep(18.,34.,abs(la))*1.55-.62; // alisios hacia el oeste, vientos del oeste hacia el este
        // el campo de viento es el mismo para todos: por eso el humo forma hilos y remolinos
        vec2 g=vec2(q.x,la); float h=s*x*(26.+12.*z.z)/4.; vec2 g0=g; for(int i=0;i<4;i++){ g0=g; g+=vec2(h+sin(g.y*.21+uT*.05)*2.4*x,(cos(g.x*.17+uT*.04)*2.6+sin(g.x*.071-g.y*.13+uT*.03)*2.8)*x+sign(la)*x*.8); } g.y=clamp(g.y,-84.,84.);
        vec3 P=sitio(g),e=normalize(cross(vec3(0.,1.,0.),P)),n=cross(P,e); float r=(.003+.023*pow(x,.8))*${tam.toFixed(2)}; u=position.xy; f=x; vec2 w=normalize((g-g0)*vec2(cos(radians(g.y)),1.)+1e-4),o=w*u.x*(1.+1.9*min(1.,x*4.))+vec2(-w.y,w.x)*u.y*.8;
        a*=smoothstep(0.,.04,x)*pow(1.-x,1.4)*(.35+.9*z.y*z.y)/(1.+x*2.4); vec3 p=normalize(P+(e*o.x+n*o.y)*r)*(1.004+.012*x); a*=smoothstep(.0,.3,dot(P,normalize(cameraPosition-P))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    'uniform float op; varying vec2 u; varying float a,f; void main(){ float d=dot(u,u); if(d>1.) discard; float k=exp(-d*3.)*(1.-d)*a*op; gl_FragColor=vec4(mix(vec3(1.25,.47,.13),vec3(.34,.15,.10),sqrt(f))*k*.34,k*.26); }', { op, uQ: { value: LUT } })), op);
  }
  function emisiones() {
    const c = Object.fromEntries(Object.keys(AM.paises).map(k => [k, Math.max(...AM.paises[k])])); puntos('emisiones', nube(c, 3, .022), LE, '#ff9a55', 1.05, 4.2, .25);
    const h = Object.fromEntries(Object.entries(c).map(([k, n]) => [k, n / 4]).filter(([, n]) => n >= .5)), [a, b] = nube(h, 3, .030), n = b.length / 2, p = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) p.set([a[i * 3], a[i * 3 + 1], b[i * 2], b[i * 2 + 1]], i * 4);
    humo('emisiones', p, LE, 1);
    ponerAnioA(est.anioA);
  }

  // ---------- relaves: cada ruptura es una mancha de lodo (superficie según el volumen vertido) y un punto de luz por cada muerto;
  //            el lodo de Mariana baja por el Gualaxo del Norte, el Carmo y el Doce hasta el mar, y allí la pluma sigue la costa
  const RV = AM.relaves, FR = [[0, 0], [.75, .129], [16, 1]], frente = d => { for (let i = 1; i < 3; i++) if (d <= FR[i][0]) { const [a, b] = [FR[i - 1], FR[i]]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); } return 1; };
  U.uAR = { value: 2027 }; U.uDia = { value: 63 }; U.uFre = { value: 1 }; let metaAR = 2027;
  function relojes() { const m = M.mirada(); if (hechas.m_desastres && (m === 1) !== (m_desastres.k < 7)) { m_desastres(); M.pintarCapa('m_desastres'); } metaAR = m === 3 ? est.anioR + .999 : 2027; U.uDia.value = m === 2 ? est.diaD : 63; U.uFre.value = frente(U.uDia.value); if (U.uAR.value > metaAR) U.uAR.value = metaAR; relojBosque(); if (K) K.relojes(); }
  const RUIDO = `float hz(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float rz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hz(i),hz(i+vec2(1.,0.)),f.x),mix(hz(i+vec2(0.,1.)),hz(i+vec2(1.,1.)),f.x),f.y); }
      float fz(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*rz(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s/.9375; }`, CERCA = 'clamp((length(cameraPosition)-1.12)/1.9,.13,1.)';
  function relaves() {
    const op = { value: 0 }, op2 = { value: 0 }, L = RV.filter(x => x[5]), g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.instanceCount = L.length;
    g.setAttribute('q', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((x, i) => [x[4], x[3], Math.max(.0035, .0064 * Math.sqrt(x[5])), (i * .618) % 1])), 4)); g.setAttribute('y', new THREE.InstancedBufferAttribute(new Float32Array(L.map(x => x[0])), 1));
    capa('relaves', new THREE.Mesh(g, mat({ ...M.normal, side: THREE.DoubleSide }, `attribute vec4 q; attribute float y; uniform float uAR; varying vec2 u; varying float f,ed; varying vec3 n0;
      void main(){ ed=uAR-y; if(ed<=0.){ gl_Position=vec4(2.); return; } vec3 P=sitio(q.xy),e=normalize(cross(vec3(0.,1.,0.),P)),n=cross(P,e); u=position.xy*1.5; f=q.w; n0=P; float k=q.z*${CERCA}*(.25+.75*(1.-exp(-ed*5.)));
        vec3 p=normalize(P+(e*u.x+n*u.y)*k)*(1.0028+alto(q.xy)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, RUIDO + `
      uniform float op; uniform vec3 uS; varying vec2 u; varying float f,ed; varying vec3 n0;
      void main(){ float a=atan(u.y,u.x),d=length(u),n=fz(u*2.1+f*31.),m=fz(u*7.+f*57.); float b=d+(n-.5)*1.15+(m-.5)*.28; float x=smoothstep(.96,.70,b); if(x<.01) discard;
        float h=smoothstep(.95,.15,b); vec3 c=mix(vec3(.17,.070,.028),vec3(.42,.20,.085),h*.55+m*.45); c*=.55+.9*smoothstep(.72,.95,b)*.35+.35*n; c+=vec3(.9,.34,.10)*exp(-ed*3.)*1.6;
        gl_FragColor=vec4(c*(.42+.95*smoothstep(-.15,.45,dot(n0,uS))),x*.93*op); }`, { op })), op);
    // los muertos: un punto por persona, alrededor del lugar
    const N0 = RV.reduce((t, x) => t + x[6], 0), a = new Float32Array(N0 * 3), o = new Float32Array(N0 * 4); let j = 0;
    for (const x of RV) for (let i = 0; i < x[6]; i++) { const v = Math.sqrt((i + .5) / x[6]) * .00155 * Math.sqrt(x[6]) * (.90 + .2 * Math.random()), t = i * 2.39996; a.set([x[4], x[3], 0], j * 3); o.set([v * Math.cos(t), v * Math.sin(t), x[0], Math.random()], j * 4); j++; }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('q', new THREE.BufferAttribute(o, 4));
    capa('relaves', new THREE.Points(h, mat({ ...suma, depthTest: false }, `attribute vec4 q; uniform float uAR,uPx,uT,op; varying float a;
      void main(){ float ed=uAR-q.z; if(ed<=0.||op<.003){ gl_Position=vec4(2.); gl_PointSize=0.; return; } vec3 P=sitio(position.xy),e=normalize(cross(vec3(0.,1.,0.),P)),n=cross(P,e); float s=1.-exp(-ed*4.);
        vec3 p=normalize(P+(e*q.x+n*q.y)*s*max(.42,${CERCA}))*(1.0045+alto(position.xy)+(1.-s)*.05*q.w); vec4 m=modelViewMatrix*vec4(p,1.); a=(.55+.45*sin(uT*1.1+q.w*40.))*.55+.45; a*=smoothstep(.0,.2,dot(P,normalize(cameraPosition-P)))*(1.+3.*exp(-ed*3.));
        gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(4.2/-m.z,1.8,5.); }`, 'uniform float op; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((vec3(1.,.62,.34)*exp(-d*d*3.6)+vec3(.9,.8,.68)*exp(-d*d*16.))*a*op*1.15,.5); }', { op: op2 })), op2);
    // el río de lodo
    const C = AM.rio, nR = C.length, pr = new Float32Array(nR * 6), qr = new Float32Array(nR * 8), ix = []; C.forEach(([lo, la, s], i) => { const A = C[Math.max(0, i - 2)], B = C[Math.min(nR - 1, i + 2)], c = Math.cos(la * .01745), dx = (B[0] - A[0]) * c, dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; for (const z of [0, 1]) { pr.set([lo, la, 0], (i * 2 + z) * 3); qr.set([-dy / l, dx / l, z * 2 - 1, s], (i * 2 + z) * 4); } if (i < nR - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); });
    const gr = new THREE.BufferGeometry(); gr.setAttribute('position', new THREE.BufferAttribute(pr, 3)); gr.setAttribute('q', new THREE.BufferAttribute(qr, 4)); gr.setIndex(ix); const op3 = { value: 0 };
    capa('relaves', new THREE.Mesh(gr, mat({ ...M.normal, side: THREE.DoubleSide }, `attribute vec4 q; varying vec2 u; varying vec3 n0;
      void main(){ vec3 P=sitio(position.xy),e=normalize(cross(vec3(0.,1.,0.),P)),n=cross(P,e); u=vec2(q.w,q.z); n0=P; float w=clamp((length(cameraPosition)-1.)*.0040,.0009,.0046)*(.55+.6*q.w); vec3 p=normalize(P+(e*q.x+n*q.y)*q.z*w)*(1.0022+alto(position.xy)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, RUIDO + `
      uniform float op,uFre,uT; uniform vec3 uS; varying vec2 u; varying vec3 n0;
      void main(){ float v=abs(u.y),n=fz(vec2(u.x*130.-uT*.35,u.y*1.3)),l=.45+.95*smoothstep(-.15,.45,dot(n0,uS)),d=uFre-u.x; float ag=smoothstep(.55,.12,v)*.42; vec3 c=vec3(.16,.27,.34); float a=ag;
        if(d>0.){ float x=smoothstep(1.,.42,v+(n-.5)*.55); c=mix(vec3(.15,.068,.030),vec3(.34,.175,.082),n*.8+.2*(1.-v)); float fr=exp(-d*90.)*step(uFre,.9995); c+=vec3(.42,.20,.08)*fr; a=max(ag*.6,x*(.95+.05*fr)); }
        if(a<.01) discard; gl_FragColor=vec4(c*l,a*op); }`, { op: op3 })), op3);
    // la pluma en el mar: 110 km hacia el norte y 60 hacia el sur de la boca (IBAMA); fuera de la costa, sólo ilustra
    const gp = new THREE.PlaneGeometry(2.0, 3.4, 24, 40), pp = gp.attributes.position; for (let i = 0; i < pp.count; i++) { pp.setX(i, pp.getX(i) - 39.35); pp.setY(i, pp.getY(i) - 19.35); } const op4 = { value: 0 };
    capa('relaves', new THREE.Mesh(gp, mat({ ...M.normal, side: THREE.DoubleSide }, 'varying vec2 g; void main(){ g=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(sitio(g)*1.0009,1.); }', RUIDO + `
      uniform sampler2D uTie; uniform float op,uDia,uT; varying vec2 g;
      void main(){ float t=clamp((uDia-15.7)/47.,0.,1.); if(t<=0.) discard; float km=-(texture2D(uTie,vec2((g.x+180.)/360.,(g.y+90.)/180.)).r*255.-128.)/127.*44.5; vec2 k=(g-vec2(-39.80,-19.65))*vec2(104.8,111.2);
        float r=sqrt(t),N=mix(7.,122.,r),S=mix(5.,68.,r),W=mix(7.,30.,r),y=k.y>0.?k.y/N:-k.y/S; vec2 w=vec2(fz(k*.045+uT*.01),fz(k*.045+9.-uT*.008))-.5; float n=fz(k*.075+w*3.5+vec2(0.,-uT*.03)); float of=max(0.,km)/(W*mix(1.,.45,clamp(y,0.,1.)));
        float a=smoothstep(-2.5,1.,km)*exp(-pow(of,1.35)*1.5)*smoothstep(1.05,.35,y+(n-.5)*.7)*(.35+1.1*n); a+=exp(-dot(k,k)/(90.+500.*r))*.9*smoothstep(-2.5,1.,km); a=clamp(a,0.,1.); if(a<.01) discard;
        gl_FragColor=vec4(mix(vec3(.34,.27,.14),vec3(.40,.205,.09),smoothstep(.15,.85,a))*(.7+.5*n),a*.92*op); }`, { op: op4 })), op4);
    M.tocar('relaves', RV.map(x => ({ tipo: 'relave', lat: x[3], lng: x[4], r: Math.max(.012, .0064 * Math.sqrt(x[5] || 0)), tip: `<b>${esc(x[1])}, ${Math.floor(x[0])}</b>${x[7] ? '<br>' + esc(x[7]) : ''}<br><span class="n">${[x[6] ? X('metabolismo.tip_muertos', { n: fmt(x[6]) }) : '', x[5] ? X('metabolismo.tip_volumen', { n: fmt(x[5], x[5] < 10 ? 1 : 0) }) : ''].filter(Boolean).join('; ')}</span>` }))); relojes();
  }
  // bosques y agua: imágenes sobre la superficie (globo/bosque.webp y agua.webp, herramientas/ambiente/)
  const suelo = (f, u) => img(f).then(i => { const t = new THREE.Texture(i); Object.assign(t, { wrapS: THREE.RepeatWrapping, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace, needsUpdate: true }); U[u].value = t; });
  const LBo = numeros(); U.uBoR.value = LBo;
  function relojBosque() { const f = LBo.image.data; for (const k in sB) if (P[k]) f[P[k].i * 4] = bosque(k, est.anioB) / uB(k); LBo.needsUpdate = true; }
  function bosques() { capa('bosques', new THREE.Group(), { value: 0 }); relojBosque(); return suelo('bosque.webp', 'uBos'); }
  function agua() { capa('agua', new THREE.Group(), { value: 0 }); return suelo('agua.webp', 'uAgu'); }
  const hastaR = y => RV.filter(x => x[0] < Math.round(y) + 1), sumaM = l => l.reduce((t, x) => t + x[6], 0), bosque = (k, y) => { const v = k ? AM.bosque.paises[k] : AM.bosque.mundo; return v ? v[Math.max(0, Math.min(v.length - 1, Math.round(y) - AM.bosque.ini))] : null; };
  const sB = AM.bosque.paises, uB = k => sB[k][sB[k].length - 1], TB = AM.bosque.mundo[AM.bosque.mundo.length - 1], criticos = Object.values(AM.agua.paises).filter(v => v > 100).length;
  const cifrasG = { agr: PCT(AM.bosque.causas[0] / TB * 100), dos: PCT((uB('BRA') + uB('IDN')) / TB * 100), chl: PCT(AM.agua.paises.CHL), mundo: PCT(AM.agua.mundo), chlx: PCT(AM.agua.cuencas.CHL[0]), chld: PCT(AM.agua.cuencas.CHL[1]) };
  const m_desastres = (k = m_desastres.k = M.mirada() === 1 ? 2.4 : 7) => marcas('m_desastres', [{ tipo: 'desastre', lat: -33.15, lng: -70.28, px: k, tip: `<b>${X('metabolismo.bronces')}</b>` }]);
  // la escena «Clima» vive en su propio módulo, que se carga al abrirla
  let K = null, pideK = null; const clima = () => pideK = pideK || import('./globo-clima.js' + new URL(import.meta.url).search).then(m => m.crear(M, { humo })).then(k => { K = k; Object.assign(SEC, k.SEC); k.relojes(); return k; });
  const delClima = k => () => clima().then(c => c.HACE[k]());
  // ---------- olas técnicas: el color de cada país es la última técnica que le llegó
  const OL = d.olas, TINTA = { ferrocarril: [176, 74, 34], telefono: [214, 146, 48], automovil: [206, 196, 120], television: [150, 190, 150], movil: [96, 170, 176], internet: [58, 140, 206], ia: [178, 128, 255] };
  const LOl = numeros();   // color de cada país (rojo, verde, azul) y brillo: más alto recién llegada la técnica
  // un punto = 1 millón de habitantes, en las localidades del país: se enciende con la primera técnica y cambia de color con cada ola
  function olas() {
    const [a, b] = nube(Object.fromEntries(Object.entries(OL.pob).filter(([k]) => P[k])), 3, .024), g = new THREE.BufferGeometry(), op = { value: 0 }; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 2)); ponerOlas();
    capa('olas', new THREE.Points(g, mat(suma, `attribute vec2 q; uniform sampler2D uQ; uniform float uPx,uT,op; varying vec3 c; varying float z; float az(float x){ return fract(sin(q.y*12.9898+q.x*78.233+x)*43758.5); }
      void main(){ vec4 k=texture(uQ,vec2((q.x+.5)/256.,.5)); if(k.a<.01||op<.003){ gl_Position=vec4(2.); gl_PointSize=0.; return; } vec3 P=sitio(position.xy); vec4 m=modelViewMatrix*vec4(P*(1.0018+alto(position.xy)+terreno(vec2((position.x+180.)/360.,(position.y+90.)/180.),0.)),1.);
        z=max(0.,k.a-1.); c=k.rgb*smoothstep(0.,.22,dot(P,normalize(cameraPosition-P)))*(.5+.5*az(1.))*(1.+1.6*z)*(.86+.14*sin(uT*1.5+az(2.)*6.283)); gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(6.2/-m.z,2.,9.)*(1.+.5*z); }`,
    'uniform float op; varying vec3 c; varying float z; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*c*exp(-d*d*3.4)*1.7+mix(c,vec3(1.),.45)*exp(-d*d*22.)*(.5+.5*z))*op*smoothstep(1.,.75,d),.5); }', { op, uQ: { value: LOl } })), op);
  }
  function ponerOlas() { const f = LOl.image.data; for (const k in P) { const m = olaDe(k, est.anioO), j = P[k].i * 4; if (!m) { f[j + 3] = 0; continue; } const c = TINTA[OL.orden[m[0]]]; for (let i = 0; i < 3; i++) f[j + i] = c[i] / 255; f[j + 3] = 1 + Math.exp(-(est.anioO - m[1]) / 4); } LOl.needsUpdate = true; }
  const olaDe = (k, y) => { const v = OL.paises[k]; let m = null; if (v) for (const i of OL.mapa) if (v[i] && v[i] <= y && (!m || v[i] >= m[1])) m = [i, v[i]]; return m; };
  const olaColor = k => { const m = olaDe(k, est.anioO); if (!m) return null; const c = TINTA[OL.orden[m[0]]], f = Math.exp(-(est.anioO - m[1]) / 6); return [...c.map(x => x * (.62 + .38 * f)), Math.round(88 + 84 * f)]; };
  const olaEn = y => { let i = OL.mapa[0]; for (const j of OL.mapa) if (OL.tec[j][0] <= y && (j !== 6 || y >= 2025)) i = j; return i; }, parteOla = (i, y) => { let v = 0; for (const [a, p] of OL.curva[OL.orden[i]]) if (a <= y) v = p; return v; };
  const aniosOla = i => OL.tec[i][1] - OL.tec[i][0];
  const HACE = { olas, ...Object.fromEntries(['calor', 'nino', 'hielo', 'petroleo', 'plantas', 'hoy'].map(k => [k, delClima(k)])), m_desastres, rutas, robots, emisiones, relaves, bosques, agua };
  const pedir = v => Promise.all(v.map(k => { if (k === 'haces') { const p = M.papel(); if (haces.p !== p) haces(p); return null; } if (!HACE[k] || hechas[k]) return hechas[k]; return hechas[k] = Promise.resolve(HACE[k]()).then(() => { if (k === 'rutas') ponerMes(est.mesR); }); }));

  // ---------- secciones del panel de análisis
  let nB = 0; const barra = (t, v, w, c, m = '') => `<li><span class="pos">${++nB}</span><span class="nom">${esc(t)}${m ? ` <span class="muted">(${esc(m)})</span>` : ''}</span><span class="val">${v}</span><span class="barra-r"><span style="width:${w.toFixed(1)}%;background:${c}"></span></span></li>`;
  const comoY = (id, v = {}) => `<details><summary>${esc(X('interfaz.como'))}</summary><p>${M.md(X(id + '.como', v))}</p></details><p class="fuente">${M.md(X(id + '.fuente'))}</p>`;
  const comoR = id => `<details><summary>${esc(X('interfaz.como'))}</summary><p>${M.md(X('metabolismo.' + id + '_como', cifrasG))}</p></details><p class="fuente">${M.md(X('metabolismo.' + id + '_fuente'))}</p>`;
  const lista = f => { nB = 0; return `<ol class="ranking">${f()}</ol>`; };
  const SEC = {
    rutas() { const i = mesI(est.mesR), l = RU.estrechos.filter(e => e.b[i] != null && ![17, 26].includes(e.id)).sort((a, b) => b.b23 - a.b23).slice(0, 16), mx = Math.max(...l.map(e => Math.max(e.b23, e.b[i])));
      return `<h3>${esc(X('rutas.panel', { mes: M.mesTxt(est.mesR) }))}</h3><p class="muted">${esc(X('rutas.panel_texto'))}</p><ol class="ranking doble">` + l.map((e, z) => `<li><span class="pos">${z + 1}</span><span class="nom">${esc(e[LANG] || e.es)}</span><span class="val">${fmt(e.b[i])} <span class="muted">${M.sg((e.b[i] / e.b23 - 1) * 100, 0)}${LANG === 'es' ? ' %' : '%'}</span></span><span class="barra-r"><span style="width:${(e.b23 / mx * 100).toFixed(1)}%;background:rgba(169,165,152,.42)"></span><span style="width:${(e.b[i] / mx * 100).toFixed(1)}%;background:#f0dcae"></span></span></li>`).join('') + '</ol>' + comoY('rutas'); },
    robots() { const l = Object.entries(RO.uso).sort((a, b) => b[1] - a[1]), n = k => k === 'TWN' ? 'Taiwán'.replace('á', LANG === 'es' ? 'á' : 'a') : nom(k), m = l[0][1], e = Object.entries(RO.dens).sort((a, b) => b[1] - a[1]);
      return `<h3>${esc(X('robots.panel_uso'))}</h3>` + lista(() => l.map(([k, v]) => barra(n(k), fmt(v), v / m * 100, '#b9cdee')).join('')) + `<h3>${esc(X('robots.panel_dens'))}</h3><p class="muted">${esc(X('robots.panel_dens_texto', { n: fmt(RO.dens_mundo) }))}</p>` + lista(() => e.map(([k, v]) => barra(nom(k), fmt(v, v < 10 ? 1 : 0), v / e[0][1] * 100, '#8fa9d6')).join('')) + '' + comoY('robots'); },
    ia_comp() { const a = IA.empresas.filter(e => e.papel === 'nube').sort((x, y) => y.inv - x.inv), b = IA.empresas.filter(e => e.papel === 'laboratorio').sort((x, y) => y.val - x.val), s = p => a.filter(e => e.p === p).reduce((t, e) => t + e.inv, 0);
      return `<h3>${esc(X('ia.panel_inv'))}</h3><p class="muted">${esc(X('ia.panel_inv_texto', { a: fmt(s('USA') / 1000), b: fmt(s('CHN') / 1000), h: fmt(s('USA') / 1000 / IA.mu, 1), v: fmt(s('USA') / s('CHN'), 1) }))}</p>` + lista(() => a.map(e => barra(e.n + (e.est ? '*' : ''), mil(e.inv), e.inv / a[0].inv * 100, BLOQUE[e.p])).join('')) + `<p class="fuente">${esc(X('ia.panel_est'))}</p>` +
        `<h3>${esc(X('ia.panel_lab'))}</h3><p class="muted">${esc(X('ia.panel_lab_texto'))}</p>` + lista(() => b.map(e => barra(e.n, mil(e.val), e.val / b[0].val * 100, BLOQUE[e.p], X('ia.ingresos', { n: mil(e.ing) }))).join('')) + '' + comoY('ia'); },
    olas() { const v = OL.orden.map((k, i) => [k, aniosOla(i), OL.tec[i]]), m = Math.max(...v.map(x => x[1])), O = { a: fmt(aniosOla(0)), b: fmt(aniosOla(5)), vapor: fmt(OL.duplica.maquinas_vapor_mw), chip: fmt(OL.duplica.transistores_por_microprocesador) }, par = (id, w) => `<h3>${esc(X('aceleracion.' + id, w))}</h3>` + M.md(X('aceleracion.' + id + '_texto', w)).split('\n').filter(Boolean).map(p => `<p>${p}</p>`).join('');
      return par('panel_olas', O) + lista(() => v.map(([k, n, t], i) => barra(X('aceleracion.nom_' + k), k === 'ia' ? X('aceleracion.menos', { n }) : fmt(n), n / m * 100, `rgb(${TINTA[k]})`, `${t[0]}–${t[1]}`)).join('')) + par('panel_vapor', O) + par('panel_estadios', O) + `<details><summary>${esc(X('interfaz.como'))}</summary><p>${M.md(X('aceleracion.como'))}</p></details><p class="fuente">${M.md(X('aceleracion.fuente'))}</p>`; },
    emisiones() { const y = Math.round(est.anioA), l = Object.keys(AM.paises).map(k => [k, acum[k][anA(y)]]).sort((a, b) => b[1] - a[1]).slice(0, 10), sa = Object.entries(AM.saldo).sort((a, b) => a[1] - b[1]), t = [...sa.slice(0, 5), ...sa.slice(-5)], mx = Math.max(...t.map(x => Math.abs(x[1])));
      const br = `<h3>${esc(X('metabolismo.bronces'))}</h3>${M.md(X('metabolismo.bronces_texto')).split('\n').filter(Boolean).map(p => `<p>${p}</p>`).join('')}<p class="fuente">${M.md(X('metabolismo.bronces_fuente'))}</p>`;
      const em = `<h3>${esc(X('metabolismo.panel_acum', { anio: y }))}</h3><p class="muted">${esc(X('metabolismo.panel_acum_texto'))}</p>` + lista(() => l.map(([k, v]) => barra(nom(k), fmt(v, v < 10 ? 1 : 0), v / l[0][1] * 100, '#d98650')).join('')) +
        `<h3>${esc(X('metabolismo.panel_saldo', { anio: AM.consumo_anio }))}</h3><p class="muted">${esc(X('metabolismo.panel_saldo_texto'))}</p>` + lista(() => t.map(([k, v]) => barra(nom(k), M.sg(v, 0), Math.abs(v) / mx * 100, v < 0 ? '#b9683a' : '#7ea9dc')).join('')) + comoY('metabolismo');
      return M.enBronces() ? br + em : em + br; },
    relaves() { const y = M.mirada() === 3 ? Math.round(est.anioR) : 2026, l = hastaR(y), a = l.filter(x => x[6]).sort((p, q) => q[6] - p[6]).slice(0, 12), b = l.filter(x => x[5]).sort((p, q) => q[5] - p[5]).slice(0, 8), t = (x, u) => `${x[1]}, ${Math.floor(x[0])}`, par = (id, f) => `<h3>${esc(X('metabolismo.' + id))}</h3>${M.md(X('metabolismo.' + id + '_texto')).split('\n').filter(Boolean).map(p => `<p>${p}</p>`).join('')}<p class="fuente">${M.md(X('metabolismo.' + id + '_fuente'))}</p>`;
      const g = `<h3>${esc(X('metabolismo.panel_muertos', { anio: y }))}</h3><p class="muted">${esc(X('metabolismo.panel_muertos_texto', { casos: fmt(l.length), n: fmt(sumaM(l)) }))}</p>` + lista(() => a.map(x => barra(t(x), fmt(x[6]), x[6] / a[0][6] * 100, '#e3b48c', x[7])).join('')) +
        `<h3>${esc(X('metabolismo.panel_volumen', { anio: y }))}</h3><p class="muted">${esc(X('metabolismo.panel_volumen_texto'))}</p>` + lista(() => b.map(x => barra(t(x), fmt(x[5], x[5] < 10 ? 1 : 0), x[5] / b[0][5] * 100, '#b5622a', x[7])).join('')) + `<p>${M.md(X('metabolismo.relaves_marx'))}</p>` + comoR('relaves');
      return M.mirada() === 2 ? par('doce') + par('brumadinho') + g : g + par('doce') + par('brumadinho'); },
    bosques() { const y = Math.round(est.anioB), l = Object.keys(sB).map(k => [k, bosque(k, y)]).sort((p, q) => q[1] - p[1]).slice(0, 12), sa = Object.entries(AM.bosque.saldo).sort((p, q) => p[1] - q[1]), t = [...sa.slice(0, 6), ...sa.slice(-6)], mx = Math.max(...t.map(x => Math.abs(x[1]))), [a0, a1] = AM.bosque.saldo_anios, n = ['agricultura', 'mineria', 'urbanizacion'];
      return `<h3>${esc(X('metabolismo.panel_bosque', { anio: y }))}</h3><p class="muted">${esc(X('metabolismo.panel_bosque_texto'))}</p>` + lista(() => l.map(([k, v]) => barra(nom(k), fmt(v, 1), v / l[0][1] * 100, '#c98a4c')).join('')) + `<h3>${esc(X('metabolismo.panel_causas'))}</h3>` + lista(() => AM.bosque.causas.map((v, i) => barra(X('metabolismo.causa_' + n[i]), fmt(v, 1), v / AM.bosque.causas[0] * 100, '#a5703c')).join('')) +
        `<h3>${esc(X('metabolismo.panel_bosque_saldo', { a: a0, b: a1 }))}</h3><p class="muted">${esc(X('metabolismo.panel_bosque_saldo_texto'))}</p>` + lista(() => t.map(([k, v]) => barra(nom(k), M.sg(v, 1), Math.abs(v) / mx * 100, v < 0 ? '#b9683a' : '#7ea9dc')).join('')) + comoR('bosque'); },
    agua() { const CU = Object.entries(AM.agua.cuencas).filter(([k, v]) => P[k] && (v[2] >= 5e5 && v[0] >= 20 || k === 'CHL' || k === 'ESP')).sort((p, q) => q[1][0] - p[1][0]).slice(0, 16), W = AM.agua.paises, l = Object.entries(W).sort((p, q) => q[1] - p[1]), c = ['PAK', 'IND', 'ZAF', 'MEX', 'ESP', 'CHN', 'USA', 'CHL', 'BRA'].filter(k => W[k] != null && W[k] <= 100).sort((p, q) => W[q] - W[p]);
      return `<h3>${esc(X('metabolismo.panel_agua', { anio: AM.agua.anio }))}</h3><p class="muted">${esc(X('metabolismo.panel_agua_texto', cifrasG))}</p>` + lista(() => l.filter(x => x[1] > 100).map(([k, v]) => barra(nom(k), PCT(v), Math.log(v / 50) / Math.log(l[0][1] / 50) * 100, '#d9542e')).join('')) + `<p class="fuente">${esc(X('metabolismo.panel_agua_escala'))}</p><h3>${esc(X('metabolismo.panel_agua_otros'))}</h3>` + lista(() => c.map(k => barra(nom(k), PCT(W[k]), W[k], '#b8a273')).join('')) +
        `<h3>${esc(X('metabolismo.panel_cuencas'))}</h3><p class="muted">${esc(X('metabolismo.panel_cuencas_texto'))}</p>` + lista(() => CU.map(([k, v]) => barra(nom(k), PCT(v[0]), v[0], '#d9542e')).join('')) + comoR('agua'); }
  };
  return { get K() { return K; }, OL, TINTA, ponerOlas, olaDe, olaColor, olaEn, parteOla, aniosOla, d, estr, mesI, FIN, ponerMes, cuadro, pedir, haces, SEC, acum, anA, emi, ponerAnioA, relojes, bosque, criticos, cifrasG, kmLodo: d => 663.2 * frente(d), muertosR: y => sumaM(hastaR(y)), casosR: y => hastaR(y).length, muertosEn: y => sumaM(RV.filter(x => Math.floor(x[0]) === y)), bosqueM: y => bosque(null, y), IA, RO, AM, RU, PCT, BLOQUE, dens: k => RO.dens[k] };
}
