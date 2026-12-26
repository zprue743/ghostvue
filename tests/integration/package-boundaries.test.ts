/** @vitest-environment node */

import { execFile } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import type { ICruiseResult } from 'dependency-cruiser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const fixtureRoot = fileURLToPath(
  new URL('../fixtures/package-boundaries/', import.meta.url),
)
const execFileAsync = promisify(execFile)
const checker = fileURLToPath(
  new URL('../../scripts/check-package-boundaries.mjs', import.meta.url),
)

describe('source import boundaries', () => {
  let workspace: string

  beforeEach(async () => {
    workspace = await mkdtemp(resolve(tmpdir(), 'ghostvue-boundaries-'))
    await cp(resolve(fixtureRoot, 'packages'), resolve(workspace, 'packages'), {
      recursive: true,
    })
    await cp(
      resolve(fixtureRoot, 'tsconfig.json'),
      resolve(workspace, 'tsconfig.json'),
    )
    for (const directory of [
      'apps',
      'examples',
      'tests',
      'scripts',
      'packages/core/src',
    ]) {
      await mkdir(resolve(workspace, directory), { recursive: true })
    }
    // These invalid imports must be ignored by the real file collector.
    for (const directory of ['fixtures', 'dist']) {
      const ignored = resolve(workspace, 'packages/core', directory)
      await mkdir(ignored)
      await cp(
        resolve(fixtureRoot, 'cases/bad-layering.js'),
        resolve(ignored, 'index.js'),
      )
    }
    await mkdir(resolve(workspace, 'node_modules/@ghostvue'), {
      recursive: true,
    })
    // Real package links preserve npm import classification; aliases count as
    // local imports and would trigger the cross-package relative-import rule.
    // The one npm package an engine may import (ADR 0016).
    const date = resolve(workspace, 'node_modules/@internationalized/date')
    await mkdir(date, { recursive: true })
    await writeFile(
      resolve(date, 'package.json'),
      JSON.stringify({ type: 'module', main: './index.js' }),
    )
    await writeFile(
      resolve(date, 'index.js'),
      'export const parseDate = String\n',
    )
    for (const name of ['shared', 'vue']) {
      await symlink(
        resolve(workspace, 'packages', name),
        resolve(workspace, 'node_modules/@ghostvue', name),
        'junction',
      )
    }
  })

  afterEach(async () => {
    if (workspace) await rm(workspace, { recursive: true, force: true })
  })

  it.each([
    ['bad-layering', 'packages/vue/src/index.js', ['core-no-vue-or-themes']],
    [
      'bad-relative',
      'packages/shared/src/index.js',
      ['core-no-vue-or-themes', 'no-cross-package-relative-src'],
    ],
    ['good', 'node_modules/@internationalized/date/index.js', []],
  ])(
    'checks the %s fixture with production rules',
    async (fixture, target, rules) => {
      const entry = 'packages/core/src/index.js'
      await cp(
        resolve(fixtureRoot, `cases/${fixture}.js`),
        resolve(workspace, entry),
      )
      // A child cwd gives anchored production rules their normal packages/ paths
      // without changing the cwd of other Vitest workers.
      const { stdout } = await execFileAsync(
        process.execPath,
        [resolve(fixtureRoot, 'cruise.mjs'), workspace, entry],
        { cwd: workspace },
      )
      const output = JSON.parse(stdout) as ICruiseResult

      // A skipped fixture or unresolved package must not pass as a clean graph.
      expect(output.modules).toContainEqual(
        expect.objectContaining({ source: target }),
      )
      expect(
        output.modules.flatMap((module) => module.dependencies),
      ).not.toContainEqual(expect.objectContaining({ couldNotResolve: true }))
      const sourceModule = output.modules.find(
        (module) => module.source === entry,
      )
      expect(sourceModule?.dependencies).toContainEqual(
        expect.objectContaining({
          resolved: target,
          couldNotResolve: false,
        }),
      )
      expect(output.summary.violations).toEqual(
        rules.map((name): unknown =>
          expect.objectContaining({
            from: entry,
            to: target,
            rule: { name, severity: 'error' },
          }),
        ),
      )

      const check = execFileAsync(process.execPath, [checker, workspace])
      if (rules.length > 0)
        await expect(check).rejects.toHaveProperty('code', 1)
      for (const rule of rules) {
        await expect(check).rejects.toHaveProperty(
          'stderr',
          expect.stringContaining(`[${rule}] ${entry} -> ${target}`),
        )
      }
      if (rules.length === 0) {
        const { stdout, stderr } = await check
        expect(stderr).toBe('')
        expect(stdout).toContain(
          'Package and source import boundaries are valid',
        )
      }
    },
    20_000,
  )

  it.each([
    ["import { ref } from 'vue'", 'vue'],
    ["import type { Ref } from 'vue'", 'vue'],
    ["import { shared } from '@ghostvue/shared'", 'packages/shared'],
  ])(
    'rejects `%s` in the engine',
    async (statement, target) => {
      const entry = 'packages/core/src/index.ts'
      await writeFile(
        resolve(workspace, entry),
        `${statement}\nexport const engine = true\n`,
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringMatching(
          new RegExp(`\\[core-no-vue-or-themes\\] ${entry} -> .*${target}`),
        ),
      )
    },
    20_000,
  )

  it.each(["import { ref } from 'vue'", "import './focus.js'"])(
    'rejects `%s` in the windowing math',
    async (statement) => {
      const entry = 'packages/vue/src/virtual-window.ts'
      await writeFile(
        resolve(workspace, 'packages/vue/src/focus.js'),
        'export const focus = true\n',
      )
      await writeFile(
        resolve(workspace, entry),
        `${statement}\nexport const start = 0\n`,
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(`[virtual-window-no-imports] ${entry} -> `),
      )
    },
    20_000,
  )

  it('keeps imports from fixture entries out of the boundary graph', async () => {
    await cp(
      resolve(fixtureRoot, 'cases/good.js'),
      resolve(workspace, 'packages/core/src/index.js'),
    )
    const baseline = await execFileAsync(process.execPath, [checker, workspace])
    await writeFile(
      resolve(workspace, 'packages/core/fixtures/leak.js'),
      "import 'ghostvue-fixture-leak-sentinel'\n",
    )
    const withFixture = await execFileAsync(process.execPath, [
      checker,
      workspace,
    ])

    expect(baseline.stderr).toBe('')
    expect(withFixture.stderr).toBe('')
    // Config exclusion alone can hide the entry while leaking its dependencies.
    expect(withFixture.stdout).toBe(baseline.stdout)
  }, 20_000)

  it('resolves the requested workspace tsconfig from another cwd', async () => {
    const entry = 'packages/core/src/index.js'
    await writeFile(
      resolve(workspace, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          paths: { '@fixture/vue': ['./packages/vue/src/index.js'] },
        },
      }),
    )
    await writeFile(
      resolve(workspace, entry),
      "export { vue } from '@fixture/vue'\n",
    )
    const { stdout } = await execFileAsync(
      process.execPath,
      [resolve(fixtureRoot, 'cruise.mjs'), workspace, entry],
      { cwd: workspace },
    )
    const output = JSON.parse(stdout) as ICruiseResult
    expect(output.summary.violations).toContainEqual(
      expect.objectContaining({
        from: entry,
        to: 'packages/vue/src/index.js',
        rule: { name: 'core-no-vue-or-themes', severity: 'error' },
      }),
    )

    // The fixture directory has its own unrelated tsconfig; the CLI must use
    // the explicit workspace root instead of resolving relative to this cwd.
    const check = execFileAsync(process.execPath, [checker, workspace], {
      cwd: fixtureRoot,
    })
    await expect(check).rejects.toHaveProperty('code', 1)
    await expect(check).rejects.toHaveProperty(
      'stderr',
      expect.stringContaining(
        '[core-no-vue-or-themes] packages/core/src/index.js -> packages/vue/src/index.js',
      ),
    )
  }, 20_000)

  it('keeps the headless billing showcase off @ghostvue/themes', async () => {
    await cp(
      resolve(fixtureRoot, 'cases/good.js'),
      resolve(workspace, 'packages/core/src/index.js'),
    )
    const showcase = resolve(workspace, 'apps/docs/showcases/billing-headless')
    await mkdir(showcase, { recursive: true })
    const entry = 'apps/docs/showcases/billing-headless/index.js'
    await writeFile(
      resolve(workspace, entry),
      "export * from '@ghostvue/vue'\n",
    )
    const allowed = await execFileAsync(process.execPath, [checker, workspace])
    expect(allowed.stderr).toBe('')

    await writeFile(
      resolve(workspace, entry),
      "export * from '@ghostvue/vue'\nexport * from '@ghostvue/themes'\n",
    )
    const check = execFileAsync(process.execPath, [checker, workspace])
    await expect(check).rejects.toHaveProperty('code', 1)
    await expect(check).rejects.toHaveProperty(
      'stderr',
      expect.stringContaining(
        `[headless-showcase-no-themes] ${entry} -> @ghostvue/themes`,
      ),
    )
  }, 20_000)

  it('rejects forbidden package.json dependencies through the real checker', async () => {
    await cp(
      resolve(fixtureRoot, 'cases/good.js'),
      resolve(workspace, 'packages/core/src/index.js'),
    )
    await writeFile(
      resolve(workspace, 'packages/core/package.json'),
      JSON.stringify({
        name: '@ghostvue/core',
        private: true,
        type: 'module',
        dependencies: { '@ghostvue/vue': '*' },
      }),
    )
    const check = execFileAsync(process.execPath, [checker, workspace])
    await expect(check).rejects.toHaveProperty('code', 1)
    await expect(check).rejects.toHaveProperty(
      'stderr',
      expect.stringContaining('@ghostvue/core may not depend on @ghostvue/vue'),
    )
  }, 20_000)

  it.each([
    ['dependencies', 'vue'],
    ['peerDependencies', 'vue'],
    ['devDependencies', '@ghostvue/vue'],
  ])(
    'rejects %s on %s for @ghostvue/core through the real checker',
    async (group, dependency) => {
      await writeFile(
        resolve(workspace, 'packages/core/package.json'),
        JSON.stringify({
          name: '@ghostvue/core',
          private: true,
          type: 'module',
          [group]: { [dependency]: '*' },
        }),
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(
          `@ghostvue/core must not declare forbidden dependency ${dependency}`,
        ),
      )
    },
    20_000,
  )

  // GHO-17 plan §6: the Node-only MCP server must never pull in a Vue
  // runtime, including the external `vue` package that the @ghostvue/*
  // allow-list alone cannot express.
  it.each([
    ['dependencies', 'vue'],
    ['dependencies', '@ghostvue/vue'],
    ['peerDependencies', '@ghostvue/themes'],
    ['devDependencies', 'vue'],
  ])(
    'rejects %s on %s for @ghostvue/mcp through the real checker',
    async (group, dependency) => {
      await writeFile(
        resolve(workspace, 'packages/mcp/package.json'),
        JSON.stringify({
          name: '@ghostvue/mcp',
          private: true,
          type: 'module',
          dependencies: { '@ghostvue/core': '*' },
          [group]: { [dependency]: '*' },
        }),
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(
          `@ghostvue/mcp must not declare forbidden dependency ${dependency}`,
        ),
      )
    },
    20_000,
  )

  it.each([
    ['vue', 'vue'],
    ['@ghostvue/vue', 'packages/vue/src/index.js'],
    ['@ghostvue/shared', 'packages/shared/src/index.js'],
  ])(
    'rejects %s imports from @ghostvue/mcp source',
    async (specifier, target) => {
      const entry = 'packages/mcp/src/index.js'
      await mkdir(resolve(workspace, 'packages/mcp/src'), { recursive: true })
      await writeFile(
        resolve(workspace, entry),
        `import '${specifier}'\nexport const mcp = 'mcp'\n`,
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(`[mcp-no-vue] ${entry} -> ${target}`),
      )
    },
    20_000,
  )

  it.each([
    ['packages/cli', 'ghostvue', '@ghostvue/core', 'may not depend on'],
    [
      'packages/cli',
      'ghostvue',
      'vue',
      'must not declare forbidden dependency',
    ],
    ['packages/mcp', '@ghostvue/mcp', 'ghostvue', 'may not depend on'],
  ])(
    'keeps the ghostvue command apart: %s with %s and %s',
    async (directory, name, dependency, message) => {
      await writeFile(
        resolve(workspace, directory, 'package.json'),
        JSON.stringify({
          name,
          private: true,
          type: 'module',
          dependencies: { [dependency]: '*' },
        }),
      )
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(`${name} ${message} ${dependency}`),
      )
    },
    20_000,
  )

  it.each([
    ['cli', 'vue', 'cli-no-internal-dependencies'],
    ['cli', '@ghostvue/vue', 'cli-no-internal-dependencies'],
    ['mcp', 'ghostvue', 'no-imports-from-cli'],
  ])(
    'rejects an import in packages/%s of %s',
    async (directory, specifier, rule) => {
      const entry = `packages/${directory}/src/index.js`
      await mkdir(resolve(workspace, `packages/${directory}/src`), {
        recursive: true,
      })
      await writeFile(resolve(workspace, entry), `import '${specifier}'\n`)
      const check = execFileAsync(process.execPath, [checker, workspace])
      await expect(check).rejects.toHaveProperty('code', 1)
      await expect(check).rejects.toHaveProperty(
        'stderr',
        expect.stringContaining(`[${rule}] ${entry} -> `),
      )
    },
    20_000,
  )
})

describe('workspace metadata', () => {
  it('keeps the Vue runtime external to the published Vue package', async () => {
    const packageJson = JSON.parse(
      await readFile(
        resolve(process.cwd(), 'packages/vue/package.json'),
        'utf8',
      ),
    ) as { peerDependencies?: Record<string, string> }

    // This protects consumers from accidentally receiving a duplicate Vue
    // runtime, which would break identity-sensitive reactivity behavior.
    expect(packageJson.peerDependencies?.['vue']).toBeDefined()
  })
})
