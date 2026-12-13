"use client"

import React, { useState } from "react"
import {
  Star,
  MapPin,
  MessageCircle,
  Phone,
  ArrowUpRight,
  Globe,
  Navigation,
} from "lucide-react"
import type { EmpresaData } from "@/lib/empresas-data"
import { getInitials, isRealAssetUrl } from "@/lib/provider-ui"

function getCategoryPalette(categoryId?: string): {
  tile: string
  pill: string
} {
  switch (categoryId) {
    case "gasfiteria":
      return {
        tile: "bg-sky-600 text-white",
        pill: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
      }
    case "electricidad":
      return {
        tile: "bg-amber-600 text-white",
        pill: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
      }
    case "cerrajeria":
      return {
        tile: "bg-orange-600 text-white",
        pill: "bg-orange-500/12 text-orange-700 dark:text-orange-300",
      }
    case "limpieza":
      return {
        tile: "bg-emerald-700 text-white",
        pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
      }
    case "carpinteria":
      return {
        tile: "bg-violet-700 text-white",
        pill: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
      }
    case "pintura":
      return {
        tile: "bg-rose-600 text-white",
        pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
      }
    case "refrigeracion":
      return {
        tile: "bg-teal-700 text-white",
        pill: "bg-teal-500/12 text-teal-700 dark:text-teal-300",
      }
    default:
      return {
        tile: "bg-[#1c2541] text-white",
        pill: "bg-secondary text-secondary-foreground",
      }
  }
}

export const EmpresaCard = React.memo(function EmpresaCard({
  empresa,
  onSelect,
  compact = false,
}: {
  empresa: EmpresaData
  onSelect: (empresa: EmpresaData) => void
  compact?: boolean
}) {
  const [logoError, setLogoError] = useState(false)
  const palette = getCategoryPalette(empresa.categoryId)
  const ratingNum = typeof empresa.rating === "number" ? empresa.rating : 4.8
  const ratingVal = ratingNum.toFixed(1)
  const reviewsCount = empresa.reviewsCount || empresa.reviews || 12
  const showLogo = isRealAssetUrl(empresa.logo) && !logoError
  const hasOwnWebsite = Boolean(empresa.link && !empresa.link.includes("google.com/maps"))
  const initials = getInitials(empresa.nombre)

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation()
    const text = encodeURIComponent(
      `Hola ${empresa.nombre}, vi su ficha en Chambista y deseo consultar por su servicio de ${empresa.servicio}.`
    )
    window.open(`https://wa.me/${empresa.telefonoClean}?text=${text}`, "_blank", "noopener,noreferrer")
  }

  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation()
    window.location.href = `tel:${empresa.telefonoClean}`
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(empresa)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect(empresa)
        }
      }}
      className={`group flex h-full w-full min-w-0 overflow-hidden flex-col justify-between rounded-2xl border border-border bg-card shadow-xs transition-all duration-150 hover:border-foreground/30 hover:shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        compact ? "p-4" : "p-4 sm:p-5"
      }`}
    >
      {/* Top business header */}
      <div className="min-w-0 space-y-3">
        <div className="flex items-start justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`flex size-12 shrink-0 items-center justify-center rounded-xl font-sans text-sm font-extrabold tracking-tight overflow-hidden ${
                showLogo ? "bg-white border border-border" : palette.tile
              }`}
            >
              {showLogo ? (
                <img
                  src={empresa.logo!}
                  alt={empresa.nombre}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              {empresa.categoryName && (
                <span className={`inline-block max-w-full truncate rounded-md px-2 py-0.5 text-[10px] font-bold ${palette.pill}`}>
                  {empresa.categoryName}
                </span>
              )}
              <h3 className="mt-1 break-words font-sans text-[15px] font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                {empresa.nombre}
              </h3>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="inline-flex items-center gap-1 text-xs font-extrabold text-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>{ratingVal}</span>
            </div>
            <p className="text-[10px] text-muted-foreground tabular-nums">
              {reviewsCount} res.
            </p>
          </div>
        </div>

        <p className="break-words text-xs font-medium text-foreground/85 line-clamp-2 leading-relaxed">
          {empresa.servicio}
        </p>

        <div className="flex items-start justify-between gap-2 rounded-lg bg-muted/65 px-2.5 py-2 text-[11px] text-muted-foreground min-w-0">
          <span className="flex min-w-0 flex-1 items-start gap-1.5">
            <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words line-clamp-2 font-medium text-foreground/85">
              {empresa.ubicacion || "Arequipa, Perú"}
            </span>
          </span>

          {empresa.link && (
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground/75">
              {hasOwnWebsite ? (
                <>
                  <Globe className="size-3 text-brand-cyan" aria-hidden="true" />
                  <span>Web</span>
                </>
              ) : (
                <>
                  <Navigation className="size-3 text-primary" aria-hidden="true" />
                  <span>Mapa</span>
                </>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className={`border-t border-border/70 flex flex-col gap-2 ${compact ? "mt-3.5 pt-3" : "mt-4 pt-3.5"}`}>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleWhatsApp}
            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#15803d] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#166534] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d]"
          >
            <MessageCircle className="size-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleCall}
            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground transition hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Phone className="size-3.5 text-primary" aria-hidden="true" />
            <span>Llamar</span>
          </button>
        </div>

        {!compact && (
          <div className="flex items-center justify-between pt-0.5 text-[11px]">
            <span className="text-muted-foreground font-medium">
              Contacto directo sin registro
            </span>
            <span className="inline-flex items-center gap-0.5 font-bold text-foreground group-hover:text-primary">
              Ficha <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>
    </article>
  )
})
