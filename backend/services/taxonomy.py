import re
from typing import Any, Optional
from services.ubigeo_service import strip_accents

VALID_CATEGORIES: tuple[str, ...] = (
    "gasfiteria",
    "electricidad",
    "cerrajeria",
    "refrigeracion",
    "limpieza",
    "carpinteria",
    "pintura",
    "albanileria",
    "fumigacion",
    "mudanzas",
    "jardineria",
    "ventilacion",
)

CATEGORY_LABELS: dict[str, str] = {
    "gasfiteria": "Gasfitería",
    "electricidad": "Electricidad",
    "cerrajeria": "Cerrajería",
    "refrigeracion": "Refrigeración",
    "limpieza": "Limpieza",
    "carpinteria": "Carpintería",
    "pintura": "Pintura",
    "albanileria": "Albañilería",
    "fumigacion": "Fumigación",
    "mudanzas": "Mudanzas",
    "jardineria": "Jardinería",
    "ventilacion": "Ventilación",
}

CATEGORY_SYNONYMS: dict[str, str] = {
    "gasfiteria": "gasfiteria",
    "gasfitero": "gasfiteria",
    "plomeria": "gasfiteria",
    "fontaneria": "gasfiteria",
    "electricidad": "electricidad",
    "electricista": "electricidad",
    "iluminacion": "electricidad",
    "cerrajeria": "cerrajeria",
    "cerrajero": "cerrajeria",
    "refrigeracion": "refrigeracion",
    "electrodomesticos": "refrigeracion",
    "linea blanca": "refrigeracion",
    "climatizacion": "refrigeracion",
    "limpieza": "limpieza",
    "desinfeccion": "limpieza",
    "carpinteria": "carpinteria",
    "ebanisteria": "carpinteria",
    "pintura": "pintura",
    "vidrieria": "pintura",
    "albanileria": "albanileria",
    "construccion": "albanileria",
    "drywall": "albanileria",
    "fumigacion": "fumigacion",
    "control de plagas": "fumigacion",
    "mudanzas": "mudanzas",
    "mudanza": "mudanzas",
    "fletes": "mudanzas",
    "jardineria": "jardineria",
    "paisajismo": "jardineria",
    "ventilacion": "ventilacion",
    "extractores": "ventilacion",
}

# Reglas ordenadas por riesgo y especificidad (fuente única de verdad)
CATEGORY_RULES: list[tuple[str, str, re.Pattern[str]]] = [
    ("electricidad", "alta", re.compile(r"\b(luz|electri\w*|foco\w*|bombill\w*|lampar\w*|luminari\w*|fluorescent\w*|reflector\w*|interruptor\w*|switch\w*|breaker\w*|diferencial\w*|soquet\w*|socket\w*|iluminaci\w*|enchufe\w*|tomacorriente\w*|corto\w*|cortocircuit\w*|termomagnet\w*|cuchilla\w*|chispa\w*|tablero\w*|cable\w*|apagon\w*|quemado|voltaje|corriente|led)\b")),
    ("gasfiteria", "alta", re.compile(r"\b(gasfit\w*|plom\w*|fuga\w*|agua|tuberia\w*|tubo\w*|cano\w*|caño\w*|lavadero\w*|inodoro\w*|water|taza|desague\w*|desagüe\w*|gotera\w*|terma\w*|inund\w*|grifer\w*|ducha\w*|cisterna\w*|atoro\w*|atorad\w*|desator\w*|filtraci\w*|sifon\w*|valvula\w*|llave\s+de\s+paso|tanque\s+(?:de\s+agua|elevado)|bomba\s+de\s+agua)\b")),
    ("cerrajeria", "alta", re.compile(r"\b(cerraj\w*|llave\w*|chapa\w*|cerradura\w*|candado\w*|traba\w*|picaporte\w*|pestillo\w*|bombin\w*)\b")),
    ("ventilacion", "media", re.compile(r"\b(ventil\w*|extractor\w*|campana\w*|ducto\w*|rejilla\w*)\b")),
    ("refrigeracion", "media", re.compile(r"\b(refrig\w*|frigider\w*|lavadora\w*|secadora\w*|congel\w*|aire\s+acondicionado|nevera\w*|friobar\w*|heladera\w*|freezer\w*|termostato\w*|compresor\w*)\b")),
    ("fumigacion", "media", re.compile(r"\b(fumig\w*|plaga\w*|cucaracha\w*|rata\w*|raton\w*|roedor\w*|termita\w*|insecto\w*|hormiga\w*|zancud\w*|mosquit\w*|polilla\w*|pulga\w*|garrapata\w*|desratiz\w*)\b")),
    ("jardineria", "baja", re.compile(r"\b(jardin\w*|poda\w*|grass|cesped|arbol\w*|planta\w*|riego|maleza\w*|maceta\w*|paisaj\w*|cerco\s+vivo)\b")),
    ("carpinteria", "media", re.compile(r"\b(carpin\w*|mueble\w*|melamina|madera|bisagra\w*|ropero\w*|repostero\w*|closet\w*|estante\w*|cajon\w*|escritorio\w*|puerta\w*)\b")),
    ("albanileria", "media", re.compile(r"\b(albanil\w*|mayolica\w*|porcelanato\w*|loseta\w*|ceramico\w*|resan\w*|drywall|tabiqu\w*|tarrajeo\w*|fisura\w*|grieta\w*|salitre|humedad\w*|cemento|piso\w*)\b")),
    ("pintura", "baja", re.compile(r"\b(pint\w*|pared\w*|fachada\w*|empaste|techo\w*|barniz\w*|latex|vidrio\w*|ventana\w*)\b")),
    ("mudanzas", "baja", re.compile(r"\b(mudan\w*|flete\w*|traslad\w*|camion\w*|acarreo\w*|embalaje\w*)\b")),
    ("limpieza", "baja", re.compile(r"\b(limp\w*|desinfec\w*|aseo|colchon\w*|tapic\w*|alfombra\w*|sillon\w*|sofa\w*|muebles\s+sucios)\b")),
]

