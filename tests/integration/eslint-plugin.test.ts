/** @vitest-environment node */

import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'

import { Linter } from 'eslint'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import { describe, expect, it } from 'vitest'

import ghostvue from '../../packages/eslint-plugin/src/index.js'
import {
  componentDocsUrl,
  lookupComponentContract,
} from '../../packages/eslint-plugin/src/component-index.js'
import { isAllowedNonPropAttribute } from '../../packages/eslint-plugin/src/native-attributes.js'
import { ruleDocsUrl } from '../../packages/eslint-plugin/src/rules/docs-url.js'
import { NAMED_BY_ATTRIBUTE } from '../../packages/eslint-plugin/src/rules/require-accessible-name.js'
import { ghostCodes } from '../../packages/vue/src/dev-codes'
import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'

const repositoryRoot = process.cwd()

/** The configuration documented in docs/tooling/eslint-plugin.md. */
const config: Linter.Config[] = [
  ...vue.configs['flat/base'],
  {
    files: ['**/*.vue'],
    // Without the types of the standard library, which no rule here reads.
    languageOptions: { parserOptions: { parser: tseslint.parser, lib: [] } },
  },
  ghostvue.configs.recommended,
]

function lint(code: string, filename = 'Fixture.vue'): Linter.LintMessage[] {
  return new Linter().verify(code, config, filename)
}

async function collectVueFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    if (['node_modules', 'dist', 'cache'].includes(entry.name)) continue
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await collectVueFiles(path)))
    else if (entry.name.endsWith('.vue')) files.push(path)
  }
  return files
}

/** The repository's SFCs: each family of examples, the playground, and the docs. */
const sfcGroups = (
  await Promise.all(
    [
      ...(
        await readdir(join(repositoryRoot, 'examples'), { withFileTypes: true })
      )
        .filter((entry) => entry.isDirectory())
        .map(({ name }) => `examples/${name}`),
      'apps/playground/src',
      'apps/docs/.vitepress',
    ].map(async (directory) => ({
      directory,
      files: await collectVueFiles(join(repositoryRoot, directory)),
    })),
  )
).filter(({ files }) => files.length > 0)

/** Runtime prop and v-model names a compiled component actually accepts. */
function runtimeContract(component: unknown): {
  props: string[]
  models: string[]
  events: string[]
} {
  if (typeof component !== 'object' || component === null) {
    return { props: [], models: [], events: [] }
  }
  const props =
    'props' in component && component.props ? Object.keys(component.props) : []
  const emits = 'emits' in component ? component.emits : undefined
  const emitNames = Array.isArray(emits)
    ? emits.filter((name): name is string => typeof name === 'string')
    : emits && typeof emits === 'object'
      ? Object.keys(emits)
      : []
  const models = emitNames
    .filter((name) => name.startsWith('update:'))
    .map((name) => name.slice('update:'.length))
  return { props, models, events: emitNames }
}

