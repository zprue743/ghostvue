/** @vitest-environment node */

import { execFile } from 'node:child_process'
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
import { promisify } from 'node:util'

import { describe, expect, it } from 'vitest'

import { buildPackageCollection } from '../../scripts/lib/component-manifest-collections.js'
import {
  componentIdentity,
  draftSpecification,
  scaffoldComponent,
  type ScaffoldResult,
} from '../../scripts/lib/new-component.js'
import { DOCS_BUILD_HEAP_MB } from '../../scripts/lib/docs-build-heap.js'
import { resolvePackageManagerInvocation } from '../../scripts/lib/package-manager.js'

const repositoryRoot = process.cwd()
const execFileAsync = promisify(execFile)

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
        // Local Git worktrees kept inside a checkout: each is a whole extra
        // repository the nested lint, format check and tests would scan.
        '.worktrees',
      ].includes(basename(source)) && !source.endsWith('.tsbuildinfo'),
  })
  // Avoid recursively invoking this harness inside the fixture's verify. The
  // file stays, because the CI partitions name it.
  await writeFile(
    join(root, 'tests/integration/new-component.test.ts'),
    "import { it } from 'vitest'\n\nit.todo('runs outside of the workspace it scaffolds')\n",
  )
  // The copy leaves `.git` out, but some nested tests read `git status` at
  // the repository root to prove a script wrote nothing. A fresh repository
  // gives them one without touching the real checkout's history.
  await execFileAsync('git', ['init', '--quiet'], { cwd: root })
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
    'packages/cli',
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

/**
 * Heap limit, in MiB, for Node processes the harness starts in the copied
 * workspace.
 *
 * The nested `pnpm lint` runs typed ESLint rules over the whole workspace in
 * one `eslint .` run, which needs between 2 and 3 GiB of heap. The copy is no
 * larger than the repository: it lints the same files, because its
 * `node_modules` entries are links ESLint ignores and build output is not
 * copied. Node's default heap limit on a 7 GB machine is about 2 GiB, and with
 * 2 CPUs `--concurrency auto` lints on the main thread, so the nested lint ran
 * out of memory there. CI runners have enough memory for a larger default.
 * Only the nested environment is raised; the root `lint` script is unchanged.
 *
 * The docs build in the copy takes this limit as the caller's choice, so it
 * must not be below what `scripts/lib/docs-build-heap.js` asks for.
 */
const nestedHeapMib = DOCS_BUILD_HEAP_MB
const heapFlag = /--max[-_]old[-_]space[-_]size=(\d+)/gu

function nestedNodeOptions(inherited = '') {
  const limits = [...inherited.matchAll(heapFlag)].map((match) =>
    Number(match[1]),
  )
  // Keep a larger limit someone set on purpose; replace a smaller one.
  if (limits.some((limit) => limit >= nestedHeapMib)) return inherited
  return [
    inherited.replace(heapFlag, '').trim(),
    `--max-old-space-size=${String(nestedHeapMib)}`,
  ]
    .filter(Boolean)
    .join(' ')
}

// Full verify in the copied workspace takes 17 to 35 minutes on CI, depending
// on the runner, alone in the verify-scaffold job. Leave time for fixture setup and
// cleanup within the test's deadline, which the job's 45-minute timeout
// exceeds so a slow stage is reported by name.
const nestedRunTimeoutMs = 2_460_000

/**
 * Run `pnpm` in the copied workspace. The call is asynchronous so Vitest can
 * print the stage log while the nested gate is still running.
 */
