import { access, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

import {
  EXAMPLE_ID,
  EXAMPLE_SOURCE_BLOCK,
  expandExampleSnippets,
} from './expand-example-snippets'
import { mapOutsideFences } from './markdown-fences'

/**
 * Sidebar shape used by the docs site. Nested groups stay under their
 * top-level section so `llms.txt` H2s match the published nav.
 */
export interface LlmsSidebarItem {
  text: string
  /**
   * Set for pages about working on this repository, together with every page
   * below. They go to `llms-contributor.txt` and stay out of the other files.
   */
  audience?: 'contributor'
  link?: string
  items?: LlmsSidebarItem[]
  collapsed?: boolean
}

export interface LlmsSidebarGroup {
  text: string
  /** See {@link LlmsSidebarItem.audience}. */
  audience?: 'contributor'
  items: LlmsSidebarItem[]
  collapsed?: boolean
}

export interface GenerateLlmsDocumentsOptions {
  docsRoot: string
  title: string
  description: string
  sidebar: LlmsSidebarGroup[]
}

export interface LlmsPage {
  section: string
  title: string
  link: string
  sourcePath: string
  h1: string
  description: string
  body: string
}

export interface LlmsDocuments {
  /** Every sidebar page, in sidebar order. */
  pages: LlmsPage[]
  consumerPages: LlmsPage[]
  contributorPages: LlmsPage[]
  /** Index of the consumer pages. */
  llmsTxt: string
  /** Text of the consumer pages. */
  llmsFullTxt: string
  /** Index and text of the contributor pages. */
  llmsContributorTxt: string
}

const SCRIPT_SETUP = /<script\b[^>]*\bsetup\b[^>]*>[\s\S]*?<\/script>\n?/gi
// On lines of its own, so a comment quoted in a sentence stays.
const HTML_COMMENT = /^[ \t]*<!--[\s\S]*?-->[ \t]*\n/gm
const CONTAINER_OPEN = /^:::\s*(\S+)(?:\s+(.*))?$/
const CONTAINER_CLOSE = /^:::\s*$/
const FRONTMATTER = /^---\n([\s\S]*?)\n---\n?/
const HEADING_H1 = /^#\s+(.+)$/m

/**
 * Build the deterministic `llms*.txt` files that hold sidebar pages.
 * Sidebar order is the published catalog; files omitted from the nav stay out.
 */
export async function generateLlmsDocuments(
  options: GenerateLlmsDocumentsOptions,
): Promise<LlmsDocuments> {
  const docsRoot = resolve(options.docsRoot)
  const repoRoot = resolve(docsRoot, '..')
  const pages: LlmsPage[] = []
  const consumerPages: LlmsPage[] = []
  const contributorPages: LlmsPage[] = []

  for (const group of options.sidebar) {
    for (const entry of collectLinkedItems(
      group.items,
      group.text,
      group.audience,
    )) {
      const absolutePath = await resolveDocsPagePath(docsRoot, entry.link)
      const source = await expandExampleTags(
        await readFile(absolutePath, 'utf8'),
        repoRoot,
      )
      const body = toPlainMarkdown(source).replace(/^\n+|\n+$/g, '')
      const h1 = extractH1(body) ?? entry.title
      const page: LlmsPage = {
        section: entry.section,
        title: entry.title,
        link: entry.link,
        sourcePath: toPosixPath(relative(repoRoot, absolutePath)),
        h1,
        description: pageDescription(source, body, options.description),
        body,
      }
      pages.push(page)
      if (entry.audience === 'contributor') {
        contributorPages.push(page)
      } else {
        consumerPages.push(page)
      }
    }
  }

  return {
    pages,
    consumerPages,
    contributorPages,
    llmsTxt: renderLlmsTxt(options.title, options.description, consumerPages),
    llmsFullTxt: renderPages(consumerPages),
    llmsContributorTxt: renderLlmsContributorTxt(
      options.title,
      contributorPages,
    ),
  }
}

export async function writeLlmsTxtFiles(
  options: GenerateLlmsDocumentsOptions & {
    outDir: string
    /** Text of `llms-components.txt`. */
    componentSignatures: string
  },
): Promise<LlmsDocuments> {
  const documents = await generateLlmsDocuments(options)
  const files = {
    'llms.txt': documents.llmsTxt,
    'llms-components.txt': options.componentSignatures,
    'llms-full.txt': documents.llmsFullTxt,
    'llms-contributor.txt': documents.llmsContributorTxt,
  }
  for (const [name, text] of Object.entries(files)) {
    await writeFile(join(options.outDir, name), text, 'utf8')
  }
  return documents
}

/**
 * Map a VitePress sidebar link to its markdown source. Directory URLs use
 * `README.md` or `index.md` because that is how VitePress resolves them.
 */
export async function resolveDocsPagePath(
  docsRoot: string,
  link: string,
): Promise<string> {
  const relativeLink = link.replace(/\/+$/, '').replace(/^\//, '')
  const specSlug = /^specs\/([^/]+)$/.exec(relativeLink)?.[1]
  const candidates =
    relativeLink === ''
      ? ['index.md', 'README.md']
      : [
          ...(specSlug ? [`components/${specSlug}-spec.md`] : []),
          `${relativeLink}.md`,
          `${relativeLink}/index.md`,
          `${relativeLink}/README.md`,
        ]

  for (const candidate of candidates) {
    const absolutePath = resolve(docsRoot, candidate)
    if (await exists(absolutePath)) {
      return absolutePath
    }
  }

  throw new Error(`No markdown source for sidebar link ${link}`)
}

/**
 * Replace docs `<GhostExample id="..." />` tags with the executable SFC source so
 * llms-full.txt still contains copyable examples instead of a Vue host tag.
 *
 * The page is first normalized through the same rewrite the VitePress build
 * uses, then each whole host (open tag, `<<<` slot, close tag) becomes one
 * fence. That keeps exactly one copy of each example's source per host and
 * never leaks wrapper or snippet syntax, whether the author wrote the
 * self-closing tag, a legacy sibling snippet, or the expanded form. Quoted
 * hosts inside fences are illustrations and stay verbatim.
 */
export async function expandExampleTags(
  source: string,
  repoRoot: string,
): Promise<string> {
  const normalized = expandExampleSnippets(source)
  const ids = new Set<string>()
  mapOutsideFences(normalized, (chunk) => {
    for (const match of chunk.matchAll(EXAMPLE_SOURCE_BLOCK)) {
      const id = match[1]
      if (id && EXAMPLE_ID.test(id)) {
        ids.add(id)
      }
    }
    return chunk
  })

  const sources = new Map<string, string>()
  for (const id of ids) {
    const filePath = join(repoRoot, 'examples', `${id}.vue`)
    sources.set(id, (await readFile(filePath, 'utf8')).replace(/\n+$/, ''))
  }

  return mapOutsideFences(normalized, (chunk) =>
    chunk.replace(EXAMPLE_SOURCE_BLOCK, (block, id: string) => {
      const exampleSource = sources.get(id)
      return exampleSource === undefined
        ? block
        : `\`\`\`vue\n${exampleSource}\n\`\`\``
    }),
  )
}

/**
 * Strip VitePress chrome that is noisy in a plain-text LLM corpus, while
 * leaving fenced code (including examples of that chrome) unchanged.
 */
export function toPlainMarkdown(source: string): string {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const withoutFrontmatter = stripFrontmatter(normalized)
  return mapOutsideFences(withoutFrontmatter, (chunk) =>
    // Comments are notes for editors and for the scripts that write parts of a
    // page. The site doesn't show them either.
    convertContainers(
      stripScriptSetup(chunk)
        .replace(HTML_COMMENT, '')
        .replace(/\n{3,}/g, '\n\n'),
    ),
  )
}

interface LinkedSidebarPage {
  section: string
  title: string
  link: string
  audience: LlmsSidebarItem['audience']
}

function collectLinkedItems(
  items: readonly LlmsSidebarItem[],
  section: string,
  inherited: LlmsSidebarItem['audience'],
): LinkedSidebarPage[] {
  const collected: LinkedSidebarPage[] = []

  for (const item of items) {
    const audience = item.audience ?? inherited
    if (item.link) {
      collected.push({ section, title: item.text, link: item.link, audience })
    }
    if (item.items) {
      collected.push(...collectLinkedItems(item.items, section, audience))
    }
  }

  return collected
}

function renderLlmsTxt(
  title: string,
  description: string,
  pages: readonly LlmsPage[],
): string {
  const lines = [
    `# ${title}`,
    '',
    `> ${description}`,
    '',
    `This index lists every documentation page for people who use ${title}. To read more than one page at a time, use one of these files:`,
    '',
    '- [Component signatures](/llms-components.txt): Package, props, models, events, slots and one small example of every component. Start here to write code.',
    '- [All user documentation](/llms-full.txt): The full text of the pages below, with the source of every live example.',
    `- [Contributor documentation](/llms-contributor.txt): Specifications, decision records and repository guides. Not needed to use ${title}.`,
    '',
  ]

  let currentSection: string | undefined
  for (const page of pages) {
    if (page.section !== currentSection) {
      if (currentSection !== undefined) {
        lines.push('')
      }
      currentSection = page.section
      lines.push(`## ${page.section}`, '')
    }

    lines.push(indexLine(page))
  }

  return `${lines.join('\n').replace(/\n+$/, '')}\n`
}

function indexLine({ title, link, description }: LlmsPage): string {
  return `- [${title}](${link})${description ? `: ${description}` : ''}`
}

function renderLlmsContributorTxt(
  title: string,
  pages: readonly LlmsPage[],
): string {
  return `# ${title} contributor documentation

> Specifications, decision records and guides for people who work on the ${title} repository. The documentation for users is in /llms-full.txt.

${pages.map(indexLine).join('\n')}

${renderPages(pages)}`
}

function renderPages(pages: readonly LlmsPage[]): string {
  const blocks = pages.map((page) => {
    const bodyWithoutH1 = stripLeadingH1(page.body)
    const parts = [`# ${page.h1}`, `Source: ${page.sourcePath}`]
    if (bodyWithoutH1) {
      parts.push('', bodyWithoutH1)
    }
    return parts.join('\n')
  })

  return `${blocks.join('\n\n')}\n`
}

function pageDescription(
  source: string,
  plain: string,
  fallback: string,
): string {
  const fromBody = firstParagraph(plain)
  if (fromBody) {
    return fromBody
  }

  return frontmatterScalar(source, 'tagline') ?? fallback
}

function firstParagraph(markdown: string): string | undefined {
  const chunks = stripLeadingH1(markdown).split(/\n{2,}/)

  for (let index = 0; index < chunks.length; index += 1) {
    const trimmed = chunks[index]?.trim() ?? ''
    if (!trimmed || isNonProseChunk(trimmed)) {
      continue
    }

    const next = chunks[index + 1]?.trim() ?? ''
    // A line that only labels the following fence is not a useful summary.
    if (trimmed.endsWith(':') && next.startsWith('```')) {
      continue
    }

    return flattenInlineLinks(collapseWhitespace(trimmed)).replace(/:$/, '')
  }

  return undefined
}

function isNonProseChunk(trimmed: string): boolean {
  return (
    /^#{1,6}\s/.test(trimmed) ||
    /^>/m.test(trimmed) ||
    /^[-*+]\s/.test(trimmed) ||
    /^\d+\.\s/.test(trimmed) ||
    trimmed.startsWith('```')
  )
}

function extractH1(markdown: string): string | undefined {
  const heading = HEADING_H1.exec(markdown)?.[1]?.trim()
  if (!heading) {
    return undefined
  }

  return heading
}

function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^#\s+.+(\n+|$)/, '').replace(/^\n+/, '')
}

function stripFrontmatter(source: string): string {
  if (!source.startsWith('---\n')) {
    return source
  }

  const match = FRONTMATTER.exec(source)
  return match ? source.slice(match[0].length) : source
}

function frontmatterScalar(source: string, key: string): string | undefined {
  if (!source.startsWith('---\n')) {
    return undefined
  }

  const match = FRONTMATTER.exec(source)
  const block = match?.[1]
  if (!block) {
    return undefined
  }

  const pattern = new RegExp(`^\\s*${key}:\\s*(.*)$`, 'm')
  const line = pattern.exec(block)?.[1]?.trim()
  if (!line) {
    return undefined
  }

  return unquote(line)
}

function unquote(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }

  return value
}

