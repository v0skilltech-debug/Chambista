"use client"

import { useState } from "react"
import { X, RotateCcw, Sparkles, Palette, Volume2, VolumeX, Sliders } from "lucide-react"
import { BloubAvatar } from "./bloub-avatar"
import { ChambistaLogoAvatar, type LogoAvatarState } from "./chambista-logo-avatar"
import { COLORS, SHAPES, resolveColorHex, type ShapeId } from "@/lib/bloub/skins"
import { EXPRESSIONS, type ExpressionId } from "@/lib/bloub/expressions"
import {
  COLOR_LABELS,
  DEFAULT_AVATAR_CONFIG,
  EXPRESSION_LABELS,
  SHAPE_LABELS,
  type BloubAvatarConfig,
  type WaitingMode,
} from "@/lib/bloub/avatar-config"

interface BloubCustomizerProps {
  open: boolean
  onClose: () => void
  config: BloubAvatarConfig
  onChange: (next: BloubAvatarConfig) => void
}

const WAITING_MODES: { id: WaitingMode; label: string; desc: string }[] = [
  { id: "subtle", label: "Sutil y vivo", desc: "Sigue tu cursor, parpadea y guiña" },
  { id: "showcase", label: "Ciclo Bloub (14)", desc: "Recorre todas las animaciones Bloub" },
  { id: "gaze", label: "Solo mirada", desc: "Reposado siguiendo tu puntero" },
]

const LOGO_TEST_STATES: { id: LogoAvatarState; label: string }[] = [
  { id: "idle", label: "Reposo" },
  { id: "listening", label: "Voz" },
  { id: "thinking", label: "Pensando" },
  { id: "success", label: "¡Éxito!" },
  { id: "happy", label: "Feliz" },
  { id: "sleep", label: "Descanso" },
  { id: "alert", label: "Alerta" },
]

