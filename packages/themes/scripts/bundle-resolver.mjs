/**
 * `dist/resolver.js` in one file. The generated stylesheet records it imports
 * live in `src/.registries`, which the published package does not contain.
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { build } from 'esbuild'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

await build({
  entryPoints: [resolve(packageRoot, 'src/resolver.ts')],
  outfile: resolve(packageRoot, 'dist/resolver.js'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  logLevel: 'warning',
})
