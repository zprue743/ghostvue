/** @vitest-environment node */

import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { countTokens as countCl100k } from 'gpt-tokenizer/encoding/cl100k_base'
import { countTokens as countO200k } from 'gpt-tokenizer/encoding/o200k_base'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

import * as headlessExports from '../../packages/vue/src/index'
import * as themedExports from '../../packages/themes/src/index'

import {
  listComponentReferences,
  writeComponentReferences,
} from '../../scripts/lib/component-reference.js'
import { renderComponentSignatures } from '../../scripts/lib/component-signatures.js'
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
import type {
  LlmsSidebarGroup,
  LlmsSidebarItem,
} from '../../apps/docs/.vitepress/generate-llms-txt'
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

/** Where pages for people who work on this repository live. */
const contributorSource =
  /^docs\/(?:adr|architecture|contributing|plans|standards)\/|-spec\.md$|^docs\/components\/spec-template\.md$|^docs\/roadmap\.md$/u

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

  it('indexes every page for users, resolves links, and keeps each page H1 in the full dump', async () => {
    const { consumerPages } = await docsOnce()
    const expected = sidebarPages().filter((page) =>
      consumerPages.some(({ link }) => link === page.link),
    )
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
      if (!href || /^\/llms-\w+\.txt$/.test(href) || /^https?:/i.test(href)) {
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

  it('puts every sidebar page in exactly one of the user and contributor files', async () => {
    const { pages, consumerPages, contributorPages } = await docsOnce()
    const links = (list: readonly { link: string }[]) =>
      list.map(({ link }) => link)

    expect(links(pages)).toEqual(links(sidebarPages()))
    expect(
      [...links(consumerPages), ...links(contributorPages)].sort(),
    ).toEqual(links(pages).sort())
    expect(contributorPages.length).toBeGreaterThan(100)
  })

  it('keeps contributor text out of the user files', async () => {
    const documents = await docsOnce()
    const sources = [
      ...documents.llmsFullTxt.matchAll(/^Source: (docs\/\S+)$/gm),
    ].map((match) => match[1] ?? '')

    expect(sources.length).toBe(documents.consumerPages.length)
    expect(sources.filter((path) => contributorSource.test(path))).toEqual([])
    for (const { h1, sourcePath, link } of documents.contributorPages) {
      expect(documents.llmsFullTxt).not.toContain(
        `# ${h1}\nSource: ${sourcePath}\n`,
      )
      expect(documents.llmsTxt).not.toContain(`](${link})`)
      expect(documents.llmsContributorTxt).toContain(`](${link})`)
      expect(documents.llmsContributorTxt).toContain(
        `# ${h1}\nSource: ${sourcePath}\n`,
      )
    }
    // Notes for the scripts that write parts of a page.
    expect(documents.llmsFullTxt).not.toMatch(
      /docs:api:write|registries:write|Do not edit by hand/u,
    )
  })

  it('writes the exact user and contributor files for a small docs tree', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'ghost-llms-tree-'))
    tempDirs.push(workspace)
    const files = {
      'docs/start.md':
        '# Start\n\nKeep the `<!-- marker -->` line.\n\n<!-- generated: start\npnpm docs:api:write -->\n\n```html\n<!-- kept -->\n```\n',
      'docs/roadmap.md': '# Roadmap\n\nWhat we build next.\n',
      'docs/components/badge.md': '# Badge\n\nA short label.\n',
      'docs/components/badge-spec.md': '# Badge spec\n\nDecision B1.\n',
    }
    for (const [path, source] of Object.entries(files)) {
      await mkdir(dirname(join(workspace, path)), { recursive: true })
      await writeFile(join(workspace, path), source)
    }
    const sidebar: LlmsSidebarGroup[] = [
      {
        text: 'Docs',
        items: [
          { text: 'Start', link: '/start' },
          { text: 'Roadmap', link: '/roadmap', audience: 'contributor' },
        ],
      },
      {
        text: 'Components',
        items: [{ text: 'Badge', link: '/components/badge' }],
      },
      {
        text: 'Contribute',
        audience: 'contributor',
        items: [
          {
            text: 'Specifications',
            items: [{ text: 'Badge', link: '/specs/badge' }],
          },
        ],
      },
    ]

    const documents = await generateLlmsDocuments({
      docsRoot: join(workspace, 'docs'),
      title: 'Kit',
      description: 'Parts for apps.',
      sidebar,
    })

    expect(documents.llmsTxt).toBe(`# Kit

> Parts for apps.

This index lists every documentation page for people who use Kit. To read more than one page at a time, use one of these files:

- [Component signatures](/llms-components.txt): Package, props, models, events, slots and one small example of every component. Start here to write code.
- [All user documentation](/llms-full.txt): The full text of the pages below, with the source of every live example.
- [Contributor documentation](/llms-contributor.txt): Specifications, decision records and repository guides. Not needed to use Kit.

## Docs

- [Start](/start): Keep the \`<!-- marker -->\` line.

## Components

- [Badge](/components/badge): A short label.
`)
    expect(documents.llmsFullTxt).toBe(`# Start
Source: docs/start.md

Keep the \`<!-- marker -->\` line.

\`\`\`html
<!-- kept -->
\`\`\`

# Badge
Source: docs/components/badge.md

A short label.
`)
    expect(documents.llmsContributorTxt).toBe(`# Kit contributor documentation

> Specifications, decision records and guides for people who work on the Kit repository. The documentation for users is in /llms-full.txt.

- [Roadmap](/roadmap): What we build next.
- [Badge](/specs/badge): Decision B1.

# Roadmap
Source: docs/roadmap.md

What we build next.

# Badge spec
Source: docs/components/badge-spec.md

Decision B1.
`)
  })

  it('writes every file into the docs output directory', async () => {
    const outDir = await mkdtemp(join(tmpdir(), 'ghost-llms-'))
    tempDirs.push(outDir)

    const documents = await writeLlmsTxtFiles({
      docsRoot,
      outDir,
      title: docsTitle,
      description: docsDescription,
      sidebar: docsSidebar,
      componentSignatures: '# Signatures\n',
    })

    expect((await readdir(outDir)).sort()).toEqual([
      'llms-components.txt',
      'llms-contributor.txt',
      'llms-full.txt',
      'llms.txt',
    ])
    expect(await readFile(join(outDir, 'llms-components.txt'), 'utf8')).toBe(
      '# Signatures\n',
    )
    expect(await readFile(join(outDir, 'llms-contributor.txt'), 'utf8')).toBe(
      documents.llmsContributorTxt,
    )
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

/**
 * Most tokens `llms-components.txt` may take, in either encoding. The file is
 * meant to be read whole, so it has to stay small next to the code an agent
 * works on. When a change goes over the limit, first shorten types and
 * examples; raising the limit is a decision for the reviewer.
 */
const signatureTokenBudget = 40_000

interface Manifest {
  name: string
  props: { name: string; required: boolean; deprecated: boolean }[]
  models: { prop: string }[]
  events: { name: string }[]
  slots: { name: string }[]
  dynamicSlots?: { pattern: string }[]
  exposed: { name: string }[]
  examples: string[]
}

async function readManifests(
  directory: 'vue' | 'themes',
): Promise<Map<string, Manifest>> {
  const root = resolve(process.cwd(), 'packages', directory, 'manifests')
  const manifests = await Promise.all(
    (await readdir(root))
      .filter((name) => name.endsWith('.manifest.json'))
      .map(
        async (name) =>
          JSON.parse(await readFile(join(root, name), 'utf8')) as Manifest,
      ),
  )
  return new Map(manifests.map((manifest) => [manifest.name, manifest]))
}

/** The part of the file about one component, by component name. */
function signatureEntries(text: string): Map<string, string> {
  return new Map(
    text
      .split(/^(?=#{2,3} Ghost)/mu)
      .slice(1)
      .map((entry) => [/^#+ (\w+)/u.exec(entry)?.[1] ?? '', entry]),
  )
}

const componentNames = (exported: object) =>
  Object.keys(exported).filter((name) => /^Ghost[A-Z]/u.test(name))

/** What the entry should state and does not, as `Component: member`. */
function missingSignatures(
  text: string,
  manifests: readonly Map<string, Manifest>[],
): string[] {
  const entries = signatureEntries(text)
  return manifests.flatMap((byName) =>
    [...byName.values()].flatMap((manifest) => {
      // A manifest can be there before its component is exported.
      if (!componentNames(headlessExports).includes(manifest.name)) return []
      const entry = entries.get(manifest.name)
      if (entry === undefined) return [manifest.name]
      const listIn = (text: string, label: string): string =>
        [...text.matchAll(new RegExp(`^${label}: (.*)$`, 'gmu'))]
          .map((match) => `; ${referredTo(match[1] ?? '', label)};`)
          .join(' ')
      /** `All of GhostScheduler except view; …` with what it refers to. */
      const referredTo = (line: string, label: string): string => {
        const [reference, root = '', without = ''] =
          /^All of (\w+)(?: except ([\w, ]+))?/u.exec(line) ?? []
        if (reference === undefined) return line
        const others = without.split(', ')
        const shared = listIn(entries.get(root) ?? '', label)
          .split(/; (?=[\w:-]+(?:\?: |: |\())/u)
          .filter((item) => !others.includes(/^[^?:(]+/u.exec(item)?.[0] ?? ''))
        return [...shared, line].join('; ')
      }
      const list = (label: string) => listIn(entry, label)
      const props = list('props') + list('themed props')
      // The heading of the file states these three for all others.
      const exposed = list('exposed') || '; element; focus; blur;'
      return [
        ...manifest.props
          .filter(
            ({ name, required }) =>
              !props.includes(`; ${name}${required ? '' : '?'}: `),
          )
          .map(({ name }) => name),
        ...manifest.models
          .filter(({ prop }) => !list('v-model').includes(`; ${prop};`))
          .map(({ prop }) => `v-model:${prop}`),
        ...manifest.events
          .filter(({ name }) => !list('events').includes(`; ${name}: `))
          .map(({ name }) => `@${name}`),
        ...[
          ...manifest.slots.map(({ name }) => name),
          ...(manifest.dynamicSlots ?? []).map(({ pattern }) => pattern),
        ]
          .filter((name) => !list('slots').includes(`; ${name}(`))
          .map((name) => `#${name}`),
        ...manifest.exposed
          .filter(({ name }) => !exposed.includes(`; ${name};`))
          .map(({ name }) => `.${name}`),
      ].map((member) => `${manifest.name}: ${member}`)
    }),
  )
}

describe('component signatures', { timeout: corpusTimeout }, () => {
  let shared: Promise<string> | undefined
  const signaturesOnce = () =>
    (shared ??= renderComponentSignatures(process.cwd()))

  it('lists every exported component once, under a package that has it', async () => {
    const text = await signaturesOnce()
    let family: string | undefined
    const listed = [
      ...text.matchAll(
        /^(#{2,3}) (Ghost\w+)(?: from '(@ghostvue\/\w+)')?: \S/gmu,
      ),
    ].map(([, level, name = '', from]) => {
      if (level === '##') family = from
      return { name, from: from ?? family }
    })
    const headless = componentNames(headlessExports)
    const themed = componentNames(themedExports)

    expect(headless.length).toBeGreaterThan(200)
    // The heading of the file says that the headless package has every name.
    expect(themed.filter((name) => !headless.includes(name))).toEqual([])
    expect(listed.map(({ name }) => name).sort()).toEqual(headless.sort())
    for (const { name, from } of listed) {
      expect(from, name).toBe(
        themed.includes(name) ? '@ghostvue/themes' : '@ghostvue/vue',
      )
    }
  })

  it('states every prop, model, event, slot and method of the manifests', async () => {
    const text = await signaturesOnce()
    const manifests = await Promise.all([
      readManifests('vue'),
      readManifests('themes'),
    ])

    expect(missingSignatures(text, manifests)).toEqual([])
    // The check has to notice a signature that is left out.
    expect(
      missingSignatures(text.replace('; loading?: boolean', ''), manifests),
    ).toEqual(expect.arrayContaining(['GhostButton: loading']))
    // Also in a part that only refers to the list of its root.
    expect(
      missingSignatures(
        text.replace(
          '; locale?: string; messages?: Partial<SchedulerMessages>',
          '',
        ),
        manifests,
      ),
    ).toEqual([
      'GhostSchedulerRoot: locale',
      'GhostSchedulerRoot: messages',
      'GhostScheduler: locale',
      'GhostScheduler: messages',
    ])
    expect(
      missingSignatures(text.replace('; splitEnd: number', ''), manifests),
    ).toEqual(['GhostGantt: @splitEnd'])
    expect(
      missingSignatures(
        text.replace('; messages?: Partial<GanttMessages>', ''),
        manifests,
      ),
    ).toEqual(['GhostGanttRoot: messages', 'GhostGantt: messages'])
  })

  it('names the props that only the themed component has', async () => {
    const button =
      signatureEntries(await signaturesOnce()).get('GhostButton') ?? ''

    expect(button).toMatch(/^themed props: .*\bvariant\?: 'solid' \|/mu)
    expect(button).not.toMatch(/^props: .*\bvariant\?/mu)
  })

  it('states a default that the headless component does not share', async () => {
    const entries = signatureEntries(await signaturesOnce())
    const content = entries.get('GhostSelectContent') ?? ''

    expect(content).toMatch(/^props: .*\bplacement\?: [^;]* = "bottom-start"/mu)
    expect(content).toContain(
      "\ndefaults in '@ghostvue/vue': placement = 'bottom'\n",
    )
    // The same list, written with other quotes.
    expect(entries.get('GhostInteractiveSurface')).not.toContain('defaults in')
  })

  it('says which stylesheet a component needs besides default.css', async () => {
    const entries = signatureEntries(await signaturesOnce())

    expect(entries.get('GhostQueryBuilder')).toContain(
      "\nstyles: '@ghostvue/themes/recipes/query-builder.css'",
    )
    expect(entries.get('GhostButton')).not.toMatch(/^styles:/mu)
  })

  it('ends every family with a small usage taken from a tested example', async () => {
    const text = await signaturesOnce()
    const families = text.split(/^(?=## Ghost)/mu).slice(1)

    expect(families.length).toBeGreaterThan(100)
    for (const family of families) {
      const root = /^## (\w+)/u.exec(family)?.[1] ?? ''
      const usage = /^```vue (\S+)\n([\s\S]+)\n```\n*$/mu.exec(family)
      expect(usage, root).not.toBeNull()
      const [, id = '', code = ''] = usage ?? []
      expect(code, root).toMatch(new RegExp(`<${root}[\\s>]`, 'u'))
      expect(code, root).not.toMatch(/<!--|\s(?:class|data-testid)="|<path/u)
      // Nothing is made up: every line is in the file, in the same order.
      const source = (
        await readFile(resolve(process.cwd(), 'examples', `${id}.vue`), 'utf8')
      ).replace(/\s+(?:class|data-testid)="[^"]*"/gu, '')
      let position = 0
      for (const line of code.split('\n')) {
        const found = source.indexOf(line.trim(), position)
        expect(found, `${root}: ${line}`).toBeGreaterThanOrEqual(0)
        position = found + line.trim().length
      }
    }
  })

  it('brings along what an example takes from the elements around it', async () => {
    const usages = [
      ...(await signaturesOnce()).matchAll(
        /^```vue (\S+)\n([\s\S]+?)\n```$/gmu,
      ),
    ]
    expect(usages.length).toBeGreaterThan(100)
    for (const [, id = '', code = ''] of usages) {
      const file = resolve(process.cwd(), 'examples', `${id}.vue`)
      const { descriptor } = parse(await readFile(file, 'utf8'))
      const { bindings = {} } = compileScript(descriptor, { id })
      const { code: render, errors } = compileTemplate({
        source: code,
        filename: file,
        id,
        compilerOptions: { bindingMetadata: bindings },
      })
      expect(errors, id).toEqual([])
      // Every name is a variable of the script or defined in the excerpt.
      const names = [...render.matchAll(/\b_ctx\.(\w+)/gu)].map(
        ([, name = '']) => name,
      )
      expect(
        names.filter((name) => !(name in bindings)),
        id,
      ).toEqual([])
      // Every label that an attribute points to is there.
      const labels = [
        ...code.matchAll(
          /\s(?:for|aria-labelledby|aria-describedby)="([^"]+)"/gu,
        ),
      ].flatMap(([, ids = '']) => ids.split(' '))
      expect(
        labels.filter((label) => !code.includes(` id="${label}"`)),
        id,
      ).toEqual([])
    }
  })

  it('is the same on every run and fits the token budget', async () => {
    const text = await signaturesOnce()
    expect(await renderComponentSignatures(process.cwd())).toBe(text)

    const tokens = Math.max(countO200k(text), countCl100k(text))
    expect(tokens).toBeLessThanOrEqual(signatureTokenBudget)
  })
})
