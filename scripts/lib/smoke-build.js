import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { execPackageManagerSync } from './package-manager.js'

/**
 * Run `pnpm build` for a packed smoke script started with `--ensure-built`.
 *
 * The build is quiet when it works. When it fails, the error carries the
 * build's own output: compilers report to stdout, which `execFileSync` leaves
 * out of its message, so a CI log would only say that the command failed.
 *
 * @param {string} root
 * @param {typeof execPackageManagerSync} [run]
 */
export function buildWorkspaceForSmoke(root, run = execPackageManagerSync) {
  try {
    run('pnpm', ['build'], {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 64 * 1024 * 1024,
      env: {
        ...process.env,
        COREPACK_HOME: process.env.COREPACK_HOME ?? join(tmpdir(), 'corepack'),
      },
    })
  } catch (error) {
    const { stdout, stderr } =
      /** @type {{ stdout?: string, stderr?: string }} */ (error)
    throw new Error(
      ['`pnpm build` failed.', stdout, stderr].filter(Boolean).join('\n\n'),
      { cause: error },
    )
  }
}
