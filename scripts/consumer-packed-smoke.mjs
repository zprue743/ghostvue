#!/usr/bin/env node
/**
 * Packed-tarball consumer smoke test for the 0.1.0 release train (GHO-217).
 * Run after `pnpm build`:
 *
 *   pnpm consumer:packed            # part of `pnpm verify:build`
 *   node scripts/consumer-packed-smoke.mjs --ensure-built
 *   node scripts/consumer-packed-smoke.mjs --only vite --keep <dir>
 *
 * `--only vite` runs only the server and Vite consumers. `--keep <dir>` (which requires
 * `--only vite`) packs and installs into `<dir>` instead of a scratch
 * directory and leaves it in place, passing or failing, so fixture edits can
 * be rebuilt and mounted there without packing or installing again; see
 * "Iterating on the Vite consumer" in the fixture README.
 *
 * Packs every publishable package with `pnpm pack` and installs the tarballs
 * with npm into scratch projects outside the monorepo (no workspace links or
 * aliases), copied from `tests/fixtures/consumer-packed/`:
 *
 * 1. `@ghostvue/core`: a server project that installs only this tarball, with
 *    no Vue in `node_modules` (ADR 0016). The lowest supported Node version
 *    imports every entry point and answers a set of queries, and a TypeScript
 *    file compiles without the DOM library or `skipLibCheck`.
 * 2. `@ghostvue/vue` + `@ghostvue/themes`: a Vite + Vue app with themed
 *    Field, Input, Select, Dialog, Drawer, and Toast, plus the 0.2.0 form
 *    additions (CheckboxGroup, a bare-`multiple` Select, and the native
 *    fieldset and input group recipes) checked through FormData, set up
 *    exactly as the getting-started guide documents (only the flagship `calm.css` imported
 *    explicitly; the base stylesheet comes from importing `@ghostvue/themes`).
 *    Its production build must emit the `@layer ghostvue-theme` base recipes
 *    and the calm token host, and the built bundle is mounted in jsdom and
 *    driven once per component. The same fixture also builds an opt-in page
 *    (#386: calm, `base.css`, and four `recipes/*.css` with components from
 *    `@ghostvue/themes/components`) that must ship only those recipes, and
 *    both pages' minified and gzip CSS sizes are printed for comparison.
 *    A third, CSS-only page generates four palettes with the packed
 *    `@ghostvue/themes/define`, checks their `paletteCss` stamps and that
 *    `@ghostvue/themes/define/browser` returns the same themes, and is built
 *    with full palette sheets and with `palettes/shared.css` plus difference
 *    sheets (ADR 0008 shared palette sheet) for one, four, and eight palettes;
 *    each size is printed. The packed `@ghostvue/vue` must also export every
 *    name in the committed registries, answer the server's queries the same
 *    way, and share its functions with `@ghostvue/core`. A last page is the app
 *    that the packed `@ghostvue/mcp` skill tells an agent to write: its files
 *    are taken from the text, type-checked, built, and its form is used.
 *    Another page is an app with a theme from the docs' Theme Studio: it is
 *    set up with the steps that the export dialog shows, and each export
 *    format is made and read back with the packed `defineTheme`.
 * 3. `@ghostvue/nuxt`: a Nuxt app that uses only module auto-imports. The
 *    headless default is built and server-rendered; the themed opt-in is
 *    prepared and must resolve tags to `@ghostvue/themes`. Then the app is
 *    built and server-rendered with a theme from Theme Studio, as its export
 *    dialog says.
 * 4. `@ghostvue/eslint-plugin`: ESLint flags an invalid `Ghost*` usage with
 *    every rule and passes a valid one.
 *
 * `@ghostvue/mcp` has its own packed check, `pnpm mcp:packed`, which starts
 * the installed bin over stdio, calls every tool (including `list_components`
 * and `get_component`), and checks the `manifestSchemaId` stamp.
 *
 * Consumers need the npm registry for third-party dependencies, pinned to the
 * workspace's versions. Nothing is published.
 */
import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { runnerImport } from 'vite'

import {
  componentRecipeCssProblems,
  coreConsumerProblems,
  consumerDependencyPins,
  cssTransferSize,
  eslintConsumerProblems,
  nuxtAutoImportProblems,
  nuxtComponentSources,
  nuxtImportSources,
  nuxtPageProblems,
  optInBuildCssProblems,
  paletteGenerationProblems,
  registryExportNames,
  sharedPaletteBuildCssProblems,
  studioNuxtProblems,
  studioThemeProblems,
  themedBuildCssProblems,
  viteAppMountProblems,
  viteOptInMountProblems,
  viteSkillMountProblems,
  vuePrereleaseOverrides,
} from './lib/consumer-packed.js'
import { PUBLISHED_SKILL_PATH, skillFiles } from './lib/consumer-skill.js'
import { execPackageManagerSync } from './lib/package-manager.js'
import { buildWorkspaceForSmoke } from './lib/smoke-build.js'
import { ensureWorkspaceBuilt } from './lib/workspace-build-lock.js'
import { packGhostvueTarballs } from './themes-define-packed-smoke.mjs'
import { publishableWorkspacePackages } from './workspace-packages.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const fixtures = join(root, 'tests', 'fixtures', 'consumer-packed')

/** Files `pnpm build` emits that the packed consumers load. */
const builtArtifactMarkers = [
  'packages/core/dist/query.js',
  'packages/vue/dist/ghostvue.js',
  'packages/themes/dist/index.js',
  'packages/nuxt/dist/index.js',
  'packages/eslint-plugin/dist/index.js',
]

const viteAppFixture = 'vite-app'

