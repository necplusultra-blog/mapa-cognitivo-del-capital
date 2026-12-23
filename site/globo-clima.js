// Escena «Clima»: calentamiento desde 1850, El Niño de 2026 semana a semana, hielo, petróleo e instalaciones que emiten CO2.
// Datos: data/globo_clima.json y .bin (sismografo/globo_clima.py) e imágenes globo/clima_*.webp (herramientas/clima/datos.py).
// Las imágenes son mosaicos: una casilla por año o por quincena. Se cargan como pila de capas y globo-luz.js interpola entre dos.
// Los datos de El Niño, del hielo de hoy y de la temperatura se renuevan cada día en la rama «datos-diarios» del repositorio
// (herramientas/clima/diario.py); si no responde, se usa la copia incluida en el sitio.
// Lo llama globo-capas.js; los textos están en contenido/globo.yml (escenas.clima).
import * as THREE from 'three';

const REMOTO = 'https://raw.githubusercontent.com/necplusultra-blog/mapa-cognitivo-del-capital/datos-diarios/';

export async function crear(M, { humo }) {
  const { BASE, mat, capa, capas, suma, normal, U, P, puntos, numeros, marcas, fmt, esc, X, LANG, nom, pct, est, quieto, md } = M;
  const diario = Promise.race([fetch(REMOTO + 'diario.json').then(r => r.ok ? r.json() : null), new Promise(s => setTimeout(s, 4000, null))]).catch(() => null);
  const [d, bin, v0] = await Promise.all([fetch(BASE + 'data/globo_clima.json').then(r => r.json()), fetch(BASE + 'data/globo_clima.bin').then(r => r.arrayBuffer()).then(b => new Int16Array(b)), diario]);
  const COPIA = { aire: d.aire.v.length, mar: d.mar.capas, hielo: d.hielo.capas, hoy: 2 }, vivo = v0 && v0.version === 1 && v0.dia >= d.dia && v0.aire.v.length >= COPIA.aire && v0.mar.capas >= COPIA.mar ? v0 : null;
  if (vivo) { d.dia = vivo.dia; for (const k of ['aire', 'mar', 'hielo', 'hoy']) Object.assign(d[k], vivo[k]); }
  const { aire: A, mar: E, hielo: H, petroleo: O, plantas: I } = d, FA = A.ini + A.v.length - 1, FH = H.ini + H.art.length - 1, FP = O.ini + O.mundo.length - 1, NS = E.semanas.length - 1;
  const PCT = x => pct(fmt(x)), entre = (x, a, b) => Math.max(a, Math.min(b, x)), sg = (x, n = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), n);

  // ---------- pilas de imágenes
  const pilas = {}, HOY = { cols: 1, w: 1440, h: 720, lo: -6, hi: 8 };
  async function pila(k, z, n) {
    const trae = src => new Promise((s, no) => { const q = new Image(); q.crossOrigin = 'anonymous'; q.onload = () => s(q); q.onerror = no; q.src = src; });
    const i = await (vivo && k !== 'hielo' ? trae(REMOTO + 'globo/clima_' + k + '.webp?' + vivo.dia).catch(() => null) : Promise.resolve(null)) || await trae(BASE + 'globo/clima_' + k + '.webp').then(q => { n = Math.min(n, COPIA[k]); return q; }), c = document.createElement('canvas'); c.width = i.width; c.height = z.h;
    const x = c.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(n * z.w * z.h);
    for (let f = 0; f * z.cols < n; f++) { x.drawImage(i, 0, f * z.h, i.width, z.h, 0, 0, i.width, z.h); const b = x.getImageData(0, 0, i.width, z.h).data;
      for (let q = 0; q < z.cols && f * z.cols + q < n; q++) for (let y = 0; y < z.h; y++) for (let a = 0, s = (y * i.width + q * z.w) * 4, t = ((f * z.cols + q) * z.h + y) * z.w; a < z.w; a++) o[t + a] = b[s + a * 4]; }
    const t = new THREE.DataArrayTexture(o, z.w, z.h, n); Object.assign(t, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: k === 'hielo' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true }); pilas[k] = t;
  }
  // sólo una de las tres imágenes a la vez; al cambiar, la anterior se apaga primero
  const MODO = { calor: ['aire', 1, () => est.anioT - A.ini, A], nino: ['mar', 2, () => est.semana / 2, E], hielo: ['hielo', 3, () => est.anioH - H.ini, H], hoy: ['hoy', 4, () => 0, HOY] };
  let activa = null, pos = 0, ver = 0;
  function cuadro(dt) {
    const pide = ['nino', 'hielo', 'calor', 'hoy'].find(k => capas[k] && capas[k].m && pilas[MODO[k][0]]) || null, paso = v => quieto ? 1 : Math.min(1, dt * v);
    if (pide !== activa) { ver += (0 - ver) * paso(5); if (ver < .02 || !activa) { ver = 0; activa = pide; if (activa) { const m = MODO[activa]; U.uCli.value = pilas[m[0]]; pos = m[2](); U.uCliR.value.set(m[3].lo || 0, m[3].hi || 1, m[3].capas ? m[3].capas - 1 : 0, 0); } } }
    if (activa && pide === activa) { const m = MODO[activa], q = m[2](); ver += (1 - ver) * paso(2.2); pos += (q - pos) * (Math.abs(q - pos) > 12 ? paso(3) : paso(9)); if (Math.abs(q - pos) < .004) pos = q; const a = Math.floor(pos); U.uCliK.value.set(a, a + 1, pos - a, m[1]); if (pos === a) U.uCliK.value.y = a; }
    U.uCliV.value = activa ? ver : 0;
    if (U.uAG) { U.uAG.value += (est.anioH + .999 - U.uAG.value) * paso(6); }
  }
  if (est.anioT >= 2026) est.anioT = FA; if (est.semana >= 48) est.semana = NS;
  // un grupo vacío hace que la capa exista y tenga su aparición gradual
  const vacia = k => capa(k, new THREE.Group(), { value: 0 });
  const hoy = () => { vacia('hoy'); return pila('hoy', HOY, 2); };
  const calor = () => { vacia('calor'); return pila('aire', A, A.v.length); };

  // ---------- puntos del archivo binario: glaciares, petróleo, antorchas e instalaciones
  const [nG, nO, nF, nI] = d.n, i0 = [0, nG * 3, (nG + nO) * 3, (nG + nO + nF) * 3], lon = i => bin[i] / 180, lat = i => bin[i + 1] / 180;
  function nubeDe(k, n, llena, orden, vs, fs, uni, ex = suma) {
    const a = new Float32Array(n * 3), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) llena(i, a, b);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('q', new THREE.BufferAttribute(b, 4)); const op = { value: 0 };
    const p = new THREE.Points(g, mat(ex, vs, fs, { op, ...uni })); if (orden) p.renderOrder = orden; capa(k, p, op);
  }
  const LADO = 'smoothstep(.0,.22,dot(P,normalize(cameraPosition-P)))';

  // ---------- El Niño: la región 3.4, donde se mide, y los países en que la FAO y el PMA lo vinculan con el hambre
  async function nino() {
    vacia('nino'); const g = [], L = (a, b, c, e) => { for (let i = 0; i <= 40; i++) g.push(a + (c - a) * i / 40, b + (e - b) * i / 40, 0); }; L(-170, 5, -120, 5); L(-120, 5, -120, -5); L(-120, -5, -170, -5); L(-170, -5, -170, 5);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g), 3)); const op = { value: 0 };
    capa('nino', new THREE.Line(b, mat({ ...normal }, 'varying float a; void main(){ vec3 P=sitio(position.xy); a=' + LADO + '; gl_Position=projectionMatrix*modelViewMatrix*vec4(P*1.002,1.); }', 'uniform float op; varying float a; void main(){ gl_FragColor=vec4(vec3(1.,.95,.86)*1.1,a*op*.9); }', { op })), op);
    marcas('m_nino', E.hambre.filter(([k]) => P[k]).map(([k, n]) => ({ tipo: 'hambruna', lat: P[k].c[0], lng: P[k].c[1], px: 8 + n * 2, tip: `<b>${esc(nom(k))}</b><br><span class="n">${X('clima.tip_hambre', { n: fmt(n, 1) })}</span>` })));
    return pila('mar', E, E.capas);
  }

  // ---------- hielo: el mar helado de cada verano y un punto por cada 2 gigatoneladas perdidas por los glaciares
  function hielo() {
    U.uAG = { value: est.anioH + .999 }; vacia('hielo');
    nubeDe('hielo', nG, (i, a, b) => { const j = i0[0] + i * 3; a.set([lon(j), lat(j), 0], i * 3); b.set([bin[j + 2] + Math.random(), Math.random(), Math.random(), 0], i * 4); }, 0, `attribute vec4 q; uniform float uAG,uPx,uT,op; varying float a,n;
      void main(){ float ed=uAG-q.x; if(ed<=0.||op<.003){ gl_Position=vec4(2.); gl_PointSize=0.; return; } vec3 P=sitio(position.xy); n=exp(-ed*1.6); vec4 m=modelViewMatrix*vec4(P*(1.0025+alto(position.xy)+terreno(vec2((position.x+180.)/360.,(position.y+90.)/180.),0.)),1.);
        a=${LADO}*(.55+.45*sin(uT*1.3+q.y*40.)*q.z)*(.62+2.4*n); gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp(4.4/-m.z,1.8,6.5)*(1.+1.1*n); }`,
    'uniform float op; varying float a,n; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(mix(vec3(.30,.78,1.),vec3(1.,.98,.92),n)*exp(-d*d*4.)*a*op,.5); }', {});
    return pila('hielo', H, H.capas);
  }

  // ---------- petróleo: un punto = 1 millón de toneladas al año, en los yacimientos de cada país; encima, el gas que se quema
  const LO = numeros(), anP = y => entre(Math.round(y) - O.ini, 0, O.mundo.length - 1);
  function ponerPetroleo() { const f = LO.image.data; for (const k in O.paises) if (P[k]) f[P[k].i * 4] = O.paises[k][anP(est.anioP)]; LO.needsUpdate = true; }
  function petroleo() {
    const a = new Float32Array(nO * 3), b = new Float32Array(nO * 2), c = {}; for (let i = 0; i < nO; i++) { const j = i0[1] + i * 3, k = d.ids[bin[j + 2]]; c[k] = (c[k] || 0) + 1; a.set([lon(j), lat(j), 0], i * 3); b.set([P[k] ? P[k].i : 255, c[k] - 1], i * 2); }
    ponerPetroleo(); puntos('petroleo', [a, b], LO, '#ffc06a', 1.35, 4.4, .2);
    nubeDe('petroleo', nF, (i, a, b) => { const j = i0[2] + i * 3; a.set([lon(j), lat(j), 0], i * 3); b.set([bin[j + 2] / 10000, Math.random(), Math.random(), 0], i * 4); }, 3, `attribute vec4 q; uniform float uPx,uT,op,uQue; varying float a,z;
      void main(){ if(op<.003||uQue<.01){ gl_Position=vec4(2.); gl_PointSize=0.; return; } vec3 P=sitio(position.xy); z=q.x; vec4 m=modelViewMatrix*vec4(P*(1.0035+alto(position.xy)),1.); float f=.72+.28*sin(uT*(7.+5.*q.y)+q.z*60.)*sin(uT*3.1+q.y*30.);
        a=${LADO}*f*uQue*smoothstep(.02,.30,q.x+.05); gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp((3.6+24.*sqrt(q.x))/-m.z,2.,26.); }`,
    `uniform float op; varying float a,z; void main(){ vec2 u=(gl_PointCoord-.5)*2.; float d=length(u); if(d>1.) discard; float h=exp(-d*d*2.8),n=exp(-d*d*26.); gl_FragColor=vec4((vec3(1.,.27,.045)*h*(.26+.7*z)+vec3(1.,.80,.46)*n*(.7+.9*z))*a*op*smoothstep(1.,.7,d),.5); }`, { uQue: QUE });
  }
  const QUE = { value: 1 };   // la quema de gas se mide desde 2012: antes de ese año no se dibuja

  // ---------- instalaciones: la luz crece con la emisión y el humo deriva como en «Emisiones»
  const TONO = { carbon: '#ff9440', gas: '#74bdff', petroleo: '#ffe27a', acero: '#ff4d86', cemento: '#efe9da', biomasa: '#86d06e', residuos: '#b79be0' };
  function plantas() {
    const C = I.clases.map(k => new THREE.Color(TONO[k])), cl = i => Math.floor(bin[i0[3] + i * 3 + 2] / 5000), mt = i => { const v = bin[i0[3] + i * 3 + 2] - cl(i) * 5000; return (v / 600) ** 2; };
    const co = new Float32Array(nI * 3); for (let i = 0; i < nI; i++) { const c = C[cl(i)]; co.set([c.r, c.g, c.b], i * 3); }
    nubeDe('plantas', nI, (i, a, b) => { const j = i0[3] + i * 3; a.set([lon(j), lat(j), 0], i * 3); b.set([Math.sqrt(mt(i)), Math.random(), Math.random(), 0], i * 4); }, 3, `attribute vec4 q; attribute vec3 co; uniform float uPx,uT,op; varying vec3 c; varying float z;
      void main(){ if(op<.003){ gl_Position=vec4(2.); gl_PointSize=0.; return; } vec3 P=sitio(position.xy); z=q.x; vec4 m=modelViewMatrix*vec4(P*(1.003+alto(position.xy)),1.); c=co*${LADO}*(.88+.12*sin(uT*1.4+q.y*40.))*smoothstep(q.z*.6,q.z*.6+.4,op);
        gl_Position=projectionMatrix*m; gl_PointSize=uPx*clamp((2.6+5.2*q.x)/-m.z,1.6,30.); }`,
    'uniform float op; varying vec3 c; varying float z; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4((c*c*exp(-d*d*4.4)*(.34+.10*z)+mix(c,vec3(dot(c,vec3(.33))),.55)*exp(-d*d*30.)*(.45+.10*z))*op*smoothstep(1.,.7,d),.5); }', {});
    capas.plantas.o[0][0].geometry.setAttribute('co', new THREE.BufferAttribute(co, 3));
    // el humo: una voluta por cada 2 millones de toneladas de las instalaciones mayores
    const v = []; for (let i = 0; i < nI && mt(i) >= 3; i++) for (let n = Math.min(9, Math.round(mt(i) / 2)); n > 0; n--) v.push(lon(i0[3] + i * 3), lat(i0[3] + i * 3), 1, 0);
    const L = numeros(); for (let i = 0; i < 256; i++) L.image.data[i * 4] = 1e6; L.needsUpdate = true; humo('plantas', new Float32Array(v), L, .62);
  }

  // ---------- relojes, cifras y leyenda de cada mirada (las pide globo.js)
  const dia = (t, o) => new Date(t + 'T12:00:00Z').toLocaleDateString(LANG === 'es' ? 'es' : 'en-GB', { ...o, timeZone: 'UTC' }), LARGA = { day: 'numeric', month: 'long', year: 'numeric' };
  const fecha = (i, largo) => dia(E.semanas[entre(Math.round(i), 0, NS)], { ...LARGA, month: largo ? 'long' : 'short' }), mes = i => fecha(i).split(' ').slice(1, 2)[0];
  const T = A.v, S = i => E.n34[entre(Math.round(i), 0, NS)], ice = () => H.art[Math.round(est.anioH) - H.ini], pet = () => O.mundo[anP(est.anioP)];
  const barras = [b => b(T.map((v, i) => [A.ini + i, Math.max(.02, v + .12)]), Math.round(est.anioT), A.ini, FA, [1850, 1900, 1950, 1975, 2000, FA]),
    b => b(E.n34.map((v, i) => [i, Math.max(.05, v)]), Math.round(est.semana), 0, NS, [0, 1, 2, 3, 4, 5, 6].map(i => Math.round(i * NS / 6)).map(i => [i, mes(i)])),
    b => b(H.art.map((v, i) => [H.ini + i, v]), Math.round(est.anioH), H.ini, FH, [1979, 1990, 2000, 2010, FH], H.ref),
    b => b(O.mundo.map((v, i) => [O.ini + i, v]), Math.round(est.anioP), O.ini, FP, [1900, 1925, 1950, 1973, 2000, FP])];
  const valor = [() => sg(T[Math.round(est.anioT) - A.ini], 2), () => sg(S(est.semana)), () => fmt(ice(), 1), () => fmt(pet()), () => fmt(I.parte), () => fmt(d.hoy.media, 1)];
  const cifra = f => ({ anio: Math.round([est.anioT, 0, est.anioH, est.anioP, 0, 0][f]), fecha: fecha(est.semana, true), ref: fmt(H.ref, 1), n: fmt(I.n), fecha_m: glosa.fecha_m });
  const glosa = { ppm: fmt(A.ppm[1]), uk: PCT(A.uk[0]), uk50: PCT(A.uk[1]), rel: fmt(E.pico[2], 1), n34: fmt(E.pico[1], 1), fecha_p: dia(E.pico[0], LARGA), fecha_n: dia(E.semanas[NS], LARGA), fecha_h: dia(H.hoy.fecha, LARGA), fecha_m: dia(d.hoy.mar, LARGA), anom: sg(d.hoy.anomalia).replace('+', ''), art_h: fmt(H.hoy.artico, 1), art_m: fmt(H.hoy.artico_media, 1), puesto: H.hoy.artico_puesto === 1 ? X('clima.puesto_1') : X('clima.puesto_n', { n: fmt(H.hoy.artico_puesto) }), n_h: sg(E.n34[NS]), aire: sg(A.v[A.v.length - 1], 2), dia: dia(d.dia, LARGA), ult: FA, mes: dia(`${FA}-${String(A.meses).padStart(2, '0')}-15`, { month: 'long' }), mes_ppm: dia(A.ppm[0] + '-15', { month: 'long', year: 'numeric' }), n12: fmt(E.n12[NS], 1), max: fmt(E.maximo, 1), gl: fmt(H.glaciares[H.glaciares.length - 1]), quema: fmt(O.bcm[O.bcm.length - 1][1]), anioq: O.bcm[O.bcm.length - 1][0], mil: PCT(I.mil), gt: fmt(I.gt, 1), usa: fmt(O.paises.USA[O.mundo.length - 1]), total: fmt(O.mundo.reduce((a, b) => a + b, 0) / 1000), mitad: O.ini + O.mundo.findIndex((_, i) => O.mundo.slice(0, i + 1).reduce((a, b) => a + b, 0) >= O.mundo.reduce((a, b) => a + b, 0) / 2) };
  function relojes() { ponerPetroleo(); QUE.value = est.anioP >= 2012 ? 1 : 0; }

  // ---------- panel de análisis
  let nB = 0; const barra = (t, v, w, c, m = '') => `<li><span class="pos">${++nB}</span><span class="nom">${esc(t)}${m ? ` <span class="muted">(${esc(m)})</span>` : ''}</span><span class="val">${v}</span><span class="barra-r"><span style="width:${entre(w, 0, 100).toFixed(1)}%;background:${c}"></span></span></li>`, lista = f => { nB = 0; return `<ol class="ranking">${f().join('')}</ol>`; };
  const h = (k, v = {}) => `<h3>${esc(X('clima.' + k, { ...glosa, ...v }))}</h3>`, p = (k, v = {}) => md(X('clima.' + k, { ...glosa, ...v })).split('\n').filter(Boolean).map(t => `<p>${t}</p>`).join(''), pie = k => `<details><summary>${esc(X('interfaz.como'))}</summary>${p(k + '_como')}</details><p class="fuente">${md(X('clima.' + k + '_fuente', glosa))}</p>`, alDia = () => `<p class="fuente">${esc(X('clima.al_dia', glosa))}</p>`;
  const helado = () => { const o = H.hoy, q = Math.max(o.antartida, o.antartida_media, o.artico, o.artico_media), f = k => [barra(X('clima.hoy_' + k), fmt(o[k], 1), o[k] / q * 100, '#dfe9ef'), barra(X('clima.hoy_' + k), fmt(o[k + '_media'], 1), o[k + '_media'] / q * 100, '#5d7382', X('clima.hoy_media'))]; return h('panel_hoy') + p('panel_hoy_texto') + lista(() => [...f('artico'), ...f('antartida')]); };
  const SEC = {
    hoy: () => h('panel_cifras') + p('panel_cifras_texto') + helado() + pie('hoy') + alDia(),
    calor: () => h('panel_calor') + p('panel_calor_texto') + lista(() => A.decadas.slice().reverse().map(([a, v]) => barra(X('clima.decada', { a }), sg(v, 2) + ' °C', Math.max(0, v) / A.decadas[A.decadas.length - 1][1] * 100, v > 1 ? '#e2553a' : v > .5 ? '#e58a4a' : '#c9a06a', a === 2020 ? `2020–${FA}` : ''))) + h('panel_origen') + p('panel_origen_texto') + pie('calor') + alDia(),
    nino: () => { const l = E.temporadas.slice().sort((a, b) => b[1] - a[1]).slice(0, 5), r = E.temporadas.slice().sort((a, b) => b[2] - a[2]).slice(0, 5), t = a => `${a}–${String(a + 1).slice(2)}`; return h('panel_nino') + p('panel_nino_texto') + lista(() => l.map(x => barra(t(x[0]), sg(x[1]) + ' °C', x[1] / l[0][1] * 100, '#e2553a'))) + h('panel_relativo') + p('panel_relativo_texto') + lista(() => r.map(x => barra(t(x[0]), sg(x[2]) + ' °C', x[2] / r[0][2] * 100, '#7ea9dc'))) + h('panel_hambre') + p('panel_hambre_texto') + lista(() => E.hambre.map(([k, n]) => barra(nom(k), fmt(n, 1) + ' M', n / E.hambre[0][1] * 100, '#ff8a80'))) + pie('nino') + alDia(); },
    hielo: () => helado() + h('panel_glaciares') + p('panel_glaciares_texto') + lista(() => H.regiones.slice(0, 12).map(([k, v]) => barra(X('clima.' + k), fmt(v), v / H.regiones[0][1] * 100, '#8fd0ea'))) + h('panel_casquetes') + p('panel_casquetes_texto') + pie('hielo') + alDia(),
    petroleo: () => { const i = anP(est.anioP), l = Object.entries(O.paises).map(([k, v]) => [k, v[i]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 12); return h('panel_petroleo', { anio: O.ini + i }) + p('panel_petroleo_texto') + lista(() => l.map(([k, v]) => barra(nom(k), fmt(v, v < 10 ? 1 : 0), v / l[0][1] * 100, '#e0a955'))) + h('panel_quema', { anio: glosa.anioq }) + p('panel_quema_texto') + lista(() => O.quema.map(([k, v]) => barra(nom(k), fmt(v, 1), v / O.quema[0][1] * 100, '#e2553a'))) + pie('petroleo'); },
    plantas: () => h('panel_clases') + p('panel_clases_texto') + lista(() => I.resumen.map(([c, n, v]) => barra(X('clima.clase_' + I.clases[c]), fmt(v), v / I.resumen[0][2] * 100, TONO[I.clases[c]], fmt(n)))) + h('panel_mayores') + p('panel_mayores_texto') + lista(() => I.mayores.map(([k, n, c, v]) => barra(n.replace(/(^|[\s-])\S/g, x => x.toUpperCase()), fmt(v, 1), v / I.mayores[0][3] * 100, TONO[I.clases[c]], nom(k)))) + pie('plantas')
  };
  return { d, HACE: { calor, hoy, nino, hielo, petroleo, plantas }, cuadro, relojes, SEC, barras, valor, cifra, glosa, fecha, TONO, FA, FH, FP, NS, hambre: E.hambre, petroleoDe: k => O.paises[k] ? O.paises[k][anP(est.anioP)] : 0, regiones: H.regiones };
}
