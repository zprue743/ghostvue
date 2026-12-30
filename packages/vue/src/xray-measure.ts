import type { ComponentInternalInstance } from 'vue'

/**
 * Finds, names and measures the `[data-part]` elements that an X-ray view
 * outlines: Ghost X-Ray (`xray.ts`) in an application and the X-ray toggle of
 * the documentation (`DemoXrayLayer.vue`).
 *
 * Both draw in a separate overlay and not with CSS on the parts, for three
 * reasons:
 * - The documentation fades the demo with `opacity` on its container, which
 *   applies to every descendant, so outlines on the parts would fade too.
 * - Labels from `::before { content: attr(data-part) }` are generated
 *   content, which screen readers read, and they need a positioned ancestor
 *   that would change the layout. Void elements such as `<input>` cannot have
 *   them at all.
 * - An overlay cannot change the layout or restyle a part.
 */

/** Selector for the structure X-ray reveals; the headless styling contract. */
export const XRAY_PART_SELECTOR = '[data-part]'

/**
 * Rough advance of one label character, in CSS pixels, for the 10px mono
 * label face. Used only to predict label overlap before rendering; an
 * over-estimate hides a label that would have fit, never the reverse.
 */
export const XRAY_LABEL_CHAR_PX = 6.4

/** Label height plus horizontal padding, in CSS pixels, as both stylesheets set it. */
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
const COMPONENT_NAME = /^Ghost[A-Z]/
/** Shared scope classes that name no component. */
const NON_COMPONENT_CLASSES = new Set(['ghost-themed-scope'])
/** The element that many themed components put around their part. */
const THEMED_SCOPE_SELECTOR = '.ghost-themed-scope:not([data-part])'

/**
 * Component prefix for a part. Part names alone repeat across components
 * (`root`, `trigger`, `content`), so the prefix says which component a part
 * belongs to. Three sources, most specific first:
 *
 * 1. The empty marker attribute some components put beside `data-part`
 *    (`data-ghost-tabs=""`). Valued `data-ghost-*` attributes
 *    (`data-ghost-tabs-value="a"`) carry state, not identity, and are skipped.
 * 2. The themed recipe class (`ghost-button`, `ghost-date-picker-trigger`),
 *    with a trailing `-<part>` removed.
 * 3. The name of the GhostVue component that owns the element, which Vue
 *    records in development. In a production page, such as the documentation, a
 *    headless part shows its bare name.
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
    return withoutPart(name.slice(GHOST_PREFIX.length), part)
  }
  for (const { type } of partComponents(element)) {
    const name = type.__name ?? type.name
    if (!name || !COMPONENT_NAME.test(name)) continue
    const kebab = name.replace(/([a-z\d])(?=[A-Z])/g, '$1-').toLowerCase()
    return withoutPart(kebab.slice(GHOST_PREFIX.length), part)
  }
  return undefined
}

/** `select-trigger` without the part `trigger` is `select`. */
function withoutPart(scope: string, part: string): string {
  const suffix = `-${part}`
  return part && scope.endsWith(suffix) ? scope.slice(0, -suffix.length) : scope
}

/** `ctx` is the component whose template wrote the vnode. */
interface OwnedVNode {
  ctx?: ComponentInternalInstance | null
}

/** What Vue writes on an element in development. */
interface VueElement extends Element {
  __vnode?: OwnedVNode
  __vueParentComponent?: ComponentInternalInstance | null
}

/**
 * Whether a component has a vnode tree. Vue 3.5 types every `instance.parent`
 * as one that does. Vue 3.6 doesn't, because the parent can be a Vapor
 * component, which renders without vnodes.
 */
function hasVNodeTree(
  instance: Pick<ComponentInternalInstance, 'uid'>,
): instance is ComponentInternalInstance {
  return 'subTree' in instance && Boolean(instance.subTree)
}

/**
 * The components that own `element`: the one whose template contains it, and
 * each one around whose only element it is, apart from a themed scope. The
 * component that rendered it is not always one of them, because an element in a
 * slot belongs to the template that filled the slot. Vue records this only in
 * development.
 */
