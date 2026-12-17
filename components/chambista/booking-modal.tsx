"use client"

import { useState, useEffect, useMemo } from "react"
import {
  Calendar,
  Clock,
  MapPin,
  Loader2,
  X,
  Star,
  BadgeCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  FileText,
  Zap,
  Handshake,
} from "lucide-react"
import type { Provider } from "@/lib/chambista-data"
import { createBooking } from "@/lib/api/hooks"
import { apiClient } from "@/lib/api/client"

const TIME_SLOTS = ["09:00", "11:00", "14:00", "16:00", "18:00"]

const PROBLEM_CHIPS = [
  "Diagnóstico y revisión",
  "Reparación urgente",
  "Instalación nueva",
  "Mantenimiento",
]

function formatLocalDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function BookingModal({
  provider,
  onClose,
  onSuccess,
}: {
  provider: Provider
  onClose: () => void
  onSuccess: () => void
}) {
  const datePresets = useMemo(() => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const afterTomorrow = new Date(today)
    afterTomorrow.setDate(today.getDate() + 2)
    return [
      { label: "Hoy", value: formatLocalDate(today) },
      { label: "Mañana", value: formatLocalDate(tomorrow) },
      { label: "Pasado", value: formatLocalDate(afterTomorrow) },
    ]
  }, [])

  const todayStr = datePresets[0].value
  const tomorrowStr = datePresets[1].value

  const currentTimeStr = useMemo(() => {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
  }, [])

  const allTodaySlotsPassed = TIME_SLOTS.every((slot) => slot <= currentTimeStr)

  const [fecha, setFecha] = useState(allTodaySlotsPassed ? tomorrowStr : todayStr)
  const [hora, setHora] = useState("")
  const [urgencia, setUrgencia] = useState<"normal" | "urgente">("normal")
  const [direccion, setDireccion] = useState("")
  const [problema, setProblema] = useState("")
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [blockedHours, setBlockedHours] = useState<string[]>([])

  // Fetch provider availability (booked or manually blocked hours) for selected date
  useEffect(() => {
    const pid = Number(provider.id)
    if (!Number.isFinite(pid) || pid <= 0 || !fecha) {
      setBlockedHours([])
      return
    }
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
    fetch(`${apiBase}/api/providers/${pid}/availability?fecha=${encodeURIComponent(fecha)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.blocked_hours)) {
          setBlockedHours(d.blocked_hours)
        } else {
          setBlockedHours([])
        }
      })
      .catch(() => setBlockedHours([]))
  }, [provider.id, fecha])

  // Prefill client address from profile
  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
    if (!token) return
    const fetchProfile = async () => {
      try {
        const meRes = await apiClient.get("/auth/me")
        const user = meRes.data
        if (user) {
          try {
            const profileRes = await apiClient.get("/clientes/perfil")
            const profile = profileRes.data
            if (profile) {
              const fullAddress = [profile.zona, profile.distrito, profile.provincia]
                .filter(Boolean)
                .join(", ")
              setDireccion(fullAddress || user.distrito_principal || "")
              return
            }
          } catch {
            // El cliente puede no tener perfil extendido todavía (404 esperado)
          }
          if (user.distrito_principal) {
            setDireccion(user.distrito_principal)
          }
        }
      } catch {
        // Silencioso: el usuario puede llenar la dirección manualmente
      }
    }
    fetchProfile()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const isPastSlot = (slot: string) => fecha === todayStr && slot <= currentTimeStr
  const isSlotUnavailable = (slot: string) => isPastSlot(slot) || blockedHours.includes(slot)

  const handleTimeChange = (val: string) => {
    setErrorMsg(null)
    if (fecha === todayStr && val && val < currentTimeStr) {
      setErrorMsg("Elige una hora posterior a la actual para hoy.")
      return
    }
    setHora(val)
  }

  const handleAppendChip = (chip: string) => {
    setProblema((prev) => {
      const clean = prev.trim()
      if (!clean) return `${chip}: `
      if (clean.toLowerCase().includes(chip.toLowerCase())) return prev
      return `${clean}. ${chip}`
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!fecha || !hora) {
      setErrorMsg("Selecciona una fecha y una hora para coordinar la visita.")
      return
    }
    if (fecha === todayStr && hora < currentTimeStr) {
      setErrorMsg("La hora elegida ya pasó. Selecciona un horario disponible.")
      return
    }
    if (!direccion.trim()) {
      setErrorMsg("Ingresa la dirección donde se realizará el servicio.")
      return
    }
    if (!problema.trim()) {
      setErrorMsg("Cuéntanos brevemente qué necesitas reparar o instalar.")
      return
    }

    setLoading(true)

    try {
      const meRes = await apiClient.get("/auth/me")
      const clienteId = meRes.data?.id
      const clienteNombre = meRes.data?.nombre || "Cliente"

      if (!clienteId) {
        setErrorMsg("No se pudo identificar tu cuenta. Inicia sesión nuevamente.")
        setLoading(false)
        return
      }

      const servicioLabel =
        (provider as any).categoryName || (provider as any).trade || "Servicio General"
      const descripcionFinal =
        urgencia === "urgente" ? `[URGENTE] ${problema.trim()}` : problema.trim()

      const payload = {
        cliente_id: clienteId,
        provider_id: parseInt(provider.id),
        servicio: servicioLabel,
        fecha,
        hora,
        direccion: direccion.trim(),
        descripcion: descripcionFinal,
      }

      // 1. Create DB booking
      await createBooking(payload)

      // 2. Open chat conversation and post structured request card
      try {
        const token =
          typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
        const authHeaders: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {}
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

        const convRes = await fetch(`${apiBase}/api/chat/conversaciones`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({
            cliente_username: clienteNombre,
            prestador_id: provider.id,
            prestador_nombre: provider.name,
            prestador_categoria: servicioLabel,
          }),
        })

        if (convRes.ok) {
          const conv = await convRes.json()
          const cardMessage = `[TARJETA_SOLICITUD]
🛠️ Servicio: ${servicioLabel}
📅 Fecha: ${fecha}
⏰ Hora: ${hora}
📍 Dirección: ${direccion.trim()}
📝 Problema: ${descripcionFinal}
💰 Estado: Nueva Solicitud (Pendiente de aprobación)`

          await fetch(`${apiBase}/api/chat/conversaciones/${conv.id}/mensajes`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders },
            body: JSON.stringify({
              texto: cardMessage,
              remitente: "cliente",
            }),
          })
        }
      } catch (errChat) {
        console.error("Error creating chat card message:", errChat)
      }

      setConfirmed(true)
      window.setTimeout(() => {
        onSuccess()
      }, 1150)
    } catch (err: any) {
      const detail = err?.response?.data?.detail
      setErrorMsg(
        typeof detail === "string"
          ? detail
          : "No pudimos procesar tu solicitud. Intenta nuevamente en unos segundos."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Solicitar servicio a ${provider.name}`}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-background shadow-2xl border border-border/80 animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Celeste Accent Bar (Logo Checkmark Color) */}
        <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#08F6DA] via-[#00DCE1] to-[#00B6CE]" />

        {confirmed ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#08F6DA] to-[#00B6CE] text-white shadow-lg shadow-[#00DCE1]/25 mb-4">
              <CheckCircle2 className="size-9 stroke-[2.5]" />
            </div>
            <h3 className="font-sans text-xl font-extrabold text-foreground">
              ¡Solicitud enviada!
            </h3>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-xs">
              <strong>{provider.name}</strong> recibió los detalles de tu visita para el{" "}
              <span className="font-semibold text-foreground">{fecha}</span> a las{" "}
              <span className="font-semibold text-foreground">{hora}</span>.
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between px-5 pt-4 pb-3 border-b border-border/60">
              <div>
                <h3 className="font-sans text-lg font-extrabold text-foreground leading-tight">
                  Solicitar servicio
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Coordina fecha, hora y detalles con el técnico
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form
              noValidate
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4 [scrollbar-width:thin]"
            >
              {/* Provider Mini-Card */}
              <div className="flex items-center gap-3 rounded-2xl border border-[#00DCE1]/35 bg-[#00DCE1]/[0.06] p-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#FFA726] to-[#FF6B00] shadow-xs">
                  <img
                    src={provider.photo || "/placeholder.svg"}
                    alt={provider.name}
                    className="size-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="truncate font-sans text-sm font-extrabold text-foreground">
                      {provider.name}
                    </p>
                    <BadgeCheck className="size-4 shrink-0 text-[#00B6CE]" />
                  </div>
                  <p className="truncate text-xs font-semibold text-primary">
                    {(provider as any).categoryName || (provider as any).trade || "Especialista"}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      {typeof provider.rating === "number" ? provider.rating.toFixed(1) : "4.8"}
                    </span>
                    <span>•</span>
                    <span>Desde S/ {provider.priceFrom || 50}</span>
                  </div>
                </div>
              </div>

              {/* Urgency Switcher */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Zap className="size-3.5 text-primary" /> Prioridad de atención
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUrgencia("normal")}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      urgencia === "normal"
                        ? "border-[#00B6CE] bg-[#00DCE1]/12 text-foreground shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:border-border/80"
                    }`}
                  >
                    Visita programada
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUrgencia("urgente")
                      setFecha(todayStr)
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      urgencia === "urgente"
                        ? "border-primary bg-primary/12 text-primary shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <Zap className="size-3.5 text-primary" aria-hidden="true" />
                    <span>Atención urgente</span>
                  </button>
                </div>
              </div>

              {/* Date Selection with 1-tap Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-primary" /> Fecha de visita
                  </label>
                  <div className="flex gap-1">
                    {datePresets.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => {
                          setFecha(p.value)
                          setHora("")
                          setErrorMsg(null)
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          fecha === p.value
                            ? "bg-primary text-white shadow-xs"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={fecha}
                  onChange={(e) => {
                    setFecha(e.target.value)
                    setHora("")
                    setErrorMsg(null)
                  }}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3.5 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {/* Time Slots + Custom Picker */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-primary" /> Hora aproximada
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {TIME_SLOTS.map((slot) => {
                    const disabled = isSlotUnavailable(slot)
                    const isBlockedByProvider = blockedHours.includes(slot)
                    const active = hora === slot
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={disabled}
                        title={isBlockedByProvider ? "Horario ocupado o bloqueado por el técnico" : undefined}
                        onClick={() => handleTimeChange(slot)}
                        className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                          disabled
                            ? "border-border/50 bg-muted/50 text-muted-foreground/40 cursor-not-allowed"
                            : active
                              ? "border-primary bg-primary text-white shadow-xs"
                              : "border-border bg-card text-foreground hover:border-primary/50"
                        }`}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
                <input
                  type="time"
                  required
                  value={hora}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3.5 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" /> Dirección del servicio
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Av. Ejército 420, Yanahuara (ref. frente al parque)"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {/* Problem Description + Quick Chips */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <FileText className="size-3.5 text-primary" /> Descripción del problema
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PROBLEM_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAppendChip(chip)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-semibold text-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                    >
                      <Sparkles className="size-2.5 text-primary" />
                      {chip}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe brevemente qué falla o qué trabajo necesitas..."
                  value={problema}
                  onChange={(e) => setProblema(e.target.value)}
                  className="w-full resize-none rounded-xl border border-input bg-card p-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {/* Direct Payment Standby Info */}
              <div className="flex items-start gap-2.5 rounded-xl border border-[#00B6CE]/25 bg-[#00DCE1]/[0.07] px-3 py-2.5 text-[11px] text-foreground/85">
                <Handshake className="size-4 shrink-0 text-[#00A8C2] mt-0.5" />
                <span>
                  <strong>Visita desde S/ {provider.priceFrom || 50}:</strong> coordinas el presupuesto final y el pago
                  directamente con el técnico al finalizar el trabajo.
                </span>
              </div>

              {/* Inline Error */}
              {errorMsg && (
                <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2.5 pt-1 pb-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="min-h-[44px] flex-1 rounded-xl border border-border bg-card py-2.5 text-sm font-bold text-foreground transition hover:bg-muted active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] flex-[1.3] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9E00] to-[#FF6B00] py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#FF7A00]/25 transition hover:opacity-95 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <span>Confirmar solicitud</span>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
