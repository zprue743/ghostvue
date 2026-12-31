/** @vitest-environment node */

import { glob, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples } from '../../examples/registry'
import {
  componentExamplePrefix,
  exampleSourceNamesComponent,
  validateExampleManifests,
} from '../../scripts/lib/component-manifests.js'

const repositoryRoot = process.cwd()

async function exampleFileIds(): Promise<string[]> {
  const ids: string[] = []
  for await (const file of glob('*/*.vue', {
    cwd: join(repositoryRoot, 'examples'),
  })) {
    ids.push(file.replaceAll('\\', '/').replace(/\.vue$/, ''))
  }
  return ids.sort()
}

describe('executable examples', () => {
  it('keeps the registry, files, and manifests in lockstep', async () => {
    const fileIds = await exampleFileIds()
    const registryIds = ghostExamples.map((example) => example.id).sort()

    expect(fileIds.length).toBeGreaterThan(0)
    expect(registryIds).toEqual(fileIds)
    expect(new Set(registryIds).size).toBe(registryIds.length)

    const violations = await validateExampleManifests(repositoryRoot)
    expect(violations).toEqual([])
  })

  it('derives GhostButton example prefixes from the public name', () => {
    expect(componentExamplePrefix('GhostBadge')).toBe('badge')
    expect(componentExamplePrefix('GhostButton')).toBe('button')
    expect(componentExamplePrefix('GhostInteractiveSurface')).toBe(
      'interactive-surface',
    )
    expect(componentExamplePrefix('GhostVisuallyHidden')).toBe(
      'visually-hidden',
    )
    expect(componentExamplePrefix('GhostKbd')).toBe('kbd')
    expect(componentExamplePrefix('GhostSpinner')).toBe('spinner')
  })
})

/** Writes `examples/<id>.vue` files and one manifest per component. */
async function exampleFixture(
  examples: Record<string, string>,
  manifests: Record<string, string[]>,
): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'ghostvue-examples-'))
  for (const [id, source] of Object.entries(examples)) {
    await mkdir(join(root, 'examples', dirname(id)), { recursive: true })
    await writeFile(join(root, 'examples', `${id}.vue`), source)
  }
  await mkdir(join(root, 'packages/vue/manifests'), { recursive: true })
  for (const [name, ids] of Object.entries(manifests)) {
    const kebab = name.replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    await writeFile(
      join(root, 'packages/vue/manifests', `${kebab}.manifest.json`),
      JSON.stringify({ name, examples: ids }),
    )
  }
  return root
}

const tableSource = `<script setup lang="ts">
import { GhostDataTable } from '@ghostvue/themes'
</script>
<template><GhostDataTable :rows="[]" /></template>
`
const viewportSource = `<script setup lang="ts">
import {
  GhostDataTable,
  GhostDataTableViewport,
} from '@ghostvue/themes'
</script>
<template>
  <GhostDataTable :rows="[]"><GhostDataTableViewport /></GhostDataTable>
</template>
`

