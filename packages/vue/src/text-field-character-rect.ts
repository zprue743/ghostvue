import type { ClientRectObject } from '@floating-ui/dom'

/** Properties that decide where a text field puts its characters. */
const TEXT_LAYOUT = [
  'direction',
  'font-family',
  'font-feature-settings',
  'font-kerning',
  'font-size',
  'font-stretch',
  'font-style',
  'font-variant',
  'font-variation-settings',
  'font-weight',
  'letter-spacing',
  'line-break',
  'line-height',
  'overflow-wrap',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'tab-size',
  'text-align',
  'text-indent',
  'text-transform',
  'unicode-bidi',
  'word-break',
  'word-spacing',
]

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Viewport rectangle of the character at `index` in a text field, or the
 * nearest edge of the field while the character is scrolled out of it.
 *
 * Browsers do not expose this position, so the text is laid out again in an
 * invisible copy that exists only during the call.
 */
export function textFieldCharacterRect(
  field: HTMLTextAreaElement | HTMLInputElement,
  index: number,
): ClientRectObject {
  const { ownerDocument: document, value } = field
  const isSingleLine = field.tagName === 'INPUT'
  const style = getComputedStyle(field)

  const copy = document.createElement('div')
  // Page rules for `div` and `span` must not reach the copy.
  copy.style.all = 'initial'
  for (const property of TEXT_LAYOUT) {
    copy.style.setProperty(property, style.getPropertyValue(property))
  }
  copy.style.position = 'fixed'
  copy.style.top = '0'
  copy.style.left = '0'
  copy.style.visibility = 'hidden'
  copy.style.boxSizing = 'border-box'
  copy.style.width = `${String(field.clientWidth)}px`
  copy.style.whiteSpace = isSingleLine ? 'pre' : style.whiteSpace

  const character = document.createElement('span')
  character.style.all = 'unset'
  character.textContent = value.charAt(index)
  // The rest of the line decides whether the word wraps.
  const lineEnd = value.indexOf('\n', index)
  copy.append(
    value.slice(0, index),
    character,
    value.slice(index + 1, lineEnd < 0 ? undefined : lineEnd),
  )
  document.body.append(copy)
  const origin = copy.getBoundingClientRect()
  const rect = character.getBoundingClientRect()
  copy.remove()

  const box = field.getBoundingClientRect()
  // Differs from 1 inside a scaled parent.
  const scale = box.width / field.offsetWidth || 1
  const x = (offset: number): number =>
    clamp(
      box.left + (field.clientLeft + offset - field.scrollLeft) * scale,
      box.left,
      box.right,
    )
  const y = (offset: number): number =>
    clamp(
      box.top + (field.clientTop + offset - field.scrollTop) * scale,
      box.top,
      box.bottom,
    )
  const left = x(rect.left - origin.left)
  // A single-line field centers its text, so the list keeps clear of the box.
  const top = isSingleLine ? box.top : y(rect.top - origin.top)
  const bottom = isSingleLine ? box.bottom : y(rect.bottom - origin.top)
  const right = x(rect.right - origin.left)
  return {
    x: left,
    y: top,
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  }
}
