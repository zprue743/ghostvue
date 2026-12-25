import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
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
import { createSearchDocsTool } from '../../packages/mcp/src/search-docs'
import { type GhostvueTool } from '../../packages/mcp/src/tool'
import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import {
  generateDocsCorpusPages,
  loadExampleCatalog,
} from '../../scripts/lib/mcp-asset-sources.js'

/** The component and example tools over a bundle of this repository. */
export interface RepositoryMcpBundle {
  readonly assetsDirectory: URL
  /**
   * `list_components`, `get_component`, `get_examples`, and with `docs` also
   * `search_docs` and `get_doc`.
   */
  readonly tools: readonly GhostvueTool[]
  dispose(): Promise<void>
}

/**
 * Writes the repository's manifests and examples with the production bundler
 * and points the MCP source tools at them, so a test sees what a release would
 * serve without a package build. Tokens are empty: they come from a build
 * output that these tools never read. `docs` adds the docs pages, which takes
 * about a second.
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
  for (const path of [
    'packages/themes/dist/tokens.json',
    'packages/themes/src/generated/tokens.json',
  ]) {
    await mkdir(dirname(join(workspace, path)), { recursive: true })
    await writeFile(join(workspace, path), '{"tokens":[]}\n')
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
    }),
  )
  const assetsDirectory = pathToFileURL(`${assets}/`)
  return {
    assetsDirectory,
    tools: [
      ...createComponentTools(assetsDirectory),
      createGetExamplesTool({ assetsDirectory }),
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
