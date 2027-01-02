"""Construye las páginas del sitio a partir de los textos editables de contenido/.

Cada página es una carpeta de contenido/ con un archivo Markdown por sección. El orden de las secciones es el
orden alfabético de los archivos (por eso empiezan con un número). Las instrucciones de edición están en
contenido/LEEME.md. Este módulo sólo traduce los atajos de ese formato a HTML y los inserta en plantillas/.

Atajos disponibles en los textos:
  {{id}}                     cifra que el sitio llena con los datos (p. ej. {{hm-n}})
  {{.clase}}                 lo mismo, cuando la cifra aparece varias veces (p. ej. {{.hm-fin}})
  [[grafico id]]             un gráfico; [[grafico id corto]] para uno más bajo
  [[figura clave]]           en la Lectura, una figura numerada (contenido/figuras.yml y plantillas/figuras.yml)
  [[leyenda id]]             la leyenda de un gráfico
  [[tabla id: Col 1 | Col 2]] una tabla que el sitio llena con los datos
  [[registro]]               en la metodología, el registro de afirmaciones (contenido/registro.yml; los números, sismografo/afirmaciones.py)
  [[cuaderno recortes]]      los recortes del Cuaderno de la crisis (contenido/cuaderno.yml)
  [[cuaderno pagina]]        la página del cuaderno de Marx de 1857, con sus detalles; [[cuaderno trabajos]], lo que escribió esos meses
  [[explorador]]             el explorador de especificaciones (explorador.js)
  [[glosario simbolos]]      la tabla de símbolos del glosario (glosario.js, con los datos de site/data/mapa.json)
  [[glosario series]]        el glosario de las series publicadas, por sección, con buscador (glosario.js)
  [[glosario globo]]         los colores y flujos de la pestaña Globo, por capa (glosario.js)
  [[glosario decisiones]]    las decisiones (bifurcaciones) de los cálculos de EE.UU. y mundiales, con sus opciones
  [[cifra id | etiqueta | nota]] una cifra destacada; varias seguidas forman una fila
  :::como Título             abre un desplegable de explicación (se cierra con una línea ::: )
  :::como+ Título            lo mismo, pero abierto por defecto
  :::lectura claves | Título una tarjeta de lectura teórica; al pasar sobre ella se destacan en el gráfico las series
                             indicadas (claves separadas por comas; vacío = todas). Se cierra con una línea :::
Encabezado opcional de cada archivo (entre líneas ---): id (ancla), menu (texto del índice lateral),
oculta: si (la sección aparece sólo cuando hay datos), lugar: portada | pie.

La portada (index.html) reúne el encabezado, las cinco cifras, el índice de los catorce capítulos y el alcance. Las demás
secciones de contenido/inicio/ se publican en los capítulos: el reparto está en plantillas/capitulos.yml y los nombres, en
contenido/capitulos.yml. Las anclas de siempre (index.html#guerra) llevan al capítulo que contiene la sección. La Tierra que se
ve detrás de los títulos la dibuja site/tierra.js con el motor del Globo.

La pestaña Mapa no tiene secciones: todos sus textos (cabecera, panel, fichas, símbolos, recorrido guiado, rótulos de
la lámina) viven en contenido/mapa.yml y contenido/en/mapa.yml. Este módulo construye mapa.html (en/map.html) desde
plantillas/mapa.html y escribe site/mapa-textos.js (site/en/mapa-textos.js), que lee mapa.js (grupo «escenas»). La lámina
anterior (lamina.html, en/plate.html) usa el mismo YAML; en ella, lo que falte se toma de los textos por defecto del código.
"""
import glob, html, json, os, re

import markdown, yaml

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = ['extra', 'attr_list', 'md_in_html', 'sane_lists', 'toc']


def _front(texto):
    """Encabezado YAML entre líneas --- (lo escribe también Pages CMS). Valores vacíos o nulos se ignoran."""
    meta = {}
    m = re.match(r'^---\s*\n(.*?)\n---\s*\n', texto, re.S)
    if m:
        datos = yaml.safe_load(m.group(1)) or {}
        meta = {k: (str(v).lower() if isinstance(v, bool) else str(v)) for k, v in datos.items() if v not in (None, '')}
        texto = texto[m.end():]
    return meta, texto


def _inline(s):
    s = re.sub(r'\{\{\.([\w-]+)\}\}', r'<span class="\1">—</span>', s)
    return re.sub(r'\{\{([\w-]+)\}\}', r'<span id="\1">—</span>', s)


