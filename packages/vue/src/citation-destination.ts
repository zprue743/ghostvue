/** What a linked citation address leads to. */
export interface CitationDestination {
  /** Host without a leading `www.`; undefined for a relative address. */
  host: string | undefined
}

// `.invalid` never resolves, so no real address can name this host.
const PLACEHOLDER_HOST = 'citation.invalid'

function parse(href: string, scheme: 'http' | 'https'): URL | undefined {
  try {
    return new URL(href, `${scheme}://${PLACEHOLDER_HOST}/`)
  } catch {
    return undefined
  }
}

/**
 * Where a citation leads, or undefined when it must not be linked. The URL
 * parser decides, as it does for the browser, so an obfuscated `java\nscript:`
 * is still refused. The base is a placeholder and never the current page, so
 * the server and the browser agree.
 *
 * `https:example.org` is a path on an https page and another site on an http
 * page. Parsing against both bases finds it, and it is refused because no
 * single host would be right.
 */
export function resolveCitationDestination(
  href: string,
): CitationDestination | undefined {
  // A blank address would link to the current page. Untyped data may lack one.
  if (typeof href !== 'string' || href.trim() === '') return undefined
  const url = parse(href, 'https')
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
    return undefined
  }
  if (parse(href, 'http')?.host !== url.host) return undefined
  return {
    host:
      url.host === PLACEHOLDER_HOST
        ? undefined
        : url.host.replace(/^www\./, ''),
  }
}
