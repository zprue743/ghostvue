#!/usr/bin/env node
/**
 * Builds or checks the `@ghostvue/mcp` offline asset bundle (GHO-17 plan §4).
 *
 *   node scripts/bundle-assets.mjs           # write dist/assets + bundle.json
 *   node scripts/bundle-assets.mjs --check   # rebuild in memory, compare ids
 *
 * Run after `pnpm registries:write`, `pnpm manifests`, and the themes build;
 * the docs corpus is generated here from the shared `generateLlmsDocuments`.
 * Also copies the skill for app builders, SKILL.md, into `dist/`.
 */
import { copyFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  generateDocsCorpusPages,
  loadExampleCatalog,
} from '../../../scripts/lib/mcp-asset-sources.js'
import { readPublicValueExportNames } from '../../../scripts/lib/component-registries.js'
import { readThemeStylesheets } from '../../../scripts/lib/theme-stylesheets.js'
import {
  checkAssetBundle,
  collectAssetBundle,
  writeAssetBundle,
} from './lib/asset-bundle.js'

const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const repositoryRoot = resolve(packageRoot, '../..')
const assetsDir = join(packageRoot, 'dist/assets')
const skillSource = join(packageRoot, 'SKILL.md')
const skillCopy = join(packageRoot, 'dist/SKILL.md')
const checkMode = process.argv.includes('--check')

const files = await collectAssetBundle({
  repositoryRoot,
  loadDocsPages: () => generateDocsCorpusPages(repositoryRoot),
  loadExampleCatalog: () => loadExampleCatalog(repositoryRoot),
  loadComponentExports: () => readPublicValueExportNames(repositoryRoot),
  loadThemeStylesheets: () => readThemeStylesheets(repositoryRoot),
})

if (checkMode) {
  const [skill, copied] = await Promise.all([
    readFile(skillSource, 'utf8'),
    readFile(skillCopy, 'utf8').catch(() => undefined),
  ])
  if (copied !== skill) {
    console.error('dist/SKILL.md is stale. Rebuild with `pnpm build`.')
    process.exitCode = 1
  }
  const result = await checkAssetBundle(files, assetsDir)
  if (!result.fresh) {
    console.error(
      [
        `@ghostvue/mcp asset bundle is stale (expected ${result.expectedId}, found ${result.actualId ?? 'none'}).`,
        ...result.problems.slice(0, 50).map((problem) => `  - ${problem}`),
        result.problems.length > 50
          ? `  … ${result.problems.length - 50} more`
          : '',
        'Rebuild with `pnpm build` (or `pnpm --filter @ghostvue/mcp build` after the themes build).',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    process.exitCode = 1
  } else {
    console.log(
      `@ghostvue/mcp asset bundle is fresh: ${result.expectedId} (${files.size} files).`,
    )
  }
} else {
  const metadata = await writeAssetBundle(assetsDir, files)
  await copyFile(skillSource, skillCopy)
  console.log(
    `Wrote @ghostvue/mcp asset bundle ${metadata.assetBundleId} (${metadata.fileCount} files).`,
  )
}
