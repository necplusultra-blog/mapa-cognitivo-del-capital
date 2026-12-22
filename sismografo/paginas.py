"""Construye las páginas del sitio a partir de los textos editables de contenido/.

Cada página es una carpeta de contenido/ con un archivo Markdown por sección. El orden de las secciones es el
orden alfabético de los archivos (por eso empiezan con un número). Las instrucciones de edición están en
contenido/LEEME.md. Este módulo sólo traduce los atajos de ese formato a HTML y los inserta en plantillas/.

Atajos disponibles en los textos:
  {{id}}                     cifra que el sitio llena con los datos (p. ej. {{hm-n}})
  {{.clase}}                 lo mismo, cuando la cifra aparece varias veces (p. ej. {{.hm-fin}})
  [[grafico id]]             un gráfico; [[grafico id corto]] para uno más bajo
  [[leyenda id]]             la leyenda de un gráfico
  [[tabla id: Col 1 | Col 2]] una tabla que el sitio llena con los datos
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

La pestaña Mapa no tiene secciones: todos sus textos (cabecera, panel, fichas, símbolos, recorrido guiado, rótulos de
la lámina) viven en contenido/mapa.yml y contenido/en/mapa.yml. Este módulo construye mapa.html (en/map.html) desde
plantillas/mapa.html y escribe site/mapa-textos.js (site/en/mapa-textos.js), que lee mapa.js (grupo «escenas»). La lámina
anterior (lamina.html, en/plate.html) usa el mismo YAML; en ella, lo que falte se toma de los textos por defecto del código.
"""
import glob, html, os, re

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
        m = re.match(r'^\[\[glosario (simbolos|símbolos|series|decisiones|globo)\]\]$', t)
        if m:
            cual = m.group(1).replace('í', 'i')
            out.append(f'<div class="glosario" id="glosario-{cual}" data-glosario="{cual}"></div>'); continue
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


def construir(dir_site=None):
    dir_site = dir_site or os.path.join(RAIZ, 'site')
    version = _version()
    for lang in ('es', 'en'):
        base_c = os.path.join(RAIZ, 'contenido') if lang == 'es' else os.path.join(RAIZ, 'contenido', 'en')
        base_p = os.path.join(RAIZ, 'plantillas') if lang == 'es' else os.path.join(RAIZ, 'plantillas', 'en')
        destino = dir_site if lang == 'es' else os.path.join(dir_site, 'en')
        for pagina in ('inicio', 'lectura', 'metodologia', 'glosario', 'descargas'):
            archivos = sorted(glob.glob(os.path.join(base_c, pagina, '*.md')))
            fn_p = os.path.join(base_p, f'{pagina}.html')
            if not archivos or not os.path.exists(fn_p): continue
            partes, menu, lugares = [], [], {'portada': [], 'pie': []}
            for fn in archivos:
                meta, texto = _front(open(fn, encoding='utf-8').read())
                if pagina == 'descargas': texto = _archivos(texto, lang, archivos)
                cuerpo = _md(texto)
                sid = meta.get('id') or re.sub(r'^\d+-', '', os.path.splitext(os.path.basename(fn))[0])
                oculta = ' hidden' if meta.get('oculta', '').lower() in ('si', 'sí', 'true', 'yes') else ''
                clase = meta.get('clase', 'seccion')
                if meta.get('lugar') in lugares:
                    lugares[meta['lugar']].append(cuerpo); continue
                partes.append(f'<section id="{sid}" class="{clase}"{oculta}>\n{cuerpo}\n</section>')
                if meta.get('menu'):
                    menu.append(f'<li><a href="#{sid}">{html.escape(meta["menu"])}</a></li>')
            plantilla = open(fn_p, encoding='utf-8').read()
            salida = (plantilla.replace('{{contenido}}', '\n'.join(partes)).replace('{{menu}}', '\n'.join(menu))
                      .replace('{{portada}}', '\n'.join(lugares['portada'])).replace('{{pie}}', '\n'.join(lugares['pie']))
                      .replace('{{version}}', version))
            if lang == 'en': salida = _enlaces_en(salida)
            salida = _cabeza(salida, lang, pagina, textos_mapa(lang, 'sitio'))
            fn_s = os.path.join(destino, NOMBRES[lang][pagina])
            os.makedirs(os.path.dirname(fn_s), exist_ok=True)
            open(fn_s, 'w', encoding='utf-8').write(salida)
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
    salida = _cabeza(salida, lang, plantilla, textos_mapa(lang, 'sitio'))
    open(os.path.join(destino, NOMBRES[lang][plantilla]), 'w', encoding='utf-8').write(salida)


if __name__ == '__main__':
    construir()
    print('Páginas construidas en site/')