function stripScriptSetup(chunk: string): string {
  return chunk.replace(SCRIPT_SETUP, '')
}

function convertContainers(chunk: string): string {
  const lines = chunk.split('\n')
  const output: string[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index] ?? ''
    const open = CONTAINER_OPEN.exec(line)
    if (!open) {
      output.push(line)
      index += 1
      continue
    }

    index += 1
    const title = open[2]?.trim() ?? ''
    const body: string[] = []
    while (index < lines.length) {
      const current = lines[index] ?? ''
      if (CONTAINER_CLOSE.test(current)) {
        index += 1
        break
      }
      body.push(current)
      index += 1
    }

    const quoted = quoteBlock(title, body)
    if (quoted.length > 0) {
      output.push(...quoted)
    }
  }

  return output.join('\n')
}

function quoteBlock(title: string, body: readonly string[]): string[] {
  const lines = [...(title ? [title, ''] : []), ...body]
  while (lines[0] === '') {
    lines.shift()
  }
  while (lines.at(-1) === '') {
    lines.pop()
  }

  return lines.map((line) => (line === '' ? '>' : `> ${line}`))
}

function flattenInlineLinks(value: string): string {
  // llms.txt file-list notes should stay link-free so the index remains
  // trivially parseable as one `[name](url)` per list item.
  return value.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function toPosixPath(value: string): string {
  return value.replaceAll('\\', '/')
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}
