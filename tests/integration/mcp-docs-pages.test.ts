/** @vitest-environment node */

import { resolve } from 'node:path'

import { createMarkdownRenderer } from 'vitepress'
import { beforeAll, describe, expect, it } from 'vitest'

import { findSection, parseDocsPage } from '../../packages/mcp/src/docs-page'
import { writeComponentReferences } from '../../scripts/lib/component-reference.js'
import {
  buildDocsCorpusPages,
  type DocsCorpusPage,
} from '../../scripts/lib/mcp-asset-sources.js'

/*
 * `get_doc` works out heading anchors itself, because the bundle holds
 * Markdown. A link such as /components/select#sizes has to mean the same
 * section there as on the docs site, so every heading of the docs is compared
 * with VitePress's own renderer.
 */

const repositoryRoot = process.cwd()
let pages: DocsCorpusPage[]

beforeAll(async () => {
  // The corpus includes the generated reference index.
  await writeComponentReferences(repositoryRoot)
  pages = await buildDocsCorpusPages(repositoryRoot)
}, 60_000)

function siteAnchors(html: string): string[] {
  return [...html.matchAll(/<h[1-6] id="([^"]*)"/gu)].map(
    (match) => match[1] ?? '',
  )
}

describe('docs pages read by get_doc', () => {
  it('gives every heading the anchor of the docs site', async () => {
    const docsRoot = resolve(repositoryRoot, 'docs')
    const markdown = await createMarkdownRenderer(docsRoot, {
      // Code holds no headings, and coloring it takes most of the time.
      highlight: () => '',
    })
    const differences = pages.flatMap((page) => {
      const site = siteAnchors(
        markdown.render(page.body, {
          path: resolve(repositoryRoot, page.sourcePath),
        }),
      )
      const own = parseDocsPage(page.body, () => undefined).headings.map(
        ({ anchor }) => anchor,
      )
      return site.join() === own.join() ? [] : [{ link: page.link, site, own }]
    })

    expect(pages.length).toBeGreaterThan(200)
    expect(differences).toEqual([])
  }, 60_000)

  it('reaches the section of every heading', () => {
    for (const page of pages) {
      const parsed = parseDocsPage(page.body, () => undefined)
      for (const { anchor } of parsed.headings) {
        expect(
          findSection(parsed, anchor)?.units[0]?.heading?.anchor,
          `${page.link}#${anchor}`,
        ).toBe(anchor)
      }
    }
  })
})