/**
 * @typedef {object} ConsumerPackedOptions
 * @property {boolean} ensureBuilt Build the workspace first when artifacts are
 *   missing.
 * @property {'vite' | null} only Run just this consumer; null runs all of them.
 * @property {string | null} keep Absolute directory to install into and leave
 *   in place; null installs into a scratch directory that is removed.
 */

/**
 * Parse the smoke script's command line. Unknown options are rejected rather
 * than ignored so a mistyped `--keep` cannot fall back to a full run that
 * deletes its scratch directory.
 *
 * @param {string[]} argv Arguments after the script path.
 * @param {string} [cwd] Base for a relative `--keep` directory.
 * @returns {ConsumerPackedOptions}
 */
export function parseConsumerPackedArgs(argv, cwd = process.cwd()) {
  /** @type {ConsumerPackedOptions} */
  const options = { ensureBuilt: false, only: null, keep: null }
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--ensure-built') {
      options.ensureBuilt = true
    } else if (argument === '--only' || argument === '--keep') {
      const value = argv[index + 1]
      if (value === undefined || value.startsWith('--')) {
        throw new Error(
          argument === '--only'
            ? '--only needs a consumer name: --only vite'
            : '--keep needs a directory: --keep <dir>',
        )
      }
      index += 1
      if (argument === '--only') {
        // Only the Vite consumer is selectable for now; keeping Nuxt or
        // ESLint consumers has had no iteration need yet.
        if (value !== 'vite') {
          throw new Error(`Unknown --only value "${value}". Supported: vite.`)
        }
        options.only = value
      } else {
        options.keep = resolve(cwd, value)
      }
    } else {
      throw new Error(
        `Unknown option "${argument}". Supported: --ensure-built, --only vite, --keep <dir>.`,
      )
    }
  }
  if (options.keep !== null && options.only !== 'vite') {
    throw new Error('--keep keeps only the Vite consumer; add --only vite.')
  }
  return options
}

/**
 * Commands that rebuild and mount both Vite pages inside a kept consumer,
 * mirroring `buildViteVariant` and `mountViteVariant`.
 *
 * @param {string} app Installed Vite consumer directory.
 */
function viteRerunCommands(app) {
  const vite = 'node node_modules/vite/bin/vite.js build'
  return [
    `cd ${JSON.stringify(app)}`,
    // Set the variant explicitly, as `buildViteVariant` does: an inherited
    // `GHOSTVUE_SMOKE_VARIANT=opt-in` would otherwise build the opt-in page and
    // leave `node mount.mjs` reading a stale `dist/`.
    `NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=all-in ${vite} && node mount.mjs`,
    `NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=opt-in ${vite} && node mount.mjs dist-opt-in opt-in.html`,
    `node generate-palettes.mjs && NODE_ENV=production GHOSTVUE_SMOKE_VARIANT=palettes ${vite}`,
  ]
}

/**
 * Refuse a `--keep` directory that already has content: the script never
 * deletes it, and copying the fixture and tarballs over an older install
 * would mix stale files into the consumer.
 *
 * @param {string} directory
 */
async function prepareKeepDirectory(directory) {
  if (existsSync(directory) && (await readdir(directory)).length > 0) {
    throw new Error(
      `--keep directory ${directory} is not empty. Choose a new directory, or remove it yourself first; this script never deletes it.`,
    )
  }
  await mkdir(directory, { recursive: true })
}

/**
 * @param {string} message
 * @param {string[]} problems
 */
function assertNoProblems(message, problems) {
  if (problems.length > 0) {
    throw new Error(`${message}:\n- ${problems.join('\n- ')}`)
  }
}

/**
 * Copy a fixture into a fresh scratch directory and install it with npm.
 *
 * @param {string} temporary
 * @param {string} fixture Directory name under `tests/fixtures/consumer-packed/`.
 * @param {Record<string, string>} dependencies
 * @param {Record<string, string>} [overrides] npm `overrides` for transitive
 *   packages that a fresh install cannot resolve on its own.
 */
async function installConsumer(temporary, fixture, dependencies, overrides) {
  const directory = join(temporary, fixture)
  await cp(join(fixtures, fixture), directory, { recursive: true })
  await writeFile(
    join(directory, 'package.json'),
    `${JSON.stringify(
      {
        name: `ghostvue-packed-${fixture}-consumer`,
        private: true,
        type: 'module',
        dependencies,
        ...(overrides ? { overrides } : {}),
      },
      null,
      2,
    )}\n`,
  )
  // No lockfile, as a fresh consumer would install. npm resolves each
  // `@ghostvue/*` name, including peer and internal ranges, from the file:
  // tarballs at the top level (packed manifests still say 0.0.0).
  execPackageManagerSync('npm', ['install', '--no-audit', '--no-fund'], {
    cwd: directory,
    stdio: 'pipe',
  })
  return directory
}

/**
 * Run a consumer-installed CLI with this Node binary (no shell, no `.bin` shim).
 *
 * @param {string} cwd
 * @param {string} bin Path relative to `cwd`.
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 */
function runConsumerBin(cwd, bin, args, env = process.env) {
  return execFileSync(process.execPath, [join(cwd, bin), ...args], {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  })
}

/** Output directory per Vite fixture page (see vite-app/vite.config.js). */
const viteOutDirs = {
  'all-in': 'dist',
  'opt-in': 'dist-opt-in',
  palettes: 'dist-palettes',
  skill: 'dist-skill',
  studio: 'dist-studio',
}

/**
 * Production-build one page of the Vite fixture and read the stylesheets it
 * emitted.
 *
 * @param {string} app
 * @param {'all-in' | 'opt-in' | 'palettes' | 'skill' | 'studio'} variant
 * @returns {Promise<{ outDir: string, stylesheets: string[] }>}
 */
