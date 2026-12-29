/**
 * `props[].values` in manifests (schemaVersion 1.4.0): what a prop accepts
 * when its type is a closed list of literals.
 *
 * `type` often is only the name of a type (`GhostDrawerSide`), which tells a
 * reader without the package installed nothing about the accepted values.
 *
 * Contract: docs/architecture/component-manifest.md#accepted-values
 */
import ts from 'typescript'

import { compareManifestMemberNames } from './manifest-names.js'
import { atLeast } from './schema-version.js'

export const VALUES_SCHEMA_VERSION = '1.4.0'

/** @typedef {string | number | boolean | null} PropValue */

/** Order of the kinds of values in a list. */
const KINDS = ['string', 'number', 'boolean', 'object']

const isWord = (value) => typeof value === 'string' || typeof value === 'number'

function compareValues(left, right) {
  const kind = KINDS.indexOf(typeof left) - KINDS.indexOf(typeof right)
  if (kind !== 0) return kind
  return typeof left === 'string'
    ? compareManifestMemberNames(left, right)
    : Number(left) - Number(right)
}

/**
 * What a prop type says about literals. `values` is the whole list when the
 * type is closed; a type that also accepts something else, or an array, has
 * only `words`, the strings and numbers in it. `undefined` stands for an
 * omitted prop and is not a value.
 */
function describeType(type, checker) {
  const members = new Set()
  // A type can contain itself: `type Nested = 'all' | Nested[]`.
  const seen = new Set()
  let closed = true
  const visit = (part) => {
    if (seen.has(part)) return
    seen.add(part)
    if (part.flags & ts.TypeFlags.EnumLike) {
      // TypeScript rejects the plain string of a string enum.
      closed = false
    } else if (part.isUnion()) {
      part.types.forEach(visit)
    } else if (part.isStringLiteral() || part.isNumberLiteral()) {
      members.add(part.value)
    } else if (part.flags & ts.TypeFlags.Null) {
      members.add(null)
    } else if (part.flags & ts.TypeFlags.BooleanLiteral) {
      members.add(checker.typeToString(part) === 'true')
    } else if (!(part.flags & ts.TypeFlags.Undefined)) {
      // A type parameter accepts what it extends, also inside `Target & Tag`.
      const constraint = checker.getBaseConstraintOfType(part)
      if (constraint && constraint !== part) {
        visit(constraint)
        return
      }
      closed = false
      if (checker.isArrayType(part)) visit(checker.getTypeArguments(part)[0])
    }
  }
  visit(type)
  const words = [...members].filter(isWord)
  if (words.length === 0) return undefined
  return closed
    ? { values: [...members].toSorted(compareValues) }
    : { words: words.toSorted(compareValues) }
}

/** Literals of the props of one component type, by prop name. */
function describeProps(component, source, checker) {
  const typeOf = (symbol) => checker.getTypeOfSymbolAtLocation(symbol, source)
  const type = typeOf(component)
  const [construct] = type.getConstructSignatures()
  // An ordinary SFC is a constructor whose instance has `$props`; a generic one
  // is a function of (props, context, ...).
  const props = construct
    ? construct.getReturnType().getProperty('$props')
    : type.getCallSignatures()[0]?.parameters[0]
  const members = props
    ? checker.getNonNullableType(typeOf(props)).getProperties()
    : []
  return new Map(
    members.flatMap((prop) => {
      const literals = describeType(typeOf(prop), checker)
      return literals ? [[prop.name, literals]] : []
    }),
  )
}

function exportsOf(program, file) {
  const checker = program.getTypeChecker()
  const source = program.getSourceFile(file)
  const module = source && checker.getSymbolAtLocation(source)
  return {
    checker,
    source,
    symbols: module ? checker.getExportsOfModule(module) : [],
  }
}

/** Literals that the props of one SFC accept, by prop name. */
export function readPropLiterals(program, filePath) {
  const { checker, source, symbols } = exportsOf(program, filePath)
  const component = symbols.find(({ name }) => name === 'default')
  return component ? describeProps(component, source, checker) : new Map()
}

/**
 * The same for each component that a package entry exports. Themed wrappers
 * are not SFCs, and their manifests are written by hand. `names` limits the
 * work to those components.
 */
export function readExportedPropLiterals(program, entry, names) {
  const { checker, source, symbols } = exportsOf(program, entry)
  return new Map(
    symbols
      .filter(({ name }) =>
        names ? names.includes(name) : /^Ghost[A-Z]/.test(name),
      )
      .map((symbol) => [
        symbol.name,
        symbol.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(symbol)
          : symbol,
      ])
      .filter(([, target]) => target.flags & ts.SymbolFlags.Value)
      .map(([name, target]) => [name, describeProps(target, source, checker)]),
  )
}

