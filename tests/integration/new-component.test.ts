/** @vitest-environment node */

import { existsSync } from 'node:fs'
import {
  cp,
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  componentIdentity,
  draftSpecification,
  scaffoldComponent,
  type ScaffoldResult,
} from '../../scripts/lib/new-component.js'
import { execPackageManagerSync } from '../../scripts/lib/package-manager.js'

const repositoryRoot = process.cwd()

async function copyRepository() {
  const root = await mkdtemp(join(tmpdir(), 'ghost-scaffold-'))
  await cp(repositoryRoot, root, {
    recursive: true,
    filter: (source) =>
      ![
        'node_modules',
        '.git',
        'dist',
        'coverage',
        'reports',
        'test-results',
        'playwright-report',
        // Nuxt fixture build output (pnpm test:nuxt).
        '.nuxt',
        '.output',
      ].includes(basename(source)) &&
      !source.endsWith('.tsbuildinfo') &&
      // Avoid recursively invoking this harness inside the fixture's verify.
      source !==
        join(repositoryRoot, 'tests/integration/new-component.test.ts'),
  })
  // Reuse installed tooling without fetching dependencies or touching the repo.
  for (const directory of [
    '',
    'packages/vue',
    'packages/themes',
    'packages/core',
    'packages/shared',
    'packages/nuxt',
    'packages/eslint-plugin',
    'packages/mcp',
    'apps/docs',
    'apps/nuxt-fixture',
    'apps/playground',
  ]) {
    if (!existsSync(join(repositoryRoot, directory, 'node_modules'))) continue
    const modules = join(root, directory, 'node_modules')
    await mkdir(modules, { recursive: true })
    for (const entry of await readdir(
      join(repositoryRoot, directory, 'node_modules'),
    )) {
      // Task state belongs to the temporary workspace, never the real install.
      if (
        entry.includes('workspace-state') ||
        entry.startsWith('.pnpm-task-') ||
        entry === '.cache'
      )
        continue
      if (entry === '@ghostvue') {
        await mkdir(join(modules, entry))
        for (const dependency of await readdir(
          join(repositoryRoot, directory, 'node_modules', entry),
        )) {
          const target = await realpath(
            join(repositoryRoot, directory, 'node_modules', entry, dependency),
          )
          await symlink(
            join(root, relative(repositoryRoot, target)),
            join(modules, entry, dependency),
            'dir',
          )
        }
      } else {
        await symlink(
          join(repositoryRoot, directory, 'node_modules', entry),
          join(modules, entry),
        )
      }
    }
  }
  return root
}

function run(root: string, args: string[], extraEnv?: Record<string, string>) {
  // Vitest sets NODE_ENV=test. Inherited by the nested `pnpm verify`, it makes
  // @vitejs/plugin-vue compile SFCs in development mode, so `pnpm size` would
  // measure a non-production package build. Run the gate as a shell would.
  const env = { ...process.env, ...extraEnv }
  delete env.NODE_ENV
  try {
    // Full verify in the copied workspace competes with the other integration
    // tests on CI and reaches the docs build after about 18 minutes there.
    // Leave time for fixture setup and cleanup within the test's deadline and
    // the 30-minute verify-integration job for full scaffold runs.
    execPackageManagerSync('pnpm', args, {
      cwd: root,
      env,
      stdio: 'pipe',
      timeout: 1_620_000,
    })
  } catch (error) {
    if (error instanceof Error && 'stdout' in error && 'stderr' in error) {
      throw new Error(
        `${args.join(' ')} failed:\n${String(error.stdout)}\n${String(error.stderr)}`,
        { cause: error },
      )
    }
    throw error
  }
}

/**
 * Run the repository gate on a scaffolded copy: the full nested `pnpm verify`
 * when `full` is set, otherwise the checks for every touched file.
 */
