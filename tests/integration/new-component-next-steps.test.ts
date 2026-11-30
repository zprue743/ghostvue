/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { scaffoldNextSteps } from '../../scripts/lib/new-component.js'

const packageScripts = Object.keys(
  (
    JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> }
  ).scripts,
)

describe('scaffold next steps', () => {
  it('points contributors at focused checks for the new component', () => {
    const steps = scaffoldNextSteps('GhostSwitch').join('\n')

    expect(steps).toContain('pnpm verify:component Switch')
    expect(steps).toContain('GitHub verify and browser checks')
    expect(steps).not.toContain('pnpm test:e2e')
  })

  // Guards against the printed guidance drifting from the root scripts it names.
  it('only names root package scripts that exist', () => {
    const named = [
      ...scaffoldNextSteps('Switch')
        .join('\n')
        .matchAll(/\bpnpm ([a-z][\w:-]*)/g),
    ].map(([, script]) => script)

    expect(named.length).toBeGreaterThan(0)
    for (const script of named) expect(packageScripts).toContain(script)
  })
})
