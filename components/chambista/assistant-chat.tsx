"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Sparkles,
  Send,
  User as UserIcon,
  Paperclip,
  X,
  RotateCcw,
  ShieldCheck,
  Zap,
  Droplets,
  Paintbrush,
  Snowflake,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Camera,
  Mic,
  MicOff,
  History,
  Trash2,
  Clock,
} from "lucide-react"
import { matchCategory, type Provider } from "@/lib/chambista-data"
import { ChambistaLogoAvatar, type LogoAvatarState } from "./chambista-logo-avatar"
import { ProviderCard } from "./provider-card"

type SolutionStep = {
  paso: number
  titulo: string
  descripcion: string
}

type DiagnosticData = {
  intent?: string | null
  categoria?: string | null
  categorias_secundarias?: string[]
  urgencia?: "alta" | "media" | "baja" | null
  problema?: string | null
  distrito?: string | null
  recomendacion?: string | null
  pasos_solucion?: SolutionStep[]
  antecedente_misma_categoria?: string | null
  blocked?: boolean
}

type AIHistoryItem = {
  id: number | string
  consulta: string
  categoria?: string | null
  distrito?: string | null
  urgencia?: string | null
  created_at: string
  days_remaining?: number
  localOnly?: boolean
}

const AI_HISTORY_LOCAL_KEY = "chambista_ai_history_local"
const RETENTION_MS = 60 * 24 * 60 * 60 * 1000

const NON_DIAGNOSTIC_INTENTS = new Set([
  "saludo",
  "consulta_plataforma",
  "aclaracion",
  "fuera_de_dominio",
  "bloqueado",
])

type Message = {
  id: string
  role: "assistant" | "user"
  text: string
  image?: string // Base64
  providers?: Provider[]
  diagnostic?: DiagnosticData
  quickReplies?: string[]
  timestamp?: string
}

const suggestions = [
  { label: "Fuga de agua en el baño", icon: Droplets, category: "gasfiteria" },
  { label: "Se fue la luz en la cocina", icon: Zap, category: "electricidad" },
  { label: "Limpieza profunda", icon: Sparkles, category: "limpieza" },
  { label: "Lavadora no enciende", icon: Snowflake, category: "refrigeracion" },
  { label: "Cerradura trabada", icon: KeyRound, category: "cerrajeria" },
  { label: "Pintar paredes", icon: Paintbrush, category: "pintura" },
]

import { EMPRESAS_LIST, type EmpresaData } from "@/lib/empresas-data"

let counter = 0
const uid = () => `m_${Date.now()}_${counter++}`

function getLocalCategoryFallbackSteps(cat?: string | null): SolutionStep[] {
  const c = (cat || "").toLowerCase()
  if (
    c.includes("electr") ||
    c.includes("luz") ||
    c.includes("foco") ||
    c.includes("ilumin") ||
    c.includes("enchufe") ||
    c.includes("corto")
  ) {
    return [
      {
        paso: 1,
        titulo: "Corte preventivo",
        descripcion: "Bajar la llave termomagnética del sector para evitar sobrecargas o riesgo de choque eléctrico.",
      },
      {
        paso: 2,
        titulo: "Aislamiento e inspección visual",
        descripcion: "Desconectar artefactos sensibles y no manipular cables o enchufes con signos de recalentamiento.",
      },
      {
        paso: 3,
        titulo: "Solución técnica certificada",
        descripcion: "Un electricista calificado corregirá falsos contactos y reemplazará cableado dañado con garantía.",
      },
    ]
  }
  if (c.includes("gasfit") || c.includes("plom") || c.includes("agua") || c.includes("fuga") || c.includes("caño")) {
    return [
      {
        paso: 1,
        titulo: "Cierre de suministro de agua",
        descripcion: "Cerrar de inmediato la llave de paso principal para detener la filtración o inundación.",
      },
      {
        paso: 2,
        titulo: "Detección del origen",
        descripcion: "Secar el área circundante para verificar si la fuga viene de un empaque, rosca o rotura de tubo.",
      },
      {
        paso: 3,
        titulo: "Sustitución y sellado hermético",
        descripcion: "El gasfitero colocará teflón de alta densidad, empaques nuevos o soldadura termofusión.",
      },
    ]
  }
  if (c.includes("cerraj") || c.includes("llav") || c.includes("chapa") || c.includes("puerta")) {
    return [
      {
        paso: 1,
        titulo: "No forzar el cilindro",
        descripcion: "Evitar girar llaves trabadas o usar pinzas improvisadas para no quebrar la llave dentro.",
      },
      {
        paso: 2,
        titulo: "Comprobación de holgura",
        descripcion: "Empujar suavemente la puerta hacia el marco para confirmar si el pestillo está trabado por desnivel.",
      },
      {
        paso: 3,
        titulo: "Apertura técnica especializada",
        descripcion: "El cerrajero realizará apertura técnica no destructiva o cambio de bombín de seguridad.",
      },
    ]
  }
  if (c.includes("refrig") || c.includes("lavad") || c.includes("clima") || c.includes("cocina")) {
    return [
      {
        paso: 1,
        titulo: "Desconexión segura",
        descripcion: "Desconectar el artefacto si detectas chispas, olor a quemado o ruido excesivo.",
      },
      {
        paso: 2,
        titulo: "Revisión de filtros y drenaje",
        descripcion: "Verificar que las mangueras no estén estranguladas y que no haya obstrucción de pelusas o sarro.",
      },
      {
        paso: 3,
        titulo: "Diagnóstico especializado",
        descripcion: "El técnico revisará placa electrónica, sensores o carga de gas para dejarlo 100% operativo.",
      },
    ]
  }
  if (c.includes("limp") || c.includes("desinfec") || c.includes("fumig")) {
    return [
      {
        paso: 1,
        titulo: "Despeje de ambientes",
        descripcion: "Retirar objetos personales y despejar las superficies para un trabajo ágil y profundo.",
      },
      {
        paso: 2,
        titulo: "Ventilación previa",
        descripcion: "Abrir ventanas y priorizar las áreas con sarro, grasa o manchas difíciles.",
      },
      {
        paso: 3,
        titulo: "Limpieza profesional integral",
        descripcion: "El equipo aplicará productos biodegradables y maquinaria especializada con total garantía.",
      },
    ]
  }
  return [
    {
      paso: 1,
      titulo: "Medida inmediata de prevención",
      descripcion: "Aislar la zona afectada y evitar manipular instalaciones sin el equipo de protección adecuado.",
    },
    {
      paso: 2,
      titulo: "Evaluación visual del síntoma",
      descripcion: "Identificar ruidos, marcas o comportamientos anómalos para informárselos al técnico.",
    },
    {
      paso: 3,
      titulo: "Solución técnica recomendada",
      descripcion: "El profesional seleccionado ejecutará la labor con materiales adecuados y garantía de servicio.",
    },
  ]
}

