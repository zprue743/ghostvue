/**
 * The source files behind a public component: its own modules, the modules it
 * shares with others, and the theme stylesheets that style it.
 *
 * Modules are followed import by import from the name a package exports. A
 * barrel (a module that only re-exports) is followed for the imported names
 * alone, because the package entry points would otherwise tie every component
 * to every other. Type-only imports are left out, except the ones Vue compiles
 * into a component's props and events.
 */
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join, posix, relative } from 'node:path'

import ts from 'typescript'
import { compileScript, parse as parseSfc } from 'vue/compiler-sfc'

/** Appended to an import path without an extension, in this order. */
const RESOLVED_SUFFIXES = ['', '.ts', '/index.ts']

/** `import * as x`, `export *` and `import()` can reach every export. */
const EVERY_EXPORT = '*'

/**
 * @typedef {{
 *   specifier: string,
 *   names: readonly { imported: string, exported: string }[] | typeof EVERY_EXPORT,
 *   reexports: boolean,
 * }} Dependency
 */

/** @param {string} file @param {string} source */
function scriptOf(file, source) {
  if (!file.endsWith('.vue')) return source
  const { descriptor } = parseSfc(source, { filename: file, sourceMap: false })
  return [descriptor.script?.content, descriptor.scriptSetup?.content]
    .filter((content) => content !== undefined)
    .join('\n')
}

/**
 * Files whose types decide a component's props and events. `defineProps<Props>()`
 * becomes prop options, so `boolean` or `string` in `Props` changes behavior.
 *
 * @param {string} repositoryRoot
 * @param {string} file
 */
function compiledTypeFiles(repositoryRoot, file) {
  // The compiler looks imports up on disk, starting from this name.
  const filename = join(repositoryRoot, file)
  const { descriptor } = parseSfc(readFileSync(filename, 'utf8'), {
    filename,
    sourceMap: false,
  })
  if (!descriptor.scriptSetup) return []
  return (compileScript(descriptor, { id: file }).deps ?? [])
    .map((path) =>
      relative(realpathSync(repositoryRoot), realpathSync(path)).replaceAll(
        '\\',
        '/',
      ),
    )
    .filter((path) => path.startsWith('packages/'))
}

/** Entry points name every component, so a change there says nothing. */
const PACKAGE_ENTRY =
  /^packages\/[^/]+\/src\/(?:index\.ts|components\.ts|\.registries\/.+)$/u

/** @param {ts.NodeArray<ts.ImportSpecifier | ts.ExportSpecifier>} elements */
function runtimeNames(elements) {
  return elements
    .filter((element) => !element.isTypeOnly)
    .map((element) => ({
      imported: (element.propertyName ?? element.name).text,
      exported: element.name.text,
    }))
}

/** @param {ts.ImportDeclaration} statement */
function importedNames({ importClause: clause }) {
  // `import './x.css'` runs the whole module.
  if (!clause) return EVERY_EXPORT
  if (clause.phaseModifier === ts.SyntaxKind.TypeKeyword) return []
  const names = clause.name
    ? [{ imported: 'default', exported: clause.name.text }]
    : []
  if (!clause.namedBindings) return names
  if (ts.isNamespaceImport(clause.namedBindings)) return EVERY_EXPORT
  return [...names, ...runtimeNames(clause.namedBindings.elements)]
}

/** @param {ts.ExportDeclaration} statement */
function reexportedNames({ isTypeOnly, exportClause }) {
  if (isTypeOnly) return []
  if (!exportClause || ts.isNamespaceExport(exportClause)) return EVERY_EXPORT
  return runtimeNames(exportClause.elements)
}

/**
 * What a module loads, and whether it is a barrel.
 *
 * @param {string} file
 * @param {string} source
 */
function readModule(file, source) {
  const parsed = ts.createSourceFile(
    `${file}.ts`,
    scriptOf(file, source),
    ts.ScriptTarget.Latest,
    false,
  )
  /** @type {Dependency[]} */
  const dependencies = []
  let isBarrel = parsed.statements.length > 0
  /** @param {ts.Node} node */
  const findDynamicImports = (node) => {
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      dependencies.push({
        specifier: node.arguments[0].text,
        names: EVERY_EXPORT,
        reexports: false,
      })
    ts.forEachChild(node, findDynamicImports)
  }
  for (const statement of parsed.statements) {
    const reexports =
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier !== undefined
    // `import './default.css'` next to re-exports still makes a barrel. That
    // stylesheet holds every component, so a barrel's names do not lead to it.
    const loadsStyles =
      ts.isImportDeclaration(statement) && !statement.importClause
    if (!reexports && !loadsStyles) isBarrel = false
    if (reexports || ts.isImportDeclaration(statement)) {
      const { moduleSpecifier } = statement
      if (!moduleSpecifier || !ts.isStringLiteral(moduleSpecifier)) continue
      const names = ts.isImportDeclaration(statement)
        ? importedNames(statement)
        : reexportedNames(statement)
      if (names.length > 0)
        dependencies.push({ specifier: moduleSpecifier.text, names, reexports })
      continue
    }
    findDynamicImports(statement)
  }
  return { isBarrel, dependencies }
}

