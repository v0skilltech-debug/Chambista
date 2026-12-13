'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Inbox,
  CalendarDays,
  Star,
  LogOut,
  Menu,
  Bell,
  CheckCheck,
  X,
  UserCheck,
} from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { ChambistaLogo } from '@/components/chambista-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { apiClient } from '@/lib/api/client'
import { useProviderDashboard, useNotifications } from '@/lib/api/hooks'
import { SectionResumen } from './section-resumen'
import { SectionSolicitudes } from './section-solicitudes'
import { SectionAgenda } from './section-agenda'
import { SectionResenas } from './section-resenas'

type Section = 'resumen' | 'solicitudes' | 'agenda' | 'resenas'

const NAV: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'solicitudes', label: 'Solicitudes', icon: Inbox },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'resenas', label: 'Reseñas', icon: Star },
]

const TITULOS: Record<Section, string> = {
  resumen: 'Resumen',
  solicitudes: 'Solicitudes de trabajo',
  agenda: 'Mi agenda',
  resenas: 'Reseñas recibidas',
}

export function DashboardShell() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [section, setSection] = useState<Section>('resumen')
  const [mobileNav, setMobileNav] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [newRequestsNotice, setNewRequestsNotice] = useState<string | null>(null)

  const { data } = useProviderDashboard()
  const { data: notifications = [], isLoading: loadingNotifs } = useNotifications()

  const nuevas = data ? data.solicitudes.filter((s: any) => s.estado === 'nueva').length : 0
  const unreadNotifs = notifications.filter((n: any) => !n.read).length
  const badgeCount = unreadNotifs || nuevas
  const perfilNombre = data ? data.perfil.nombre : "Cargando..."
  const perfilOficio = data ? "Proveedor" : ""

  const [prevNuevas, setPrevNuevas] = useState(0)

  useEffect(() => {
    if (nuevas > prevNuevas && prevNuevas !== 0) {
      setNewRequestsNotice(`Tienes ${nuevas - prevNuevas} nueva(s) solicitud(es) de trabajo.`)
    }
    setPrevNuevas(nuevas)
  }, [nuevas, prevNuevas])

  useEffect(() => {
    if (!showNotifs) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNotifs(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showNotifs])

  const handleLogout = () => {
    localStorage.removeItem("chambista_token")
    localStorage.removeItem("chambista_rol")
    localStorage.removeItem("chambista_nombre")
    localStorage.removeItem("chambista_proveedor_registrado")
    router.push('/')
  }

  const handleMarkAllRead = async () => {
    try {
      await apiClient.patch('/notifications/mark-all-read', {})
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    } catch {
      // ignore if offline
    }
  }

  const NavList = (
    <nav aria-label="Navegación de proveedor" className="flex flex-col gap-1">
      {NAV.map((item) => {
        const Icon = item.icon
        const active = section === item.id
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              setSection(item.id)
              setMobileNav(false)
            }}
            className={cn(
              'flex min-h-[44px] sm:min-h-10 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {item.label}
            {item.id === 'solicitudes' && nuevas > 0 && (
              <Badge
                className={cn(
                  'ml-auto',
                  active ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground',
                )}
              >
                {nuevas}
              </Badge>
            )}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-dvh bg-muted/25 lg:flex">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card p-4 shadow-xs lg:flex">
        <div className="px-2 py-2">
          <ChambistaLogo />
        </div>
        <div className="mt-6 flex-1 space-y-4">
          {NavList}
          <div className="border-t border-border/60 pt-3">
            <button
              type="button"
              onClick={() => router.push('/cliente')}
              className="flex min-h-[40px] w-full items-center gap-3 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs font-bold text-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <UserCheck className="size-4 text-primary" aria-hidden="true" />
              <span>Ir al Portal Cliente</span>
            </button>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback className="bg-gradient-to-br from-[#FFA726] to-[#FF6B00] text-xs font-extrabold text-white">
                {perfilNombre.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{perfilNombre}</p>
              <p className="truncate text-xs text-muted-foreground">{perfilOficio}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2 w-full justify-start gap-2 text-muted-foreground"
            onClick={handleLogout}
          >
            <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b bg-background/95 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileNav((v) => !v)}
              aria-label={mobileNav ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileNav}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
            <div className="lg:hidden">
              <ChambistaLogo showText={false} />
            </div>
            <h1 className="font-heading text-lg font-bold text-foreground lg:text-xl">
              {TITULOS[section]}
            </h1>
          </div>
          <div className="relative flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Notificaciones"
              aria-expanded={showNotifs}
              onClick={() => setShowNotifs((v) => !v)}
              className="relative bg-transparent"
            >
              <Bell className="size-5" aria-hidden="true" />
              {badgeCount > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary animate-pulse" />}
            </Button>
            <Avatar className="size-9 lg:hidden">
              <AvatarFallback className="bg-gradient-to-br from-[#FFA726] to-[#FF6B00] text-xs font-extrabold text-white">
                {perfilNombre.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            {showNotifs && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  aria-hidden="true"
                  onClick={() => setShowNotifs(false)}
                />
                <div
                  role="dialog"
                  aria-label="Panel de notificaciones"
                  className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-3 shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                    <span className="text-sm font-bold text-foreground">Notificaciones</span>
                    <div className="flex items-center gap-1">
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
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
                  {loadingNotifs ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">Cargando notificaciones...</p>
                  ) : notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">No tienes notificaciones nuevas.</p>
                  ) : (
                    <ul className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.slice(0, 6).map((n: any) => (
                        <li
                          key={n.id}
                          className={cn(
                            'rounded-xl border p-2.5 text-xs',
                            n.read ? 'border-border/50 bg-background text-muted-foreground' : 'border-primary/30 bg-primary/5 text-foreground',
                          )}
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

        {/* Mobile nav drawer with backdrop & logout */}
        {mobileNav && (
          <>
            <div
              className="fixed inset-0 z-20 bg-black/25 lg:hidden"
              aria-hidden="true"
              onClick={() => setMobileNav(false)}
            />
            <div className="relative z-30 border-b bg-card p-4 shadow-md lg:hidden space-y-4">
              {NavList}
              <div className="border-t border-border pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-gradient-to-br from-[#FFA726] to-[#FF6B00] text-xs font-extrabold text-white">
                      {perfilNombre.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{perfilNombre}</p>
                    <p className="truncate text-xs text-muted-foreground">{perfilOficio}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => router.push('/cliente')}
                    className="gap-1.5"
                  >
                    <UserCheck className="size-4 text-primary" aria-hidden="true" />
                    Cliente
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Salir
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}

        <main className="flex-1 px-4 py-6 lg:px-8">
          {newRequestsNotice && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-foreground"
            >
              <span>{newRequestsNotice}</span>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setNewRequestsNotice(null)}
                className="flex size-8 items-center justify-center rounded-lg hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {section === 'resumen' && <SectionResumen onNavigate={setSection} />}
          {section === 'solicitudes' && <SectionSolicitudes />}
          {section === 'agenda' && <SectionAgenda />}
          {section === 'resenas' && <SectionResenas />}
        </main>
      </div>
    </div>
  )
}

export type { Section }
