// Pestaña Mapa del Mapa cognitivo del capital. Los 352 cálculos de EE.UU., los 24 mundiales y las series del sitio son
// siempre los mismos hilos: cambian de forma al pasar de una escena a otra. Las posiciones de cada escena van en una
// textura (hilo × muestra) y la GPU mezcla una con otra. Cada escena es una función de «hacer».
// Datos: data/mapa.json y data/mapa_series.json (sismografo/mapa.py) y data/fuerzas.json (jornada).
// Textos: contenido/mapa.yml y contenido/en/mapa.yml, grupo «escenas» (Pages CMS). «normal» es la versión de siempre;
// «pedagogica», la del botón «Versión pedagógica» (#ped/escena). ?quieto detiene el bucle, para hacer capturas.
import * as THREE from 'three';
import { OrbitControls } from 'orbita';
const $ = id => document.getElementById(id), LANG = document.body.dataset.lang, BASE = document.body.dataset.base, ES = LANG === 'es', MT = window.MAPA_TEXTOS, TX = { ui: MT.escenas.interfaz, normal: MT.escenas.normal, ped: MT.escenas.pedagogica }, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, foto = location.search.includes('quieto');
const fmt = (x, d = 0) => x.toLocaleString(ES ? 'es-CL' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pon = (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m), md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const U_ = (k, v) => pon(TX.ui[k], v);
const mediana = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); if (!b.length) return null; const k = (b.length - 1) / 2; return (b[Math.floor(k)] + b[Math.ceil(k)]) / 2; };
const suave = x => x * x * (3 - 2 * x), lim = (x, a, b) => Math.max(a, Math.min(b, x));