async function buildViteVariant(app, variant) {
  const outDir = viteOutDirs[variant]
  runConsumerBin(app, 'node_modules/vite/bin/vite.js', ['build'], {
    ...process.env,
    NODE_ENV: 'production',
    GHOSTVUE_SMOKE_VARIANT: variant,
  })
  const assets = join(app, outDir, 'assets')
  const stylesheets = await Promise.all(
    (await readdir(assets))
      .filter((file) => file.endsWith('.css'))
      .sort()
      .map((file) => readFile(join(assets, file), 'utf8')),
  )
  return { outDir, stylesheets }
}

/**
 * Mount one built page in jsdom and parse what `mount.mjs` observed.
 *
 * @param {string} app
 * @param {string[]} args
 * @returns {import('./lib/consumer-packed.js').MountObservation}
 */
function mountViteVariant(app, args) {
  const output = execFileSync(process.execPath, ['mount.mjs', ...args], {
    cwd: app,
    encoding: 'utf8',
  })
  return JSON.parse(output.trim().split('\n').pop() ?? '')
}

/**
 * A Node binary of the lowest version the workspace supports, installed from
 * npm. Platforms without that package use the running Node.
 *
 * @param {string} temporary
 */
async function lowestSupportedNode(temporary) {
  const { engines } = JSON.parse(
    await readFile(join(root, 'package.json'), 'utf8'),
  )
  const version = /\d+\.\d+\.\d+/.exec(engines.node)?.[0]
  const name = { 'linux-x64': 'node-linux-x64', 'win32-x64': 'node-win-x64' }[
    `${process.platform}-${process.arch}`
  ]
  if (!version || !name) return process.execPath
  const directory = join(temporary, 'lowest-node')
  await mkdir(directory)
  await writeFile(join(directory, 'package.json'), '{ "private": true }\n')
  execPackageManagerSync(
    'npm',
    ['install', '--no-audit', '--no-fund', `${name}@${version}`],
    { cwd: directory, stdio: 'pipe' },
  )
  return join(
    directory,
    'node_modules',
    name,
    'bin',
    process.platform === 'win32' ? 'node.exe' : 'node',
  )
}

/**
 * @param {string} temporary
 * @param {Record<string, string>} tarballs
 * @returns {Promise<string>} What the packed query functions answered.
 */
async function checkCoreConsumer(temporary, tarballs) {
  const app = await installConsumer(temporary, 'core', {
    '@ghostvue/core': `file:${tarballs['@ghostvue/core']}`,
  })
  const modules = join(app, 'node_modules')
  const installed = (await readdir(modules, { recursive: true })).map((path) =>
    path.replaceAll('\\', '/'),
  )
  const manifest = JSON.parse(
    await readFile(join(modules, '@ghostvue/core/package.json'), 'utf8'),
  )
  const entries = Object.entries(manifest.exports)
    .filter(([, target]) => typeof target === 'object')
    .map(([subpath]) => `@ghostvue/core${subpath.slice(1)}`)
  assertNoProblems(
    'The packed @ghostvue/core consumer is wrong',
    coreConsumerProblems({ installed, entries }),
  )

  const node = await lowestSupportedNode(temporary)
  /** @param {string[]} args */
  const run = (args) =>
    execFileSync(node, args, { cwd: app, encoding: 'utf8' }).trim()
  run([
    '--input-type=module',
    '--eval',
    entries.map((entry) => `await import('${entry}')`).join('\n'),
  ])
  const answers = run(['query-cases.mjs', '@ghostvue/core/query'])
  runTypeScript(app)
  console.log(
    `Server consumer: @ghostvue/core installed alone without Vue; Node ${run(['--version'])} imported ${entries.join(', ')} and answered the query cases; TypeScript compiled without the DOM library or skipLibCheck.`,
  )
  return answers
}

/**
 * Compile a consumer project with the workspace's TypeScript, so the server
 * consumer keeps nothing but `@ghostvue/core` in its `node_modules`.
 *
 * @param {string} cwd
 * @param {'typescript/bin/tsc' | 'vue-tsc/bin/vue-tsc.js'} [compiler]
 */
function runTypeScript(cwd, compiler = 'typescript/bin/tsc') {
  try {
    execFileSync(
      process.execPath,
      [join(root, 'node_modules', compiler), '-p', cwd],
      { cwd, encoding: 'utf8', stdio: 'pipe' },
    )
  } catch (error) {
    const { stdout } = /** @type {{ stdout?: string }} */ (error)
    throw new Error(`TypeScript rejected ${cwd}:\n${String(stdout)}`, {
      cause: error,
    })
  }
}

/**
 * `@ghostvue/vue` depends on `@ghostvue/core` but keeps its own export list
 * (ADR 0016, check 6).
 *
 * @param {string} app Installed Vite consumer.
 * @param {string} serverAnswers
 */
