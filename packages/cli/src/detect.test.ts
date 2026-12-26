/** @vitest-environment node */

import { mkdir, symlink } from 'node:fs/promises'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { detectProject } from './detect.js'
import {
  createProject,
  installed,
  removeProjects,
  snapshot,
  type ProjectFiles,
} from './project.fixture.js'

afterEach(removeProjects)

const viteProject: ProjectFiles = {
  'package.json': {
    dependencies: { vue: '^3.5.30' },
    devDependencies: { vite: '^8.0.0' },
  },
  'vite.config.ts': 'export default {}\n',
  ...installed('vue', '3.5.48'),
  ...installed('vite', '8.4.0'),
}

const nuxtProject: ProjectFiles = {
  'package.json': { dependencies: { nuxt: '^4.6.0' } },
  'nuxt.config.ts': 'export default {}\n',
  ...installed('nuxt', '4.7.1'),
  ...installed('vue', '3.5.48'),
  ...installed('vite', '8.4.0'),
}

async function detect(files: ProjectFiles, folder = '') {
  const root = await createProject(files)
  return { root, ...(await detectProject(join(root, folder))) }
}

/** Adds dependencies to a fixture's `package.json`. */
function withDependencies(
  files: ProjectFiles,
  devDependencies: Record<string, string>,
): ProjectFiles {
  const manifest = files['package.json'] as {
    devDependencies?: Record<string, string>
  }
  return {
    ...files,
    'package.json': {
      ...manifest,
      devDependencies: { ...manifest.devDependencies, ...devDependencies },
    },
  }
}

describe('supported projects', () => {
  it('recognizes Vite with Vue', async () => {
    const { root, result, details } = await detect(viteProject)
    expect(result).toEqual({
      schemaVersion: 1,
      root,
      supported: true,
      reason: null,
      candidates: [],
      framework: { name: 'vite', version: '8.4.0' },
      vue: '3.5.48',
      tailwind: null,
      ghostvue: {},
      packageManager: null,
      installed: true,
    })
    expect(details.frameworkConfig).toBe('vite.config.ts')
  })

  it('recognizes Nuxt, also when Vite and Vue are listed', async () => {
    const { result, details } = await detect(
      withDependencies(nuxtProject, { vite: '^8.0.0', vue: '^3.5.30' }),
    )
    expect(result).toMatchObject({
      supported: true,
      framework: { name: 'nuxt', version: '4.7.1' },
      vue: '3.5.48',
      installed: true,
    })
    expect(details.frameworkConfig).toBe('nuxt.config.ts')
  })

  it.each([
    ['Vite', viteProject, '3.4.17', 3],
    ['Vite', viteProject, '4.1.2', 4],
    ['Nuxt', nuxtProject, '3.4.17', 3],
    ['Nuxt', nuxtProject, '4.1.2', 4],
  ])('tells Tailwind apart in %s: %#', async (_name, files, version, major) => {
    const { result } = await detect({
      ...withDependencies(files, { tailwindcss: `^${version}` }),
      ...installed('tailwindcss', version),
    })
    expect(result.supported).toBe(true)
    expect(result.tailwind).toEqual({ version, major })
  })

  it('names the package that connects Tailwind to the build', async () => {
    const { details } = await detect({
      ...withDependencies(viteProject, {
        tailwindcss: '^4.1.0',
        '@tailwindcss/vite': '^4.1.0',
      }),
      ...installed('tailwindcss', '4.1.2'),
    })
    expect(details.tailwindIntegration).toBe('@tailwindcss/vite')
  })

  it('gives another Tailwind major without a major it can use', async () => {
    const { result } = await detect({
      ...withDependencies(viteProject, { tailwindcss: '^2.0.0' }),
      ...installed('tailwindcss', '2.2.19'),
    })
    expect(result.tailwind).toEqual({ version: '2.2.19', major: null })
  })

  it('lists installed GhostVue packages only', async () => {
    const { result } = await detect({
      ...withDependencies(viteProject, {
        '@ghostvue/vue': '^0.9.0',
        '@ghostvue/themes': '^0.9.0',
      }),
      ...installed('@ghostvue/vue', '0.9.0'),
    })
    expect(result.ghostvue).toEqual({ '@ghostvue/vue': '0.9.0' })
  })

  it('looks from a folder inside the project', async () => {
    const { root, result } = await detect(
      { ...viteProject, 'src/pages/index.vue': '' },
      'src/pages',
    )
    expect(result.root).toBe(root)
    expect(result.supported).toBe(true)
  })

  it('reads a package.json that starts with a byte order mark', async () => {
    const { result } = await detect({
      ...viteProject,
      'package.json': `\uFEFF${JSON.stringify(viteProject['package.json'])}`,
    })
    expect(result.supported).toBe(true)
  })
})

