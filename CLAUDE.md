# Instrucciones para Claude

- Este repositorio es parte del proyecto doctoral de Pablo Jiménez Cea. El plan, el estado y la bitácora viven en la carpeta del Project de claude.ai «sismografo-del-capital/» (nombre anterior del proyecto; el sitio y el repositorio se llaman ahora «Mapa cognitivo del capital»), archivo «00 Plan, estado y bitácora (retomar aquí).md». Léelo antes de trabajar y actualízalo al cerrar cada sesión.
- Todo se escribe en español: código comentado, mensajes de commit y textos del sitio.
- Las decisiones teóricas (qué trabajo es productivo, qué entra en K, periodización) son de Pablo. No las cambies sin su indicación; regístralas en la sección «Decisiones» del plan.
- Lo que muestra el sitio es manifestación fenoménica, no demostración categorial: evita formulaciones que sugieran «medir la distancia a un tope».
- Verifica localmente con `python run.py --sin-descarga` y renderiza el sitio antes de hacer push.
- Los textos del sitio se editan en `contenido/` (Markdown; guía en `contenido/LEEME.md`), no en `site/*.html`, que se genera con `python -m sismografo.paginas` (también lo hace `run.py`). El marco de las páginas está en `plantillas/`; el estilo, en `site/style.css`.
- Tres lenguajes, un solo diseño: `site/style.css` y `site/sitio.js` (páginas de texto), `site/mapa.*` (Mapa) y `site/globo.*` (Globo). Las pestañas y las franjas que se deslizan son comunes a los tres (`site/menu.js` y `site/menu.css`). El ocre señala lo que se puede pulsar; los demás colores son de los datos. Todo texto nuevo va en `contenido/` (español e inglés) con su campo en `.pages.yml`.
- La portada y los catorce capítulos salen de `contenido/inicio/`: el reparto de secciones y las miradas de la Tierra están en `plantillas/capitulos.yml`; los nombres y rótulos, en `contenido/capitulos.yml` (y `contenido/en/`). `site/tierra.js` monta el motor del Globo detrás de las páginas; si cambia una mirada, hay que rehacer sus fotografías con `herramientas/tierra/fotos.py`.
- Cada gráfico debe tener su desplegable «¿Cómo se calcula?» actualizado cuando cambie el método, y debajo un párrafo `{: .fuente }` con la fuente de sus datos (en español y en inglés).
