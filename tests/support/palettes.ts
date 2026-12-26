import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'

/**
 * The shipped palettes, and brand colors that pass every token pair while a
 * color mixed from two tokens can still fail.
 */
export const palettes = [
  'default',
  'calm',
  'vibrant',
  'mono',
  '#0f766e',
  '#767676',
  '#e11d48',
] as const

export type Palette = (typeof palettes)[number]

/** Value for `data-ghost-theme`. */
export function themeName(palette: Palette): string {
  return palette.startsWith('#') ? 'brand' : palette
}

/** Stylesheet to add to a page that already loads the default palette. */
export async function paletteCss(palette: Palette): Promise<string> {
  if (palette.startsWith('#')) {
    return defineTheme({ name: 'brand', primary: palette }).css
  }
  // The page already loads the default palette.
  if (palette === 'default') return ''
  return readFile(
    resolve(process.cwd(), `packages/themes/src/generated/${palette}.css`),
    'utf8',
  )
}
