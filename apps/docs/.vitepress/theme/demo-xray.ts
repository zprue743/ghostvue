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

/** Clipping CSS `overflow` values; `visible` is the only one that does not clip. */
function clipsOverflow(value: string): boolean {
  return value !== 'visible'
}

/**
 * The part of `rect` its scroll containers leave visible, or `undefined` when
 * none is. The overlay sits outside every scroll box in the demo (a feed, a
 * wide table), so it has to apply their clipping itself; otherwise outlines
 * of rows scrolled out of view would float over the demo's header.
 *
 * Walks from the part up to `stopAt` (inclusive), intersecting with the
 * padding box of each ancestor whose `overflow` clips, per axis. An
 * absolutely positioned box escapes the overflow of ancestors below its
 * containing block (an inline popover over a scrolling stage), and a fixed
 * one escapes them all, so those ancestors are skipped. Transforms that
 * create a containing block are not modelled; no demo relies on one.
 */
export function clipToAncestors(
  element: Element,
  rect: XrayRect,
  stopAt: Element,
  styleOf: (element: Element) => CSSStyleDeclaration,
): XrayRect | undefined {
  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.width
  let bottom = rect.y + rect.height
  let escape = styleOf(element).position
  for (
    let ancestor = element.parentElement;
    ancestor && escape !== 'fixed';
    ancestor = ancestor.parentElement
  ) {
    const style = styleOf(ancestor)
    const positioned = style.position !== 'static'
    if (escape !== 'absolute' || positioned) {
      const clipX = clipsOverflow(style.overflowX)
      const clipY = clipsOverflow(style.overflowY)
      if (clipX || clipY) {
        const box = ancestor.getBoundingClientRect()
        const innerLeft = box.left + ancestor.clientLeft
        const innerTop = box.top + ancestor.clientTop
        if (clipX) {
          left = Math.max(left, innerLeft)
          right = Math.min(right, innerLeft + ancestor.clientWidth)
        }
        if (clipY) {
          top = Math.max(top, innerTop)
          bottom = Math.min(bottom, innerTop + ancestor.clientHeight)
        }
      }
      escape = style.position
    }
    if (ancestor === stopAt) break
  }
  if (right - left < 1 || bottom - top < 1) return undefined
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/**
 * Measure every part under `target`, relative to `origin` (the overlay).
 * Parts with no box (`display: none`, collapsed panels, closed content kept
 * in the DOM) or scrolled out of view are skipped, and partly scrolled parts
 * are cut to their visible area, so the overlay draws only what the reader
 * sees.
 * The focused part is the innermost part containing `document.activeElement`.
 */
export function measureParts(target: Element, origin: Element): XrayBox[] {
  const originRect = origin.getBoundingClientRect()
  const active = typeof document === 'undefined' ? null : document.activeElement
  const focusedPart =
    active && target.contains(active)
      ? active.closest(XRAY_PART_SELECTOR)
      : null
  const styles = new Map<Element, CSSStyleDeclaration>()
  const styleOf = (element: Element): CSSStyleDeclaration => {
    let style = styles.get(element)
    if (!style) {
      style = getComputedStyle(element)
      styles.set(element, style)
    }
    return style
  }
  const parts: (XrayRect & { label: string; focused: boolean })[] = []
  for (const element of target.querySelectorAll(XRAY_PART_SELECTOR)) {
    const rect = element.getBoundingClientRect()
    /*
     * Skips parts with no box and visually hidden text (a 1px clipped box
     * whose outline would be an unreadable dot). A 1px separator is wider
     * or taller than that in its other dimension, so it is kept.
     */
    if (rect.width <= 1 && rect.height <= 1) continue
    const visible = clipToAncestors(element, rect, target, styleOf)
    if (!visible) continue
    parts.push({
      x: visible.x - originRect.left,
      y: visible.y - originRect.top,
      width: visible.width,
      height: visible.height,
      label: partLabel(element),
      focused: element === focusedPart,
    })
  }
  return placeLabels(parts)
}
