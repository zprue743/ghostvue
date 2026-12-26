import type { CompiledToken } from './compile-tokens.js'

export type ButtonSpotlightTone = 'primary' | 'neutral' | 'danger'

export const BUTTON_SPOTLIGHT_TONES: readonly ButtonSpotlightTone[]
export const BUTTON_SPOTLIGHT_TOKENS: readonly string[]
export const SPOTLIGHT_MIN_CONTRAST: number

export interface ButtonSpotlightContrast {
  /** The label on the glowing, hovered fill. */
  label: number
  /** The hovered fill with the glow against the one without it. */
  fill: number
}

export function measureButtonSpotlight(
  tokens: readonly CompiledToken[],
  tone: ButtonSpotlightTone,
  mode: 'light' | 'dark',
  color: string,
): ButtonSpotlightContrast

export function pickButtonSpotlight(
  tokens: readonly CompiledToken[],
  tone: ButtonSpotlightTone,
  mode: 'light' | 'dark',
): string

export function applyButtonSpotlights(tokens: CompiledToken[]): CompiledToken[]
