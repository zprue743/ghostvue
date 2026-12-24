/**
 * Whether a hover trigger (`GhostHoverCardTrigger`, `GhostTooltipTrigger`)
 * renders a native link: `as="a"` with an `href`.
 *
 * Hover triggers have no activation behavior of their own, so a link keeps its
 * implicit link role and its own Tab stop, and Enter follows it. Triggers that
 * toggle something on click (popover, collapsible, menu) do act as buttons and
 * must not use this. An empty `href` still makes a link in HTML; Vue omits a
 * nullish one, which leaves a plain, unfocusable anchor.
 */
export function isNativeLinkHost(as: unknown, href: unknown): boolean {
  return as === 'a' && href !== undefined && href !== null
}
