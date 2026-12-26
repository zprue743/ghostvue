/** @vitest-environment node */

import { symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'

import { afterEach, describe, expect, it } from 'vitest'

import { runCli } from './cli.js'
import {
  createProject,
  installed,
  removeProjects,
  type ProjectFiles,
} from './project.fixture.js'

afterEach(removeProjects)

const nuxtProject: ProjectFiles = {
  'package.json': {
    dependencies: { nuxt: '^4.6.0', '@ghostvue/vue': '^0.9.0' },
    devDependencies: { tailwindcss: '^4.1.0', '@tailwindcss/vite': '^4.1.0' },
  },
  'nuxt.config.ts': '',
  'pnpm-lock.yaml': '',
  ...installed('nuxt', '4.7.1'),
  ...installed('vue', '3.5.48'),
  ...installed('tailwindcss', '4.1.2'),
  ...installed('@ghostvue/vue', '0.9.0'),
}

async function run(
  cwd: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv = {},
) {
  const stdout = new PassThrough({ encoding: 'utf8' })
  const stderr = new PassThrough({ encoding: 'utf8' })
  const code = await runCli({ args, cwd, env, stdout, stderr })
  return {
    code,
    stdout: String(stdout.read() ?? ''),
    stderr: String(stderr.read() ?? ''),
  }
}

describe('ghostvue detect', () => {
  it('prints what it found', async () => {
    const root = await createProject(nuxtProject)
    expect(await run(root, ['detect'])).toEqual({
      code: 0,
      stdout: `Project    ${root}
Framework  Nuxt 4.7.1            nuxt.config.ts
Vue        3.5.48
Tailwind   4.1.2                 @tailwindcss/vite
GhostVue   @ghostvue/vue 0.9.0
Packages   pnpm                  pnpm-lock.yaml
Supported  yes
`,
      stderr: '',
    })
  })

  it('marks versions that come from a range', async () => {
    const root = await createProject({
      'package.json': {
        dependencies: { vue: '^3.5.30', '@ghostvue/vue': '^0.9.0' },
        devDependencies: { vite: '^8.0.0' },
      },
    })
    expect((await run(root, ['detect'])).stdout).toBe(`Project    ${root}
Framework  Vite 8.0.0 (not installed)
Vue        3.5.30 (not installed)
Tailwind   none
GhostVue   none installed
Packages   unknown
Supported  yes
`)
  })

  it('says that Vue comes with Nuxt when the project lists none', async () => {
    const root = await createProject({
      'package.json': { dependencies: { nuxt: '^4.6.0' } },
    })
    const { code, stdout } = await run(root, ['detect'])
    expect(code).toBe(0)
    expect(stdout).toMatch(/^Vue {8}comes with Nuxt$/m)
  })

  it('looks at another folder', async () => {
    const root = await createProject({ 'readme.md': '', 'web/a': '' })
    const project = await createProject(nuxtProject)
    expect((await run(root, ['detect', '--cwd', project])).code).toBe(0)
    expect((await run(root, ['detect', '--cwd', 'web'])).code).toBe(3)
  })

  it('prints one JSON object and nothing else', async () => {
    const root = await createProject(nuxtProject)
    const { code, stdout, stderr } = await run(root, ['detect', '--json'])
    expect([code, stderr]).toEqual([0, ''])
    expect(JSON.parse(stdout)).toEqual({
      schemaVersion: 1,
      root,
      supported: true,
      reason: null,
      candidates: [],
      framework: { name: 'nuxt', version: '4.7.1' },
      vue: '3.5.48',
      tailwind: { version: '4.1.2', major: 4 },
      ghostvue: { '@ghostvue/vue': '0.9.0' },
      packageManager: 'pnpm',
      installed: true,
    })
  })
})

describe('unsupported projects', () => {
  const vite = (vue: string, version: string): ProjectFiles => ({
    'package.json': {
      dependencies: { vue },
      devDependencies: { vite: '^8.0.0' },
    },
    ...(version ? installed('vue', version) : {}),
  })
  const cases: [string, ProjectFiles, RegExp[]][] = [
    ['no-project', {}, [/No package\.json/]],
    [
      'invalid-package-json',
      { 'package.json': '{ // app\n}' },
      [/package\.json is not valid JSON/],
    ],
    [
      'several-candidates',
      {
        'package.json': { workspaces: ['apps/*'] },
        'apps/shop/package.json': vite('^3.5.30', '')['package.json'] as object,
      },
      [/workspace root/, /ghostvue detect --cwd apps[\\/]shop/],
    ],
    [
      'no-supported-framework',
      { 'package.json': { dependencies: { vue: '^3.5.30' } } },
      [/neither Nuxt nor Vite with Vue/, /needs one of them/],
    ],
    [
      'vue-too-old',
      vite('^3.4.0', '3.4.38'),
      [/Vue 3\.4\.38/, /3\.5\.30 or later/],
    ],
    [
      'nuxt-too-old',
      {
        'package.json': { dependencies: { nuxt: '^4.0.0' } },
        ...installed('nuxt', '4.3.1'),
      },
      [/Nuxt 4\.3\.1/, /4\.6 or later/],
    ],
    [
      'unknown-version',
      vite('catalog:', ''),
      [/vue \(catalog:\)/, /[Ii]nstall/],
    ],
  ]

  it('says what to do when an old version is only what the range allows', async () => {
    const hint = /not installed.*[Ii]nstall them.*or raise the range/
    const root = await createProject(vite('^3.5.0', ''))
    expect((await run(root, ['detect'])).stderr).toMatch(/Vue 3\.5\.0\. /)
    expect((await run(root, ['detect'])).stderr).toMatch(hint)
    // An installed version is a fact, so there is nothing to install first.
    const installedRoot = await createProject(vite('^3.5.0', '3.5.13'))
    expect((await run(installedRoot, ['detect'])).stderr).not.toMatch(hint)
  })

  it.each(cases)('explains %s', async (reason, files, messages) => {
    const root = await createProject(files)
    const text = await run(root, ['detect'])
    expect(text.code).toBe(3)
    for (const message of messages) expect(text.stderr).toMatch(message)
    expect(text.stderr).toContain('https://ghostvue.dev/')
    if (reason !== 'no-project') {
      expect(text.stdout).toMatch(/^Supported {2}no$/m)
    }

    const json = await run(root, ['detect', '--json'])
    expect([json.code, json.stderr]).toEqual([3, ''])
    expect(JSON.parse(json.stdout)).toMatchObject({
      schemaVersion: 1,
      supported: false,
      reason,
    })
  })

  it('quotes a folder name with a space', async () => {
    const root = await createProject({
      'package.json': { workspaces: ['apps/*'] },
      'apps/my shop/package.json': { dependencies: { nuxt: '^4.6.0' } },
    })
    expect((await run(root, ['detect'])).stderr).toMatch(
      /--cwd "apps[\\/]my shop"$/m,
    )
  })

  it('says so when it cannot list the applications', async () => {
    const root = await createProject({
      'package.json': {},
      'pnpm-workspace.yaml': '',
    })
    expect((await run(root, ['detect'])).stderr).toMatch(/--cwd <path>/)
  })
})

describe('arguments', () => {
  it('prints help and the version', async () => {
    for (const args of [['--help'], ['-h'], ['detect', '--help']]) {
      const { code, stdout, stderr } = await run('/', args)
      expect([code, stderr]).toEqual([0, ''])
      for (const option of ['detect', '--cwd', '--json', '--version']) {
        expect(stdout).toContain(option)
      }
    }
    expect(await run('/', ['--version'])).toEqual({
      code: 0,
      stdout: '0.0.0\n',
      stderr: '',
    })
  })

  it.each([
    [[], 'detect'],
    [['--json'], 'detect'],
    [['init'], '"init"'],
    [['detect', 'shop'], '"shop"'],
    [['detect', '--jsn'], "'--jsn'"],
    [['detect', '--jsn'], '--cwd <path>, --json, --help, --version'],
    [['detect', '--cwd'], '--cwd'],
    [['detect', '--cwd', ''], '--cwd'],
    [['detect', '--json=yes'], '--json'],
    [['detect', '--json', '--cwd', 'missing'], '"missing"'],
    [['detect', '--cwd', 'package.json'], '"package.json"'],
  ])('rejects %j', async (args, message) => {
    const root = await createProject(nuxtProject)
    const { code, stdout, stderr } = await run(root, args)
    expect([code, stdout]).toEqual([2, ''])
    expect(stderr).toContain(message)
    expect(stderr).not.toContain('    at ')
  })
})

// Creating a symbolic link needs extra rights on Windows.
describe.skipIf(process.platform === 'win32')('internal errors', () => {
  it('says what failed, with a stack trace only for debugging', async () => {
    const root = await createProject({})
    const file = join(root, 'package.json')
    await symlink(file, file)
    const failed = await run(root, ['detect', '--json'])
    expect([failed.code, failed.stdout]).toEqual([1, ''])
    expect(failed.stderr).toMatch(/^ghostvue: .*ELOOP.*package\.json/)
    expect(failed.stderr).not.toContain('    at ')

    const debug = await run(root, ['detect'], { DEBUG: 'ghostvue' })
    expect(debug.stderr).toContain('    at ')
  })
})