describe('where versions come from', () => {
  it('reads the range when the project is not installed', async () => {
    const { result, details } = await detect({
      'package.json': {
        dependencies: { vue: '^3.5.42' },
        devDependencies: { vite: '~8.1', tailwindcss: '^4.0.0' },
      },
    })
    expect(result).toMatchObject({
      supported: true,
      framework: { name: 'vite', version: '8.1.0' },
      vue: '3.5.42',
      tailwind: { version: '4.0.0', major: 4 },
      installed: false,
    })
    expect([...details.notInstalled]).toEqual(['vite', 'vue', 'tailwindcss'])
  })

  it('supports a Nuxt project that is neither installed nor lists Vue', async () => {
    // Every supported Nuxt version depends on a supported Vue itself.
    const { result } = await detect({
      'package.json': { dependencies: { nuxt: '^4.6.0' } },
    })
    expect(result).toMatchObject({
      supported: true,
      reason: null,
      framework: { name: 'nuxt', version: '4.6.0' },
      vue: null,
      installed: false,
    })
  })

  it("prefers the Vue that Nuxt loads over the project's own", async () => {
    const { result } = await detect({
      ...withDependencies(nuxtProject, { vue: '^3.5.30' }),
      ...installed('vue', '3.5.1'),
      'node_modules/nuxt/node_modules/vue/package.json': { version: '3.5.40' },
    })
    expect(result.vue).toBe('3.5.40')
  })

  it('finds Vue next to a linked Nuxt package, as pnpm installs it', async () => {
    const store = 'node_modules/.pnpm/nuxt@4.7.1/node_modules'
    const root = await createProject({
      'package.json': { dependencies: { nuxt: '^4.6.0' } },
      [`${store}/nuxt/package.json`]: { version: '4.7.1' },
      [`${store}/vue/package.json`]: { version: '3.5.41' },
    })
    await symlink(
      join(root, store, 'nuxt'),
      join(root, 'node_modules/nuxt'),
      'junction',
    )
    const { result } = await detectProject(root)
    expect(result).toMatchObject({ vue: '3.5.41', installed: true })
  })

  it('finds packages installed at the workspace root', async () => {
    const { result } = await detect(
      {
        'package.json': { workspaces: ['apps/*'] },
        'package-lock.json': '{}',
        'apps/shop/package.json': viteProject['package.json'] as object,
        ...installed('vue', '3.5.48'),
        ...installed('vite', '8.4.0'),
      },
      'apps/shop',
    )
    expect(result).toMatchObject({
      supported: true,
      vue: '3.5.48',
      packageManager: 'npm',
      installed: true,
    })
  })

  it('falls back to the range when an installed package is damaged', async () => {
    const { result } = await detect({
      ...viteProject,
      'node_modules/vue/package.json': '{ "version": ',
    })
    expect(result).toMatchObject({ vue: '3.5.30', installed: false })
  })
})

describe('package manager', () => {
  const manager = async (files: ProjectFiles, folder?: string) => {
    const { result, details } = await detect(files, folder)
    return [result.packageManager, details.packageManagerSource]
  }

  it.each([
    ['package-lock.json', 'npm'],
    ['npm-shrinkwrap.json', 'npm'],
    ['pnpm-lock.yaml', 'pnpm'],
    ['yarn.lock', 'yarn'],
    ['bun.lock', 'bun'],
    ['bun.lockb', 'bun'],
  ])('reads %s as %s', async (lockFile, name) => {
    expect(await manager({ ...viteProject, [lockFile]: '' })).toEqual([
      name,
      lockFile,
    ])
  })

  it('does not choose between lock files of two managers', async () => {
    const files = { ...viteProject, 'yarn.lock': '', 'pnpm-lock.yaml': '' }
    expect(await manager(files)).toEqual([null, null])
  })

  it('lets the packageManager field decide', async () => {
    const files = {
      ...viteProject,
      'package.json': {
        ...(viteProject['package.json'] as object),
        packageManager: 'pnpm@11.19.0',
      },
    }
    expect(await manager(files)).toEqual(['pnpm', 'package.json'])
    expect(
      await manager({ ...files, 'yarn.lock': '', 'pnpm-lock.yaml': '' }),
    ).toEqual(['pnpm', 'pnpm-lock.yaml'])
  })

  it('ignores a lock file above the project that is no workspace root', async () => {
    const files = {
      'yarn.lock': '',
      'shop/package.json': viteProject['package.json'] as object,
    }
    expect(await manager(files, 'shop')).toEqual([null, null])
  })

  it('reads the lock file of a pnpm workspace root', async () => {
    const files = {
      'pnpm-workspace.yaml': 'packages:\n  - shop\n',
      'pnpm-lock.yaml': '',
      'shop/package.json': viteProject['package.json'] as object,
    }
    expect(await manager(files, 'shop')).toEqual(['pnpm', 'pnpm-lock.yaml'])
  })
})

