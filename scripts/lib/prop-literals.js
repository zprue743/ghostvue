/**
 * Values that a prop accepts, for props whose type consists of literals. The
 * ESLint plugin compares them with the literals in a template.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import ts from 'typescript'

/**
 * @typedef {Map<string, ts.TypeNode | null>} TypeAliases Exported type aliases
 *   by name; `null` when two files define the name.
 */

/**
 * First exported type alias in `source`, parsed.
 *
 * @param {string} source
 * @returns {ts.TypeNode | undefined}
 */
function parseAlias(source) {
  const [statement] = ts.createSourceFile(
    'alias.ts',
    source,
    ts.ScriptTarget.Latest,
  ).statements
  return statement && ts.isTypeAliasDeclaration(statement)
    ? statement.type
    : undefined
}

/**
 * Exported type aliases without type parameters in the `.ts` and `.vue` files
 * of `directories`. A missing directory adds nothing.
 *
 * @param {string[]} directories
 * @returns {Promise<TypeAliases>}
 */
export async function readTypeAliases(directories) {
  /** @type {TypeAliases} */
  const aliases = new Map()
  for (const directory of directories) {
    const files = await readdir(directory).catch(() => [])
    const sources = await Promise.all(
      files
        .filter((file) => /(?<!\.test)\.(?:ts|vue)$/u.test(file))
        .map((file) => readFile(join(directory, file), 'utf8')),
    )
    for (const source of sources) {
      for (const match of source.matchAll(
        /^export type (\w+) =[^;]*?(?=\n(?:\n|\S)|$(?![\s\S]))/gmu,
      )) {
        const [text, name = ''] = match
        aliases.set(name, aliases.has(name) ? null : (parseAlias(text) ?? null))
      }
    }
  }
  return aliases
}

const KEYWORDS = new Map([
  [ts.SyntaxKind.BooleanKeyword, 'boolean'],
  [ts.SyntaxKind.NumberKeyword, 'number'],
  [ts.SyntaxKind.UndefinedKeyword, 'undefined'],
])

/**
 * @param {ts.TypeNode} node
 * @param {TypeAliases} aliases
 * @returns {string[] | null}
 */
function membersOf(node, aliases) {
  if (ts.isUnionTypeNode(node)) {
    const members = node.types.map((type) => membersOf(type, aliases))
    return members.includes(null)
      ? null
      : [...new Set(members.flatMap((list) => list ?? []))]
  }
  if (ts.isParenthesizedTypeNode(node)) return membersOf(node.type, aliases)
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
  if (
    ts.isTypeReferenceNode(node) &&
    ts.isIdentifier(node.typeName) &&
    !node.typeArguments
  ) {
    const alias = aliases.get(node.typeName.text)
    return alias ? membersOf(alias, aliases) : null
  }
  return null
}

/**
 * Union members of `type` as written in TypeScript (`'sm'`, `2`, `boolean`),
 * or `null` when it holds anything other than literals, `boolean` and
 * `number`, so that a literal cannot be proven wrong.
 *
 * @param {string} type Type string of a manifest prop.
 * @param {TypeAliases} aliases
 * @returns {string[] | null}
 */
export function propLiterals(type, aliases) {
  const node = parseAlias(`type Prop = ${type}`)
  return node ? membersOf(node, aliases) : null
}
