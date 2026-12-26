/**
 * Installs packed workspace tarballs into an isolated consumer and imports
 * `@ghostvue/themes/components` with plain Node: no bundler, no loader hooks,
 * no `build.transpile`. A server that keeps the package external resolves it
 * this way, so every relative import in the packed `dist` must name its file.
 *
 * The same consumer compares every component of `@ghostvue/vue` with both
 * themed entry points, so the import table in docs/getting-started.md states
 * what the published packages do.
 */
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import ts from 'typescript'

import { readThemesCoverage } from './lib/component-registries.js'
import { execPackageManagerSync } from './lib/package-manager.js'
import { buildWorkspaceForSmoke } from './lib/smoke-build.js'
import { themesCoverage } from './lib/themes-coverage.js'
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

/** Public names that `@ghostvue/themes` shares beside its shared components. */
const sharedNames = {
  values: ['dataTableSpacerKeys', 'useGhostForm'],
  types: [
    'DataTableRowHeightMode',
    'DataTableScrollAlign',
    'DataTableScrollToOffsetOptions',
    'DataTableScrollToRowOptions',
    'DataTableSpacerKey',
    'DataTableSpacerKeys',
    'DataTableVirtualItem',
    'DataTableVirtualRange',
    'DataTableVirtualRowItem',
    'DataTableVirtualSpacerItem',
    'GhostDataTableViewportExposed',
    'GhostDataTableViewportProps',
    'GhostDataTableViewportSlotProps',
    'GhostDataTableViewportSlots',
    'GhostFormEmits',
    'GhostFormExposed',
    'GhostFormInvalidPayload',
    'GhostFormProps',
    'GhostFormSlotProps',
    'GhostFormSubmitPayload',
    'GhostFormSubmitResult',
    'GhostFormValidateResult',
    'GhostFormValidateTrigger',
    'GhostTableCaptionExposed',
    'GhostTableCaptionProps',
    'GhostTableCellExposed',
    'GhostTableCellProps',
    'GhostTableHeaderCellExposed',
    'GhostTableHeaderCellProps',
    'GhostTableHeaderScope',
    'GhostTableRowExposed',
    'GhostTableRowProps',
    'GhostTableSectionExposed',
    'GhostTableSectionProps',
    'GhostTooltipProviderProps',
    'StandardSchemaV1',
    'UseGhostFormOptions',
    'UseGhostFormReturn',
  ],
}

/** Server-rendered: the shared parts of a themed table, form and tooltip. */
const sharedPartsRender = `h(themed.GhostTooltipProvider, null, () =>
      h(themed.GhostForm, { values: {} }, () => [
        h(themed.GhostTable, null, () => [
          h(themed.GhostTableCaption, null, () => 'Invoices'),
          h(themed.GhostTableHead, null, () =>
            h(themed.GhostTableRow, null, () =>
              h(themed.GhostTableHeaderCell, { scope: 'col' }, () => 'Total'),
            ),
          ),
          h(themed.GhostTableBody, null, () =>
            h(themed.GhostTableRow, null, () =>
              h(themed.GhostTableCell, null, () => '12'),
            ),
          ),
          h(themed.GhostTableFoot, null, () =>
            h(themed.GhostTableRow, null, () =>
              h(themed.GhostTableCell, null, () => '12'),
            ),
          ),
        ]),
      ]),
    )`
const sharedPartsMarkup = [
  '<form',
  '<caption',
  '<thead',
  '<tbody',
  '<tfoot',
  '<th ',
  '<td ',
]

/**
 * Compare what the registry says about each component with the packed objects.
 *
 * @param {{ name: string, category: string }[]} coverage
 * @param {Record<string, 'wrapped' | 'shared' | 'not exported'>} actual
 */
export function packedCoverageProblems(coverage, actual) {
  const stated = new Map(
    coverage.map(({ name, category }) => [
      name,
      category === 'wrapped' || category === 'shared'
        ? category
        : 'not exported',
    ]),
  )
  return [...new Set([...stated.keys(), ...Object.keys(actual)])]
    .filter((name) => stated.get(name) !== actual[name])
    .map(
      (name) =>
        `${name}: the registry says ${stated.get(name) ?? 'nothing'}, the packed packages say ${actual[name] ?? 'nothing'}`,
    )
}

/**
 * Compile an import of every themed component, and of each helper and type that
 * comes with the shared ones, from both entry points.
 *
 * @param {string} consumerDir
 * @param {string[]} components
 */
