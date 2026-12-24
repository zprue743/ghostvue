/**
 * Installs packed workspace tarballs into an isolated consumer and imports
 * `@ghostvue/themes/components` with plain Node: no bundler, no loader hooks,
 * no `build.transpile`. A server that keeps the package external resolves it
 * this way, so every relative import in the packed `dist` must name its file.
 */
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import ts from 'typescript'

import { execPackageManagerSync } from './lib/package-manager.js'
import { ensureWorkspaceBuilt } from './lib/workspace-build-lock.js'
import {
  fileDependenciesFromTarballs,
  ghostvuePackArtifactsPresent,
  packGhostvueTarballs,
} from './themes-define-packed-smoke.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

/**
 * Lists relative specifiers in packed `dist` JavaScript and declarations that
 * lack a file extension. Node's ESM loader rejects them, and TypeScript's
 * `node16`/`nodenext` resolution does too for declarations.
 * @param {string} distDir Installed `@ghostvue/themes/dist` directory.
 * @returns {Promise<string[]>} `file: specifier` entries, empty when every import names a file.
 */
export async function extensionlessRelativeImports(distDir) {
  /** @type {string[]} */
  const offenders = []
  for (const file of await readdir(distDir, { recursive: true })) {
    if (!file.endsWith('.js') && !file.endsWith('.d.ts')) continue
    const source = await readFile(join(distDir, file), 'utf8')
    for (const { fileName } of ts.preProcessFile(source, true, true)
      .importedFiles) {
      if (fileName.startsWith('.') && !/\.[a-z]+$/i.test(fileName)) {
        offenders.push(`${file}: ${fileName}`)
      }
    }
  }
  return offenders
}

/**
 * @param {{ ensureBuilt?: boolean }} [options]
 * When `ensureBuilt` is true, runs `pnpm build` only if pack artifacts are missing.
 * @returns {Promise<{ html: string, exportCount: number }>}
 */
export async function runThemesComponentsPackedSmoke(options = {}) {
  if (options.ensureBuilt && !ghostvuePackArtifactsPresent()) {
    ensureWorkspaceBuilt({
      root,
      isBuilt: ghostvuePackArtifactsPresent,
      build: () =>
        execPackageManagerSync('pnpm', ['build'], {
          cwd: root,
          stdio: 'pipe',
          env: {
            ...process.env,
            COREPACK_HOME:
              process.env.COREPACK_HOME ?? join(tmpdir(), 'corepack'),
          },
        }),
    })
  }

  let packDir = null
  let consumerDir = null
  try {
    // Not `ghostvue-themes-*`: the define smoke's leak check watches that
    // prefix, and Vitest can run both packed tests at once.
    packDir = await mkdtemp(join(tmpdir(), 'ghostvue-components-pack-'))
    const tarballs = await packGhostvueTarballs(packDir)

    consumerDir = await mkdtemp(join(tmpdir(), 'ghostvue-components-consumer-'))
    await writeFile(
      join(consumerDir, 'package.json'),
      `${JSON.stringify(
        {
          name: 'ghostvue-packed-components-consumer',
          private: true,
          type: 'module',
          dependencies: {
            ...fileDependenciesFromTarballs(tarballs),
            // Same pin as the define smoke: any Vue inside the peer range.
            vue: '3.5.41',
          },
        },
        null,
        2,
      )}\n`,
    )
    execPackageManagerSync(
      'npm',
      ['install', '--omit=dev', '--prefer-offline', '--no-audit', '--no-fund'],
      { cwd: consumerDir, stdio: 'pipe' },
    )

    const offenders = await extensionlessRelativeImports(
      join(consumerDir, 'node_modules/@ghostvue/themes/dist'),
    )
    if (offenders.length > 0) {
      throw new Error(
        `Packed @ghostvue/themes has extensionless relative imports:\n${offenders.join('\n')}`,
      )
    }

    // The runner renders on the server the way an SSR app with the package
    // kept external would: the module graph is resolved by Node alone.
    const runner = join(consumerDir, 'run.mjs')
    await writeFile(
      runner,
      `import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import * as themed from '@ghostvue/themes/components'

const app = createSSRApp({
  render: () => h(themed.GhostBadge, { tone: 'success' }, () => 'Paid'),
})
const html = await renderToString(app)
console.log(JSON.stringify({ html, exportCount: Object.keys(themed).length }))
`,
    )
    const output = execFileSync('node', [runner], {
      cwd: consumerDir,
      encoding: 'utf8',
    })
    const parsed = JSON.parse(output.trim())
    // The themed wrapper adds its scope element and maps `tone` to a data hook;
    // an unstyled badge would render neither.
    if (
      !parsed.html.includes('ghost-themed-scope') ||
      !parsed.html.includes('data-tone="success"') ||
      !parsed.html.includes('Paid')
    ) {
      throw new Error(`Unexpected themed GhostBadge markup: ${parsed.html}`)
    }
    return parsed
  } finally {
    if (consumerDir) {
      await rm(consumerDir, { recursive: true, force: true })
    }
    if (packDir) {
      await rm(packDir, { recursive: true, force: true })
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const ensureBuilt = process.argv.includes('--ensure-built')
    const result = await runThemesComponentsPackedSmoke({ ensureBuilt })
    console.log(
      `@ghostvue/themes/components packed smoke passed (${result.exportCount} exports).`,
    )
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
