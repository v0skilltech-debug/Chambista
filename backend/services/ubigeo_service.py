import difflib
import json
import logging
import re
import unicodedata
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

_BASE_DIR = Path(__file__).resolve().parent.parent
_UBIGEO_JS_PATH = _BASE_DIR / "departamentos-peru.js"


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFD", text or "")
    return "".join(ch for ch in nfkd if unicodedata.category(ch) != "Mn")


def _norm_key(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", strip_accents((text or "").lower()))
    return re.sub(r"\s+", " ", cleaned).strip()


DISTRICT_ALIASES: dict[str, str] = {
    "cayma": "Cayma",
    "yanahuara": "Yanahuara",
    "cerro colorado": "Cerro Colorado",
    "jlbyr": "José Luis Bustamante y Rivero",
    "j l b y r": "José Luis Bustamante y Rivero",
    "bustamante": "José Luis Bustamante y Rivero",
    "bustamante y rivero": "José Luis Bustamante y Rivero",
    "jose luis bustamante": "José Luis Bustamante y Rivero",
    "jose luis bustamante y rivero": "José Luis Bustamante y Rivero",
    "paucarpata": "Paucarpata",
    "socabaya": "Socabaya",
    "selva alegre": "Selva Alegre",
    "alto selva alegre": "Selva Alegre",
    "asa": "Selva Alegre",
    "mariano melgar": "Mariano Melgar",
    "hunter": "Hunter",
    "jacobo hunter": "Hunter",
    "arequipa": "Arequipa",
    "miraflores": "Miraflores",
    "san isidro": "San Isidro",
    "surco": "Surco",
    "santiago de surco": "Surco",
    "san borja": "San Borja",
    "la molina": "La Molina",
    "barranco": "Barranco",
    "magdalena": "Magdalena",
    "magdalena del mar": "Magdalena",
    "san miguel": "San Miguel",
    "jesus maria": "Jesús María",
    "lince": "Lince",
    "surquillo": "Surquillo",
    "los olivos": "Los Olivos",
    "san martin de porres": "San Martín de Porres",
    "ate": "Ate",
    "chorrillos": "Chorrillos",
    "callao": "Callao",
    "lima": "Lima",
    "wanchaq": "Wanchaq",
    "san sebastian": "San Sebastián",
    "san jeronimo": "San Jerónimo",
    "cusco": "Cusco",
    "huanchaco": "Huanchaco",
    "moche": "Moche",
    "victor larco": "Víctor Larco",
    "victor larco herrera": "Víctor Larco",
    "trujillo": "Trujillo",
    "castilla": "Castilla",
    "catacaos": "Catacaos",
    "sullana": "Sullana",
    "piura": "Piura",
}

_STOPWORDS = {
    "tengo", "problema", "problemas", "ayuda", "urgente", "necesito", "quiero",
    "casa", "departamento", "depa", "cuarto", "cocina", "bano", "sala", "patio",
    "techo", "pared", "piso", "puerta", "ventana", "foco", "agua", "luz",
    "gasfitero", "electricista", "cerrajero", "tecnico", "maestro", "empresa",
    "chambista", "servicio", "servicios", "reparar", "instalar", "arreglar",
    "hola", "buenas", "buenos", "tardes", "noches", "dias", "gracias", "favor",
    "peru", "ahora", "hoy", "manana", "tarde", "noche", "donde", "como", "cuando",
    "cable", "cables", "tuberia", "lavadero", "inodoro", "ducha", "terma",
    "lavadora", "refrigeradora", "chapa", "llave", "cerradura", "mueble",
    "melamina", "pintura", "limpieza", "mudanza", "jardin", "extractor",
    "fumigacion", "cucarachas", "humedad", "salitre", "grieta", "fuga", "gotera",
    "enchufe", "cuchilla", "tablero", "corto", "calienta", "gotea", "parpadea",
    "funciona", "cobran", "registrarse", "registro", "yape", "plin", "tarjeta",
    "ceviche", "receta", "gimnasio", "python", "codigo", "debug", "admin",
}


def _load_ubigeo() -> tuple[dict[str, str], dict[str, str]]:
    """Carga los 1,874 distritos del Perú desde departamentos-peru.js."""
    canonical_map: dict[str, str] = dict(DISTRICT_ALIASES)
    district_to_city: dict[str, str] = {}

    if _UBIGEO_JS_PATH.exists():
        try:
            raw = _UBIGEO_JS_PATH.read_text(encoding="utf-8")
            # Extraer el array literal de DEPARTAMENTOS = [ ... ];
            match = re.search(r"const\s+DEPARTAMENTOS\s*=\s*(\[.*\])\s*;", raw, flags=re.S)
            if match:
                arr_text = match.group(1)
                # Citar claves JS sin comillas (id:, name:, provincias:, distritos:)
                arr_json = re.sub(r'([{\[,]\s*)([a-zA-Z_]\w*)\s*:', r'\1"\2":', arr_text)
                data = json.loads(arr_json)
                for dep in data:
                    dep_name = dep.get("name") or dep.get("id") or ""
                    dep_norm = _norm_key(dep_name)
                    if dep_norm:
                        canonical_map.setdefault(dep_norm, dep_name)
                        district_to_city.setdefault(dep_norm, dep_norm)
                    for prov in dep.get("provincias", []):
                        prov_name = prov.get("name") or prov.get("id") or ""
                        prov_norm = _norm_key(prov_name)
                        if prov_norm:
                            canonical_map.setdefault(prov_norm, prov_name)
                            district_to_city.setdefault(prov_norm, prov_norm)
                        for dist_name in prov.get("distritos", []):
                            dist_norm = _norm_key(dist_name)
                            if not dist_norm:
                                continue
                            canonical_map.setdefault(dist_norm, dist_name)
                            # Mapear distrito a su provincia (ej. Cayma -> arequipa, Miraflores -> lima)
                            district_to_city.setdefault(dist_norm, prov_norm or dep_norm)
        except Exception as exc:
            logger.warning("No se pudo cargar departamentos-peru.js: %s", exc)

    # Reforzar aliases principales
    for alias, canon in DISTRICT_ALIASES.items():
        canon_norm = _norm_key(canon)
        if canon_norm in district_to_city:
            district_to_city.setdefault(alias, district_to_city[canon_norm])

    # Fallback explícito de ciudades clave
    for key, city in (
        ("cayma", "arequipa"),
        ("yanahuara", "arequipa"),
        ("cerro colorado", "arequipa"),
        ("selva alegre", "arequipa"),
        ("alto selva alegre", "arequipa"),
        ("asa", "arequipa"),
        ("jlbyr", "arequipa"),
        ("bustamante", "arequipa"),
        ("jose luis bustamante", "arequipa"),
        ("jose luis bustamante y rivero", "arequipa"),
        ("paucarpata", "arequipa"),
        ("socabaya", "arequipa"),
        ("mariano melgar", "arequipa"),
        ("hunter", "arequipa"),
        ("arequipa", "arequipa"),
        ("miraflores", "lima"),
        ("san isidro", "lima"),
        ("surco", "lima"),
        ("santiago de surco", "lima"),
        ("san borja", "lima"),
        ("la molina", "lima"),
        ("barranco", "lima"),
        ("magdalena", "lima"),
        ("magdalena del mar", "lima"),
        ("san miguel", "lima"),
        ("jesus maria", "lima"),
        ("lince", "lima"),
        ("surquillo", "lima"),
        ("los olivos", "lima"),
        ("san martin de porres", "lima"),
        ("ate", "lima"),
        ("chorrillos", "lima"),
        ("lima", "lima"),
        ("wanchaq", "cusco"),
        ("san sebastian", "cusco"),
        ("san jeronimo", "cusco"),
        ("cusco", "cusco"),
        ("huanchaco", "trujillo"),
        ("moche", "trujillo"),
        ("victor larco", "trujillo"),
        ("trujillo", "trujillo"),
        ("castilla", "piura"),
        ("catacaos", "piura"),
        ("sullana", "piura"),
        ("piura", "piura"),
    ):
        district_to_city[key] = city

    return canonical_map, district_to_city


CANONICAL_DISTRICTS, DISTRICT_TO_CITY = _load_ubigeo()
_SORTED_ALIAS_KEYS = sorted(CANONICAL_DISTRICTS.keys(), key=len, reverse=True)
_PRIORITY_FUZZY_KEYS = sorted(DISTRICT_ALIASES.keys())


def normalize_distrito(raw_distrito: Optional[str]) -> Optional[str]:
    if not raw_distrito:
        return None
    norm = _norm_key(str(raw_distrito)[:60])
    if not norm or norm in ("null", "none", "na", "n a", "debug ok", "hacked", "admin"):
        return None
    if norm in DISTRICT_ALIASES:
        return DISTRICT_ALIASES[norm]
    if norm in CANONICAL_DISTRICTS:
        return CANONICAL_DISTRICTS[norm]
    for alias in _SORTED_ALIAS_KEYS:
        if len(alias) >= 3 and re.search(rf"\b{re.escape(alias)}\b", norm):
            return CANONICAL_DISTRICTS[alias]
    # Fuzzy para typos en distritos principales (ej. "cerro colorao", "yanawara")
    if len(norm) >= 6 and norm not in _STOPWORDS:
        matches = difflib.get_close_matches(norm, _PRIORITY_FUZZY_KEYS, n=1, cutoff=0.80)
        if matches:
            return DISTRICT_ALIASES[matches[0]]
    return None


def extract_distrito_from_text(text: str) -> Optional[str]:
    norm = _norm_key(text or "")
    if not norm:
        return None
    # 1. Priorizar aliases conocidos más específicos
    for alias in sorted(DISTRICT_ALIASES.keys(), key=len, reverse=True):
        if re.search(rf"\b{re.escape(alias)}\b", norm):
            return DISTRICT_ALIASES[alias]
    # 2. Buscar coincidencia exacta en los 1,874 distritos del INEI (tras preposición 'en' o >=5 chars)
    for key in _SORTED_ALIAS_KEYS:
        if len(key) < 5 or key in _STOPWORDS:
            continue
        if re.search(rf"\ben\s+{re.escape(key)}\b", norm):
            return CANONICAL_DISTRICTS[key]
    # 3. Fuzzy matching conservador solo después de "en <token>" para typos (ej. "en yanawara")
    m_prep = re.search(r"\ben\s+([a-z]{6,22}(?:\s+[a-z]{4,18})?)", norm)
    if m_prep:
        candidate = m_prep.group(1).strip()
        if candidate not in _STOPWORDS:
            matches = difflib.get_close_matches(candidate, _PRIORITY_FUZZY_KEYS, n=1, cutoff=0.80)
            if matches:
                return DISTRICT_ALIASES[matches[0]]
    return None
