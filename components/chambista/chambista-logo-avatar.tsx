"use client"

import { useCallback, useEffect, useId, useMemo, useRef } from "react"

export type LogoAvatarState =
  | "idle"
  | "typing"
  | "listening"
  | "thinking"
  | "success"
  | "happy"
  | "sleep"
  | "alert"

export interface ChambistaLogoAvatarProps {
  size?: number
  state?: LogoAvatarState
  /** Eyes/checkmark and 3D tilt follow the pointer across the screen */
  follow?: boolean
  /** Enable click boop (elastic squash & stretch + sparks) and double-click celebration */
  interactive?: boolean
  /** Subtle Web Audio procedural boop/chime sounds on interaction */
  soundEnabled?: boolean
  /** Spring stiffness (default 0.13) */
  stiffness?: number
  /** Spring damping (default 0.78) */
  damping?: number
  /** Soft glow intensity 0..1.5 (default 0.65 for clean light/dark UI) */
  glowIntensity?: number
  /** Optional external real-time voice energy (0..1) while listening */
  audioLevel?: number
  /** Static frozen render with zero rAF overhead (for chat bubbles & thumbnails) */
  frozen?: boolean
  onBoop?: () => void
  className?: string
  ariaLabel?: string
}

class Spring {
  value: number
  target: number
  velocity = 0
  stiffness: number
  damping: number

  constructor(initialValue = 0, stiffness = 0.12, damping = 0.78) {
    this.value = initialValue
    this.target = initialValue
    this.stiffness = stiffness
    this.damping = damping
  }

  update(customStiffness?: number, customDamping?: number) {
    const k = customStiffness ?? this.stiffness
    const d = customDamping ?? this.damping
    const force = (this.target - this.value) * k
    this.velocity = (this.velocity + force) * d
    this.value += this.velocity
    return this.value
  }

  impulse(force: number) {
    this.velocity += force
  }
}

interface FxParticle {
  type: "spark" | "zzz"
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  decay: number
  color: string
  rotation: number
}

interface FxRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  color: string
}

/**
 * Exact Chambista 'C' arc geometry matching public/Avatar/image.png
 * Center: (234, 250), Radius: 136, StrokeWidth: 78
 */
function buildCArcPath(cx: number, cy: number, radius: number, openingHalfAngleDeg: number) {
  const deg = Math.max(14, Math.min(76, openingHalfAngleDeg))
  const startRad = (deg * Math.PI) / 180
  const endRad = ((360 - deg) * Math.PI) / 180

  const x1 = cx + radius * Math.cos(-startRad)
  const y1 = cy + radius * Math.sin(-startRad)
  const x2 = cx + radius * Math.cos(-endRad)
  const y2 = cy + radius * Math.sin(-endRad)

  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 1 0 ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

/**
 * Exact Chambista turquoise checkmark geometry matching public/Avatar/image.png
 * Left arm: (234, 244) -> Vertex: (272, 282) -> Right tip: (364, 198)
 */
function buildCheckPaths(bendOffset: number) {
  const x1 = 234 - bendOffset * 0.14
  const y1 = 244 - bendOffset * 0.24
  const vx = 272
  const vy = 282 + bendOffset
  const x2 = 364 + bendOffset * 0.16
  const y2 = 198 - bendOffset * 0.34

  return {
    main: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${vx.toFixed(1)} ${vy.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    spec: `M ${(vx + 7).toFixed(1)} ${(vy - 15).toFixed(1)} L ${(x2 - 7).toFixed(1)} ${(y2 - 7).toFixed(1)}`,
  }
}

const DEFAULT_C_ARC = buildCArcPath(234, 250, 136, 44)
const DEFAULT_CHECK = buildCheckPaths(0)

// Exact 3D crescent ribbon fold matching public/Avatar/image.png (masked cleanly inside C stroke)
const C_FOLD_PATH =
  "M 164 176 C 122 246, 146 352, 264 428 L 40 428 L 40 268 C 76 226, 118 194, 164 176 Z"
const C_SEAM_PATH = "M 164 176 C 122 246, 146 352, 264 428"

// Subtle 3D bottom fold on the turquoise checkmark (masked cleanly inside check stroke)
const CHECK_FOLD_PATH =
  "M 196 246 C 228 274, 254 294, 274 296 C 298 298, 340 250, 396 208 L 396 350 L 185 350 Z"

function playSynthBoop(ctxRef: React.MutableRefObject<AudioContext | null>, pitch = 1) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!ctxRef.current) ctxRef.current = new AudioCtx()
    const ctx = ctxRef.current
    if (ctx.state === "suspended") void ctx.resume()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(340 * pitch, now)
    osc.frequency.exponentialRampToValueAtTime(640 * pitch, now + 0.08)
    osc.frequency.exponentialRampToValueAtTime(490 * pitch, now + 0.16)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.19)
  } catch {
    // ignore audio autoplay restrictions
  }
}

