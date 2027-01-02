/**
 * Generates component manifests from Vue SFCs via vue-component-meta.
 *
 * Machine-derived fields (props/events/slots/exposed names and types, models)
 * come from the SFC. Prose (descriptions, summary, status, styling,
 * accessibility, examples) is preserved from the existing file so humans do not maintain
 * types in two places. `source` is always `generated` for SFC-backed files.
 *
 * Handwritten manifests without a matching `Ghost*.vue` stay as they are until
 * the component source exists — required while Button/VisuallyHidden land in
 * parallel PRs.
 *
 * `.js` rather than `.mjs` so TypeScript can attach the sibling `.d.ts` when
 * tests import this module.
 */
import { existsSync } from 'node:fs'
import { access, glob, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

import Ajv2020 from 'ajv/dist/2020.js'
import ts from 'typescript'
import { parse as parseSfc } from 'vue/compiler-sfc'
import { createChecker } from 'vue-component-meta'

import { BEHAVIOR_FIELDS } from './component-manifest-behavior.js'
import {
  deriveRelations,
  loadSpecFamilies,
} from './component-manifest-relations.js'
import { readSlotContract } from './component-manifest-slots.js'
import {
  propValues,
  readExportedPropLiterals,
  readPropLiterals,
  validatePropLiterals,
} from './component-manifest-values.js'
import { readPublicValueExportNames } from './component-registries.js'
import { loadApprovedSpecMetadata } from './component-specs.js'
import { compareManifestMemberNames } from './manifest-names.js'
import { atLeast } from './schema-version.js'

/**
 * schemaVersion the generator writes. Every generated manifest has the slot
 * fields of 1.3.0, so an older file moves up when it is regenerated; a file
 * that already declares a later version keeps it.
 */
export const CURRENT_SCHEMA_VERSION = '1.4.0'

export const MANIFEST_PACKAGES = [
  { directory: 'vue', name: '@ghostvue/vue' },
  { directory: 'themes', name: '@ghostvue/themes' },
]

const COMPONENT_FILE = /^Ghost[A-Z][A-Za-z0-9]*\.vue$/
const PROP_NAME = /^[a-z][A-Za-z0-9]*$/
const EVENT_NAME = /^[a-z][A-Za-z0-9:]*$/
// A slot can hand over a component to render, such as `DefaultEditor`.
const SLOT_PROP_NAME = /^[A-Za-z][A-Za-z0-9]*$/
const SLOT_NAME = /^(default|[a-z][A-Za-z0-9]*)$/
const EXPOSED_NAME = /^[a-z][A-Za-z0-9]*$/
const UPDATE_EVENT = /^update:([a-z][A-Za-z0-9]*)$/

const STUB_ACCESSIBILITY = {
  role: 'generic',
  apgPattern: 'https://www.w3.org/WAI/ARIA/apg/',
  keyboard: {},
  requiredAriaAttributes: [],
}

const STUB_STYLING = {
  parts: [],
  states: [],
  cssProperties: [],
}

export function pascalToKebab(name) {
  return name
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

/** `GhostButton` → `button`, matching `examples/<prefix>/<id>.vue`. */
export function componentExamplePrefix(name) {
  const remainder = name.startsWith('Ghost') ? name.slice('Ghost'.length) : name
  return pascalToKebab(remainder)
}

/**
 * Example directories for CSS-only theme recipes. They have no component and
 * therefore no manifest: `examples/prose/*` demonstrates the `.ghost-prose`
 * class, which the prose docs page (docs/themes/prose.md) owns. Their ids are
 * still registered in the examples catalog, so the playground, e2e axe scan,
 * and visual baselines cover them like any other example.
 */
export const STYLE_RECIPE_EXAMPLE_DIRECTORIES = Object.freeze(['prose'])

/** `ElementTypes`/`NodeTypes.ELEMENT` in @vue/compiler-core. */
const TEMPLATE_ELEMENT_NODE = 1

function templateRendersTag(node, tags) {
  if (node.type === TEMPLATE_ELEMENT_NODE && tags.has(node.tag)) return true
  return (node.children ?? []).some((child) => templateRendersTag(child, tags))
}

function scriptValueImports(content, name) {
  const file = ts.createSourceFile(
    'example.ts',
    content,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TS,
  )
  return file.statements.some((statement) => {
    if (!ts.isImportDeclaration(statement)) return false
    const clause = statement.importClause
    if (!clause || clause.isTypeOnly) return false
    const bindings = clause.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) return false
    // Compare the imported name, so `GhostX as Alias` counts and an inline
    // `type GhostX` specifier does not.
    return bindings.elements.some(
      (element) =>
        !element.isTypeOnly &&
        (element.propertyName ?? element.name).text === name,
    )
  })
}

/**
 * Whether an example SFC renders `name`: a `<GhostX>` or `<ghost-x>` element
 * in its template, or a value import of `GhostX` in a script block. The SFC is
 * parsed rather than searched, so comments, strings, prose and type-only
 * imports do not count, and `GhostDataTable` does not match
 * `GhostDataTableViewport`.
 */
export function exampleSourceNamesComponent(source, name) {
  const { descriptor } = parseSfc(source)
  const tags = new Set([name, pascalToKebab(name)])
  if (
    descriptor.template?.ast &&
    templateRendersTag(descriptor.template.ast, tags)
  )
    return true
  return [descriptor.script, descriptor.scriptSetup].some(
    (block) => block && scriptValueImports(block.content, name),
  )
}

/**
 * Components of the same family whose own template renders `manifest`'s
 * component, such as `GhostCalendarGrid` for `GhostCalendarCell`. An app nearly
 * always gets such a part without writing it, and cannot write it when it is
 * not exported (`GhostSegmentedControlIndicator`), so an example that renders
 * one of these components is its executable evidence. Only the template counts:
 * a component that merely imports the part does not show it. A template can
 * render the part in one branch only, so
 * `tests/integration/family-rendered-examples.test.ts` mounts each such example
 * and looks for the part.
 *
 * @param {string} repositoryRoot
 * @param {Record<string, any>} manifest
 * @returns {Promise<string[]>}
 */
async function familyComponentsRendering(repositoryRoot, manifest) {
  const family = manifest.relations?.family
  if (typeof family !== 'string') return []
  const tags = new Set([manifest.name, pascalToKebab(manifest.name)])
  const names = []
  for await (const file of glob('packages/vue/src/Ghost*.vue', {
    cwd: repositoryRoot,
  })) {
    const name = basename(file, '.vue')
    const manifestPath = join(
      repositoryRoot,
      `packages/vue/manifests/${pascalToKebab(name)}.manifest.json`,
    )
    if (name === manifest.name || !(await fileExists(manifestPath))) continue
    const { descriptor } = parseSfc(
      await readFile(join(repositoryRoot, file), 'utf8'),
    )
    if (
      descriptor.template?.ast &&
      templateRendersTag(descriptor.template.ast, tags) &&
      (await readJsonObject(manifestPath)).relations?.family === family
    )
      names.push(name)
  }
  return names
}

/**
 * Every examples/<component>/<id>.vue file must be listed on a Ghost*
 * manifest, and every manifest example id must exist as that file. Files under
 * a {@link STYLE_RECIPE_EXAMPLE_DIRECTORIES} entry have no manifest owner.
 * Skips when the repository has no examples directory so fixture syncs
 * used by unit tests stay isolated.
 *
 * A manifest may list an example from its own `examples/<prefix>/` directory
 * or any example whose source renders the component (see
 * {@link exampleSourceNamesComponent}). The second case lets compound parts
 * and shared family examples count as executable evidence without moving
 * files, which would change ids that docs pages and visual baselines use.
 *
 * A part that its own family renders (see {@link familyComponentsRendering})
 * may also list an example that renders the component around it. The part's
 * author has to list it: `resolveManifestFamilies` does not find it alone.
 */
export async function validateExampleManifests(repositoryRoot, componentNames) {
  const prefixes = componentNames?.map(componentExamplePrefix)
  const violations = []
  const examplesRoot = join(repositoryRoot, 'examples')
  if (!(await fileExists(examplesRoot))) {
    return violations
  }

  // Every example file is a valid manifest target; only the ones in the
  // selected components' own directories must be listed somewhere.
  const existingIds = new Set()
  const fileIds = new Set()
  for await (const file of glob('*/*.vue', { cwd: examplesRoot })) {
    const id = file.replaceAll('\\', '/').replace(/\.vue$/, '')
    if (
      STYLE_RECIPE_EXAMPLE_DIRECTORIES.some((directory) =>
        id.startsWith(`${directory}/`),
      )
    )
      continue
    existingIds.add(id)
    if (!prefixes || prefixes.some((prefix) => id.startsWith(`${prefix}/`)))
      fileIds.add(id)
  }

  const referenced = new Map()
  for await (const file of glob('packages/*/manifests/*.manifest.json', {
    cwd: repositoryRoot,
  })) {
    const relativePath = file.replaceAll('\\', '/')
    if (
      componentNames &&
      !componentNames.some(
        (name) =>
          basename(relativePath) === `${pascalToKebab(name)}.manifest.json`,
      )
    )
      continue
    const manifest = await readJsonObject(join(repositoryRoot, relativePath))
    if (componentNames && !componentNames.includes(manifest.name)) continue
    const prefix =
      typeof manifest.name === 'string'
        ? componentExamplePrefix(manifest.name)
        : ''
    const examples = Array.isArray(manifest.examples) ? manifest.examples : []
    /** @type {string[] | undefined} */
    let renderers

    for (const id of examples) {
      if (typeof id !== 'string') continue
      const owners = referenced.get(id) ?? []
      owners.push(relativePath)
      referenced.set(id, owners)

      if (!existingIds.has(id)) {
        violations.push(
          `${relativePath} examples lists "${id}" but examples/${id}.vue does not exist`,
        )
        continue
      }
      if (!prefix || id.startsWith(`${prefix}/`)) continue
      const source = await readFile(join(examplesRoot, `${id}.vue`), 'utf8')
      if (exampleSourceNamesComponent(source, manifest.name)) continue
      renderers ??= await familyComponentsRendering(repositoryRoot, manifest)
      if (renderers.some((name) => exampleSourceNamesComponent(source, name)))
        continue
      violations.push(
        `${relativePath} example "${id}" does not belong to ${manifest.name} (expected ${prefix}/* or an example that renders ${manifest.name})`,
      )
    }
  }

  for (const id of [...fileIds].sort()) {
    if (!referenced.has(id)) {
      violations.push(
        `examples/${id}.vue is not listed in any component manifest`,
      )
    }
  }

  return violations
}

const HEADLESS_PACKAGE = '@ghostvue/vue'
const THEMED_PACKAGE = '@ghostvue/themes'
const PROMOTED_STATUSES = new Set(['beta', 'stable'])

/**
 * The family each part and themed wrapper follows for the stability check
 * (docs/standards/component-stability.md, "Parts and themed wrappers").
 *
 * A manifest's root is the `component` of the approved spec that claims its
 * name, described by that root's `@ghostvue/vue` manifest. A compound part
 * (`GhostTabsList`) and every themed manifest (`@ghostvue/themes`
 * `GhostTabs` or `GhostTabsList`) follow that root; the headless root itself
 * has no family entry and is checked on its own evidence. A manifest whose
 * spec is not approved, or whose root has no headless manifest, gets no entry
 * either, so it keeps the per-manifest rules.
 *
 * `renderingExamples` lists the root's examples (from the headless and
 * themed root manifests) whose source renders the part, using the same
 * {@link exampleSourceNamesComponent} rule a manifest's own `examples` use.
 * It is only computed for a manifest that declares `beta` or `stable`,
 * because no other status needs example evidence.
 *
 * @param {string} repositoryRoot
 * @param {readonly { file: string, manifest: Record<string, any> }[]} entries
 * @returns {Promise<Map<string, import('./component-manifests.js').ManifestFamily>>}
 */
export async function resolveManifestFamilies(repositoryRoot, entries) {
  const approvedSpecs = await loadApprovedSpecMetadata(repositoryRoot)
  const headless = new Map()
  const rootExamples = new Map()
  for (const { file, manifest } of entries) {
    if (typeof manifest.name !== 'string') continue
    if (manifest.package === HEADLESS_PACKAGE && !headless.has(manifest.name))
      headless.set(manifest.name, { file, manifest })
    const ids = rootExamples.get(manifest.name) ?? []
    for (const id of Array.isArray(manifest.examples) ? manifest.examples : [])
      if (typeof id === 'string' && !ids.includes(id)) ids.push(id)
    rootExamples.set(manifest.name, ids)
  }

  const sources = new Map()
  const readExample = async (id) => {
    if (!sources.has(id)) {
      const path = join(repositoryRoot, 'examples', `${id}.vue`)
      // A missing file is reported by validateExampleManifests; here it just
      // renders nothing.
      sources.set(
        id,
        (await fileExists(path)) ? await readFile(path, 'utf8') : '',
      )
    }
    return sources.get(id)
  }

  const families = new Map()
  for (const { file, manifest } of entries) {
    const name = manifest.name
    if (typeof name !== 'string') continue
    const root = approvedSpecs.get(name)?.component
    if (!root) continue
    if (name === root && manifest.package === HEADLESS_PACKAGE) continue
    const rootEntry = headless.get(root)
    if (!rootEntry) continue
    const renderingExamples = []
    if (PROMOTED_STATUSES.has(manifest.status)) {
      for (const id of rootExamples.get(root) ?? []) {
        const source = await readExample(id)
        if (source && exampleSourceNamesComponent(source, name))
          renderingExamples.push(id)
      }
    }
    families.set(file, {
      root,
      rootFile: rootEntry.file,
      rootManifest: rootEntry.manifest,
      renderingExamples,
    })
  }
  return families
}

export function serializeManifest(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`
}

/** `=>` uses `>` but must not close an angle-bracket or nesting segment. */
function isTypeNestingClose(char, prevChar) {
  if (char === '>' && prevChar === '=') return false
  return char === ')' || char === ']' || char === '}' || char === '>'
}

function isTypeNestingOpen(char) {
  return char === '(' || char === '[' || char === '{' || char === '<'
}

function mapTypeDelimitedSegments(type, open, close, mapInner) {
  let result = ''
  let index = 0
  while (index < type.length) {
    const char = type[index]
    if (char === open) {
      let depth = 1
      let end = index + 1
      while (end < type.length && depth > 0) {
        const next = type[end]
        if (next === open) depth += 1
        else if (next === close) {
          if (!(close === '>' && type[end - 1] === '=')) depth -= 1
        }
        end += 1
      }
      const inner = type.slice(index + 1, end - 1)
      result += open + mapInner(inner) + close
      index = end
      continue
    }
    result += char
    index += 1
  }
  return result
}

function mapNestedTypeSegments(type, mapInner) {
  let result = mapTypeDelimitedSegments(type, '<', '>', (inner) =>
    splitTopLevel(inner, ',')
      .map((part) => mapInner(part.trim()))
      .join(', '),
  )
  result = mapTypeDelimitedSegments(result, '(', ')', mapInner)
  return mapTypeDelimitedSegments(result, '[', ']', mapInner)
}

function splitTopLevelArrowType(type) {
  let depth = 0
  let quote = null
  for (let index = 0; index < type.length - 1; index += 1) {
    const char = type[index]
    const prev = index > 0 ? type[index - 1] : ''
    if (quote) {
      if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      continue
    }
    if (isTypeNestingOpen(char)) depth += 1
    else if (isTypeNestingClose(char, prev)) depth -= 1
    if (char === '=' && type[index + 1] === '>' && depth === 0) {
      return {
        params: type.slice(0, index).trim(),
        ret: type.slice(index + 2).trim(),
      }
    }
  }
  return null
}

/** Lexicographic order for every `|` union at each nesting depth in a type string. */
export function sortUnionsInType(type) {
  const trimmed = type.trim()
  const labeled = trimmed.match(/^([A-Za-z_$][\w$]*)\s*:\s*(.+)$/s)
  if (labeled) {
    const name = labeled[1].trim()
    const value = labeled[2].trim()
    if (value !== '') {
      return `${name}: ${sortUnionsInType(value)}`
    }
  }

  const arrow = splitTopLevelArrowType(trimmed)
  if (arrow) {
    return `${sortUnionsInType(arrow.params)} => ${sortUnionsInType(arrow.ret)}`
  }

  const parts = splitTopLevel(trimmed, '|')
  if (parts.length > 1) {
    return parts
      .map((part) => sortUnionsInType(part.trim()))
      .sort(compareManifestMemberNames)
      .join(' | ')
  }

  return mapNestedTypeSegments(trimmed, sortUnionsInType)
}

export function normalizeType(type, { optional = false } = {}) {
  let result = type.trim()
  if (optional) {
    result = result.replace(/ \| undefined$/, '')
    result = result.replace(/^undefined \| /, '')
  }
  result = result.replaceAll(/\?: ([^)|]+?) \| undefined/g, '?: $1')
  result = result.replaceAll(/"([^"]*)"/g, "'$1'")
  return sortUnionsInType(result)
}

// vue-component-meta prop/slot/emit order is not stable across TS builds; names are.
function sortMembersByName(members) {
  return [...members].sort((left, right) =>
    compareManifestMemberNames(left.name, right.name),
  )
}

function sortModelsByProp(models) {
  return [...models].sort((left, right) =>
    compareManifestMemberNames(left.prop, right.prop),
  )
}

export function parseDefaultValue(raw) {
  if (raw == null) return { present: false }
  // A generic SFC asserts the default of a prop typed by a type parameter, as
  // in `'single' as never`. The assertion is not part of the value.
  const trimmed = raw.trim().replace(/^((['"])[^'"]*\2)\s+as\s+never$/, '$1')
  if (trimmed === '' || trimmed === 'undefined') return { present: false }
  if (trimmed === 'null') return { present: true, value: null }
  if (trimmed === 'true') return { present: true, value: true }
  if (trimmed === 'false') return { present: true, value: false }
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return { present: true, value: Number(trimmed) }
  }
  const quoted = trimmed.match(/^(['"])(.*)\1$/s)
  if (quoted) return { present: true, value: quoted[2] }
  return { present: true, value: trimmed }
}

function splitTopLevel(value, separator) {
  const parts = []
  let current = ''
  let depth = 0
  let quote = null
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    const prev = index > 0 ? value[index - 1] : ''
    if (quote) {
      current += char
      if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      current += char
      continue
    }
    if (isTypeNestingOpen(char)) depth += 1
    else if (isTypeNestingClose(char, prev)) depth -= 1
    if (char === separator && depth === 0) {
      parts.push(current)
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) parts.push(current)
  return parts
}

export function eventPayloadType(type) {
  const normalized = normalizeType(type)
  if (normalized === '' || normalized === '[]') return 'void'
  if (!(normalized.startsWith('[') && normalized.endsWith(']'))) {
    return normalized
  }
  const inner = normalized.slice(1, -1).trim()
  if (!inner) return 'void'
  const types = splitTopLevel(inner, ',').map((part) => {
    const trimmed = part.trim()
    const named = trimmed.match(/^[A-Za-z_$][\w$]*:\s*(.*)$/s)
    return (named ? named[1] : trimmed).trim()
  })
  return types.length === 1 ? types[0] : `[${types.join(', ')}]`
}

function isDeprecated(tags) {
  return tags.some((tag) => tag.name === 'deprecated')
}

function exposedKind(type) {
  const trimmed = type.trim()
  if (trimmed.includes('=>') || trimmed.startsWith('(')) return 'method'
  return 'property'
}

/**
 * Generated stand-in prose used when neither the manifest nor JSDoc describes
 * a member. Exported so the stability check (`component-status.js`) can tell
 * placeholder text from human-written documentation without duplicating it.
 */
export const PLACEHOLDER_DESCRIPTIONS = Object.freeze({
  component: (name) => `Public ${name} component.`,
  prop: (name) => `Declared prop \`${name}\`.`,
  model: (prop) => `v-model binding for \`${prop}\`.`,
  event: (name) => `Emitted as \`${name}\`.`,
  slot: (name) =>
    name === 'default' ? 'Primary content.' : `Named slot \`${name}\`.`,
  slotProp: (name) => `Slot prop \`${name}\`.`,
  typeParameter: (name) => `Type parameter \`${name}\`.`,
  exposed: (kind, name) => `Exposed ${kind} \`${name}\`.`,
})

