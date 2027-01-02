// Pestaña Globo del Mapa cognitivo del capital: la Tierra en three.js, con veintiuna escenas, mapa a medida y recorrido.
// Tres principios:
//  1. cada marca es una cantidad (un punto = 10.000 obreros; un grano de los flujos = 10 millones de horas);
//  2. todo se coloca por latitud y longitud y pasa por la misma función sitio(), de modo que luces, flujos y
//     marcas siguen a la esfera cuando ésta se deforma;
//  3. todos los textos están en contenido/globo.yml y contenido/en/globo.yml (globo-textos.js), editables en Pages CMS.
// Datos: data/globo_escenas.json y data/globo_*.bin (sismografo/globo_escenas.py), más los JSON de cada capa.
// La imagen (superficie, aire, estrellas, resplandor) la hace globo-luz.js.
// Texturas, cartogramas y fotografías: globo/ (herramientas/globo/). Paneles, colores, marcas y fichas: globo-contenido.js.
// ?quieto detiene el bucle, para hacer capturas (window.GLOBO.cuadro() dibuja un fotograma).
// Modo marco: si existe window.GLOBO_MARCO, el mismo motor dibuja la Tierra detrás de otra página (tierra.js), sin mandos ni
// direcciones; la página elige la escena, la mirada y el encuadre con window.GLOBO.vista().
import * as THREE from 'three';
import { OrbitControls } from 'orbita';
import { crearContenido } from 'globo-contenido';
import { crearLuz, SITIO } from 'globo-luz';

const MARCO = window.GLOBO_MARCO || null, RAIZ = MARCO ? MARCO.raiz : document;
const $ = id => RAIZ.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANG = MARCO ? MARCO.lang : document.body.dataset.lang || 'es', BASE = MARCO ? MARCO.base : document.body.dataset.base || '', TX = window.GLOBO_TEXTOS;
const DAT = BASE + 'data/globo_', FIG = BASE + 'globo/';
const fmt = (x, d = 0) => x == null ? '—' : x.toLocaleString(LANG === 'es' ? 'es-CL' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- carga, con avance real
const KB = 2320;   // KiB de datos que se descargan antes de empezar, sin comprimir (las cuatro imágenes van aparte)
let bajado = 0; const totalKB = KB + 975;
const avance = kb => { bajado += kb; $('carga').style.setProperty('--p', Math.min(100, bajado / totalKB * 100) + '%'); };
async function bajar(u) {
  const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
  const l = r.body.getReader(), t = []; let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; t.push(value); n += value.length; avance(value.length / 1024); }
  const b = new Uint8Array(n); let i = 0; for (const x of t) { b.set(x, i); i += x.length; }
  return b.buffer;
}
const json = async u => JSON.parse(new TextDecoder().decode(await bajar(u)));
const imagen = u => new Promise((s, n) => { const i = new Image(); i.onload = () => { avance(195); s(i); }; i.onerror = n; i.src = u; });