def _bloques(texto):
    out, cifras, pila = [], [], []

    def volcar():
        if cifras:
            out.append('<div class="cifras">' + ''.join(cifras) + '</div>\n'); cifras.clear()
    for linea in texto.splitlines():
        t = linea.strip()
        m = re.match(r'^\[\[cifra ([\w-]+)\s*\|\s*(.*?)\s*(?:\|\s*(.*?))?\s*\]\]$', t)
        if m:
            i, et, nota = m.groups()
            cifras.append(f'<div class="cifra"><div class="valor" id="{i}">—</div><div class="etiqueta">{et}</div>'
                          + (f'<div class="nota">{nota}</div>' if nota else '') + '</div>')
            continue
        volcar()
        m = re.match(r'^\[\[grafico ([\w-]+)( corto)?\]\]$', t)
        if m:
            out.append(f'<figure class="placa"><div class="chart{" short" if m.group(2) else ""}" id="{m.group(1)}"></div></figure>'); continue
        m = re.match(r'^\[\[figura ([\w-]+)\]\]$', t)   # figuras de la Lectura: las arma _figuras()
        if m:
            out.append(f'<!--figura:{m.group(1)}-->'); continue
        m = re.match(r'^\[\[glosario (simbolos|símbolos|series|decisiones|globo)\]\]$', t)
        if m:
            cual = m.group(1).replace('í', 'i')
            out.append(f'<div class="glosario" id="glosario-{cual}" data-glosario="{cual}"></div>'); continue
        if t == '[[cuaderno recortes]]':   # los recortes del Cuaderno de la crisis: los arma _recortes()
            out.append('<!--recortes-->'); continue
        if t in ('[[cuaderno pagina]]', '[[cuaderno trabajos]]'):   # el cuaderno de Marx de 1857: _manuscrito() y _trabajos()
            out.append(f'<!--{t[11:-2]}-->'); continue
        if t == '[[registro]]':   # el registro de afirmaciones: lo arma _registro()
            out.append('<!--registro-->'); continue
        if t == '[[explorador]]':
            out.append('<figure class="placa"><div class="explorador" id="explorador-especificaciones"></div></figure>'); continue
        m = re.match(r'^\[\[leyenda ([\w-]+)\]\]$', t)
        if m:
            out.append(f'<div class="legend" id="{m.group(1)}"></div>'); continue
        m = re.match(r'^\[\[tabla ([\w-]+):\s*(.*?)\]\]$', t)
        if m:
            i, cols = m.groups()
            if cols.strip() == '*':
                out.append(f'<div class="tablewrap"><table><thead id="{i}-h"></thead><tbody id="{i}"></tbody></table></div>')
            else:
                th = ''.join(f'<th>{c.strip()}</th>' for c in cols.split('|'))
                out.append(f'<div class="tablewrap"><table><thead><tr>{th}</tr></thead><tbody id="{i}"></tbody></table></div>')
            continue
        m = re.match(r'^:::como(\+)?\s+(.*)$', t)
        if m:
            pila.append('</details>')
            out.append(f'\n<details class="como"{" open" if m.group(1) else ""} markdown="1">\n<summary>{m.group(2)}</summary>\n'); continue
        m = re.match(r'^:::lectura\s+([\w,\s-]*?)\s*\|\s*(.*)$', t)
        if m:
            claves = ','.join(k.strip() for k in m.group(1).split(',') if k.strip())
            pila.append('</article>')
            out.append(f'\n<article class="lectura" data-series="{claves}" tabindex="0" markdown="1">\n<h3>{html.escape(m.group(2))}</h3>\n'); continue
        if t == ':::':
            out.append('\n' + (pila.pop() if pila else '</details>') + '\n'); continue
        out.append(linea)
    volcar()
    return _inline('\n'.join(out))


def _md(texto):
    h = markdown.markdown(_bloques(texto), extensions=EXT, output_format='html5')
    h = re.sub(r'<div (hidden(?:="[^"]*")? id="[\w-]+"|id="[\w-]+" hidden(?:="[^"]*")?)>', r'<div class="bloque" \1>', h)   # bloques que aparecen cuando hay datos
    return re.sub(r'(?<!<div class="tablewrap">)<table>(.*?)</table>', r'<div class="tablewrap"><table>\1</table></div>', h, flags=re.S)


def _version():
    """Marca de versión para app.js y style.css: evita que el navegador use copias viejas después de una actualización."""
    import subprocess, time
    try:
        return subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=RAIZ, text=True).strip() + time.strftime('%y%m%d%H%M')
    except Exception:  # noqa: BLE001
        return time.strftime('%y%m%d%H%M')


# Idiomas: los textos en inglés viven en contenido/en/<página>/ y sus plantillas en plantillas/en/; se publican en site/en/
# con nombres de archivo en inglés. Los enlaces internos de los textos traducidos pueden escribirse con los nombres en
# español: se reescriben al construir.
NOMBRES = {'es': {'inicio': 'index.html', 'lectura': 'lectura.html', 'metodologia': 'metodologia.html', 'glosario': 'glosario.html', 'mapa': 'mapa.html', 'lamina': 'lamina.html',
                  'globo': 'globo.html', 'descargas': os.path.join('descargas', 'index.html')},
           'en': {'inicio': 'index.html', 'lectura': 'reading.html', 'metodologia': 'methodology.html', 'glosario': 'glossary.html', 'mapa': 'map.html', 'lamina': 'plate.html',
                  'globo': 'globe.html', 'descargas': 'downloads.html'}}


ESTRUCTURA = yaml.safe_load(open(os.path.join(RAIZ, 'plantillas', 'capitulos.yml'), encoding='utf-8'))
CAPITULOS = ESTRUCTURA['capitulos']
for _c in CAPITULOS:
    for _l in ('es', 'en'): NOMBRES[_l]['cap-' + _c['clave']] = _c['archivo'][_l]


def _enlaces_en(h):
    h = re.sub(r'href="(\./)?lectura\.html', 'href="reading.html', h)
    h = re.sub(r'href="(\./)?metodologia\.html', 'href="methodology.html', h)
    h = re.sub(r'href="(\./)?glosario\.html', 'href="glossary.html', h)
    h = re.sub(r'href="(\./)?mapa\.html', 'href="map.html', h)
    h = re.sub(r'href="(\./)?globo\.html', 'href="globe.html', h)
    h = re.sub(r'href="(\./)?lamina\.html', 'href="plate.html', h)
    h = re.sub(r'href="(\./)?descargas/"', 'href="downloads.html"', h)   # la página de descargas tiene versión inglesa
    h = re.sub(r'href="(\./)?descargas/', 'href="../descargas/', h)       # los archivos CSV son los mismos
    return h


URL = 'https://necplusultra-blog.github.io/mapa-cognitivo-del-capital/'