# Detección de emergencias críticas con riesgo de vida (corta el flujo estándar con 116/105)
EMERGENCY_PATTERNS: list[tuple[str, re.Pattern[str], dict[str, Any]]] = [
    (
        "fuga_gas",
        re.compile(r"\b(huele\s+a\s+gas|olor\s+a\s+gas|fuga\s+de\s+gas|escap\w*\s+de\s+gas|balon\s+de\s+gas\s+abierto)\b", re.I),
        {
            "categoria": "gasfiteria",
            "mensaje": (
                "ALERTA DE SEGURIDAD: Si sientes olor a gas, NO enciendas interruptores, fósforos ni celulares. "
                "Abre puertas y ventanas, cierra la válvula del balón/ducto, evacúa el ambiente y llama a los Bomberos (116)."
            ),
            "pasos": [
                {"paso": 1, "titulo": "No generar chispas ni encender luces", "descripcion": "No presiones interruptores ni enciendas llamas; abre puertas y ventanas para ventilar de inmediato."},
                {"paso": 2, "titulo": "Cerrar válvula y evacuar", "descripcion": "Si es seguro, cierra la llave general o válvula del balón de gas y sal del inmueble con tu familia."},
                {"paso": 3, "titulo": "Llamar a emergencias (116) y técnico", "descripcion": "Comunícate con los Bomberos al 116 si el olor persiste; solo luego coordina revisión con un gasfitero certificado."},
            ],
        },
    ),
    (
        "incendio_electrico",
        re.compile(r"\b(incendio|se\s+esta\s+quemando\s+el\s+tablero|humo\s+y\s+chispas|electrocut\w*)\b", re.I),
        {
            "categoria": "electricidad",
            "mensaje": (
                "EMERGENCIA ELÉCTRICA: Aléjate del tablero o cables con humo/chispas, no uses agua para apagar fuego eléctrico "
                "y llama de inmediato a los Bomberos (116) o SAMU (106) si hay heridos."
            ),
            "pasos": [
                {"paso": 1, "titulo": "Evacuar y NO usar agua", "descripcion": "Mantén distancia de cables o tableros con fuego/humo; jamás arrojes agua sobre fuego eléctrico."},
                {"paso": 2, "titulo": "Corte general solo si es seguro", "descripcion": "Si la llave general está aislada y sin riesgo de contacto, bájala con calzado seco; si no, evacúa."},
                {"paso": 3, "titulo": "Llamar a Bomberos (116) / SAMU (106)", "descripcion": "Contacta primero a emergencias (116) y luego a un electricista certificado para recableado seguro."},
            ],
        },
    ),
]


def normalize_category(raw_cat: Optional[str]) -> Optional[str]:
    if not raw_cat:
        return None
    cleaned = strip_accents(str(raw_cat).strip().lower())
    if cleaned in ("null", "none", "otro", "otra", "general", "ninguna", "n/a", "na", ""):
        return None
    if cleaned in VALID_CATEGORIES:
        return cleaned
    if cleaned in CATEGORY_SYNONYMS:
        return CATEGORY_SYNONYMS[cleaned]
    for valid in VALID_CATEGORIES:
        if valid in cleaned:
            return valid
    return None