async function checkVueExports(app, serverAnswers) {
  const registryDirectory = join(root, 'packages/vue/registry')
  const barrels = await Promise.all(
    (await readdir(registryDirectory))
      .filter((file) => file.endsWith('.registry.json'))
      .map(async (file) => {
        const registry = JSON.parse(
          await readFile(join(registryDirectory, file), 'utf8'),
        )
        return /** @type {string[]} */ (registry.vueBarrel ?? [])
      }),
  )
  const { values, types } = registryExportNames(barrels.flat())
  const script = `
import * as vue from '@ghostvue/vue'
import * as query from '@ghostvue/core/query'
console.log(JSON.stringify({
  exported: Object.keys(vue),
  copied: Object.keys(vue).filter((name) => name in query && vue[name] !== query[name]),
}))`
  const { exported, copied } = JSON.parse(
    execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
      cwd: app,
      encoding: 'utf8',
    }),
  )
  const missing = values.filter((name) => !exported.includes(name))
  assertNoProblems('The packed @ghostvue/vue exports are wrong', [
    ...missing.map((name) => `${name} is missing`),
    ...copied.map(
      (/** @type {string} */ name) => `${name} is a copy of the engine's`,
    ),
  ])

  const project = join(app, 'type-exports')
  await mkdir(project)
  await writeFile(
    join(project, 'index.ts'),
    `import type {\n${types.map((name) => `  ${name},`).join('\n')}\n} from '@ghostvue/vue'\nimport type {} from '@ghostvue/themes'\n`,
  )
  await writeFile(
    join(project, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'Bundler',
        noEmit: true,
        skipLibCheck: false,
        types: [],
      },
    }),
  )
  runTypeScript(project)

  await cp(
    join(fixtures, 'core', 'query-cases.mjs'),
    join(app, 'query-cases.mjs'),
  )
  const answers = execFileSync(
    process.execPath,
    ['query-cases.mjs', '@ghostvue/vue'],
    { cwd: app, encoding: 'utf8' },
  ).trim()
  if (answers !== serverAnswers) {
    throw new Error(
      `@ghostvue/vue and @ghostvue/core/query answer differently:\n${answers}\n${serverAnswers}`,
    )
  }
  console.log(
    `Packed @ghostvue/vue: all ${String(values.length)} values and ${String(types.length)} types in the registries are exported; the query functions are the same objects as in @ghostvue/core and give the server's answers.`,
  )
}

/** @param {{ minifiedBytes: number, gzipBytes: number }} size */
function formatCssSize({ minifiedBytes, gzipBytes }) {
  const kb = (/** @type {number} */ bytes) => `${(bytes / 1000).toFixed(1)} KB`
  return `${kb(minifiedBytes)} minified / ${kb(gzipBytes)} gzip`
}

/**
 * Recipe classes for the families the opt-in page imports, and for families
 * it must not ship. Recipes style parts (`.ghost-dialog-content`), not always
 * the family name, so each entry names a part class its recipe file defines;
 * every entry must also appear in the all-in build, or its absence from the
 * opt-in build would prove nothing.
 */
const optInRecipes = [
  'ghost-button',
  'ghost-dialog-content',
  'ghost-dialog-overlay',
  'ghost-field',
  'ghost-input',
]
const optInAbsentRecipes = [
  'ghost-drawer-content',
  'ghost-select-trigger',
  'ghost-toast',
  'ghost-calendar-cell',
  'ghost-tabs-list',
]

const builtInPalettes = ['default', 'calm', 'vibrant', 'mono']
const definedPalettes = ['acme', 'ocean', 'ember', 'orchid']

/**
 * Full-sheet import for a palette: the package export for a built-in one, the
 * generated `defineTheme().css` for the others.
 *
 * @param {string} name
 */
function fullPaletteImport(name) {
  if (name === 'default') return '@ghostvue/themes/tokens.css'
  if (builtInPalettes.includes(name)) return `@ghostvue/themes/${name}.css`
  return `./generated/${name}.css`
}

/**
 * Difference-sheet import for a palette: `palettes/<name>.css` for a
 * built-in one, the generated `defineTheme().paletteCss` for the others.
 *
 * @param {string} name
 */
function differencePaletteImport(name) {
  return builtInPalettes.includes(name)
    ? `@ghostvue/themes/palettes/${name}.css`
    : `./generated/${name}.palette.css`
}

/**
 * Build the CSS-only palettes page with the given imports and measure it.
 *
 * @param {string} app
 * @param {string[]} imports
 */
async function buildPalettePage(app, imports) {
  await writeFile(
    join(app, 'src', 'palettes', 'main.js'),
    `${imports.map((specifier) => `import '${specifier}'`).join('\n')}\n`,
  )
  return buildViteVariant(app, 'palettes')
}

/**
 * The shared palette sheet page (ADR 0008): generate four defineTheme
 * palettes with the packed define entry and check their stamps, then build
 * palette-CSS-only pages with full sheets ("today") and with the shared sheet
 * plus difference sheets, for one palette (calm), the four built-ins, and the
 * built-ins plus the four defineTheme palettes, and print each size.
 *
 * @param {string} app
 */
async function checkSharedPalettePages(app) {
  const generated = execFileSync(process.execPath, ['generate-palettes.mjs'], {
    cwd: app,
    encoding: 'utf8',
  })
  assertNoProblems(
    'Generating defineTheme palette sheets with the packed define entry failed',
    paletteGenerationProblems(
      JSON.parse(generated.trim().split('\n').pop() ?? ''),
      definedPalettes,
    ),
  )

  const pages = [
    ['one palette', ['calm']],
    ['four built-in palettes', builtInPalettes],
    [
      'four built-in + four defineTheme palettes',
      [...builtInPalettes, ...definedPalettes],
    ],
  ]
  const rows = []
  // The eight-palette shared page is built last, so a kept consumer's
  // src/palettes/main.js ends with the committed fixture's imports.
  for (const [label, names] of pages) {
    const today = await buildPalettePage(app, names.map(fullPaletteImport))
    const shared = await buildPalettePage(app, [
      '@ghostvue/themes/palettes/shared.css',
      ...names.map(differencePaletteImport),
    ])
    assertNoProblems(
      `The shared palette sheet page (${label}) emitted the wrong CSS`,
      sharedPaletteBuildCssProblems(shared.stylesheets.join('\n'), {
        palettes: names,
      }),
    )
    rows.push({
      label,
      count: names.length,
      today: cssTransferSize(today.stylesheets),
      shared: cssTransferSize(shared.stylesheets),
    })
  }
  for (const row of rows.filter((entry) => entry.count > 1)) {
    if (row.shared.gzipBytes >= row.today.gzipBytes) {
      throw new Error(
        `The shared palette sheet page for ${row.label} (${formatCssSize(row.shared)}) is not smaller than full sheets (${formatCssSize(row.today)})`,
      )
    }
  }
  console.log(
    'Vite + Vue shared palette sheet: generated acme, ocean, ember, and orchid with the packed defineTheme, checked every paletteCss stamp, rejected a stale one, and got the same themes from the browser entry; built palette-only pages with full sheets and with palettes/shared.css plus difference sheets.',
  )
  for (const row of rows) {
    console.log(
      `CSS size, palettes only, ${row.label}: full sheets ${formatCssSize(row.today)}; shared + difference sheets ${formatCssSize(row.shared)}`,
    )
  }
}

