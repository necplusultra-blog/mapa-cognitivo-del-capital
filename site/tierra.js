// La Tierra detrás de las páginas: la portada y los capítulos muestran la misma esfera del Globo (globo.js), con los mismos
// datos, y la cámara vuela de una mirada a otra según lo que se lee. Cada bloque con data-vista es una ventana; sus miradas
// están en plantillas/capitulos.yml y llegan aquí en <script id="vistas">.
// En el teléfono, con ahorro de datos, sin WebGL 2 o si se pidió menos movimiento, se ven fotografías de esas mismas miradas
// (imagenes/tierra/, hechas con herramientas/tierra/fotos.py). Mapa cognitivo del capital — Pablo Jiménez Cea. Licencia MIT.
const cfg = JSON.parse(document.getElementById('vistas').textContent), V = cfg.vistas, B = cfg.base;
const cielo = document.getElementById('cielo'), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, movil = () => innerWidth < 860, args = new URLSearchParams(location.search);
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
// ?fija muestra las fotografías aunque se pueda dibujar en vivo; ?quieto monta el motor sin animarlo, para hacer las fotografías
const viva = !args.has('fija') && !quieto && (!movil() || args.has('quieto')) && !(navigator.connection && navigator.connection.saveData) && webgl();

// ---------- fotografías
const fotos = [0, 1].map(() => { const i = new Image(); i.className = 'foto'; i.alt = ''; i.decoding = 'async'; cielo.append(i); return i; });
let cual = 0, puesta = '';
const ruta = f => `${B}imagenes/tierra/${f}${movil() ? '-m' : ''}.webp`;
function foto(f) {
  if (!f || f === puesta) return; puesta = f; const n = fotos[cual ^= 1], v = fotos[cual ^ 1];
  n.onload = () => { if (puesta !== f) return; n.classList.add('ver'); v.classList.remove('ver'); }; n.src = ruta(f); if (n.complete && n.naturalWidth) n.onload();
}

// ---------- qué ventana se está leyendo
const ventanas = $$('.ventana[data-vista]').map(e => ({ e, k: e.dataset.vista })), lista = document.getElementById('capitulos'), pasos = lista ? $$('.capitulo', lista) : [];
let G = null, ahora = '', sobre = null, tVuelo = 0, visible = true, cajas = [];
const medir = () => { cajas = sobre ? $$('.sobre, .puertas, .contador, .lectura-tierra, .capitulo.activo .dentro', sobre).map(e => e.getBoundingClientRect()).filter(r => r.width && r.bottom > 0 && r.top < innerHeight).map(r => [r.left - 10, r.top - 6, r.right + 14, r.bottom + 6]) : []; const b = document.querySelector('.barra'); cajas.push([0, 0, innerWidth, b ? b.offsetHeight + 4 : 60]); };
function mirar(k, e, ya) {
  sobre = e || sobre; if (k === ahora || !V[k]) return; const antes = ahora; ahora = k; document.body.dataset.mirada = k; document.body.classList.toggle('con-hilos', !!V[k].hilos);
  if (!G) return foto(k === 'apertura' && viva && !fallo ? 'apertura-noche' : V[k].foto);
  clearTimeout(tVuelo); tVuelo = setTimeout(() => G.vista({ ...V[k], ya }), ya || !antes ? 0 : 90);
}
let paso = -1;
function elegirPaso(i) { if (i === paso) return; paso = i; pasos.forEach((p, j) => p.classList.toggle('activo', j === i)); medir(); }
let puerta = null, raton = null;
function leer() {
  const H = innerHeight; let m = 0, k = null, e = null;
  for (const v of ventanas) { const r = v.e.getBoundingClientRect(), a = Math.min(r.bottom, H) - Math.max(r.top, 0); if (a > m) { m = a; k = v.k; e = v.e; } }
  if (lista) { const r = lista.getBoundingClientRect(), a = Math.min(r.bottom, H) - Math.max(r.top, 0);
    if (a > m || (a > 0 && a >= H * .5)) { m = a; e = lista; const fijo = getComputedStyle(lista.firstElementChild).position === 'sticky';
      if (fijo) { const x = Math.max(0, Math.min(.9999, -r.top / Math.max(1, r.height - H))); const i = raton != null ? raton : Math.floor(x * pasos.length); elegirPaso(i); k = pasos[i].dataset.vista; }
      else { let q = 0; pasos.forEach((p, i) => { const s = p.getBoundingClientRect(), b = Math.min(s.bottom, H) - Math.max(s.top, 0); if (b > q) { q = b; k = p.dataset.vista; } }); } } }
  const v = m > 2; if (v !== visible) { visible = v; if (G) G.pausa(!v); } if (k) mirar(k === 'apertura' && puerta ? puerta : k, e);
  medir(); document.body.classList.toggle('arriba', scrollY < 40);
}
let pend = 0; const pedir = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; leer(); }); };
addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
if ('ResizeObserver' in window) new ResizeObserver(pedir).observe(document.body);

