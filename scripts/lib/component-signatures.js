/**
 * Writes `llms-components.txt`: what a consumer types to use each public
 * component, short enough to read whole.
 *
 * The lines come from the code that answers `get_component`, so the file and
 * the MCP server cannot describe a component differently. The examples are cut
 * from the tested files under `examples/`.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

import { readPublicValueExportNames } from './component-registries.js'
import { importTypeScriptModule } from './mcp-asset-sources.js'
import { readThemeStylesheets } from './theme-stylesheets.js'

/**
 * @typedef {import('../../packages/mcp/src/component-catalog').ComponentCatalog} ComponentCatalog
 * @typedef {import('../../packages/mcp/src/component-catalog').ComponentPackage} ComponentPackage
 * @typedef {import('../../packages/mcp/src/component-family').ComponentFamily} ComponentFamily
 * @typedef {ComponentFamily['components'][number]} ComponentSummary
 * @typedef {NonNullable<import('vue/compiler-sfc').SFCTemplateBlock['ast']>['children'][number]} TemplateNode
 * @typedef {Extract<TemplateNode, { type: 1 }>} ElementNode
 */

const HEADLESS = '@ghostvue/vue'
const THEMED = '@ghostvue/themes'
const MANIFEST_SUFFIX = '.manifest.json'
const USUAL_EXPOSED = ['element', 'focus', 'blur']

/** `NodeTypes.ELEMENT` and `NodeTypes.COMMENT` of the Vue compiler. */
const ELEMENT = 1
const COMMENT = 3

const HEADER = `# GhostVue component signatures

> What you type to use each component: its package, props, models, events, slots and one small example cut from a tested file.

- Import a component from the package in its heading. A part (\`###\`) comes from the package of its family unless its heading names another.
- \`name?\` is optional and \`= value\` is its default. A slot lists its slot props in parentheses, where \`name?\` can be \`undefined\`.
- A component from \`${THEMED}\` is styled, and the app loads \`${THEMED}/default.css\` once. The same name from \`${HEADLESS}\` has no styles, no \`themed props\`, and other defaults where a line says so.
- \`as GhostName\` stands for what the entry of that component says at the same place.
- \`styles\` is a stylesheet to load after \`default.css\`, which does not contain it.
- \`requires\` is a component that has to be around this one.
- A template ref offers \`element\`, \`focus()\` and \`blur()\`, unless \`exposed\` lists something else.
- Each family ends with an example and its id. It leaves out the script, classes and repeated siblings. /llms.txt lists the guides, and /llms-full.txt holds the whole examples.`

/**
 * The catalog the MCP server reads from its bundle, read from the sources.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<ComponentCatalog>}
 */
async function readCatalog(repositoryRoot) {
  const sources = /** @type {const} */ ([
    [HEADLESS, 'vue'],
    [THEMED, 'themes'],
  ])
  const entries = await Promise.all(
    sources.map(async ([pkg, directory]) => {
      const root = join(repositoryRoot, 'packages', directory, 'manifests')
      const files = (await readdir(root)).filter((file) =>
        file.endsWith(MANIFEST_SUFFIX),
      )
      return Promise.all(
        files.sort().map(async (file) => {
          const fields = JSON.parse(await readFile(join(root, file), 'utf8'))
          return {
            family: file.slice(0, -MANIFEST_SUFFIX.length),
            package: pkg,
            manifestPath: `packages/${directory}/manifests/${file}`,
            relatedManifest: undefined,
            name: fields.name,
            manifest: { valid: /** @type {const} */ (true), fields },
          }
        }),
      )
    }),
  )
  const names = await readPublicValueExportNames(repositoryRoot)
  return {
    entries: entries.flat(),
    exports: {
      [HEADLESS]: { importPaths: [HEADLESS], names: new Set(names[HEADLESS]) },
      [THEMED]: { importPaths: [THEMED], names: new Set(names[THEMED]) },
    },
    stylesheets: await readThemeStylesheets(repositoryRoot),
  }
}

/**
 * Drops the description of a signature line, except a text without which the
 * line leads to code that fails.
 *
 * @param {string} line
 */
function withoutDescription(line) {
  const start = line.indexOf(' // ')
  if (start === -1) return line
  const text = line.slice(start + ' // '.length)
  return /^(?:Deprecated|Needs its name in|Name from)\b/u.test(text)
    ? line
    : line.slice(0, start)
}

/**
 * Lists and objects as defaults are code, which the manifests keep as text.
 *
 * @param {string} line
 */
const withPlainDefault = (line) =>
  line.replace(
    / = ("[[{].*[\]}]")$/u,
    (_, text) => ` = ${String(JSON.parse(text))}`,
  )

/**
 * @param {string} label
 * @param {readonly string[] | undefined} values
 */
const listLine = (label, values) =>
  values && values.length > 0 ? [`${label}: ${values.join('; ')}`] : []

/**
 * Nearly half of the components expose the same three members, which the
 * header states once.
 *
 * @param {readonly string[]} names
 */
