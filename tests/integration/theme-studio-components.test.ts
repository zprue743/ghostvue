/** @vitest-environment node */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'

// @ts-expect-error -- no hand-written declarations
import { readThemesCoverage as readCoverage } from '../../scripts/lib/component-registries.js'
import type { ThemesCoverageFamily } from '../../scripts/lib/themes-coverage.js'

/*
 * Theme Studio's Components view shows a theme on every themed component. This
 * check fails when a new component, or a new themed part of one, is not on it.
 * To fix that, add an example to a group in `apps/docs/showcases/components/`,
 * or a file to its `states/` folder.
 */

const root = process.cwd()
const screen = resolve(
  root,
  'apps/docs/showcases/components/ComponentsScreen.vue',
)

/**
 * Themed parts that no file on the page names, each with the reason. The test
 * fails when a part here is used after all, or no longer exists.
 */
const NOT_NAMED: Readonly<Record<string, string>> = {
  GhostCalendarCell: 'GhostCalendarGrid draws the days when it has no slot.',
  GhostContextMenuGroup: 'Groups items for screen readers and has no look.',
  GhostDataTableTable: 'GhostDataTablePreset draws the same table.',
  GhostDatePickerCalendar: 'GhostDatePickerContent has it by default.',
  GhostMenubarGroup: 'Groups items for screen readers and has no look.',
  GhostToast: 'GhostToastViewport draws one for each message.',
}

interface Sources {
  files: Map<string, string>
  /** Everything imported from `@ghostvue/themes`, by exported name. */
  components: Set<string>
  /** Stylesheets of components that `default.css` leaves out. */
  stylesheets: Set<string>
}

/** Reads the view and every file it imports, down to the examples. */
function readView(entry: string): Sources {
  const files = new Map<string, string>()
  const components = new Set<string>()
  const stylesheets = new Set<string>()

  function read(file: string): void {
    if (files.has(file)) return
    const source = readFileSync(file, 'utf8')
    files.set(file, source)
    for (const [, names = '', from = ''] of source.matchAll(
      /\bimport\s+(?:([^'"]*?)\s+from\s+)?['"]([^'"]+)['"]/g,
    )) {
      if (from.startsWith('.')) {
        const path = resolve(dirname(file), from)
        const module = [path, `${path}.ts`].find(
          (candidate) =>
            /\.(?:ts|vue)$/.test(candidate) && existsSync(candidate),
        )
        if (module) read(module)
      } else if (from === '@ghostvue/themes') {
        for (const [name] of names.matchAll(/\bGhost\w+/g)) components.add(name)
      } else if (from.startsWith('@ghostvue/themes/')) {
        stylesheets.add(from)
      }
    }
  }

  read(entry)
  return { files, components, stylesheets }
}

const readThemesCoverage = readCoverage as (
  repositoryRoot: string,
) => Promise<ThemesCoverageFamily[]>
const families = await readThemesCoverage(root)

/** Parts with a theme wrapper. The others have no styles of their own. */
const themedParts = families.flatMap(({ themedExports, directReExports }) =>
  themedExports.filter((name) => !directReExports.includes(name)),
)

describe('Theme Studio components view', () => {
  const view = readView(screen)

  it('follows the imports down to the examples', () => {
    expect(view.files.size).toBeGreaterThan(100)
    expect(themedParts.length).toBeGreaterThan(200)
  })

  it('shows every themed component and part', () => {
    const missing = themedParts.filter(
      (name) => !view.components.has(name) && !(name in NOT_NAMED),
    )
    expect(missing).toEqual([])
  })

  it('has no exception that is not needed', () => {
    const unneeded = Object.keys(NOT_NAMED).filter(
      (name) => view.components.has(name) || !themedParts.includes(name),
    )
    expect(unneeded).toEqual([])
  })

  it('loads every stylesheet that the default theme leaves out', () => {
    const missing = families
      .map(({ optInRecipe }) => optInRecipe)
      .filter((path) => path && !view.stylesheets.has(path))
    expect(missing).toEqual([])
  })

  it('uses no example that brings its own theme', () => {
    // Such an example would keep the default theme whatever the Studio sends.
    const withTheme = [...view.files]
      .filter(([file]) => file.endsWith('.vue'))
      .filter(([, source]) =>
        /\bghost-theme\b/.test(
          parse(source).descriptor.template?.content ?? '',
        ),
      )
      .map(([file]) => relative(root, file))
    expect(withTheme).toEqual([])
  })
})
