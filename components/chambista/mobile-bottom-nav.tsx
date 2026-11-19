"use client"

import { useState, useRef, useEffect } from "react"
import type { Tab } from "./chambista-app"

interface MobileBottomNavProps {
  activeTab: Tab
  onTabChange: (tab: Tab) => void
  centerLabel: string
  unreadChats?: number
}

export function MobileBottomNav({
  activeTab,
  onTabChange,
  centerLabel,
  unreadChats = 0,
}: MobileBottomNavProps) {
  const [bump, setBump] = useState(false)
  const [rippleKey, setRippleKey] = useState(0)
  const bumpTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current)
    }
  }, [])

  const triggerCenterBump = () => {
    setBump(false)
    setRippleKey((k) => k + 1)
    requestAnimationFrame(() => {
      setBump(true)
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current)
      bumpTimerRef.current = window.setTimeout(() => setBump(false), 480)
    })
  }

  const handleCenterClick = () => {
    triggerCenterBump()
    onTabChange("servicios")
  }

  const isCenterActive = activeTab === "servicios"

  return (
    <div
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-2.5 pt-3"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 6px)" }}
    >
      <nav
        aria-label="Navegación principal móvil"
        className={`arch-nav-wrapper pointer-events-auto relative mx-auto w-full max-w-md h-[80px] select-none overflow-visible ${
          bump ? "bump-flex" : ""
        }`}
      >
        {/* Fondo SVG con arco convexo continuo tipo montañita */}
        <svg
          className="arch-bg-svg"
          viewBox="0 0 375 82"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M0 32C0 19.8497 9.75 10.15 21.9 9.22C94.5 3.65 140.5 0 187.5 0C234.5 0 280.5 3.65 353.1 9.22C365.25 10.15 375 19.8497 375 32V58C375 71.2548 364.255 82 351 82H24C10.7452 82 0 71.2548 0 58V32Z"
            fill="#ffffff"
          />
        </svg>

        {/* Contenedor de los 5 botones */}
        <div
          role="tablist"
          aria-label="Secciones principales"
          className="relative z-10 grid h-full grid-cols-5 items-center px-1.5 pb-1.5 pt-1"
        >
          {/* 1. Inicio */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "inicio"}
            aria-label="Inicio"
            onClick={() => onTabChange("inicio")}
            className={`arch-side-btn flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === "inicio" ? "is-active" : ""
            }`}
          >
            <div className="arch-icon-box">
              <svg
                className="w-[20px] h-[20px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 10.2L12 3l9 7.2V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9.8z" />
              </svg>
            </div>
            <span className="text-[10.5px] font-semibold tracking-tight leading-tight">
              Inicio
            </span>
            <span className="arch-active-dot" />
          </button>

          {/* 2. Buscar */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "buscar"}
            aria-label="Buscar"
            onClick={() => onTabChange("buscar")}
            className={`arch-side-btn flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === "buscar" ? "is-active" : ""
            }`}
          >
            <div className="arch-icon-box">
              <svg
                className="w-[20px] h-[20px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7.5" />
                <line x1="20.5" y1="20.5" x2="16.35" y2="16.35" />
              </svg>
            </div>
            <span className="text-[10.5px] font-semibold tracking-tight leading-tight">
              Buscar
            </span>
            <span className="arch-active-dot" />
          </button>

          {/* 3. Centro Destacado: Hexágono Redondeado Naranja */}
          <div className="relative flex h-full flex-col items-center justify-center">
            <button
              type="button"
              role="tab"
              aria-selected={isCenterActive}
              aria-label={centerLabel}
              onClick={handleCenterClick}
              className={`arch-center-btn relative -top-5 flex flex-col items-center justify-center cursor-pointer group ${
                isCenterActive ? "is-active" : ""
              }`}
            >
              {/* Halo de brillo difuso naranja */}
              <span className="arch-fab-halo" aria-hidden="true" />

              {/* Onda expansiva hexagonal al hacer clic */}
              {rippleKey > 0 && (
                <svg
                  key={rippleKey}
                  className="arch-hex-ripple animate-wave"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M27.5 3.6C30.3 2 33.7 2 36.5 3.6L53.5 13.4C56.3 15 58 18 58 21.2V40.8C58 44 56.3 47 53.5 48.6L36.5 58.4C33.7 60 30.3 60 27.5 58.4L10.5 48.6C7.7 47 6 44 6 40.8V21.2C6 18 7.7 15 10.5 13.4L27.5 3.6Z"
                    fill="#FF8C00"
                  />
                </svg>
              )}

              {/* Hexágono redondeado en SVG con degradado naranja */}
              <div className="arch-hex-wrap">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 64 64"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="chambistaHexGrad"
                      x1="10"
                      y1="6"
                      x2="54"
                      y2="58"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#FFA726" />
                      <stop offset="50%" stopColor="#FF8C00" />
                      <stop offset="100%" stopColor="#FF6B00" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M27.5 3.6C30.3 2 33.7 2 36.5 3.6L53.5 13.4C56.3 15 58 18 58 21.2V40.8C58 44 56.3 47 53.5 48.6L36.5 58.4C33.7 60 30.3 60 27.5 58.4L10.5 48.6C7.7 47 6 44 6 40.8V21.2C6 18 7.7 15 10.5 13.4L27.5 3.6Z"
                    fill="url(#chambistaHexGrad)"
                  />
                </svg>

                {/* Icono de maletín blanco centrado */}
                <svg
                  className="absolute h-6 w-6 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="7" width="20" height="14" rx="2.5" ry="2.5" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                </svg>
              </div>
            </button>
            <span
              className={`-mt-4 truncate max-w-full text-[10.5px] tracking-tight leading-tight transition-colors duration-300 pointer-events-none ${
                isCenterActive
                  ? "font-bold text-[#E65100]"
                  : "font-semibold text-[#64748B]"
              }`}
            >
              {centerLabel}
            </span>
          </div>

          {/* 4. Chats */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recordatorios"}
            aria-label={
              unreadChats > 0 ? `Chats, ${unreadChats} mensajes sin leer` : "Chats"
            }
            onClick={() => onTabChange("recordatorios")}
            className={`arch-side-btn flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === "recordatorios" ? "is-active" : ""
            }`}
          >
            <div className="arch-icon-box">
              <svg
                className="w-[20px] h-[20px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 14.5a2 2 0 0 1-2 2H7l-4 4V5.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9z" />
              </svg>
              {unreadChats > 0 && (
                <span className="absolute -top-0.5 right-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#FF6B00] px-1 text-[9px] font-extrabold text-white ring-2 ring-white shadow-xs">
                  {unreadChats > 9 ? "9+" : unreadChats}
                </span>
              )}
            </div>
            <span className="text-[10.5px] font-semibold tracking-tight leading-tight">
              Chats
            </span>
            <span className="arch-active-dot" />
          </button>

          {/* 5. Perfil */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "perfil"}
            aria-label="Perfil"
            onClick={() => onTabChange("perfil")}
            className={`arch-side-btn flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === "perfil" ? "is-active" : ""
            }`}
          >
            <div className="arch-icon-box">
              <svg
                className="w-[20px] h-[20px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5" />
              </svg>
            </div>
            <span className="text-[10.5px] font-semibold tracking-tight leading-tight">
              Perfil
            </span>
            <span className="arch-active-dot" />
          </button>
        </div>
      </nav>
    </div>
  )
}
