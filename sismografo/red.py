"""Cortacircuito para fuentes lentas (22 dic. 2026).

El 22 de diciembre la API del Banco Mundial dejó de responder y las esperas agotaron la hora que tiene la corrida, de modo
que el sitio no se publicó. Con este módulo, cada petición espera como máximo ESPERA segundos y, tras FALLOS fallas de un
mismo servidor, las siguientes fallan de inmediato: cada módulo usa entonces su copia guardada.
"""
import urllib.parse
import urllib.request

ESPERA, FALLOS = 60, 3
VIGILADOS = {'api.worldbank.org'}
_fallas = {}
_original = urllib.request.urlopen


def _urlopen(req, data=None, timeout=ESPERA, **k):
    url = req if isinstance(req, str) else req.full_url
    s = urllib.parse.urlparse(url).hostname
    if s not in VIGILADOS: return _original(req, data, timeout, **k)
    if _fallas.get(s, 0) >= FALLOS: raise OSError(f'{s} no responde (cortacircuito): se usa la copia guardada')
    try:
        return _Vigilada(_original(req, data, min(timeout or ESPERA, ESPERA), **k), s)
    except Exception:
        _fallas[s] = _fallas.get(s, 0) + 1
        raise


class _Vigilada:
    """Respuesta que también cuenta como falla la lectura que se corta a medias."""
    def __init__(self, r, s): self._r, self._s = r, s
    def __enter__(self): return self
    def __exit__(self, *a): self._r.close()
    def __iter__(self): return iter(self._r)
    def __getattr__(self, n): return getattr(self._r, n)
    def read(self, *a):
        try: return self._r.read(*a)
        except Exception:
            _fallas[self._s] = _fallas.get(self._s, 0) + 1
            raise


def instalar(): urllib.request.urlopen = _urlopen