def _cabeza(salida, lang, pagina, tx):
    """Añade a <head> el icono, la dirección canónica, la descripción (si falta) y la tarjeta que se ve al compartir el
    enlace. Los textos están en contenido/sitio.yml y contenido/en/sitio.yml; la imagen, en site/imagenes/."""
    com, des = tx.get('compartir') or {}, tx.get('descripciones') or {}
    q = lambda t: html.escape(str(t), quote=True)
    m = re.search(r'<title>(.*?)</title>', salida, flags=re.S)
    titulo = html.unescape(m.group(1).strip()) if m else com.get('titulo_sitio', '')
    m = re.search(r'<meta name="description" content="([^"]*)"', salida)
    desc = html.unescape(m.group(1)) if m else des.get(pagina, '')
    ruta = NOMBRES[lang][pagina].replace(os.sep, '/')
    if pagina.startswith('cap-') and not m:   # la descripción de un capítulo son los nombres de sus secciones
        desc = '. '.join(PARTES[lang].get(pagina[4:], [])) + '.'
    ruta = ('en/' if lang == 'en' else '') + re.sub(r'(^|/)index\.html$', r'\1', ruta)
    base = '../' if lang == 'en' or pagina == 'descargas' else ''
    img = URL + 'imagenes/' + ('compartir.jpg' if lang == 'es' else 'compartir-en.jpg')
    L = [] if m or not desc else [f'<meta name="description" content="{q(desc)}">']
    L += [f'<link rel="icon" href="{base}imagenes/icono.svg" type="image/svg+xml">', f'<link rel="icon" href="{base}imagenes/icono-32.png" sizes="32x32" type="image/png">',
          f'<link rel="apple-touch-icon" href="{base}imagenes/icono-180.png">', f'<link rel="canonical" href="{URL}{ruta}">',
          '<meta property="og:type" content="website">', f'<meta property="og:site_name" content="{q(com.get("titulo_sitio", ""))}">',
          f'<meta property="og:title" content="{q(titulo)}">', f'<meta property="og:description" content="{q(desc)}">', f'<meta property="og:url" content="{URL}{ruta}">',
          f'<meta property="og:image" content="{img}">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
          f'<meta property="og:image:alt" content="{q(com.get("imagen_texto", ""))}">', f'<meta property="og:locale" content="{"es_CL" if lang == "es" else "en_GB"}">',
          '<meta name="twitter:card" content="summary_large_image">']
    return salida.replace('</head>', '\n'.join(L) + '\n</head>', 1)


# ---------------------------------------------------------------- barra, portada y capítulos
PARTES = {'es': {}, 'en': {}}      # nombres de las secciones de cada capítulo, para las descripciones
# las pestañas, en el orden en que se ven; las últimas son las primeras en pasar al menú «Secciones» cuando no caben (site/menu.js)
PAGINAS = ['globo', 'mapa', 'capitulos', 'lectura', 'metodologia', 'glosario', 'descargas', 'codigo']
CODIGO = 'https://github.com/necplusultra-blog/mapa-cognitivo-del-capital'


def _ir(lang, pagina, desde=''):
    """Dirección de una página del sitio desde otra del mismo idioma (la de descargas en español está en una carpeta)."""
    sube = '../' if lang == 'es' and desde == 'descargas' else ''
    n = NOMBRES[lang][pagina].replace(os.sep, '/')
    return (sube + re.sub(r'(^|/)index\.html$', r'\1', n)) or './'


def _pestanas(lang, pagina, tc):
    """Las pestañas del sitio y el menú «Secciones», iguales en todas las páginas (también en el Mapa y el Globo). Nombres: contenido/capitulos.yml."""
    i, p, q = tc['interfaz'], tc['pestanas'], html.escape
    caps = ''.join(f'<li><a href="{_ir(lang, "cap-" + c["clave"], pagina)}"' + (' aria-current="page"' if pagina == 'cap-' + c['clave'] else '') + f'><span>{n}</span>{q(tc["capitulos"][c["clave"]])}</a></li>'
                   for n, c in enumerate(CAPITULOS, 1))

    def una(k):
        if k == 'capitulos': return f'<details class="caps"><summary>{q(i["capitulos"])}</summary><ol>{caps}</ol></details>'
        if k == 'codigo': return f'<a href="{CODIGO}">{q(p[k])}</a>'
        return f'<a href="{_ir(lang, k, pagina)}"' + (' aria-current="page"' if k == pagina else '') + f'>{q(p[k])}</a>'
    return (f'<nav class="pestanas" aria-label="{q(p["secciones"])}" data-antes="{q(p["antes"])}" data-despues="{q(p["despues"])}">' + ''.join(map(una, PAGINAS)) + '</nav>'
            f'<div class="otras"><button class="menu" type="button" aria-expanded="false" hidden>{q(p["secciones"])}</button><nav class="desplegable" aria-label="{q(p["secciones"])}" hidden></nav></div>')


def _barra(lang, pagina, tc):
    """La misma barra superior en todas las páginas de texto."""
    es, q = lang == 'es', html.escape
    otro = 'en' if es else 'es'
    dest = NOMBRES[otro][pagina].replace(os.sep, '/')
    dest = ('../' if pagina == 'descargas' and es else '') + ('en/' if es else '../') + re.sub(r'(^|/)index\.html$', r'\1', dest)
    cambio = (f'<a class="cambiar-idioma" href="{dest}" hreflang="{otro}" lang="{otro}" title="' + ('Read this page in English' if es else 'Leer esta página en español') + f'">{otro.upper()}</a>')
    aqui = f'<span class="activo" aria-current="true">{lang.upper()}</span>'
    return (f'<header class="barra"><a class="marca" href="{_ir(lang, "inicio", pagina)}">' + ('Mapa cognitivo del capital' if es else 'Cognitive Map of Capital') + '</a>'
            + _pestanas(lang, pagina, tc) + f'<a class="ped" href="{_ir(lang, "mapa", pagina)}#ped">{q(tc["portada"]["puerta_pedagogica"])}</a>'
            f'<span class="idioma" role="group" aria-label="Idioma / Language">{aqui + cambio if es else cambio + aqui}</span></header>')


def _partir(cuerpo):
    """Título y primer párrafo de una sección (van sobre la Tierra) y el resto (va en la hoja)."""
    m = re.match(r'\s*(<h2\b.*?</h2>)\s*(<p\b[^>]*>.*?</p>)?', cuerpo, re.S)
    if not m: return '', cuerpo
    p = m.group(2) or ''
    if 'class="fuente"' in p or 'class="nota"' in p: p = ''
    return m.group(1) + p, cuerpo[m.end(2) if p else m.end(1):]


# colores de las claves de cada escena, los mismos de site/globo.js
CLAVES = {'proletariado': ['#ffd48f'], 'reserva': ['#a5d195', '#f0a0c4', '#9cc0ec', '#ffcf94'], 'transferencias': ['#ff9b52', '#b0caff'], 'mina': ['#ffc46b', '#c9c0d8', '#ff9a62', '#9fd6c0', '#bcd4ea'], 'guerra': ['#ff4a2c'],
          'armas': ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee'], 'antagonismo': ['#ff5c33', '#ffa82e', '#8d9598'], 'hambre': ['#ff6a52', '#ffcf70'], 'pobreza': ['#a9dcf7'], 'ia': ['#ffa868', '#adc6ff'],
          'criminal': ['#dfe8ff', '#ffb648'], 'imperialismo': ['#ff8f5e', '#c9b6ff', '#ffd68a', '#a9c6ee'], 'reaccion': ['#a9c6ee', '#ffc46b', '#ff8f5e', '#c9b6ff'], 'mujeres': ['#ff8cc8']}