describe('manifest example ownership', () => {
  it('accepts own-prefix ids and other-prefix ids whose example renders the component', async () => {
    const root = await exampleFixture(
      {
        'data-table/basic': tableSource,
        'data-table/virtual': viewportSource,
        'data-table-viewport/own': viewportSource,
      },
      {
        GhostDataTable: ['data-table/basic', 'data-table/virtual'],
        GhostDataTableViewport: [
          'data-table-viewport/own',
          'data-table/virtual',
        ],
      },
    )
    try {
      expect(await validateExampleManifests(root)).toEqual([])
      // A component-scoped run still finds family examples outside its prefix.
      expect(
        await validateExampleManifests(root, ['GhostDataTableViewport']),
      ).toEqual([])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('rejects an other-prefix id whose example does not render the component', async () => {
    const root = await exampleFixture(
      { 'data-table/basic': tableSource },
      {
        GhostDataTable: ['data-table/basic'],
        GhostDataTableViewport: ['data-table/basic'],
      },
    )
    try {
      expect(await validateExampleManifests(root)).toEqual([
        expect.stringMatching(
          /^packages\/vue\/manifests\/ghost-data-table-viewport\.manifest\.json example "data-table\/basic" does not belong to GhostDataTableViewport \(expected data-table-viewport\/\*/,
        ),
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('accepts a part that only its own family renders, on an example of the component around it', async () => {
    const root = await exampleFixture(
      {
        'calendar/month':
          '<template><GhostCalendar><GhostCalendarGrid /></GhostCalendar></template>',
        'calendar/empty': '<template><GhostCalendar /></template>',
      },
      { GhostCalendar: ['calendar/month', 'calendar/empty'] },
    )
    const add = async (
      name: string,
      kebab: string,
      template: string,
      family: string,
      examples: string[] = [],
    ) => {
      await mkdir(join(root, 'packages/vue/src'), { recursive: true })
      await writeFile(
        join(root, `packages/vue/src/${name}.vue`),
        `<script setup lang="ts">\nimport GhostCalendarCell from './GhostCalendarCell.vue'\n</script>\n<template>${template}</template>\n`,
      )
      await writeFile(
        join(root, `packages/vue/manifests/${kebab}.manifest.json`),
        JSON.stringify({ name, relations: { family }, examples }),
      )
    }
    const rejected = (id: string) =>
      expect.stringContaining(
        `example "${id}" does not belong to GhostCalendarCell`,
      ) as string
    try {
      await add('GhostCalendarCell', 'ghost-calendar-cell', '<b />', 'cal', [
        'calendar/month',
        'calendar/empty',
      ])
      // Importing the part without rendering it is no evidence.
      await add('GhostCalendarGrid', 'ghost-calendar-grid', '<i />', 'cal')
      expect(await validateExampleManifests(root)).toEqual([
        rejected('calendar/month'),
        rejected('calendar/empty'),
      ])
      // Neither is a component of another family.
      const cell = '<GhostCalendarCell />'
      await add('GhostCalendarGrid', 'ghost-calendar-grid', cell, 'other')
      expect(await validateExampleManifests(root)).toHaveLength(2)
      // The grid renders the cell, and only one example renders the grid.
      await add('GhostCalendarGrid', 'ghost-calendar-grid', cell, 'cal')
      expect(await validateExampleManifests(root)).toEqual([
        rejected('calendar/empty'),
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('still reports a listed id with no example file', async () => {
    const root = await exampleFixture(
      { 'data-table/basic': tableSource },
      { GhostDataTable: ['data-table/basic', 'data-table/missing'] },
    )
    try {
      expect(await validateExampleManifests(root)).toEqual([
        'packages/vue/manifests/ghost-data-table.manifest.json examples lists "data-table/missing" but examples/data-table/missing.vue does not exist',
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  const sfc = (script: string, template = '<div />') =>
    `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`

  it('counts a rendered tag or a value import', () => {
    expect(
      exampleSourceNamesComponent(viewportSource, 'GhostDataTableViewport'),
    ).toBe(true)
    expect(
      exampleSourceNamesComponent(
        sfc('', '<ghost-checkbox-card value="a" />'),
        'GhostCheckboxCard',
      ),
    ).toBe(true)
    expect(
      exampleSourceNamesComponent(
        sfc("import { GhostCheckboxCard as Card } from '@ghostvue/vue'"),
        'GhostCheckboxCard',
      ),
    ).toBe(true)
  })

  it('ignores longer names, type-only imports, comments, strings and prose', () => {
    expect(
      exampleSourceNamesComponent(
        viewportSource.replaceAll(
          'GhostDataTableViewport',
          'GhostDataTableViewportX',
        ),
        'GhostDataTableViewport',
      ),
    ).toBe(false)
    expect(
      exampleSourceNamesComponent(
        sfc('', '<ghost-data-table-viewport />'),
        'GhostDataTable',
      ),
    ).toBe(false)
    expect(
      exampleSourceNamesComponent(
        sfc(
          "import type { GhostCheckboxCard } from '@ghostvue/vue'\nimport { type GhostRadioCard } from '@ghostvue/vue'",
        ),
        'GhostCheckboxCard',
      ),
    ).toBe(false)
    expect(
      exampleSourceNamesComponent(
        sfc("import { type GhostRadioCard } from '@ghostvue/vue'"),
        'GhostRadioCard',
      ),
    ).toBe(false)
    expect(
      exampleSourceNamesComponent(
        sfc(
          "// import { GhostCheckboxCard } from '@ghostvue/vue'\n/* import { GhostCheckboxCard } from '@ghostvue/vue' */\nconst snippet = '<GhostCheckboxCard />'",
          '<!-- <GhostCheckboxCard /> --><p>Uses GhostCheckboxCard.</p>',
        ),
        'GhostCheckboxCard',
      ),
    ).toBe(false)
  })
})