function playSynthSuccess(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!ctxRef.current) ctxRef.current = new AudioCtx()
    const ctx = ctxRef.current
    if (ctx.state === "suspended") void ctx.resume()
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.06
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.09, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.32)
    })
  } catch {
    // ignore
  }
}

export function ChambistaLogoAvatar({
  size = 200,
  state = "idle",
  follow = false,
  interactive = false,
  soundEnabled = false,
  stiffness = 0.13,
  damping = 0.78,
  glowIntensity = 0.65,
  audioLevel,
  frozen = false,
  onBoop,
  className,
  ariaLabel = "Avatar interactivo Logo Chambista AI",
}: ChambistaLogoAvatarProps) {
  const rawId = useId()
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "clogo", [rawId])

  const containerRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Direct SVG DOM refs for silky 60fps spring animation without React re-renders
  const cGroupRef = useRef<SVGGElement | null>(null)
  const checkGroupRef = useRef<SVGGElement | null>(null)
  const cMainPathRef = useRef<SVGPathElement | null>(null)
  const cMaskPathRef = useRef<SVGPathElement | null>(null)
  const checkMainPathRef = useRef<SVGPathElement | null>(null)
  const checkMaskPathRef = useRef<SVGPathElement | null>(null)
  const checkSpecPathRef = useRef<SVGPathElement | null>(null)
  const orbitDotsRef = useRef<SVGGElement | null>(null)
  const floorShadowRef = useRef<HTMLDivElement | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const particlesRef = useRef<FxParticle[]>([])
  const ripplesRef = useRef<FxRipple[]>([])

  // Spring physics state (Bloub-style second-order damped springs)
  const springsRef = useRef({
    cX: new Spring(0, 0.09, 0.8),
    cY: new Spring(0, 0.09, 0.8),
    cScaleX: new Spring(1, 0.14, 0.74),
    cScaleY: new Spring(1, 0.14, 0.74),
    cRot: new Spring(0, 0.1, 0.78),
    cMouth: new Spring(44, 0.14, 0.76),

    chX: new Spring(0, 0.18, 0.74),
    chY: new Spring(0, 0.18, 0.74),
    chScaleX: new Spring(1, 0.2, 0.7),
    chScaleY: new Spring(1, 0.2, 0.7),
    chRot: new Spring(0, 0.16, 0.75),
    chBend: new Spring(0, 0.18, 0.72),

    tiltX: new Spring(0, 0.1, 0.82),
    tiltY: new Spring(0, 0.1, 0.82),
  })

  const spinRef = useRef(0)
  const prevStateRef = useRef<LogoAvatarState>(state)
  const pointerRef = useRef({ x: 0, y: 0, active: false, lastMove: 0 })
  const autoGazeRef = useRef({ x: 0, y: 0, nextSaccade: 0 })
  const blinkRef = useRef({ timer: 160, active: false })

  const propsRef = useRef({
    state,
    follow,
    interactive,
    soundEnabled,
    stiffness,
    damping,
    audioLevel,
    size,
  })
  propsRef.current = {
    state,
    follow,
    interactive,
    soundEnabled,
    stiffness,
    damping,
    audioLevel,
    size,
  }

  const spawnParticles = useCallback((type: "spark" | "zzz", count = 14) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cx = canvas.width / 2
    const cy = canvas.height / 2
    const scaleFactor = Math.max(0.55, Math.min(1.2, canvas.width / 320))

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55
      const speed = (2.4 + Math.random() * 4.8) * scaleFactor
      const isCyan = Math.random() > 0.45
      particlesRef.current.push({
        type,
        x: cx + (Math.random() - 0.5) * 24 * scaleFactor,
        y: cy + (Math.random() - 0.5) * 24 * scaleFactor,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (type === "zzz" ? 1.5 * scaleFactor : 0),
        size: (type === "zzz" ? 13 + Math.random() * 6 : 4 + Math.random() * 5) * scaleFactor,
        alpha: 1,
        decay: type === "zzz" ? 0.01 : 0.022 + Math.random() * 0.016,
        color: isCyan ? "#00DFDF" : "#FF8A00",
        rotation: Math.random() * Math.PI * 2,
      })
    }
  }, [])

  const spawnRipple = useCallback((intensity = 0.65) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cx = canvas.width / 2
    const cy = canvas.height / 2
    const baseR = canvas.width * 0.22
    ripplesRef.current.push({
      x: cx,
      y: cy,
      radius: baseR,
      maxRadius: baseR + (canvas.width * 0.26) * (0.65 + intensity * 0.45),
      alpha: 0.55 * intensity,
      color: Math.random() > 0.4 ? "#00DFDF" : "#FF8A00",
    })
  }, [])

  // Trigger expressive impulses when `state` changes
  useEffect(() => {
    if (frozen) return
    const prev = prevStateRef.current
    prevStateRef.current = state
    if (prev === state) return

    const sp = springsRef.current
    if (state === "success") {
      spinRef.current += 360
      sp.cRot.target = spinRef.current
      sp.cScaleX.impulse(0.28)
      sp.cScaleY.impulse(0.28)
      sp.chScaleX.impulse(0.42)
      sp.chScaleY.impulse(0.42)
      sp.chBend.impulse(14)
      spawnParticles("spark", 22)
      spawnRipple(0.95)
      if (propsRef.current.soundEnabled) playSynthSuccess(audioCtxRef)
    } else if (state === "listening") {
      sp.cMouth.impulse(14)
      sp.chScaleX.impulse(0.18)
      sp.chScaleY.impulse(0.18)
      spawnRipple(0.75)
    } else if (state === "happy") {
      sp.cY.impulse(-20)
      sp.chY.impulse(-26)
      spawnParticles("spark", 14)
      if (propsRef.current.soundEnabled) playSynthBoop(audioCtxRef, 1.25)
    } else if (state === "alert") {
      sp.cScaleX.impulse(0.24)
      sp.cScaleY.impulse(-0.18)
      spawnParticles("spark", 12)
    }
  }, [state, frozen, spawnParticles, spawnRipple])

  // Pointer tracking listener
  useEffect(() => {
    if (frozen || !follow) return
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const box = containerRef.current?.getBoundingClientRect()
      if (!box || box.width === 0) return
      const centerX = box.left + box.width / 2
      const centerY = box.top + box.height / 2
      pointerRef.current = {
        x: Math.max(-1, Math.min(1, (e.clientX - centerX) / Math.max(1, window.innerWidth * 0.42))),
        y: Math.max(-1, Math.min(1, (e.clientY - centerY) / Math.max(1, window.innerHeight * 0.42))),
        active: true,
        lastMove: performance.now(),
      }
    }
    const onPointerLeave = () => {
      pointerRef.current.active = false
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("pointerleave", onPointerLeave)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerleave", onPointerLeave)
    }
  }, [follow, frozen])

  // Main 60fps animation loop (zero React re-renders per frame!)
  useEffect(() => {
    if (frozen) return
    let rafId = 0
    const startMs = performance.now()
    let lastMs = startMs

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)

      // Skip all work while hidden (e.g. inactive tab)
      const box = containerRef.current?.getBoundingClientRect()
      if (!box || box.width === 0 || box.height === 0) {
        lastMs = now
        return
      }

      const dt = Math.min((now - lastMs) / 1000, 0.05)
      lastMs = now
      const t = (now - startMs) * 0.001

      const {
        state: curState,
        follow: isFollow,
        stiffness: k,
        damping: d,
        audioLevel: extAudio,
      } = propsRef.current

      // Determine gaze target (pointer vs autonomous curiosity saccades)
      let gazeX = 0
      let gazeY = 0
      if (isFollow) {
        const ptr = pointerRef.current
        const timeSincePtr = now - ptr.lastMove
        if (ptr.active && timeSincePtr < 3400) {
          gazeX = ptr.x
          gazeY = ptr.y
        } else {
          if (now > autoGazeRef.current.nextSaccade) {
            autoGazeRef.current = {
              x: (Math.random() - 0.5) * 0.85,
              y: (Math.random() - 0.5) * 0.65,
              nextSaccade: now + 1500 + Math.random() * 2400,
            }
          }
          gazeX = autoGazeRef.current.x
          gazeY = autoGazeRef.current.y
        }
      }

      // Base organic Bloub idle motion
      let floatY = Math.sin(t * 2.1) * 7.5
      let floatX = Math.cos(t * 1.4) * 3.5
      let targetCMouth = 44 + Math.sin(t * 2.1) * 3.2
      let targetCRot = spinRef.current + gazeX * 7.5
      let targetCScaleX = 1
      let targetCScaleY = 1

      let targetCheckX = gazeX * 22
      let targetCheckY = gazeY * 18 + Math.sin(t * 2.1 - 0.4) * 5.5
      let targetCheckRot = gazeX * 11
      let targetCheckScaleX = 1
      let targetCheckScaleY = 1
      let targetCheckBend = gazeY * 5.5

      // Periodic organic wink / blink of the cyan checkmark core
      const blink = blinkRef.current
      blink.timer -= dt * 60
      if (blink.timer <= 0 && curState !== "sleep" && curState !== "thinking") {
        blink.active = true
        if (blink.timer <= -8) {
          blink.active = false
          blink.timer = 150 + Math.random() * 190
        }
      }
      if (blink.active) {
        targetCheckScaleY = 0.2
        targetCheckScaleX = 1.2
      }

      // State-specific procedural behaviors
      if (curState === "typing") {
        // Attentive lean forward toward the input box
        floatY = 5 + Math.sin(t * 3.2) * 3.5
        targetCMouth = 48 + Math.sin(t * 4) * 3
        targetCheckY = 12 + Math.sin(t * 3.2) * 3
        targetCheckRot = -5 + Math.sin(t * 2.5) * 4
        targetCheckBend = 5
      } else if (curState === "listening") {
        // Voice-reactive modulation (uses real mic energy if provided, or organic cadence)
        const proceduralEnergy = Math.min(
          1,
          Math.max(0, Math.sin(t * 9.5) * Math.cos(t * 3.2) + Math.sin(t * 16.5) * 0.35 + 0.32) *
            (Math.sin(t * 1.6) > -0.45 ? 1 : 0.22)
        )
        const energy =
          typeof extAudio === "number" && extAudio > 0.02
            ? Math.min(1, extAudio * 1.25)
            : proceduralEnergy

        targetCMouth = 30 + energy * 40
        targetCScaleX = 1 + energy * 0.11
        targetCScaleY = 1 - energy * 0.07

        targetCheckY += -energy * 18
        targetCheckScaleX = 1 + energy * 0.16
        targetCheckScaleY = 1 + energy * 0.16
        targetCheckBend = -energy * 13

        if (energy > 0.45 && Math.random() > 0.8) {
          spawnRipple(energy)
        }
      } else if (curState === "thinking") {
        // Smooth Bloub orbital thinking motion
        targetCRot = spinRef.current + Math.sin(t * 3.4) * 26
        targetCMouth = 32 + Math.sin(t * 4.8) * 14
        targetCheckX = Math.cos(t * 3.4) * 16
        targetCheckY = Math.sin(t * 6.8) * 9
        targetCheckRot = Math.sin(t * 3.4) * -18
        targetCheckBend = Math.sin(t * 4.8) * 11
      } else if (curState === "happy") {
        const jumpPhase = Math.abs(Math.sin(t * 5.8))
        floatY = -jumpPhase * 28 + 8
        targetCScaleX = 1 + (1 - jumpPhase) * 0.13 - jumpPhase * 0.06
        targetCScaleY = 1 - (1 - jumpPhase) * 0.13 + jumpPhase * 0.09
        targetCRot = spinRef.current - 10 + Math.sin(t * 5.8) * 10
        targetCMouth = 50 + jumpPhase * 10
        targetCheckY = floatY * 1.1
        targetCheckRot = Math.sin(t * 11.6) * 13
        targetCheckBend = 8 * jumpPhase
      } else if (curState === "sleep") {
        floatY = Math.sin(t * 1.1) * 4.5
        targetCRot = spinRef.current - 50 + Math.sin(t * 1.1) * 4
        targetCMouth = 36 + Math.sin(t * 1.1) * 3
        targetCheckX = -6
        targetCheckY = 12 + Math.sin(t * 1.1 - 0.3) * 4
        targetCheckRot = -26
        targetCheckScaleY = 0.82
        targetCheckBend = 9
        if (Math.random() < 0.025) spawnParticles("zzz", 1)
      } else if (curState === "alert") {
        floatX += (Math.random() - 0.5) * 9
        floatY += (Math.random() - 0.5) * 9
        targetCMouth = 58 + Math.sin(t * 25) * 8
        targetCheckScaleX = 1.1 + Math.sin(t * 30) * 0.07
        targetCheckScaleY = 1.1 + Math.cos(t * 30) * 0.07
        targetCheckBend = -11
      } else if (curState === "success") {
        targetCMouth = 46
        targetCheckScaleX = 1.08
        targetCheckScaleY = 1.08
      }

      // Update springs
      const sp = springsRef.current
      sp.cX.target = floatX + gazeX * 12
      sp.cY.target = floatY + gazeY * 12
      sp.cScaleX.target = targetCScaleX
      sp.cScaleY.target = targetCScaleY
      sp.cRot.target = targetCRot
      sp.cMouth.target = targetCMouth

      sp.chX.target = targetCheckX
      sp.chY.target = targetCheckY
      sp.chScaleX.target = targetCheckScaleX
      sp.chScaleY.target = targetCheckScaleY
      sp.chRot.target = targetCheckRot
      sp.chBend.target = targetCheckBend

      sp.tiltX.target = isFollow ? -gazeY * 14 : 0
      sp.tiltY.target = isFollow ? gazeX * 16 : 0

      const cx = sp.cX.update(k * 0.85, d)
      const cy = sp.cY.update(k * 0.85, d)
      const csx = sp.cScaleX.update(k, d)
      const csy = sp.cScaleY.update(k, d)
      const crot = sp.cRot.update(k * 0.9, d)
      const cmouth = sp.cMouth.update(k, d)

      const chx = sp.chX.update(k * 1.4, d)
      const chy = sp.chY.update(k * 1.4, d)
      const chsx = sp.chScaleX.update(k * 1.5, d)
      const chsy = sp.chScaleY.update(k * 1.5, d)
      const chrot = sp.chRot.update(k * 1.3, d)
      const chbend = sp.chBend.update(k * 1.4, d)

      const tiltX = sp.tiltX.update()
      const tiltY = sp.tiltY.update()

      // Apply transforms to SVG
      if (svgRef.current) {
        svgRef.current.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`
      }

      if (cGroupRef.current) {
        cGroupRef.current.setAttribute(
          "transform",
          `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${crot.toFixed(2)}) scale(${csx.toFixed(3)}, ${csy.toFixed(3)})`
        )
      }

      const arcD = buildCArcPath(234, 250, 136, cmouth)
      cMainPathRef.current?.setAttribute("d", arcD)
      cMaskPathRef.current?.setAttribute("d", arcD)

      if (checkGroupRef.current) {
        checkGroupRef.current.setAttribute(
          "transform",
          `translate(${(cx * 0.55 + chx).toFixed(2)}, ${(cy * 0.55 + chy).toFixed(2)}) rotate(${chrot.toFixed(2)}) scale(${chsx.toFixed(3)}, ${chsy.toFixed(3)})`
        )
      }

      const checkPaths = buildCheckPaths(chbend)
      checkMainPathRef.current?.setAttribute("d", checkPaths.main)
      checkMaskPathRef.current?.setAttribute("d", checkPaths.main)
      checkSpecPathRef.current?.setAttribute("d", checkPaths.spec)

      // Orbiting thinking dots (visible only during `thinking`)
      if (orbitDotsRef.current) {
        const showOrbit = curState === "thinking"
        orbitDotsRef.current.style.opacity = showOrbit ? "1" : "0"
        if (showOrbit) {
          orbitDotsRef.current.setAttribute("transform", `rotate(${(t * 145).toFixed(1)})`)
        }
      }

      // Dynamic floor shadow
      if (floorShadowRef.current) {
        const shadowScale = Math.max(0.65, 1 - cy / 120)
        floorShadowRef.current.style.transform = `translateX(${(cx * 0.45).toFixed(1)}px) scale(${shadowScale.toFixed(2)})`
        floorShadowRef.current.style.opacity = (0.34 * shadowScale).toFixed(2)
      }

      // Render local canvas particles & ripples
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)

          const ripples = ripplesRef.current
          for (let i = ripples.length - 1; i >= 0; i--) {
            const r = ripples[i]
            r.radius += (r.maxRadius - r.radius) * 0.09
            r.alpha *= 0.93
            if (r.alpha <= 0.015) {
              ripples.splice(i, 1)
              continue
            }
            ctx.save()
            ctx.beginPath()
            ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
            ctx.strokeStyle = r.color
            ctx.globalAlpha = r.alpha
            ctx.lineWidth = 2.4
            ctx.stroke()
            ctx.restore()
          }

          const particles = particlesRef.current
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i]
            p.x += p.vx
            p.y += p.vy
            p.alpha -= p.decay
            if (p.type !== "zzz") {
              p.vx *= 0.95
              p.vy *= 0.95
              p.vy += 0.1
            } else {
              p.x += Math.sin(t * 3 + i) * 0.5
            }
            if (p.alpha <= 0.01) {
              particles.splice(i, 1)
              continue
            }
            ctx.save()
            ctx.globalAlpha = Math.max(0, p.alpha)
            if (p.type === "zzz") {
              ctx.font = `800 ${Math.round(p.size)}px system-ui, sans-serif`
              ctx.fillStyle = "#00C9D4"
              ctx.fillText("Z", p.x, p.y)
            } else {
              ctx.translate(p.x, p.y)
              ctx.rotate(p.rotation)
              ctx.fillStyle = p.color
              ctx.beginPath()
              ctx.roundRect(-p.size / 2, -p.size / 2, p.size, p.size, 2.5)
              ctx.fill()
            }
            ctx.restore()
          }
        }
      }
    }

    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  }, [frozen, spawnParticles, spawnRipple])

  const handlePointerDown = () => {
    if (frozen || !interactive) return
    const sp = springsRef.current
    sp.cScaleX.impulse(0.28)
    sp.cScaleY.impulse(-0.22)
    sp.cMouth.impulse(16)
    sp.chScaleX.impulse(-0.24)
    sp.chScaleY.impulse(0.32)
    sp.chBend.impulse(-13)
    spawnParticles("spark", 12)
    spawnRipple(0.8)
    if (soundEnabled) playSynthBoop(audioCtxRef, 0.95 + Math.random() * 0.25)
    onBoop?.()
  }

  const handleDoubleClick = () => {
    if (frozen || !interactive) return
    const sp = springsRef.current
    spinRef.current += 360
    sp.cRot.target = spinRef.current
    sp.cScaleX.impulse(0.3)
    sp.cScaleY.impulse(0.3)
    sp.chScaleX.impulse(0.45)
    sp.chScaleY.impulse(0.45)
    sp.chBend.impulse(15)
    spawnParticles("spark", 24)
    spawnRipple(1)
    if (soundEnabled) playSynthSuccess(audioCtxRef)
  }

  const showCanvas = !frozen && size >= 90
  const canvasPx = Math.round(size * 1.55)
  const orangeBlur = (7 * glowIntensity).toFixed(1)
  const cyanBlur = (6 * glowIntensity).toFixed(1)

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      className={`relative inline-flex items-center justify-center select-none ${
        interactive && !frozen ? "cursor-pointer" : ""
      } ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        perspective: size >= 90 ? "900px" : undefined,
      }}
    >
      {/* Local FX Canvas for particles & voice/boop ripples */}
      {showCanvas && (
        <canvas
          ref={canvasRef}
          width={canvasPx}
          height={canvasPx}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-0"
          style={{ width: canvasPx, height: canvasPx }}
        />
      )}

      {/* Subtle Dynamic Floor Shadow for Hero Sizes */}
      {!frozen && size >= 110 && (
        <div
          ref={floorShadowRef}
          className="pointer-events-none absolute -bottom-2 h-4 w-3/5 rounded-full bg-[#0e1b5b]/20 blur-md"
        />
      )}

      <svg
        ref={svgRef}
        width={size}
        height={size}
        viewBox="0 0 500 500"
        role="img"
        aria-label={ariaLabel}
        className="relative z-10 overflow-visible"
        style={{ display: "block" }}
      >
        <defs>
          {/* Outer 'C' Golden-Orange Gradient (exact match to public/Avatar/image.png) */}
          <linearGradient id={`${uid}-c-grad`} x1="68%" y1="8%" x2="22%" y2="92%">
            <stop offset="0%" stopColor="#FFC000" />
            <stop offset="32%" stopColor="#FF9600" />
            <stop offset="72%" stopColor="#FF6B00" />
            <stop offset="100%" stopColor="#FF5200" />
          </linearGradient>

          {/* Outer 'C' 3D Crescent Fold Red-Orange Gradient */}
          <linearGradient id={`${uid}-c-fold`} x1="18%" y1="30%" x2="55%" y2="96%">
            <stop offset="0%" stopColor="#FF5900" />
            <stop offset="48%" stopColor="#F53200" />
            <stop offset="100%" stopColor="#DF1E00" />
          </linearGradient>

          {/* Inner Checkmark Bright Turquoise-Cyan Gradient */}
          <linearGradient id={`${uid}-chk-grad`} x1="88%" y1="16%" x2="18%" y2="86%">
            <stop offset="0%" stopColor="#08F6DA" />
            <stop offset="52%" stopColor="#00DCE1" />
            <stop offset="100%" stopColor="#00B6CE" />
          </linearGradient>

          {/* Inner Checkmark Lower 3D Shading Gradient */}
          <linearGradient id={`${uid}-chk-fold`} x1="20%" y1="45%" x2="85%" y2="88%">
            <stop offset="0%" stopColor="#00C4D4" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#009CC0" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#007EA8" stopOpacity="0.82" />
          </linearGradient>

          {/* TRUE SVG Masks (unlike clipPath, mask properly clips stroke widths!) */}
          <mask id={`${uid}-c-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="500">
            <path
              ref={cMaskPathRef}
              d={DEFAULT_C_ARC}
              fill="none"
              stroke="#ffffff"
              strokeWidth={78}
              strokeLinecap="round"
            />
          </mask>

          <mask id={`${uid}-chk-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="500">
            <path
              ref={checkMaskPathRef}
              d={DEFAULT_CHECK.main}
              fill="none"
              stroke="#ffffff"
              strokeWidth={58}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>

          {/* Soft Luminous Glow Filters (only used on medium/large sizes) */}
          {size >= 80 && glowIntensity > 0 && (
            <>
              <filter id={`${uid}-glow-o`} x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow
                  dx="0"
                  dy="6"
                  stdDeviation={orangeBlur}
                  floodColor="#FF7A00"
                  floodOpacity="0.28"
                />
              </filter>
              <filter id={`${uid}-glow-c`} x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="5"
                  stdDeviation={cyanBlur}
                  floodColor="#00C8D4"
                  floodOpacity="0.34"
                />
              </filter>
            </>
          )}
        </defs>

        <g transform="translate(250, 250)">
          {/* Orbiting energy dots shown while analyzing (`thinking`) */}
          {!frozen && (
            <g
              ref={orbitDotsRef}
              style={{ opacity: state === "thinking" ? 1 : 0, transition: "opacity 0.25s ease" }}
            >
              <circle cx="0" cy="-206" r="11" fill="#00DFDF" />
              <circle cx="178" cy="103" r="9" fill="#FF8A00" />
              <circle cx="-178" cy="103" r="8" fill="#FFB800" />
            </g>
          )}

          {/* OUTER 'C' SHELL */}
          <g
            ref={cGroupRef}
            filter={size >= 80 && glowIntensity > 0 ? `url(#${uid}-glow-o)` : undefined}
          >
            <g transform="translate(-250, -250)">
              {/* Main Golden-Orange C Arc */}
              <path
                ref={cMainPathRef}
                d={DEFAULT_C_ARC}
                fill="none"
                stroke={`url(#${uid}-c-grad)`}
                strokeWidth={78}
                strokeLinecap="round"
              />

              {/* Red-Orange 3D Crescent Ribbon Fold cleanly masked inside C stroke */}
              <g mask={`url(#${uid}-c-mask)`}>
                <path d={C_FOLD_PATH} fill={`url(#${uid}-c-fold)`} />
                <path
                  d={C_SEAM_PATH}
                  fill="none"
                  stroke="#FFA41B"
                  strokeWidth={2.5}
                  strokeOpacity={0.28}
                />
              </g>
            </g>
          </g>

          {/* INNER TURQUOISE CHECKMARK CORE */}
          <g
            ref={checkGroupRef}
            filter={size >= 80 && glowIntensity > 0 ? `url(#${uid}-glow-c)` : undefined}
          >
            <g transform="translate(-250, -250)">
              <path
                ref={checkMainPathRef}
                d={DEFAULT_CHECK.main}
                fill="none"
                stroke={`url(#${uid}-chk-grad)`}
                strokeWidth={58}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Subtle 3D Underside Shading cleanly masked inside Checkmark stroke */}
              <g mask={`url(#${uid}-chk-mask)`}>
                <path d={CHECK_FOLD_PATH} fill={`url(#${uid}-chk-fold)`} />
              </g>

              {/* Soft Top Specular Highlight */}
              <path
                ref={checkSpecPathRef}
                d={DEFAULT_CHECK.spec}
                fill="none"
                stroke="#C4FFF7"
                strokeWidth={4}
                strokeLinecap="round"
                strokeOpacity={0.42}
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