async function packedImportErrors(consumerDir, components) {
  const file = join(consumerDir, 'imports.ts')
  const names = [
    ...components,
    ...sharedNames.values,
    ...sharedNames.types.map((name) => `type ${name}`),
  ].join(', ')
  await writeFile(
    file,
    `export { ${names} } from '@ghostvue/themes'
export * as components from './components-entry.js'
`,
  )
  await writeFile(
    join(consumerDir, 'components-entry.ts'),
    `export { ${names} } from '@ghostvue/themes/components'\n`,
  )
  const program = ts.createProgram([file], {
    strict: true,
    noEmit: true,
    // Declarations of dependencies are checked by the export gates.
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    types: [],
  })
  return ts
    .getPreEmitDiagnostics(program)
    .map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
    )
}

/**
 * @param {{ ensureBuilt?: boolean }} [options]
 * When `ensureBuilt` is true, runs `pnpm build` only if pack artifacts are missing.
 * @returns {Promise<{ html: string, exportCount: number, componentCount: number }>}
 */
export async function runThemesComponentsPackedSmoke(options = {}) {
  if (options.ensureBuilt && !ghostvuePackArtifactsPresent()) {
    ensureWorkspaceBuilt({
      root,
      isBuilt: ghostvuePackArtifactsPresent,
      build: () => {
        buildWorkspaceForSmoke(root)
      },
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

    const coverage = themesCoverage(await readThemesCoverage(root))
    const themedNames = coverage
      .filter(({ category }) => category === 'wrapped' || category === 'shared')
      .map(({ name }) => name)
    const importErrors = await packedImportErrors(consumerDir, themedNames)
    if (importErrors.length > 0) {
      throw new Error(
        `Packed @ghostvue/themes imports do not compile:\n${importErrors.join('\n')}`,
      )
    }

    // The main entry imports its stylesheet, which Node cannot load. An app's
    // bundler does that, so only this runner replaces CSS with an empty module.
    const comparer = join(consumerDir, 'compare.mjs')
    await writeFile(
      comparer,
      `import { registerHooks } from 'node:module'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import * as headless from '@ghostvue/vue'
import * as themed from '@ghostvue/themes/components'

registerHooks({
  load: (url, context, next) =>
    url.endsWith('.css')
      ? { format: 'module', source: '', shortCircuit: true }
      : next(url, context),
})
const main = await import('@ghostvue/themes')

const compare = (entry, name) =>
  entry[name] ? (entry[name] === headless[name] ? 'shared' : 'wrapped') : 'not exported'
const names = Object.keys(headless).filter((name) => /^Ghost[A-Z]/.test(name))
const read = (entry) => Object.fromEntries(names.map((name) => [name, compare(entry, name)]))
const html = await renderToString(createSSRApp({ render: () => ${sharedPartsRender} }))
const viewport = await renderToString(
  createSSRApp({
    render: () =>
      h(
        themed.GhostDataTable,
        {
          columns: [{ id: 'total', header: 'Total', accessorKey: 'total' }],
          data: [{ id: '1', total: 12 }],
          getRowId: (row) => row.id,
        },
        () => h(themed.GhostDataTableViewport, { rowHeight: 40, label: 'Invoices' }, () => 'rows'),
      ),
  }),
)
console.log(JSON.stringify({ html, viewport, main: read(main), components: read(themed) }))
`,
    )
    const compared = JSON.parse(
      execFileSync('node', [comparer], { cwd: consumerDir, encoding: 'utf8' }),
    )
    const problems = [
      ...packedCoverageProblems(coverage, compared.main),
      ...packedCoverageProblems(coverage, compared.components).map(
        (problem) => `/components: ${problem}`,
      ),
      ...sharedPartsMarkup
        .filter((tag) => !compared.html.includes(tag))
        .map((tag) => `the shared parts did not render ${tag}`),
      ...(compared.viewport.includes('rows')
        ? []
        : [`GhostDataTableViewport rendered ${compared.viewport}`]),
    ]
    if (problems.length > 0) {
      throw new Error(
        `Packed @ghostvue/themes does not match its coverage table:\n${problems.join('\n')}`,
      )
    }
    return { ...parsed, componentCount: coverage.length }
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
      `@ghostvue/themes/components packed smoke passed (${result.exportCount} exports, ${result.componentCount} components compared).`,
    )
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