/**
 * Follow the packed skill for app builders to the letter: write the files that
 * it shows into an app that has only the packed packages, check their types,
 * build them, and use the form.
 *
 * @param {string} app Installed Vite consumer.
 * @param {string} mcpTarball
 */
async function checkSkillApp(app, mcpTarball) {
  const skill = execFileSync(
    'tar',
    ['-xzOf', basename(mcpTarball), `package/${PUBLISHED_SKILL_PATH}`],
    { cwd: dirname(mcpTarball), encoding: 'utf8' },
  )
  const { 'index.html': html = '', ...sources } = skillFiles(skill)
  const project = join(app, 'skill')
  for (const [path, content] of Object.entries(sources)) {
    await mkdir(dirname(join(project, path)), { recursive: true })
    await writeFile(join(project, path), content)
  }
  // The text shows the `<html>` element only; the rest is what Vite creates.
  const page = html.replace(
    '></html>',
    `>
  <head>
    <meta charset="UTF-8" />
    <title>GhostVue packed consumer (skill)</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/skill/src/main.ts"></script>
  </body>
</html>`,
  )
  await writeFile(join(app, 'skill.html'), `<!doctype html>\n${page}`)
  await writeFile(
    join(project, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'Bundler',
        target: 'ESNext',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: ['vite/client'],
      },
      include: ['src'],
    }),
  )
  runTypeScript(project, 'vue-tsc/bin/vue-tsc.js')

  const { outDir, stylesheets } = await buildViteVariant(app, 'skill')
  assertNoProblems(
    'The app that the skill shows emitted incomplete theme CSS',
    themedBuildCssProblems(stylesheets.join('\n'), { flagship: 'calm' }),
  )
  assertNoProblems(
    'The app that the skill shows does not work',
    viteSkillMountProblems(mountViteVariant(app, [outDir, 'skill.html'])),
  )
  console.log(
    'Skill for agents: the app in the packed SKILL.md type-checked and built with the packed packages; its form stopped an empty submit, showed the server error on the field, and sent the corrected address.',
  )
}

const studioDirectory = join(root, 'apps/docs/.vitepress/theme/theme-studio')

/**
 * Export a theme as Theme Studio does, but with the packed `defineTheme`.
 *
 * @param {string} app Installed consumer with `@ghostvue/themes`.
 */
async function exportStudioTheme(app) {
  /** @param {string} file */
  const load = async (file) =>
    (await runnerImport(join(studioDirectory, file), { configFile: false }))
      .module
  const formats = await load('files/theme-file.ts')
  const { readTheme } = await load('files/read-theme.ts')
  const { setupSteps } = await load('files/app-setup.ts')
  const { generateTheme } = await load('generate-theme.ts')
  const packedThemes = join(app, 'node_modules/@ghostvue/themes')
  const { version } = JSON.parse(
    await readFile(join(packedThemes, 'package.json'), 'utf8'),
  )
  const { defineTheme } = await import(
    pathToFileURL(join(packedThemes, 'dist/define.js')).href
  )
  const settings = {
    name: 'studio-theme',
    primary: '#0f766e',
    neutralTint: 'none',
    status: { danger: '#be123c' },
    roundness: 0.35,
    density: 'compact',
    fontFamily: '"End */ of Comment", system-ui, sans-serif',
    overrides: { 'surface.bg': { light: '#fffdf8', dark: '#12100c' } },
  }
  const { css, paletteCss } = defineTheme(settings)
  return {
    formats,
    theme: { settings, css, paletteCss, version },
    /** @param {string} text */
    reopen: (text) =>
      readTheme(text, async (/** @type {typeof settings} */ input) =>
        generateTheme(defineTheme, input),
      ),
    /** @param {'vite' | 'nuxt'} kind */
    steps: (kind) => setupSteps(kind, settings),
  }
}

/**
 * Use a theme from Theme Studio as its export dialog says: the stylesheet in an
 * app that has only the packed packages, the script in Node, and every format
 * read back.
 *
 * @param {string} app Installed Vite consumer.
 */