// las puertas de la portada cambian lo que se ve detrás
$$('.puerta').forEach(p => { const si = () => { puerta = p.dataset.puerta; pedir(); }, no = () => { puerta = null; pedir(); }; p.addEventListener('pointerenter', e => e.pointerType === 'mouse' && si()); p.addEventListener('focus', si); p.addEventListener('pointerleave', no); p.addEventListener('blur', no); });
// el cursor sobre un nombre lo elige; con una espera breve, para poder cruzar la lista hacia los apartados sin cambiar de capítulo
let espera = 0;
pasos.forEach((p, i) => { const h = p.querySelector('h3 a'); h.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(espera); espera = setTimeout(() => { raton = i; pedir(); }, 110); } });
  h.addEventListener('pointerleave', () => clearTimeout(espera)); p.addEventListener('focusin', () => { raton = i; pedir(); }); });
if (lista) addEventListener('scroll', () => { raton = null; }, { passive: true });

// ---------- la Tierra en vivo
let fallo = false;
const MARCO = window.GLOBO_MARCO = { lang: cfg.lang, base: B, inicio: 'proletariado', encender: false, zonas: () => cajas,
  listo(g) { G = g; window.TIERRA = g; if (args.has('quieto')) { g.pausa = () => {}; g.R.domElement.style.transition = 'none'; } const k = ahora || Object.keys(V)[0]; g.R.domElement.style.opacity = 0; g.vista({ ...V[k], ya: true }); g.pausa(false);
    let n = 0; const ver = () => { if (++n < 4) return requestAnimationFrame(ver); cielo.classList.add('viva'); g.R.domElement.style.opacity = 1; }; requestAnimationFrame(ver); if (!visible) g.pausa(true); reloj(); },
  falla() { fallo = true; if (G) { G.pausa(true); G = null; cielo.classList.remove('viva'); } cielo.querySelectorAll('.motor').forEach(e => e.remove()); const k = ahora; ahora = ''; if (k) mirar(k); } };
