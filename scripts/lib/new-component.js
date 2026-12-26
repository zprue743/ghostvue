import { existsSync } from 'node:fs'
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { format, resolveConfig } from 'prettier'

import {
  deriveRelations,
  loadSpecFamilies,
} from './component-manifest-relations.js'
import {
  CURRENT_SCHEMA_VERSION,
  pascalToKebab,
  serializeManifest,
} from './component-manifests.js'
import { readPublicValueExportNames } from './component-registries.js'
import { loadApprovedSpecMetadata } from './component-specs.js'
import {
  beginMarker,
  endMarker,
  renderComponentApi,
  renderStylingHooks,
  STYLING_BLOCK_PREFIX,
} from './docs-api.js'
import { execPackageManagerSync } from './package-manager.js'

const BUNDLE_SIZE_BUDGETS_PATH = 'scripts/bundle-size-budgets.json'
/**
 * Provisional gzip allowance for the neutral scaffold's component code.
 */
const SCAFFOLD_BUNDLE_BUDGET_BYTES = 2000
const SCAFFOLD_RECIPE_BUDGET_BYTES = 300

const THEME_DOC_PATH = 'docs/themes/default.md'
const WRAPPER_TABLE_HEADING = '### Scoped styles and wrapper roots'
const CONTENTS_ROW_LABEL = '`display: contents` span'

/**
 * Add `name` to the components cell of the `display: contents` row in the
 * wrapper table of docs/themes/default.md, keeping the list alphabetical.
 * Prettier realigns the table afterwards.
 */