def _leyenda(d, lang, tc, enlace=True, sube=''):
    """Qué muestra la Tierra en una ventana: el título de la escena y su clave (de contenido/globo.yml), y el enlace al Globo."""
    if not d.get('escena') or not d.get('foto'): return ''
    k, q = d['escena'], html.escape
    e, f2 = textos_mapa(lang, 'globo')['escenas'][k], d.get('forma') == 2
    claves = ''.join(f'<span><i style="background:{col}"></i>{q(str(e[f"clave_{n}"]))}</span>' for n, col in enumerate(CLAVES.get(k, []), 1) if e.get(f'clave_{n}'))
    nota = '' if f2 else ''.join(f'<span>{q(str(e[x]))}</span>' for x in ('nota', 'altura') if e.get(x) and not (x == 'altura' and d.get('forma')))
    mes = '<span class="mes"></span>' if k == 'antagonismo' else ''
    ir = f'<a class="en-globo" href="{sube}{_ir(lang, "globo")}#{k}">{q(tc["interfaz"]["en_globo"])}</a>' if enlace else ''
    return f'<aside class="lectura-tierra"><p>{q(str(e["titulo_2"] if f2 else e["titulo"]))}{mes}</p><div>{claves}{nota}</div>{ir}</aside>'


def _vista(d):
    """Lo que tierra.js necesita saber de una mirada."""
    return {k: v for k, v in {'escena': d.get('escena'), 'ver': d.get('mirada'), 'corr': d.get('lado'), 'forma': d.get('forma'), 'foto': d.get('foto'), 'hilos': d.get('hilos'),
                              'rotulos': d.get('rotulos'), 'encender': d.get('encender')}.items() if v is not None}


def _tierra(vistas, lang, version, sube=''):
    """Datos y programa de la Tierra que se ve detrás de la página."""
    b = sube if lang == 'es' else '../'
    imp = {'three': f'./{b}vendor/three/three.module.min.js', 'orbita': f'./{b}vendor/three/OrbitControls.js', 'globo-contenido': f'./{b}globo-contenido.js?v={version}', 'globo-luz': f'./{b}globo-luz.js?v={version}'}
    imp = {k: v.replace('././', './').replace('./../', '../') for k, v in imp.items()}
    return ('<script type="importmap">' + json.dumps({'imports': imp}) + '</script>\n<script type="application/json" id="vistas">'
            + json.dumps({'base': b, 'lang': lang, 'v': version, 'vistas': vistas}, ensure_ascii=False) + f'</script>\n<script type="module" src="{b}tierra.js?v={version}"></script>')


def _anclas(secciones, lang):
    """Qué capítulo contiene cada ancla: las secciones y sus subtítulos."""
    a = {}
    for c in CAPITULOS:
        for sid in c['secciones']:
            if sid not in secciones: continue
            for k in [sid] + re.findall(r'<(?:h[2-4]|div|details)[^>]*\bid="([\w-]+)"', secciones[sid]['cuerpo']):
                a.setdefault(k, c['archivo'][lang])
    return a


def _anclas_json(anclas):
    """Las anclas por archivo, para que las direcciones antiguas lleven al capítulo que hoy contiene la sección."""
    return json.dumps({f: [k for k in anclas if anclas[k] == f] for f in dict.fromkeys(anclas.values())}, ensure_ascii=False, separators=(',', ':'))


def _enlazar(h, anclas, pagina, lang):
    """Los enlaces internos a secciones de la portada («#guerra», «./#guerra», «index.html#guerra») van al capítulo que las contiene."""
    aqui, sube = NOMBRES[lang][pagina].replace(os.sep, '/'), '../' if lang == 'es' and pagina == 'descargas' else ''
    propias = set(re.findall(r'\bid="([\w-]+)"', h)) if pagina == 'inicio' or pagina.startswith('cap-') else None

    def f(m):
        pre, k = m.group(1), m.group(2)
        if not pre and (propias is None or k in propias): return m.group(0)
        if k not in anclas: return m.group(0) if pre or pagina == 'inicio' else f'href="./#{k}"'
        return f'href="#{k}"' if anclas[k] == aqui else f'href="{sube}{anclas[k]}#{k}"'
    return re.sub(r'href="((?:\.\./|\./)?(?:index\.html)?)#([\w-]+)"', f, h)


FIGURAS = yaml.safe_load(open(os.path.join(RAIZ, 'plantillas', 'figuras.yml'), encoding='utf-8'))


def _fuentes(secciones):
    """La línea de fuente que sigue a cada gráfico de los capítulos, para repetirla en las figuras de la Lectura."""
    f = {}
    for s in secciones.values():
        for m in re.finditer(r'<div class="chart[^"]*" id="([\w-]+)"', s['cuerpo']):
            x = re.search(r'<p class="fuente">(.*?)</p>', s['cuerpo'][m.end():], re.S)
            if x: f[m.group(1)] = x.group(1).strip()
    return f