export function BloubCustomizer({
  open,
  onClose,
  config,
  onChange,
}: BloubCustomizerProps) {
  const [previewLogoState, setPreviewLogoState] = useState<LogoAvatarState>("idle")

  if (!open) return null

  const isLogoMode = config.avatarStyle === "chambista-logo"
  const currentHex = resolveColorHex(config.color)
  const isCustomHex = !COLORS.some((c) => c.id === config.color)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Palette className="size-4" />
            </span>
            <div>
              <h3 className="font-sans text-sm sm:text-base font-extrabold text-foreground">
                Personalizar Avatar AI
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Logo Chambista elástico o estilo Bloub clásico
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onChange(DEFAULT_AVATAR_CONFIG)
                setPreviewLogoState("idle")
              }}
              title="Restaurar configuración predeterminada"
              className="flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="size-3" />
              <span>Original</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar personalizador"
              className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Style Switcher Tabs */}
        <div className="border-b border-border/60 bg-muted/40 px-5 py-2.5">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-muted p-1">
            <button
              type="button"
              onClick={() => onChange({ ...config, avatarStyle: "chambista-logo" })}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold transition ${
                isLogoMode
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ChambistaLogoAvatar size={20} frozen />
              <span>Logo Chambista</span>
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...config, avatarStyle: "bloub-classic" })}
              className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold transition ${
                !isLogoMode
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BloubAvatar
                size={20}
                shape={config.shape}
                color={config.color}
                expression={config.expression}
                paper="#ffffff"
                frozenAt={1}
              />
              <span>Bloub Clásico</span>
            </button>
          </div>
        </div>

        {/* Live Preview Banner */}
        <div className="flex flex-col items-center justify-center border-b border-border/60 bg-gradient-to-b from-muted/35 to-card py-4">
          {isLogoMode ? (
            <>
              <ChambistaLogoAvatar
                size={128}
                state={previewLogoState}
                follow={true}
                interactive={true}
                soundEnabled={config.soundEnabled}
                stiffness={config.stiffness}
                damping={config.damping}
              />
              <p className="mt-1.5 text-[11px] font-semibold text-muted-foreground">
                Haz clic o doble clic sobre el logo para probar los resortes
              </p>
            </>
          ) : (
            <>
              <BloubAvatar
                size={120}
                shape={config.shape}
                color={config.color}
                expression={config.expression}
                paper="#ffffff"
                follow={true}
                state="idle"
              />
              <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                {SHAPE_LABELS[config.shape]} · {EXPRESSION_LABELS[config.expression]}
              </p>
            </>
          )}
        </div>

        {/* Scrollable Options */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 [scrollbar-width:thin]">
          {isLogoMode ? (
            <>
              {/* Interactive State Tester */}
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3 text-primary" />
                  Probar expresiones del Logo
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LOGO_TEST_STATES.map((s) => {
                    const active = previewLogoState === s.id
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPreviewLogoState(s.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? "border-primary bg-primary/10 text-primary shadow-xs"
                            : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {s.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Spring Physics Controls */}
              <div className="space-y-3 rounded-2xl border border-border/80 bg-muted/25 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <Sliders className="size-3 text-primary" />
                  <span>Motor elástico (resortes)</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Rigidez / Elasticidad</span>
                    <span className="font-mono text-primary font-bold">
                      {config.stiffness.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.26}
                    step={0.01}
                    value={config.stiffness}
                    onChange={(e) =>
                      onChange({ ...config, stiffness: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#ff8a00]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Amortiguación (rebote)</span>
                    <span className="font-mono text-primary font-bold">
                      {config.damping.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={0.9}
                    step={0.01}
                    value={config.damping}
                    onChange={(e) =>
                      onChange({ ...config, damping: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#ff8a00]"
                  />
                </div>

                {/* Procedural Synth Sound Toggle */}
                <div className="flex items-center justify-between pt-1.5 border-t border-border/60">
                  <div className="flex items-center gap-2">
                    {config.soundEnabled ? (
                      <Volume2 className="size-4 text-primary" />
                    ) : (
                      <VolumeX className="size-4 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-foreground">Sonidos interactivos</p>
                      <p className="text-[10px] text-muted-foreground">
                        Efectos suaves al tocar el logo o completar diagnóstico
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...config, soundEnabled: !config.soundEnabled })
                    }
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      config.soundEnabled
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {config.soundEnabled ? "Activo" : "Silencio"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Waiting Animation Mode */}
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3 text-primary" />
                  Animación en espera
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {WAITING_MODES.map((m) => {
                    const active = config.waitingMode === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange({ ...config, waitingMode: m.id })}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "border-primary bg-primary/10 text-foreground shadow-xs"
                            : "border-border bg-card text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        <span className="block text-xs font-bold text-foreground">
                          {m.label}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">
                          {m.desc}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Shapes (8) */}
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Forma del cuerpo ({SHAPES.length})
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {SHAPES.map((s) => {
                    const active = config.shape === s.id
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onChange({ ...config, shape: s.id as ShapeId })}
                        className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition ${
                          active
                            ? "border-primary bg-primary/10 shadow-xs"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <BloubAvatar
                          size={44}
                          shape={s.id}
                          color={config.color}
                          expression={config.expression}
                          paper="#ffffff"
                          frozenAt={1}
                        />
                        <span className="text-[10px] font-bold text-foreground truncate max-w-full">
                          {SHAPE_LABELS[s.id]}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Colors (14 presets + Custom Color Picker) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Color
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2 py-1 text-[11px] font-bold text-foreground hover:border-primary/50">
                    <span>Color libre:</span>
                    <input
                      type="color"
                      value={currentHex}
                      onChange={(e) => onChange({ ...config, color: e.target.value })}
                      className="size-4 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] text-muted-foreground uppercase">
                      {currentHex}
                    </span>
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((c) => {
                    const active = !isCustomHex && config.color === c.id
                    return (
                      <button
                        key={c.id}
                        type="button"
                        title={COLOR_LABELS[c.id]}
                        onClick={() => onChange({ ...config, color: c.id })}
                        className={`flex size-8 items-center justify-center rounded-full border-2 transition hover:scale-110 ${
                          active
                            ? "border-primary ring-2 ring-primary/30 scale-110"
                            : "border-border/80"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        <span className="sr-only">{COLOR_LABELS[c.id]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Resting Expressions (16) */}
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Expresión en reposo ({EXPRESSIONS.length})
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {EXPRESSIONS.map((e) => {
                    const active = config.expression === e.id
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() =>
                          onChange({ ...config, expression: e.id as ExpressionId })
                        }
                        className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition ${
                          active
                            ? "border-primary bg-primary/10 shadow-xs"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <BloubAvatar
                          size={42}
                          shape={config.shape}
                          color={config.color}
                          expression={e.id}
                          paper="#ffffff"
                          frozenAt={1}
                        />
                        <span className="text-[10px] font-bold text-foreground truncate max-w-full">
                          {EXPRESSION_LABELS[e.id]}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-card px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-primary px-5 py-2 text-xs font-extrabold text-primary-foreground shadow-sm transition hover:bg-primary/90 active:scale-95"
          >
            Guardar y usar avatar
          </button>
        </div>
      </div>
    </div>
  )
}
