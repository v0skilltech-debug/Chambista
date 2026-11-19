"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { NOTIF_BLUE } from "@/lib/bloub/decor"
import { BotEngine, type BotFrame } from "@/lib/bloub/engine"
import { DEFAULT_EXPRESSION, EXPRESSION_BY_ID } from "@/lib/bloub/expressions"
import { centeredLookTarget, TURN_TIME } from "@/lib/bloub/gaze"
import { clamp, easings } from "@/lib/bloub/math"
import { DEMI_VIEWBOX, RAYON } from "@/lib/bloub/repere"
import {
  DEFAULT_COLOR,
  DEFAULT_SHAPE,
  SHAPE_BY_ID,
  mixHex,
  resolveColorHex,
} from "@/lib/bloub/skins"
import { STATE_BY_ID, type StateId } from "@/lib/bloub/states"
import type { Block } from "@/lib/bloub/cycles"

export interface BloubAvatarProps {
  size?: number
  /** Controlled state when not playing a multi-block cycle */
  state?: StateId
  /** Shape preset ID from lib/bloub/skins.ts */
  shape?: string
  /** Color preset ID or custom #rrggbb hex string */
  color?: string
  /** Resting expression ID from lib/bloub/expressions.ts */
  expression?: string
  /** Background surface hex color used for eye holes and particle depth fog */
  paper?: string
  /** Sequence of animated states when `playing` is true */
  cycle?: Block[]
  /** Automatically advance through `cycle` blocks */
  playing?: boolean
  /** Eyes smoothly follow the user's pointer across the screen */
  follow?: boolean
  /** Freeze render at a specific timestamp (seconds) with zero rAF overhead */
  frozenAt?: number
  className?: string
  ariaLabel?: string
}

const R = RAYON
const VB = DEMI_VIEWBOX

