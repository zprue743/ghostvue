/** @vitest-environment node */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import {
  resolveManifestFamilies,
  syncRepositoryManifests,
  type ManifestFamily,
} from '../../scripts/lib/component-manifests.js'
import {
  validateRepositoryStatus,
  validateStatusContract,
} from '../../scripts/lib/component-status.js'

const spec = {
  path: 'docs/components/fixture-spec.md',
  status: 'approved',
  evidence: 'zprue743 approved the fixture spec.',
}

const reference = {
  spec: 'tests/e2e/fixture.spec.ts',
  title: 'GhostFixture › presses every key',
  package: '@ghostvue/vue',
}

const notReviewed = { status: 'not-reviewed', evidence: [] }

/**
 * A manifest with written descriptions and an approved spec. The root carries
 * its own examples and a passed keyboard record; a part starts with neither.
 */
function fixtureManifest(
  name: string,
  overrides: Record<string, unknown> = {},
  automatedKeyboard: Record<string, unknown> = notReviewed,
): Record<string, unknown> {
  return {
    schemaVersion: '1.2.0',
    source: 'generated',
    name,
    package: '@ghostvue/vue',
    status: 'beta',
    description: `Written description of ${name}.`,
    summary: `${name} summary.`,
    props: [
      {
        name: 'disabled',
        type: 'boolean',
        required: false,
        description: 'Disables the control.',
        deprecated: false,
      },
    ],
    models: [],
    events: [],
    slots: [],
    exposed: [],
    styling: { parts: [], states: [], cssProperties: [] },
    accessibility: {
      role: 'listbox',
      apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/',
      keyboard: {},
      requiredAriaAttributes: [],
      verification: {
        automatedKeyboard,
        manual: notReviewed,
        assistiveTechnology: notReviewed,
      },
    },
    examples: [],
    spec,
    ...overrides,
  }
}

function rootManifest(overrides: Record<string, unknown> = {}) {
  return fixtureManifest(
    'GhostFixture',
    {
      accessibility: {
        role: 'listbox',
        apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/',
        keyboard: { ArrowDown: 'Next option.', Home: 'First option.' },
        requiredAriaAttributes: [],
        verification: {
          automatedKeyboard: {
            status: 'passed',
            keys: { ArrowDown: [reference], Home: [reference] },
          },
          manual: notReviewed,
          assistiveTechnology: notReviewed,
        },
      },
      examples: ['fixture/basic'],
      ...overrides,
    },
    undefined,
  )
}

/** `GhostFixtureItem` declaring keys its root's passed record covers. */
function partManifest(overrides: Record<string, unknown> = {}) {
  return fixtureManifest('GhostFixtureItem', {
    accessibility: {
      role: 'option',
      apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/',
      keyboard: { ArrowDown: 'Moves to the next option.' },
      requiredAriaAttributes: [],
      verification: {
        automatedKeyboard: notReviewed,
        manual: notReviewed,
        assistiveTechnology: notReviewed,
      },
    },
    ...overrides,
  })
}

function family(
  root: Record<string, unknown>,
  renderingExamples: string[] = ['fixture/basic'],
): ManifestFamily {
  return {
    root: 'GhostFixture',
    rootFile: 'packages/vue/manifests/ghost-fixture.manifest.json',
    rootManifest: root,
    renderingExamples,
  }
}

const options = {
  file: 'ghost-fixture-item.manifest.json',
  docExists: (path: string) => path === 'docs/components/fixture.md',
}

