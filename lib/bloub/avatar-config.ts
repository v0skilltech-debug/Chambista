import type { Block } from './cycles'
import { defaultCycle } from './cycles'
import { DEFAULT_EXPRESSION, type ExpressionId } from './expressions'
import { DEFAULT_COLOR, DEFAULT_SHAPE, type ColorId, type ShapeId } from './skins'

export type WaitingMode = 'subtle' | 'showcase' | 'gaze'
export type AvatarStyle = 'chambista-logo' | 'bloub-classic'

export interface BloubAvatarConfig {
  /** Official interactive Chambista Logo or classic Bloub orb */
  avatarStyle: AvatarStyle
  shape: ShapeId
  /** Either a preset ColorId or a custom #rrggbb hex string */
  color: string
  expression: ExpressionId
  waitingMode: WaitingMode
  /** Spring physics settings for Chambista Logo Avatar */
  stiffness: number
  damping: number
  soundEnabled: boolean
}

export const DEFAULT_AVATAR_CONFIG: BloubAvatarConfig = {
  avatarStyle: 'chambista-logo',
  shape: DEFAULT_SHAPE as ShapeId,
  color: DEFAULT_COLOR,
  expression: DEFAULT_EXPRESSION as ExpressionId,
  waitingMode: 'subtle',
  stiffness: 0.13,
  damping: 0.78,
  soundEnabled: false,
}

export const AVATAR_STORAGE_KEY = 'chambista_bloub_avatar_v2'

export const SHAPE_LABELS: Record<ShapeId, string> = {
  cercle: 'Círculo',
  galet: 'Guijarro',
  squircle: 'Squircle',
  capsule: 'Cápsula',
  triangle: 'Triángulo',
  hexagone: 'Hexágono',
  nuage: 'Nube',
  goutte: 'Gota',
}

export const COLOR_LABELS: Record<ColorId, string> = {
  encre: 'Negro Bloub',
  'chambista-azul': 'Azul Chambista',
  'chambista-naranja': 'Naranja Chambista',
  brun: 'Tierra',
  rouge: 'Rojo',
  orange: 'Naranja suave',
  ambre: 'Ámbar',
  vert: 'Esmeralda',
  turquoise: 'Turquesa',
  bleu: 'Azul cielo',
  violet: 'Violeta',
  rose: 'Rosa',
  gris: 'Grafito',
  creme: 'Crema',
}

export const EXPRESSION_LABELS: Record<ExpressionId, string> = {
  neutre: 'Neutral',
  attentif: 'Atento',
  surpris: 'Sorprendido',
  excite: 'Entusiasta',
  heureux: 'Feliz',
  hilare: 'Alegre',
  curieux: 'Curioso',
  fier: 'Orgulloso',
  timide: 'Tímido',
  confus: 'Confundido',
  mefiant: 'Observador',
  colere: 'Serio',
  triste: 'Triste',
  effraye: 'Asombrado',
  blase: 'Relajado',
  somnolent: 'Tranquilo',
}

/**
 * Subtle lively idle sequence for waiting on the user to type or tap the mic.
 * Spends most time in `idle` (following the cursor, breathing & blinking)
 * with occasional playful micro-animations (`wink`, `swirl`, `wide`).
 */
export const SUBTLE_WAITING_CYCLE: Block[] = [
  { state: 'idle', duration: 4.2 },
  { state: 'wink', duration: 1.4 },
  { state: 'idle', duration: 4.8 },
  { state: 'swirl', duration: 1.4 },
  { state: 'idle', duration: 5.0 },
  { state: 'wide', duration: 1.5 },
]

/** Full 14-state Bloub showcase sequence from jeremy-prt/bloub. */
export const FULL_SHOWCASE_CYCLE: Block[] = defaultCycle().blocks

/** Listening cycle when the microphone is active. */
export const LISTENING_CYCLE: Block[] = [
  { state: 'orbit', duration: 3.4 },
  { state: 'swirl', duration: 1.4 },
]

/** Analyzing cycle while AI is diagnosing the request. */
export const ANALYZING_CYCLE: Block[] = [
  { state: 'thinking', duration: 2.6 },
  { state: 'comet', duration: 2.4 },
  { state: 'burst', duration: 2.6 },
]

export function loadAvatarConfig(): BloubAvatarConfig {
  if (typeof window === 'undefined') return DEFAULT_AVATAR_CONFIG
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY)
    if (!raw) return DEFAULT_AVATAR_CONFIG
    const parsed = JSON.parse(raw) as Partial<BloubAvatarConfig>
    return {
      avatarStyle:
        parsed.avatarStyle === 'chambista-logo' || parsed.avatarStyle === 'bloub-classic'
          ? parsed.avatarStyle
          : DEFAULT_AVATAR_CONFIG.avatarStyle,
      shape: (parsed.shape && parsed.shape in SHAPE_LABELS ? parsed.shape : DEFAULT_AVATAR_CONFIG.shape) as ShapeId,
      color: typeof parsed.color === 'string' && parsed.color.length > 0 ? parsed.color : DEFAULT_AVATAR_CONFIG.color,
      expression: (parsed.expression && parsed.expression in EXPRESSION_LABELS
        ? parsed.expression
        : DEFAULT_AVATAR_CONFIG.expression) as ExpressionId,
      waitingMode:
        parsed.waitingMode === 'subtle' || parsed.waitingMode === 'showcase' || parsed.waitingMode === 'gaze'
          ? parsed.waitingMode
          : DEFAULT_AVATAR_CONFIG.waitingMode,
      stiffness:
        typeof parsed.stiffness === 'number' && Number.isFinite(parsed.stiffness)
          ? Math.max(0.04, Math.min(0.28, parsed.stiffness))
          : DEFAULT_AVATAR_CONFIG.stiffness,
      damping:
        typeof parsed.damping === 'number' && Number.isFinite(parsed.damping)
          ? Math.max(0.55, Math.min(0.92, parsed.damping))
          : DEFAULT_AVATAR_CONFIG.damping,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_AVATAR_CONFIG.soundEnabled,
    }
  } catch {
    return DEFAULT_AVATAR_CONFIG
  }
}

export function saveAvatarConfig(cfg: BloubAvatarConfig) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(cfg))
  } catch {
    // ignore quota errors
  }
}
