import {
  getTabbableElements,
  isDisabledElement,
  isFocusable,
} from './get-tabbable-elements'

/** What the form knows about one mounted field, besides its path. */
export interface GhostFormFieldHandle {
  /** Root of the field; null before mount. */
  readonly element: () => HTMLElement | null
  /** ID the field gives its control. */
  readonly controlId: () => string
  /** The field's own `disabled`. */
  readonly disabled: () => boolean
  /** The field does not show its messages (`:invalid="false"`). */
  readonly hidesErrors: () => boolean
}

/** One mounted field. Several can share a path. */
export interface GhostFormFieldEntry {
  readonly path: string
  readonly handle: GhostFormFieldHandle
}

/**
 * First enabled, visible control in `root` that is marked invalid. A composite
 * host, such as the fieldset of a radio group, cannot take focus itself, so
 * its first tab stop stands in. `accept` can leave out marked controls.
 */
export function findInvalidControl(
  root: ParentNode,
  accept: (marked: HTMLElement) => boolean = () => true,
): HTMLElement | undefined {
  for (const candidate of root.querySelectorAll<HTMLElement>(
    '[aria-invalid="true"]',
  )) {
    if (isDisabledElement(candidate) || !accept(candidate)) continue
    if (isFocusable(candidate)) return candidate
    const [first] = getTabbableElements(candidate)
    if (first && !isDisabledElement(first)) return first
  }
  return undefined
}

function findControl(root: HTMLElement, id: string): HTMLElement | null {
  const found = (root.getRootNode() as Document | ShadowRoot).getElementById(id)
  return found && root.contains(found) ? found : null
}

/** The control of a field that can take focus now. */
export function findFieldTarget(
  handle: GhostFormFieldHandle,
): HTMLElement | undefined {
  const root = handle.element()
  if (!root) return undefined
  const invalid = findInvalidControl(root)
  if (invalid) return invalid
  const control = findControl(root, handle.controlId())
  if (control && !isDisabledElement(control) && isFocusable(control)) {
    return control
  }
  return getTabbableElements(root).find(
    (element) => !isDisabledElement(element),
  )
}

const CONTROLS =
  'a[href],button,input:not([type="hidden"]),select,textarea,[contenteditable]:not([contenteditable="false"]),[tabindex]'

/**
 * The control a link can point at. It may be out of sight, such as in a hidden
 * tab panel, which `findFieldTarget` would skip.
 */
export function findLinkTarget(
  handle: GhostFormFieldHandle,
): HTMLElement | undefined {
  const visible = findFieldTarget(handle)
  if (visible) return visible
  const root = handle.element()
  if (!root) return undefined
  const enabled = [...root.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (element) => !isDisabledElement(element),
  )
  return (
    enabled.find(
      (element) => element.getAttribute('aria-invalid') === 'true',
    ) ??
    enabled.find((element) => element.id === handle.controlId()) ??
    enabled[0]
  )
}

/**
 * The mounted fields that a path belongs to: the ones with that name, or else
 * the ones with the longest name that leads to it, as `tags` does to `tags.1`.
 */
export function fieldsForPath(
  fields: readonly GhostFormFieldEntry[],
  path: string,
): readonly GhostFormFieldEntry[] {
  let best = ''
  for (const field of fields) {
    if (field.path === path) {
      best = path
      break
    }
    if (path.startsWith(`${field.path}.`) && field.path.length > best.length) {
      best = field.path
    }
  }
  return best ? fields.filter((field) => field.path === best) : []
}

/** Sorts by position in the document. */
export function compareDocumentOrder(a: Node, b: Node): number {
  if (a === b) return 0
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1
}