describe('unsupported projects', () => {
  it('reports a folder without a project', async () => {
    // `package.json` as a folder is not a project either.
    const root = await createProject({})
    await mkdir(join(root, 'package.json'))
    const { result } = await detectProject(root)
    expect(result).toEqual({
      schemaVersion: 1,
      root: null,
      supported: false,
      reason: 'no-project',
      candidates: [],
      framework: null,
      vue: null,
      tailwind: null,
      ghostvue: {},
      packageManager: null,
      installed: false,
    })
  })

  it.each([
    ['a comment', '{\n  // app\n  "name": "shop"\n}'],
    ['a syntax error', '{ "name": "shop", }'],
    ['an empty file', ''],
    ['a value that is not an object', '["vue"]'],
  ])('reports a package.json with %s', async (_name, text) => {
    const { root, result } = await detect({ 'package.json': text })
    expect(result).toMatchObject({
      root,
      supported: false,
      reason: 'invalid-package-json',
    })
  })

  it.each([
    ['nothing', {}],
    ['Vite without Vue', { vite: '^8.0.0', react: '^19.0.0' }],
    ['Vue without Vite', { vue: '^3.5.30', webpack: '^5.0.0' }],
  ])('reports a project with %s', async (_name, dependencies) => {
    const { result } = await detect({ 'package.json': { dependencies } })
    expect(result).toMatchObject({
      supported: false,
      reason: 'no-supported-framework',
      framework: null,
    })
  })

  it('still says which Vue it found', async () => {
    const { result } = await detect({
      'package.json': { dependencies: { vue: '^3.5.30', webpack: '^5.0.0' } },
      ...installed('vue', '3.5.48'),
    })
    expect(result).toMatchObject({
      reason: 'no-supported-framework',
      vue: '3.5.48',
      installed: false,
    })
  })

  it('keeps going when dependencies have the wrong shape', async () => {
    const { result } = await detect({
      'package.json': { dependencies: ['vue'], devDependencies: { vite: 8 } },
    })
    expect(result.reason).toBe('no-supported-framework')
  })

  it.each([
    ['3.5.29', 'vue-too-old'],
    ['3.4.38', 'vue-too-old'],
    ['2.7.16', 'vue-too-old'],
  ])('reports Vue %s', async (version, reason) => {
    const { result } = await detect({
      ...viteProject,
      ...installed('vue', version),
    })
    expect(result).toMatchObject({ supported: false, reason, vue: version })
  })

  it.each(['3.17.0', '4.3.1'])('reports Nuxt %s', async (version) => {
    const { result } = await detect({
      ...nuxtProject,
      ...installed('nuxt', version),
    })
    expect(result).toMatchObject({
      supported: false,
      reason: 'nuxt-too-old',
      framework: { name: 'nuxt', version },
    })
  })

  it('reports a range without a version until it is installed', async () => {
    const files = {
      'package.json': {
        dependencies: { vue: 'catalog:' },
        devDependencies: { vite: '^8.0.0' },
      },
    }
    const before = await detect(files)
    expect(before.result).toMatchObject({
      supported: false,
      reason: 'unknown-version',
      vue: null,
    })
    expect(before.details.unknown).toEqual([{ name: 'vue', range: 'catalog:' }])

    const after = await detect({
      ...files,
      ...installed('vue', '3.5.48'),
      ...installed('vite', '8.4.0'),
    })
    expect(after.result.supported).toBe(true)
  })

  it('reports an unknown Tailwind version, because 3 and 4 differ', async () => {
    const { result } = await detect(
      withDependencies(viteProject, { tailwindcss: 'latest' }),
    )
    expect(result).toMatchObject({
      reason: 'unknown-version',
      tailwind: { version: null, major: null },
    })
  })
})

