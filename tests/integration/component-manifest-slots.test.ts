/** @vitest-environment node */

import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { ManifestEntry } from '../../scripts/lib/component-manifest-relations.js'
import {
  readSlotUsages,
  validateSlotBindings,
  validateSlotUsages,
} from '../../scripts/lib/component-manifest-slots.js'
import {
  buildDerivedContract,
  createMetaChecker,
  extractComponentMeta,
  mergeManifest,
  resetMetaCheckers,
  type DerivedContract,
} from '../../scripts/lib/component-manifests.js'

const fixture = join(
  process.cwd(),
  'tests/fixtures/component-manifests/sfc-slots',
)

// Loading the TypeScript program can exceed Vitest's five-second default on a
// busy CI runner.
const META_CHECKER_TIMEOUT_MS = 60_000

function derive(name = 'GhostCatalog') {
  const checker = createMetaChecker(join(fixture, 'tsconfig.json'))
  return buildDerivedContract(
    extractComponentMeta(checker, join(fixture, `src/${name}.vue`)),
    { name, packageName: '@ghostvue/vue' },
  )
}

describe(
  'generated slot bindings',
  { timeout: META_CHECKER_TIMEOUT_MS },
  () => {
    let derived: DerivedContract

    beforeAll(() => {
      const result = derive()
      expect(result.violations).toEqual([])
      derived = result.derived
    }, META_CHECKER_TIMEOUT_MS)
    afterAll(() => {
      resetMetaCheckers()
    })

    const slot = (name: string) =>
      derived.slots.find((entry) => entry.name === name)

    it('lists the bindings of a generic slot and names their public type', () => {
      expect(slot('entry')).toEqual({
        name: 'entry',
        receivesBindings: true,
        bindingType: 'CatalogEntrySlotProps<TEntry>',
        props: [
          {
            name: 'entry',
            type: 'TEntry',
            description: "The app's own record.",
          },
          { name: 'selected', type: 'boolean', description: '' },
        ],
        description: 'One entry.',
      })
    })

    it('records a slot rendered in two branches once', () => {
      expect(derive('GhostBranch').derived.slots).toEqual([
        {
          name: 'default',
          receivesBindings: true,
          props: [
            { name: 'count', type: 'number', description: '' },
            { name: 'level', type: 'number | undefined', description: '' },
          ],
          description: '',
        },
      ])
    })

    it('says explicitly that a slot receives nothing', () => {
      expect(slot('empty')).toMatchObject({
        receivesBindings: false,
        props: [],
      })
    })

    it('leaves out a binding type the package does not export', () => {
      expect(slot('footer')).toMatchObject({
        receivesBindings: true,
        props: [{ name: 'total', type: 'number' }],
      })
      expect(slot('footer')).not.toHaveProperty('bindingType')
    })

    it('lists opt-in slots with the prop that enables them', () => {
      expect(slot('start')).toMatchObject({
        enabledBy: 'regions',
        receivesBindings: false,
      })
      expect(slot('end')).toMatchObject({
        enabledBy: 'regions',
        receivesBindings: true,
        bindingType: 'CatalogRegionSlotProps',
      })
      expect(slot('entry')).not.toHaveProperty('enabledBy')
    })

    it('reads a slot that a conditional type turns on', () => {
      const { derived: optIn, violations } = derive('GhostOptIn')
      expect(violations).toEqual([])
      expect(optIn.slots).toEqual([
        expect.objectContaining({
          name: 'control',
          enabledBy: 'listed',
          receivesBindings: true,
          description: "Beside each listed column's label.",
        }),
      ])
      expect(optIn.dynamicSlots).toEqual([
        expect.objectContaining({ source: 'columns[].id' }),
      ])
    })

    it('describes slots named by consumer data', () => {
      expect(derived.dynamicSlots).toEqual([
        {
          pattern: '${column.id}',
          source: 'columns[].id',
          inheritedFrom: 'GhostTable',
          bindingType: '{ column: TColumn; value: string; }',
          props: [
            {
              name: 'column',
              type: 'TColumn',
              description: "The cell's column.",
            },
            { name: 'value', type: 'string', description: '' },
          ],
          description: "Content of one column's cells.",
        },
      ])
    })

    it('records type parameters with their constraint and the props that infer them', () => {
      expect(derived.typeParameters).toEqual([
        {
          name: 'TEntry',
          constraint: 'CatalogEntry',
          description: 'Inferred from `entries`.',
        },
        {
          name: 'TColumns',
          constraint: 'readonly CatalogColumn[]',
          description: 'Inferred from `columns`.',
        },
        {
          name: 'TRegion',
          constraint: 'CatalogRegionName',
          description: 'Inferred from `regions`.',
        },
      ])
    })

    it('keeps written prose for the new records on regeneration', () => {
      const first = mergeManifest(derived, null)
      const written = {
        ...first,
        typeParameters: [
          { name: 'TEntry', description: 'Record type of the app.' },
        ],
        dynamicSlots: [
          {
            pattern: '${column.id}',
            props: [{ name: 'value', description: 'Text of the cell.' }],
            description: 'One cell per column.',
          },
        ],
      }
      const next = mergeManifest(derived, written)

      expect(next.schemaVersion).toBe('1.4.0')
      expect(next.typeParameters?.map((entry) => entry.description)).toEqual([
        'Record type of the app.',
        'Inferred from `columns`.',
        'Inferred from `regions`.',
      ])
      expect(next.dynamicSlots?.[0]).toMatchObject({
        source: 'columns[].id',
        description: 'One cell per column.',
        props: [
          { name: 'column', description: "The cell's column." },
          { name: 'value', description: 'Text of the cell.' },
        ],
      })
    })
  },
)