describe('@ghostvue/eslint-plugin', () => {
  // One test for each family of examples, so that a new example adds to the time
  // of its own family and not to one test that lints every SFC in sequence.
  it.each(sfcGroups)(
    'reports no GhostVue usage errors in $directory',
    async ({ files }) => {
      const problems: string[] = []
      for (const file of files) {
        const messages = lint(await readFile(file, 'utf8'), file)
        for (const message of messages) {
          problems.push(
            `${relative(repositoryRoot, file)}:${String(message.line)} ${message.ruleId ?? 'fatal'}: ${message.message}`,
          )
        }
      }
      expect(problems).toEqual([])
    },
    30_000,
  )

  it('finds the examples, playground, and docs SFCs', () => {
    expect(sfcGroups.flatMap(({ files }) => files).length).toBeGreaterThan(150)
    expect(sfcGroups.map(({ directory }) => directory)).toEqual(
      expect.arrayContaining([
        'examples/button',
        'apps/playground/src',
        'apps/docs/.vitepress',
      ]),
    )
  })

  it('reports each rule through the recommended config with a TypeScript script', () => {
    const messages = lint(`<script setup lang="ts">
import { GhostButton, type GhostButtonType } from '@ghostvue/vue'
import { GhostDialog as Modal } from '@ghostvue/themes'
const kind: GhostButtonType = 'button'
</script>
<template>
  <GhostButton :type="kind" variant="soft" v-model="x" aria-label="Go" />
  <Modal v-model:open="open"><template #trigger>Open</template></Modal>
  <GhostButton type="link" @press="go" />
</template>
`)
    expect(
      messages.map(({ ruleId, line }) => `${ruleId ?? ''}@${String(line)}`),
    ).toEqual([
      'ghostvue/no-unknown-props@7',
      'ghostvue/no-undeclared-v-model@7',
      'ghostvue/no-unknown-slots@8',
      'ghostvue/require-accessible-name@9',
      'ghostvue/no-invalid-literals@9',
      'ghostvue/no-unknown-events@9',
    ])
  })

  it('ignores type-only imports', () => {
    expect(
      lint(`<script setup lang="ts">
import type { GhostButton } from '@ghostvue/vue'
import { type GhostInput } from '@ghostvue/themes'
</script>
<template><GhostButton varient="x" /><GhostInput>text</GhostInput></template>
`),
    ).toEqual([])
  })

  // #531: themed compound parts such as GhostTabsTrigger have no themed
  // manifest; the rules resolve them through the headless contract they share.
  it.each(['@ghostvue/themes', '@ghostvue/themes/components', '@ghostvue/vue'])(
    'reports an unknown prop on GhostTabsTrigger imported from %s',
    (source) => {
      const messages = lint(`<script setup lang="ts">
import { GhostTabsTrigger } from '${source}'
</script>
<template><GhostTabsTrigger value="sample" definitely-unknown-prop="x" /></template>
`)
      expect(messages.map(({ ruleId }) => ruleId)).toEqual([
        'ghostvue/no-unknown-props',
      ])
    },
  )

  it('resolves every themed export that shares a headless manifest, and only those', () => {
    const themedExports = new Set(Object.keys(themed))
    const unresolved = Object.keys(headless).filter(
      (name) =>
        themedExports.has(name) &&
        lookupComponentContract('@ghostvue/vue', name) !== undefined &&
        lookupComponentContract('@ghostvue/themes', name) === undefined,
    )
    expect(unresolved).toEqual([])
    // A Vue-only component must not gain a themed contract from its shared manifest.
    expect(themedExports.has('GhostPortal')).toBe(false)
    expect(
      lookupComponentContract('@ghostvue/vue', 'GhostPortal'),
    ).toBeDefined()
    expect(
      lookupComponentContract('@ghostvue/themes', 'GhostPortal'),
    ).toBeUndefined()
  })

  // Rules may only report what the component really rejects. If a manifest
  // drops a prop or model the runtime still declares, users would get false
  // errors, so the generated contracts must cover every runtime declaration.
  it.each([
    ['@ghostvue/vue', headless],
    ['@ghostvue/themes', themed],
  ] as const)(
    'covers every runtime prop, model and event of %s components',
    (packageName, module) => {
      const exports: Record<string, unknown> = { ...module }
      const gaps: string[] = []
      let checked = 0
      for (const [name, component] of Object.entries(exports)) {
        const contract = lookupComponentContract(packageName, name)
        if (!contract) continue
        checked += 1
        const runtime = runtimeContract(component)
        for (const prop of runtime.props) {
          if (!contract.props.includes(prop)) gaps.push(`${name} prop ${prop}`)
        }
        for (const model of runtime.models) {
          if (!contract.models.includes(model)) {
            gaps.push(`${name} model ${model}`)
          }
        }
        for (const event of runtime.events) {
          if (!contract.events.includes(event)) {
            gaps.push(`${name} event ${event}`)
          }
        }
      }
      expect(checked).toBeGreaterThan(40)
      expect(gaps).toEqual([])
    },
  )

  // The host check of component manifests renders every component. A record the
  // attribute table does not know would silently fall back to the loose check.
  it('knows the attributes of every element the manifests record as a host', () => {
    const elements = [
      ...new Set(
        (['@ghostvue/vue', '@ghostvue/themes'] as const).flatMap(
          (packageName) =>
            Object.keys(headless).flatMap((name) => {
              const element = lookupComponentContract(packageName, name)?.host
                ?.element
              return element ? [element] : []
            }),
        ),
      ),
    ]
    expect(elements).toEqual(
      expect.arrayContaining(['button', 'input', 'div', 'td']),
    )
    expect(
      elements.filter((element) =>
        isAllowedNonPropAttribute('shadowrootmode', element),
      ),
    ).toEqual([])
  })

  it('takes the host of a themed wrapper from the component it wraps', () => {
    expect(
      lookupComponentContract('@ghostvue/themes', 'GhostButton')?.host,
    ).toEqual({ element: 'button', polymorphic: false })
    expect(
      lookupComponentContract('@ghostvue/themes', 'GhostCard')?.host,
    ).toEqual({ element: 'article', polymorphic: true })
    // Attributes of the number input go to its inner input, not to the root.
    expect(
      lookupComponentContract('@ghostvue/vue', 'GhostNumberInput')?.host,
    ).toBeNull()
  })

  it('lists the values of a prop only when its type is made of literals', () => {
    const button = lookupComponentContract('@ghostvue/themes', 'GhostButton')
    expect(button?.values).toMatchObject({
      disabled: ['boolean'],
      // GhostButtonType, a named type.
      type: ["'button'", "'submit'", "'reset'"],
      size: ["'sm'", "'md'", "'lg'"],
    })
    expect(
      lookupComponentContract('@ghostvue/vue', 'GhostInput')?.values,
    ).not.toHaveProperty('modelValue')
  })

  // A default outside the list would mean that the list is wrong, and users
  // would get false errors.
  it.each([
    ['@ghostvue/vue', headless],
    ['@ghostvue/themes', themed],
  ] as const)(
    'accepts the literal defaults of %s props',
    (packageName, module) => {
      const rejected: string[] = []
      let checked = 0
      for (const [name, component] of Object.entries<unknown>({ ...module })) {
        const values = lookupComponentContract(packageName, name)?.values ?? {}
        const props =
          typeof component === 'object' && component && 'props' in component
            ? (Object.entries(component.props ?? {}) as [string, unknown][])
            : []
        for (const [prop, options] of props) {
          const value: unknown =
            typeof options === 'object' && options && 'default' in options
              ? options.default
              : undefined
          const accepted = values[prop]
          if (
            !accepted ||
            !['string', 'number', 'boolean'].includes(typeof value)
          ) {
            continue
          }
          checked += 1
          const literal =
            typeof value === 'string' ? `'${value}'` : String(value)
          if (!accepted.includes(literal) && !accepted.includes(typeof value)) {
            rejected.push(`${name} ${prop} ${literal}`)
          }
        }
      }
      expect(checked).toBeGreaterThan(100)
      expect(rejected).toEqual([])
    },
  )

  // The rule names the components that warn at runtime. A new warning about a
  // missing name needs a decision here: check it statically, or say why not.
  it('covers the components that warn about a missing name', () => {
    const notChecked = ['GhostPromptComposerInput'] // a label can name it
    const warned = Object.values(ghostCodes).flatMap(({ message }) => {
      const name =
        /^(Ghost\w+) has (?:neither aria-label nor aria-labelledby|no accessible name)/u.exec(
          message,
        )?.[1]
      return name === undefined ? [] : [name]
    })
    expect(warned.length).toBeGreaterThan(10)
    expect(
      [...NAMED_BY_ATTRIBUTE, 'GhostButton', ...notChecked].sort(),
    ).toEqual(warned.sort())
  })

  // A link in a message opens a page of ghostvue.dev, which serves docs/ by path.
  it('links to pages and headings that the documentation has', async () => {
    const source = async (url: string) => {
      const { origin, pathname } = new URL(url)
      expect(origin).toBe('https://ghostvue.dev')
      return readFile(join(repositoryRoot, 'docs', `${pathname}.md`), 'utf8')
    }

    const pages = new Set<string>()
    for (const name of Object.keys(headless)) {
      const contract = lookupComponentContract('@ghostvue/vue', name)
      if (contract) pages.add(componentDocsUrl(contract))
    }
    expect(pages.size).toBeGreaterThan(50)
    for (const url of pages) expect(await source(url), url).toMatch(/^#/mu)

    for (const rule of Object.keys(ghostvue.rules)) {
      const url = ruleDocsUrl(rule)
      expect(await source(url), url).toContain(`\n## ${rule}\n`)
    }
  })
})
