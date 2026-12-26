/** @vitest-environment node */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import {
  listComponentReferences,
  writeComponentReferences,
} from '../../scripts/lib/component-reference.js'
import {
  buildDocsCorpusPages,
  rewriteUnbundledDocsLinks,
} from '../../scripts/lib/mcp-asset-sources.js'
import {
  createDocsLinkResolver,
  findUnbundledDocsLinks,
  mapDocsLinks,
} from '../../packages/mcp/scripts/lib/asset-bundle.js'
import { createSearchDocsTool } from '../../packages/mcp/src/search-docs'

import {
  docsDescription,
  docsSidebar,
  docsTitle,
} from '../../apps/docs/.vitepress/docs-nav'
import type { LlmsSidebarItem } from '../../apps/docs/.vitepress/generate-llms-txt'
import {
  expandExampleTags,
  generateLlmsDocuments,
  resolveDocsPagePath,
  toPlainMarkdown,
  writeLlmsTxtFiles,
} from '../../apps/docs/.vitepress/generate-llms-txt'

const docsRoot = resolve(process.cwd(), 'docs')

function collectSidebarLinks(
  items: readonly LlmsSidebarItem[],
): { title: string; link: string }[] {
  return items.flatMap((item) => {
    const links = item.link ? [{ title: item.text, link: item.link }] : []
    const nested = item.items ? collectSidebarLinks(item.items) : []
    return [...links, ...nested]
  })
}

function sidebarPages(): { title: string; link: string }[] {
  return docsSidebar.flatMap((group) => collectSidebarLinks(group.items))
}

function generateDocs() {
  return generateLlmsDocuments({
    docsRoot,
    title: docsTitle,
    description: docsDescription,
    sidebar: docsSidebar,
  })
}

// A full docs pass reads every page and inlines its examples: about 1 s
// locally but 2.5-5 s on a loaded CI runner. Read-only tests share one docs
// pass and one MCP corpus pass, and the suite gets an explicit timeout instead
// of vitest's 5 s default, which the corpus test outgrew as the docs grew.
const corpusTimeout = 30_000
let sharedDocs: ReturnType<typeof generateDocs> | undefined
let sharedCorpus: ReturnType<typeof buildDocsCorpusPages> | undefined

function docsOnce() {
  sharedDocs ??= generateDocs()
  return sharedDocs
}

function corpusOnce() {
  sharedCorpus ??= buildDocsCorpusPages(process.cwd())
  return sharedCorpus
}

