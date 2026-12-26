/** @vitest-environment node */

import { execFile } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { resolvePackageManagerInvocation } from '../../scripts/lib/package-manager.js'

const execFileAsync = promisify(execFile)
const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))

let temporary: string
let consumer: string
let entries: string[]

function npm(command: string[], cwd: string) {
  const { file, args } = resolvePackageManagerInvocation('npm', command)
  return execFileAsync(file, args, { cwd })
}

/**
 * Builds in a copy of the package, so that it needs no earlier build and never
 * packs a `dist/` left over from other sources.
 */
beforeAll(async () => {
  temporary = await realpath(
    await mkdtemp(join(tmpdir(), 'ghostvue-cli-packed-')),
  )
  const packageDirectory = join(temporary, 'workspace/packages/cli')
  const source = join(repositoryRoot, 'packages/cli')
  await mkdir(packageDirectory, { recursive: true })
  await cp(
    join(repositoryRoot, 'tsconfig.base.json'),
    join(temporary, 'workspace/tsconfig.base.json'),
  )
  for (const entry of await readdir(source)) {
    if (['node_modules', 'dist'].includes(entry)) continue
    if (entry.endsWith('.tsbuildinfo')) continue
    await cp(join(source, entry), join(packageDirectory, entry), {
      recursive: true,
    })
  }
  await symlink(
    join(source, 'node_modules'),
    join(packageDirectory, 'node_modules'),
    'junction',
  )
  const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
  await execFileAsync(
    process.execPath,
    [tsc, '-p', join(packageDirectory, 'tsconfig.build.json')],
    { cwd: packageDirectory },
  )

  const { stdout } = await npm(
    ['pack', '--json', '--pack-destination', temporary],
    packageDirectory,
  )
  const [pack] = JSON.parse(stdout) as [
    { filename: string; files: { path: string }[] },
  ]
  entries = pack.files.map(({ path }) => path).sort()

  consumer = join(temporary, 'consumer')
  await mkdir(consumer)
  await writeFile(
    join(consumer, 'package.json'),
    JSON.stringify({ dependencies: { nuxt: '^4.6.0' } }),
  )
  // The package has no dependencies, so its install needs no registry.
  await npm(
    [
      'install',
      '--offline',
      '--no-save',
      '--no-package-lock',
      '--no-audit',
      '--prefix',
      join(temporary, 'tool'),
      join(temporary, pack.filename),
    ],
    temporary,
  )
}, 120_000)

afterAll(async () => {
  await rm(temporary, { recursive: true, force: true })
})

describe('packed ghostvue command', () => {
  it('ships the compiled command, without tests, types or maps', () => {
    expect(entries).toEqual([
      'README.md',
      'dist/bin.js',
      'dist/cli.js',
      'dist/detect.js',
      'dist/files.js',
      'dist/report.js',
      'dist/version.js',
      'dist/workspace.js',
      'package.json',
    ])
  })

  it('installs nothing else and offers no import', async () => {
    const manifest = JSON.parse(
      await readFile(join(repositoryRoot, 'packages/cli/package.json'), 'utf8'),
    ) as Record<string, unknown>
    for (const field of [
      'dependencies',
      'peerDependencies',
      'optionalDependencies',
      'exports',
      'main',
      'types',
    ]) {
      expect(manifest[field], field).toBeUndefined()
    }
    expect(manifest['bin']).toEqual({ ghostvue: './dist/bin.js' })
  })

  it('runs through npx in a project and leaves it as it was', async () => {
    const run = (args: string[]) => {
      // `npm exec` is what `npx` runs; `--prefix` finds the installed tool.
      return npm(
        ['exec', '--offline', '--no', '--prefix', join(temporary, 'tool')]
          .concat(['--', 'ghostvue'])
          .concat(args),
        temporary,
      )
    }
    const { stdout, stderr } = await run([
      'detect',
      '--json',
      '--cwd',
      consumer,
    ])
    expect(stderr).toBe('')
    expect(JSON.parse(stdout)).toMatchObject({
      root: consumer,
      supported: true,
      framework: { name: 'nuxt', version: '4.6.0' },
    })
    expect(await readdir(consumer)).toEqual(['package.json'])

    await expect(run(['detect', '--cwd', temporary])).rejects.toMatchObject({
      code: 3,
      stdout: '',
    })
  }, 60_000)

  it('survives a reader that stops early', async () => {
    const bin = join(temporary, 'tool/node_modules/ghostvue/dist/bin.js')
    const child = execFile(process.execPath, [bin, 'detect', '--cwd', consumer])
    child.stdout?.destroy()
    let stderr = ''
    child.stderr?.on('data', (chunk: string) => (stderr += chunk))
    const code = await new Promise((resolve) => child.on('close', resolve))
    expect([code, stderr]).toEqual([0, ''])
  }, 30_000)
})
