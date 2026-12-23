/* Portada, capítulos y páginas de texto: el menú, el trazado de los gráficos al entrar en pantalla, las cifras que ruedan, el
   contador de la portada y los hilos que se ven sobre la Tierra.
   Los hilos son los 352 cálculos de la tasa de ganancia de EE.UU. (data/mapa_series.json), cada uno respecto de su
   promedio: los mismos de la pestaña Mapa. Mapa cognitivo del capital — Pablo Jiménez Cea. Licencia MIT. */
(function () {
  'use strict';
  var RAIZ = document.currentScript.src.replace(/[^/]*$/, ''), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var m = document.querySelector('.menu'); if (m) m.onclick = function () { m.setAttribute('aria-expanded', m.nextElementSibling.classList.toggle('abierto')); };

  var caps = document.querySelector('.caps');
  if (caps) { document.addEventListener('click', function (e) { if (!caps.contains(e.target)) caps.open = false; }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') caps.open = false; }); }
  /* el botón ES | EN conserva la sección: las anclas son iguales en las dos versiones */
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a.cambiar-idioma'); if (a && location.hash) a.href = a.getAttribute('href').split('#')[0] + location.hash; });

  /* la sección pedida en la dirección (guerra.html#imperialismo): algunas aparecen cuando llegan sus datos, y los gráficos cambian
     el alto de la página al dibujarse; se vuelve a ella mientras la página se asienta, salvo que la persona ya se haya movido */
  (function () {
    var libre = !location.hash, t0 = performance.now(); function soltar() { libre = true; }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (e) { addEventListener(e, soltar, { passive: true, once: true }); });
    function ir() { if (libre || performance.now() - t0 > 12000) return; var e = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (!e || !e.getClientRects().length) return;
      var m = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; if (Math.abs(e.getBoundingClientRect().top - m) > 3) e.scrollIntoView({ behavior: 'instant', block: 'start' }); }
    addEventListener('load', ir); if ('ResizeObserver' in window) new ResizeObserver(ir).observe(document.body);
  })();

  /* tablas más anchas que la pantalla: primera columna fija, aviso y desplazamiento con el teclado */
  function anchas() { document.querySelectorAll('.tablewrap').forEach(function (w) {
    if (!w.clientWidth) return; var a = w.scrollWidth > w.clientWidth + 4, v = w.previousElementSibling, hay = v && v.classList.contains('desliza');
    w.classList.toggle('ancha', a); if (a) w.tabIndex = 0; else w.removeAttribute('tabindex');
    if (a && !hay) { v = document.createElement('p'); v.className = 'desliza'; v.setAttribute('aria-hidden', 'true'); v.textContent = document.documentElement.lang === 'en' ? 'Slide the table →' : 'Deslice la tabla →'; w.before(v);
      w.onscroll = function () { w.classList.toggle('fin', w.scrollLeft + w.clientWidth > w.scrollWidth - 6); }; } else if (!a && hay) v.remove(); }); }
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(anchas); document.querySelectorAll('.tablewrap').forEach(function (w) { ro.observe(w); if (w.firstElementChild) ro.observe(w.firstElementChild); });
    new MutationObserver(function (ms) { ms.forEach(function (q) { q.addedNodes.forEach(function (e) { if (e.querySelectorAll) (e.matches('.tablewrap') ? [e] : [].slice.call(e.querySelectorAll('.tablewrap'))).forEach(function (w) { ro.observe(w); if (w.firstElementChild) ro.observe(w.firstElementChild); }); }); }); }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true }); }

  /* gráficos: quien no puede animar o no tiene IntersectionObserver los ve completos desde el principio */
  if (!quieto && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.remove('espera'); e.target.classList.add('traza'); }); }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.chart').forEach(function (c) { if (c.getBoundingClientRect().top > innerHeight) { c.classList.add('espera'); io.observe(c); } });
    addEventListener('beforeprint', function () { document.querySelectorAll('.chart.espera').forEach(function (c) { c.classList.remove('espera'); }); });
  }

  /* cifras destacadas: al entrar en pantalla, cada dígito rueda hasta su valor; el texto queda entero para el lector de pantalla */
  function ruedas(v) {
    var t = v.textContent.trim(); v.classList.toggle('largo', t.length > 8); if (quieto || !/\d/.test(t) || t.length > 16 || v.querySelector('.rueda')) return; v.dataset.t = t;
    var h = [].map.call(t, function (c) { return /\d/.test(c) ? '<span class="d" style="--n:' + c + '"><i>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</i></span>' : '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>'; }).join('');
    v.innerHTML = '<span class="solo-voz"></span><span class="rueda" aria-hidden="true">' + h + '</span>'; v.firstChild.textContent = t; v.querySelectorAll('.d i').forEach(function (e, i) { e.style.transitionDelay = i * 60 + 'ms'; });
    void v.offsetWidth; requestAnimationFrame(function () { v.classList.add('ya'); });
  }
  if ('IntersectionObserver' in window) { var iv = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var n = 0, v = e.target; iv.unobserve(v); (function esperar() { if (v.textContent.trim() !== '—') ruedas(v); else if (++n < 60) setTimeout(esperar, 100); })(); }); }, { rootMargin: '0px 0px -8% 0px' }); document.querySelectorAll('.cifra .valor').forEach(function (v) { iv.observe(v); }); }

  /* el contador: plustrabajo producido en el mundo desde que se abrió la página, a la razón anual de la estimación central */
  var ct = document.getElementById('contador');
  if (ct) fetch(RAIZ + 'data/mundo_horas.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (H) {
    var z = H[H.length - 1], n = z['plustrabajo_mmh__educación y salud públicas fuera__con China']; if (!n) return;
    var es = document.documentElement.lang !== 'en-GB', f = new Intl.NumberFormat(es ? 'es-CL' : 'en-GB', { maximumFractionDigits: 0 }), porS = n * 1e9 / 31556952, c = document.getElementById('cuenta'), t = 0;
    ct.querySelectorAll('.pt-n').forEach(function (e) { e.textContent = f.format(Math.round(n)); }); ct.hidden = false;
    (function seguir(ahora) { if (!document.hidden && ct.getBoundingClientRect().bottom > 0 && ahora - t > (quieto ? 1000 : 60)) { t = ahora; c.textContent = f.format(performance.now() / 1000 * porS); } requestAnimationFrame(seguir); })(0);
  }).catch(function (e) { console.error(e); });

  /* los hilos: los 352 cálculos de la tasa de ganancia de EE.UU., cada uno respecto de su promedio, sobre la Tierra */
  var vs = document.getElementById('vistas'), cielo = document.getElementById('cielo'); if (!vs || !cielo || !/"hilos": ?true/.test(vs.textContent)) return;
  var cv = document.createElement('canvas'); cv.className = 'hilos'; cv.setAttribute('aria-hidden', 'true'); cielo.after(cv);
  fetch(RAIZ + 'data/mapa_series.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    var S = d.eeuu.map(function (r) { var v = r.filter(function (x) { return x != null; }), q = v.reduce(function (a, b) { return a + b; }, 0) / v.length; return r.map(function (x) { return x == null ? null : x / q * 100; }); }), n = d.anios.length;
    var med = d.anios.map(function (_, t) { var v = S.map(function (r) { return r[t]; }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; }); return v[v.length >> 1]; });
    var x = cv.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d'), W, H, z, t0 = null, visible = false, hecho = 0;
    var X = function (t) { return t / (n - 1) * (W + 40) - 20; }, Y = function (v) { return H * (W < 860 ? .27 : .46) - (v - 104) * H * (W < 860 ? .004 : .0064); };
    function trazo(c, r, a, z1) { c.beginPath(); var baja = true; for (var t = a; t <= z1; t++) { if (r[t] == null) { baja = true; continue; } if (baja) c.moveTo(X(t), Y(r[t])); else c.lineTo(X(t), Y(r[t])); baja = false; } c.stroke(); }
    function tramo(a, z1) { b.globalCompositeOperation = 'lighter'; b.lineWidth = W < 700 ? .6 : 1; b.strokeStyle = 'rgba(233,207,155,' + (W < 700 ? .04 : .055) + ')'; S.forEach(function (r) { trazo(b, r, a, z1); }); b.lineWidth = W < 700 ? 1.3 : 2; b.strokeStyle = 'rgba(255,248,230,.8)'; trazo(b, med, a, z1); }
    function medir() { z = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; [cv, base].forEach(function (c) { c.width = W * z; c.height = H * z; }); x.setTransform(z, 0, 0, z, 0, 0); b.setTransform(z, 0, 0, z, 0, 0); tramo(0, hecho || (quieto ? n - 1 : 0)); x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0, W, H); }
    var L = S.map(function (_, i) { return i; }).filter(function (i) { return i % 6 === 0; }).map(function (i) { return { r: S[i], u: (i * .618) % 1, v: .012 + (i % 5) * .003 }; });
    function cuadro(t) { visible = document.body.classList.contains('con-hilos'); if (visible) { if (t0 == null) t0 = t; var u = Math.min(1, (t - t0) / 2600), k = Math.floor((1 - Math.pow(1 - u, 2)) * (n - 1)); while (hecho < k) { tramo(hecho, hecho + 1); hecho++; }
        x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,240,205,.85)';
        L.forEach(function (q) { var g = ((q.u + t / 1000 * q.v) % 1) * (n - 1), a = Math.floor(g), f = g - a, v0 = q.r[a], v1 = q.r[a + 1]; if (g > hecho || v0 == null || v1 == null) return; x.beginPath(); x.arc(X(g), Y(v0 + (v1 - v0) * f), 1.3, 0, 7); x.fill(); }); x.globalCompositeOperation = 'source-over'; }
      requestAnimationFrame(cuadro); }
    if (quieto) hecho = n - 1; medir(); addEventListener('resize', medir);
    if (!quieto) requestAnimationFrame(cuadro);
  }).catch(function (e) { console.error(e); });
})();