const table: ManifestEntry = {
  file: 'table.manifest.json',
  manifest: {
    name: 'GhostTable',
    package: '@ghostvue/vue',
    slots: [
      {
        name: 'empty',
        receivesBindings: false,
        props: [],
      },
      {
        name: 'footer',
        enabledBy: 'layoutSlots',
        receivesBindings: true,
        props: [{ name: 'pageCount' }],
      },
      {
        name: 'detail',
        receivesBindings: true,
        props: [{ name: 'row' }, { name: 'rowId' }],
      },
    ],
    dynamicSlots: [
      { pattern: '${column.id}', props: [{ name: 'row' }, { name: 'value' }] },
    ],
  },
}

const themedTable: ManifestEntry = {
  file: 'themed-table.manifest.json',
  manifest: {
    name: 'GhostTable',
    package: '@ghostvue/themes',
    slots: [],
  },
}

const example = (slots: string, packageName = '@ghostvue/vue') => `
<script setup lang="ts">
import { GhostTable as Table } from '${packageName}'
</script>
<template>
  <section>
    <Table>${slots}</Table>
  </section>
</template>`

describe('slot bindings in runnable examples', () => {
  const check = (slots: string, packageName?: string) =>
    validateSlotUsages(
      [table, themedTable],
      [{ file: 'examples/x.vue', source: example(slots, packageName) }],
    )

  it('reads renamed, defaulted and nested destructuring', () => {
    expect(
      readSlotUsages(
        example(`
          <template #detail="{ row: { id }, rowId: key, extra = 1 }">{{ id }}</template>
          <template #empty>None</template>
          <template #name="cell">{{ cell.value }}</template>
        `),
      ),
    ).toEqual([
      {
        component: 'GhostTable',
        package: '@ghostvue/vue',
        slot: 'detail',
        bindings: ['row', 'rowId', 'extra'],
      },
      {
        component: 'GhostTable',
        package: '@ghostvue/vue',
        slot: 'empty',
        bindings: [],
      },
      {
        component: 'GhostTable',
        package: '@ghostvue/vue',
        slot: 'name',
        bindings: [],
      },
    ])
  })

  it('accepts recorded bindings on named and dynamic slots', () => {
    const slots = `
      <template #detail="{ row, rowId }">{{ row }}{{ rowId }}</template>
      <template #total="{ value }">{{ value }}</template>
      <template #footer="{ pageCount }">{{ pageCount }}</template>`
    expect(check(slots)).toEqual([])
    // A themed wrapper forwards every slot it does not record itself.
    expect(check(slots, '@ghostvue/themes')).toEqual([])
  })

  it('accepts a column named like a slot that is not enabled', () => {
    expect(
      check(`<template #footer="{ value }">{{ value }}</template>`),
    ).toEqual([])
  })

  it('rejects a binding the manifest does not have', () => {
    expect(
      check(`<template #detail="{ row, total }">{{ total }}</template>`),
    ).toEqual([
      'examples/x.vue: #detail of GhostTable destructures "total", which table.manifest.json does not list',
    ])
    expect(check(`<template #name="{ label }">{{ label }}</template>`)).toEqual(
      [expect.stringContaining('destructures "label"')],
    )
    expect(check(`<template #empty="{ row }">{{ row }}</template>`)).toEqual([
      expect.stringContaining('destructures "row"'),
    ])
  })
})

describe('slot records', () => {
  it('must say whether the slot receives bindings', () => {
    expect(validateSlotBindings([table])).toEqual([])
    expect(
      validateSlotBindings([
        {
          file: 'x.manifest.json',
          manifest: {
            name: 'GhostX',
            package: '@ghostvue/vue',
            slots: [{ name: 'default', props: [] }],
          },
        },
      ]),
    ).toEqual([expect.stringContaining('slot "default" does not say whether')])
  })
})
