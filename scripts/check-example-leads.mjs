import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  buildExampleInventory,
  COMPONENT_GUIDES_DIRECTORY,
  findIntroducedHeadlessLeads,
  isComponentGuideFile,
  loadDocsExampleParsing,
} from './lib/example-inventory.js'
import { loadExampleCatalog } from './lib/mcp-asset-sources.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const guideDirectory = COMPONENT_GUIDES_DIRECTORY
const themeManifests = 'packages/themes/manifests'
const sourceRegistries = 'packages/vue/registry'

/** @param {string[]} args */
const git = (args) =>
  execFileSync('git', args, { cwd: repositoryRoot, encoding: 'utf8' })

/** @param {string[]} args */
const gitPaths = (args) => git(args).split('\0').filter(Boolean)

/** @param {string} path */
function recipeManifest(path) {
  const slug = path.slice(guideDirectory.length + 1, -'.md'.length)
  return `ghost-${slug}.manifest.json`
}

async function main() {
  const [explicitBase, ...extra] = process.argv.slice(2)
  if (extra.length) throw new Error('Usage: pnpm examples:lead [base-ref]')
  const baseRef =
    explicitBase ||
    process.env.GHOSTVUE_EXAMPLE_LEAD_BASE ||
    git(['merge-base', 'HEAD', 'origin/master']).trim()
  const base = git([
    'rev-parse',
    '--verify',
    '--end-of-options',
    `${baseRef}^{commit}`,
  ]).trim()
  const changed = new Set([
    ...gitPaths([
      'diff',
      '--name-only',
      '-z',
      '--no-renames',
      '--diff-filter=ACMRT',
      base,
      '--',
      guideDirectory,
    ]),
    ...gitPaths([
      'ls-files',
      '--others',
      '--exclude-standard',
      '-z',
      '--',
      guideDirectory,
    ]),
  ])
  const manifests = new Set(await readdir(join(repositoryRoot, themeManifests)))
  const pages = [...changed].filter((page) => {
    const fileName = page.slice(guideDirectory.length + 1)
    return (
      !fileName.includes('/') &&
      isComponentGuideFile(fileName) &&
      manifests.has(recipeManifest(page))
    )
  })
  if (pages.length === 0) return

  const [catalog, parsing, currentGuides] = await Promise.all([
    loadExampleCatalog(repositoryRoot),
    loadDocsExampleParsing(repositoryRoot),
    Promise.all(
      pages.map(async (page) => ({
        page,
        markdown: await readFile(join(repositoryRoot, page), 'utf8'),
      })),
    ),
  ])
  const beforePaths = new Set(
    gitPaths([
      'ls-tree',
      '-r',
      '--name-only',
      '-z',
      base,
      '--',
      guideDirectory,
      themeManifests,
      sourceRegistries,
    ]),
  )
  const previousGuides = pages
    .filter(
      (page) =>
        beforePaths.has(page) &&
        beforePaths.has(`${themeManifests}/${recipeManifest(page)}`),
    )
    .map((page) => ({ page, markdown: git(['show', `${base}:${page}`]) }))
  // Keep the base layer when a PR edits both the guide and example metadata.
  // Read the canonical data at that revision without executing historical code.
  const catalogChanged = git([
    'diff',
    '--name-only',
    base,
    '--',
    sourceRegistries,
  ]).trim()
  const previousCatalog =
    catalogChanged && previousGuides.length
      ? [...beforePaths]
          .filter(
            (path) =>
              path.startsWith(`${sourceRegistries}/`) &&
              path.endsWith('.registry.json'),
          )
          .flatMap((path) => {
            /** @type {{ examples?: typeof catalog }} */
            const registry = JSON.parse(git(['show', `${base}:${path}`]))
            return registry.examples ?? []
          })
      : catalog

  const before = buildExampleInventory({
    guides: previousGuides,
    catalog: previousCatalog,
    parsing,
  })
  const after = buildExampleInventory({
    guides: currentGuides,
    catalog,
    parsing,
  })
  const issues = findIntroducedHeadlessLeads(before.pages, after.pages)
  if (issues.length === 0) return

  for (const { page, id, layer } of issues) {
    console.error(
      `${page}: first runnable example ${id} is ${layer}. Lead with a themed example for the component's recipe.`,
    )
  }
  process.exitCode = 1
}

await main()
