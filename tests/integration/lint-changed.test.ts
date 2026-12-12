/** @vitest-environment node */

/**
 * Runs scripts/lint-changed.mjs in temporary git repositories. Each repository
 * carries its own minimal ESLint config (which flags `debugger`) and a
 * `format:check` script that prints a marker, so the assertions see which
 * files ESLint reported and whether the format step ran.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

const scriptPath = resolve(process.cwd(), 'scripts/lint-changed.mjs')
const FORMAT_MARKER = 'format-check-ran'
const BAD = 'debugger\n'
const GOOD = 'export const ok = 1\n'

const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

function git(cwd: string, args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function write(cwd: string, files: Record<string, string>) {
  for (const [path, content] of Object.entries(files)) {
    const full = join(cwd, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, content)
  }
}

function commitAll(cwd: string, message: string) {
  git(cwd, ['add', '--all'])
  git(cwd, ['commit', '--quiet', '-m', message])
}

/** A repository whose `origin/master` points at a commit of `baseFiles`. */
function createRepo(
  baseFiles: Record<string, string>,
  { withOrigin = true } = {},
): string {
  const cwd = mkdtempSync(join(tmpdir(), 'ghostvue-lint-changed-'))
  tempDirs.push(cwd)
  git(cwd, ['init', '--quiet', '--initial-branch=feature'])
  git(cwd, ['config', 'user.email', 'lint-changed-test@example.com'])
  git(cwd, ['config', 'user.name', 'Lint Changed Test'])
  git(cwd, ['config', 'commit.gpgsign', 'false'])
  write(cwd, {
    'package.json': JSON.stringify({
      private: true,
      scripts: { 'format:check': `node -e "console.log('${FORMAT_MARKER}')"` },
    }),
    'eslint.config.mjs': [
      "export default [{ ignores: ['dist/**'] }, { rules: { 'no-debugger': 'error' } }]",
      '',
    ].join('\n'),
    ...baseFiles,
  })
  commitAll(cwd, 'base')
  if (withOrigin) {
    git(cwd, ['update-ref', 'refs/remotes/origin/master', 'HEAD'])
  }
  return cwd
}

function runScript(cwd: string) {
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd,
    encoding: 'utf8',
  })
  return { status: result.status, output: result.stdout + result.stderr }
}

describe('lint-changed script', () => {
  it('lints committed, staged, unstaged and untracked changes but not deleted files', () => {
    const cwd = createRepo({
      'src/deleted.js': GOOD,
      'src/old-name.js': BAD,
      'src/unchanged.js': BAD,
      'src/modified.js': GOOD,
      'src/staged.js': GOOD,
    })

    rmSync(join(cwd, 'src/deleted.js'))
    renameSync(join(cwd, 'src/old-name.js'), join(cwd, 'src/new-name.js'))
    write(cwd, { 'src/modified.js': BAD })
    commitAll(cwd, 'feature')
    write(cwd, { 'src/staged.js': BAD })
    git(cwd, ['add', 'src/staged.js'])
    write(cwd, {
      'src/untracked.mjs': BAD,
      'dist/ignored.js': BAD,
      'notes.md': '# Notes\n',
    })

    const { status, output } = runScript(cwd)

    expect(status).toBe(1)
    expect(output).toContain('linting 5 changed file(s)')
    expect(output).toContain(join(cwd, 'src/new-name.js'))
    expect(output).toContain(join(cwd, 'src/modified.js'))
    expect(output).toContain(join(cwd, 'src/staged.js'))
    expect(output).toContain(join(cwd, 'src/untracked.mjs'))
    // Deleted and renamed-away paths would make ESLint fail with "No files
    // matching"; ignored and non-lintable files must not surface at all.
    expect(output).not.toMatch(/No files matching|old-name|deleted\.js/u)
    expect(output).not.toMatch(/ignored\.js|notes\.md|unchanged\.js/u)
    expect(output).toContain(FORMAT_MARKER)
  })

  it('passes when the changed files are clean', () => {
    const cwd = createRepo({ 'src/a.js': GOOD })
    write(cwd, { 'src/a.js': `${GOOD}export const more = 2\n` })

    const { status, output } = runScript(cwd)

    expect(output).toContain('linting 1 changed file(s)')
    expect(status).toBe(0)
  })

  it('skips ESLint but still runs format:check for a Markdown-only diff', () => {
    const cwd = createRepo({ 'README.md': '# Readme\n', 'src/a.js': BAD })
    write(cwd, { 'README.md': '# Readme\n\nMore.\n' })

    const { status, output } = runScript(cwd)

    expect(status).toBe(0)
    expect(output).toContain('no changed files for ESLint; skipping it.')
    expect(output).toContain(FORMAT_MARKER)
  })

  it('fails with a fetch hint when origin/master is missing', () => {
    const cwd = createRepo({ 'src/a.js': GOOD }, { withOrigin: false })

    const { status, output } = runScript(cwd)

    expect(status).toBe(1)
    expect(output).toContain('git fetch origin master')
    expect(output).not.toContain(FORMAT_MARKER)
  })
})
