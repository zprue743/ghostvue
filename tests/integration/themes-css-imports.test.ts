/** @vitest-environment node */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const themesSrc = resolve(process.cwd(), 'packages/themes/src')

/**
 * Opt-in recipes (`themesOptInCssRecipes` in the primitives registry): the
 * composite recipes an app imports one by one as
 * `@ghostvue/themes/recipes/<slug>.css`. They stay out of
 * `themesCssImports`, so `default.css` never loads them.
 */
function optInRecipeFiles(): string[] {
  const registry = JSON.parse(
    readFileSync(
      resolve(process.cwd(), 'packages/vue/registry/primitives.registry.json'),
      'utf8',
    ),
  ) as { themesOptInCssRecipes?: unknown }
  const list = registry.themesOptInCssRecipes ?? []
  if (
    !Array.isArray(list) ||
    !list.every((file): file is string => typeof file === 'string')
  ) {
    throw new TypeError('themesOptInCssRecipes must be an array of file names')
  }
  return list
}

/** Pieces of an opt-in recipe (`themesCssParts`), by file name. */
function recipePieces(): Record<string, { of: string; components: string[] }> {
  const registry = JSON.parse(
    readFileSync(
      resolve(process.cwd(), 'packages/vue/registry/primitives.registry.json'),
      'utf8',
    ),
  ) as {
    themesCssParts: Record<string, { of: string; components: string[] }>
  }
  return registry.themesCssParts
}

function importedRecipeFiles(): string[] {
  const css = readFileSync(
    resolve(themesSrc, '.registries/component-imports.generated.css'),
    'utf8',
  )
  return [...css.matchAll(/@import '\.\.\/(ghost-[\w-]+\.css)';/g)].map(
    (match) => match[1] ?? '',
  )
}

describe('@ghostvue/themes default.css component imports', () => {
  it('loads every component recipe stylesheet except the opt-in list exactly once', () => {
    // A recipe file missing from `themesCssImports` ships themed wrappers with
    // no styles (GhostCalendar rendered native buttons). Docs hid it because
    // the VitePress reset stripped native chrome from themed demos. Only a
    // file on the documented opt-in list may be left out on purpose.
    const optIn = new Set(optInRecipeFiles())
    const recipes = readdirSync(themesSrc)
      .filter((file) => /^ghost-[\w-]+\.css$/.test(file))
      .filter((file) => !optIn.has(file))
      .sort()
    const imported = importedRecipeFiles()

    expect([...imported].sort()).toEqual(recipes)
    expect(new Set(imported).size).toBe(imported.length)
  })

  it('keeps opt-in recipes out of default.css', () => {
    const optIn = optInRecipeFiles()
    const sources = new Set(readdirSync(themesSrc))
    const imported = new Set(importedRecipeFiles())

    expect(optIn).toContain('ghost-gantt.css')
    expect(optIn).toContain('ghost-board.css')
    expect(optIn).toContain('ghost-data-grid.css')
    expect(optIn).toContain('ghost-query-builder.css')
    expect(optIn).toContain('ghost-scheduler.css')
    expect(optIn).toContain('ghost-bar-chart.css')
    expect(optIn).toContain('ghost-line-chart.css')
    // The data-layout utilities are opt-in too, so an app's own data-layout
    // attribute is untouched until it imports recipes/layout.css.
    expect(optIn).toContain('ghost-layout.css')
    expect(optIn).toContain('ghost-progress-ring.css')
    expect(new Set(optIn).size).toBe(optIn.length)
    for (const file of optIn) {
      // A stale entry would hide a missing file; a listed recipe that is
      // also imported would ship in the all-in stylesheet after all.
      expect(sources.has(file), file).toBe(true)
      expect(imported.has(file), file).toBe(false)
    }
  })
})

describe('@ghostvue/themes opt-in stylesheets (#386)', () => {
  function localImports(file: string): string[] {
    const css = readFileSync(resolve(themesSrc, file), 'utf8')
    return [...css.matchAll(/@import '([^']+)';/g)].map(
      (match) => match[1] ?? '',
    )
  }

  it('composes default.css from the default palette, the shared base, and every recipe', () => {
    // The opt-in path reuses base.css and the per-component files, so the
    // all-in stylesheet must be exactly those pieces plus the default tokens.
    expect(localImports('default.css')).toEqual([
      './generated/tokens.css',
      './base.css',
      './.registries/component-imports.generated.css',
    ])
  })

  it('keeps palettes and component recipes out of the shared base', () => {
    expect(localImports('base.css')).toEqual(['./recipes.css'])
    expect(localImports('recipes.css')).toEqual([])
    for (const file of readdirSync(themesSrc).filter((name) =>
      /^ghost-[\w-]+\.css$/.test(name),
    )) {
      // Published as standalone recipes/<slug>.css files. The Gantt recipe is
      // large and has a file for each part; `gantt-all.css` includes `gantt.css`.
      // A recipe that also comes in pieces is made of those.
      const imports = localImports(file)
      if (file === 'ghost-gantt.css') {
        expect(imports.sort()).toEqual(
          readdirSync(resolve(themesSrc, 'gantt'))
            .map((name) => `./gantt/${name}`)
            .sort(),
        )
      } else if (file === 'ghost-gantt-all.css') {
        expect(imports).toEqual(['./ghost-gantt.css'])
      } else {
        expect(imports, file).toEqual(
          Object.entries(recipePieces())
            .filter(([, { of }]) => of === file)
            .map(([piece]) => `./${piece}`),
        )
      }
    }
  })
})