def _figuras(h, lang, fuentes):
    """Sustituye las marcas [[figura clave]] de la Lectura por sus gráficos, numerados en el orden en que aparecen."""
    tx, q = textos_mapa(lang, 'figuras'), html.escape
    T, E, n = {f['clave']: f for f in tx.get('figuras', [])}, {f['clave']: f for f in FIGURAS}, 0

    def panel(x):
        return re.sub(r'\{(finm?)\}', r'<span class="f-\1">—</span>', q(str(x)))

    def f(m):
        nonlocal n
        k = m.group(1); e, t = E.get(k), T.get(k, {})
        if not e: print('Figura desconocida en la Lectura:', k); return ''
        n += 1
        g = ''
        for j, c in enumerate(e['graficos']):
            r = (t.get('paneles') or [''] * 9)[j] if e.get('panel') else ''
            ley = f'<div class="legend" id="{c["leyenda"]}"></div>' if c.get('leyenda') else ''
            d = f'<div class="chart" id="{c["id"]}"></div>'
            g += f'<div class="panel"><p class="llano-mini">{panel(r)}</p>{ley}{d}</div>' if e.get('panel') else ley + d
        if e.get('panel'): g = f'<div class="paneles">{g}</div>'
        fu = e.get('fuente') or e['graficos'][0]['id']; fu = q(str(t['fuente'])) if t.get('fuente') else ' '.join(fuentes.get(x, '') for x in (fu if isinstance(fu, list) else [fu]))
        num = q(str(tx.get('rotulo', '{n}')).replace('{n}', str(n)))
        return (f'<figure class="figura" id="fig-{k}"><p class="titulo"><span>{num}</span> {q(str(t.get("titulo", "")))}</p>{g}<figcaption><p>{q(str(t.get("pie", "")))}</p>'
                f'<p class="fuente">{fu} <a href="./#{e["seccion"]}">{q(str(tx.get("enlace", "")))}</a></p></figcaption></figure>')
    return re.sub(r'<!--figura:([\w-]+)-->', f, h)


def _registro(lang):
    """El registro de afirmaciones: categorías, manifestaciones e interpretaciones (contenido/registro.yml). contrastes.js pone los números y el veredicto."""
    d, q = textos_mapa(lang, 'registro'), html.escape
    if not d: return ''
    r, E, lec = d['rotulos'], {e['clave']: e for e in d['estados']}, _ir(lang, 'lectura', 'metodologia')
    dl = lambda x, campos: '<dl>' + ''.join(f'<dt>{q(r[c])}</dt><dd>{q(str(x[c]))}</dd>' for c in campos if x.get(c)) + '</dl>'
    enlace = lambda x: f'<p class="af-ir"><a href="{lec}#{x["donde"]}">{q(r["donde"])}</a></p>' if x.get('donde') else ''
    h = '<div class="registro"><ul class="af-clave">' + ''.join(f'<li><span class="af-e e-{e["clave"]}">{q(e["nombre"])}</span> <span class="af-n" data-estado="{e["clave"]}"></span> {q(e["explica"])}</li>' for e in d['estados']) + '</ul>'
    for g in d['grupos']:
        h += f'<h3 id="registro-{g["clave"]}">{q(g["titulo"])}</h3><div class="af-cat">' + ''.join(f'<p class="af-c">{q(c["frase"])}</p><p class="af-p"><b>{q(r["porque"])}.</b> {q(c["porque"])}</p>' for c in g['categorias']) + '</div>'
        for a in g['afirmaciones']:
            h += (f'<details class="af" id="af-{a["clave"]}" data-af="{a["clave"]}"><summary><span class="af-f">{q(a["frase"])}</span><span class="af-e e-{a["estado"]}">{q(E[a["estado"]]["nombre"])}</span></summary>'
                  f'<div class="af-m"><p class="af-v"><b>{q(r["mide"])}.</b> <span data-que="valor">—</span></p><p class="af-s" hidden><b>{q(r["segunda"])}.</b> <span data-que="segunda"></span></p><p class="af-x" hidden>{q(r["caida"])}</p></div>'
                  + dl(a, ('aparece', 'oculta', 'contraste')) + enlace(a) + '</details>')
    h += f'<h3 id="registro-interpretaciones">{q(d.get("titulo_interpretaciones", ""))}</h3>' + ''.join(f'<details class="af"><summary><span class="af-f">{q(x["frase"])}</span></summary>{dl(x, ("apoyo", "otra"))}{enlace(x)}</details>' for x in d['interpretaciones'])
    h += f'<h3 id="registro-retiradas">{q(d.get("titulo_retiradas", ""))}</h3><p>{q(d.get("entrada_retiradas", ""))}</p>' + ''.join(f'<div class="af-r">{dl(x, ("decia", "datos", "ahora"))}</div>' for x in d['retiradas'])
    return h + '</div>'


def _inicio(lang, secciones, lugares, base_p, tc, version, anclas):
    """La portada: apertura con las cuatro puertas, el texto de presentación, las cifras, el índice de capítulos y el alcance."""
    q, i, tp, P = html.escape, tc['interfaz'], tc['portada'], ESTRUCTURA['portada']
    port = '\n'.join(lugares['portada'])
    m = re.search(r'<h1\b.*?</h1>', port, re.S)
    titulo, resto = m.group(0), port[m.end():]
    k = re.search(r'<p class="lede">.*?</p>', resto, re.S)
    t1, t2 = (resto[:k.end()], resto[k.end():]) if k else (resto, '')
    vistas = {'apertura': _vista(P['apertura']), 'texto': _vista(P['texto']), 'texto2': _vista(P['texto2'])}
    puertas = ''
    for c, dest in (('globo', _ir(lang, 'globo')), ('mapa', _ir(lang, 'mapa')), ('lectura', _ir(lang, 'lectura')), ('pedagogica', _ir(lang, 'mapa') + '#ped')):
        vistas['p-' + c] = _vista(P['puertas'][c])
        puertas += f'<a class="puerta" href="{dest}" data-puerta="p-{c}"><strong>{q(tp["puerta_" + c])}</strong><span>{q(tp["puerta_" + c + "_texto"])}</span></a>'
    caps = ''
    for n, c in enumerate(CAPITULOS, 1):
        vistas['c-' + c['clave']] = _vista(c['tierra'])
        d = c['archivo'][lang]
        partes = ''.join(f'<li><a href="{d}#{s}">{q(secciones[s]["menu"])}</a></li>' for s in c['secciones'] if s in secciones)
        caps += (f'<li class="capitulo" data-vista="c-{c["clave"]}"><h3><a href="{d}"><span class="n">{n}</span>{q(tc["capitulos"][c["clave"]])}</a></h3>'
                 f'<div class="dentro"><p class="lugar">{q((tc.get("lugares") or {}).get(c["clave"], ""))}</p><ul>{partes}</ul><a class="abrir" href="{d}">{q(i["abrir"])}</a></div></li>')
    alcance = secciones['alcance']
    s = open(os.path.join(base_p, 'inicio.html'), encoding='utf-8').read()
    for a, b in {'titulo': titulo, 'texto1': t1, 'texto2': t2, 'puertas': puertas, 'capitulos': caps, 'cifras': secciones['cifras']['cuerpo'], 'alcance': alcance['cuerpo'],
                 'capitulos_titulo': q(tp['capitulos_titulo']), 'contador': q(tp['contador']), 'contador_nota': q(tp['contador_nota']).replace('{n}', '<span class="pt-n">—</span>'),
                 'tierra': _tierra(vistas, lang, version), 'pie': '\n'.join(lugares['pie']), 'leyenda': _leyenda(P['apertura'], lang, tc, False),
                 'anclas': _anclas_json(anclas)}.items():
        s = s.replace('{{' + a + '}}', b)
    return s