function verifyScaffold(
  root: string,
  result: ScaffoldResult,
  { full }: { full: boolean },
) {
  run(root, ['registries'])
  if (full) {
    run(root, ['verify'])
  } else {
    // Normal runs validate every file and contract the scaffold touches
    // without re-running the entire repository's test/docs suites. Set
    // RUN_FULL_SCAFFOLD_VERIFY=1 (used on scaffolding changes and weekly
    // CI) to run the full nested `pnpm verify` in the copied workspace.
    const touchedFiles = [...result.created, ...result.updated]
    const lintFiles = touchedFiles.filter((file) =>
      /\.(?:ts|tsx|mts|js|mjs|cjs|vue)$/u.test(file),
    )
    const prettierFiles = touchedFiles.filter(
      (file) => !file.endsWith('.manifest.json'),
    )
    const scaffoldTestFiles = result.created.filter((file) =>
      file.endsWith('.test.ts'),
    )
    expect(lintFiles.length).toBeGreaterThan(0)
    expect(prettierFiles.length).toBeGreaterThan(0)
    expect(scaffoldTestFiles.length).toBeGreaterThanOrEqual(1)

    const targetedEnv = { GHOSTVUE_REGISTRIES_READY: '1' }
    run(root, ['exec', 'eslint', '--max-warnings=0', ...lintFiles], targetedEnv)
    run(
      root,
      [
        'exec',
        'prettier',
        '--check',
        '--ignore-path',
        '.prettierignore',
        ...prettierFiles,
      ],
      targetedEnv,
    )
    run(root, ['boundaries'], targetedEnv)
    run(root, ['manifests'], targetedEnv)
    run(root, ['docs:api'], targetedEnv)
    run(root, ['specs:check'], targetedEnv)
    run(
      root,
      [
        '--filter',
        '@ghostvue/vue',
        '--filter',
        '@ghostvue/themes',
        '--filter',
        '@ghostvue/nuxt',
        '--filter',
        '@ghostvue/docs',
        '--filter',
        '@ghostvue/playground',
        'typecheck',
      ],
      targetedEnv,
    )
    run(root, ['exec', 'vitest', 'run', ...scaffoldTestFiles], targetedEnv)
    run(root, ['build'], targetedEnv)
    run(root, ['published-exports'], targetedEnv)
  }
}