function exposedLine(names) {
  const isUsual =
    names.length === USUAL_EXPOSED.length &&
    USUAL_EXPOSED.every((name) => names.includes(name))
  return isUsual ? [] : listLine('exposed', names.length > 0 ? names : ['none'])
}

/** @param {string} line */
const propName = (line) => /^[^?:]+/u.exec(line)?.[0]

/**
 * The default in a prop line. The manifests quote strings in both ways.
 *
 * @param {string} line
 */
const defaultOf = (line) =>
  / = (?!>)(.*)$/u.exec(line)?.[1]?.replace(/\\?["']/gu, "'")

/**
 * @param {ComponentSummary} component
 * @param {ComponentSummary | undefined} headless The component of the same
 * name without styles.
 */
function componentLines(component, headless) {
  const signature = (/** @type {string} */ line) =>
    withPlainDefault(withoutDescription(line))
  const props = (component.props ?? []).map(signature)
  const headlessProps = (headless?.props ?? []).map(signature)
  const headlessNames = new Set(headlessProps.map(propName))
  const isHeadless = (/** @type {string} */ line) =>
    headlessNames.has(propName(line))
  return [
    ...listLine('props', props.filter(isHeadless)),
    ...listLine(
      `defaults in '${HEADLESS}'`,
      headlessProps.flatMap((line) => {
        const name = propName(line)
        const value = defaultOf(line)
        const styled = props.find((other) => propName(other) === name)
        // One manifest can leave a default out, which says nothing about it.
        const differs =
          styled && value && (defaultOf(styled) ?? value) !== value
        return differs ? [`${name} = ${value}`] : []
      }),
    ),
    ...listLine(
      'themed props',
      props.filter((line) => !isHeadless(line)),
    ),
    ...listLine('v-model', component.models),
    ...listLine('events', component.events?.map(withoutDescription)),
    ...listLine(
      'slots',
      // Slot props that can be missing, written like the props of a component.
      component.slots?.map((line) =>
        withoutDescription(line).replace(
          /\b(\w+): ([^,()]+) \| undefined(?=[,)])/gu,
          '$1?: $2',
        ),
      ),
    ),
    ...exposedLine(component.exposed ?? []),
    ...listLine('requires', component.setup?.providers),
  ]
}

/** A slot with its props. Shorter than a reference to the same one is rare. */
const SLOT = /([\w:${}.-]+)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gu

/**
 * Parts that an application can arrange itself take the same props and slots as
 * the component that arranges them, which the family states once.
 *
 * @param {readonly string[]} lines Of the part.
 * @param {readonly string[]} rootLines
 * @param {string} root
 */
function withoutRepeats(lines, rootLines, root) {
  const reference = `as ${root}`
  const rootSlots = new Set(
    rootLines.find((line) => line.startsWith('slots: '))?.match(SLOT),
  )
  return lines.map((line) => {
    const label = line.slice(0, line.indexOf(': '))
    if (label === 'slots') {
      return line.replace(SLOT, (slot, name, props) =>
        rootSlots.has(slot) && props.length > reference.length
          ? `${name}(${reference})`
          : slot,
      )
    }
    return rootLines.includes(line) &&
      line.length > label.length + 2 * reference.length
      ? `${label}: ${reference}`
      : line
  })
}

/**
 * The source of a template element as a short example. It loses what doesn't
 * help to use the component: comments, classes of a stylesheet that isn't
 * shown, further siblings of the same component, and the indentation it had in
 * the file. A sibling with `v-for` or a condition stays, because it is seldom
 * a repetition: one row can be a spacer and the next the data.
 *
 * @param {ElementNode} element
 */
function shortSource(element) {
  const { start, source } = element.loc
  /** @type {[from: number, to: number][]} */
  const cuts = []
  /** @param {TemplateNode} node */
  const cut = (node) =>
    cuts.push([
      node.loc.start.offset - start.offset,
      node.loc.end.offset - start.offset,
    ])
  /** @param {ElementNode} parent */
  const visit = (parent) => {
    const seen = new Set()
    for (const node of parent.children) {
      if (node.type === COMMENT) cut(node)
      if (node.type !== ELEMENT) continue
      const isStructural = node.props.some(({ name }) =>
        ['if', 'else-if', 'else', 'for'].includes(name),
      )
      if (node.tag.startsWith('Ghost') && seen.has(node.tag) && !isStructural) {
        cut(node)
        continue
      }
      seen.add(node.tag)
      visit(node)
    }
  }
  visit(element)

  let kept = ''
  let position = 0
  for (const [from, to] of cuts) {
    kept += source.slice(position, from)
    position = to
  }
  const indentation = ' '.repeat(start.column - 1)
  return (kept + source.slice(position))
    .replace(/\s+class="[^"]*"/gu, '')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) =>
      line.startsWith(indentation) ? line.slice(indentation.length) : line,
    )
    .join('\n')
}

/**
 * Whether an excerpt says where everything in it comes from. A reader can take
 * a missing name for one of the script, which the header says is left out, so
 * a slot prop or `v-for` item from further out has to come along. The same
 * goes for the element that a label attribute points to.
 *
 * @param {string} code
 * @param {import('vue/compiler-sfc').BindingMetadata} bindings
 */
