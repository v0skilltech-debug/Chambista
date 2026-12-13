"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  X,
  Star,
  MapPin,
  Clock,
  BadgeCheck,
  Briefcase,
  Phone,
  MessageCircle,
  Heart,
  Building2,
  ExternalLink,
  Lock,
  AlertCircle,
} from "lucide-react"
import type { Provider } from "@/lib/chambista-data"
import { getInitials, getProviderPhoto, getTradeIcon, isRealAssetUrl } from "@/lib/provider-ui"
import { BookingModal } from "./booking-modal"

export function ProviderDetail({
  provider,
  onClose,
  onMessage,
}: {
  provider: Provider
  onClose: () => void
  onMessage: () => void
}) {
  const router = useRouter()
  const [showBooking, setShowBooking] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null)
  const [imgFailed, setImgFailed] = useState(false)

  const isEmpresa = Boolean(provider.isEmpresa || provider.chatDisabled)
  const TradeIcon = getTradeIcon(provider.servicio || provider.trade || provider.categoryName)
  const hasEmpresaLogo = isEmpresa && isRealAssetUrl(provider.logo || provider.photo) && !imgFailed
  const providerPhotoSrc = getProviderPhoto(provider.photo, provider.trade || provider.categoryName, provider.name)

  // Sync favorite state with localStorage & support Escape key
  useEffect(() => {
    if (typeof window !== "undefined" && provider) {
      const favs = JSON.parse(localStorage.getItem("chambista_favorites") || "[]")
      setIsFavorite(favs.includes(provider.id))
    }
    setImgFailed(false)
  }, [provider])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !showBooking) onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose, showBooking])

  const toggleFavorite = () => {
    if (typeof window === "undefined" || !provider) return
    const favs = JSON.parse(localStorage.getItem("chambista_favorites") || "[]")
    let newFavs: string[] = []
    if (favs.includes(provider.id)) {
      newFavs = favs.filter((id: string) => id !== provider.id)
      setIsFavorite(false)
    } else {
      newFavs = [...favs, provider.id]
      setIsFavorite(true)
    }
    localStorage.setItem("chambista_favorites", JSON.stringify(newFavs))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] md:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${provider.name}`}
      onClick={onClose}
    >
      <div
        className="relative w-full md:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl md:rounded-2xl border border-border bg-card pb-8 shadow-2xl animate-in slide-in-from-bottom-4 md:zoom-in-95 duration-200 [scrollbar-width:thin]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-center bg-card/95 backdrop-blur-sm pb-2.5 pt-3 border-b border-border/70">
          <span className="h-1 w-10 rounded-full bg-border md:hidden" />

          <button
            type="button"
            onClick={toggleFavorite}
            aria-label={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
            className="absolute left-3 top-2 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-rose-500/12 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Heart className={`size-4 ${isFavorite ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-3 top-2 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 px-6 pt-5 text-center">
          <div className="relative">
            {isEmpresa ? (
              <div className="flex size-24 items-center justify-center rounded-2xl bg-secondary text-foreground font-extrabold text-2xl overflow-hidden border border-border">
                {hasEmpresaLogo ? (
                  <img
                    src={(provider.logo || provider.photo)!}
                    alt={`Logo de ${provider.name}`}
                    className="size-full object-cover bg-white"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <TradeIcon className="size-7 text-primary" aria-hidden="true" />
                    <span className="text-xs font-extrabold tracking-wider text-muted-foreground">
                      {getInitials(provider.name)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex size-24 items-center justify-center rounded-2xl bg-muted text-foreground font-extrabold text-2xl overflow-hidden border border-border">
                {!imgFailed ? (
                  <img
                    src={providerPhotoSrc}
                    alt={`Foto de ${provider.name}`}
                    className="size-full object-cover object-top"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <span>{getInitials(provider.name)}</span>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-center gap-1.5 mb-1">
              {isEmpresa && (
                <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-foreground">
                  <Building2 className="size-3 text-primary" aria-hidden="true" />
                  Empresa local
                </span>
              )}
              {provider.verified !== false && (
                <span className="inline-flex items-center gap-1 rounded-md bg-brand-cyan/12 px-2 py-0.5 text-[11px] font-bold text-brand-cyan">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  Verificado
                </span>
              )}
            </div>
            <h2 className="font-sans text-xl font-extrabold text-foreground">{provider.name}</h2>
            <p className="text-sm font-semibold text-primary">{provider.categoryName || provider.trade}</p>
          </div>

          {provider.tagline && (
            <p className="max-w-xs text-pretty text-sm text-muted-foreground">{provider.tagline}</p>
          )}
        </div>

        {/* Stats */}
        <div className="mx-6 mt-5 grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-3 shadow-xs">
          <Stat
            icon={<Star className="size-4 fill-amber-400 text-amber-400" />}
            value={provider.calificacion || `${provider.rating || 4.8}`}
            label={provider.reviews ? `${provider.reviews} reseñas` : "Pública"}
          />
          <Stat
            icon={<Briefcase className="size-4 text-primary" />}
            value={isEmpresa ? "Empresa" : `${provider.jobsDone || 0}`}
            label={isEmpresa ? "Verificada" : "trabajos"}
          />
          <Stat
            icon={<Clock className="size-4 text-success" />}
            value={provider.responseTime || "Directo"}
            label="atención"
          />
        </div>

        {/* Info box */}
        {isEmpresa ? (
          <div className="mx-6 mt-4 flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-xs text-foreground">
            <div className="flex items-center gap-2 font-bold text-sm text-brand-navy pb-1.5 border-b border-border/60">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              <span>Carta de Presentación</span>
            </div>

            <p className="mt-1">
              <span className="font-bold text-muted-foreground">Servicio principal:</span>{" "}
              <span className="font-medium">{provider.servicio || provider.trade}</span>
            </p>

            <p className="flex items-start gap-1.5">
              <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-muted-foreground">Cobertura:</strong>{" "}
                {provider.ubicacion || provider.zone || "Arequipa, Perú"}
              </span>
            </p>

            {provider.ruc && (
              <p>
                <span className="font-bold text-muted-foreground">RUC Público:</span>{" "}
                <span className="font-mono font-semibold">{provider.ruc}</span>
              </p>
            )}

            {provider.correo && (
              <p>
                <span className="font-bold text-muted-foreground">Correo electrónico:</span>{" "}
                <span className="font-semibold">{provider.correo}</span>
              </p>
            )}

            <div className="mt-2 flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-[11px] text-amber-900 dark:text-amber-200">
              <Lock className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Contacto directo externo:</strong> Estas empresas atienden directamente por WhatsApp o llamada telefónica.
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-foreground">
              <MapPin className="size-4 text-primary shrink-0" aria-hidden="true" />
              <span>
                Atiende en <span className="font-semibold">{provider.zone || provider.district || "Arequipa"}</span> y alrededores
              </span>
            </div>

            <div className="mx-6 mt-4 rounded-2xl border border-border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Tarifa referencial</p>
              <p className="font-sans text-2xl font-extrabold text-foreground">
                Desde S/{provider.priceFrom || 50}
              </p>
              <p className="text-xs text-muted-foreground">El precio final depende del diagnóstico.</p>
            </div>
          </>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-3 px-6">
          {isEmpresa ? (
            <>
              {provider.telefonoClean && (
                <a
                  href={`https://wa.me/${provider.telefonoClean}?text=${encodeURIComponent(`Hola ${provider.name}, vi su carta de presentación en Chambista y solicito información sobre: ${provider.servicio || provider.trade}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700 active:scale-[0.98]"
                >
                  <MessageCircle className="size-4 fill-current" aria-hidden="true" />
                  Contactar por WhatsApp Directo
                </a>
              )}

              {provider.telefonoClean && (
                <a
                  href={`tel:${provider.telefonoClean}`}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3.5 text-sm font-bold text-foreground transition hover:bg-muted active:scale-[0.98]"
                >
                  <Phone className="size-4 text-primary" aria-hidden="true" />
                  Llamar por Teléfono ({provider.telefono || provider.telefonoClean})
                </a>
              )}

              {provider.link && (
                <a
                  href={provider.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 py-3 text-xs font-bold text-primary transition hover:bg-primary/10"
                >
                  <span>Visitar Web / Ver Mapa de Cobertura</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </>
          ) : (
            <>
              {authPromptReason && (
                <div
                  role="alert"
                  className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-left space-y-3"
                >
                  <div className="flex items-start gap-2.5 text-xs text-foreground">
                    <AlertCircle className="size-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                    <p className="leading-relaxed">
                      <strong>Inicia sesión o regístrate</strong> para {authPromptReason} con{" "}
                      <strong>{provider.name}</strong>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => router.push("/")}
                      className="min-h-[44px] flex-1 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthPromptReason(null)}
                      className="min-h-[44px] rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Seguir explorando
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("chambista_token")
                  if (!hasToken) {
                    setAuthPromptReason("solicitar este servicio")
                    return
                  }
                  setAuthPromptReason(null)
                  setShowBooking(true)
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-md transition hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Briefcase className="size-4" aria-hidden="true" />
                Solicitar Servicio
              </button>
              <button
                type="button"
                onClick={() => {
                  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("chambista_token")
                  if (!hasToken) {
                    setAuthPromptReason("enviar un mensaje")
                    return
                  }
                  setAuthPromptReason(null)
                  onMessage()
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-primary/25 bg-primary/5 py-3.5 text-sm font-bold text-primary transition hover:bg-primary/10 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Enviar Mensaje
              </button>
            </>
          )}
        </div>
      </div>

      {showBooking && !isEmpresa && (
        <BookingModal
          provider={provider}
          onClose={() => setShowBooking(false)}
          onSuccess={() => {
            setShowBooking(false)
            onClose()
          }}
        />
      )}
    </div>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-2">
      <span className="flex items-center gap-1 font-sans text-sm font-extrabold text-foreground">
        {icon}
        {value}
      </span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  )
}