describe('component scaffolding', () => {
  it('normalizes Ghost prefixes and rejects unsafe or non-PascalCase names', () => {
    expect(componentIdentity('ScaffoldProbe')).toEqual({
      name: 'GhostScaffoldProbe',
      suffix: 'ScaffoldProbe',
      slug: 'scaffold-probe',
    })
    expect(componentIdentity('GhostScaffoldProbe')).toEqual(
      componentIdentity('ScaffoldProbe'),
    )
    expect(componentIdentity('RadioGroup').slug).toBe('radio-group')
    for (const name of [
      '',
      'scaffold-probe',
      'X',
      'Ghost',
      '../ScaffoldProbe',
      'ScaffoldProbe.vue',
      'ScaffoldProbe-Group',
      'ScaffoldProbe;exit',
    ]) {
      expect(() => componentIdentity(name)).toThrow()
    }
  })

  it('refuses partial collisions without touching existing files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ghost-collision-'))
    try {
      const path = join(root, 'packages/vue/src/ghost-scaffold-probe.ts')
      await mkdir(join(root, 'packages/vue/src'), { recursive: true })
      await writeFile(path, 'consumer work')
      await expect(scaffoldComponent(root, 'ScaffoldProbe')).rejects.toThrow(
        'Refusing to overwrite',
      )
      expect(await readFile(path, 'utf8')).toBe('consumer work')
      await expect(
        readFile(join(root, 'packages/vue/src/GhostScaffoldProbe.vue')),
      ).rejects.toThrow()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('scaffolds a complete, formatted component that passes pnpm verify unmodified', async () => {
    const root = await copyRepository()
    try {
      const before = await readFile(
        join(root, 'packages/vue/src/index.ts'),
        'utf8',
      )
      const dryRun = await scaffoldComponent(root, 'ScaffoldProbe', {
        dryRun: true,
      })
      expect(
        await readFile(join(root, 'packages/vue/src/index.ts'), 'utf8'),
      ).toBe(before)
      await expect(
        readFile(join(root, 'packages/vue/src/GhostScaffoldProbe.vue')),
      ).rejects.toThrow()
      const result = await scaffoldComponent(root, 'ScaffoldProbe')
      expect(result.created).toEqual(dryRun.created)
      expect(result.updated).toEqual(dryRun.updated)
      const paths = [...result.created, ...result.updated]
      for (const path of paths)
        expect(relative(root, join(root, path)).replaceAll('\\', '/')).toBe(
          path,
        )
      const exampleId = 'scaffold-probe/basic'
      const examplePath = join(root, `examples/${exampleId}.vue`)
      const example = await readFile(examplePath, 'utf8')
      expect(example).toContain(
        "import { GhostScaffoldProbe } from '@ghostvue/themes'",
      )
      expect(
        await readFile(join(root, 'docs/components/scaffold-probe.md'), 'utf8'),
      ).toContain(`<GhostExample id="${exampleId}" />`)
      expect(
        await readFile(
          join(root, 'docs/components/scaffold-probe-spec.md'),
          'utf8',
        ),
      ).toContain('specStatus: draft')
      expect(result.created).toContain(
        'tests/integration/ghost-scaffold-probe-themed.test.ts',
      )
      for (const pkg of ['vue', 'themes']) {
        const manifest: unknown = JSON.parse(
          await readFile(
            join(
              root,
              `packages/${pkg}/manifests/ghost-scaffold-probe.manifest.json`,
            ),
            'utf8',
          ),
        )
        expect(manifest).toHaveProperty('exposed', [
          {
            name: 'element',
            kind: 'property',
            type: 'HTMLElement | null',
            description: 'Root element after mount; null before mount.',
          },
        ])
        expect(manifest).toHaveProperty(
          'examples',
          pkg === 'themes' ? [exampleId] : [],
        )
      }
      const familyRegistry: unknown = JSON.parse(
        await readFile(
          join(root, 'packages/vue/registry/scaffold-probe.registry.json'),
          'utf8',
        ),
      )
      expect(familyRegistry).toMatchObject({
        docs: {
          title: 'GhostScaffoldProbe',
          category: 'utilities',
          sidebarLabel: 'Scaffold probe',
          specLink: '/specs/scaffold-probe',
        },
        examples: [{ id: exampleId, layer: 'themed' }],
      })
      expect(result.kept).toEqual([])
      const primitives = JSON.parse(
        await readFile(
          join(root, 'packages/vue/registry/primitives.registry.json'),
          'utf8',
        ),
      ) as Partial<
        Record<
          'familyOrder' | 'themesCssImports' | 'docsComponentNavOrder',
          string[]
        >
      >
      expect(primitives.familyOrder).toContain('scaffold-probe')
      expect(primitives.themesCssImports).toContain('ghost-scaffold-probe.css')
      expect(primitives.docsComponentNavOrder ?? []).not.toContain(
        'scaffold-probe',
      )
      // The themed wrapper renders through useThemedScopeWrapper('contents'),
      // so the docs wrapper table must list it (themed-scope-wrapper.test.ts).
      expect(result.updated).toContain('docs/themes/default.md')
      expect(
        await readFile(
          join(root, 'packages/themes/src/ghost-scaffold-probe.ts'),
          'utf8',
        ),
      ).toContain("useThemedScopeWrapper('contents')")
      expect(
        (await readFile(join(root, 'docs/themes/default.md'), 'utf8'))
          .split('\n')
          .find((line) => line.startsWith('| `display: contents` span')),
      ).toContain('`GhostScaffoldProbe`')
      expect(result.updated).toContain('scripts/bundle-size-budgets.json')
      const budgets: unknown = JSON.parse(
        await readFile(join(root, 'scripts/bundle-size-budgets.json'), 'utf8'),
      )
      if (
        !budgets ||
        typeof budgets !== 'object' ||
        !('@ghostvue/themes/default.css' in budgets) ||
        typeof budgets['@ghostvue/themes/default.css'] !== 'number'
      ) {
        throw new Error('Expected a default theme stylesheet budget')
      }
      expect(budgets).toMatchObject({
        '@ghostvue/vue:GhostScaffoldProbe': 2000,
        '@ghostvue/themes:GhostScaffoldProbe':
          budgets['@ghostvue/themes/default.css'] + 2000,
        '@ghostvue/themes/recipes/scaffold-probe.css': 300,
      })
      verifyScaffold(root, result, {
        full: process.env.RUN_FULL_SCAFFOLD_VERIFY === '1',
      })
      await expect(
        scaffoldComponent(root, 'GhostScaffoldProbe'),
      ).rejects.toThrow('Refusing to overwrite')
      expect(await readFile(examplePath, 'utf8')).toBe(example)
      await expect(scaffoldComponent(root, 'Button')).rejects.toThrow(
        'Refusing to overwrite',
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }, 1_680_000)

  it('keeps an existing spec, still refuses other collisions, and plans headless-only paths', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ghost-existing-spec-'))
    try {
      await mkdir(join(root, 'packages/vue/registry'), { recursive: true })
      await writeFile(
        join(root, 'packages/vue/registry/primitives.registry.json'),
        '{}\n',
      )
      const specPath = 'docs/components/scaffold-probe-spec.md'
      await mkdir(join(root, 'docs/components'), { recursive: true })
      await writeFile(join(root, specPath), 'approved contract')

      const defaultPlan = await scaffoldComponent(root, 'ScaffoldProbe', {
        dryRun: true,
      })
      expect(defaultPlan.kept).toEqual([specPath])
      expect(defaultPlan.created).not.toContain(specPath)
      expect(defaultPlan.created).toContain(
        'packages/themes/src/ghost-scaffold-probe.ts',
      )

      const headlessPlan = await scaffoldComponent(root, 'ScaffoldProbe', {
        dryRun: true,
        headlessOnly: true,
      })
      expect(headlessPlan.kept).toEqual([specPath])
      expect(headlessPlan.created).toEqual([
        'packages/vue/src/ghost-scaffold-probe.ts',
        'packages/vue/src/GhostScaffoldProbe.vue',
        'packages/vue/manifests/ghost-scaffold-probe.manifest.json',
        'docs/components/scaffold-probe.md',
        'examples/scaffold-probe/basic.vue',
        'packages/vue/src/GhostScaffoldProbe.test.ts',
        'tests/e2e/ghost-scaffold-probe.spec.ts',
        'packages/vue/registry/scaffold-probe.registry.json',
      ])
      expect(headlessPlan.updated).toEqual([
        'packages/vue/registry/primitives.registry.json',
      ])

      // Only the spec is kept: any other existing planned path still stops
      // the run before anything is written.
      const vuePath = join(root, 'packages/vue/src/GhostScaffoldProbe.vue')
      await mkdir(join(root, 'packages/vue/src'), { recursive: true })
      await writeFile(vuePath, 'consumer work')
      await expect(
        scaffoldComponent(root, 'ScaffoldProbe', { headlessOnly: true }),
      ).rejects.toThrow(
        'Refusing to overwrite packages/vue/src/GhostScaffoldProbe.vue',
      )
      expect(await readFile(vuePath, 'utf8')).toBe('consumer work')
      expect(await readFile(join(root, specPath), 'utf8')).toBe(
        'approved contract',
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('scaffolds a headless-only component around an approved spec that passes the gate', async () => {
    const root = await copyRepository()
    try {
      const specPath = 'docs/components/scaffold-probe-spec.md'
      // A spec approved before implementation that rules out a themed
      // wrapper. The scaffold must leave it byte-for-byte as is, and the
      // manifest must carry the approval `pnpm manifests` derives from it.
      const evidence = 'zprue743 approved the specification in a test fixture.'
      const spec = `${draftSpecification('ScaffoldProbe', {
        headlessOnly: true,
      }).replace(
        'specStatus: draft',
        `specStatus: approved\napproval:\n  evidence: '${evidence}'`,
      )}\nA themed wrapper is a non-goal.\n`
      expect(spec).toContain('specStatus: approved')
      await mkdir(join(root, 'docs/components'), { recursive: true })
      await writeFile(join(root, specPath), spec)
      const budgetsBefore = JSON.parse(
        await readFile(join(root, 'scripts/bundle-size-budgets.json'), 'utf8'),
      ) as Record<string, number>
      const primitivesPath = join(
        root,
        'packages/vue/registry/primitives.registry.json',
      )
      const primitivesBefore = JSON.parse(
        await readFile(primitivesPath, 'utf8'),
      ) as Record<string, unknown>

      const dryRun = await scaffoldComponent(root, 'ScaffoldProbe', {
        dryRun: true,
        headlessOnly: true,
      })
      const result = await scaffoldComponent(root, 'ScaffoldProbe', {
        headlessOnly: true,
      })
      expect(result.created).toEqual(dryRun.created)
      expect(result.updated).toEqual(dryRun.updated)
      expect(result.kept).toEqual([specPath])
      expect(await readFile(join(root, specPath), 'utf8')).toBe(spec)
      expect(result.updated).not.toContain('docs/themes/default.md')

      for (const path of [
        'packages/themes/src/ghost-scaffold-probe.ts',
        'packages/themes/src/ghost-scaffold-probe.css',
        'packages/themes/manifests/ghost-scaffold-probe.manifest.json',
        'tests/integration/ghost-scaffold-probe-themed.test.ts',
        'packages/vue/src/use-ghost-scaffold-probe.ts',
      ])
        expect(existsSync(join(root, path)), path).toBe(false)

      expect(
        await readFile(join(root, 'examples/scaffold-probe/basic.vue'), 'utf8'),
      ).toContain("import { GhostScaffoldProbe } from '@ghostvue/vue'")
      const vueManifest: unknown = JSON.parse(
        await readFile(
          join(
            root,
            'packages/vue/manifests/ghost-scaffold-probe.manifest.json',
          ),
          'utf8',
        ),
      )
      expect(vueManifest).toHaveProperty('examples', ['scaffold-probe/basic'])
      expect(vueManifest).toHaveProperty('spec', {
        path: specPath,
        status: 'approved',
        evidence,
      })
      const familyRegistry = JSON.parse(
        await readFile(
          join(root, 'packages/vue/registry/scaffold-probe.registry.json'),
          'utf8',
        ),
      ) as Record<string, unknown>
      expect(familyRegistry).not.toHaveProperty('themesBarrel')
      expect(familyRegistry).toMatchObject({
        examples: [{ id: 'scaffold-probe/basic', layer: 'headless' }],
      })
      expect(JSON.stringify(familyRegistry.vueBarrel)).not.toContain('use')

      const primitives = JSON.parse(
        await readFile(primitivesPath, 'utf8'),
      ) as Record<string, unknown>
      expect(primitives).toEqual({
        ...primitivesBefore,
        familyOrder: [
          ...(primitivesBefore.familyOrder as string[]),
          'scaffold-probe',
        ],
      })

      const budgets = JSON.parse(
        await readFile(join(root, 'scripts/bundle-size-budgets.json'), 'utf8'),
      ) as Record<string, number>
      expect(budgets).toEqual({
        ...budgetsBefore,
        '@ghostvue/vue:GhostScaffoldProbe': 2000,
      })

      // Always the targeted gate: the default scaffold already runs the full
      // nested verify, and a second one would not fit the 30-minute
      // verify-integration job that runs this file.
      verifyScaffold(root, result, { full: false })
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }, 1_680_000)
})
