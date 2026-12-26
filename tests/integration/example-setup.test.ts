/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path/posix'

import ts from 'typescript'
import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'
import { exampleSandbox, sandboxExamplePath } from '../../examples/sandbox'
import { exampleSetup, extraPackages } from '../../examples/setup'
import {
  copiedScreen,
  installedPackages,
  type CopiedFiles,
} from '../support/copied-app'

const examples = ghostExamples.map(({ id, layer }) => ({
  id,
  layer,
  source: readFileSync(ghostExampleSourcePath(id), 'utf8'),
}))

const themeTokens = new Set(
  [
    ...readFileSync(
      'packages/themes/src/generated/tokens.css',
      'utf8',
    ).matchAll(/(--ghost-[\w-]+)\s*:/gu),
  ].map(([, name]) => name),
)

/** Modules that the script of a file imports. */
function importsOf(source: string): string[] {
  const script = source.includes('<template>')
    ? source.slice(0, source.indexOf('\n<template>'))
    : source
  return [
    ...script.matchAll(/^(?:import '|(?:import|\}) .*?from ')([^']+)'/gmu),
  ].map(([, specifier = '']) => specifier)
}

/** `@scope/name/file.css` belongs to the package `@scope/name`. */
function packageOf(specifier: string): string {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')
}

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//gu, '')
}

/**
 * Type errors in copied files, with the options of the project that
 * `npm create vite` makes for Vue and TypeScript. The files exist only here,
 * and GhostVue comes from source.
 */
function typeErrors(files: CopiedFiles): string[] {
  const folder = resolve('.copied-screen/app')
  const sources = new Map(
    Object.entries(files).map(([path, text]) => [join(folder, path), text]),
  )
  const options: ts.CompilerOptions = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ESNext,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    types: [],
    strict: true,
    noEmit: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    erasableSyntaxOnly: true,
    noFallthroughCasesInSwitch: true,
    verbatimModuleSyntax: true,
    skipLibCheck: true,
    paths: { '@ghostvue/vue': [resolve('packages/vue/src/index.ts')] },
  }
  const disk = ts.createCompilerHost(options)
  delete disk.directoryExists
  const host: ts.CompilerHost = {
    ...disk,
    fileExists: (path) => sources.has(path) || disk.fileExists(path),
    readFile: (path) => sources.get(path) ?? disk.readFile(path),
    getSourceFile: (path, version, ...rest) => {
      const text = sources.get(path)
      return text === undefined
        ? disk.getSourceFile(path, version, ...rest)
        : ts.createSourceFile(path, text, version)
    },
  }
  const program = ts.createProgram([...sources.keys()], options, host)
  return [...sources.keys()].flatMap((path) =>
    ts
      .getPreEmitDiagnostics(program, program.getSourceFile(path))
      .map(
        ({ messageText }) =>
          `${relative(folder, path)}: ${ts.flattenDiagnosticMessageText(messageText, '\n')}`,
      ),
  )
}

