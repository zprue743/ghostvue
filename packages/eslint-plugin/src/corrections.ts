import type { Rule } from 'eslint'
import type { AST } from 'vue-eslint-parser'

import type { GhostComponentPackage } from './component-index.js'
import { resolveGhostComponentPackage } from './component-index.js'
import { camelize, hyphenate } from './native-attributes.js'
import type { ImportedComponent } from './template.js'

/*
 * Corrections come in two kinds. A fix, which `eslint --fix` applies, is only
 * for a problem with one possible answer. Everything else is a suggestion that
 * a person picks in the editor, and a hint in the message for tools that show
 * only text.
 */

type Fix = NonNullable<Rule.ReportDescriptorOptions['fix']>
type Suggestions = Rule.SuggestionReportDescriptor[]

/**
 * Edits that turn one word into the other: a letter added, left out, replaced
 * or swapped with the next one.
 */
function editDistance(from: string, to: string): number {
  let beforeLast: number[] = []
  let last = Array.from({ length: to.length + 1 }, (_, index) => index)
  for (let row = 1; row <= from.length; row += 1) {
    const current = [row]
    for (let column = 1; column <= to.length; column += 1) {
      const same = from[row - 1] === to[column - 1]
      let edits = Math.min(
        (last[column] ?? 0) + 1,
        (current[column - 1] ?? 0) + 1,
        (last[column - 1] ?? 0) + (same ? 0 : 1),
      )
      if (from[row - 1] === to[column - 2] && from[row - 2] === to[column - 1])
        edits = Math.min(edits, (beforeLast[column - 2] ?? 0) + 1)
      current.push(edits)
    }
    beforeLast = last
    last = current
  }
  return last[to.length] ?? 0
}

/**
 * The name that was probably meant, or `undefined` when none is close or two
 * are equally close. Case and hyphens do not count, and longer words may have
 * a second mistake.
 */
export function closestName(
  written: string,
  names: Iterable<string>,
): string | undefined {
  const normalize = (name: string) => camelize(name).toLowerCase()
  const word = normalize(written)
  let best: string | undefined
  let fewest = word.length < 6 ? 2 : 3
  for (const name of new Set(names)) {
    const edits = editDistance(word, normalize(name))
    if (edits < fewest) {
      fewest = edits
      best = name
    } else if (edits === fewest) {
      best = undefined
    }
  }
  return best
}

/** Part of a message, with its leading space, or nothing. */
export function didYouMean(name: string | undefined): string {
  return name === undefined ? '' : ` Did you mean '${name}'?`
}

/** `name` with hyphens when the template wrote the wrong one with hyphens. */
export function writtenLike(written: string, name: string): string {
  return written.includes('-') ? hyphenate(name) : name
}

/** A suggestion to use `name` in place of the text at `range`. */
export function renameSuggestion(
  range: readonly [number, number] | undefined,
  written: string,
  name: string | undefined,
): Suggestions {
  if (!range || name === undefined) return []
  return [
    {
      messageId: 'rename',
      data: { written, name },
      fix: (fixer) => fixer.replaceTextRange([...range], name),
    },
  ]
}

/** The same for the name of a plain attribute or of `v-bind:name`. */
export function renameAttributeSuggestion(
  attribute: AST.VAttribute | AST.VDirective,
  written: string,
  name: string | undefined,
): Suggestions {
  if (!attribute.directive) {
    return renameSuggestion(attribute.key.range, written, name)
  }
  const { argument } = attribute.key
  if (argument === null) return []
  const { value } = attribute
  const suggestions = renameSuggestion(argument.range, written, name)
  if (value?.range[0] !== argument.range[0]) return suggestions
  // `:name` alone reads the variable `name`, so the new name needs the old
  // variable as its value. It goes after the modifiers.
  return suggestions.map((suggestion) => ({
    ...suggestion,
    fix: (fixer) => [
      fixer.replaceTextRange([...argument.range], name ?? written),
      fixer.insertTextAfterRange(
        [...attribute.key.range],
        `="${camelize(written)}"`,
      ),
    ],
  }))
}

/** Text of a string in the same quotes as `original`, or without any. */
export function quotedLike(original: string, text: string): string {
  const quote = /^['"`]/u.exec(original)?.[0] ?? ''
  return `${quote}${text}${quote}`
}

/**
 * Import a component from the themed package instead of the headless one. The
 * other names of the import stay, and an import of the themed package is
 * reused. `undefined` when the import holds something this cannot move.
 */
export function importThemedFix(
  context: Rule.RuleContext,
  { declaration, specifier }: ImportedComponent,
): Fix | undefined {
  const { sourceCode } = context
  const { ast } = sourceCode
  const themed: GhostComponentPackage = '@ghostvue/themes'
  const { range } = declaration
  if (
    !range ||
    !specifier.range ||
    declaration.specifiers.some(({ type }) => type !== 'ImportSpecifier') ||
    sourceCode.getCommentsInside(declaration).length > 0
  ) {
    return undefined
  }

  const name = sourceCode.getText(specifier)
  const last = ast.body
    .flatMap((statement) =>
      statement.type === 'ImportDeclaration' &&
      !('importKind' in statement && statement.importKind === 'type') &&
      resolveGhostComponentPackage(String(statement.source.value)) === themed
        ? [statement.specifiers.at(-1)]
        : [],
    )
    .find((entry) => entry?.type === 'ImportSpecifier')
  const alone = declaration.specifiers.length === 1

  return (fixer) => {
    const source = quotedLike(declaration.source.raw ?? "'", themed)
    if (alone && !last) return fixer.replaceText(declaration.source, source)

    const add = last
      ? fixer.insertTextAfter(last, `, ${name}`)
      : fixer.insertTextBefore(
          declaration,
          `import { ${name} } from ${source}${
            sourceCode.getText(declaration).endsWith(';') ? ';' : ''
          }\n${' '.repeat(declaration.loc?.start.column ?? 0)}`,
        )
    if (alone) {
      const lineEnd = /^[^\S\n]*\r?\n[^\S\n]*/u.exec(
        sourceCode.text.slice(range[1]),
      )
      return [
        add,
        fixer.removeRange([range[0], range[1] + (lineEnd?.[0].length ?? 0)]),
      ]
    }

    const before = sourceCode.getTokenBefore(specifier)
    const after = sourceCode.getTokenAfter(specifier)
    const next = after && sourceCode.getTokenAfter(after)
    const [start, end] = specifier.range ?? range
    if (after?.value === ',' && next && next.value !== '}') {
      return [add, fixer.removeRange([start, next.range[0]])]
    }
    // The last name goes with one comma: its own, or the one before it.
    return [
      add,
      after?.value === ','
        ? fixer.removeRange([before?.range[1] ?? start, after.range[1]])
        : fixer.removeRange([before?.range[0] ?? start, end]),
    ]
  }
}
