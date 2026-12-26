/**
 * Public components and composables of a package, read from its TypeScript
 * entry.
 *
 * The collection published as `<package>/manifest.json` lists them, so a tool
 * learns where to import a component from, and the arguments and the result of
 * `useGhostDialog`, without opening a source file. The entry can be the source module or the built declarations:
 * the build reads the first, and `pnpm published-exports` compares the result
 * with the second.
 *
 * Contract: docs/architecture/component-manifest.md#composables
 */
import { dirname, sep } from 'node:path'

import ts from 'typescript'

const COMPONENT = /^Ghost[A-Z]/
const COMPOSABLE = /^use[A-Z]/
/** Members of a result that only the parts of the component use. */
const isPrivate = (name) => name.startsWith('_')

const TYPE_FLAGS =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope

const COMPILER_OPTIONS = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  types: [],
}

const printer = ts.createPrinter({ removeComments: true })

const oneLine = (text) =>
  text
    .replaceAll(/\s+/g, ' ')
    .replaceAll('[ ', '[')
    .replaceAll(' ]', ']')
    .trim()

/** Code units, so the published order does not depend on the machine. */
const compareNames = (left, right) =>
  left.name < right.name ? -1 : left.name > right.name ? 1 : 0

const isTypeOnlyExport = (symbol) =>
  symbol.declarations?.some(
    (declaration) =>
      ts.isExportSpecifier(declaration) &&
      (declaration.isTypeOnly || declaration.parent.parent.isTypeOnly),
  ) ?? false

class EntryReader {
  constructor(entry) {
    this.program = ts.createProgram([entry], COMPILER_OPTIONS)
    this.checker = this.program.getTypeChecker()
    this.source = this.program.getSourceFile(entry)
    if (!this.source) throw new Error(`${entry} does not exist`)
  }

  /** Exports in code-unit order, with the symbol an alias stands for. */
  exports() {
    return this.checker
      .getExportsOfModule(this.checker.getSymbolAtLocation(this.source))
      .map((exported) => ({
        name: exported.name,
        exported,
        target:
          exported.flags & ts.SymbolFlags.Alias
            ? this.checker.getAliasedSymbol(exported)
            : exported,
      }))
      .sort(compareNames)
  }

  /** Component names. A name this package shares from another one counts. */
  componentNames() {
    return this.exports()
      .filter(
        ({ name, exported, target }) =>
          COMPONENT.test(name) &&
          !isTypeOnlyExport(exported) &&
          // A `.vue` file or a package that is not built has no declarations.
          (!target.declarations || target.flags & ts.SymbolFlags.Value),
      )
      .map(({ name }) => name)
  }

  /** Composables this package declares, with their one call signature. */
  *composables() {
    const root = `${dirname(this.source.fileName)}${sep}`
    for (const { name, target } of this.exports()) {
      if (!COMPOSABLE.test(name)) continue
      const isOwn = target.declarations?.some((declaration) =>
        declaration.getSourceFile().fileName.startsWith(root),
      )
      if (!isOwn) continue
      const [signature] = this.checker
        .getTypeOfSymbol(target)
        .getCallSignatures()
      if (signature) yield { name, symbol: target, signature }
    }
  }

