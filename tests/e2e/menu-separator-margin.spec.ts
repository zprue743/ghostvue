import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

/*
 * The separator recipe resets the margin of `<hr>` and each menu recipe adds
 * its own. All of them have zero specificity, so without care the file that
 * loads last decides. This checks the all-in stylesheet and the separate recipe
 * files in both orders.
 */
const menus = ['dropdown-menu', 'context-menu', 'menubar'] as const

const themesSrc = resolve(process.cwd(), 'packages/themes/src')

/**
 * A source sheet with its relative imports inlined, as the package build does.
 * CI's browser jobs have no `packages/themes/dist`.
 */
async function themeFile(name: string): Promise<string> {
  const path = resolve(themesSrc, name)
  let css = await readFile(path, 'utf8')
  for (const [statement, file = ''] of css.matchAll(/@import '(\.[^']+)';/g)) {
    const imported = await themeFile(resolve(dirname(path), file))
    css = css.replace(statement, () => imported)
  }
  return css
}

const separator =
  '<hr class="ghost-separator" data-part="separator" data-orientation="horizontal" />'

function menuMarkup(menu: string) {
  return `<div role="menu" class="ghost-${menu}-content" data-state="open">
    <div role="menuitem" data-part="item">Rename</div>
    ${separator}
    <div role="group"><div role="menuitem" data-part="item">Delete</div>${separator}</div>
  </div>`
}

/** Margins and width of both separators of a menu, with these styles loaded. */
async function readSeparators(page: Page, menu: string, styles: string[]) {
  await page.setContent(
    `<!doctype html><html><head>${styles
      .map((css) => `<style>${css}</style>`)
      .join(
        '',
      )}</head><body><div class="ghost-theme" data-ghost-theme="default">
      ${menuMarkup(menu)}</div></body></html>`,
  )
  return page.locator('.ghost-separator').evaluateAll((rules) =>
    rules.map((rule) => {
      const { marginTop, marginBottom } = getComputedStyle(rule)
      return {
        marginTop,
        marginBottom,
        fillsRow:
          rule.getBoundingClientRect().width ===
          rule.previousElementSibling?.getBoundingClientRect().width,
      }
    }),
  )
}

test('menu separators keep their margin in every stylesheet order', async ({
  page,
}) => {
  const expected = { marginTop: '4px', marginBottom: '4px', fillsRow: true }
  const all = await themeFile('default.css')
  const base = [
    await themeFile('generated/tokens.css'),
    await themeFile('base.css'),
  ]
  const rule = await themeFile('ghost-separator.css')

  for (const menu of menus) {
    const recipe = await themeFile(`ghost-${menu}.css`)
    for (const [order, styles] of Object.entries({
      'default.css': [all],
      'separator first': [...base, rule, recipe],
      'separator last': [...base, recipe, rule],
      'no separator recipe': [...base, recipe],
    })) {
      expect(
        await readSeparators(page, menu, styles),
        `${menu}, ${order}`,
      ).toEqual([expected, expected])
    }
  }
})
