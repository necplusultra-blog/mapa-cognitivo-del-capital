"""Fotografías de la Tierra para la portada y los capítulos: site/imagenes/tierra/<foto>.webp (1920×1080) y <foto>-m.webp (teléfono).

Las hace el mismo motor que se ve en vivo (site/globo.js) con las miradas de plantillas/capitulos.yml, así que hay que volver a
hacerlas cuando cambie una mirada, una escena o los datos que se dibujan. Uso, con el sitio construido y servido en local:

    cd site && python3 -m http.server 8766
    python herramientas/tierra/fotos.py [foto …]        # sin nombres, todas

Requiere playwright, pillow y Chrome.
"""
import io, os, sys, time
import yaml
from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEST = os.path.join(RAIZ, 'site', 'imagenes', 'tierra')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
ARGS = '--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox'.split()


def miradas():
    e = yaml.safe_load(open(os.path.join(RAIZ, 'plantillas', 'capitulos.yml'), encoding='utf-8'))
    p = e['portada']
    v = [p['apertura'], *p['puertas'].values(), p['texto'], p['texto2'], *(e.get('documentos') or {}).values()]
    for c in e['capitulos']: v += [c['tierra'], *(c.get('vistas') or {}).values()]
    r = {}
    for x in v: r.setdefault(x['foto'], x)
    return r


def main(pedidas):
    os.makedirs(DEST, exist_ok=True)
    V = {k: v for k, v in miradas().items() if not pedidas or k in pedidas}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=ARGS)
        for suf, (w, h, z) in {'': (1920, 1080, 1), '-m': (540, 960, 1.6)}.items():
            g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=z); g.set_default_timeout(400000)
            g.on('pageerror', lambda e: print('ERROR', str(e)[:300]))
            g.goto('http://localhost:8766/index.html?quieto' + ('&movil' if suf else ''), wait_until='load')
            g.wait_for_function('!!window.TIERRA'); g.evaluate('TIERRA.listo.then(()=>1)'); g.wait_for_timeout(1200)
            g.add_style_tag(content='body>*:not(#cielo){display:none!important}')
            g.evaluate("document.querySelector('.motor').shadowRoot.querySelectorAll('#rotulos,#avisos').forEach(e=>e.style.display='none')")
            for k, v in V.items():
                t = time.time(); m = dict(escena=v['escena'], ver=v['mirada'], corr=v.get('lado'), forma=v.get('forma', 0), ya=True)
                if suf: m['ver'] = [v['mirada'][0], v['mirada'][1], v['mirada'][2] * .72, v['mirada'][3] * 1.6, 0]
                if suf: m['corr'] = 0
                g.evaluate('m=>{TIERRA.vista(m)}', m); g.wait_for_timeout(1500)
                g.evaluate("()=>{ if(TIERRA.est.corre){ TIERRA.parar(); TIERRA.ponerMes(2019.86); } for(let i=0;i<4;i++)TIERRA.cuadro(); }"); g.wait_for_timeout(900)
                for nombre in [k] + (['apertura-noche'] if k == 'apertura' and not suf else []):
                    if nombre == 'apertura-noche': g.evaluate('TIERRA.U.uOla.value=0'); 
                    g.evaluate('()=>{for(let i=0;i<2;i++)TIERRA.cuadro()}'); png = g.evaluate("()=>{TIERRA.cuadro(); return TIERRA.R.domElement.toDataURL('image/png').split(',')[1]}")
                    import base64
                    im = Image.open(io.BytesIO(base64.b64decode(png))).convert('RGB'); fn = os.path.join(DEST, nombre + suf + '.webp')
                    im.save(fn, quality=84 if not suf else 80, method=6); print(nombre + suf, im.size, os.path.getsize(fn) // 1000, 'kB', round(time.time() - t, 1), 's', flush=True)
                    if nombre == 'apertura-noche': g.evaluate('TIERRA.U.uOla.value=9')
            g.close()


if __name__ == '__main__':
    main(set(sys.argv[1:]))