async function checkStudioTheme(app) {
  const { formats, theme, reopen, steps } = await exportStudioTheme(app)
  const { toCssFile, toJsonFile, toLink, toPaletteFile, toScript } = formats
  const { settings, css } = theme

  const project = join(app, 'studio')
  await mkdir(join(project, 'src'), { recursive: true })
  const [main, html] = steps('vite')
  await writeFile(
    join(project, 'src', `${settings.name}.css`),
    toCssFile(theme),
  )
  await writeFile(join(project, main.file), `${main.code}\n`)
  await writeFile(
    join(app, 'studio.html'),
    `<!doctype html>
${html.code}
  <head>
    <meta charset="UTF-8" />
    <title>GhostVue packed consumer (Theme Studio)</title>
    <script type="module" src="/studio/${main.file}"></script>
  </head>
</html>
`,
  )
  const { stylesheets } = await buildViteVariant(app, 'studio')

  // The script finds its package from where it is, and writes to `src`.
  await writeFile(join(project, 'theme.mjs'), toScript(settings, 'src'))
  execFileSync(process.execPath, ['theme.mjs'], { cwd: project })
  const written = await readFile(
    join(project, 'src', `${settings.name}.css`),
    'utf8',
  )

  /** @type {Record<string, boolean>} */
  const reopened = {}
  for (const [format, text] of Object.entries({
    CSS: toCssFile(theme),
    'smaller CSS': toPaletteFile(theme),
    JSON: toJsonFile(settings),
    link: toLink(settings, 'https://ghostvue.dev/themes/studio'),
  })) {
    const read = await reopen(text)
    reopened[format] =
      isDeepStrictEqual(read.settings, settings) && read.leftOut.length === 0
  }
  assertNoProblems(
    'The app with a theme from Theme Studio is wrong',
    studioThemeProblems(stylesheets.join('\n'), {
      name: settings.name,
      script: written === css,
      reopened,
    }),
  )
  console.log(
    `Theme Studio: the exported stylesheet built into an app with the packed packages as the export dialog says; the exported script wrote the same CSS; ${Object.keys(reopened).join(', ')} came back with the same settings.`,
  )
}

/**
 * @param {string} temporary
 * @param {Record<string, string>} tarballs
 * @param {Record<string, string>} pins
 * @param {string} serverAnswers
 */
async function checkViteApp(temporary, tarballs, pins, serverAnswers) {
  const app = await installConsumer(
    temporary,
    viteAppFixture,
    {
      // On npm this arrives with `@ghostvue/vue`.
      '@ghostvue/core': `file:${tarballs['@ghostvue/core']}`,
      '@ghostvue/vue': `file:${tarballs['@ghostvue/vue']}`,
      '@ghostvue/themes': `file:${tarballs['@ghostvue/themes']}`,
      vue: pins.vue,
      vite: pins.vite,
      '@vitejs/plugin-vue': pins['@vitejs/plugin-vue'],
      jsdom: pins.jsdom,
    },
    vuePrereleaseOverrides(pins),
  )

  const allIn = await buildViteVariant(app, 'all-in')
  assertNoProblems(
    'The Vite consumer production build emitted incomplete theme CSS',
    themedBuildCssProblems(allIn.stylesheets.join('\n'), { flagship: 'calm' }),
  )
  assertNoProblems(
    'The Vite consumer production build is missing 0.4.0 recipe rules',
    componentRecipeCssProblems(allIn.stylesheets.join('\n')),
  )
  assertNoProblems(
    'Mounting the packed Vite + Vue consumer failed',
    viteAppMountProblems(mountViteVariant(app, [])),
  )
  // Guard the opt-in absence checks: every class they look for must exist in
  // the all-in CSS built from the same tarball.
  assertNoProblems(
    'The opt-in recipe classes are missing from the all-in build',
    optInBuildCssProblems(allIn.stylesheets.join('\n'), {
      flagship: 'calm',
      recipes: [...optInRecipes, ...optInAbsentRecipes],
      absentRecipes: [],
    }).filter((problem) => !problem.startsWith('default palette')),
  )

  const optIn = await buildViteVariant(app, 'opt-in')
  assertNoProblems(
    'The opt-in theme CSS production build emitted the wrong CSS',
    optInBuildCssProblems(optIn.stylesheets.join('\n'), {
      flagship: 'calm',
      recipes: optInRecipes,
      absentRecipes: optInAbsentRecipes,
    }),
  )
  assertNoProblems(
    'Mounting the packed opt-in theme CSS page failed',
    viteOptInMountProblems(
      mountViteVariant(app, [optIn.outDir, 'opt-in.html']),
    ),
  )

  // Both pages come from the same fixture, toolchain, and calm palette, so
  // the difference is what the all-in stylesheet costs over the opt-in path.
  const allInSize = cssTransferSize(allIn.stylesheets)
  const optInSize = cssTransferSize(optIn.stylesheets)
  if (optInSize.gzipBytes >= allInSize.gzipBytes) {
    throw new Error(
      `The opt-in theme CSS (${formatCssSize(optInSize)}) is not smaller than the all-in import (${formatCssSize(allInSize)})`,
    )
  }
  console.log(
    'Vite + Vue consumer: production build of the documented setup emitted @layer ghostvue-theme base and calm CSS; mounted Field, Input, Select, Dialog, Drawer, and Toast in jsdom; submitted and reset CheckboxGroup, bare-multiple Select, fieldset, and input group forms; edited a DataGrid estimate that re-sorts with focus following the row, and Shift+clicked a two-column DataTable sort; drove the 0.4.0 Listbox, Stepper, choice cards, stick-to-bottom chat log, code block Copy, sizes, tones, and a DatePicker range error in GhostForm; built, applied, saved, restored, and repaired a 0.5.0 GhostQueryBuilder filter with every value editor and a custom one; scrolled 0.6.0 virtualized DataTable presets over 10,000 local rows (keeping a focused row) and a 5,000-row server page; dragged a GhostGantt edge to the same request as Edit dates, with Escape canceling a drag; dragged a 0.7.0 GhostBoard card between columns with pointer drag on by default (Escape canceling a drag), moved focus down a vertical ToggleGroup, submitted a required multiple Combobox in a Field, and tabbed out of a portaled Popover to the control after its trigger; switched a 0.8.0 GhostNavigationShell between its rail and drawer, rendered a GhostDiff and two GhostIcons, drilled into a GhostBarChart and read its values table, kept HoverCard and Tooltip link triggers as links, and clicked a drop-only file dropzone without opening the picker; and signed in with a 0.9.0 GhostPinInput, sent a prompt and stopped its reply, read a GhostPieChart, and ran a saved filter with @ghostvue/core/query.',
  )
  console.log(
    'Vite + Vue opt-in theme CSS: calm palette, base, and button/dialog/field/input recipes only; no default palette or unrelated recipes; mounted Field, Input, Button, and a portaled Dialog under the <html> palette host in jsdom.',
  )
  console.log(
    `CSS size, all-in @ghostvue/themes + calm.css: ${formatCssSize(allInSize)}`,
  )
  console.log(
    `CSS size, opt-in calm.css + base.css + 4 recipes: ${formatCssSize(optInSize)}`,
  )
  await checkSkillApp(app, tarballs['@ghostvue/mcp'] ?? '')
  await checkStudioTheme(app)
  await checkSharedPalettePages(app)
  await checkVueExports(app, serverAnswers)
}