async function iniciar() {
  const J = async f => { const r = await fetch(BASE + 'data/' + f + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }, [mp, ms, fz] = await Promise.all([J('mapa'), J('mapa_series'), J('fuerzas')]);
  const D = { anios: ms.anios, eeuu: { ...mp.eeuu, specs: mp.eeuu.specs.map(x => [x[0], x[2], x[3]]), tasas: ms.eeuu }, mundo: { ...mp.mundo, anios: ms.mundo_anios, tasas: ms.mundo }, quiebres: mp.quiebres, familias: mp.familias, meta: mp.meta, estaciones: MT.lamina.estaciones, jornada: fz.eeuu.filter(q => q.necesario_efectivo_h).map(q => [q.anio, q.necesario_efectivo_h, q.plustrabajo_h]) }, AN = D.anios, Y0 = AN[0], Y1 = AN[AN.length - 1], NY = AN.length;
  const NE = D.eeuu.specs.length, NW = D.mundo.specs.length, NM = 7, NH = NE + NW + NM, M_US = NE + NW, M_W = M_US + 1, M_OP = M_US + 2, N = 156;
  const indice = r => { const v = r.filter(x => x != null), m = v.reduce((a, b) => a + b, 0) / v.length; return r.map(x => x == null ? null : x / m * 100); };
  const IE = D.eeuu.tasas.map(indice), WA = AN.map(y => D.mundo.anios.indexOf(y)), IW = D.mundo.tasas.map(indice).map(r => WA.map(k => k < 0 ? null : r[k]));
  const medE = AN.map((_, t) => mediana(IE.map(r => r[t]))), medW = AN.map((y, t) => y < 1960 ? null : mediana(IW.map(r => r[t])));
  const iy = y => y - Y0;
  // ---------- orden de las hojas: el del árbol; los caminos salen de las decisiones
  const hojas = []; (function rec(n) { if (n.s) hojas.push(...n.s); else n.h.forEach(rec); })(D.eeuu.arbol);
  const puesto = []; hojas.forEach((h, i) => { puesto[h] = i; });
  // el grosor de cada haz es proporcional al número de cálculos que pasan por él
  const GRUESO = .0105, ND = D.eeuu.dims.length, ALTO = 7.3, yHoja = i => (0.5 - (puesto[i] + .5) / NE) * ALTO, nivel = Array.from({ length: ND + 1 }, () => new Float32Array(NE));
  for (let k = 0; k <= ND; k++) { const g = {}; for (let i = 0; i < NE; i++) { const q = D.eeuu.specs[i][2].slice(0, k).join(); (g[q] = g[q] || []).push(i); } for (const q in g) { const m = g[q].reduce((a, i) => a + yHoja(i), 0) / g[q].length; g[q].sort((a, b) => puesto[a] - puesto[b]).forEach((i, j, l) => { nivel[k][i] = m - (j - (l.length - 1) / 2) * GRUESO; }); } }
  for (let i = 0; i < NE; i++) nivel[ND][i] = yHoja(i);

  // ---------- escena de three.js
  const lienzo = $('lienzo'), R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' }); R.setClearColor(0x000000, 1); R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.autoClear = false;
  const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200), O = new OrbitControls(cam, lienzo); Object.assign(O, { enableDamping: true, dampingFactor: .08, minDistance: 4, maxDistance: 60, screenSpacePanning: true });
  const texPos = () => { const t = new THREE.DataTexture(new Float32Array(N * NH * 4), N, NH, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const texCol = () => { const t = new THREE.DataTexture(new Float32Array(2 * NH * 4), 2, NH, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const CA = texCol(), CB = texCol();
  const U = { uA: { value: null }, uB: { value: null }, uCA: { value: CA }, uCB: { value: CB }, uF: { value: 1 }, uFC: { value: 1 }, uT: { value: 0 }, uV: { value: 0 }, uFlujo: { value: 0 }, uRev: { value: 1 }, uCorte: { value: -1 }, uAb: { value: 0 }, uSel: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 } };
  const RAMPA = `vec3 rampa(float v){ v=clamp(v,0.,1.); vec3 a=vec3(.10,.20,.36),b=vec3(.22,.50,.58),c=vec3(.91,.81,.61),d=vec3(1.,.96,.86); return v<.38?mix(a,b,v/.38):v<.68?mix(b,c,(v-.38)/.3):mix(c,d,(v-.68)/.32); }`;
  const geo = new THREE.InstancedBufferGeometry(); { const p = new Float32Array(N * 2 * 3), ix = []; for (let i = 0; i < N; i++) { p[i * 6] = i; p[i * 6 + 1] = -1; p[i * 6 + 3] = i; p[i * 6 + 4] = 1; if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(ix); geo.setAttribute('aId', new THREE.InstancedBufferAttribute(new Float32Array(NH).map((_, i) => i), 1)); geo.instanceCount = NH; }
  const hilosM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `precision highp float; attribute float aId; uniform sampler2D uA,uB,uCA,uCB; uniform float uF,uFC,uPx,uSel; uniform vec2 uRes; varying vec4 vC; varying float vS,vT,vV,vH,vP;
      vec4 en(int i){ int r=int(aId+.5); float h=fract(sin(aId*12.9898)*43758.5453); float f=clamp(uF*1.35-h*.35,0.,1.); f=f*f*(3.-2.*f); vec4 a=texelFetch(uA,ivec2(i,r),0),b=texelFetch(uB,ivec2(i,r),0); return vec4(mix(a.xyz,b.xyz,f),f<.5?a.w:b.w); }
      void main(){ int i=int(position.x+.5), r=int(aId+.5); vec4 p=en(i), q0=en(max(i-1,0)), q1=en(min(i+1,${N - 1}));
        vec4 c=projectionMatrix*viewMatrix*vec4(p.xyz,1.), a=projectionMatrix*viewMatrix*vec4(q0.xyz,1.), b=projectionMatrix*viewMatrix*vec4(q1.xyz,1.);
        vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; float l=length(d); d=l>1e-4?d/l:vec2(1.,0.); vec4 e=mix(texelFetch(uCA,ivec2(1,r),0),texelFetch(uCB,ivec2(1,r),0),uFC);
        float w=e.x*uPx*(abs(aId-uSel)<.5?2.4:1.); c.xy+=vec2(-d.y,d.x)*position.y*w/uRes*c.w; gl_Position=c;
        vC=mix(texelFetch(uCA,ivec2(0,r),0),texelFetch(uCB,ivec2(0,r),0),uFC); vS=position.y; vT=position.x/${(N - 1).toFixed(1)}; vV=p.w; vH=fract(sin(aId*78.233)*4375.85); vP=abs(aId-uSel)<.5?1.:0.; if(p.w<-.5||q0.w<-.5||q1.w<-.5) vV=-1.; }`,
    fragmentShader: `precision highp float; varying vec4 vC; varying float vS,vT,vV,vH,vP; uniform float uV,uT,uFlujo,uRev,uCorte,uSel,uAb; ${RAMPA}
      void main(){ if(vV<-.5||vT>uRev) discard; vec3 c=mix(vC.rgb,rampa(vV),uV*(1.-vC.a*0.)); if(uCorte>=0.) c=vT<uCorte?vec3(.93,.80,.55):vec3(1.,.36,.22);
        float a=vC.a*(1.-smoothstep(max(.35,1.-1.6*fwidth(vS)),1.,abs(vS))); a*=mix(1.,clamp(vV,0.,1.),uAb); float g=fract(uT*(.045+.05*fract(vH*7.3))+vH-vT), pu=uFlujo*step(.55,vH)*(pow(g,26.)*3.+smoothstep(.985,1.,g)*5.); a*=(.62+.85*fract(vH*3.7))*(1.+pu); c=mix(c,vec3(1.,.95,.82),clamp(pu*.22,0.,.8)); if(uRev<1.) a*=1.+2.*smoothstep(.02,0.,uRev-vT);
        if(uSel>=0.){ if(vP>.5){ c=mix(c,vec3(1.),.75); a=1.-smoothstep(.35,1.,abs(vS)); } else a*=.3; } gl_FragColor=vec4(c*a,a); }` });
  const hilos = new THREE.Mesh(geo, hilosM); hilos.frustumCulled = false; hilos.renderOrder = 3; E.add(hilos);

  // ---------- luz de alto rango: donde se juntan muchos hilos la luz se acumula, resplandece y se comprime sin recortarse
  const LUZ = (() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const cp = new THREE.Camera(), uni = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    const pas = (fs, u) => { const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs }), e = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; e.add(o); return { u, a: r => { R.setRenderTarget(r); R.render(e, cp); } }; };
    const rt = (w, h, s) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!s, samples: s || 0, generateMipmaps: false });
    const baja = pas(`uniform sampler2D t; uniform vec2 p; varying vec2 u; vec3 s(float x,float y){ return min(texture2D(t,u+vec2(x,y)*p).rgb,vec3(20.)); } void main(){ gl_FragColor=vec4(s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625,1.); }`, uni({ t: null, p: new THREE.Vector2() }));
    const sube = pas(`uniform sampler2D t,a; uniform vec2 p; varying vec2 u; vec3 s(float x,float y){ return texture2D(t,u+vec2(x,y)*p).rgb; } void main(){ gl_FragColor=vec4(texture2D(a,u).rgb+(s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))/16.*.8,1.); }`, uni({ t: null, a: null, p: new THREE.Vector2() }));
    const fin = pas(`uniform sampler2D t,b; varying vec2 u; void main(){ vec3 c=texture2D(t,u).rgb*1.18+texture2D(b,u).rgb*.115; float x=max(c.r,max(c.g,c.b)); const float s=.72; if(x>s){ float d=1.-s,n=1.-d*d/(x+d-s); c*=n/x; c=mix(c,vec3(n),1.-1./(.22*(x-n)+1.)); } gl_FragColor=vec4(c,1.); }`, uni({ t: null, b: null }));
    let base, B = [], S = []; const tam = new THREE.Vector2(), n = 5;
    return { pintar() { R.getDrawingBufferSize(tam); const w = tam.x, h = tam.y; if (!base || base.width !== w || base.height !== h) { [base, ...B, ...S].forEach(x => x && x.dispose()); base = rt(w, h, 4); B = []; S = []; for (let i = 1; i <= n; i++) { B.push(rt(w >> i, h >> i)); S.push(rt(w >> i, h >> i)); } }
      R.setRenderTarget(base); R.clear(); R.render(E, cam); let o = base; const en = (q, r) => { q.u.t.value = r.texture; q.u.p.value.set(1 / r.width, 1 / r.height); };
      for (let i = 0; i < n; i++) { en(baja, o); baja.a(B[i]); o = B[i]; } for (let i = n - 2; i >= 0; i--) { en(sube, o); sube.u.a.value = B[i].texture; sube.a(S[i]); o = S[i]; } fin.u.t.value = base.texture; fin.u.b.value = o.texture; fin.a(null); } };
  })();

  // ---------- posiciones de cada escena
  const XA = 14.4, xAnio = y => (y - Y0) / (Y1 - Y0) * XA - XA / 2, yInd = v => (v - 110) * .06, val = v => lim((v - 62) / 88, 0, 1);
  const enSerie = (r, u) => { const k = Math.floor(u), a = r[k], b = r[Math.min(NY - 1, k + 1)]; return a == null || b == null ? null : a + (b - a) * (u - k); };
  const FAM = D.familias, NS = FAM.reduce((a, f) => a + f.g.length, 0), SER = [], HUB = [], EST = [];
  { // dendrograma radial: una hoja por serie, con un hueco entre secciones
    const hueco = 3.2, tot = NS + FAM.length * hueco; let u = 0;
    FAM.forEach((f, k) => { const a0 = u; f.g.forEach((g, j) => { SER.push({ f: k, j, a: (u + .5) / tot * 2 * Math.PI }); u++; }); HUB.push({ a: ((a0 + u) / 2) / tot * 2 * Math.PI, n: f.g.length }); u += hueco; });
    for (let e = 1; e < 5; e++) { const q = HUB.filter((h, k) => FAM[k].e === e); EST[e] = q.length ? q.reduce((s, h) => s + h.a * h.n, 0) / q.reduce((s, h) => s + h.n, 0) : 0; }
  }
  const totE = [0, 0, 0, 0, 0], ordE = SER.map(q => totE[FAM[q.f].e]++);
  const GIRO = Math.PI * .5, polar = (a, r) => [Math.cos(GIRO - a) * r, Math.sin(GIRO - a) * r, -.035 * r * r + .3], R1 = 1.3, R2 = 2.35, R3 = 3.35;
  const radial = (a1, a2, a3, t) => { if (t < .25) return polar(a1, R1 * t / .25); if (t < .6) { const q = suave((t - .25) / .35); return polar(a1 + (a2 - a1) * q, R1 + (R2 - R1) * (t - .25) / .35); } const q = suave((t - .6) / .4); return polar(a2 + (a3 - a2) * q, R2 + (R3 - R2) * (t - .6) / .4); };
  const jornadaR = i => 2.15 + (i % NE) / NE * .95, POS = {};
  const hacer = {
    decisiones: (i, t) => { if (i >= NE) return [-XA / 2, 0, 0, -1]; const p = t * ND, k = Math.min(ND - 1, Math.floor(p)), q = lim((p - k - .12) / .76, 0, 1); return [t * XA - XA / 2, nivel[k][i] + (nivel[k + 1][i] - nivel[k][i]) * suave(q), Math.sin(t * Math.PI) * (((i * .618) % 1) - .5) * .9, 1]; },
    tiempo: (i, t) => { const r = i < NE ? IE[i] : i === M_US ? medE : i >= M_OP ? opMed[i - M_OP] : null, v = r && enSerie(r, t * (NY - 1)); return v == null ? [t * XA - XA / 2, 0, 0, -1] : [t * XA - XA / 2, yInd(v), i < NE ? 0 : .05, val(v)]; },
    mundo: (i, t) => { const r = i < NE ? IE[i] : i < NE + NW ? IW[i - NE] : i === M_W ? medW : null, v = r && enSerie(r, t * (NY - 1)); return v == null ? [t * XA - XA / 2, 0, 0, -1] : [t * XA - XA / 2, yInd(v), 0, val(v)]; },
    relieve: (i, t) => { const v = i < NE ? enSerie(IE[i], t * (NY - 1)) : null; return v == null ? [t * XA - XA / 2, 0, 0, -1] : [t * XA * .86 - XA * .43, (v - 100) * .034 + .02, (puesto[i] / NE - .5) * 9, val(v)]; },
    quiebres: (i, t) => i < NE ? [t * XA - XA / 2, 3.65 - puesto[i] / NE * 5.1, 0, IE[i][Math.round(t * (NY - 1))] == null ? -1 : .5] : [0, 0, 0, -1],
    series: (i, t) => { const s = SER[i]; if (!s) return [0, 0, 0, -1]; const h = HUB[s.f], oE = (ordE[i] - totE[FAM[s.f].e] / 2) * .0065, oF = (s.j - h.n / 2) * .0065; return [...radial(EST[FAM[s.f].e] + oE / R1, h.a + oF / R2, s.a, t), .45 + .55 * suave(lim((t - .55) / .4, 0, 1))]; },
    jornada: (i, t) => { if (i >= NE) return [0, 0, 0, -1]; const a = Math.PI / 2 - t * 2 * Math.PI, r = jornadaR(i); return [Math.cos(a) * r, Math.sin(a) * r, 0, .6]; },
    ganancia: (i, t) => { let x, y; if (i < 100) { x = -4.6 + (i % 10) * .62; y = 2.35 - Math.floor(i / 10) * .5; } else if (i < 160) { const j = i - 100; x = 2.7 + (j % 5) * .62; y = -2.15 + Math.floor(j / 5) * .5; } else return [0, 0, 0, -1]; return [x + t * .46, y, 0, .6]; }
  };
  const llenar = k => { const t = POS[k] || (POS[k] = texPos()), d = t.image.data; for (let i = 0; i < NH; i++) for (let j = 0; j < N; j++) { const p = hacer[k](i, j / (N - 1)); d.set(p, (i * N + j) * 4); } t.needsUpdate = true; return t; };

  // ---------- decisión con que se separan los hilos
  const COLOR = ['#e9cf9b', '#5fc7c4', '#ff6b45', '#b796ff', '#8fb9e8'], rgb = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, dims = ES ? D.eeuu.dims : D.eeuu.dims_en;
  let opMed = Array(5).fill(null), dec = -1, grupos = [];
  function decidir(k) { dec = k; grupos = k < 0 ? [] : dims[k][2].map((n, o) => ({ n, o, i: D.eeuu.specs.map((s, i) => i).filter(i => D.eeuu.specs[i][2][k] === o) })).filter(g => g.i.length); const na = k < 0 ? [] : D.eeuu.specs.map((s, i) => i).filter(i => D.eeuu.specs[i][2][k] < 0); opMed = Array.from({ length: 5 }, (_, j) => grupos[j] ? AN.map((_, t) => mediana(grupos[j].i.map(i => IE[i][t]))) : null); if (k >= 0 && na.length) grupos.push({ n: U_('noaplica'), o: -1, i: na, na: true }); llenar('tiempo'); }

  // ---------- capas sueltas: relieve, chispas y barras de los quiebres, puntos de las series, retícula
  const relieve = (() => { const g = new THREE.BufferGeometry(), n = NY * NE, p = new Float32Array(n * 3), v = new Float32Array(n), ix = [];
    hojas.forEach((h, r) => { for (let t = 0; t < NY; t++) { const q = r * NY + t, x = IE[h][t]; p.set([xAnio(AN[t]) * .86, x == null ? -9 : (x - 100) * .034, (r / NE - .5) * 9], q * 3); v[q] = x == null ? -1 : val(x); if (r && t) { const a = q, b = q - 1, c = q - NY, d = c - 1; if ([a, b, c, d].every(z => p[z * 3 + 1] > -8)) ix.push(d, b, c, c, b, a); } } });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 1)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 } }, transparent: true, side: THREE.DoubleSide, vertexShader: 'attribute float aV; uniform float uO; varying float vV; varying vec3 vN; void main(){ vV=aV; vN=normalize(vec3(normal.x*uO,normal.y,normal.z*uO)); gl_Position=projectionMatrix*viewMatrix*vec4(position.x,position.y*uO,position.z,1.); }', fragmentShader: `varying float vV; varying vec3 vN; uniform float uO; ${RAMPA} void main(){ vec3 n=normalize(vN); if(n.y<0.) n=-n; float l=clamp(dot(n,normalize(vec3(-.75,.55,.35))),0.,1.); gl_FragColor=vec4(rampa(vV)*(.16+.95*l),uO); }` })); m.visible = false; E.add(m); return m; })();
  const puntos = (lista, tam) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lista.flatMap(p => p.p)), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(lista.flatMap(p => p.c)), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(lista.map(p => p.s || 1)), 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 }, uPx: U.uPx, uRev: U.uRev, uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aC; attribute float aS; uniform float uPx,uRev; varying vec3 vC; varying float vA; void main(){ vC=aC; vA=(position.x+${(XA / 2).toFixed(3)})/${XA.toFixed(3)}<=uRev+.003||${tam < 0 ? 'true' : 'false'}?1.:0.; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=${Math.abs(tam).toFixed(1)}*aS*uPx; }`, fragmentShader: 'uniform float uO; varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=(smoothstep(.45,.25,r)+.45*exp(-r*r*5.)*(1.-smoothstep(.8,1.,r)))*uO*vA; gl_FragColor=vec4(vC*a,a); }' })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; E.add(m); return m; };
  const chispas = puntos(D.eeuu.specs.flatMap((s, i) => s[1].map(y => ({ p: [xAnio(y), 3.65 - puesto[i] / NE * 5.1, .05], c: rgb('#ff5a36') }))), 9);
  const tono = e => rgb(['', '#e9cf9b', '#5fc7c4', '#8fb9e8', '#ff7a55'][e]);
  const estrellas = puntos([...SER.map(s => ({ p: polar(s.a, R3), c: tono(FAM[s.f].e), s: 1 })), ...HUB.map((h, k) => ({ p: polar(h.a, R2), c: tono(FAM[k].e), s: 1.9 })), ...[1, 2, 3, 4].map(e => ({ p: polar(EST[e], R1), c: [1, .97, .9], s: 2.6 })), { p: [0, 0, .3], c: [1, .97, .9], s: 4 }], -11);
  const barras = (() => { const mx = Math.max(...D.quiebres.map(q => q[1])), g = new THREE.BufferGeometry(), p = [], ix = []; D.quiebres.forEach(([y, n]) => { if (!n) return; const x = xAnio(y), h = n / mx * 1.45, b = p.length / 3; p.push(x - .05, -3.6, 0, x + .05, -3.6, 0, x + .05, -3.6 + h, 0, x - .05, -3.6 + h, 0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6b45').convertLinearToSRGB(), transparent: true, opacity: 0 })); m.visible = false; E.add(m); return m; })();
  const lineas = (l) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(l.flat(2)), 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color('#465364').convertLinearToSRGB(), transparent: true, opacity: 0 })); m.visible = false; E.add(m); return m; };
  const DEC = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020], IND = [60, 80, 100, 120, 140];
  const reja = lineas(IND.map(v => [[-XA / 2, yInd(v), -.02], [XA / 2, yInd(v), -.02]])), rejaD = lineas(Array.from({ length: ND }, (_, k) => { const x = (k + .06) / ND * XA - XA / 2; return [[x, -3.75, -.02], [x, 3.85, -.02]]; })), rejaQ = lineas([[[-XA / 2, -3.6, 0], [XA / 2, -3.6, 0]]]);
  const reloj8 = lineas(Array.from({ length: 48 }, (_, k) => { const a = k / 48 * 2 * Math.PI, r = k % 6 ? 1.95 : 1.8; return [[Math.sin(a) * r, Math.cos(a) * r, 0], [Math.sin(a) * 2.05, Math.cos(a) * 2.05, 0]]; }));
  const CAPAS = { relieve: [relieve], quiebres: [chispas, barras, rejaQ], series: [estrellas], tiempo: [reja], mundo: [reja], decisiones: [rejaD], jornada: [reloj8], ganancia: [] };
  const todas = [...new Set(Object.values(CAPAS).flat())]; todas.forEach(m => { m.o = 0; }); const opac = (m, o) => { m.o = o; m.visible = o > .003; if (m.material.uniforms) m.material.uniforms.uO.value = o; else m.material.opacity = o * (m.isLineSegments ? .85 : .9); };

  // ---------- estado
  const ORDEN = { normal: ['decisiones', 'tiempo', 'relieve', 'quiebres', 'mundo', 'series'], ped: ['jornada', 'ganancia', 'decisiones', 'tiempo', 'quiebres', 'relieve', 'mundo', 'series'] };
  const est = { modo: 'normal', k: null, anio: Y1, sel: -1, sob: -1, corre: false }, T_ = () => TX[est.modo][est.k];
  const JOR = Object.fromEntries(D.jornada.map(x => [x[0], x])), iG = D.eeuu.specs.findIndex(s => s[0] === 'B|b|cc|neta|ppi-incl|K-todo|noutil'), RANGO = { jornada: [D.jornada[0][0], D.jornada[D.jornada.length - 1][0]], ganancia: [AN.find((y, t) => D.eeuu.tasas[iG][t] != null), Y1], tiempo: [Y0, Y1], quiebres: [Y0, Y1], mundo: [1960, D.meta.mundo_fin] };
  const horas = h => { let m = Math.round(h * 60); const a = Math.floor(m / 60); m %= 60; return ES ? `${a} h ${String(m).padStart(2, '0')} min` : `${a}h ${String(m).padStart(2, '0')}m`; };
  const contar = (a, b, s) => IE.filter(r => r[iy(a)] != null && r[iy(b)] != null && (s < 0 ? r[iy(b)] < r[iy(a)] : r[iy(b)] > r[iy(a)])).length, maxQ = D.quiebres.reduce((a, b) => b[1] > a[1] ? b : a), ulti = D.eeuu.tasas.map(r => r[NY - 1]);
  const compl = IW.filter(r => r[iy(1960)] != null && r[iy(D.meta.mundo_fin)] != null);
  const FIJOS = { n: NE, fin: Y1, min: fmt(Math.min(...ulti)), max: fmt(Math.max(...ulti)), baja: contar(1966, 1982, -1), sube: contar(1982, Y1, 1), q: maxQ[1], anioq: maxQ[0] };
  function vars() {
    const y = est.anio; if (est.k === 'jornada') { const h = JOR[y], h0 = D.jornada[0]; return { ...FIJOS, anio: y, a: horas(h[1] / 5), b: horas(h[2] / 5), a0: horas(h0[1] / 5) }; }
    if (est.k === 'ganancia') return { ...FIJOS, anio: y, r: fmt(D.eeuu.tasas[iG][iy(y)]) }; if (est.k === 'tiempo') return { ...FIJOS, anio: y, med: fmt(medE[iy(y)]) };
    if (est.k === 'mundo') return { ...FIJOS, n: NW, p: D.meta.mundo_n, fin: D.meta.mundo_fin, cae: compl.filter(r => r[iy(D.meta.mundo_fin)] < r[iy(1960)]).length };
    if (est.k === 'series') return { ...FIJOS, n: NS }; return FIJOS;
  }
  // color, transparencia y grosor de cada hilo en cada escena
  function colorear(suav = true) {
    const a = CA.image.data, b = CB.image.data, f = U.uFC.value; for (let i = 0; i < a.length; i++) a[i] = a[i] + (b[i] - a[i]) * f;
    const k = est.k, de = []; grupos.forEach((g, j) => g.i.forEach(i => { de[i] = g.na ? [.42, .45, .5] : rgb(COLOR[j]); })); const usa = dec >= 0 && !['jornada', 'ganancia', 'series', 'mundo'].includes(k);
    for (let i = 0; i < NH; i++) { let c = rgb('#e9cf9b'), al = 0, w = 1.2;
      if (i < NE) { al = { decisiones: .4, tiempo: .24, relieve: .09, quiebres: .13, mundo: .08, series: 0, jornada: .33, ganancia: 0 }[k]; if (usa) { c = de[i] || c; if (k === 'quiebres') al = .3; if (k === 'tiempo') al = .2; } if (k === 'series' && SER[i]) { c = tono(FAM[SER[i].f].e); al = .75; w = 1.3; }
        if (k === 'ganancia') { const r = Math.round(D.eeuu.tasas[iG][iy(est.anio)]); w = 9; if (i < 100) al = .85; else if (i < 100 + r) { c = rgb('#ff5a36'); al = .95; } } }
      else if (i < NE + NW) { c = rgb('#5fd3cf'); al = k === 'mundo' ? .55 : 0; w = 1.5; }
      else if (i === M_US) { c = [1, .97, .9]; al = k === 'tiempo' && !usa ? .95 : 0; w = 2.6; } else if (i === M_W) { c = [.9, 1, 1]; al = k === 'mundo' ? .95 : 0; w = 2.8; } else if (k === 'tiempo' && usa && opMed[i - M_OP]) { c = rgb(COLOR[i - M_OP]); al = 1; w = 3; }
      if (innerWidth < 860 && k !== 'ganancia') al *= .75; if (k === 'ganancia') w *= innerWidth < 860 ? .5 : innerHeight / 900;
      b.set([...c, al, w, 0, 0, 0], i * 8); }
    CA.needsUpdate = CB.needsUpdate = true; U.uFC.value = suav && !quieto ? 0 : 1;
  }
  // ---------- rótulos en HTML, colocados sobre la escena
  let rot = []; const caja = $('rotulos'), rotulo = (h, p, cl = '', al = '', acc, p2) => { const e = document.createElement(acc ? 'button' : 'span'); e.innerHTML = h; e.className = cl; if (acc) { e.type = 'button'; e.onclick = acc; } e.style.opacity = 0; caja.append(e); rot.push({ e, p: new THREE.Vector3(...p), p2: p2 && new THREE.Vector3(...p2), al, w: e.offsetWidth, h: e.offsetHeight }); };
  function rotular() {
    caja.textContent = ''; rot = []; const k = est.k, m = innerWidth < 860, anios = (y, f = 1, z = 0) => DEC.filter(d => !m || d % 20 === 0).forEach(d => rotulo(d, [xAnio(d) * f, y, z], 'eje'));
    if (k === 'tiempo' || k === 'mundo') { anios(yInd(47)); IND.forEach(v => rotulo(v, [-XA / 2, yInd(v), 0], 'eje', 'izq')); }
    if (k === 'quiebres') { anios(-3.95); D.quiebres.filter(q => q[1] >= 65).sort((a, b) => b[1] - a[1]).forEach(q => rotulo(`<b>${q[0]}</b>${m ? '' : ' · ' + q[1]}`, [xAnio(q[0]), -3.42 + q[1] / maxQ[1] * 1.45, 0], 'marca')); }
    if (k === 'relieve') { DEC.filter(d => d % 20 === 0 || !m).forEach(d => rotulo(d, [xAnio(d) * .86, -1.5, 4.75], 'eje')); }
    if (k === 'decisiones') dims.forEach((d, j) => rotulo(m ? j + 1 : `<i>${j + 1}</i>${esc(d[0])}`, [(j + .06) / ND * XA - XA / 2, 4.02, 0], 'dim' + (j === dec ? ' si' : ''), 'dim', () => { decidir(dec === j ? -1 : j); refrescar(); }));
    if (k === 'series') { D.estaciones.forEach((q, e) => rotulo(`<i>0${e + 1}</i>${esc(q.nombre)}`, e ? polar(EST[e], R1) : [0, 0, .3], 'estacion', ['aba', 'arr', 'arr', 'izq', 'arr'][e], null, e ? polar(EST[e], R1 * [0, 1, 1.45, 1.25, 1.1][e]) : null));
      FAM.map((f, j) => j).sort((a, b) => HUB[b].n - HUB[a].n).forEach(j => { const f = FAM[j], a = GIRO - HUB[j].a, q = Math.cos(a), en = r => [Math.cos(a) * r, Math.sin(a) * r, -.1]; rotulo(`${esc(ES ? f.n : f.n_en)}<small>${f.g.length} ${U_('series')}</small>`, en(R3 + .22), 'fam', q > .12 ? 'der' : q < -.12 ? 'izq' : Math.sin(a) > 0 ? 'arr' : 'aba', () => { location.href = f.a; }, en(R3 + (j === 1 ? 1.02 : .72))); }); }
    if (k === 'jornada') { [0, 1, 2, 3, 4, 5, 6, 7].forEach(h => { const a = h / 8 * 2 * Math.PI; rotulo(h || 8, [Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0], 'hora'); }); const c = JOR[est.anio][1] / 40, a1 = c * Math.PI, a2 = (c + 1) * Math.PI; rotulo(`${horas(JOR[est.anio][1] / 5)}<small>${U_('nec')}</small>`, [Math.sin(a1) * 3.5, Math.cos(a1) * 3.5, 0], 'parte a', Math.sin(a1) > 0 ? 'der' : 'izq'); rotulo(`${horas(JOR[est.anio][2] / 5)}<small>${U_('plus')}</small>`, [Math.sin(a2) * 3.5, Math.cos(a2) * 3.5, 0], 'parte b', 'izq'); }
    if (k === 'ganancia') { rotulo(U_('capital'), [-1.6, -2.85, 0], 'parte a'); rotulo(`${fmt(D.eeuu.tasas[iG][iy(est.anio)])}<small>${U_('ganancia')}</small>`, [4.15, -2.85, 0], 'parte b'); }
  }
  const v3 = new THREE.Vector3();
  /* rótulos de las decisiones: cada uno ocupa el ancho de su columna; si las columnas son muy angostas, van en dos alturas, con el doble de ancho */
  let paso = 0; function columnas(W) {
    const d = rot.filter(r => r.al === 'dim'); if (d.length < 2 || innerWidth < 860) return; const px = r => (v3.copy(r.p).project(cam).x + 1) / 2 * W, p = Math.round(px(d[1]) - px(d[0])), dos = p < 74;
    if (p === paso && d[0].listo) return; paso = p; let bajo = 0; d.forEach((r, j) => { r.listo = true; r.e.classList.toggle('dos', dos); r.e.style.width = (j === d.length - 1 ? 92 : dos ? 2 * p - 12 : Math.min(150, p - 9)) + 'px'; r.w = r.e.offsetWidth; r.h = r.e.offsetHeight; if (dos && j % 2 === 0) bajo = Math.max(bajo, r.h); }); d.forEach((r, j) => { r.sube = dos && j % 2 ? bajo + 2 : 0; });
  }
  function colocar() { const W = innerWidth, H = innerHeight, puestos = []; columnas(W); for (const r of rot) { let x, y, ok; for (const q of [r.p, r.p2]) { if (!q) continue; v3.copy(q).project(cam); x = (v3.x + 1) / 2 * W; y = (1 - v3.y) / 2 * H - r.h / 2; x += r.al === 'izq' ? -r.w - 8 : r.al === 'der' ? 8 : r.al === 'dim' ? 0 : -r.w / 2; if (r.al === 'aba') y += r.h / 2 + 10; if (r.al === 'arr') y -= r.h / 2 + 10; if (r.al === 'dim') { y = Math.max(76, y - r.h / 2 - (r.sube || 0)); x = Math.min(x, W - r.w + 6); }
      const c = [x - 3, y - 1, x + r.w + 3, y + r.h + 1]; ok = v3.z < 1 && U.uF.value > .7 && (r.al === 'dim' || !puestos.some(p => c[0] < p[2] && c[2] > p[0] && c[1] < p[3] && c[3] > p[1])); if (ok) { puestos.push(c); break; } }
      r.e.style.opacity = ok ? 1 : 0; r.e.style.pointerEvents = ok && r.e.onclick ? 'auto' : 'none'; r.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }

  // ---------- texto, controles, ficha
  function textos() {
    const s = T_(), v = vars(), ped = est.modo === 'ped', orden = ORDEN[est.modo], i = orden.indexOf(est.k); document.body.classList.toggle('ped', ped);
    $('titulo').textContent = pon(s.titulo, v); $('cifra').innerHTML = `${esc(pon(s.cifra, v))}<small>${esc(pon(s.que, v))}</small>`; $('glosa').innerHTML = pon(s.texto, v); $('nota').innerHTML = md(pon(ped ? s.pista : s.nota, v));
    $('mas').hidden = !ped; if (ped) { $('pensar').innerHTML = `<b>${U_('pensar')}</b>${md(pon(s.pensar, v))}`; $('lejos').innerHTML = `<summary>${U_('lejos')}</summary><p>${md(pon(s.lejos, v))}</p>`; $('paso').textContent = U_('paso', { n: i + 1, t: orden.length }); $('ant').disabled = !i; $('sig').textContent = U_(i === orden.length - 1 ? 'seguir' : 'siguiente'); }
    const conDec = ['decisiones', 'tiempo', 'quiebres', 'relieve'].includes(est.k) && est.k !== 'relieve'; $('separar').hidden = !conDec || (ped && est.k !== 'decisiones' && dec < 0); $('dec').value = dec; $('leyenda').innerHTML = conDec ? grupos.map((g, j) => `<span><i style="background:${g.na ? '#6b737f' : COLOR[j]}"></i>${esc(g.n)} <small>${g.i.length}</small></span>`).join('') : '';
  }
  function reglaTiempo() { const r = RANGO[est.k]; $('tiempo').classList.toggle('no', !r); if (!r) return; $('regla').min = r[0]; $('regla').max = r[1]; $('regla').value = est.anio; $('anio').textContent = est.anio; const p = $('serie'), v = est.k === 'jornada' ? D.jornada.map(x => x[2]) : est.k === 'ganancia' ? D.eeuu.tasas[iG].filter(x => x != null) : est.k === 'quiebres' ? D.quiebres.map(q => q[1]) : (est.k === 'mundo' ? medW.slice(iy(1960), iy(r[1]) + 1) : medE), a = Math.min(...v) * (est.k === 'quiebres' ? 0 : .8), b = Math.max(...v); p.innerHTML = `<polyline points="${v.map((x, i) => `${(i / (v.length - 1) * 1000).toFixed(1)},${(26 - (x - a) / (b - a) * 24).toFixed(1)}`).join(' ')}"/>`; }
  function ponerAnio(y) { est.anio = +y; const r = RANGO[est.k]; if (!r) return; $('regla').value = y; $('anio').textContent = y; U.uRev.value = ['tiempo', 'mundo', 'quiebres'].includes(est.k) ? (est.anio >= Y1 ? 1 : (est.anio - Y0) / (Y1 - Y0)) : 1; if (est.k === 'jornada') { U.uCorte.value = JOR[y][1] / 40; rotular(); } if (est.k === 'ganancia') { colorear(false); rotular(); } textos(); }
  let raton = [0, 0];
  function aviso() { const i = est.sob, t = $('tip'); if (i < 0 || i === est.sel) { t.hidden = true; return; } let h; if (est.k === 'series') { const q = SER[i]; if (!q) { t.hidden = true; return; } const g = (ES ? FAM[q.f].g : FAM[q.f].g_en)[q.j]; h = `<b>${esc(g[0])}</b>${esc(g[1])}`; }
    else { const w = i >= NE, ys = w ? D.mundo.anios : AN, ta = w ? D.mundo.tasas[i - NE] : D.eeuu.tasas[i], u = ys[ys.length - 1], z = ES ? ' %' : '%'; h = `<b>${fmt(ta[ys.indexOf(1982)], 1)}${z} → ${fmt(ta[ys.length - 1], 1)}${z}</b>1982 → ${u}`; }
    t.innerHTML = h; t.hidden = false; const x = Math.min(innerWidth - t.offsetWidth - 10, raton[0] + 16), y = raton[1] + 18 + t.offsetHeight > innerHeight - 130 ? raton[1] - t.offsetHeight - 12 : raton[1] + 18; t.style.transform = `translate(${x}px,${y}px)`; }
  function ficha() {
    aviso(); const i = est.sel, c = $('ficha'); $('lectura').hidden = i >= 0; if (i < 0 || (est.k === 'series' ? !SER[i] : i >= NE + NW) || ['jornada', 'ganancia'].includes(est.k)) { c.hidden = true; return; } c.hidden = false; let h = `<button id="soltar" type="button">${U_('soltar')} ×</button>`;
    if (est.k === 'series') { const s = SER[i], f = FAM[s.f], g = (ES ? f.g : f.g_en)[s.j]; h += `<small>${esc(ES ? f.n : f.n_en)}</small><h2>${esc(g[0])}</h2><p class="ex">${esc(g[1])}</p><p>${esc(g[2])}</p>`; }
    else { const w = i >= NE, s = w ? D.mundo.specs[i - NE] : D.eeuu.specs[i], dm = w ? (ES ? D.mundo.dims : D.mundo.dims_en) : dims, ops = w ? s[3] : s[2], q = w ? s[2] : s[1], ta = w ? D.mundo.tasas[i - NE] : D.eeuu.tasas[i], ys = w ? D.mundo.anios : AN, ult = ys[ys.length - 1];
      h += `<small>${U_(w ? 'mundo' : 'eeuu')}${w ? ' · ' + s[1] + ' ' + U_('paises') : ''}</small><h2>${U_('tasa')}: ${[1982, ult].map(y => ta[ys.indexOf(y)] == null ? '' : `${fmt(ta[ys.indexOf(y)], 1)}${ES ? ' %' : '%'} <em>${y}</em>`).join(' ')}</h2><dl>${dm.map((d, j) => ops[j] < 0 ? '' : `<dt>${esc(d[0])}</dt><dd>${esc(d[2][ops[j]])}</dd>`).join('')}</dl><p>${U_('quiebres')}: ${q.length ? q.join(', ') : U_('ninguno')}</p>`; }
    c.innerHTML = h; if ($('soltar')) $('soltar').onclick = () => elegir(-1);
  }
  const elegir = i => { est.sel = i; U.uSel.value = i >= 0 ? i : est.sob; ficha(); };
  const refrescar = () => { U.uB.value = POS[est.k] || llenar(est.k); colorear(); rotular(); textos(); };

  // ---------- cámara y encuadre
  const CAM = { relieve: [[-6.5, 7.6, 14.5], [0, -.5, 0]], series: [[0, 0, 17.5], [0, 0, 0]], jornada: [[0, 0, 18], [0, 0, 0]], ganancia: [[.65, 0, 18], [.65, -.2, 0]] };
  let vuelo = null; const dist = k => { const W = innerWidth, H = innerHeight, m = W < 860, ancho = m ? W : W - 460, alto = m ? H * (est.modo === 'ped' ? .36 : .46) : H - 250, tan = Math.tan(cam.fov * Math.PI / 360), aw = (m ? { series: 12, jornada: 11.5, ganancia: 11.6 } : { series: 11.4, jornada: 9.4, ganancia: 12, relieve: 15.5 })[k] || (m ? 16.4 : 15.6), ah = { series: 8.3, jornada: 7.2, ganancia: 6.6, relieve: 9 }[k] || 8.7; return Math.max(ah * H / alto, aw * H / ancho) / 2 / tan; };
  function camara(k, ya) { const c = CAM[k] || [[0, 0, 20], [0, 0, 0]], t = new THREE.Vector3(...c[1]), p = new THREE.Vector3(...c[0]).sub(t).setLength(dist(k)).add(t); O.enableRotate = k === 'relieve' || k === 'series'; O.mouseButtons.LEFT = O.enableRotate ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN; O.touches.ONE = O.enableRotate ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN; if (ya || quieto) { cam.position.copy(p); O.target.copy(t); O.update(); } else vuelo = { p0: cam.position.clone(), t0: O.target.clone(), p, t, u: 0 }; }
  function medidas() { const W = innerWidth, H = innerHeight, m = W < 860; R.setSize(W, H, false); cam.aspect = W / H; U.uRes.value.set(W, H).multiplyScalar(.5); U.uPx.value = m ? .8 : Math.max(.85, H / 900); chispas.material.uniforms.uPx = U.uPx; const px = R.getPixelRatio(); [chispas, estrellas].forEach(q => { q.material.uniforms.uPx = { value: U.uPx.value * px * (m ? .8 : 1) }; });
    if (m) cam.setViewOffset(W, H, 0, H * (est.modo === 'ped' ? .17 : .12), W, H); else cam.setViewOffset(W, H, -205, 6, W, H); cam.updateProjectionMatrix(); if (est.k) { camara(est.k, true); rotular(); } }

  // ---------- cambio de escena
  function escena(k, mover = true) {
    if (!ORDEN[est.modo].includes(k)) k = ORDEN[est.modo][0]; const antes = est.k; parar(); est.k = k; est.sel = est.sob = -1; U.uSel.value = -1; const r = RANGO[k]; est.anio = r ? r[1] : Y1; U.uRev.value = 1; U.uCorte.value = k === 'jornada' ? JOR[est.anio][1] / 40 : -1;
    U.uA.value = POS[antes || k] || llenar(antes || k); U.uB.value = POS[k] || llenar(k); U.uF.value = antes && antes !== k && !quieto ? 0 : 1; colorear(!!antes); valorB = k === 'relieve' ? .6 : 0; U.uAb.value = k === 'series' ? 1 : 0; U.uFlujo.value = ({ decisiones: 1, series: 1, jornada: .5 })[k] || 0; if (quieto || !antes) U.uV.value = valorB;
    document.querySelectorAll('#escenas button').forEach(b => { const s = b.dataset.k === k; b.setAttribute('aria-current', s); if (s) b.parentNode.scrollTo({ left: b.offsetLeft - 40, behavior: quieto ? 'auto' : 'smooth' }); });
    if (mover) camara(k, !antes); rotular(); textos(); reglaTiempo(); ficha(); $('lectura').scrollTop = 0; try { history.replaceState(null, '', '#' + (est.modo === 'ped' ? 'ped/' : '') + k); } catch (e) { /* sin historial */ }
  }
  let valorB = 0;
  function barra() { $('escenas').innerHTML = ORDEN[est.modo].map(k => `<button type="button" data-k="${k}">${esc(TX[est.modo][k].nombre)}</button>`).join(''); $('escenas').querySelectorAll('button').forEach(b => { b.onclick = () => escena(b.dataset.k); }); }
  function modo(m) { est.modo = m; document.body.classList.toggle('ped', m === 'ped'); $('b-ped').setAttribute('aria-pressed', m === 'ped'); barra(); if (m === 'normal' || dec >= 0) decidir(-1); medidas(); escena(m === 'ped' ? 'jornada' : est.k && ORDEN.normal.includes(est.k) ? est.k : 'decisiones'); }
  // ---------- reproducción
  let reloj = 0; const rotBoton = () => { $('tocar').textContent = U_(est.corre ? 'pausar' : 'reproducir'); }, parar = () => { clearInterval(reloj); est.corre = false; rotBoton(); };
  $('tocar').onclick = () => { if (est.corre) return parar(); const r = RANGO[est.k]; est.corre = true; rotBoton(); if (est.anio >= r[1]) ponerAnio(r[0]); reloj = setInterval(() => { if (est.anio >= r[1]) return parar(); ponerAnio(est.anio + 1); }, est.k === 'jornada' || est.k === 'ganancia' ? 160 : 95); };
  $('regla').oninput = e => { parar(); ponerAnio(+e.target.value); };
  $('ant').onclick = () => { const o = ORDEN.ped; escena(o[Math.max(0, o.indexOf(est.k) - 1)]); }; $('sig').onclick = () => { const o = ORDEN.ped, i = o.indexOf(est.k); if (i === o.length - 1) location.href = (ES ? 'globo' : 'globe') + '.html#ped'; else escena(o[i + 1]); };
  $('b-ped').onclick = () => modo(est.modo === 'ped' ? 'normal' : 'ped'); $('b-enc').onclick = () => camara(est.k);
  $('dec').innerHTML = `<option value="-1">${esc(U_('sin'))}</option>` + dims.map((d, j) => `<option value="${j}">${esc(d[0])}</option>`).join(''); $('dec').onchange = e => { decidir(+e.target.value); refrescar(); };

  // ---------- qué hilo está bajo el cursor
  const PM = new THREE.Matrix4(); let ult = 0, abajo = null;
  function cerca(x, y) {
    const k = est.k; if (['jornada', 'ganancia'].includes(k) || U.uF.value < 1) return -1; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const e = PM.elements, d = POS[k].image.data, W = innerWidth / 2, H = innerHeight / 2; let m = k === 'series' ? 14 : 9, mejor = -1; const a = k === 'mundo' ? NE : 0, b = k === 'series' ? NS : k === 'mundo' ? NE + NW : NE, px = x - W, py = H - y, rev = U.uRev.value * (N - 1);
    for (let i = a; i < b; i++) for (let j = k === 'series' ? N - 12 : 0; j < N; j++) { if (j > rev) break; const o = (i * N + j) * 4; if (d[o + 3] < -.5) continue; const w = e[3] * d[o] + e[7] * d[o + 1] + e[11] * d[o + 2] + e[15], sx = (e[0] * d[o] + e[4] * d[o + 1] + e[8] * d[o + 2] + e[12]) / w * W - px; if (sx > 14 || sx < -14) continue; const sy = (e[1] * d[o] + e[5] * d[o + 1] + e[9] * d[o + 2] + e[13]) / w * H - py, q = Math.hypot(k === 'series' ? sx : sx * .45, sy); if (q < m) { m = q; mejor = i; } }
    return mejor;
  }
  lienzo.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || abajo || performance.now() - ult < 45) return; ult = performance.now(); raton = [e.clientX, e.clientY]; const i = cerca(e.clientX, e.clientY); if (i === est.sob) { if (i >= 0) aviso(); return; } est.sob = i; lienzo.style.cursor = i >= 0 ? 'pointer' : ''; if (est.sel < 0) U.uSel.value = i; aviso(); });
  lienzo.addEventListener('pointerleave', () => { est.sob = -1; if (est.sel < 0) U.uSel.value = -1; aviso(); });
  lienzo.addEventListener('pointerdown', e => { abajo = [e.clientX, e.clientY]; vuelo = null; }); addEventListener('pointerup', e => { if (abajo && e.target === lienzo && Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) < 5) elegir(cerca(e.clientX, e.clientY)); abajo = null; });
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; const o = ORDEN[est.modo], i = o.indexOf(est.k); if (e.key === 'Escape') elegir(-1); if (e.key === 'ArrowRight' && i < o.length - 1) escena(o[i + 1]); if (e.key === 'ArrowLeft' && i) escena(o[i - 1]); });

  // ---------- bucle
  let t0 = performance.now();
  function cuadro(t = performance.now(), fijo) {
    const dt = fijo ? 1 : Math.min(.05, (t - t0) / 1000); t0 = t; U.uT.value += fijo ? .02 : quieto ? 0 : dt; if (U.uF.value < 1) { U.uF.value = Math.min(1, U.uF.value + dt / 1.7); if (U.uF.value === 1) U.uA.value = U.uB.value; } U.uFC.value = Math.min(1, U.uFC.value + dt / 1.1); U.uV.value += (valorB - U.uV.value) * Math.min(1, dt * 3);
    const ver = CAPAS[est.k]; todas.forEach(m => { const o = ver.includes(m) ? 1 : 0; if (m.o !== o) opac(m, o > m.o ? (U.uF.value > .45 || m.isLineSegments ? Math.min(1, m.o + dt * 1.6) : m.o) : Math.max(0, m.o - dt * 2.6)); });
    if (vuelo) { vuelo.u = Math.min(1, vuelo.u + dt / 1.7); const q = suave(vuelo.u); cam.position.lerpVectors(vuelo.p0, vuelo.p, q); O.target.lerpVectors(vuelo.t0, vuelo.t, q); if (vuelo.u === 1) vuelo = null; } O.update();
    // la mirada acompaña levemente al cursor: los hilos tienen fondo
    if (!quieto && !fijo) { vai[0] += (vaiM[0] - vai[0]) * Math.min(1, dt * 2.4); vai[1] += (vaiM[1] - vai[1]) * Math.min(1, dt * 2.4); }
    const c0 = cam.position.clone(), d0 = c0.distanceTo(O.target); cam.position.x += vai[0] * d0 * .035; cam.position.y -= vai[1] * d0 * .022; cam.lookAt(O.target); cam.updateMatrixWorld();
    LUZ.pintar(); colocar(); cam.position.copy(c0);
  }
  const vai = [0, 0], vaiM = [0, 0]; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { vaiM[0] = e.clientX / innerWidth * 2 - 1; vaiM[1] = e.clientY / innerHeight * 2 - 1; } });
  // ---------- arranque
  $('b-ped').textContent = U_('ped'); $('b-enc').textContent = U_('restablecer'); $('b-sim').textContent = U_('simbolos'); $('ant').textContent = U_('anterior'); $('l-dec').textContent = U_('color');
  const idioma = document.querySelector('.cambiar-idioma'), hrefI = idioma.getAttribute('href'); idioma.addEventListener('click', () => { idioma.href = hrefI + location.hash; });
  // símbolos, cita y enlaces
  const caj = $('cajon'), abrir = si => { caj.hidden = !si; $('b-sim').setAttribute('aria-expanded', si); if (si) $('cierra').focus(); };
  caj.innerHTML = `<button id="cierra" type="button" aria-label="${esc(U_('cerrar'))}">×</button><h2>${esc(MT.simbolos.titulo)}</h2><dl>${mp.simbolos.map(q => `<dt>${esc(ES ? q[0] : q[3] || q[0])}</dt><dd>${esc(ES ? q[1] : q[2])}</dd>`).join('')}</dl><ul><li><a href="${ES ? 'glosario' : 'glossary'}.html">${esc(MT.simbolos.enlace_glosario)}</a></li><li><a href="${BASE}descargas/${ES ? 'eeuu_tabla_especificaciones' : 'eeuu_specifications_table_en'}.csv" download>${esc(U_('tabla'))}</a></li><li><a href="${ES ? 'lamina' : 'plate'}.html">${esc(U_('lamina'))}</a></li></ul><p>${MT.panel.cita} <a href="https://doi.org/10.5281/zenodo.24551894">10.5281/zenodo.24551894</a></p>`;
  $('b-sim').onclick = () => abrir(caj.hidden); $('cierra').onclick = () => { abrir(false); $('b-sim').focus(); }; addEventListener('keydown', e => { if (e.key === 'Escape' && !caj.hidden) abrir(false); });
  addEventListener('hashchange', () => { const q = location.hash.slice(1).split('/'), m = q[0] === 'ped' ? 'ped' : 'normal', k = q[q.length - 1]; if (m !== est.modo) modo(m); if (ORDEN[m].includes(k) && k !== est.k) escena(k); });
  const partes = location.hash.slice(1).split('/').filter(Boolean); est.modo = partes[0] === 'ped' ? 'ped' : 'normal'; const k0 = partes[partes.length - 1]; $('b-ped').setAttribute('aria-pressed', est.modo === 'ped'); document.body.classList.toggle('ped', est.modo === 'ped'); decidir(-1); barra(); medidas(); escena(k0 && ORDEN[est.modo].includes(k0) ? k0 : ORDEN[est.modo][0]); medidas(); if (document.fonts) document.fonts.ready.then(rotular);
  addEventListener('resize', medidas); $('carga').classList.add('fin'); window.MAPA = { est, escena, modo, decidir, refrescar, ponerAnio, elegir, cerca, cuadro, U, FIJOS }; if (foto) for (let i = 0; i < 4; i++) cuadro(0, true); else R.setAnimationLoop(t => cuadro(t));
}
$('carga').firstChild.data = TX.ui.carga; iniciar().catch(e => { console.error(e); $('carga').textContent = TX.ui.error; });