function proseOrFallback(prose, fallback) {
  if (typeof prose === 'string' && prose.trim().length > 0) return prose
  if (typeof fallback === 'string' && fallback.trim().length > 0) {
    return fallback
  }
  return null
}

function memberDescription(existing, jsdoc, fallback) {
  // An earlier placeholder is not prose: JSDoc added since then replaces it.
  const prose = existing === fallback ? undefined : existing
  return proseOrFallback(prose, jsdoc) ?? fallback
}

function derivedBindings(props) {
  return sortMembersByName(
    props
      .filter(({ name }) => SLOT_PROP_NAME.test(name))
      .map(({ name, type, description }) => ({
        name,
        type: normalizeType(type),
        description,
      })),
  )
}

/**
 * Headless components add their host element's attributes to the public prop
 * type (`GhostHostAttributes`, behind `@vue-ignore`) so `strictTemplates`
 * accepts them. They stay fallthrough attributes at runtime and are not part
 * of the component's own contract, so the manifest leaves them out.
 *
 * Resolving several hundred native attributes on every component made the
 * checker several times slower, so it reads {@link HOST_ATTRIBUTES_STUB}
 * instead, where `GhostHostAttributes` adds nothing. The stub also exposes
 * Vue's `IntrinsicElementAttributes`, which {@link hostAttributeCollisions}
 * uses to report a declared prop or emitted event with the same name as a host
 * attribute: it must be omitted from `GhostHostAttributes`, or the two types
 * intersect (`size` on an input host would become `Numberish & 'sm' | ...`).
 */