/**
 * Follows imports inside one checkout. Every file is read once.
 *
 * @param {string} repositoryRoot
 */
export function createSourceGraph(repositoryRoot) {
  /** @type {Map<string, ReturnType<typeof readModule>>} */
  const modules = new Map()
  /** @param {string} file */
  const moduleOf = (file) => {
    let module = modules.get(file)
    if (!module) {
      module = readModule(
        file,
        readFileSync(join(repositoryRoot, file), 'utf8'),
      )
      modules.set(file, module)
    }
    return module
  }

  /** @type {Map<string, string[]>} */
  const typeFilesByComponent = new Map()
  /** @param {string} file */
  const typeFilesOf = (file) => {
    let found = typeFilesByComponent.get(file)
    if (!found) {
      found = compiledTypeFiles(repositoryRoot, file)
      typeFilesByComponent.set(file, found)
    }
    return found
  }

  /**
   * Repository path of an import, or `undefined` for an npm dependency.
   *
   * @param {string} specifier
   * @param {string} importer
   */
  const resolve = (specifier, importer) => {
    const workspace = /^@ghostvue\/([a-z-]+)(?:\/(.+))?$/u.exec(specifier)
    if (!workspace && !specifier.startsWith('.')) return undefined
    const target = workspace
      ? `packages/${workspace[1]}/src/${workspace[2] ?? 'index'}`
      : posix.join(posix.dirname(importer), specifier)
    for (const base of [target, target.replace(/\.js$/u, '.ts')])
      for (const suffix of RESOLVED_SUFFIXES) {
        const path = `${base}${suffix}`
        if (
          statSync(join(repositoryRoot, path), {
            throwIfNoEntry: false,
          })?.isFile()
        )
          return path
      }
    // A silent miss would report a changed component as unchanged.
    throw new Error(`${importer}: cannot find ${specifier}`)
  }

  /**
   * Files that define `name`, seen from `file`, with the barrels on the way: a
   * barrel can start to export something else under the same name.
   *
   * @param {string} file
   * @param {string} name
   * @returns {string[]}
   */
  const definitionsOf = (file, name) => {
    if (!/\.(?:ts|vue)$/u.test(file)) return [file]
    const { isBarrel, dependencies } = moduleOf(file)
    if (!isBarrel) return [file]
    const found = dependencies.flatMap(({ specifier, names, reexports }) => {
      if (!reexports) return []
      const target = resolve(specifier, file)
      if (target === undefined) return []
      if (names === EVERY_EXPORT) return definitionsOf(target, name)
      return names
        .filter(({ exported }) => name === EVERY_EXPORT || exported === name)
        .flatMap(({ imported }) => definitionsOf(target, imported))
    })
    return found.length === 0 || PACKAGE_ENTRY.test(file)
      ? found
      : [file, ...found]
  }

  /**
   * Every file loaded by the named components of a package. A name the package
   * does not have adds nothing: not every part has a themed wrapper.
   *
   * @param {string} packageName
   * @param {readonly string[]} names
   */
  const filesOf = (packageName, names) => {
    const entry = `packages/${packageName.replace('@ghostvue/', '')}/src/index.ts`
    const files = new Set()
    const typeFiles = new Set()
    const queue = names.flatMap((name) => {
      const found = definitionsOf(entry, name)
      if (found.length > 0) return found
      // A part can have a manifest without being exported on its own.
      const internal = posix.join(posix.dirname(entry), `${name}.vue`)
      return existsSync(join(repositoryRoot, internal)) ? [internal] : []
    })
    for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
      if (files.has(file)) continue
      files.add(file)
      if (!/\.(?:ts|vue)$/u.test(file)) continue
      if (file.endsWith('.vue'))
        for (const typeFile of typeFilesOf(file)) typeFiles.add(typeFile)
      // The definitions it leads to are in the queue already.
      if (moduleOf(file).isBarrel) continue
      for (const { specifier, names: imported } of moduleOf(file)
        .dependencies) {
        const target = resolve(specifier, file)
        if (target === undefined) continue
        for (const { imported: name } of imported === EVERY_EXPORT
          ? [{ imported: EVERY_EXPORT }]
          : imported)
          queue.push(...definitionsOf(target, name))
      }
    }
    // Only the types of these files count, not what they import.
    return new Set([...files, ...typeFiles])
  }

  return { filesOf }
}
