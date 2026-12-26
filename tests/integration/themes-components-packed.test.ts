/** @vitest-environment node */

import { execFileSync } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

// Runs in a child process so the import is resolved by Node's own ESM loader,
// not by Vitest's Vite resolver, which accepts extensionless specifiers.
describe('packed @ghostvue/themes/components', () => {
  it('imports in plain Node, server-renders, and matches the coverage table', async () => {
    const before = new Set(
      (await readdir(tmpdir())).filter((name) =>
        name.startsWith('ghostvue-components-'),
      ),
    )

    const output = execFileSync(
      'node',
      ['scripts/themes-components-packed-smoke.mjs', '--ensure-built'],
      {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          COREPACK_HOME: process.env['COREPACK_HOME'] ?? '/tmp/corepack',
        },
      },
    )
    expect(output).toMatch(
      /@ghostvue\/themes\/components packed smoke passed \(\d+ exports, \d+ components compared\)/,
    )

    const leaked = (await readdir(tmpdir())).filter(
      (name) => name.startsWith('ghostvue-components-') && !before.has(name),
    )
    expect(leaked).toEqual([])
  }, 180_000)
})
