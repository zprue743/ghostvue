import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { expect, test } from '@playwright/test'

import { sortStylesheet } from '../../packages/themes/scripts/lib/sorted-selectors.js'

/*
 * The package build rewrites the selectors of every recipe, so that a browser
 * can sort the rules. Here each source rule meets the published one on elements
 * made from the classes, attributes and states that the rule names.
 */
const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const recipes = readdirSync(themesSrc).filter((file) =>
  /^ghost-[\w-]+\.css$/.test(file),
)

/** Runs in the page. */
function compareSheets([source, published]: [string, string]) {
  let seed = 1
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647

  const rulesOf = (css: string) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css.replace(/@import[^;]*;/g, ''))
    const rules: CSSStyleRule[] = []
    const visit = (list: CSSRuleList) => {
      for (const rule of list) {
        if (rule instanceof CSSStyleRule) rules.push(rule)
        else if (rule instanceof CSSKeyframesRule) continue
        else if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList)
      }
    }
    visit(sheet.cssRules)
    return rules
  }

  // An attribute stands for a state that a test element can't be in.
  const testable = (selector: string) =>
    selector
      .replace(/::[\w-]+(?:\([^)]*\))?/g, '')
      .replace(
        /:(hover|active|focus|focus-visible|focus-within|disabled|checked|indeterminate|autofill|placeholder-shown)(?![\w-])/g,
        '[data-is-$1]',
      )

  /** Elements that carry the parts of the selector, often in its order. */
  const makeTree = (selector: string) => {
    const pieces = [
      ...new Set(
        selector
          .split(/:(?:where|is|not|has)\(|[\s>+~,()]+/)
          .filter((piece) => /^[\w.[]/.test(piece)),
      ),
    ]
    const root = document.createElement('div')
    const nodes: { element: Element; piece: number }[] = [
      { element: root, piece: -1 },
    ]
    for (let index = 0; index < 250; index++) {
      const recent = Math.floor(nodes.length * (1 - random() ** 2 * 0.6)) - 1
      const parent = nodes[Math.max(0, recent)] ?? { element: root, piece: -1 }
      const piece =
        random() < 0.6
          ? (parent.piece + 1) % pieces.length
          : Math.floor(random() * pieces.length)
      const own = pieces.filter((_, at) => at === piece || random() < 0.15)
      const tag = own.map((text) => /^[a-z]\w*/.exec(text)?.[0]).find(Boolean)
      const element = document.createElement(tag ?? 'div')
      for (const text of own) {
        for (const [, name] of text.matchAll(/\.([\w-]+)/g)) {
          if (name && random() < 0.95) element.classList.add(name)
        }
        for (const [, name, value] of text.matchAll(
          /\[([\w-]+)(?:[~|^$*]?="?([^"\]]*)"?)?/g,
        )) {
          if (name && random() < 0.95) element.setAttribute(name, value ?? '')
        }
      }
      parent.element.append(element)
      nodes.push({ element, piece })
    }
    return root
  }

  const before = rulesOf(source)
  const after = rulesOf(published)
  const different: string[] = []
  let matched = 0
  before.forEach((rule, index) => {
    const other = after[index]
    if (other?.style.cssText !== rule.style.cssText) {
      different.push(`Rule missing: ${rule.selectorText}`)
      return
    }
    const [old, now] = [rule, other].map((entry) =>
      testable(entry.selectorText),
    ) as [string, string]
    const tree = makeTree(old)
    const elements = [...tree.querySelectorAll('*')]
    if (elements.some((element) => element.matches(old))) matched++
    if (
      elements.some((element) => element.matches(old) !== element.matches(now))
    )
      different.push(`${old}\n  → ${now}`)
  })
  return { rules: before.length, after: after.length, matched, different }
}

test('published recipes match the same elements as their sources', async ({
  page,
}) => {
  expect(recipes.length).toBeGreaterThan(50)
  let rules = 0
  let matched = 0
  for (const file of recipes) {
    const source = readFileSync(resolve(themesSrc, file), 'utf8')
    const result = await page.evaluate(compareSheets, [
      source,
      sortStylesheet(source),
    ] as [string, string])
    expect(result.different, file).toEqual([])
    expect(result.after, file).toBe(result.rules)
    rules += result.rules
    matched += result.matched
  }
  // Nearly every rule must have met an element that it matches.
  expect(matched / rules).toBeGreaterThan(0.95)
})
