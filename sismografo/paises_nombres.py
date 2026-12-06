"""Nombres de países de SIPRI y UCDP → código ISO 3166-1 alfa-3.

Los actores no estatales de SIPRI («Hezbollah (Lebanon)*») se asignan al país entre paréntesis; las organizaciones
(«NATO**», «United Nations**») y los desconocidos quedan sin código.
"""
import re

MANUAL = {
    'DR Congo': 'COD', 'Congo': 'COG', 'Cote d\'Ivoire': 'CIV', 'Turkiye': 'TUR', 'Viet Nam': 'VNM', 'eSwatini': 'SWZ',
    'Bosnia-Herzegovina': 'BIH', 'North Korea': 'PRK', 'South Korea': 'KOR', 'Russia': 'RUS', 'Iran': 'IRN', 'Syria': 'SYR',
    'Laos': 'LAO', 'Taiwan': 'TWN', 'Tanzania': 'TZA', 'Venezuela': 'VEN', 'Bolivia': 'BOL', 'Moldova': 'MDA', 'Palestine': 'PSE',
    'Kosovo': 'XKX', 'Brunei': 'BRN', 'Czechia': 'CZE', 'Cabo Verde': 'CPV', 'Timor-Leste': 'TLS', 'United States': 'USA',
    'United Kingdom': 'GBR', 'Western Sahara': 'ESH', 'Soviet Union': 'RUS', 'Micronesia': 'FSM', 'Macedonia': 'MKD',
    'Israel/Palestine': 'PSE', 'Libya': 'LBY', 'Turkey': 'TUR', 'Cape Verde': 'CPV', 'Congo, D.R.': 'COD', 'Congo, Rep.': 'COG', 'Korea, North': 'PRK', 'Korea, South': 'KOR', 'Syria rebels*': 'SYR', 'Ukraine Rebels*': 'UKR',
    # UCDP
    'DR Congo (Zaire)': 'COD', 'Russia (Soviet Union)': 'RUS', 'Myanmar (Burma)': 'MMR', 'Yemen (North Yemen)': 'YEM',
    'Cambodia (Kampuchea)': 'KHM', 'Zimbabwe (Rhodesia)': 'ZWE', 'Madagascar (Malagasy)': 'MDG', 'Serbia (Yugoslavia)': 'SRB',
    'Kingdom of eSwatini (Swaziland)': 'SWZ', 'Ivory Coast': 'CIV', 'Macedonia, FYR': 'MKD', 'Bosnia-Herzegovina (Bosnia and Herzegovina)': 'BIH',
}


def iso3(nombre):
    import pycountry
    if not isinstance(nombre, str): return None
    n = nombre.strip()
    if n.endswith('**') or n.lower().startswith('unknown'): return None
    if n in MANUAL: return MANUAL[n]
    m = re.search(r'\(([^)]+)\)\*?$', n)               # actor no estatal: país entre paréntesis
    if n.endswith('*') and m: return iso3(m.group(1))
    if n.endswith('*'): return None
    if m and n not in MANUAL: n2 = n[:m.start()].strip(); r = iso3(n2)
    else: r = None
    if r: return r
    try:
        return pycountry.countries.lookup(n).alpha_3
    except LookupError:
        try:
            return pycountry.countries.search_fuzzy(n)[0].alpha_3
        except LookupError:
            return None
