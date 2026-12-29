/**
 * Values that a prop accepts, for props whose type consists of literals. The
 * ESLint plugin compares them with the literals in a template.
 */
import ts from 'typescript'

import { printValue } from './component-manifest-values.js'

const KEYWORDS = new Map([
  [ts.SyntaxKind.BooleanKeyword, 'boolean'],
  [ts.SyntaxKind.NumberKeyword, 'number'],
  [ts.SyntaxKind.UndefinedKeyword, 'undefined'],
])

/**
 * @param {ts.TypeNode} node
 * @returns {string[] | null}
 */
function membersOf(node) {
  if (ts.isUnionTypeNode(node)) {
    const members = node.types.map(membersOf)
    return members.includes(null)
      ? null
      : [...new Set(members.flatMap((list) => list ?? []))]
  }
  if (ts.isParenthesizedTypeNode(node)) return membersOf(node.type)
  const keyword = KEYWORDS.get(node.kind)
  if (keyword) return [keyword]
  if (ts.isLiteralTypeNode(node)) {
    const { literal } = node
    if (ts.isStringLiteral(literal)) return [`'${literal.text}'`]
    if (ts.isNumericLiteral(literal)) return [literal.text]
    if (literal.kind === ts.SyntaxKind.TrueKeyword) return ['true']
    if (literal.kind === ts.SyntaxKind.FalseKeyword) return ['false']
    if (literal.kind === ts.SyntaxKind.NullKeyword) return ['null']
    return null
  }
  return null
}

/**
 * What a prop accepts, as TypeScript writes it (`'sm'`, `2`, `boolean`), or
 * `null` when it holds anything other than literals, `boolean` and `number`, so
 * that a literal cannot be proven wrong.
 *
 * @param {{ type: string, values?: readonly import('./component-manifest-values.js').PropValue[] }} prop
 *   Prop of a manifest. `values` has the literals behind the name of a type.
 * @returns {string[] | null}
 */
export function propLiterals({ type, values }) {
  if (values) return values.map(printValue)
  const [statement] = ts.createSourceFile(
    'type.ts',
    `type Prop = ${type}`,
    ts.ScriptTarget.Latest,
  ).statements
  return statement && ts.isTypeAliasDeclaration(statement)
    ? membersOf(statement.type)
    : null
}
