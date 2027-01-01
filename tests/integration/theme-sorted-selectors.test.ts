/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { build } from 'vite'
import { describe, expect, it } from 'vitest'

import {
  sortStylesheet,
  sortedSelectors,
} from '../../packages/themes/scripts/lib/sorted-selectors.js'

/*
 * That the result matches the same elements is tested in a browser, for every
 * recipe: tests/e2e/published-theme-selectors.spec.ts.
 */
describe('selectors that a browser can sort by class', () => {
  it.each([
    [
      'puts the shared class first',
      ':where(.t .a:hover, .s .a:hover, .a[data-themed]:hover)',
      [':where(.a:hover):where(.t *, .s *, [data-themed])'],
    ],
    [
      'does the same for the shared ancestor of a part',
      ':where(.t .a > [data-part="x"], .s .a > [data-part="x"]):hover::before',
      [':where(.a):where(.t *, .s *) > :where([data-part="x"]):hover::before'],
    ],
    [
      'writes one selector for each class',
      ':where(.t :is(.a, .b), :is(.a, .b)[data-themed])',
      [
        ':where(.a):where(.t *, [data-themed])',
        ':where(.b):where(.t *, [data-themed])',
      ],
    ],
    [
      'takes the ancestors of a part out of its list',
      ':where(:where(.t, .s) .a > [data-part="x"] > [data-part="y"])::before',
      [
        ':where(:where(.t, .s) .a > [data-part="x"]) > :where([data-part="y"])::before',
      ],
    ],
    [
      'drops alternatives that a wider one includes',
      ':where(.a, .t .a, .a:hover)',
      [':where(.a)'],
    ],
  ])('%s', (_, selector, expected) => {
    expect(sortedSelectors(selector)).toEqual(expected)
  })

  it.each([
    ['a class', '.a .b:hover'],
    ['a list without a shared class', ':where(p, ul)'],
    // `:is()` counts as much as its strongest selector, `:where()` does not.
    ['a list that has specificity', ':is(.t .a, .s .a)'],
    // The ancestors of the part are not the element that `:has()` starts from.
    [
      'an ancestor inside :has()',
      ':where(.a):has(:where(.t .b > [data-part="x"], .s .b > [data-part="y"]))',
    ],
    ['ancestors without a class or an attribute', ':where(li > ul)'],
    ['ancestors of a class', ':where(.a > .b)'],
    ['a comma or bracket in a value', '[data-a="),("]:where(:hover, .c)'],
  ])('leaves %s alone', (_, selector) => {
    expect(sortedSelectors(selector)).toEqual([selector])
  })

  it('keeps an ancestor together with what stands before it', () => {
    expect(
      sortedSelectors('.p > :where(.t .a > [data-x], .s .a > [data-x])'),
    ).toEqual(['.p > :where([data-x]):where(.t .a > *, .s .a > *)'])
    expect(
      sortedSelectors(
        ':where(.p):has(:where(.t .a > [data-x], .s .a > [data-x]))',
      ),
    ).toEqual([':where(.p):has(:where([data-x]):where(.t .a > *, .s .a > *))'])
  })

  it('keeps one selector for the rules nested below an ancestor', () => {
    const selector = ':where(.a) :where([data-x], [data-y])'
    const separate =
      ':where(.a) :where([data-x]),\n  :where(.a) :where([data-y])'
    const nested = ' { /* { */ color: red; & > b { color: red } }'
    const plain = ' { color: red } b { color: red }'
    expect(sortStylesheet(selector + nested)).toBe(selector + nested)
    expect(sortStylesheet(selector + plain)).toBe(separate + plain)
  })

  it('changes only the rules of a stylesheet that it can', () => {
    const rule = ':where(.t .a, .s .a)'
    const sorted = ':where(.a):where(.t *, .s *)'
    const sheet = (selector: string) => `/* ${rule} { */
@layer theme {
  /* The box. */
  ${selector} {
    content: '} ${rule} {';
    & ${rule} { color: red }
  }
  @media print { ${selector} { color: red } }
  @scope (.x) { ${rule} { color: red } }
  @keyframes spin { from, to { rotate: 0deg } }
}
`
    expect(sortStylesheet(sheet(rule))).toBe(sheet(sorted))
  })
})