function standsAlone(code, bindings) {
  const { code: render, errors } = compileTemplate({
    source: code,
    filename: 'Usage.vue',
    id: 'usage',
    compilerOptions: { bindingMetadata: bindings },
  })
  const unknown = [...render.matchAll(/\b_ctx\.(\w+)/gu)].some(
    ([, name = '']) => !(name in bindings),
  )
  const isUnlabelled = [
    ...code.matchAll(/\s(?:for|aria-labelledby|aria-describedby)="([^"]+)"/gu),
  ].some(([, ids = '']) =>
    ids.split(/\s+/u).some((id) => !code.includes(` id="${id}"`)),
  )
  return errors.length === 0 && !unknown && !isUnlabelled
}

/**
 * The shortest use of a component in its examples, with as much around it as
 * it needs to stand alone.
 *
 * @param {string} repositoryRoot
 * @param {string} name
 * @param {readonly string[]} exampleIds
 */
async function smallestUsage(repositoryRoot, name, exampleIds) {
  /** @type {{ id: string; code: string }[]} */
  const usages = []
  for (const id of exampleIds) {
    const source = await readFile(
      join(repositoryRoot, 'examples', `${id}.vue`),
      'utf8',
    )
    const { descriptor } = parse(source, {
      // Production builds drop comments from the tree, but not from the source.
      templateParseOptions: { comments: true },
    })
    const bindings = compileScript(descriptor, { id }).bindings ?? {}
    /**
     * @param {readonly TemplateNode[]} nodes
     * @param {readonly ElementNode[]} around From the inside out.
     */
    const visit = (nodes, around) => {
      for (const node of nodes) {
        if (node.type !== ELEMENT) continue
        if (node.tag === name) {
          const code = [node, ...around]
            .filter(({ tag }) => tag !== 'template')
            .map(shortSource)
            .find((excerpt) => standsAlone(excerpt, bindings))
          if (code !== undefined) usages.push({ id, code })
        }
        visit(node.children, [node, ...around])
      }
    }
    visit(descriptor.template?.ast?.children ?? [], [])
  }
  const [first, ...rest] = usages
  if (first === undefined) {
    throw new Error(`No example has a use of ${name} that stands alone.`)
  }
  return rest.reduce(
    (best, usage) => (usage.code.length < best.code.length ? usage : best),
    first,
  )
}

/**
 * @param {string} repositoryRoot
 * @returns {Promise<string>}
 */
export async function renderComponentSignatures(repositoryRoot) {
  /** @type {typeof import('../../packages/mcp/src/component-family')} */
  const { describeFamily, placeOf } = await importTypeScriptModule(
    repositoryRoot,
    'packages/mcp/src/component-family.ts',
  )
  const catalog = await readCatalog(repositoryRoot)
  /** @type {Map<string, import('../../packages/mcp/src/component-family').ComponentPlace>} */
  const places = new Map()
  for (const { package: pkg, name } of catalog.entries) {
    if (name === undefined || !catalog.exports[pkg].names.has(name)) continue
    const place = placeOf(catalog, pkg, name)
    places.set(place.root, place)
  }

  const families = await Promise.all(
    [...places.values()]
      .sort((left, right) => (left.root < right.root ? -1 : 1))
      .map(async (place) => {
        const [headless, themed] = /** @type {const} */ ([
          HEADLESS,
          THEMED,
        ]).map(
          (pkg) =>
            new Map(
              describeFamily(catalog, {
                package: pkg,
                place,
                names: place.names,
                detail: 'compact',
              }).components.map((component) => [
                component.name,
                { package: pkg, component },
              ]),
            ),
        )
        // The styled component when there is one, for each name of the family.
        const components = new Map([...(headless ?? []), ...(themed ?? [])])
        const root = components.get(place.root)
        if (root === undefined) {
          throw new Error(`No package exports ${place.root}.`)
        }
        const rootLines = componentLines(
          root.component,
          headless?.get(place.root)?.component,
        )
        const entries = place.names.flatMap((name) => {
          const entry = components.get(name)
          if (entry === undefined) return []
          const { component, package: pkg } = entry
          const isPart = name !== place.root
          const from = isPart && pkg === root.package ? '' : ` from '${pkg}'`
          return [
            `${isPart ? '###' : '##'} ${name}${from}: ${component.summary}`,
            ...(isPart
              ? withoutRepeats(
                  componentLines(component, headless?.get(name)?.component),
                  rootLines,
                  place.root,
                )
              : rootLines),
          ]
        })
        const styles = catalog.stylesheets.recipes.filter(
          (recipe) =>
            recipe.family === place.family && !recipe.includedInDefault,
        )
        const usage = await smallestUsage(
          repositoryRoot,
          place.root,
          root.component.examples ?? [],
        )
        return [
          entries[0],
          ...listLine(
            'styles',
            styles.map(({ specifier }) => `'${specifier}'`),
          ),
          ...entries.slice(1),
          `\`\`\`vue ${usage.id}`,
          usage.code,
          '```',
        ].join('\n')
      }),
  )
  return `${[HEADER, ...families].join('\n\n')}\n`
}
