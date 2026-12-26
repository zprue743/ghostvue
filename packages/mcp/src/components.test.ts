/** @vitest-environment node */

import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { type CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { afterEach, describe, expect, it } from 'vitest'
import * as z from 'zod'

import {
  componentExportsFile,
  componentStatuses,
  themeStylesheetsFile,
} from './component-catalog.js'
import { createComponentTools } from './components.js'
import { ghostvueStampSchema, type GhostvueStamp } from './contract.js'
import { toolErrorCodes } from './errors.js'
import { createGhostvueServer } from './server.js'
import { type GhostvueTool } from './tool.js'

const stamp: GhostvueStamp = {
  version: '0.1.0',
  assetBundleId: `sha256:${'c'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

const repositoryRoot = new URL('../../../', import.meta.url)
const fixtureManifests = new URL(
  '../test/fixtures/component-manifests/',
  import.meta.url,
)

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

/** Public exports per package, as `component-exports.json` lists them. */
interface FixtureExports {
  readonly vue: readonly string[]
  readonly themes: readonly string[]
}

/**
 * The fixture packages export every fixture manifest name. `GhostSelectValue`
 * and `GhostLegacyPicker` are Vue-only, like `GhostPortal` in the
 * real packages.
 */
const fixtureExports: FixtureExports = {
  vue: [
    'GhostBadge',
    'GhostButton',
    'GhostDialog',
    'GhostLegacyPicker',
    'GhostSelectValue',
  ],
  themes: ['GhostBadge', 'GhostButton', 'GhostDialog'],
}

function exportsJson(exports: FixtureExports): string {
  return JSON.stringify({
    '@ghostvue/vue': { importPaths: ['@ghostvue/vue'], exports: exports.vue },
    '@ghostvue/themes': {
      importPaths: ['@ghostvue/themes', '@ghostvue/themes/components'],
      exports: exports.themes,
    },
  })
}

/**
 * Lays out an asset directory the way the bundler does (`manifest.schema.json`,
 * `component-exports.json`, `theme-stylesheets.json`, and
 * `manifests/{vue,themes}/`), using the real
 * manifest schema so fixture validation matches CI.
 */
async function assembleAssets(options: {
  vue: URL
  themes: URL
  exports?: FixtureExports | undefined
  extra?: Record<string, string> | undefined
}): Promise<URL> {
  const directory = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-components-'))
  temporaryDirectories.push(directory)
  await cp(
    fileURLToPath(
      new URL('packages/core/manifest.schema.json', repositoryRoot),
    ),
    join(directory, 'manifest.schema.json'),
  )
  await writeFile(
    join(directory, componentExportsFile),
    exportsJson(options.exports ?? fixtureExports),
  )
  await writeFile(
    join(directory, themeStylesheetsFile),
    JSON.stringify({ palettes: ['@ghostvue/themes/tokens.css'], recipes: [] }),
  )
  await cp(fileURLToPath(options.vue), join(directory, 'manifests/vue'), {
    recursive: true,
  })
  await cp(fileURLToPath(options.themes), join(directory, 'manifests/themes'), {
    recursive: true,
  })
  for (const [path, text] of Object.entries(options.extra ?? {})) {
    await mkdir(join(directory, path, '..'), { recursive: true })
    await writeFile(join(directory, path), text)
  }
  return pathToFileURL(`${directory}/`)
}

function fixtureAssets(
  extra?: Record<string, string>,
  exports?: FixtureExports,
) {
  return assembleAssets({
    vue: new URL('vue/', fixtureManifests),
    themes: new URL('themes/', fixtureManifests),
    exports,
    extra,
  })
}

function toolNamed(tools: readonly GhostvueTool[], name: string) {
  const tool = tools.find((candidate) => candidate.name === name)
  if (tool === undefined) throw new Error(`missing tool ${name}`)
  return tool
}

/** One tool set per bundle, so its catalog loads once like in the server. */
const toolSets = new Map<string, readonly GhostvueTool[]>()

async function call(assets: URL, name: string, args: unknown) {
  const logged: string[] = []
  let tools = toolSets.get(assets.href)
  if (tools === undefined) {
    tools = createComponentTools(assets)
    toolSets.set(assets.href, tools)
  }
  const tool = toolNamed(tools, name)
  const result = await tool.call(args, { stamp }, (line) => logged.push(line))
  return { result, logged }
}

const relatedSchema = z.strictObject({
  package: z.string(),
  family: z.string(),
  manifestPath: z.string(),
})

const listPayloadSchema = z.object({
  schemaVersion: z.literal('2.0.0'),
  ghostvue: ghostvueStampSchema,
  detail: z.literal('full'),
  items: z.array(
    z.strictObject({
      name: z.string(),
      package: z.string(),
      family: z.string(),
      manifestPath: z.string(),
      relatedManifest: relatedSchema.optional(),
      status: z.string(),
      manifestSchemaVersion: z.string(),
      description: z.string(),
      exampleIds: z.array(z.string()),
      spec: z.strictObject({ path: z.string(), status: z.string() }).optional(),
    }),
  ),
  nextCursor: z.string().nullable(),
  totalApprox: z.number(),
})

const manifestPayloadSchema = z.looseObject({
  name: z.string(),
  package: z.string(),
})

const getPayloadSchema = z.object({
  schemaVersion: z.literal('2.0.0'),
  family: z.string(),
  package: z.string(),
  relatedManifest: relatedSchema.optional(),
  manifest: manifestPayloadSchema,
  exportPackage: z.string(),
  importPaths: z.array(z.string()),
  inheritedManifest: z
    .strictObject({
      package: z.string(),
      family: z.string(),
      manifestPath: z.string(),
      manifest: manifestPayloadSchema,
    })
    .optional(),
})

/** The `1.0.0` listing. */
async function list(assets: URL, args: object = {}) {
  const { result } = await call(assets, 'list_components', {
    detail: 'full',
    ...args,
  })
  expect(result.isError).toBeUndefined()
  return listPayloadSchema.parse(result.structuredContent)
}

const compactPayloadSchema = z.strictObject({
  schemaVersion: z.literal('2.0.0'),
  ghostvue: ghostvueStampSchema,
  detail: z.literal('compact'),
  items: z.array(
    z.strictObject({
      name: z.string(),
      summary: z.string(),
      packages: z.record(z.string(), z.string()),
    }),
  ),
  nextCursor: z.string().optional(),
  totalApprox: z.number(),
})

/** The default listing: one row per component name. */
async function search(assets: URL, args: object = {}) {
  const { result } = await call(assets, 'list_components', args)
  expect(result.isError).toBeUndefined()
  return compactPayloadSchema.parse(result.structuredContent)
}

/** The `1.0.0` answer: one whole manifest. */
async function get(assets: URL, args: object) {
  const { result } = await call(assets, 'get_component', {
    detail: 'full',
    ...args,
  })
  expect(result.isError).toBeUndefined()
  return getPayloadSchema.parse(result.structuredContent)
}

function errorOf(result: CallToolResult) {
  expect(result.isError).toBe(true)
  const [first] = result.content
  const text = z
    .object({ type: z.literal('text'), text: z.string() })
    .parse(first)
  return z
    .object({
      code: z.enum(toolErrorCodes),
      message: z.string(),
      data: z.strictObject({
        tool: z.string(),
        ghostvueVersion: z.string(),
        schemaVersion: z.string(),
        suggestions: z.array(z.string()).optional(),
      }),
    })
    .parse(JSON.parse(text.text))
}

describe('list_components', () => {
  it('lists each component once with the packages that export it', async () => {
    const { items, totalApprox } = await search(
      await fixtureAssets(undefined, {
        ...fixtureExports,
        // Exported by the themes package without a manifest of its own.
        themes: [...fixtureExports.themes, 'GhostSelectValue'],
      }),
    )

    expect(items.map(({ name, packages }) => [name, packages])).toEqual([
      [
        'GhostBadge',
        { '@ghostvue/vue': 'stable', '@ghostvue/themes': 'stable' },
      ],
      [
        'GhostButton',
        { '@ghostvue/vue': 'experimental', '@ghostvue/themes': 'experimental' },
      ],
      ['GhostDialog', { '@ghostvue/vue': 'beta', '@ghostvue/themes': 'beta' }],
      ['GhostLegacyPicker', { '@ghostvue/vue': 'deprecated' }],
      [
        'GhostSelectValue',
        { '@ghostvue/vue': 'experimental', '@ghostvue/themes': 'experimental' },
      ],
    ])
    expect(totalApprox).toBe(5)
  })

  it('summarizes with the text of the package that is asked for', async () => {
    const assets = await fixtureAssets()
    const summaryOf = async (args: object) =>
      (await search(assets, { query: 'button', ...args })).items[0]?.summary

    expect(await summaryOf({})).toBe('Headless native action control.')
    expect(await summaryOf({ package: '@ghostvue/themes' })).toBe(
      'Themed wrapper around headless GhostButton.',
    )
  })

  it('leaves out a component that no package exports', async () => {
    const assets = await fixtureAssets(undefined, {
      vue: fixtureExports.vue.filter((name) => name !== 'GhostLegacyPicker'),
      themes: fixtureExports.themes,
    })

    expect((await search(assets, { query: 'legacy' })).items).toEqual([])
    expect((await list(assets, { query: 'legacy' })).items).toHaveLength(1)
  })

  it('ranks the exact name, then its start, its middle and the text', async () => {
    const manifest = (name: string, description: string) => [
      `manifests/vue/${name}.manifest.json`,
      JSON.stringify({
        ...(JSON.parse(badge) as object),
        name: `Ghost${name}`,
        description,
      }),
    ]
    const badge = await readFile(
      new URL('vue/ghost-badge.manifest.json', fixtureManifests),
      'utf8',
    )
    const names = ['Zebra', 'SideMenu', 'MenuItem', 'MenuBar', 'Menu']
    const assets = await fixtureAssets(
      Object.fromEntries(
        names.map((name) =>
          manifest(name, name === 'Zebra' ? 'Opens a big menu.' : 'Text.'),
        ),
      ) as Record<string, string>,
      {
        vue: [...fixtureExports.vue, ...names.map((name) => `Ghost${name}`)],
        themes: fixtureExports.themes,
      },
    )
    const found = async (query: string) =>
      (await search(assets, { query })).items.map(({ name }) => name)

    expect(await found('menu')).toEqual([
      'GhostMenu',
      'GhostMenuBar',
      'GhostMenuItem',
      'GhostSideMenu',
      'GhostZebra',
    ])
    // Every word has to be in the text.
    expect(await found('menu big')).toEqual(['GhostZebra'])
    expect(await found('menu small')).toEqual([])
  })

  it('returns everything for a blank query and nothing for one without words', async () => {
    const assets = await fixtureAssets()

    expect((await search(assets, { query: ' ' })).items).toHaveLength(5)
    expect((await search(assets, { query: 'Ghost' })).items).toHaveLength(5)
    expect((await search(assets, { query: '日本' })).items).toEqual([])
  })

  it('filters rows by package and status', async () => {
    const assets = await fixtureAssets()
    const names = async (args: object) =>
      (await search(assets, args)).items.map(({ name }) => name)

    expect(await names({ package: '@ghostvue/themes' })).toEqual([
      'GhostBadge',
      'GhostButton',
      'GhostDialog',
    ])
    expect(
      await names({ package: '@ghostvue/vue', status: ['beta', 'deprecated'] }),
    ).toEqual(['GhostDialog', 'GhostLegacyPicker'])
  })

  it('binds a cursor to the filters, the detail level and the bundle', async () => {
    const assets = await fixtureAssets()
    const first = await search(assets, { limit: 2 })
    const cursor = first.nextCursor
    const rest = await search(assets, { limit: 500, cursor })

    expect([...first.items, ...rest.items]).toEqual(
      (await search(assets)).items,
    )
    expect(rest).not.toHaveProperty('nextCursor')
    for (const args of [{ query: 'button' }, { detail: 'full' }]) {
      const { result } = await call(assets, 'list_components', {
        ...args,
        limit: 1,
        cursor,
      })
      expect(errorOf(result).code).toBe('INVALID_INPUT')
    }
    const [tool] = createComponentTools(assets)
    const other = await tool?.call(
      { cursor },
      { stamp: { ...stamp, assetBundleId: 'sha256:other' } },
      () => undefined,
    )
    expect(other?.isError).toBe(true)
  })

  it('lists every manifest by family with vue before themes', async () => {
    const payload = await list(await fixtureAssets())

    expect(
      payload.items.map((item) => `${item.family} ${item.package}`),
    ).toEqual([
      'ghost-badge @ghostvue/vue',
      'ghost-badge @ghostvue/themes',
      'ghost-button @ghostvue/vue',
      'ghost-button @ghostvue/themes',
      'ghost-dialog @ghostvue/vue',
      'ghost-dialog @ghostvue/themes',
      'ghost-legacy-picker @ghostvue/vue',
      'ghost-select-value @ghostvue/vue',
    ])
    expect(payload.totalApprox).toBe(8)
    expect(payload.nextCursor).toBeNull()
    expect(payload.ghostvue).toEqual(stamp)
  })

  it('returns summary rows with identity, pairing, and spec', async () => {
    const payload = await list(await fixtureAssets(), { query: 'ghostbutton' })

    expect(payload.items).toEqual([
      {
        name: 'GhostButton',
        package: '@ghostvue/vue',
        family: 'ghost-button',
        manifestPath: 'manifests/vue/ghost-button.manifest.json',
        relatedManifest: {
          package: '@ghostvue/themes',
          family: 'ghost-button',
          manifestPath: 'manifests/themes/ghost-button.manifest.json',
        },
        status: 'experimental',
        manifestSchemaVersion: '1.0.0',
        description: 'Headless native action control.',
        exampleIds: ['button/basic', 'button/composable'],
        // `evidence` stays in the full manifest; summaries carry path + status.
        spec: { path: 'docs/components/button-spec.md', status: 'approved' },
      },
      {
        name: 'GhostButton',
        package: '@ghostvue/themes',
        family: 'ghost-button',
        manifestPath: 'manifests/themes/ghost-button.manifest.json',
        relatedManifest: {
          package: '@ghostvue/vue',
          family: 'ghost-button',
          manifestPath: 'manifests/vue/ghost-button.manifest.json',
        },
        status: 'experimental',
        manifestSchemaVersion: '1.0.0',
        description: 'Themed wrapper around headless GhostButton.',
        exampleIds: ['button/themed'],
        spec: { path: 'docs/components/button-spec.md', status: 'approved' },
      },
    ])
  })

  it('omits relatedManifest and spec when absent', async () => {
    const payload = await list(await fixtureAssets(), {
      query: 'GhostSelectValue',
    })

    expect(payload.items).toHaveLength(1)
    expect(Object.keys(payload.items[0] ?? {})).not.toContain('relatedManifest')
    expect(Object.keys(payload.items[0] ?? {})).not.toContain('spec')
  })

  it('filters by package', async () => {
    const themes = await list(await fixtureAssets(), {
      package: '@ghostvue/themes',
    })
    const vue = await list(await fixtureAssets(), { package: '@ghostvue/vue' })

    expect(themes.items.map((item) => item.name)).toEqual([
      'GhostBadge',
      'GhostButton',
      'GhostDialog',
    ])
    expect(vue.totalApprox).toBe(5)
    expect(new Set(vue.items.map((item) => item.package))).toEqual(
      new Set(['@ghostvue/vue']),
    )
  })

  it('filters by any of several statuses', async () => {
    const payload = await list(await fixtureAssets(), {
      package: '@ghostvue/vue',
      status: ['beta', 'deprecated'],
    })

    expect(payload.items.map((item) => item.name)).toEqual([
      'GhostDialog',
      'GhostLegacyPicker',
    ])
  })

  it('matches query case-insensitively on name or description', async () => {
    const assets = await fixtureAssets()

    const byName = await list(assets, { query: 'LEGACY' })
    const byDescription = await list(assets, { query: 'Traps FOCUS' })

    expect(byName.items.map((item) => item.name)).toEqual(['GhostLegacyPicker'])
    expect(byDescription.items.map((item) => item.family)).toEqual([
      'ghost-dialog',
    ])
    expect((await list(assets, { query: 'no-such-text' })).items).toEqual([])
  })

  it('pages with an opaque cursor until nextCursor is null', async () => {
    const assets = await fixtureAssets()
    const families: string[] = []
    let cursor: string | undefined
    let pages = 0

    do {
      const payload = await list(assets, {
        limit: 3,
        ...(cursor === undefined ? {} : { cursor }),
      })
      expect(payload.totalApprox).toBe(8)
      families.push(
        ...payload.items.map((item) => `${item.family} ${item.package}`),
      )
      cursor = payload.nextCursor ?? undefined
      pages += 1
    } while (cursor !== undefined)

    expect(pages).toBe(3)
    expect(families).toEqual(
      (await list(assets)).items.map(
        (item) => `${item.family} ${item.package}`,
      ),
    )
  })

  it('rejects a cursor replayed with different filters', async () => {
    const assets = await fixtureAssets()
    const first = await list(assets, { limit: 1 })
    expect(first.nextCursor).toEqual(expect.any(String))

    const { result } = await call(assets, 'list_components', {
      limit: 1,
      package: '@ghostvue/vue',
      cursor: first.nextCursor,
    })

    expect(errorOf(result).code).toBe('INVALID_INPUT')
  })

  it.each([
    [{ package: 'vue' }],
    [{ status: ['retired'] }],
    [{ status: [] }],
    [{ limit: 0 }],
    [{ limit: 501 }],
    [{ limit: 2.5 }],
    [{ cursor: 'not-a-cursor' }],
    [{ unknown: true }],
  ])('rejects %j as INVALID_INPUT', async (args) => {
    const { result } = await call(
      await fixtureAssets(),
      'list_components',
      args,
    )

    expect(errorOf(result)).toMatchObject({
      code: 'INVALID_INPUT',
      data: { tool: 'list_components' },
    })
  })

  it('accepts the limit bounds', async () => {
    const assets = await fixtureAssets()

    expect((await list(assets, { limit: 1 })).items).toHaveLength(1)
    expect((await list(assets, { limit: 500 })).items).toHaveLength(8)
  })

  it('fails with VERSION_MISMATCH before reading the bundle', async () => {
    const missing = pathToFileURL(join(tmpdir(), 'ghostvue-mcp-no-assets/'))
    const { result, logged } = await call(missing, 'list_components', {
      expectedGhostvueVersion: '9.9.9',
    })

    expect(errorOf(result).code).toBe('VERSION_MISMATCH')
    expect(logged).toEqual([])
  })

  it('fails with MANIFEST_INVALID when a manifest in scope is corrupt', async () => {
    const assets = await fixtureAssets({
      'manifests/themes/ghost-broken.manifest.json': '{ "name": "GhostBroken",',
    })

    const { result } = await call(assets, 'list_components', {})
    const vueOnly = await list(assets, { package: '@ghostvue/vue' })

    expect(errorOf(result)).toMatchObject({
      code: 'MANIFEST_INVALID',
      message:
        'Bundled manifest manifests/themes/ghost-broken.manifest.json is not valid JSON.',
    })
    expect(vueOnly.totalApprox).toBe(5)
  })

  it('ignores a corrupt manifest that the short listing does not need', async () => {
    const assets = await fixtureAssets({
      'manifests/themes/ghost-broken.manifest.json': '{ "name": "GhostBroken",',
    })

    const { result } = await call(assets, 'list_components', {})
    const intact = await search(await fixtureAssets(), {
      package: '@ghostvue/vue',
    })
    const vueOnly = await search(assets, { package: '@ghostvue/vue' })

    expect(errorOf(result).code).toBe('MANIFEST_INVALID')
    expect(vueOnly.items).toEqual(intact.items)
  })

  it('fails when a component of the requested package has a corrupt pair', async () => {
    // The row would say that the themed package has no such component.
    const assets = await fixtureAssets({
      'manifests/themes/ghost-button.manifest.json': '{ "name": "GhostButton",',
    })

    const { result } = await call(assets, 'list_components', {
      package: '@ghostvue/vue',
    })

    expect(errorOf(result)).toMatchObject({
      code: 'MANIFEST_INVALID',
      message:
        'Bundled manifest manifests/themes/ghost-button.manifest.json is not valid JSON.',
    })
  })
})

describe('get_component with detail "full"', () => {
  it('returns the headless manifest by default with its themed pair', async () => {
    const assets = await fixtureAssets()
    const payload = await get(assets, { name: 'GhostButton' })
    const source: unknown = JSON.parse(
      await readFile(
        new URL('vue/ghost-button.manifest.json', fixtureManifests),
        'utf8',
      ),
    )

    expect(payload).toMatchObject({
      family: 'ghost-button',
      package: '@ghostvue/vue',
      relatedManifest: {
        package: '@ghostvue/themes',
        family: 'ghost-button',
        manifestPath: 'manifests/themes/ghost-button.manifest.json',
      },
      exportPackage: '@ghostvue/vue',
      importPaths: ['@ghostvue/vue'],
    })
    expect(payload.manifest).toEqual(source)
    // Headless manifests inherit nothing.
    expect(Object.keys(payload)).not.toContain('inheritedManifest')
  })

  it('returns the themed manifest when package is @ghostvue/themes', async () => {
    const payload = await get(await fixtureAssets(), {
      name: 'GhostDialog',
      package: '@ghostvue/themes',
    })

    expect(payload.package).toBe('@ghostvue/themes')
    expect(payload.manifest.package).toBe('@ghostvue/themes')
    expect(payload.relatedManifest?.manifestPath).toBe(
      'manifests/vue/ghost-dialog.manifest.json',
    )
    expect(payload.exportPackage).toBe('@ghostvue/themes')
    expect(payload.importPaths).toEqual([
      '@ghostvue/themes',
      '@ghostvue/themes/components',
    ])
  })

  it('returns the inherited headless manifest with a themed manifest', async () => {
    const payload = await get(await fixtureAssets(), {
      name: 'GhostDialog',
      package: '@ghostvue/themes',
    })
    const headless: unknown = JSON.parse(
      await readFile(
        new URL('vue/ghost-dialog.manifest.json', fixtureManifests),
        'utf8',
      ),
    )

    expect(payload.inheritedManifest).toEqual({
      package: '@ghostvue/vue',
      family: 'ghost-dialog',
      manifestPath: 'manifests/vue/ghost-dialog.manifest.json',
      manifest: headless,
    })
  })

  it('returns the shared headless manifest for a themed export without its own', async () => {
    const assets = await fixtureAssets(undefined, {
      ...fixtureExports,
      themes: [...fixtureExports.themes, 'GhostSelectValue'],
    })
    const { result } = await call(assets, 'get_component', {
      detail: 'full',
      name: 'GhostSelectValue',
      package: '@ghostvue/themes',
    })
    const payload = getPayloadSchema.parse(result.structuredContent)
    const headless: unknown = JSON.parse(
      await readFile(
        new URL('vue/ghost-select-value.manifest.json', fixtureManifests),
        'utf8',
      ),
    )

    // The owner stays visible: package and manifest are @ghostvue/vue, while
    // exportPackage and importPaths say where the themed export comes from.
    expect(payload).toEqual({
      schemaVersion: '2.0.0',
      family: 'ghost-select-value',
      package: '@ghostvue/vue',
      manifest: headless,
      exportPackage: '@ghostvue/themes',
      importPaths: ['@ghostvue/themes', '@ghostvue/themes/components'],
    })
  })

  it('keeps importPaths empty for a manifest its package does not export', async () => {
    const payload = await get(
      await fixtureAssets(undefined, {
        ...fixtureExports,
        vue: fixtureExports.vue.filter((name) => name !== 'GhostLegacyPicker'),
      }),
      { name: 'GhostLegacyPicker' },
    )

    expect(payload.importPaths).toEqual([])
  })

  it('omits relatedManifest for an unpaired manifest', async () => {
    const payload = await get(await fixtureAssets(), {
      name: 'GhostLegacyPicker',
    })

    expect(payload.family).toBe('ghost-legacy-picker')
    expect(Object.keys(payload)).not.toContain('relatedManifest')
  })

  it('fails with NOT_FOUND for an unknown name', async () => {
    const { result } = await call(await fixtureAssets(), 'get_component', {
      detail: 'full',
      name: 'GhostFoo',
    })

    expect(errorOf(result)).toEqual({
      code: 'NOT_FOUND',
      message: 'No manifest for GhostFoo in @ghostvue/vue.',
      data: {
        tool: 'get_component',
        ghostvueVersion: '0.1.0',
        schemaVersion: '2.0.0',
      },
    })
  })

  it('points to the other package when the name only exists there', async () => {
    const { result } = await call(await fixtureAssets(), 'get_component', {
      detail: 'full',
      name: 'GhostSelectValue',
      package: '@ghostvue/themes',
    })

    expect(errorOf(result)).toMatchObject({
      code: 'NOT_FOUND',
      message:
        'No manifest for GhostSelectValue in @ghostvue/themes; it exists in @ghostvue/vue.',
    })
  })

  it.each([
    ['button', 'GhostButton'],
    ['Button', 'GhostButton'],
    ['ghost-button', 'GhostButton'],
    ['Buton', 'GhostButton'],
    ['GhostButotn', 'GhostButton'],
    ['select value', 'GhostSelectValue'],
  ])('names the closest component for %j', async (name, closest) => {
    const { result } = await call(await fixtureAssets(), 'get_component', {
      detail: 'full',
      name,
    })

    expect(errorOf(result)).toMatchObject({
      code: 'NOT_FOUND',
      message: `No manifest for ${name} in @ghostvue/vue. Did you mean ${closest}?`,
    })
  })

  it('suggests only names the requested package can answer, then the other package', async () => {
    const assets = await fixtureAssets()
    const messageFor = async (name: string) =>
      errorOf(
        (
          await call(assets, 'get_component', {
            detail: 'full',
            name,
            package: '@ghostvue/themes',
          })
        ).result,
      ).message

    expect(await messageFor('buton')).toBe(
      'No manifest for buton in @ghostvue/themes. Did you mean GhostButton?',
    )
    expect(await messageFor('SelectValue')).toBe(
      'No manifest for SelectValue in @ghostvue/themes. Did you mean GhostSelectValue in @ghostvue/vue?',
    )
  })

  it.each(['foo', 'ghost', '***', 'x'.repeat(5000)])(
    'suggests nothing when no name is close (%#)',
    async (name) => {
      const { result } = await call(await fixtureAssets(), 'get_component', {
        detail: 'full',
        name,
      })

      expect(errorOf(result).message).toBe(
        `No manifest for ${name.length > 100 ? `${name.slice(0, 100)}…` : name} in @ghostvue/vue.`,
      )
    },
  )

  it.each([
    [{}],
    [{ name: '' }],
    [{ name: 'GhostButton', package: 'all' }],
    [{ name: 42 }],
  ])('rejects %j as INVALID_INPUT', async (args) => {
    const { result } = await call(await fixtureAssets(), 'get_component', {
      detail: 'full',
      ...args,
    })

    expect(errorOf(result).code).toBe('INVALID_INPUT')
  })

  it('fails with VERSION_MISMATCH', async () => {
    const { result } = await call(await fixtureAssets(), 'get_component', {
      detail: 'full',
      name: 'GhostButton',
      expectedGhostvueVersion: '0.0.1',
    })

    expect(errorOf(result).code).toBe('VERSION_MISMATCH')
  })

  it('fails with MANIFEST_INVALID when the manifest fails the bundled schema', async () => {
    const badge = z
      .looseObject({})
      .parse(
        JSON.parse(
          await readFile(
            new URL('vue/ghost-badge.manifest.json', fixtureManifests),
            'utf8',
          ),
        ),
      )
    const invalid = {
      ...badge,
      name: 'GhostBroken',
      status: 'retired',
    }
    const assets = await fixtureAssets({
      'manifests/vue/ghost-broken.manifest.json': JSON.stringify(invalid),
    })

    const { result } = await call(assets, 'get_component', {
      detail: 'full',
      name: 'GhostBroken',
    })
    const healthy = await get(assets, { name: 'GhostBadge' })

    expect(errorOf(result)).toMatchObject({ code: 'MANIFEST_INVALID' })
    expect(errorOf(result).message).toMatch(
      /^Bundled manifest manifests\/vue\/ghost-broken\.manifest\.json fails manifest\.schema\.json: .*status/,
    )
    expect(healthy.manifest.name).toBe('GhostBadge')
  })

  it('rejects a manifest bundled under the wrong package', async () => {
    const themed = await readFile(
      new URL('themes/ghost-badge.manifest.json', fixtureManifests),
      'utf8',
    )
    const assets = await fixtureAssets({
      'manifests/vue/ghost-misfiled.manifest.json': themed.replace(
        'GhostBadge',
        'GhostMisfiled',
      ),
    })

    const { result } = await call(assets, 'get_component', {
      detail: 'full',
      name: 'GhostMisfiled',
    })

    expect(errorOf(result)).toMatchObject({
      code: 'MANIFEST_INVALID',
      message:
        'Bundled manifest manifests/vue/ghost-misfiled.manifest.json declares package @ghostvue/themes.',
    })
  })

  it('rejects two manifests that claim the same name in one package', async () => {
    const badge = await readFile(
      new URL('vue/ghost-badge.manifest.json', fixtureManifests),
      'utf8',
    )
    const assets = await fixtureAssets({
      'manifests/vue/ghost-badge-copy.manifest.json': badge,
    })

    const { result } = await call(assets, 'get_component', {
      detail: 'full',
      name: 'GhostBadge',
    })

    expect(errorOf(result).code).toBe('MANIFEST_INVALID')
    expect(errorOf(result).message).toContain('shares the name GhostBadge')
  })

  it('reports a missing bundle as a sanitized INTERNAL error', async () => {
    const missing = pathToFileURL(join(tmpdir(), 'ghostvue-mcp-no-assets/'))
    const { result, logged } = await call(missing, 'get_component', {
      detail: 'full',
      name: 'GhostButton',
    })

    expect(errorOf(result).code).toBe('INTERNAL')
    expect(errorOf(result).message).not.toContain('ghostvue-mcp-no-assets')
    expect(logged.join('\n')).toContain('ENOENT')
  })
})

describe('component tools over MCP', () => {
  it('serve structuredContent that passes the advertised outputSchema', async () => {
    const tools = createComponentTools(await fixtureAssets())
    const server = createGhostvueServer({ stamp, tools, log: () => undefined })
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair()
    const client = new Client({ name: 'test-client', version: '1.0.0' })
    await server.connect(serverTransport)
    await client.connect(clientTransport)

    try {
      const { tools: listed } = await client.listTools()
      // The SDK client validates structuredContent against each tool's
      // outputSchema and throws on a mismatch.
      const firstPage = await client.callTool({
        name: 'list_components',
        arguments: { limit: 2 },
      })
      const button = await client.callTool({
        name: 'get_component',
        arguments: { name: 'GhostButton' },
      })

      expect(listed.map((tool) => tool.name)).toEqual([
        'list_components',
        'get_component',
      ])
      expect(listed[0]?.inputSchema.properties).toHaveProperty('limit', {
        type: 'integer',
        minimum: 1,
        maximum: 500,
        description: 'Default 50, full 200.',
      })
      // Either name or names.
      expect(listed[1]?.inputSchema.required).toBeUndefined()
      expect(firstPage.isError).toBeUndefined()
      expect(button.isError).toBeUndefined()
    } finally {
      await client.close()
    }
  })
})

describe('component manifest contract', () => {
  it('keeps the status filter enum equal to the manifest schema', async () => {
    const schema = z
      .object({
        properties: z.object({
          status: z.object({ enum: z.array(z.string()) }),
        }),
      })
      .parse(
        JSON.parse(
          await readFile(
            new URL('packages/core/manifest.schema.json', repositoryRoot),
            'utf8',
          ),
        ),
      )

    expect([...componentStatuses]).toEqual(schema.properties.status.enum)
  })

  it('serves every repository manifest and pairs every themed one', async () => {
    const assets = await assembleAssets({
      vue: new URL('packages/vue/manifests/', repositoryRoot),
      themes: new URL('packages/themes/manifests/', repositoryRoot),
    })

    const payload = await list(assets, { limit: 500 })
    const themed = payload.items.filter(
      (item) => item.package === '@ghostvue/themes',
    )

    expect(payload.nextCursor).toBeNull()
    expect(themed.length).toBeGreaterThan(0)
    for (const item of themed) {
      expect(item.relatedManifest, item.family).toEqual({
        package: '@ghostvue/vue',
        family: item.family,
        manifestPath: `manifests/vue/${item.family}.manifest.json`,
      })
    }
    for (const item of payload.items) {
      const component = await get(assets, {
        name: item.name,
        package: item.package,
      })
      expect(component.family).toBe(item.family)
    }
  })
})
