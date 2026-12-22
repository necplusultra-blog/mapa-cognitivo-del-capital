// Globo nuevo del Mapa cognitivo del capital (prueba, dic. 2026)
// Todo lo que se dibuja sale de datos/: ver LEEME.md. Tres principios:
//  1. cada marca es una cantidad (un punto = 100.000 obreros; una partícula = 50 millones de horas);
//  2. todo se coloca por latitud y longitud y pasa por la misma función sitio(), de modo que luces, flujos y
//     marcas siguen a la esfera cuando ésta se deforma;
//  3. los textos están en ESCENAS, separados del dibujo.
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';

const $ = id => document.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (x, d = 0) => x == null ? 's. d.' : x.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- carga, con avance real
const PESOS = { 'datos/globo.json': 957, 'datos/luces.bin': 118, 'datos/c_plustrabajo.bin': 389, 'datos/c_billonarios.bin': 389, 'datos/ids.json': 2 };
let bajado = 0; const totalKB = Object.values(PESOS).reduce((a, b) => a + b) + 900;
const avance = kb => { bajado += kb; $('carga').style.setProperty('--p', Math.min(100, bajado / totalKB * 100) + '%'); };
async function bajar(u) {
  const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
  const l = r.body.getReader(), t = []; let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; t.push(value); n += value.length; avance(value.length / 1024); }
  const b = new Uint8Array(n); let i = 0; for (const x of t) { b.set(x, i); i += x.length; }
  return b.buffer;
}
const json = async u => JSON.parse(new TextDecoder().decode(await bajar(u)));
const imagen = u => new Promise((s, n) => { const i = new Image(); i.onload = () => { avance(300); s(i); }; i.onerror = n; i.src = u; });