function SolutionStepsCard({ steps }: { steps: SolutionStep[] }) {
  if (!steps || steps.length === 0) return null

  const getStepIcon = (index: number) => {
    switch (index) {
      case 0:
        return <AlertTriangle className="size-3.5 text-amber-500" />
      case 1:
        return <CheckCircle2 className="size-3.5 text-primary" />
      case 2:
      default:
        return <Wrench className="size-3.5 text-emerald-500" />
    }
  }

  const getStepBadgeColor = (index: number) => {
    switch (index) {
      case 0:
        return "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30"
      case 1:
        return "bg-primary/15 text-primary border-primary/30"
      case 2:
      default:
        return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30"
    }
  }

  return (
    <div className="mt-3 w-full rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-xs space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between pb-1.5 border-b border-border/60">
        <span className="font-sans text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
          <Wrench className="size-3.5 text-primary" />
          3 Pasos Sugeridos
        </span>
        <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-md">
          Guía rápida
        </span>
      </div>

      {/* 3 Step Cards */}
      <div className="grid gap-2 sm:grid-cols-1">
        {steps.slice(0, 3).map((s, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/50 p-3"
          >
            {/* Step number avatar */}
            <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background font-extrabold text-xs mt-0.5">
              {s.paso || idx + 1}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${getStepBadgeColor(idx)}`}>
                  {getStepIcon(idx)}
                  <span>Paso {s.paso || idx + 1}</span>
                </span>
                <h4 className="font-sans text-xs sm:text-sm font-bold text-foreground">
                  {s.titulo}
                </h4>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed pt-0.5">
                {s.descripcion}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AssistantChat({
  initialCategory,
  initialQuery,
  onSelectProvider,
  onMessageProvider,
}: {
  initialCategory?: string | null
  initialQuery?: string | null
  onSelectProvider: (p: Provider) => void
  onMessageProvider?: (p: Provider) => void
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Avatar animation lifecycle: short thinking -> success transition + 20s inactivity sleep
  const [transitionPhase, setTransitionPhase] = useState<"thinking" | "success" | null>(null)
  const [isSleeping, setIsSleeping] = useState(false)
  const [showHistoryTab, setShowHistoryTab] = useState(false)
  const [historyItems, setHistoryItems] = useState<AIHistoryItem[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const mountedRef = useRef(true)

  // Microphone / Web Speech API state
  const [isListening, setIsListening] = useState(false)
  const [voiceTranscript, setVoiceTranscript] = useState("")
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)
  const transcriptRef = useRef("")
  const cancelledMicRef = useRef(false)
  const imageBase64Ref = useRef<string | null>(null)
  imageBase64Ref.current = imageBase64
  const sendRef = useRef<(text: string, base64?: string | null) => Promise<void>>(async () => {})

  const sectionRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastCategoryRef = useRef<string | null>(null)
  const lastQueryRef = useRef<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadLocalHistory = useCallback((): AIHistoryItem[] => {
    if (typeof window === "undefined") return []
    try {
      const raw = localStorage.getItem(AI_HISTORY_LOCAL_KEY)
      if (!raw) return []
      const parsed: AIHistoryItem[] = JSON.parse(raw)
      const now = Date.now()
      const valid = parsed.filter((item) => {
        const ts = new Date(item.created_at).getTime()
        return !Number.isNaN(ts) && now - ts < RETENTION_MS
      }).map((item) => {
        const ts = new Date(item.created_at).getTime()
        const daysLeft = Math.max(0, Math.ceil((RETENTION_MS - (now - ts)) / (24 * 60 * 60 * 1000)))
        return { ...item, days_remaining: daysLeft, localOnly: true }
      })
      localStorage.setItem(AI_HISTORY_LOCAL_KEY, JSON.stringify(valid.slice(0, 30)))
      return valid
    } catch {
      return []
    }
  }, [])

  const loadAIHistory = useCallback(async () => {
    setLoadingHistory(true)
    const token = typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
    if (!token) {
      setHistoryItems(loadLocalHistory())
      setLoadingHistory(false)
      return
    }
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
        ? `${process.env.NEXT_PUBLIC_API_URL}/api`
        : "/api"
      const res = await fetch(`${API_URL}/ai/history`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setHistoryItems(Array.isArray(data) ? data : [])
      } else {
        setHistoryItems(loadLocalHistory())
      }
    } catch {
      setHistoryItems(loadLocalHistory())
    } finally {
      if (mountedRef.current) setLoadingHistory(false)
    }
  }, [loadLocalHistory])

  const deleteHistoryItem = useCallback(async (id: number | string, localOnly?: boolean) => {
    setHistoryItems((prev) => prev.filter((item) => item.id !== id))
    if (localOnly) {
      try {
        const raw = localStorage.getItem(AI_HISTORY_LOCAL_KEY)
        if (raw) {
          const next = (JSON.parse(raw) as AIHistoryItem[]).filter((x) => x.id !== id)
          localStorage.setItem(AI_HISTORY_LOCAL_KEY, JSON.stringify(next))
        }
      } catch {}
      return
    }
    const token = typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
    if (!token) return
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
        ? `${process.env.NEXT_PUBLIC_API_URL}/api`
        : "/api"
      await fetch(`${API_URL}/ai/history/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch {}
  }, [])

  // Inactivity detector: after 20s with no interaction on idle screen, avatar goes to sleep
  useEffect(() => {
    const canSleep =
      messages.length === 0 &&
      !isLoading &&
      transitionPhase === null &&
      !isListening &&
      input.trim().length === 0

    if (!canSleep) {
      setIsSleeping(false)
      return
    }

    let sleepTimer: number | null = null

    const armTimer = () => {
      if (sleepTimer !== null) window.clearTimeout(sleepTimer)
      sleepTimer = window.setTimeout(() => {
        if (!mountedRef.current) return
        // Only sleep if Buscar view is actually visible on screen
        const el = sectionRef.current
        if (el && el.getBoundingClientRect().width > 0) {
          setIsSleeping(true)
        }
      }, 20000)
    }

    const handleActivity = () => {
      setIsSleeping(false)
      armTimer()
    }

    armTimer()

    window.addEventListener("pointermove", handleActivity, { passive: true })
    window.addEventListener("pointerdown", handleActivity, { passive: true })
    window.addEventListener("keydown", handleActivity, { passive: true })
    window.addEventListener("touchstart", handleActivity, { passive: true })
    window.addEventListener("wheel", handleActivity, { passive: true })

    return () => {
      if (sleepTimer !== null) window.clearTimeout(sleepTimer)
      window.removeEventListener("pointermove", handleActivity)
      window.removeEventListener("pointerdown", handleActivity)
      window.removeEventListener("keydown", handleActivity)
      window.removeEventListener("touchstart", handleActivity)
      window.removeEventListener("wheel", handleActivity)
    }
  }, [messages.length, isLoading, transitionPhase, isListening, input])

  const stopListening = useCallback((cancel = false) => {
    cancelledMicRef.current = cancel
    if (recognitionRef.current) {
      try {
        if (cancel) recognitionRef.current.abort()
        else recognitionRef.current.stop()
      } catch {
        // ignore if already stopped
      }
    }
    if (cancel) {
      setIsListening(false)
      setVoiceTranscript("")
      transcriptRef.current = ""
    }
  }, [])

  const toggleMicrophone = useCallback(() => {
    setVoiceError(null)
    setIsSleeping(false)

    if (isListening) {
      stopListening(false)
      return
    }

    if (typeof window === "undefined") return
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRecognitionAPI) {
      setVoiceError(
        "Tu navegador no soporta dictado por voz. Prueba en Chrome o Edge, o escribe tu consulta abajo."
      )
      return
    }

    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = "es-PE"
      recognition.interimResults = true
      recognition.continuous = false
      recognition.maxAlternatives = 1

      transcriptRef.current = ""
      cancelledMicRef.current = false
      setVoiceTranscript("")

      recognition.onstart = () => {
        setIsListening(true)
        setVoiceError(null)
      }

      recognition.onresult = (event: any) => {
        let combined = ""
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript ?? ""
        }
        const clean = combined.trim()
        transcriptRef.current = clean
        setVoiceTranscript(clean)
      }

      recognition.onerror = (event: any) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError("Permiso de micrófono denegado. Actívalo en tu navegador para dictar tu solicitud.")
        } else if (event.error === "no-speech") {
          setVoiceError("No se detectó voz. Intenta hablar un poco más cerca del micrófono.")
        } else if (event.error !== "aborted") {
          setVoiceError("No se pudo capturar el audio. Puedes intentar nuevamente o escribir tu consulta.")
        }
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        const spoken = transcriptRef.current.trim()
        setVoiceTranscript("")
        transcriptRef.current = ""
        if (!cancelledMicRef.current && spoken.length > 0) {
          void sendRef.current(spoken, imageBase64Ref.current)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setVoiceError("No se pudo iniciar el micrófono. Verifica los permisos del dispositivo.")
      setIsListening(false)
    }
  }, [isListening, stopListening])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const handleResetChat = () => {
    stopListening(true)
    setMessages([])
    setInput("")
    setImageBase64(null)
    setVoiceError(null)
    setTransitionPhase(null)
    setIsSleeping(false)
  }

  useEffect(() => {
    if (initialQuery && initialQuery !== lastQueryRef.current) {
      lastQueryRef.current = initialQuery
      void sendRef.current(initialQuery, null)
    }
  }, [initialQuery])

  useEffect(() => {
    if (initialCategory && initialCategory !== lastCategoryRef.current) {
      lastCategoryRef.current = initialCategory

      const catObj = matchCategory(initialCategory)
      const catName = catObj ? catObj.label : initialCategory

      const customMessages: Record<string, string> = {
        Jardinería: "¡Excelente! Cuidar las áreas verdes es clave. He localizado a los mejores jardineros y paisajistas disponibles:",
        Gasfitería: "¡Una fuga o problema de agua requiere atención inmediata! Aquí tienes a los gasfiteros verificados más cercanos:",
        Electricidad: "¡La seguridad eléctrica es primero! Te presento a los electricistas certificados listos para emergencias e instalaciones:",
        Limpieza: "¡Nada como un espacio impecable! Aquí tienes especialistas en desinfección y limpieza profunda:",
        Carpintería: "¡Muebles a medida y acabados en madera! Conoce a los maestros carpinteros recomendados:",
        Pintura: "¡Renueva tus ambientes con acabados prolijos! Aquí tienes pintores profesionales verificados:",
      }
      const initialMessage =
        customMessages[catName] || `¡Excelente elección! Busqué a los mejores especialistas en ${catName} para ti:`

      setIsLoading(true)
      setTransitionPhase("thinking")
      const startedAt = Date.now()
      const API_URL = process.env.NEXT_PUBLIC_API_URL
        ? `${process.env.NEXT_PUBLIC_API_URL}/api`
        : "/api"

      fetch(`${API_URL}/search/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficio: catObj ? catObj.id : catName }),
      })
        .then((res) => (res.ok ? res.json() : []))
        .then(async (searchData) => {
          let matchedProviders: Provider[] = Array.isArray(searchData)
            ? searchData.map((p: any) => ({
                id: p.id.toString(),
                name: p.nombre,
                trade: p.oficios,
                categoryName: p.oficios,
                rating: p.rating,
                reviews: p.reviews,
                zone: p.zonas_atencion || "Arequipa & Perú",
                priceFrom: p.precio_desde || 50,
                photo: p.avatar,
                telefono: p.telefono,
              })).slice(0, 3)
            : []

          if (matchedProviders.length === 0) {
            const targetId = (catObj ? catObj.id : catName).toLowerCase()
            matchedProviders = EMPRESAS_LIST.filter(
              (e) =>
                (e.categoryId || "").toLowerCase() === targetId ||
                (e.categoryName || "").toLowerCase() === catName.toLowerCase()
            )
              .slice(0, 3)
              .map((e: EmpresaData) => ({
                id: e.id,
                name: e.nombre,
                trade: e.servicio || e.trade,
                categoryName: e.categoryName,
                rating: typeof e.rating === "number" ? e.rating : 4.9,
                reviews: e.reviews || 30,
                zone: e.ubicacion || e.zone || "Arequipa & Perú",
                priceFrom: e.priceFrom || 50,
                photo: e.photo || "/placeholder.svg",
                telefono: e.telefonoClean || e.telefono,
                isEmpresa: true,
                badgeText: "Empresa Verificada",
                phone: e.telefono,
                link: e.link,
              } as any))
          }

          const minThinkingLeft = Math.max(0, 1000 - (Date.now() - startedAt))
          if (minThinkingLeft > 0) {
            await new Promise((r) => window.setTimeout(r, minThinkingLeft))
          }
          if (!mountedRef.current) return

          setTransitionPhase("success")
          await new Promise((r) => window.setTimeout(r, 950))
          if (!mountedRef.current) return

          setMessages([
            {
              id: uid(),
              role: "assistant",
              text: initialMessage,
              providers: matchedProviders,
              timestamp: "Ahora",
            },
          ])
        })
        .catch((e) => {
          console.error(e)
          setMessages([
            {
              id: uid(),
              role: "assistant",
              text: `Localizando especialistas en ${catName}... Cuéntame más detalles sobre el trabajo que requieres.`,
              timestamp: "Ahora",
            },
          ])
        })
        .finally(() => {
          if (mountedRef.current) {
            setTransitionPhase(null)
            setIsLoading(false)
          }
        })
    }
  }, [initialCategory])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      })
    }
  }, [messages, isLoading])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setImageBase64(event.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const removeImage = () => {
    setImageBase64(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = ""
    }
  }

  async function send(text: string, base64: string | null = null) {
    const clean = text.trim()
    if (!clean && !base64) return

    const historyPayload = messages
      .slice(-6)
      .filter((m) => m.text && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 500),
      }))

    const userMsg: Message = {
      id: uid(),
      role: "user",
      text: clean,
      image: base64 || undefined,
      timestamp: "Ahora",
    }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    removeImage()
    setIsSleeping(false)
    setIsLoading(true)
    setTransitionPhase("thinking")
    const startedAt = Date.now()

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL
        ? `${process.env.NEXT_PUBLIC_API_URL}/api`
        : "/api"

      // 1. Analyze issue with AI (with conversation history & timeout)
      let aiData: any = null
      let clientValidationError: string | null = null
      const aiController = new AbortController()
      const aiTimeoutId = window.setTimeout(() => aiController.abort(), 18000)
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("chambista_token") : null
        const fallbackDistrito = typeof window !== "undefined" ? localStorage.getItem("chambista_distrito_default") : null
        const fallbackProvincia = typeof window !== "undefined" ? localStorage.getItem("chambista_provincia_default") : null
        const res = await fetch(`${API_URL}/ai/analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: aiController.signal,
          body: JSON.stringify({
            text: clean,
            image_base64: base64,
            history: historyPayload.length > 0 ? historyPayload : undefined,
            fallback_distrito: fallbackDistrito || undefined,
            fallback_provincia: fallbackProvincia || undefined,
          }),
        })
        if (res.ok) {
          aiData = await res.json()
        } else if (res.status === 429) {
          clientValidationError =
            "Has alcanzado el límite temporal de consultas a la IA. Por favor espera un minuto e intenta nuevamente."
        } else if (res.status === 422) {
          try {
            const errJson = await res.json()
            if (typeof errJson?.detail === "string") {
              clientValidationError = errJson.detail
            } else if (Array.isArray(errJson?.detail) && errJson.detail[0]?.msg) {
              clientValidationError = String(errJson.detail[0].msg).replace(/^Value error,\s*/i, "")
            }
          } catch {
            // ignore JSON parse error
          }
          if (!clientValidationError) {
            clientValidationError =
              "Revisa tu consulta o la imagen adjunta (solo PNG, JPEG o WebP de al menos 32×32 px)."
          }
        } else {
          console.warn(`AI endpoint respondió HTTP ${res.status}; activando fallback local seguro.`)
        }
      } catch (err) {
        console.warn("AI Backend fallback mode activo", err)
      } finally {
        window.clearTimeout(aiTimeoutId)
      }

      if (clientValidationError) {
        const minThinkingLeft = Math.max(0, 700 - (Date.now() - startedAt))
        if (minThinkingLeft > 0) {
          await new Promise((r) => window.setTimeout(r, minThinkingLeft))
        }
        if (!mountedRef.current) return
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            text: clientValidationError,
            timestamp: "Ahora",
          },
        ])
        return
      }

      // Sin heurística duplicada en frontend: si el backend no responde, pedir reintento sin adivinar oficio
      if (!aiData) {
        aiData = {
          intent: "aclaracion",
          mensaje_usuario:
            "No pude conectarme con el asistente de Chambista en este momento. Por favor intenta nuevamente en unos segundos o elige una categoría rápida desde Inicio.",
          categoria: null,
          urgencia: "baja",
          tags: [],
          distrito: null,
          pasos_solucion: [],
        }
      }

      const isNonDiagnostic = Boolean(
        aiData.blocked ||
          (aiData.intent && NON_DIAGNOSTIC_INTENTS.has(aiData.intent)) ||
          !aiData.categoria
      )

      // 2. Fetch matched providers o empresas recomendadas SOLO para diagnósticos reales
      let matchedProviders: Provider[] = []
      let isRecommendingEmpresas = false
      let hadIndependentProviders = false

      if (!isNonDiagnostic) {
        const mapApiProvider = (p: any): Provider => ({
          id: p.id.toString(),
          name: p.nombre,
          trade: p.oficios,
          categoryName: p.oficios,
          rating: p.rating,
          reviews: p.reviews,
          zone: p.zonas_atencion || "Arequipa & Perú",
          priceFrom: p.precio_desde || 50,
          photo: p.avatar,
          telefono: p.telefono,
        })

        try {
          const searchRes = await fetch(`${API_URL}/search/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              oficio: aiData.categoria,
              distrito: aiData.distrito,
              tags: aiData.tags,
              urgencia: aiData.urgencia,
            }),
          })

          if (searchRes.ok) {
            const searchData = await searchRes.json()
            if (Array.isArray(searchData) && searchData.length > 0) {
              matchedProviders = searchData.map(mapApiProvider).slice(0, 3)
            }
          }

          if (Array.isArray(aiData.categorias_secundarias) && aiData.categorias_secundarias.length > 0) {
            const secRes = await fetch(`${API_URL}/search/`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                oficio: aiData.categorias_secundarias[0],
                distrito: aiData.distrito,
              }),
            })
            if (secRes.ok) {
              const secData = await secRes.json()
              if (Array.isArray(secData) && secData.length > 0) {
                const existingIds = new Set(matchedProviders.map((m) => m.id))
                const extra = secData.map(mapApiProvider).find((p: Provider) => !existingIds.has(p.id))
                if (extra) {
                  matchedProviders = [...matchedProviders.slice(0, 2), extra]
                }
              }
            }
          }
        } catch (e) {
          console.error("Error buscando proveedores:", e)
        }

        // Si no hay técnicos independientes cercanos para esta especialidad/zona o se requieren empresas:
        hadIndependentProviders = matchedProviders.length > 0
        if (!hadIndependentProviders || aiData.recomendar_empresas) {
          isRecommendingEmpresas = true
          const norm = (s?: string | null) =>
            (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
          const catKey = norm(aiData.categoria)
          const distKey = norm(aiData.distrito)

          const exactMatches: EmpresaData[] = []
          const catMatches: EmpresaData[] = []
          const distMatches: EmpresaData[] = []

          for (const emp of EMPRESAS_LIST) {
            const cId = norm(emp.categoryId)
            const srv = norm(emp.servicio)
            const trade = norm(emp.trade)
            const ubi = norm(emp.ubicacion)
            const dist = norm(emp.district)

            const matchesCat =
              catKey.length > 0 &&
              ((cId.length > 0 && (cId.includes(catKey) || catKey.includes(cId))) ||
                srv.includes(catKey) ||
                trade.includes(catKey))
            const matchesDist =
              distKey.length > 0 && (ubi.includes(distKey) || dist.includes(distKey))

            if (matchesCat && matchesDist) {
              exactMatches.push(emp)
            } else if (matchesCat) {
              catMatches.push(emp)
            } else if (matchesDist) {
              distMatches.push(emp)
            }
          }

          const empresasPool =
            exactMatches.length > 0
              ? [...exactMatches, ...catMatches]
              : catMatches.length > 0
                ? catMatches
                : !catKey && distMatches.length > 0
                  ? distMatches
                  : !catKey
                    ? EMPRESAS_LIST
                    : []

          const mappedEmpresas: Provider[] = empresasPool.slice(0, 3).map((e: EmpresaData) => ({
            id: e.id,
            name: e.nombre,
            trade: e.servicio || e.trade,
            categoryName: e.categoryName,
            rating: typeof e.rating === "number" ? e.rating : 4.9,
            reviews: e.reviews || 30,
            zone: e.ubicacion || e.zone || "Arequipa & Perú",
            priceFrom: e.priceFrom || 50,
            photo: e.photo || "/placeholder.svg",
            telefono: e.telefonoClean || e.telefono,
            isEmpresa: true,
            badgeText: "Empresa Verificada",
            phone: e.telefono,
            link: e.link,
          } as any))

          if (!hadIndependentProviders) {
            matchedProviders = mappedEmpresas
          } else {
            matchedProviders = [...matchedProviders.slice(0, 2), mappedEmpresas[0]]
          }
        }
      }

      let aiReplyText =
        aiData.mensaje_usuario || "Aquí tienes a los especialistas calificados para solucionar tu necesidad:"

      if (!isNonDiagnostic && isRecommendingEmpresas && matchedProviders.some((p: any) => (p as any).isEmpresa)) {
        const zonaLabel = aiData.distrito ? `en ${aiData.distrito}` : "en tu zona"
        if (!aiReplyText.toLowerCase().includes("empresa")) {
          if (!hadIndependentProviders) {
            aiReplyText += `\n\nComo no disponemos de técnicos independientes directos en este momento ${zonaLabel}, te recomendamos a estas empresas y contratistas verificados con atención directa y garantía:`
          } else {
            aiReplyText += `\n\nTambién incluimos una empresa o contratista verificado con atención directa y garantía para este tipo de trabajo ${zonaLabel}:`
          }
        }
      }

      const steps = isNonDiagnostic
        ? []
        : aiData.pasos_solucion && aiData.pasos_solucion.length >= 3
          ? aiData.pasos_solucion
          : getLocalCategoryFallbackSteps(aiData.categoria || "general")

      // Keep the short thinking animation visible briefly, then celebrate with success
      const minThinkingLeft = Math.max(0, 1100 - (Date.now() - startedAt))
      if (minThinkingLeft > 0) {
        await new Promise((r) => window.setTimeout(r, minThinkingLeft))
      }
      if (!mountedRef.current) return

      setTransitionPhase("success")
      await new Promise((r) => window.setTimeout(r, 1050))
      if (!mountedRef.current) return

      if (typeof window !== "undefined" && !localStorage.getItem("chambista_token") && aiData?.intent === "diagnostico" && clean) {
        try {
          const prevLocal = loadLocalHistory()
          const nextLocal: AIHistoryItem[] = [
            {
              id: uid(),
              consulta: clean,
              categoria: aiData.categoria,
              distrito: aiData.distrito,
              urgencia: aiData.urgencia,
              created_at: new Date().toISOString(),
              days_remaining: 60,
              localOnly: true,
            },
            ...prevLocal,
          ].slice(0, 30)
          localStorage.setItem(AI_HISTORY_LOCAL_KEY, JSON.stringify(nextLocal))
        } catch {}
      }

      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          text: aiReplyText,
          providers: matchedProviders.length > 0 ? matchedProviders : undefined,
          diagnostic: {
            intent: aiData.intent,
            categoria: aiData.categoria,
            categorias_secundarias: aiData.categorias_secundarias,
            urgencia: aiData.urgencia,
            problema: clean,
            distrito: aiData.distrito,
            pasos_solucion: steps,
            antecedente_misma_categoria: aiData.antecedente_misma_categoria,
            blocked: aiData.blocked,
          },
          quickReplies: Array.isArray(aiData.quick_replies) ? aiData.quick_replies : undefined,
          timestamp: "Ahora",
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          text: "Hubo un inconveniente conectando con el servicio de IA. Sin embargo, puedes explorar directamente las categorías o ingresar una nueva consulta.",
          timestamp: "Ahora",
        },
      ])
    } finally {
      if (mountedRef.current) {
        setTransitionPhase(null)
        setIsLoading(false)
      }
    }
  }

  sendRef.current = send

  const isTyping = input.trim().length > 0
  const showCenteredStage =
    transitionPhase !== null || isListening || (messages.length === 0 && !isLoading)

  // Determine live animation state for Chambista Logo Avatar
  const stageLogoState: LogoAvatarState =
    transitionPhase === "thinking"
      ? "thinking"
      : transitionPhase === "success"
        ? "success"
        : isListening
          ? "listening"
          : isTyping
            ? "typing"
            : isSleeping
              ? "sleep"
              : "idle"

  return (
    <section
      ref={sectionRef}
      className="flex-1 min-h-0 flex flex-col w-full bg-background overflow-hidden"
    >
      {/* Top Action Bar: Historial (60 días) + Nueva consulta */}
      <div className="shrink-0 border-b border-border/50 bg-background/80 px-3 sm:px-4 py-2">
        <div className="mx-auto max-w-3xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowHistoryTab(false)
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                !showHistoryTab
                  ? "bg-primary/12 text-primary border border-primary/25"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent"
              }`}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>Asistente</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowHistoryTab(true)
                void loadAIHistory()
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                showHistoryTab
                  ? "bg-primary/12 text-primary border border-primary/25"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent"
              }`}
            >
              <History className="size-3.5" aria-hidden="true" />
              <span>Historial (2 meses)</span>
            </button>
          </div>
          {messages.length > 0 && !showHistoryTab && (
            <button
              type="button"
              onClick={handleResetChat}
              title="Reiniciar conversación"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Nueva consulta</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── Historial Tab (Retención 2 meses / 60 días) ─── */}
      {showHistoryTab ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-4 [scrollbar-width:thin]">
          <div className="mx-auto max-w-3xl w-full space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-border bg-card p-4">
              <div className="space-y-0.5">
                <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                  <History className="size-4 text-primary" />
                  Historial de consultas anteriores
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tus peticiones se guardan automáticamente y se eliminan después de 2 meses (60 días).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryTab(false)}
                className="self-start sm:self-auto rounded-xl border border-border px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted"
              >
                Volver al chat
              </button>
            </div>

            {loadingHistory ? (
              <div className="py-10 text-center text-xs text-muted-foreground">Cargando historial...</div>
            ) : historyItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center space-y-2">
                <Clock className="size-7 text-muted-foreground/60 mx-auto" />
                <p className="text-sm font-bold text-foreground">Aún no tienes peticiones guardadas</p>
                <p className="text-xs text-muted-foreground">
                  Cuando realices un diagnóstico con Bloub, aparecerá aquí durante 60 días para dar continuidad a tus casos.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-sm font-semibold text-foreground line-clamp-2">{item.consulta}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {item.categoria && (
                          <span className="rounded-lg bg-primary/10 px-2 py-0.5 font-bold text-primary capitalize">
                            {item.categoria}
                          </span>
                        )}
                        {item.distrito && (
                          <span className="rounded-lg bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                            {item.distrito}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Clock className="size-3" />
                          {typeof item.days_remaining === "number"
                            ? `Se elimina en ${item.days_remaining} días`
                            : "Retención 60 días"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShowHistoryTab(false)
                          void send(item.consulta, null)
                        }}
                        className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 active:scale-95"
                      >
                        Consultar de nuevo
                      </button>
                      <button
                        type="button"
                        aria-label="Eliminar petición del historial"
                        onClick={() => void deleteHistoryItem(item.id, item.localOnly)}
                        className="flex size-8 items-center justify-center rounded-xl border border-border text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : showCenteredStage ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 flex flex-col items-center justify-center [scrollbar-width:thin]">
          <div className="mx-auto max-w-md w-full flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-300">
            {/* Interactive Centered Chambista Logo Avatar Stage */}
            <div className="relative flex items-center justify-center mb-3">
              {isListening && (
                <span className="pointer-events-none absolute size-44 rounded-full border-2 border-primary/40 animate-pulse" />
              )}

              <div className="relative z-10 flex items-center justify-center p-1">
                <ChambistaLogoAvatar
                  size={212}
                  state={stageLogoState}
                  follow={!transitionPhase && !isSleeping}
                  interactive={!transitionPhase}
                  onBoop={() => {
                    if (isSleeping) setIsSleeping(false)
                    else if (isListening) stopListening(false)
                  }}
                  ariaLabel="Chambista AI"
                />
              </div>
            </div>

            {/* Live Status Pill */}
            <div
              className={`mb-2.5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                transitionPhase === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : transitionPhase === "thinking"
                    ? "border-primary/35 bg-primary/10 text-primary"
                    : isListening
                      ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                      : isSleeping
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                        : isTyping
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border bg-card text-muted-foreground shadow-xs"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  transitionPhase === "success"
                    ? "bg-emerald-500"
                    : transitionPhase === "thinking"
                      ? "bg-primary animate-ping"
                      : isListening
                        ? "bg-red-500 animate-ping"
                        : isSleeping
                          ? "bg-cyan-500 animate-pulse"
                          : isTyping
                            ? "bg-primary animate-pulse"
                            : "bg-emerald-500"
                }`}
              />
              <span>
                {transitionPhase === "thinking"
                  ? "Analizando tu solicitud..."
                  : transitionPhase === "success"
                    ? "¡Listo! Especialistas encontrados"
                    : isListening
                      ? "Hablando... te escucho"
                      : isSleeping
                        ? "Zzz... toca o escribe para despertar"
                        : isTyping
                          ? "Listo para analizar tu solicitud"
                          : "Esperando tu consulta o voz"}
              </span>
            </div>

            {/* Live Voice Transcript Preview */}
            {isListening && voiceTranscript && (
              <div className="mb-3 w-full rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm font-semibold text-foreground shadow-xs animate-in fade-in duration-150">
                “{voiceTranscript}”
              </div>
            )}

            <h3 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              {transitionPhase === "thinking"
                ? "Pensando la mejor solución..."
                : transitionPhase === "success"
                  ? "¡Todo listo!"
                  : isListening
                    ? "Te estoy escuchando"
                    : isSleeping
                      ? "Descansando un momento..."
                      : "¿Qué necesitas solucionar hoy?"}
            </h3>

            {!transitionPhase && (
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
                {isListening
                  ? "Describe tu problema con tu voz y lo analizaré al instante."
                  : "Escríbeme, usa el micrófono o adjunta una foto para ayudarte y recomendarte técnicos verificados."}
              </p>
            )}

            {/* Compact stop/cancel actions ONLY while microphone is actively recording */}
            {isListening && !transitionPhase && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => stopListening(false)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-95"
                >
                  <MicOff className="size-3.5" />
                  <span>Detener y analizar</span>
                </button>
                <button
                  type="button"
                  onClick={() => stopListening(true)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
                >
                  <X className="size-3.5" />
                  <span>Cancelar</span>
                </button>
              </div>
            )}

            {voiceError && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="text-left">{voiceError}</span>
                <button
                  type="button"
                  aria-label="Cerrar aviso de voz"
                  onClick={() => setVoiceError(null)}
                  className="ml-auto flex size-8 items-center justify-center rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 hover:text-amber-900 dark:hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-700"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-3 space-y-3.5 [scrollbar-width:thin]"
        >
          <div className="mx-auto max-w-3xl w-full space-y-3.5">
            {messages.map((msg, msgIdx) => {
              const isAI = msg.role === "assistant"
              const isLastMsg = msgIdx === messages.length - 1

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 sm:gap-4 ${isAI ? "flex-row" : "flex-row-reverse"}`}
                >
                  {/* Avatar */}
                  {isAI ? (
                    <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-2xl bg-card border border-border/80 shadow-xs mt-0.5">
                      <ChambistaLogoAvatar
                        size={32}
                        frozen
                        glowIntensity={0}
                        ariaLabel="Chambista AI"
                      />
                    </div>
                  ) : (
                    <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm mt-0.5">
                      <UserIcon className="size-5" />
                    </div>
                  )}

                  {/* Message Content */}
                  <div
                    className={`flex flex-col max-w-[92%] sm:max-w-[88%] ${
                      isAI ? "items-start" : "items-end"
                    }`}
                  >
                    {/* Sender Header */}
                    <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground px-1">
                      <span className="font-bold text-foreground">
                        {isAI ? "Chambista AI" : "Tú"}
                      </span>
                      <span>•</span>
                      <span className="text-[11px]">{msg.timestamp || "Ahora"}</span>
                    </div>

                    {/* Bubble */}
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed shadow-2xs ${
                        isAI
                          ? "bg-card border border-border text-foreground"
                          : "bg-foreground text-background font-medium"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {/* Image Attachment inside Bubble */}
                      {msg.image && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-white/20 shadow-xs">
                          <img
                            src={msg.image}
                            alt="Problema adjunto"
                            className="max-h-60 w-auto object-cover rounded-lg"
                          />
                        </div>
                      )}
                    </div>

                    {/* Continuity pill when matching previous request in same category */}
                    {isAI && msg.diagnostic?.antecedente_misma_categoria && (
                      <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span className="truncate">
                          Continuidad de historial: &ldquo;{msg.diagnostic.antecedente_misma_categoria}&rdquo;
                        </span>
                      </div>
                    )}

                    {/* Quick Reply Chips on last assistant message */}
                    {isAI && isLastMsg && msg.quickReplies && msg.quickReplies.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {msg.quickReplies.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => void send(chip, null)}
                            className="inline-flex items-center rounded-xl border border-primary/30 bg-primary/8 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/15 active:scale-95"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 3 Steps Solution Cards */}
                    {msg.diagnostic?.pasos_solucion &&
                      msg.diagnostic.pasos_solucion.length > 0 && (
                        <SolutionStepsCard steps={msg.diagnostic.pasos_solucion} />
                      )}

                    {/* Recommended Specialists Cards Grid (Independientes y Empresas por separado) */}
                    {msg.providers && msg.providers.length > 0 && (() => {
                      const independientes = msg.providers.filter((p) => !p.isEmpresa)
                      const empresas = msg.providers.filter((p) => p.isEmpresa)
                      return (
                        <div className="mt-4 flex w-full flex-col gap-4">
                          {independientes.length > 0 && (
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between px-1">
                                <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                  <ShieldCheck className="size-4 text-emerald-600" />
                                  Especialistas independientes ({independientes.length})
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  Calificación 4.5+ ★
                                </span>
                              </div>
                              <div className={`grid gap-3 ${independientes.length > 1 ? "md:grid-cols-2" : "grid-cols-1"}`}>
                                {independientes.map((p) => (
                                  <ProviderCard
                                    key={p.id}
                                    provider={p}
                                    onSelect={onSelectProvider}
                                    onMessage={onMessageProvider}
                                    variant="detailed"
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {empresas.length > 0 && (
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between px-1">
                                <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                  <ShieldCheck className="size-4 text-blue-600" />
                                  Empresas recomendadas ({empresas.length})
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  Calificación 4.5+ ★
                                </span>
                              </div>
                              <div className={`grid gap-3 ${empresas.length > 1 ? "md:grid-cols-2" : "grid-cols-1"}`}>
                                {empresas.map((p) => (
                                  <ProviderCard
                                    key={p.id}
                                    provider={p}
                                    onSelect={onSelectProvider}
                                    onMessage={onMessageProvider}
                                    variant="detailed"
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ─── Suggestion Prompts & Input Area ─── */}
      <div className="shrink-0 bg-background/95 px-3 sm:px-4 pb-2 pt-1.5 border-t border-border backdrop-blur-md">
        <div className="mx-auto max-w-2xl w-full space-y-2">
          {!showCenteredStage && voiceError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">{voiceError}</span>
              <button
                type="button"
                aria-label="Cerrar aviso de voz"
                onClick={() => setVoiceError(null)}
                className="ml-auto flex size-8 items-center justify-center rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 hover:text-amber-900 dark:hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-700"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Quick Suggestions Chips */}
          {messages.length === 0 && !transitionPhase && !isListening && (
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-1">
                Consultas rápidas:
              </p>
              <div className="flex flex-wrap gap-1.5 pb-0.5">
                {suggestions.map((s) => {
                  const Icon = s.icon
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => send(s.label)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs transition hover:border-primary/40 hover:bg-primary/5 active:scale-95"
                    >
                      <Icon className="size-3 text-primary shrink-0" />
                      <span>{s.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Input Box Container */}
          <div className="relative flex flex-col w-full rounded-2xl bg-card border-2 border-border shadow-sm transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 overflow-hidden">
            {/* Image Preview Thumbnail if attached */}
            {imageBase64 && (
              <div className="p-2 pb-0 relative w-max">
                <div className="relative rounded-xl overflow-hidden border border-border shadow-xs">
                  <img
                    src={imageBase64}
                    className="h-14 w-14 object-cover"
                    alt="Foto del problema"
                  />
                  <button
                    type="button"
                    aria-label="Quitar imagen adjunta"
                    onClick={removeImage}
                    className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black transition focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground mt-0.5 block">
                  Foto adjunta para diagnóstico
                </span>
              </div>
            )}

            <div className="flex items-end gap-1.5 p-1.5 px-2.5">
              {/* Tomar foto en el instante con la cámara */}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={cameraInputRef}
                onChange={handleImageChange}
              />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                aria-label="Tomar foto en este instante"
                title="Tomar foto con la cámara ahora"
                className="flex size-11 sm:size-9 shrink-0 items-center justify-center rounded-xl text-primary hover:bg-primary/10 transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Camera className="size-4.5" aria-hidden="true" />
              </button>

              {/* Adjuntar foto desde la galería o archivos */}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Adjuntar foto de la galería"
                title="Adjuntar foto de la galería o archivos"
                className={`flex size-11 sm:size-9 shrink-0 items-center justify-center rounded-xl transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  imageBase64
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Paperclip className="size-4.5" aria-hidden="true" />
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  e.target.style.height = "auto"
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing &&
                    e.keyCode !== 229
                  ) {
                    e.preventDefault()
                    send(input, imageBase64)
                  }
                }}
                placeholder={isListening ? "Escuchando..." : "¿Qué necesitas?"}
                className="min-h-[38px] max-h-[120px] w-full resize-none bg-transparent py-2 text-sm leading-snug outline-none placeholder:text-muted-foreground overflow-y-auto"
                rows={1}
              />

              {/* Botón de micrófono */}
              <button
                type="button"
                onClick={toggleMicrophone}
                aria-label={isListening ? "Detener micrófono" : "Hablar por micrófono"}
                title={
                  isListening
                    ? "Detener micrófono y analizar"
                    : "Dictar problema con el micrófono"
                }
                className={`flex size-11 sm:size-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isListening
                    ? "bg-red-600 text-white shadow-sm shadow-red-500/30 animate-pulse"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {isListening ? <MicOff className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
              </button>

              <button
                type="button"
                onClick={() => send(input, imageBase64)}
                aria-label="Enviar consulta"
                className={`flex size-11 sm:size-9 shrink-0 items-center justify-center rounded-xl transition-all shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  input.trim() || imageBase64
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
                    : "text-muted-foreground/50 bg-muted cursor-not-allowed"
                }`}
                disabled={!input.trim() && !imageBase64}
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
