"use client"

import { useState, useEffect } from "react"
import type { Category, Provider } from "@/lib/chambista-data"
import { EMPRESAS_LIST } from "@/lib/empresas-data"
import { AdSlider } from "./ad-slider"
import { CategoryGrid } from "./category-grid"
import { EmpresaCard } from "./empresa-card"
import { ProviderCard } from "./provider-card"
import { ArrowRight, Search, ShieldCheck, Handshake, MapPin, Compass } from "lucide-react"

type ProviderFromDB = {
  id: number
  nombre: string
  oficio_principal: string | null
  zonas_atencion: string | null
  rating: number
  foto_perfil: string | null
}

const DEFAULT_FEATURED: ProviderFromDB[] = [
  {
    id: 1,
    nombre: "Alonso Medina",
    oficio_principal: "Gasfitería & Plomería",
    zonas_atencion: "Arequipa · Cayma · Yanahuara",
    rating: 4.9,
    foto_perfil: "/providers/alonso-medina.png",
  },
  {
    id: 2,
    nombre: "Camila Vargas",
    oficio_principal: "Electricidad Certificada",
    zonas_atencion: "Cerro Colorado · Yanahuara",
    rating: 4.8,
    foto_perfil: "/providers/camila-vargas.png",
  },
  {
    id: 3,
    nombre: "Bruno Cáceres",
    oficio_principal: "Cerrajería & Seguridad",
    zonas_atencion: "José Luis Bustamante · Centro",
    rating: 5.0,
    foto_perfil: "/providers/bruno-caceres.png",
  },
  {
    id: 4,
    nombre: "Elena Rivera",
    oficio_principal: "Limpieza Profunda & Desinfección",
    zonas_atencion: "Miraflores · Yanahuara · Cayma",
    rating: 4.9,
    foto_perfil: "/providers/elena-rivera.png",
  },
  {
    id: 5,
    nombre: "Jorge Delgado",
    oficio_principal: "Carpintería & Melamina",
    zonas_atencion: "Arequipa · Toda la ciudad",
    rating: 4.7,
    foto_perfil: "/providers/jorge-delgado.png",
  },
  {
    id: 6,
    nombre: "Lucas Condori",
    oficio_principal: "Pintura & Acabados",
    zonas_atencion: "Cayma · Cerro Colorado",
    rating: 4.8,
    foto_perfil: "/providers/lucas-condori.png",
  },
]

const QUICK_SEARCH_TAGS = [
  "Fuga de agua",
  "Tablero eléctrico",
  "Limpieza profunda",
  "Cerradura trabada",
]

let cachedFeaturedProviders: ProviderFromDB[] | null = null

