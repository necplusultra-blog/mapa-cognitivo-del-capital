// Pestaña Globo del Mapa cognitivo del capital: la Tierra en three.js, con quince escenas, mapa a medida y recorrido.
// Tres principios:
//  1. cada marca es una cantidad (un punto = 100.000 obreros; una partícula = 50 millones de horas);
//  2. todo se coloca por latitud y longitud y pasa por la misma función sitio(), de modo que luces, flujos y
//     marcas siguen a la esfera cuando ésta se deforma;
//  3. todos los textos están en contenido/globo.yml y contenido/en/globo.yml (globo-textos.js), editables en Pages CMS.
// Datos: data/globo_escenas.json y data/globo_*.bin (sismografo/globo_escenas.py), más los JSON de cada capa.
// Texturas, cartogramas y fotografías: globo/ (herramientas/globo/). Paneles, colores, marcas y fichas: globo-contenido.js.
// ?quieto detiene el bucle, para hacer capturas (window.GLOBO.cuadro() dibuja un fotograma).
import * as THREE from 'three';
import { OrbitControls } from 'orbita';
import { crearContenido } from 'globo-contenido';

const $ = id => document.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANG = document.body.dataset.lang || 'es', BASE = document.body.dataset.base || '', TX = window.GLOBO_TEXTOS;
const DAT = BASE + 'data/globo_', FIG = BASE + 'globo/';
const fmt = (x, d = 0) => x == null ? '—' : x.toLocaleString(LANG === 'es' ? 'es-CL' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- carga, con avance real
const KB = 2560;   // peso aproximado de lo que se descarga antes de empezar, sin comprimir
let bajado = 0; const totalKB = KB + 900;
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

$('carga').firstChild.data = TX.escenas.interfaz.carga;
async function iniciar() {
  const [D, IDS, luces, bHambre, bMujeres, bPobreza, bPlus, cPlus, cBill, iPaises, iLineas, iRelieve] = await Promise.all([
    json(DAT + 'escenas.json'), json(FIG + 'ids.json'), ...['luces', 'hambre', 'mujeres', 'pobreza', 'plustrabajo'].map(k => bajar(DAT + k + '.bin')), bajar(FIG + 'c_plustrabajo.bin'), bajar(FIG + 'c_billonarios.bin'),
    imagen(FIG + 'paises.png'), imagen(FIG + 'lineas.png'), imagen(FIG + 'relieve.jpg')]);
  const P = D.paises, nom = k => (P[k] || {})[LANG === 'es' ? 'n' : 'ne'] || k;
  // capa de contenido: paneles, 44 colores, marcas y fichas (globo-contenido.js)
  const motor = { actualizar: () => alCambiarDatos(), leyenda: () => pintarLeyenda(), seleccionar: (k, v) => elegir(k, v) };
  const C = crearContenido({ TX, LANG, BASE, d3: window.d3, motor }), S = C.S, T = C.T, X = (k, v) => T('escenas.' + k, v);
  const listo = C.cargar();
  const est = { escena: 0, anio: 2025, pais: null, bajo: 0, forma: 0, mes: 2018, libre: null, paso: null, cajon: '', corre: false, foto: null, guia: true, ped: false };

  // ---------- escena de three.js
  const lienzo = $('lienzo');
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  R.setClearColor(0x080b10); const movil = innerWidth < 860;
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 50);
  const O = new OrbitControls(cam, lienzo);
  Object.assign(O, { enableDamping: true, dampingFactor: .06, enablePan: false, minDistance: 1.6, maxDistance: 9, rotateSpeed: .5, autoRotateSpeed: .28, autoRotate: !quieto });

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
  const numeros = () => new THREE.DataTexture(new Float32Array(256 * 4), 256, 1, THREE.RGBAFormat, THREE.FloatType);
  const LN = numeros(), LH = numeros(), LM = numeros(), LV = numeros(), LP = numeros();               // cuántos puntos se encienden en cada país

  const U = {
    uC1: { value: CARTO[1] }, uC2: { value: CARTO[2] }, uK: { value: new THREE.Vector2() }, uT: { value: 0 }, uPx: { value: 1 },
    uPais: { value: tPais }, uLin: { value: tLin }, uRel: { value: tRel }, uA: { value: LA }, uB: { value: LB }, uF: { value: 1 },
    uSel: { value: 0 }, uSob: { value: 0 }, uN: { value: LN }, uTinte: { value: 1 }, uL: { value: 2018 }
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

  // 1. puntos: cada uno es una cantidad fija de personas; LUT dice cuántos se encienden en cada país
  function puntos(k, bin, LUT, borde, centro, tam, late) {
    const s = new Int16Array(bin), n = s.length / 4, a = new Float32Array(n * 3), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { a.set([s[i * 4 + 1] / 100, s[i * 4] / 100, 0], i * 3); b.set([s[i * 4 + 2], s[i * 4 + 3]], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 2));
    const op = { value: 0 };
    capa(k, new THREE.Points(g, mat(maximo, `
      attribute vec2 q; uniform sampler2D uQ; uniform float uPx,uSel,uT; varying float a;
      void main(){ vec3 p=sitio(position.xy); vec4 m=modelViewMatrix*vec4(p*1.002,1.); float N=texture(uQ,vec2((q.x+.5)/256.,.5)).r;
        a=clamp(N-q.y,0.,1.)*smoothstep(0.,.25,dot(normalize(normalMatrix*p),normalize(-m.xyz)));
        a*=1.-${late.toFixed(2)}*(.5+.5*sin(uT*1.6+fract(sin(q.y*12.9898+q.x*78.233)*43758.5)*6.283));
        if(uSel>.5&&abs(q.x-uSel)>.5) a*=.35;
        gl_Position=projectionMatrix*m; gl_PointSize=a<=0.?0.:uPx*clamp(${tam.toFixed(1)}/-m.z,2.4,14.); }`, `
      uniform float op; uniform vec3 cB,cC; varying float a;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float n=smoothstep(.42,.12,d), h=pow(1.-d,2.5);
        gl_FragColor=vec4((mix(cB,cC,n)*max(n*.95,h*.55))*a*op,1.); }`, { op, uQ: { value: LUT }, cB: { value: new THREE.Vector3(...borde) }, cC: { value: new THREE.Vector3(...centro) } })), op); }
  puntos('luces', luces, LN, [.98, .62, .28], [1, .90, .68], 15, .12);
  puntos('plus', bPlus, LP, [.42, .72, .70], [.90, 1, .92], 14, .12);
  puntos('hambre', bHambre, LH, [.95, .20, .14], [1, .52, .40], 14, .35);
  puntos('pobreza', bPobreza, LV, [.30, .62, .86], [.80, .94, 1], 13, .25);
  puntos('mujeres', bMujeres, LM, [.86, .26, .62], [1, .74, .90], 44, .4);

  // 2. flujos: un hilo tenue por par y partículas en número proporcional a la cantidad
  function flujos(k, lista, cant, colDe, colA) {
    const S = 48, n = lista.length, tot = lista.reduce((s, f) => s + Math.round(f.v / cant), 0) || 1;
    const la = new Float32Array(n * S * 2 * 3), lb = new Float32Array(n * S * 2 * 2), lt = new Float32Array(n * S * 2 * 4); let i = 0;
    const pa = new Float32Array(tot * 3), pb = new Float32Array(tot * 2), pt = new Float32Array(tot * 4), ln = new Float32Array(n * S * 2 * 2), pn = new Float32Array(tot * 2); let j = 0;
    const mx = Math.max(...lista.map(f => f.v));
    for (const f of lista) {
      const g = f.g || 0, w = Math.sqrt(f.v / mx);
      for (let s = 0; s < S; s++) for (const e of [0, 1]) { la.set([f.a[1], f.a[0], 0], i * 3); lb.set([f.b[1], f.b[0]], i * 2); lt.set([(s + e) / S, w, g, 0], i * 4); ln.set(f.n || [0, 0], i * 2); i++; }
      const m = Math.round(f.v / cant); for (let s = 0; s < m; s++) { pa.set([f.a[1], f.a[0], 0], j * 3); pb.set([f.b[1], f.b[0]], j * 2); pt.set([(s + Math.random() * .8) / m, w, g, Math.random()], j * 4); pn.set(f.n || [0, 0], j * 2); j++; }
    }
    const geo = (a, b, t, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('b', new THREE.BufferAttribute(b, 2)); g.setAttribute('t', new THREE.BufferAttribute(t, 4)); g.setAttribute('par', new THREE.BufferAttribute(n, 2)); return g; };
    const o1 = { value: 0 }, u = { cD: { value: colDe.map(c => new THREE.Color(c)) }, cA: { value: colA.map(c => new THREE.Color(c)) } };
    const col = `uniform vec3 cD[${colDe.length}],cA[${colDe.length}]; `;
    const viejo = capas[k]; if (viejo) { viejo.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); x.material.dispose(); }); viejo.o = []; }
    capa(k, new THREE.LineSegments(geo(la, lb, lt, ln), mat(suma, col + `attribute vec2 b,par; attribute vec4 t; uniform float uSel; varying vec3 c; varying float w;
      void main(){ int i=int(t.z+.5); c=mix(cD[i],cA[i],smoothstep(.15,.85,t.x)); w=t.y; if(uSel>.5&&abs(par.x-uSel)>.5&&abs(par.y-uSel)>.5){ c*=.10; } gl_Position=projectionMatrix*modelViewMatrix*vec4(arco(sitio(position.xy),sitio(b),t.x),1.); }`,
      'uniform float op; varying vec3 c; varying float w; void main(){ gl_FragColor=vec4(c*(.05+.30*w)*op,1.); }', { ...u, op: o1 })), o1);
    capa(k, new THREE.Points(geo(pa, pb, pt, pn), mat(suma, col + `attribute vec2 b,par; attribute vec4 t; uniform float uT,uPx,uSel; varying vec3 c; varying float a;
      void main(){ int i=int(t.z+.5); vec3 A=sitio(position.xy),B=sitio(b); float w=acos(clamp(dot(A,B),-1.,1.)); float x=fract(t.x+uT*.055/max(w,.35));
        c=mix(cD[i],cA[i],smoothstep(.15,.85,x)); a=smoothstep(0.,.05,x)*smoothstep(1.,.95,x); if(uSel>.5&&abs(par.x-uSel)>.5&&abs(par.y-uSel)>.5) a*=.07;
        vec3 p=arco(A,B,x); vec3 r=normalize(cross(B-A,p)+1e-5); float s=t.w-.5; p+=(r*s+p*(fract(t.w*7.3)-.5))*.028*t.y*sin(3.1416*x);
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(13./-m.z,2.2,8.); }`,
      'uniform float op; varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*pow(1.-d,1.4)+vec3(.9)*smoothstep(.4,0.,d)*.35)*a*op,1.); }', { ...u, op: o1 })), o1);
    if (viejo) { capas[k].v = viejo.v; pintarCapa(k); }
    return tot;
  }
  const cen = k => P[k].c, par = (a, b) => ({ a: cen(a), b: cen(b), n: [P[a].i, P[b].i] }), hay = f => P[f[0]] && P[f[1]];
  const anioDe = (o, y) => { const k = Object.keys(o).map(Number); return Math.min(Math.max(y, Math.min(...k)), Math.max(...k)); };
  function flujosAnio(y) {
    const yi = anioDe(D.icio, y), ym = anioDe(D.mina, y);
    if (flujosAnio.i !== yi) { flujosAnio.i = yi; flujos('icio', D.icio[yi].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2] })), .05, ['#ff5a36'], ['#8fc4ff']); }
    if (flujosAnio.m !== ym) { flujosAnio.m = ym; const G = ['petroleo_gas', 'carbon', 'minerales_metalicos', 'otra_mineria', 'metales_basicos'], c = ['#e9b949', '#b3a7c9', '#e8793f', '#7fc4ad', '#a9c3d6'];
      flujos('mina', D.mina[ym].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[3], g: G.indexOf(f[2]) })), .5, c, c); }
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
  // flujos de un solo momento
  const G_IA = D.ia.filter(f => f[0] !== 'USA' && P[f[0]]).map(f => { const e = D.ia_emp.find(x => x[0] === f[1]); return { a: cen(f[0]), b: [e[1], e[2]], v: f[2], n: [P[f[0]].i, 0] }; });
  flujos('ia', G_IA, .01, ['#7fe0d2'], ['#d9c8ff']);
  { const v = { alto: 34, documentado: 18, bajo: 8 }; const r = (l, g) => l.map(x => ({ a: [x[0], x[1]], b: [x[2], x[3]], v: v[x[4]], g }));
    flujos('cocaina', r(D.r_cocaina, 0), 1, ['#e6f0ff'], ['#a9c8ff']); flujos('oro', r(D.r_oro, 0), 1, ['#f5b83d'], ['#ffe09a']); }
  flujos('muros', D.muros.filter(hay).map(w => ({ ...par(w[0], w[1]), v: 5 })), 1, ['#d9dce6'], ['#ffffff']);
  { const g = { USA: 0, RUS: 1, CHN: 2 }; flujos('bases', D.bases.filter(hay).map(b => ({ ...par(b[0], b[1]), v: 5, g: g[b[0]] ?? 3 })), 1, ['#ff6b45', '#b796ff', '#ffd257', '#8fb9e8'], ['#ff6b45', '#b796ff', '#ffd257', '#8fb9e8']); }
  { const g = { patriotas: 0, ecr: 0, esn: 0, foro_madrid: 1, cpac: 2, escudo: 3 }; flujos('redes', D.redes.filter(r => P[r[1]] && P[r[2]] && r[1] !== r[2]).map(r => ({ ...par(r[1], r[2]), v: 5, g: g[r[0]] })), 1, ['#8fb9e8', '#f0b23c', '#ff6b45', '#c79bff'], ['#8fb9e8', '#f0b23c', '#ff6b45', '#c79bff']); }
  function armas(y) { const k = anioDe(D.armas, y); if (armas.y === k) return; armas.y = k; const g = { USA: 0, RUS: 1, CHN: 2 }, c = ['#ff6b45', '#b796ff', '#ffd257', '#8fb9e8']; flujos('armas', D.armas[k].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2], g: g[f[0]] ?? 3 })), 10, c, c); }
  function granero(y) { const k = anioDe(D.granero, y); if (granero.y === k) return; granero.y = k; flujos('granero', D.granero[k].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2] })), 2, ['#f3c64f'], ['#fff0b8']); }

  // 4. epicentros: ondas que recorren la superficie mientras el episodio dura y una brasa cuando termina.
  //    El reloj es uL (año con decimales); el nacimiento y la extinción de cada episodio salen de los datos.
  const EPIS = D.epis, F = D.fotos, FIN = 2026 + 10 / 12, tamE = e => .05 + Math.min(.15, Math.sqrt((e[4] || 1e4) / 1e5) * .011);
  { const n = EPIS.length, q = new THREE.PlaneGeometry(2, 2, 10, 10), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    EPIS.forEach((e, i) => { a.set([e[1], e[0], tamE(e) * (e[6] ? 1 : .6), (i * .618) % 1], i * 4); b.set([e[2], Math.max(e[3] || e[2], e[2] + .1), e[6], e[7]], i * 4); });
    g.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(b, 4)); const op = { value: 0 };
    capa('clase', new THREE.Mesh(g, mat({ ...suma, side: THREE.DoubleSide }, `attribute vec4 s,q; uniform float uL; varying vec2 u; varying vec4 k; varying float viva,edad;
      void main(){ vec3 P=sitio(s.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e); u=position.xy; k=vec4(q.z,q.w,s.w,s.z); edad=uL-q.x; viva=step(0.,edad)*(1.-smoothstep(q.y,q.y+.15,uL));
        vec3 p=normalize(P+(e*u.x+n*u.y)*s.z)*1.0035; if(edad<0.) p=vec3(0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
      uniform float op,uT; varying vec2 u; varying vec4 k; varying float viva,edad;
      void main(){ float d=length(u); if(d>1.) discard; float w=fwidth(d); bool cl=k.x>.5;
        vec3 c=!cl?vec3(.62,.66,.68):k.x>1.5?vec3(1.,.66,.18):vec3(1.,.30,.16); float o=0.;
        float z=.0042/k.w;                                             // brasa: del mismo tamaño para todos
        o+=smoothstep(z+w,z,d)*(cl?.75:.35)+exp(-d*d/(z*z*9.))*(cl?.35:.05);
        if(viva>.01){ float A=0.; for(int i=0;i<3;i++){ float f=fract(uT*.20+k.z+float(i)/3.); float g=mix(.035,.012,f); A+=smoothstep(g+w,g*.3,abs(d-f))*pow(1.-f,1.3); if(k.y>.5) A+=smoothstep(g+w,g*.3,abs(d-f*.88))*pow(1.-f,1.3)*.7; }
          float lat=.5+.5*sin(uT*3.2+k.z*6.283);
          o+=viva*(cl?1.:.28)*(A+exp(-d*d/(.010+.006*lat))*(.75+.35*lat)+(1.-d)*(1.-d)*.10); }
        float r=edad/.22; if(r<1.) o+=(cl?1.3:.4)*(1.-r)*(smoothstep(.10,0.,abs(d-r))+exp(-d*d*40.));   // estallido
        gl_FragColor=vec4(mix(c,vec3(1.,.93,.80),smoothstep(.9,1.8,o)*.8)*min(o,1.6)*op,1.); }`, { op })), op);
    // la multitud: 50.000 participantes por partícula en el punto máximo; confluye en el epicentro y se eleva
    const m = []; EPIS.forEach((e, i) => { if (!e[6]) return; const c = Math.max(6, Math.round((e[4] || 0) / 5e4)), R0 = tamE(e) * 1.05 + (c > 900 ? .10 : 0); for (let j = 0; j < c; j++) m.push([e[1], e[0], 0, e[2], Math.max(e[3] || e[2], e[2] + .1), R0, e[6], Math.random() * 6.283, Math.random(), .5 + Math.random() * .5]); });
    const h = new THREE.BufferGeometry(), at = (nm, i, k) => { const f = new Float32Array(m.length * k); m.forEach((x, j) => f.set(x.slice(i, i + k), j * k)); h.setAttribute(nm, new THREE.BufferAttribute(f, k)); }; at('position', 0, 3); at('q', 3, 4); at('z', 7, 3);
    capa('clase', new THREE.Points(h, mat(suma, `attribute vec4 q; attribute vec3 z; uniform float uL,uT,uPx; varying vec3 c; varying float a;
      void main(){ float viva=step(q.x,uL)*(1.-smoothstep(q.y,q.y+.15,uL)); vec3 P=sitio(position.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e);
        float x=fract(z.y+uT*.085*(.6+z.z)), r=q.z*z.z*pow(1.-x,1.5)+.0015, t=z.x+x*2.6; float al=.002+q.z*.55*z.z*pow(x,7.);
        vec3 p=normalize(P+(e*cos(t)+n*sin(t))*r)*(1.+al); vec4 m=modelViewMatrix*vec4(p,1.); a=viva*smoothstep(0.,.18,x)*(1.-smoothstep(.93,1.,x)); c=q.w>1.5?vec3(1.,.74,.30):vec3(1.,.46,.28);
        gl_Position=projectionMatrix*m; gl_PointSize=a<=.003?0.:uPx*clamp(9./-m.z,1.8,7.); }`,
      'uniform float op; varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*pow(1.-d,1.3)+vec3(.5)*smoothstep(.4,0.,d))*a*op*.85,1.); }', { op })), op);
  }
  // 5. marcas: anillos, cuadrados, triángulos y rombos apoyados en la superficie; los datos salen de contenido.js
  const tono = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
  const EJE = { genocidio: '#ff5a5a', mina: '#e0a030', cadena: '#5bc0d9', guerra: '#ff8a3d', bases: '#b796ff' }, POS = { encabeza: '#ff5a43', gobierno: '#f09040', apoyo: '#f0cc55' };
  const FORMA = { anillo: 0, cuadrado: 1, triangulo: 2, rombo: 3, punteado: 4, disco: 5 };
  const ESTILO = { crimen: ['#ff4d5e', 'anillo', 1], industria: ['#c9ced6', 'cuadrado'], mina: ['#e08a4a', 'cuadrado'], granero: ['#c4cc5c', 'anillo'], hambruna: ['#ffb0ac', 'anillo', 1], billonarios: ['#f2d98a', 'disco'], monopolio: ['#9fc0ee', 'cuadrado'],
    suicidio: ['#9cc8f0', 'anillo'], feminicidio: ['#ff9ccc', 'anillo'], foco: ['#ffd6ba', 'rombo'], china: ['#ff7a55', 'punteado'], territorio: ['#fff', 'rombo', 1], reaccion: ['#fff', 'triangulo'] };
  const tocables = {};
  function marcas(k, lista) {
    const n = lista.length, q = new THREE.PlaneGeometry(2, 2, 6, 6), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    lista.forEach((d, i) => { const e = ESTILO[d.tipo], h = d.tipo === 'territorio' ? EJE[d.t.ejes[0]] : d.tipo === 'reaccion' ? POS[d.q.posicion] : e[0], px = d.px || (d.tipo === 'reaccion' ? 17 : 15), z = tono(h);
      a.set([d.lng, d.lat, Math.max(.010, px * .00165), (i * .618) % 1], i * 4); b.set([z.r, z.g, z.b, FORMA[e[1]] + (e[2] ? 10 : 0)], i * 4); d.r = Math.max(.010, px * .00165); });
    g.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(b, 4));
    const v = capas[k], op = { value: v ? v.v : 0 }; if (v) { v.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); x.material.dispose(); }); v.o = []; }
    capa(k, new THREE.Mesh(g, mat({ ...normal, side: THREE.DoubleSide }, `attribute vec4 s,q; varying vec2 u; varying vec4 k; varying float f;
      void main(){ vec3 P=sitio(s.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e); u=position.xy*(q.w>9.5?2.2:1.25); k=q; f=s.w; vec3 p=normalize(P+(e*u.x+n*u.y)*s.z)*1.0045; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
      uniform float op,uT; varying vec2 u; varying vec4 k; varying float f;
      void main(){ float t=mod(k.w,10.),d=length(u); if(t>.5&&t<1.5) d=max(abs(u.x),abs(u.y))*1.12; else if(t>1.5&&t<2.5) d=max(abs(u.x)*.9+u.y*.55,-u.y)*1.25; else if(t>2.5&&t<3.5) d=(abs(u.x)+abs(u.y));
        float w=fwidth(d)*1.1,b=max(.10,w*1.6); float borde=smoothstep(b+w,b,abs(d-.9)), dentro=smoothstep(.9+w,.9,d);
        if(t>3.5&&t<4.5) borde*=step(.45,fract(atan(u.y,u.x)*2.2282));
        float o=borde*.95+dentro*(t>4.5?.42:.16);
        if(k.w>9.5){ float x=fract(uT*.42+f); o+=smoothstep(.10,.0,abs(d-.9-x*1.2))*(1.-x)*(1.-x)*.9; }
        if(o<.01) discard; gl_FragColor=vec4(k.rgb,min(1.,o)*op); }`, { op })), op);
    tocables[k] = lista; if (v) pintarCapa(k);
  }
  const GRUPOS = { m_criminal: 'criminal', m_industria: 'industria', m_minas: 'minas', m_nucleos: 'nucleos', m_hambruna: 'hambruna', m_riqueza: 'riqueza', m_salud: 'salud', m_mujeres: 'mujeres', m_territorios: 'territorios', m_posicion: 'posicion', m_focos: 'focos' };
  let hayC = false;
  function marcasActivas() { if (!hayC) return; const v = capasDe(actual()); for (const k in GRUPOS) if (v.includes(k)) { const l = C.MARCAS[GRUPOS[k]](); if (l.length) { marcas(k, l); if (capas[k]) capas[k].m = 1; } else if (capas[k]) capas[k].m = 0; } }
  function pintarCapa(k) { const c = capas[k]; for (const [o, op] of c.o) { op.value = c.v; o.visible = c.v > .004; } }

  // ---------- color de los países
  const NEUTRO = [44, 56, 68], SIN = [30, 37, 46];
  const mezcla = (cs, t) => { t = Math.max(0, Math.min(1, t)) * (cs.length - 1); const i = Math.min(cs.length - 2, Math.floor(t)), f = t - i; return cs[i].map((x, j) => x + (cs[i + 1][j] - x) * f); };
  const hex = c => c.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const R_E = hex(['#2a5168', '#4e8792', '#9ac5bb', '#f0ead2']), R_M = hex(['#33404c', '#6d5a3c', '#b98a3e', '#f2cf7c']), R_T = hex(['#c9482c', '#7c4a43', '#39434f', '#46678f', '#7fb2ec']), R_V = hex(['#26323c', '#2f4658', '#3f6480', '#5f8cab']), R_H = hex(['#26323c', '#4a3a3a', '#7d3a34', '#b8483a']), R_C = hex(['#33343f', '#5a3f63', '#93528c', '#dc96c4']), R_S = hex(['#26323c', '#3a4f6e', '#6d6fae', '#c3b3ee']), R_X = hex(['#2c3844', '#33404c']);
  const iy = () => est.anio - 2000;
  const COLOR = {
    S: k => { const p = hayC && C.D.paises[k]; if (S.color === 'ninguno') return COLOR.base(k); if (!p) return null; const x = C.val(p, S.color, S.anio); if (x == null) return null; const e = C.ESC[S.color], c = window.d3.rgb(e.f(e.log ? Math.max(x, e.d[0]) : x)); return [c.r, c.g, c.b]; },
    base: k => mezcla(R_X, .8), e: k => P[k].e[iy()] == null ? null : mezcla(R_E, (P[k].e[iy()] - .8) / 3.2),
    renta: k => P[k].r == null ? null : mezcla(R_M, Math.sqrt(P[k].r / 35)),
    pobreza: k => { const v = D.pob[k]; return v ? mezcla(R_V, v[1][Math.max(0, Math.min(24, est.anio - 2000))] / 100) : null; },
    hambre: k => { const h = (D.hambre[k] || [])[1], v = h && h[Math.max(0, Math.min(19, est.anio - 2005))]; return v == null ? null : mezcla(R_H, Math.sqrt(v / 45)); },
    cuidados: k => (D.muj[k] || [])[0] == null ? null : mezcla(R_C, (D.muj[k][0] - 2) / 4), renta_ext: k => { const v = (D.imp[k] || [])[0]; return v == null ? null : mezcla(R_T, .5 + Math.sign(v) * Math.pow(Math.min(1, Math.abs(v) / 10), .6) / 2); },
    suicidio: k => { const v = D.sui[k] && D.sui[k][Math.max(0, Math.min(21, est.anio - 2000))]; return v == null ? null : mezcla(R_S, Math.sqrt(v / 30)); },
    posicion: k => ({ encabeza: [214, 74, 46], gobierno: [226, 138, 62], apoyo: [226, 138, 62], escudo: [133, 98, 178], oposicion: [88, 108, 130], extraparlamentario: [70, 84, 100] })[D.posic[k]] || SIN,
    crimen: k => { const n = D.crim.filter(c => c.includes(k)).length; return mezcla(R_M, n ? .3 + n / 6 : 0); },
    neto: k => { const n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)]; return n ? mezcla(R_T, .5 + Math.sign(n[0]) * Math.pow(Math.min(1, Math.abs(n[0]) / 70), .45) / 2) : null; }
  };
  let fundido = 1;
  function colorear(modo, suave = true) {
    const a = LA.image.data, b = LB.image.data;
    if (suave) { for (let i = 0; i < a.length; i++) a[i] = a[i] + (b[i] - a[i]) * Math.min(1, fundido); fundido = 0; LA.needsUpdate = true; }
    IDS.forEach((k, j) => { const c = P[k] ? COLOR[modo](k) || SIN : modo === 'base' ? NEUTRO.map(x => x * .8) : SIN; b.set([...c.map(Math.round), 255], (j + 1) * 4); });
    LB.needsUpdate = true; if (!suave) { a.set(b); LA.needsUpdate = true; fundido = 1; }
  }
  function ponerLuces() { const f = LN.image.data; for (const k in P) f[P[k].i * 4] = Math.max(.5, P[k].o[iy()] * 10); LN.needsUpdate = true;
    const h = LH.image.data, a = Math.max(0, Math.min(19, est.anio - 2005)); for (const k in D.hambre) if (P[k]) h[P[k].i * 4] = (D.hambre[k][0][a] || 0) * 10; LH.needsUpdate = true;
    const w = LV.image.data, z = Math.max(0, Math.min(24, est.anio - 2000)); for (const k in D.pob) if (P[k]) w[P[k].i * 4] = D.pob[k][0][z] * 5; LV.needsUpdate = true;
    IDS.forEach((k, j) => { LM.image.data[(j + 1) * 4] = 1e4; }); LM.needsUpdate = true;
    const q = LP.image.data, neto = S.columnas === 'plus_neto'; for (const k in P) q[P[k].i * 4] = ((neto ? P[k].pn : P[k].pl)[iy()] || 0) * 10; LP.needsUpdate = true; }

  // ---------- escenas: qué capas y colores usa cada una; los textos están en textos/escenas.yml
  const MES = C.T && TX.escenas.interfaz.meses;
  const mesTxt = (m, corto) => { const a = Math.floor(m + .02), i = Math.max(0, Math.min(11, Math.floor((m - a) * 12 + .02))); return X('interfaz.' + (corto ? 'mes_corto' : 'mes_largo'), { m: corto ? MES[i].slice(0, 3) : MES[i], a }); };
  const enMundo = (k, y = iy()) => D.mundo[k][y];
  const rampa = (cs, a, m, b) => `<span class="rampa" style="background:linear-gradient(90deg,${cs.map(c => `rgb(${c.map(Math.round)})`)})"></span><span class="ext"><span>${a}</span><span>${m}</span><span>${b}</span></span>`;
  const pto = (c, t) => `<span><i style="background:${c}"></i>${esc(t)}</span>`, nota = t => `<span>${esc(t)}</span>`, dec = x => LANG === 'es' ? x : x.replace(',', '.'), pct = x => x + (LANG === 'es' ? ' %' : '%');
  const claves = (id, cols, cola = '') => cols.map((c, i) => pto(c, X(`${id}.clave_${i + 1}`))).join('') + nota(X(id + '.nota')) + cola;
  const mayor = (y, k) => Object.entries(P).map(([i, p]) => [i, p[k][y]]).sort((a, b) => b[1] - a[1]);
  const PAISES_R = ['CHN', 'IND', 'USA', 'BRA', 'IDN', 'DEU', 'MEX', 'NGA', 'RUS'], POT = ['#ff6b45', '#b796ff', '#ffd257', '#8fb9e8'], RE_E = () => rampa(R_E, dec('0,8'), dec('2,4'), '4');
  const ESCENAS = [
    { id: 'proletariado', s: { columnas: 'obreros' }, color: 'base', ver: [22, 92], rot: PAISES_R, valor: () => ({ n: fmt(enMundo('obreros')) }), cifra: () => ({ anio: est.anio }),
      glosa: () => { const m = mayor(iy(), 'o'); return { a: nom(m[0][0]), na: fmt(m[0][1]), b: nom(m[1][0]), nb: fmt(m[1][1]) }; }, clave: () => claves('proletariado', ['#ffd48f']), serie: () => D.mundo.obreros },
    { id: 'plustrabajo', s: () => est.forma === 2 ? { color: 'e', panel: ['riqueza'] } : { color: 'e' }, color: 'e', tinte: 1.02, ver: [22, 82], rot: PAISES_R, formas: true, serie: () => D.mundo.plus,
      titulo: () => est.forma === 2 ? X('plustrabajo.titulo_2') : X('plustrabajo.titulo'), valor: () => est.forma === 2 ? fmt(D.billonarios[0]) : { n: fmt(enMundo('plus')) }, cifra: () => est.forma === 2 ? X('plustrabajo.cifra_2', { anio: D.billonarios[1] }) : { anio: est.anio },
      glosa: () => X('plustrabajo.glosa_' + est.forma), clave: () => claves('plustrabajo', [], RE_E()) },
    { id: 'transferencias', s: { flujos: ['icio'], color: 'icio' }, color: 'neto', tinte: .85, ver: [28, 38], rot: ['IND', 'CHN', 'USA', 'DEU', 'VNM', 'GBR', 'FRA', 'MAR', 'IDN'], valor: () => ({ n: fmt(D.icio_total[anioDe(D.icio, est.anio)]) }), cifra: () => ({ anio: anioDe(D.icio, est.anio) }),
      glosa: () => { const f = D.icio[anioDe(D.icio, est.anio)].filter(hay)[0]; return { a: nom(f[0]), b: nom(f[1]), n: fmt(f[2], 1) }; }, clave: () => claves('transferencias', ['#ff5a36', '#8fc4ff']), serie: () => Object.values(D.icio_total) },
    { id: 'mina', s: { flujos: ['mineria'], color: 'renta' }, color: 'renta', tinte: .72, ver: [2, -52], rot: [], minerales: true, valor: () => ({ n: fmt(Object.values(D.mina_total[anioDe(D.mina, est.anio)]).reduce((a, b) => a + b)) }), cifra: () => ({ anio: anioDe(D.mina, est.anio) }),
      clave: () => claves('mina', ['#e9b949', '#b3a7c9', '#e8793f', '#7fc4ad', '#a9c3d6']) },
    { id: 'guerra', s: { guerra: true }, sin: ['m_industria'], color: 'base', ver: [20, 38], rot: ['UKR', 'SDN', 'ETH', 'COD', 'MMR', 'MEX', 'SYR', 'AFG', 'NGA'], valor: () => ({ n: fmt(D.muertes[est.anio]) }), cifra: () => ({ anio: est.anio }), clave: () => pto('#ff4a2c', X('guerra.clave_1')), serie: () => Object.values(D.muertes) },
    { id: 'armas', s: { flujos: ['armas'], guerra: true }, sin: ['guerra'], color: 'base', tinte: .85, ver: [32, 28], rot: ['USA', 'RUS', 'CHN', 'FRA', 'DEU', 'UKR', 'IND', 'SAU', 'KOR'], valor: () => ({ n: fmt(D.armas_eeuu[est.anio]) }), cifra: () => ({ anio: est.anio }),
      glosa: () => { const f = D.armas[est.anio].filter(hay)[0], y = anioDe(D.top100, est.anio); return { a: nom(f[0]), b: nom(f[1]), n: fmt(D.top100[y] / 1000), y }; }, clave: () => claves('armas', POT) + pto('#c9ced6', X('leyenda.industria')), serie: () => Object.values(D.armas_total) },
    { id: 'antagonismo', s: { antag: true, color: 'e' }, sin: ['m_focos'], color: 'e', tinte: .42, ver: [14, 8], rot: [], meses: true, valor: () => ({ n: fmt(EPIS.filter(e => e[6] && e[2] <= est.mes + .001).length) }), cifra: () => ({ mes: mesTxt(est.mes) }), clave: () => claves('antagonismo', ['#ff5c33', '#ffa82e', '#8d9598']) },
    { id: 'hambre', s: { flujos: ['granero'], hambre: true, color: 'subalimentacion', panel: ['hambre', 'granero'] }, sin: ['m_nucleos'], color: 'hambre', tinte: .75, ver: [10, 48], rot: ['IND', 'NGA', 'PAK', 'ETH', 'COD', 'CHN', 'BRA', 'USA', 'AFG'], desde: 2005, hasta: 2024,
      valor: () => ({ n: fmt(D.hambre_mundo[anioDe(D.hambre_mundo, est.anio)]) }), cifra: () => ({ anio: anioDe(D.hambre_mundo, est.anio) }), glosa: () => ({ kcal: fmt(D.granero_res.prod_veg_kcal_pc), ader: fmt(D.granero_res.ader) }), clave: () => claves('hambre', ['#ff6a52', '#f3c64f'], rampa(R_H, pct('0'), pct('11'), pct('45'))) },
    { id: 'pobreza', s: { vivienda: true, color: 'pobreza830' }, color: 'pobreza', tinte: .85, ver: [6, 40], rot: ['NGA', 'COD', 'IND', 'CHN', 'ETH', 'TZA', 'PAK', 'BRA', 'YEM'], hasta: 2024, valor: () => ({ n: fmt(D.pob_m[anioDe(D.pob_m, est.anio)][0]) }), cifra: () => ({ anio: anioDe(D.pob_m, est.anio) }),
      glosa: () => { const v = D.pob_m[anioDe(D.pob_m, est.anio)]; return { n: fmt(v[1] / 1000, 1), p: fmt(v[2]), h: fmt(D.sinhogar / 1e6, 1) }; }, clave: () => claves('pobreza', ['#a9dcf7'], rampa(R_V, pct('0'), pct('50'), pct('100'))), serie: () => Object.values(D.pob_m).map(x => x[0]) },
    { id: 'ia', s: { flujos: ['ia'] }, color: 'base', tinte: .8, ver: [26, -92, 1.18], rot: ['CHN', 'DEU', 'GBR', 'JPN', 'IND', 'FRA', 'BRA', 'CAN', 'USA'], fijo: true, valor: () => ({ n: fmt(D.ia_emp.reduce((a, e) => a + e[3], 0) / 1000) }), clave: () => claves('ia', ['#b9d8e6']) },
    { id: 'criminal', s: { flujos: ['cocaina', 'oro'], criminal: true }, color: 'crimen', tinte: .78, ver: [8, -28], rot: ['COL', 'MEX', 'BRA', 'USA', 'SDN', 'ARE', 'CHE', 'IND', 'ESP'], fijo: true, valor: () => ({ a: fmt(D.crim_tot.total_criminal_bajo[1], 1), b: fmt(D.crim_tot.total_criminal_alto[1], 1) }), clave: () => claves('criminal', ['#e6f0ff', '#f5b83d']) },
    { id: 'imperialismo', s: { flujos: ['bases'], imperialismo: true, color: 'renta_primaria' }, color: 'renta_ext', tinte: .85, ver: [26, 52], rot: ['USA', 'RUS', 'CHN', 'GBR', 'TUR', 'FRA', 'IND', 'DEU', 'AUS'], fijo: true, valor: () => ({ n: fmt(D.imp_res.renta_primaria_mm_h, 1) }),
      glosa: () => ({ r: fmt(-D.imp_res.renta_primaria_neta_mmusd), d: fmt(D.imp_res.servicio_deuda_mmusd) }), clave: () => claves('imperialismo', POT, rampa(R_T, '−10', '0', '+10')) },
    { id: 'reaccion', s: { flujos: ['redes'], reaccion: true, color: 'reaccion_pos' }, sin: ['m_posicion'], color: 'posicion', tinte: .95, ver: [34, -28], rot: ['USA', 'ARG', 'CHL', 'ITA', 'HUN', 'ESP', 'BRA', 'SLV', 'IND'], fijo: true, valor: () => ({ n: fmt(D.reac_res.n_paises_red) }), cifra: () => ({ m: D.reac_res.encabeza.length }), clave: () => claves('reaccion', ['#8fb9e8', '#f0b23c', '#ff6b45', '#c79bff']) },
    { id: 'mujeres', s: { mujeres: true, color: 'cuidados_m' }, sin: ['m_mujeres'], color: 'cuidados', tinte: .95, ver: [16, -62], rot: ['MEX', 'USA', 'BRA', 'COL', 'ARG', 'ESP', 'IND', 'ZAF', 'TUR'], fijo: true, valor: () => ({ n: fmt(D.muj_res.cuidados_horas_dia_mm, 1) }), cifra: () => ({ p: fmt(D.muj_res.cuidados_parte_mujeres) }), clave: () => claves('mujeres', ['#f08fc8'], rampa(R_C, '2 h', '4 h', '6 h')) },
    { id: 'malestar', s: { salud: true, color: 'suicidio' }, sin: ['m_salud'], color: 'suicidio', tinte: 1, ver: [30, 100], rot: ['KOR', 'IND', 'CHN', 'JPN', 'RUS', 'MNG', 'IDN', 'KAZ', 'AUS'], hasta: 2021, valor: () => ({ n: fmt(D.sui_m[Math.min(21, iy())], 1) }), cifra: () => ({ anio: Math.min(2021, est.anio) }),
      glosa: () => ({ n: fmt(D.jorn_mill) }), clave: () => claves('malestar', [], rampa(R_S, '0', dec('7,5'), '30')), serie: () => D.sui_m }
  ];
  const actual = () => est.libre || ESCENAS[est.escena];
  // un texto de escena: la plantilla de escenas.yml con sus variables, o el texto ya compuesto
  // versión pedagógica: los textos de escenas.pedagogica, con las mismas cifras y variables de cada escena
  const ped = () => est.ped && !est.libre ? TX.escenas.pedagogica[actual().id] : null, md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const varsDe = (s, k) => { const v = s[k] && !(s.formas && est.forma === 2) ? s[k]() : {}; return typeof v === 'object' ? v : {}; }, pon = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
  const compone = (s, k) => { const v = s[k] ? s[k]() : {}; return typeof v === 'string' ? v : X(s.id + '.' + k, v); };

  // ---------- estado de las capas: el mismo de los paneles (S), que cada escena fija y el mapa a medida combina
  const FL = { icio: 'icio', mineria: 'mina', granero: 'granero', ia: 'ia', armas: 'armas', bases: 'bases', redes: 'redes', muros: 'muros', cocaina: 'cocaina', oro: 'oro' };
  const MARCA = { criminal: ['m_criminal'], guerra: ['guerra', 'm_industria'], antag: ['clase', 'm_focos'], hambre: ['hambre', 'm_hambruna'], vivienda: ['pobreza'], riqueza: ['m_riqueza'], salud: ['m_salud'], mujeres: ['mujeres', 'm_mujeres'], imperialismo: ['m_territorios'], reaccion: ['m_posicion'] };
  const PUNTOS = { obreros: 'luces', plus: 'plus', plus_neto: 'plus', ninguno: null };
  function capasDe(s) {
    const v = [PUNTOS[S.columnas], ...S.flujos.map(f => FL[f]), ...Object.keys(MARCA).filter(k => S[k]).flatMap(k => MARCA[k])];
    if (S.flujos.includes('mineria')) v.push('m_minas'); if (S.flujos.includes('granero')) v.push('m_nucleos');
    return v.filter(k => k && !(s.sin || []).includes(k));
  }
  function fijarS(o) { Object.keys(MARCA).forEach(k => { S[k] = false; }); Object.assign(S, { columnas: 'ninguno', color: 'ninguno', flujos: [], linea: null, panel: null }, o); S.flujos = S.flujos.slice(); S.anio = est.anio; S.sel = est.pais; }
  function pedirDatos() { if (!hayC) return; Object.keys(MARCA).forEach(k => { if (S[k] && C.DATOS[k]) C.DATOS[k](); }); const f = { granero: 'granero', bases: 'imperialismo', redes: 'reaccion', muros: 'reaccion' }; S.flujos.forEach(k => f[k] && C.DATOS[f[k]]()); if (S.color !== 'ninguno') C.val(C.D.paises.MEX, S.color, S.anio); }
  function aplicarCapas(suave = true) {
    const v = capasDe(actual()); for (const k in capas) capas[k].m = v.includes(k) ? 1 : 0;
    if (!actual().meses) U.uL.value = est.anio >= 2025 ? FIN : est.anio + .999;
    pedirDatos(); marcasActivas(); colorear(actual().color, suave);
  }
  // cuando llega un archivo de datos o cambia una línea del panel
  let pendiente = 0;
  function alCambiarDatos() { cancelAnimationFrame(pendiente); pendiente = requestAnimationFrame(() => { marcasActivas(); if (actual().color === 'S') colorear('S', false); rotular(actual()); if (est.cajon) pintarPanel(); }); }

  // ---------- leyenda del mapa a medida
  const COLL = { icio: '#8fc4ff', mineria: '#e8793f', granero: '#f3c64f', ia: '#b9d8e6', armas: '#ff6b45', bases: '#ff6b45', redes: '#f0b23c', muros: '#d9dce6', cocaina: '#e6f0ff', oro: '#f5b83d', criminal: '#ff4d5e', guerra: '#ff4a2c', antag: '#ff5c33', hambre: '#ff6a52', vivienda: '#a9dcf7', riqueza: '#f2d98a', salud: '#9cc8f0', mujeres: '#f08fc8', imperialismo: '#5bc0d9', reaccion: '#ff5a43' };
  const MAS = { mineria: ['minas', '#e08a4a'], granero: ['nucleos', '#c4cc5c'], guerra: ['industria', '#c9ced6'], antag: ['focos', '#ffd6ba'], hambre: ['hambruna', '#ffb0ac'], mujeres: ['mujeres2', '#ff9ccc'] };
  function leyendaS() {
    let h = S.columnas !== 'ninguno' ? pto(S.columnas === 'obreros' ? '#ffd48f' : '#a9e0d6', X('leyenda.' + S.columnas)) : '';
    [...S.flujos, ...Object.keys(MARCA).filter(k => S[k])].forEach(k => { h += pto(COLL[k], X('leyenda.' + k)); if (MAS[k]) h += pto(MAS[k][1], X('leyenda.' + MAS[k][0])); });
    if (S.color !== 'ninguno' && hayC) { const e = C.ESC[S.color]; h += nota(T('mandos.color_' + S.color));
      if (e.cat) h += e.cats.map((r, i) => pto(e.f(i), T(e.pref + r))).join('');
      else { const N = 8, cs = Array.from({ length: N + 1 }, (_, i) => { const c = window.d3.rgb(e.f(e.log ? e.d[0] * Math.pow(e.d[1] / e.d[0], i / N) : e.d[0] + (e.d[1] - e.d[0]) * i / N)); return [c.r, c.g, c.b]; }), m = e.log ? Math.sqrt(e.d[0] * e.d[1]) : (e.d[0] + e.d[1]) / 2, f = x => fmt(x, e.log ? (e.ldec || 0) : e.dec) + (e.suf ? (LANG === 'es' ? ' %' : '%') : '');
        h += rampa(cs, ...(e.divtick || [f(e.d[0]), f(m), f(e.d[1])])); } }
    return h;
  }
  function pintarLeyenda() { const e = $('leyenda'); if (e) e.innerHTML = '<div class="clave">' + (est.libre ? leyendaS() : actual().clave()) + '</div>'; }

  // ---------- rótulos sobre el globo
  const cajaR = $('rotulos'); let rot = [];
  function rotular(s) {
    cajaR.textContent = ''; rot = []; const v = capasDe(s);
    const pon = (k, h, g0, cl) => { const e = document.createElement('span'); e.innerHTML = h; if (cl) e.className = cl; e.style.opacity = 0; cajaR.append(e); rot.push({ e, g: g0 || P[k].c, w: e.offsetWidth, h: e.offsetHeight }); };
    if (s.minerales) { const g = {}; D.clave.forEach(([n, [k, c]]) => { if (P[k]) (g[k] = g[k] || []).push(`${n[LANG === 'es' ? 0 : 1]} ${pct(fmt(c))}`); });
      Object.entries(g).sort((a, b) => b[1].length - a[1].length).forEach(([k, m]) => pon(k, esc(nom(k)) + m.slice(0, 3).map(x => `<small>${esc(x)}</small>`).join('') + (m.length > 3 ? `<small>${X('interfaz.y_mas', { n: m.length - 3 })}</small>` : ''))); }
    if (hayC) ['m_territorios', 'm_hambruna', 'm_focos'].forEach(k => { if (v.includes(k)) (tocables[k] || []).forEach(d => { const t = d.tipo === 'territorio' ? d.t[LANG === 'es' ? 'nombre_es' : 'nombre_en'] : d.tipo === 'hambruna' ? 'IPC 5' : d.tipo === 'china' ? 'CDM' : ''; if (t) pon(null, esc(t), [d.lat - 3, d.lng], 'lugar'); }); });
    if (v.includes('ia')) D.ia_emp.forEach(e => pon(null, esc(e[0]), [e[1], e[2]], 'lugar'));
    if (!s.minerales) (s.rot || PAISES_R).forEach(k => P[k] && pon(k, esc(nom(k))));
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
  let vuelo = null; const DIST = () => innerWidth < 860 ? 7.1 : (est.cajon && innerWidth < 1800 ? 1.13 : 1) * Math.max(4.15, 3.55 + .9 * Math.max(0, 1.5 - innerWidth / innerHeight));
  const esf = (la, lo, d) => { const r = Math.PI / 180; return new THREE.Vector3(Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)).multiplyScalar(d); };
  const volar = (la, lo, d = DIST(), t = 1900) => { if (quieto) { cam.position.copy(esf(la, lo, d)); return; } vuelo = { a: cam.position.clone(), b: esf(la, lo, d), t0: performance.now(), t }; };
  function encuadre() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; U.uPx.value = R.getPixelRatio() * Math.min(1.25, h / 900 + .15);
    if (actual().meses) dibujarPulso(); else dibujarSerie(); correr1(1);
  }
  // en pantallas anchas el globo se corre para dejar sitio al texto y, si está abierto, al panel; en el teléfono, un poco hacia arriba
  let corr = .125;
  const corrMeta = () => { const w = innerWidth, l = Math.min(400, w * .31); return est.cajon ? (l + (w - 430 - l) / 2) / w - .5 : .125; };
  function correr1(x) { const w = innerWidth, h = innerHeight; corr += (corrMeta() - corr) * x; if (w >= 860) cam.setViewOffset(w, h, -w * corr, h * .035, w, h); else cam.setViewOffset(w, h, 0, h * .06, w, h); cam.updateProjectionMatrix(); }
  addEventListener('resize', encuadre);

  // ---------- estado → página
  function textos() {
    const s = actual(), p = ped(), f2 = s.formas && est.forma === 2;
    $('titulo').textContent = p ? (f2 ? p.titulo_2 : p.titulo) : s.titulo ? s.titulo() : X(s.id + '.titulo'); const v = compone(s, 'valor'); const cf = p && !f2 ? pon(p.cifra, varsDe(s, 'cifra')) : compone(s, 'cifra'); $('cifra').innerHTML = v || cf ? `${esc(v)}<small>${esc(cf)}</small>` : '';
    const g = compone(s, 'glosa'); if (p) $('glosa').innerHTML = s.formas && est.forma ? md(p['texto_' + est.forma]) : pon(p.texto, varsDe(s, 'glosa'));   // «texto» ya llega convertido de Markdown
     else if (s.html) $('glosa').innerHTML = g; else $('glosa').textContent = g;
    $('pista').hidden = $('mas').hidden = !p; if (p) { const gv = varsDe(s, 'glosa'), a = $('mas').dataset.id === s.id; $('pista').textContent = p.pista; if (!a) { $('mas').dataset.id = s.id; $('pensar').innerHTML = `<b>${esc(X('interfaz.pensar'))}</b>${md(p.pensar)}`; $('lejos').innerHTML = `<summary>${esc(X('interfaz.lejos'))}</summary><p>${md(pon(p.lejos, gv))}</p>`; $('lejos').open = false; $('lectura').scrollTop = 0; } } $('clave').innerHTML = s.clave();
    $('anio').textContent = s.meses ? mesTxt(est.mes, true) : est.anio; $('regla').value = s.meses ? est.mes : est.anio;
    $('formas').hidden = !s.formas; document.querySelectorAll('#formas button').forEach((x, i) => x.setAttribute('aria-pressed', i === est.forma));
  }
  function pista() {   // qué recorre el reloj en cada escena: años, meses o nada
    const s = actual(), r = $('regla'); $('tiempo').className = s.fijo ? 'fijo' : s.meses ? 'meses' : 'serie'; $('fijo').textContent = s.fijo ? X(s.id + '.fijo') : '';
    if (s.meses) { r.min = 2018; r.max = FIN; r.step = 1 / 12; } else { r.min = s.desde || 2000; r.max = s.hasta || 2025; r.step = 1; if (est.anio < r.min || est.anio > r.max) { est.vuelta = est.anio; ponerAnio(Math.max(+r.min, Math.min(+r.max, est.anio))); } }
    if (s.meses) dibujarPulso(); else if (!s.fijo) dibujarSerie();
  }
  // bajo la regla, la serie de la escena (o la del país elegido)
  function dibujarSerie() {
    const k = $('pulso'), w = k.clientWidth, h = k.clientHeight, z = Math.min(2, devicePixelRatio), s = actual(); if (!w) return; k.width = w * z; k.height = h * z; const x = k.getContext('2d'); x.scale(z, z);
    const v = (est.pais ? P[est.pais][S.columnas === 'obreros' ? 'o' : 'pl'] : s.serie ? s.serie() : D.mundo[S.columnas === 'plus' ? 'plus' : 'obreros']).filter(a => a != null), m = Math.max(...v), Y = i => 8 + i / (v.length - 1) * (w - 16);
    x.beginPath(); x.moveTo(Y(0), h / 2); v.forEach((a, i) => x.lineTo(Y(i), h / 2 - a / m * (h / 2 - 3))); x.lineTo(Y(v.length - 1), h / 2); const g = x.createLinearGradient(0, 0, 0, h / 2); g.addColorStop(0, 'rgba(233,207,155,.42)'); g.addColorStop(1, 'rgba(233,207,155,.04)'); x.fillStyle = g; x.fill();
  }
  function ponerAnio(y) {
    est.anio = S.anio = y; ponerLuces(); flujosAnio(y); granero(y); armas(y); espigas(y); aplicarCapas(false); textos(); if (est.pais) ficha(est.pais); if (est.cajon) pintarPanel();
  }
  let mesV = -1;
  $('regla').addEventListener('input', () => { est.vuelta = 0; });
  function ponerMes(m) {
    est.mes = Math.max(2018, Math.min(FIN, m)); U.uL.value = est.mes; const v = Math.floor(est.mes * 12 + .01); if (v === mesV) return; mesV = v;
    const y = Math.min(2025, Math.floor(est.mes + .02)); if (y !== est.anio) { est.anio = S.anio = y; colorear('e', false); if (est.cajon) pintarPanel(); } textos();
  }
  // tira del tiempo: cada raya es un episodio; altura según los participantes
  function dibujarPulso() {
    const k = $('pulso'), w = k.clientWidth, h = k.clientHeight, z = Math.min(2, devicePixelRatio); if (!w) return; k.width = w * z; k.height = h * z; const x = k.getContext('2d'); x.scale(z, z);
    const X = t => 8 + (t - 2018) / (FIN - 2018) * (w - 16), col = ['rgba(150,160,165,.30)', '#ff5c33', '#ffa82e'];
    [0, 1, 2].forEach(g => EPIS.forEach((e, i) => { if (e[6] !== g) return; const a = 3 + Math.min(1, Math.sqrt((e[4] || 1e4) / 5e6)) * (h / 2 - 6); x.fillStyle = col[g]; x.fillRect(X(e[2]) + (i % 3 - 1) * 1.6, h / 2 - a, 1.4, a * 2); }));
    x.fillStyle = '#ece7da'; F.forEach(f => { x.beginPath(); x.arc(X(f.ini), 3, 2, 0, 7); x.fill(); });
  }

  // ---------- fotografías: una tarjeta unida por un hilo a su epicentro
  const porClave = l => Object.fromEntries((l || []).map(x => [x.clave, x])), TF = porClave(TX.escenas.fotos), TE = porClave(TX.escenas.episodios);
  const txF = (f, k) => (TF[f.k] || {})[k] || '', pieDe = f => txF(f, 'pie'), nomE = e => (TE[e[12]] || {}).nombre || e[LANG === 'es' ? 8 : 11];
  F.forEach(f => { f.e = EPIS[f.ep]; f.img = new Image(); f.img.decoding = 'async'; const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.setAttribute('aria-label', X('interfaz.ver_foto') + pieDe(f)); b.onclick = () => { est.guia = true; parar(); abrir(f); }; $('pines').append(b); f.b = b; });
  const cargarFotos = () => F.forEach(f => { if (!f.img.src) { f.img.src = `${FIG}fotos/${f.k}.jpg`; f.b.style.backgroundImage = `url(${FIG}fotos/${f.k}.jpg)`; } });
  let desdeFoto = 0;
  function abrir(f) {
    est.foto = f; desdeFoto = performance.now(); document.body.classList.toggle('foto', !!f); $('foto').classList.toggle('ver', !!f); $('hilo').style.opacity = f ? 1 : 0; if (!f) { U.uSel.value = est.pais ? P[est.pais].i : 0; return; }
    if (est.pais) ficha(null); if (est.mes < f.ini) ponerMes(f.ini);
    const e = f.e; U.uSel.value = (P[e[9]] || { i: 0 }).i;
    $('foto').innerHTML = `<button id="cierra" type="button" aria-label="${X('interfaz.cerrar')}">×</button><div class="marco"><img src="${FIG}fotos/${f.k}.jpg" alt="${esc(pieDe(f))}" width="840" height="560"></div>
      <figcaption><b>${esc(nomE(e))}${nomE(e).includes(nom(e[9])) ? '' : '. ' + esc(nom(e[9]))}</b><span>${esc(pieDe(f))}. ${esc(txF(f, 'fecha'))}</span>${e[4] ? `<span>${esc(X('interfaz.' + (e[4] >= 1e6 ? 'gente_de' : 'gente_n'), { n: gente(e[4]) }))}</span>` : ''}
      <small>${X('interfaz.foto')}<a href="${f.url}" target="_blank" rel="noopener">${esc(f.autor)}, Wikimedia Commons</a>, ${f.lu ? `<a href="${f.lu}" target="_blank" rel="noopener">${esc(f.lic)}</a>` : esc(f.lic === 'dominio público' && document.body.dataset.lang === 'en' ? 'public domain' : f.lic)}${txF(f, 'nota') ? ' (' + esc(txF(f, 'nota')) + ')' : ''}</small></figcaption>`;
    $('cierra').onclick = () => { abrir(null); };
    if (est.guia) volar(e[0], e[1] + (innerWidth < 860 ? 0 : 9), DIST() * .8, 1700);
  }
  const gente = n => n < 1e6 ? fmt(n) : n < 1.05e6 ? X('interfaz.gente_millon') : X('interfaz.gente_millones', { n: fmt(n / 1e6, n % 1e6 && n < 1e7 ? 1 : 0) });
  // sigue al epicentro: pines, avisos de los episodios que nacen y el hilo de la tarjeta
  const avisos = Array.from({ length: 5 }, () => { const s = document.createElement('span'); s.className = 'aviso'; $('avisos').append(s); return s; });
  const pant = (la, lo) => { sitioJS(la, lo, vA); vB.copy(cam.position).sub(vA); const ok = vA.dot(vB.normalize()); vA.multiplyScalar(1.004).project(cam); return [(vA.x + 1) / 2 * innerWidth, (1 - vA.y) / 2 * innerHeight, ok]; };
  function seguir() {
    const en = !!actual().meses, W = innerWidth, H = innerHeight, oc = [], tel = W < 860; $('pines').hidden = $('avisos').hidden = !en; if (!en) return;
    let c = null;
    if (est.foto) { const [x, y, ok] = pant(est.foto.e[0], est.foto.e[1]), k = $('foto'), w = k.offsetWidth, h = k.offsetHeight; let X, Y;
      if (tel) { X = 16; Y = H - 112 - h; } else { X = Math.min(W - w - (est.cajon ? 454 : 24), x + 84); Y = Math.max(20, Math.min(H - h - 130, y - h * .62)); }
      k.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; c = [X, Y, X + w, Y + h];
      $('hilo').innerHTML = ok > .05 ? (tel ? `<path d="M${x},${y}V${Y}"/>` : `<path d="M${x},${y}L${X - 26},${Y + 40}H${X}"/>`) + `<circle cx="${x}" cy="${y}" r="4"/>` : ''; oc.push([x - 26, y - 26, x + 26, y + 26], c); }
    const choca = q => oc.some(p => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
    if (!tel) { const m = $('texto').getBoundingClientRect(); oc.push([m.left, m.top, m.right, m.bottom]); }
    for (const f of [...F].reverse()) { const [x, y, ok] = pant(f.e[0], f.e[1]), q = [x - 19, y - 58, x + 19, y - 20]; const v = f !== est.foto && est.mes >= f.ini - .001 && ok > .25 && q[1] > (tel ? 130 : 10) && y < H - 130 && !choca(q); if (v) oc.push(q); f.b.classList.toggle('ver', v); f.b.tabIndex = v ? 0 : -1; if (ok > 0) f.b.style.transform = `translate(${(x - 22).toFixed(1)}px,${(y - 61).toFixed(1)}px)`; }
    const nac = EPIS.filter(e => e[6] && e[8] && est.mes >= e[2] - .001 && est.mes - e[2] < .34 && !(est.foto && est.foto.e === e)).sort((a, b) => b[2] - a[2] || (b[4] || 0) - (a[4] || 0));
    let i = 0; for (const s of avisos) { let puesto = false; while (nac[i] && !puesto) { const e = nac[i++], [x, y, ok] = pant(e[0], e[1]); if (ok < .2) continue; const t = `${esc(nomE(e))}<small>${esc(nom(e[9]))}${e[4] ? ', ' + esc(gente(e[4])) : ''}</small>`; if (s.t !== t) { s.innerHTML = t; s.t = t; s.w = s.offsetWidth; } const q = [x + 12, y - 14, x + 16 + s.w, y + 26]; if (choca(q) || q[2] > W - 4 || (tel && (y < 130 || y > H - 330))) continue; oc.push(q); s.style.transform = `translate(${(x + 14).toFixed(1)}px,${(y - 12).toFixed(1)}px)`; puesto = true; } s.style.opacity = puesto ? 1 : 0; if (!puesto) s.t = ''; }
  }
  // recorrido: el tiempo avanza y se detiene en cada fotografía
  let ultMes = 2018;
  function andar(dt) {
    if (!est.corre) return;
    if (est.foto) { if (performance.now() - desdeFoto < 5600) return; const g = est.foto, sig = F.find(f => f.ini === g.ini && F.indexOf(f) > F.indexOf(g)); if (sig) return abrir(sig); abrir(null); }
    ultMes = est.mes; ponerMes(est.mes + dt * 1.7 / 12);
    const f = F.find(f => f.ini > ultMes + 1e-6 && f.ini <= est.mes + 1e-6); if (f && !(est.pausaFoto === f)) { ponerMes(f.ini); return abrir(f); }
    if (est.mes >= FIN) { parar(); volar(14, 8); }
  }
  function mostrar(mover, suave = true) {   // dibuja la escena, el mapa a medida o el paso del recorrido
    const s = actual(); document.body.classList.toggle('paso', est.paso != null); document.body.classList.toggle('ped', !!ped()); $('b-ped').setAttribute('aria-pressed', est.ped); guiar(); $('volver').hidden = !est.libre || est.paso != null;
    document.querySelectorAll('#escenas button').forEach((b, j) => { const si = j === est.escena && !est.libre; b.setAttribute('aria-current', si); if (si && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollTo({ left: b.offsetLeft - 40, behavior: quieto ? 'auto' : 'smooth' }); });
    ponerLuces(); aplicarCapas(suave); pista(); textos(); rotular(s); if (est.cajon) { mandos(); pintarPanel(true); }
    if (s.meses) { cargarFotos(); mesV = -1; if (quieto) ponerMes(FIN); else { ponerMes(est.mes >= FIN ? 2018 : est.mes); correr(); } }
    if (mover && s.ver) volar(s.ver[0], s.ver[1], DIST() * (s.ver[2] || 1));
  }
  // Anterior y Siguiente: sirven al recorrido y a la versión pedagógica
  function guiar() {
    const p = ped(), i = est.escena, t = ESCENAS.length; $('guia').hidden = !p && est.paso == null; $('g-salir').hidden = !!p; $('g-ant').textContent = p ? X('interfaz.anterior') : T('recorrido.anterior');
    if (p) { $('g-paso').textContent = X('interfaz.pista_paso', { n: i + 1, t }); $('g-ant').disabled = !i; $('g-sig').textContent = X('interfaz.' + (i === t - 1 ? 'al_principio' : 'siguiente')); }
  }
  const nombres = () => ESCENAS.forEach(s => { $('e-' + s.id).textContent = est.ped ? TX.escenas.pedagogica[s.id].nombre : X(s.id + '.nombre'); });
  function pedagogica(si) { est.ped = si; nombres(); if (si && est.cajon) cajon(est.cajon); escena(est.escena); }
  function escena(i, mover = true) {
    if (reloj || est.corre) parar(); if (est.foto) abrir(null); if (actual().meses && !ESCENAS[i].meses) est.anio = 0; est.libre = null; est.paso = null; est.escena = i; est.forma = ESCENAS[i].formas ? est.forma : 0;
    const s = ESCENAS[i]; fijarS(typeof s.s === 'function' ? s.s() : s.s); if (!est.anio) ponerAnio(2025);
    if (est.vuelta) { const y = est.vuelta; est.vuelta = 0; ponerAnio(y); }
    mostrar(mover); const h = '#' + (est.ped ? 'ped/' : '') + s.id; if (location.hash !== h) try { history.replaceState(null, '', h); } catch (e) { /* sin historial */ }
  }
  function forma(i) { est.forma = i; const s = ESCENAS[est.escena]; fijarS(typeof s.s === 'function' ? s.s() : s.s); textos(); if (est.cajon) pintarPanel(true); if (i === 2) volar(24, -40); if (i === 1) volar(22, 82); }

  $('escenas').innerHTML = ESCENAS.map(s => `<button type="button" id="e-${s.id}">${esc(X(s.id + '.nombre'))}</button>`).join('');
  ESCENAS.forEach((s, i) => { $('e-' + s.id).onclick = () => escena(i); });
  $('formas').innerHTML = [0, 1, 2].map(i => `<button type="button" id="f-${i}">${esc(X('interfaz.forma_' + i))}</button>`).join('');
  [0, 1, 2].forEach(i => { $('f-' + i).onclick = () => forma(i); });

  // ---------- mapa a medida: cualquier combinación de flujos, marcas, puntos y colores
  function libre(o = {}) {
    if (reloj || est.corre) parar(); if (est.foto) abrir(null); if (actual().meses) { est.anio = S.anio = 2025; flujosAnio(2025); granero(2025); armas(2025); espigas(2025); }
    S.panel = null; est.forma = 0;
    const n = () => S.flujos.length + Object.keys(MARCA).filter(k => S[k]).length;
    est.libre = Object.assign({ id: 'libre', color: 'S', tinte: S.flujos.length ? .8 : .95, titulo: () => X('interfaz.libre'), valor: () => '', cifra: () => { const k = n(); return k ? k === 1 ? X('interfaz.libre_cifra_una') : X('interfaz.libre_cifra', { n: k }) : X('interfaz.libre_cifra_cero'); }, glosa: () => X('interfaz.libre_glosa'), clave: leyendaS, minerales: S.flujos.includes('mineria') }, o);
    S.sel = est.pais;
  }
  const COLORES = Object.keys(TX.mandos).filter(k => k.startsWith('color_') && k !== 'color_ninguno').map(k => k.slice(6));
  const TEMAS = [['e', 'densidad', 'minutos', 'icio'], ['renta', 'gasto'], ['kcal', 'subalimentacion', 'inseguridad', 'agudo', 'desnutricion'], ['pobreza', 'pobreza830', 'sobrecarga', 'sinhogar'], ['riq1', 'riq50', 'ing10'], ['suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49'], ['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'], ['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'], ['reaccion_pos', 'reaccion_esc', 'democracia_d', 'regimen', 'refugiados_origen', 'refugiados_asilo'], ['huelgas', 'protestas', 'revueltas']];
  function mandos() {
    const op = (v, t, a) => `<option value="${v}"${v === a ? ' selected' : ''}>${esc(t)}</option>`, chk = (d, k, on, c, t) => `<label class="chk"><input type="checkbox" data-${d}="${k}"${on ? ' checked' : ''}><i style="background:${c}"></i><span>${esc(t)}</span></label>`;
    const sueltos = COLORES.filter(k => !TEMAS.flat().includes(k));
    $('capas').innerHTML = `<label class="sel"><span>${esc(T('mandos.color'))}</span><select id="m-color">${op('ninguno', T('mandos.color_ninguno'), S.color)}${[...TEMAS, sueltos].filter(g => g.length).map(g => g.map(k => op(k, T('mandos.color_' + k), S.color)).join('')).join('<hr>')}</select></label>
      <label class="sel"><span>${esc(X('interfaz.puntos'))}</span><select id="m-puntos">${['obreros', 'plus', 'plus_neto', 'ninguno'].map(k => op(k, X('interfaz.puntos_' + k), S.columnas)).join('')}</select></label>
      <fieldset><legend>${esc(T('mandos.flujos'))}</legend>${C.FLUJOS.map(k => chk('flujo', k, S.flujos.includes(k), COLL[k], T('mandos.flujos_' + k))).join('')}</fieldset>
      <fieldset><legend>${esc(T('mandos.capas'))}</legend>${Object.keys(MARCA).map(k => chk('marca', k, S[k], COLL[k], T('mandos.' + (k === 'antag' ? 'antagonismo' : k)))).join('')}</fieldset>
      <div class="fila"><button type="button" id="m-todo">${esc(T('mandos.todo'))}</button><button type="button" id="m-limpiar">${esc(T('mandos.limpiar'))}</button></div>
      <div class="fila"><button type="button" id="m-girar" aria-pressed="${O.autoRotate}">${esc(T('mandos.girar'))}</button><button type="button" id="m-encuadre">${esc(T('mandos.encuadre'))}</button></div>`;
    const cambia = f => { f(); libre(); mostrar(false); };
    $('m-color').onchange = e => cambia(() => { S.color = e.target.value; }); $('m-puntos').onchange = e => cambia(() => { S.columnas = e.target.value; });
    $('capas').querySelectorAll('[data-flujo]').forEach(x => { x.onchange = () => cambia(() => { S.flujos = C.FLUJOS.filter(k => k === x.dataset.flujo ? x.checked : S.flujos.includes(k)); }); });
    $('capas').querySelectorAll('[data-marca]').forEach(x => { x.onchange = () => cambia(() => { S[x.dataset.marca] = x.checked; if (!S.criminal) S.linea = null; }); });
    $('m-todo').onclick = () => cambia(() => { S.flujos = C.FLUJOS.slice(); Object.keys(MARCA).forEach(k => { S[k] = true; }); if (S.columnas === 'ninguno') S.columnas = 'obreros'; });
    $('m-limpiar').onclick = () => cambia(() => fijarS({}));
    $('m-girar').onclick = e => { O.autoRotate = !O.autoRotate; e.target.setAttribute('aria-pressed', O.autoRotate); }; $('m-encuadre').onclick = () => { ficha(null); volar(22, 78); };
  }
  // ---------- panel: el análisis de cada capa (contenido.js) y los mandos
  let nPanel = 0;
  function pintarPanel(arriba) { cancelAnimationFrame(nPanel); nPanel = requestAnimationFrame(() => { if (est.cajon !== 'panel' || !hayC) return; S.sel = est.pais; S.anio = est.anio; C.panel(); if (arriba) $('panel').scrollTop = 0; }); }
  function cajon(cual) {
    est.cajon = est.cajon === cual ? '' : cual; document.body.classList.toggle('cajon', !!est.cajon); $('cajon').hidden = !est.cajon; $('panel').hidden = est.cajon !== 'panel'; $('capas').hidden = est.cajon !== 'capas';
    ['panel', 'capas'].forEach(k => { $('b-' + k).setAttribute('aria-expanded', est.cajon === k); $('p-' + k).setAttribute('aria-selected', est.cajon === k); });
    if (est.cajon === 'panel') pintarPanel(true); if (est.cajon === 'capas') listo.then(mandos); $('ficha').hidden = !est.pais || !!est.cajon;
    if (!est.foto && innerWidth >= 860) { const d = cam.position.clone().setLength(DIST() * (actual().ver && actual().ver[2] || 1)); if (quieto) cam.position.copy(d); else vuelo = { a: cam.position.clone(), b: d, t0: performance.now(), t: 700 }; }
  }
  ['panel', 'capas'].forEach(k => { $('b-' + k).onclick = () => cajon(k); $('p-' + k).onclick = () => { if (est.cajon !== k) cajon(k); }; });
  $('cierra-cajon').onclick = () => cajon(est.cajon); $('volver').onclick = () => escena(est.escena);

  // ---------- recorrido guiado: los pasos y textos de globo.yml
  function recorrido(n) {
    const L = C.pasos(); if (n < 0 || n >= L.length) return escena(est.escena);
    const p = L[n], c = C.CONF[p.clave]; if (est.cajon && innerWidth < 1250) cajon(est.cajon); ficha(null);
    fijarS({ columnas: c.columnas, color: c.color, flujos: c.flujos, ...Object.fromEntries(Object.keys(MARCA).map(k => [k, !!c[k]])) });
    est.paso = n; libre({ titulo: () => p.titulo, glosa: () => p.texto, html: true, cifra: () => '', ver: [c.vista.lat, c.vista.lng, Math.max(.94, c.vista.altitude / 2.5)] });
    if (est.anio !== 2025 && !c.reproducir) ponerAnio(2025); O.autoRotate = false; mostrar(true); if (c.reproducir && !quieto) { ponerAnio(2000); setTimeout(() => { if (est.paso === n) $('tocar').click(); }, 1900); }
    $('g-paso').textContent = T('recorrido.paso', { n: n + 1, total: L.length }); $('g-ant').disabled = !n; $('g-sig').textContent = T('recorrido.' + (n === L.length - 1 ? 'terminar' : 'siguiente'));
  }
  $('g-ant').textContent = T('recorrido.anterior'); $('g-ant').onclick = () => ped() ? escena(est.escena - 1) : recorrido(est.paso - 1); $('g-sig').onclick = () => ped() ? escena((est.escena + 1) % ESCENAS.length) : recorrido(est.paso + 1); $('b-ped').onclick = () => pedagogica(!est.ped); $('g-salir').onclick = () => escena(est.escena); $('b-recorrer').onclick = () => listo.then(() => recorrido(0));
  let reloj = null; const rotulo = () => { $('tocar').textContent = T(reloj || est.corre ? 'mandos.pausar' : 'mandos.reproducir'); };
  function parar() { clearInterval(reloj); reloj = null; est.corre = false; rotulo(); }
  function correr() { est.corre = true; est.guia = true; if (est.mes >= FIN - .01) ponerMes(2018); rotulo(); }
  $('tocar').onclick = () => { if (reloj || est.corre) return parar(); if (actual().meses) return correr(); const r = $('regla'); if (est.anio >= +r.max) ponerAnio(+r.min); reloj = setInterval(() => { ponerAnio(est.anio + 1); if (est.anio >= +r.max) parar(); }, 750); rotulo(); };
  $('regla').oninput = e => { parar(); if (est.foto) abrir(null); actual().meses ? ponerMes(+e.target.value) : ponerAnio(+e.target.value); };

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
    if (k && est.foto) { parar(); abrir(null); }
    const antes = est.pais; est.pais = S.sel = k; $('ficha').hidden = !k || !!est.cajon; if (antes !== k) { if (est.cajon) pintarPanel(true); if (!actual().meses && !actual().fijo) dibujarSerie(); } document.body.classList.toggle('ficha', !!k); U.uSel.value = k ? P[k].i : 0; if (!k) return;
    const p = P[k], y = iy(), n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)], mx = Math.max(...p.pl), trazo = p.pl.map((v, i) => `${i / 25 * 230},${50 - v / mx * 46}`);
    const f = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const u = LANG === 'es' ? [' M', ' mil M h'] : ['m', 'bn h'], may = t => t.charAt(0).toUpperCase() + t.slice(1);
    $('ficha').innerHTML = `<button id="cerrar" type="button" aria-label="${X('interfaz.cerrar')}">×</button><h2>${esc(nom(k))}</h2><dl>` + f(may(T('panel.obreros')), fmt(p.o[y], p.o[y] < 10 ? 1 : 0) + u[0]) + f(may(T('panel.plus')), fmt(p.pl[y], p.pl[y] < 10 ? 1 : 0) + u[1]) +
      f(may(T('panel.e')), fmt(p.e[y], 2)) + f(may(T('panel.parte')), pct(fmt(p.pl[y] / D.mundo.plus[y] * 100, 1))) + (n ? f(may(T('panel.transferencia_comercio')) + ` (${T('panel.' + (n[0] < 0 ? 'cede' : 'recibe'))})`, fmt(Math.abs(n[0]), 1) + u[1]) : '') +
      `</dl><svg viewBox="0 0 230 52" preserveAspectRatio="none" aria-hidden="true"><polyline points="${trazo.join(' ')}" fill="none" stroke="#e9cf9b" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line x1="${y / 25 * 230}" x2="${y / 25 * 230}" y1="0" y2="52" stroke="#a9a598" vector-effect="non-scaling-stroke"/></svg><small>${esc(may(T('panel.plus')))}, 2000–2025</small><button id="ficha-mas" type="button">${X('interfaz.ficha')}</button>`;
    $('ficha-mas').onclick = () => cajon('panel');
    $('cerrar').onclick = () => ficha(null);
  }
  function elegir(k, vol) { ficha(P[k] ? k : null); if (k && P[k] && vol) { O.autoRotate = false; est.guia = false; volar(P[k].c[0], P[k].c[1], DIST() * .8, 1300); } if (!k) volar(...(actual().ver || [22, 78]).slice(0, 2)); }
  // qué hay bajo el cursor: una marca, un arco o un país
  let arcosC = { k: '', l: [] };
  function arcosVivos() {
    const k = [S.flujos.join(), est.anio, est.pais, est.libre ? 1 : 0].join('|'); if (arcosC.k === k) return arcosC.l;
    const l = S.flujos.flatMap(m => C.arcosModo(m)).map(d => { const A = sitioJS(d.startLat, d.startLng, new THREE.Vector3()).clone(), B = sitioJS(d.endLat, d.endLng, new THREE.Vector3()).clone(), w = Math.acos(Math.max(-.9999, Math.min(.9999, A.dot(B)))); return { d, A, B, w }; }).filter(a => a.w > .01);
    arcosC = { k: l.length ? k : '', l }; return l;
  }
  function bajoCursor(x, y) {
    if (!hayC) return null; const cs = cam.position, W = innerWidth, H = innerHeight; let mejor = null, m = 1e9;
    for (const k in tocables) if (capas[k] && capas[k].m) for (const d of tocables[k]) { sitioJS(d.lat, d.lng, vA); vB.copy(cs).sub(vA).normalize(); if (vA.dot(vB) < .1) continue; vA.project(cam); const q = Math.hypot((vA.x + 1) / 2 * W - x, (1 - vA.y) / 2 * H - y), r = Math.max(9, (d.r || .02) * H / 2 / Math.tan(cam.fov * Math.PI / 360) / (cs.length() - 1) * .9); if (q < r && q < m) { m = q; mejor = d; } }
    if (mejor) { const e = C.elemento(mejor); return `<span class="n">${esc(e.title || e.textContent || '')}</span>`; }
    if (km[0] + km[1] > .01) return null; m = 7;
    for (const a of arcosVivos()) for (let i = 1; i < 26; i++) { const t = i / 26, s1 = Math.sin((1 - t) * a.w) / Math.sin(a.w), s2 = Math.sin(t * a.w) / Math.sin(a.w); vA.copy(a.A).multiplyScalar(s1).addScaledVector(a.B, s2).multiplyScalar(1.004 + (.03 + .16 * a.w) * 4 * t * (1 - t));
      vB.copy(vA).sub(cs); const l = vB.length(); vB.divideScalar(l); const b = -cs.dot(vB), h2 = cs.lengthSq() - b * b; if (h2 < 1 && b > 0 && b - Math.sqrt(1 - h2) < l) continue; vA.project(cam); const q = Math.hypot((vA.x + 1) / 2 * W - x, (1 - vA.y) / 2 * H - y); if (q < m) { m = q; mejor = a.d; } }
    return mejor ? C.etiquetaArco(mejor).replace(/^<div[^>]*>|<\/div>$/g, '') : null;
  }
  const colocarTip = () => { const t = $('tip'), x = S.mx + 16 + t.offsetWidth > innerWidth - 8 ? S.mx - t.offsetWidth - 14 : S.mx + 16, y = Math.min(S.my + 14, innerHeight - t.offsetHeight - 8); t.style.left = x + 'px'; t.style.top = y + 'px'; };
  const quitarTip = () => { S.hover = null; $('tip').hidden = true; };
  lienzo.addEventListener('pointerleave', () => { U.uSob.value = 0; quitarTip(); });
  let ab = null, ult = 0;
  lienzo.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; quitarTip(); O.autoRotate = false; est.guia = false; vuelo = null; });
  lienzo.addEventListener('pointerup', e => { if (ab && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 6) { const k = IDS[paisEn(e.clientX, e.clientY) - 1]; ficha(P[k] && k !== est.pais ? k : null); } ab = null; });
  lienzo.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || ab || performance.now() - ult < 45) return; ult = performance.now(); S.mx = e.clientX; S.my = e.clientY;
    const h = est.foto ? null : bajoCursor(e.clientX, e.clientY), i = h ? 0 : paisEn(e.clientX, e.clientY), k = IDS[i - 1]; U.uSob.value = P[k] ? i : 0;
    if (h) { $('tip').innerHTML = h; $('tip').hidden = false; colocarTip(); S.hover = null; } else if (hayC && P[k]) { S.hover = k; C.tip(); $('tip').querySelectorAll('div').forEach((x, j) => { if (j > 9) x.remove(); }); colocarTip(); } else quitarTip(); lienzo.style.cursor = U.uSob.value ? 'pointer' : ''; });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (est.paso != null) escena(est.escena); ficha(null); if (est.foto) abrir(null); } });
  addEventListener('hashchange', () => { const [si, i] = deHash(); if (i >= 0) est.escena = i; if (si !== est.ped) pedagogica(si); else if (i >= 0) escena(i); });
  const deHash = () => { const q = location.hash.slice(1).split('/'); return [q[0] === 'ped', ESCENAS.findIndex(s => s.id === q[q.length - 1])]; };

  // ---------- bucle
  let t0 = performance.now(); const sua = x => x * x * x * (x * (6 * x - 15) + 10);
  let km = [0, 0];
  function cuadro(t, fijo) {
    const dt = fijo ? 1 : Math.min(.1, (t - t0) / 1000); t0 = t; andar(dt); if (!quieto) U.uT.value += fijo ? .016 : dt;
    for (const k in capas) { const c = capas[k]; if (c.v !== c.m) { c.v += Math.sign(c.m - c.v) * Math.min(Math.abs(c.m - c.v), dt * 1.4); pintarCapa(k); } }
    const ti = actual().tinte || 1.15; U.uTinte.value += (ti - U.uTinte.value) * Math.min(1, dt * 3);
    if (fundido < 1) fundido = Math.min(1, fundido + dt * 1.3); U.uF.value = fundido;
    if (Math.abs(corr - corrMeta()) > .001 && innerWidth >= 860) correr1(fijo || quieto ? 1 : Math.min(1, dt * 5));
    const m = actual().formas ? est.forma : 0;
    km = km.map((x, i) => { const o = m === i + 1 ? 1 : 0; return x + Math.sign(o - x) * Math.min(Math.abs(o - x), quieto ? 1 : dt * .55); }); U.uK.value.set(sua(km[0]), sua(km[1])); if (U.uK.value.x + U.uK.value.y > 1) U.uK.value.divideScalar(U.uK.value.x + U.uK.value.y);
    if (vuelo) { const x = Math.min(1, fijo ? 1 : (t - vuelo.t0) / vuelo.t), s = sua(x), a = vuelo.a, b = vuelo.b, la = a.length(), lb = b.length(); vA.copy(a).normalize(); vB.copy(b).normalize(); const w = Math.max(1e-4, vA.angleTo(vB));
      cam.position.copy(vA.multiplyScalar(Math.sin((1 - s) * w)).add(vB.multiplyScalar(Math.sin(s * w))).divideScalar(Math.sin(w))).setLength(la + (lb - la) * s + .5 * Math.sin(Math.PI * s) * w / 3); if (x >= 1) vuelo = null; }
    O.update(); cam.updateMatrixWorld(); R.render(E, cam); moverRotulos(); seguir();
  }
  [['b-panel', 'analisis'], ['b-capas', 'capas'], ['b-recorrer', 'recorrer'], ['p-panel', 'analisis'], ['p-capas', 'capas'], ['volver', 'escena']].forEach(([a, b]) => { $(a).textContent = X('interfaz.' + b); }); $('cierra-cajon').setAttribute('aria-label', X('interfaz.cerrar')); $('escenas').setAttribute('aria-label', X('interfaz.escenas'));
  $('b-menu').textContent = X('interfaz.paginas'); $('b-menu').onclick = () => { const a = $('sitio').classList.toggle('abierto'); $('b-menu').setAttribute('aria-expanded', a); };
  // el otro idioma se abre en la misma escena
  const idioma = document.querySelector('.cambiar-idioma'), hrefI = idioma.getAttribute('href'); idioma.addEventListener('click', () => { idioma.href = hrefI + '#' + (est.ped ? 'ped/' : '') + ESCENAS[est.escena].id; }); rotulo();
  fijarS({ columnas: 'obreros' }); encuadre(); const [ped0, j0] = deHash(), i0 = Math.max(0, j0); est.ped = ped0; nombres(); $('b-ped').textContent = X('interfaz.ped');
  cam.position.copy(esf(ESCENAS[i0].ver[0], ESCENAS[i0].ver[1] + 40, DIST() + 1.2));
  flujosAnio(2025); granero(2025); armas(2025); espigas(2025); ponerLuces(); colorear('base', false);
  listo.then(() => { hayC = true; aplicarCapas(); textos(); rotular(actual()); pintarPanel(true); }).catch(e => console.error(e));
  document.fonts.ready.then(() => rotular(actual())); escena(i0);
  $('carga').classList.add('fin');
  window.GLOBO = { C, S, listo, cajon, libre, mostrar, recorrido, capas, tocables, bajoCursor, escena, forma, ponerAnio, ponerMes, abrir, parar, F, ficha, cuadro: () => cuadro(performance.now(), true), volar, est, U, R };
  // si el equipo no alcanza unos 35 cuadros por segundo, se baja la resolución antes que la fluidez
  let nq = 0, tq = 0, ta = 0;
  if (!location.search.includes('quieto')) R.setAnimationLoop(t => {
    if (ta && t - ta < 250) { tq += t - ta; if (++nq === 50) { if (tq / nq > 28 && R.getPixelRatio() > .8) { R.setPixelRatio(Math.max(.75, R.getPixelRatio() * .72)); encuadre(); } nq = tq = 0; } } ta = t;
    cuadro(t);
  });
}
iniciar().catch(e => { console.error(e); $('carga').textContent = TX.escenas.interfaz.error; });
