/** @vitest-environment node */

import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  COMPONENT_EXPORTS_FILE,
  COMPONENT_IMPORT_PATHS,
  THEME_STYLESHEETS_FILE,
} from '../../packages/mcp/scripts/lib/asset-bundle.js'
import { createComponentTools } from '../../packages/mcp/src/components.js'
import { type GhostvueTool } from '../../packages/mcp/src/tool.js'
import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import { readThemeStylesheets } from '../../scripts/lib/theme-stylesheets.js'

/**
 * #531: a consumer of the published packages looks up themed compound parts
 * by the package they import them from. These run `get_component` over the
 * real repository manifests and export list, the inputs `pnpm build` bundles.
 */
const repositoryRoot = process.cwd()
const stamp = {
  version: '0.1.0',
  assetBundleId: `sha256:${'d'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

let directory = ''
let getComponent: GhostvueTool

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-themed-'))
  await cp(
    join(repositoryRoot, 'packages/core/manifest.schema.json'),
    join(directory, 'manifest.schema.json'),
  )
  for (const pkg of ['vue', 'themes']) {
    await cp(
      join(repositoryRoot, `packages/${pkg}/manifests`),
      join(directory, `manifests/${pkg}`),
      { recursive: true },
    )
  }
  // The runtime entry points are the export surface the bundler reads from
  // the registry barrels.
  await writeFile(
    join(directory, COMPONENT_EXPORTS_FILE),
    JSON.stringify({
      '@ghostvue/vue': {
        importPaths: COMPONENT_IMPORT_PATHS['@ghostvue/vue'],
        exports: Object.keys(headless),
      },
      '@ghostvue/themes': {
        importPaths: COMPONENT_IMPORT_PATHS['@ghostvue/themes'],
        exports: Object.keys(themed),
      },
    }),
  )
  const { palettes, recipes } = await readThemeStylesheets(repositoryRoot)
  await writeFile(
    join(directory, THEME_STYLESHEETS_FILE),
    JSON.stringify({ palettes, recipes }),
  )
  const tool = createComponentTools(pathToFileURL(`${directory}/`)).find(
    (candidate) => candidate.name === 'get_component',
  )
  if (!tool) throw new Error('get_component is not registered')
  getComponent = tool
})

afterAll(async () => {
  await rm(directory, { recursive: true, force: true })
})

function lookup(name: string, pkg: string) {
  return getComponent.call(
    { name, package: pkg, detail: 'full' },
    { stamp },
    () => undefined,
  )
}

/** Matches a manifest entry list containing every named item. */
function containing(key: 'name' | 'prop', values: string[]) {
  return expect.arrayContaining(
    values.map((value) => expect.objectContaining({ [key]: value }) as unknown),
  ) as unknown
}

describe('get_component for themed exports (#531)', () => {
  it.each([
    ['GhostTabsTrigger', 'ghost-tabs-trigger'],
    ['GhostRadioGroupItem', 'ghost-radio-group-item'],
    ['GhostComboboxOption', 'ghost-combobox-option'],
    ['GhostCollapsibleTrigger', 'ghost-collapsible-trigger'],
    ['GhostAccordionTrigger', 'ghost-accordion-trigger'],
  ])('resolves %s from @ghostvue/themes', async (name, family) => {
    const result = await lookup(name, '@ghostvue/themes')

    expect(result.isError).toBeUndefined()
    expect(result.structuredContent).toMatchObject({
      family,
      exportPackage: '@ghostvue/themes',
      importPaths: ['@ghostvue/themes', '@ghostvue/themes/components'],
      manifest: { name },
    })
  })

  it('names the headless manifest a themed trigger shares', async () => {
    const result = await lookup('GhostTabsTrigger', '@ghostvue/themes')

    expect(result.structuredContent).toMatchObject({
      package: '@ghostvue/vue',
      manifest: {
        package: '@ghostvue/vue',
        props: containing('name', ['as', 'disabled', 'value']),
      },
    })
  })

  it('returns GhostRadioGroup size with its inherited v-model', async () => {
    const result = await lookup('GhostRadioGroup', '@ghostvue/themes')

    expect(result.structuredContent).toMatchObject({
      package: '@ghostvue/themes',
      manifest: { props: containing('name', ['size']) },
      inheritedManifest: {
        package: '@ghostvue/vue',
        family: 'ghost-radio-group',
        manifest: { models: containing('prop', ['modelValue']) },
      },
    })
  })

  it('does not imply a themed import for the Vue-only GhostPortal', async () => {
    const themed = await lookup('GhostPortal', '@ghostvue/themes')
    const headless = await lookup('GhostPortal', '@ghostvue/vue')

    expect(themed.isError).toBe(true)
    expect(JSON.stringify(themed.content)).toContain(
      'No manifest for GhostPortal in @ghostvue/themes; it exists in @ghostvue/vue.',
    )
    expect(headless.structuredContent).toMatchObject({
      exportPackage: '@ghostvue/vue',
      importPaths: ['@ghostvue/vue'],
    })
  })
})
