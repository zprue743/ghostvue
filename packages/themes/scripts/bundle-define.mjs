import { copyFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { bundleBrowserDefine, bundleNodeDefine } from './lib/define-bundles.js'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tokenFiles = [
  'seeds.json',
  'primitives.json',
  'semantic.json',
  'semantic.dark.json',
  'semantic.compact.json',
  'semantic.spacious.json',
]

await Promise.all([
  bundleNodeDefine({ outfile: resolve(packageRoot, 'dist/define.js') }),
  bundleBrowserDefine({
    outfile: resolve(packageRoot, 'dist/define-browser.js'),
  }),
])

const tokensDir = resolve(packageRoot, 'dist/tokens')
await mkdir(tokensDir, { recursive: true })
for (const name of tokenFiles) {
  await copyFile(resolve(packageRoot, 'tokens', name), resolve(tokensDir, name))
}