export function BloubAvatar({
  size = 180,
  state = "idle",
  shape = DEFAULT_SHAPE,
  color = DEFAULT_COLOR,
  expression = DEFAULT_EXPRESSION,
  paper = "#ffffff",
  cycle,
  playing = false,
  follow = false,
  frozenAt,
  className,
  ariaLabel = "Avatar animado Chambista AI",
}: BloubAvatarProps) {
  const rawId = useId()
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, "") || "bloub", [rawId])
  const maskId = `bloub-mask-${uid}`

  const shapeRadii = useMemo(() => SHAPE_BY_ID.get(shape)?.radii ?? null, [shape])
  const ink = useMemo(() => resolveColorHex(color), [color])
  const exprObj = useMemo(() => EXPRESSION_BY_ID.get(expression) ?? null, [expression])

  // Static frozen render path (zero animation loop, ideal for thumbnails & chat bubbles)
  const frozenFrame = useMemo<BotFrame | null>(() => {
    if (frozenAt === undefined) return null
    const staticEngine = new BotEngine(R, state, shapeRadii, exprObj)
    return staticEngine.sample(frozenAt)
  }, [frozenAt, state, shapeRadii, exprObj])

  // Live animated render path
  const svgRef = useRef<SVGSVGElement | null>(null)
  const engineRef = useRef<BotEngine | null>(null)
  if (!engineRef.current) {
    const initialState = playing && cycle && cycle.length > 0 ? cycle[0].state : state
    engineRef.current = new BotEngine(R, initialState, shapeRadii, exprObj)
  }

  const clockRef = useRef(0)
  const blockIdxRef = useRef(0)
  const nextAtRef = useRef<number>(Infinity)
  const pointerRef = useRef<{ x: number; y: number } | null>(null)
  const aimingRef = useRef(false)
  const turnSinceRef = useRef(0)

  const propsRef = useRef({ state, cycle, playing, follow })
  propsRef.current = { state, cycle, playing, follow }

  const [liveFrame, setLiveFrame] = useState<BotFrame>(() =>
    engineRef.current!.sample(0)
  )

  // Smoothly morph shape when changed
  useEffect(() => {
    if (frozenAt !== undefined) return
    engineRef.current?.setShape(shapeRadii, clockRef.current)
  }, [shapeRadii, frozenAt])

  // Smoothly morph expression when changed
  useEffect(() => {
    if (frozenAt !== undefined) return
    engineRef.current?.setExpression(exprObj, clockRef.current)
  }, [exprObj, frozenAt])

  // Smoothly morph state / cycle when changed
  useEffect(() => {
    if (frozenAt !== undefined) return
    const engine = engineRef.current
    if (!engine) return
    const now = clockRef.current

    if (playing && cycle && cycle.length > 0) {
      blockIdxRef.current = 0
      const first = cycle[0]
      engine.setState(first.state, now)
      nextAtRef.current = now + first.duration
    } else {
      nextAtRef.current = Infinity
      engine.setState(state, now)
    }
  }, [state, cycle, playing, frozenAt])

  // Pointer listeners for gaze tracking
  useEffect(() => {
    if (frozenAt !== undefined || !follow) {
      if (aimingRef.current && engineRef.current) {
        engineRef.current.setLook(null, clockRef.current, TURN_TIME)
        aimingRef.current = false
      }
      return
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      pointerRef.current = { x: e.clientX, y: e.clientY }
    }
    const onPointerLeave = () => {
      pointerRef.current = null
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("pointerleave", onPointerLeave)

    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerleave", onPointerLeave)
      if (aimingRef.current && engineRef.current) {
        engineRef.current.setLook(null, clockRef.current, TURN_TIME)
        aimingRef.current = false
      }
    }
  }, [follow, frozenAt])

  // Main requestAnimationFrame loop
  useEffect(() => {
    if (frozenAt !== undefined) return
    let rafId = 0
    let lastMs = 0

    const tick = (ms: number) => {
      rafId = requestAnimationFrame(tick)
      // Skip rendering when hidden (e.g. inactive tab with display: none)
      const svgEl = svgRef.current
      if (!svgEl || svgEl.getBoundingClientRect().width === 0) {
        lastMs = ms
        return
      }
      const dt = lastMs ? Math.min((ms - lastMs) / 1000, 0.064) : 0
      lastMs = ms
      clockRef.current += dt

      const now = clockRef.current
      const engine = engineRef.current!
      const { playing: isPlaying, cycle: curCycle, follow: isFollow } = propsRef.current

      if (isPlaying && curCycle && curCycle.length > 0) {
        if (now >= nextAtRef.current) {
          const nextIdx = (blockIdxRef.current + 1) % curCycle.length
          blockIdxRef.current = nextIdx
          const nextBlock = curCycle[nextIdx]
          engine.setState(nextBlock.state, now)
          nextAtRef.current = now + nextBlock.duration
        }
      }

      if (isFollow) {
        const curStateDef = STATE_BY_ID.get(engine.state)
        if (!curStateDef?.baseFace) {
          if (aimingRef.current) {
            engine.setLook(null, now, TURN_TIME)
            aimingRef.current = false
          }
        } else {
          const box = svgRef.current?.getBoundingClientRect()
          if (box && box.width > 0 && box.height > 0) {
            if (!aimingRef.current) turnSinceRef.current = now
            const halfW = Math.max(1, window.innerWidth / 2)
            const halfH = Math.max(1, window.innerHeight / 2)
            const ptr = pointerRef.current
            engine.setLook(
              centeredLookTarget({
                nx: ptr ? clamp((ptr.x - (box.left + box.width / 2)) / halfW, -1, 1) : 0,
                ny: ptr ? clamp((ptr.y - (box.top + box.height / 2)) / halfH, -1, 1) : 0,
                tour: easings.easeOutQuint(clamp((now - turnSinceRef.current) / 0.55)),
                pointer: ptr !== null,
              }),
              now
            )
            aimingRef.current = true
          }
        }
      }

      setLiveFrame(engine.sample(now))
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [frozenAt])

  const frame = frozenFrame ?? liveFrame

  const renderDot = (dot: BotFrame["dots"][number], key: string) => {
    const fill =
      dot.color ?? (dot.depth === undefined ? ink : mixHex(paper, ink, dot.depth))
    if (dot.d) {
      return (
        <path
          key={key}
          d={dot.d}
          fill={fill}
          opacity={dot.opacity}
          transform={`translate(${dot.x} ${dot.y}) rotate(${dot.rot ?? 0}) scale(${R})`}
        />
      )
    }
    return (
      <circle
        key={key}
        cx={dot.x}
        cy={dot.y}
        r={dot.r}
        fill={fill}
        opacity={dot.opacity}
      />
    )
  }

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox={`${-VB} ${-VB} ${VB * 2} ${VB * 2}`}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{ display: "block", overflow: "visible" }}
    >
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={-VB}
          y={-VB}
          width={VB * 2}
          height={VB * 2}
        >
          <path d={frame.bodyPath} fill="#fff" />
          {frame.eyes.map((eye, i) => (
            <path
              key={i}
              d={eye.d}
              transform={eye.matrix}
              opacity={eye.alpha}
              fill="#000"
            />
          ))}
          {frame.notch && (
            <circle
              cx={frame.notch.x}
              cy={frame.notch.y}
              r={frame.notch.r}
              fill="#000"
            />
          )}
        </mask>

        {frame.arcs.map((arc) => (
          <linearGradient
            key={arc.id}
            id={`${uid}-${arc.id}`}
            gradientUnits="userSpaceOnUse"
            x1={arc.grad.x1}
            y1={arc.grad.y1}
            x2={arc.grad.x2}
            y2={arc.grad.y2}
          >
            {arc.grad.stops.map((c, i) => (
              <stop
                key={i}
                offset={i / Math.max(1, arc.grad.stops.length - 1)}
                stopColor={c}
              />
            ))}
          </linearGradient>
        ))}
      </defs>

      {/* Back half of orbital rings */}
      <g fill="none" strokeLinecap="round">
        {frame.arcs.map((arc) => (
          <path
            key={`b${arc.id}`}
            d={arc.back}
            stroke={`url(#${uid}-${arc.id})`}
            strokeWidth={arc.width}
            opacity={arc.opacity}
          />
        ))}
      </g>

      {/* Burst particles behind body */}
      {frame.dotsBehind && (
        <g>{frame.dots.map((dot, i) => renderDot(dot, `pb-${i}`))}</g>
      )}

      {/* Main morphing body with masked spherical eyes */}
      <g opacity={frame.bodyAlpha}>
        <path d={frame.bodyPath} fill={paper} />
        <g mask={`url(#${maskId})`}>
          <rect x={-VB} y={-VB} width={VB * 2} height={VB * 2} fill={ink} />
        </g>
      </g>

      {/* Foreground dots / exclamation drop */}
      {!frame.dotsBehind && (
        <g>{frame.dots.map((dot, i) => renderDot(dot, `pf-${i}`))}</g>
      )}

      {/* Notification dot */}
      {frame.notif && (
        <circle
          cx={frame.notif.x}
          cy={frame.notif.y}
          r={frame.notif.r}
          fill={NOTIF_BLUE}
        />
      )}

      {/* Front half of orbital rings */}
      <g fill="none" strokeLinecap="round">
        {frame.arcs.map((arc) => (
          <path
            key={`f${arc.id}`}
            d={arc.front}
            stroke={`url(#${uid}-${arc.id})`}
            strokeWidth={arc.width}
            opacity={arc.opacity}
          />
        ))}
      </g>
    </svg>
  )
}