def get_category_fallback_steps(cat: Optional[str]) -> list[dict[str, Any]]:
    cat_lower = strip_accents((cat or "").lower())
    if "electr" in cat_lower or "luz" in cat_lower or "foco" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Corte preventivo",
                "descripcion": "Bajar la llave termomagnética del sector afectado para evitar riesgos de sobrecarga o cortocircuito.",
            },
            {
                "paso": 2,
                "titulo": "Aislamiento e inspección visual",
                "descripcion": "Desconectar equipos electrónicos sensibles sin tocar conductores expuestos ni manipular enchufes húmedos.",
            },
            {
                "paso": 3,
                "titulo": "Solución técnica certificada",
                "descripcion": "Un electricista calificado medirá voltaje, corregirá falsos contactos y reemplazará cableado dañado.",
            },
        ]
    if "gasfit" in cat_lower or "plom" in cat_lower or "agua" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Cierre de suministro",
                "descripcion": "Cerrar de inmediato la llave de paso principal de agua para detener la fuga y evitar filtraciones.",
            },
            {
                "paso": 2,
                "titulo": "Detección del origen",
                "descripcion": "Secar la zona circundante con un paño para ubicar si el goteo proviene de un empaque, rosca o rotura de tubo.",
            },
            {
                "paso": 3,
                "titulo": "Sustitución y sellado hermético",
                "descripcion": "El gasfitero colocará teflón de alta densidad, empaques nuevos o soldadura termofusión con garantía.",
            },
        ]
    if "cerraj" in cat_lower or "llav" in cat_lower or "chapa" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "No forzar el cilindro",
                "descripcion": "Evitar girar llaves dobladas o usar pinzas improvisadas que puedan quebrar la llave dentro de la cerradura.",
            },
            {
                "paso": 2,
                "titulo": "Comprobación de holgura",
                "descripcion": "Empujar suavemente la puerta hacia el marco para confirmar si el cerrojo o pestillo está presionado por desnivel.",
            },
            {
                "paso": 3,
                "titulo": "Apertura técnica especializada",
                "descripcion": "El cerrajero realizará ganzuado no invasivo, calibración de bisagras o cambio de bombín de seguridad.",
            },
        ]
    if "refrig" in cat_lower or "lavad" in cat_lower or "clima" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Desconexión segura",
                "descripcion": "Desconectar el electrodoméstico de la toma de corriente si detectas chispas, olor a quemado o calentamiento anómalo.",
            },
            {
                "paso": 2,
                "titulo": "Revisión de filtros y desagüe",
                "descripcion": "Verificar que las mangueras de agua no estén dobladas y que el filtro de pelusas o drenaje no esté atascado.",
            },
            {
                "paso": 3,
                "titulo": "Diagnóstico de tarjeta y motor",
                "descripcion": "El técnico especializado probará sensores, capacitores o carga de gas para una reparación duradera.",
            },
        ]
    if "limp" in cat_lower or "desinfec" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Despeje de ambientes",
                "descripcion": "Retirar pertenencias personales y objetos delicados de las superficies a tratar para optimizar el servicio.",
            },
            {
                "paso": 2,
                "titulo": "Ventilación y delimitación",
                "descripcion": "Abrir ventanas e indicar al personal las áreas con mayor acumulación de grasa, sarro o polvo.",
            },
            {
                "paso": 3,
                "titulo": "Aplicación profesional",
                "descripcion": "El equipo aplicará productos de grado industrial biodegradables con maquinaria de vapor o inyección-succión.",
            },
        ]
    if "carpin" in cat_lower or "melam" in cat_lower or "mader" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Asegurar piezas sueltas",
                "descripcion": "Retirar objetos pesados del mueble o puerta afectada para evitar caídas o desprendimientos de bisagras.",
            },
            {
                "paso": 2,
                "titulo": "Medición y revisión de daños",
                "descripcion": "Verificar si el deterioro está en rieles, bisagras, humedad de la madera o cantos de melamina.",
            },
            {
                "paso": 3,
                "titulo": "Ajuste y carpintería profesional",
                "descripcion": "El maestro carpintero nivelará herrajes, reforzará uniones y aplicará acabados o reemplazos a medida.",
            },
        ]
    if "pint" in cat_lower or "empast" in cat_lower or "fachad" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Protección de pisos y muebles",
                "descripcion": "Cubrir muebles y zócalos con plástico o cartón y despejar las paredes que se van a intervenir.",
            },
            {
                "paso": 2,
                "titulo": "Detección de humedad o salitre",
                "descripcion": "Revisar si hay pintura descascarada o manchas de humedad que requieran lijado y sellador previo.",
            },
            {
                "paso": 3,
                "titulo": "Empaste y acabado profesional",
                "descripcion": "El pintor aplicará base imprimante, empaste fino y manos uniformes de pintura lavable o látex.",
            },
        ]
    if "albanil" in cat_lower or "mayol" in cat_lower or "resan" in cat_lower or "drywall" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Aislamiento de la zona",
                "descripcion": "Restringir el paso si hay piezas flojas, desprendimiento de tarrajeo o riesgo de caída de escombros.",
            },
            {
                "paso": 2,
                "titulo": "Inspección de grietas y nivel",
                "descripcion": "Observar si la fisura es superficial en el tarrajeo o si presenta filtración de humedad activa.",
            },
            {
                "paso": 3,
                "titulo": "Resane y obra civil garantizada",
                "descripcion": "El maestro de obra preparará la mezcla, nivelará mayólicas o tabiquería y dejará el acabado listo.",
            },
        ]
    if "fumig" in cat_lower or "plag" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Resguardo de alimentos y mascotas",
                "descripcion": "Guardar alimentos, utensilios de cocina y retirar mascotas o peceras de los ambientes a tratar.",
            },
            {
                "paso": 2,
                "titulo": "Identificación de focos",
                "descripcion": "Ubicar grietas, desagües, alacenas o jardines donde se haya observado mayor actividad de la plaga.",
            },
            {
                "paso": 3,
                "titulo": "Desinsectación y control seguro",
                "descripcion": "El técnico certificado aplicará geles o nebulización autorizada con tiempos claros de ventilación.",
            },
        ]
    if "mudan" in cat_lower or "flete" in cat_lower or "traslad" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Embalaje y etiquetado",
                "descripcion": "Asegurar cajas frágiles con cinta resistente y desconectar electrodomésticos con al menos 4 horas de anticipación.",
            },
            {
                "paso": 2,
                "titulo": "Verificación de accesos",
                "descripcion": "Medir puertas, pasillos o ascensores y coordinar horarios de carga y descarga en ambos inmuebles.",
            },
            {
                "paso": 3,
                "titulo": "Traslado protegido",
                "descripcion": "El equipo de mudanzas utilizará mantas protectoras, fajas y estiba segura hasta la ubicación final.",
            },
        ]
    if "jardin" in cat_lower or "poda" in cat_lower or "grass" in cat_lower or "arbol" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Despeje del área verde",
                "descripcion": "Retirar mangueras, juguetes o macetas frágiles y mantener a personas alejadas si hay ramas altas.",
            },
            {
                "paso": 2,
                "titulo": "Evaluación de riego y ramas",
                "descripcion": "Revisar si hay ramas cerca de cables eléctricos o zonas de césped con plagas o encharcamiento.",
            },
            {
                "paso": 3,
                "titulo": "Poda y mantenimiento paisajista",
                "descripcion": "El jardinero realizará corte técnico, perfilado, abonado y retiro ordenado de maleza.",
            },
        ]
    if "ventil" in cat_lower or "extrac" in cat_lower or "ducto" in cat_lower:
        return [
            {
                "paso": 1,
                "titulo": "Corte eléctrico preventivo",
                "descripcion": "Desconectar la alimentación del extractor o campana si presenta vibración fuerte, ruido metálico u olor a quemado.",
            },
            {
                "paso": 2,
                "titulo": "Revisión de rejillas y ductos",
                "descripcion": "Observar si los filtros tienen acumulación de grasa o si la salida de aire hacia el exterior está obstruida.",
            },
            {
                "paso": 3,
                "titulo": "Instalación o mantenimiento de ductos",
                "descripcion": "El especialista calibrará el caudal, sellará el ducto y garantizará una ventilación eficiente y segura.",
            },
        ]
    return [
        {
            "paso": 1,
            "titulo": "Protección y seguridad inicial",
            "descripcion": "Despejar el área de trabajo y evitar el uso del equipo o instalación dañada hasta su revisión.",
        },
        {
            "paso": 2,
            "titulo": "Evaluación del estado actual",
            "descripcion": "Tomar nota de síntomas específicos (ruidos, fisuras, manchas) para explicárselos al especialista.",
        },
        {
            "paso": 3,
            "titulo": "Intervención técnica garantizada",
            "descripcion": "El técnico acordará el presupuesto transparente, materiales certificados y ejecutará la labor con garantía.",
        },
    ]


def get_public_taxonomy() -> list[dict[str, Any]]:
    return [
        {
            "id": cat_id,
            "label": CATEGORY_LABELS[cat_id],
            "pasos_fallback": get_category_fallback_steps(cat_id),
        }
        for cat_id in VALID_CATEGORIES
    ]