const HOST_ATTRIBUTES_FILE = fileURLToPath(
  new URL('../../packages/vue/src/ghost-host-attributes.ts', import.meta.url),
)

const HOST_ATTRIBUTES_STUB = `import type { IntrinsicElementAttributes } from 'vue'
export interface GhostCustomAttributes {}
export type GhostHostAttributes<
  Tag extends keyof IntrinsicElementAttributes,
  Omitted extends PropertyKey = never,
> = {}
export type GhostAsAttributes<
  Target,
  DefaultTag extends keyof IntrinsicElementAttributes,
  Declared extends PropertyKey = never,
  Intercepted extends PropertyKey = never,
> = {}
export type GhostHostAttributeTags = IntrinsicElementAttributes
`

const HOST_ATTRIBUTES_USE = /GhostHostAttributes<([\s\w'"|,-]*)>/

const hostAttributeNamesByTag = new WeakMap()

function hostAttributeNames(checker, tag) {
  const program = checker.getProgram()
  let byTag = hostAttributeNamesByTag.get(program)
  if (!byTag) {
    byTag = new Map()
    hostAttributeNamesByTag.set(program, byTag)
  }
  const cached = byTag.get(tag)
  if (cached) return cached
  const typeChecker = program.getTypeChecker()
  const source = program.getSourceFile(HOST_ATTRIBUTES_FILE)
  const tags = source
    ? typeChecker
        .getExportsOfModule(typeChecker.getSymbolAtLocation(source))
        .find((symbol) => symbol.name === 'GhostHostAttributeTags')
    : undefined
  const tagProperty = tags
    ? typeChecker.getDeclaredTypeOfSymbol(tags).getProperty(tag)
    : undefined
  const names = new Set(
    tagProperty
      ? typeChecker
          .getTypeOfSymbol(tagProperty)
          .getProperties()
          .map((property) => property.name)
      : [],
  )
  byTag.set(tag, names)
  return names
}

function stringLiterals(text) {
  return [...text.matchAll(/'([^']*)'|"([^"]*)"/g)].map(
    (match) => match[1] ?? match[2],
  )
}

/**
 * Reports declared props and emitted events whose name is also an attribute or
 * listener of the component's host element and is missing from the omitted
 * keys of its `GhostHostAttributes<Tag, Omitted>`.
 */
export async function hostAttributeCollisions(checker, filePath, meta, name) {
  const match = HOST_ATTRIBUTES_USE.exec(await readFile(filePath, 'utf8'))
  if (!match) return []
  const comma = match[1].indexOf(',')
  const tags = stringLiterals(
    comma === -1 ? match[1] : match[1].slice(0, comma),
  )
  const omitted = new Set(
    comma === -1 ? [] : stringLiterals(match[1].slice(comma + 1)),
  )
  const host = new Set(
    tags.flatMap((tag) => [...hostAttributeNames(checker, tag)]),
  )
  if (host.size === 0) {
    return [
      `${name}: could not resolve host attributes for ${tags.join(' | ')}`,
    ]
  }
  const violations = []
  for (const prop of meta.props) {
    if (prop.global || !host.has(prop.name) || omitted.has(prop.name)) continue
    violations.push(
      `${name}: prop "${prop.name}" is also a native attribute of the host element; pass '${prop.name}' to GhostHostAttributes' omitted keys`,
    )
  }
  for (const event of meta.events) {
    const listener = `on${event.name.charAt(0).toUpperCase()}${event.name.slice(1)}`
    if (!host.has(listener) || omitted.has(listener)) continue
    violations.push(
      `${name}: native listener "${listener}" collides with an emitted event; pass '${listener}' to GhostHostAttributes' omitted keys`,
    )
  }
  return violations
}

export { compareManifestMemberNames }

export function buildDerivedContract(meta, { name, packageName }) {
  const violations = []
  const props = []
  const events = []
  const models = []
  const slots = []
  const exposed = []

  for (const prop of meta.props) {
    if (prop.global) continue
    if (!PROP_NAME.test(prop.name)) {
      violations.push(
        `${name}: prop "${prop.name}" is not a camelCase public prop`,
      )
      continue
    }
    const optional = !prop.required
    const parsedDefault = optional
      ? parseDefaultValue(prop.default)
      : { present: false }
    const type = normalizeType(prop.type, { optional })
    const entry = {
      name: prop.name,
      type,
      values: propValues(type, meta.propLiterals?.get(prop.name)),
      required: prop.required,
      description: prop.description,
      deprecated: isDeprecated(prop.tags),
    }
    if (parsedDefault.present) entry.default = parsedDefault.value
    props.push(entry)
  }

  const propByName = new Map(props.map((prop) => [prop.name, prop]))

  for (const event of meta.events) {
    if (!EVENT_NAME.test(event.name)) {
      violations.push(
        `${name}: event "${event.name}" is not a public emit name`,
      )
      continue
    }
    const payloadType = eventPayloadType(event.type)
    const update = event.name.match(UPDATE_EVENT)
    if (update) {
      const modelProp = propByName.get(update[1])
      if (modelProp) {
        models.push({
          prop: modelProp.name,
          event: event.name,
          type: modelProp.type,
          description: event.description,
        })
        continue
      }
    }
    events.push({
      name: event.name,
      payloadType,
      description: event.description,
    })
  }

  for (const slot of meta.slots) {
    if (!SLOT_NAME.test(slot.name)) {
      violations.push(`${name}: slot "${slot.name}" is not a public slot name`)
      continue
    }
    const slotProps = derivedBindings(slot.props)
    if (slot.receivesBindings && slotProps.length === 0 && !slot.bindingType) {
      violations.push(
        `${name}: slot "${slot.name}" receives bindings of a type the manifest cannot list; type them with an exported interface`,
      )
      continue
    }
    slots.push({
      name: slot.name,
      ...(slot.enabledBy ? { enabledBy: slot.enabledBy } : {}),
      receivesBindings: slot.receivesBindings,
      ...(slot.bindingType
        ? { bindingType: normalizeType(slot.bindingType) }
        : {}),
      props: slotProps,
      description: slot.description,
    })
  }

  const dynamicSlots = meta.dynamicSlots.map((slot) => ({
    ...slot,
    bindingType: normalizeType(slot.bindingType),
    props: derivedBindings(slot.props),
  }))

  for (const member of meta.exposed) {
    if (member.name.startsWith('$')) continue
    if (!EXPOSED_NAME.test(member.name)) {
      violations.push(
        `${name}: exposed "${member.name}" is not a public template-ref name`,
      )
      continue
    }
    const optional = member.type.includes('| undefined')
    exposed.push({
      name: member.name,
      kind: exposedKind(member.type),
      type: normalizeType(member.type, { optional }),
      description: member.description,
    })
  }

  return {
    violations,
    derived: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      source: 'generated',
      name,
      package: packageName,
      description: meta.description ?? '',
      ...(meta.typeParameters.length > 0
        ? { typeParameters: meta.typeParameters }
        : {}),
      props: sortMembersByName(props),
      models: sortModelsByProp(models),
      events: sortMembersByName(events),
      slots: sortMembersByName(slots),
      ...(dynamicSlots.length > 0 ? { dynamicSlots } : {}),
      exposed: sortMembersByName(exposed),
    },
  }
}

