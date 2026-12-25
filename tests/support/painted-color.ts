import type { Locator } from '@playwright/test'

export interface PaintLayer {
  color: string
  opacity?: number
}

/**
 * The `#rrggbb` color a browser paints when layers are stacked, first one at
 * the bottom. A canvas does the blending, so `color-mix()` results and partial
 * opacity come out as they appear on screen.
 */
export async function paintedColor(
  locator: Locator,
  layers: readonly PaintLayer[],
): Promise<string> {
  return locator.evaluate((_, stack) => {
    const context = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('A 2D canvas is required to blend colors')
    for (const { color, opacity = 1 } of stack) {
      context.globalAlpha = opacity
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
    }
    const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
    return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
  }, layers)
}
