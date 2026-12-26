/** @vitest-environment node */

import { readFile } from 'node:fs/promises'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { componentExportsFile } from '../../packages/mcp/src/component-catalog'
import {
  createRepositoryMcpBundle,
  type RepositoryMcpBundle,
} from '../support/mcp-bundle'

/*
 * `list_components` over the components of this repository. A person or an
 * agent writes a name in several ways, and every one has to find it.
 */

interface Row {
  readonly name: string
  readonly packages: Readonly<Record<string, string>>
}

let bundle: RepositoryMcpBundle
/** Package names by exported component. */
let exported: Map<string, string[]>

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(process.cwd())
  const file = JSON.parse(
    await readFile(
      new URL(componentExportsFile, bundle.assetsDirectory),
      'utf8',
    ),
  ) as Record<string, { exports: string[] }>
  const listed = new Set((await rows({ limit: 500 })).map(({ name }) => name))
  exported = new Map()
  for (const [name, { exports }] of Object.entries(file)) {
    for (const component of exports) {
      // The packages also export composables and constants.
      if (!/^Ghost[A-Z]/u.test(component)) continue
      exported.set(component, [...(exported.get(component) ?? []), name])
    }
  }
  expect(listed.size).toBeGreaterThan(200)
}, 60_000)

afterAll(async () => {
  await bundle.dispose()
})

async function answer(args: Record<string, unknown>) {
  const tool = bundle.tools.find(({ name }) => name === 'list_components')
  const result = await tool?.call(
    args,
    {
      stamp: {
        version: '0.9.0',
        assetBundleId: 'sha256:0',
        manifestSchemaId:
          'https://ghostvue.dev/schemas/v1/manifest.schema.json',
      },
    },
    () => undefined,
  )
  if (result?.structuredContent === undefined) {
    throw new Error(JSON.stringify(result?.content))
  }
  return result.structuredContent as { items: Row[]; nextCursor?: string }
}

const rows = async (args: Record<string, unknown>) => (await answer(args)).items

describe('list_components over this repository', () => {
  it('finds every component first, however its name is written', async () => {
    for (const { name } of await rows({ limit: 500 })) {
      const words = name
        .replace(/^Ghost/u, '')
        .replace(/(?<=[a-z0-9])(?=[A-Z])/gu, ' ')
        .toLowerCase()
      const camel = name.charAt(5).toLowerCase() + name.slice(6)
      const found = await rows({ query: name })

      expect(found[0]?.name, name).toBe(name)
      for (const query of [words, words.replaceAll(' ', '-'), camel]) {
        expect(await rows({ query }), query).toEqual(found)
      }
    }
  })

  it('returns every exported component once over all pages', async () => {
    const seen: Row[] = []
    let cursor: string | undefined
    do {
      const page = await answer(cursor === undefined ? {} : { cursor })
      seen.push(...page.items)
      cursor = page.nextCursor
    } while (cursor !== undefined)

    expect(seen.map(({ name }) => name)).toEqual([...exported.keys()].sort())
    for (const { name, packages } of seen) {
      expect(Object.keys(packages), name).toEqual(exported.get(name))
    }
  })

  it('keeps a part that only the headless package has', async () => {
    const [table, ...rest] = await rows({ query: 'data table' })

    expect(table?.name).toBe('GhostDataTable')
    expect(rest.map(({ name }) => name)).toContain('GhostDataTableViewport')
    expect(
      (await rows({ query: 'portal' })).find(
        ({ name }) => name === 'GhostPortal',
      )?.packages,
    ).toEqual({ '@ghostvue/vue': expect.any(String) as string })
  })
})
