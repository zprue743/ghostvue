#!/usr/bin/env node
/**
 * Writes the version in `packages/mcp/package.json` into every
 * `@ghostvue/mcp@<version>` example that readers and agents copy.
 *
 * The root `postchangeset` script runs this, so `pnpm changeset version`
 * updates the examples in the same step that raises the version. Between
 * releases the package version is the last published one, which npm can
 * install, so running it at any other time is safe and usually writes nothing.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { format, resolveConfig } from 'prettier'

/**
 * Pages with pinned examples. Fixtures and plans that name an old version on
 * purpose are not listed.
 */
export const MCP_VERSION_PIN_PATHS = [
  'packages/mcp/README.md',
  'docs/tooling/ai-agents.md',
  'docs/tooling/mcp-server.md',
]

const PIN =
  /@ghostvue\/mcp@(\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?)/g

/** Pinned versions in document order. */
export function findMcpVersionPins(markdown) {
  return [...markdown.matchAll(PIN)].map((match) => match[1])
}

/** Updates the pages under `root` and returns the paths that changed. */
export async function syncMcpVersionPins(root) {
  const { version } = JSON.parse(
    await readFile(join(root, 'packages/mcp/package.json'), 'utf8'),
  )
  const changed = []
  for (const path of MCP_VERSION_PIN_PATHS) {
    const file = join(root, path)
    const before = await readFile(file, 'utf8')
    const after = before.replaceAll(PIN, `@ghostvue/mcp@${version}`)
    if (after === before) continue
    // A candidate's longer version can push a config example past the line
    // width, and the format check would then fail the version pull request.
    const options = await resolveConfig(file)
    await writeFile(file, await format(after, { ...options, filepath: file }))
    changed.push(path)
  }
  return { version, changed }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const { version, changed } = await syncMcpVersionPins(root)
  for (const path of changed) {
    console.log(`Pinned @ghostvue/mcp@${version} in ${path}`)
  }
}
