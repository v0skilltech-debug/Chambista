"use client"

import { useState, useMemo } from "react"
import {
  Building2,
  Search,
  ArrowUpRight,
  Star,
  SlidersHorizontal,
  Globe,
  X,
} from "lucide-react"
import { EMPRESAS_LIST, type EmpresaData } from "@/lib/empresas-data"
import { categories } from "@/lib/chambista-data"
import { EmpresaCard } from "./empresa-card"

type SortMode = "rating" | "reviews" | "name"

const SEARCH_SYNONYMS: Record<string, string[]> = {
  plomero: ["gasfiter", "plomer", "agua"],
  plomeria: ["gasfiter", "plomer", "agua"],
  fontanero: ["gasfiter"],
  chapa: ["cerraj"],
  llave: ["cerraj"],
  electricista: ["electric"],
  luz: ["electric"],
  pintor: ["pint"],
  carpintero: ["carpint"],
  albanil: ["albanil", "construc", "drywall"],
  nevera: ["refrig", "electrodom"],
  refri: ["refrig"],
  lavadora: ["electrodom", "refrig"],
  camion: ["mudan"],
  flete: ["mudan"],
  plaga: ["fumig"],
}

export function EmpresasView({
  onSelectEmpresa,
  onGoToServicios,
}: {
  onSelectEmpresa: (empresa: EmpresaData) => void
  onGoToServicios?: () => void
}) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [onlyTopRated, setOnlyTopRated] = useState(false)
  const [onlyWebsite, setOnlyWebsite] = useState(false)
  const [sortBy, setSortBy] = useState<SortMode>("rating")

  const filteredEmpresas = useMemo(() => {
    const query = searchTerm
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
    const expandedTerms = query
      ? [
          query,
          ...Object.entries(SEARCH_SYNONYMS)
            .filter(([k]) => query.includes(k))
            .flatMap(([, vals]) => vals),
        ]
      : []
    const list = EMPRESAS_LIST.filter((empresa) => {
      const matchesCategory = selectedCategory === "all" || empresa.categoryId === selectedCategory
      const matchesRating = !onlyTopRated || (typeof empresa.rating === "number" && empresa.rating >= 4.5)
      const hasWeb = Boolean(empresa.link && !empresa.link.includes("google.com/maps"))
      const matchesWebsite = !onlyWebsite || hasWeb
      const haystack = `${empresa.nombre} ${empresa.servicio} ${empresa.ubicacion} ${empresa.categoryName || ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
      const matchesSearch =
        expandedTerms.length === 0 || expandedTerms.some((term) => haystack.includes(term))

      return matchesCategory && matchesRating && matchesWebsite && matchesSearch
    })

    return [...list].sort((a, b) => {
      if (sortBy === "reviews") {
        return (b.reviewsCount || 0) - (a.reviewsCount || 0)
      }
      if (sortBy === "name") {
        return a.nombre.localeCompare(b.nombre, "es")
      }
      const diffRating = (b.rating || 0) - (a.rating || 0)
      if (diffRating !== 0) return diffRating
      return (b.reviewsCount || 0) - (a.reviewsCount || 0)
    })
  }, [searchTerm, selectedCategory, onlyTopRated, onlyWebsite, sortBy])

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 py-5 sm:py-7 px-3.5 sm:px-4 lg:px-8 pb-12">
      {/* Editorial Directory Header */}
      <section className="flex w-full min-w-0 flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-primary">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Directorio comercial · Arequipa</span>
            </span>
            <span className="text-muted-foreground font-normal" aria-hidden="true">·</span>
            <span className="text-muted-foreground font-semibold">
              {EMPRESAS_LIST.length} registradas
            </span>
          </div>
          <h1 className="break-words font-sans text-xl sm:text-3xl font-extrabold tracking-[-0.025em] text-foreground leading-tight">
            Empresas y contratistas locales
          </h1>
          <p className="break-words text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Compara calificaciones públicas, cobertura y comunícate directamente por WhatsApp, teléfono o sitio web.
          </p>
        </div>

        {onGoToServicios && (
          <button
            type="button"
            onClick={onGoToServicios}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs sm:text-sm font-bold text-background transition hover:opacity-90 active:scale-95 shrink-0 self-start sm:self-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>Publicar mi empresa</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </section>

      {/* Search, Sort & Filter Toolbar (strictly wrapped inside viewport — zero horizontal drag) */}
      <div className="w-full min-w-0 rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center min-w-0">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="text"
              placeholder="Buscar empresa, servicio o distrito..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar empresa por nombre, servicio o distrito"
              className="w-full min-w-0 min-h-[42px] rounded-xl border border-border bg-background/70 py-2 pl-10 pr-9 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-foreground/40 focus:bg-card focus:outline-none transition"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              aria-pressed={onlyTopRated}
              onClick={() => setOnlyTopRated((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                onlyTopRated
                  ? "border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                  : "border-border bg-background/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <Star className={`size-3.5 ${onlyTopRated ? "fill-amber-400 text-amber-400" : "text-amber-500"}`} aria-hidden="true" />
              <span>4.5+</span>
            </button>

            <button
              type="button"
              aria-pressed={onlyWebsite}
              onClick={() => setOnlyWebsite((v) => !v)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                onlyWebsite
                  ? "border-brand-cyan/50 bg-brand-cyan/12 text-brand-cyan"
                  : "border-border bg-background/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              <Globe className="size-3.5" aria-hidden="true" />
              <span>Con web</span>
            </button>

            <div className="relative flex min-w-0 items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Ordenar empresas"
                className="h-10 max-w-full rounded-xl border border-border bg-background/70 pl-8 pr-3 py-0 text-xs font-bold leading-none text-foreground focus:border-foreground/40 focus:outline-none"
              >
                <option value="rating">Mejor calificadas</option>
                <option value="reviews">Más reseñas</option>
                <option value="name">Nombre A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Wrapped category chips — stays completely still, adapts to screen width */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              selectedCategory === "all"
                ? "bg-foreground text-background"
                : "bg-secondary text-secondary-foreground hover:bg-muted"
            }`}
          >
            Todas ({EMPRESAS_LIST.length})
          </button>
          {categories.map((cat) => {
            const count = EMPRESAS_LIST.filter((e) => e.categoryId === cat.id).length
            if (count === 0) return null
            const Icon = cat.icon
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "bg-foreground text-background"
                    : "bg-secondary text-secondary-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-3.5 shrink-0" style={active ? undefined : { color: cat.color }} aria-hidden="true" />
                <span>{cat.label} ({count})</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Results count */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span>
          Mostrando <strong className="text-foreground">{filteredEmpresas.length}</strong> de {EMPRESAS_LIST.length} empresas
        </span>
        {(selectedCategory !== "all" || onlyTopRated || onlyWebsite || searchTerm) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all")
              setOnlyTopRated(false)
              setOnlyWebsite(false)
              setSearchTerm("")
            }}
            className="font-bold text-primary hover:underline"
          >
            Restablecer filtros
          </button>
        )}
      </div>

      {/* Results grid */}
      {filteredEmpresas.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card py-16 px-4 text-center">
          <Building2 className="size-10 text-muted-foreground opacity-50" aria-hidden="true" />
          <div>
            <p className="font-bold text-foreground">No se encontraron empresas</p>
            <p className="text-xs text-muted-foreground mt-1">
              Prueba ajustando tu búsqueda o quitando alguno de los filtros activos.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {filteredEmpresas.map((empresa) => (
            <EmpresaCard
              key={empresa.id}
              empresa={empresa}
              onSelect={onSelectEmpresa}
            />
          ))}
        </div>
      )}
    </div>
  )
}