async function run(
  root: string,
  args: string[],
  extraEnv?: Record<string, string>,
  timeout = nestedRunTimeoutMs,
) {
  // Vitest sets NODE_ENV=test. Inherited by the nested `pnpm verify`, it makes
  // @vitejs/plugin-vue compile SFCs in development mode, so `pnpm size` would
  // measure a non-production package build. Run the gate as a shell would.
  const env = {
    ...process.env,
    NODE_OPTIONS: nestedNodeOptions(process.env['NODE_OPTIONS']),
    ...extraEnv,
  }
  delete env.NODE_ENV
  try {
    const invocation = resolvePackageManagerInvocation('pnpm', args)
    const pending = execFileAsync(invocation.file, invocation.args, {
      cwd: root,
      env,
      timeout,
      // A failing stage's full output goes into the error message.
      maxBuffer: 64 * 1024 * 1024,
    })
    // No input, as with a synchronous call: nothing may wait on stdin.
    pending.child.stdin?.end()
    await pending
  } catch (error) {
    if (error instanceof Error && 'stdout' in error && 'stderr' in error) {
      const timedOut = 'killed' in error && error.killed === true
      throw new Error(
        `pnpm ${args.join(' ')} ${timedOut ? `timed out after ${String(Math.round(timeout / 1000))} s` : 'failed'}:\n${String(error.stdout)}\n${String(error.stderr)}`,
        { cause: error },
      )
    }
    throw error
  }
}

/**
 * Split a root script into the `pnpm` commands it runs, in order, so the
 * harness can time each stage of `pnpm verify` and name the one that fails or
 * runs out of time. A `node` step runs as `pnpm exec node`.
 *
 * Only a script of two or more `pnpm` or `node` steps joined by `&&`, with no
 * `pre`/`post` hooks, is split; anything else (for example `lint`, which runs `eslint` and
 * then `pnpm format:check`, or `typecheck`, a single `pnpm -r` step) stays one
 * stage. Running the stages
 * one after another, stopping at the first failure, is then what `pnpm verify`
 * itself runs, and the stage list follows `package.json` as it changes.
 *
 * A `pnpm run "/^prefix:/"` step, which runs every script with that prefix at
 * the same time, becomes those scripts one after another. A script that only
 * names another one, such as `pnpm typecheck`, becomes that script's stage.
 */
function scriptStages(
  scripts: Record<string, string>,
  name: string,
): string[][] {
  const source = scripts[name]
  if (source === undefined) throw new Error(`Missing root script ${name}`)
  const body = source.replaceAll(
    /pnpm run "\/\^([\w-]+:)\/"/gu,
    (_step, prefix: string) =>
      Object.keys(scripts)
        .filter((script) => script.startsWith(prefix))
        .map((script) => `pnpm ${script}`)
        .join(' && '),
  )
  const alias = /^pnpm ([\w:-]+)$/u.exec(body)?.[1]
  if (
    alias !== undefined &&
    alias in scripts &&
    !(`pre${name}` in scripts) &&
    !(`post${name}` in scripts)
  ) {
    return scriptStages(scripts, alias)
  }
  const steps = body.split(' && ').map((step) => step.trim().split(/\s+/u))
  const splittable =
    steps.length > 1 &&
    !(`pre${name}` in scripts) &&
    !(`post${name}` in scripts) &&
    steps.every(
      ([command, ...rest]) =>
        (command === 'pnpm' || command === 'node') &&
        rest.length > 0 &&
        rest.every((token) => /^[\w:@./=-]+$/u.test(token)),
    )
  if (!splittable) return [[name]]
  return steps.flatMap(([command, ...args]) => {
    if (command === 'node') return [['exec', 'node', ...args]]
    const [script, ...rest] = args
    return script !== undefined && rest.length === 0 && script in scripts
      ? scriptStages(scripts, script)
      : [args]
  })
}

/**
 * Run the full nested `pnpm verify` stage by stage, logging each stage's
 * duration. All stages share one deadline, so a slow stage is reported by
 * name instead of as a timeout of the whole run.
 *
 * The unit tests run without `--coverage`. Its thresholds are deferred here
 * and its report is deleted with the copy, but collecting it takes about a
 * quarter of the test time. The CI jobs `verify-unit`, `verify-integration`
 * and `verify` measure coverage.
 *
 * Before the size check it runs the scaffold's own next step,
 * `pnpm size:write --for <family>`. New components add to the shared totals,
 * which may have less room left than two scaffolds need.
 */
