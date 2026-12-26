/**
 * Keeps themed wrappers and manifests honest about their own props.
 *
 * Most wrappers in `packages/themes/src` have no manifest: readers use the
 * headless one of the same name (`relations.wraps` in the contract). That is
 * only right while the wrapper adds no prop and changes no default, and where
 * a themed manifest repeats a prop, its entry replaces the headless one, so a
 * missing default there is wrong too. This check reads the wrapper's `props`
 * option and compares it with what a reader would conclude.
 *
 * Contract: docs/architecture/component-manifest.md#family-and-relationships
 */
import { glob, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

import ts from 'typescript'

import { parseDefaultValue } from './component-manifests.js'

const HEADLESS_PACKAGE = '@ghostvue/vue'
const THEMES_PACKAGE = '@ghostvue/themes'

/** Drops `as`, `satisfies` and parentheses around an expression. */
function unwrap(expression) {
  let inner = expression
  while (
    ts.isAsExpression(inner) ||
    ts.isSatisfiesExpression(inner) ||
    ts.isParenthesizedExpression(inner)
  ) {
    inner = inner.expression
  }
  return inner
}

function propertyNamed(object, name) {
  return object.properties.find(
    (property) =>
      ts.isPropertyAssignment(property) && property.name.text === name,
  )
}

/**
 * The first `props: { ... }` option outside a function body, which is the
 * component's own: a `props` key inside `setup` belongs to a render call.
 */
function findPropsOption(file) {
  const constants = new Map()
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const { name, initializer } of statement.declarationList
      .declarations) {
      if (ts.isIdentifier(name) && initializer)
        constants.set(name.text, initializer)
    }
  }
  const visit = (node) => {
    if (ts.isFunctionLike(node)) return undefined
    if (ts.isPropertyAssignment(node) && node.name.text === 'props') {
      const value = unwrap(node.initializer)
      return ts.isIdentifier(value) && constants.has(value.text)
        ? unwrap(constants.get(value.text))
        : value
    }
    return ts.forEachChild(node, visit)
  }
  return visit(file)
}

/**
 * Default the prop has at run time. `undefined` means the wrapper leaves the
 * value unset, which forwards the headless default. Vue casts an absent
 * Boolean prop to `false`, so that is a default of the wrapper's own.
 */
function effectiveDefault(option, file) {
  const definition = unwrap(option)
  const isObject = ts.isObjectLiteralExpression(definition)
  const declared = isObject && propertyNamed(definition, 'default')
  if (declared) {
    let value = unwrap(declared.initializer)
    // Vue takes array and object defaults as factories; manifests record the
    // value.
    if (ts.isArrowFunction(value) && !ts.isBlock(value.body))
      value = unwrap(value.body)
    return parseDefaultValue(value.getText(file)).value
  }
  const type = isObject
    ? propertyNamed(definition, 'type')?.initializer
    : definition
  return type && /\bBoolean\b/.test(type.getText(file)) ? false : undefined
}

/** Own props of a `defineComponent` module with their run-time defaults. */
export function readWrapperPropDefaults(source) {
  const file = ts.createSourceFile(
    'wrapper.ts',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  )
  const defaults = new Map()
  const option = findPropsOption(file)
  if (!option) return defaults
  if (!ts.isObjectLiteralExpression(option))
    throw new Error('props is not an object literal the check can read')
  for (const property of option.properties) {
    if (!ts.isPropertyAssignment(property))
      throw new Error(`cannot read the prop option ${property.getText(file)}`)
    defaults.set(
      property.name.text,
      effectiveDefault(property.initializer, file),
    )
  }
  return defaults
}

export function validateWrapperProps(entries, wrappers) {
  const manifests = new Map(
    entries.map(({ manifest }) => [
      `${manifest.package} ${manifest.name}`,
      manifest,
    ]),
  )
  const violations = []
  for (const { name, file, source } of wrappers) {
    const headless = manifests.get(`${HEADLESS_PACKAGE} ${name}`)
    const themed = manifests.get(`${THEMES_PACKAGE} ${name}`)
    if (!headless) {
      violations.push(`${file}: no headless ${name} manifest to compare with`)
      continue
    }
    const place = themed
      ? `the ${THEMES_PACKAGE} manifest does not record`
      : `there is no ${THEMES_PACKAGE} manifest to record`
    let defaults
    try {
      defaults = readWrapperPropDefaults(source)
    } catch (error) {
      violations.push(`${file}: ${error.message}`)
      continue
    }
    for (const [prop, value] of defaults) {
      const recorded =
        themed?.props?.find((entry) => entry.name === prop) ??
        headless.props.find((entry) => entry.name === prop)
      if (!recorded) {
        violations.push(
          `${file}: ${prop} is not a prop of the headless ${name}, and ${place} it`,
        )
        continue
      }
      // A manifest without a default says the prop is unset, which for a
      // Boolean is the same as \`false\`.
      const known = Object.hasOwn(recorded, 'default')
        ? recorded.default
        : false
      if (value !== undefined && value !== known) {
        violations.push(
          `${file}: ${prop} defaults to ${JSON.stringify(value)}, which ${place} (it reads ${JSON.stringify(recorded.default) ?? 'no default'})`,
        )
      }
    }
  }
  return violations
}

/** Wrapper modules of `@ghostvue/themes`, one per themed component. */
export async function readThemedWrappers(repositoryRoot) {
  const directory = join(repositoryRoot, 'packages/themes/src')
  const wrappers = []
  for await (const path of glob('ghost-*.ts', { cwd: directory })) {
    const file = basename(path)
    if (file.endsWith('.test.ts')) continue
    const source = await readFile(join(directory, file), 'utf8')
    const name = /^export const (Ghost[A-Za-z0-9]+)\b/m.exec(source)?.[1]
    if (!name) continue
    wrappers.push({ name, file: `packages/themes/src/${file}`, source })
  }
  return wrappers.sort((left, right) => (left.file < right.file ? -1 : 1))
}
