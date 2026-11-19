import type { Look } from './engine'
import type { ExpressionId } from './expressions'
import { clamp, easings } from './math'

export const YAW_MAX = 22
export const PITCH_MAX = 16
export const PITCH = 6
export const TURN = 26
export const SPIN = 360
export const TURN_TIME = 1.1

export const HUMEURS: readonly ExpressionId[] = [
  'surpris',
  'heureux',
  'hilare',
  'excite',
  'fier',
  'blase'
]

export type GazeScript = (t: number) => Look

export const TOUR_TIME = 1.5

export const tourLook: GazeScript = (t) => ({
  yaw: 0,
  pitch: 0,
  mix: 0,
  spin: SPIN * (1 - easings.easeInOutCubic(clamp(t / TOUR_TIME))),
  wander: 1
})

export interface Aim {
  /** Horizontal offset from avatar center, -1 to 1 (right positive) */
  nx: number
  /** Vertical offset from avatar center, -1 to 1 (down positive) */
  ny: number
  /** Progress of entry turn, 0 to 1 */
  tour: number
  /** false = no active pointer, keeps gentle wandering alive */
  pointer: boolean
}

export function lookTarget({ nx, ny, tour, pointer }: Aim): Look {
  return {
    yaw: -TURN + nx * YAW_MAX,
    pitch: PITCH - ny * PITCH_MAX,
    mix: tour,
    spin: SPIN * (1 - tour),
    wander: pointer ? 0 : 1
  }
}

/**
 * Centered gaze target for a hero avatar placed in the middle of the viewport.
 * Smoothly tracks the pointer across the screen without turning away to a side panel.
 */
export function centeredLookTarget({ nx, ny, tour, pointer }: Aim): Look {
  return {
    yaw: nx * YAW_MAX,
    pitch: PITCH - ny * PITCH_MAX,
    mix: pointer ? tour : 0,
    spin: 0,
    wander: pointer ? 0 : 1
  }
}