function addContentsWrapperRow(markdown, name) {
  const headingIndex = markdown.indexOf(WRAPPER_TABLE_HEADING)
  const lines = markdown.split('\n')
  let offset = 0
  for (const [index, line] of lines.entries()) {
    const start = offset
    offset += line.length + 1
    if (headingIndex === -1 || start < headingIndex || !line.startsWith('|'))
      continue
    const cells = line.split('|')
    if (cells[1]?.trim() !== CONTENTS_ROW_LABEL) continue
    const names = [...(cells[2] ?? '').matchAll(/`(Ghost\w+)`/g)].map(
      ([, component]) => component,
    )
    if (names.includes(name))
      throw new Error(`${name} is already listed in ${THEME_DOC_PATH}`)
    cells[2] = ` ${[...names, name]
      .sort()
      .map((component) => `\`${component}\``)
      .join(', ')} `
    lines[index] = cells.join('|')
    return lines.join('\n')
  }
  throw new Error(
    `No "${CONTENTS_ROW_LABEL}" row under "${WRAPPER_TABLE_HEADING}" in ${THEME_DOC_PATH}`,
  )
}

function stableStringify(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

/** Normalize the optional Ghost prefix, rejecting paths and invalid identifiers. */
export function componentIdentity(input) {
  if (typeof input !== 'string' || !/^[A-Z][A-Za-z0-9]*$/.test(input)) {
    throw new Error(
      'Use a PascalCase component name, for example Switch or GhostSwitch.',
    )
  }
  const suffix = input.startsWith('Ghost') ? input.slice(5) : input
  if (!/^[A-Z][A-Za-z0-9]*$/.test(suffix)) {
    throw new Error('The Ghost prefix must be followed by a PascalCase name.')
  }
  const name = `Ghost${suffix}`
  const slug = pascalToKebab(name).slice(6)
  if (slug.length < 2)
    throw new Error(
      'Component names need at least two characters for manifest example ids.',
    )
  return { name, suffix, slug }
}

function manifest(
  name,
  packageName,
  slug,
  { headlessOnly = false, relations } = {},
) {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    source: packageName === '@ghostvue/vue' ? 'generated' : 'handwritten',
    name,
    package: packageName,
    status: 'experimental',
    // Published copy (npm manifest, docs catalog card). Keep it addressed to
    // consumers: `pnpm manifests` rejects contributor workflow wording here.
    description:
      'Neutral content container. Widget behavior is not implemented yet.',
    // Docs catalog card copy: 12 words or fewer, checked by `pnpm manifests`.
    summary: 'Neutral content container.',
    ...(relations ? { relations } : {}),
    props: [],
    models: [],
    events: [],
    slots: [
      {
        name: 'default',
        receivesBindings: false,
        props: [],
        description: 'Container content.',
      },
    ],
    exposed: [
      {
        name: 'element',
        kind: 'property',
        type: 'HTMLElement | null',
        description: 'Root element after mount; null before mount.',
      },
    ],
    // A themed wrapper inherits these from the headless manifest.
    ...(packageName === '@ghostvue/vue'
      ? {
          host: { kind: 'native', element: 'div' },
          form: { control: 'none' },
          setup: { providers: [], portal: 'never' },
          warnings: [],
        }
      : {}),
    styling: {
      parts: [{ name: 'root', description: 'Neutral content container.' }],
      states: [],
      cssProperties:
        packageName === '@ghostvue/themes'
          ? [
              {
                name: '--ghost-surface-fg',
                description: 'Inherited text color.',
              },
            ]
          : [],
    },
    accessibility: {
      role: 'generic',
      apgPattern: 'https://www.w3.org/WAI/ARIA/apg/',
      keyboard: {},
      requiredAriaAttributes: [],
    },
    // The lead example belongs to the layer it imports from: the themed
    // manifest by default, the headless one when no themed wrapper exists.
    examples:
      packageName === (headlessOnly ? '@ghostvue/vue' : '@ghostvue/themes')
        ? [`${slug}/basic`]
        : [],
  }
}

/**
 * Follow-up steps printed after scaffolding. They mirror the focused local
 * checks and CI policy in docs/contributing/testing-rules.md: contributors run
 * component-scoped checks locally and rely on the `verify` and `browser` CI
 * checks for repository-wide verification, so full `pnpm verify` is only
 * suggested for cross-stage diagnosis.
 */
export function scaffoldNextSteps(input, { keptSpec = false } = {}) {
  const { name, suffix } = componentIdentity(input)
  return [
    'Next steps:',
    keptSpec
      ? '  1. Implement the approved specification; the scaffold kept it unchanged.'
      : '  1. Complete and approve the draft specification before implementing production behavior.',
    `  2. While implementing, run focused checks: pnpm verify:component ${suffix}`,
    '  3. Refresh generated metadata: pnpm manifests:write and pnpm docs:api:write.',
    '  4. Replace the provisional size budgets: pnpm build, then pnpm size:write.',
    `  5. Add visual baselines for ${name} examples with pnpm test:visual:docker, or label the PR update-baselines.`,
    '  6. Push a branch and require the GitHub verify and browser checks. Run pnpm verify locally only to diagnose a CI failure across stages.',
    '  Add a Changeset when the component changes a published package.',
  ]
}

/**
 * Draft specification written when none exists yet. Exported so tests can seed
 * the "spec approved before implementation" order the component workflow uses.
 */
export function draftSpecification(input, { headlessOnly = false } = {}) {
  const { name, slug } = componentIdentity(input)
  const base = `ghost-${slug}`
  return `---
schemaVersion: 1.0.0
component: ${name}
components:
  - ${name}
packages:
  - '@ghostvue/vue'${headlessOnly ? '' : "\n  - '@ghostvue/themes'"}
specStatus: draft
manifests:
  - packages/vue/manifests/${base}.manifest.json${headlessOnly ? '' : `\n  - packages/themes/manifests/${base}.manifest.json`}
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# ${name} specification

Status: draft; approval required before implementing production behavior.

Use the [component specification template](/components/spec-template) to replace
these draft scaffold notes before requesting design approval.

## Purpose and user problems

