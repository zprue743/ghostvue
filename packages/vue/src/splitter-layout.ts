import type { GhostSplitterLength } from './ghost-splitter'

/** The size that is drawn and the limits that apply, in percent. */
export interface SplitterLimits {
  readonly now: number
  readonly min: number
  readonly max: number
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

/** The first usable value as a percent, and 50 when there is none. */
export function resolveSplitterSize(...values: unknown[]): number {
  const size = values.find((value) => Number.isFinite(value))
  return typeof size === 'number' ? clamp(size, 0, 100) : 50
}

function parseLength(length: GhostSplitterLength): {
  value: number
  isPixels: boolean
} {
  // `parseFloat` also reads a number that arrived as text.
  const value = parseFloat(String(length))
  return {
    value: value > 0 ? value : 0,
    isPixels: String(length).endsWith('px'),
  }
}

export function toSplitterCss(length: GhostSplitterLength): string {
  const { value, isPixels } = parseLength(length)
  return `${String(value)}${isPixels ? 'px' : '%'}`
}

/**
 * The size that the CSS in GhostSplitterPanel draws for `size`. `total` is the
 * length of the splitter and `handle` that of its handle, both in pixels. With a
 * `total` of 0 nothing has been measured, and pixel limits are unknown.
 */
export function getSplitterLimits(
  size: number,
  min: GhostSplitterLength,
  secondaryMin: GhostSplitterLength,
  total: number,
  handle: number,
): SplitterLimits {
  const toPercent = (pixels: number): number =>
    total > 0 ? (pixels / total) * 100 : 0
  const [low, secondary] = [min, secondaryMin].map((length) => {
    const { value, isPixels } = parseLength(length)
    return isPixels ? toPercent(value) : value
  }) as [number, number]
  const space = Math.max(100 - toPercent(handle), 0)
  if (low + secondary > space) {
    // Both cannot be met, so they share what there is.
    const now = (space * low) / (low + secondary)
    return { now, min: now, max: now }
  }
  const max = space - secondary
  return { now: clamp(size, low, max), min: low, max }
}

/**
 * Rounds a size for the model to two decimals, inward at the limits, so that it
 * is short enough to save and still within them.
 */
export function roundSplitterSize(
  size: number,
  { min, max }: SplitterLimits,
): number {
  const low = Math.ceil(min * 100) / 100
  const high = Math.floor(max * 100) / 100
  return low > high ? min : clamp(Math.round(size * 100) / 100, low, high)
}

/**
 * Length of an element without and with its padding and borders, in pixels.
 * From the computed style, because `offsetWidth` is rounded and a client rect
 * changes with the scale of a parent.
 */
export function measureLength(
  element: Element,
  isHorizontal: boolean,
): { inner: number; outer: number } {
  const style = getComputedStyle(element)
  const read = (name: string): number =>
    parseFloat(style.getPropertyValue(name)) || 0
  const length = read(isHorizontal ? 'width' : 'height')
  const edges = (isHorizontal ? ['left', 'right'] : ['top', 'bottom']).reduce(
    (sum, side) => sum + read(`padding-${side}`) + read(`border-${side}-width`),
    0,
  )
  return style.boxSizing === 'border-box'
    ? { inner: Math.max(length - edges, 0), outer: length }
    : { inner: length, outer: length + edges }
}