PROGRAMAS = {'contratendencias': ['franjas'], 'ley': ['ley'], 'aceleracion': ['aceleracion'], 'crisis': ['cuaderno'], 'telefono': ['telefono'], 'posible': ['posible']}


def _recortes(lang):
    """Los recortes del Cuaderno de la crisis (contenido/cuaderno.yml), del más reciente al más antiguo."""
    tx, q = textos_mapa(lang, 'cuaderno'), lambda x: html.escape(str(x or ''), quote=True)
    R = {r['clave']: r for r in tx.get('rubricas', [])}
    E = sorted((e for e in tx.get('recortes') or [] if e.get('texto')), key=lambda e: str(e.get('fecha')), reverse=True)
    meses = ('enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre' if lang == 'es' else 'January February March April May June July August September October November December').split()

    def fecha(f):
        a, m, d = (int(x) for x in str(f)[:10].split('-'))
        return f'{d} de {meses[m - 1]} de {a}' if lang == 'es' else f'{d} {meses[m - 1]} {a}'
    usadas = [k for k in R if any(e.get('rubrica') == k for e in E)]
    bot = f'<button type="button" aria-pressed="true">{q(tx["rotulos"]["recortes"])}</button>' + ''.join(f'<button type="button" data-r="{k}" aria-pressed="false">{q(R[k]["nombre"])}</button>' for k in usadas)
    art = ''.join(f'<article data-r="{q(e.get("rubrica"))}"><p class="cabeza"><time datetime="{str(e["fecha"])[:10]}">{fecha(e["fecha"])}</time><span>{q(R.get(e.get("rubrica"), {}).get("nombre"))}</span></p>'
                  f'<h4>{q(e.get("lugar"))}</h4><p>{_md_linea(e["texto"])}</p><p class="de">' + (f'<a href="{q(e["enlace"])}" rel="noopener">{q(e.get("fuente"))}</a>' if e.get('enlace') else q(e.get('fuente'))) + '</p></article>' for e in E)
    return f'<div class="recortes"><div class="filtro" role="group">{bot}</div><div class="pliego">{art}</div></div>'


def _manuscrito(lang):
    """La página del cuaderno de Marx de 1857 (contenido/cuaderno.yml, «manuscrito»). cuaderno.js acerca la imagen a cada detalle; sin él, se leen todos."""
    m, q = textos_mapa(lang, 'cuaderno').get('manuscrito'), lambda x: html.escape(str(x or ''), quote=True)
    if not m: return ''
    det = ''.join(f'<li data-d="{q(d["clave"])}"><button type="button" aria-expanded="false">{q(d["nombre"])}</button><div><p class="letra" lang="en">{q(d["letra"])}</p><p>{_md_linea(d["texto"])}</p></div></li>' for d in m['detalles'])
    return (f'<figure class="manuscrito"><div class="mesa"><div class="lamina-m"><img src="{"" if lang == "es" else "../"}imagenes/marx-cuaderno-1857.webp" width="775" height="1200" alt="{q(m["imagen"])}" loading="lazy" decoding="async"><i class="luz" hidden></i></div></div>'
            f'<div class="notas"><button type="button" class="entera" aria-pressed="true">{q(m["entera"])}</button><ul>{det}</ul><figcaption>{q(m["pie"])}</figcaption></div></figure>')


def _trabajos(lang):
    """Lo que Marx escribió entre octubre de 1857 y mayo de 1858 (contenido/cuaderno.yml, «trabajos»), en el orden del archivo."""
    q = lambda x: html.escape(str(x or ''), quote=True)
    return '<ol class="trabajos">' + ''.join(f'<li><p class="cuando">{q(t["fecha"])}</p><h4>' + (f'<a href="{q(t["enlace"])}" rel="noopener">{q(t["nombre"])}</a>' if t.get('enlace') else q(t['nombre'])) + f'</h4><p>{_md_linea(t["texto"])}</p></li>' for t in textos_mapa(lang, 'cuaderno').get('trabajos') or []) + '</ol>'


REGISTRO = '<figure class="sismo"><div id="sismo" role="img" aria-label="{}"></div><figcaption>{}</figcaption></figure>'


