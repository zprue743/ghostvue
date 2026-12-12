#!/usr/bin/env node
/**
 * Local lint step: runs ESLint on the files this branch changes, then
 * `pnpm format:check`. The full `pnpm lint` builds the type-aware program for
 * the whole workspace, which can run out of memory on a small machine; CI's
 * `verify` job still runs it on every PR.
 *
 * "Changed" means added, copied, modified or renamed (new path) since the
 * merge base with `origin/master`, plus staged, unstaged and untracked files.
 * Deleted files are skipped because ESLint fails on a path that no longer
 * exists.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join } from 'node:path'

import { resolvePackageManagerInvocation } from './lib/package-manager.js'

// ESLint lints `.js`, `.mjs` and `.cjs` by default, and eslint.config.js adds
// `.ts`, `.tsx`, `.mts` and `.vue`. Passing any other file would make ESLint
// report "no matching configuration", so filter here and keep this list in
// step with the config's `files` patterns. Paths the config ignores (dist,
// generated output) are still passed and skipped by `--no-warn-ignored`.
const LINTABLE_EXTENSIONS = new Set([
  '.js',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.mts',
  '.vue',
])

const BASE_REF = 'origin/master'

/**
 * @param {string} cwd
 * @param {string[]} args
 * @returns {string}
 */
function git(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

/** @param {string} output */
function splitNul(output) {
  return output.split('\0').filter(Boolean)
}

const root = git(process.cwd(), ['rev-parse', '--show-toplevel']).trim()

try {
  git(root, ['rev-parse', '--verify', '--quiet', `${BASE_REF}^{commit}`])
} catch {
  // Without the base ref there is nothing to diff against; linting an empty
  // list would pass and hide every error on the branch.
  console.error(
    `lint:changed: ${BASE_REF} not found. Run \`git fetch origin master\` and retry.`,
  )
  process.exit(1)
}

const mergeBase = git(root, ['merge-base', 'HEAD', BASE_REF]).trim()
// Diffing the merge base against the working tree covers committed, staged
// and unstaged changes in one pass. `-M` reports a rename under its new path
// even when a user's config turns rename detection off.
const tracked = splitNul(
  git(root, [
    'diff',
    '--name-only',
    '-z',
    '-M',
    '--diff-filter=ACMR',
    mergeBase,
  ]),
)
const untracked = splitNul(
  git(root, ['ls-files', '--others', '--exclude-standard', '-z']),
)

const files = [...new Set([...tracked, ...untracked])]
  .filter((file) => LINTABLE_EXTENSIONS.has(extname(file)))
  // Defensive: ESLint fails outright on a path that no longer exists.
  .filter((file) => existsSync(join(root, file)))
  .sort()

let failed = false

if (files.length === 0) {
  console.log('lint:changed: no changed files for ESLint; skipping it.')
} else {
  console.log(`lint:changed: linting ${files.length} changed file(s).`)
  // Resolve ESLint from this workspace so the script does not depend on a
  // global install or on `pnpm exec` resolving from the current directory.
  const require = createRequire(import.meta.url)
  const eslintBin = join(
    dirname(require.resolve('eslint/package.json')),
    'bin/eslint.js',
  )
  const eslint = spawnSync(
    process.execPath,
    [eslintBin, '--max-warnings=0', '--no-warn-ignored', ...files],
    { cwd: root, stdio: 'inherit' },
  )
  failed ||= eslint.status !== 0
}

const formatCheck = resolvePackageManagerInvocation('pnpm', ['format:check'])
const format = spawnSync(formatCheck.file, formatCheck.args, {
  cwd: root,
  stdio: 'inherit',
})
failed ||= format.status !== 0

process.exit(failed ? 1 : 0)