describe('a copied example', () => {
  it('names every package it imports', () => {
    const missing = examples.flatMap(({ id, layer, source }) => {
      const installed = [
        'vue',
        ...installedPackages({
          'main.ts': exampleSetup(id, layer),
        }),
      ]
      return importsOf(source)
        .filter((specifier) => !installed.includes(packageOf(specifier)))
        .map((specifier) => `${id}: ${specifier}`)
    })
    expect(missing).toEqual([])

    const unused = Object.entries(extraPackages).flatMap(([id, packages]) => {
      const example = examples.find((candidate) => candidate.id === id)
      const imported = importsOf(example?.source ?? '').map(packageOf)
      return packages
        .filter((name) => !imported.includes(name))
        .map((name) => `${id}: ${name}`)
    })
    expect(unused).toEqual([])
  })

  it('declares the containers that its styles ask about', () => {
    const missing = examples.flatMap(({ id, source }) => {
      const css = withoutComments(source.slice(source.indexOf('\n<style')))
      const declared = [
        ...css.matchAll(/^\s*container(?:-name)?:\s*([\w-]+)/gmu),
      ].map(([, name]) => name)
      const problems = [...css.matchAll(/@container ([\w-]+) \(/gu)]
        .filter(([, name]) => !declared.includes(name))
        .map(([query]) => `${id}: ${query}`)
      const asksAny = /@container \(|\dcq(?:w|h|i|b|min|max)\b/u.test(css)
      return asksAny && !/^\s*container(?:-type)?:/mu.test(css)
        ? [...problems, `${id}: no container`]
        : problems
    })
    expect(missing).toEqual([])
  })

  it('gets the theme when its styles cannot do without', () => {
    // A headless example runs without the theme, so its tokens need a fallback.
    const missing = examples
      .filter(({ layer }) => layer === 'headless')
      .flatMap(({ id, source }) => {
        const code = withoutComments(source)
        return [...code.matchAll(/var\(\s*(--ghost-[\w-]+)\s*\)/gu)]
          .map(([, name = '']) => name)
          .filter((name) => themeTokens.has(name) && !code.includes(`${name}:`))
          .map((name) => `${id}: ${name}`)
      })
    expect(missing).toEqual([])
  })

  it('loads the theme first and puts it on <html>', () => {
    expect(exampleSetup('form/vee-validate', 'themed')).toBe(
      `// npm install @ghostvue/vue @ghostvue/themes vee-validate
import '@ghostvue/themes/default.css'

import { createApp } from 'vue'

import Example from './vee-validate.vue'

// On <html>, so that dialogs and menus, which open in <body>, get it too.
document.documentElement.classList.add('ghost-theme')
document.documentElement.setAttribute('data-ghost-theme', 'default')

createApp(Example).mount('#app')
`,
    )
    expect(exampleSetup('button/basic', 'headless')).toBe(
      `// npm install @ghostvue/vue
import { createApp } from 'vue'

import Example from './basic.vue'

createApp(Example).mount('#app')
`,
    )
  })

  it('starts with the settings of its playground', () => {
    expect(
      exampleSetup('button/basic', 'headless', { size: 'lg', loading: true }),
    ).toBe(
      `// npm install @ghostvue/vue
import { createApp } from 'vue'

import Example from './basic.vue'

createApp(Example, {
  size: 'lg',
  loading: true,
}).mount('#app')
`,
    )
  })
})

describe('the sandbox of an example', () => {
  const manifest = (path: string) =>
    JSON.parse(readFileSync(path, 'utf8')) as {
      version: string
      dependencies: Record<string, string>
      devDependencies: Record<string, string>
    }

  it('holds the copied file and the setup that the page shows', () => {
    const settings = { tone: 'neutral' }
    const files = exampleSandbox({
      id: 'button/themed',
      layer: 'themed',
      title: 'Save & <close>',
      source: 'the source',
      settings,
    })
    expect(Object.keys(files).sort()).toEqual([
      'index.html',
      'package.json',
      'src/main.ts',
      'src/themed.vue',
      'vite.config.ts',
    ])
    expect(sandboxExamplePath('button/themed')).toBe('src/themed.vue')
    expect(files['src/themed.vue']).toBe('the source')
    expect(files['src/main.ts']).toBe(
      exampleSetup('button/themed', 'themed', settings),
    )
    expect(files['index.html']).toContain(
      '<title>Save &amp; &lt;close></title>',
    )
  })

  it('installs the packages of its setup, in versions this repository uses', () => {
    const root = manifest('package.json')
    const problems = examples.flatMap(({ id, layer }) => {
      const files = exampleSandbox({
        id,
        layer,
        title: id,
        source: '',
        settings: {},
      })
      const { dependencies, devDependencies } = JSON.parse(
        files['package.json'] ?? '',
      ) as ReturnType<typeof manifest>
      const expected = [
        'vue',
        ...installedPackages({ 'main.ts': files['src/main.ts'] ?? '' }),
      ]
      const wrong = Object.entries({ ...dependencies, ...devDependencies })
        .filter(([name, range]) => {
          const own = /^@ghostvue\/(\w+)$/u.exec(name)?.[1]
          if (own) {
            return range !== manifest(`packages/${own}/package.json`).version
          }
          const major = root.devDependencies[name]?.split('.')[0]
          return !major || !range.startsWith(`^${major}.`)
        })
        .map(([name, range]) => `${id}: ${name} ${range}`)
      return Object.keys(dependencies).sort().join() === expected.sort().join()
        ? wrong
        : [...wrong, `${id}: ${Object.keys(dependencies).join()}`]
    })
    expect(problems).toEqual([])
  })
})

describe('the source of an example screen', () => {
  it.each([
    'billing',
    'billing-headless',
    'deploy-console',
    'workspace-settings',
  ])('%s has every file, and only those the app uses', async (page) => {
    const files = await copiedScreen(page)
    const installed = ['vue', ...installedPackages(files)]
    const reached = new Set<string>()
    const problems: string[] = []
    const visit = (path: string): void => {
      if (reached.has(path)) return
      reached.add(path)
      for (const specifier of importsOf(files[path] ?? '')) {
        if (!specifier.startsWith('.')) {
          if (!installed.includes(packageOf(specifier))) {
            problems.push(`${path}: ${specifier}`)
          }
          continue
        }
        const target = join(path, '..', specifier)
        const file = [target, `${target}.ts`].find((name) => name in files)
        if (file === undefined) problems.push(`${path}: ${specifier}`)
        else visit(file)
      }
    }
    visit('main.ts')
    expect(problems).toEqual([])
    expect(Object.keys(files).sort()).toEqual([...reached].sort())
  })
})

describe('a copied screen', () => {
  // This repository compiles with options that a new project leaves off. One of
  // them, `exactOptionalPropertyTypes`, once hid errors that readers got.
  it.each([
    'billing',
    'billing-headless',
    'deploy-console',
    'workspace-settings',
  ])(
    '%s has TypeScript files that compile in a new Vite project',
    async (page) => {
      const files = Object.entries(await copiedScreen(page)).filter(
        ([path]) => path.endsWith('.ts') && !path.endsWith('main.ts'),
      )
      expect(files.length).toBeGreaterThan(0)
      expect(typeErrors(Object.fromEntries(files))).toEqual([])
    },
  )

  it('notices a type error', () => {
    expect(
      typeErrors({ 'one.ts': "export const one: number = 'one'\n" }),
    ).toEqual([expect.stringMatching(/^one\.ts: Type 'string'/u)])
  })
})
