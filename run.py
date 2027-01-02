"""Mapa cognitivo del capital — corre el pipeline completo.

    python run.py                 # descarga, calcula y escribe resultados/ y site/data/
    python run.py --sin-descarga  # recalcula con los datos ya descargados
"""
import argparse, json, os
from sismografo import red
red.instalar()   # antes que los demás módulos: una fuente caída no debe detener la publicación
from sismografo import afirmaciones, antagonismo, armas, campo, china, cuaderno, posible, telefono, granero, imperialismo, mujeres, reaccion, riqueza, salud_mental, vivienda, proletarizacion, globo, globo_escenas, globo_capas, globo_clima, aceleracion, contrastes, guerra, ley, mapa, mineria, replicacion, bloque_b, robustez_neta, contratendencias, descarga, fuerzas, intercambio, eeuu, horas_mundo, ia, mundo, paginas, sitio, transformacion, trimestral

RAIZ = os.path.dirname(os.path.abspath(__file__))

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--datos', default=os.path.join(RAIZ, 'datos_brutos'))
    ap.add_argument('--sin-descarga', action='store_true')
    a = ap.parse_args()
    if not a.sin_descarga:
        descarga.descargar_todo(a.datos)
        ia.descargar(a.datos)
    out = os.path.join(RAIZ, 'resultados')
    ee = eeuu.calcular(a.datos, out)
    ee['trim'] = trimestral.calcular(a.datos, out, ee['F'])
    mu = mundo.calcular(a.datos, out)
    try:
        mu['horas'] = horas_mundo.calcular(a.datos, out)
    except Exception as e:  # noqa: BLE001
        print('Masa mundial en horas omitida:', repr(e)); mu['horas'] = None
    try:
        ee['ia'] = ia.calcular(a.datos, out, ee['F'], ee['N'])
    except Exception as e:  # noqa: BLE001 — el módulo IA no debe detener la actualización
        print('Módulo IA omitido:', repr(e)); ee['ia'] = None
    ee['horas_mundo'] = mu.get('horas')
    try:
        ee['intercambio'] = intercambio.calcular(a.datos, out)
    except Exception as e:  # noqa: BLE001
        print('Intercambio en horas omitido:', repr(e)); ee['intercambio'] = None
    try:
        ee['ct'] = contratendencias.calcular(a.datos, out, ee)
    except Exception as e:  # noqa: BLE001
        print('Módulo de contratendencias omitido:', repr(e)); ee['ct'] = None
    try:
        hm = mu.get('horas')
        ee['transformacion'] = transformacion.calcular(a.datos, out, hm['P'] if hm else None)
    except Exception as e:  # noqa: BLE001
        print('Transformación omitida:', repr(e)); ee['transformacion'] = None
    try:
        ee['fuerzas'] = fuerzas.calcular(a.datos, out, ee, mu.get('horas'))
    except Exception as e:  # noqa: BLE001
        print('Fuerzas productivas omitidas:', repr(e)); ee['fuerzas'] = None
    try:
        ee['bloque_b'] = bloque_b.calcular(a.datos, out, ee, mu.get('horas'))
    except Exception as e:  # noqa: BLE001
        print('Bloque B omitido:', repr(e)); ee['bloque_b'] = None
    try:
        ee['robustez_neta'] = robustez_neta.calcular(out, mu['horas']) if mu.get('horas') else None
    except Exception as e:  # noqa: BLE001
        print('Robustez de la masa neta omitida:', repr(e)); ee['robustez_neta'] = None
    try:
        ee['replicacion'] = replicacion.calcular(a.datos, out, ee)
    except Exception as e:  # noqa: BLE001
        print('Replicación de las series de los autores omitida:', repr(e)); ee['replicacion'] = None
    paginas.construir(os.path.join(RAIZ, 'site'))   # textos editables de contenido/ → site/*.html
    meta = sitio.escribir(ee, mu, os.path.join(RAIZ, 'site'))
    try:
        mapa.construir()   # site/data/mapa.json: topología del mapa cognitivo (fondo y pestaña Mapa)
    except Exception as e:  # noqa: BLE001
        print('Mapa cognitivo omitido:', repr(e))
    try:
        guerra.calcular(descarga=not a.sin_descarga)   # gasto militar, armas y conflictos (inicio §10e)
    except Exception as e:  # noqa: BLE001
        print('Guerra y armas omitida:', repr(e))
    try:
        armas.calcular()   # UCDP GED, registro de SIPRI y Top 100 (Globo y inicio §10e)
    except Exception as e:  # noqa: BLE001
        print('Armas y violencia organizada omitidas:', repr(e))
    try:
        mineria.calcular(descarga=not a.sin_descarga)   # renta de los recursos naturales y horas de la minería (Globo)
    except Exception as e:  # noqa: BLE001
        print('Mina planetaria omitida:', repr(e))
    try:
        globo.construir()   # site/data/globo.json: representación planetaria (pestaña Globo)
    except Exception as e:  # noqa: BLE001
        print('Globo omitido:', repr(e))
    try:
        antagonismo.construir()   # site/data/antagonismo.json: revueltas, huelgas generales y huelgas (Globo, inicio §10f, Mapa)
        mapa.construir()          # de nuevo, para que la pestaña Mapa incluya la familia «antagonismo de clase»
    except Exception as e:  # noqa: BLE001
        print('Antagonismo de clase omitido:', repr(e))
    try:
        granero.construir(descarga=not a.sin_descarga)   # site/data/granero.json (Globo, inicio §10g)
    except Exception as e:  # noqa: BLE001
        print('Granero planetario omitido:', repr(e))
    try:
        vivienda.construir(descarga=not a.sin_descarga)   # site/data/vivienda.json: indigencia y vivienda (Globo, inicio §10g)
    except Exception as e:  # noqa: BLE001
        print('Indigencia y vivienda omitida:', repr(e))
    try:
        riqueza.construir(descarga=not a.sin_descarga)   # site/data/riqueza.json: billonarios, monopolios, concentración (Globo, inicio §10h)
    except Exception as e:  # noqa: BLE001
        print('Billonarios y monopolios omitidos:', repr(e))
    try:
        salud_mental.construir(descarga=not a.sin_descarga)   # site/data/salud_mental.json: suicidio, jornadas largas, cruce (Globo, inicio §10i)
    except Exception as e:  # noqa: BLE001
        print('Salud mental omitida:', repr(e))
    try:
        mujeres.construir(descarga=not a.sin_descarga)   # site/data/mujeres.json: cuidados, trata, homicidio de mujeres, prostitución, plataformas (Globo, inicio §10j)
    except Exception as e:  # noqa: BLE001
        print('Explotación de las mujeres omitida:', repr(e))
    try:
        imperialismo.construir(descarga=not a.sin_descarga)   # site/data/imperialismo.json: drenaje, rivalidad, nuclear, bases, guerras, territorios (Globo, inicio §10k)
    except Exception as e:  # noqa: BLE001
        print('Imperialismo omitido:', repr(e))
    try:
        reaccion.construir()   # site/data/reaccion.json: redes, gobiernos, V-Dem, refugiados, fronteras, oligarcas (Globo, inicio §10l)
    except Exception as e:  # noqa: BLE001
        print('Nuevas formas de reacción omitidas:', repr(e))
    try:
        globo_escenas.construir()   # site/data/globo_escenas.json y globo_*.bin: escenas y nubes de puntos de la pestaña Globo
        globo_capas.construir()     # site/data/globo_capas.json: rutas marítimas, robots, competencia por la IA y emisiones
        globo_clima.construir()     # site/data/globo_clima.json y .bin: calentamiento, El Niño, hielo, petróleo e instalaciones
    except Exception as e:  # noqa: BLE001
        print('Escenas del globo omitidas (quedan las anteriores):', repr(e))
    try:
        aceleracion.construir()   # site/data/aceleracion.json: técnica, fuerza productiva, jornada e industria desde 1750 (inicio §10n–10q)
    except Exception as e:  # noqa: BLE001
        print('Aceleración omitida:', repr(e))
    try:
        china.construir(descarga=not a.sin_descarga)   # site/data/china.json: proletarización, plusvalor, deuda, protesta (CDM), mercado mundial (inicio §10m)
    except Exception as e:  # noqa: BLE001
        print('China omitida:', repr(e))
    try:
        cuaderno.calcular(out, descarga=not a.sin_descarga, site=os.path.join(RAIZ, 'site'))   # site/data/cuaderno.json: qué se rompe, por rúbrica (inicio §12a)
    except Exception as e:  # noqa: BLE001
        print('Cuaderno de la crisis omitido:', repr(e))
    try:
        posible.calcular(out, descarga=not a.sin_descarga, site=os.path.join(RAIZ, 'site'))   # site/data/posible.json: las horas del mundo y las palancas (inicio §14a)
        telefono.calcular(out, site=os.path.join(RAIZ, 'site'))   # site/data/telefono.json: el trabajo que contiene un teléfono (inicio §13a–13c)
    except Exception as e:  # noqa: BLE001
        print('El tiempo disponible que ya existe y Un teléfono omitidos:', repr(e))
    try:
        contrastes.calcular(out, site=os.path.join(RAIZ, 'site'))   # site/data/contrastes.json: qué resiste cuando se cambia un supuesto o se compara con el azar (metodología, «Objeciones y pruebas»)
    except Exception as e:  # noqa: BLE001
        print('Pruebas de resistencia omitidas (quedan las anteriores):', repr(e))
    try:
        proletarizacion.calcular(out, site=os.path.join(RAIZ, 'site'), descarga=not a.sin_descarga)   # asalariados y sobrepoblación relativa del mundo (Lectura, «La crisis del capitalismo contemporáneo»)
    except Exception as e:  # noqa: BLE001
        print('Proletarización y sobrepoblación relativa omitidas:', repr(e))
    try:
        ley.calcular(out, site=os.path.join(RAIZ, 'site'), descarga=not a.sin_descarga)   # site/data/ley.json: la ley general de la acumulación capitalista (inicio §10r–10s); usa oit_paises.csv y riqueza_mundo.csv
    except Exception as e:  # noqa: BLE001
        print('Ley general de la acumulación omitida:', repr(e))
    try:
        campo.calcular(out, site=os.path.join(RAIZ, 'site'), descarga=not a.sin_descarga)   # site/data/campo.json: las contratendencias en el mundo desde 2000 (inicio §10v)
    except Exception as e:  # noqa: BLE001
        print('Contratendencias del mundo omitidas:', repr(e))
    try:
        afirmaciones.calcular(out, site=os.path.join(RAIZ, 'site'))   # site/data/afirmaciones.json: si los datos siguen sosteniendo lo que el mapa afirma (metodología, «Registro de afirmaciones»)
    except Exception as e:  # noqa: BLE001
        print('::warning::Registro de afirmaciones omitido (queda el anterior):', repr(e))
    import glob, shutil
    desc = os.path.join(RAIZ, 'site', 'descargas'); os.makedirs(desc, exist_ok=True)
    files = sorted(glob.glob(os.path.join(out, '*.csv')))
    for fpath in files: shutil.copy(fpath, desc)
    # la página site/descargas/index.html (y site/en/downloads.html) la construye paginas.py desde contenido/descargas/
    with open(os.path.join(out, 'meta.json'), 'w') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(json.dumps(meta, ensure_ascii=False, indent=1))
