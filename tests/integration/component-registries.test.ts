/** @vitest-environment node */
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access -- generator is plain JS */

import {
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rm,
  stat,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  buildAutoImportNames,
  buildRoadmapExportsMarkdown,
  findRoadmapStatusDrift,
  findSidebarLabelCasingViolations,
  hashContent,
  listFamilyRegistryFiles,
  syncRepositoryRegistries,
} from '../../scripts/lib/component-registries.js'

const repositoryRoot = process.cwd()

describe('component registries', () => {
  // Reads every registry and manifest: over 3 s on a CI runner under coverage,
  // and past Vitest's 5 s default on a slow one.
  it(
    'matches generated artifacts after registries:write',
    { timeout: 30_000 },
    async () => {
      const check = await syncRepositoryRegistries({
        repositoryRoot,
        write: false,
      })
      expect(check.violations).toEqual([])
    },
  )

  it('gives each catalog card its manifest summary and status, not the description', async () => {
    const { generatedComponentCatalog } =
      await import('../../apps/docs/.vitepress/.registries/docs-nav.catalog.generated')
    const items = generatedComponentCatalog.flatMap((group) => group.items)
    expect(items.length).toBeGreaterThan(0)
    // A page is named after its spec, which can differ from the component it
    // documents (GhostDataTableViewport lives on data-table-virtualization),
    // so the registry family that owns the link names the manifest.
    const slugByLink = new Map<string, string>()
    const registryPaths: string[] =
      await listFamilyRegistryFiles(repositoryRoot)
    for (const path of registryPaths) {
      const family = JSON.parse(await readFile(path, 'utf8')) as {
        slug: string
        docs?: { link?: string }
      }
      if (family.docs?.link) slugByLink.set(family.docs.link, family.slug)
    }
    for (const item of items) {
      const slug = slugByLink.get(item.link) ?? ''
      expect(slug, item.link).not.toBe('')
      const manifest = JSON.parse(
        await readFile(
          join(
            repositoryRoot,
            `packages/vue/manifests/ghost-${slug}.manifest.json`,
          ),
          'utf8',
        ),
      )
      expect(item.summary, item.link).toBe(manifest.summary)
      expect(item.status, item.link).toBe(manifest.status)
      expect(item.summary, item.link).not.toBe('')
      expect(item).not.toHaveProperty('description')
    }
  })

  it('flags title-cased multi-word sidebar labels', () => {
    const family = (slug: string, sidebarLabel: string) => ({
      schemaVersion: '1.0.0',
      slug,
      docs: { sidebarLabel },
    })
    expect(
      findSidebarLabelCasingViolations([
        family('date-picker', 'Date Picker'),
        family('checkbox-group', 'Checkbox group'),
        family('kbd', 'Kbd'),
        family('aria-live', 'ARIA live region'),
        family('vue-bridge', 'Vue bridge for Nuxt'),
      ]),
    ).toEqual([
      'packages/vue/registry/date-picker.registry.json docs.sidebarLabel "Date Picker" should use sentence case: "Date picker". Proper nouns go in SIDEBAR_LABEL_PROPER_NOUNS in scripts/lib/component-registries.js.',
    ])
  })

  it('fails the check for a family registry missing from familyOrder', async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), 'ghostvue-registries-'))
    try {
      const registryDir = join(tempRoot, 'packages/vue/registry')
      await mkdir(registryDir, { recursive: true })
      await writeFile(
        join(registryDir, 'primitives.registry.json'),
        JSON.stringify({
          schemaVersion: '1.0.0',
          slug: 'primitives',
          familyOrder: ['badge'],
        }),
      )
      const family = (slug: string, title: string) => ({
        schemaVersion: '1.0.0',
        slug,
        docs: {
          title,
          specStatus: 'approved',
          link: `/components/${slug}`,
          specLink: `/specs/${slug}`,
          category: 'feedback',
          sidebarLabel: title.replace('Ghost', ''),
        },
        vueBarrel: [`export { default as ${title} } from './${title}.vue'`],
        examples: [
          {
            id: `${slug}/basic`,
            title: 'Basic',
            description: 'Basic usage.',
            layer: 'headless',
          },
        ],
      })
      await writeFile(
        join(registryDir, 'badge.registry.json'),
        JSON.stringify(family('badge', 'GhostBadge')),
      )
      // Hand-written family registry: `pnpm new:component` would have added
      // the slug to familyOrder, so only this path can leave it out.
      await writeFile(
        join(registryDir, 'tag.registry.json'),
        JSON.stringify(family('tag', 'GhostTag')),
      )

      await syncRepositoryRegistries({ repositoryRoot: tempRoot, write: true })
      const catalog = await readFile(
        join(tempRoot, 'examples/.registries/examples-catalog.generated.ts'),
        'utf8',
      )
      expect(catalog).toContain('badge/basic')
      expect(catalog).not.toContain('tag/basic')

      const check = await syncRepositoryRegistries({
        repositoryRoot: tempRoot,
        write: false,
      })
      expect(check.violations).toEqual([
        'packages/vue/registry/tag.registry.json slug "tag" is missing from familyOrder in packages/vue/registry/primitives.registry.json, so its examples are left out of the examples catalog. Add it to familyOrder.',
      ])
    } finally {
      await rm(tempRoot, { recursive: true, force: true })
    }
  })

  // Several package builds run `registries:write` at once while others compile
  // the same files.
  it('never leaves a generated file incomplete for a build that is reading it', async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), 'ghostvue-registries-'))
    try {
      const registryDir = join(tempRoot, 'packages/vue/registry')
      await mkdir(registryDir, { recursive: true })
      const writePrimitives = (vueBarrel: string[]) =>
        writeFile(
          join(registryDir, 'primitives.registry.json'),
          JSON.stringify({
            schemaVersion: '1.0.0',
            slug: 'primitives',
            familyOrder: [],
            vueBarrel,
          }),
        )
      const sync = async () =>
        (await syncRepositoryRegistries({
          repositoryRoot: tempRoot,
          write: true,
        })) as { written: string[] }
      const barrel = 'packages/vue/src/.registries/public-api.generated.ts'
      const barrelPath = join(tempRoot, barrel)

      await writePrimitives(["export { one } from './one'"])
      const first = await sync()
      expect(first.written).toContain(barrel)

      // Nothing changed: no file is opened for writing at all.
      const longAgo = new Date('2020-01-01T00:00:00Z')
      for (const path of first.written) {
        await utimes(join(tempRoot, path), longAgo, longAgo)
      }
      expect((await sync()).written).toEqual([])
      for (const path of first.written) {
        expect((await stat(join(tempRoot, path))).mtime, path).toEqual(longAgo)
      }

      // Changed: a reader that already opened the file still gets all of the
      // old content, because the new content arrives as a separate file.
      const before = await readFile(barrelPath, 'utf8')
      const reader = await open(barrelPath)
      try {
        await writePrimitives(["export { two } from './two'"])
        expect((await sync()).written).toContain(barrel)
        expect(await reader.readFile('utf8')).toBe(before)
      } finally {
        await reader.close()
      }
      expect(await readFile(barrelPath, 'utf8')).toContain('{ two }')
      const files = await readdir(tempRoot, { recursive: true })
      expect(files.filter((file) => file.endsWith('.tmp'))).toEqual([])
    } finally {
      await rm(tempRoot, { recursive: true, force: true })
    }
  })

  it('derives auto-import names from barrel value exports only', () => {
    const names = buildAutoImportNames(
      {
        schemaVersion: '1.0.0',
        slug: 'primitives',
        familyOrder: ['badge'],
        vueBarrel: [
          "export { useGhostId, useFocusScope } from './use-ghost-id'",
          // A future non-component Ghost* value (an app plugin) must not
          // become an auto-imported component.
          "export { GhostVue } from './plugin'",
        ],
        themesBarrel: ["export { tokens } from './generated/tokens'"],
      },
      [
        {
          schemaVersion: '1.0.0',
          slug: 'badge',
          vueBarrel: [
            "export { default as GhostBadge } from './GhostBadge.vue'",
            "export {\n  useGhostBadge,\n  type GhostBadgeRootProps,\n} from './use-ghost-badge'",
            "export type { GhostBadgeProps } from './ghost-badge'",
          ],
          themesBarrel: [
            "export { GhostBadge, type GhostBadgeTone } from './ghost-badge'",
          ],
        },
      ],
    )
    expect(names).toEqual({
      headlessComponents: ['GhostBadge'],
      headlessComposables: ['useGhostBadge', 'useGhostId'],
      themedComponents: ['GhostBadge'],
    })
  })

  it('keeps headless components re-typed through a component module', () => {
    const names = buildAutoImportNames(
      {
        schemaVersion: '1.0.0',
        slug: 'primitives',
        familyOrder: ['select'],
        vueBarrel: [],
        themesBarrel: [],
      },
      [
        {
          schemaVersion: '1.0.0',
          slug: 'select',
          vueBarrel: [
            // GhostSelect and GhostSlider re-type their SFC this way to
            // tighten explicit type arguments; they must stay auto-imported.
            "export { GhostSelect } from './ghost-select-component'",
            "export { default as GhostSelectOption } from './GhostSelectOption.vue'",
            // The module name must match the export, so a renamed or
            // unrelated value from such a module stays out.
            "export { GhostSelect as GhostPicker } from './ghost-select-component'",
            "export { GhostSelectPlugin } from './ghost-select-component'",
          ],
          themesBarrel: [],
        },
      ],
    )
    expect(names.headlessComponents).toEqual([
      'GhostSelect',
      'GhostSelectOption',
    ])
  })

  it('tracks vue public API hash for merge proofs', async () => {
    const vueApi = await readFile(
      join(
        repositoryRoot,
        'packages/vue/src/.registries/public-api.generated.ts',
      ),
      'utf8',
    )
    expect(hashContent(vueApi).length).toBe(64)
  })

  it('regenerates package barrels when adding exports to an existing family', async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), 'ghostvue-registries-'))
    try {
      const registryDir = join(tempRoot, 'packages/vue/registry')
      await mkdir(registryDir, { recursive: true })

      const initialVueExport =
        "export { default as GhostBadge } from './GhostBadge.vue'"
      const addedVueExport =
        "export type { GhostBadgeExtraProps } from './ghost-badge'"
      const initialThemesExport =
        "export { GhostBadge, type GhostBadgeExposed } from './ghost-badge'"
      const addedThemesExport =
        "export { GhostBadgeAddon, type GhostBadgeAddonProps } from './ghost-badge-addon'"

      await writeFile(
        join(registryDir, 'primitives.registry.json'),
        JSON.stringify(
          {
            schemaVersion: '1.0.0',
            slug: 'primitives',
            familyOrder: ['badge'],
            vueBarrel: ["export { useGhostId } from './use-ghost-id'"],
            themesBarrel: [
              "export { startThemeTransition } from './start-theme-transition'",
            ],
            vueBarrelOrdered: [
              "export { useGhostId } from './use-ghost-id'",
              initialVueExport,
            ],
            themesBarrelOrdered: [
              "export { startThemeTransition } from './start-theme-transition'",
              initialThemesExport,
            ],
            vueBarrelSource: `/**\n * Public Vue package entry point.\n */\nexport { useGhostId } from './use-ghost-id'\n${initialVueExport}\n`,
            themesBarrelSource: `/** Themed wrappers and default CSS. */\nimport './default.css'\n\nexport { startThemeTransition } from './start-theme-transition'\n${initialThemesExport}\n`,
          },
          null,
          2,
        ),
      )

      const badgeRegistryPath = join(registryDir, 'badge.registry.json')
      const badgeBase = {
        schemaVersion: '1.0.0',
        slug: 'badge',
        docs: {
          title: 'GhostBadge',
          specStatus: 'approved',
          link: '/components/badge',
          specLink: '/specs/badge',
          category: 'feedback',
          sidebarLabel: 'Badge',
        },
        vueBarrel: [initialVueExport],
        themesBarrel: [initialThemesExport],
        examples: [],
      }
      await writeFile(badgeRegistryPath, JSON.stringify(badgeBase, null, 2))

      await syncRepositoryRegistries({ repositoryRoot: tempRoot, write: true })

      await writeFile(
        badgeRegistryPath,
        JSON.stringify(
          {
            ...badgeBase,
            vueBarrel: [initialVueExport, addedVueExport],
            themesBarrel: [initialThemesExport, addedThemesExport],
          },
          null,
          2,
        ),
      )

      const staleCheck = await syncRepositoryRegistries({
        repositoryRoot: tempRoot,
        write: false,
      })
      expect(staleCheck.violations).toEqual(
        expect.arrayContaining([
          expect.stringContaining(
            'packages/vue/src/.registries/public-api.generated.ts is stale',
          ),
          expect.stringContaining(
            'packages/vue/src/.publish-index.generated.ts is stale',
          ),
          expect.stringContaining(
            'packages/themes/src/.registries/public-api.generated.ts is stale',
          ),
          expect.stringContaining(
            'packages/themes/src/.publish-index.generated.ts is stale',
          ),
        ]),
      )

      await syncRepositoryRegistries({ repositoryRoot: tempRoot, write: true })

      const cleanCheck = await syncRepositoryRegistries({
        repositoryRoot: tempRoot,
        write: false,
      })
      expect(cleanCheck.violations).toEqual([])

      const vuePublicApi = await readFile(
        join(tempRoot, 'packages/vue/src/.registries/public-api.generated.ts'),
        'utf8',
      )
      const vuePublishIndex = await readFile(
        join(tempRoot, 'packages/vue/src/.publish-index.generated.ts'),
        'utf8',
      )
      const themesPublicApi = await readFile(
        join(
          tempRoot,
          'packages/themes/src/.registries/public-api.generated.ts',
        ),
        'utf8',
      )
      const themesPublishIndex = await readFile(
        join(tempRoot, 'packages/themes/src/.publish-index.generated.ts'),
        'utf8',
      )

      expect(vuePublicApi).toContain("from '../ghost-badge'")
      expect(vuePublicApi).toContain('GhostBadgeExtraProps')
      expect(vuePublishIndex).toContain(addedVueExport)

      expect(themesPublicApi).toContain("from '../ghost-badge-addon'")
      expect(themesPublicApi).toContain('GhostBadgeAddonProps')
      expect(themesPublicApi).not.toContain("import '../default.css'")
      expect(themesPublishIndex).toContain("import './default.css'")
      expect(themesPublishIndex).toContain(addedThemesExport)
    } finally {
      await rm(tempRoot, { recursive: true, force: true })
    }
  })

  it('flags exported components marked planned, in progress, or in review in the roadmap table', () => {
    const tablesMarkdown = [
      '| Order | Component | Issue | Primitive dependencies | Status |',
      '| --- | --- | --- | --- | --- |',
      '| 1 | `GhostBadge` | GHO-75 | None | merged (GHO-75) |',
      '| 2 | `GhostInput` | GHO-70 | None | planned |',
      '| 3 | `GhostSelect` | GHO-83 | None | in review (GHO-83) |',
      '| 4 | `GhostDialog` / `GhostModal` | GHO-28 | None | in progress |',
      '| 5 | `GhostToast` | GHO-33 | None | planned |',
    ].join('\n')

    const violations = findRoadmapStatusDrift({
      tablesMarkdown,
      vueExportNames: new Set([
        'GhostBadge',
        'GhostInput',
        'GhostSelect',
        'GhostDialog',
      ]),
    })

    expect(violations).toHaveLength(3)
    expect(violations[0]).toContain('GhostInput')
    expect(violations[1]).toContain('GhostSelect')
    expect(violations[2]).toContain('GhostDialog')
  })

  it('lists roadmap value exports one per line inside each paragraph', () => {
    const markdown = buildRoadmapExportsMarkdown({
      vueExportNames: [
        'useGhostId',
        'GhostBadge',
        'CalendarDate',
        'GhostBadge',
      ],
      themesExportNames: ['tokens', 'GhostBadge'],
    })
    const [vueParagraph, themesParagraph, ...rest] = markdown.split('\n\n')
    expect(rest).toEqual([])

    // Soft line breaks keep one rendered paragraph per package while giving
    // each export its own source line, so parallel additions merge cleanly.
    expect(vueParagraph?.split('\n').slice(0, 4)).toEqual([
      '`master` (`packages/vue/src/index.ts`, `@ghostvue/vue`) value exports:',
      '`CalendarDate`,',
      '`GhostBadge`,',
      '`useGhostId`.',
    ])
    expect(vueParagraph?.split('\n')[4]).toMatch(
      /^The same entry point also exports TypeScript-only types/,
    )
    expect(themesParagraph?.split('\n').slice(0, 3)).toEqual([
      '`@ghostvue/themes` (`packages/themes/src/index.ts`) value exports:',
      '`GhostBadge`,',
      '`tokens`.',
    ])
    expect(themesParagraph?.split('\n')[3]).toMatch(
      /^It reuses the themed component names/,
    )
  })

  it('syncs roadmap exports prose and fails check when roadmap statuses drift', async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), 'ghostvue-roadmap-'))
    try {
      const registryDir = join(tempRoot, 'packages/vue/registry')
      await mkdir(registryDir, { recursive: true })
      await mkdir(join(tempRoot, 'docs'), { recursive: true })

      const primitivesPath = join(registryDir, 'primitives.registry.json')
      const staleTable = [
        '| Order | Component | Issue | Primitive dependencies | Status |',
        '| --- | --- | --- | --- | --- |',
        '| 1 | `GhostBadge` | GHO-75 | None | in progress |',
      ].join('\n')

      await writeFile(
        primitivesPath,
        JSON.stringify(
          {
            schemaVersion: '1.0.0',
            slug: 'primitives',
            familyOrder: ['badge'],
            vueBarrel: ["export { useGhostId } from './use-ghost-id'"],
            themesBarrel: ["export { tokens } from './generated/tokens'"],
            roadmapTablesMarkdown: staleTable,
          },
          null,
          2,
        ),
      )

      await writeFile(
        join(registryDir, 'badge.registry.json'),
        JSON.stringify(
          {
            schemaVersion: '1.0.0',
            slug: 'badge',
            vueBarrel: [
              "export { default as GhostBadge } from './GhostBadge.vue'",
            ],
            themesBarrel: ["export { GhostBadge } from './ghost-badge'"],
            examples: [],
          },
          null,
          2,
        ),
      )

      await writeFile(
        join(tempRoot, 'docs/roadmap.md'),
        [
          '# Component roadmap',
          '',
          '<!-- @generated registries:roadmap-exports begin -->',
          'stale exports',
          '<!-- @generated registries:roadmap-exports end -->',
          '',
          '<!-- @generated registries:roadmap-tables begin -->',
          staleTable,
          '<!-- @generated registries:roadmap-tables end -->',
          '',
        ].join('\n'),
      )

      const driftCheck = await syncRepositoryRegistries({
        repositoryRoot: tempRoot,
        write: false,
      })
      expect(driftCheck.violations).toEqual(
        expect.arrayContaining([
          expect.stringContaining('GhostBadge is exported from @ghostvue/vue'),
          expect.stringContaining(
            'docs/roadmap.md generated regions are stale',
          ),
        ]),
      )

      const mergedTable = staleTable.replace('in progress', 'merged (GHO-75)')
      await writeFile(
        primitivesPath,
        JSON.stringify(
          {
            schemaVersion: '1.0.0',
            slug: 'primitives',
            familyOrder: ['badge'],
            vueBarrel: ["export { useGhostId } from './use-ghost-id'"],
            themesBarrel: ["export { tokens } from './generated/tokens'"],
            roadmapTablesMarkdown: mergedTable,
          },
          null,
          2,
        ),
      )

      await syncRepositoryRegistries({ repositoryRoot: tempRoot, write: true })

      const cleanCheck = await syncRepositoryRegistries({
        repositoryRoot: tempRoot,
        write: false,
      })
      expect(cleanCheck.violations).toEqual([])

      const roadmapText = await readFile(
        join(tempRoot, 'docs/roadmap.md'),
        'utf8',
      )
      const expectedExports = buildRoadmapExportsMarkdown({
        vueExportNames: ['GhostBadge', 'useGhostId'],
        themesExportNames: ['GhostBadge', 'tokens'],
      })
      expect(roadmapText).toContain(expectedExports)
      expect(roadmapText).toContain('merged (GHO-75)')
    } finally {
      await rm(tempRoot, { recursive: true, force: true })
    }
  })
})