describe('getting started import table', () => {
  it('names every component opt-in recipe with the stylesheet to add', () => {
    // The table once called components with a recipe "headless only". Each
    // opt-in recipe that themes a component (it has a @ghostvue/vue manifest;
    // layout.css styles plain elements) must appear there as "Recipe only",
    // from @ghostvue/vue, with the stylesheet an app adds.
    const page = readFileSync(
      resolve(process.cwd(), 'docs/getting-started.md'),
      'utf8',
    )
    const components: string[] = []
    for (const file of optInRecipeFiles()) {
      // The page of the component has the recipes for its parts.
      if (recipePieces()[file]) continue
      const slug = file.replace(/^ghost-/, '').replace(/\.css$/, '')
      const manifestPath = resolve(
        process.cwd(),
        `packages/vue/manifests/ghost-${slug}.manifest.json`,
      )
      if (!existsSync(manifestPath)) continue
      const { name, spec } = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        name: string
        spec: { path: string }
      }
      // `GhostSchedulerRows` has no page of its own either.
      if (!spec.path.endsWith(`/${slug}-spec.md`)) continue
      components.push(name)
      const row = page
        .split('\n')
        .find((line) => line.includes(`](/components/${slug}) `))
      expect(row, name).toBeDefined()
      expect(row, name).toMatch(/\| Recipe only +\| `@ghostvue\/vue` /)
      expect(row, name).toContain(`\`@ghostvue/themes/recipes/${slug}.css\``)
    }
    // Guards the manifest lookup itself: a renamed manifest would skip rows.
    expect(components).toEqual(
      expect.arrayContaining([
        'GhostBoard',
        'GhostDataGrid',
        'GhostGantt',
        'GhostQueryBuilder',
        'GhostScheduler',
      ]),
    )
  })
})

describe('default theme recipe import table', () => {
  it('pairs every opt-in recipe with the import it needs', () => {
    // An app that adds a recipe for the wrong layer gets no style and no
    // warning, so the "Which import each recipe needs" table must list each
    // opt-in recipe under the headless import (or no component), not leave it
    // to the first row, which sends readers to @ghostvue/themes/components.
    const page = readFileSync(
      resolve(process.cwd(), 'docs/themes/default.md'),
      'utf8',
    )
    const rows = page
      .split('{#recipe-imports}')[1]
      ?.split(/\n#+ /)[0]
      ?.split('\n')
      .filter((line) => line.startsWith('| '))
    const headless = rows?.find((row) => row.includes('`board.css`'))
    const plain = rows?.find((row) => row.includes('`layout.css`'))
    // An extra shape for a component that has a recipe in the first row.
    const shape = rows?.find((row) => row.includes('`progress-ring.css`'))
    expect(shape).toContain('| The same as for `progress.css`')
    expect(headless).toContain('| `@ghostvue/vue`')
    expect(plain).toContain('| No component')
    for (const file of optInRecipeFiles()) {
      const slug = file.replace(/^ghost-/, '').replace(/\.css$/, '')
      if (shape?.includes(`\`${slug}.css\``)) continue
      const hasComponent =
        recipePieces()[file] !== undefined ||
        existsSync(
          resolve(
            process.cwd(),
            `packages/vue/manifests/ghost-${slug.replace(/-all$/, '')}.manifest.json`,
          ),
        )
      expect(hasComponent ? headless : plain, file).toContain(`\`${slug}.css\``)
    }
  })
})

describe('component page recipe imports', () => {
  const componentDocs = resolve(process.cwd(), 'docs/components')

  it.each([
    'badge',
    'button',
    'checkbox',
    'input',
    'kbd',
    'link',
    'progress',
    'separator',
    'skeleton',
    'spinner',
    'switch',
    'textarea',
  ])('tells %s readers which stylesheets the opt-in path needs', (slug) => {
    // These pages once said that importing the themed component loads the
    // default stylesheet. That is false for @ghostvue/themes/components,
    // where a missing recipe fails silently (GhostSpinner draws nothing).
    const page = readFileSync(resolve(componentDocs, `${slug}.md`), 'utf8')
    expect(page).toContain('`@ghostvue/themes/components`')
    expect(page).toContain('`@ghostvue/themes/base.css`')
    expect(page).toContain(`\`@ghostvue/themes/recipes/${slug}.css\``)
    expect(page).toContain('(/themes/default#recipe-imports)')
  })

  it('names only recipe files that exist', () => {
    const sources = new Set(readdirSync(themesSrc))
    const missing: string[] = []
    let named = 0
    for (const file of readdirSync(componentDocs)) {
      if (!file.endsWith('.md')) continue
      const page = readFileSync(resolve(componentDocs, file), 'utf8')
      for (const match of page.matchAll(
        /@ghostvue\/themes\/recipes\/([\w-]+\.css)/g,
      )) {
        const recipe = match[1] ?? ''
        named += 1
        // Published recipes/<slug>.css files are built from ghost-<slug>.css.
        if (!sources.has(`ghost-${recipe}`)) missing.push(`${file}: ${recipe}`)
      }
    }
    expect(named).toBeGreaterThan(0)
    expect(missing).toEqual([])
  })
})
