"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react"

type PromoAd = {
  id: string
  kicker: string
  title: string
  subtitle: string
  cta: string
  variant: "electricistas" | "empresas" | "limpieza"
  action: "empresas" | "buscar"
  image?: string
  imageAlt?: string
}

const promoAds: PromoAd[] = [
  {
    id: "ad-electricistas",
    kicker: "Instalaciones y fallas",
    title: "Electricistas y gasfiteros con verificación",
    subtitle: "Atención en vivienda y comercio con diagnóstico claro antes de empezar.",
    cta: "Buscar técnico",
    variant: "electricistas",
    action: "buscar",
    image: "/ads/promo-electricistas.webp",
    imageAlt: "Electricista certificado revisando tablero eléctrico",
  },
  {
    id: "ad-empresas",
    kicker: "Directorio Arequipa",
    title: "25 empresas locales con trato directo",
    subtitle: "Revisa calificaciones reales, ubicación y escribe por WhatsApp sin intermediarios.",
    cta: "Abrir directorio",
    variant: "empresas",
    action: "empresas",
  },
  {
    id: "ad-limpieza",
    kicker: "Mantenimiento integral",
    title: "Equipos de limpieza y fumigación",
    subtitle: "Personal equipado para departamentos, oficinas y locales comerciales.",
    cta: "Ver empresas",
    variant: "limpieza",
    action: "empresas",
    image: "/ads/promo-limpieza.webp",
    imageAlt: "Equipo profesional de limpieza residencial",
  },
]

export function AdSlider({
  onGoToEmpresas,
  onGoToBuscar,
}: {
  onGoToEmpresas?: () => void
  onGoToBuscar?: () => void
}) {
  const [active, setActive] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return
      if (!containerRef.current || containerRef.current.offsetParent === null) return
      setActive((prev) => (prev + 1) % promoAds.length)
    }, 6000)
  }

  useEffect(() => {
    startTimer()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const goToSlide = (index: number) => {
    const normalized = (index + promoAds.length) % promoAds.length
    setActive(normalized)
    startTimer()
  }

  return (
    <section aria-label="Destacados editoriales" className="flex w-full min-w-0 flex-col gap-2.5 px-3.5 sm:px-4 lg:px-8">
      <div
        ref={containerRef}
        className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-border shadow-xs"
      >
        {/* Sliding track strictly clipped — never widens page or scrolls horizontally */}
        <div
          className="flex w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${active * 100}%)` }}
        >
          {promoAds.map((ad, i) => {
            const isDarkBg = ad.variant !== "empresas"
            return (
              <article
                key={ad.id}
                aria-hidden={i !== active}
                className={`grid w-full min-w-full shrink-0 overflow-hidden min-h-[188px] sm:min-h-[214px] ${
                  ad.variant === "electricistas"
                    ? "grid-cols-[1.35fr_0.65fr] sm:grid-cols-[1.25fr_0.95fr] bg-[#171717] text-white"
                    : ad.variant === "limpieza"
                      ? "grid-cols-[1.35fr_0.65fr] sm:grid-cols-[1.25fr_0.95fr] bg-[#123029] text-white"
                      : "grid-cols-[1.35fr_0.65fr] sm:grid-cols-[1.3fr_0.9fr] bg-card text-foreground"
                }`}
              >
                {/* Left editorial column */}
                <div className="flex min-w-0 flex-col justify-between gap-3.5 p-4 sm:p-7">
                  <div className="min-w-0">
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] truncate ${
                        ad.variant === "electricistas"
                          ? "text-orange-400"
                          : ad.variant === "limpieza"
                            ? "text-teal-300"
                            : "text-primary"
                      }`}
                    >
                      {ad.kicker}
                    </p>
                    <h3 className="mt-1 break-words font-sans text-base sm:text-2xl font-extrabold leading-snug tracking-tight">
                      {ad.title}
                    </h3>
                    <p
                      className={`mt-1.5 text-xs sm:text-sm leading-relaxed line-clamp-2 break-words ${
                        isDarkBg ? "text-white/75" : "text-muted-foreground"
                      }`}
                    >
                      {ad.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    tabIndex={i === active ? 0 : -1}
                    onClick={() => {
                      if (ad.action === "buscar" && onGoToBuscar) onGoToBuscar()
                      else if (onGoToEmpresas) onGoToEmpresas()
                    }}
                    className={`inline-flex min-h-[38px] sm:min-h-[40px] w-fit items-center gap-1.5 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isDarkBg
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-white"
                        : "bg-foreground text-background hover:opacity-90 focus-visible:outline-primary"
                    }`}
                  >
                    <span>{ad.cta}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Right visual column */}
                {ad.image ? (
                  <div className="relative h-full min-w-0 overflow-hidden">
                    <img
                      src={ad.image}
                      alt={ad.imageAlt || ad.title}
                      loading={i === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className="h-full w-full object-cover object-top"
                    />
                    <div
                      className={`pointer-events-none absolute inset-y-0 left-0 w-8 ${
                        ad.variant === "electricistas"
                          ? "bg-gradient-to-r from-[#171717] to-transparent"
                          : "bg-gradient-to-r from-[#123029] to-transparent"
                      }`}
                    />
                  </div>
                ) : (
                  <div className="relative grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 sm:p-3.5 bg-muted/60 border-l border-border">
                    <img
                      src="/providers/camila-vargas.png"
                      alt="Especialista electricista"
                      loading="lazy"
                      className="h-full w-full rounded-lg object-cover object-top"
                    />
                    <div className="hidden sm:grid grid-rows-2 gap-1.5">
                      <img
                        src="/providers/alonso-medina.png"
                        alt="Especialista gasfitero"
                        loading="lazy"
                        className="h-full w-full rounded-lg object-cover object-top"
                      />
                      <img
                        src="/providers/elena-rivera.png"
                        alt="Especialista en limpieza"
                        loading="lazy"
                        className="h-full w-full rounded-lg object-cover object-top"
                      />
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>

      {/* Controls + minimal indicator bars */}
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => goToSlide(active - 1)}
          aria-label="Diapositiva anterior"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5">
          {promoAds.map((ad, i) => (
            <button
              key={ad.id}
              type="button"
              aria-label={`Diapositiva ${i + 1}`}
              aria-pressed={i === active}
              onClick={() => goToSlide(i)}
              className="flex h-7 items-center px-1 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  i === active ? "w-6 bg-foreground" : "w-2 bg-border hover:bg-muted-foreground/50"
                }`}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goToSlide(active + 1)}
          aria-label="Diapositiva siguiente"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
