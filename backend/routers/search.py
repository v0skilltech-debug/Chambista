import re
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from database import get_db, strip_accents
import models
import schemas
from services.ubigeo_service import DISTRICT_TO_CITY
from services.taxonomy import normalize_category

router = APIRouter()

_ACCENT_SRC = "áéíóúàèìòùäëïöüâêîôûñç"
_ACCENT_DST = "aeiouaeiouaeiouaeiounc"

DISTRICT_ALIAS_TO_SEARCH: dict[str, str] = {
    "jlbyr": "bustamante",
    "j l b y r": "bustamante",
    "jose luis bustamante": "bustamante",
    "jose luis bustamante y rivero": "bustamante",
    "santiago de surco": "surco",
    "alto selva alegre": "selva alegre",
    "asa": "selva alegre",
    "magdalena del mar": "magdalena",
}


def _escape_like(value: str) -> str:
    """Escapa caracteres comodín de SQL LIKE (%, _, \\)."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _normalized_text(col, is_sqlite: bool):
    """Normaliza texto en SQL para búsqueda insensible a acentos y mayúsculas."""
    if is_sqlite:
        return func.strip_accents(col)
    return func.translate(func.lower(func.coalesce(col, "")), _ACCENT_SRC, _ACCENT_DST)


def _apply_tags_filter(base_query, tags: list[str], is_sqlite: bool, allow_empty_fallback: bool = True):
    tag_filters = []
    for raw_tag in tags[:10]:
        cleaned = re.sub(r"[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s-]", "", (raw_tag or "").strip())[:40]
        tag_clean = strip_accents(cleaned)
        if len(tag_clean) < 2:
            continue
        escaped = _escape_like(tag_clean)
        pattern = f"%{escaped}%"
        tag_filters.append(_normalized_text(models.PerfilPrestador.oficio_principal, is_sqlite).like(pattern, escape="\\"))
        tag_filters.append(_normalized_text(models.PerfilPrestador.descripcion, is_sqlite).like(pattern, escape="\\"))
        tag_filters.append(_normalized_text(models.PerfilPrestador.servicios, is_sqlite).like(pattern, escape="\\"))
    if not tag_filters:
        if tags and not allow_empty_fallback:
            return []
        return base_query.all()
    results = base_query.filter(or_(*tag_filters)).all()
    return results if results else base_query.all()


@router.post("", include_in_schema=False)
@router.post("/")
def search_providers(req: schemas.SearchRequest, db: Session = Depends(get_db)):
    """
    Endpoint optimizado para buscar proveedores de servicio en el marketplace.
    Soporta filtrado por oficio, distrito (con cascada a ciudad), precio máximo, rating mínimo y tags seguros.
    """
    is_sqlite = (db.bind.dialect.name == "sqlite") if db.bind is not None else True

    avg_rating_sub = db.query(
        models.Review.provider_id,
        func.avg(models.Review.rating).label("avg_rating"),
        func.count(models.Review.id).label("total_reviews"),
    ).group_by(models.Review.provider_id).subquery()

    base_query = db.query(
        models.Usuario,
        models.PerfilPrestador,
        avg_rating_sub.c.avg_rating,
        avg_rating_sub.c.total_reviews,
    ).join(
        models.PerfilPrestador,
        models.Usuario.id == models.PerfilPrestador.usuario_id,
    ).outerjoin(
        avg_rating_sub,
        models.Usuario.id == avg_rating_sub.c.provider_id,
    ).filter(
        models.Usuario.rol.in_(["trabajador", "independiente", "empresa", "proveedor"])
    )

    if req.oficio:
        canonical_cat = normalize_category(req.oficio)
        oficio_clean = canonical_cat or strip_accents(req.oficio)[:60]
        if oficio_clean:
            base_query = base_query.filter(
                _normalized_text(models.PerfilPrestador.oficio_principal, is_sqlite).like(
                    f"%{_escape_like(oficio_clean)}%", escape="\\"
                )
            )

    if req.rating_minimo:
        base_query = base_query.filter(avg_rating_sub.c.avg_rating >= req.rating_minimo)

    tags_list = req.tags or []
    results = []
    exact_dist_match = False
    search_dist = ""

    if req.distrito:
        raw_dist = strip_accents(req.distrito)
        dist_key = re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", raw_dist)).strip()[:60]
        search_dist = DISTRICT_ALIAS_TO_SEARCH.get(dist_key, dist_key)

        if search_dist:
            dist_query = base_query.filter(
                _normalized_text(models.PerfilPrestador.zonas_atencion, is_sqlite).like(
                    f"%{_escape_like(search_dist)}%", escape="\\"
                )
            )
            results = _apply_tags_filter(dist_query, tags_list, is_sqlite)
            if results:
                exact_dist_match = True

        # Cascada a nivel de ciudad/provincia si no hubo técnicos exactamente en ese distrito
        if not results and dist_key:
            city = DISTRICT_TO_CITY.get(dist_key) or DISTRICT_TO_CITY.get(search_dist)
            if city:
                city_query = base_query.filter(
                    _normalized_text(models.PerfilPrestador.zonas_atencion, is_sqlite).like(
                        f"%{_escape_like(city)}%", escape="\\"
                    )
                )
                results = _apply_tags_filter(city_query, tags_list, is_sqlite)
    else:
        has_other_filter = bool(req.oficio or req.distrito or req.precio_maximo or req.rating_minimo)
        results = _apply_tags_filter(base_query, tags_list, is_sqlite, allow_empty_fallback=has_other_filter)

    norm_tags = [strip_accents(t).strip() for t in tags_list if len(strip_accents(t).strip()) >= 2]
    is_urgent = (req.urgencia or "").strip().lower() == "alta"

    scored_results: list[tuple[float, dict]] = []
    for user, perfil, avg_rating, total_reviews in results:
        rating_val = round(avg_rating, 1) if avg_rating is not None else 0.0
        reviews_count = total_reviews if total_reviews is not None else 0

        precio_val = 50.0
        if perfil.precio_referencial:
            try:
                clean_price = "".join(c for c in perfil.precio_referencial if c.isdigit() or c == ".")
                if clean_price:
                    precio_val = float(clean_price)
            except ValueError:
                pass

        if req.precio_maximo and precio_val > req.precio_maximo:
            continue

        # Ranking ponderado: cercanía + tags + rating + volumen de reseñas + emergencias
        score = 0.0
        zonas_norm = strip_accents(perfil.zonas_atencion or "")
        if search_dist and search_dist in zonas_norm:
            score += 35.0
        elif req.distrito or exact_dist_match:
            score += 15.0

        perfil_blob = strip_accents(f"{perfil.oficio_principal or ''} {perfil.servicios or ''} {perfil.descripcion or ''}")
        if norm_tags and any(t in perfil_blob for t in norm_tags):
            score += 20.0

        score += min(rating_val, 5.0) * 6.0
        score += min(reviews_count, 20) * 0.5
        if perfil.atiende_emergencias:
            score += 10.0 if is_urgent else 3.0

        scored_results.append((
            score,
            {
                "id": user.id,
                "nombre": f"{user.nombre} {user.apellidos or ''}".strip(),
                "telefono": user.telefono,
                "oficios": perfil.oficio_principal or "Servicios Generales",
                "zonas_atencion": perfil.zonas_atencion or "Lima",
                "rating": rating_val,
                "reviews": reviews_count,
                "precio_desde": precio_val,
                "avatar": perfil.foto_perfil or "/placeholder.svg",
                "urgencia_atendida": "Sí" if perfil.atiende_emergencias else "No",
            },
        ))

    scored_results.sort(key=lambda item: item[0], reverse=True)
    return [item[1] for item in scored_results]