export function partComponents(
  element: Element,
): Set<ComponentInternalInstance> {
  const { __vnode, __vueParentComponent } = element as VueElement
  const owners = new Set<ComponentInternalInstance>()
  if (__vnode?.ctx) owners.add(__vnode.ctx)
  let root = element
  let inner: ComponentInternalInstance | undefined
  let around = __vueParentComponent
  while (around) {
    if (around.subTree.el !== root) {
      const scope = root.parentElement
      const isScoped =
        scope !== null &&
        around.subTree.el === scope &&
        (inner?.vnode as OwnedVNode | undefined)?.ctx === around &&
        scope.matches(THEMED_SCOPE_SELECTOR)
      if (!isScoped) break
      root = scope
    }
    owners.add(around)
    inner = around
    const parent = around.parent
    around = parent && hasVNodeTree(parent) ? parent : null
  }
  return owners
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

/** The element around `element` on the page, also out of a shadow root. */
export function composedParent(element: Element): Element | null {
  if (element.assignedSlot) return element.assignedSlot
  if (element.parentElement) return element.parentElement
  const root = element.getRootNode()
  return root instanceof ShadowRoot ? root.host : null
}

/** The innermost part around `element`, itself included. */
export function closestPart(element: Element | null): Element | null {
  for (let node = element; node; node = composedParent(node)) {
    if (node.matches(XRAY_PART_SELECTOR)) return node
  }
  return null
}

/** The document and its open shadow roots, with the parts in all of them. */
export function findParts(skip?: Element): { roots: Node[]; parts: Element[] } {
  const roots: Node[] = [document]
  const parts: Element[] = []
  const visit = (root: ParentNode) => {
    for (const node of root.querySelectorAll('*')) {
      if (node === skip) continue
      if (node.matches(XRAY_PART_SELECTOR)) parts.push(node)
      if (node.shadowRoot) {
        roots.push(node.shadowRoot)
        visit(node.shadowRoot)
      }
    }
  }
  visit(document)
  return { roots, parts }
}

/** The focused element, also inside open shadow roots. */
export function deepActiveElement(): Element | null {
  let active = document.activeElement
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement
  }
  return active
}

/**
 * The part of `rect` its scroll containers leave visible, or `undefined` when
 * none is. The overlay sits outside every scroll box on the page (a feed, a
 * wide table), so it has to apply their clipping itself; otherwise outlines
 * of rows scrolled out of view would float over the content around it.
 *
 * Walks from the part up to `stopAt` (inclusive), intersecting with the
 * padding box of each ancestor whose `overflow` clips, per axis. An
 * absolutely positioned box escapes the overflow of ancestors below its
 * containing block (an inline popover over a scrolling stage), and a fixed
 * one escapes them all, so those ancestors are skipped. Transforms that
 * create a containing block are not modelled. `<html>` and `<body>` hand their
 * `overflow` to the window, so they never clip here.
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
    let ancestor = composedParent(element);
    ancestor && ancestor !== document.body && escape !== 'fixed';
    ancestor = composedParent(ancestor)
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

/** Reads each computed style once. Make a new one for each measurement. */
export function createStyleReader(): (element: Element) => CSSStyleDeclaration {
  const styles = new Map<Element, CSSStyleDeclaration>()
  return (element) => {
    let style = styles.get(element)
    if (!style) {
      style = getComputedStyle(element)
      styles.set(element, style)
    }
    return style
  }
}

/** The visible area of `element` in the window, or `undefined` without one. */
export function visibleRect(
  element: Element,
  stopAt: Element,
  styleOf: (element: Element) => CSSStyleDeclaration,
): XrayRect | undefined {
  const rect = element.getBoundingClientRect()
  /*
   * Skips parts with no box and visually hidden text (a 1px clipped box
   * whose outline would be an unreadable dot). A 1px separator is wider
   * or taller than that in its other dimension, so it is kept.
   */
  if (rect.width <= 1 && rect.height <= 1) return undefined
  if (styleOf(element).visibility === 'hidden') return undefined
  return clipToAncestors(element, rect, stopAt, styleOf)
}

/**
 * Measure the given parts under `target`, relative to `origin` (the corner of
 * the overlay). Parts with no box (`display: none`, collapsed panels, closed
 * content kept in the DOM) or scrolled out of view are skipped, and partly
 * scrolled parts are cut to their visible area, so the overlay draws only what
 * the reader sees.
 */
export function measureParts(
  target: Element,
  origin: { readonly left: number; readonly top: number },
  parts: Iterable<Element> = target.querySelectorAll(XRAY_PART_SELECTOR),
  styleOf = createStyleReader(),
): XrayBox[] {
  const focusedPart = closestPart(deepActiveElement())
  const measured: (XrayRect & { label: string; focused: boolean })[] = []
  for (const element of parts) {
    const visible = visibleRect(element, target, styleOf)
    if (!visible) continue
    measured.push({
      x: visible.x - origin.left,
      y: visible.y - origin.top,
      width: visible.width,
      height: visible.height,
      label: partLabel(element),
      focused: element === focusedPart,
    })
  }
  return placeLabels(measured)
}