describe('parts and themed wrappers follow their root', () => {
  it('accepts a part at its root status on the root family evidence', () => {
    // The part lists no example and has no keyboard record of its own.
    expect(
      validateStatusContract(partManifest(), {
        ...options,
        family: family(rootManifest()),
      }),
    ).toEqual([])
  })

  it('checks a part without a family on its own evidence', () => {
    expect(validateStatusContract(partManifest(), options)).toEqual([
      'ghost-fixture-item.manifest.json: beta requires at least one executable example in `examples`',
      'ghost-fixture-item.manifest.json: beta requires accessibility.verification.automatedKeyboard "passed" (found "not-reviewed")',
    ])
  })

  it('rejects a part above its root even when its own evidence is complete', () => {
    const part = partManifest({ examples: ['fixture/item'] })
    const accessibility = part['accessibility'] as Record<string, unknown>
    accessibility['verification'] = {
      automatedKeyboard: {
        status: 'passed',
        keys: { ArrowDown: [reference] },
      },
      manual: notReviewed,
      assistiveTechnology: notReviewed,
    }
    expect(
      validateStatusContract(part, {
        ...options,
        family: family(rootManifest({ status: 'experimental' })),
      }),
    ).toEqual([
      'ghost-fixture-item.manifest.json: beta cannot exceed the status of its root GhostFixture (packages/vue/manifests/ghost-fixture.manifest.json declares "experimental")',
    ])
    // A stable part with a beta root is blocked at stable.
    expect(
      validateStatusContract(partManifest({ status: 'stable' }), {
        ...options,
        family: family(rootManifest()),
      }),
    ).toContain(
      'ghost-fixture-item.manifest.json: stable cannot exceed the status of its root GhostFixture (packages/vue/manifests/ghost-fixture.manifest.json declares "beta")',
    )
  })

  it('accepts a part below its root', () => {
    expect(
      validateStatusContract(partManifest({ status: 'experimental' }), {
        ...options,
        family: family(rootManifest()),
      }),
    ).toEqual([])
  })

  it('still requires the part’s own descriptions', () => {
    const part = partManifest({
      props: [
        {
          name: 'disabled',
          type: 'boolean',
          required: false,
          description: 'Declared prop `disabled`.',
          deprecated: false,
        },
      ],
    })
    expect(
      validateStatusContract(part, {
        ...options,
        family: family(rootManifest()),
      }),
    ).toEqual([
      'ghost-fixture-item.manifest.json: beta requires written descriptions; generated placeholder text remains for props.disabled',
    ])
  })

  it('requires a root example that renders the part', () => {
    expect(
      validateStatusContract(partManifest(), {
        ...options,
        family: family(rootManifest(), []),
      }),
    ).toEqual([
      'ghost-fixture-item.manifest.json: beta requires at least one executable example in `examples` or an example of GhostFixture that renders GhostFixtureItem',
    ])
  })

  it('covers keyboard evidence only for keys the root declares and passed', () => {
    const part = partManifest()
    const accessibility = part['accessibility'] as Record<string, unknown>
    accessibility['keyboard'] = { ArrowDown: 'Next.', End: 'Last option.' }
    expect(
      validateStatusContract(part, {
        ...options,
        family: family(rootManifest()),
      }),
    ).toEqual([
      'ghost-fixture-item.manifest.json: beta requires accessibility.verification.automatedKeyboard "passed" (found "not-reviewed"), or a passed record on GhostFixture that declares ArrowDown, End',
    ])

    const failingRoot = rootManifest()
    const rootAccessibility = failingRoot['accessibility'] as {
      verification: Record<string, unknown>
    }
    rootAccessibility.verification['automatedKeyboard'] = notReviewed
    expect(
      validateStatusContract(partManifest(), {
        ...options,
        family: family(failingRoot),
      }),
    ).toHaveLength(1)
  })

  it('never lets the root cover a part’s own failed keyboard record', () => {
    const part = partManifest()
    const accessibility = part['accessibility'] as {
      verification: Record<string, unknown>
    }
    accessibility.verification['automatedKeyboard'] = {
      status: 'failed',
      evidence: [],
    }
    expect(
      validateStatusContract(part, {
        ...options,
        family: family(rootManifest()),
      }),
    ).toEqual([
      'ghost-fixture-item.manifest.json: beta requires accessibility.verification.automatedKeyboard "passed" (found "failed")',
    ])
  })
})

