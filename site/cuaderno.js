// Capítulo «Cuaderno de la crisis»: las franjas por rúbrica, las quiebras por país y el filtro de los recortes.
// Datos: data/cuaderno.json (sismografo/cuaderno.py). Textos y recortes: contenido/cuaderno.yml, que paginas.py deja en #textos-cuaderno.
(() => {
  const nodo = document.getElementById('textos-cuaderno'); if (!nodo) return;
  const T = JSON.parse(nodo.textContent), ES = !(document.documentElement.lang || 'es').startsWith('en'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, R = T.rotulos;
  const $ = id => document.getElementById(id), pon = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m), F = [0, 1, 2].map(n => d3.format(',.' + n + 'f'));
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const NOM = Object.fromEntries(T.series.map(s => [s.clave, s])), PAIS = ES ? new Intl.DisplayNames('es', { type: 'region' }) : new Intl.DisplayNames('en-GB', { type: 'region' });
  const ISO2 = { USA: 'US', CAN: 'CA', GBR: 'GB', DEU: 'DE', FRA: 'FR', ESP: 'ES', PRT: 'PT', BEL: 'BE', NLD: 'NL', DNK: 'DK', SWE: 'SE', NOR: 'NO', FIN: 'FI', HUN: 'HU', AUS: 'AU' };
  // del azul de lo que está en calma al blanco cálido de lo que nunca estuvo tan alto
  const luz = d3.scaleLinear().domain([0, 45, 70, 82, 91, 97, 100]).range(['#070c15', '#101b2c', '#2a2f42', '#73413f', '#d96b3f', '#ffb27a', '#fff3dc']).interpolate(d3.interpolateRgb).clamp(true);
  const trim = q => { const a = Math.floor(q + .001); return pon(R.trimestre, { t: Math.round((q - a) * 4) + 1, a }); };

  function franjas(J) {
    const c = $('c-cu-franjas'); if (!c) return; c.replaceChildren(); c.classList.add('cuad'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', R.voz);
    const N = J.series[0].v.length, q = i => J.desde + i / 4; let dom = [0, N], fijo = null, abierta = null, anim = 0; const L = [];
    // las crisis, para acercarse; las cifras de la derecha pasan a las del trimestre en que más franjas arden
    const peor = x => { let m = -1, k = 0; for (let i = Math.round((x.a - J.desde) * 4); i < (x.b - J.desde) * 4; i++) { const s = d3.sum(J.series, z => (z.p[i] || 0) >= 85 ? 1 : 0) + d3.mean(J.series, z => z.p[i] || 0) / 100; if (s > m) { m = s; k = i; } } return k; };
    const bot = el('div', 'acerca'); bot.append(el('span', '', R.ver)); const B = [];
    const ir = (d, b) => { B.forEach(x => x.setAttribute('aria-pressed', x === b)); cancelAnimationFrame(anim); const a = dom.slice(), t0 = performance.now(), paso = t => { const u = quieto ? 1 : d3.easeCubicInOut(Math.min(1, (t - t0) / 750)); dom = [0, 1].map(k => a[k] + (d[k] - a[k]) * u); pinta(); if (u < 1) anim = requestAnimationFrame(paso); }; anim = requestAnimationFrame(paso); };
    const boton = (n, d, x) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', false); b.onclick = () => { ir(d, b); leer(x ? peor(x) : null); }; B.push(b); bot.append(b); };
    boton(R.todo, [0, N]); T.crisis.forEach(k => { const x = J.crisis.find(z => z.k === k.clave); if (x) boton(k.nombre, [Math.max(0, (x.a - 2.5 - J.desde) * 4), Math.min(N, (x.b + 2.5 - J.desde) * 4)], x); }); boton(R.hoy, [N - 28, N]); B[0].setAttribute('aria-pressed', true);
    const ley = el('p', 'clave-luz'); ley.append(el('span', '', R.clave), (() => { const s = el('span', 'escala'); s.append(el('em', '', R.bajo), el('i'), el('em', '', R.alto)); s.querySelector('i').style.background = `linear-gradient(90deg, ${d3.range(0, 101, 5).map(p => luz(p)).join(',')})`; return s; })());
    const caja = el('div', 'franjas'), eje = el('canvas', 'eje'); c.append(bot, ley, caja);
    const cab = el('div', 'fila cab'), fecha = el('output', 'fecha'); cab.append(el('div', 'nom'), eje, fecha); caja.append(cab);
    T.rubricas.forEach(r => { const S = J.series.filter(s => s.r === r.clave); if (!S.length) return; const g = el('section', 'rubrica'), h = el('h4'); h.append(el('span', '', r.nombre)); if (r.marx) h.append(el('i', '', r.marx)); g.append(h);
      S.forEach(s => { const n = NOM[s.k] || { nombre: s.k, unidad: '{n}', nota: '' }, f = el('div', 'fila'), b = el('button', 'nom', n.nombre), k = el('canvas', 'tira'), d = el('div', 'dato'), num = el('b'), lug = el('span'), via = el('i'); b.type = 'button'; b.setAttribute('aria-expanded', false); b.title = R.abrir; via.append(el('u')); d.append(num, lug, via); f.append(b, k, d); g.append(f);
        const o = { s, n, f, k, num, lug, via: via.firstChild }; b.onclick = () => abrir(o, b); L.push(o); }); caja.append(g); });
    const regla = el('div', 'regla-v'); regla.hidden = true; caja.append(regla);

    function pinta() {
      const dpr = Math.min(2, devicePixelRatio || 1), [a, b] = dom, w0 = L[0].k.clientWidth; if (!w0) return;
      L.forEach(o => { const w = Math.round(w0 * dpr), h = Math.round(o.k.clientHeight * dpr); if (o.k.width !== w || o.k.height !== h) { o.k.width = w; o.k.height = h; } const x = o.k.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
        const p = o.s.p, pw = w / (b - a), i0 = Math.max(0, Math.floor(a)), i1 = Math.min(N, Math.ceil(b));
        for (let i = i0; i < i1; i++) { const v = p[i], X = (i - a) * pw; if (v == null) { continue; } x.fillStyle = luz(v); x.fillRect(X, 0, pw + .7, h); }
        // el haz: el centro de cada franja arde más que sus bordes
        x.globalCompositeOperation = 'lighter'; for (let i = i0; i < i1; i++) { const v = p[i]; if (v == null || v < 84) continue; const X = (i - a) * pw, r = Math.max(pw * 1.6, h * .8), g = x.createRadialGradient(X + pw / 2, h / 2, 0, X + pw / 2, h / 2, r), f = (v - 84) / 16; g.addColorStop(0, `rgba(255,170,96,${.34 * f})`); g.addColorStop(1, 'rgba(255,120,60,0)'); x.fillStyle = g; x.fillRect(X + pw / 2 - r, 0, 2 * r, h); }
        x.globalCompositeOperation = 'source-over'; const s = x.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(5,7,11,.55)'); s.addColorStop(.22, 'rgba(5,7,11,0)'); s.addColorStop(.78, 'rgba(5,7,11,0)'); s.addColorStop(1, 'rgba(5,7,11,.6)'); x.fillStyle = s; x.fillRect(0, 0, w, h);
        const ini = p.findIndex(v => v != null); if (ini > a) { const W = Math.min(w, (ini - a) * pw); x.fillStyle = 'rgba(206,222,245,.05)'; for (let X = 0; X < W; X += 7 * dpr) x.fillRect(X, h / 2, 2 * dpr, 1 * dpr); } });
      const w = Math.round(eje.clientWidth * dpr), h = Math.round(eje.clientHeight * dpr); eje.width = w; eje.height = h; const x = eje.getContext('2d'), pw = w / (b - a); x.font = `${13 * dpr}px "IBM Plex Sans Condensed", sans-serif`; x.textAlign = 'center';
      J.recesiones.forEach((r, i) => { if (r && i >= a - 1 && i <= b) { x.fillStyle = 'rgba(255,143,94,.75)'; x.fillRect((i - a) * pw, h - 4 * dpr, pw + .7, 3 * dpr); } });
      const paso = [1, 2, 5, 10].find(k => k * 4 * pw > 46 * dpr) || 10; for (let y = Math.ceil(J.desde / paso) * paso; y <= J.hasta + 1; y += paso) { const X = ((y - J.desde) * 4 - a) * pw; if (X < 12 * dpr || X > w - 12 * dpr) continue; x.fillStyle = 'rgba(170,167,156,.95)'; x.fillText(y, X, h - 11 * dpr); }
      leer(fijo); if (abierta) serie(abierta);
    }
    function leer(i) {
      fijo = i; fecha.textContent = i == null ? '' : trim(q(i));
      L.forEach(o => { let j = i; if (j == null) { j = o.s.v.length - 1; while (j > 0 && o.s.v[j] == null) j--; } const v = o.s.v[j], p = o.s.p[j]; o.num.textContent = v == null ? '—' : pon(o.n.unidad, { n: F[Math.min(2, o.s.d)](v) }); o.lug.textContent = v == null ? R.sin : p >= 98 ? R.maximo : p <= 2 ? R.minimo : pon(R.mas_alto, { n: p }); o.via.style.width = (p || 0) + '%'; o.via.style.background = luz(Math.max(62, p || 0)); o.f.classList.toggle('sin', v == null); });
      if (i == null || i < dom[0] || i > dom[1]) { regla.hidden = true; return; } const a = eje.getBoundingClientRect(), b = caja.getBoundingClientRect(); regla.hidden = false; regla.style.left = a.left - b.left + (i + .5 - dom[0]) / (dom[1] - dom[0]) * a.width + 'px';
    }
    caja.addEventListener('pointermove', e => { const k = e.target.closest('canvas'); if (!k) return; const r = k.getBoundingClientRect(); leer(Math.max(0, Math.min(N - 1, Math.floor(dom[0] + (e.clientX - r.left) / r.width * (dom[1] - dom[0]))))); });
    caja.addEventListener('pointerdown', e => { if (e.target.closest('canvas')) caja.dispatchEvent(new PointerEvent('pointermove', e)); });
    caja.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') leer(null); });
    c.tabIndex = 0; c.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target !== c) return; e.preventDefault(); leer(Math.max(0, Math.min(N - 1, (fijo ?? N) + d * (e.shiftKey ? 4 : 1)))); });

    // una serie abierta: sus cifras, debajo de su franja
    function abrir(o, b) { const ya = abierta && abierta.o === o; if (abierta) { abierta.div.remove(); abierta.b.setAttribute('aria-expanded', false); abierta = null; } if (ya) return; const div = el('div', 'abierta'); div.append(el('p', '', o.n.nota), el('div', 'linea')); o.f.after(div); b.setAttribute('aria-expanded', true); abierta = { o, b, div }; serie(abierta); }
    function serie({ o, div }) {
      const l = div.querySelector('.linea'), W = l.clientWidth, H = 150, ml = 46, mr = 8; l.replaceChildren(); const P = o.s.v.map((v, i) => [i + .5, v]).filter(d => d[1] != null && d[0] >= dom[0] - 1 && d[0] <= dom[1] + 1); if (P.length < 2) return;
      const x = d3.scaleLinear(dom, [0, W - ml - mr]), y = d3.scaleLinear(d3.extent(P, d => d[1]), [H - 14, 12]).nice(4), s = d3.select(l).append('svg').attr('width', W).attr('height', H).append('g').attr('transform', `translate(${ml},0)`);
      s.append('g').attr('class', 'eje-y').call(d3.axisLeft(y).ticks(4).tickSize(-(W - ml - mr)).tickFormat(v => F[y.ticks(4).some(t => t % 1) ? 1 : 0](v))); const a = d3.area().defined(d => d[1] != null).x(d => x(d[0])).y0(H - 14).y1(d => y(d[1])), g = s.append('defs').append('linearGradient').attr('id', 'cu-g').attr('x2', 0).attr('y2', 1); g.append('stop').attr('stop-color', '#ff8f5e').attr('stop-opacity', .32); g.append('stop').attr('offset', 1).attr('stop-color', '#ff8f5e').attr('stop-opacity', 0);
      s.append('path').attr('d', a(P)).attr('fill', 'url(#cu-g)'); s.append('path').attr('d', a.lineY1()(P)).attr('fill', 'none').attr('stroke', '#ffb27a').attr('stroke-width', 1.7);
    }
    new ResizeObserver(pinta).observe(caja); document.fonts?.ready.then(pinta); pinta();
  }

  function hoy(J) {   // qué está hoy entre lo más alto y qué sigue en calma, dicho en palabras
    const ult = s => { let j = s.p.length - 1; while (j > 0 && s.p[j] == null) j--; return s.p[j]; }, lista = l => new Intl.ListFormat(ES ? 'es' : 'en-GB', { type: 'conjunction' }).format(l.map(s => (NOM[s.k] || {}).frase || s.k));
    const S = J.series.map(s => ({ k: s.k, p: ult(s) })); const a = S.filter(s => s.p >= 90).sort((x, y) => y.p - x.p), b = S.filter(s => s.p <= 25 && s.k !== 'paises').sort((x, y) => x.p - y.p);
    if ($('cu-altas')) $('cu-altas').textContent = lista(a); if ($('cu-bajas')) $('cu-bajas').textContent = lista(b);
  }

  function quiebras(J) {
    const c = $('c-cu-quiebras'); if (!c) return; c.replaceChildren(); c.classList.add('cuad'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', R.quiebras_voz); const M = d3.max(J.quiebras, d => Math.abs(d.x)), neg = Math.max(0, -d3.min(J.quiebras, d => d.x)), tot = d3.max(J.quiebras, d => d.x) + neg, cero = neg / tot * 100, o = el('ol', 'barras');
    J.quiebras.forEach(d => { const li = el('li'), v = el('div', 'via'), i = el('i', d.x < 0 ? 'menos' : ''), b = el('b', '', (d.x > 0 ? '+' : '−') + F[0](Math.abs(d.x)) + ' %'); if (!ES) b.textContent = b.textContent.replace(' %', '%'); i.style.left = (d.x < 0 ? cero - Math.abs(d.x) / tot * 100 : cero) + '%'; i.style.width = Math.abs(d.x) / tot * 100 + '%'; const l = el('u'); l.style.left = cero + '%'; v.append(l, i); li.append(el('span', '', PAIS.of(ISO2[d.p])), v, b, el('small', '', pon(R.quiebras_dato, { n: F[0](d.n), t: trim(+d.h.slice(0, 4) + (d.h.slice(-1) - 1) / 4) }))); o.append(li); }); c.append(o);
  }

  function recortes() {
    const c = document.querySelector('.recortes'); if (!c) return; const B = [...c.querySelectorAll('.filtro button')], E = [...c.querySelectorAll('article')];
    B.forEach(b => b.onclick = () => { B.forEach(x => x.setAttribute('aria-pressed', x === b)); E.forEach(e => e.hidden = !!b.dataset.r && e.dataset.r !== b.dataset.r); });
  }
  // la página del cuaderno de 1857: cada detalle acerca la imagen a su lugar y abre su nota. Las medidas son de la imagen (775 × 1200)
  const LUGAR = { rubrica: [36, 12, 400, 60], dias: [40, 74, 362, 350], deudas: [396, 62, 214, 122], ninguna: [78, 508, 232, 44], recorte: [68, 540, 284, 86], frase: [394, 978, 372, 62] };
  function pagina() {
    const f = document.querySelector('.manuscrito'); if (!f) return; const mesa = f.querySelector('.mesa'), l = f.querySelector('.lamina-m'), luz = f.querySelector('.luz'), todo = f.querySelector('.entera'), D = [...f.querySelectorAll('li')]; let sel = null;
    const poner = () => {
      const W = mesa.clientWidth, H = mesa.clientHeight, k0 = Math.min(W / 775, H / 1200), g = sel && LUGAR[sel], k = g ? Math.max(k0, Math.min(2.1, .86 * W / g[2], .62 * H / g[3])) : k0;
      const cx = g ? g[0] + g[2] / 2 : 387.5, cy = g ? g[1] + g[3] / 2 : 600, lim = (v, t, d) => t <= d ? (d - t) / 2 : Math.max(d - t, Math.min(0, v));
      l.style.transform = `translate(${lim(W / 2 - cx * k, 775 * k, W)}px,${lim(H / 2 - cy * k, 1200 * k, H)}px) scale(${k})`; luz.hidden = !g; if (g) { ['left', 'top', 'width', 'height'].forEach((p, i) => { luz.style[p] = g[i] + (i < 2 ? -5 : 10) + 'px'; }); luz.style.setProperty('--b', 1.5 / k + 'px'); }
      todo.setAttribute('aria-pressed', !g); D.forEach(d => { const s = d.dataset.d === sel; d.classList.toggle('sel', s); d.firstChild.setAttribute('aria-expanded', s); });
    };
    f.classList.add('viva'); const ir = c => { sel = c; poner(); }; todo.onclick = () => ir(null); D.forEach(d => { d.firstChild.onclick = () => ir(sel === d.dataset.d ? null : d.dataset.d); });
    mesa.onclick = e => { if (sel) return ir(null); const r = l.getBoundingClientRect(), k = r.width / 775, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; const c = Object.keys(LUGAR).filter(c => { const g = LUGAR[c]; return x > g[0] - 14 && x < g[0] + g[2] + 14 && y > g[1] - 14 && y < g[1] + g[3] + 14; }).sort((a, b) => LUGAR[a][3] - LUGAR[b][3])[0]; if (c) ir(c); };
    new ResizeObserver(poner).observe(mesa); poner();
  }
  pagina(); recortes();
  fetch((ES ? '' : '../') + 'data/cuaderno.json', { cache: 'no-cache' }).then(r => r.json()).then(J => { franjas(J); hoy(J); quiebras(J); }).catch(e => { console.error('Cuaderno sin datos', e); ['c-cu-franjas', 'c-cu-quiebras'].forEach(i => $(i)?.closest('figure')?.remove()); });
})();