  /** First paragraph of the JSDoc text. */
  description(symbol) {
    const text = ts
      .displayPartsToString(symbol.getDocumentationComment(this.checker))
      .replaceAll(/\{@link\s+([^}|]+?)\s*\}/g, '`$1`')
    return oneLine(text.split(/\n\s*\n/)[0])
  }

  /** Source text of a declaration's type, on one line and without comments. */
  print(node) {
    // Declarations name the module of an inferred type; the checker does not.
    return oneLine(
      printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()),
    ).replaceAll(/\bimport\((['"]).+?\1\)\./g, '')
  }

  /**
   * Types as their author wrote them, so aliases such as `MaybeRefOrGetter`
   * stay short and the source and the built declarations read the same. The
   * checker prints inferred ones.
   */
  typeText(node, type) {
    return node
      ? this.print(node)
      : oneLine(this.checker.typeToString(type, undefined, TYPE_FLAGS))
  }

  parameterText(parameter) {
    const rest = parameter.dotDotDotToken ? '...' : ''
    const optional = parameter.questionToken || parameter.initializer ? '?' : ''
    const type = this.typeText(
      parameter.type,
      this.checker.getTypeAtLocation(parameter),
    )
    return `${rest}${this.print(parameter.name)}${optional}: ${type}`
  }

  signatureText(name, signature) {
    const declaration = signature.getDeclaration()
    const generics = declaration.typeParameters
      ?.map((parameter) => this.print(parameter))
      .join(', ')
    const parameters = declaration.parameters
      .map((parameter) => this.parameterText(parameter))
      .join(', ')
    const result = this.typeText(declaration.type, signature.getReturnType())
    // An unnamed result is long, and `returns` lists its members.
    return `${name}${generics ? `<${generics}>` : ''}(${parameters}): ${
      result.includes('{') ? `ReturnType<typeof ${name}>` : result
    }`
  }

  /** The options object, also inside a rest tuple with conditional arguments. */
  optionsType(signature) {
    for (const parameter of signature.getParameters()) {
      const type = this.checker.getTypeOfSymbol(parameter)
      if (parameter.name === 'options')
        return this.checker.getNonNullableType(type)
      for (const candidate of type.isUnion() ? type.types : [type]) {
        const labels = candidate.target?.labeledElementDeclarations
        if (labels?.[0]?.name.getText() !== 'options') continue
        const [first] = this.checker.getTypeArguments(candidate)
        if (first && !(first.flags & ts.TypeFlags.Undefined)) return first
      }
    }
    return undefined
  }

  memberType(property, type) {
    const [declaration] = property.declarations
    if (ts.isMethodSignature(declaration)) {
      const generics = declaration.typeParameters
        ?.map((parameter) => this.print(parameter))
        .join(', ')
      const parameters = declaration.parameters
        .map((parameter) => this.parameterText(parameter))
        .join(', ')
      return `${generics ? `<${generics}>` : ''}(${parameters}) => ${
        declaration.type ? this.print(declaration.type) : 'void'
      }`
    }
    return this.typeText(
      ts.isPropertySignature(declaration) ? declaration.type : undefined,
      type,
    )
  }

  /** Members of an object type this repository declares. */
  members(type) {
    return type
      .getProperties()
      .filter(
        (property) =>
          !isPrivate(property.name) &&
          property.declarations?.some(
            (declaration) =>
              !this.program.isSourceFileFromExternalLibrary(
                declaration.getSourceFile(),
              ) &&
              !this.program.isSourceFileDefaultLibrary(
                declaration.getSourceFile(),
              ),
          ),
      )
      .map((property) => {
        const optional = Boolean(property.flags & ts.SymbolFlags.Optional)
        const type = this.checker.getTypeOfSymbol(property)
        const undefinedAllowed =
          Boolean(type.flags & ts.TypeFlags.Undefined) ||
          (type.isUnion() &&
            type.types.some((part) => part.flags & ts.TypeFlags.Undefined))
        return {
          name: property.name,
          type: this.memberType(property, type),
          required: !optional && !undefinedAllowed,
          description: this.description(property),
        }
      })
  }
}

/** Texts of the component a composable belongs to, by member name. */
function componentTexts(composable, manifests) {
  const component = manifests.find(
    (manifest) => manifest.name === composable.slice('use'.length),
  )
  return new Map(
    [
      ...(component?.props ?? []),
      ...(component?.slots ?? []).flatMap((slot) => slot.props ?? []),
      ...(component?.exposed ?? []),
    ].map((member) => [member.name, member.description]),
  )
}

/**
 * Names of the components an entry exports, and the composables its package
 * declares, with the members of their options and result. A member without JSDoc takes the text of the component prop, slot binding or
 * exposed member with the same name; one that has neither is a violation.
 */
export function readPackageApi({ entry, packageName, manifests = [] }) {
  const reader = new EntryReader(entry)
  const violations = []
  const composables = []
  for (const { name, symbol, signature } of reader.composables()) {
    const texts = componentTexts(name, manifests)
    const describe = (kind, members) =>
      members.map((member) => {
        const description = member.description || texts.get(member.name) || ''
        if (!description)
          violations.push(
            `${name}: ${kind} "${member.name}" has no description; add a JSDoc comment`,
          )
        return { ...member, description }
      })

    const description = reader.description(symbol)
    if (!description)
      violations.push(`${name} has no description; add a JSDoc comment`)
    const optionsType = reader.optionsType(signature)
    const options = optionsType
      ? describe('option', reader.members(optionsType))
      : []
    const returns = describe(
      'result',
      reader.members(signature.getReturnType()),
    )
    composables.push({
      name,
      package: packageName,
      signature: reader.signatureText(name, signature),
      description,
      ...(options.length > 0 ? { options } : {}),
      ...(returns.length > 0 ? { returns } : {}),
    })
  }
  return { exports: reader.componentNames(), composables, violations }
}