async function runFullVerify(root: string) {
  const { scripts } = JSON.parse(
    await readFile(join(root, 'package.json'), 'utf8'),
  ) as { scripts: Record<string, string> }
  const stages = scriptStages(scripts, 'verify')
    .map((stage) => stage.filter((argument) => argument !== '--coverage'))
    .flatMap((stage) =>
      stage.join(' ') === 'size'
        ? [['size:write', '--for', 'scaffold-probe'], stage]
        : [stage],
    )
  expect(stages.map((stage) => stage.join(' '))).toEqual(
    expect.arrayContaining([
      'lint',
      'typecheck',
      'exec node scripts/run-vitest-ci.mjs build-exclude',
      'contrast',
      'size:write --for scaffold-probe',
      'size',
      'docs:build',
    ]),
  )
  const deadline = Date.now() + nestedRunTimeoutMs
  const durations: string[] = []
  const report = () =>
    `Nested pnpm verify stages:\n${durations.map((line) => `  ${line}`).join('\n')}`
  for (const stage of stages) {
    const started = Date.now()
    try {
      await run(root, stage, undefined, Math.max(deadline - started, 1))
    } catch (error) {
      durations.push(
        `pnpm ${stage.join(' ')}: failed after ${String(Math.round((Date.now() - started) / 1000))} s`,
      )
      console.log(report())
      throw error
    }
    durations.push(
      `pnpm ${stage.join(' ')}: ${String(Math.round((Date.now() - started) / 1000))} s`,
    )
    // Logged as each stage ends, so a test timeout still shows the stages
    // that finished.
    console.log(`[scaffold verify] ${durations.at(-1) ?? ''}`)
  }
  console.log(report())
}

/**
 * Run the repository gate on a copy holding one or more scaffolds: the full
 * nested `pnpm verify` when `full` is set, otherwise the checks for every file
 * the scaffolds touched.
 */