Neutral generated scaffold for \`${name}\`; replace with the user problem and
intended use cases before production implementation.

## Non-goals

Production widget behavior is outside this generated neutral container scaffold.

## Public API

Exposes the default slot, native attribute fallthrough, and \`element\` ref on
the root container until the approved API is specified.

## State model

Stateless neutral container scaffold; define controlled and uncontrolled state
transitions before implementation.

## Consumer data

The generated neutral scaffold does not accept consumer data collections.

## Accessibility contract

Renders a non-interactive container element; define roles, keyboard interaction,
and focus management before implementation.

## Rendering and customization

Exposes \`data-part="root"\` and \`data-${base}\` styling hooks plus default slot
composition.

## Environment behavior

Deterministic SSR markup with no browser-only side effects in the scaffold.

## Performance

Constant-time single-element render for the neutral scaffold container.

## Composition

Standalone neutral container scaffold until composition with existing primitives
is specified.

## Test plan

Includes scaffold unit, ${headlessOnly ? '' : 'themed wrapper ref, '}and Playwright/Axe smoke tests;
expand for full behavior coverage upon approval.

## Documentation plan

Includes \`docs/components/${slug}.md\` and \`examples/${slug}/basic.vue\`;
expand with API reference and edge-case guides upon approval.

## Compatibility and release impact

Unpublished draft scaffold; add a Changeset before shipping consumer-visible
behavior.

## Open architectural questions

Approve the \`${name}\` specification before implementing production behavior.
`
}

async function pathExists(path) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

/**
 * Plan all additions and wiring first; dry-run uses the identical validation.
 *
 * The component workflow approves the specification before implementation, so
 * an existing `docs/components/<slug>-spec.md` is kept as written instead of
 * blocking the run. Every other planned path still refuses to overwrite.
 *
 * `headlessOnly` skips everything in `@ghostvue/themes` (wrapper, recipe,
 * manifest, themed test, CSS import and budgets) and the public `use-ghost-*`
 * composable, for specs that rule out a themed wrapper or keep composables
 * internal. The lead example then imports from `@ghostvue/vue`.
 */