if (!MARCO) $('carga').firstChild.data = TX.escenas.interfaz.carga;
async function iniciar() {
  const [D, IDS, bLug, bEst, cPlus, cBill, iPaises, iBorde, iTierra, iRelieve, iSat] = await Promise.all([
    json(DAT + 'escenas.json'), json(FIG + 'ids.json'), bajar(DAT + 'localidades.bin'), bajar(FIG + 'estrellas.bin'), bajar(FIG + 'c_plustrabajo.bin'), bajar(FIG + 'c_billonarios.bin'),
    imagen(FIG + 'paises.png'), imagen(FIG + 'borde.webp'), imagen(FIG + 'tierra.webp'), imagen(FIG + 'relieve.webp'), imagen(FIG + 'satelite.webp')]);
  const P = D.paises, nom = k => (P[k] || {})[LANG === 'es' ? 'n' : 'ne'] || k;
  // capa de contenido: paneles, 44 colores, marcas y fichas (globo-contenido.js)
  const motor = { actualizar: () => alCambiarDatos(), leyenda: () => pintarLeyenda(), seleccionar: (k, v) => elegir(k, v) };
  const C = crearContenido({ TX, LANG, BASE, d3: window.d3, motor }), S = C.S, T = C.T, X = (k, v) => T('escenas.' + k, v);
  const listo = C.cargar();
  const est = { foco: 0, mesR: 2026 + 10 / 12, anioA: 2025, diaD: 63, anioR: 2026, anioB: 2024, anioT: 2026, semana: 48, anioH: 2026, anioP: 2024, anioO: 2026, arranca: false, escena: 0, anio: 2025, pais: null, bajo: 0, forma: 0, mes: 2018, libre: null, paso: null, cajon: '', corre: false, foto: null, guia: true, ped: false };
  // capas que se cargan sólo al abrirlas (globo-capas.js): rutas marítimas, robots, competencia por la IA y emisiones
  const CLIMA = ['calor', 'nino', 'hielo', 'petroleo', 'plantas', 'hoy']; let N = null, pideN = null; const NUEVAS = ['rutas', 'robots', 'haces', 'emisiones', 'relaves', 'bosques', 'agua', 'm_desastres', 'olas', ...CLIMA];

  // ---------- escena de three.js
  const lienzo = $('lienzo');
  const R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance' });
  R.autoClear = false; const movil = innerWidth < 860;
  R.setPixelRatio(Math.min(devicePixelRatio, MARCO ? 1.5 : 1.7));
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 50);
  const O = new OrbitControls(cam, lienzo);
  Object.assign(O, { enableDamping: true, dampingFactor: .06, enablePan: false, minDistance: 1.42, maxDistance: 9, rotateSpeed: .5, autoRotateSpeed: MARCO ? .16 : .28, autoRotate: !quieto }); if (MARCO) O.enabled = false;

  // ---------- texturas
  const tex = (img, o = {}) => { const t = new THREE.Texture(img); Object.assign(t, { wrapS: THREE.RepeatWrapping, format: THREE.RedFormat, anisotropy: 1, colorSpace: THREE.NoColorSpace, needsUpdate: true }, o); return t; };
  const tPais = tex(iPaises, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const tBor = tex(iBorde), tTie = tex(iTierra), tRel = tex(iRelieve), tSat = tex(iSat, { format: THREE.RGBAFormat, anisotropy: 1 });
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
  const LN = numeros(), LH = numeros(), LM = numeros(), LV = numeros(), LP = numeros(), LR = [0, 1, 2, 3].map(numeros), HA = numeros(), HB = numeros();               // cuántos puntos se encienden en cada país

  const U = {
    uC1: { value: CARTO[1] }, uC2: { value: CARTO[2] }, uK: { value: new THREE.Vector2() }, uT: { value: 0 }, uPx: { value: 1 },
    uPais: { value: tPais }, uBor: { value: tBor }, uTie: { value: tTie }, uRel: { value: tRel }, uSat: { value: tSat }, uHA: { value: HA }, uHB: { value: HB }, uOla: { value: 9 }, uA: { value: LA }, uB: { value: LB }, uF: { value: 1 },
    uSel: { value: 0 }, uSob: { value: 0 }, uTen: { value: 1 }, uN: { value: LN }, uTinte: { value: 1 }, uL: { value: 2018 }
  };
  const mat = (o, vs, fs, u = {}) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, u), vertexShader: SITIO + vs, fragmentShader: fs, ...o });

  // ---------- la Tierra, el aire y las estrellas
  const LZ = crearLuz({ R, E, cam, U, movil, quieto, nx: movil ? 360 : 640 }); LZ.estrellas(bEst);

  // ---------- grupos de marcas: cada uno con su opacidad, para fundir entre escenas
  const capas = {};
  const capa = (k, obj, op) => { obj.frustumCulled = false; obj.renderOrder = 2; obj.visible = false; (capas[k] = capas[k] || { v: 0, m: 0, o: [] }).o.push([obj, op]); E.add(obj); return obj; };
  const suma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const normal = { transparent: true, depthWrite: false };

  // país en cada lugar (2048 × 1024), para repartir los puntos y para saber qué hay bajo el cursor
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingEnabled = false; cx.drawImage(iPaises, 0, 0, 2048, 1024);
  const pix = (() => { const a = cx.getImageData(0, 0, 2048, 1024).data, b = new Uint8Array(2048 * 1024); for (let i = 0; i < b.length; i++) b[i] = a[i * 4]; return b; })();
  const idEn = (la, lo) => pix[Math.max(0, Math.min(1023, Math.floor((90 - la) / 180 * 1024))) * 2048 + (Math.floor((lo + 180) / 360 * 2048) + 2048) % 2048];

  // 1. puntos: cada uno es una cantidad fija de personas; se reparten entre las localidades de cada país según su peso
  //    (localidades.bin: lat, lon, país, peso del empleo productivo, peso de la población) y LUT dice cuántos se encienden
  const LUG = {}; { const b = new Int16Array(bLug); for (let i = 0; i < b.length; i += 5) (LUG[b[i + 2]] = LUG[b[i + 2]] || []).push([b[i] / 100, b[i + 1] / 100, b[i + 3], b[i + 4]]); }
  function nube(cuantos, peso, radio) {
    let tot = 0; const L = Object.entries(cuantos).filter(([k, n]) => P[k] && n >= .5).map(([k, n]) => [k, Math.max(1, Math.round(n))]); L.forEach(([, n]) => { tot += n; });
    const a = new Float32Array(tot * 3), b = new Float32Array(tot * 2); let j = 0;
    for (const [k, n] of L) {
      const id = P[k].i, q = LUG[id] || [[...P[k].c, 1, 1]]; let w = q.map(x => x[peso]), t = w.reduce((x, y) => x + y, 0); if (!t) { w = w.map(() => 1); t = w.length; }
      const o = []; for (let c = 0; c < q.length; c++) { const m = Math.ceil(w[c] / t * n + .5); for (let i = 0; i < m; i++) o.push([(i + .5) / (w[c] / t), c, i]); }
      o.sort((x, y) => x[0] - y[0]);
      for (let i = 0; i < n; i++) { const [, c, z] = o[i] || [0, 0, i], [la, lo] = q[c]; let y = la, x = lo;
        if (z) for (let g = 0; g < 6; g++) { const v = Math.random() * .985, r = Math.min(3.2, radio * Math.sqrt(n * w[c] / t) * v / Math.pow(1 - v, .62)) * (1 - g * .13), th = Math.random() * 6.2832; y = la + r * Math.sin(th); x = lo + r * Math.cos(th) / Math.max(.2, Math.cos(la * Math.PI / 180)); if (idEn(y, x) === id) break; y = la; x = lo; }
        a.set([x, y, 0], j * 3); b.set([id, i], j * 2); j++; }
    }
    return [a, b];
  }
  function puntos(k, [a, b], LUT, color, brillo, tam, late) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 2));
    const op = { value: 0 };
    capa(k, new THREE.Points(g, mat(suma, `
      attribute vec2 q; uniform sampler2D uQ; uniform float uPx,uSel,uT,uOla,op; varying float a;
      float az(float x){ return fract(sin(q.y*12.9898+q.x*78.233+x)*43758.5); }
      void main(){ float N=texture(uQ,vec2((q.x+.5)/256.,.5)).r; a=clamp(N-q.y,0.,1.); if(a<=0.||op<.003){ gl_Position=vec4(2.); gl_PointSize=0.; return; }
        // al entrar, cada punto baja desde el espacio a su lugar; al salir, despega
        float e=clamp(op*1.7-az(1.)*.7,0.,1.); e=1.-pow(1.-e,3.); float f=1.-e; vec2 g=position.xy+vec2(az(2.)-.5,az(3.)-.5)*f*22.;
        vec3 p=sitio(g); float h=altoPais(q.x)+terreno(vec2((position.x+180.)/360.,(position.y+90.)/180.),0.); vec3 w=p*(1.0014+h+f*(.06+.34*az(4.)));
        float ola=clamp((uOla-acos(clamp(dot(p,normalize(cameraPosition)),-1.,1.))-az(5.)*.35)*5.,0.,1.);
        vec4 m=modelViewMatrix*vec4(w,1.); a*=e*e*ola*(1.+2.5*(1.-ola))*smoothstep(-.02,.20,dot(normalize(normalMatrix*p),normalize(-m.xyz))+f);
        a*=(.55+.9*az(6.)*az(7.))*(1.-${late.toFixed(2)}*(.5+.5*sin(uT*1.6+az(8.)*6.283)));
        if(uSel>.5&&abs(q.x-uSel)>.5) a*=.22;
        gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(${tam.toFixed(1)}/-m.z,1.7,9.)*(1.+.6*f); }`, `
      uniform vec3 cC; uniform float uTen; varying float a;
      void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(cC*a*uTen*exp(-d*d*4.2)*smoothstep(1.,.8,d),.5); }`, { op, uQ: { value: LUT }, cC: { value: new THREE.Color(color).multiplyScalar(brillo) } })), op); }
  // las nubes se forman la primera vez que se piden
  const maxDe = v => Math.max(0, ...(v || []).filter(x => x != null)), porPais = f => Object.fromEntries(Object.keys(P).map(k => [k, f(k)]));
  const NUBES = {
    luces: () => puntos('luces', nube(porPais(k => maxDe(P[k].o) * 100), 2, .020), LN, '#ffae58', .95, 4.4, .15),
    plus: () => puntos('plus', nube(porPais(k => maxDe(P[k].pl) * 100), 3, .020), LP, '#7fe6d8', .8, 4.2, .15),
    hambre: () => puntos('hambre', nube(porPais(k => maxDe((D.hambre[k] || [])[0]) * 100), 3, .030), LH, '#ff4a2e', 2.0, 5.0, .45),
    pobreza: () => puntos('pobreza', nube(porPais(k => maxDe((D.pob[k] || [])[0]) * 50), 3, .028), LV, '#8fd0ff', 1.3, 4.6, .25),
    mujeres: () => puntos('mujeres', nube(porPais(k => (D.muj[k] || [])[2] || 0), 3, .035), LM, '#ff7cc0', 1.7, 5.0, .5),
    // el ejército de reserva: la población latente, por el campo; la estancada y la fluctuante, por las ciudades
    activo: () => puntos('activo', nubeRes(3, 2, .024), LR[3], '#ffbf80', .42, 4.0, .10),
    latente: () => puntos('latente', nubeRes(0, 4, .055), LR[0], '#a8cf92', .62, 4.8, .15),
    estancada: () => puntos('estancada', nubeRes(1, 5, .050), LR[1], '#eb9dbf', .74, 4.8, .15),
    fluctuante: () => puntos('fluctuante', nubeRes(2, 5, .060), LR[2], '#94bdf0', 1.9, 5.6, .40)
  };
  const nubeRes = (j, peso, radio) => nube(porPais(k => maxDe((D.res.paises[k] || [])[j]) * 50), peso, radio), RESERVA = ['latente', 'estancada', 'fluctuante', 'activo'];
  const pedirNubes = v => v.forEach(k => { if (NUBES[k] && (D.res || !RESERVA.includes(k))) { const f = NUBES[k]; delete NUBES[k]; f(); } });

  // 2. flujos: polvo de luz. Cada grano es una cantidad fija: sale de una localidad del país de origen, confluye con los demás
  //    en un cauce que sigue el círculo máximo y se abre, como un delta, sobre las localidades del país de destino.
  U.uPant = { value: new THREE.Vector2(1, 1) };
  const cinta = n => { const p = [], i = []; for (let k = 0; k <= n; k++) p.push(-1, k / n, 0, 1, k / n, 0); for (let k = 0; k < n; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); return { p: new THREE.Float32BufferAttribute(p, 3), i: new THREE.Uint16BufferAttribute(i, 1) }; }, HEBRA = cinta(4), COLUMNA = cinta(1);
  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // siempre la misma secuencia: los granos no saltan de un año a otro
  const acum = {}; const lugar = (id, z) => { if (!acum[id]) { const q = LUG[id] || []; let t = 0; acum[id] = q.map(x => t += x[3] + .01); } const c = acum[id]; if (!c.length) return null; const v = z * c[c.length - 1]; let a = 0, b = c.length - 1; while (a < b) { const m = a + b >> 1; if (c[m] < v) a = m + 1; else b = m; } return LUG[id][a]; };
  let suelo = null; const terreno = (id, z) => { if (!suelo) { suelo = {}; const r = azar(7); for (let i = 0; i < 260000; i++) { const la = Math.asin(r() * 2 - 1) * 57.29578, lo = r() * 360 - 180, k = idEn(la, lo); if (k) (suelo[k] = suelo[k] || []).push([la, lo]); } } const q = suelo[id]; return q ? q[Math.floor(z * q.length)] : null; };
  const uni = (la, lo, o, i) => { const r = Math.PI / 180, c = Math.cos(la * r); o[i] = c * Math.sin(lo * r); o[i + 1] = Math.sin(la * r); o[i + 2] = c * Math.cos(lo * r); };
  // lista: [{ a, b, v, g, n }]; cant: lo que vale un grano; o.luz: brillo; o.fijo: granos por vínculo cuando la fuente no da cantidades; o.suelo: repartir por el territorio y no por la población
  function flujos(k, lista, cant, colDe, colA, o = {}) {
    const cu = f => o.fijo ? Math.round(o.fijo * (f.c || 1)) : Math.round(f.v / cant), tot = lista.reduce((s, f) => s + cu(f), 0) || 1, mx = Math.max(...lista.map(f => f.v));
    const A = new Float32Array(tot * 3), B = new Float32Array(tot * 3), Ce = new Float32Array(tot * 3), De = new Float32Array(tot * 3), t = new Float32Array(tot * 4), q = new Float32Array(tot * 4), pr = new Float32Array(tot * 2); let j = 0; const ce = [0, 0, 0], de = [0, 0, 0];
    for (const f of lista) { const n = f.n || [0, 0], r = azar(Math.round(f.a[1] * 91 + f.a[0] * 337 + f.b[1] * 1201 + f.b[0] * 5003)), w = Math.sqrt(f.v / mx), m = cu(f); uni(f.a[0], f.a[1], ce, 0); uni(f.b[0], f.b[1], de, 0); const fase = r();
      const pone = (id, c, V) => { const z = r(), e = id ? o.suelo ? terreno(id, z) : lugar(id, z) : null, s = e ? .22 : o.boca ?? .5, x = r() + r() + r() - 1.5, y = r() + r() + r() - 1.5, la = (e ? e[0] : c[0]) + x * s; uni(la, (e ? e[1] : c[1]) + y * s / Math.max(.2, Math.cos(la * Math.PI / 180)), V, j * 3); };
      for (let i = 0; i < m; i++, j++) { pone(n[0], f.a, A); pone(n[1], f.b, B); Ce.set(ce, j * 3); De.set(de, j * 3); t.set([r(), w, f.g || 0, r()], j * 4); q.set([r() + r() + r() - 1.5, r() + r() + r() - 1.5, r(), fase], j * 4); pr.set(n, j * 2); } }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(HEBRA.i); g.setAttribute('position', HEBRA.p); g.instanceCount = tot;
    [['A', A, 3], ['B', B, 3], ['Ce', Ce, 3], ['De', De, 3], ['t', t, 4], ['q', q, 4], ['par', pr, 2]].forEach(([n, x, m]) => g.setAttribute(n, new THREE.InstancedBufferAttribute(x, m)));
    const o1 = { value: 0 }, viejo = capas[k]; if (viejo) { viejo.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); x.material.dispose(); }); viejo.o = []; }
    capa(k, new THREE.Mesh(g, mat({ ...suma, side: THREE.DoubleSide }, `uniform vec3 cD[${colDe.length}],cA[${colDe.length}]; attribute vec3 A,B,Ce,De; attribute vec4 t,q; attribute vec2 par; uniform float uT,uPx,uSel,op; uniform vec2 uPant; varying vec3 c; varying vec2 v;
      float wg; vec3 via(float x,float ha,float hb){ float s=sin(3.14159*x),e=smoothstep(0.,.24,x)*smoothstep(1.,.76,x);
        vec3 p=mix(gran(A,B,x),gran(Ce,De,x),e*.93),l=normalize(cross(Ce,De)+1e-5); float an=(.0045+.017*t.y)*(.6+.4*s);
        float me=wg*s*(.030*sin(x*5.2+q.w*6.283)+.012*sin(x*11.+q.w*17.));                                        // el cauce serpentea
        float tu=.0035*sin(x*19.+q.z*6.283+uT*.23)+.0022*sin(x*41.-uT*.31+q.x*9.);                               // y cada grano vibra dentro de él
        p=normalize(p+l*(me*e+q.x*an*e+tu*s)); return p*(1.0035+mix(ha,hb,smoothstep(.08,.92,x))+(.005+.040*wg)*s*(.82+.36*q.y)+q.y*an*.35*s); }
      void main(){ if(op<.003){ gl_Position=vec4(2.); return; } int i=int(t.z+.5); wg=acos(clamp(dot(Ce,De),-1.,1.)); float ha=altoPais(par.x),hb=altoPais(par.y),L=min(.42,.046/max(wg,.06));
        float x=fract(t.x+uT*.032*(.75+.5*t.w)/max(wg,.12)),y=position.y,x0=clamp(x-(1.-y)*L,0.,1.),x1=min(1.,x0+.006); if(x1<=x0) x0=x1-.006;
        vec3 p=via(x0,ha,hb),p2=via(x1,ha,hb); c=mix(cD[i],cA[i],smoothstep(.10,.90,x0)); float f=smoothstep(0.,.05,x)*smoothstep(1.,.95,x)*smoothstep(0.,.25,op*1.3-t.w*.3)*(.35+1.3*q.z*q.z*q.z)*mix(.30,1.,smoothstep(0.,.20,x)*smoothstep(1.,.80,x));
        if(uSel>.5&&abs(par.x-uSel)>.5&&abs(par.y-uSel)>.5) f*=.05; c*=f; v=vec2(position.x,y);
        vec4 m=projectionMatrix*modelViewMatrix*vec4(p,1.),m2=projectionMatrix*modelViewMatrix*vec4(p2,1.); vec2 dir=(m2.xy/m2.w-m.xy/m.w)*uPant; dir=length(dir)>1e-5?normalize(dir):vec2(1.,0.);
        m.xy+=vec2(-dir.y,dir.x)/uPant*2.*position.x*uPx*.72*m.w; gl_Position=m; }`,
      'uniform float op,uLuz; varying vec3 c; varying vec2 v; void main(){ float y=clamp(v.y,0.,1.),s=max(0.,sin(3.14159*y)); gl_FragColor=vec4(c*exp(-v.x*v.x*2.6)*s*sqrt(y)*op*uLuz,.5); }', { op: o1, uLuz: { value: o.luz || 1 }, cD: { value: colDe.map(c => new THREE.Color(c)) }, cA: { value: colA.map(c => new THREE.Color(c)) } })), o1);
    if (viejo) { capas[k].v = viejo.v; pintarCapa(k); }
    return tot;
  }
  const cen = k => P[k].c, par = (a, b) => ({ a: cen(a), b: cen(b), n: [P[a].i, P[b].i] }), hay = f => P[f[0]] && P[f[1]];
  const anioDe = (o, y) => { const k = Object.keys(o).map(Number).sort((a, b) => a - b); let r = k[0]; for (const a of k) if (a <= y) r = a; return r; };   // el último año disponible hasta y
  function flujosAnio(y) {
    const yi = anioDe(D.icio, y), ym = anioDe(D.mina, y);
    if (flujosAnio.i !== yi) { flujosAnio.i = yi; flujos('icio', D.icio[yi].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2] })), .01, ['#ff9b52'], ['#b0caff'], { luz: .90 }); }
    if (flujosAnio.m !== ym) { flujosAnio.m = ym; const G = ['petroleo_gas', 'carbon', 'minerales_metalicos', 'otra_mineria', 'metales_basicos'], c = ['#ffc46b', '#c9c0d8', '#ff9a62', '#9fd6c0', '#bcd4ea'];
      flujos('mina', D.mina[ym].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[3], g: G.indexOf(f[2]) })), .1, c, c, { luz: 1, suelo: true }); }
  }

  // 3. la guerra: en cada celda, un fuego visto desde órbita y una columna de luz; altura = muertes (raíz cuadrada)
  function espigas(y) {
    const c = D.celdas[anioDe(D.celdas, y)] || [], n = c.length, q = new Float32Array(n * 4), z = new Float32Array(n);
    c.forEach(([la, lo, m], i) => { const r = azar(Math.round(la * 8 + 9000) * 6007 + Math.round(lo * 8 + 9000)); r(); q.set([lo + (r() - .5) * .44, la + (r() - .5) * .44, .008 + Math.sqrt(m) * .0021, Math.sqrt(m)], i * 4); z[i] = (i * .618) % 1; });
    const v = capas.guerra, op = { value: v ? v.v : 0 }; if (v) { v.o.forEach(([x]) => { E.remove(x); x.geometry.dispose(); x.material.dispose(); }); v.o = []; }
    const geo = (p, i) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(i); g.setAttribute('position', p); g.instanceCount = n; g.setAttribute('q', new THREE.InstancedBufferAttribute(q, 4)); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 1)); return g; };
    capa('guerra', new THREE.Mesh(geo(COLUMNA.p, COLUMNA.i), mat({ ...suma, side: THREE.DoubleSide }, `attribute vec4 q; attribute float z; uniform float uPx,op; uniform vec2 uPant; varying vec2 v; varying float k;
      void main(){ vec3 p=sitio(q.xy); float h=alto(q.xy); vec4 a=projectionMatrix*modelViewMatrix*vec4(p*(1.0005+h),1.),b=projectionMatrix*modelViewMatrix*vec4(p*(1.0005+h+q.z*op),1.),m=mix(a,b,position.y);
        vec2 d=(b.xy/b.w-a.xy/a.w)*uPant; d=length(d)>1e-4?normalize(d):vec2(0.,1.); v=position.xy; k=min(1.,.30+q.w*.022); m.xy+=vec2(-d.y,d.x)/uPant*2.*position.x*uPx*(1.3+min(2.6,q.w*.030))*(1.-.55*position.y)*m.w; gl_Position=m; }`,
      'uniform float op; varying vec2 v; varying float k; void main(){ float f=1.-v.y; vec3 c=mix(vec3(.85,.10,.025),vec3(2.6,1.05,.36),f*f); gl_FragColor=vec4(c*exp(-v.x*v.x*3.4)*(.16+.84*f*f)*k*op,.6); }', { op })), op);
    capa('guerra', new THREE.Mesh(geo(new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3), new THREE.Uint16BufferAttribute([0, 1, 2, 2, 1, 3], 1)), mat({ ...suma, side: THREE.DoubleSide }, `attribute vec4 q; attribute float z; varying vec2 u; varying float k,f;
      void main(){ vec3 P=sitio(q.xy),e=normalize(cross(vec3(0.,1.,0.),P)),n=cross(P,e); u=position.xy; k=q.w; f=z; vec3 p=normalize(P+(e*u.x+n*u.y)*(.0065+min(.034,q.w*.00042)))*(1.0012+alto(q.xy)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      `uniform float op,uT; varying vec2 u; varying float k,f; void main(){ float d=length(u); if(d>1.) discard; float t=.86+.14*sin(uT*(2.1+f*2.3)+f*40.)*sin(uT*1.3+f*17.);
        gl_FragColor=vec4((vec3(2.4,1.15,.42)*exp(-d*d*26.)+vec3(.62,.13,.03)*exp(-d*d*4.5)*(1.-d))*min(1.5,.45+k*.02)*t*op,.6); }`, { op })), op);
    if (v) pintarCapa('guerra');
  }
  // flujos de un solo momento
  const G_IA = D.ia.filter(f => f[0] !== 'USA' && P[f[0]]).map(f => { const e = D.ia_emp.find(x => x[0] === f[1]); return { a: cen(f[0]), b: [e[1], e[2]], v: f[2], n: [P[f[0]].i, 0] }; });
  flujos('ia', G_IA, .01, ['#ffa868'], ['#adc6ff'], { luz: .80, boca: .12 });
  { const v = { alto: 34, documentado: 18, bajo: 8 }, q = { alto: 1, documentado: .53, bajo: .24 }; const r = (l, g) => l.map(x => ({ a: [x[0], x[1]], b: [x[2], x[3]], v: v[x[4]], c: q[x[4]], g }));
    flujos('cocaina', r(D.r_cocaina, 0), 1, ['#dfe8ff'], ['#c0d3ff'], { fijo: 760, luz: .62, boca: 2.2 }); flujos('oro', r(D.r_oro, 0), 1, ['#ffb648'], ['#ffdf9e'], { fijo: 760, luz: .72, boca: 2.2 }); }
  flujos('muros', D.muros.filter(hay).map(w => ({ ...par(w[0], w[1]), v: 5 })), 1, ['#d9dce6'], ['#ffffff'], { fijo: 160 });
  { const g = { USA: 0, RUS: 1, CHN: 2 }; flujos('bases', D.bases.filter(hay).map(b => ({ ...par(b[0], b[1]), v: 5, g: g[b[0]] ?? 3 })), 1, ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee'], ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee'], { fijo: 170, luz: .9 }); }
  { const g = { patriotas: 0, ecr: 0, esn: 0, foro_madrid: 1, cpac: 2, escudo: 3 }; flujos('redes', D.redes.filter(r => P[r[1]] && P[r[2]] && r[1] !== r[2]).map(r => ({ ...par(r[1], r[2]), v: 5, g: g[r[0]] })), 1, ['#a9c6ee', '#ffc46b', '#ff8f5e', '#c9b6ff'], ['#a9c6ee', '#ffc46b', '#ff8f5e', '#c9b6ff'], { fijo: 160, luz: .78 }); }
  function armas(y) { const k = anioDe(D.armas, y); if (armas.y === k) return; armas.y = k; const g = { USA: 0, RUS: 1, CHN: 2 }, c = ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee']; flujos('armas', D.armas[k].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2], g: g[f[0]] ?? 3 })), 1, c, c, { luz: .80 }); }
  function granero(y) { const k = anioDe(D.granero, y); if (granero.y === k) return; granero.y = k; flujos('granero', D.granero[k].filter(hay).map(f => ({ ...par(f[0], f[1]), v: f[2] })), .1, ['#ffcf70'], ['#ffeec4'], { luz: .85 }); }

  // 4. epicentros: ondas que recorren la superficie mientras el episodio dura y una brasa cuando termina.
  //    El reloj es uL (año con decimales); el nacimiento y la extinción de cada episodio salen de los datos.
  const EPIS = D.epis, F = D.fotos, FIN = 2026 + 10 / 12, tamE = e => .05 + Math.min(.15, Math.sqrt((e[4] || 1e4) / 1e5) * .011);
  { const n = EPIS.length, q = new THREE.PlaneGeometry(2, 2, 16, 16), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    EPIS.forEach((e, i) => { a.set([e[1], e[0], tamE(e) * (e[6] ? 1 : .6), (i * .618) % 1], i * 4); b.set([e[2], Math.max(e[3] || e[2], e[2] + .1), e[6], e[7]], i * 4); });
    g.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(b, 4)); const op = { value: 0 };
    capa('clase', new THREE.Mesh(g, mat({ ...suma, side: THREE.DoubleSide }, `attribute vec4 s,q; uniform float uL; varying vec2 u; varying vec4 k; varying float viva,edad;
      void main(){ vec3 P=sitio(s.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e); u=position.xy; k=vec4(q.z,q.w,s.w,s.z); edad=uL-q.x; viva=step(0.,edad)*(1.-smoothstep(q.y,q.y+.15,uL));
        vec3 p=normalize(P+(e*u.x+n*u.y)*s.z); p*=1.004+max(alto(s.xy),alto(lonlat(p))); if(edad<0.) p=vec3(0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
      uniform float op,uT; varying vec2 u; varying vec4 k; varying float viva,edad;
      void main(){ float d=length(u); if(d>1.) discard; float w=fwidth(d); bool cl=k.x>.5;
        vec3 c=!cl?vec3(.62,.66,.68):k.x>1.5?vec3(1.,.66,.18):vec3(1.,.30,.16); float o=0.;
        float z=.0036/k.w;                                             // brasa: del mismo tamaño para todos
        o+=exp(-d*d/(z*z*1.6))*(cl?1.1:.4)+exp(-d*d/(z*z*14.))*(cl?.30:.05);
        if(viva>.01){ float A=0.; for(int i=0;i<3;i++){ float f=fract(uT*.20+k.z+float(i)/3.); float g=max(w*.8,.006),a=pow(1.-f,1.6)*smoothstep(0.,.12,f); A+=exp(-pow((d-f)/g,2.))*a*.42+exp(-pow((d-f*.97)/.05,2.))*a*.07; if(k.y>.5) A+=exp(-pow((d-f*.90)/g,2.))*a*.30; }
          float lat=.5+.5*sin(uT*3.2+k.z*6.283);
          o+=viva*(cl?1.:.28)*(A+exp(-d*d/(.0035+.0015*lat))*(.9+.3*lat)+exp(-d*d/.030)*(.20+.05*lat)); }
        float r=edad/.22; if(r<1.) o+=(cl?1.:.4)*(1.-r)*(exp(-pow((d-r)/.018,2.))*.6+exp(-d*d*60.));   // estallido
        c*=c; gl_FragColor=vec4(mix(c,vec3(1.,.88,.66),smoothstep(.9,1.8,o)*.7)*(min(o,1.8)*1.5+o*o*.5)*op,.8); }`, { op })), op);
    // la multitud: 50.000 participantes por partícula en el punto máximo; confluye en el epicentro y se eleva
    const m = []; EPIS.forEach((e, i) => { if (!e[6]) return; const c = Math.max(6, Math.round((e[4] || 0) / 5e4)), R0 = tamE(e) * 1.05 + (c > 900 ? .10 : 0); for (let j = 0; j < c; j++) m.push([e[1], e[0], 0, e[2], Math.max(e[3] || e[2], e[2] + .1), R0, e[6], Math.random() * 6.283, Math.random(), .5 + Math.random() * .5]); });
    const h = new THREE.BufferGeometry(), at = (nm, i, k) => { const f = new Float32Array(m.length * k); m.forEach((x, j) => f.set(x.slice(i, i + k), j * k)); h.setAttribute(nm, new THREE.BufferAttribute(f, k)); }; at('position', 0, 3); at('q', 3, 4); at('z', 7, 3);
    capa('clase', new THREE.Points(h, mat(suma, `attribute vec4 q; attribute vec3 z; uniform float uL,uT,uPx; varying vec3 c; varying float a;
      void main(){ float viva=step(q.x,uL)*(1.-smoothstep(q.y,q.y+.15,uL)); vec3 P=sitio(position.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e);
        float x=fract(z.y+uT*.085*(.6+z.z)), r=q.z*z.z*pow(1.-x,1.5)+.0015, t=z.x+x*2.6; float al=.002+q.z*.55*z.z*pow(x,7.);
        vec3 p=normalize(P+(e*cos(t)+n*sin(t))*r)*(1.+al+alto(position.xy)); vec4 m=modelViewMatrix*vec4(p,1.); a=viva*smoothstep(0.,.18,x)*(1.-smoothstep(.93,1.,x)); c=q.w>1.5?vec3(1.,.74,.30):vec3(1.,.46,.28);
        gl_Position=projectionMatrix*m; gl_PointSize=a<=.003?0.:uPx*clamp(9./-m.z,1.8,7.); }`,
      'uniform float op; varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*c*pow(1.-d,1.3)*2.2+vec3(.9,.6,.4)*smoothstep(.4,0.,d))*a*op,.6); }', { op })), op);
  }
  // 5. marcas: anillos, cuadrados, triángulos y rombos apoyados en la superficie; los datos salen de contenido.js
  const tono = h => new THREE.Color(h);
  const EJE = { genocidio: '#ff5a5a', mina: '#e0a030', cadena: '#5bc0d9', guerra: '#ff8a3d', bases: '#b796ff' }, POS = { encabeza: '#ff5a43', gobierno: '#f09040', apoyo: '#f0cc55' };
  const FORMA = { anillo: 0, cuadrado: 1, triangulo: 2, rombo: 3, punteado: 4, disco: 5 };
  const ESTILO = { estrecho: ['#f3e6c8', 'anillo'], puerto: ['#a9cdf5', 'cuadrado'], desastre: ['#ff6a45', 'rombo', 1], crimen: ['#ff4d5e', 'anillo', 1], industria: ['#c9ced6', 'cuadrado'], mina: ['#e08a4a', 'cuadrado'], granero: ['#c4cc5c', 'anillo'], hambruna: ['#ffb0ac', 'anillo', 1], billonarios: ['#f2d98a', 'disco'], monopolio: ['#9fc0ee', 'cuadrado'],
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
      void main(){ vec3 P=sitio(s.xy); vec3 e=normalize(cross(vec3(0.,1.,0.),P)), n=cross(P,e); u=position.xy*(q.w>9.5?2.2:1.25); k=q; f=s.w; vec3 p=normalize(P+(e*u.x+n*u.y)*s.z)*(1.006+alto(s.xy)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, `
      uniform float op,uT; varying vec2 u; varying vec4 k; varying float f;
      void main(){ float t=mod(k.w+.02,10.),d=length(u); if(t>.5&&t<1.5) d=max(abs(u.x),abs(u.y))*1.12; else if(t>1.5&&t<2.5) d=max(abs(u.x)*.9+u.y*.55,-u.y)*1.25; else if(t>2.5&&t<3.5) d=(abs(u.x)+abs(u.y));
        float w=fwidth(d); float borde=smoothstep(w*1.25,w*.45,abs(d-.9)), dentro=smoothstep(.9+w,.9-w,d);
        if(t>3.5&&t<4.5) borde*=step(.45,fract(atan(u.y,u.x)*2.2282));
        float o=borde*.88+dentro*(t>4.5?.20:0.);
        if(k.w>9.5){ float x=fract(uT*.16+f); o+=smoothstep(w*1.4,0.,abs(d-.9-x*.9))*(1.-x)*(1.-x)*.34; }
        if(o<.01) discard; vec3 c=mix(k.rgb,vec3(.92,.90,.84),.42); gl_FragColor=vec4(c*(.82+borde*.25),min(1.,o)*op); }`, { op })), op);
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
  const R_B = hex(['#2b3642', '#3d5068', '#5b79a3', '#a5c0ea']), R_F = hex(['#2b3238', '#54413a', '#8a5236', '#e08a4a']), R_A = hex(['#3d7f9c', '#6f9a9c', '#b8a273', '#cf8347', '#d9542e']);
  const R_E = hex(['#2a5168', '#4e8792', '#9ac5bb', '#f0ead2']), R_M = hex(['#33404c', '#6d5a3c', '#b98a3e', '#f2cf7c']), R_T = hex(['#b9683a', '#76543f', '#3a434d', '#466387', '#7ea9dc']), R_V = hex(['#26323c', '#2f4658', '#3f6480', '#5f8cab']), R_H = hex(['#2b3238', '#4b3d3a', '#74463b', '#9a5040']), R_R = hex(['#1e262e', '#2c3540', '#414b57', '#626c78']), R_C = hex(['#34353f', '#56455c', '#80607f', '#bd9ab3']), R_S = hex(['#26323c', '#3a4f6e', '#6d6fae', '#c3b3ee']), R_X = hex(['#2c3844', '#33404c']);
  const iy = () => est.anio - 2000;
  // el ejército de reserva (sismografo/ley.py → data/reserva.json): se pide la primera vez que hace falta. Por país y año, en millones: latente, estancada,
  // fluctuante y asalariados. Las miradas de la escena eligen qué formas se suman
  const esReserva = () => { const e = ESCENAS[est.escena]; return !est.libre && !!e && e.id === 'reserva'; }, miradaR = () => esReserva() ? est.foco : 0, formasR = (m = miradaR()) => m ? [m - 1] : [0, 1, 2];
  const anioR = () => D.res ? Math.max(D.res.ini, Math.min(D.res.fin, est.anio)) : est.anio, resDe = (k, m = miradaR()) => { const v = D.res && D.res.paises[k]; if (!v) return null; const a = anioR() - D.res.ini, n = formasR(m).reduce((t, j) => t + v[j][a], 0); return [n, n / v[3][a] * 100]; };
  const resMundo = (a, f = miradaR()) => { const v = D.res.mundo[a]; return f ? v[f - 1] : v[5]; }, TOPE_R = [[100, 800], [50, 600], [50, 400], [10, 40]], rR = r => { const [a, b] = TOPE_R[miradaR()]; return r <= a ? .5 * r / a : Math.min(1, .5 + .5 * Math.log(r / a) / Math.log(b / a)); };
  let pidiendoR = false; const pedirReserva = () => { if (D.res || pidiendoR) return; pidiendoR = true; Promise.all([json(BASE + 'data/reserva.json'), bajar(BASE + 'data/globo_localidades_campo.bin')]).then(([j, b]) => {
    const c = new Int16Array(b), l = new Int16Array(bLug), n = {}; for (let i = 0; i < c.length; i++) { const k = l[i * 5 + 2], q = LUG[k][n[k] = (n[k] ?? -1) + 1]; q[4] = c[i]; q[5] = Math.max(0, q[3] - c[i]); }
    D.res = j; ponerLuces(); aplicarCapas(); textos(); pista(); rotular(actual()); if (est.cajon) pintarPanel(); }).catch(e => console.error(e)); };
  const COLOR = {
    S: k => { const p = hayC && C.D.paises[k]; if (S.color === 'ninguno') return COLOR.base(k); if (!p) return null; const x = C.val(p, S.color, S.anio); if (x == null) return null; const e = C.ESC[S.color], c = window.d3.rgb(e.f(e.log ? Math.max(x, e.d[0]) : x)); return [c.r, c.g, c.b]; },
    robots: k => { const v = N && N.dens(k); return v == null ? null : mezcla(R_B, Math.sqrt(v / 290)); }, carbono: k => { const v = N && N.acum[k]; return v ? mezcla(R_F, Math.sqrt(v[N.anA(est.anioA)] / 440)) : null; },
    olas: k => N ? N.olaColor(k) : null, bosque: () => null, agua: () => null,   // el color lo ponen las imágenes por celda y por cuenca; el país sólo se hunde
    base: () => [40, 50, 62], e: k => P[k].e[iy()] == null ? null : mezcla(R_E, (P[k].e[iy()] - .8) / 3.2),
    renta: k => P[k].r == null ? null : mezcla(R_M, Math.sqrt(P[k].r / 35)),
    pobreza: k => { const v = D.pob[k]; return v ? mezcla(R_V, v[1][Math.max(0, Math.min(24, est.anio - 2000))] / 100) : null; },
    reserva: k => { const v = resDe(k); return v ? mezcla(R_R, rR(v[1])) : null; },
    hambre: k => { const h = (D.hambre[k] || [])[1], v = h && h[Math.max(0, Math.min(19, est.anio - 2005))]; return v == null ? null : mezcla(R_H, Math.sqrt(v / 45)); },
    cuidados: k => (D.muj[k] || [])[0] == null ? null : mezcla(R_C, (D.muj[k][0] - 2) / 4), renta_ext: k => { const v = (D.imp[k] || [])[0]; return v == null ? null : mezcla(R_T, .5 + Math.sign(v) * Math.pow(Math.min(1, Math.abs(v) / 10), .6) / 2); },
    suicidio: k => { const v = D.sui[k] && D.sui[k][Math.max(0, Math.min(21, est.anio - 2000))]; return v == null ? null : mezcla(R_S, Math.sqrt(v / 30)); },
    posicion: k => ({ encabeza: [122, 50, 40], gobierno: [150, 88, 46], apoyo: [150, 88, 46], escudo: [96, 74, 138], oposicion: [88, 108, 130], extraparlamentario: [70, 84, 100] })[D.posic[k]] || SIN,
    crimen: k => { const n = D.crim.filter(c => c.includes(k)).length; return mezcla(R_M, n ? .3 + n / 6 : 0); },
    neto: k => { const n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)]; return n ? mezcla(R_T, .5 + Math.sign(n[0]) * Math.pow(Math.min(1, Math.abs(n[0]) / 70), .45) / 2) : null; }
  };
  // altura de cada país: la misma magnitud que el color, salvo en el plustrabajo, donde es la masa de horas.
  // Lo que falta o se entrega (hambre, pobreza, valor cedido) hunde; lo que se acumula, levanta.
  const cap = (x, m) => Math.max(-m, Math.min(m, x)), ALTO = {
    robots: k => { const v = N && N.dens(k); return v ? cap(Math.sqrt(v / 290), 1) * .034 : 0; }, carbono: k => { const v = N && N.acum[k]; return v ? cap(v[N.anA(est.anioA)] / 440, 1) * .030 : 0; },
    bosque: k => { const v = N && N.bosque(k, est.anioB); return v ? -Math.sqrt(cap(v / 55, 1)) * .020 : 0; }, agua: k => { const v = N && N.AM.agua.paises[k]; return v ? -cap(v / 100, 1) * .022 : 0; },
    e: k => est.forma ? 0 : P[k].pl[iy()] / 500 * .066,
    neto: k => { const n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)]; return n ? cap(n[0] / 110, 1.15) * .040 : 0; },
    renta: k => cap((P[k].r || 0) / 40, 1) * .034, crimen: k => D.crim.filter(c => c.includes(k)).length / 6 * .026,
    pobreza: k => { const v = D.pob[k]; return v ? -v[1][Math.max(0, Math.min(24, est.anio - 2000))] / 100 * .032 : 0; },
    reserva: k => { const v = resDe(k); return v ? -rR(v[1]) * .030 : 0; },
    hambre: k => { const h = (D.hambre[k] || [])[1], v = h && h[Math.max(0, Math.min(19, est.anio - 2005))]; return v ? -cap(v / 45, 1) * .045 : 0; },
    renta_ext: k => { const v = (D.imp[k] || [])[0]; return v ? cap(v / 12, 1) * .034 : 0; },
    posicion: k => ({ encabeza: .026, gobierno: .016, apoyo: .010 })[D.posic[k]] || 0,
    cuidados: k => (D.muj[k] || [])[0] == null ? 0 : cap((D.muj[k][0] - 1.5) / 5, 1) * .030,
    suicidio: k => { const v = D.sui[k] && D.sui[k][Math.max(0, Math.min(21, est.anio - 2000))]; return v ? cap(v / 30, 1) * .036 : 0; },
    S: k => { const p = hayC && C.D.paises[k]; if (!p || S.color === 'ninguno') return 0; const e = C.ESC[S.color], x = C.val(p, S.color, S.anio); if (x == null || e.cat) return 0; const [a, b] = [e.d[0], e.d[e.d.length - 1]], t = e.log ? Math.log(Math.max(x, a) / a) / Math.log(b / a) : (x - a) / (b - a); return e.div || e.divtick ? cap(t * 2 - 1, 1) * .026 : cap(Math.max(0, t), 1) * .028; }
  };
  let subida = 1; const altoId = i => { const a = HA.image.data[i * 4], b = HB.image.data[i * 4]; return (a + (b - a) * U.uHF.value) * U.uEx.value; };
  function levantar(modo, suave) {
    const a = HA.image.data, b = HB.image.data, x = U.uHF.value; for (let i = 0; i < 256; i++) a[i * 4] += (b[i * 4] - a[i * 4]) * x;
    const f = actual().meses || !ALTO[modo] ? () => 0 : ALTO[modo]; IDS.forEach((k, j) => { const v = P[k] ? f(k) : 0; b[(j + 1) * 4] = Number.isFinite(v) ? v : 0; });
    if (!suave) a.set(b); HA.needsUpdate = HB.needsUpdate = true; subida = suave ? 0 : 1; U.uHF.value = subida;
    let mx = 0, mn = 0; for (let i = 0; i < 256; i++) { mx = Math.max(mx, a[i * 4], b[i * 4]); mn = Math.min(mn, a[i * 4], b[i * 4]); } U.uRe.value = 1.021 + mx; U.uRb.value = 1 + mn;
  }
  let fundido = 1;
  function colorear(modo, suave = true) {
    levantar(modo, suave);
    const a = LA.image.data, b = LB.image.data;
    if (suave) { for (let i = 0; i < a.length; i++) a[i] = a[i] + (b[i] - a[i]) * Math.min(1, fundido); fundido = 0; LA.needsUpdate = true; }
    IDS.forEach((k, j) => { const c = P[k] && modo !== 'base' && !(modo === 'S' && S.color === 'ninguno') ? COLOR[modo](k) : null; b.set(c && c !== SIN ? [...c.slice(0, 3).map(Math.round), c[3] ?? 255] : [...(c || SIN), 0], (j + 1) * 4); });
    LB.needsUpdate = true; if (!suave) { a.set(b); LA.needsUpdate = true; fundido = 1; }
  }
  function ponerLuces() { const f = LN.image.data; for (const k in P) f[P[k].i * 4] = Math.max(1, P[k].o[iy()] * 100); LN.needsUpdate = true;
    const h = LH.image.data, a = Math.max(0, Math.min(19, est.anio - 2005)); for (const k in D.hambre) if (P[k]) h[P[k].i * 4] = (D.hambre[k][0][a] || 0) * 100; LH.needsUpdate = true;
    const w = LV.image.data, z = Math.max(0, Math.min(24, est.anio - 2000)); for (const k in D.pob) if (P[k]) w[P[k].i * 4] = D.pob[k][0][z] * 50; LV.needsUpdate = true;
    IDS.forEach((k, j) => { LM.image.data[(j + 1) * 4] = 1e6; }); LM.needsUpdate = true;
    if (D.res) LR.forEach((t, j) => { const a = anioR() - D.res.ini; for (const k in D.res.paises) if (P[k]) t.image.data[P[k].i * 4] = D.res.paises[k][j][a] * 50; t.needsUpdate = true; });
    const q = LP.image.data, neto = S.columnas === 'plus_neto'; for (const k in P) q[P[k].i * 4] = ((neto ? P[k].pn : P[k].pl)[iy()] || 0) * 100; LP.needsUpdate = true; }

  // ---------- escenas: qué capas y colores usa cada una; los textos están en textos/escenas.yml
  const MES = C.T && TX.escenas.interfaz.meses;
  const mesTxt = (m, corto) => { const a = Math.floor(m + .02), i = Math.max(0, Math.min(11, Math.floor((m - a) * 12 + .02))); return X('interfaz.' + (corto ? 'mes_corto' : 'mes_largo'), { m: corto ? MES[i].slice(0, 3) : MES[i], a }); };
  const enMundo = (k, y = iy()) => D.mundo[k][y];
  const rampa = (cs, a, m, b) => `<span class="rampa" style="background:linear-gradient(90deg,${cs.map(c => `rgb(${c.map(Math.round)})`)})"></span><span class="ext"><span>${a}</span><span>${m}</span><span>${b}</span></span>`;
  const pto = (c, t) => `<span><i style="background:${c}"></i>${esc(t)}</span>`, nota = t => `<span>${esc(t)}</span>`, dec = x => LANG === 'es' ? x : x.replace(',', '.'), pct = x => x + (LANG === 'es' ? ' %' : '%');
  const claves = (id, cols, cola = '') => cols.map((c, i) => pto(c, X(`${id}.clave_${i + 1}`))).join('') + nota(X(id + '.nota')) + cola + (TX.escenas[id].altura && !(id === 'plustrabajo' && est.forma) ? nota(X(id + '.altura')) : '');
  const mayor = (y, k) => Object.entries(P).map(([i, p]) => [i, p[k][y]]).sort((a, b) => b[1] - a[1]);
  const PAISES_R = ['CHN', 'IND', 'USA', 'BRA', 'IDN', 'DEU', 'MEX', 'NGA', 'RUS'], POT = ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee'], RE_E = () => rampa(R_E, dec('0,8'), dec('2,4'), '4');
  // las escenas, por temas: es el orden del tablero, del teclado y de la versión pedagógica. Los nombres, en contenido/globo.yml (escenas.grupos)
  const TEMARIO = [['trabajo', ['proletariado', 'plustrabajo', 'reserva', 'antagonismo']], ['circulacion', ['transferencias', 'rutas', 'mina', 'criminal']], ['tecnica', ['aceleracion', 'robots', 'ia']], ['naturaleza', ['metabolismo', 'clima']],
    ['guerra', ['imperialismo', 'guerra', 'armas', 'reaccion']], ['vida', ['hambre', 'pobreza', 'mujeres', 'malestar']]], ORDEN = TEMARIO.flatMap(g => g[1]);
  const ESCENAS = [
    { id: 'proletariado', s: { columnas: 'obreros' }, color: 'base', ver: [8, 88, .80, 9, -5], sol: [128, 34], noche: .065, rot: PAISES_R, valor: () => ({ n: fmt(enMundo('obreros')) }), cifra: () => ({ anio: est.anio }),
      glosa: () => { const m = mayor(iy(), 'o'); return { a: nom(m[0][0]), na: fmt(m[0][1]), b: nom(m[1][0]), nb: fmt(m[1][1]) }; }, clave: () => claves('proletariado', ['#ffd48f']), serie: () => D.mundo.obreros },
    { id: 'plustrabajo', s: () => est.forma === 2 ? { color: 'e', panel: ['riqueza'] } : { color: 'e' }, color: 'e', tinte: .92, ver: [-2, 84, .90, 11, -2], sol: [-76, 12], noche: .10, rot: PAISES_R, formas: true, serie: () => D.mundo.plus,
      titulo: () => est.forma === 2 ? X('plustrabajo.titulo_2') : X('plustrabajo.titulo'), valor: () => est.forma === 2 ? fmt(D.billonarios[0]) : { n: fmt(enMundo('plus')) }, cifra: () => est.forma === 2 ? X('plustrabajo.cifra_2', { anio: D.billonarios[1] }) : { anio: est.anio },
      glosa: () => X('plustrabajo.glosa_' + est.forma), clave: () => claves('plustrabajo', [], RE_E()) },
    { id: 'reserva', s: () => ({ reserva: true }), sin: () => est.foco ? ['activo', ...RESERVA.filter((k, i) => i < 3 && i !== est.foco - 1)] : [], color: 'reserva', tinte: .84, ver: [8, 97, .90, 10, -3], sol: [-74, 16], noche: .15, desde: 2004,
      focos: [[0, 8, 97, .90], [1, 8, 76, .90], [2, 0, 28, .94], [3, 22, 38, .96]], rot: ['IND', 'CHN', 'NGA', 'IDN', 'PAK', 'ETH', 'BRA', 'COD', 'MEX', 'USA', 'BGD', 'ZAF', 'DEU', 'EGY', 'COL', 'TUR', 'VNM'],
      valor: () => ({ n: D.res ? fmt(resMundo(anioR())) : '—' }), cifra: () => ({ anio: anioR() }),
      glosa: () => { const v = D.res && D.res.mundo[anioR()], z = D.res && D.res.mundo[2007], f = x => v ? fmt(x) : '—'; return { r: f(v && v[6]), l: f(v && v[0]), e: f(v && v[1]), f: f(v && v[2]), q: f(v && v[4]), l0: f(z && z[0]), e0: f(z && z[1]), p: f(D.res && D.res.mundo[2020][2]), i: f((resDe('IND') || [0])[0]), c: f((resDe('CHN') || [0])[0]) }; },
      clave: () => (est.foco ? [est.foco] : [1, 2, 3, 4]).map(i => pto(['#a5d195', '#f0a0c4', '#9cc0ec', '#ffcf94'][i - 1], X('reserva.clave_' + i))).join('') + nota(X('reserva.nota')) + (est.foco ? '' : nota(X('reserva.nota_sin', { q: D.res ? fmt(D.res.mundo[anioR()][4]) : '—' }))) + rampa(R_R, '0', fmt(TOPE_R[miradaR()][0]), X('reserva.o_mas', { n: fmt(TOPE_R[miradaR()][1]) })) + nota(X('reserva.altura')),
      serie: () => D.res ? Object.fromEntries(Object.keys(D.res.mundo).map(a => [a, resMundo(a)])) : {}, serieP: k => { const v = D.res && D.res.paises[k]; return v ? Object.fromEntries(v[0].map((x, a) => [D.res.ini + a, formasR().reduce((t, j) => t + v[j][a], 0)])) : {}; } },
    { id: 'transferencias', s: { columnas: 'obreros', flujos: ['icio'], color: 'icio' }, tenue: .42, color: 'neto', tinte: .80, ver: [2, 78, .88, 10, -4], sol: [118, 26], noche: .20, rot: ['IND', 'CHN', 'USA', 'DEU', 'VNM', 'GBR', 'FRA', 'MAR', 'IDN'], valor: () => ({ n: fmt(D.icio_total[anioDe(D.icio, est.anio)]) }), cifra: () => ({ anio: anioDe(D.icio, est.anio) }),
      glosa: () => { const f = D.icio[anioDe(D.icio, est.anio)].filter(hay)[0]; return { a: nom(f[0]), b: nom(f[1]), n: fmt(f[2], 1) }; }, clave: () => claves('transferencias', ['#ff9b52', '#b0caff']), serie: () => D.icio_total },
    { id: 'mina', s: { flujos: ['mineria'], color: 'renta' }, color: 'renta', tinte: .62, ver: [-29, -58, .86, 9, 4], sol: [-92, 16], noche: .15, rot: [], minerales: true, valor: () => ({ n: fmt(Object.values(D.mina_total[anioDe(D.mina, est.anio)]).reduce((a, b) => a + b)) }), cifra: () => ({ anio: anioDe(D.mina, est.anio) }),
      clave: () => claves('mina', ['#ffc46b', '#c9c0d8', '#ff9a62', '#9fd6c0', '#bcd4ea']), serie: () => D.mina_total },
    { id: 'rutas', s: { flujos: ['rutas'] }, color: 'base', tinte: .8, ver: [14, 62, .86, 8, -3], sol: [112, 30], noche: .10, rot: [], focos: [[6, 24, 58, .62], [1, 24, 40, .70], [7, -24, 22, .92], [5, 4, 101, .62], [2, 10, -80, .62]],
      valor: () => { const e = estrecho(); return e ? { n: fmt(e.b[N.mesI(est.mesR)]) } : { n: '—' }; }, cifra: () => { const e = estrecho(); return { mes: mesTxt(est.mesR), lugar: e ? X('rutas.por_' + (s0 => s0 === ESCENAS[est.escena] ? est.foco : 0)(ESCENAS.find(s => s.id === 'rutas'))) : '', p: e ? sg((e.b[N.mesI(est.mesR)] / e.b23 - 1) * 100, 0) : '' }; }, clave: () => claves('rutas', ['#ffa94d', '#cdd79e', '#a9d6ff']),
      reloj: { min: 2019, max: 2026 + 10 / 12, paso: 1 / 12, ms: 170, lee: () => est.mesR, pon: m => { est.mesR = m; if (N) N.ponerMes(m); textos(); rotulosVivos(); if (est.cajon) pintarPanel(); }, txt: () => mesTxt(est.mesR, true), dib: () => dibujarEstrecho() } },
    { id: 'metabolismo', s: () => ({ flujos: [['emisiones'], ['emisiones'], ['relaves'], ['relaves'], ['bosques'], ['agua']][est.foco], panel: ['flujo:' + ['emisiones', 'emisiones', 'relaves', 'relaves', 'bosques', 'agua'][est.foco]] }), get sin() { return FO() === 1 ? ['emisiones'] : []; }, get color() { return ['carbono', 'base', 'base', 'base', 'bosque', 'agua'][FO()]; }, get tinte() { return [.50, 1, 1, 1, .72, .72][FO()]; }, ver: [30, 66, .90, 8, 0], sol: [104, 24], noche: .13,
      get rot() { return [['CHN', 'USA', 'IND', 'RUS', 'JPN', 'IRN', 'IDN', 'SAU', 'DEU', 'GBR', 'CHL'], [], [], [], ['BRA', 'IDN', 'MYS', 'PRY', 'ARG', 'BOL', 'COL', 'MEX', 'USA', 'CIV', 'MOZ', 'COD', 'PER', 'MDG', 'CHL'], ['SAU', 'LBY', 'EGY', 'PAK', 'IND', 'CHN', 'ESP', 'ZAF', 'MEX', 'USA', 'CHL', 'BRA', 'YEM', 'UZB']][FO()]; },
      focos: [[0, 30, 66, .90], [1, -33.3, -69.7, .40, [-34, 24], .24, [0, 0]], [2, -19.9, -41.6, .40, [-4, 26], .26, [0, 0]], [3, -9, -50, .88, [-20, 20], .22, [3, 0]], [4, -13, -58, .80, [-24, 14], .22], [5, 22, 42, .86, [84, 26], .20]],
      valor: () => ({ n: [() => fmt(N ? N.AM.mundo[N.anA(est.anioA)] / 1000 : 39, N && N.AM.mundo[N.anA(est.anioA)] < 1e4 ? 1 : 0), () => '', () => N ? fmt(N.kmLodo(est.diaD)) : '663', () => N ? fmt(N.muertosR(est.anioR)) : '—', () => N ? fmt(N.bosqueM(est.anioB)) : '—', () => N ? fmt(N.criticos) : '—'][FO()]() }),
      cifra: () => ({ anio: [est.anioA, est.anioA, 0, est.anioR, est.anioB, N ? N.AM.agua.anio : 2023][FO()].toFixed(0), dia: diaTxt(est.diaD, true), casos: N ? fmt(N.casosR(est.anioR)) : '—' }), glosa: () => N ? N.cifrasG : {},
      clave: () => { const x = k => X('metabolismo.' + k); return [() => claves('metabolismo', ['#ff9a55'], rampa(R_F, '0', '110', '440')), () => pto('#ff6a45', x('bronces')) + nota(x('nota_1')), () => pto('#b5622a', x('clave_lodo')) + pto('#ffdcb8', x('clave_muertos')) + nota(x('nota_2')), () => pto('#b5622a', x('clave_mancha')) + pto('#ffdcb8', x('clave_muertos')) + nota(x('nota_3')),
        () => pto('#2f6a3c', x('clave_bosque')) + pto('#c8622a', x('clave_agro')) + pto('#ffd68a', x('clave_minas')) + nota(x('nota_4')), () => rampa(R_A, '0', pct('20'), pct('80') + ' +') + nota(x('nota_5')) + pto('#8d877c', x('clave_desierto'))][FO()](); },
      get reloj() { return RELOJES[FO()]; }, get fijo() { return FO() === 5 || FO() === 1; } },
    { id: 'clima', s: () => ({ flujos: [CLIMA[est.foco]], panel: ['flujo:' + CLIMA[est.foco]] }), color: 'base', get tinte() { return [1, 1, 1, .8, .7, 1][FC()]; }, ver: [44, 48, .92, 8, 0], sol: [84, 22], noche: .16, rot: [],
      focos: [[0, 44, 48, .92], [1, -4, -128, .84, [-158, 16], .17, [4, 0]], [2, 77, -46, .82, [-128, 26], .19, [0, 0]], [3, 27, 49, .74, [96, 20], .12], [4, 32, 110, .74, [160, 20], .09], [5, 20, -146, .98, [-160, 14], .20, [6, 0]]],
      valor: () => ({ n: KL() ? KL().valor[FC()]() : '+' + fmt(1.41, 2) }), cifra: () => KL() ? KL().cifra(FC()) : { anio: '', fecha: '', ref: '', n: '' }, glosa: () => KL() ? KL().glosa : {},
      clave: () => { const x = k => KL() ? X('clima.' + k, KL().glosa) : '', B = [], C = [[84, 18, 14], [146, 34, 20], [214, 78, 26], [246, 140, 48], [255, 196, 112], [255, 238, 208]]; return [() => rampa([[70, 140, 205], [30, 70, 112], ...C], '−3', '+1,5'.replace(',', LANG === 'es' ? ',' : '.'), '+6 °C') + nota(x('nota')), () => rampa([[70, 140, 205], [30, 70, 112], ...C], '−3', '+2', '+7 °C') + pto('#ffb0ac', x('clave_hambre')) + nota(x('nota_1')),
        () => pto('#dfe9ef', x('clave_mar')) + pto('#ff7a45', x('clave_linea')) + pto('#7fd2f5', x('clave_glaciar')) + nota(x('nota_2')), () => pto('#ffc06a', x('clave_petroleo')) + pto('#ff5a2a', x('clave_quema')) + nota(x('nota_3')), () => (KL() ? ['carbon', 'acero', 'gas', 'cemento', 'petroleo', 'biomasa'].map(k => pto(KL().TONO[k], x('clase_' + k))).join('') : '') + nota(x('nota_4')), () => rampa([[70, 140, 205], [30, 70, 112], ...C], '−3', '+2', '+7 °C') + pto('#dfe9ef', x('clave_mar_hoy')) + nota(x('nota_5'))][FC()](); },
      get reloj() { return RELOJES_C[FC()]; }, get fijo() { return FC() > 3; } },
    { id: 'guerra', s: { guerra: true }, sin: ['m_industria'], color: 'base', ver: [-13, 33, .79, 13, -2], sol: [120, 30], noche: .09, rot: ['UKR', 'SDN', 'ETH', 'COD', 'MMR', 'MEX', 'SYR', 'AFG', 'NGA'], valor: () => ({ n: fmt(D.muertes[est.anio]) }), cifra: () => ({ anio: est.anio }), clave: () => pto('#ff4a2c', X('guerra.clave_1')), serie: () => D.muertes },
    { id: 'armas', s: { flujos: ['armas'], guerra: true }, sin: ['guerra'], color: 'base', tinte: .85, ver: [22, 24, .92, 8, 0], sol: [112, 34], noche: .09, rot: ['USA', 'RUS', 'CHN', 'FRA', 'DEU', 'UKR', 'IND', 'SAU', 'KOR'], valor: () => ({ n: fmt(D.armas_eeuu[est.anio]) }), cifra: () => ({ anio: est.anio }),
      glosa: () => { const f = D.armas[est.anio].filter(hay)[0], y = anioDe(D.top100, est.anio); return { a: nom(f[0]), b: nom(f[1]), n: fmt(D.top100[y] / 1000), y }; }, clave: () => claves('armas', POT) + pto('#c9ced6', X('leyenda.industria')), serie: () => D.armas_eeuu },
    { id: 'antagonismo', s: { antag: true, color: 'e' }, sin: ['m_focos'], color: 'e', tinte: .62, ver: [14, 8, .98, 6, 0], sol: [106, 34], noche: .26, rot: [], meses: true, valor: () => ({ n: fmt(EPIS.filter(e => e[6] && e[2] <= (actual().meses ? est.mes : FIN) + .001).length) }), cifra: () => ({ mes: mesTxt(est.mes) }), clave: () => claves('antagonismo', ['#ff5c33', '#ffa82e', '#8d9598']) },
    { id: 'hambre', s: { flujos: ['granero'], hambre: true, color: 'subalimentacion', panel: ['hambre', 'granero'] }, sin: ['m_nucleos'], color: 'hambre', tinte: .62, ver: [-2, 40, .88, 8, 0], sol: [116, 26], noche: .22, rot: ['IND', 'NGA', 'PAK', 'ETH', 'COD', 'CHN', 'BRA', 'USA', 'AFG'], desde: 2005, hasta: 2024,
      valor: () => ({ n: fmt(D.hambre_mundo[anioDe(D.hambre_mundo, est.anio)]) }), cifra: () => ({ anio: anioDe(D.hambre_mundo, est.anio) }), glosa: () => ({ kcal: fmt(D.granero_res.prod_veg_kcal_pc), ader: fmt(D.granero_res.ader) }), clave: () => claves('hambre', ['#ff6a52', '#ffcf70'], rampa(R_H, pct('0'), pct('11'), pct('45'))), serie: () => D.hambre_mundo },
    { id: 'pobreza', s: { vivienda: true, color: 'pobreza830' }, color: 'pobreza', tinte: .80, ver: [-4, 42, .88, 9, 0], sol: [112, 24], noche: .22, rot: ['NGA', 'COD', 'IND', 'CHN', 'ETH', 'TZA', 'PAK', 'BRA', 'YEM'], hasta: 2024, valor: () => ({ n: fmt(D.pob_m[anioDe(D.pob_m, est.anio)][0]) }), cifra: () => ({ anio: anioDe(D.pob_m, est.anio) }),
      glosa: () => { const v = D.pob_m[anioDe(D.pob_m, est.anio)]; return { n: fmt(v[1] / 1000, 1), p: fmt(v[2]), h: fmt(D.sinhogar / 1e6, 1) }; }, clave: () => claves('pobreza', ['#a9dcf7'], rampa(R_V, pct('0'), pct('50'), pct('100'))), serie: () => D.pob_m },
    { id: 'aceleracion', s: { flujos: ['olas'], panel: ['flujo:olas'] }, color: 'olas', tinte: 1, ver: [26, 30, .95, 8, 0], sol: [70, 24], noche: .16, rot: ['GBR', 'USA', 'DEU', 'RUS', 'IND', 'CHN', 'JPN', 'BRA', 'CHL', 'MEX', 'ZAF', 'ETH', 'NGA', 'EGY', 'AUS', 'IRN', 'IDN', 'COD', 'SAU', 'ARG'],
      valor: () => ({ n: fmt(N ? N.parteOla(N.olaEn(est.anioO), est.anioO) : 99) }), cifra: () => ({ anio: Math.round(est.anioO), tecnica: N ? X('aceleracion.tec_' + N.OL.orden[N.olaEn(est.anioO)]) : '' }), glosa: () => N ? { a: fmt(N.aniosOla(0)), b: fmt(N.aniosOla(5)) } : { a: '', b: '' },
      clave: () => (N ? N.OL.mapa.map(i => N.OL.orden[i]).map(k => pto(`rgb(${N.TINTA[k]})`, X('aceleracion.ola_' + k))).join('') : '') + nota(X('aceleracion.nota')),
      reloj: { min: 1825, max: 2026, paso: 1, ms: 120, lee: () => est.anioO, pon: y => { est.anioO = y; if (N) N.ponerOlas(); colorear('olas', false); textos(); rotulosVivos(); if (est.cajon) pintarPanel(); }, txt: () => String(Math.round(est.anioO)), dib: () => { if (!N) return; const v = Array.from({ length: 202 }, (_, i) => [1825 + i, N.parteOla(N.olaEn(1825 + i), 1825 + i)]); barras(v, Math.round(est.anioO), 1825, 2026, [1825, 1850, 1881, 1906, 1950, 1990, 2026]); } } },
    { id: 'robots', s: { flujos: ['robots'] }, color: 'robots', tinte: .74, ver: [30, 112, .84, 9, -4], sol: [124, 30], noche: .10, rot: ['CHN', 'JPN', 'KOR', 'USA', 'DEU', 'ITA', 'FRA', 'MEX', 'IND'], fijo: true, valor: () => ({ n: fmt(5.08, 2) }), clave: () => claves('robots', ['#cfe2ff', '#a9cdf5'], rampa(R_B, '0', '70', '290')) },
    { id: 'ia', s: () => ({ flujos: est.foco ? ['ia_comp'] : ['ia'], panel: est.foco ? ['flujo:ia_comp'] : ['flujo:ia'] }), focos: [[0, 22, -88, .92], [1, 56, 178, 1.04, [150, 26], .11], [2, 56, 178, 1.04, [150, 26], .11]], color: 'base', tinte: .8, ver: [22, -88, .92, 9, 0], sol: [122, 34], noche: .09, rot: ['CHN', 'DEU', 'GBR', 'JPN', 'IND', 'FRA', 'BRA', 'CAN', 'USA'], fijo: true, valor: () => ({ n: fmt(D.ia_emp.reduce((a, e) => a + e[3], 0) / 1000) }), clave: () => est.foco ? pto('#9fbcff', X('ia.eeuu')) + pto('#ffa45e', X('ia.china')) + nota(X('ia.nota_' + est.foco)) : claves('ia', ['#ffa868', '#adc6ff']) },
    { id: 'criminal', s: { flujos: ['cocaina', 'oro'], criminal: true }, color: 'crimen', tinte: .60, ver: [0, -42, .90, 8, 0], sol: [-98, 20], noche: .17, rot: ['COL', 'MEX', 'BRA', 'USA', 'SDN', 'ARE', 'CHE', 'IND', 'ESP'], fijo: true, valor: () => ({ a: fmt(D.crim_tot.total_criminal_bajo[1], 1), b: fmt(D.crim_tot.total_criminal_alto[1], 1) }), clave: () => claves('criminal', ['#dfe8ff', '#ffb648']) },
    { id: 'imperialismo', s: { flujos: ['bases'], imperialismo: true, color: 'renta_primaria' }, color: 'renta_ext', tinte: .70, ver: [12, 48, .92, 8, 0], sol: [114, 26], noche: .20, rot: ['USA', 'RUS', 'CHN', 'GBR', 'TUR', 'FRA', 'IND', 'DEU', 'AUS'], fijo: true, valor: () => ({ n: fmt(D.imp_res.renta_primaria_mm_h, 1) }),
      glosa: () => ({ r: fmt(-D.imp_res.renta_primaria_neta_mmusd), d: fmt(D.imp_res.servicio_deuda_mmusd) }), clave: () => claves('imperialismo', POT, rampa(R_T, '−10', '0', '+10')) },
    { id: 'reaccion', s: { flujos: ['redes'], reaccion: true, color: 'reaccion_pos' }, sin: ['m_posicion'], color: 'posicion', tinte: .80, ver: [20, -44, .90, 9, 0], sol: [-100, 22], noche: .20, rot: ['USA', 'ARG', 'CHL', 'ITA', 'HUN', 'ESP', 'BRA', 'SLV', 'IND'], fijo: true, valor: () => ({ n: fmt(D.reac_res.n_paises_red) }), cifra: () => ({ m: D.reac_res.encabeza.length }), clave: () => claves('reaccion', ['#a9c6ee', '#ffc46b', '#ff8f5e', '#c9b6ff']) },
    { id: 'mujeres', s: { mujeres: true, color: 'cuidados_m' }, sin: ['m_mujeres'], color: 'cuidados', tinte: .80, ver: [2, -70, .92, 9, 0], sol: [-102, 22], noche: .24, rot: ['MEX', 'USA', 'BRA', 'COL', 'ARG', 'ESP', 'IND', 'ZAF', 'TUR'], fijo: true, valor: () => ({ n: fmt(D.muj_res.cuidados_horas_dia_mm, 1) }), cifra: () => ({ p: fmt(D.muj_res.cuidados_parte_mujeres) }), clave: () => claves('mujeres', ['#ff8cc8'], rampa(R_C, '2 h', '4 h', '6 h')) },
    { id: 'malestar', s: { salud: true, color: 'suicidio' }, sin: ['m_salud'], color: 'suicidio', tinte: .86, ver: [12, 96, .92, 9, 0], sol: [-80, 14], noche: .12, rot: ['KOR', 'IND', 'CHN', 'JPN', 'RUS', 'MNG', 'IDN', 'KAZ', 'AUS'], hasta: 2021, valor: () => ({ n: fmt(D.sui_m[Math.min(21, iy())], 1) }), cifra: () => ({ anio: Math.min(2021, est.anio) }),
      glosa: () => ({ n: fmt(D.jorn_mill) }), clave: () => claves('malestar', [], rampa(R_S, '0', dec('7,5'), '30')), serie: () => D.sui_m }
  ].sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id));
  const actual = () => est.libre || ESCENAS[est.escena];
  // el metabolismo tiene un reloj por mirada: años de emisiones, días del lodo hasta el mar, años de rupturas y años de bosque perdido
  function FO() { const e = ESCENAS[est.escena]; return e && e.id === 'metabolismo' ? est.foco : 0; }
  // el clima, también: años de calentamiento, semanas de El Niño, años de hielo y años de petróleo
  function FC() { const e = ESCENAS[est.escena]; return e && e.id === 'clima' ? est.foco : 0; }
  const KL = () => N && N.K, relojC = (i, k, min, max, ms, txt) => ({ min, get max() { return max(); }, paso: 1, ms, lee: () => est[k], pon: y => { est[k] = y; alMover(); }, txt: txt || (() => String(Math.round(est[k]))), dib: () => { if (KL()) KL().barras[i](barras); } });
  const RELOJES_C = [relojC(0, 'anioT', 1850, () => KL() ? KL().FA : 2026, 100), relojC(1, 'semana', 0, () => KL() ? KL().NS : 48, 150, () => KL() ? KL().fecha(est.semana) : ''), relojC(2, 'anioH', 1979, () => KL() ? KL().FH : 2026, 190), relojC(3, 'anioP', 1900, () => KL() ? KL().FP : 2024, 110)]; RELOJES_C[4] = RELOJES_C[3]; RELOJES_C[5] = RELOJES_C[1];
  const alMover = () => { if (N) N.relojes(); textos(); rotulosVivos(); if (est.cajon) pintarPanel(); }, anual = (k, min, max, ms, dib, color) => ({ min, max, paso: 1, ms, lee: () => est[k], pon: y => { est[k] = y; if (N && k === 'anioA') N.ponerAnioA(y); if (N && color) colorear(color, false); alMover(); }, txt: () => String(Math.round(est[k])), dib });
  const diaTxt = (d, largo) => new Date(Date.UTC(2015, 10, 5 + Math.floor(d + 1e-6))).toLocaleDateString(LANG === 'es' ? 'es' : 'en-GB', { day: 'numeric', month: largo ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' });
  const RELOJES = [anual('anioA', 1850, 2025, 95, () => { if (N) barras(N.AM.mundo.map((v, i) => [N.AM.ini + i, v]), Math.round(est.anioA), 1850, 2025, [1850, 1900, 1950, 1975, 2000, 2025]); }, 'carbono'), null,
    { min: 0, max: 63, paso: .5, ms: 95, lee: () => est.diaD, pon: d => { est.diaD = d; alMover(); }, txt: () => diaTxt(est.diaD), dib: () => { if (N) barras(Array.from({ length: 64 }, (_, i) => [i, N.kmLodo(i)]), Math.floor(est.diaD), 0, 63, [[0, diaTxt(0).slice(0, 6)], [16, diaTxt(16).slice(0, 7)], [40, diaTxt(40).slice(0, 7)], [63, diaTxt(63).slice(0, 6)]]); } },
    anual('anioR', 1960, 2026, 170, () => { if (N) barras(Array.from({ length: 67 }, (_, i) => [1960 + i, N.muertosEn(1960 + i)]), Math.round(est.anioR), 1960, 2026, [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026]); }),
    anual('anioB', 2001, 2024, 240, () => { if (N) barras(N.AM.bosque.mundo.map((v, i, a) => [2001 + i, v - (a[i - 1] || 0)]), Math.round(est.anioB), 2001, 2024, [2001, 2005, 2010, 2015, 2020, 2024]); }, 'bosque')]; RELOJES[1] = RELOJES[0];
  const estrecho = () => { const s = ESCENAS.find(s => s.id === 'rutas'); return N && N.estr[s.focos[s === ESCENAS[est.escena] ? est.foco : 0][0]]; };
  // las escenas con varias miradas pueden tener un texto para cada una: titulo_1, valor_1, cifra_1, glosa_1…
  const deFoco = (s, k) => s.focos && est.foco && s === ESCENAS[est.escena] && (TX.escenas[s.id] || {})[k + '_' + est.foco] != null ? k + '_' + est.foco : k;
  // un texto de escena: la plantilla de escenas.yml con sus variables, o el texto ya compuesto
  // versión pedagógica: los textos de escenas.pedagogica, con las mismas cifras y variables de cada escena
  const ped = () => est.ped && !est.libre ? TX.escenas.pedagogica[actual().id] : null, md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const varsDe = (s, k) => { const v = s[k] && !(s.formas && est.forma === 2) ? s[k]() : {}; return typeof v === 'object' ? v : {}; }, pon = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
  const compone = (s, k) => { const v = s[k] ? s[k]() : {}, kf = deFoco(s, k); if (kf !== k) return X(s.id + '.' + kf, { ...(typeof v === 'object' ? v : {}), ...totalIA() }).replace(/ %/g, '\u00a0%'); return (typeof v === 'string' ? v : X(s.id + '.' + k, v)).replace(/ %/g, '\u00a0%'); };

  // ---------- estado de las capas: el mismo de los paneles (S), que cada escena fija y el mapa a medida combina
  const FL = { icio: 'icio', mineria: 'mina', granero: 'granero', ia: 'ia', armas: 'armas', bases: 'bases', redes: 'redes', muros: 'muros', cocaina: 'cocaina', oro: 'oro', rutas: 'rutas', robots: 'robots', emisiones: 'emisiones', relaves: 'relaves', bosques: 'bosques', agua: 'agua', ia_comp: 'haces', calor: 'calor', nino: 'nino', hielo: 'hielo', petroleo: 'petroleo', plantas: 'plantas', hoy: 'hoy', olas: 'olas' };
  const MARCA = { criminal: ['m_criminal'], guerra: ['guerra', 'm_industria'], antag: ['clase', 'm_focos'], hambre: ['hambre', 'm_hambruna'], vivienda: ['pobreza'], riqueza: ['m_riqueza'], salud: ['m_salud'], mujeres: ['mujeres', 'm_mujeres'], imperialismo: ['m_territorios'], reaccion: ['m_posicion'], reserva: ['activo', 'latente', 'estancada', 'fluctuante'] };
  const PUNTOS = { obreros: 'luces', plus: 'plus', plus_neto: 'plus', ninguno: null };
  function capasDe(s) {
    const v = [PUNTOS[S.columnas], ...S.flujos.map(f => FL[f]), ...Object.keys(MARCA).filter(k => S[k]).flatMap(k => MARCA[k])];
    if (S.flujos.includes('mineria')) v.push('m_minas'); if (S.flujos.includes('granero')) v.push('m_nucleos'); if (S.flujos.includes('rutas')) v.push('m_estrechos'); if (S.flujos.includes('robots')) v.push('m_puertos'); if (S.flujos.includes('emisiones')) v.push('m_desastres'); if (S.flujos.includes('nino')) v.push('m_nino');
    const sin = typeof s.sin === 'function' ? s.sin() : s.sin || []; return v.filter(k => k && !sin.includes(k));
  }
  function fijarS(o) { Object.keys(MARCA).forEach(k => { S[k] = false; }); Object.assign(S, { columnas: 'ninguno', color: 'ninguno', flujos: [], linea: null, panel: null }, o); S.flujos = S.flujos.slice(); S.anio = est.anio; S.sel = est.pais; }
  function pedirDatos() { if (!hayC) return; Object.keys(MARCA).forEach(k => { if (S[k] && C.DATOS[k]) C.DATOS[k](); }); const f = { granero: 'granero', bases: 'imperialismo', redes: 'reaccion', muros: 'reaccion' }; S.flujos.forEach(k => f[k] && C.DATOS[f[k]]()); if (S.color !== 'ninguno') C.val(C.D.paises.MEX, S.color, S.anio); }
  function aplicarCapas(suave = true) {
    const v = capasDe(actual()); pedirNubes(v); if (v.some(k => NUEVAS.includes(k))) nuevas(v); for (const k in capas) capas[k].m = v.includes(k) ? 1 : 0;
    if (!actual().meses) U.uL.value = est.anio >= 2025 ? FIN : est.anio + .999;
    if (S.reserva) pedirReserva(); pedirDatos(); marcasActivas(); colorear(actual().color, suave);
  }
  // las capas de globo-capas.js: el módulo y sus datos se piden una vez; al llegar, la escena se compone de nuevo
  function nuevas(v) {
    pideN = pideN || import('./globo-capas.js' + new URL(import.meta.url).search).then(m => m.crear({ BASE, mat, capa, capas, suma, U, P, D, IDS, LUG, nube, puntos, numeros, marcas, uni, cinta, R, fmt, esc, X, LANG, nom, pct, est, altoJS, quieto, movil, normal, md, sg, mesTxt, pintarCapa, tocar: (k, l) => { tocables[k] = l; }, mirada: () => est.libre ? -1 : FO(), enBronces: () => actual().id === 'metabolismo' && est.foco === 1, papel: () => est.foco === 2 ? 'laboratorio' : 'nube' }))
      .then(n => { N = n; motor.seccion = n.SEC; N.ponerMes(est.mesR); N.relojes(); });
    pideN.then(() => N.pedir(v)).then(() => { const a = capasDe(actual()); for (const k in capas) capas[k].m = a.includes(k) ? 1 : 0; colorear(actual().color); textos(); pista(); rotular(actual()); if (est.cajon) pintarPanel(); if (est.arranca) { est.arranca = false; if (['clima', 'aceleracion'].includes(actual().id)) correrClima(); } }).catch(e => console.error(e));
  }
  const totalIA = () => { if (!N) return { a: '—', b: '—', v: '—', la: '—', lb: '—' }; const f = (p, k) => N.IA.empresas.filter(e => e.p === p && e[k]).reduce((a, e) => a + e[k], 0) / 1000; return { a: fmt(f('USA', 'inv')), b: fmt(f('CHN', 'inv')), v: fmt(f('USA', 'inv') / f('CHN', 'inv'), 1), la: fmt(f('USA', 'val') / 1000, 1), lb: fmt(f('CHN', 'val')) }; };
  // cuando llega un archivo de datos o cambia una línea del panel
  let pendiente = 0;
  function alCambiarDatos() { cancelAnimationFrame(pendiente); pendiente = requestAnimationFrame(() => { marcasActivas(); if (actual().color === 'S') colorear('S', false); rotular(actual()); if (est.cajon) pintarPanel(); }); }

  // ---------- leyenda del mapa a medida
  const COLL = { rutas: '#a9d6ff', robots: '#cfe2ff', emisiones: '#ff9a55', relaves: '#c8743a', bosques: '#c8622a', agua: '#cf8347', calor: '#e2702c', nino: '#ffb35a', hielo: '#bfe3f2', petroleo: '#ffc06a', plantas: '#ff6a2c', hoy: '#7fb6e6', ia_comp: '#9fbcff', icio: '#ff9b52', mineria: '#ff9a62', granero: '#ffcf70', ia: '#adc6ff', armas: '#ff8f5e', bases: '#ff8f5e', redes: '#ffc46b', muros: '#d9dce6', cocaina: '#e6f0ff', oro: '#f5b83d', criminal: '#ff4d5e', guerra: '#ff4a2c', antag: '#ff5c33', hambre: '#ff6a52', vivienda: '#a9dcf7', riqueza: '#f2d98a', salud: '#9cc8f0', mujeres: '#f08fc8', imperialismo: '#5bc0d9', reaccion: '#ff5a43', reserva: '#8fd08a' };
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
  const UM = LANG === 'es' ? [' M', ' mil M h'] : ['m', 'bn h'], sg = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), d), n1 = x => fmt(x, x < 10 ? 1 : 0);
  let BIL = null; const billonarios = () => { if (BIL) return; BIL = {}; json(BASE + 'data/riqueza.json').then(j => { BIL = j.billonarios; rotular(actual()); }); };
  const DATO = {
    aceleracion: k => { const m = N && N.olaDe(k, est.anioO); return m ? ((N.OL.tope[k] || []).includes(m[0]) ? '< ' : '') + m[1] : ''; },
    robots: k => N && N.RO.uso[k] ? fmt(N.RO.uso[k] / 1000) + (LANG === 'es' ? ' mil' : 'k') : '', metabolismo: k => !N ? '' : FO() === 4 ? (v => v == null ? '' : n1(v) + ' M ha')(N.bosque(k, est.anioB)) : FO() === 5 ? (v => v == null ? '' : pct(fmt(v)))(N.AM.agua.paises[k]) : N.AM.paises[k] ? fmt(N.emi(k, est.anioA)) + ' Mt' : '',
    proletariado: k => n1(P[k].o[iy()]) + UM[0], plustrabajo: k => est.forma === 2 ? BIL[k] ? fmt(BIL[k][0]) : '' : n1(P[k].pl[iy()]) + UM[1],
    transferencias: k => { const n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)]; return n ? sg(n[0], 0) + UM[1] : ''; },
    reserva: k => { const v = resDe(k); return v ? n1(v[0]) + UM[0] : ''; },
    hambre: k => { const v = ((D.hambre[k] || [])[0] || [])[Math.max(0, Math.min(19, est.anio - 2005))]; return v ? n1(v) + UM[0] : ''; },
    pobreza: k => { const v = D.pob[k]; return v ? n1(v[0][Math.max(0, Math.min(24, est.anio - 2000))]) + UM[0] : ''; },
    imperialismo: k => { const v = (D.imp[k] || [])[0]; return v == null ? '' : sg(v, 1).replace(/$/, LANG === 'es' ? ' %' : '%'); },
    mujeres: k => { const v = (D.muj[k] || [])[0]; return v == null ? '' : fmt(v, 1) + ' h'; },
    malestar: k => { const v = D.sui[k] && D.sui[k][Math.max(0, Math.min(21, est.anio - 2000))]; return v == null ? '' : fmt(v, 1); }
  };
  function rotular(s) {
    cajaR.textContent = ''; rot = []; const v = capasDe(s);
    const pon = (k, h, g0, cl) => { const e = document.createElement('span'); e.innerHTML = h; if (cl) e.className = cl; e.style.opacity = 0; cajaR.append(e); rot.push({ e, g: g0 || P[k].c, w: e.offsetWidth, h: e.offsetHeight, a: !cl }); };
    if (s.minerales) { const g = {}; D.clave.forEach(([n, [k, c]]) => { if (P[k]) (g[k] = g[k] || []).push(`${n[LANG === 'es' ? 0 : 1]} ${pct(fmt(c))}`); });
      Object.entries(g).sort((a, b) => b[1].length - a[1].length).forEach(([k, m]) => pon(k, esc(nom(k)) + m.slice(0, 3).map(x => `<small>${esc(x)}</small>`).join('') + (m.length > 3 ? `<small>${X('interfaz.y_mas', { n: m.length - 3 })}</small>` : ''))); }
    if (hayC) ['m_territorios', 'm_hambruna', 'm_focos'].forEach(k => { if (v.includes(k)) (tocables[k] || []).forEach(d => { const t = d.tipo === 'territorio' ? d.t[LANG === 'es' ? 'nombre_es' : 'nombre_en'] : d.tipo === 'hambruna' ? 'IPC 5' : d.tipo === 'china' ? 'CDM' : ''; if (t) pon(null, esc(t), [d.lat - 3, d.lng], 'lugar'); }); });
    if (N && v.includes('rutas')) [6, 4, 1, 7, 5, 2, 11, 8, 9, 12, 3].forEach(i => { const e = N.estr[i]; pon(null, `${esc(e[LANG] || e.es)}<em></em>`, [e.la, e.lo]); rot[rot.length - 1].vivo = () => fmt(e.b[N.mesI(est.mesR)]); });
    if (N && v.includes('haces') && N.haces.l) N.haces.l.slice().sort((a, b) => (b.inv || b.val) - (a.inv || a.val)).forEach(e => pon(null, `${esc(e.n)}<em>${fmt((e.inv || e.val) / 1000, (e.inv || e.val) < 1e4 ? 1 : 0)}</em>`, e.g));
    if (N && v.includes('m_desastres')) { pon(null, esc(X('metabolismo.bronces')), [FO() === 1 && !est.libre ? -32.35 : -34.5, -70.0], 'lugar'); if (FO() === 1 && !est.libre) pon(null, 'Santiago', [-34.0, -70.9], 'lugar'); }
    if (N && v.includes('relaves')) { if (FO() === 2) [[-20.206, -43.465, 'Mariana', 2015], [-20.119, -44.121, 'Brumadinho', 2019], [-19.64, -39.80, 'Regência', '']].forEach(([a, b, t, y], i) => { pon(null, `${t}<em>${y}</em>`, [a, b]); rot[rot.length - 1].izq = i === 1; }); else N.AM.relaves.filter(x => x[6] >= 80 || x[5] >= 12).sort((a, b) => (b[2] === 'BRA') - (a[2] === 'BRA') || b[6] - a[6]).forEach(x => { pon(null, `${esc(x[1].replace(/ \(.*/, ''))}, ${Math.floor(x[0])}<em>${x[6] ? fmt(x[6]) + ' ' + esc(X('metabolismo.muertos')) : fmt(x[5]) + ' M m³'}</em>`, [x[3], x[4]]); if (!est.libre) rot[rot.length - 1].si = () => x[0] <= est.anioR + 1; }); }
    if (KL() && !est.libre && s.id === 'clima') { const f = FC(), K = KL(), u = LANG === 'es' ? ' M' : 'm';
      if (f === 1) { pon(null, 'Niño 3.4<em></em>', [0, -145]); rot[rot.length - 1].vivo = () => K.valor[1]() + ' °C'; K.hambre.forEach(([k, n]) => { if (P[k]) pon(null, `${esc(nom(k))}<em>${fmt(n, 1)}${u}</em>`, P[k].c); }); }
      if (f === 5) { pon(null, `${esc(X('clima.hoy_artico'))}<em>${K.glosa.art_h}${u} km²</em>`, [71, -168]); pon(null, `Niño 3.4<em>${K.glosa.n_h} °C</em>`, [3, -140]); }
      if (f === 2) [['r01', 61, -148], ['r05', 62.5, -38], ['r03', 75.5, -66], ['r06', 64.8, -18], ['r07', 78.5, 18], ['r09', 76, 60], ['r14', 35.5, 76], ['r17', -49, -73.4], ['r19', -66, -63]].forEach(([r, a, b]) => { const g = K.regiones.find(x => x[0] === r); if (g) pon(null, `${esc(X('clima.' + r))}<em>−${fmt(g[1])} Gt</em>`, [a, b]); });
      if (f === 3) ['USA', 'SAU', 'RUS', 'IRN', 'IRQ', 'ARE', 'KWT', 'CHN', 'VEN', 'NOR', 'NGA', 'BRA', 'KAZ', 'LBY', 'MEX', 'AZE', 'CAN', 'DZA', 'AGO', 'IDN', 'GBR'].forEach(k => { if (!P[k]) return; pon(k, esc(nom(k)) + '<em></em>'); const z = rot[rot.length - 1]; z.vivo = () => { const v = K.petroleoDe(k); return v ? fmt(v, v < 10 ? 1 : 0) + ' Mt' : '—'; }; z.si = () => K.petroleoDe(k) > 0; }); }
    if (v.includes('ia')) D.ia_emp.forEach(e => pon(null, esc(e[0]), [e[1], e[2]], 'lugar'));
    if (!s.minerales && !(s.id === 'ia' && est.foco)) (s.formas && est.forma === 2 ? ['USA', 'CHN', 'IND', 'DEU', 'RUS', 'ITA', 'CAN', 'BRA', 'GBR', 'FRA', 'MEX'] : s.rot || PAISES_R).forEach(k => { if (!P[k]) return; const d = DATO[s.id] ? DATO[s.id](k) : ''; pon(k, esc(nom(k)) + (d ? `<em>${esc(d)}</em>` : '')); if (s.id === 'metabolismo' || s.id === 'aceleracion') rot[rot.length - 1].vivo = () => DATO[s.id](k); });
    rotulosVivos();
  }
  // rótulos cuya cifra cambia con el reloj de la escena
  function rotulosVivos() { for (const r of rot) if (r.vivo) { const t = r.vivo(), e = r.e.querySelector('em'); if (e && e.textContent !== t) { e.textContent = t; r.w = r.e.offsetWidth; r.h = r.e.offsetHeight; } } }
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  // lo que ocupa el texto, donde no debe haber rótulos
  let zonas = []; const medirZonas = () => { if (MARCO) return; zonas = ['titulo', 'cifra', 'formas', 'lectura', 'hoja', 'colores', 'guia'].map(i => $(i).getBoundingClientRect()).filter(r => r.width > 1 && r.height > 1).map(r => [r.left, r.top, r.right, r.bottom]); if (!est.cajon && est.pais) { const r = $('ficha').getBoundingClientRect(); zonas.push([r.left, r.top, r.right, r.bottom]); } };
  function sitioJS(la, lo, o) {
    const r = Math.PI / 180, b = [Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)], k = U.uK.value;
    if (k.x + k.y > .0005) { const i = Math.min(CH - 1, Math.max(0, Math.floor(la + 90))) * CW + (Math.floor(lo + 180) + CW) % CW, p = CARTO[1].f, q = CARTO[2].f;
      for (let j = 0; j < 3; j++) b[j] = b[j] * (1 - k.x - k.y) + p[i * 3 + j] * k.x + q[i * 3 + j] * k.y; }
    return o.set(...b).normalize();
  }
  const altoJS = (la, lo) => U.uEx.value > .01 ? altoId(idEn(la, lo)) + .004 : 0;
  function moverRotulos() {
    if (MARCO) { const v = MARCO.rotulos === false ? '0' : '1'; if (cajaR.style.opacity !== v) cajaR.style.opacity = v; }
    const W = innerWidth, H = innerHeight, tel = W < 860, puestos = (MARCO ? MARCO.zonas() : zonas).slice(), bajo = H - (MARCO ? 26 : tel ? 140 : 160); if (est.cajon && !tel) puestos.push([W - 446, 0, W, H]);
    for (const r of rot) {
      sitioJS(r.g[0], r.g[1], vA); vB.copy(cam.position).sub(vA); let ok = vA.dot(vB.normalize()) > .22 && (!r.si || r.si());
      vA.multiplyScalar(1.004 + altoJS(r.g[0], r.g[1])).project(cam); const x0 = (vA.x + 1) / 2 * W, iz = r.a && (!!r.izq || x0 + r.w > W - 10), x = x0 - (r.a ? iz ? r.w : 0 : r.w / 2), y = (1 - vA.y) / 2 * H - (r.a ? r.h + 30 : r.h / 2);
      const c = [x - 5, y - 2, x + r.w + 5, y + r.h + 2];
      if (ok && (y < 64 || y + r.h > bajo || x0 < 3 || x0 > W - 3)) ok = false; if (ok && puestos.some(p => c[0] < p[2] && c[2] > p[0] && c[1] < p[3] && c[3] > p[1])) ok = false;
      if (ok) puestos.push(c); if (r.iz !== iz) r.e.classList.toggle('iz', r.iz = iz); r.e.style.opacity = ok ? 1 : 0; r.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }

  // ---------- cámara
  // columna a un lado y globo al otro: pantallas anchas y también el teléfono acostado (las mismas medidas que en globo.css)
  const alLado = () => innerWidth >= 860 || !MARCO && innerWidth >= 600 && innerHeight <= 500;
  let vuelo = null; const DIST = () => !alLado() ? 6.6 : (est.cajon && innerWidth < 1800 ? 1.16 : 1) * (3.5 + 1.3 * Math.max(0, 1.6 - innerWidth / innerHeight));
  // inclinación y giro de la mirada: la cámara levanta la vista y el horizonte entra en cuadro
  let inc = 0, gir = 0; const mira = () => { const fo = !MARCO && actual().focos && actual().focos[est.foco], v = MARCO && MARCO.ver || fo && fo[6] && [0, 0, 0, ...fo[6]] || actual().ver || [], k = !alLado() ? .35 : est.cajon ? .6 : 1; return [(v[3] || 0) * k * Math.PI / 180, (v[4] || 0) * k * Math.PI / 180]; };
  const esf = (la, lo, d) => { const r = Math.PI / 180; return new THREE.Vector3(Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)).multiplyScalar(d); };
  const volar = (la, lo, d = DIST(), t = 1900) => { if (quieto) { cam.position.copy(esf(la, lo, d)); return; } vuelo = { a: cam.position.clone(), b: esf(la, lo, d), t0: performance.now(), t }; };
  const dibujarReloj = s => s.reloj ? s.reloj.dib() : s.meses ? dibujarPulso() : s.fijo ? 0 : dibujarSerie();
  function encuadre() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h, false); LZ.medir(); U.uPant.value.set(w * R.getPixelRatio(), h * R.getPixelRatio()); cam.aspect = w / h; U.uPx.value = R.getPixelRatio() * Math.min(1.25, h / 900 + .15);
    dibujarReloj(actual()); correr1(1); hoja();
  }
  // en pantallas anchas el globo se corre para dejar sitio al texto y, si está abierto, al panel; en el teléfono, un poco hacia arriba
  let corr = .165;
  const corrMeta = () => { if (MARCO && MARCO.corr != null) return MARCO.corr; const w = innerWidth, l = Math.min(400, w * .31); return est.cajon ? (l + (w - 430 - l) / 2) / w - .5 : .165; };
  function correr1(x) { const w = innerWidth, h = innerHeight; corr += (corrMeta() - corr) * x; if (alLado()) cam.setViewOffset(w, h, -w * corr, h * (MARCO && MARCO.alza != null ? MARCO.alza : .03), w, h); else cam.setViewOffset(w, h, 0, h * .06, w, h); cam.updateProjectionMatrix(); LZ.tono.cen.value.set(.5 + (alLado() ? corr * .7 : 0), .52); }
  addEventListener('resize', encuadre);

  // ---------- estado → página
  // la cifra rueda: cada dígito es una columna del 0 al 9 que se desplaza hasta su valor
  let forma0 = '';
  function rodar(v) {
    const [, n, u] = /^([−+$\-\d.,–\s]*)(.*)$/.exec(v), f = n.replace(/\d/g, '0'), o = $('odo'); $('leida').textContent = v; $('unidad').textContent = u;
    if (f !== forma0) { forma0 = f; o.innerHTML = [...n.trimEnd()].map(c => /\d/.test(c) ? `<span class="d"><i>${'0123456789'.replace(/./g, '$&<br>')}</i></span>` : `<span>${c === ' ' ? '&nbsp;' : c}</span>`).join(''); void o.offsetWidth; }
    const g = [...n].filter(c => /\d/.test(c)); o.querySelectorAll('.d i').forEach((e, i) => { e.style.setProperty('--n', g[i]); e.style.transitionDelay = i * 45 + 'ms'; });
  }
  // el tablero: las cifras de todas las escenas a la vez, que cambian cuando corre el tiempo
  const tablero = () => ESCENAS.forEach(s => { const e = $('n-' + s.id), v = compone(s, 'valor'); if (e.textContent !== v) e.textContent = v; });
  function textos() {
    const s = actual(), p = ped(), f2 = s.formas && est.forma === 2, pf = (k, q = k) => !p || !s.focos || !est.foco ? null : p[k + '_' + est.foco] != null ? pon(p[k + '_' + est.foco], varsDe(s, q === 'glosa' ? 'glosa' : 'cifra')) : deFoco(s, 'valor') !== 'valor' && deFoco(s, q) !== q ? compone(s, q) : null;
    $('titulo').textContent = p ? (f2 ? p.titulo_2 : pf('titulo') ?? p.titulo) : s.titulo ? s.titulo() : X(s.id + '.' + deFoco(s, 'titulo')); const v = compone(s, 'valor'); const cf = p && !f2 ? pf('cifra') ?? pon(p.cifra, varsDe(s, 'cifra')) : compone(s, 'cifra'); $('cifra').hidden = !(v || cf); rodar(v); $('que').textContent = cf; tablero(); dibujarReloj(s);
    const g = compone(s, 'glosa'); if (p) $('glosa').innerHTML = s.formas && est.forma ? md(p['texto_' + est.forma]) : pf('texto', 'glosa') != null ? md(pf('texto', 'glosa')) : pon(p.texto, varsDe(s, 'glosa'));   // «texto» ya llega convertido de Markdown
     else if (s.html) $('glosa').innerHTML = g; else $('glosa').textContent = g;
    $('pista').hidden = $('mas').hidden = !p; if (p) { const gv = varsDe(s, 'glosa'), a = $('mas').dataset.id === s.id; $('pista').textContent = p.pista; if (!a) { $('mas').dataset.id = s.id; $('pensar').innerHTML = `<b>${esc(X('interfaz.pensar'))}</b>${md(p.pensar)}`; $('lejos').innerHTML = `<summary>${esc(X('interfaz.lejos'))}</summary><p>${md(pon(p.lejos, gv))}</p>`; $('lejos').open = false; $('lectura').scrollTop = 0; } } $('clave').innerHTML = s.clave();
    $('anio').textContent = s.reloj ? s.reloj.txt() : s.meses ? mesTxt(est.mes, true) : est.anio; $('regla').value = s.reloj ? s.reloj.lee() : s.meses ? est.mes : est.anio;
    requestAnimationFrame(hoja); $('formas').hidden = !s.formas && !s.focos; botones(s); document.querySelectorAll('#formas button').forEach((x, i) => x.setAttribute('aria-pressed', i === (s.focos ? est.foco : est.forma))); { const f = $('formas'), x = f.querySelector('[aria-pressed=true]'), k = s.id + est.foco; if (x && f.scrollWidth > f.clientWidth && f.dataset.v !== k) { f.dataset.v = k; f.scrollLeft = x.offsetLeft - (f.clientWidth - x.offsetWidth) / 2; } }
  }
  // cómo está hecha la imagen de cada capa: lo observado, lo calculado y lo que no se ve (contenido/globo.yml). Abierto donde cabe; si no, plegado
  function costura(tel) {
    const s = actual(), t = TX.escenas[s.id], hay = !est.libre && t && t.observado, ver = est.costura ?? (!tel && !est.cajon && !ped() && est.paso == null && innerHeight > 800), d = $('costura'), b = $('b-costura');
    b.hidden = !hay; d.hidden = !hay || !ver; if (!hay) return; b.textContent = X('interfaz.costura'); b.setAttribute('aria-expanded', ver);
    if (d.dataset.id !== s.id) { d.dataset.id = s.id; d.innerHTML = ['observado', 'calculado', 'invisible'].map(k => `<dt>${esc(X('interfaz.' + k))}</dt><dd>${esc(t[k])}</dd>`).join(''); }
  }
  // el texto y la leyenda: en pantallas anchas, el texto a la izquierda y la leyenda aparte, abajo a la derecha; en el teléfono, una hoja con fondo propio
  // que se puede ocultar para ver el globo, con la leyenda plegada. Si algo no cabe, la clase «sigue» lo señala con una flecha.
  function hoja() {
    if (MARCO) return; const tel = innerWidth < 861, baja = !tel && innerHeight <= 760, ley = (est.leyenda ?? (!tel && !est.cajon && !ped())) && !(baja && est.costura), tx = est.texto !== false || !tel, L = $('lectura'), H = $('hoja');
    document.body.classList.toggle('sin-texto', !tx); $('clave').hidden = !ley; $('colores').hidden = !$('clave').innerHTML && $('mas').hidden; $('b-clave').hidden = !$('clave').innerHTML; $('b-clave').textContent = X('interfaz.leyenda'); $('b-clave').setAttribute('aria-expanded', ley); costura(tel); $('b-hoja').textContent = X(tx ? 'interfaz.ocultar_texto' : 'interfaz.leer_texto'); $('b-hoja').setAttribute('aria-expanded', tx);
    const tope = Math.max(...['titulo', 'cifra', 'formas'].map(i => $(i).getBoundingClientRect().bottom)); document.documentElement.style.setProperty('--tope', Math.round(tope) + 'px');
    const q = tel ? H : L; (tel ? L : H).classList.remove('sigue'); [q, $('colores')].forEach(e => e.classList.toggle('sigue', e.scrollHeight - e.scrollTop - e.clientHeight > 8)); medirZonas();
  }
  // los botones de la escena: las tres superficies del plustrabajo, o los lugares y miradas de las que tienen focos
  function botones(s) { const k = s.focos ? s.id : 'formas'; if (botones.k === k) return; botones.k = k; const f = $('formas'); f.classList.toggle('focos', !!s.focos);
    f.innerHTML = (s.focos || [0, 1, 2]).map((x, i) => `<button type="button">${esc(s.focos ? X(`${s.id}.foco_${i}`) : X('interfaz.forma_' + i))}</button>`).join(''); f.querySelectorAll('button').forEach((b, i) => { b.onclick = () => s.focos ? foco(i) : forma(i); }); }
  function foco(i) { const s = ESCENAS[est.escena], f = s.focos[i]; if (reloj) parar(); est.foco = i; est.arranca = s.id === 'clima'; if (typeof s.s === 'function') { fijarS(s.s()); aplicarCapas(); } if (s.id === 'metabolismo') { if (i === 1) est.anioA = 2025; if (N) { N.ponerAnioA(est.anioA); N.relojes(); } } pista(); textos(); rotular(s); if (est.cajon) pintarPanel(true); O.autoRotate = !quieto && f[3] > .8; O.minDistance = f[3] < .5 ? 1.26 : 1.42; volar(f[1], f[2], Math.max(O.minDistance, f[3] < .5 && innerWidth < 860 ? 1.95 : DIST() * f[3])); if (s.id === 'metabolismo' && i === 2 && !quieto) $('tocar').onclick(); }
  // cada mirada del clima recorre su historia al abrirse, desde el primer dato hasta el último
  function correrClima() { const q = actual().reloj; if (quieto || actual().fijo || est.paso != null) return; q.pon(q.min); pista(); $('tocar').onclick(); }
  function pista() {   // qué recorre el reloj en cada escena: años, meses o nada
    const s = actual(), r = $('regla'); $('tiempo').className = s.fijo ? 'fijo' : s.meses || s.reloj && s.reloj.paso < 1 ? s.reloj && s.reloj.paso === .5 ? 'meses dias' : 'meses' : 'serie'; $('fijo').textContent = s.fijo ? X(s.id + '.' + deFoco(s, 'fijo'), s.id === 'clima' && KL() ? KL().glosa : {}) : '';
    if (s.reloj) { r.min = s.reloj.min; r.max = s.reloj.max + 1e-6; r.step = s.reloj.paso; r.value = s.reloj.lee(); }
    else if (s.meses) { r.min = 2018; r.max = FIN; r.step = 1 / 12; } else { r.min = s.desde || 2000; r.max = s.hasta || 2025; r.step = 1; if (est.anio < r.min || est.anio > r.max) { est.vuelta = est.anio; ponerAnio(Math.max(+r.min, Math.min(+r.max, est.anio))); } }
    dibujarReloj(s);
  }
  // la línea de tiempo: una columna por año con la cifra de la escena (o la del país elegido); se encienden hasta el año a la vista
  const suma1 = v => v == null ? null : Array.isArray(v) ? v[0] : typeof v === 'object' ? Object.values(v).reduce((a, b) => a + b, 0) : v;
  function serieDe(s) { const v = est.pais && s.serieP ? s.serieP(est.pais) : est.pais ? P[est.pais][S.columnas === 'obreros' ? 'o' : 'pl'] : s.serie ? s.serie() : D.mundo[S.columnas === 'plus' ? 'plus' : 'obreros']; return Array.isArray(v) ? v.map((x, i) => [2000 + i, x]) : Object.entries(v).map(([k, x]) => [+k, suma1(x)]); }
  function dibujarSerie() {
    const k = $('pulso'), w = k.clientWidth, h = k.clientHeight, z = Math.min(2, devicePixelRatio), s = actual(); if (!w) return; if (k.width !== w * z || k.height !== h * z) { k.width = w * z; k.height = h * z; } const x = k.getContext('2d'); x.setTransform(z, 0, 0, z, 0, 0); x.clearRect(0, 0, w, h);
    const r = $('regla'), a0 = +r.min, a1 = +r.max, v = serieDe(s).filter(([a, y]) => y != null && a >= a0 && a <= a1), m = Math.max(...v.map(a => a[1])), paso = (w - 16) / Math.max(1, a1 - a0), X = a => 8 + (a - a0) * paso, H = h - 19, an = Math.max(2, paso - 3);
    v.forEach(([a, y]) => { const q = Math.max(1.5, y / m * (H - 6)), si = a <= est.anio, ya = a === est.anio, g = x.createLinearGradient(0, H - q, 0, H); const x0 = Math.max(0, X(a) - an / 2), an1 = Math.min(w, X(a) + an / 2) - x0;
      g.addColorStop(0, ya ? 'rgba(255,226,170,.95)' : si ? 'rgba(233,207,155,.46)' : 'rgba(160,172,190,.17)'); g.addColorStop(1, ya ? 'rgba(233,207,155,.30)' : si ? 'rgba(233,207,155,.07)' : 'rgba(160,172,190,.03)');
      x.fillStyle = g; x.fillRect(x0, H - q, an1, q); x.fillStyle = ya ? '#fff3d6' : si ? 'rgba(233,207,155,.95)' : 'rgba(160,172,190,.42)'; x.fillRect(x0, H - q, an1, 1.2); });
    x.font = '12.5px Plex, sans-serif'; x.textBaseline = 'bottom'; const cada = paso * 5 < 44 ? 10 : 5; for (let a = a0; a <= a1; a++) if (a === a0 || a === a1 || (a % cada === 0 && a - a0 > cada * .5 && a1 - a > cada * .5)) { x.textAlign = a === a0 ? 'left' : a === a1 ? 'right' : 'center'; x.fillStyle = a === est.anio ? '#ece7da' : 'rgba(169,165,152,.8)'; x.fillText(a, a === a0 ? 0 : a === a1 ? w : X(a), h); }
  }
  // barras de un reloj propio: v = [[posición, valor]], con el mes o el año a la vista encendido
  function barras(v, ya, a0, a1, marcas, ref) {
    const k = $('pulso'), w = k.clientWidth, h = k.clientHeight, z = Math.min(2, devicePixelRatio); if (!w || !v.length) return; k.width = w * z; k.height = h * z; const x = k.getContext('2d'); x.scale(z, z);
    const Xp = a => 8 + (a - a0) / (a1 - a0) * (w - 16), H = h - 19, m = Math.max(ref || 0, ...v.map(q => q[1] || 0)), an = Math.max(1, (w - 16) / v.length - (w / v.length > 5 ? 2 : .6));
    for (const [a, y] of v) { if (y == null) continue; const q = Math.max(1, y / m * (H - 6)), si = a <= ya + 1e-6, es = Math.abs(a - ya) < (a1 - a0) / v.length / 2; x.fillStyle = es ? '#fff3d6' : si ? 'rgba(233,207,155,.50)' : 'rgba(160,172,190,.18)'; x.fillRect(Xp(a) - an / 2, H - q, an, q); }
    if (ref) { x.strokeStyle = 'rgba(236,231,218,.45)'; x.setLineDash([3, 4]); x.beginPath(); const y = H - ref / m * (H - 6); x.moveTo(8, y); x.lineTo(w - 8, y); x.stroke(); x.setLineDash([]); }
    x.font = '12.5px Plex, sans-serif'; x.textBaseline = 'bottom'; x.fillStyle = 'rgba(169,165,152,.9)'; let fin = -99; const ult = marcas[marcas.length - 1]; marcas.forEach((q, i) => { const a = Array.isArray(q) ? q[0] : q, c = i ? Math.min(w - 14, Xp(a)) : 14; if (c - fin < 36 || i < marcas.length - 1 && Xp(Array.isArray(ult) ? ult[0] : ult) - c < 36) return; fin = c; x.textAlign = 'center'; x.fillText(Array.isArray(q) ? q[1] : a, c, h); });
  }
  function dibujarEstrecho() { const e = estrecho(); if (e) barras(e.b.map((b, i) => [N.RU.ini + i / 12, b]), est.mesR, N.RU.ini, N.FIN, [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026], e.b23); }
  function ponerAnio(y) {
    est.anio = S.anio = y; ponerLuces(); flujosAnio(y); granero(y); armas(y); espigas(y); aplicarCapas(false); textos(); if (est.pais) ficha(est.pais); if (est.cajon) pintarPanel();
  }
  let mesV = -1;
  $('regla').addEventListener('input', () => { est.vuelta = 0; });
  function ponerMes(m) {
    est.mes = Math.max(2018, Math.min(FIN, m)); U.uL.value = est.mes; const v = Math.floor(est.mes * 12 + .01); if (v === mesV) return; mesV = v;
    const y = Math.min(2025, Math.floor(est.mes + .02)); if (y !== est.anio) { est.anio = S.anio = y; colorear('e', false); if (est.cajon) pintarPanel(); } textos();
  }
  // tira de la lucha de clases: cada raya es un episodio; altura según los participantes
  function dibujarPulso() {
    const k = $('pulso'), w = k.clientWidth, h = k.clientHeight, z = Math.min(2, devicePixelRatio); if (!w) return; k.width = w * z; k.height = h * z; const x = k.getContext('2d'); x.scale(z, z);
    const X = t => 8 + (t - 2018) / (FIN - 2018) * (w - 16), H = h - 19, col = ['rgba(150,160,165,.34)', '#ff5c33', '#ffa82e'];
    [0, 1, 2].forEach(g => EPIS.forEach((e, i) => { if (e[6] !== g) return; const a = 4 + Math.min(1, Math.sqrt((e[4] || 1e4) / 5e6)) * (H - 12); x.globalAlpha = e[2] <= est.mes ? 1 : .32; x.fillStyle = col[g]; x.fillRect(X(e[2]) + (i % 3 - 1) * 1.6, H - a, 1.4, a); })); x.globalAlpha = 1;
    x.fillStyle = 'rgba(160,172,190,.3)'; x.fillRect(0, H, w, 1); x.fillStyle = '#ece7da'; F.forEach(f => { x.beginPath(); x.arc(X(f.ini), 3, 2, 0, 7); x.fill(); });
    x.font = '12.5px Plex, sans-serif'; x.textBaseline = 'bottom'; x.fillStyle = 'rgba(169,165,152,.9)'; const sal = Math.ceil(38 / ((w - 16) / (FIN - 2018))); for (let a = 2018; a < FIN; a += sal) { x.textAlign = a === 2018 ? 'left' : 'center'; x.fillText(a, a === 2018 ? 0 : X(a), h); }
  }

  // ---------- fotografías: una tarjeta unida por un hilo a su epicentro
  const porClave = l => Object.fromEntries((l || []).map(x => [x.clave, x])), TF = porClave(TX.escenas.fotos), TE = porClave(TX.escenas.episodios);
  const txF = (f, k) => (TF[f.k] || {})[k] || '', pieDe = f => txF(f, 'pie'), nomE = e => (TE[e[12]] || {}).nombre || e[LANG === 'es' ? 8 : 11];
  F.forEach(f => { f.e = EPIS[f.ep]; f.img = new Image(); f.img.decoding = 'async'; const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.setAttribute('aria-label', X('interfaz.ver_foto') + pieDe(f)); b.onclick = () => { est.guia = true; parar(); abrir(f); }; $('pines').append(b); f.b = b; });
  const cargarFotos = () => MARCO || F.forEach(f => { if (!f.img.src) { f.img.src = `${FIG}fotos/${f.k}.jpg`; f.b.style.backgroundImage = `url(${FIG}fotos/${f.k}.jpg)`; } });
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
  const pant = (la, lo) => { sitioJS(la, lo, vA); vB.copy(cam.position).sub(vA); const ok = vA.dot(vB.normalize()); vA.multiplyScalar(1.004 + altoJS(la, lo)).project(cam); return [(vA.x + 1) / 2 * innerWidth, (1 - vA.y) / 2 * innerHeight, ok]; };
  function seguir() {
    const en = !!actual().meses, W = innerWidth, H = innerHeight, oc = [], tel = W < 860; $('pines').hidden = $('avisos').hidden = !en; if (!en) return;
    let c = null;
    if (est.foto) { const [x, y, ok] = pant(est.foto.e[0], est.foto.e[1]), k = $('foto'), w = k.offsetWidth, h = k.offsetHeight; let X, Y;
      if (tel) { X = 16; Y = H - 112 - h; } else { X = Math.min(W - w - (est.cajon ? 454 : 24), x + 84); Y = Math.max(20, Math.min(H - h - 130, y - h * .62)); }
      k.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; c = [X, Y, X + w, Y + h];
      $('hilo').innerHTML = ok > .05 ? (tel ? `<path d="M${x},${y}V${Y}"/>` : `<path d="M${x},${y}L${X - 26},${Y + 40}H${X}"/>`) + `<circle cx="${x}" cy="${y}" r="4"/>` : ''; oc.push([x - 26, y - 26, x + 26, y + 26], c); }
    const choca = q => oc.some(p => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
    if (!tel) { if (MARCO) oc.push(...MARCO.zonas()); else { const m = $('texto').getBoundingClientRect(); oc.push([m.left, m.top, m.right, m.bottom]); } }
    if (!MARCO) for (const f of [...F].reverse()) { const [x, y, ok] = pant(f.e[0], f.e[1]), q = [x - 19, y - 58, x + 19, y - 20]; const v = f !== est.foto && est.mes >= f.ini - .001 && ok > .25 && q[1] > (tel ? 130 : 10) && y < H - 130 && !choca(q); if (v) oc.push(q); f.b.classList.toggle('ver', v); f.b.tabIndex = v ? 0 : -1; if (ok > 0) f.b.style.transform = `translate(${(x - 22).toFixed(1)}px,${(y - 61).toFixed(1)}px)`; }
    const nac = EPIS.filter(e => e[6] && e[8] && est.mes >= e[2] - .001 && est.mes - e[2] < .34 && !(est.foto && est.foto.e === e)).sort((a, b) => b[2] - a[2] || (b[4] || 0) - (a[4] || 0));
    let i = 0; for (const s of avisos) { let puesto = false; while (nac[i] && !puesto) { const e = nac[i++], [x, y, ok] = pant(e[0], e[1]); if (ok < .2) continue; const t = `${esc(nomE(e))}<small>${esc(nom(e[9]))}${e[4] ? ', ' + esc(gente(e[4])) : ''}</small>`; if (s.t !== t) { s.innerHTML = t; s.t = t; s.w = s.offsetWidth; } const q = [x + 12, y - 14, x + 16 + s.w, y + 26]; if (choca(q) || q[2] > W - 4 || (tel && (y < 130 || y > H - 330))) continue; oc.push(q); s.style.transform = `translate(${(x + 14).toFixed(1)}px,${(y - 12).toFixed(1)}px)`; puesto = true; } s.style.opacity = puesto ? 1 : 0; if (!puesto) s.t = ''; }
  }
  // recorrido: el tiempo avanza y se detiene en cada fotografía
  let ultMes = 2018;
  function andar(dt) {
    if (!est.corre) return;
    if (est.foto) { if (performance.now() - desdeFoto < 5600) return; const g = est.foto, sig = F.find(f => f.ini === g.ini && F.indexOf(f) > F.indexOf(g)); if (sig) return abrir(sig); abrir(null); }
    ultMes = est.mes; ponerMes(est.mes + dt * 1.7 / 12);
    const f = !MARCO && F.find(f => f.ini > ultMes + 1e-6 && f.ini <= est.mes + 1e-6); if (f && !(est.pausaFoto === f)) { ponerMes(f.ini); return abrir(f); }
    if (est.mes >= FIN) { parar(); if (!MARCO) volar(14, 8); }
  }
  let franja = null;
  function mostrar(mover, suave = true) {   // dibuja la escena, el mapa a medida o el paso del recorrido
    const s = actual(), tx = $('texto'); tx.classList.remove('cambia'); void tx.offsetWidth; if (mover) tx.classList.add('cambia'); document.body.classList.toggle('paso', est.paso != null); document.body.classList.toggle('libre', !!est.libre); document.body.classList.toggle('ped', !!ped()); $('b-ped').setAttribute('aria-pressed', est.ped); guiar(); $('volver').hidden = !est.libre || est.paso != null;
    ESCENAS.forEach((e, j) => { const b = $('e-' + e.id), si = j === est.escena && !est.libre; if (!b) return; b.setAttribute('aria-current', si); if (si) { const g = b.closest('.grupo'); RAIZ.querySelectorAll('#escenas .grupo').forEach(x => x.classList.toggle('aqui', x === g)); if (franja) franja.ver(b); } });
    ponerLuces(); aplicarCapas(suave); pista(); textos(); rotular(s); if (est.cajon) { mandos(); pintarPanel(true); }
    if (s.meses) { cargarFotos(); mesV = -1; if (quieto) ponerMes(FIN); else { ponerMes(est.mes >= FIN ? 2018 : est.mes); correr(); } }
    if (mover && s.ver) volar(s.ver[0], s.ver[1], DIST() * (s.ver[2] || 1));
  }
  // Anterior y Siguiente: sirven al recorrido y a la versión pedagógica
  function guiar() {
    const p = ped(), i = est.escena, t = ESCENAS.length; $('guia').hidden = !p && est.paso == null; $('g-salir').hidden = !!p; $('g-ant').textContent = p ? X('interfaz.anterior') : T('recorrido.anterior');
    if (p) { $('g-paso').textContent = X('interfaz.pista_paso', { n: i + 1, t }); $('g-ant').disabled = !i; $('g-sig').textContent = X('interfaz.' + (i === t - 1 ? 'al_principio' : 'siguiente')); }
  }
  const nombres = () => ESCENAS.forEach(s => { $('t-' + s.id).textContent = est.ped ? TX.escenas.pedagogica[s.id].nombre : X(s.id + '.nombre'); });
  function pedagogica(si) { est.ped = si; nombres(); if (si && est.cajon) cajon(est.cajon); escena(est.escena); }
  function escena(i, mover = true) {
    if (reloj || est.corre) parar(); if (est.foto) abrir(null); est.foco = 0; O.minDistance = 1.42; if (actual().meses && !ESCENAS[i].meses) est.anio = 0; est.libre = null; est.paso = null; est.escena = i; est.arranca = ['clima', 'aceleracion'].includes(ESCENAS[i].id); est.forma = ESCENAS[i].formas ? est.forma : 0;
    const s = ESCENAS[i]; fijarS(typeof s.s === 'function' ? s.s() : s.s); if (!est.anio) ponerAnio(2025);
    if (est.vuelta) { const y = est.vuelta; est.vuelta = 0; ponerAnio(y); }
    mostrar(mover); if (Q0.f) Q0.f(2700); const h = '#' + (est.ped ? 'ped/' : '') + s.id; if (!MARCO && location.hash !== h) try { history.replaceState(null, '', h); } catch (e) { /* sin historial */ }
  }
  function forma(i) { est.forma = i; if (i === 2) billonarios(); const s = ESCENAS[est.escena]; fijarS(typeof s.s === 'function' ? s.s() : s.s); textos(); rotular(s); if (est.cajon) pintarPanel(true); if (i === 0) volar(s.ver[0], s.ver[1], DIST() * s.ver[2]); if (i === 2) volar(16, -52); if (i === 1) volar(22, 82); }

  $('escenas').innerHTML = TEMARIO.map(([g, l]) => `<div class="grupo" role="group" aria-labelledby="g-${g}"><button type="button" class="tema" id="g-${g}" data-ir="${l[0]}">${esc(X('grupos.' + g))}</button><div class="fila">${l.map(k => `<button type="button" id="e-${k}"><span id="t-${k}"></span><span class="n" id="n-${k}"></span></button>`).join('')}</div></div>`).join('');
  $('escenas').querySelectorAll('.tema').forEach(b => { b.onclick = () => escena(ORDEN.indexOf(b.dataset.ir)); });
  ESCENAS.forEach((s, i) => { $('e-' + s.id).onclick = () => escena(i); });
  if (!MARCO && window.deslizar) franja = window.deslizar($('escenas'), { rueda: true });   // se toma con el mouse y se lleva de la primera escena a la última

  // ---------- mapa a medida: cualquier combinación de flujos, marcas, puntos y colores
  function libre(o = {}) {
    if (reloj || est.corre) parar(); if (est.foto) abrir(null); if (actual().meses) { est.anio = S.anio = 2025; flujosAnio(2025); granero(2025); armas(2025); espigas(2025); }
    S.panel = null; est.forma = 0;
    const n = () => S.flujos.length + Object.keys(MARCA).filter(k => S[k]).length;
    est.libre = Object.assign({ id: 'libre', color: 'S', tinte: S.flujos.length ? .64 : .82, titulo: () => X('interfaz.libre'), valor: () => '', cifra: () => { const k = n(); return k ? k === 1 ? X('interfaz.libre_cifra_una') : X('interfaz.libre_cifra', { n: k }) : X('interfaz.libre_cifra_cero'); }, glosa: () => X('interfaz.libre_glosa'), clave: leyendaS, minerales: S.flujos.includes('mineria') }, o);
    S.sel = est.pais;
  }
  const COLORES = Object.keys(TX.mandos).filter(k => k.startsWith('color_') && k !== 'color_ninguno').map(k => k.slice(6));
  const TEMAS = [['e', 'densidad', 'minutos', 'icio'], ['renta', 'gasto'], ['kcal', 'subalimentacion', 'inseguridad', 'agudo', 'desnutricion'], ['pobreza', 'pobreza830', 'sobrecarga', 'sinhogar'], ['riq1', 'riq50', 'ing10'], ['suicidio', 'suicidio_h', 'suicidio_m', 'jornadas49'], ['cuidados_m', 'cuidados_razon', 'trata', 'homicidio_m', 'violencia_pareja', 'prostitucion'], ['renta_primaria', 'servicio_deuda', 'efectivos', 'nuclear', 'bloques', 'sanciones'], ['reaccion_pos', 'reaccion_esc', 'democracia_d', 'refugiados_origen', 'refugiados_asilo'], ['huelgas', 'protestas', 'revueltas']];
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
  function pintarPanel(arriba) { cancelAnimationFrame(nPanel); nPanel = requestAnimationFrame(() => { if (est.cajon !== 'panel' || !hayC) return; S.sel = est.pais; S.anio = est.anio; S.rotulo = actual().fijo ? '' : actual().reloj ? actual().reloj.txt() : est.anio; C.panel(); if (arriba) $('panel').scrollTop = 0; }); }
  function cajon(cual) {
    est.cajon = est.cajon === cual ? '' : cual; document.body.classList.toggle('cajon', !!est.cajon); $('cajon').hidden = !est.cajon; $('panel').hidden = est.cajon !== 'panel'; $('capas').hidden = est.cajon !== 'capas';
    ['panel', 'capas'].forEach(k => { $('b-' + k).setAttribute('aria-expanded', est.cajon === k); $('p-' + k).setAttribute('aria-selected', est.cajon === k); });
    if (est.cajon === 'panel') pintarPanel(true); if (est.cajon === 'capas') listo.then(mandos); $('ficha').hidden = !est.pais || !!est.cajon; hoja();
    if (!est.foto && innerWidth >= 860) { const d = (vuelo ? vuelo.b : cam.position).clone().setLength(Math.max(O.minDistance, DIST() * (actual().focos ? actual().focos[est.foco][3] : actual().ver && actual().ver[2] || 1))); if (quieto) cam.position.copy(d); else vuelo = { a: cam.position.clone(), b: d, t0: performance.now(), t: 700 }; }
  }
  ['panel', 'capas'].forEach(k => { $('b-' + k).onclick = () => cajon(k); $('p-' + k).onclick = () => { if (est.cajon !== k) cajon(k); }; });
  $('b-clave').onclick = () => { est.leyenda = $('clave').hidden; if (est.leyenda && innerHeight <= 760) est.costura = false; hoja(); }; $('b-costura').onclick = () => { est.costura = $('costura').hidden; hoja(); }; $('b-hoja').onclick = () => { est.texto = est.texto === false; hoja(); }; ['lectura', 'hoja', 'colores'].forEach(i => $(i).addEventListener('scroll', hoja, { passive: true })); $('lejos').addEventListener('toggle', hoja); document.fonts?.ready.then(hoja);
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
  $('tocar').onclick = () => { if (reloj || est.corre) return parar(); if (actual().meses) return correr(); const r = $('regla'), q = actual().reloj; if (q) { if (q.lee() >= q.max - 1e-6) q.pon(q.min); reloj = setInterval(() => { q.pon(Math.min(q.max, q.lee() + q.paso)); if (q.lee() >= q.max - 1e-6) parar(); }, q.ms); return rotulo(); } if (est.anio >= +r.max) ponerAnio(+r.min); reloj = setInterval(() => { ponerAnio(est.anio + 1); if (est.anio >= +r.max) parar(); }, 750); rotulo(); };
  $('regla').oninput = e => { parar(); if (est.foto) abrir(null); actual().reloj ? actual().reloj.pon(+e.target.value) : actual().meses ? ponerMes(+e.target.value) : ponerAnio(+e.target.value); };

  // ---------- país bajo el cursor (también con los países levantados o la esfera deformada)
  const ray = new THREE.Raycaster(), esfera = new THREE.Sphere(new THREE.Vector3(), 1), m2 = new THREE.Vector2();
  function paisEn(x, y) {
    ray.setFromCamera(m2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); const k = U.uK.value, gd = 180 / Math.PI; esfera.radius = k.x + k.y > .001 ? 1 : U.uRe.value; if (!ray.ray.intersectSphere(esfera, vA)) return 0;
    if (k.x + k.y <= .001) { const d = ray.ray.direction, p = vA.clone(); for (let i = 0; i < 240; i++) { const r = p.length(), id = idEn(Math.asin(p.y / r) * gd, Math.atan2(p.x, p.z) * gd); if (r < 1 + (id ? altoId(id) + .003 : 0)) return id; if (r > esfera.radius + .01) return 0; p.addScaledVector(d, .0045); } return 0; }
    let la = Math.asin(vA.y) * gd, lo = Math.atan2(vA.x, vA.z) * gd;
    if (k.x + k.y > .5) { const f = (k.x > k.y ? CARTO[1] : CARTO[2]).f; let mj = -2, mi = 0; for (let i = 0; i < f.length; i += 3) { const d = f[i] * vA.x + f[i + 1] * vA.y + f[i + 2] * vA.z; if (d > mj) { mj = d; mi = i / 3; } } la = Math.floor(mi / CW) - 89.5; lo = mi % CW - 179.5; }
    return idEn(la, lo);
  }
  function ficha(k) {
    if (k && est.foto) { parar(); abrir(null); }
    const antes = est.pais; est.pais = S.sel = k; $('ficha').hidden = !k || !!est.cajon; if (antes !== k) { if (est.cajon) pintarPanel(true); if (!actual().meses && !actual().fijo && !actual().reloj) dibujarSerie(); } document.body.classList.toggle('ficha', !!k); U.uSel.value = k ? P[k].i : 0; if (!k) { requestAnimationFrame(medirZonas); return; }
    const p = P[k], y = iy(), n = (D.icio_neto[k] || {})[anioDe(D.icio, est.anio)], mx = Math.max(...p.pl), trazo = p.pl.map((v, i) => `${i / 25 * 230},${50 - v / mx * 46}`);
    const f = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const u = LANG === 'es' ? [' M', ' mil M h'] : ['m', 'bn h'], may = t => t.charAt(0).toUpperCase() + t.slice(1);
    $('ficha').innerHTML = `<button id="cerrar" type="button" aria-label="${X('interfaz.cerrar')}">×</button><h2>${esc(nom(k))}</h2><dl>` + f(may(T('panel.obreros')), fmt(p.o[y], p.o[y] < 10 ? 1 : 0) + u[0]) + f(may(T('panel.plus')), fmt(p.pl[y], p.pl[y] < 10 ? 1 : 0) + u[1]) +
      f(may(T('panel.e')), fmt(p.e[y], 2)) + f(may(T('panel.parte')), pct(fmt(p.pl[y] / D.mundo.plus[y] * 100, 1))) + (n ? f(may(T('panel.transferencia_comercio')) + ` (${T('panel.' + (n[0] < 0 ? 'cede' : 'recibe'))})`, fmt(Math.abs(n[0]), 1) + u[1]) : '') + (esReserva() && resDe(k) ? f(may(T('reserva.fila')), n1(resDe(k, 0)[0]) + u[0]) + f(may(T('reserva.fila_cien')), fmt(resDe(k, 0)[1])) : '') +
      `</dl><svg viewBox="0 0 230 52" preserveAspectRatio="none" aria-hidden="true"><polyline points="${trazo.join(' ')}" fill="none" stroke="#e9cf9b" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line x1="${y / 25 * 230}" x2="${y / 25 * 230}" y1="0" y2="52" stroke="#a9a598" vector-effect="non-scaling-stroke"/></svg><small>${esc(may(T('panel.plus')))}, 2000–2025</small><button id="ficha-mas" type="button">${X('interfaz.ficha')}</button>`;
    requestAnimationFrame(medirZonas);
    $('ficha-mas').onclick = () => cajon('panel');
    $('cerrar').onclick = () => ficha(null);
  }
  function elegir(k, vol) { ficha(P[k] ? k : null); if (k && P[k] && vol) { O.autoRotate = false; est.guia = false; volar(P[k].c[0], P[k].c[1], DIST() * .8, 1300); } if (!k) volar(...(actual().ver || [22, 78]).slice(0, 2)); }
  // qué hay bajo el cursor: una marca, un arco o un país
  let arcosC = { k: '', l: [] };
  function arcosVivos() {
    const k = [S.flujos.join(), est.anio, est.pais, est.libre ? 1 : 0].join('|'); if (arcosC.k === k) return arcosC.l;
    const l = S.flujos.flatMap(m => C.arcosModo(m)).map(d => { const A = sitioJS(d.startLat, d.startLng, new THREE.Vector3()).clone(), B = sitioJS(d.endLat, d.endLng, new THREE.Vector3()).clone(), w = Math.acos(Math.max(-.9999, Math.min(.9999, A.dot(B)))); return { d, A, B, w, ha: altoJS(d.startLat, d.startLng), hb: altoJS(d.endLat, d.endLng) }; }).filter(a => a.w > .01);
    arcosC = { k: l.length ? k : '', l }; return l;
  }
  function bajoCursor(x, y) {
    if (!hayC) return null; const cs = cam.position, W = innerWidth, H = innerHeight; let mejor = null, m = 1e9;
    for (const k in tocables) if (capas[k] && capas[k].m) for (const d of tocables[k]) { sitioJS(d.lat, d.lng, vA); vB.copy(cs).sub(vA).normalize(); if (vA.dot(vB) < .1) continue; vA.project(cam); const q = Math.hypot((vA.x + 1) / 2 * W - x, (1 - vA.y) / 2 * H - y), r = Math.max(9, (d.r || .02) * H / 2 / Math.tan(cam.fov * Math.PI / 360) / (cs.length() - 1) * .9); if (q < r && q < m) { m = q; mejor = d; } }
    if (mejor && mejor.tip) return mejor.tip; if (mejor) { const e = C.elemento(mejor); return `<span class="n">${esc(e.title || e.textContent || '')}</span>`; }
    if (km[0] + km[1] > .01) return null; m = 11;
    for (const a of arcosVivos()) for (let i = 1; i < 26; i++) { const t = i / 26, s1 = Math.sin((1 - t) * a.w) / Math.sin(a.w), s2 = Math.sin(t * a.w) / Math.sin(a.w); vA.copy(a.A).multiplyScalar(s1).addScaledVector(a.B, s2).multiplyScalar(1.0035 + a.ha + (a.hb - a.ha) * t + (.005 + .040 * a.w) * Math.sin(Math.PI * t));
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
  if (!MARCO) addEventListener('keydown', e => { if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey && !e.metaKey && !e.ctrlKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && !est.cajon && !est.libre) { const n = ESCENAS.length; escena((est.escena + (e.key === 'ArrowRight' ? 1 : n - 1)) % n); } if (e.key === 'Escape') { if (est.paso != null) escena(est.escena); ficha(null); if (est.foto) abrir(null); } });
  if (!MARCO) addEventListener('hashchange', () => { const [si, i] = deHash(); if (i >= 0) est.escena = i; if (si !== est.ped) pedagogica(si); else if (i >= 0) escena(i); });
  const deHash = () => { if (MARCO) return [false, ESCENAS.findIndex(s => s.id === MARCO.inicio)]; const q = location.hash.slice(1).split('/'); return [q[0] === 'ped', ESCENAS.findIndex(s => s.id === q[q.length - 1])]; };

  // ---------- bucle
  const Q0 = {}; let t0 = performance.now(); const sua = x => x * x * x * (x * (6 * x - 15) + 10);
  let km = [0, 0]; const NUBE = new Set(Object.keys(NUBES)), luzS = [130, 24], entrada = { t: quieto ? 9 : 0, d: 3.9 };
  function cuadro(t, fijo) {
    const dt = fijo ? 1 : Math.min(.1, (t - t0) / 1000); t0 = t; andar(dt); if (N) N.cuadro(quieto || fijo ? 1 : dt); if (!quieto) U.uT.value += fijo ? .016 : dt;
    for (const k in capas) { const c = capas[k]; if (c.v !== c.m) { c.v += Math.sign(c.m - c.v) * Math.min(Math.abs(c.m - c.v), dt * (NUBE.has(k) ? .62 : 1.4)); pintarCapa(k); } }
    const ti = actual().tinte || 1.15; U.uTen.value += ((actual().tenue || 1) - U.uTen.value) * Math.min(1, dt * 2); U.uTinte.value += (ti - U.uTinte.value) * Math.min(1, dt * 3);
    if (fundido < 1) fundido = Math.min(1, fundido + dt * 1.3); U.uF.value = fundido;
    if (Math.abs(corr - corrMeta()) > .001 && innerWidth >= 860) correr1(fijo || quieto ? 1 : Math.min(1, dt * 5));
    const m = actual().formas ? est.forma : 0;
    km = km.map((x, i) => { const o = m === i + 1 ? 1 : 0; return x + Math.sign(o - x) * Math.min(Math.abs(o - x), quieto ? 1 : dt * .55); }); U.uK.value.set(sua(km[0]), sua(km[1])); if (U.uK.value.x + U.uK.value.y > 1) U.uK.value.divideScalar(U.uK.value.x + U.uK.value.y);
    const kk = U.uK.value.x + U.uK.value.y; U.uEx.value = 1 - sua(Math.min(1, kk * 5)); U.uTer.value = .021 * U.uEx.value; LZ.malla.visible = kk > .0004; LZ.tierra.visible = !LZ.malla.visible;
    if (subida < 1) { subida = Math.min(1, subida + (quieto ? 1 : dt / 1.7)); U.uHF.value = sua(subida); }
    if (vuelo) { const x = Math.min(1, fijo ? 1 : (t - vuelo.t0) / vuelo.t), s = sua(x), a = vuelo.a, b = vuelo.b, la = a.length(), lb = b.length(); vA.copy(a).normalize(); vB.copy(b).normalize(); const w = Math.max(1e-4, vA.angleTo(vB));
      cam.position.copy(vA.multiplyScalar(Math.sin((1 - s) * w)).add(vB.multiplyScalar(Math.sin(s * w))).divideScalar(Math.sin(w))).setLength(la + (lb - la) * s + .5 * Math.sin(Math.PI * s) * w / 3); if (x >= 1) vuelo = null; }
    O.update(); { const [a, b] = mira(), x = fijo || quieto ? 1 : Math.min(1, dt * 1.6); inc += (a - inc) * x; gir += (b - gir) * x; } cam.rotateX(inc); cam.rotateZ(gir); cam.updateMatrixWorld();
    // la luz: cada escena dice de dónde viene el Sol; mientras se arrastra el globo, el Sol se queda quieto
    { const fo = actual().focos && actual().focos[est.foco] || [], l = fo[4] || actual().sol || [-94, 20], x = fijo || quieto ? 1 : Math.min(1, dt * 1.5), n = fo[5] ?? actual().noche ?? .18; luzS[0] += (l[0] - luzS[0]) * x; luzS[1] += (l[1] - luzS[1]) * x; U.uNoche.value += (n - U.uNoche.value) * x; LZ.sol(luzS[0], luzS[1], fijo || quieto ? 1 : ab ? 0 : Math.min(1, dt * 2.2)); }
    entrar(fijo ? 9 : dt); LZ.pintar(); moverRotulos(); seguir();
  }
  // la entrada: el espacio, el filo del amanecer y los puntos que se encienden desde el centro hacia el borde
  function entrar(dt) { if (entrada.t >= 9) return; entrada.t += dt; const t = entrada.t; LZ.tono.exp_.value = MARCO ? 1 : Math.min(1, t / 1.4); U.uOla.value = Math.max(0, t - .7) * .62; if (t > entrada.d) document.body.classList.remove('entrada'); if (t > 5.2) { entrada.t = 9; U.uOla.value = 9; LZ.tono.exp_.value = 1; } }
  const saltar = () => { if (entrada.t < 9) { entrada.t = 9; U.uOla.value = 9; LZ.tono.exp_.value = 1; document.body.classList.remove('entrada'); } }; ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, saltar, { passive: true }));
  // la apertura completa se ve una vez por visita; después, sólo el encendido
  if (MARCO) { entrada.d = 0; if (!MARCO.encender) entrada.t = 9; } else { let vista = false; try { vista = sessionStorage.getItem('globo') === '1'; sessionStorage.setItem('globo', '1'); } catch (e) { /* sin almacenamiento */ } if (vista) entrada.d = 1.1; $('apertura').hidden = vista; $('ap-1').textContent = document.querySelector('.marca').textContent; $('ap-2').textContent = X('interfaz.apertura'); }
  if (quieto) document.body.classList.remove('entrada');
  [['b-panel', 'analisis'], ['b-capas', 'capas'], ['b-recorrer', 'recorrer'], ['p-panel', 'analisis'], ['p-capas', 'capas'], ['volver', 'escena']].forEach(([a, b]) => { $(a).textContent = X('interfaz.' + b); }); $('cierra-cajon').setAttribute('aria-label', X('interfaz.cerrar')); $('escenas').setAttribute('aria-label', X('interfaz.escenas'));
  // el otro idioma se abre en la misma escena
  const idioma = document.querySelector('.cambiar-idioma'), hrefI = idioma.getAttribute('href'); if (!MARCO) idioma.addEventListener('click', () => { idioma.href = hrefI + '#' + (est.ped ? 'ped/' : '') + ESCENAS[est.escena].id; }); rotulo();
  fijarS({ columnas: 'obreros' }); encuadre(); const [ped0, j0] = deHash(), i0 = Math.max(0, j0); est.ped = ped0; nombres(); $('b-ped').textContent = X('interfaz.ped');
  cam.position.copy(esf(ESCENAS[i0].ver[0] + 10, ESCENAS[i0].ver[1] + 62, DIST() + 1.2));
  flujosAnio(2025); granero(2025); armas(2025); espigas(2025); ponerLuces(); colorear('base', false);
  listo.then(() => { hayC = true; aplicarCapas(); textos(); rotular(actual()); pintarPanel(true); }).catch(e => console.error(e));
  document.fonts.ready.then(() => rotular(actual())); escena(i0);
  $('carga').classList.add('fin');
  // modo marco: escena, mirada [latitud, longitud, distancia, inclinación, giro], corrimiento horizontal y vertical, y forma del plustrabajo
  function vista(o) {
    const i = ESCENAS.findIndex(s => s.id === o.escena), v = o.ver || ESCENAS[i].ver, f = o.forma || 0; Object.assign(MARCO, { ver: v, corr: o.corr, alza: o.alza, rotulos: o.rotulos });
    if (est.escena !== i || est.forma !== f || !vista.n) { vista.n = 1; est.forma = f; if (f === 2) billonarios(); if (ESCENAS[i].meses) est.mes = 2018; escena(i, false); }
    const d = DIST() * (v[2] || 1); if (o.ya) { vuelo = null; cam.position.copy(esf(v[0], v[1], d)); correr1(1); } else volar(v[0], v[1], d, o.t || 2300);
  }
  window.GLOBO = { vista, pausa: si => { if (vista.p === !!si) return; vista.p = !!si; t0 = performance.now(); R.setAnimationLoop(si ? null : paso); }, LZ, C, S, listo, cajon, libre, mostrar, recorrido, capas, tocables, bajoCursor, escena, forma, ponerAnio, ponerMes, abrir, parar, F, ficha, cuadro: () => cuadro(performance.now(), true), volar, est, U, R };
  // calidad a la medida del equipo: se cronometra el dibujo de un cuadro (esperando a que la tarjeta termine) y se elige el
  // nivel que cabe a 60 cuadros por segundo o, en gráficos integrados, a 30 parejos, que se ven mejor que 40 a saltos.
  const rMax = Math.min(devicePixelRatio, MARCO ? 1.5 : 1.7), NIV = movil ? [[1, 34, 0, 5], [.8, 26, 0, 4], [.62, 22, 0, 3]] : [[1, 60, 16, 8], [1, 34, 8, 6], [.85, 34, 0, 4], [.65, 28, 0, 3]];
  const Q = { n: 0, i: 0, ms: 0, medio: false, listo: false }, pxQ = new Uint8Array(4), leer = () => { const g = R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pxQ); };
  const nivel = i => { const [r, p, z, k] = NIV[i]; Q.i = i; U.uPas.value = p; U.uSom.value = z; U.uCie.value = k; if (Math.abs(R.getPixelRatio() - rMax * r) > .01) { R.setPixelRatio(rMax * r); encuadre(); } };
  const costo = () => { LZ.pintar(); leer(); let m = 1e9; for (let i = 0; i < 2; i++) { const a = performance.now(); leer(); const b = performance.now(); LZ.pintar(); leer(); m = Math.min(m, performance.now() - b - (b - a)); } return Q.ms = m; };
  function calibrar() {
    if (document.hidden) return; const p60 = MARCO ? 8 : 12.5, p30 = MARCO ? 15 : 25;
    if (!Q.listo) { for (let i = 0; i < 2; i++) { nivel(i); if (costo() <= p60) { Q.listo = true; return; } } Q.medio = true; nivel(0); }
    let i = Q.i; while (costo() > p30 && i < NIV.length - 1) nivel(++i); Q.listo = true;
    if (MARCO && Q.ms > 42) MARCO.falla();   // sin tarjeta gráfica: quedan las fotografías
  }
  const paso = t => { if (Q.medio && Q.n++ & 1) return; cuadro(t); };
  let calib = 0; const pedirCalibrado = ms => { clearTimeout(calib); calib = setTimeout(() => { if (!vista.p) calibrar(); }, ms); };
  window.GLOBO.Q = Q; Q0.f = location.search.includes('quieto') ? null : ms => pedirCalibrado(Q.listo ? ms : ms + 1900);
  if (!location.search.includes('quieto')) { cuadro(performance.now()); calibrar(); pedirCalibrado(4600); }
  if (MARCO) { if (!(Q.listo && Q.ms > 42)) MARCO.listo(window.GLOBO); } else if (!location.search.includes('quieto')) R.setAnimationLoop(paso);
}
iniciar().catch(e => { console.error(e); if (MARCO) return MARCO.falla(e); $('carga').textContent = TX.escenas.interfaz.error; });
