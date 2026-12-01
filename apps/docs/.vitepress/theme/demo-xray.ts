/**
 * Pure helpers behind the docs X-ray toggle (`DemoXrayLayer.vue`). X-ray
 * fades a demo's themed skin and draws every `[data-part]` element as a
 * dashed outline labelled with its part name, which makes the headless
 * structure under a recipe visible.
 *
 * The outlines live in a separate overlay instead of CSS on the parts
 * themselves for three reasons:
 * - The demo is faded with `opacity` on its container, and opacity applies
 *   to every descendant, so outlines drawn on the parts would fade too.
 * - Labels from `::before { content: attr(data-part) }` are generated
 *   content, which screen readers read, and they need a positioned ancestor
 *   that would change the demo's layout. Void elements such as `<input>`
 *   cannot have them at all.
 * - An overlay cannot change the demo's layout or restyle a part.
 *
 * Everything here is a function of measured rectangles so the placement
 * rules are unit-testable without a browser.
 */

/** Selector for the structure X-ray reveals; the headless styling contract. */
export const XRAY_PART_SELECTOR = '[data-part]'

/**
 * Rough advance of one label character, in CSS pixels, for the 10px mono
 * label face. Used only to predict label overlap before rendering; an
 * over-estimate hides a label that would have fit, never the reverse.
 */
export const XRAY_LABEL_CHAR_PX = 6.4

/** Label height plus horizontal padding, in CSS pixels, matching `demo-xray.css`. */
export const XRAY_LABEL_HEIGHT_PX = 14
export const XRAY_LABEL_PADDING_PX = 8

/** A rectangle relative to the overlay's own top-left corner. */
export interface XrayRect {
  x: number
  y: number
  width: number
  height: number
}

/** One outlined part, ready to render. */
export interface XrayBox extends XrayRect {
  /** Text drawn on the outline, for example `tabs · trigger`. */
  label: string
  /**
   * False when the label would cover an earlier label. The outline is still
   * drawn; only the text is dropped, so dense parts (table cells, calendar
   * days) do not stack into an unreadable smear.
   */
  showLabel: boolean
  /** The part holds keyboard focus; drawn solid so focus stays visible. */
  focused: boolean
}

const GHOST_PREFIX = 'ghost-'
const MARKER_PREFIX = 'data-ghost-'
/** A recipe class (`ghost-date-picker-trigger`), not a BEM element (`__list`). */
const RECIPE_CLASS = /^ghost-[a-z0-9]+(?:-[a-z0-9]+)*$/
/** Shared scope classes that name no component. */
const NON_COMPONENT_CLASSES = new Set(['ghost-themed-scope'])

/**
 * Component prefix for a part. Part names alone repeat across components
 * (`root`, `trigger`, `content`), so the prefix says which component a part
 * belongs to. Two sources, most specific first:
 *
 * 1. The empty marker attribute some components put beside `data-part`
 *    (`data-ghost-tabs=""`). Valued `data-ghost-*` attributes
 *    (`data-ghost-tabs-value="a"`) carry state, not identity, and are skipped.
 * 2. The themed recipe class (`ghost-button`, `ghost-date-picker-trigger`),
 *    with a trailing `-<part>` removed. Headless demos have no recipe class,
 *    so their parts show the bare part name.
 */
export function partScope(element: Element): string | undefined {
  for (const attribute of element.attributes) {
    if (
      attribute.value === '' &&
      attribute.name.startsWith(MARKER_PREFIX) &&
      attribute.name.length > MARKER_PREFIX.length
    ) {
      return attribute.name.slice(MARKER_PREFIX.length)
    }
  }
  const part = element.getAttribute('data-part') ?? ''
  for (const name of element.classList) {
    if (!RECIPE_CLASS.test(name) || NON_COMPONENT_CLASSES.has(name)) continue
    const scope = name.slice(GHOST_PREFIX.length)
    const suffix = `-${part}`
    return part && scope.endsWith(suffix) && scope !== suffix.slice(1)
      ? scope.slice(0, -suffix.length)
      : scope
  }
  return undefined
}

/** Visible label for a part: `scope · part`, or the bare part name. */
export function partLabel(element: Element): string {
  const part = element.getAttribute('data-part') ?? ''
  const scope = partScope(element)
  return scope ? `${scope} · ${part}` : part
}

/** Predicted label box at the outline's top-left corner. */
export function labelRect(box: XrayRect, label: string): XrayRect {
  return {
    x: box.x,
    y: box.y,
    width: label.length * XRAY_LABEL_CHAR_PX + XRAY_LABEL_PADDING_PX,
    height: XRAY_LABEL_HEIGHT_PX,
  }
}

function intersects(a: XrayRect, b: XrayRect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

/**
 * Decide which labels to draw. Parts arrive in document order, so an outer
 * part (a table root) claims its corner before the inner parts that share
 * it, and the first of a run of identical siblings keeps its label. A label
 * is dropped when it would cover one already placed.
 */
export function placeLabels(
  parts: readonly (XrayRect & { label: string; focused: boolean })[],
): XrayBox[] {
  const placed: XrayRect[] = []
  return parts.map((part) => {
    const rect = labelRect(part, part.label)
    const showLabel = !placed.some((other) => intersects(rect, other))
    if (showLabel) placed.push(rect)
    return { ...part, showLabel }
  })
}

/**
 * Measure every part under `target`, relative to `origin` (the overlay).
 * Parts with no box (`display: none`, collapsed panels, closed content kept
 * in the DOM) are skipped so the overlay draws only what the reader sees.
 * The focused part is the innermost part containing `document.activeElement`.
 */
export function measureParts(target: Element, origin: Element): XrayBox[] {
  const originRect = origin.getBoundingClientRect()
  const active = typeof document === 'undefined' ? null : document.activeElement
  const focusedPart =
    active && target.contains(active)
      ? active.closest(XRAY_PART_SELECTOR)
      : null
  const parts: (XrayRect & { label: string; focused: boolean })[] = []
  for (const element of target.querySelectorAll(XRAY_PART_SELECTOR)) {
    const rect = element.getBoundingClientRect()
    /*
     * Skips parts with no box and visually hidden text (a 1px clipped box
     * whose outline would be an unreadable dot). A 1px separator is wider
     * or taller than that in its other dimension, so it is kept.
     */
    if (rect.width <= 1 && rect.height <= 1) continue
    parts.push({
      x: rect.left - originRect.left,
      y: rect.top - originRect.top,
      width: rect.width,
      height: rect.height,
      label: partLabel(element),
      focused: element === focusedPart,
    })
  }
  return placeLabels(parts)
}
