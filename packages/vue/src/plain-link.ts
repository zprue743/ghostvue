import { mergeProps } from 'vue'

import type { GhostLinkResolver } from './ghost-config-provider'
import { mergeLinkRel, type GhostLinkElement } from './ghost-link'

type LinkAttrs = Readonly<Record<string, unknown>>
type ResolvedLink = ReturnType<GhostLinkResolver>

export function linkText(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Asks a config provider's `resolveLink` for the host of a link without an own
 * `as`. Only a plain same-tab link to somewhere is the router's business:
 * anything that asks the browser for more keeps its native anchor.
 */
export function resolvePlainLink(
  attrs: LinkAttrs,
  resolveLink: GhostLinkResolver | undefined,
): ResolvedLink {
  const href = linkText(attrs['href'])
  const download = attrs['download']
  const target = linkText(attrs['target'])
  if (
    href === undefined ||
    (download !== undefined && download !== null && download !== false) ||
    (target !== undefined && target.toLowerCase() !== '_self')
  ) {
    return undefined
  }
  return resolveLink?.(href)
}

/**
 * The link's own attributes over the returned ones, without the `href` and
 * `rel` of the link, whose rules depend on the host.
 */
export function mergeResolvedLink(
  resolved: ResolvedLink,
  attrs: LinkAttrs,
): Record<string, unknown> {
  const own: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    // An unset attribute must not hide a value the resolver returned.
    if (key !== 'href' && key !== 'rel' && value !== undefined) own[key] = value
  }
  if (!resolved) return own
  const returned: Record<string, unknown> = { ...resolved }
  delete returned['as']
  return mergeProps(returned, own)
}

/**
 * Host and attributes of a link whose component marks the current page itself. A router
 * link has its own idea of the current page, which ignores the query, so
 * `aria-current` is always passed to it, also when it is not set.
 */
export function plainLinkHost(
  attrs: LinkAttrs,
  resolved: ResolvedLink,
): { as: GhostLinkElement; attrs: Record<string, unknown> } {
  const as = resolved?.as ?? 'a'
  const merged = mergeResolvedLink(resolved, attrs)
  if (as === 'a') merged['href'] = linkText(merged['href']) ?? attrs['href']
  merged['rel'] = mergeLinkRel(
    linkText(merged['target']),
    linkText(attrs['rel']) ?? linkText(merged['rel']),
  )
  merged['aria-current'] = attrs['aria-current']
  return { as, attrs: merged }
}
