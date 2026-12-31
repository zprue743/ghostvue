import type { Locator } from '@playwright/test'

import { expect } from './playground'

/**
 * Paint of a built-in per-row `ghost-button` that an opt-in recipe quiets to
 * the neutral outline look through the button recipe's `--ghost-button-*`
 * inputs (board Move to…, Gantt Edit dates, query builder Add condition, Add
 * group and Remove, scheduler Reschedule and Select).
 *
 * Contrast is measured against the first opaque background behind the button,
 * because the outline button itself is transparent or has that same color. Hover and focus are read
 * through the button recipe's `data-visual-state` freeze hook, so the check
 * does not depend on pointer position or the focus-visible heuristic; the
 * attribute is removed again before returning, and transitions are finished
 * so settled values are read.
 */
export interface QuietButtonPaint {
  background: string
  /** The first opaque background behind the button. */
  behind: string
  backgroundImage: string
  boxShadow: string
  /** Label against what is behind the button. */
  text: number
  /** Outline border against what is behind the button. */
  border: number
  /** Opacity of the hover state layer (the `::after` tint). */
  hoverLayer: number
  focus: { style: string; ring: number }
}

export async function quietButtonPaint(
  target: Locator,
): Promise<QuietButtonPaint> {
  return target.evaluate((element) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No 2D canvas context')
    const luminance = (color: string): number => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
      const channel = (value: number) => {
        const c = value / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const ratio = (first: string, second: string) => {
      const a = luminance(first)
      const b = luminance(second)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    let behind = 'rgb(255, 255, 255)'
    for (let node = element.parentElement; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor
      if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') {
        behind = color
        break
      }
    }
    const style = getComputedStyle(element)
    const rest = {
      background: style.backgroundColor,
      behind,
      backgroundImage: style.backgroundImage,
      boxShadow: style.boxShadow,
      text: ratio(style.color, behind),
      border: ratio(style.borderTopColor, behind),
    }
    // State layers and the ring fade in; read their settled values.
    const settle = () => {
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.finish()
      }
    }
    const previous = element.getAttribute('data-visual-state')
    element.setAttribute('data-visual-state', 'hover')
    settle()
    const hoverLayer = Number(getComputedStyle(element, '::after').opacity)
    element.setAttribute('data-visual-state', 'focus-visible')
    settle()
    const focused = getComputedStyle(element)
    const focus = {
      style: focused.outlineStyle,
      ring: ratio(focused.outlineColor, behind),
    }
    if (previous === null) element.removeAttribute('data-visual-state')
    else element.setAttribute('data-visual-state', previous)
    return { ...rest, hoverLayer, focus }
  })
}

/**
 * Asserts the quiet outline look: transparent (or `filled` with the color
 * behind it, for a button that covers text), no gradient or shadow, a 4.5:1
 * label, a visible hover layer and a solid 3:1 focus ring.
 */
export async function expectQuietButton(
  target: Locator,
  label: string,
  { filled = false }: { filled?: boolean } = {},
): Promise<void> {
  const paint = await quietButtonPaint(target)
  expect(paint.background, label).toBe(
    filled ? paint.behind : 'rgba(0, 0, 0, 0)',
  )
  expect(paint.backgroundImage, label).toBe('none')
  expect(paint.boxShadow, label).toBe('none')
  expect(paint.text, `${label} text`).toBeGreaterThanOrEqual(4.5)
  expect(paint.hoverLayer, `${label} hover`).toBeGreaterThan(0)
  expect(paint.focus.style, `${label} focus`).toBe('solid')
  expect(paint.focus.ring, `${label} focus ring`).toBeGreaterThanOrEqual(3)
}

/**
 * Asserts that the recipe's inputs lose to an unlayered consumer rule, and
 * that forced colors repaint the button with system colors.
 */
export async function expectQuietButtonDefers(
  target: Locator,
  selector: string,
  label: string,
): Promise<void> {
  const page = target.page()
  const rest = await target.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )
  const style = await page.addStyleTag({
    content: `.ghost-theme ${selector} { --ghost-button-background: rgb(1, 2, 3); }`,
  })
  await expect(target, `${label} consumer`).toHaveCSS(
    'background-color',
    'rgb(1, 2, 3)',
  )
  await style.evaluate((node) => {
    node.parentNode?.removeChild(node)
  })
  await expect(target, label).toHaveCSS('background-color', rest)
  await page.emulateMedia({ forcedColors: 'active' })
  const forced = await target.evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      image: computed.backgroundImage,
      shadow: computed.boxShadow,
      sameAsText: computed.borderTopColor === computed.color,
    }
  })
  expect(forced, `${label} forced colors`).toEqual({
    image: 'none',
    shadow: 'none',
    sameAsText: true,
  })
  await page.emulateMedia({ forcedColors: 'none' })
}