export function HomeScreen({
  onSelectProvider,
  onSelectCategory,
  onGoToEmpresas,
  onGoToBuscar,
  onSearchQuery,
  locationLabel = "Perú",
}: {
  onSelectProvider: (p: Provider) => void
  onSelectCategory: (categoryId: string) => void
  onGoToEmpresas?: () => void
  onGoToBuscar?: () => void
  onSearchQuery?: (query: string) => void
  locationLabel?: string
}) {
  const [featured, setFeatured] = useState<ProviderFromDB[]>(() => cachedFeaturedProviders || DEFAULT_FEATURED)
  const [loadingProviders, setLoadingProviders] = useState(false)
  const [quickQuery, setQuickQuery] = useState("")

  useEffect(() => {
    if (cachedFeaturedProviders) return
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 8000)

    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/providers/`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          cachedFeaturedProviders = data.slice(0, 6)
          setFeatured(cachedFeaturedProviders)
        }
      })
      .catch(() => {
        // Mantiene DEFAULT_FEATURED con fotos oficiales
      })
      .finally(() => {
        window.clearTimeout(timeoutId)
        setLoadingProviders(false)
      })

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [])

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = quickQuery.trim()
    if (trimmed && onSearchQuery) {
      setQuickQuery("")
      onSearchQuery(trimmed)
    } else if (onGoToBuscar) {
      onGoToBuscar()
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 sm:gap-7 py-5 sm:py-7 pb-8">
      {/* Editorial Header + Search */}
      <section aria-label="Buscador principal" className="w-full min-w-0 px-3.5 sm:px-4 lg:px-8">
        <div className="max-w-3xl min-w-0 space-y-3.5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{locationLabel} y todo el Perú</span>
            </p>
            <h1 className="mt-1 break-words font-sans text-xl sm:text-3xl font-extrabold tracking-[-0.025em] text-foreground leading-tight text-balance">
              ¿Qué necesitas resolver en casa hoy?
            </h1>
          </div>

          <form
            onSubmit={handleQuickSearch}
            className="flex w-full min-w-0 items-center gap-2 rounded-2xl border border-border bg-card p-1.5 pl-3.5 shadow-sm transition-shadow focus-within:border-foreground/40 focus-within:shadow-md"
          >
            <Search className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Ej: fuga en el baño, electricista..."
              aria-label="Describe el servicio o problema que necesitas"
              className="min-h-[40px] min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-bold text-primary-foreground transition hover:bg-primary/90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span>Buscar</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </form>

          {/* Clean editorial quick searches */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">
              Frecuentes:
            </span>
            {QUICK_SEARCH_TAGS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSearchQuery?.(prompt)}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground/85 transition hover:border-foreground/30 hover:text-foreground active:scale-95"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Photographic Editorial Slider */}
      <AdSlider onGoToEmpresas={onGoToEmpresas} onGoToBuscar={onGoToBuscar} />

      {/* Horizontal Specialty Directory */}
      <CategoryGrid onSelect={(c: Category) => onSelectCategory(c.id)} />

      {/* Featured Specialists */}
      <section aria-label="Especialistas recomendados" className="w-full min-w-0 px-3.5 sm:px-4 lg:px-8 [content-visibility:auto] [contain-intrinsic-size:auto_320px]">
        <div className="mb-3.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-sans text-lg font-extrabold tracking-tight text-foreground break-words">
              Especialistas mejor valorados
            </h2>
            <p className="text-xs text-muted-foreground">
              Técnicos independientes verificados listos para coordinar
            </p>
          </div>
          {onGoToBuscar && (
            <button
              type="button"
              onClick={onGoToBuscar}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded-md px-1 py-1"
            >
              <span>Asistente</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {loadingProviders ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
            {featured.map((p) => {
              const mappedProvider: Provider = {
                id: p.id.toString(),
                name: p.nombre,
                trade: p.oficio_principal || "Técnico",
                categoryName: p.oficio_principal || "Técnico",
                rating: p.rating,
                reviews: 0,
                zone: p.zonas_atencion || "Arequipa, Perú",
                priceFrom: 50,
                photo: p.foto_perfil || undefined,
                verified: true,
                featured: true,
                responseTime: "< 30 min",
                tagline: `Especialista en ${p.oficio_principal || "servicios del hogar"}`,
              }
              return (
                <ProviderCard
                  key={p.id}
                  provider={mappedProvider}
                  onSelect={onSelectProvider}
                  variant="compact"
                />
              )
            })}
          </div>
        )}
      </section>

      {/* Local Businesses Preview (Static vertical/responsive grid — zero sideways scroll) */}
      <section aria-label="Empresas locales" className="w-full min-w-0 px-3.5 sm:px-4 lg:px-8 [content-visibility:auto] [contain-intrinsic-size:auto_360px]">
        <div className="mb-3.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-sans text-lg font-extrabold tracking-tight text-foreground break-words">
              Empresas locales en Arequipa
            </h2>
            <p className="text-xs text-muted-foreground">
              Contacto directo por WhatsApp, llamada o sitio web
            </p>
          </div>
          {onGoToEmpresas && (
            <button
              type="button"
              onClick={onGoToEmpresas}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded-md px-1 py-1"
            >
              <span>Ver las {EMPRESAS_LIST.length}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 md:gap-4 [&>*]:min-w-0">
          {EMPRESAS_LIST.slice(0, 6).map((empresa) => (
            <EmpresaCard
              key={empresa.id}
              empresa={empresa}
              onSelect={onSelectProvider}
              compact
            />
          ))}
        </div>
      </section>

      {/* Sober Marketplace Trust Strip */}
      <section aria-label="Cómo funciona Chambista" className="w-full min-w-0 px-3.5 sm:px-4 lg:px-8 pt-2">
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-3 sm:divide-x sm:divide-border [&>*]:min-w-0">
          {[
            {
              icon: ShieldCheck,
              title: "Identidad verificada",
              desc: "Perfiles revisados con DNI/RUC y calificaciones de clientes reales.",
            },
            {
              icon: Handshake,
              title: "Trato y pago directo",
              desc: "Sin comisiones ocultas ni cobros por adelantado dentro de la app.",
            },
            {
              icon: Compass,
              title: "Cobertura por distrito",
              desc: "Especialistas y empresas locales en Arequipa y principales ciudades.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3 sm:px-4 first:sm:pl-0 last:sm:pr-0">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Icon className="size-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">{title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground break-words">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