/** The literals a type node stands for; `null` when it has anything else. */
function literalsOf(node) {
  if (ts.isParenthesizedTypeNode(node)) return literalsOf(node.type)
  if (ts.isUnionTypeNode(node)) {
    const members = node.types.map(literalsOf)
    return members.includes(null) ? null : members.flat()
  }
  if (node.kind === ts.SyntaxKind.BooleanKeyword) return [false, true]
  // Accepted by every optional prop, and never listed.
  if (node.kind === ts.SyntaxKind.UndefinedKeyword) return []
  if (!ts.isLiteralTypeNode(node)) return null
  const { literal } = node
  if (ts.isStringLiteralLike(literal)) return [literal.text]
  if (ts.isNumericLiteral(literal)) return [Number(literal.text)]
  if (
    ts.isPrefixUnaryExpression(literal) &&
    ts.isNumericLiteral(literal.operand)
  )
    return [-Number(literal.operand.text)]
  if (literal.kind === ts.SyntaxKind.NullKeyword) return [null]
  if (literal.kind === ts.SyntaxKind.TrueKeyword) return [true]
  if (literal.kind === ts.SyntaxKind.FalseKeyword) return [false]
  return null
}

/** Whether a type can stand for a closed list: `string` and `() => void` can't. */
function canBeList(node) {
  if (ts.isParenthesizedTypeNode(node)) return canBeList(node.type)
  if (ts.isUnionTypeNode(node)) return node.types.every(canBeList)
  return (
    literalsOf(node) !== null ||
    ts.isTypeReferenceNode(node) ||
    ts.isIndexedAccessTypeNode(node) ||
    ts.isTypeOperatorNode(node) ||
    ts.isTemplateLiteralTypeNode(node)
  )
}

function parseType(type) {
  const [statement] = ts.createSourceFile(
    'type.ts',
    `type Prop = ${type}`,
    ts.ScriptTarget.Latest,
  ).statements
  return statement && ts.isTypeAliasDeclaration(statement)
    ? statement.type
    : undefined
}

/**
 * The literals of a type that is written out (`'sm' | 'md' | 'lg'`), in that
 * order; `undefined` for a type with anything else in it, such as a name.
 */
export function writtenValues(type) {
  const node = parseType(type)
  return (node && literalsOf(node)) ?? undefined
}

const sameValues = (left, right) =>
  left.length === right.length && left.every((value) => right.includes(value))

/**
 * `values` of a manifest prop. A type that is written out decides their order,
 * which can carry meaning (`'sm' | 'md' | 'lg'`).
 */
export function propValues(type, literals) {
  const values = literals?.values
  if (!values) return undefined
  const written = writtenValues(type)
  return written && sameValues(written, values) ? written : values
}

/**
 * Props whose manifest hides which literals are accepted: a written-out type
 * that differs from the component's, or a type name behind which there are
 * words besides something else, when the first sentence of the description,
 * the one compact answers show, does not name them.
 */
export function validatePropLiterals({ file, manifest, literals }) {
  // Not read, as in a fixture repository without packages.
  if (!literals) return []
  return (manifest.props ?? []).flatMap(({ name, type, description }) => {
    // The schema check reports these.
    if (typeof type !== 'string' || typeof description !== 'string') return []
    const { values, words = [] } = literals.get(name) ?? {}
    const node = parseType(type)
    const written = writtenValues(type)
    if (written?.some(isWord) && !values)
      return [
        `${file}: prop "${name}" is written as ${type}, but the component accepts more than that or has no such prop`,
      ]
    const differs = written
      ? !sameValues(written, values ?? [])
      : node && !canBeList(node)
    if (values && differs)
      return [
        `${file}: prop "${name}" is written as ${type}, but the component accepts ${printValues(values)}`,
      ]
    // Never longer than the sentence that `firstSentence` in @ghostvue/mcp takes.
    const [sentence] = description.split(/(?<=[.!?][)"'”’]*)\s/u)
    const hidden = words.filter(
      (word) =>
        !type.includes(printValue(word)) &&
        !sentence.includes(`\`${String(word)}\``),
    )
    return hidden.length === 0
      ? []
      : [
          `${file}: prop "${name}" has type ${type}, which does not show that it accepts ${hidden.join(', ')}. Name each one as code in the first sentence of its description`,
        ]
  })
}

/** A value as TypeScript writes it: `'end'`. */
export const printValue = (value) =>
  typeof value === 'string' ? `'${value}'` : String(value)

const printValues = (values) => values.map(printValue).join(' | ')

/**
 * What a docs table shows as the type of a prop: the type and, when that is or
 * has a name, the values it stands for.
 *
 * @param {{ type: string, values?: readonly PropValue[] }} prop
 * @returns {string[]}
 */
export function typeParts({ type, values }) {
  return values && !writtenValues(type) ? [type, printValues(values)] : [type]
}

/** The schema accepts `values` at any version; readers rely on this rule. */
export function validateValuesVersion(entries) {
  return entries.flatMap(({ file, manifest }) =>
    atLeast(manifest.schemaVersion, VALUES_SCHEMA_VERSION) ||
    !(manifest.props ?? []).some((prop) => Object.hasOwn(prop, 'values'))
      ? []
      : [
          `${file}: props[].values needs schemaVersion ${VALUES_SCHEMA_VERSION} or later (found ${String(manifest.schemaVersion)})`,
        ],
  )
}
