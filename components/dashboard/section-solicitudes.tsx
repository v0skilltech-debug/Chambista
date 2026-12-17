"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { MapPin, CalendarDays, User, Loader2, AlertCircle, CheckCircle2, MessageCircle } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useQueryClient } from "@tanstack/react-query"
import { useProviderDashboard, updateBookingStatus } from "@/lib/api/hooks"
import { ESTADO_LABEL, ESTADO_STYLE, formatCurrency, type EstadoSolicitud } from "@/lib/dashboard-data"

const filters: { value: EstadoSolicitud | "todas"; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "nueva", label: "Nuevas" },
  { value: "pendiente", label: "Pendientes" },
  { value: "programada", label: "Programadas" },
  { value: "completada", label: "Completadas" },
  { value: "rechazada", label: "Rechazadas" },
  { value: "cancelada", label: "Canceladas" },
]

export function SectionSolicitudes() {
  const [filter, setFilter] = useState<EstadoSolicitud | "todas">("todas")
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const [confirmRejectId, setConfirmRejectId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null)
  const { data, isLoading, isError } = useProviderDashboard()
  const queryClient = useQueryClient()

  if (isLoading) return <div className="p-8 text-center text-muted-foreground animate-pulse">Cargando solicitudes...</div>
  if (isError || !data) return <div className="p-8 text-center text-destructive">Error al cargar datos. Asegúrate de tener el backend corriendo.</div>

  const SOLICITUDES = data.solicitudes
  const filtered = filter === "todas" ? SOLICITUDES : SOLICITUDES.filter((r) => r.estado === filter)

  const handleAccept = async (reqId: number) => {
    setLoadingId(reqId)
    setFeedback(null)
    try {
      await updateBookingStatus(reqId, "programada")
      await queryClient.invalidateQueries({ queryKey: ["providerDashboard"] })
      setFeedback({ type: "success", text: "¡Solicitud aceptada y programada!" })
    } catch {
      setFeedback({ type: "error", text: "Error al aceptar la solicitud. Intenta nuevamente." })
    } finally {
      setLoadingId(null)
    }
  }

  const handleReject = async (reqId: number) => {
    setLoadingId(reqId)
    setFeedback(null)
    try {
      await updateBookingStatus(reqId, "rechazada")
      setConfirmRejectId(null)
      await queryClient.invalidateQueries({ queryKey: ["providerDashboard"] })
      setFeedback({ type: "info", text: "La solicitud fue marcada como rechazada." })
    } catch {
      setFeedback({ type: "error", text: "Error al rechazar la solicitud. Intenta nuevamente." })
    } finally {
      setLoadingId(null)
    }
  }

  const handleTransition = async (reqId: number, nextState: string, okText: string) => {
    setLoadingId(reqId)
    setFeedback(null)
    try {
      await updateBookingStatus(reqId, nextState)
      await queryClient.invalidateQueries({ queryKey: ["providerDashboard"] })
      setFeedback({ type: "success", text: okText })
    } catch {
      setFeedback({ type: "error", text: "No se pudo actualizar el estado de la solicitud." })
    } finally {
      setLoadingId(null)
    }
  }

  const handleMessageClient = (req: any) => {
    const rawPhone = req.telefono ? String(req.telefono).replace(/\D/g, "") : ""
    if (rawPhone) {
      const phone = rawPhone.startsWith("51") ? rawPhone : `51${rawPhone}`
      const text = encodeURIComponent(
        `Hola ${req.cliente}, me comunico desde Chambista sobre tu solicitud: "${req.servicio}".`
      )
      window.open(`https://wa.me/${phone}?text=${text}`, "_blank")
      return
    }
    setFeedback({
      type: "info",
      text: `El cliente ${req.cliente} no registró teléfono directo. Puedes coordinar desde la sección Chats del portal.`,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Solicitudes de trabajo</h2>
        <p className="text-sm text-muted-foreground">Revisa y responde las solicitudes de tus clientes.</p>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-primary/30 bg-primary/10 text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.type === "info" && feedback.text.includes("Chats") && (
            <Link
              href="/cliente?tab=chats"
              className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Ir a Chats
            </Link>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`min-h-[44px] sm:min-h-9 rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              filter === f.value
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground/90 hover:bg-secondary/80"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {filtered.map((req) => (
          <Card key={req.id} className="flex flex-col gap-4 border-border/60 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-lg font-semibold text-foreground">{req.servicio}</h3>
                  <Badge variant="outline" className={ESTADO_STYLE[req.estado as EstadoSolicitud]}>
                    {ESTADO_LABEL[req.estado as EstadoSolicitud] || req.estado}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <User className="size-4" />
                  <span>{req.cliente}</span>
                </div>
              </div>
              <div className="flex flex-col sm:items-end">
                <span className="text-xs text-muted-foreground">Precio estimado</span>
                <span className="font-heading text-xl font-bold text-foreground">
                  {formatCurrency(req.precioEstimado)}
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-foreground/90">{req.descripcion}</p>

            {req.fotos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {req.fotos.map((foto: string, i: number) => (
                  <Image
                    key={i}
                    src={foto || "/placeholder.svg"}
                    alt={`Foto ${i + 1} de ${req.servicio}`}
                    width={96}
                    height={96}
                    className="size-24 shrink-0 rounded-lg object-cover"
                  />
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <MapPin className="size-4" />
                <span>{req.direccion}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CalendarDays className="size-4" />
                <span>{req.fecha}</span>
              </div>
            </div>

            {(req.estado === "nueva" || req.estado === "pendiente") && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  size="sm"
                  disabled={loadingId === req.id}
                  onClick={() => handleAccept(req.id)}
                >
                  {loadingId === req.id && <Loader2 className="size-3.5 animate-spin" />}
                  Aceptar solicitud
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleMessageClient(req)}
                >
                  <MessageCircle className="size-3.5" />
                  Enviar mensaje
                </Button>
                {confirmRejectId === req.id ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={loadingId === req.id}
                      onClick={() => handleReject(req.id)}
                    >
                      Confirmar rechazo
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={loadingId === req.id}
                      onClick={() => setConfirmRejectId(null)}
                    >
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground"
                    disabled={loadingId === req.id}
                    onClick={() => setConfirmRejectId(req.id)}
                  >
                    Rechazar
                  </Button>
                )}
              </div>
            )}
            {(req.estado === "programada" || req.estado === "en camino") && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  size="sm"
                  disabled={loadingId === req.id}
                  onClick={() => handleTransition(req.id, "iniciado", "Trabajo marcado como iniciado.")}
                >
                  {loadingId === req.id && <Loader2 className="size-3.5 animate-spin" />}
                  Iniciar trabajo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleMessageClient(req)}
                >
                  <MessageCircle className="size-3.5" />
                  Enviar mensaje
                </Button>
              </div>
            )}

            {req.estado === "iniciado" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  size="sm"
                  disabled={loadingId === req.id}
                  onClick={() =>
                    handleTransition(
                      req.id,
                      "pendiente_confirmacion",
                      "Trabajo finalizado. Esperando confirmación del cliente."
                    )
                  }
                >
                  {loadingId === req.id && <Loader2 className="size-3.5 animate-spin" />}
                  Finalizar trabajo
                </Button>
              </div>
            )}
          </Card>
        ))}

        {filtered.length === 0 && (
          <Card className="flex flex-col items-center gap-2 border-dashed border-border py-12 text-center">
            <p className="text-sm text-muted-foreground">No hay solicitudes en esta categoría.</p>
          </Card>
        )}
      </div>
    </div>
  )
}