function existingByName(list) {
  const map = new Map()
  if (!Array.isArray(list)) return map
  for (const item of list) {
    if (item && typeof item === 'object' && typeof item.name === 'string') {
      map.set(item.name, item)
    }
  }
  return map
}

function existingByProp(list) {
  const map = new Map()
  if (!Array.isArray(list)) return map
  for (const item of list) {
    if (item && typeof item === 'object' && typeof item.prop === 'string') {
      map.set(item.prop, item)
    }
  }
  return map
}

/**
 * The manifest `spec` field for an approved spec reference, or `undefined`.
 *
 * `spec` is derived only from approved spec frontmatter, never carried over
 * from the existing manifest: if a spec loses approval (or its file is
 * removed), regeneration must drop the stale reference rather than keep
 * advertising an approval that no longer exists. Only `path`, `status`, and
 * `evidence` are copied; the reference's root `component` stays out of the
 * published manifest.
 */
function approvedSpecField(specMetadata) {
  return specMetadata && specMetadata.status === 'approved'
    ? {
        path: specMetadata.path,
        status: 'approved',
        ...(specMetadata.evidence ? { evidence: specMetadata.evidence } : {}),
      }
    : undefined
}

/**
 * A handwritten manifest (a themed wrapper, which has no `Ghost*.vue` source)
 * with its `spec` refreshed from approved spec frontmatter, the same input
 * generated manifests use. A themed wrapper is checked on the headless spec
 * it wraps, so the spec that claims its name supplies the link. Every other
 * field, and the key order, stays as written.
 *
 * @param {Record<string, unknown>} manifest
 * @param {{ path: string, status: string, evidence?: string } | undefined} specMetadata
 */
