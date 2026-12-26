import { expect, test, type Locator, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder, gotoPlaygroundSection } from '../support'

async function openExample(page: Page, url: string, id: string) {
  await page.goto(`${url}/examples.html?id=${encodeURIComponent(id)}`)
  const tree = page.getByRole('tree').first()
  await expect(tree).toBeVisible()
  return tree
}

async function expectNoTreeAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .include('[role="tree"]')
    .analyze()
  expect(results.violations).toEqual([])
}

/** Puts focus on a control just before the tree so `Tab` enters it. */
async function focusBefore(tree: Locator) {
  await tree.evaluate((element) => {
    const before = document.createElement('button')
    before.type = 'button'
    before.textContent = 'Before tree'
    element.before(before)
    before.focus()
  })
}

function treeItem(page: Page, name: string) {
  return page.getByRole('treeitem', { name, exact: true })
}

test.describe('GhostTree @component:GhostTree', () => {
  test('tree/basic: one Tab stop, every documented key, and Axe in both states', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/basic')
      await expect(tree).toHaveAttribute('aria-label', 'Project files')
      await expect(tree.locator('[tabindex="0"]')).toHaveCount(1)
      await expectNoTreeAxeViolations(page)

      // Tab lands on the selected item, the single tab stop.
      await focusBefore(tree)
      await page.keyboard.press('Tab')
      const main = treeItem(page, 'main.ts')
      await expect(main).toBeFocused()
      await expect(main).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('Home')
      const docs = treeItem(page, 'docs')
      await expect(docs).toBeFocused()
      await expect(docs).toHaveAttribute('aria-expanded', 'false')

      await page.keyboard.press('ArrowRight')
      await expect(docs).toHaveAttribute('aria-expanded', 'true')
      await expect(docs).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(treeItem(page, 'readme.md')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      const guides = treeItem(page, 'guides')
      await expect(guides).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(treeItem(page, 'install.md')).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(guides).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(guides).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('ArrowLeft')
      await expect(docs).toBeFocused()
      await expectNoTreeAxeViolations(page)
      await page.keyboard.press('ArrowLeft')
      await expect(docs).toHaveAttribute('aria-expanded', 'false')

      // `*` opens every closed sibling branch at this level.
      await page.keyboard.press('*')
      await expect(docs).toHaveAttribute('aria-expanded', 'true')
      await expect(treeItem(page, 'src')).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await expect(docs).toBeFocused()

      await page.keyboard.press('End')
      const pkg = treeItem(page, 'package.json')
      await expect(pkg).toBeFocused()
      await page.keyboard.press('ArrowUp')
      const router = treeItem(page, 'router.ts')
      await expect(router).toBeFocused()
      await expect(router).toHaveAttribute('aria-selected', 'false')

      await page.keyboard.press('Enter')
      await expect(router).toHaveAttribute('aria-selected', 'true')
      await expect(main).toHaveAttribute('aria-selected', 'false')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press(' ')
      await expect(pkg).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByText('Selected: package.json')).toBeVisible()

      // Typeahead moves focus without selecting.
      await page.keyboard.press('r')
      await expect(treeItem(page, 'readme.md')).toBeFocused()
      await expect(pkg).toHaveAttribute('aria-selected', 'true')

      // Modifier chords stay with the browser and assistive technology.
      for (const chord of ['Alt+ArrowDown', 'Control+ArrowDown', 'Meta+End']) {
        await page.keyboard.press(chord)
        await expect(treeItem(page, 'readme.md')).toBeFocused()
      }

      await page.keyboard.press('Tab')
      await expect(tree.locator(':focus')).toHaveCount(0)
      await page.keyboard.press('Shift+Tab')
      await expect(treeItem(page, 'readme.md')).toBeFocused()
      await expect(tree.locator('[tabindex="0"]')).toHaveCount(1)
    } finally {
      await playground.close()
    }
  })

  test('tree/multi-select: Space toggles independent nodes without modifiers', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/multi-select')
      await expect(tree).toHaveAttribute('aria-multiselectable', 'true')
      await focusBefore(tree)
      await page.keyboard.press('Tab')
      const css = treeItem(page, 'CSS')
      await expect(css).toBeFocused()
      await expect(css).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('ArrowDown')
      const a11y = treeItem(page, 'Accessibility')
      await expect(a11y).toBeFocused()
      // Focus moved; selection did not.
      await expect(a11y).toHaveAttribute('aria-selected', 'false')
      await page.keyboard.press(' ')
      await expect(a11y).toHaveAttribute('aria-selected', 'true')
      await expect(css).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('Home')
      const frontend = treeItem(page, 'Frontend')
      await page.keyboard.press(' ')
      await expect(frontend).toHaveAttribute('aria-selected', 'true')
      // Selecting a parent never selects its children.
      await expect(treeItem(page, 'Vue')).toHaveAttribute(
        'aria-selected',
        'false',
      )
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press(' ')
      await expect(css).toHaveAttribute('aria-selected', 'false')
      await expect(
        page.getByText('Selected: a11y, frontend', { exact: false }),
      ).toBeVisible()
      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('tree/split-trigger: chevron only toggles and label only selects', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await openExample(page, playground.url, 'tree/split-trigger')
      const personal = treeItem(page, 'Personal')
      const chevron = page.getByTestId('personal-chevron')
      await expect(personal).toHaveAttribute('aria-expanded', 'false')

      await chevron.click()
      await expect(personal).toHaveAttribute('aria-expanded', 'true')
      await expect(personal).toHaveAttribute('aria-selected', 'false')

      await personal
        .locator('[data-part="trigger"]', { hasText: 'Personal' })
        .click()
      await expect(personal).toHaveAttribute('aria-selected', 'true')
      await expect(personal).toHaveAttribute('aria-expanded', 'true')

      // A click inside a child never selects or collapses the parent.
      await treeItem(page, 'Drafts').locator('[data-part="trigger"]').click()
      await expect(treeItem(page, 'Drafts')).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(personal).toHaveAttribute('aria-selected', 'false')
      await expect(personal).toHaveAttribute('aria-expanded', 'true')
      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('tree/rtl: ArrowLeft expands and enters, ArrowRight returns and collapses', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/rtl')
      await expect(tree).toHaveAttribute('data-dir', 'rtl')
      const reports = treeItem(page, 'Reports')
      await reports.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(reports).toHaveAttribute('aria-expanded', 'true')
      await expect(reports).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(treeItem(page, 'First quarter')).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(reports).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(reports).toHaveAttribute('aria-expanded', 'false')
      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('tree/themed: level indentation, themed hooks, and Axe', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/themed')
      await expect(tree).toHaveAttribute('data-themed', '')
      const components = treeItem(page, 'Components')
      const button = treeItem(page, 'Button')
      await expect(components).toHaveCSS('--ghost-tree-level', '1')
      await expect(button).toHaveCSS('--ghost-tree-level', '2')
      const padding = async (name: string) =>
        treeItem(page, name)
          .locator(':scope > [data-part="trigger"]')
          .evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).paddingInlineStart),
          )
      expect(await padding('Button')).toBeGreaterThan(
        await padding('Components'),
      )
      await expect(
        page.locator('[data-ghost-tree-value="components/forms/select"]'),
      ).toHaveAttribute('aria-disabled', 'true')
      await components.focus()
      await page.keyboard.press('ArrowDown')
      await expect(button).toBeFocused()
      const disclosure = page.getByTestId('components-chevron')
      await disclosure.click()
      await expect(components).toHaveAttribute('aria-expanded', 'false')
      await expect(
        page.getByText('Selected: components/tree', { exact: true }),
      ).toBeVisible()
      await components.getByText('Components', { exact: true }).click()
      await expect(components).toHaveAttribute('aria-expanded', 'false')
      await expect(components).toHaveAttribute('aria-selected', 'true')
      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('tree/themed: each item is named by its visible label while branches open and close', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/themed')
      // A role query computes the name, the trigger's rendered text is what a
      // sighted user reads.
      const expectNames = async (labels: string[]) => {
        const items = tree.getByRole('treeitem')
        await expect(items).toHaveCount(labels.length)
        for (const [index, label] of labels.entries()) {
          const item = treeItem(page, label)
          await expect(item).toHaveCount(1)
          await expect(items.nth(index)).toHaveAccessibleName(label)
          await expect(
            item.locator(':scope > [data-part="trigger"]').getByText(label),
          ).toBeVisible()
        }
      }
      const components = treeItem(page, 'Components')
      const forms = treeItem(page, 'Forms')
      await expectNames(['Components', 'Button', 'Tree', 'Forms', 'Tokens'])
      await expectNoTreeAxeViolations(page)

      await forms.focus()
      await page.keyboard.press('ArrowRight')
      await expect(forms).toHaveAttribute('aria-expanded', 'true')
      await expectNames([
        'Components',
        'Button',
        'Tree',
        'Forms',
        'Input',
        'Select (beta)',
        'Design system accessibility review checklist.md',
        'Tokens',
      ])
      await expect(forms).toBeFocused()
      await expectNoTreeAxeViolations(page)

      // Scan while the closing branch still shows its children: the parent is
      // named by its own label, not by theirs.
      await components.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(components).toHaveAttribute('aria-expanded', 'false')
      await expectNoTreeAxeViolations(page)
      await expectNames(['Components', 'Tokens'])
      await expect(components).toBeFocused()
      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('a hidden active row hands the Tab stop to a visible row and takes it back @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    // Each way an application hides a row in place, or the branch around it.
    const hidings = [
      { row: 'src/main.ts', attribute: 'hidden', value: '' },
      { row: 'src/main.ts', attribute: 'style', value: 'display: none' },
      { row: 'src/main.ts', attribute: 'style', value: 'visibility: hidden' },
      { row: 'src/main.ts', attribute: 'inert', value: '' },
      { row: 'src', attribute: 'hidden', value: '' },
    ]
    try {
      for (const { row, attribute, value } of hidings) {
        await test.step(`${row} ${attribute} ${value}`, async () => {
          const tree = await openExample(page, playground.url, 'tree/basic')
          const main = treeItem(page, 'main.ts')
          const docs = treeItem(page, 'docs')
          const before = page.getByRole('button', { name: 'Before tree' })
          const target = tree.locator(`[data-ghost-tree-value="${row}"]`)
          const stops = tree.locator('[tabindex="0"]')
          await expect(main).toHaveAttribute('tabindex', '0')
          await focusBefore(tree)

          await target.evaluate(
            (element, [name, text]) => {
              element.setAttribute(name, text)
            },
            [attribute, value] as const,
          )
          await expect(docs).toHaveAttribute('tabindex', '0')
          await expect(stops).toHaveCount(1)
          await page.keyboard.press('Tab')
          await expect(docs).toBeFocused()
          await expectNoTreeAxeViolations(page)
          await page.keyboard.press('Shift+Tab')
          await expect(before).toBeFocused()

          // The user moved to docs, so it keeps the stop once the row is back.
          await target.evaluate((element, name) => {
            element.removeAttribute(name)
          }, attribute)
          await page.keyboard.press('Tab')
          await expect(docs).toBeFocused()
          await expect(stops).toHaveCount(1)
          await page.keyboard.press('ArrowDown')
          await page.keyboard.press('ArrowDown')
          await expect(main).toBeFocused()
        })
      }
    } finally {
      await playground.close()
    }
  })

  test('a restored selected row takes the Tab stop back when focus never entered', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/basic')
      const main = treeItem(page, 'main.ts')
      const docs = treeItem(page, 'docs')
      await focusBefore(tree)
      // A stylesheet rule outside the tree, as a filter or media query applies.
      const rule = await page.addStyleTag({
        content: '[data-ghost-tree-value="src/main.ts"] { display: none }',
      })
      await expect(docs).toHaveAttribute('tabindex', '0')

      // Hiding the whole tree must not lose which row is hidden.
      const root = page.locator('.ghost-tree')
      for (const display of ['none', '']) {
        await root.evaluate((element, value) => {
          element.style.display = value
        }, display)
      }
      await expect(docs).toHaveAttribute('tabindex', '0')

      await rule.evaluate((element) => {
        element.parentNode?.removeChild(element)
      })
      await expect(main).toHaveAttribute('tabindex', '0')
      await expect(tree.locator('[tabindex="0"]')).toHaveCount(1)
      await page.keyboard.press('Tab')
      await expect(main).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('hiding the focused row moves focus to its visible neighbor @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const tree = await openExample(page, playground.url, 'tree/basic')
      const hide = (value: string) =>
        tree
          .locator(`[data-ghost-tree-value="${value}"]`)
          .evaluate((element: HTMLElement) => {
            element.hidden = true
          })
      await treeItem(page, 'main.ts').focus()
      await hide('src/main.ts')
      await expect(treeItem(page, 'router.ts')).toBeFocused()
      // The branch around the focused row.
      await hide('src')
      await expect(treeItem(page, 'package.json')).toBeFocused()
      // No later row is left.
      await hide('package.json')
      await expect(treeItem(page, 'docs')).toBeFocused()
      await expect(tree.locator('[tabindex="0"]')).toHaveCount(1)

      // Focus moved out of the tree stays where it is, also when the
      // application moves it in the same step that hides the row.
      const docs = treeItem(page, 'docs')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(treeItem(page, 'readme.md')).toBeFocused()
      const before = page.getByRole('button', { name: 'Before tree' })
      await focusBefore(tree)
      await hide('docs/readme.md')
      await expect(docs).toHaveAttribute('tabindex', '0')
      await expect(before).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(docs).toBeFocused()
      await page.keyboard.press('ArrowDown')
      const guides = treeItem(page, 'guides')
      await expect(guides).toBeFocused()
      await guides.evaluate((element: HTMLElement) => {
        element.hidden = true
        element
          .closest('[role="tree"]')
          ?.parentElement?.querySelector('button')
          ?.focus()
      })
      await expect(docs).toHaveAttribute('tabindex', '0')
      await expect(before).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('playground: focus recovery on collapse and unmount, DOM-order navigation after reorder', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await gotoPlaygroundSection(page, playground.url, 'Tree')

      // Collapse an ancestor while a child holds the tab stop.
      const multiple = page.getByTestId('tree-multiple')
      await multiple.scrollIntoViewIfNeeded()
      const reports = multiple.getByRole('treeitem', {
        name: 'Reports',
        exact: true,
      })
      await reports.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      const q1 = multiple.getByRole('treeitem', { name: 'Q1', exact: true })
      await expect(q1).toBeFocused()
      // Disabled items are skipped.
      await page.keyboard.press('ArrowDown')
      await expect(
        multiple.getByRole('treeitem', { name: 'Invoices', exact: true }),
      ).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(q1).toBeFocused()
      await page.getByTestId('tree-collapse-all').click()
      await expect(reports).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('Shift+Tab')
      await expect(reports).toBeFocused()
      await expect(multiple.locator('[tabindex="0"]')).toHaveCount(1)

      // Remove the focused item: the stop moves to the next item, no selection change.
      const dynamic = page.getByTestId('tree-dynamic')
      const beta = dynamic.getByRole('treeitem', {
        name: 'beta.ts',
        exact: true,
      })
      await beta.focus()
      await page.getByTestId('tree-remove-beta').click()
      await expect(beta).toHaveCount(0)
      const gamma = dynamic.getByRole('treeitem', {
        name: 'gamma.ts',
        exact: true,
      })
      await expect(gamma).toHaveAttribute('tabindex', '0')
      await expect(page.getByTestId('tree-dynamic-value')).toHaveText(
        'Selected: none',
      )

      // Reorder and insert, then navigate in rendered order.
      await page.getByTestId('tree-reverse').click()
      await page.getByTestId('tree-prepend').click()
      await gamma.focus()
      await page.keyboard.press('ArrowDown')
      await expect(
        dynamic.getByRole('treeitem', { name: 'alpha.ts', exact: true }),
      ).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await page.keyboard.press('ArrowUp')
      await expect(
        dynamic.getByRole('treeitem', { name: 'new-1.ts', exact: true }),
      ).toBeFocused()

      await expectNoTreeAxeViolations(page)
    } finally {
      await playground.close()
    }
  })

  test('playground: a branch that changes its value keeps focus and its children @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await gotoPlaygroundSection(page, playground.url, 'Tree')
      const tree = page.getByTestId('tree-dynamic')
      await tree.scrollIntoViewIfNeeded()
      const item = (name: string) =>
        tree.getByRole('treeitem', { name, exact: true })
      // From script, so the click does not take focus out of the tree.
      const saveFolder = () =>
        page.getByTestId('tree-save-folder').evaluate((button) => {
          ;(button as HTMLButtonElement).click()
        })

      await item('beta.ts').focus()
      await saveFolder()
      await expect(item('folder')).toHaveAttribute(
        'data-ghost-tree-value',
        'folder-saved',
      )
      await expect(item('folder')).toHaveAttribute('aria-expanded', 'true')
      await expect(item('beta.ts')).toBeFocused()
      await expect(tree.locator('[tabindex="0"]')).toHaveCount(1)

      await page.keyboard.press('ArrowLeft')
      await expect(item('folder')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(item('alpha.ts')).toBeFocused()

      // The branch itself has focus when its value changes.
      await page.reload()
      await item('folder').focus()
      await saveFolder()
      await expect(item('folder')).toHaveAttribute(
        'data-ghost-tree-value',
        'folder-saved',
      )
      await expect(item('folder')).toBeFocused()
      await expect(item('folder')).toHaveAttribute('tabindex', '0')
      await page.keyboard.press('ArrowDown')
      await expect(item('alpha.ts')).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('a focused row that the application moves keeps focus @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      const start = [
        { id: 'one' },
        { id: 'two' },
        { id: 'three' },
        { id: 'left', children: [{ id: 'leaf' }] },
        { id: 'right', children: [] },
        { id: 'closed', children: [] },
      ]
      const [one, two, three, left, right, closed] = start
      const show = (rows: unknown[], focusOutside = false) =>
        page.evaluate(
          async ({ detail, outside }) => {
            window.dispatchEvent(new CustomEvent('tree-rows', { detail }))
            if (outside) {
              document.querySelector('input')?.focus()
            }
            // Past Vue's flush and the tree's own recovery.
            await new Promise((resolve) => {
              requestAnimationFrame(() => {
                requestAnimationFrame(resolve)
              })
            })
          },
          { detail: rows, outside: focusOutside },
        )
      const row = (value: string) =>
        page.locator(`[data-ghost-tree-value="${value}"]`)
      const expectOneStop = async (name: string) => {
        await expect(
          page.locator('[role="treeitem"][tabindex="0"]'),
        ).toHaveCount(1)
        await expect(row(name)).toHaveAttribute('tabindex', '0')
      }

      await page.goto(`${playground.url}/tree-moves.html`)

      // Which row loses focus in the browser depends on the elements Vue moves,
      // so each row is tried in each order.
      const rest = [left, right, closed]
      for (const order of [
        [two, three, one],
        [three, one, two],
        [three, two, one],
      ]) {
        for (const name of ['one', 'two', 'three']) {
          await show(start)
          await row(name).focus()
          await show([...order, ...rest])
          await expect(row(name)).toBeFocused()
          await expectOneStop(name)
        }
      }

      // Into a later branch, back into the earlier one.
      const moved = [
        one,
        two,
        three,
        { id: 'left', children: [] },
        { id: 'right', children: [{ id: 'leaf' }] },
        closed,
      ]
      await show(start)
      await row('leaf').focus()
      await show(moved)
      await expect(row('leaf')).toBeFocused()
      await expect(row('right').locator(row('leaf'))).toHaveCount(1)
      await expectOneStop('leaf')
      await show(start)
      await expect(row('leaf')).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(row('left')).toBeFocused()

      // Into a closed branch: its ancestor is the closest row that shows.
      await row('leaf').focus()
      await show([
        one,
        two,
        three,
        { id: 'left', children: [] },
        right,
        { id: 'closed', children: [{ id: 'leaf' }] },
      ])
      await expect(row('closed')).toBeFocused()
      await expect(page.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(
        1,
      )

      // A move never takes focus: from a field, or from where the application
      // puts it in the same update.
      const field = page.getByRole('textbox', { name: 'Outside' })
      await show(start)
      await row('one').focus()
      await field.focus()
      await show([two, three, one, ...rest])
      await expect(field).toBeFocused()
      await show(start)
      await row('one').focus()
      await show([two, three, one, ...rest], true)
      await expect(field).toBeFocused()
    } finally {
      await playground.close()
    }
  })
})
