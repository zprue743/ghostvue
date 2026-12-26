import type { GhostHostAttributes } from './ghost-host-attributes'

export interface GhostColorSwatchOwnProps {
  /** Any CSS color, `var(--name)`, or a bare custom property name (`--name`). */
  color: string
}

/** Props of GhostColorSwatch, including the native `span` attributes. */
export type GhostColorSwatchProps = GhostColorSwatchOwnProps &
  GhostHostAttributes<'span', 'color'>

const ALLOWED_CHARACTERS = /^[a-z\d #%.,/()+\-*_]+$/i
const REQUESTS_OR_COMMENTS = /url\(|image\(|image-set\(|\/\*/i

function hasBalancedParentheses(value: string): boolean {
  let depth = 0
  for (const character of value) {
    if (character === '(') depth += 1
    else if (character === ')') depth -= 1
    if (depth < 0) return false
  }
  return depth === 0
}

/**
 * Returns the value to write into the inline custom property, or `null` when it
 * could end the declaration in a server-rendered `style` attribute, swallow the
 * ones after it, or load a resource. This is an injection guard, not a color
 * validator: the browser decides whether the value is a color.
 */
export function normalizeSwatchColor(color: string): string | null {
  // Untyped callers can pass a missing value, which must not break the page.
  const trimmed = typeof color === 'string' ? color.trim() : ''
  const value = /^--[\w-]+$/.test(trimmed) ? `var(${trimmed})` : trimmed
  return ALLOWED_CHARACTERS.test(value) &&
    !REQUESTS_OR_COMMENTS.test(value) &&
    hasBalancedParentheses(value)
    ? value
    : null
}