export function withApprovedSpec(manifest, specMetadata) {
  const spec = approvedSpecField(specMetadata)
  if (!spec) {
    const rest = { ...manifest }
    delete rest.spec
    return rest
  }
  // Replace in place when the field exists so a refresh is a one-field diff;
  // otherwise append it where mergeManifest puts it.
  return Object.hasOwn(manifest, 'spec')
    ? Object.fromEntries(
        Object.entries(manifest).map(([key, value]) =>
          key === 'spec' ? [key, spec] : [key, value],
        ),
      )
    : { ...manifest, spec }
}

/**
 * Slot bindings with the prose of an existing record of the same slot. Shared
 * by named slots, data-named slots and the forwarded slots of a themed
 * manifest.
 */
function mergeBindings(props, existing) {
  const prior = existingByName(existing)
  return props.map(({ name, type, description }) => ({
    name,
    type,
    description: memberDescription(
      prior.get(name)?.description,
      description,
      PLACEHOLDER_DESCRIPTIONS.slotProp(name),
    ),
  }))
}

/** The manifest's own schemaVersion, raised to `minimum` when it is older. */
function raisedSchemaVersion(version, minimum) {
  return atLeast(version, minimum) ? version : minimum
}

/**
 * A handwritten themed manifest with the generated 1.3.0 fields: `relations`,
 * and the bindings of each slot it forwards from the headless component. A
 * themed slot entry replaces the headless one for a reader, so without them
 * the slot would look as if nobody had recorded what it receives. A slot the
 * headless component does not have is the wrapper's own and stays as written.
 */