describe('family resolution and themed spec links in a repository', () => {
  let root: string | undefined

  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true })
    root = undefined
  })

  async function writeJson(path: string, value: unknown) {
    await writeFile(
      join(root ?? '', path),
      `${JSON.stringify(value, null, 2)}\n`,
    )
  }

  /**
   * A checkout with an approved spec for GhostFixture and GhostFixtureItem,
   * headless manifests for both, a handwritten themed GhostFixture with no
   * `spec` or `relations`, and one example that renders the part.
   */
  async function makeRepository() {
    root = await mkdtemp(join(tmpdir(), 'ghost-status-families-'))
    for (const directory of [
      'docs/components',
      'examples/fixture',
      'packages/vue/manifests',
      'packages/vue/registry',
      'packages/themes/manifests',
      'packages/themes/src',
    ])
      await mkdir(join(root, directory), { recursive: true })
    await writeJson('packages/vue/registry/primitives.registry.json', {
      slug: 'primitives',
      vueBarrel: ["export { GhostFixture, GhostFixtureItem } from './fixture'"],
      themesBarrel: ["export { GhostFixture } from './fixture'"],
    })
    await writeFile(
      join(root, spec.path),
      `---
schemaVersion: 1.0.0
component: GhostFixture
components:
  - GhostFixture
  - GhostFixtureItem
specStatus: approved
approval:
  evidence: '${spec.evidence}'
---
`,
    )
    await writeFile(join(root, 'docs/components/fixture.md'), '# Fixture\n')
    await writeFile(
      join(root, 'examples/fixture/basic.vue'),
      `<script setup lang="ts">
import { GhostFixture, GhostFixtureItem } from '@ghostvue/themes'
</script>

<template>
  <GhostFixture><GhostFixtureItem /></GhostFixture>
</template>
`,
    )
    await writeFile(
      join(root, 'examples/fixture/empty.vue'),
      `<template>
  <!-- <GhostFixtureItem /> is commented out, so it does not render. -->
  <GhostFixture />
</template>
`,
    )
    await writeJson(
      'packages/vue/manifests/ghost-fixture.manifest.json',
      rootManifest(),
    )
    await writeJson(
      'packages/vue/manifests/ghost-fixture-item.manifest.json',
      partManifest(),
    )
    const themed = rootManifest({
      source: 'handwritten',
      package: '@ghostvue/themes',
      examples: ['fixture/empty'],
    })
    delete themed['spec']
    await writeJson(
      'packages/themes/manifests/ghost-fixture.manifest.json',
      themed,
    )
    return root
  }

  const themesOnly = [{ directory: 'themes', name: '@ghostvue/themes' }]

  it('links a themed manifest to the headless spec it wraps', async () => {
    const repositoryRoot = await makeRepository()
    const themedPath = join(
      repositoryRoot,
      'packages/themes/manifests/ghost-fixture.manifest.json',
    )
    const before = await readFile(themedPath, 'utf8')

    // Check mode reports the missing link and does not write.
    const checked = await syncRepositoryManifests({
      repositoryRoot,
      packages: themesOnly,
    })
    expect(checked.violations).toEqual([
      'packages/themes/manifests/ghost-fixture.manifest.json is stale (spec, relations, schemaVersion) versus the approved spec, the headless component or the props of the wrapper. Run pnpm manifests:write',
    ])
    expect(await readFile(themedPath, 'utf8')).toBe(before)

    const written = await syncRepositoryManifests({
      repositoryRoot,
      packages: themesOnly,
      write: true,
    })
    expect(written.violations).toEqual([])
    expect(written.written).toEqual([
      'packages/themes/manifests/ghost-fixture.manifest.json',
    ])
    const themed = JSON.parse(await readFile(themedPath, 'utf8')) as Record<
      string,
      unknown
    >
    // Only the derived fields changed; the handwritten prose is kept.
    const derived = {
      schemaVersion: '1.4.0',
      spec,
      relations: {
        family: 'fixture',
        root: 'GhostFixture',
        wraps: { name: 'GhostFixture', package: '@ghostvue/vue' },
      },
    }
    expect(themed).toEqual({
      ...(JSON.parse(before) as Record<string, unknown>),
      ...derived,
    })

    expect(
      (await syncRepositoryManifests({ repositoryRoot, packages: themesOnly }))
        .violations,
    ).toEqual([])

    // With the link, the themed root passes the spec check at its root's
    // status, on its own descriptions.
    const entries = [
      {
        file: 'packages/vue/manifests/ghost-fixture.manifest.json',
        manifest: rootManifest(),
      },
      {
        file: 'packages/themes/manifests/ghost-fixture.manifest.json',
        manifest: themed,
      },
    ]
    const families = await resolveManifestFamilies(repositoryRoot, entries)
    expect(
      families.get('packages/themes/manifests/ghost-fixture.manifest.json')
        ?.root,
    ).toBe('GhostFixture')
    expect(validateRepositoryStatus(repositoryRoot, entries, families)).toEqual(
      [],
    )
  })

  it('drops a themed spec link when the spec loses approval', async () => {
    const repositoryRoot = await makeRepository()
    await writeFile(join(repositoryRoot, spec.path), '# Draft fixture\n')
    const themedPath = join(
      repositoryRoot,
      'packages/themes/manifests/ghost-fixture.manifest.json',
    )
    const themed = JSON.parse(await readFile(themedPath, 'utf8')) as Record<
      string,
      unknown
    >
    await writeJson('packages/themes/manifests/ghost-fixture.manifest.json', {
      ...themed,
      spec,
    })
    await syncRepositoryManifests({
      repositoryRoot,
      packages: themesOnly,
      write: true,
    })
    const refreshed = JSON.parse(await readFile(themedPath, 'utf8')) as Record<
      string,
      unknown
    >
    expect(Object.hasOwn(refreshed, 'spec')).toBe(false)
  })

  it('finds root examples that render a part and rejects a part above its root', async () => {
    const repositoryRoot = await makeRepository()
    const entries = [
      {
        file: 'packages/vue/manifests/ghost-fixture.manifest.json',
        manifest: rootManifest({ status: 'experimental' }),
      },
      {
        file: 'packages/vue/manifests/ghost-fixture-item.manifest.json',
        manifest: partManifest(),
      },
    ]
    const families = await resolveManifestFamilies(repositoryRoot, entries)
    // The headless root follows no one.
    expect(
      families.has('packages/vue/manifests/ghost-fixture.manifest.json'),
    ).toBe(false)
    // fixture/basic renders the part; only the root lists it.
    expect(
      families.get('packages/vue/manifests/ghost-fixture-item.manifest.json')
        ?.renderingExamples,
    ).toEqual(['fixture/basic'])
    expect(validateRepositoryStatus(repositoryRoot, entries, families)).toEqual(
      [
        'packages/vue/manifests/ghost-fixture-item.manifest.json: beta cannot exceed the status of its root GhostFixture (packages/vue/manifests/ghost-fixture.manifest.json declares "experimental")',
      ],
    )

    entries[0] = {
      file: 'packages/vue/manifests/ghost-fixture.manifest.json',
      manifest: rootManifest({ examples: ['fixture/empty'] }),
    }
    const withoutRenderingExample = await resolveManifestFamilies(
      repositoryRoot,
      entries,
    )
    // A commented-out tag does not render the part.
    expect(
      validateRepositoryStatus(
        repositoryRoot,
        entries,
        withoutRenderingExample,
      ),
    ).toEqual([
      'packages/vue/manifests/ghost-fixture-item.manifest.json: beta requires at least one executable example in `examples` or an example of GhostFixture that renders GhostFixtureItem',
    ])
  })
})
