import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import type { UserConfig } from 'vitepress'

type VitePressPluginOption = NonNullable<
  NonNullable<UserConfig['vite']>['plugins']
>[number]

/** The parts of an ES module syntax tree this plugin reads. */
export interface ParsedModule {
  body: ModuleStatement[]
}

interface ModuleStatement {
  type: string
  start: number
  end: number
  source?: { value?: unknown } | null
  specifiers?: {
    type: string
    imported?: { name?: string }
    local: { name?: string }
    exported?: { name?: string }
  }[]
}

/** Where a package's exported value is defined. */
interface SourceExport {
  /** Name inside `file`: `default` for a Vue file. */
  name: string
  /** A path, or another package whose value this one passes on. */
  file: string
}

/** For each package, the source file behind every value it exports. */
type PackageExports = ReadonlyMap<string, ReadonlyMap<string, SourceExport>>

/**
 * Read which file each value of a generated entry comes from. The entry only
 * holds `export { … } from '…'` statements, and types are left out because
 * they are gone by the time the docs are bundled.
 */
export function readEntryExports(
  entry: string,
  source = readFileSync(entry, 'utf8'),
): Map<string, SourceExport> {
  const exports = new Map<string, SourceExport>()
  for (const [, names = '', from = ''] of source.matchAll(
    /^export \{([^}]*)\} from '([^']+)'/gm,
  )) {
    for (const specifier of names.split(',')) {
      const match = /^\s*(\w+)(?:\s+as\s+(\w+))?\s*$/.exec(specifier)
      if (!match?.[1]) continue
      exports.set(match[2] ?? match[1], {
        name: match[1],
        file: from.startsWith('.') ? resolve(dirname(entry), from) : from,
      })
    }
  }
  return exports
}

/** The file that defines a value, also when a package passes it on. */
export function findSourceExport(
  packages: PackageExports,
  packageName: string,
  name: string,
): SourceExport | undefined {
  const source = packages.get(packageName)?.get(name)
  return source && packages.has(source.file)
    ? findSourceExport(packages, source.file, source.name)
    : source
}

/**
 * Point each named import from a package at the file that defines it. Returns
 * null when nothing changes. An import this cannot follow (a namespace import,
 * or a name the entry does not list) stays as it is, which is correct but
 * pulls the whole package in again. Every other line keeps its number, so
 * stack traces and coverage still point at the right one.
 *
 * `packageOf` names the package behind an import path, for code that reaches
 * an entry by its file.
 */
export function importFromSourceFiles(
  code: string,
  packages: PackageExports,
  parse: (code: string) => ParsedModule,
  packageOf: (path: string) => string = (path) => path,
): string | null {
  let result = ''
  let copied = 0
  for (const statement of parse(code).body) {
    const packageName = packageOf(String(statement.source?.value))
    if (!packages.has(packageName) || !statement.specifiers?.length) continue

    const lines = statement.specifiers.map((specifier) => {
      const reexport = specifier.type === 'ExportSpecifier'
      const from = reexport ? specifier.local : specifier.imported
      const to = reexport ? specifier.exported : specifier.local
      const source =
        from?.name && findSourceExport(packages, packageName, from.name)
      if (!source || !to?.name) return null
      const keyword = reexport ? 'export' : 'import'
      return `${keyword} { ${source.name} as ${to.name} } from ${JSON.stringify(source.file)};`
    })
    if (lines.includes(null)) continue

    const lineBreaks = code
      .slice(statement.start, statement.end)
      .replaceAll(/[^\n]/g, '')
    result += code.slice(copied, statement.start) + lines.join(' ') + lineBreaks
    copied = statement.end
  }
  return copied === 0 ? null : result + code.slice(copied)
}

/**
 * Keep components that the docs shell does not use out of the shared chunk.
 *
 * VitePress puts every module that the theme reaches through static imports in
 * one `theme` chunk, which every page downloads. It follows imports between
 * files, not the names they use, so one button imported from a package's entry
 * reaches every component. Importing from the defining file instead leaves
 * only what the shell uses, and each example then brings its own components.
 *
 * Build only: the dev server loads files one by one and has no such chunk.
 */
export function directPackageImportsPlugin(
  entries: Record<string, string>,
): VitePressPluginOption {
  const packages: PackageExports = new Map(
    Object.entries(entries).map(([name, entry]) => [
      name,
      readEntryExports(entry),
    ]),
  )
  return {
    name: 'ghost-docs-direct-package-imports',
    apply: 'build',
    // After Vue files and TypeScript have become plain modules.
    enforce: 'post',
    transform(code, id) {
      if (id.includes('/node_modules/') || !code.includes('@ghostvue/')) {
        return null
      }
      const next = importFromSourceFiles(
        code,
        packages,
        (source) => this.parse(source) as unknown as ParsedModule,
      )
      return next === null ? null : { code: next, map: null }
    },
  }
}
