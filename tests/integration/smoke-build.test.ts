/** @vitest-environment node */
import { execFileSync } from 'node:child_process'

import { describe, expect, it } from 'vitest'

import { buildWorkspaceForSmoke } from '../../scripts/lib/smoke-build.js'

describe('build started by a packed smoke script', () => {
  it('reports what the compiler printed when it fails', () => {
    // A stand-in for `pnpm build`, which would take minutes here. Compilers
    // print their errors to stdout.
    const script =
      "console.log('src/index.ts(1,1): error TS2306'); console.error('$ tsc'); process.exit(1)"

    expect(() => {
      buildWorkspaceForSmoke(process.cwd(), (_command, _args, options) =>
        execFileSync(process.execPath, ['-e', script], options),
      )
    }).toThrow(
      /`pnpm build` failed\.\s+src\/index\.ts\(1,1\): error TS2306\s+\$ tsc/,
    )
  })
})
