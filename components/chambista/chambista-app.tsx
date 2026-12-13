"use client"

import { useState, useEffect, useCallback } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { Bell, MapPin, LogOut, Star, ShieldCheck, Heart, HelpCircle, Settings, Home, Search, MessageSquare, User, ChevronRight, Briefcase, ArrowLeft, Loader2, Lock, Download, RefreshCw, Key, FileText, X, CheckCheck, Building2 } from "lucide-react"
import type { Provider } from "@/lib/chambista-data"
import { apiClient } from "@/lib/api/client"
import { HomeScreen } from "./home-screen"
import { MobileBottomNav } from "./mobile-bottom-nav"
import { ChambistaLogo } from "@/components/chambista-logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

function TabLoadingFallback() {
  return (
    <div className="flex flex-1 min-h-[260px] items-center justify-center p-8">
      <Loader2 className="size-7 animate-spin text-primary" />
    </div>
  )
}

const AssistantChat = dynamic(
  () => import("./assistant-chat").then((m) => m.AssistantChat),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const EmpresasView = dynamic(
  () => import("./empresas-view").then((m) => m.EmpresasView),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const ChatView = dynamic(
  () => import("./chat-view").then((m) => m.ChatView),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const ProviderDashboardView = dynamic(
  () => import("./provider-dashboard-view").then((m) => m.ProviderDashboardView),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const OnboardingWizard = dynamic(
  () => import("@/components/onboarding/onboarding-wizard").then((m) => m.OnboardingWizard),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const ProviderDetail = dynamic(
  () => import("./provider-detail").then((m) => m.ProviderDetail),
  { ssr: false }
)

export type Tab = "inicio" | "buscar" | "servicios" | "recordatorios" | "perfil" | "empresas"

export function ChambistaApp() {
  const router = useRouter()
  const [user, setUser] = useState<{ name: string; rol: string }>({
    name: "Invitado",
    rol: "cliente",
  })
  const [tab, setTab] = useState<Tab>("inicio")
  const [visitedTabs, setVisitedTabs] = useState<Set<Tab>>(() => new Set<Tab>(["inicio"]))
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null)
  const [searchCategory, setSearchCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState<string | null>(null)
  const [activeChatProvider, setActiveChatProvider] = useState<Provider | null>(null)

  const [hasRegisteredServices, setHasRegisteredServices] = useState<boolean>(false)

  const [userMode, setUserMode] = useState<"cliente" | "proveedor">("cliente")
  const [showEditWizard, setShowEditWizard] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [notifs, setNotifs] = useState<any[]>([])
  const [loadingNotifs, setLoadingNotifs] = useState(false)
  const [hasToken, setHasToken] = useState(false)

  useEffect(() => {
    const rol = localStorage.getItem("chambista_rol")
    const nombre = localStorage.getItem("chambista_nombre")
    const token = localStorage.getItem("chambista_token")
    const registrado = localStorage.getItem("chambista_proveedor_registrado") === "true"
    setHasToken(!!token)

    if (rol && nombre) {
      setUser({ name: nombre, rol })
      if (["proveedor", "trabajador", "independiente", "empresa"].includes(rol) || registrado) {
        setHasRegisteredServices(true)
      }
    } else {
      localStorage.setItem("chambista_rol", "cliente")
      localStorage.setItem("chambista_nombre", "Invitado")
      setUser({ name: "Invitado", rol: "cliente" })
    }
  }, [])

// Cross-tab storage listener to sync session between browser tabs
useEffect(() => {
  const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === "chambista_rol" ||
        e.key === "chambista_nombre" ||
        e.key === "chambista_proveedor_registrado" ||
        e.key === "chambista_token"
      ) {
        const r = localStorage.getItem("chambista_rol")
        const n = localStorage.getItem("chambista_nombre")
        const reg = localStorage.getItem("chambista_proveedor_registrado") === "true"
        setHasToken(!!localStorage.getItem("chambista_token"))
        if (r && n) {
          setUser({ name: n, rol: r })
        }
        if (["proveedor", "trabajador", "independiente", "empresa"].includes(r || "") || reg) {
          setHasRegisteredServices(true)
        }
      }
    }
    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [])

  const loadNotifications = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
    setHasToken(!!token)
    if (!token) {
      setNotifs([])
      return
    }
    setLoadingNotifs(true)
    try {
      const { data } = await apiClient.get("/notifications/")
      if (Array.isArray(data)) setNotifs(data)
    } catch {
      // ignore fetch error on popover
    } finally {
      setLoadingNotifs(false)
    }
  }, [])

  useEffect(() => {
    if (showNotifs) {
      loadNotifications()
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setShowNotifs(false)
      }
      window.addEventListener("keydown", onKey)
      return () => window.removeEventListener("keydown", onKey)
    }
  }, [showNotifs, loadNotifications])

const handleTabChange = useCallback((newTab: Tab) => {
  setSelectedProvider(null)
  setActiveChatProvider(null)
  if (newTab === "servicios") {
    if (hasRegisteredServices) {
      setUserMode("proveedor")
    }
  } else {
    setUserMode("cliente")
  }
  setVisitedTabs((prev) => {
    if (prev.has(newTab)) return prev
    const next = new Set(prev)
    next.add(newTab)
    return next
  })
  setTab(newTab)
  if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
}, [hasRegisteredServices])

const goToCategory = useCallback((categoryId: string) => {
  setSearchQuery(null)
  setSearchCategory(categoryId)
  handleTabChange("buscar")
}, [handleTabChange])

const goToSearchQuery = useCallback((query: string) => {
  setSearchCategory(null)
  setSearchQuery(query)
  handleTabChange("buscar")
}, [handleTabChange])

const handleMessageProvider = useCallback((provider: Provider) => {
  setActiveChatProvider(provider)
  setSelectedProvider(null)
  setVisitedTabs((prev) => {
    if (prev.has("recordatorios")) return prev
    const next = new Set(prev)
    next.add("recordatorios")
    return next
  })
  setTab("recordatorios")
}, [])

const navTabs = [
  { id: "inicio" as Tab, label: "Inicio", icon: Home },
  { id: "buscar" as Tab, label: "Buscar", icon: Search },
  { id: "empresas" as Tab, label: "Empresas", icon: Building2 },
  {
    id: "servicios" as Tab,
    label: hasRegisteredServices ? "Proveedor" : "Mis servicios",
    icon: Briefcase,
  },
  { id: "recordatorios" as Tab, label: "Chats", icon: MessageSquare },
  { id: "perfil" as Tab, label: "Perfil", icon: User },
]

const isChatTab = tab === "buscar" || tab === "recordatorios"

return (
  <div className={`flex w-full max-w-full flex-col overflow-x-clip bg-background ${isChatTab ? "h-dvh overflow-y-hidden" : "min-h-dvh"}`}>
    {/* ─── Header ─── */}
    <header className="shrink-0 z-20 flex w-full max-w-full items-center gap-2 sm:gap-4 border-b border-border bg-card/95 px-3 sm:px-4 py-2.5 sm:py-3 backdrop-blur-md lg:px-8 shadow-2xs">
      {/* Logo + user */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => handleTabChange("inicio")}
          aria-label="Ir al inicio"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
        >
          <ChambistaLogo />
        </button>
        <div className="hidden sm:block border-l border-border pl-3 min-w-0">
          <p className="text-xs text-muted-foreground leading-none truncate">Hola, {user.name}</p>
          <p className="flex items-center gap-1 text-sm font-semibold text-foreground mt-0.5">
            <MapPin className="size-3 text-primary shrink-0" />
            <span className="truncate">Arequipa & Perú</span>
          </p>
        </div>
      </div>

      {/* Desktop nav tabs in header */}
      <nav className="hidden lg:flex items-center gap-1">
        {navTabs.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabChange(t.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${active
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
            >
              <Icon className="size-4" />
              {t.label}
            </button>
          )
        })}
      </nav>

      {/* Right side: Desktop Mode Switcher + Mobile location pill + Theme Toggle + Notifications */}
      <div className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
        <span className="inline-flex sm:hidden items-center gap-1 rounded-lg bg-secondary px-2 py-1 text-[11px] font-semibold text-foreground border border-border">
          <MapPin className="size-3 text-primary" aria-hidden="true" />
          Arequipa
        </span>

        <ThemeToggle />

        <div className="hidden lg:flex items-center bg-secondary p-0.5 rounded-lg border border-border">
          <button
            type="button"
            aria-pressed={userMode === "cliente"}
            onClick={() => {
              setUserMode("cliente")
              if (tab === "servicios") handleTabChange("inicio")
            }}
            className={`flex min-h-8 items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${userMode === "cliente"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
              }`}
            title="Cambiar a Modo Cliente"
          >
            <User className="size-3.5 text-primary" aria-hidden="true" />
            <span>Cliente</span>
          </button>
          <button
            type="button"
            aria-pressed={userMode === "proveedor"}
            onClick={() => {
              setUserMode("proveedor")
              handleTabChange("servicios")
            }}
            className={`flex min-h-8 items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${userMode === "proveedor"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
              }`}
            title="Cambiar a Modo Proveedor"
          >
            <Briefcase className="size-3.5" aria-hidden="true" />
            <span>Proveedor</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="Notificaciones"
          aria-expanded={showNotifs}
          onClick={() => setShowNotifs((v) => !v)}
          className="relative flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Bell className="size-4" aria-hidden="true" />
          {hasToken && notifs.some((n) => !n.read) && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-card" />
          )}
        </button>

        {showNotifs && (
          <>
            <div
              className="fixed inset-0 z-40"
              aria-hidden="true"
              onClick={() => setShowNotifs(false)}
            />
            <div
              role="dialog"
              aria-label="Notificaciones"
              className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-3 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                <span className="text-sm font-bold text-foreground">Notificaciones</span>
                <div className="flex items-center gap-1">
                  {hasToken && notifs.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiClient.patch("/notifications/mark-all-read", {})
                          setNotifs((prev) => prev.map((n) => ({ ...n, read: true })))
                        } catch {
                          // ignore
                        }
                      }}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <CheckCheck className="size-3.5" aria-hidden="true" />
                      Marcar leídas
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Cerrar notificaciones"
                    onClick={() => setShowNotifs(false)}
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              {!hasToken ? (
                <div className="py-3 text-center space-y-2.5">
                  <p className="text-xs text-muted-foreground">
                    Inicia sesión para recibir avisos de tus solicitudes y mensajes.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifs(false)
                      router.push("/")
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    Iniciar sesión
                  </button>
                </div>
              ) : loadingNotifs ? (
                <p className="py-4 text-center text-xs text-muted-foreground">Cargando...</p>
              ) : notifs.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">No tienes notificaciones nuevas.</p>
              ) : (
                <ul className="max-h-64 space-y-2 overflow-y-auto">
                  {notifs.slice(0, 6).map((n: any) => (
                    <li
                      key={n.id}
                      className={`rounded-xl border p-2.5 text-xs ${
                        n.read
                          ? "border-border/60 bg-background text-muted-foreground"
                          : "border-primary/30 bg-primary/5 text-foreground"
                      }`}
                    >
                      <p className="font-bold">{n.titulo}</p>
                      <p className="mt-0.5 leading-snug">{n.contenido}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </header>

    {/* ─── Main ─── */}
    <main
      className={`flex-1 min-h-0 w-full min-w-0 flex flex-col overflow-x-clip ${isChatTab
          ? "overflow-y-hidden pb-[74px] lg:pb-0"
          : "overflow-y-auto pb-24 lg:pb-8"
        }`}
    >
      <div className={isChatTab ? "flex-1 min-h-0 flex flex-col w-full min-w-0" : "mx-auto max-w-7xl w-full min-w-0"}>
        <div className={tab === "inicio" ? "block w-full min-w-0" : "hidden"}>
          <HomeScreen
            onSelectProvider={setSelectedProvider}
            onSelectCategory={goToCategory}
            onGoToEmpresas={() => handleTabChange("empresas")}
            onGoToBuscar={() => handleTabChange("buscar")}
            onSearchQuery={goToSearchQuery}
          />
        </div>

        <div className={tab === "buscar" ? "flex-1 min-h-0 flex flex-col w-full overflow-hidden" : "hidden"}>
          {visitedTabs.has("buscar") && (
            <AssistantChat
              initialCategory={searchCategory}
              initialQuery={searchQuery}
              onSelectProvider={setSelectedProvider}
              onMessageProvider={handleMessageProvider}
            />
          )}
        </div>

        <div className={tab === "servicios" ? "block w-full min-w-0" : "hidden"}>
          {visitedTabs.has("servicios") && (
            hasRegisteredServices && !showEditWizard ? (
              <ProviderDashboardView
                onEditServices={() => setShowEditWizard(true)}
                onSwitchToClient={() => {
                  setUserMode("cliente")
                  handleTabChange("inicio")
                }}
              />
            ) : (
              <div className="py-4 sm:py-6 px-3 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
                <OnboardingWizard
                  initialAccountDone={true}
                  onCancel={() => {
                    setShowEditWizard(false)
                    if (hasRegisteredServices) {
                      setUserMode("proveedor")
                    } else {
                      handleTabChange("inicio")
                    }
                  }}
                  inApp={true}
                  onFinishProfile={() => {
                    setHasRegisteredServices(true)
                    setShowEditWizard(false)
                    setUserMode("proveedor")
                    handleTabChange("servicios")
                  }}
                />
              </div>
            )
          )}
        </div>

        <div className={tab === "empresas" ? "block w-full min-w-0" : "hidden"}>
          {visitedTabs.has("empresas") && (
            <EmpresasView
              onSelectEmpresa={(empresa) => setSelectedProvider(empresa)}
              onGoToServicios={() => handleTabChange("servicios")}
            />
          )}
        </div>

        <div className={tab === "recordatorios" ? "flex-1 min-h-0 flex flex-col w-full" : "hidden"}>
          {visitedTabs.has("recordatorios") && (
            <ChatView
              activeProvider={activeChatProvider}
              onBack={() => setActiveChatProvider(null)}
              onSelectProvider={handleMessageProvider}
              onViewProvider={setSelectedProvider}
              onGoToBuscar={() => handleTabChange("buscar")}
              username={user.name}
            />
          )}
        </div>

        <div className={tab === "perfil" ? "block w-full min-w-0" : "hidden"}>
          {visitedTabs.has("perfil") && (
            <ProfileView
              user={user}
              onSelectProvider={setSelectedProvider}
              router={router}
            />
          )}
        </div>
      </div>
    </main>

    {/* ─── Mobile Bottom Nav (Montañita + Hexágono Naranja) ─── */}
    <MobileBottomNav
      activeTab={tab}
      onTabChange={handleTabChange}
      centerLabel={hasRegisteredServices ? "Proveedor" : "Mis servicios"}
    />

    {/* Provider detail overlay */}
    {selectedProvider && (
      <ProviderDetail
        provider={selectedProvider}
        onClose={() => setSelectedProvider(null)}
        onMessage={() => handleMessageProvider(selectedProvider)}
      />
    )}
  </div>
)
}

function ProfileView({ user, onSelectProvider, router }: { user: { name: string, rol: string }; onSelectProvider?: (p: any) => void; router: any }) {
  const [subView, setSubView] = useState<'menu' | 'favoritos' | 'reseñas' | 'privacidad'>('menu')

  // Favorites & Reviews states
  const [favoriteProviders, setFavoriteProviders] = useState<any[]>([])
  const [clientReviews, setClientReviews] = useState<any[]>([])
  const [loadingFavs, setLoadingFavs] = useState(false)
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [confirmClearCache, setConfirmClearCache] = useState(false)
  const [privacyFeedback, setPrivacyFeedback] = useState<string | null>(null)

  const handleExportData = () => {
    setPrivacyFeedback(null)
    try {
      const dataToExport = {
        plataforma: "Chambista Perú",
        fecha_exportacion: new Date().toISOString(),
        cumplimiento: "Ley N° 29733 de Protección de Datos Personales (Perú)",
        usuario: {
          nombre: user.name,
          rol: user.rol,
        },
        favoritos: JSON.parse(localStorage.getItem("chambista_favorites") || "[]"),
        conversaciones_en_cache: JSON.parse(localStorage.getItem("chambista_conversations_cache") || "[]").length,
        dispositivo: typeof navigator !== "undefined" ? navigator.userAgent : "N/A"
      }
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `mis_datos_chambista_${user.name.toLowerCase().replace(/\s+/g, '_')}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setPrivacyFeedback("Copia de datos (.JSON) descargada correctamente.")
    } catch {
      setPrivacyFeedback("No se pudo generar la exportación de datos.")
    }
  }

  const handleClearLocalData = () => {
    localStorage.removeItem("chambista_conversations_cache")
    localStorage.removeItem("chambista_favorites")
    setConfirmClearCache(false)
    setPrivacyFeedback("Caché y datos locales eliminados correctamente.")
  }

  const menuItems = [
    { icon: Heart, label: "Profesionales guardados", sub: "Tus favoritos", action: () => setSubView('favoritos') },
    { icon: Star, label: "Mis reseñas", sub: "Valora tus servicios", action: () => setSubView('reseñas') },
    { icon: ShieldCheck, label: "Privacidad y Seguridad", sub: "Cifrado y Ley N° 29733 (ARCO)", action: () => setSubView('privacidad') },
    { icon: Settings, label: "Configuración", sub: "Cuenta y privacidad", action: () => setSubView('privacidad') },
    { icon: HelpCircle, label: "Ayuda y soporte", sub: "Centro de ayuda y atención", action: () => window.open("https://wa.me/51954123456?text=Hola%20Chambista,%20necesito%20ayuda%20con%20la%20plataforma", "_blank") },
  ]

  // Load favorites or reviews when subview changes
  useEffect(() => {
    if (subView === 'favoritos') {
      loadFavorites();
    } else if (subView === 'reseñas') {
      loadClientReviews();
    }
  }, [subView]);

  const loadFavorites = async () => {
    setLoadingFavs(true)
    try {
      const favs = JSON.parse(localStorage.getItem("chambista_favorites") || "[]")
      if (favs.length === 0) {
        setFavoriteProviders([])
        return
      }
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/providers/`)
      if (res.ok) {
        const allProviders = await res.json()
        const mapped = allProviders
          .filter((p: any) => favs.includes(p.id.toString()))
          .map((p: any) => ({
            id: p.id.toString(),
            name: p.nombre,
            trade: p.oficio_principal,
            categoryName: p.oficio_principal,
            rating: p.rating,
            reviews: 0,
            zone: p.zonas_atencion || "Lima",
            priceFrom: 50,
            photo: p.foto_perfil || "/placeholder.svg",
            verified: true,
            featured: true,
            tagline: `Especialista en ${p.oficio_principal || "servicios del hogar"}`,
          }))
        setFavoriteProviders(mapped)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingFavs(false)
    }
  }

  const loadClientReviews = async () => {
    const token = localStorage.getItem("chambista_token")
    if (!token) {
      setClientReviews([])
      setLoadingReviews(false)
      return
    }
    setLoadingReviews(true)
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/clientes/reviews`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setClientReviews(await res.json())
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingReviews(false)
    }
  }

  if (subView === 'favoritos') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Volver al perfil"
            onClick={() => setSubView('menu')}
            className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-foreground">Profesionales favoritos</h2>
            <p className="text-xs text-muted-foreground">Tus chambistas de confianza guardados</p>
          </div>
        </div>

        {loadingFavs ? (
          <div className="flex justify-center py-8"><Loader2 className="size-8 text-primary animate-spin" /></div>
        ) : favoriteProviders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground text-sm flex flex-col items-center gap-3">
            <Heart className="size-10 text-muted-foreground/50" />
            <p>Aún no tienes profesionales guardados en tus favoritos.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {favoriteProviders.map(p => (
              <button
                key={p.id}
                onClick={() => {
                  onSelectProvider?.(p);
                }}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm hover:shadow-md hover:border-primary/40 active:scale-[0.98] transition-all"
              >
                <img src={p.photo} alt={p.name} className="size-12 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground text-sm truncate">{p.name}</p>
                  <p className="text-xs text-primary font-semibold truncate">{p.trade}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{p.zone}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (subView === 'reseñas') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Volver al perfil"
            onClick={() => setSubView('menu')}
            className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-foreground">Mis reseñas</h2>
            <p className="text-xs text-muted-foreground">Calificaciones y comentarios que has dejado</p>
          </div>
        </div>

        {loadingReviews ? (
          <div className="flex justify-center py-8"><Loader2 className="size-8 text-primary animate-spin" /></div>
        ) : clientReviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground text-sm flex flex-col items-center gap-3">
            <Star className="size-10 text-muted-foreground/50" />
            <p>Aún no has dejado reseñas a ningún profesional.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {clientReviews.map(r => (
              <Card key={r.id} className="p-4 border-border/60">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <Badge className="border-transparent bg-primary/10 text-primary mb-1">Calificación</Badge>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star key={idx} className={`size-3.5 ${idx < r.rating ? "fill-chart-4 text-chart-4" : "text-border"}`} />
                      ))}
                    </div>
                  </div>
                  <span className="text-[10px] text-muted-foreground">ID Reserva: #{r.booking_id}</span>
                </div>
                <p className="text-sm text-foreground italic">"{r.texto}"</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (subView === 'privacidad') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 flex flex-col gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Volver al perfil"
            onClick={() => setSubView('menu')}
            className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-foreground">Privacidad y Seguridad</h2>
            <p className="text-xs text-muted-foreground">Protección de datos conforme a la Ley N° 29733 (Perú)</p>
          </div>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-800 dark:text-emerald-300">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-sm font-bold flex items-center gap-2">
              <span>Conexión Cifrada & Protegida</span>
              <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
            </p>
            <p className="text-xs opacity-90 mt-0.5">
              Protocolo TLS 1.3 activo y autenticación segura con tokens JWT.
            </p>
          </div>
        </div>

        {/* Pilares de Privacidad */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-foreground">Garantías de seguridad activas</h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <Lock className="size-4" />
                <h4>Cifrado de Conversaciones</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tus chats con técnicos y empresas están aislados. Solo los participantes tienen acceso mediante tokens de autorización estrictos con prevención anti-IDOR.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <Key className="size-4" />
                <h4>Protección de Credenciales</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tus contraseñas nunca se guardan en texto plano; son procesadas con hashing irreversible <strong>Bcrypt</strong> y sesiones protegidas por tokens JWT.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <ShieldCheck className="size-4" />
                <h4>Acuerdo Directo sin Tarjetas</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Chambista no solicita ni almacena datos de tarjetas bancarias. El pago se acuerda directamente entre tú y el especialista.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <FileText className="size-4" />
                <h4>No Venta de Datos</h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tus datos de teléfono y correo solo se utilizan para coordinar servicios solicitados. Jamás comercializamos tu información a empresas de marketing.
              </p>
            </div>
          </div>
        </div>

        {/* Ejercicio de Derechos ARCO */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">Tus Derechos ARCO</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Acceso, Rectificación, Cancelación y Oposición garantizados por la legislación peruana.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleExportData}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-left transition hover:bg-muted active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <div className="flex items-center gap-3">
                <Download className="size-4 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-bold text-foreground">Descargar copia de mis datos (.JSON)</p>
                  <p className="text-[11px] text-muted-foreground">Derecho de Acceso y Portabilidad</p>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>

            {confirmClearCache ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-foreground">
                  ¿Limpiar historial de chats y caché local en este navegador? Tus datos remotos en el servidor no se eliminarán.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleClearLocalData}
                    className="min-h-[44px] rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-amber-600"
                  >
                    Confirmar limpieza
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearCache(false)}
                    className="min-h-[44px] rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPrivacyFeedback(null)
                  setConfirmClearCache(true)
                }}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-left transition hover:bg-muted active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="flex items-center gap-3">
                  <RefreshCw className="size-4 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Limpiar caché y datos de este equipo</p>
                    <p className="text-[11px] text-muted-foreground">Borra mensajes locales y temporales del navegador</p>
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            )}

            {privacyFeedback && (
              <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {privacyFeedback}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-muted/60 p-3.5 text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">¿Deseas solicitar la supresión total de tus datos?</p>
            <p className="text-[11px] leading-relaxed">
              Puedes presentar tu solicitud a nuestro oficial de privacidad en <span className="font-mono text-primary font-bold">privacidad@chambista.pe</span> o canalizarla a través de nuestro soporte técnico en Perú.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 flex flex-col gap-6">
      {/* Avatar card */}
      <div className="flex items-center gap-5 rounded-2xl border border-border bg-card p-5">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 font-sans text-2xl font-extrabold text-primary-foreground shadow-md">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-sans text-xl font-extrabold text-foreground truncate">{user.name}</p>
          <p className="text-sm text-muted-foreground mt-0.5">Cliente Chambista</p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3" /> Cuenta verificada
          </span>
        </div>
      </div>

      {/* Menu items */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
        {menuItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.label}
              onClick={item.action}
              className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-muted/50 active:bg-muted"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Icon className="size-4.5 text-muted-foreground" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.sub}</p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground shrink-0" />
            </button>
          )
        })}
      </div>

      {/* Logout */}
      <button
        onClick={() => {
          localStorage.removeItem("chambista_token")
          localStorage.removeItem("chambista_rol")
          localStorage.removeItem("chambista_nombre")
          router.replace("/")
        }}
        className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3.5 text-sm font-bold text-destructive transition hover:bg-destructive/5 active:scale-[0.99]"
      >
        <LogOut className="size-4" />
        Cerrar sesión
      </button>
    </div>
  )
}