async function iniciar() {
  const [D, IDS, luces, cPlus, cBill, iPaises, iLineas, iRelieve] = await Promise.all([
    json('datos/globo.json'), json('datos/ids.json'), bajar('datos/luces.bin'), bajar('datos/c_plustrabajo.bin'), bajar('datos/c_billonarios.bin'),
    imagen('datos/paises.png'), imagen('datos/lineas.png'), imagen('datos/relieve.jpg')]);
  const P = D.paises, nom = k => (P[k] || {}).n || k;
  const est = { escena: 0, anio: 2025, pais: null, bajo: 0, forma: 0 };

  // ---------- escena de three.js
  const lienzo = $('lienzo');
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  R.setClearColor(0x080b10); const movil = innerWidth < 860;
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 50);
  const C = new OrbitControls(cam, lienzo);
  Object.assign(C, { enableDamping: true, dampingFactor: .06, enablePan: false, minDistance: 1.6, maxDistance: 9, rotateSpeed: .5, autoRotateSpeed: .28, autoRotate: !quieto });

  // ---------- texturas
  const tex = (img, o = {}) => { const t = new THREE.Texture(img); Object.assign(t, { wrapS: THREE.RepeatWrapping, anisotropy: 8, colorSpace: THREE.NoColorSpace, needsUpdate: true }, o); return t; };
  const tPais = tex(iPaises, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const tLin = tex(iLineas), tRel = tex(iRelieve);
  const CW = 360, CH = 180;
  const carto = b => {   // posiciones deformadas, en media precisión (filtrado lineal garantizado en WebGL2)
    const e = new Int16Array(b), h = new Uint16Array(CW * CH * 4), f = new Float32Array(CW * CH * 3);
    for (let i = 0; i < CW * CH; i++) { for (let j = 0; j < 3; j++) { f[i * 3 + j] = e[i * 3 + j] / 32767; h[i * 4 + j] = THREE.DataUtils.toHalfFloat(f[i * 3 + j]); } }
    const t = new THREE.DataTexture(h, CW, CH, THREE.RGBAFormat, THREE.HalfFloatType);
    Object.assign(t, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }); t.f = f; return t;
  };
  const CARTO = [null, carto(cPlus), carto(cBill)];
  const lut = () => { const t = new THREE.DataTexture(new Uint8Array(256 * 4), 256, 1); t.needsUpdate = true; return t; };
  const LA = lut(), LB = lut();                                       // color por país: de A a B, para fundir
  const LN = new THREE.DataTexture(new Float32Array(256 * 4), 256, 1, THREE.RGBAFormat, THREE.FloatType);

  const U = {
    uC1: { value: CARTO[1] }, uC2: { value: CARTO[2] }, uK: { value: new THREE.Vector2() }, uT: { value: 0 }, uPx: { value: 1 },
    uPais: { value: tPais }, uLin: { value: tLin }, uRel: { value: tRel }, uA: { value: LA }, uB: { value: LB }, uF: { value: 1 },
    uSel: { value: 0 }, uSob: { value: 0 }, uN: { value: LN }, uTinte: { value: 1 }
  };
  // sitio(): de (lon, lat) en grados a la posición en la esfera, deformada según uK (x: plustrabajo, y: billonarios)
  const SITIO = `
    uniform sampler2D uC1,uC2; uniform vec2 uK;
    vec3 sitio(vec2 g){ vec2 r=radians(g); vec3 b=vec3(cos(r.y)*sin(r.x),sin(r.y),cos(r.y)*cos(r.x));
      if(uK.x+uK.y<.0005) return b;
      vec2 u=vec2((g.x+180.)/360.,(g.y+90.)/180.);
      vec3 c=b*(1.-uK.x-uK.y)+texture(uC1,u).xyz*uK.x+texture(uC2,u).xyz*uK.y; return normalize(c); }
    vec3 arco(vec3 a,vec3 b,float t){ float w=acos(clamp(dot(a,b),-.9999,.9999)); vec3 p=(sin((1.-t)*w)*a+sin(t*w)*b)/sin(w);
      return p*(1.004+(.03+.16*w)*4.*t*(1.-t)); }`;
  const mat = (o, vs, fs, u = {}) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, u), vertexShader: SITIO + vs, fragmentShader: fs, ...o });

  // ---------- la Tierra
  const nx = movil ? 360 : 640, ny = nx / 2, ll = new Float32Array((nx + 1) * (ny + 1) * 3), ind = new Uint32Array(nx * ny * 6);
  for (let j = 0, q = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { ll[q++] = -180 + 360 * i / nx; ll[q++] = -90 + 180 * j / ny; ll[q++] = 0; }
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ind.set([a, a + 1, b, b, a + 1, b + 1], q); q += 6; }
  const gT = new THREE.BufferGeometry(); gT.setAttribute('position', new THREE.BufferAttribute(ll, 3)); gT.setIndex(new THREE.BufferAttribute(ind, 1));
  const tierra = new THREE.Mesh(gT, mat({}, `
    varying vec2 g; varying vec3 n,v;
    void main(){ g=position.xy; vec3 p=sitio(g); n=normalMatrix*p; vec4 m=modelViewMatrix*vec4(p,1.); v=m.xyz; gl_Position=projectionMatrix*m; }`, `
    uniform sampler2D uPais,uLin,uRel,uA,uB; uniform float uF,uSel,uSob,uTinte; uniform vec2 uK; varying vec2 g; varying vec3 n,v;
    void main(){
      vec2 u=vec2((g.x+180.)/360.,(g.y+90.)/180.); vec3 N=normalize(n),V=normalize(-v);
      float id=floor(texture2D(uPais,u).r*255.+.5); vec4 l=texture2D(uLin,u); vec2 c=vec2((id+.5)/256.,.5);
      vec4 col=mix(texture2D(uA,c),texture2D(uB,c),uF);
      vec2 d=vec2(1./1400.,1./700.);
      float hx=texture2D(uRel,u+vec2(d.x,0.)).r-texture2D(uRel,u-vec2(d.x,0.)).r, hy=texture2D(uRel,u+vec2(0.,d.y)).r-texture2D(uRel,u-vec2(0.,d.y)).r;
      // relieve: luz desde el noroeste, como en la cartografía impresa
      float som=clamp(1.+(hx-hy)*2.4*(1.-.85*clamp(uK.x+uK.y,0.,1.)),.68,1.42);
      vec3 L=normalize(vec3(-.55,.62,.72)); float luz=.34+.8*max(0.,dot(N,L)); float bor=pow(1.-max(0.,dot(N,V)),2.6);
      vec2 gr=abs(fract(g/15.-.5)-.5)*15./fwidth(g); float ret=1.-clamp(min(gr.x,gr.y),0.,1.);
      vec3 mar=mix(vec3(.030,.052,.082),vec3(.050,.092,.140),max(0.,dot(N,L)))+ret*.016;
      vec3 t=pow(col.rgb,vec3(1.05))*som*luz*uTinte; t/=1.+max(0.,max(t.r,max(t.g,t.b))-.86)*.9;
      if(uSel>.5) t*=abs(id-uSel)<.5?1.25:.55;
      if(uSob>.5&&abs(id-uSob)<.5) t=t*1.22+.03;
      t=mix(t,vec3(.030,.045,.065),l.r*.75);
      vec3 o=mix(mar,t,smoothstep(.35,.65,l.g));
      o+=vec3(.36,.50,.58)*l.b*.20*luz;
      o+=vec3(.25,.45,.62)*bor*.55*(.35+luz);
      gl_FragColor=vec4(o,1.);
    }`));
  tierra.frustumCulled = false; E.add(tierra);
  // atmósfera
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.13, 96, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec3 n,v;void main(){float f=max(0.,dot(normalize(n),normalize(v)));float a=pow(smoothstep(0.,.55,f),2.4);float s=.45+.55*max(0.,dot(normalize(n),normalize(vec3(-.6,.6,.3))));gl_FragColor=vec4(vec3(.24,.46,.66)*a*s*.62,1.);}' }));
  E.add(atm);
  // estrellas tenues, sólo para dar fondo
  { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z); p.set([20 * r * Math.cos(a), 20 * z, 20 * r * Math.sin(a)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); E.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x55606e, size: 1.3, sizeAttenuation: false }))); }

  // ---------- grupos de marcas: cada uno con su opacidad, para fundir entre escenas
  const capas = {};
  const capa = (k, obj, op) => { obj.frustumCulled = false; obj.renderOrder = 2; obj.visible = false; (capas[k] = capas[k] || { v: 0, m: 0, o: [] }).o.push([obj, op]); E.add(obj); return obj; };
  const suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  // luces: gana la más clara, sin sumarse (una ciudad grande no se quema: se ven sus puntos)
  const maximo = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const normal = { transparent: true, depthWrite: false };

  // 1. luces: 100.000 obreros productivos cada una
  { const s = new Int16Array(luces), n = s.length / 4, a = new Float32Array(n * 3), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a.set([s[i * 4 + 1] / 100, s[i * 4] / 100, 0], i * 3); b.set([s[i * 4 + 2], s[i * 4 + 3]], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 2));
    const op = { value: 0 };
    capa('luces', new THREE.Points(g, mat(maximo, `
      attribute vec2 q; uniform sampler2D uN; uniform float uPx,uSel; varying float a;
      void main(){ vec3 p=sitio(position.xy); vec4 m=modelViewMatrix*vec4(p*1.002,1.); float N=texture(uN,vec2((q.x+.5)/256.,.5)).r;
        a=clamp(N-q.y,0.,1.)*smoothstep(0.,.25,dot(normalize(normalMatrix*p),normalize(-m.xyz)));
        if(uSel>.5&&abs(q.x-uSel)>.5) a*=.35;
        gl_Position=projectionMatrix*m; gl_PointSize=a<=0.?0.:uPx*clamp(15./-m.z,2.4,11.); }`, `
      uniform float op; varying float a;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float n=smoothstep(.42,.12,d), h=pow(1.-d,2.5);
        gl_FragColor=vec4((mix(vec3(.98,.62,.28),vec3(1.,.90,.68),n)*max(n*.95,h*.55))*a*op,1.); }`, { op })), op); }

  // 2. flujos: un hilo tenue por par y partículas en número proporcional a la cantidad
  function flujos(k, lista, cant, colDe, colA) {
    const S = 48, n = lista.length, tot = lista.reduce((s, f) => s + Math.round(f.v / cant), 0) || 1;
    const la = new Float32Array(n * S * 2 * 3), lb = new Float32Array(n * S * 2 * 2), lt = new Float32Array(n * S * 2 * 4); let i = 0;
    const pa = new Float32Array(tot * 3), pb = new Float32Array(tot * 2), pt = new Float32Array(tot * 4); let j = 0;
    const mx = Math.max(...lista.map(f => f.v));
    for (const f of lista) {
      const g = f.g || 0, w = Math.sqrt(f.v / mx);
      for (let s = 0; s < S; s++) for (const e of [0, 1]) { la.set([f.a[1], f.a[0], 0], i * 3); lb.set([f.b[1], f.b[0]], i * 2); lt.set([(s + e) / S, w, g, 0], i * 4); i++; }
      const m = Math.round(f.v / cant); for (let s = 0; s < m; s++) { pa.set([f.a[1], f.a[0], 0], j * 3); pb.set([f.b[1], f.b[0]], j * 2); pt.set([(s + Math.random() * .8) / m, w, g, Math.random()], j * 4); j++; }
    }
    const geo = (a, b, t) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('b', new THREE.BufferAttribute(b, 2)); g.setAttribute('t', new THREE.BufferAttribute(t, 4)); return g; };
    const o1 = { value: 0 }, u = { cD: { value: colDe.map(c => new THREE.Color(c)) }, cA: { value: colA.map(c => new THREE.Color(c)) } };
    const col = `uniform vec3 cD[${colDe.length}],cA[${colDe.length}]; `;
    const viejo = capas[k]; if (viejo) { viejo.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); x.material.dispose(); }); viejo.o = []; }
    capa(k, new THREE.LineSegments(geo(la, lb, lt), mat(suma, col + `attribute vec2 b; attribute vec4 t; varying vec3 c; varying float w;
      void main(){ int i=int(t.z+.5); c=mix(cD[i],cA[i],smoothstep(.15,.85,t.x)); w=t.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(arco(sitio(position.xy),sitio(b),t.x),1.); }`,
      'uniform float op; varying vec3 c; varying float w; void main(){ gl_FragColor=vec4(c*(.05+.30*w)*op,1.); }', { ...u, op: o1 })), o1);
    capa(k, new THREE.Points(geo(pa, pb, pt), mat(suma, col + `attribute vec2 b; attribute vec4 t; uniform float uT,uPx; varying vec3 c; varying float a;
      void main(){ int i=int(t.z+.5); vec3 A=sitio(position.xy),B=sitio(b); float w=acos(clamp(dot(A,B),-1.,1.)); float x=fract(t.x+uT*.055/max(w,.35));
        c=mix(cD[i],cA[i],smoothstep(.15,.85,x)); a=smoothstep(0.,.05,x)*smoothstep(1.,.95,x);
        vec3 p=arco(A,B,x); vec3 r=normalize(cross(B-A,p)+1e-5); float s=t.w-.5; p+=(r*s+p*(fract(t.w*7.3)-.5))*.028*t.y*sin(3.1416*x);
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(13./-m.z,2.2,8.); }`,
      'uniform float op; varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*pow(1.-d,1.4)+vec3(.9)*smoothstep(.4,0.,d)*.35)*a*op,1.); }', { ...u, op: o1 })), o1);
    if (viejo) { capas[k].v = viejo.v; pintarCapa(k); }
    return tot;
  }
  const cen = k => P[k].c, hay = f => P[f[0]] && P[f[1]];
  const anioDe = (o, y) => { const k = Object.keys(o).map(Number); return Math.min(Math.max(y, Math.min(...k)), Math.max(...k)); };
  function flujosAnio(y) {
    const yi = anioDe(D.icio, y), ym = anioDe(D.mina, y);
    if (flujosAnio.i !== yi) { flujosAnio.i = yi; flujos('icio', D.icio[yi].filter(hay).map(f => ({ a: cen(f[0]), b: cen(f[1]), v: f[2] })), .05, ['#ff5a36'], ['#8fc4ff']); }
    if (flujosAnio.m !== ym) { flujosAnio.m = ym; const G = ['petroleo_gas', 'carbon', 'minerales_metalicos', 'otra_mineria', 'metales_basicos'], c = ['#e9b949', '#b3a7c9', '#e8793f', '#7fc4ad', '#a9c3d6'];
      flujos('mina', D.mina[ym].filter(hay).map(f => ({ a: cen(f[0]), b: cen(f[1]), v: f[3], g: G.indexOf(f[2]) })), .5, c, c); }
  }

  // 3. espigas de la guerra: altura = muertes en la celda (raíz cuadrada)
  function espigas(y) {
    const c = D.celdas[anioDe(D.celdas, y)] || [], n = c.length, a = new Float32Array(n * 18), b = new Float32Array(n * 18); let i = 0;
    for (const [la, lo, m] of c) { const h = .008 + Math.sqrt(m) * .0021, w = .0022 + Math.sqrt(m) * .00003;
      for (const [x, z] of [[-1, 0], [1, 0], [0, 1]]) { a.set([lo, la, 0], i * 3); b.set([x * w, z * h, z], i * 3); i++; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.slice(0, i * 3), 3)); g.setAttribute('e', new THREE.BufferAttribute(b.slice(0, i * 3), 3));
    const v = capas.guerra, op = { value: v ? v.v : 0 }; if (v) { v.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); }); v.o = []; }
    capa('guerra', new THREE.Mesh(g, mat({ ...suma, side: THREE.DoubleSide }, `attribute vec3 e; varying float z; void main(){ vec3 p=sitio(position.xy); vec4 m=modelViewMatrix*vec4(p,1.); vec3 u=normalize(normalMatrix*p); vec3 r=normalize(cross(u,m.xyz)+1e-6); m.xyz+=r*e.x+u*e.y; z=e.z; gl_Position=projectionMatrix*m; }`,
      'uniform float op; varying float z; void main(){ gl_FragColor=vec4(mix(vec3(1.,.16,.08),vec3(1.,.74,.5),z)*(.9-.25*z)*op,1.); }', { op })), op);
    if (v) pintarCapa('guerra');
  }
  // 4. anillos: epicentros de revuelta
  function anillos(k, lista) {
    const n = lista.length, a = new Float32Array(n * 3), b = new Float32Array(n * 4);
    lista.forEach((r, i) => { a.set([r.p[1], r.p[0], 0], i * 3); b.set([r.s, r.c, r.d, r.viva], i * 4); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 4));
    const v = capas[k], op = { value: v ? v.v : 0 }; if (v) { v.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); }); v.o = []; }
    capa(k, new THREE.Points(g, mat({ ...normal, depthTest: false }, `attribute vec4 q; uniform float uPx; varying vec4 k; varying float a; void main(){ k=q; vec3 p=sitio(position.xy); vec4 m=modelViewMatrix*vec4(p*1.006,1.); a=smoothstep(.04,.2,dot(normalize(normalMatrix*p),normalize(-m.xyz))); gl_Position=projectionMatrix*m; gl_PointSize=uPx*q.x*clamp(4.2/-m.z,.7,1.8)*2.; }`,
      `uniform float op,uT; varying vec4 k; varying float a; void main(){ float d=length(gl_PointCoord-.5)*4.; vec3 c=k.y>.5?vec3(1.,.36,.20):vec3(.80,.78,.72);
        float w=fwidth(d); float o=smoothstep(1.+w,1.,d)*(k.y>.5?.34:.10)+smoothstep(.10+w,.10,abs(d-.93))*(k.y>.5?1.:.5);
        if(k.z>.5) o+=smoothstep(.06+w,.06,abs(d-1.28)); if(k.w>.5){ float f=fract(uT*.45+k.x); o+=smoothstep(.09,0.,abs(d-1.-f))*(1.-f)*.9; }
        gl_FragColor=vec4(c,min(1.,o)*a*op); }`, { op })), op);
    if (v) pintarCapa(k);
  }
  const revueltas = y => anillos('clase', D.epis.filter(e => e[2] <= Math.max(y, 2018) && (y >= 2026 || e[4] >= Math.max(y, 2018) || e[7])).sort((a, b) => a[7] - b[7]).map(e => ({ p: [e[0], e[1]], s: 5 + Math.min(17, Math.sqrt((e[5] || 2e4) / 1e5) * 3.2), c: e[7], d: e[8], viva: e[2] === y && e[7] ? 1 : 0 })));
  function pintarCapa(k) { const c = capas[k]; for (const [o, op] of c.o) { op.value = c.v; o.visible = c.v > .004; } }

  // ---------- color de los países
  const NEUTRO = [44, 56, 68], SIN = [30, 37, 46];
  const mezcla = (cs, t) => { t = Math.max(0, Math.min(1, t)) * (cs.length - 1); const i = Math.min(cs.length - 2, Math.floor(t)), f = t - i; return cs[i].map((x, j) => x + (cs[i + 1][j] - x) * f); };
  const hex = c => c.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const R_E = hex(['#2a5168', '#4e8792', '#9ac5bb', '#f0ead2']), R_M = hex(['#33404c', '#6d5a3c', '#b98a3e', '#f2cf7c']), R_T = hex(['#c9482c', '#7c4a43', '#39434f', '#46678f', '#7fb2ec']), R_X = hex(['#2c3844', '#33404c']);
  const iy = () => est.anio - 2000;
  const COLOR = {
    base: k => mezcla(R_X, .8), e: k => P[k].e[iy()] == null ? null : mezcla(R_E, (P[k].e[iy()] - .8) / 3.2),
    renta: k => P[k].r == null ? null : mezcla(R_M, Math.sqrt(P[k].r / 35)),
    neto: k => { const n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)]; return n ? mezcla(R_T, .5 + Math.sign(n[0]) * Math.pow(Math.min(1, Math.abs(n[0]) / 70), .45) / 2) : null; }
  };
  let fundido = 1;
  function colorear(modo, suave = true) {
    const a = LA.image.data, b = LB.image.data;
    if (suave) { for (let i = 0; i < a.length; i++) a[i] = a[i] + (b[i] - a[i]) * Math.min(1, fundido); fundido = 0; LA.needsUpdate = true; }
    IDS.forEach((k, j) => { const c = P[k] ? COLOR[modo](k) || SIN : modo === 'base' ? NEUTRO.map(x => x * .8) : SIN; b.set([...c.map(Math.round), 255], (j + 1) * 4); });
    LB.needsUpdate = true; if (!suave) { a.set(b); LA.needsUpdate = true; fundido = 1; }
  }
  function ponerLuces() { const f = LN.image.data; for (const k in P) f[P[k].i * 4] = Math.max(.5, P[k].o[iy()] * 10); LN.needsUpdate = true; }

  // ---------- escenas (textos)
  const suma25 = (k, y = iy()) => D.mundo[k][y];
  const rampa = (cs, a, m, b) => `<span class="rampa" style="background:linear-gradient(90deg,${cs.map(c => `rgb(${c.map(Math.round)})`)})"></span><span class="ext"><span>${a}</span><span>${m}</span><span>${b}</span></span>`;
  const pto = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  const mayor = (y, k) => Object.entries(P).map(([i, p]) => [i, p[k][y]]).sort((a, b) => b[1] - a[1]);
  const PAISES_R = ['CHN', 'IND', 'USA', 'BRA', 'IDN', 'DEU', 'MEX', 'NGA', 'RUS'];
  const ESCENAS = [
    { id: 'proletariado', n: 'Proletariado', titulo: 'El proletariado productivo del mundo', capas: ['luces'], color: 'base', ver: [22, 92], rot: PAISES_R,
      cifra: () => [fmt(suma25('obreros')) + ' M', 'de obreros productivos en ' + est.anio],
      glosa: () => { const m = mayor(iy(), 'o'); return `Casi la mitad vive en dos países: ${nom(m[0][0])} (${fmt(m[0][1])} millones) y ${nom(m[1][0])} (${fmt(m[1][1])}). Del valor nuevo que crean se reproducen también las demás clases.`; },
      clave: () => pto('#ffd48f', 'Un punto de luz: 100.000 obreros productivos') + '<span>Repartidos según la población de las ciudades y del campo, no según el lugar de trabajo</span>' },
    { id: 'plustrabajo', n: 'Plustrabajo', titulo: () => est.forma === 2 ? 'La Tierra según sus billonarios' : 'La Tierra según el plustrabajo', capas: [], color: 'e', tinte: 1.02, ver: [22, 82], rot: PAISES_R, formas: true,
      cifra: () => est.forma === 2 ? ['3.428', 'billonarios en el mundo, 2026 (Forbes)'] : [fmt(suma25('plus')) + ' mil M', 'de horas de plustrabajo en ' + est.anio],
      glosa: () => ['Con su territorio a la vista, el mapa esconde de dónde sale el plustrabajo. Pulse «Plustrabajo»: cada país pasa a ocupar la superficie de las horas que rinde al capital.',
        'Cada país ocupa la superficie de su plustrabajo en 2025. India y China cubren casi la mitad de la superficie de las economías medidas; Canadá, Australia y Rusia se encogen.',
        'Cada país ocupa la superficie de los billonarios que viven en él (2026). EE.UU. crece; África, sin apenas billonarios, casi desaparece.'][est.forma],
      clave: () => '<span>Color: tasa de plusvalor, en horas</span>' + rampa(R_E, '0,8', '2,4', '4') },
    { id: 'transferencias', n: 'Transferencias', titulo: 'El trabajo que cambia de país', capas: ['icio'], color: 'neto', tinte: .85, ver: [28, 38], rot: ['IND', 'CHN', 'USA', 'DEU', 'VNM', 'GBR', 'FRA', 'MAR', 'IDN'],
      cifra: () => { const y = anioDe(D.icio, est.anio); return [fmt(D.icio_total[y]) + ' mil M', `de horas pasan de un país a otro por el comercio (${y})`]; },
      glosa: () => { const y = anioDe(D.icio, est.anio), f = D.icio[y].filter(hay)[0]; return `En el intercambio a igual valor, unos países entregan más horas de las que reciben. El mayor traspaso: de ${nom(f[0])} a ${nom(f[1])}, ${fmt(f[2], 1)} mil millones de horas.`; },
      clave: () => pto('#ff5a36', 'Una partícula: 50 millones de horas, del que cede…') + pto('#8fc4ff', '…al que recibe') + '<span>Se dibujan los mayores pares de cada año. Color del país: saldo (rojo cede, azul recibe)</span>' },
    { id: 'mina', n: 'Mina planetaria', titulo: 'La mina planetaria', capas: ['mina'], color: 'renta', tinte: .72, ver: [2, -52], rot: [], minerales: true,
      cifra: () => { const y = anioDe(D.mina, est.anio); return [fmt(Object.values(D.mina_total[y]).reduce((a, b) => a + b)) + ' mil M', `de dólares en minerales y metales cruzan fronteras (${y})`]; },
      glosa: () => 'La acumulación abarata su capital constante perforando el planeta. Los rótulos nombran al mayor productor de cada mineral clave y su parte de la producción mundial (2024).',
      clave: () => ['petróleo y gas,#e9b949', 'carbón,#b3a7c9', 'minerales metálicos,#e8793f', 'otra minería,#7fc4ad', 'metales básicos,#a9c3d6'].map(x => pto(...x.split(',').reverse())).join('') + '<span>Una partícula: 500 millones de dólares. Color del país: renta de los recursos (% del PIB)</span>' },
    { id: 'guerra', n: 'Guerra', titulo: 'El estado de guerra permanente', capas: ['guerra'], color: 'base', ver: [20, 38], rot: ['UKR', 'SDN', 'ETH', 'COD', 'MMR', 'MEX', 'SYR', 'AFG', 'NGA'],
      cifra: () => [fmt(D.muertes[est.anio]), 'muertes por violencia organizada en ' + est.anio],
      glosa: () => 'La guerra no interrumpe la reproducción del capital: es una de las formas en que se realiza. Reproduzca los años para ver cómo se desplaza sin detenerse.',
      clave: () => pto('#ff4a2c', 'Una espiga por celda de 0,5°; altura según la raíz cuadrada de las muertes (UCDP GED)') },
    { id: 'antagonismo', n: 'Lucha de clases', titulo: 'Donde el antagonismo estalla', capas: ['clase'], color: 'e', tinte: .5, ver: [14, 8], rot: [],
      cifra: () => [fmt(D.epis_res.clase), `episodios fuertes de contenido de clase, de ${fmt(D.epis_res.fuertes)} registrados (2018–2026)`],
      glosa: () => est.anio < 2018 ? 'El registro empieza en 2018. Avance el año para ver aparecer las revueltas y las huelgas generales.' : 'Huelgas generales y revueltas por los medios de vida: los puntos donde la reproducción de la relación de capital encuentra una resistencia abierta.',
      clave: () => pto('#ff5c33', 'Epicentro con contenido de clase; doble anillo, huelga general') + pto('#ccc7b8', 'Otros episodios fuertes en curso') + '<span>Tamaño según los participantes. Color: tasa de plusvalor</span>' + rampa(R_E, '0,8', '2,4', '4') }
  ];

  // ---------- rótulos sobre el globo
  const cajaR = $('rotulos'); let rot = [];
  function rotular(s) {
    cajaR.textContent = ''; rot = [];
    const pon = (k, h) => { const e = document.createElement('span'); e.innerHTML = h; cajaR.append(e); rot.push({ e, g: P[k].c, w: e.offsetWidth, h: e.offsetHeight }); };
    if (s.minerales) { const g = {}; D.clave.forEach(([n, [k, c]]) => { if (P[k]) (g[k] = g[k] || []).push(`${n[0]} ${fmt(c)} %`); });
      Object.entries(g).sort((a, b) => b[1].length - a[1].length).forEach(([k, m]) => pon(k, esc(nom(k)) + m.slice(0, 3).map(x => `<small>${esc(x)}</small>`).join('') + (m.length > 3 ? `<small>y ${m.length - 3} más</small>` : ''))); }
    else s.rot.forEach(k => P[k] && pon(k, esc(nom(k))));
  }
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  function sitioJS(la, lo, o) {
    const r = Math.PI / 180, b = [Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)], k = U.uK.value;
    if (k.x + k.y > .0005) { const i = Math.min(CH - 1, Math.max(0, Math.floor(la + 90))) * CW + (Math.floor(lo + 180) + CW) % CW, p = CARTO[1].f, q = CARTO[2].f;
      for (let j = 0; j < 3; j++) b[j] = b[j] * (1 - k.x - k.y) + p[i * 3 + j] * k.x + q[i * 3 + j] * k.y; }
    return o.set(...b).normalize();
  }
  function moverRotulos() {
    const W = innerWidth, H = innerHeight, puestos = [];
    for (const r of rot) {
      sitioJS(r.g[0], r.g[1], vA); vB.copy(cam.position).sub(vA); let ok = vA.dot(vB.normalize()) > .22;
      vA.multiplyScalar(1.01).project(cam); const x = (vA.x + 1) / 2 * W - r.w / 2, y = (1 - vA.y) / 2 * H - r.h / 2;
      const c = [x - 5, y - 2, x + r.w + 5, y + r.h + 2];
      if (ok && puestos.some(p => c[0] < p[2] && c[2] > p[0] && c[1] < p[3] && c[3] > p[1])) ok = false;
      if (ok) puestos.push(c); r.e.style.opacity = ok ? 1 : 0; r.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }

  // ---------- cámara
  let vuelo = null; const DIST = () => innerWidth < 860 ? 7.1 : Math.max(4.15, 3.55 + .9 * Math.max(0, 1.5 - innerWidth / innerHeight));
  const esf = (la, lo, d) => { const r = Math.PI / 180; return new THREE.Vector3(Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)).multiplyScalar(d); };
  const volar = (la, lo, d = DIST(), t = 1900) => { if (quieto) { cam.position.copy(esf(la, lo, d)); return; } vuelo = { a: cam.position.clone(), b: esf(la, lo, d), t0: performance.now(), t }; };
  function encuadre() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; U.uPx.value = R.getPixelRatio() * Math.min(1.25, h / 900 + .15);
    // en pantallas anchas el globo se corre a la derecha para dejar sitio al texto; en el teléfono, un poco hacia arriba
    if (w >= 860) cam.setViewOffset(w, h, -w * .125, h * .035, w, h); else cam.setViewOffset(w, h, 0, h * .06, w, h);
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', encuadre);

  // ---------- estado → página
  function textos() {
    const s = ESCENAS[est.escena], [a, b] = s.cifra();
    $('titulo').textContent = typeof s.titulo === 'function' ? s.titulo() : s.titulo; $('cifra').innerHTML = `${esc(a)}<small>${esc(b)}</small>`; $('glosa').textContent = s.glosa(); $('clave').innerHTML = s.clave(); $('anio').textContent = est.anio; $('regla').value = est.anio;
    $('formas').hidden = !s.formas; document.querySelectorAll('#formas button').forEach((x, i) => x.setAttribute('aria-pressed', i === est.forma));
  }
  function ponerAnio(y) {
    est.anio = y; ponerLuces(); flujosAnio(y); espigas(y); revueltas(y); colorear(ESCENAS[est.escena].color, false); textos(); if (est.pais) ficha(est.pais);
  }
  function escena(i, mover = true) {
    est.escena = i; est.forma = ESCENAS[i].formas ? est.forma : 0; const s = ESCENAS[i];
    for (const k in capas) capas[k].m = s.capas.includes(k) ? 1 : 0;
    document.querySelectorAll('#escenas button').forEach((b, j) => { b.setAttribute('aria-current', j === i); if (j === i && innerWidth < 860) b.parentNode.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' }); });
    colorear(s.color); textos(); rotular(s); if (mover) volar(...s.ver);
    if (location.hash.slice(1) !== s.id) try { history.replaceState(null, '', '#' + s.id); } catch (e) { /* sin historial */ }
  }
  function forma(i) { est.forma = i; textos(); if (i === 2) volar(24, -40); if (i === 1) volar(22, 82); }

  $('escenas').innerHTML = ESCENAS.map((s, i) => `<button type="button" id="e-${s.id}">${s.n}</button>`).join('');
  ESCENAS.forEach((s, i) => { $('e-' + s.id).onclick = () => escena(i); });
  $('formas').innerHTML = ['Territorio', 'Plustrabajo', 'Billonarios'].map((n, i) => `<button type="button" id="f-${i}">${n}</button>`).join('');
  [0, 1, 2].forEach(i => { $('f-' + i).onclick = () => forma(i); });
  let reloj = null; const parar = () => { clearInterval(reloj); reloj = null; $('tocar').textContent = 'Reproducir'; };
  $('tocar').onclick = () => { if (reloj) return parar(); if (est.anio >= 2025) ponerAnio(2000); $('tocar').textContent = 'Pausar'; reloj = setInterval(() => { ponerAnio(est.anio + 1); if (est.anio >= 2025) parar(); }, 750); };
  $('regla').oninput = e => { parar(); ponerAnio(+e.target.value); };

  // ---------- país bajo el cursor (también con la esfera deformada)
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingEnabled = false; cx.drawImage(iPaises, 0, 0, 2048, 1024);
  const pix = cx.getImageData(0, 0, 2048, 1024).data, ray = new THREE.Raycaster(), esfera = new THREE.Sphere(new THREE.Vector3(), 1), m2 = new THREE.Vector2();
  function paisEn(x, y) {
    ray.setFromCamera(m2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); if (!ray.ray.intersectSphere(esfera, vA)) return 0;
    let la = Math.asin(vA.y) * 180 / Math.PI, lo = Math.atan2(vA.x, vA.z) * 180 / Math.PI; const k = U.uK.value;
    if (k.x + k.y > .5) { const f = (k.x > k.y ? CARTO[1] : CARTO[2]).f; let mj = -2, mi = 0; for (let i = 0; i < f.length; i += 3) { const d = f[i] * vA.x + f[i + 1] * vA.y + f[i + 2] * vA.z; if (d > mj) { mj = d; mi = i / 3; } } la = Math.floor(mi / CW) - 89.5; lo = mi % CW - 179.5; }
    return pix[(Math.min(1023, Math.floor((90 - la) / 180 * 1024)) * 2048 + Math.floor((lo + 180) / 360 * 2048) % 2048) * 4];
  }
  function ficha(k) {
    est.pais = k; $('ficha').hidden = !k; document.body.classList.toggle('ficha', !!k); U.uSel.value = k ? P[k].i : 0; if (!k) return;
    const p = P[k], y = iy(), n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)], mx = Math.max(...p.pl), X = p.pl.map((v, i) => `${i / 25 * 230},${50 - v / mx * 46}`);
    const f = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    $('ficha').innerHTML = `<button id="cerrar" type="button" aria-label="Cerrar la ficha">×</button><h2>${esc(p.n)}</h2><dl>` + f('Obreros productivos', fmt(p.o[y], p.o[y] < 10 ? 1 : 0) + ' M') + f('Plustrabajo', fmt(p.pl[y], p.pl[y] < 10 ? 1 : 0) + ' mil M h') +
      f('Tasa de plusvalor', fmt(p.e[y], 2)) + f('Parte del plustrabajo mundial', fmt(p.pl[y] / D.mundo.plus[y] * 100, 1) + ' %') + (n ? f(n[0] < 0 ? 'Cede en el comercio' : 'Recibe en el comercio', fmt(Math.abs(n[0]), 1) + ' mil M h') : '') +
      `</dl><svg viewBox="0 0 230 52" preserveAspectRatio="none" aria-hidden="true"><polyline points="${X.join(' ')}" fill="none" stroke="#e9cf9b" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line x1="${y / 25 * 230}" x2="${y / 25 * 230}" y1="0" y2="52" stroke="#a9a598" vector-effect="non-scaling-stroke"/></svg><small>Plustrabajo, 2000–2025</small>`;
    $('cerrar').onclick = () => ficha(null);
  }
  let ab = null, ult = 0;
  lienzo.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; C.autoRotate = false; vuelo = null; });
  lienzo.addEventListener('pointerup', e => { if (ab && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 6) { const k = IDS[paisEn(e.clientX, e.clientY) - 1]; ficha(P[k] && k !== est.pais ? k : null); } ab = null; });
  lienzo.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || ab || performance.now() - ult < 40) return; ult = performance.now(); const i = paisEn(e.clientX, e.clientY); U.uSob.value = P[IDS[i - 1]] ? i : 0; lienzo.style.cursor = U.uSob.value ? 'pointer' : ''; });
  addEventListener('keydown', e => { if (e.key === 'Escape') ficha(null); });
  addEventListener('hashchange', () => { const i = ESCENAS.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== est.escena) escena(i); });

  // ---------- bucle
  let t0 = performance.now(); const sua = x => x * x * x * (x * (6 * x - 15) + 10);
  let km = [0, 0];
  function cuadro(t, fijo) {
    const dt = fijo ? 1 : Math.min(.1, (t - t0) / 1000); t0 = t; if (!quieto) U.uT.value += fijo ? .016 : dt;
    for (const k in capas) { const c = capas[k]; if (c.v !== c.m) { c.v += Math.sign(c.m - c.v) * Math.min(Math.abs(c.m - c.v), dt * 1.4); pintarCapa(k); } }
    const ti = ESCENAS[est.escena].tinte || 1.15; U.uTinte.value += (ti - U.uTinte.value) * Math.min(1, dt * 3);
    if (fundido < 1) fundido = Math.min(1, fundido + dt * 1.3); U.uF.value = fundido;
    const m = ESCENAS[est.escena].formas ? est.forma : 0;
    km = km.map((x, i) => { const o = m === i + 1 ? 1 : 0; return x + Math.sign(o - x) * Math.min(Math.abs(o - x), quieto ? 1 : dt * .55); }); U.uK.value.set(sua(km[0]), sua(km[1])); if (U.uK.value.x + U.uK.value.y > 1) U.uK.value.divideScalar(U.uK.value.x + U.uK.value.y);
    if (vuelo) { const x = Math.min(1, fijo ? 1 : (t - vuelo.t0) / vuelo.t), s = sua(x), a = vuelo.a, b = vuelo.b, la = a.length(), lb = b.length(); vA.copy(a).normalize(); vB.copy(b).normalize(); const w = Math.max(1e-4, vA.angleTo(vB));
      cam.position.copy(vA.multiplyScalar(Math.sin((1 - s) * w)).add(vB.multiplyScalar(Math.sin(s * w))).divideScalar(Math.sin(w))).setLength(la + (lb - la) * s + .5 * Math.sin(Math.PI * s) * w / 3); if (x >= 1) vuelo = null; }
    C.update(); cam.updateMatrixWorld(); R.render(E, cam); moverRotulos();
  }
  encuadre(); const i0 = Math.max(0, ESCENAS.findIndex(s => '#' + s.id === location.hash));
  cam.position.copy(esf(ESCENAS[i0].ver[0], ESCENAS[i0].ver[1] + 40, DIST() + 1.2));
  flujosAnio(2025); espigas(2025); revueltas(2025); ponerLuces(); colorear('base', false);
  document.fonts.ready.then(() => rotular(ESCENAS[est.escena])); escena(i0);
  $('carga').classList.add('fin');
  window.GLOBO = { escena, forma, ponerAnio, ficha, cuadro: () => cuadro(performance.now(), true), volar, est, U, R };
  // si el equipo no alcanza unos 35 cuadros por segundo, se baja la resolución antes que la fluidez
  let nq = 0, tq = 0, ta = 0;
  if (!location.search.includes('quieto')) R.setAnimationLoop(t => {
    if (ta && t - ta < 250) { tq += t - ta; if (++nq === 50) { if (tq / nq > 28 && R.getPixelRatio() > .8) { R.setPixelRatio(Math.max(.75, R.getPixelRatio() * .72)); encuadre(); } nq = tq = 0; } } ta = t;
    cuadro(t);
  });
}
iniciar().catch(e => { console.error(e); $('carga').textContent = 'No se pudo cargar el globo: hace falta un navegador con WebGL 2.'; });