/**
 * Start the Nitro server of a Nuxt build on a free port and fetch `/`.
 *
 * @param {string} app
 * @returns {Promise<string>}
 */
async function fetchNuxtPage(app) {
  const server = spawn(
    process.execPath,
    [join(app, '.output', 'server', 'index.mjs')],
    {
      cwd: app,
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0', NITRO_PORT: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  let stderr = ''
  server.stderr.setEncoding('utf8')
  server.stderr.on('data', (chunk) => (stderr += chunk))
  try {
    const url = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Nuxt server did not start:\n${stderr}`))
      }, 30_000)
      server.once('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Nuxt server exited with ${String(code)}:\n${stderr}`))
      })
      createInterface({ input: server.stdout }).on('line', (line) => {
        const match = /https?:\/\/[^\s]+/.exec(line)
        if (match) {
          clearTimeout(timer)
          resolve(match[0])
        }
      })
    })
    // Loopback only; Node's fetch ignores proxy variables unless told not to.
    const response = await fetch(String(url))
    if (!response.ok) {
      throw new Error(`GET ${String(url)} returned ${String(response.status)}`)
    }
    return await response.text()
  } finally {
    server.kill()
  }
}

/**
 * @param {string} app
 * @param {'headless' | 'themed'} variant
 */
async function readNuxtAutoImports(app, variant) {
  const buildDir = join(app, '.nuxt', variant)
  return {
    components: nuxtComponentSources(
      await readFile(join(buildDir, 'components.d.ts'), 'utf8'),
    ),
    imports: nuxtImportSources(
      await readFile(join(buildDir, 'imports.d.ts'), 'utf8'),
    ),
  }
}

/**
 * @param {string} temporary
 * @param {Record<string, string>} tarballs
 * @param {Record<string, string>} pins
 */
async function checkNuxtApp(temporary, tarballs, pins) {
  const app = await installConsumer(
    temporary,
    'nuxt-app',
    {
      '@ghostvue/core': `file:${tarballs['@ghostvue/core']}`,
      '@ghostvue/nuxt': `file:${tarballs['@ghostvue/nuxt']}`,
      '@ghostvue/vue': `file:${tarballs['@ghostvue/vue']}`,
      '@ghostvue/themes': `file:${tarballs['@ghostvue/themes']}`,
      nuxt: pins.nuxt,
      vue: pins.vue,
    },
    {
      // Nothing installs `@vitejs/devtools`; it is an optional peer twice.
      // `@nuxt/devtools` accepts `*` (latest 0.9.x) while Vite 8 accepts only
      // `^0.7.1 || ^0.8.0`, and npm 10's arborist crashes on that optional
      // peer conflict ("Cannot read properties of null (reading 'edgesOut')")
      // instead of skipping it. npm 11 resolves it. Holding the peer on the
      // range Vite accepts keeps the install on the npm that ships with
      // Node 22. Drop this once Vite accepts 0.9 or CI runs npm 11.
      '@vitejs/devtools': '0.8.3',
      ...vuePrereleaseOverrides(pins),
    },
  )
  const nuxtBin = 'node_modules/nuxt/bin/nuxt.mjs'
  const env = { ...process.env, NUXT_TELEMETRY_DISABLED: '1' }

  runConsumerBin(app, nuxtBin, ['build'], {
    ...env,
    GHOSTVUE_SMOKE_VARIANT: 'headless',
  })
  assertNoProblems(
    'The headless @ghostvue/nuxt consumer generated wrong auto-imports',
    nuxtAutoImportProblems({
      ...(await readNuxtAutoImports(app, 'headless')),
      componentPackage: '@ghostvue/vue',
    }),
  )
  assertNoProblems(
    'The headless @ghostvue/nuxt consumer rendered wrong HTML',
    nuxtPageProblems(await fetchNuxtPage(app)),
  )

  runConsumerBin(app, nuxtBin, ['prepare'], {
    ...env,
    GHOSTVUE_SMOKE_VARIANT: 'themed',
  })
  assertNoProblems(
    'The themed @ghostvue/nuxt consumer generated wrong auto-imports',
    nuxtAutoImportProblems({
      ...(await readNuxtAutoImports(app, 'themed')),
      componentPackage: '@ghostvue/themes',
    }),
  )
  console.log(
    'Nuxt consumer: headless auto-imports built and server-rendered; themed opt-in resolves to @ghostvue/themes.',
  )

  // Last, because the shown configuration takes the place of the fixture's.
  const { formats, theme, steps } = await exportStudioTheme(app)
  const [config] = steps('nuxt')
  await rm(join(app, 'nuxt.config.js'))
  await writeFile(join(app, config.file), `${config.code}\n`)
  await mkdir(join(app, 'app/assets'))
  await writeFile(
    join(app, 'app/assets', `${theme.settings.name}.css`),
    formats.toCssFile(theme),
  )
  runConsumerBin(app, nuxtBin, ['build'], env)
  const assets = join(app, '.output/public/_nuxt')
  const stylesheets = (await readdir(assets)).filter((file) =>
    file.endsWith('.css'),
  )
  assertNoProblems(
    'The Nuxt app with a theme from Theme Studio is wrong',
    studioNuxtProblems(
      {
        html: await fetchNuxtPage(app),
        css: (
          await Promise.all(
            stylesheets.map((file) => readFile(join(assets, file), 'utf8')),
          )
        ).join('\n'),
      },
      theme.settings.name,
    ),
  )
  console.log(
    'Theme Studio: the exported stylesheet and the configuration that the export dialog shows built and server-rendered a themed Nuxt app.',
  )
}

