/* Las pestañas del sitio y las franjas que se deslizan, iguales en todas las páginas.
   Pestañas: se ven todas las que caben, en su orden; las que no, quedan en el menú «Secciones». Globo va primero y no se esconde
   (salvo en el propio Globo, en un teléfono). Los nombres están en contenido/capitulos.yml.
   Franjas: window.deslizar(lista) deja tomar una lista horizontal con el mouse y llevarla de un extremo al otro.
   Mapa cognitivo del capital — Pablo Jiménez Cea. Licencia MIT. */
(function () {
  'use strict';
  var nav = document.querySelector('.pestanas'); if (!nav) return;
  var cab = nav.parentNode, b = cab.querySelector('.menu'), caja = cab.querySelector('.desplegable'), caps = nav.querySelector('.caps'), L = [].slice.call(nav.children), ancho = '';
  var enGlobo = document.body.classList.contains('pagina-globo'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function abrir(si) { caja.hidden = !si; b.setAttribute('aria-expanded', si); if (!si && caps) caps.open = false; }
  function sobra() { return cab.lastElementChild.getBoundingClientRect().right > cab.getBoundingClientRect().right - parseFloat(getComputedStyle(cab).paddingRight) + 1; }
  function medir() {
    // se mide sólo si cambió el ancho de la cabecera o el de sus otros elementos (los mandos del Globo se rotulan al cargar)
    var w = [cab.clientWidth, document.fonts ? document.fonts.status : ''].concat([].map.call(cab.children, function (e) { return e === nav || e.contains(b) ? '' : Math.round(e.getBoundingClientRect().width); })).join();
    if (w === ancho) return; ancho = w; var foco = document.activeElement; abrir(false); L.forEach(function (e) { nav.appendChild(e); }); b.hidden = true; if (!sobra()) return;
    b.hidden = false; for (var i = L.length - 1, min = enGlobo && innerWidth < 860 ? 0 : 1; i >= min && sobra(); i--) caja.insertBefore(L[i], caja.firstChild);
    b.classList.toggle('aqui', !!caja.querySelector('[aria-current]')); if (foco && foco !== document.activeElement && L.indexOf(foco) >= 0 && !caja.contains(foco)) foco.focus();
  }
  b.onclick = function () { abrir(caja.hidden); };
  document.addEventListener('click', function (e) { if (!caja.hidden && !caja.contains(e.target) && !b.contains(e.target)) abrir(false); if (caps && !caps.contains(e.target)) caps.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var f = caja.contains(document.activeElement); abrir(false); if (f) b.focus(); } });
  medir(); addEventListener('load', medir); if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  if ('ResizeObserver' in window) { var o = new ResizeObserver(medir); o.observe(cab); [].forEach.call(cab.children, function (e) { if (e !== nav && !e.contains(b)) o.observe(e); }); } else addEventListener('resize', medir);

  /* una franja horizontal: se arrastra con el mouse (con inercia), y tiene una flecha en cada extremo mientras quede algo por ver.
     op.rueda: la rueda del mouse también la mueve (sólo donde la página no se desplaza). Con el dedo, el desplazamiento es el del navegador. */
  window.deslizar = function (f, op) {
    op = op || {}; var F = document.createElement('div'), x0 = null, s0 = 0, v = 0, ux = 0, ut = 0, mueve = false, giro = 0;
    F.className = 'franja'; f.parentNode.insertBefore(F, f); F.appendChild(f); f.classList.add('deslizable');
    var fl = [['antes', -1], ['despues', 1]].map(function (d) { var q = document.createElement('button'); q.type = 'button'; q.className = 'flecha ' + d[0]; q.setAttribute('aria-label', nav.dataset[d[0]]); q.title = nav.dataset[d[0]]; q.tabIndex = -1;
      q.onclick = function () { parar(); f.scrollBy({ left: d[1] * f.clientWidth * .7, behavior: quieto ? 'auto' : 'smooth' }); }; F.appendChild(q); return q; });
    function bordes() { var m = f.scrollWidth - f.clientWidth, a = f.scrollLeft > 2, z = f.scrollLeft < m - 2; F.classList.toggle('hay-antes', a); F.classList.toggle('hay-despues', z); fl[0].hidden = !a; fl[1].hidden = !z; f.classList.toggle('cabe', m <= 2); }
    function parar() { cancelAnimationFrame(giro); giro = 0; }
    f.addEventListener('scroll', bordes, { passive: true }); if ('ResizeObserver' in window) { var o = new ResizeObserver(bordes); o.observe(f); [].forEach.call(f.children, function (e) { o.observe(e); }); } bordes();
    f.addEventListener('dragstart', function (e) { e.preventDefault(); });
    f.addEventListener('pointerdown', function (e) { mueve = false; if (e.pointerType === 'touch' || e.button) return; parar(); x0 = ux = e.clientX; s0 = f.scrollLeft; v = 0; ut = performance.now(); });
    f.addEventListener('pointermove', function (e) {
      if (x0 === null) return; if (!(e.buttons & 1)) return soltar(); if (!mueve && Math.abs(e.clientX - x0) < 5) return;
      if (!mueve) { mueve = true; f.classList.add('tomada'); try { f.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } }
      var t = performance.now(); if (t > ut) { v = .7 * v + .3 * (ux - e.clientX) / (t - ut); ux = e.clientX; ut = t; } f.scrollLeft = s0 - (e.clientX - x0);
    });
    function soltar() {
      if (x0 === null) return; x0 = null; f.classList.remove('tomada'); if (!mueve || quieto || performance.now() - ut > 80) return;
      var t = performance.now(), p = f.scrollLeft; (function sigue(n) { var d = Math.min(40, Math.max(0, n - t)); t = Math.max(t, n); p += v * d; v *= Math.exp(-d / 320); f.scrollLeft = p; if (Math.abs(v) > .02 && p > 0 && p < f.scrollWidth - f.clientWidth) giro = requestAnimationFrame(sigue); })(t);
    }
    f.addEventListener('pointerup', soltar); f.addEventListener('pointercancel', soltar); f.addEventListener('lostpointercapture', soltar);
    f.addEventListener('click', function (e) { if (mueve) { e.preventDefault(); e.stopPropagation(); mueve = false; } }, true);   // soltar después de arrastrar no pulsa nada
    if (op.rueda) f.addEventListener('wheel', function (e) { var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (f.scrollWidth <= f.clientWidth) return; e.preventDefault(); parar(); f.scrollLeft += e.deltaMode ? d * 32 : d; }, { passive: false });
    /* trae un elemento a la vista, al centro, sólo si está tapado o fuera */
    F.ver = function (e) { if (x0 !== null || !e) return; var a = e.getBoundingClientRect(), r = f.getBoundingClientRect(); if (a.left < r.left + (f.scrollLeft > 2 ? 44 : 0) || a.right > r.right - 44) f.scrollTo({ left: f.scrollLeft + a.left - r.left - (r.width - a.width) / 2, behavior: quieto ? 'auto' : 'smooth' }); };
    return F;
  };
  var partes = document.querySelector('.partes ul'); if (partes) window.deslizar(partes);
})();
