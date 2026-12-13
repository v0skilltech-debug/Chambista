"use client"

import { Briefcase, Home, MessageSquare, Search, User } from "lucide-react"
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
  const isCenterActive = activeTab === "servicios"

  const sideItemClass = (active: boolean) =>
    `flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-primary ${
      active ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground font-medium"
    }`

  return (
    <div
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <nav
        aria-label="Navegación principal móvil"
        role="tablist"
        className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5"
      >
        {/* 1. Inicio */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "inicio"}
          onClick={() => onTabChange("inicio")}
          className={sideItemClass(activeTab === "inicio")}
        >
          <Home className="size-5" strokeWidth={activeTab === "inicio" ? 2.4 : 1.9} aria-hidden="true" />
          <span className="text-[10.5px] leading-none">Inicio</span>
        </button>

        {/* 2. Buscar */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "buscar"}
          onClick={() => onTabChange("buscar")}
          className={sideItemClass(activeTab === "buscar")}
        >
          <Search className="size-5" strokeWidth={activeTab === "buscar" ? 2.4 : 1.9} aria-hidden="true" />
          <span className="text-[10.5px] leading-none">Buscar</span>
        </button>

        {/* 3. Centro: Proveedor / Mis servicios */}
        <button
          type="button"
          role="tab"
          aria-selected={isCenterActive}
          aria-label={centerLabel}
          onClick={() => onTabChange("servicios")}
          className="flex flex-col items-center justify-center gap-1 py-0.5 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-primary rounded-xl"
        >
          <span
            className={`flex size-10 items-center justify-center rounded-xl transition-colors shadow-xs ${
              isCenterActive
                ? "bg-foreground text-background"
                : "bg-primary text-primary-foreground"
            }`}
          >
            <Briefcase className="size-4.5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span
            className={`max-w-full truncate text-[10px] leading-none ${
              isCenterActive ? "font-bold text-foreground" : "font-semibold text-muted-foreground"
            }`}
          >
            {centerLabel}
          </span>
        </button>

        {/* 4. Chats */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "recordatorios"}
          aria-label={unreadChats > 0 ? `Chats, ${unreadChats} sin leer` : "Chats"}
          onClick={() => onTabChange("recordatorios")}
          className={sideItemClass(activeTab === "recordatorios")}
        >
          <span className="relative">
            <MessageSquare
              className="size-5"
              strokeWidth={activeTab === "recordatorios" ? 2.4 : 1.9}
              aria-hidden="true"
            />
            {unreadChats > 0 && (
              <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-extrabold text-primary-foreground ring-2 ring-card">
                {unreadChats > 9 ? "9+" : unreadChats}
              </span>
            )}
          </span>
          <span className="text-[10.5px] leading-none">Chats</span>
        </button>

        {/* 5. Perfil */}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "perfil"}
          onClick={() => onTabChange("perfil")}
          className={sideItemClass(activeTab === "perfil")}
        >
          <User className="size-5" strokeWidth={activeTab === "perfil" ? 2.4 : 1.9} aria-hidden="true" />
          <span className="text-[10.5px] leading-none">Perfil</span>
        </button>
      </nav>
    </div>
  )
}