async function verifyScaffolds(
  root: string,
  results: ScaffoldResult[],
  { full }: { full: boolean },
) {
  await run(root, ['registries'])
  if (full) {
    await runFullVerify(root)
  } else {
    // Normal runs validate every file and contract the scaffolds touch
    // without re-running the entire repository's test/docs suites. Set
    // RUN_FULL_SCAFFOLD_VERIFY=1 (used on scaffolding changes and weekly
    // CI) to run the full nested `pnpm verify` in the copied workspace.
    const touchedFiles = results.flatMap((result) => [
      ...result.created,
      ...result.updated,
    ])
    const lintFiles = touchedFiles.filter((file) =>
      /\.(?:ts|tsx|mts|js|mjs|cjs|vue)$/u.test(file),
    )
    const prettierFiles = touchedFiles.filter(
      (file) => !file.endsWith('.manifest.json'),
    )
    const scaffoldTestFiles = results.flatMap((result) =>
      result.created.filter((file) => file.endsWith('.test.ts')),
    )
    for (const result of results) {
      expect(
        result.created.filter((file) => file.endsWith('.test.ts')).length,
      ).toBeGreaterThanOrEqual(1)
    }
    expect(lintFiles.length).toBeGreaterThan(0)
    expect(prettierFiles.length).toBeGreaterThan(0)

    const targetedEnv = { GHOSTVUE_REGISTRIES_READY: '1' }
    await run(
      root,
      ['exec', 'eslint', '--max-warnings=0', ...new Set(lintFiles)],
      targetedEnv,
    )
    await run(
      root,
      [
        'exec',
        'prettier',
        '--check',
        '--ignore-path',
        '.prettierignore',
        ...new Set(prettierFiles),
      ],
      targetedEnv,
    )
    await run(root, ['boundaries'], targetedEnv)
    await run(root, ['manifests'], targetedEnv)
    await run(root, ['docs:api'], targetedEnv)
    await run(root, ['specs:check'], targetedEnv)
    await run(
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
    await run(
      root,
      ['exec', 'vitest', 'run', ...scaffoldTestFiles],
      targetedEnv,
    )
    await run(root, ['build'], targetedEnv)
    await run(root, ['published-exports'], targetedEnv)
  }
}

/**
 * Scaffold the default (themed) `GhostScaffoldProbe` into `root` and check the
 * generated files before the gate runs.
 */
async function scaffoldDefaultProbe(root: string) {
  const before = await readFile(join(root, 'packages/vue/src/index.ts'), 'utf8')
  const dryRun = await scaffoldComponent(root, 'ScaffoldProbe', {
    dryRun: true,
  })
  expect(await readFile(join(root, 'packages/vue/src/index.ts'), 'utf8')).toBe(
    before,
  )
  await expect(
    readFile(join(root, 'packages/vue/src/GhostScaffoldProbe.vue')),
  ).rejects.toThrow()
  const result = await scaffoldComponent(root, 'ScaffoldProbe')
  expect(result.created).toEqual(dryRun.created)
  expect(result.updated).toEqual(dryRun.updated)
  const paths = [...result.created, ...result.updated]
  for (const path of paths)
    expect(relative(root, join(root, path)).replaceAll('\\', '/')).toBe(path)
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
      category: 'building-blocks',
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
  expect(primitives.docsComponentNavOrder ?? []).not.toContain('scaffold-probe')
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
  const budgetsPath = 'scripts/bundle-size-budgets/scaffold-probe.json'
  expect(result.created).toContain(budgetsPath)
  expect(JSON.parse(await readFile(join(root, budgetsPath), 'utf8'))).toEqual({
    limits: {
      '@ghostvue/vue:GhostScaffoldProbe': 2000,
      '@ghostvue/themes:GhostScaffoldProbe': 2000,
      '@ghostvue/themes/recipes/scaffold-probe.css': 300,
    },
  })
  return { result, examplePath, example }
}

/**
 * Scaffold `GhostHeadlessProbe` with `--headless-only` around an approved spec
 * and check the generated files before the gate runs. It uses its own name so
 * it can sit next to the default scaffold in the same workspace.
 */
async function scaffoldHeadlessOnlyProbe(root: string) {
  const specPath = 'docs/components/headless-probe-spec.md'
  // A spec approved before implementation that rules out a themed wrapper.
  // The scaffold must leave it byte-for-byte as is, and the manifest must
  // carry the approval `pnpm manifests` derives from it.
  const evidence = 'zprue743 approved the specification in a test fixture.'
  const spec = `${draftSpecification('HeadlessProbe', {
    headlessOnly: true,
  }).replace(
    'specStatus: draft',
    `specStatus: approved\napproval:\n  evidence: '${evidence}'`,
  )}\nA themed wrapper is a non-goal.\n`
  expect(spec).toContain('specStatus: approved')
  await mkdir(join(root, 'docs/components'), { recursive: true })
  await writeFile(join(root, specPath), spec)
  // Snapshots taken here, after any other scaffold in the workspace, so the
  // checks below see only this scaffold's changes.
  const primitivesPath = join(
    root,
    'packages/vue/registry/primitives.registry.json',
  )
  const primitivesBefore = JSON.parse(
    await readFile(primitivesPath, 'utf8'),
  ) as Record<string, unknown>
  const defaultThemeBefore = await readFile(
    join(root, 'docs/themes/default.md'),
    'utf8',
  )

  const dryRun = await scaffoldComponent(root, 'HeadlessProbe', {
    dryRun: true,
    headlessOnly: true,
  })
  const result = await scaffoldComponent(root, 'HeadlessProbe', {
    headlessOnly: true,
  })
  expect(result.created).toEqual(dryRun.created)
  expect(result.updated).toEqual(dryRun.updated)
  expect(result.kept).toEqual([specPath])
  expect(await readFile(join(root, specPath), 'utf8')).toBe(spec)
  expect(result.updated).not.toContain('docs/themes/default.md')
  expect(await readFile(join(root, 'docs/themes/default.md'), 'utf8')).toBe(
    defaultThemeBefore,
  )

  for (const path of [
    'packages/themes/src/ghost-headless-probe.ts',
    'packages/themes/src/ghost-headless-probe.css',
    'packages/themes/manifests/ghost-headless-probe.manifest.json',
    'tests/integration/ghost-headless-probe-themed.test.ts',
    'packages/vue/src/use-ghost-headless-probe.ts',
  ])
    expect(existsSync(join(root, path)), path).toBe(false)

  expect(
    await readFile(join(root, 'examples/headless-probe/basic.vue'), 'utf8'),
  ).toContain("import { GhostHeadlessProbe } from '@ghostvue/vue'")
  const vueManifest: unknown = JSON.parse(
    await readFile(
      join(root, 'packages/vue/manifests/ghost-headless-probe.manifest.json'),
      'utf8',
    ),
  )
  expect(vueManifest).toHaveProperty('examples', ['headless-probe/basic'])
  expect(vueManifest).toHaveProperty('spec', {
    path: specPath,
    status: 'approved',
    evidence,
  })
  const familyRegistry = JSON.parse(
    await readFile(
      join(root, 'packages/vue/registry/headless-probe.registry.json'),
      'utf8',
    ),
  ) as Record<string, unknown>
  expect(familyRegistry).not.toHaveProperty('themesBarrel')
  expect(familyRegistry).toMatchObject({
    examples: [{ id: 'headless-probe/basic', layer: 'headless' }],
  })
  expect(JSON.stringify(familyRegistry['vueBarrel'])).not.toContain('use')

  const primitives = JSON.parse(
    await readFile(primitivesPath, 'utf8'),
  ) as Record<string, unknown>
  expect(primitives).toEqual({
    ...primitivesBefore,
    familyOrder: [
      ...(primitivesBefore['familyOrder'] as string[]),
      'headless-probe',
    ],
  })

  expect(
    JSON.parse(
      await readFile(
        join(root, 'scripts/bundle-size-budgets/headless-probe.json'),
        'utf8',
      ),
    ),
  ).toEqual({ limits: { '@ghostvue/vue:GhostHeadlessProbe': 2000 } })
  return result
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

      // Size limits are part of the plan, so a leftover file stops the run
      // before anything is written.
      const budgetsPath = join(root, 'scripts/bundle-size-budgets')
      await mkdir(budgetsPath, { recursive: true })
      await writeFile(join(budgetsPath, 'scaffold-probe.json'), '{}\n')
      await expect(scaffoldComponent(root, 'ScaffoldProbe')).rejects.toThrow(
        'Refusing to overwrite scripts/bundle-size-budgets/scaffold-probe.json',
      )
      expect(await readdir(join(root, 'packages/vue'))).toEqual(['registry'])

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

  it('scaffolds default and headless-only components into one workspace that passes the gate', async () => {
    // Both modes share one copied workspace and one gate run. A full nested
    // `pnpm verify` takes most of the 41-minute nested deadline on CI, so a
    // second copy with its own full verify would not fit the verify-scaffold
    // job's 45 minutes.
    const root = await copyRepository()
    try {
      const themed = await scaffoldDefaultProbe(root)
      const headless = await scaffoldHeadlessOnlyProbe(root)
      await verifyScaffolds(root, [themed.result, headless], {
        full: process.env['RUN_FULL_SCAFFOLD_VERIFY'] === '1',
      })
      // The build lists public composables and refuses undocumented members.
      expect(
        (
          await buildPackageCollection(root, {
            directory: 'vue',
            name: '@ghostvue/vue',
          })
        ).violations,
      ).toEqual([])
      await expect(
        scaffoldComponent(root, 'GhostScaffoldProbe'),
      ).rejects.toThrow('Refusing to overwrite')
      expect(await readFile(themed.examplePath, 'utf8')).toBe(themed.example)
      await expect(
        scaffoldComponent(root, 'HeadlessProbe', { headlessOnly: true }),
      ).rejects.toThrow('Refusing to overwrite')
      await expect(scaffoldComponent(root, 'Button')).rejects.toThrow(
        'Refusing to overwrite',
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }, 2_520_000)
})