/*
 * For browsers without `:has()`, as in Vite's default target, the CSS minifier
 * folds a list that uses it into one `:is()`. A browser can't sort that by
 * class, and a list that ends in `:where(*)` is then tried on every element:
 * large Gantt charts mounted 17% slower. Such selectors need a rule each.
 */
it('has no list ending in `:where(*)` that a minifier folds into `:is()`', async () => {
  const themesSrc = resolve(process.cwd(), 'packages/themes/src')
  // As copy-css.mjs publishes them.
  const published = readdirSync(themesSrc)
    .filter((file) => /^ghost-[\w-]+\.css$/u.test(file))
    .map((file) =>
      sortStylesheet(readFileSync(resolve(themesSrc, file), 'utf8')),
    )
    .join('\n')
  // Shows that the minifier still folds, and that the check below sees it.
  const joined =
    ':where(.x) :where(*):not(:has(b)), :where(.y) :where(*):not(:has(b)) { opacity: 0 }'
  const result = await build({
    configFile: false,
    logLevel: 'error',
    css: { postcss: {} },
    build: {
      write: false,
      cssMinify: 'lightningcss',
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
      rolldownOptions: { input: 'virtual:recipes.css' },
    },
    plugins: [
      {
        name: 'published-recipes',
        resolveId: (id) =>
          id === 'virtual:recipes.css' ? '/recipes.css' : undefined,
        load: (id) => (id === '/recipes.css' ? published + joined : undefined),
      },
    ],
  })
  const minified = [result]
    .flat()
    .flatMap((bundle) => ('output' in bundle ? bundle.output : []))
    .map((file) =>
      file.type === 'asset' && file.fileName.endsWith('.css')
        ? String(file.source)
        : '',
    )
    .join('')

  const selectors = [...minified.matchAll(/(?<=[{};])[^{};]+(?=\{)/gu)].map(
    ([selector]) => selector,
  )
  expect(
    selectors.some((selector) =>
      selector.startsWith(':where(.ghost-button[data-state=loading])'),
    ),
  ).toBe(true)
  expect(
    selectors.filter((selector) =>
      /^:is\(.*:where\(\*\)(?::not\(.*\))?[,)]/u.test(selector),
    ),
  ).toEqual([expect.stringContaining('.x')])
})

/*
 * One `[style]` selector on a page and Chromium matches every rule again for each
 * element whose inline style changes: with the Scheduler's, an update of a line
 * chart took three times as long.
 */
it('has no recipe that selects by the style attribute', () => {
  const themesSrc = resolve(process.cwd(), 'packages/themes/src')
  const sheets = readdirSync(themesSrc).filter((file) => file.endsWith('.css'))
  expect(sheets).toContain('ghost-scheduler.css')
  expect(
    sheets.filter((file) =>
      /\[\s*style\s*[\]~|^$*=]/u.test(
        readFileSync(resolve(themesSrc, file), 'utf8').replace(
          /\/\*.*?\*\//gsu,
          '',
        ),
      ),
    ),
  ).toEqual([])
})

/*
 * `:has()` on a part that every event has is looked up for each of them: a week
 * of 600 events took 3% longer to appear. The row has a state for a status.
 */
it('finds the status of a Scheduler event without :has()', () => {
  const recipe = readFileSync(
    resolve(process.cwd(), 'packages/themes/src/ghost-scheduler-base.css'),
    'utf8',
  )
  expect(recipe).toContain("[data-part='event-status']")
  expect(recipe).not.toMatch(/:has\([^)]*event-status/u)
})