describe('llms.txt generation', { timeout: corpusTimeout }, () => {
  const tempDirs: string[] = []

  beforeAll(async () => {
    // API reference pages are generated at docs build time; materialize them
    // so sidebar links resolve the same way in unit/integration shards.
    await writeComponentReferences(process.cwd())
  })

  afterEach(async () => {
    await Promise.all(
      tempDirs
        .splice(0)
        .map((dir) => rm(dir, { recursive: true, force: true })),
    )
  })

  it('indexes every sidebar page, resolves links, and keeps each page H1 in the full dump', async () => {
    const expected = sidebarPages()
    const first = await docsOnce()
    // A fresh pass must match the shared one byte for byte.
    const second = await generateDocs()

    expect(expected.length).toBeGreaterThan(0)
    expect(first.llmsTxt).toBe(second.llmsTxt)
    expect(first.llmsFullTxt).toBe(second.llmsFullTxt)
    expect(first.llmsTxt.startsWith(`# ${docsTitle}\n`)).toBe(true)
    expect(first.llmsTxt).toContain(`> ${docsDescription}`)
    expect(first.llmsTxt).toContain('/llms-full.txt')

    for (const page of expected) {
      expect(first.llmsTxt).toContain(`[${page.title}](${page.link})`)

      const sourcePath = await resolveDocsPagePath(docsRoot, page.link)
      const markdown = await readFile(sourcePath, 'utf8')
      const heading = /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim()
      if (heading) {
        expect(first.llmsFullTxt).toContain(`# ${heading}`)
      }
    }

    const listedLinks = [
      ...first.llmsTxt.matchAll(/^- \[([^\]]+)\]\(([^)]+)\)/gm),
    ]
    expect(listedLinks.length).toBeGreaterThanOrEqual(expected.length)

    for (const match of listedLinks) {
      const href = match[2]
      if (!href || href === '/llms-full.txt' || /^https?:/i.test(href)) {
        continue
      }

      const sourcePath = await resolveDocsPagePath(docsRoot, href)
      expect(sourcePath.endsWith('.md')).toBe(true)
    }
  })

  it('lists the ESLint plugin page so agents can discover the usage rules', async () => {
    const { llmsTxt, llmsFullTxt } = await docsOnce()

    expect(llmsTxt).toContain('- [ESLint plugin](/tooling/eslint-plugin)')
    expect(llmsFullTxt).toContain('Source: docs/tooling/eslint-plugin.md')
    expect(llmsFullTxt).toContain('## no-undeclared-v-model')
  })

  it('writes both files into the docs output directory', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'ghost-llms-'))
    tempDirs.push(outDir)

    const documents = await writeLlmsTxtFiles({
      docsRoot,
      outDir,
      title: docsTitle,
      description: docsDescription,
      sidebar: docsSidebar,
    })

    expect(await readFile(join(outDir, 'llms.txt'), 'utf8')).toBe(
      documents.llmsTxt,
    )
    expect(await readFile(join(outDir, 'llms-full.txt'), 'utf8')).toBe(
      documents.llmsFullTxt,
    )
  })

  it('strips VitePress-only syntax outside code fences', () => {
    const plain = toPlainMarkdown(`---
layout: doc
tagline: unused
---

# Title

<script setup lang="ts">
const hidden = true
</script>

::: warning Careful
Do not ignore this.
:::

\`\`\`md
::: tip
kept fence
:::
\`\`\`
`)

    expect(plain).not.toContain('layout: doc')
    expect(plain).not.toContain('<script')
    expect(plain).not.toContain('const hidden')
    expect(plain).toContain('> Careful')
    expect(plain).toContain('> Do not ignore this.')
    expect(plain).not.toMatch(/^::: warning/m)
    expect(plain).toContain('```md\n::: tip\nkept fence\n:::\n```')
  })

  it('inlines executable example source in place of Example tags', async () => {
    const expanded = await expandExampleTags(
      'Intro\n\n<GhostExample id="button/basic" />\n',
      process.cwd(),
    )

    expect(expanded).not.toContain('<GhostExample')
    expect(expanded).toContain('```vue')
    expect(expanded).toContain("import { GhostButton } from '@ghostvue/vue'")
  })

  it('emits one source fence per host and no wrapper or snippet syntax', async () => {
    const basic = (
      await readFile(
        resolve(process.cwd(), 'examples/button/basic.vue'),
        'utf8',
      )
    ).replace(/\n+$/, '')
    const fence = `\`\`\`vue\n${basic}\n\`\`\``
    const authored = [
      // Self-closing tag, legacy sibling snippet, and expanded slot form all
      // collapse to the same single fence.
      '<GhostExample id="button/basic" />',
      '<GhostExample id="button/basic" />\n\n<<< @/../examples/button/basic.vue',
      '<GhostExample id="button/basic">\n\n<<< @/../examples/button/basic.vue\n\n</GhostExample>',
    ]

    for (const tag of authored) {
      const expanded = await expandExampleTags(
        `Intro\n\n${tag}\n\nOutro\n`,
        process.cwd(),
      )

      expect(expanded).toBe(`Intro\n\n${fence}\n\nOutro\n`)
    }
  })

  it('keeps quoted GhostExample illustrations inside fences verbatim', async () => {
    const quoted = '```md\n<GhostExample id="button/basic" />\n```\n'
    const expanded = await expandExampleTags(
      `${quoted}\n<GhostExample id="button/basic" />\n`,
      process.cwd(),
    )

    expect(expanded.startsWith(quoted)).toBe(true)
    expect(expanded.match(/^```vue$/gm)).toHaveLength(1)
  })

  it('keeps llms-full free of host syntax with unique sources per page', async () => {
    const { pages, llmsFullTxt } = await docsOnce()

    // Quoted `<GhostExample … />` illustrations in contributor docs are
    // legitimate prose; the expanded host form never is.
    expect(llmsFullTxt).not.toContain('</GhostExample>')
    expect(llmsFullTxt).not.toMatch(/<GhostExample\s+id=["'][^"']+["']\s*>/)
    expect(llmsFullTxt).not.toContain('<<< @/../examples/')

    const button = pages.find((page) => page.link === '/components/button')
    expect(button).toBeDefined()
    const themed = (
      await readFile(
        resolve(process.cwd(), 'examples/button/themed.vue'),
        'utf8',
      )
    ).replace(/\n+$/, '')
    expect(button?.body.split(themed)).toHaveLength(2)
  })

  // Lives here rather than in the MCP bundle test so it shares this file's
  // `docs/reference/` setup instead of racing another worker that rewrites it.
  it('feeds the MCP docs corpus the llms-full page set minus docs/plans', async () => {
    const { pages } = await docsOnce()
    const corpus = await corpusOnce()
    const bundled = pages.filter(
      (page) => !page.sourcePath.startsWith('docs/plans/'),
    )

    expect(corpus.length).toBeGreaterThan(0)
    expect(corpus).toEqual(
      rewriteUnbundledDocsLinks(
        bundled,
        await listComponentReferences(process.cwd()),
      ),
    )
    // Only link targets change; titles, paths, and descriptions match llms-full.
    const metadata = (page: { body: string }) => ({ ...page, body: '' })
    expect(corpus.map(metadata)).toEqual(bundled.map(metadata))
    expect(corpus.map((page) => page.link)).toEqual(
      sidebarPages()
        .map((page) => page.link)
        .filter((link) => !link.startsWith('/plans/')),
    )
    expect(findUnbundledDocsLinks(corpus)).toEqual([])
  })

  it('answers search_docs for a component with pages whose links resolve in the bundle', async () => {
    const corpus = await corpusOnce()
    const assets = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-docs-'))
    tempDirs.push(assets)
    await mkdir(join(assets, 'docs'))
    await writeFile(
      join(assets, 'docs/pages.json'),
      JSON.stringify({ pages: corpus }),
    )
    const searchDocs = createSearchDocsTool({
      assetsDirectory: pathToFileURL(`${assets}/`),
    })
    const stamp = {
      version: '0.0.0',
      assetBundleId: `sha256:${'0'.repeat(64)}`,
      manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
    }

    // A name that few pages mention, so the reference index stays in the hits.
    const result = await searchDocs.call(
      { query: 'GhostKbd', limit: 25 },
      { stamp },
      () => undefined,
    )
    const { hits } = result.structuredContent as { hits: { link: string }[] }
    const links = hits.map((hit) => hit.link)
    expect(links).toEqual(
      expect.arrayContaining(['/components/kbd', '/reference/']),
    )

    const resolveDocsLink = createDocsLinkResolver(corpus)
    const manifests = new Set(
      (await listComponentReferences(process.cwd())).map(
        (reference) => `${reference.name} ${reference.package}`,
      ),
    )
    for (const link of links) {
      const page = corpus.find((candidate) => candidate.link === link)
      if (!page) throw new Error(`search_docs returned unknown page ${link}`)
      mapDocsLinks(page.body, ({ target, image, source }) => {
        const resolved = image ? undefined : resolveDocsLink(page, target)
        if (resolved)
          expect(resolved.inBundle, `${link} → ${target}`).toBe(true)
        return source
      })
      // Every reference entry the bundle cannot link names a real manifest.
      for (const match of page.body.matchAll(
        /`get_component` with `name: "([^"]+)"`, `package: "([^"]+)"`/gu,
      )) {
        expect(manifests).toContain(`${match[1] ?? ''} ${match[2] ?? ''}`)
      }
    }
    const index = corpus.find((page) => page.link === '/reference/')
    expect(index?.body).toContain(
      'GhostInput (@ghostvue/vue) (`get_component` with `name: "GhostInput"`, `package: "@ghostvue/vue"`)',
    )
  })
})