def _capitulo(n, c, lang, secciones, lugares, base_p, tc, version, anclas):
    q, i = html.escape, tc['interfaz']
    vistas, partes, menu, lista = {'c': _vista(c['tierra'])}, [], '', ''
    nombre = tc['capitulos'][c['clave']]
    for sid in c['secciones']:
        s = secciones.get(sid)
        if not s: continue
        if '<!--recortes-->' in s['cuerpo']: s = {**s, 'cuerpo': s['cuerpo'].replace('<!--recortes-->', _recortes(lang))}
        if '<!--pagina-->' in s['cuerpo']: s = {**s, 'cuerpo': s['cuerpo'].replace('<!--pagina-->', _manuscrito(lang)).replace('<!--trabajos-->', _trabajos(lang))}
        menu += f'<li><a href="#{sid}">{q(s["menu"])}</a></li>'
        v, oc = (c.get('vistas') or {}).get(sid), ' hidden' if s['oculta'] else ''
        arriba, abajo = _partir(s['cuerpo'])
        if v:
            vistas[sid] = _vista(v)
            partes.append(f'<section id="{sid}" class="{s["clase"]}"{oc}>\n<div class="ventana" data-vista="{sid}"><div class="sobre">{arriba}</div>{_leyenda(v, lang, tc)}</div>\n<div class="hoja">{abajo}</div>\n</section>')
        else:
            partes.append(f'<section id="{sid}" class="{s["clase"]}"{oc}>\n<div class="hoja">{s["cuerpo"]}</div>\n</section>')
    PARTES[lang][c['clave']] = [secciones[s]['menu'] for s in c['secciones'] if s in secciones]
    # al pie, el capítulo siguiente; después del último, la Lectura. El primero no tiene anterior.
    if n < len(CAPITULOS):
        sig = CAPITULOS[n]
        mirada, dest, rot, tit = sig['tierra'], sig['archivo'][lang], i['siguiente'], tc['capitulos'][sig['clave']]
    else:
        mirada, dest, rot, tit = ESTRUCTURA['documentos']['lectura'], _ir(lang, 'lectura'), i['tras'], tc['portada']['puerta_lectura']
    ant = CAPITULOS[n - 2] if n > 1 else None
    vistas['sig'] = {**_vista(mirada), 'rotulos': False}
    previo = f'<a href="{ant["archivo"][lang]}">{q(i["anterior"])}: {q(tc["capitulos"][ant["clave"]])}</a>' if ant else ''
    sigue = (f'<nav class="ventana sigue" data-vista="sig"><a class="siguiente" href="{dest}"><span>{q(rot)}</span><strong>{q(tit)}</strong></a>'
             f'<p>{previo}<a href="./">{q(i["portada"])}</a></p></nav>')
    extra = ''   # los capítulos con figuras propias llevan sus rótulos (contenido/<programa>.yml) y su programa (site/<programa>.js)
    for pr in PROGRAMAS.get(c['clave'], []):
        t = json.dumps(textos_mapa(lang, pr), ensure_ascii=False, separators=(',', ':'), default=str).replace('<', '\\u003c')
        extra += f'<script type="application/json" id="textos-{pr}">{t}</script>\n<script src="{"" if lang == "es" else "../"}{pr}.js?v={version}" defer></script>\n'
    s = open(os.path.join(base_p, 'capitulo.html'), encoding='utf-8').read()
    for a, b in {'nombre': q(nombre), 'lugar': f'<a href="{_ir(lang, "lectura")}#hilo">{q((tc.get("lugares") or {}).get(c["clave"], ""))}</a>', 'anclas': _anclas_json({k: f for k, f in anclas.items() if f != c['archivo'][lang]}), 'numero': q(i['capitulo'].replace('{n}', str(n))), 'menu': menu, 'en_capitulo': q(i['en_capitulo']), 'contenido': '\n'.join(partes), 'sigue': sigue, 'registro': REGISTRO.format(q(i['registro_voz']), q(i['registro'])) if c['clave'] == 'eeuu' else '',
                 'leyenda': _leyenda(c['tierra'], lang, tc), 'tierra': _tierra(vistas, lang, version), 'pie': '\n'.join(lugares['pie']), 'clave': c['clave'], 'extra': extra,
                 'otro': ('en/' + c['archivo']['en']) if lang == 'es' else '../' + c['archivo']['es']}.items():
        s = s.replace('{{' + a + '}}', b)
    return s


def construir(dir_site=None):
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    version = _version()
    for lang in ('es', 'en'):
        base_c = os.path.join(RAIZ, 'contenido') if lang == 'es' else os.path.join(RAIZ, 'contenido', 'en')
        base_p = os.path.join(RAIZ, 'plantillas') if lang == 'es' else os.path.join(RAIZ, 'plantillas', 'en')
        destino = dir_site if lang == 'es' else os.path.join(dir_site, 'en')
        tc, anclas = textos_mapa(lang, 'capitulos'), {}

        def guardar(salida, pagina):
            salida = salida.replace('{{barra}}', _barra(lang, pagina, tc)).replace('{{version}}', version)
            salida = _enlazar(salida, anclas, pagina, lang)
            if lang == 'en': salida = _enlaces_en(salida)
            salida = _cabeza(salida, lang, pagina, textos_mapa(lang, 'sitio'))
            fn_s = os.path.join(destino, NOMBRES[lang][pagina])
            os.makedirs(os.path.dirname(fn_s), exist_ok=True)
            open(fn_s, 'w', encoding='utf-8').write(salida)
        for pagina in ('inicio', 'lectura', 'metodologia', 'glosario', 'descargas'):
            archivos = sorted(glob.glob(os.path.join(base_c, pagina, '*.md')))
            fn_p = os.path.join(base_p, f'{pagina}.html')
            if not archivos or not os.path.exists(fn_p): continue
            partes, menu, lugares, secciones = [], [], {'portada': [], 'pie': []}, {}
            for fn in archivos:
                meta, texto = _front(open(fn, encoding='utf-8').read())
                if pagina == 'descargas': texto = _archivos(texto, lang, archivos)
                cuerpo = _md(texto)
                sid = meta.get('id') or re.sub(r'^\d+-', '', os.path.splitext(os.path.basename(fn))[0])
                oculta = ' hidden' if meta.get('oculta', '').lower() in ('si', 'sí', 'true', 'yes') else ''
                clase = meta.get('clase', 'seccion')
                if oculta and pagina in ('lectura', 'metodologia'): continue   # aquí una sección oculta no se publica: ni en la página ni en el índice
                if meta.get('lugar') in lugares:
                    lugares[meta['lugar']].append(cuerpo); continue
                secciones[sid] = {'cuerpo': cuerpo, 'menu': meta.get('menu', sid), 'clase': clase, 'oculta': bool(oculta)}
                partes.append(f'<section id="{sid}" class="{clase}"{oculta}>\n{cuerpo}\n</section>')
                if meta.get('menu'):
                    menu.append(f'<li><a href="#{sid}">{html.escape(meta["menu"])}</a></li>')
            if pagina == 'inicio':
                anclas.update(_anclas(secciones, lang))
                fuentes = _fuentes(secciones)
                sueltas = [x for x in secciones if x not in ('cifras', 'alcance') and not any(x in c['secciones'] for c in CAPITULOS)]
                if sueltas: print('Secciones sin capítulo (añadirlas a plantillas/capitulos.yml):', sueltas)
                for n, c in enumerate(CAPITULOS, 1): guardar(_capitulo(n, c, lang, secciones, lugares, base_p, tc, version, anclas), 'cap-' + c['clave'])
                guardar(_inicio(lang, secciones, lugares, base_p, tc, version, anclas), 'inicio')
                continue
            plantilla, dv = open(fn_p, encoding='utf-8').read(), ESTRUCTURA['documentos'][pagina]
            sube = '../' if pagina == 'descargas' and lang == 'es' else ''
            plantilla = plantilla.replace('{{leyenda}}', _leyenda(dv, lang, tc, sube=sube)).replace('{{tierra}}', _tierra({'c': _vista(dv)}, lang, version, sube))
            contenido = '\n'.join(partes)
            if pagina == 'lectura': contenido = _figuras(contenido, lang, fuentes)
            if '<!--registro-->' in contenido: contenido = contenido.replace('<!--registro-->', _registro(lang))
            guardar(plantilla.replace('{{contenido}}', contenido).replace('{{menu}}', '\n'.join(menu))
                    .replace('{{portada}}', '\n'.join(lugares['portada'])).replace('{{pie}}', '\n'.join(lugares['pie'])), pagina)
        _mapa(lang, base_c, base_p, destino, version)
        _mapa(lang, base_c, base_p, destino, version, plantilla='lamina')   # la lámina anterior, para imprimir
        _mapa(lang, base_c, base_p, destino, version, pagina='globo')


