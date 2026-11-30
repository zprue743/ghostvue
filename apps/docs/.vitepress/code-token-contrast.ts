import type { MarkdownOptions } from 'vitepress'

type CodeTransformer = NonNullable<MarkdownOptions['codeTransformers']>[number]

/**
 * GitHub Light and GitHub Dark tokens that fall under WCAG AA (4.5:1) on the
 * docs code surface, mapped to the nearest GitHub Default (Primer) value that
 * clears it. The stock palettes assume a pure white or near-black canvas; the
 * docs fences sit on a tinted neutral between `--ghost-surface-subtle-bg` and
 * `--ghost-surface-muted-bg`, where these five fall to between 3.2:1 and
 * 4.4:1. Each replacement holds at least 4.5:1 across that whole range in all
 * four flagship themes, so the surface mix can move without retuning them.
 */
const TOKEN_REPLACEMENTS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  '--shiki-light': {
    // Keywords.
    '#D73A49': '#CF222E',
    // Tag names.
    '#22863A': '#116329',
    // Variables and parameters.
    '#E36209': '#953800',
    // Comments.
    '#6A737D': '#57606A',
  },
  '--shiki-dark': {
    // Comments.
    '#6A737D': '#8B949E',
  },
}

const TOKEN_COLOR_RE = /(--shiki-(?:light|dark)):\s*(#[0-9a-f]{6})\b/gi

/** Swap low-contrast token colours in one Shiki dual-theme `style` string. */
export function remapCodeTokenColors(style: string): string {
  return style.replace(
    TOKEN_COLOR_RE,
    (match, property: string, color: string) => {
      const replacement = TOKEN_REPLACEMENTS[property]?.[color.toUpperCase()]
      return replacement ? `${property}:${replacement}` : match
    },
  )
}

/**
 * Shiki transformer for `markdown.codeTransformers`: rewrites each token span
 * at build time, so the served HTML already carries the accessible colours and
 * nothing depends on client CSS overriding inline styles.
 */
export const codeTokenContrastTransformer: CodeTransformer = {
  name: 'ghost-code-token-contrast',
  span(node) {
    const style = node.properties.style
    if (typeof style === 'string') {
      node.properties.style = remapCodeTokenColors(style)
    }
  },
}