export async function scaffoldComponent(
  repositoryRoot,
  input,
  { dryRun = false, headlessOnly = false } = {},
) {
  const { name, suffix, slug } = componentIdentity(input)
  const base = `ghost-${slug}`
  const specPath = `docs/components/${slug}-spec.md`
  const keptSpec = await pathExists(join(repositoryRoot, specPath))
  // `pnpm manifests` derives `spec` and `relations` from approved frontmatter
  // for generated and handwritten (themed) manifests alike; write the same
  // fields so neither new manifest is stale on its first check.
  const families = keptSpec ? await loadSpecFamilies(repositoryRoot) : []
  const exported = keptSpec
    ? await readPublicValueExportNames(repositoryRoot)
    : {}
  const scaffoldManifest = (packageName) =>
    manifest(name, packageName, slug, {
      headlessOnly,
      relations: deriveRelations(
        { name, package: packageName },
        families,
        exported,
      ),
    })
  const vueManifest = scaffoldManifest('@ghostvue/vue')
  const themesManifest = scaffoldManifest('@ghostvue/themes')
  if (keptSpec) {
    const approved = (await loadApprovedSpecMetadata(repositoryRoot)).get(name)
    if (approved?.status === 'approved') {
      const spec = {
        path: approved.path,
        status: 'approved',
        ...(approved.evidence ? { evidence: approved.evidence } : {}),
      }
      vueManifest.spec = spec
      themesManifest.spec = { ...spec }
    }
  }
  // Pre-render the docs-api blocks so the new page already passes
  // `pnpm docs:api`, which requires both API blocks on every component page
  // and a styling block once the headless manifest declares a hook (the
  // scaffold declares `data-part="root"`). The new page's styling family is
  // its own manifest: a scaffold has no sub-components yet.
  const docsApiBlock = (block, entry, headless) =>
    [
      beginMarker(block),
      '',
      renderComponentApi(entry, {
        sourcePath: `packages/${block.split('/')[0]}/manifests/${base}.manifest.json`,
        headless,
      }),
      '',
      endMarker(block),
    ].join('\n')
  const stylingBlock = [
    beginMarker(`${STYLING_BLOCK_PREFIX}${base}`),
    '',
    renderStylingHooks([
      {
        manifest: vueManifest,
        sourcePath: `packages/vue/manifests/${base}.manifest.json`,
      },
    ]),
    '',
    endMarker(`${STYLING_BLOCK_PREFIX}${base}`),
  ].join('\n')
  const files = new Map([
    [
      `packages/vue/src/${base}.ts`,
      `/** Template ref contract for the ${name} scaffold. */
export interface ${name}Exposed {
  /** Root element after mount; null before mount. */
  readonly element: HTMLElement | null
}
`,
    ],
    [
      `packages/vue/src/use-${base}.ts`,
      `import { shallowRef } from 'vue'

export interface ${name}RootProps {
  class: '${base}'
  'data-part': 'root'
  'data-${base}': ''
}

/** Scaffold root hooks and ref. Replace with the approved behavior contract. */
export function use${name}() {
  const element = shallowRef<HTMLElement | null>(null)
  const rootProps: ${name}RootProps = {
    class: '${base}',
    'data-part': 'root',
    'data-${base}': '',
  }
  return {
    /** Root element after mount; null before mount. */
    element,
    /** Attributes for the root element. */
    rootProps,
  }
}
`,
    ],
    [
      `packages/vue/src/${name}.vue`,
      headlessOnly
        ? `<script setup lang="ts">
import { shallowRef } from 'vue'

import type { ${name}Exposed } from './${base}'
import type { GhostHostAttributes } from './ghost-host-attributes'

// Neutral scaffold only. Approve semantics before introducing widget behavior.
// Host attributes are type-only (docs/standards/typescript.md#stricttemplates):
// declare props before them and keep the tag in sync with the root element.
// No public composable: add an internal one when the approved behavior needs it.
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()
const element = shallowRef<HTMLElement | null>(null)
defineSlots<{ default(): unknown }>()
defineExpose<${name}Exposed>({
  get element() { return element.value },
})
</script>

<template>
  <div ref="element" class="${base}" data-part="root" data-${base}><slot /></div>
</template>
`
        : `<script setup lang="ts">
import type { ${name}Exposed } from './${base}'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { use${name} } from './use-${base}'

// Neutral scaffold only. Approve semantics before introducing widget behavior.
// Host attributes are type-only (docs/standards/typescript.md#stricttemplates):
// declare props before them and keep the tag in sync with the root element.
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()
const { element, rootProps } = use${name}()
defineSlots<{ default(): unknown }>()
defineExpose<${name}Exposed>({
  get element() { return element.value },
})
</script>

<template>
  <div ref="element" v-bind="rootProps"><slot /></div>
</template>
`,
    ],
    [
      `packages/themes/src/${base}.ts`,
      `import { defineComponent, ref } from 'vue'

import { ${name} as GhostUnstyled${suffix}, type ${name}Exposed } from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const ${name}Component = defineComponent({
  name: '${name}',
  inheritAttrs: false,
  setup(_props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<${name}Exposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies ${name}Exposed)

    return () => themedScope(GhostUnstyled${suffix}, { ref: inner }, slots)
  },
})

/** Themed scaffold; behavior remains in @ghostvue/vue. */
export const ${name} = ${name}Component as GhostThemedComponent<
  typeof ${name}Component,
  typeof GhostUnstyled${suffix}
>

export type { ${name}Exposed }
`,
    ],
    [
      `packages/themes/src/${base}.css`,
      `/* Scaffold recipe: replace after the component specification is approved. */
@layer ghostvue-theme {
  :where(.ghost-theme, .ghost-themed-scope) .${base}[data-${base}] {
    color: var(--ghost-surface-fg);
  }
}
`,
    ],
    [
      `packages/vue/manifests/${base}.manifest.json`,
      serializeManifest(vueManifest),
    ],
    [
      `packages/themes/manifests/${base}.manifest.json`,
      serializeManifest(themesManifest),
    ],
    [
      `docs/components/${slug}.md`,
      `# ${name}

Scaffold only: a neutral content container with a default slot, native attribute
fallthrough, and ${headlessOnly ? 'a headless `element` ref' : 'headless/themed `element` refs'}. It does not implement ${suffix} widget
semantics. Complete and approve the [specification](/specs/${slug}) before
using it in production.

## Example

<GhostExample id="${slug}/basic" />

## Styling hooks

${stylingBlock}

## API

${docsApiBlock(`vue/${base}`, vueManifest)}
${headlessOnly ? '' : `\n${docsApiBlock(`themes/${base}`, themesManifest, vueManifest)}\n`}
The root has \`data-part="root"\`, \`data-${base}\`, and class \`${base}\`.
${headlessOnly ? 'No themed wrapper is generated.' : 'The themed wrapper uses `--ghost-surface-fg`.'}

## Accessibility and follow-ups

The scaffold is a non-interactive div. Define keyboard behavior, roles, focus,
state, SSR requirements, and meaningful behavior tests in the specification.
`,
    ],
    [specPath, draftSpecification(name, { headlessOnly })],
    [
      `examples/${slug}/basic.vue`,
      `<script setup lang="ts">
import { ${name} } from '${headlessOnly ? '@ghostvue/vue' : '@ghostvue/themes'}'
</script>

<template><${name}>${suffix} scaffold content</${name}></template>
`,
    ],
    [
      `packages/vue/src/${name}.test.ts`,
      `import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import type { ${name}Exposed } from './${base}'
import ${name} from './${name}.vue'

describe('${name} scaffold', () => {
  it('renders slot content, forwards native attrs, and exposes the mounted root', () => {
    const component = ref<${name}Exposed | null>(null)
    const host = defineComponent({ setup: () => () => h(${name}, { ref: component, id: 'scaffold' }, () => 'Content') })
    const wrapper = mount(host)
    expect(wrapper.text()).toBe('Content')
    expect(wrapper.attributes('id')).toBe('scaffold')
    expect(wrapper.attributes('data-part')).toBe('root')
    expect(wrapper.attributes('data-${base}')).toBe('')
    expect(component.value?.element).toBe(wrapper.element)
    wrapper.unmount()
  })
})
`,
    ],
    [
      `tests/integration/${base}-themed.test.ts`,
      `import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { ${name}, type ${name}Exposed } from '../../packages/themes/src/index'

describe('themed ${name} scaffold', () => {
  it('exposes the mounted content root through the public themed export', () => {
    const component = ref<${name}Exposed | null>(null)
    const host = defineComponent({ setup: () => () => h(${name}, { ref: component }, () => 'Content') })
    const wrapper = mount(host)
    const exposed = component.value
    expect(exposed?.element).toBe(wrapper.get('[data-${base}]').element)
    expect(exposed?.element).not.toBe(wrapper.element)
    wrapper.unmount()
    expect(exposed?.element).toBeNull()
  })
})
`,
    ],
    [
      `tests/e2e/${base}.spec.ts`,
      `import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'

// Extend with keyboard, focus and state assertions after spec approval.
test('${name} scaffold renders accessible content', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(\`\${playground.url}/examples.html?id=${slug}/basic\`)
    await expect(page.locator('[data-${base}]')).toHaveText('${suffix} scaffold content')
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})
`,
    ],
  ])

  if (headlessOnly) {
    for (const path of [
      `packages/vue/src/use-${base}.ts`,
      `packages/themes/src/${base}.ts`,
      `packages/themes/src/${base}.css`,
      `packages/themes/manifests/${base}.manifest.json`,
      `tests/integration/${base}-themed.test.ts`,
    ])
      files.delete(path)
  }
  // An approved spec precedes implementation; never template over it.
  if (keptSpec) files.delete(specPath)

  // Validate the complete plan before writing: a partial collision must not
  // leave half a component or silently replace a contributor's existing work.
  const familyRegistryPath = `packages/vue/registry/${slug}.registry.json`
  for (const path of [...files.keys(), familyRegistryPath]) {
    if (await pathExists(join(repositoryRoot, path)))
      throw new Error(`Refusing to overwrite ${path}`)
  }

  const familyRegistry = {
    schemaVersion: '1.0.0',
    slug,
    docs: {
      title: name,
      specStatus: 'draft',
      link: `/components/${slug}`,
      specLink: `/specs/${slug}`,
      category: 'utilities',
      // Sentence case ("Scaffold probe"), which `pnpm registries` enforces.
      sidebarLabel: suffix.replace(
        /([a-z])([A-Z])/g,
        (_, lower, upper) => `${lower} ${upper.toLowerCase()}`,
      ),
    },
    vueBarrel: [
      `export { default as ${name} } from './${name}.vue'`,
      ...(headlessOnly
        ? []
        : [
            `export { use${name}, type ${name}RootProps } from './use-${base}'`,
          ]),
      `export type { ${name}Exposed } from './${base}'`,
    ],
    ...(headlessOnly
      ? {
          // `pnpm registries` asks for the reason; replace it with the spec's.
          themes: { headlessOnlyReason: 'No theme yet.' },
        }
      : {
          themesBarrel: [
            `export { ${name}, type ${name}Exposed } from './${base}'`,
          ],
        }),
    examples: [
      {
        id: `${slug}/basic`,
        title: `${suffix} scaffold`,
        description: 'Neutral scaffold; specification approval required.',
        layer: headlessOnly ? 'headless' : 'themed',
      },
    ],
  }
  files.set(familyRegistryPath, stableStringify(familyRegistry))

  const primitivesPath = join(
    repositoryRoot,
    'packages/vue/registry/primitives.registry.json',
  )
  const primitives = JSON.parse(await readFile(primitivesPath, 'utf8'))
  if (primitives.familyOrder?.includes(slug)) {
    throw new Error(`${name} already exists in primitives.familyOrder`)
  }
  primitives.familyOrder ??= []
  primitives.familyOrder.push(slug)
  // docsComponentNavOrder is not written: nothing in scripts/ or apps/docs
  // reads it. The docs sidebar is generated from the family registries.
  if (!headlessOnly) {
    primitives.themesCssImports ??= []
    if (!primitives.themesCssImports.includes(`${base}.css`)) {
      primitives.themesCssImports.push(`${base}.css`)
    }
  }
  const edits = new Map([
    [
      'packages/vue/registry/primitives.registry.json',
      stableStringify(primitives),
    ],
  ])

  // The themed main entry includes default.css even for a single named import.
  // Use the existing stylesheet budget so new recipes can share that allowance.
  const budgetsPath = join(repositoryRoot, BUNDLE_SIZE_BUDGETS_PATH)
  if (existsSync(budgetsPath)) {
    const budgets = JSON.parse(await readFile(budgetsPath, 'utf8'))
    const budgetEntries = {
      [`@ghostvue/vue:${name}`]: SCAFFOLD_BUNDLE_BUDGET_BYTES,
      ...(headlessOnly
        ? {}
        : {
            [`@ghostvue/themes:${name}`]:
              budgets['@ghostvue/themes/default.css'] +
              SCAFFOLD_BUNDLE_BUDGET_BYTES,
            [`@ghostvue/themes/recipes/${slug}.css`]:
              SCAFFOLD_RECIPE_BUDGET_BYTES,
          }),
    }
    for (const [id, budget] of Object.entries(budgetEntries)) {
      if (id in budgets) {
        throw new Error(`${name} already has a bundle size budget (${id})`)
      }
      budgets[id] = budget
    }
    edits.set(BUNDLE_SIZE_BUDGETS_PATH, stableStringify(budgets))
  }

  // themed-scope-wrapper.test.ts requires every wrapper that renders through
  // useThemedScopeWrapper('contents') to be listed in this docs table row.
  if (!headlessOnly) {
    const themeDocPath = join(repositoryRoot, THEME_DOC_PATH)
    if (existsSync(themeDocPath)) {
      edits.set(
        THEME_DOC_PATH,
        addContentsWrapperRow(await readFile(themeDocPath, 'utf8'), name),
      )
    }
  }

  for (const [path, source] of [...files, ...edits]) {
    if (!path.endsWith('.manifest.json')) {
      const filepath = join(repositoryRoot, path)
      const options = await resolveConfig(filepath)
      const formatted = await format(source, { ...options, filepath })
      if (files.has(path)) files.set(path, formatted)
      else edits.set(path, formatted)
    }
  }
  if (!dryRun) {
    for (const [path, source] of files) {
      await mkdir(dirname(join(repositoryRoot, path)), { recursive: true })
      await writeFile(join(repositoryRoot, path), source, { flag: 'wx' })
    }
    for (const [path, source] of edits)
      await writeFile(join(repositoryRoot, path), source)
    execPackageManagerSync('pnpm', ['registries:write'], {
      cwd: repositoryRoot,
      stdio: 'pipe',
    })
  }
  return {
    name,
    created: [...files.keys()],
    updated: [...edits.keys()],
    kept: keptSpec ? [specPath] : [],
    dryRun,
  }
}
