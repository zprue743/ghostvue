/**
 * WCAG 2 contrast ratio between two opaque `#rrggbb` colors, for Vitest
 * contrast checks. Import it directly (not from `index.ts`, which is
 * Playwright-only). Callers check that their values are six-digit hex first;
 * any other input gives a meaningless ratio.
 */
export function relativeLuminance(hex: string): number {
  const numeric = Number.parseInt(hex.slice(1), 16)
  const channels = [(numeric >> 16) & 255, (numeric >> 8) & 255, numeric & 255]
  const linear = channels.map((channel) => {
    const srgb = channel / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export function wcagContrastRatio(firstHex: string, secondHex: string): number {
  const first = relativeLuminance(firstHex)
  const second = relativeLuminance(secondHex)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}
