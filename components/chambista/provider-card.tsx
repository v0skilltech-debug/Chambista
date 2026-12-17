"use client"

import type React from "react"
import { useState } from "react"
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Clock,
  MapPin,
  MessageCircle,
  Send,
  Star,
} from "lucide-react"
import type { Provider } from "@/lib/chambista-data"
import { getInitials, getProviderPhoto, getTradeIcon } from "@/lib/provider-ui"

export function ProviderCard({
  provider,
  onSelect,
  onMessage,
  variant = "compact",
}: {
  provider: Provider
  onSelect?: (provider: Provider) => void
  onMessage?: (provider: Provider) => void
  variant?: "compact" | "detailed"
}) {
  const [imgError, setImgError] = useState(false)
  const tradeLabel = provider.trade || provider.categoryName || "Especialista"
  const TradeIcon = getTradeIcon(tradeLabel)
  const photoSrc = getProviderPhoto(provider.photo, tradeLabel, provider.name)
  const ratingVal = typeof provider.rating === "number" ? provider.rating.toFixed(1) : "4.9"
  const reviewsCount = provider.reviews ?? 0
  const priceVal = provider.priceFrom || 50
  const zoneText = provider.zone || provider.district || "Arequipa"
  const isDetailed = variant === "detailed"

  const phoneClean = (provider.telefonoClean || provider.telefono || provider.phone || "954123890").replace(/\D/g, "")

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation()
    const waPhone = phoneClean.startsWith("51") ? phoneClean : `51${phoneClean}`
    const msg = encodeURIComponent(
      `Hola ${provider.name}, vi tu perfil en Chambista y deseo consultar por tu servicio de ${tradeLabel}.`
    )
    window.open(`https://wa.me/${waPhone}?text=${msg}`, "_blank", "noopener,noreferrer")
  }

  const handleContact = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onMessage) onMessage(provider)
    else onSelect?.(provider)
  }

  if (!isDetailed) {
    return (
      <button
        type="button"
        onClick={() => onSelect?.(provider)}
        className="group flex w-full min-w-0 overflow-hidden flex-col justify-between rounded-2xl border border-border bg-card p-3.5 text-left transition-all duration-150 hover:border-foreground/30 hover:shadow-md active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-sm font-extrabold text-foreground">
            {provider.isEmpresa ? (
              <div className="flex flex-col items-center justify-center gap-0.5 text-primary">
                <Building2 className="size-6" aria-hidden="true" />
                <span className="text-[10px] font-bold tracking-wider uppercase">{getInitials(provider.name)}</span>
              </div>
            ) : !imgError ? (
              <img
                src={photoSrc}
                alt={`Foto de ${provider.name}`}
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
                className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <span>{getInitials(provider.name)}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1 min-w-0">
                <p className="truncate font-sans text-[15px] font-extrabold text-foreground transition-colors group-hover:text-primary">
                  {provider.name}
                </p>
                {provider.verified !== false && (
                  <BadgeCheck className="size-4 shrink-0 text-brand-cyan" aria-label="Verificado" />
                )}
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {ratingVal}
              </span>
            </div>

            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-primary truncate">
              <TradeIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tradeLabel}</span>
            </p>

            {provider.responseTime && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock className="size-3 shrink-0" aria-hidden="true" />
                <span>Responde {provider.responseTime}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
          <span className="flex min-w-0 items-center gap-1 text-muted-foreground truncate">
            <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate font-medium">{zoneText.split(",")[0]}</span>
          </span>
          <span className="shrink-0 font-sans font-extrabold text-foreground tabular-nums">
            Desde S/ {priceVal}
          </span>
        </div>
      </button>
    )
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(provider)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect?.(provider)
        }
      }}
      className="group flex w-full min-w-0 overflow-hidden flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs transition-all duration-150 hover:border-foreground/30 hover:shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-base font-extrabold text-foreground">
          {provider.isEmpresa ? (
            <div className="flex flex-col items-center justify-center gap-0.5 text-primary">
              <Building2 className="size-6" aria-hidden="true" />
              <span className="text-[10px] font-bold tracking-wider uppercase">{getInitials(provider.name)}</span>
            </div>
          ) : !imgError ? (
            <img
              src={photoSrc}
              alt={provider.name}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="tracking-wider">{getInitials(provider.name)}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="truncate font-sans text-base font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary">
                  {provider.name}
                </h4>
                {provider.isEmpresa ? (
                  <Building2 className="size-3.5 shrink-0 text-muted-foreground" aria-label="Empresa" />
                ) : (
                  <BadgeCheck className="size-4 shrink-0 text-brand-cyan" aria-label="Verificado" />
                )}
              </div>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <TradeIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{tradeLabel}</span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {ratingVal}
              </span>
              {reviewsCount > 0 && (
                <p className="text-[10px] text-muted-foreground">{reviewsCount} res.</p>
              )}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1 truncate">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{zoneText}</span>
            </span>
            <span className="shrink-0 font-bold text-foreground tabular-nums">
              Desde S/ {priceVal}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-2 border-t border-border/70 pt-3">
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
            onClick={handleContact}
            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 py-2 text-xs font-bold text-background transition hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Send className="size-3.5" aria-hidden="true" />
            <span>Mensaje</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Respuesta promedio {provider.responseTime || "< 30 min"}</span>
          <span className="inline-flex items-center gap-0.5 font-bold text-foreground group-hover:text-primary">
            Ver ficha <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  )
}