export function withForwardedContract(manifest, relations, headless) {
  if (!relations) {
    const rest = { ...manifest }
    delete rest.relations
    return rest
  }
  const forwarded = existingByName(headless?.slots)
  const next = {}
  for (const [key, value] of Object.entries(manifest)) {
    if (key === 'relations') continue
    next[key] =
      key === 'slots'
        ? value.map((slot) => {
            const source = forwarded.get(slot.name)
            return source
              ? {
                  ...source,
                  props: mergeBindings(source.props, slot.props),
                  description: slot.description,
                }
              : slot
          })
        : value
    if (
      key === (Object.hasOwn(manifest, 'summary') ? 'summary' : 'description')
    )
      next.relations = relations
  }
  next.schemaVersion = raisedSchemaVersion(
    manifest.schemaVersion,
    CURRENT_SCHEMA_VERSION,
  )
  return next
}

/** A handwritten manifest whose props list what the component accepts. */
export function withPropValues(manifest, literals) {
  if (!Array.isArray(manifest.props)) return manifest
  return {
    ...manifest,
    props: manifest.props.map((prop) => {
      const { name, type, ...rest } = prop
      delete rest.values
      const values = propValues(type, literals?.get(name))
      return { name, type, ...(values ? { values } : {}), ...rest }
    }),
  }
}

export function mergeManifest(
  derived,
  existing,
  specMetadata = undefined,
  relations = undefined,
) {
  const previous =
    existing && typeof existing === 'object' && !Array.isArray(existing)
      ? existing
      : {}
  const previousProps = existingByName(previous.props)
  const previousEvents = existingByName(previous.events)
  const previousSlots = existingByName(previous.slots)
  const previousExposed = existingByName(previous.exposed)
  const previousModels = existingByProp(previous.models)
  const previousTypeParameters = existingByName(previous.typeParameters)

  const props = derived.props.map((prop) => {
    const prior = previousProps.get(prop.name)
    return {
      name: prop.name,
      type: prop.type,
      ...(prop.values ? { values: prop.values } : {}),
      ...(Object.hasOwn(prop, 'default') ? { default: prop.default } : {}),
      required: prop.required,
      description: memberDescription(
        prior?.description,
        prop.description,
        PLACEHOLDER_DESCRIPTIONS.prop(prop.name),
      ),
      deprecated: prop.deprecated,
    }
  })

  const models = derived.models.map((model) => {
    const prior = previousModels.get(model.prop)
    return {
      prop: model.prop,
      event: model.event,
      type: model.type,
      description: memberDescription(
        prior?.description,
        model.description,
        PLACEHOLDER_DESCRIPTIONS.model(model.prop),
      ),
    }
  })

  const events = derived.events.map((event) => {
    const prior = previousEvents.get(event.name)
    return {
      name: event.name,
      payloadType: event.payloadType,
      description: memberDescription(
        prior?.description,
        event.description,
        PLACEHOLDER_DESCRIPTIONS.event(event.name),
      ),
    }
  })

  const slots = derived.slots.map((slot) => {
    const prior = previousSlots.get(slot.name)
    return {
      ...slot,
      props: mergeBindings(slot.props, prior?.props),
      description: memberDescription(
        prior?.description,
        slot.description,
        PLACEHOLDER_DESCRIPTIONS.slot(slot.name),
      ),
    }
  })

  const typeParameters = derived.typeParameters?.map((parameter) => ({
    ...parameter,
    description: memberDescription(
      previousTypeParameters.get(parameter.name)?.description,
      parameter.description,
      PLACEHOLDER_DESCRIPTIONS.typeParameter(parameter.name),
    ),
  }))

  const dynamicSlots = derived.dynamicSlots?.map((slot) => {
    const prior = previous.dynamicSlots?.find(
      ({ pattern }) => pattern === slot.pattern,
    )
    return {
      ...slot,
      props: mergeBindings(slot.props, prior?.props),
      description: memberDescription(
        prior?.description,
        slot.description,
        PLACEHOLDER_DESCRIPTIONS.slot(slot.pattern),
      ),
    }
  })

  const exposed = derived.exposed.map((member) => {
    const prior = previousExposed.get(member.name)
    return {
      name: member.name,
      kind: member.kind,
      type: member.type,
      description: memberDescription(
        prior?.description,
        member.description,
        PLACEHOLDER_DESCRIPTIONS.exposed(member.kind, member.name),
      ),
    }
  })

  const status =
    previous.status === 'experimental' ||
    previous.status === 'beta' ||
    previous.status === 'stable' ||
    previous.status === 'deprecated'
      ? previous.status
      : 'experimental'

  const accessibility =
    previous.accessibility &&
    typeof previous.accessibility === 'object' &&
    !Array.isArray(previous.accessibility)
      ? previous.accessibility
      : STUB_ACCESSIBILITY

  const styling =
    previous.styling &&
    typeof previous.styling === 'object' &&
    !Array.isArray(previous.styling)
      ? previous.styling
      : STUB_STYLING

  const examples = Array.isArray(previous.examples) ? previous.examples : []

  const spec = approvedSpecField(specMetadata)

  return {
    schemaVersion: raisedSchemaVersion(
      previous.schemaVersion,
      derived.schemaVersion,
    ),
    source: 'generated',
    name: derived.name,
    package: derived.package,
    status,
    description: memberDescription(
      previous.description,
      derived.description,
      PLACEHOLDER_DESCRIPTIONS.component(derived.name),
    ),
    // Human-written card copy with no SFC source. It is never generated or
    // defaulted from description: a missing summary must reach the
    // `pnpm manifests` summary check rather than ship a truncated paragraph.
    ...(typeof previous.summary === 'string'
      ? { summary: previous.summary }
      : {}),
    ...(relations ? { relations } : {}),
    ...(typeParameters ? { typeParameters } : {}),
    props,
    models,
    events,
    slots,
    ...(dynamicSlots ? { dynamicSlots } : {}),
    exposed,
    // Written by hand and compared with the running component by tests, so a
    // missing one stays missing for the `pnpm manifests` check to report.
    ...Object.fromEntries(
      BEHAVIOR_FIELDS.filter((field) => Object.hasOwn(previous, field)).map(
        (field) => [field, previous[field]],
      ),
    ),
    styling,
    accessibility,
    examples,
    ...(spec ? { spec } : {}),
  }
}