describe('workspace roots', () => {
  const vite = viteProject['package.json'] as object
  const nuxt = nuxtProject['package.json'] as object

  it('lists the applications that package.json names', async () => {
    const { root, result } = await detect({
      'package.json': {
        workspaces: ['apps/*', './sites/shop', 'tools/**', '!apps/old'],
      },
      'apps/admin/package.json': vite,
      'apps/old/package.json': vite,
      'apps/broken/package.json': '{',
      'apps/api/package.json': { name: 'api' },
      'apps/readme.md': '',
      'sites/shop/package.json': nuxt,
      'tools/a/b/package.json': vite,
      'tools/a/node_modules/x/package.json': vite,
    })
    expect(result).toMatchObject({
      root,
      supported: false,
      reason: 'several-candidates',
      framework: null,
    })
    expect(result.candidates).toEqual([
      join(root, 'apps/admin'),
      join(root, 'sites/shop'),
      join(root, 'tools/a/b'),
    ])
  })

  it('accepts the object form of workspaces', async () => {
    const { root, result } = await detect({
      'package.json': { workspaces: { packages: ['apps/*'] } },
      'apps/admin/package.json': vite,
    })
    expect(result.candidates).toEqual([join(root, 'apps/admin')])
  })

  it.each([
    ['apps/{shop,admin}', ['admin', 'shop']],
    ['{apps/shop,apps/{docs,admin}}', ['admin', 'docs', 'shop']],
    ['apps/[sa]*', ['admin', 'shop']],
    ['apps/[a-d]*', ['admin', 'docs']],
    ['apps/[!a-d]*', ['shop']],
    ['apps/[^s]*', ['admin', 'docs']],
    ['apps/?ocs', ['docs']],
    ['apps/{shop}', []],
    ['apps/[z-a]*', []],
  ])('reads the workspace pattern %s', async (pattern, names) => {
    const files = {
      'apps/admin/package.json': vite,
      'apps/docs/package.json': vite,
      'apps/shop/package.json': vite,
    }
    const included = await detect({
      ...files,
      'package.json': { workspaces: [pattern] },
    })
    expect(included.result.candidates).toEqual(
      names.map((name) => join(included.root, 'apps', name)),
    )

    const excluded = await detect({
      ...files,
      'package.json': { workspaces: ['apps/*', `!${pattern}`] },
    })
    expect(excluded.result.candidates).toEqual(
      ['admin', 'docs', 'shop']
        .filter((name) => !names.includes(name))
        .map((name) => join(excluded.root, 'apps', name)),
    )
  })

  it('never leaves the workspace', async () => {
    const { result } = await detect(
      {
        'outside/package.json': vite,
        'root/package.json': {
          workspaces: ['../outside', '../*', '{..,.}/outside'],
        },
      },
      'root',
    )
    expect(result).toMatchObject({
      reason: 'several-candidates',
      candidates: [],
    })
  })

  it('asks for a folder in a pnpm workspace without listing any', async () => {
    const { result } = await detect({
      'package.json': { name: 'root' },
      'pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
      'apps/admin/package.json': vite,
    })
    expect(result).toMatchObject({
      reason: 'several-candidates',
      candidates: [],
    })
  })

  it('uses the root when it is an application itself', async () => {
    const { result } = await detect({
      ...viteProject,
      'pnpm-workspace.yaml': '',
    })
    expect(result.supported).toBe(true)
  })
})

it('runs no project code and changes no file', async () => {
  const write = `import { writeFileSync } from 'node:fs'
writeFileSync(new URL('./loaded.txt', import.meta.url), 'loaded')
export default {}
`
  for (const files of [viteProject, nuxtProject]) {
    const root = await createProject({
      ...files,
      'vite.config.ts': write,
      'nuxt.config.ts': write,
      'tailwind.config.js': write,
      'node_modules/vue/index.js': write,
    })
    const before = await snapshot(root)
    expect((await detectProject(root)).result.supported).toBe(true)
    expect(await snapshot(root)).toEqual(before)
  }
})
