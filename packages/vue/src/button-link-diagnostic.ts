import { logGhostCode } from './dev-codes'

/** What people pass when they expect the button to be a link. */
const LINK_ATTRIBUTES = ['as', 'href', 'to'] as const

/**
 * Logs GHOST295 when a button is given link attributes, and reports whether it
 * did. `GhostButton` has no `as`, so these land on the native button and do
 * nothing. A value of `undefined` or `null` sets no attribute and stays quiet,
 * which keeps a wrapper that forwards an optional `href` silent.
 */
export function warnLinkAttributes(
  attrs: Readonly<Record<string, unknown>>,
): boolean {
  const passed = LINK_ATTRIBUTES.filter((name) => attrs[name] != null)
  if (passed.length === 0) return false
  logGhostCode('GHOST295', { attributes: passed.join(', ') })
  return true
}