async function fileExists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function readJsonObject(path) {
  const value = JSON.parse(await readFile(path, 'utf8'))
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path} must contain a JSON object`)
  }
  return value
}

async function listVueComponents(srcDir) {
  const files = []
  for await (const file of glob('**/*.vue', { cwd: srcDir })) {
    if (!COMPONENT_FILE.test(basename(file))) continue
    files.push(file.replaceAll('\\', '/'))
  }
  return files.sort()
}

async function listManifestFiles(manifestsDir) {
  if (!(await fileExists(manifestsDir))) return []
  const files = []
  for await (const file of glob('*.manifest.json', { cwd: manifestsDir })) {
    files.push(file)
  }
  return files.sort()
}

export function resolveManifestPackage(repositoryRoot, spec) {
  return {
    directory: spec.directory,
    name: spec.name,
    srcDir:
      spec.srcDir ?? join(repositoryRoot, 'packages', spec.directory, 'src'),
    manifestsDir:
      spec.manifestsDir ??
      join(repositoryRoot, 'packages', spec.directory, 'manifests'),
    tsconfig:
      spec.tsconfig ??
      join(repositoryRoot, 'packages', spec.directory, 'tsconfig.json'),
  }
}

const checkers = new Map()

export function createMetaChecker(tsconfigPath) {
  const cached = checkers.get(tsconfigPath)
  if (cached) return cached
  const checker = createChecker(tsconfigPath, { schema: true })
  if (existsSync(HOST_ATTRIBUTES_FILE)) {
    checker.updateFile(HOST_ATTRIBUTES_FILE, HOST_ATTRIBUTES_STUB)
  }
  checkers.set(tsconfigPath, checker)
  return checker
}

export function resetMetaCheckers() {
  checkers.clear()
}

const TypeMetaUnknown = 0
const TypeMetaFunction = 2

// vue-component-meta handles constructor instances. Generic SFC declarations
// carry their template-ref contract in the third (expose callback) parameter.
function genericExposedMembers(program, filePath) {
  const source = program.getSourceFile(filePath)
  const checker = program.getTypeChecker()
  const component = checker
    .getExportsOfModule(checker.getSymbolAtLocation(source))
    .find((symbol) => symbol.name === 'default')
  const signature = checker
    .getTypeOfSymbolAtLocation(component, source)
    .getCallSignatures()[0]
  if (!signature?.typeParameters?.length) return []
  const expose = signature.parameters[2]
  if (!expose) return []
  const callback = checker.getNonNullableType(
    checker.getTypeOfSymbolAtLocation(expose, source),
  )
  const instance = callback.getCallSignatures()[0]?.parameters[0]
  if (!instance) return []
  return checker
    .getTypeOfSymbolAtLocation(instance, source)
    .getProperties()
    .map((member) => ({
      name: member.name,
      type: checker
        .typeToString(
          checker.getTypeOfSymbolAtLocation(member, source),
          source,
          ts.TypeFormatFlags.NoTruncation,
        )
        // TypeScript names the engine's source file, which consumers cannot
        // import. `@ghostvue/vue` exports the type under the same name.
        .replaceAll(/import\(["']@ghostvue\/core\/[^"']+["']\)\./g, ''),
      description: ts.displayPartsToString(
        member.getDocumentationComment(checker),
      ),
    }))
}

// A generic SFC reports a prop typed by one of its type parameters under that
// parameter's name, such as `Mode`, which says nothing to a reader. The
// constraint is what the prop accepts.
function typeParameterConstraints(program, filePath) {
  const source = program.getSourceFile(filePath)
  const checker = program.getTypeChecker()
  const component = checker
    .getExportsOfModule(checker.getSymbolAtLocation(source))
    .find((symbol) => symbol.name === 'default')
  const signature = checker
    .getTypeOfSymbolAtLocation(component, source)
    .getCallSignatures()[0]
  return new Map(
    (signature?.typeParameters ?? []).flatMap((parameter) => {
      const constraint = parameter.getConstraint()
      return constraint
        ? [
            [
              parameter.symbol.name,
              checker.typeToString(
                constraint,
                source,
                ts.TypeFormatFlags.NoTruncation,
              ),
            ],
          ]
        : []
    }),
  )
}

export function extractComponentMeta(checker, filePath) {
  const meta = checker.getComponentMeta(filePath)
  if (meta.type === TypeMetaUnknown) {
    throw new Error(
      `vue-component-meta could not load ${filePath} as a Vue component. Include the file from the package tsconfig.`,
    )
  }
  const program = checker.getProgram()
  const contract = {
    ...meta,
    ...readSlotContract(program, filePath),
    propLiterals: readPropLiterals(program, filePath),
  }
  if (meta.type !== TypeMetaFunction) return contract
  const constraints = typeParameterConstraints(program, filePath)
  return {
    ...contract,
    props: meta.props.map((prop) => {
      const constraint = constraints.get(
        normalizeType(prop.type, { optional: true }),
      )
      return constraint ? { ...prop, type: constraint } : prop
    }),
    exposed:
      meta.exposed.length === 0
        ? genericExposedMembers(program, filePath)
        : meta.exposed,
  }
}

export async function syncRepositoryManifests({
  repositoryRoot,
  write = false,
  packages = MANIFEST_PACKAGES,
  componentNames,
} = {}) {
  const selectedManifestFiles =
    componentNames &&
    new Set(
      componentNames.map((name) => `${pascalToKebab(name)}.manifest.json`),
    )
  const violations = []
  const written = []
  const checked = []
  const generatedFiles = new Set()
  const approvedSpecs = repositoryRoot
    ? await loadApprovedSpecMetadata(repositoryRoot)
    : new Map()
  const families = repositoryRoot ? await loadSpecFamilies(repositoryRoot) : []
  const exported =
    families.length > 0 ? await readPublicValueExportNames(repositoryRoot) : {}
  const headlessManifests = new Map()
  // Built only when a handwritten themed manifest needs it, and asked for one
  // component at a time: most exported components have no themed manifest.
  let themedProgram
  const readThemedLiterals = (name) => {
    const { tsconfig, srcDir } = resolveManifestPackage(repositoryRoot, {
      directory: 'themes',
    })
    // A fixture repository can have manifests and no packages.
    if (!existsSync(tsconfig)) return undefined
    themedProgram ??= createMetaChecker(tsconfig).getProgram()
    return readExportedPropLiterals(themedProgram, join(srcDir, 'index.ts'), [
      name,
    ]).get(name)
  }

  // Handwritten manifests keep their prose, but `spec`, `relations` and the
  // bindings of forwarded slots are derived the same way as on generated
  // ones: write mode refreshes them, check mode reports a stale one. Values
  // are compared, not text, so formatting elsewhere in a handwritten file is
  // never rewritten. Without a repository root there are no specs to read,
  // and a fixture's handwritten fields are left alone.
  const syncHandwritten = async (absolutePath, relativePath, manifest) => {
    if (!repositoryRoot || typeof manifest.name !== 'string') return
    const literals =
      manifest.package === THEMED_PACKAGE
        ? readThemedLiterals(manifest.name)
        : undefined
    violations.push(
      ...validatePropLiterals({ file: relativePath, manifest, literals }),
    )
    const next = withPropValues(
      withForwardedContract(
        withApprovedSpec(manifest, approvedSpecs.get(manifest.name)),
        deriveRelations(manifest, families, exported),
        headlessManifests.get(manifest.name),
      ),
      literals,
    )
    const stale = [
      'spec',
      'relations',
      'props',
      'slots',
      'schemaVersion',
    ].filter(
      (field) =>
        JSON.stringify(next[field] ?? null) !==
        JSON.stringify(manifest[field] ?? null),
    )
    if (stale.length === 0) return
    if (write) {
      await writeFile(absolutePath, serializeManifest(next))
      written.push(relativePath)
      return
    }
    violations.push(
      `${relativePath} is stale (${stale.join(', ')}) versus the approved spec, the headless component or the props of the wrapper. Run pnpm manifests:write`,
    )
  }

  for (const spec of packages) {
    const pkg = resolveManifestPackage(repositoryRoot, spec)
    const components = (await listVueComponents(pkg.srcDir)).filter(
      (file) =>
        !componentNames || componentNames.includes(basename(file, '.vue')),
    )
    if (components.length === 0) {
      for (const fileName of await listManifestFiles(pkg.manifestsDir)) {
        if (selectedManifestFiles && !selectedManifestFiles.has(fileName))
          continue
        const relativePath = posix.join(
          'packages',
          pkg.directory,
          'manifests',
          fileName,
        )
        const manifest = await readJsonObject(join(pkg.manifestsDir, fileName))
        if (manifest.source === 'generated') {
          violations.push(
            `${relativePath} has source "generated" but no matching Ghost*.vue under ${pkg.srcDir}`,
          )
          continue
        }
        await syncHandwritten(
          join(pkg.manifestsDir, fileName),
          relativePath,
          manifest,
        )
      }
      continue
    }

    if (!(await fileExists(pkg.tsconfig))) {
      violations.push(
        `Missing tsconfig for ${pkg.name} components: ${pkg.tsconfig}`,
      )
      continue
    }

    const checker = createMetaChecker(pkg.tsconfig)

    for (const relative of components) {
      const name = basename(relative, '.vue')
      const kebab = pascalToKebab(name)
      const fileName = `${kebab}.manifest.json`
      const absoluteSfc = join(pkg.srcDir, relative)
      const absoluteManifest = join(pkg.manifestsDir, fileName)
      const relativeManifest = posix.join(
        'packages',
        pkg.directory,
        'manifests',
        fileName,
      )
      generatedFiles.add(join(pkg.manifestsDir, fileName))

      let meta
      try {
        meta = extractComponentMeta(checker, absoluteSfc)
      } catch (error) {
        violations.push(error instanceof Error ? error.message : String(error))
        continue
      }

      const { derived, violations: derivedViolations } = buildDerivedContract(
        meta,
        { name, packageName: pkg.name },
      )
      derivedViolations.push(
        ...(await hostAttributeCollisions(checker, absoluteSfc, meta, name)),
      )
      violations.push(...derivedViolations)
      if (derivedViolations.length > 0) continue

      const existing = (await fileExists(absoluteManifest))
        ? await readJsonObject(absoluteManifest)
        : null
      const next = mergeManifest(
        derived,
        existing,
        approvedSpecs.get(name),
        deriveRelations(derived, families, exported),
      )
      if (pkg.name === HEADLESS_PACKAGE) headlessManifests.set(name, next)
      violations.push(
        ...validatePropLiterals({
          file: relativeManifest,
          manifest: next,
          literals: meta.propLiterals,
        }),
      )
      const serialized = serializeManifest(next)
      checked.push(relativeManifest)

      if (write) {
        await mkdir(pkg.manifestsDir, { recursive: true })
        await writeFile(absoluteManifest, serialized)
        written.push(relativeManifest)
        continue
      }

      if (!existing) {
        violations.push(
          `Missing manifest for ${name} (${absoluteSfc}). Run pnpm manifests:write`,
        )
        continue
      }

      const current = await readFile(absoluteManifest, 'utf8')
      if (current !== serialized) {
        violations.push(
          `${relativeManifest} is stale versus ${relative}. Run pnpm manifests:write`,
        )
      }
    }

    for (const fileName of await listManifestFiles(pkg.manifestsDir)) {
      if (selectedManifestFiles && !selectedManifestFiles.has(fileName))
        continue
      const absoluteManifest = join(pkg.manifestsDir, fileName)
      if (generatedFiles.has(absoluteManifest)) continue
      const relativePath = posix.join(
        'packages',
        pkg.directory,
        'manifests',
        fileName,
      )
      const manifest = await readJsonObject(absoluteManifest)
      if (manifest.source === 'generated') {
        violations.push(
          `${relativePath} has source "generated" but no matching Ghost*.vue`,
        )
        continue
      }
      await syncHandwritten(absoluteManifest, relativePath, manifest)
    }
  }

  return { ok: violations.length === 0, violations, written, checked }
}

/** Shared schema validation for the repository gate and scoped verification. */
export async function validateManifestSchemas(repositoryRoot, files) {
  const schema = await readJsonObject(
    join(repositoryRoot, 'schemas/component-manifest.schema.json'),
  )
  const ajv = new Ajv2020({ allErrors: true, strict: true })
  const validate = ajv.compile(schema)
  const violations = []
  for (const file of files) {
    const manifest = await readJsonObject(join(repositoryRoot, file))
    if (!validate(manifest)) {
      violations.push(`${file}: ${ajv.errorsText(validate.errors)}`)
      continue
    }
    violations.push(...attributesListedAsStates(file, manifest))
  }
  return violations
}

/*
 * `styling.states` holds values of `data-state`, so an attribute written there
 * is published as `data-state="data-…"`, which nothing renders. The published
 * schema allows the name, so this is a rule of the repository and not of the
 * format.
 */
function attributesListedAsStates(file, manifest) {
  return (manifest.styling?.states ?? []).flatMap(({ name }, index) =>
    name.startsWith('data-')
      ? [
          `${file}: data/styling/states/${index}/name "${name}" is an attribute, not a data-state value; list it in styling.attributes`,
        ]
      : [],
  )
}