# ---------------------------------------------------------------- página de descargas
def _peso(n):
    return f'{n / 1e6:.1f} MB' if n >= 1e6 else f'{max(1, round(n / 1e3))} KB'


def _archivos(texto, lang, archivos_md):
    """Atajos de la página de descargas: [[archivo nombre.csv]] (enlace y tamaño) y [[descargas resto]] (los CSV de
    resultados/ que ningún texto menciona, para que un resultado nuevo no quede sin publicar)."""
    dir_r = os.path.join(RAIZ, 'resultados')
    base = '' if lang == 'es' else '../descargas/'
    disponibles = {os.path.basename(f) for f in glob.glob(os.path.join(dir_r, '*.csv'))}

    def enlace(nombre):
        fn = os.path.join(dir_r, nombre)
        peso = f' <span class="muted">({_peso(os.path.getsize(fn))})</span>' if os.path.exists(fn) else ''
        return f'<a href="{base}{nombre}" download><code>{nombre}</code></a>{peso}'
    texto = re.sub(r'\[\[archivo ([\w.-]+)\]\]\s*', lambda m: enlace(m.group(1)) + (' — ' if lang else ''), texto)
    if '[[descargas resto]]' in texto:
        citados = set()
        for fn in archivos_md:
            citados |= set(re.findall(r'\[\[archivo ([\w.-]+)\]\]', open(fn, encoding='utf-8').read()))
        resto = sorted(disponibles - citados)
        titulo = '## Otros resultados' if lang == 'es' else '## Other results'
        lista = (titulo + '\n\n' + '\n'.join(f'- {enlace(n)}' for n in resto)) if resto else ''
        texto = texto.replace('[[descargas resto]]', lista)
    return texto


# ---------------------------------------------------------------- pestaña Mapa
MD_MAPA = {'parrafo', 'texto'}   # campos de mapa.yml que admiten Markdown (se convierten a HTML)


def _md_linea(t):
    """Markdown de una línea o un párrafo, sin el <p> que lo envuelve."""
    h = markdown.markdown(str(t), extensions=['extra'], output_format='html5').strip()
    return re.sub(r'^<p>(.*)</p>$', r'\1', h, flags=re.S)


def _convertir(x, clave=''):
    if isinstance(x, dict): return {k: _convertir(v, k) for k, v in x.items()}
    if isinstance(x, list): return [_convertir(v, clave) for v in x]
    if x is None: return ''
    return _md_linea(x) if clave in MD_MAPA else str(x)


def textos_mapa(lang='es', pagina='mapa'):
    fn = os.path.join(RAIZ, 'contenido', f'{pagina}.yml') if lang == 'es' else os.path.join(RAIZ, 'contenido', 'en', f'{pagina}.yml')
    if not os.path.exists(fn): return {}
    return yaml.safe_load(open(fn, encoding='utf-8')) or {}


def _mapa(lang, base_c, base_p, destino, version, pagina='mapa', plantilla=None):
    """site/<pagina>-textos.js y <pagina>.html a partir de contenido/<pagina>.yml y plantillas/<pagina>.html.
    Sirve para la pestaña Mapa (mapa.yml → MAPA_TEXTOS) y para la pestaña Globo (globo.yml → GLOBO_TEXTOS)."""
    import json
    crudo = textos_mapa(lang, pagina)
    tx = _convertir(crudo)
    os.makedirs(destino, exist_ok=True)
    with open(os.path.join(destino, f'{pagina}-textos.js'), 'w', encoding='utf-8') as f:
        f.write('/* Generado por sismografo/paginas.py a partir de contenido/' + ('' if lang == 'es' else 'en/')
                + f'{pagina}.yml: no editar aquí. */\nwindow.{pagina.upper()}_TEXTOS = ' + json.dumps(tx, ensure_ascii=False, indent=1) + ';\n')
    plantilla = plantilla or pagina
    fn_p = os.path.join(base_p, f'{plantilla}.html')
    if not os.path.exists(fn_p): return
    cab = crudo.get('cabecera') or {}

    def campo(m):
        k = m.group(1)
        v = cab.get(k)
        if v in (None, ''): return m.group(0)
        return _md_linea(v) if k == 'titulo' else html.escape(str(v), quote=True)
    salida = open(fn_p, encoding='utf-8').read().replace('{{version}}', version)
    salida = re.sub(r'\{\{cabecera\.(\w+)\}\}', campo, salida)
    if lang == 'en': salida = _enlaces_en(salida)
    salida = salida.replace('{{pestanas}}', _pestanas(lang, plantilla, textos_mapa(lang, 'capitulos')))
    salida = _cabeza(salida, lang, plantilla, textos_mapa(lang, 'sitio'))
    open(os.path.join(destino, NOMBRES[lang][plantilla]), 'w', encoding='utf-8').write(salida)


if __name__ == '__main__':
    construir()
    print('Páginas construidas en site/')
