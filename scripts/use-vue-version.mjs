#!/usr/bin/env node
/**
 * Moves this checkout to another Vue version, to run the checks on a release
 * candidate:
 *
 *   node scripts/use-vue-version.mjs rc            # an npm tag
 *   node scripts/use-vue-version.mjs 3.6.0-rc.21   # or an exact version
 *   pnpm install --no-frozen-lockfile
 *
 * It edits `pnpm-workspace.yaml` and the `vue` pins in the workspace manifests.
 * Use it in a throwaway checkout and don't commit the result.
 */
import { execFileSync } from 'node:child_process'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { withVueOverrides, withVuePin } from './lib/vue-version.js'

const requested = process.argv[2]
if (!requested || !/^[\w.-]+$/.test(requested)) {
  throw new Error('Usage: node scripts/use-vue-version.mjs <version|npm-tag>')
}

const root = fileURLToPath(new URL('..', import.meta.url))
const version = execFileSync('npm', ['view', `vue@${requested}`, 'version'], {
  encoding: 'utf8',
}).trim()

/**
 * @param {string} file
 * @param {(text: string, version: string) => string} edit
 */
function rewrite(file, edit) {
  const path = `${root}/${file}`
  writeFileSync(path, edit(readFileSync(path, 'utf8'), version))
}

rewrite('pnpm-workspace.yaml', withVueOverrides)
for (const file of globSync(
  ['package.json', '{apps,packages}/*/package.json'],
  {
    cwd: root,
  },
)) {
  rewrite(file, withVuePin)
}
console.log(`This checkout now uses Vue ${version}.`)
