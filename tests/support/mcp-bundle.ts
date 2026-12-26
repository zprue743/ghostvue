import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  collectAssetBundle,
  writeAssetBundle,
} from '../../packages/mcp/scripts/lib/asset-bundle.js'
import { createComponentTools } from '../../packages/mcp/src/components'
import { createGetDocTool } from '../../packages/mcp/src/get-doc'
import { createGetExamplesTool } from '../../packages/mcp/src/get-examples'
import { createGetTokensTool } from '../../packages/mcp/src/get-tokens'
import { createSearchDocsTool } from '../../packages/mcp/src/search-docs'
import { type GhostvueTool } from '../../packages/mcp/src/tool'
import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import {
  generateDocsCorpusPages,
  loadExampleCatalog,
} from '../../scripts/lib/mcp-asset-sources.js'
import { readThemeStylesheets } from '../../scripts/lib/theme-stylesheets.js'

/** The MCP tools over a bundle of this repository. */
export interface RepositoryMcpBundle {
  readonly assetsDirectory: URL
  /**
   * Every tool, with `search_docs` and `get_doc` only when `docs` is set.
   */
  readonly tools: readonly GhostvueTool[]
  dispose(): Promise<void>
}

/**
 * Writes the repository's manifests and examples with the production bundler
 * and points the MCP source tools at them, so a test sees what a release would
 * serve without a package build. `docs` adds the docs pages, which takes about
 * a second.
 */
export async function createRepositoryMcpBundle(
  repositoryRoot: string,
  { docs = false }: { docs?: boolean } = {},
): Promise<RepositoryMcpBundle> {
  const workspace = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-bundle-'))
  for (const path of [
    'packages/vue/manifests',
    'packages/themes/manifests',
    'packages/core/manifest.schema.json',
    'schemas/component-manifest.schema.json',
    'examples',
  ]) {
    await cp(join(repositoryRoot, path), join(workspace, path), {
      recursive: true,
    })
  }
  // The generated catalog is what the themes build copies to `dist`.
  const tokens = 'packages/themes/src/generated/tokens.json'
  for (const path of ['packages/themes/dist/tokens.json', tokens]) {
    await mkdir(dirname(join(workspace, path)), { recursive: true })
    await cp(join(repositoryRoot, tokens), join(workspace, path))
  }
  const assets = join(workspace, 'assets')
  await writeAssetBundle(
    assets,
    await collectAssetBundle({
      repositoryRoot: workspace,
      loadDocsPages: () =>
        docs ? generateDocsCorpusPages(repositoryRoot) : Promise.resolve([]),
      loadExampleCatalog: () => loadExampleCatalog(repositoryRoot),
      loadComponentExports: () =>
        Promise.resolve({
          '@ghostvue/vue': Object.keys(headless),
          '@ghostvue/themes': Object.keys(themed),
        }),
      loadThemeStylesheets: () => readThemeStylesheets(repositoryRoot),
    }),
  )
  const assetsDirectory = pathToFileURL(`${assets}/`)
  return {
    assetsDirectory,
    tools: [
      ...createComponentTools(assetsDirectory),
      createGetExamplesTool({ assetsDirectory }),
      createGetTokensTool({ assetsDirectory }),
      ...(docs
        ? [
            createSearchDocsTool({ assetsDirectory }),
            createGetDocTool({ assetsDirectory }),
          ]
        : []),
    ],
    dispose: () => rm(workspace, { recursive: true, force: true }),
  }
}
