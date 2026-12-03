/**
 * Loads the TypeScript-authored sources that the `@ghostvue/mcp` asset bundle
 * (GHO-17 plan §4) copies: the docs corpus from the shared
 * `generateLlmsDocuments` and the executable example catalog.
 *
 * Both live in TypeScript modules that VitePress and Vitest load through Vite
 * (`apps/docs/.vitepress/*.ts` and `examples/registry.ts`, with extensionless
 * relative imports). Instead of duplicating their transforms in plain
 * JavaScript, this module imports them through Vite's module runner, the same
 * toolchain that already runs them for `pnpm docs:build`. It sits in the
 * workspace `scripts/lib` because Vite is a workspace-root tool; the MCP
 * package itself declares no build-time dependency on it.
 */
import { join } from 'node:path'

import { runnerImport } from 'vite'

import {
  createDocsLinkResolver,
  mapDocsLinks,
} from '../../packages/mcp/scripts/lib/asset-bundle.js'
import {
  listComponentReferences,
  writeComponentReferences,
} from './component-reference.js'

/**
 * Imports one repository TypeScript module through Vite's module runner.
 * Shared with other read-only reports (`pnpm examples:inventory`) that must
 * reuse docs transforms rather than re-implement them in JavaScript.
 *
 * @template T
 * @param {string} repositoryRoot
 * @param {string} relativePath
 * @returns {Promise<T>}
 */
export async function importTypeScriptModule(repositoryRoot, relativePath) {
  const { module } = await runnerImport(join(repositoryRoot, relativePath), {
    root: repositoryRoot,
    // Only TypeScript stripping and resolution are needed; loading a project
    // Vite config would pull in unrelated plugins.
    configFile: false,
    envFile: false,
    logLevel: 'silent',
  })
  return /** @type {T} */ (module)
}

/**
 * Working drafts under `docs/plans/` are never searchable (GHO-17 plan §3.4,
 * decision M3), even when the sidebar links one for contributors.
 */
const EXCLUDED_SOURCE_PREFIX = 'docs/plans/'

/**
 * Published docs site. Links to site pages the bundle does not carry point
 * here, so an agent can still fetch them when it has network access.
 */
const DOCS_SITE_ORIGIN = 'https://ghostvue.dev'

/**
 * Rewrites every link in `pages` that targets a docs page outside `pages`, so
 * each remaining in-site link resolves inside the bundle:
 *
 * - A generated component reference page (`/reference/<package>/<slug>`) is
 *   replaced by a `get_component` call for the manifest it renders. The bundle
 *   ships those manifests rather than the ~250 generated pages, which would
 *   repeat the manifest data and crowd component guides out of search.
 * - Any other page (working drafts under `docs/plans/`, specs outside the
 *   sidebar) keeps its link, made absolute on the published docs site.
 *
 * Links between bundled pages are left as written. Returns new page objects;
 * `pages` is not modified.
 *
 * @param {readonly import('./mcp-asset-sources.js').DocsCorpusPage[]} pages
 * @param {readonly import('./component-reference.js').ComponentReferenceEntry[]} references
 * @returns {import('./mcp-asset-sources.js').DocsCorpusPage[]}
 */
export function rewriteUnbundledDocsLinks(pages, references) {
  const resolveDocsLink = createDocsLinkResolver(pages)
  const referencesByLink = new Map(
    references.map((reference) => [reference.link, reference]),
  )
  return pages.map((page) => ({
    ...page,
    body: mapDocsLinks(page.body, ({ text, target, image, source }) => {
      const link = image ? undefined : resolveDocsLink(page, target)
      if (!link || link.inBundle) return source
      const reference = referencesByLink.get(link.sitePath)
      if (reference) {
        return `${text} (\`get_component\` with \`name: "${reference.name}"\`, \`package: "${reference.package}"\`)`
      }
      // Percent-encode what could end a bare destination early (whitespace,
      // angle brackets, parentheses), so a target written as
      // `<../plans/working notes.md>` or `<../plans/foo).md>` stays one link
      // once rewritten. `encodeURIComponent` leaves `(` and `)` alone.
      const url = `${DOCS_SITE_ORIGIN}${link.sitePath}${link.fragment}`.replace(
        /[\s<>()]/gu,
        (character) =>
          `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
      )
      return `[${text}](${url})`
    }),
  }))
}

/**
 * Builds the docs corpus pages with the same page set and transforms as
 * `llms-full.txt`: the pages linked from `docsSidebar`, in sidebar order,
 * minus `docs/plans/*` (GHO-17 plan §3.4). Links to pages outside that set
 * are then rewritten by {@link rewriteUnbundledDocsLinks}. Expects
 * `docs/reference/` to exist already.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<import('./mcp-asset-sources.js').DocsCorpusPage[]>}
 */
export async function buildDocsCorpusPages(repositoryRoot) {
  /** @type {typeof import('../../apps/docs/.vitepress/docs-nav')} */
  const nav = await importTypeScriptModule(
    repositoryRoot,
    'apps/docs/.vitepress/docs-nav.ts',
  )
  /** @type {typeof import('../../apps/docs/.vitepress/generate-llms-txt')} */
  const llms = await importTypeScriptModule(
    repositoryRoot,
    'apps/docs/.vitepress/generate-llms-txt.ts',
  )
  const { pages } = await llms.generateLlmsDocuments({
    docsRoot: join(repositoryRoot, 'docs'),
    title: nav.docsTitle,
    description: nav.docsDescription,
    sidebar: nav.docsSidebar,
  })
  return rewriteUnbundledDocsLinks(
    pages.filter((page) => !page.sourcePath.startsWith(EXCLUDED_SOURCE_PREFIX)),
    await listComponentReferences(repositoryRoot),
  )
}

/**
 * Materializes the generated API reference pages (as `pnpm docs:build` does)
 * and then builds the docs corpus, so sidebar links under `/reference/`
 * resolve.
 *
 * @param {string} repositoryRoot
 */
export async function generateDocsCorpusPages(repositoryRoot) {
  await writeComponentReferences(repositoryRoot)
  return buildDocsCorpusPages(repositoryRoot)
}

/**
 * Reads the typed example catalog from `examples/registry.ts` (generated by
 * `pnpm registries:write`), in registry order.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<import('./mcp-asset-sources.js').ExampleCatalogEntry[]>}
 */
export async function loadExampleCatalog(repositoryRoot) {
  /** @type {typeof import('../../examples/registry')} */
  const registry = await importTypeScriptModule(
    repositoryRoot,
    'examples/registry.ts',
  )
  return registry.ghostExamples.map(({ id, title, description, layer }) => ({
    id,
    title,
    description,
    layer,
  }))
}