function reloj() {   // en la escena del antagonismo corren los meses: se dice cuál
  const e = $$('.lectura-tierra .mes'); if (!e.length) return; const f = new Intl.DateTimeFormat(cfg.lang === 'es' ? 'es-CL' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  setInterval(() => { if (!visible || !G) return; const m = G.est.mes, a = Math.floor(m + .02), t = f.format(new Date(Date.UTC(a, Math.max(0, Math.min(11, Math.floor((m - a) * 12 + .02))), 15))); e.forEach(x => { if (x.textContent !== t) x.textContent = t; }); }, 200);
}
const guion = u => new Promise((s, n) => { const e = document.createElement('script'); e.src = u; e.onload = s; e.onerror = n; document.head.append(e); });
async function montar() {
  const casa = document.createElement('div'); casa.className = 'motor'; cielo.append(casa); const r = MARCO.raiz = casa.attachShadow({ mode: 'open' });
  // el mismo andamio de globo.html: el motor escribe en estos elementos, aunque aquí sólo se vean el lienzo y los rótulos
  const oculto = ['carga', 'lamina', 'pines', 'foto', 'tip', 'b-ped', 'b-recorrer', 'b-panel', 'b-capas', 'apertura', 'ap-1', 'ap-2', 'texto', 'titulo', 'cifra', 'odo', 'unidad', 'leida', 'que', 'formas', 'lectura', 'hoja', 'b-hoja', 'colores', 'b-clave', 'b-costura', 'costura', 'glosa', 'pista', 'mas', 'pensar', 'lejos', 'clave', 'volver', 'guia', 'g-paso', 'g-ant', 'g-sig', 'g-salir', 'ficha', 'cajon', 'p-panel', 'p-capas', 'cierra-cajon', 'panel', 'capas', 'escenas', 'tiempo', 'tocar', 'anio', 'fijo'];
  r.innerHTML = `<style>:host{position:absolute;inset:0}#lienzo{position:absolute;inset:0;width:100%;height:100%;display:block;transition:opacity 1.6s}#rotulos,#avisos{position:absolute;inset:0;overflow:hidden;pointer-events:none;font-family:"IBM Plex Sans Condensed",sans-serif;color:#f1ecdf;transition:opacity .6s}
    #rotulos span{position:absolute;left:0;top:0;white-space:nowrap;padding-left:8px;font-size:14px;line-height:1.2;text-shadow:0 0 7px #05070b,0 0 3px #05070b,0 0 2px #05070b;transition:opacity .35s}
    #rotulos span:not(.lugar)::before{content:"";position:absolute;left:0;top:3px;height:calc(100% + 26px);width:1px;background:linear-gradient(rgba(241,236,223,.9),rgba(241,236,223,.25))}
    #rotulos span.iz{padding:0 8px 0 0;text-align:right}#rotulos span.iz::before{left:auto;right:0}
    #rotulos span:not(.lugar)::after{content:"";position:absolute;inset:-14px -26px -12px -18px;z-index:-1;background:radial-gradient(closest-side,rgba(5,7,11,.46),rgba(5,7,11,.28) 55%,transparent)}
    #rotulos em{display:block;font:300 25px/1.02 Newsreader,serif;letter-spacing:-.015em;font-variant-numeric:lining-nums tabular-nums}#rotulos small{font-size:13px;color:#dcd7c9;display:block;line-height:1.2}#rotulos .lugar{font-size:13.5px;padding:0}
    .aviso{position:absolute;left:0;top:0;white-space:nowrap;font-size:14.5px;line-height:1.2;font-weight:600;opacity:0;transition:opacity .35s;text-shadow:0 0 7px #05070b,0 0 3px #05070b,0 0 2px #05070b}.aviso small{display:block;font-weight:400;font-size:13.5px;color:#dcd7c9}
    [hidden],.oc{display:none!important}</style><canvas id="lienzo"></canvas><div id="rotulos"></div><svg id="hilo" class="oc"></svg><div id="avisos" hidden></div>
    <div class="oc">${oculto.map(i => `<div id="${i}"></div>`).join('')}<canvas id="pulso"></canvas><input id="regla" type="range"></div>`;
  const q = `?v=${cfg.v}`; await Promise.all([guion(`${cfg.lang === 'es' ? B : ''}globo-textos.js${q}`), window.d3 ? 0 : guion(`${B}vendor/d3.min.js`)]);
  await import(new URL(`${B}globo.js${q}`, document.baseURI).href);
}
MARCO.encender = !!(V.apertura && V.apertura.encender) && scrollY < innerHeight * .5;
leer();
if (viva) { const ir = () => montar().catch(e => { console.error(e); MARCO.falla(e); }); if (document.readyState === 'complete') ir(); else addEventListener('load', () => setTimeout(ir, 60)); setTimeout(() => { if (!G) MARCO.falla(); }, 15000); }
