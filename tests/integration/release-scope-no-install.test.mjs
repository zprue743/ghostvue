/** @vitest-environment node */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, expect, it } from 'vitest'

const repositoryRoot = join(import.meta.dirname, '../..')
const temporaryDirectories = []

afterEach(() => {
  for (const dir of temporaryDirectories.splice(0))
    rmSync(dir, { recursive: true, force: true })
})

// .github/workflows/release-scope.yml runs `node scripts/release-scope.mjs`
// on a plain checkout without installing packages, so every module it loads
// at startup must stick to Node built-ins.
it('loads the release-scope entry point without installed packages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-scope-no-install-'))
  temporaryDirectories.push(dir)
  for (const path of ['scripts', '.github/release-scope.json'])
    cpSync(join(repositoryRoot, path), join(dir, path), { recursive: true })
  const entry = pathToFileURL(join(dir, 'scripts/release-scope.mjs')).href
  const output = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const m = await import(${JSON.stringify(entry)}); console.log(typeof m.sweep)`,
    ],
    { cwd: dir, encoding: 'utf8', env: { ...process.env, NODE_PATH: '' } },
  )
  expect(output.trim()).toBe('function')
})