/**
 * @param {string} temporary
 * @param {Record<string, string>} tarballs
 * @param {Record<string, string>} pins
 */
async function checkEslintConsumer(temporary, tarballs, pins) {
  const project = await installConsumer(temporary, 'eslint', {
    '@ghostvue/eslint-plugin': `file:${tarballs['@ghostvue/eslint-plugin']}`,
    eslint: pins.eslint,
    'vue-eslint-parser': pins['vue-eslint-parser'],
  })
  let output
  try {
    output = runConsumerBin(project, 'node_modules/eslint/bin/eslint.js', [
      '--format',
      'json',
      'src',
    ])
  } catch (error) {
    // Exit code 1 means lint errors were found, which Invalid.vue must have.
    const failure =
      /** @type {{ status?: number, stdout?: string, stderr?: string }} */ (
        error
      )
    if (failure.status !== 1 || !failure.stdout) {
      throw new Error(`ESLint failed to run:\n${String(failure.stderr)}`, {
        cause: error,
      })
    }
    output = failure.stdout
  }
  assertNoProblems(
    'The packed @ghostvue/eslint-plugin consumer reported wrong results',
    eslintConsumerProblems(JSON.parse(output)),
  )
  console.log(
    'ESLint consumer: invalid Ghost* usage flagged by all three rules; valid usage passes.',
  )
}

/** @param {string[]} argv */
async function main(argv) {
  /** @type {ConsumerPackedOptions} */
  let options
  try {
    options = parseConsumerPackedArgs(argv)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 2
    return
  }
  const { keep } = options
  if (keep !== null) {
    try {
      await prepareKeepDirectory(keep)
    } catch (error) {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
      return
    }
  }
  // A kept directory holds the tarballs too (`pack/`), so the consumer's
  // `file:` dependencies still resolve if it is reinstalled there later.
  const temporary =
    keep ?? (await mkdtemp(join(tmpdir(), 'ghostvue-consumer-packed-')))
  try {
    const missing = builtArtifactMarkers.filter(
      (relative) => !existsSync(join(root, relative)),
    )
    if (missing.length > 0) {
      if (!options.ensureBuilt) {
        throw new Error(
          `Publishable packages are not built (${missing.join(', ')}). Run \`pnpm build\` first.`,
        )
      }
      ensureWorkspaceBuilt({
        root,
        isBuilt: () =>
          builtArtifactMarkers.every((relative) =>
            existsSync(join(root, relative)),
          ),
        build: () => {
          buildWorkspaceForSmoke(root)
        },
      })
    }

    const tarballs = await packGhostvueTarballs(
      join(temporary, 'pack'),
      publishableWorkspacePackages.map(({ directory }) => directory),
    )
    const pins = await consumerDependencyPins(root)

    const serverAnswers = await checkCoreConsumer(temporary, tarballs)
    await checkViteApp(temporary, tarballs, pins, serverAnswers)
    if (options.only === 'vite') {
      console.log(
        'Packed server and Vite consumer smoke passed; Nuxt and ESLint consumers skipped. Nothing was published.',
      )
      return
    }
    await checkNuxtApp(temporary, tarballs, pins)
    await checkEslintConsumer(temporary, tarballs, pins)
    console.log('Packed consumer smoke passed. Nothing was published.')
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  } finally {
    if (keep === null) {
      await rm(temporary, { recursive: true, force: true })
    } else {
      reportKeptConsumer(keep)
    }
  }
}

/**
 * Print where a `--keep` run left its files and how to iterate there. Runs
 * after a pass or a failure, so a failing mount can be debugged in place.
 *
 * @param {string} keep
 */
function reportKeptConsumer(keep) {
  const app = join(keep, viteAppFixture)
  if (!existsSync(join(app, 'node_modules', 'vite'))) {
    console.error(
      `Kept ${keep}, but the Vite consumer was not installed there. Fix the error above, then rerun with a new or empty --keep directory.`,
    )
    return
  }
  console.log(
    [
      `Kept the installed Vite consumer in ${app}`,
      'Copy changed fixture files in from the repository root:',
      `  cp -R tests/fixtures/consumer-packed/${viteAppFixture}/. ${JSON.stringify(app)}/`,
      'Then rebuild and mount the all-in and opt-in pages there:',
      ...viteRerunCommands(app).map((command) => `  ${command}`),
    ].join('\n'),
  )
}

// Importing the module (for `parseConsumerPackedArgs`) must not run the smoke.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main(process.argv.slice(2))
}
