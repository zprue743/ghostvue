import { withBase } from 'vitepress'

/**
 * Anchors the billing page had while it lived at `/examples/`. The billing
 * screen's only fixed id is its heading; every other id comes from `useId()`
 * and was never stable enough to link to.
 */
export const LEGACY_BILLING_ANCHORS: ReadonlySet<string> = new Set([
  'billing-workspace-title',
])

/**
 * Sends an old `/examples/#<billing anchor>` link to the same anchor on
 * `/examples/billing`.
 *
 * A fragment never reaches the server, so the host's redirect rules cannot
 * see it; the index forwards it on mount instead. `replace` keeps the dead
 * URL out of history, so Back returns to the page that held the link.
 */
export function redirectLegacyBillingHash(): void {
  let anchor: string
  try {
    anchor = decodeURIComponent(window.location.hash.slice(1))
  } catch {
    // A malformed escape cannot name a billing anchor.
    return
  }
  if (!LEGACY_BILLING_ANCHORS.has(anchor)) return
  window.location.replace(
    `${withBase('/examples/billing')}${window.location.hash}`,
  )
}
